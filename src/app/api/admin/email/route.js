import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import {
  mailStatus,
  sendMail,
  renderEmail,
  customEmail,
  roleEmail,
  suspensionEmail,
} from '../../../../lib/mailer';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BODY = 25_000;

// Per-instance throttle. Enough for a capstone deployment; distributed abuse
// would need a shared store (see the audit notes).
const hits = new Map();
function rateLimit(key, max = 25, windowMs = 10 * 60 * 1000) {
  const now = Date.now();
  const record = hits.get(key) || { count: 0, start: now };
  if (now - record.start > windowMs) {
    record.count = 0;
    record.start = now;
  }
  record.count += 1;
  hits.set(key, record);
  return record.count <= max;
}

async function currentAdmin() {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet) => {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Read-only context; the request still works with the existing token.
          }
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  return { user, supabase };
}

export async function GET() {
  const { user } = await currentAdmin();

  if (!user) {
    return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  }
  if ((user.app_metadata?.role || '') !== 'admin') {
    return NextResponse.json({ error: 'Administrator access required' }, { status: 403 });
  }

  return NextResponse.json(mailStatus());
}

export async function POST(req) {
  const { user, supabase } = await currentAdmin();

  if (!user) {
    return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  }
  if ((user.app_metadata?.role || '') !== 'admin') {
    return NextResponse.json({ error: 'Administrator access required' }, { status: 403 });
  }

  if (!rateLimit(user.id)) {
    return NextResponse.json(
      { error: 'Too many messages. Please wait a few minutes.' },
      { status: 429 }
    );
  }

  const raw = await req.text();
  if (raw.length > MAX_BODY) {
    return NextResponse.json({ error: 'Message is too large.' }, { status: 413 });
  }

  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const status = mailStatus();

  if (!status.configured) {
    return NextResponse.json(
      {
        error: 'EMAIL_NOT_CONFIGURED',
        message:
          'Email delivery is not configured. Add RESEND_API_KEY or SMTP_HOST, SMTP_USER and SMTP_PASS to the server environment.',
      },
      { status: 503 }
    );
  }

  const adminName =
    user.user_metadata?.full_name || user.email || 'BioSight administrator';

  let to = String(body.to || '').trim();
  let subject = '';
  let html = '';
  let text = '';
  let template = String(body.template || 'custom');

  try {
    if (template === 'test') {
      to = user.email;
      subject = 'BioSight email delivery test';
      html = renderEmail({
        preheader: 'Your BioSight admin mail channel is working.',
        title: 'Email delivery is working',
        greeting: `Hello ${adminName},`,
        body: `This is a test message from the BioSight Admin Console.\n\nIf you can read this, role change and suspension notifications will be delivered to explorers as well.`,
        rows: [
          { label: 'Provider', value: status.provider },
          { label: 'From address', value: status.from },
          { label: 'Sent at', value: new Date().toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' }) },
        ],
        badge: 'Test',
        footnote: 'No action is required.',
      });
      text = 'BioSight email delivery test: your admin mail channel is working.';
    } else if (template === 'custom') {
      subject = String(body.subject || '').trim().slice(0, 160);
      const message = String(body.message || '').trim().slice(0, 5000);

      if (!subject || !message) {
        return NextResponse.json(
          { error: 'A subject and message are required.' },
          { status: 400 }
        );
      }

      const rendered = customEmail({ message, adminName });
      subject = subject || rendered.subject;
      html = rendered.html;
      text = rendered.text;
    } else if (template === 'role') {
      const role = String(body.role || '');
      if (!['admin', 'educator', 'explorer'].includes(role)) {
        return NextResponse.json({ error: 'Invalid role.' }, { status: 400 });
      }
      const rendered = roleEmail({ role });
      subject = rendered.subject;
      html = rendered.html;
      text = rendered.text;
    } else if (template === 'suspended' || template === 'restored') {
      const rendered = suspensionEmail({ banned: template === 'suspended' });
      subject = rendered.subject;
      html = rendered.html;
      text = rendered.text;
    } else {
      return NextResponse.json({ error: 'Unknown email template.' }, { status: 400 });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
      return NextResponse.json({ error: 'A valid recipient email is required.' }, { status: 400 });
    }

    const result = await sendMail({
      to,
      subject,
      html,
      text,
      replyTo: user.email,
    });

    // Best-effort audit row. The message has already been sent, so a logging
    // failure must not surface as a send failure.
    try {
      await supabase.from('admin_email_log').insert({
        sent_by: user.id,
        recipient: to,
        subject,
        template,
        provider: result.provider,
        status: 'sent',
      });
    } catch {
      // Table may not exist yet; safe to ignore.
    }

    return NextResponse.json({
      ok: true,
      provider: result.provider,
      to,
      subject,
    });
  } catch (error) {
    if (error.code === 'EMAIL_NOT_CONFIGURED') {
      return NextResponse.json(
        { error: 'EMAIL_NOT_CONFIGURED', message: error.message },
        { status: 503 }
      );
    }

    console.error('Admin email failed:', error.message);

    try {
      await supabase.from('admin_email_log').insert({
        sent_by: user.id,
        recipient: to || 'unknown',
        subject: subject || '(not built)',
        template,
        provider: status.provider,
        status: 'failed',
        error: String(error.message || '').slice(0, 500),
      });
    } catch {
      // ignore
    }

    return NextResponse.json(
      { error: 'SEND_FAILED', message: error.message || 'The message could not be sent.' },
      { status: 502 }
    );
  }
}
