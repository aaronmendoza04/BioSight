# BioSight Admin Console

This upgrade makes the User Management actions real, adds branded report
exports, and connects the admin console to a working email channel.

---

## 1. Run the database migration first

Open **Supabase -> SQL Editor** and run:

```
supabase/admin_console.sql
```

Do this **before** deploying the new code. The admin route guard now reads
`app_metadata.role` instead of the user-editable `user_metadata.role`, and
that migration is what populates it.

The script is safe to re-run. It:

- backfills `app_metadata.role` for every existing account;
- makes `is_admin_user()` read the users table (so stale JWTs are fine);
- adds `admin_set_role` and `admin_set_banned` (admin-only, audited);
- replaces `get_all_users` with an admin-only version and removes every old
  overload, including the one anonymous visitors could call;
- adds `admin_audit_log` and `admin_email_log`;
- keeps the bootstrap signup flow working by copying the starting role into
  `app_metadata` on new accounts.

After running it, confirm the backfill landed:

```sql
select email,
       raw_app_meta_data ->> 'role' as app_role,
       raw_user_meta_data ->> 'role' as user_role
from auth.users
order by created_at;
```

`app_role` is the one the app trusts. Your existing admin accounts should show
`admin` there.


---

## 2. What the actions do

| Action | Backend | Result |
|---|---|---|
| View details | `get_all_users` | Shows role, status, verification, join date, last active, user ID |
| Send email | `POST /api/admin/email` | Sends a branded message through SMTP or Resend |
| Reset password | `supabase.auth.resetPasswordForEmail` | Supabase emails a single-use reset link |
| Make admin / Remove admin | `admin_set_role` RPC | Writes `app_metadata.role`, audited, blocks removing the last admin |
| Suspend / Restore | `admin_set_banned` RPC | Sets `banned_until` and `app_metadata.banned`, audited |

Safety rules enforced in the database:

- You cannot change your own role or suspend your own account.
- The last remaining administrator cannot be demoted.
- Only administrators can call the RPCs.
- Every role change and suspension is written to `admin_audit_log`.

Note on suspensions: the account is blocked at the next sign-in or token
refresh. An already-issued access token can stay valid for up to one hour.

---

## 3. Email setup

Choose **one** transport.

### Option A - SMTP (works with Gmail, no domain needed)

1. Use a dedicated Gmail account, not a personal one.
2. Turn on 2-Step Verification.
3. Google Account -> Security -> App passwords -> create "BioSight Admin".
4. Add these to `.env.local` (and to Vercel -> Settings -> Environment
   Variables):

```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your.address@gmail.com
SMTP_PASS=abcdefghijklmnop        # the 16-character app password, no spaces
EMAIL_FROM="BioSight <your.address@gmail.com>"
ADMIN_CONTACT_EMAIL=your.address@gmail.com
```

Gmail allows roughly 500 recipients per day, which is plenty for a capstone.

### Option B - Resend (needs a verified domain)

```
RESEND_API_KEY=re_...
EMAIL_FROM="BioSight <no-reply@your-domain.com>"
```

Resend's test sender (`onboarding@resend.dev`) can only deliver to the
account owner, so a verified domain is required to email arbitrary users.

Restart the dev server, or redeploy on Vercel. Then open
**Admin -> Settings -> Email delivery** and press **Send test email**. The
badge flips to "Connected" and the test lands in the signed-in admin's inbox.

If either variable group is missing, the UI says "Not configured" and the
send button stays disabled instead of pretending to work.

---

## 4. Exports

The Export menu is available on **User Management**, **Dashboard**,
**Learning Analytics**, and **Scan Database**. Each export reflects the
current view - search text, role/status filter, or selected time range:

- **Dashboard** - daily activity timeline plus recent scans, with period KPIs
- **Learning Analytics** - student, module, score, and accuracy rows
- **Scan Database** - species, scientific name, status, conservation status,
  confidence, explorer, location, and scan date
- **User Management** - the filtered account directory

All three formats share the same branding:

- **PDF** - A4, BioSight header band and logo, summary chips, striped table,
  page numbers, "Confidential" marking.
- **Word** - real `.docx` with header logo, styled table, repeating header
  row, and page numbers.
- **CSV** - UTF-8 with BOM so Excel reads accented names correctly.

The export reflects the active search and role filter. The reusable component
is `src/components/admin/ExportMenu.js`; the engine is
`src/utils/adminExport.js`, so the same menu can be dropped into Data
Verification or Learning Analytics later.

---

## 5. Configuration checklist

- [ ] `supabase/admin_console.sql` executed
- [ ] SMTP or Resend variables added locally and on Vercel
- [ ] `EMAIL_FROM` matches the authenticated SMTP user (Gmail rejects
      mismatched senders)
- [ ] Test email received from Admin -> Settings
- [ ] One role change and one suspension tested on a throwaway account
- [ ] `admin_audit_log` shows the expected rows
- [ ] `.env.local` is not committed or included in the submission archive

---

## 6. Troubleshooting

**"I signed in with the admin email and landed on the student dashboard"**
The database migration has not been applied. `app_metadata.role` is still empty,
so the admin gate refuses the session. The login page now tells you this
directly instead of redirecting silently.

Fix: run `supabase/admin_console.sql` in the Supabase SQL Editor. The backfill
copies `role: admin` from user metadata into app metadata for every existing
account, including accounts created through `/admin/login`. Then sign in again.

Verify it worked with:

```sql
select email,
       raw_app_meta_data ->> 'role' as app_role,
       raw_user_meta_data ->> 'role' as user_role
from auth.users
order by created_at;
```

Only `app_role` matters for access.

**"Admin actions are not installed yet"**
The SQL migration has not run, or it ran against a different project.

**"Only administrators can perform this action" (42501)**
The signed-in account has no `app_metadata.role = 'admin'`. Check with:

```sql
select id, email, raw_app_meta_data ->> 'role' as role
from auth.users
order by created_at;
```

**Email badge stuck on "Checking..." or email actions silently skipped**
`GET /api/admin/email` returned 401/403, which means the route does not see
an admin session. Confirm the SQL migration ran and that you are signed in
through `/admin/login` on the same origin.

**Gmail returns "Username and Password not accepted"**
Use an App Password, not the normal account password, and remove the spaces
Google displays. 2-Step Verification must be on.

---

## 7. Known follow-up

`/admin/login` still allows self-service admin registration behind a
client-side code (`CAPSTONE2026`). That is bootstrap convenience, not a real
control - anyone reading the bundle can see it. Before this is used outside a
demo, replace it with an invite-only flow:

1. an existing admin sends an invite (the email composer already exists);
2. the invite row is stored server-side with the recipient and an expiry;
3. a trigger consumes the invite and sets `app_metadata.role = 'admin'`.

Everything else in this console is now enforced server-side.
