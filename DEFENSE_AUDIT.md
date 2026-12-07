# BioSight - Defense Readiness Audit

Date: Tuesday, 17 November 2026
Defense: Saturday, 21 November 2026
Scope: Next.js app (web + Capacitor Android), live Supabase project, live Vercel deployment
Method: read-only source review + read-only probes with the public anon key.
No rows were created, updated, or deleted.

---

## 0. Verdict

The product is demo-ready. The *security and data-protection story* is not,
and that is what a panel attacks. Three findings are severe enough to lose
the defense on their own:

1. Anyone on the internet can pull all 31 user accounts, including emails and
   roles, from your live database with the key that ships inside your app.
2. Any signed-in user can make themselves an admin with one API call, and
   your route guard + database admin check both trust that value.
3. Your AI endpoints are open to the world: no login, wildcard CORS, no rate
   limit, your Gemini quota and bill behind them.

Everything below is fixable before Saturday. Items are ordered by
"probability the panel sees it" x "damage if they do".

---

## A. Fix before Saturday (P0)

### A1. Anonymous users can read all 31 accounts (critical)

**Evidence**

    POST /rest/v1/rpc/get_all_users      (apikey = the public anon key)
    -> 200, 31 rows, columns:
       id, email, role, created_at, last_sign_in_at, metadata

The same key is inside the APK and the JS bundle, so this is reachable by
anyone, not just you. `get_all_users` also does not exist in any file under
`supabase/` - it was created by hand in the dashboard, so nobody can review
it.

Related reads that also succeed anonymously:

| Endpoint | Returns |
|---|---|
| `/rest/v1/profiles` | `email`, `full_name` |
| `/rest/v1/stairway_students` | `full_name`, `date_of_birth`, `notes` (minors) |
| `/rest/v1/classes` | class join `code` (anyone can join any class) |
| `/rest/v1/user_progress` | every student's lesson progress |
| `/rest/v1/class_enrollments` | who is enrolled where |
| `/rest/v1/reported_comments` | reporter ids, moderation state |

**Why it sinks you**

A panelist can run this from their laptop during the defense, or simply ask
"what does an unauthenticated request return?" This is a reportable personal
data breach under RA 10173 (Data Privacy Act), and it is the first thing any
IT panel checks.

**Fix (15 minutes, highest value per minute in this document)**

```sql
-- Run in Supabase SQL Editor.
revoke execute on function public.get_all_users() from anon;
revoke execute on function public.get_all_users() from public;
```

Postgres grants EXECUTE to PUBLIC by default, so the second line matters.
Then harden the function body itself (edit to match the real return type):

```sql
create or replace function public.get_all_users()
returns table (
  id uuid, email text, role text,
  created_at timestamptz, last_sign_in_at timestamptz, metadata jsonb
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin_user() then
    raise exception 'Not authorized';
  end if;
  return query
    select u.id, u.email::text,
           coalesce(u.raw_app_meta_data->>'role', 'explorer'),
           u.created_at, u.last_sign_in_at, u.raw_user_meta_data
    from auth.users u
    order by u.created_at desc;
end;
$$;
```

Then the table policies. Add a policy per table instead of leaving RLS open:

```sql
-- profiles: a user sees their own row; admins see all
alter table public.profiles enable row level security;
create policy "own profile" on public.profiles
  for select to authenticated using (auth.uid() = id);
create policy "admin reads profiles" on public.profiles
  for select to authenticated using (public.is_admin_user());

-- classes: members and admins only
alter table public.classes enable row level security;
create policy "member classes" on public.classes
  for select to authenticated using (
    exists (select 1 from public.class_enrollments e
            where e.class_id = classes.id and e.user_id = auth.uid())
    or public.is_admin_user()
  );

-- progress: own rows, plus teachers of that class
alter table public.user_progress enable row level security;
create policy "own progress" on public.user_progress
  for select to authenticated using (auth.uid() = user_id);

-- legacy table: remove it entirely (see C2)
revoke all on public.stairway_students from anon, authenticated;
```

Then re-run the anon probes and confirm 401/0 rows. Keep the before/after
output as an appendix slide - it turns a weakness into evidence of rigour.

