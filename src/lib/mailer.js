import 'server-only';

/**
 * BioSight transactional mail.
 *
 * Two transports are supported, in this order:
 *   1. Resend  -> set RESEND_API_KEY
 *   2. SMTP    -> set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS
 *
 * Everything stays on the server. Nothing in this file is imported by a
 * client component.
 */

const DEFAULT_FROM = 'BioSight <no-reply@biosight.app>';

export function getSiteUrl() {
  return (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    'https://biosight-psi-beryl.vercel.app'
  ).replace(/\/+$/, '');
}

export function mailStatus() {
  if (process.env.RESEND_API_KEY) {
    return {
      configured: true,
      provider: 'resend',
      from: process.env.EMAIL_FROM || DEFAULT_FROM,
    };
  }

  if (
    process.env.SMTP_HOST &&
    process.env.SMTP_USER &&
    process.env.SMTP_PASS
  ) {
    return {
      configured: true,
      provider: 'smtp',
      // Gmail rejects a From address that does not match the authenticated
      // mailbox, so fall back to SMTP_USER before the generic default.
      from:
        process.env.EMAIL_FROM ||
        process.env.SMTP_FROM ||
        process.env.SMTP_USER ||
        DEFAULT_FROM,
    };
  }

  return { configured: false, provider: 'none', from: null };
}

export async function sendMail({ to, subject, html, text, replyTo }) {
  const status = mailStatus();

  if (!status.configured) {
    const error = new Error(
      'Email is not configured. Add RESEND_API_KEY or SMTP_HOST/SMTP_USER/SMTP_PASS.'
    );
    error.code = 'EMAIL_NOT_CONFIGURED';
    throw error;
  }

  if (status.provider === 'resend') {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: status.from,
        to: [to],
        subject,
        html,
        text,
        ...(replyTo ? { reply_to: replyTo } : {}),
      }),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new Error(`Resend rejected the message (${response.status}): ${detail}`);
    }

    return { provider: 'resend' };
  }

  const nodemailer = await import('nodemailer');
  const mailer = nodemailer.default || nodemailer;
  const port = Number(process.env.SMTP_PORT || 587);
  const transport = mailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transport.sendMail({
    from: status.from,
    to,
    subject,
    html,
    text,
    replyTo,
  });

  return { provider: 'smtp' };
}

/* ------------------------------------------------------------------ */
/* Templates                                                           */
/* ------------------------------------------------------------------ */

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function paragraphs(text) {
  return escapeHtml(text)
    .split(/\n{2,}/)
    .map((block) => `<p style="margin:0 0 16px;line-height:1.65;">${block.replace(/\n/g, '<br />')}</p>`)
    .join('');
}

/**
 * Branded HTML shell. Table-based layout with inline styles so it renders
 * correctly in Gmail, Outlook and Apple Mail.
 */
export function renderEmail({
  preheader = '',
  title,
  greeting,
  body,
  rows = [],
  ctaLabel,
  ctaUrl,
  footnote,
  badge,
}) {
  const site = getSiteUrl();
  const logo = `${site}/icon-192x192_192x192.png`;

  const detailRows = rows
    .filter((row) => row && row.value !== undefined && row.value !== null && row.value !== '')
    .map(
      (row) => `
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #ecfdf5;font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:.08em;font-weight:700;width:42%;">${escapeHtml(row.label)}</td>
          <td style="padding:10px 0;border-bottom:1px solid #ecfdf5;font-size:14px;color:#0f172a;font-weight:700;text-align:right;">${escapeHtml(row.value)}</td>
        </tr>`
    )
    .join('');

  const button = ctaLabel && ctaUrl
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:26px 0 6px;">
         <tr>
           <td style="border-radius:14px;background:#059669;">
             <a href="${escapeHtml(ctaUrl)}" style="display:inline-block;padding:13px 26px;font-family:Arial,Helvetica,sans-serif;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:14px;">${escapeHtml(ctaLabel)}</a>
           </td>
         </tr>
       </table>`
    : '';

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${escapeHtml(title)}</title>
  </head>
  <body style="margin:0;padding:0;background:#f1f5f9;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:32px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:22px;overflow:hidden;border:1px solid #e2e8f0;font-family:Arial,Helvetica,sans-serif;">

            <tr>
              <td style="background:#064e3b;padding:22px 28px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td width="44" valign="middle">
                      <div style="width:40px;height:40px;border-radius:12px;background:#ecfdf5;text-align:center;line-height:40px;">
                        <img src="${logo}" width="30" height="30" alt="BioSight" style="vertical-align:middle;border:0;border-radius:8px;" />
                      </div>
                    </td>
                    <td valign="middle" style="padding-left:12px;">
                      <div style="font-size:18px;font-weight:800;color:#ffffff;letter-spacing:-0.02em;">BioSight</div>
                      <div style="font-size:10px;font-weight:700;color:#6ee7b7;text-transform:uppercase;letter-spacing:.22em;">Admin Console</div>
                    </td>
                    <td align="right" valign="middle">
                      ${
                        badge
                          ? `<span style="display:inline-block;padding:6px 12px;border-radius:999px;background:rgba(255,255,255,.12);color:#d1fae5;font-size:10px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;">${escapeHtml(badge)}</span>`
                          : ''
                      }
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <tr>
              <td style="padding:34px 32px 30px;">
                <h1 style="margin:0 0 18px;font-size:22px;line-height:1.3;color:#0f172a;letter-spacing:-0.02em;">${escapeHtml(title)}</h1>
                ${greeting ? `<p style="margin:0 0 16px;font-size:15px;color:#334155;line-height:1.65;">${escapeHtml(greeting)}</p>` : ''}
                <div style="font-size:14px;color:#475569;">${paragraphs(body)}</div>
                ${detailRows ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 22px;border-top:1px solid #ecfdf5;">${detailRows}</table>` : ''}
                ${button}
                ${footnote ? `<p style="margin:18px 0 0;font-size:12px;color:#94a3b8;line-height:1.6;">${escapeHtml(footnote)}</p>` : ''}
              </td>
            </tr>

            <tr>
              <td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:20px 32px;">
                <p style="margin:0;font-size:11px;color:#64748b;line-height:1.7;">
                  BioSight &middot; Community biodiversity monitoring for Mindoro<br />
                  This message was sent by a BioSight administrator. Replies go to the admin console inbox.
                </p>
                <p style="margin:10px 0 0;font-size:10px;color:#94a3b8;line-height:1.6;">
                  Confidential. If you received this in error, please delete it and notify the sender.
                </p>
              </td>
            </tr>
          </table>
      </td>
    </tr>
  </table>
  </body>
