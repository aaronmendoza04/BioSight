# BioSight — Google & Facebook Sign-In Setup

This guide covers the provider/dashboard setup for the Google and Facebook
buttons that are already wired into the BioSight login and sign-up pages.

**The app code is done. The steps below must be completed in the Google Cloud
Console, Meta for Developers, and Supabase Dashboard — they cannot be done from
this repository.**

---

## 1. Values used by BioSight

| Item | Value |
| --- | --- |
| Supabase project URL | `https://ukltxiozqwwkwcvcyebu.supabase.co` |
| Supabase provider callback | `https://ukltxiozqwwkwcvcyebu.supabase.co/auth/v1/callback` |
| Production web app | `https://biosight-psi-beryl.vercel.app` |
| Web OAuth return URL | `https://biosight-psi-beryl.vercel.app/auth/callback` |
| Local development return URL | `http://localhost:3000/auth/callback` |
| Android browser return URL | `https://biosight-psi-beryl.vercel.app/auth/callback?native=1&social=<provider>` |
| Android app hand-off link | `com.biosight.app://auth/callback` |
| Android package / scheme | `com.biosight.app` |

The Supabase provider callback is the URL **Google and Facebook** redirect to.
Supabase then sends the user on to BioSight's `/auth/callback` page.

---

## 2. Google sign-in

### 2.1 Create the Google OAuth client