---

### A2. Any user can promote themselves to admin (critical)

**Evidence**

- `src/proxy.js:41` and `:54` gate `/admin` on `user.user_metadata.role`.
- `supabase/community_events.sql:47-58`: `is_admin_user()` reads
  `auth.jwt() -> 'user_metadata' ->> 'role'`.
- `src/app/educator/signup/page.js` sets `data: { role: 'educator' }` from the
  browser.

`user_metadata` is writable by the user. One call from the browser console:

```js
await supabase.auth.updateUser({ data: { role: 'admin' } })
```

...returns a fresh session whose JWT says `role: admin`. The middleware then
lets them into `/admin`, and `is_admin_user()` starts returning true, which
unlocks every admin-only policy (event creation, and anything else gated on
that function).

**Why it sinks you**

"Can a student make themselves an admin?" is a standard panel probe, and the
answer is currently yes, in one line. It also means any audit of admin
actions is meaningless.

**Fix (about 1 hour including code edits)**

Step 1 - inspect before you change anything:

```sql
select pg_get_functiondef('public.is_admin_user'::regproc);
select column_name, data_type from information_schema.columns
 where table_schema = 'public' and table_name = 'profiles';
select tgname, pg_get_triggerdef(oid) from pg_trigger
 where tgrelid = 'auth.users'::regclass;
```

Step 2 - migrate the role into `app_metadata` (not user-editable):

```sql
update auth.users
set raw_app_meta_data =
      coalesce(raw_app_meta_data, '{}'::jsonb)
      || jsonb_build_object('role',
           coalesce(raw_user_meta_data->>'role', 'explorer'))
where coalesce(raw_app_meta_data->>'role', '') = '';

update auth.users
set raw_user_meta_data = raw_user_meta_data - 'role';
```

Step 3 - point the helper at `app_metadata`:

```sql
create or replace function public.is_admin_user()
returns boolean language sql stable security definer
set search_path = public as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;
```

Step 4 - code. Replace `user_metadata?.role` with `app_metadata?.role` in:

- `src/proxy.js` (lines 41, 54) - server side, authoritative
- `src/utils/authRedirect.js:50`
- `src/app/community/page.js:303, 324, 930, 986`
- `src/app/admin/events/page.js:49`
- `src/app/profile/page.js:93, 195`
- `src/app/forgot-password/page.js:37`
- `src/app/admin/users/page.js:53`

Step 5 - remove `role` from `src/app/educator/signup/page.js`. New educators
become admins only by an admin setting `app_metadata`, never from the client.

Step 6 - everyone signs out and back in, because the old JWT still holds the
old claims.

**Say this in the defense:** "The client-side role check is only for routing.
The authorization boundary is RLS plus a security-definer check on
`app_metadata`, which the user cannot write." That is the correct answer and
it is now true.

---

### A3. All five AI endpoints are open relays (critical, cheap to fix)

**Evidence**

| Route | Auth | CORS |
|---|---|---|
| `src/app/api/scan/route.js` | none | `*` |
| `src/app/api/chat/route.js` | none | `*` |
| `src/app/api/generate-quiz/route.js` | none | `*` |
| `src/app/api/species-lesson/route.js` | none | `*` |
| `src/app/api/intelligence/route.js` | none | none |

`/api/intelligence` also accepts an arbitrary `sightings` array and feeds it
straight into the prompt. That is both a data-integrity problem (a caller can
fabricate the "ecosystem report") and a prompt-injection surface (the array
is serialised into the prompt with no schema check).

**Why it sinks you**

"Your Gemini key is server-side, good - but what stops me from calling this
endpoint in a loop?" is a near-certain question, and it is the one that
separates "we hid the key" from "we designed an API". Right now the honest
answer is "nothing".

**Fix (2 hours, no client changes required)**

Add `src/app/api/_lib/guard.js`:

```js
import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

const ALLOWED = new Set([
  'https://biosight-psi-beryl.vercel.app',
  'http://localhost:3000',
  'capacitor://localhost',
  'http://localhost',
]);

export function cors(req) {
  const origin = req.headers.get('origin') || '';
  return {
    'Access-Control-Allow-Origin': ALLOWED.has(origin) ? origin : 'null',
    Vary: 'Origin',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };
}

export function clientIp(req) {
  return (req.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim();
}

// Simple per-instance limiter. Good enough for a capstone; say so out loud.
const hits = new Map();
export function rateLimit(key, max = 20, windowMs = 60_000) {
  const now = Date.now();
  const rec = hits.get(key) || { n: 0, t: now };
  if (now - rec.t > windowMs) { rec.n = 0; rec.t = now; }
  rec.n += 1;
  hits.set(key, rec);
  return rec.n <= max;
}

export async function getUser(req) {
  const auth = req.headers.get('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) return null;
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    { global: { headers: { Authorization: `Bearer ${token}` } } }
  );
  const { data: { user } } = await supabase.auth.getUser(token);
  return user;
}
```

Then in every route:

1. `export const runtime = 'nodejs'` (rate-limit map needs a single process;
   Vercel may still scale out - state the limitation).
2. Replace the hardcoded `corsHeaders` with `cors(req)`.
3. At the top of POST:
   `if (!rateLimit(clientIp(req), 20)) return 413/429;`
4. Reject bodies over ~8 MB for `/api/scan` before parsing.
5. For `/api/intelligence` only (called from the admin page, so cookies are
   present): require a signed-in admin and validate the payload shape.

Full token enforcement on scan/chat/quiz also needs the client to send
`Authorization: Bearer <access_token>`, which is 5 call sites. Do it if you
have time; the rate limit plus origin allowlist is the 80% fix.

---

### A4. Your privacy policy makes claims the code does not honour

**Evidence**

- `src/app/privacy/page.js` section 5 says offline captures upload
  automatically when the connection returns. They do not. `offlineVault.js`
  stores `{id, image, name, date}` in IndexedDB, and `vault/page.js` only
  transfers the image after the user taps "Scan now" while online. There is
  no queue and no retry.
- The contact address is `support@biosight.local`. `.local` is a reserved
  mDNS suffix; no mail can ever arrive there.
- No retention period, no deletion path, no data-subject rights section, no
  named DPO, no processor list (Supabase, Google Gemini, Vercel), no mention
  of cross-border transfer.
- The app stores GPS and, via the legacy table, minors' birthdates.

**Why it sinks you**

If a panelist asks "where do I request deletion of my data?" the answer is
currently a bounce message. A false statement in a published policy is worse
than a missing one, because it is provably wrong in front of the panel.

**Fix (45 minutes)**