</html>`;
}

export function customEmail({ message, adminName }) {
  return {
    subject: 'A message from the BioSight team',
    html: renderEmail({
      preheader: 'A note from the BioSight administration team.',
      title: 'A message from the BioSight team',
      greeting: 'Hello,',
      body: message,
      badge: 'Notice',
      footnote: `Sent by ${adminName || 'a BioSight administrator'}.`,
    }),
    text: message,
  };
}

export function roleEmail({ role }) {
  const isAdmin = role === 'admin';
  const isEducator = role === 'educator';

  return {
    subject: isAdmin
      ? 'You now have administrator access to BioSight'
      : isEducator
        ? 'Your BioSight educator access is active'
        : 'Your BioSight account role has been updated',
    html: renderEmail({
      preheader: 'Your BioSight access level has changed.',
      title: isAdmin ? 'Administrator access granted' : 'Your role was updated',
      greeting: 'Hello,',
      body: isAdmin
        ? 'An administrator has granted you access to the BioSight Admin Console. You can now review sightings, manage the community, and oversee explorer accounts.'
        : isEducator
          ? 'Your account now has educator access. You can create classes, share join codes, and follow your students\u2019 progress from the educator dashboard.'
          : 'Your BioSight account has been changed to the standard explorer role. You can keep scanning, earning badges, and joining community activities as usual.',
      rows: [{ label: 'New role', value: isAdmin ? 'Administrator' : isEducator ? 'Educator' : 'Explorer' }],
      ctaLabel: 'Open BioSight',
      ctaUrl: `${getSiteUrl()}/login`,
      badge: 'Account',
      footnote: 'If you were not expecting this change, contact the BioSight administration team.',
    }),
    text: isAdmin
      ? 'An administrator has granted you access to the BioSight Admin Console.'
      : isEducator
        ? 'Your account now has educator access.'
        : 'Your BioSight account role has been updated to explorer.',
  };
}

export function suspensionEmail({ banned }) {
  return {
    subject: banned
      ? 'Your BioSight account has been suspended'
      : 'Your BioSight account has been restored',
    html: renderEmail({
      preheader: banned
        ? 'Your access to BioSight has been suspended.'
        : 'Your access to BioSight has been restored.',
      title: banned ? 'Account suspended' : 'Account restored',
      greeting: 'Hello,',
      body: banned
        ? 'A BioSight administrator has suspended your account. You will not be able to sign in while the suspension is active.'
        : 'Your BioSight account has been restored. You can sign in again with your existing credentials.',
      rows: [{ label: 'Account status', value: banned ? 'Suspended' : 'Active' }],
      ctaLabel: banned ? 'Contact support' : 'Sign in',
      ctaUrl: banned ? `mailto:${process.env.ADMIN_CONTACT_EMAIL || 'support@biosight.app'}` : `${getSiteUrl()}/login`,
      badge: 'Security',
      footnote: banned
        ? 'If you believe this was a mistake, reply to this message or contact the BioSight administration team.'
        : 'For your security, change your password if you did not request this review.',
    }),
    text: banned
      ? 'A BioSight administrator has suspended your account.'
      : 'Your BioSight account has been restored.',
  };
}