1. Open the [Google Cloud Console](https://console.cloud.google.com/).
2. Create or select a project (for example, **BioSight**).
3. Open **Google Auth Platform** → **Branding**:
   - App name: `BioSight`
   - User support email: your email
   - Developer contact: your email
   - App logo, privacy policy, and terms URLs can be added later. The privacy
     policy URL is `https://biosight-psi-beryl.vercel.app/privacy`.
4. Open **Audience**:
   - Choose **External**.
   - While testing, keep the app in **Testing** and add your Google account as a
     test user, or publish it when you are ready for public users.
5. Open **Data Access** and make sure these scopes are present:
   - `openid`
   - `.../auth/userinfo.email`
   - `.../auth/userinfo.profile`
6. Open **Clients** → **Create client**:
   - Application type: **Web application**
   - Name: `BioSight Web`
   - Authorized JavaScript origins:
     - `https://biosight-psi-beryl.vercel.app`
     - `http://localhost:3000`
   - Authorized redirect URIs:
     - `https://ukltxiozqwwkwcvcyebu.supabase.co/auth/v1/callback`
7. Click **Create**, then copy the **Client ID** and **Client Secret**.

> The Android app uses this same **Web** client through the system browser. You
> do **not** need a separate Android OAuth client for this browser-based flow.

### 2.2 Enable Google in Supabase

1. Open the [Supabase Dashboard](https://supabase.com/dashboard) → project
   `ukltxiozqwwkwcvcyebu`.
2. Go to **Authentication** → **Providers** → **Google**.
3. Turn **Enable Google** on.
4. Paste the **Client ID** and **Client Secret** from Google.
5. Save.

---

## 3. Facebook sign-in

### 3.1 Create the Meta app

1. Open [Meta for Developers](https://developers.facebook.com/) and log in.
2. Click **My Apps** → **Create App**.
3. Choose the **Authenticate and request data from users with Facebook Login**
   use case (or the Consumer app type, depending on the current Meta UI).
4. Fill in the app name (`BioSight`), contact email, and create the app.
5. Open **Facebook Login** settings:
   - **New Meta dashboard:** open **Use cases** → **Authenticate and request data
     from users with Facebook Login** → **Customize** → **Facebook Login** →
     **Settings**. There is no separate **Products** menu in this layout.
   - **Classic dashboard:** open **Facebook Login** → **Settings**.
   - You can also open
     `https://developers.facebook.com/apps/<APP_ID>/fb-login/settings/`
     directly.
6. In **Facebook Login → Settings**:
   - **Client OAuth login:** On
   - **Web OAuth login:** On
   - **Enforce HTTPS:** On
   - **Valid OAuth Redirect URIs:**
     `https://ukltxiozqwwkwcvcyebu.supabase.co/auth/v1/callback`
   - Save changes.
7. Open **App Settings** → **Basic**:
   - App Domains: `biosight-psi-beryl.vercel.app`
   - Privacy Policy URL: `https://biosight-psi-beryl.vercel.app/privacy`
   - User Data Deletion: add a URL or instructions if Meta requires one for
     your app.
   - Copy the **App ID** and **App Secret**.
8. Open the **Authenticate and request data from users with Facebook Login** use
   case → **Permissions** and make sure `public_profile` and `email` are both
   added and marked ready.

### 3.2 Enable Facebook in Supabase

1. Supabase Dashboard → **Authentication** → **Providers** → **Facebook**.
2. Turn **Enable Facebook** on.
3. Paste the **App ID** and **App Secret**.
4. Save.

### 3.3 Development mode caveat

A new Facebook app starts in **Development** mode. Only accounts with a role on
the app (Admin, Developer, or Tester) can sign in. Add testers under **App Roles**
→ **Roles**.

For public users you must switch the app to **Live** and complete Meta App Review
for the `email` permission. Until then, the app shows a friendly error instead of
a broken redirect.

---

## 4. Supabase Auth URL configuration

In the Supabase Dashboard go to **Authentication** → **URL Configuration**:

- **Site URL:** `https://biosight-psi-beryl.vercel.app`
- **Redirect URLs** — add these:
  - `https://biosight-psi-beryl.vercel.app/auth/callback`
  - `http://localhost:3000/auth/callback`

If you use a Vercel preview domain, add its `/auth/callback` URL too.

The Android app now starts its OAuth flow at the normal HTTPS callback
(`/auth/callback?native=1&social=<provider>`), so the HTTPS entry above covers
it. Supabase strips query strings before matching the allow list, so
`?native=1` matches the plain `/auth/callback` entry.

`com.biosight.app://auth/callback` is now only the link the callback page uses
to hand control back to the app. It is not a Supabase redirect target anymore,
so adding it to the allow list is optional. Keeping it does no harm and remains
useful if the flow is ever changed back to a direct redirect.

---

## 5. Android app

The app already contains:

- `@capacitor/browser` — opens Google/Facebook in the system browser.
- `@capacitor/app` — receives the `com.biosight.app://` return link.
- `src/components/NativeOAuthBridge.js` — exchanges the OAuth code for a session.
- `android/app/src/main/java/com/biosight/app/MainActivity.java` — forwards warm
  deep links directly into the WebView as a fallback.
- An intent filter in `android/app/src/main/AndroidManifest.xml`.

After pulling these changes, run:

```bash
npm install
npx cap sync android
```

Then rebuild the APK as usual (Android Studio or your Gradle build). `cap sync`
installs the two new native plugins and copies the latest web build into the
Android project.

### How the Android flow works

1. The student taps **Continue with Google/Facebook** in the app.
2. Supabase's authorize URL opens in Chrome Custom Tabs (the system browser).
3. Google/Facebook redirects to Supabase, then Supabase redirects to the normal
   HTTPS page:
   `https://biosight-psi-beryl.vercel.app/auth/callback?native=1&social=<provider>&code=...`
4. The HTTPS callback page **does not** exchange the code in Chrome. It shows
   **Finish in the BioSight app** with an **Open BioSight** button and builds
   `com.biosight.app://auth/callback?code=...`. It also tries an automatic
   hand-off after a short delay, but the button is the reliable path because
   some Android Chrome versions block custom-scheme navigation that is not a
   direct user action.
5. Android opens BioSight (or brings the existing app forward). `MainActivity`
   injects the link into the WebView through the `biosight:oauth` event and
   `window.__BIOSIGHT_OAUTH_URL__`; `@capacitor/app` also delivers it through
   `appUrlOpen`. `NativeOAuthBridge` de-duplicates the copies and exchanges the
   PKCE code with the same Supabase client instance the login page used.
6. After the exchange the app reloads its shell at `/` instead of changing
   screens inside the current page. The root page reads the saved session and
   sends the user to their role home (dashboard, educator, or admin). This is
   the same path as a cold start and avoids mounting the dashboard while the
   auth client is still settling. The consumed code is remembered in
   `sessionStorage`, so the reload cannot exchange the same one-time code again.
   As a fallback, the login and sign-up screens also redirect themselves when
   they mount with a saved session.

The system browser does not share the app's WebView session, so the PKCE code
verifier stays in the app's local storage. The app and the login screen must use
the shared `createAppSupabaseClient()` singleton — otherwise the verifier is
stored by one client and looked up by another.

> **Why not redirect straight to `com.biosight.app://`?** A server-side 302 from
> Supabase directly into a custom scheme is intermittently blocked by Android
> Chrome/Custom Tabs. The app then opens, but the callback URL never arrives and
> the login screen stays on “Connecting to Google…”. The HTTPS hand-off page
> keeps Chrome in control until the explicit tap, which is reliable.

Keep `src/utils/oauth.js`, the callback page, and the Android intent filter in
sync if the scheme or path ever changes. The Supabase allow list only needs the
HTTPS `/auth/callback` entry for this flow.

---

## 6. Profile pictures

Supabase stores the provider profile in the auth user's metadata:

- `full_name` → display name
- `avatar_url` → profile photo URL

BioSight already reads both:

- `src/app/profile/page.js` (large profile header)
- `src/app/settings/page.js` (settings preview)
- `supabase/profile_avatars.sql` → `get_user_avatars()` for community posts and
  class chat

So Google/Facebook photos appear automatically after the first sign-in.

### Limitations

- **Google** usually provides an approximately 96×96 photo. It is generally
  stable, but it can change or stop working if the user changes/removes their
  Google photo.
- **Facebook** usually provides a 50×50 photo, and Meta documents that
  profile-picture URLs **expire**. The photo may look soft, and can eventually
  stop loading.
- The UI now falls back to the user's emoji or initial if a remote photo fails.
- Students can always upload a custom photo in **Settings → Edit Profile**. That
  stored copy is permanent and high resolution.
- If you want permanent high-resolution social photos, the next step would be to
  download the provider photo server-side on first sign-in and upload it to
  Supabase Storage. That is not implemented yet because it needs provider API
  access and additional storage cleanup logic.

---

## 7. Testing checklist

- [ ] Google sign-up creates a new BioSight account and lands on `/dashboard`.
- [ ] Google sign-in for an existing Google account signs into the same account.
- [ ] The Google display name and photo appear on `/profile`.
- [ ] A Facebook tester account can sign in while the Meta app is in Development
      mode.
- [ ] An existing email/password account using the same verified email is linked
      to the social identity instead of creating a duplicate (Supabase behavior).
- [ ] The Android app opens the system browser, shows **Finish in the BioSight
      app**, returns when **Open BioSight** is tapped, and lands on `/dashboard`.
- [ ] Cancelling the provider screen shows a friendly message rather than a
      blank page.
- [ ] If a provider is disabled in Supabase, the login page explains what to do.

Suggested test commands:

```bash
npm run dev
# In a second terminal, after a production build:
npx cap sync android
```

For the deep link, after installing the APK you can verify Android recognizes it:

```bash
adb shell am start -a android.intent.action.VIEW \
  -d "com.biosight.app://auth/callback?code=test"
```

The app should open and show the friendly sign-in error page (because `test` is
not a real code).

---

## 8. Troubleshooting

| Symptom | Fix |
| --- | --- |
| `provider is not enabled` | Enable Google/Facebook in Supabase → Authentication → Providers. |
| `redirect_uri_mismatch` | The provider's authorized redirect URI must exactly match `https://ukltxiozqwwkwcvcyebu.supabase.co/auth/v1/callback`. |
| Facebook says **App not setup** | Add the account as a Tester/Developer/Admin, or switch the Meta app to Live. |
| Facebook email is missing | Add the `email` permission in the Meta app's Authentication use case. |
| Supabase says redirect URL is not allowed | Add `/auth/callback` for the exact domain in Supabase → Authentication → URL Configuration. |
| Android stays on **Connecting to Google…** | Install the latest APK from the Download page. The fixed flow returns to the HTTPS callback page first. If it still happens, the installed build is older than the HTTPS hand-off change. |
| Android returns to the login page and the spinner stops, but the account is signed in after reopening the app | Install the latest APK. The bridge now reloads the app shell after the exchange so the root session check sends the user to the role home; the login and sign-up pages also redirect themselves when a session already exists. |
| Dashboard shows only the green header and white skeleton after signing in | Install the latest APK. The old flow mounted the dashboard in the middle of the PKCE exchange; the new flow finishes with a full app-shell reload. The dashboard also clears its loader after a stalled first fetch. |
| Android opens the browser but **Open BioSight** does nothing | Rebuild with `npx cap sync android` and reinstall. Confirm the `com.biosight.app://auth/callback` intent filter is in the installed manifest. Test the link directly with the `adb` command below. |
| Android returns to the login page with a sign-in error | The app received the link but the PKCE exchange failed. Start the flow again from the app; do not open the provider URL on a different device/browser. |
| `PKCE code verifier not found` | Start the flow again from the BioSight login screen in the same app/browser. Do not open the provider URL on another device. |
| Social photo is broken later | Facebook URLs expire. Upload a custom photo in Settings, or implement server-side avatar mirroring. |
| Existing user gets a second account | Supabase normally auto-links same verified email. Check the email returned by the provider and the Supabase identity settings. |

---

## 9. Security notes

- The Google Client Secret and Facebook App Secret belong **only** in the
  Supabase Dashboard. Never commit them to `.env.local` or the repository.
- No Supabase service-role key is needed for this flow.
- The app never stores provider access tokens for later API calls; it only keeps
  the normal Supabase session.
- `next` redirect parameters are restricted to same-site relative paths to avoid
  open redirects.