Rewrite section 5 to describe what actually happens ("saved on this device;
uploaded only when you choose to scan it while online"), change the contact
to a real mailbox, and add six short sections: data collected, purpose and
legal basis (consent), retention, your rights (access, correction, erasure,
portability, complaint to the NPC), processors and transfers, children's
data. A "request deletion at privacy@..." sentence is acceptable for a
capstone; a working Delete Account button is better and is ~40 lines if you
have a service-role key on the server.

---

### A5. "Ban" and "Promote" are demo stubs

`src/app/admin/users/page.js` renders real user emails and then shows
`alert('(Demo Only)')` for the two actions a reviewer will try first. That
combination - here is everyone's email, but the controls do nothing - reads
as unfinished rather than scoped.

**Fix:** either implement one real action (e.g. deactivate sets
`app_metadata.disabled` and RLS blocks writes for disabled users) or replace
the buttons with a disabled state labelled "Requires service-role key
(not exposed to client) - planned for v1.1". Never ship a button that lies.

---

### A6. Write path lets clients assert their own truth

- `src/app/scanner/page.js:468` inserts `status: 'Pending'` from the client.
  If the insert policy does not force it, a crafted request can insert
  `'Verified'` and the verification queue is bypassed.
- `src/app/species/page.js:414-426` awards the Species Expert badge from the
  client after the client scores its own quiz (`bestScore` is computed in the
  browser). The badge table is protected by `has_passed_species_lesson`, but
  `species_lesson_progress.passed` is written by the same client.
- Community notifications are inserted by the client
  (`community/page.js:424, 584, 661`), so users can forge notifications.

**Fix, fastest version (30 minutes):**

```sql
create or replace function public.force_sighting_defaults()
returns trigger language plpgsql security definer
set search_path = public as $$
begin
  new.user_id := auth.uid();
  new.status  := 'Pending';
  new.verified_by := null;
  new.verified_at := null;
  return new;
end $$;

drop trigger if exists force_sighting_defaults on public.sightings;
create trigger force_sighting_defaults
before insert on public.sightings
for each row execute function public.force_sighting_defaults();
```

**Fix, honest version for the Q&A:** say out loud that grading and badge
awards are client-side today and that moving them to a security-definer RPC
is the next iteration. A panel forgives a known, named gap far faster than a
gap they discover themselves.

---

### A7. Exact coordinates of threatened species are public

7 sightings carry GPS (4 Verified, 3 Pending). `/rest/v1/sightings` returns
`gps_latitude`/`gps_longitude` to anonymous callers with no filter, and
`src/app/map/page.js:19-23` selects every status and plots exact points in
`MonitoringMap.js:61`.

**Why it sinks you**

This is the question your domain panel will ask, not the IT panel: publishing
precise locations of endangered species is a poaching risk. It is also the
easiest place to look thoughtful rather than careless.

**Fix, quick (30 minutes):** map query filters `status = 'Verified'`, and the
client rounds to 1 decimal (~11 km) before plotting, with a caption
"locations generalised to protect threatened species".

**Fix, proper (half day):** expose a `sightings_public` view with rounded
coordinates and no pending rows; keep the exact columns readable only by
admins. Either way, say the sentence: "we generalise public coordinates and
keep exact points behind the admin role."

---

### A8. The database is not reproducible

18 of 23 tables exist only in the Supabase dashboard. Only five SQL files are
in the repo (`class_chat`, `community_events`, `profile_avatars`, `realtime`,
`species_academy`), and `get_all_users` is one of several objects with no
source anywhere. If the project is deleted, nobody can rebuild it. If the
panel asks "show me the schema", the honest answer today is a screenshot.

**Fix (30 minutes):** run these in the SQL editor, save the output as
`supabase/live_schema.sql` and commit it.

```sql
select tablename, policyname, cmd, roles::text, qual, with_check
from pg_policies where schemaname = 'public'
order by tablename, policyname;

select p.proname, pg_get_functiondef(p.oid)
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
order by p.proname;
```

You already have `DATABASE_SCHEMA.txt` for the paper appendix; this gives you
the executable version. Mentioning "schema-as-code" unprompted earns credit.

---

### A9. No version control, no tests, no CI, default README

There is no `.git`, no test file, no workflow, and `README.md` is still the
`create-next-app` boilerplate. "How do you manage changes as a team?" and
"how do you know a change did not break anything?" have no answer right now.

**Fix (2 hours total):**

1. `git init`, commit everything once (`.env*` is already ignored), then make
   a handful of small, meaningful commits so the history is not one blob.
2. Replace the README with: what it is, architecture diagram, stack, env
   vars, role model, SQL setup order, feature list, known limitations, team.
3. Add `docs/TEST_PLAN.md` with a 20-row manual matrix (role x feature x
   expected result) and actually run it Friday. That is a legitimate answer
   for a capstone and takes an hour.

---

### A10. Secrets and the shipped APK

- `.env.local` holds a live `GEMINI_API_KEY` in plaintext. It is not in `out/`,
  `.next/static`, or the APK (verified: zero matches for `AIzaSy`), so it is
  not leaked *yet* - but do not put the project folder in the submission ZIP
  as-is, and rotate the key after the defense since it has been on disk and
  possibly in shared archives.
- `public/BioSight.apk` is 21 MB, publicly downloadable, and stale relative to
  `src/`. `AndroidManifest.xml` has `usesCleartextTraffic="true"` and
  `allowBackup="true"`.
- `src/app/actions/identifySpecies.js:16` and `src/utils/speciesLesson.js`
  hardcode `https://biosight-psi-beryl.vercel.app` as the Android fallback. If
  the deployment is renamed or paused, every native scan fails.

**Fix:** delete or rebuild the APK, set `usesCleartextTraffic="false"` and
`allowBackup="false"`, and move the fallback URL into
`NEXT_PUBLIC_API_BASE_URL` with the hardcoded string as a last resort only.
Before the demo, open the installed APK and run one scan - not just the web
build.

---

## B. Integrity and claim gaps (fix or pre-answer)

| # | Finding | Why it matters | Action |
|---|---|---|---|
| B1 | The UI and the AI system prompt describe BioSight as "official" for MBCFI | If there is no signed partnership, this is a false affiliation claim and a panelist may know the foundation | Either show the MOU/letter, or change to "designed for community-led monitoring in Mindoro" |
| B2 | `get_all_users` returns `role`, and `/admin/users` renders emails | Enables targeted phishing of your own admins | Covered by A1; also stop showing full emails, mask to `a***@domain` |
| B3 | Any authenticated user may insert a `species_lessons` row (`species_academy.sql`) | Lessons are a shared global cache rendered to every learner - content poisoning | Restrict insert to a security-definer RPC that validates fields and caps size |
| B4 | Frontend scoring decides pass/fail and the badge | "Species Expert" is not evidence of anything | Move grading server-side, or state it as a known limitation |
| B5 | Notifications are client-inserted | Users can forge "your sighting was verified" | Generate them from triggers on the state change |
| B6 | `classes.code` is world-readable | Anyone can join any class, including a stranger's | Restrict to authenticated; rate-limit code attempts |
| B7 | Vault data is not cleared on logout, and images transfer through `localStorage` | Next user on a shared device can read previous captures; base64 in localStorage approaches the 5 MB quota | Clear on sign-out; move the hand-off to the in-memory router state or IndexedDB |
| B8 | Feed and map have no `.limit()`; realtime reloads the whole feed per event | Fine at 47 rows, indefensible at 47,000 | `.limit(50)` + pagination; debounce realtime by 1s |
| B9 | `console.log` prints user emails on every request (`proxy.js:31`) | Emails in platform logs = personal data outside your retention story | Delete the log line |
| B10 | No account deletion or data export | The first question after "do you comply with RA 10173" | Add the flow, or a documented manual process with a stated turnaround |
| B11 | `/ar` shows marine species and mojibake emoji; `/user` is a legacy console with `stairway_students` | Off-theme artefacts make the project look assembled from two apps | Unlink and delete, or fix the content |
| B12 | No accuracy validation | "How accurate is the scanner?" has no number behind it | Say "not yet validated against a labelled set; that is the next study" - do not invent a figure |

---

## C. Strengths to lead with (do not bury these)

1. **Scan pipeline.** Four-model fallback ladder with an explicit
   last-resort lite model, per-mode calibration caps, confidence clamping,
   60 s timeout matched on the client, and a graceful offline path into the
   vault. That is real engineering, and the fallback story is a good slide.
2. **Cost engineering.** Species lessons are generated once and cached
   globally per species, so the marginal learner costs zero tokens. The
   model ladder exists specifically to stay inside a free tier.
3. **Offline-first.** IndexedDB vault, downloaded lessons, PWA precache with
   the 22 MB APK explicitly excluded from precache - someone thought about
   the failure mode.
4. **Schema breadth.** 23 tables across identity, observations, learning,
   community, moderation, admin and media; RLS on the newer tables, triggers
   for chat and events, realtime channels. `DATABASE_SCHEMA.txt` documents it
   better than most capstones.
5. **Role-separated UX.** Explorer, educator and admin surfaces with distinct
   dashboards, class join codes, analytics and a verification queue.
6. **Privacy-by-design elements that do exist:** consent at signup, no AI key
   in the client bundle (verified), key server-side only, filenames scoped per
   user in storage.

The winning frame: "Here is our threat model, here is what we mitigated,
here is what we deliberately deferred and why." Panels reward that far more
than a claim of being secure.

---

## D. Likely panel questions, with answers

**"Show me the database."**
`DATABASE_SCHEMA.txt` in the repo, plus `supabase/live_schema.sql` for the
executable version. Walk the ERD: users -> sightings -> verification ->
analytics; classes -> enrollments -> progress -> badges.

**"I'm not logged in. What can I see?"**
After A1/A2: "Nothing but the landing page and the map's generalised public
view. Let me show you." Then run the probe live and show the 401. Turning
this into a demo is the single strongest move available to you.

**"Can a student make themselves admin?"**
"No. Roles live in `app_metadata`, which only the service role can write; the
JWT claim is signed. RLS and a security-definer function enforce it server
side; the middleware check is only for routing." Then show the code.

**"How do you stop fake sightings?"**
"Every insert is forced to `status='Pending'` and `user_id=auth.uid()` by a
trigger; only an admin can move it to Verified, and the map only shows
verified points." (True after A6/A7.)

**"Why are you publishing exact locations of endangered species?"**
"We generalise public coordinates to roughly 11 km and hide pending
observations; exact points are admin-only so the verification team can still
validate them."

**"What is your accuracy?"**
"We have not run a labelled validation yet - the architecture supports it,
and that is the next study. What we can show is the calibration and
confidence handling." Never invent a number; a fabricated metric is the
fastest way to lose a defense.

**"What happens if I call your AI endpoint 10,000 times?"**
"Origin allowlist, per-IP rate limit, body-size cap, and the admin-only
intelligence route requires a session. The remaining gap is distributed
abuse across IPs, which needs a shared store like Upstash - documented as a
limitation."

**"Where does the AI key live?"**
"Server-side environment only. We verified zero occurrences of the key
pattern in the client bundle, the static export, and the APK."

**"What happens offline?"**
"Captures go to an IndexedDB vault; the user rescans when online. Nothing
uploads silently, which is what the privacy policy now says."

**"How do you handle deletion requests?"**
Point at the policy section and the flow (button or documented request).

**"What is your business/partnership model?"**
Only claim what you can document. If MBCFI is not a formal partner, say
"designed around MBCFI's published conservation priorities; a formal
partnership is pending."

---

## E. Plan, Tuesday to Saturday

**Tuesday evening (3 h) - stop the bleeding**
- A1: revoke `get_all_users`, add policies to `profiles`, `classes`,
  `user_progress`, revoke `stairway_students`.
- Re-run the anon probes, save the before/after output.

**Wednesday (4 h) - identity and APIs**
- A2: `app_metadata` migration, helper function, 9 code sites, force sign-out.
- A3: guard module, rate limits, origin allowlist, `/api/intelligence` auth.
- A5: relabel or implement the admin actions.

**Thursday (4 h) - integrity and paperwork**
- A6 trigger, A7 coordinate generalisation and map filter.
- A4 privacy policy rewrite.
- A8 schema/policy export, A9 README + git + test plan.

**Friday (3 h) - freeze and rehearse**
- No new features after lunch.
- Full dry run on the deployed URL, timed to 12 minutes.
- Seed the demo: 3-5 community posts, 2 events, 1 class with a join code,
  at least 1 pending sighting for the verification demo, at least 1 verified
  sighting with GPS for the map.
- Run the manual test matrix; screenshot everything.

**Saturday morning**
- One live scan on web and one on the APK to confirm the model chain and
  quota.
- Confirm admin, educator and student logins.
- Confirm the Vercel deployment is warm and the URL has not changed.

---

## F. Demo-day checklist

- [ ] Do not open `/admin/users` until A1 is fixed.
- [ ] Do not open `/ar` or `/user` at all.
- [ ] Have `DATABASE_SCHEMA.txt` and the ERD ready as a slide and a file.
- [ ] Know the live counts: 47 sightings, 39 verified, 8 pending.
- [ ] Phone: APK installed, offline capture pre-tested, charger, hotspot.
- [ ] Backup: screen recording of the full demo, plus local `npm run dev`
      with a hotspotted phone, in case Vercel or the venue Wi-Fi dies.
- [ ] Do not include `.env.local` in the submission folder.
- [ ] Rotate the Gemini key after the defense.

---

## G. Do-not-ship list

1. `.env.local` in any ZIP, slide, screenshot, or repo.
2. The stale `public/BioSight.apk` with cleartext traffic and backup enabled.
3. Any claim of an MBCFI partnership you cannot document.
4. Any accuracy percentage you have not measured.
5. `alert('(Demo Only)')` behind a real user's email address.
6. `stairway_students`, full stop.
