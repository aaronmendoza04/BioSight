# BioSight Alignment Audit — Chapters 1–3 vs. Current App (Post-Alignment)

**Prepared:** 19 November 2026  
**Revision 1 completed:** 19 November 2026  
**Revision 2 checked:** 22 November 2026  
**Revision 3 checked:** 24 November 2026  
**Original paper (untouched):** `public/BioSigh1.docx`  
**Current aligned paper:** `public/BioSigh1_Aligned2.docx` (revision 3 — content revised 24 November 2026)  
**Prior aligned copy:** `public/BioSigh1_Aligned.docx` (revision 1)  
**Change log:** `docs/PAPER_ALIGNMENT_CHANGELOG.md`  
**Baseline:** `public/Capstone Papers.pdf`, Chapters 1–3. Chapter 4 was used only for screen/feature descriptions (Figures 13–33), not as a second requirements list.  
**App audited:** current workspace (`C:\Users\Admin\Documents\Capstone\ecosphere`)  
**Method:** paper text extraction, page/route/component inventory, targeted source review, and comparison of each functional/security claim against the implementation.  
**Scope note:** literature review, Agile/UTAUT methodology, the 50-respondent survey, Gantt chart, and implementation plan are research content, not app features. They are excluded from the gap lists.  
**Code note:** the alignment edited only the paper. Application code was not changed.

---

## Executive summary

The app is **substantially aligned with the core product described in Chapters 1–3**. The four-mode AI scanner, BioBot tutor, AI-generated species courses, 3-question quizzes, class codes and class chat, community/events, Leaflet map, admin verification queue, analytics, and maintenance mode all exist and broadly match the Chapter 4 screens.

The paper-side defense risk was **not missing screens**. It was a set of claims that were stronger than the implementation. Revision 1 (`public/BioSigh1_Aligned.docx`) corrected those claims through **75 paragraph replacements and 6 inserted paragraphs**. Revision 2 (`public/BioSigh1_Aligned2.docx`) retains those corrections and tightens the remaining wording around XP, Jitsi sessions, donations, reports, RLS, and administrator descriptions. Revision 3 (`public/BioSigh1_Aligned2.docx`) then added the core-feature wording for the app’s “Learn more about this species” deeper-species information action and removed the inserted “Additional Implemented Features” subsection. The original file remains untouched. See **Revision 2 review**, **Revision 3 review** below, and `docs/PAPER_ALIGNMENT_CHANGELOG.md`.

The remaining risk is **app-side and demo-side**:

1. **Admin registration and role trust** — `/admin/login` exposes a public “Register new admin device” path with a hard-coded client-side access code, and authorization trusts `user_metadata.role`. Revision 2 removes the access-code claim from the login/security descriptions and no longer claims invite-only access; Revision 3 removes the “Additional Implemented Features” subsection entirely, so no residual access-code sentence remains in the paper. The app-side public registration and `user_metadata.role` trust issue remains the highest-risk finding.
2. **RLS coverage** — the repo contains policies for only some tables. Revision 2 scopes the Chapter 3 survey item to “supported modules,” but Chapter 4 Table 11 still carries the original wording, and the core tables still need verification in the Supabase dashboard.
3. **`get_all_users`** — the RPC definition is not in the repo. Confirm `SECURITY DEFINER` plus an explicit admin check.
4. **Pending sightings on the public map** — the app includes them, and the aligned paper states this in the Data Verification description. This is a policy/privacy decision for MBCFI, not a wording mismatch.
5. **Quiz “+XP” display** — the lesson result screen shows XP that is not persisted to profile XP. Revision 2 now says “scan-derived XP” and “session-level quiz feedback,” so the paper no longer implies quiz XP persists; the app/demo inconsistency remains.
6. **Screenshots and diagrams** — the 42 embedded media files are unchanged from revision 1 and may still show SQLite, Gemini 2.5, heatmaps, Google-only sign-in, or streak labels.

**Recommended strategy:** treat the paper as aligned, finish the P0 security hardening, verify RLS/RPC behavior, and refresh any screenshot that visibly contradicts the revised text. Building SQLite sync, iOS, heatmaps, or a full LMS before the defense is not realistic.

---

## Post-alignment update and resolution register

The **Paper claim** and **App reality** columns preserve the pre-edit audit trail. The **Status** and **Defense action** columns have been updated to show whether revision 2 resolved the claim; the register below summarizes the original Part B findings. App-side actions remain open where noted.

| # | Original finding | Resolution in `BioSigh1_Aligned2.docx` | Remaining app-side action |
|---|---|---|---|
| 1 | SQLite offline caching | Replaced everywhere with an IndexedDB image vault. | None for the paper. |
| 2 | Automatic metadata sync on reconnect | Explicitly says there is no automatic metadata queue; the user re-scans when online. | None; a real queue would be future work. |
| 3 | Strict RBAC / admin-only access | Role-based route guards; RLS described for class chat, community events, and species academy. Revision 2 removes the access-code claim from the login/security description; Revision 3 removes the Additional Implemented Features subsection, so no residual access-code sentence remains in the paper. | **P0:** stop trusting `user_metadata.role`; harden admin provisioning. |
| 4 | Automated cloud backups | Removed; backups are described as platform-level, not an app feature. | Verify the Supabase plan if asked. |
| 5 | iOS support | Removed; Android APK + web/PWA only. | None. |
| 6 | Heatmaps | Replaced with Leaflet markers and popups. | None. |
| 7 | Safe/alert zones | Removed. | None. |
| 8 | Verified-only map | Paper now states Pending sightings remain visible with a Pending status. | Decide whether to keep pending visibility or filter to Verified and update the paper. |
| 9 | Integrated donation portal | External MBCFI online donation page for GCash/PayPal plus bank details; revision 2 explicitly excludes in-app payment processing and donor record management. | None. |
| 10 | Comprehensive/spatial reports | AI-assisted ecosystem intelligence report plus CSV export; revision 2 explicitly excludes a persistent report archive. | A PDF report archive remains future work. |
| 11 | In-app live lecture hosting | External Jitsi Meet launcher in a separate browser window plus persistent class chat. | Embedded video/attendance remains future work. |
| 12 | Manage roles / ban users | Role display and filtering only. Revision 2 explicitly labels “Make Admin” and “Ban User” as demonstration placeholders. | Implement server-side actions if desired. |
| 13 | Educators validate observations | Administrators validate; educators monitor class analytics. | None. |
| 14 | Leaderboards | Removed from the glossary and claims. | None. |
| 15 | Personal streak counts | Removed from the dashboard; computed badges remain on the profile. | None. |
| 16 | Weekly scan activity on the user dashboard | Removed; the dashboard shows XP/level, Daily Expeditions, and recent sightings. | None. |
| 17 | Bilingual interface | English UI with bilingual facts and local names. | None. |
| 18 | Confidence-only review routing | All AI and community submissions are Pending; confidence scores guide review. | None. |
| 19 | Daily active users | “Daily contributing explorers.” | None. |
| 20 | Gemini 2.5 | Gemini 3.x Flash/Flash-Lite fallback chain. | Admin settings label still reads Gemini 2.5. |
| 21 | Persisted badge unlocks | 15 achievement badges computed from activity. | None. |
| 22 | Quiz XP consistency | Revision 2 uses “scan-derived XP and leveling” and “session-level quiz feedback,” so the paper does not claim quiz XP is persisted. | Fix or remove the lesson-result “+XP” display. |
| 23 | Verified educator accounts | Self-service educator signup documented; no verified-account claim. | Optional approval flow. |
| 24 | Offline-ready access tokens | Session persistence wording. | None. |

**Also added to the paper (later removed):** an “Additional Implemented Features” subsection covering the privacy policy, notification center, avatars and App Sounds, species catalog/detail pages, admin scan edit/delete, CSV export, likes/reporting/share, manual quizzes, admin profile/password settings, APK/PWA distribution, and educator self-signup. **Revision 3 removed this subsection** and instead added the core-feature wording for the app’s “Learn more about this species” deeper-species information action to the Chapter 1 objective and Chapter 3 core-feature text.

**Intentionally omitted:** the orphan AR viewer and the Stairway Foundation student directory, both outside the paper’s documented scope.

### Revision 2 review (22 November 2026)

`public/BioSigh1_Aligned2.docx` was checked against revision 1. The package is valid: **54 package files (53 OPC parts), 42 media files (all byte-identical to revision 1), 100 pages, 11,289 words.** It retains every revision 1 correction and adds the following:

| Area | Revision 2 change | Audit effect |
|---|---|---|
| Objectives and scope | Qualifies GPS geotagging as “when online”; uses “scan-derived XP and leveling” and “session-level quiz feedback”; describes external Jitsi Meet launchers, official MBCFI donation links, and no in-app donation management. | **C4 resolved in paper**; D6/E4/F8 wording tightened. |
| Exclusions | Adds in-app payment processing and native video recording to the excluded scope. | E4 and D6 boundaries are now explicit. |
| Table 2 | Jitsi sessions are “in a separate browser window”; donations explicitly exclude in-app payment/donor records; map lists safe/alert counts and “refresh support”; reports are AI-assisted with CSV and “no persistent report archive.” | **D6, E4, F8 resolved in paper.** Map now understates real-time refresh, which is safe. |
| Software/design sections | Splits the software interface into two paragraphs; names `offlineVault`; repeats external Jitsi/donation behavior and marker-based mapping. | No new overclaim; improves traceability. |
| Security section | Removes the access-code registration claim from the login/security description; says administrative access uses role-checked route guards plus `/admin/login`; softens maintenance mode to “can restrict non-administrative system access.” | **H3 mostly resolved in paper**; a residual access-code sentence remains in Additional Features, and app-side public registration/role trust remain P0. |
| RLS survey item | Changes Chapter 3 item 4.2 to “access controls and RLS policies on supported modules (such as class chat, community events, and species academy).” | **H4 partly resolved**; Chapter 4 Table 11 item 4.2 still has the unrestricted wording, and core-table RLS verification is still required. |
| Admin login description | No longer says “register a new administrator account using an access code”; now describes sign-in fields, a restricted-access notice, and route-level checks. | **H3 login description resolved**; the residual access-code sentence in Additional Features remains. |
| User management | Explicitly says “Make Admin” and “Ban User” are demonstration placeholders; “Add Admin” navigates to the login/registration page. | **G4 resolved in paper**; G3 claim narrowed but app registration remains public. |
| Admin dashboard | Replaces “active explorers” with “contributing explorers.” | **F6 resolved in paper.** |
| AI Intelligence | Removes the fixed “38” sample count and keeps report scope illustrative. | F7 cleanup; no new claim. |
| Map description | Uses “mapped sighting details” and “verification status”; Data Verification explicitly says pending sightings remain visible with a Pending status. | **F3 resolved in paper**; the map-visibility policy decision remains. |
| Formatting | Fixes “Web Browse” to “Web Browser,” moves the Table 4 caption above the table, and splits one long paragraph. | No audit effect. |

**Still open after revision 2**

- Public admin self-registration, the hard-coded client-side access code, and `user_metadata.role` trust remain app-side P0 issues.
- RLS on core tables and the `get_all_users` RPC still need Supabase verification.
- The lesson-result “+XP” display still contradicts persisted profile XP.
- The admin settings label still reads “Gemini 2.5.”
- Chapter 4 Table 11 item 4.2 still uses the original unrestricted RLS wording while Chapter 3 item 4.2 is scoped to supported modules.
- Screenshots and diagrams are unchanged; any image showing SQLite, heatmaps, zones, Google-only sign-in, “Gemini 2.5,” or streak labels still needs retaking.

### Revision 3 review (24 November 2026)

`public/BioSigh1_Aligned2.docx` was checked against revision 2. The package is valid: **54 package files (53 OPC parts), 42 media files (all preserved), 98 pages, 11,097 words.**

| Area | Revision 3 change | Audit effect |
|---|---|---|
| Deeper species information | Adds “Learn more about this species” core-feature wording to the Chapter 1 objective and Chapter 3 AI scanner feature. | The app feature gap previously covered by the removed additional block is now addressed in core text; no missing-feature entry remains for it. |
| Additional Implemented Features | Removes the inserted subsection (heading, content paragraphs, trailing empty paragraph). | **Resolved in paper:** the residual access-code sentence no longer appears; the P1 cleanup item is satisfied. |

**Still open after revision 3**

- Public admin self-registration, the hard-coded client-side access code, and `user_metadata.role` trust remain app-side P0 issues.
- RLS on core tables and the `get_all_users` RPC still need Supabase verification.
- The lesson-result “+XP” display still contradicts persisted profile XP.
- The admin settings label still reads “Gemini 2.5.”
- Chapter 4 Table 11 item 4.2 still uses the original unrestricted RLS wording while Chapter 3 item 4.2 is scoped to supported modules.
- Screenshots and diagrams are unchanged; any image showing SQLite, heatmaps, zones, Google-only sign-in, “Gemini 2.5,” or streak labels still needs retaking.

---

## Status legend

| Status | Meaning |
|---|---|
| **Aligned** | The app implements the claim as a user-facing feature. Minor implementation differences do not change the outcome. |
| **Partial** | The feature exists but is narrower, differently implemented, or described more strongly in the paper. |
| **Missing** | No app implementation was found. |
| **Verify** | The claim depends on Supabase configuration or SQL that is not fully represented in the repo. Must be checked in the dashboard. |
| **Undocumented** | The app has the feature, but Chapters 1–3 do not describe it. Not automatically a defect; decide whether to document, hide, or remove. |
| **Resolved in paper** | The original paper claim was inaccurate or overclaimed; revision 2 now uses defensible wording. App code was not changed. |

> **Reading the matrix:** the “Paper claim” and “App reality” columns describe the original paper and the app as audited. Statuses marked **Resolved in paper** mean revision 2 changed the wording; the app-side caveats in the action column still apply. For the final paper, use `public/BioSigh1_Aligned2.docx`.

---

## 1. Claim-by-claim alignment matrix (original claims, updated status)

### A. Core AI and field capture

| ID | Paper claim (source) | App reality (evidence) | Status | Defense action |
|---|---|---|---|---|
| A1 | Four scan modes: Species, Scat, Sound, Footprint (Ch. 3 Table 2; Ch. 4 Fig. 26) | Four modes are exposed in `src/app/scanner/page.js`; `src/app/api/scan/route.js` accepts image/audio and mode-specific prompts. | **Aligned** | Demo all four. State that sound analysis needs connectivity. |
| A2 | Gemini zero-shot LMM returns species match, confidence score, conservation status (Ch. 3 Table 2; Ch. 1 Objectives) | `src/app/api/scan/route.js` calls Gemini 3.x models with a fallback chain and returns calibrated confidence, conservation status, local name, and facts. | **Aligned** | Paper now says Gemini 3.x; update the admin settings label to match (see I6). |
| A3 | Bilingual ecological facts (English and Tagalog) and local names (Ch. 1 Objectives; Ch. 3 Table 2) | Scanner/API return English and Tagalog fun facts plus local names; species lessons carry local names. UI itself is English. | **Aligned (content)** | If the panel reads “bilingual interface” literally, clarify: bilingual facts, English UI. |
| A4 | GPS geotagging, Supabase Storage upload, PostgreSQL metadata (Ch. 3 Table 2; Ch. 3 Technical Background) | Scanner requests geolocation, reverse-geocodes, uploads image to Supabase Storage, and inserts a `sightings` row with GPS, notes, species, status, and user data. | **Aligned** | No change. Show a saved sighting with coordinates. |
| A5 | Offline field operation / offline-first capture (Ch. 1 Scope; Ch. 3 Table 2) | Offline capture saves the **image only** to an IndexedDB vault (`src/utils/offlineVault.js`); GPS/notes/metadata are not queued. Sound analysis is blocked offline. | **Resolved in paper** | Aligned copy now says “offline image vault for deferred scanning; AI and cloud save require connectivity.” |
| A6 | BioBot conversational AI tutor (Ch. 3 Table 2; Ch. 4 Fig. 28) | `src/app/chat/page.js` calls `/api/chat`, which uses Gemini Flash-Lite with conversation history. | **Aligned** | No change. |

### B. Offline storage and data persistence

| ID | Paper claim (source) | App reality (evidence) | Status | Defense action |
|---|---|---|---|---|
| B1 | Client-side **SQLite** caching (Ch. 1 Scope; Ch. 3 Software Interface; Ch. 3 Technical Background; Ch. 3 Table 4) | No SQLite dependency or native SQLite plugin. Offline storage is `idb-keyval` / IndexedDB (`src/utils/offlineVault.js`, `src/utils/offlineLessons.js`). | **Resolved in paper** | Aligned copy replaces SQLite with IndexedDB throughout. |
| B2 | Offline field observations are recorded locally and **automatically synchronized** to Supabase on reconnect (Ch. 3 Table 2; Ch. 1 Scope) | No metadata queue and no sync worker. The vault stores `{id, image, name, date}` only; the user must manually open the vault and re-scan when online. | **Resolved in paper** | Aligned copy says the image vault supports deferred scanning and that there is no automatic metadata synchronization queue. |
| B3 | Offline library / downloadable field courses (Ch. 4 Fig. 30) | `src/utils/offlineLessons.js` stores full lessons and quizzes in IndexedDB; `/downloads` reads and scores them offline. | **Aligned** | Demo airplane-mode lesson reading and quiz scoring. |
| B4 | Offline quizzes and cached learning data (Ch. 4 Fig. 30) | `saveOfflineQuizResult` stores the attempt locally; the offline reader scores without Supabase or the AI endpoint. | **Aligned** | No change. |
| B5 | Supabase PostgreSQL + Storage as the centralized cloud layer (Ch. 3 Software Interface; Ch. 3 System Architecture) | Supabase Auth, Postgres tables, and Storage are used throughout. | **Aligned** | No change. |
| B6 | Automated cloud database backups (Ch. 3 Security Requirements) | No app-level backup feature or repo evidence. Supabase may provide platform backups depending on plan, but this is not demonstrated in the app. | **Resolved in paper** | Aligned copy removes the in-app backup claim and says any backup policy is configured at the Supabase platform level. |

### C. Learning and gamification

| ID | Paper claim (source) | App reality (evidence) | Status | Defense action |
|---|---|---|---|---|
| C1 | Auto-generated species field courses (Ch. 3 Table 2; Ch. 4 Fig. 28) | `/api/species-lesson` uses Gemini, caches results in `species_lessons`, and the education/species pages load them. | **Aligned** | No change. |
| C2 | Interactive 3-question quizzes with a 2/3 pass mark (Ch. 3 Table 2; Ch. 4 Fig. 28) | Species lessons generate exactly 3 questions; `SPECIES_QUIZ_LENGTH = 3`; the app records the score and awards a Species Expert badge at 2/3. | **Aligned** | State the pass rule if asked. |
| C3 | Structured conservation learning modules (Ch. 3 Table 2) | `/education` lists modules/species courses; `/admin/content` manages modules, lessons, and quiz batches. | **Aligned** | No change. |
| C4 | XP leveling and gamified progression (Ch. 1 Objectives; Ch. 3 Table 2; Ch. 4 Fig. 25) | `src/app/profile/page.js` computes `totalXp = scanCount * 10` and `level = floor(scanCount / 5) + 1`. The lesson page displays “Earned +X XP,” but that quiz XP is **not persisted** into the profile total. | **Resolved in paper (app UI caveat)** | Revision 2 says “scan-derived XP and leveling” and “session-level quiz feedback.” The lesson-result “+XP” display remains an app-side fix. |
| C5 | Daily Expeditions (Ch. 1 Objectives; Ch. 3 Table 2; Ch. 4 Fig. 25) | Dashboard has two daily tasks: submit 2 scans and complete 1 learning item (`src/app/dashboard/page.js`). | **Aligned** | It is thin but real. Say “two daily expedition tasks,” not a large quest system. |
| C6 | 15 unlockable milestone badges (Ch. 1 Objectives; Ch. 3 Table 2; Ch. 3 Development) | Profile defines 15 achievement badges (`first`, `explorer5/10`, `species5/10`, `verified3`, `community1/5`, `learner1/5`, `species_expert`, `perfect`, `streak3`, `class1`, `level5`). Most are computed client-side from activity; the species-specific Species Expert badge is also persisted in `species_expert_badges`. | **Aligned (computed)** | If asked, say “computed from activity” rather than “persisted unlock records,” except for Species Expert. |
| C7 | Leaderboards (Ch. 1 Definition of Terms) | No leaderboard page, component, or query. Only the word “ranking” appears in AI prompt text. | **Resolved in paper** | Removed from the glossary and claims. |
| C8 | Personal streak counts / tracking learning streaks (Ch. 4 Fig. 25 description) | Only a 3-day streak **achievement** exists. There is no live streak counter and no daily streak calculation. | **Resolved in paper** | Dashboard streak claim removed; computed badges remain on the profile. |
| C9 | Weekly scan activity on the user dashboard (Ch. 4 Fig. 25 description) | Dashboard shows recent sightings, XP/level, and daily expedition progress, but no weekly activity chart. The **admin** dashboard has activity charts; the user dashboard does not. | **Resolved in paper** | Removed from the user-dashboard description. |
| C10 | Admin learning analytics: completions, perfect scores, average accuracy, search/filter (Ch. 4 Fig. 15) | `/admin/progress` computes total completions, perfect scores, average accuracy, and supports search and score filters. | **Aligned** | No change. |
| C11 | Educator roster/quiz analytics (Ch. 3 Table 2; Ch. 4 Fig. 30) | `/educator/class` shows students, total scans, lessons read, quizzes completed, per-student reports, and class chat. Note: “Quizzes Passed” counts completed quiz materials, not strictly passed scores. | **Aligned (minor label caveat)** | If asked, say “quizzes completed”; or change the label to “Quizzes Completed.” |

### D. Educator Command Center

| ID | Paper claim (source) | App reality (evidence) | Status | Defense action |
|---|---|---|---|---|
| D1 | Create virtual classrooms with 6-character join codes (Ch. 3 Table 2; Ch. 4 Fig. 29) | `/educator` creates classes and generates a 6-character alphanumeric code (`generateClassCode`). | **Aligned** | No change. |
| D2 | Enroll students via code / manage roster (Ch. 3 Table 2) | Join flow writes `class_enrollments`; `/educator/class` lists and removes students. | **Aligned** | Verify RLS on `class_enrollments` (see H4). |
| D3 | Automated class group chat (Ch. 3 Table 2; Ch. 4 Fig. 32) | `ClassChat` is scoped to `class_id`; students and educator share the room. | **Aligned** | Verify `class_chat.sql` policies are applied. |
| D4 | Track roster and quiz analytics (Ch. 3 Table 2; Ch. 4 Fig. 30) | Educator class page shows total scans, lessons read, quizzes completed, and per-student progress reports. | **Aligned** | No change. |
| D5 | Curriculum builder: modules, lessons, files, AI-generated quizzes, visible only to enrolled students (Ch. 4 Fig. 31) | `/educator/class` supports modules, manual/AI quizzes, materials, and previews. Visibility is enforced in the UI; RLS must enforce it at the database. | **Aligned (verify isolation)** | Verify `classes`, `class_materials`, and `class_enrollments` RLS policies. |
| D6 | Live virtual lecture hosting: screen share, present documents, talk in real time (Ch. 1 Scope; Ch. 3 Table 2; Ch. 4 Fig. 33) | Both class pages open `https://meet.jit.si/BioSight-Class-${classId}` in a new window. Jitsi supports screen share/audio/video, but there is no embedded player, attendance tracking, or in-app recording. | **Resolved in paper** | Revision 2 says external Jitsi Meet launcher in a separate browser window plus persistent class chat. |
| D7 | Researchers/educators validate observations (Ch. 3 Use Case description) | Observation verification is **admin-only** (`/admin/verification`). Educators see class analytics but not the verification queue. | **Resolved in paper** | Paper says administrators validate; educators monitor class analytics. |
| D8 | Secure educator access parameters / verified educator accounts (Ch. 4 Educator Portal description) | Educator signup self-declares `role: 'educator'`; there is no approval or institution verification. | **Resolved in paper** | Paper documents self-service educator signup and does not claim verified accounts. |

### E. Community, events, and donations

| ID | Paper claim (source) | App reality (evidence) | Status | Defense action |
|---|---|---|---|---|
| E1 | Admin-reviewed community feed; posts visible only after approval (Ch. 3 Table 2; Ch. 4 Fig. 29) | `/community` filters `status = 'Verified'` for the public feed and shows the user’s own `Pending` posts separately. `/admin/verification` approves/rejects. | **Aligned** | No change. |
| E2 | Posts, comments, likes, reports (Ch. 4 Fig. 29) | Community page supports posts, likes, comments, and reporting; `/admin/reports` handles reported comments. | **Aligned** | Likes are not explicitly in the paper; harmless. |
| E3 | Conservation volunteer events, signups, capacity/roster (Ch. 3 Table 2; Ch. 4 Fig. 20) | Community events and `event_volunteers` support signups; admin events page manages events and participants. | **Aligned** | Verify capacity-limit display if the panel asks. |
| E4 | Integrated Support Us donation portal with GCash, PayPal, bank transfer (Ch. 3 Table 2; Ch. 4 Fig. 31) | `/donate` is an information page: “Proceed to Payment” opens MBCFI’s official donation page; manual Metrobank/BPI details are shown. No in-app payment processing or donation records. | **Resolved in paper** | Paper says external MBCFI online donation page; revision 2 explicitly excludes in-app payment processing and donor record management. |
| E5 | Admin manages support/donation channels (Ch. 1 Objectives) | No admin donation/donor management page or table. | **Resolved in paper** | Paper no longer claims administrative donation management. |

### F. Map, analytics, and reporting

| ID | Paper claim (source) | App reality (evidence) | Status | Defense action |
|---|---|---|---|---|
| F1 | Interactive Leaflet GIS map with color-coded threat markers (Ch. 3 Table 2; Ch. 4 Fig. 27) | `src/components/MonitoringMap.js` uses react-leaflet; Safe = green, otherwise rose; popups show species/status. | **Aligned** | No change. |
| F2 | Species distribution **heatmaps** and **safe versus alert zones** (Ch. 1 Scope; Ch. 3 Table 2; Ch. 3 Software Interface; Ch. 4 Fig. 27) | No heatmap layer and no zone polygons. The app shows markers and safe/alert counts. | **Resolved in paper** | Paper now describes color-coded safe/alert markers, counts, refresh support, and popups with verification status. No heatmap or zone claim remains. |
| F3 | Map shows **verified** data points in real time (Ch. 4 Fig. 27) | `/map` selects all sightings with GPS, **including `Pending`**. The community feed filters Verified, but the map does not. | **Resolved in paper (policy decision remains)** | Paper now states that pending sightings remain visible with a Pending status. Decide whether to keep that policy or filter the map to Verified and re-edit the Data Verification paragraph. |
| F4 | Real-time map updates (Ch. 3 System Architecture; Ch. 4 Fig. 27) | `useRealtimeRefresh` subscribes to `sightings` and refreshes the map. | **Aligned** | No change. |
| F5 | Admin dashboard metrics, daily field submissions, active users, events (Ch. 4 Fig. 14) | `/admin` has total active explorers, total scans, endangered findings, pending verification, Recharts Area/Bar charts, recent scans, and events. | **Aligned** | No change. |
| F6 | “Daily active users” (Ch. 3 Development; Ch. 4 Fig. 14) | The chart computes unique `user_id`s who submitted scans per day. That is “daily contributing explorers,” not all users active in the app. | **Resolved in paper** | Paper now says “daily contributing explorers.” |
| F7 | AI Intelligence: verified logs → spatial movement and human–wildlife conflict reports; hotspots, risks, recommendations (Ch. 4 Fig. 19) | `/admin/intelligence` fetches verified sightings (`common_name`, `danger_level`, `location`, `created_at`), calls Gemini, and renders executive summary, hotspots, conflict alerts, and recommendations. It uses location labels, not GPS trajectories. | **Aligned (narrative, not GIS trajectory analysis)** | Paper now says AI-assisted narrative report from verified field logs; it does not claim spatial-trajectory analysis. |
| F8 | Comprehensive conservation reports for MBCFI; structured analytical reports (Ch. 1 Objectives; Ch. 3 Table 2; Ch. 3 System Overview) | AI narrative report + admin dashboard CSV export. The AI report is held in component state; no PDF/CSV export from the report page, no reports table/archive. | **Resolved in paper** | Paper now says AI-assisted ecosystem intelligence report plus CSV dashboard export, with no persistent report archive. |

### G. Administration and moderation

| ID | Paper claim (source) | App reality (evidence) | Status | Defense action |
|---|---|---|---|---|
| G1 | Admin dashboard with stats, quick actions, charts, events (Ch. 4 Fig. 14) | `/admin` matches: stats, verification/scan/AI/event quick actions, charts, recent scans, event list. | **Aligned** | No change. |
| G2 | User management: total accounts, admins, active accounts, search, role filter, refresh (Ch. 4 Fig. 16) | `/admin/users` shows those stats, search, role filter, refresh, and a detail modal. | **Aligned** | No change. |
| G3 | Add Admin button registers additional administrative accounts (Ch. 4 Fig. 16) | “Add Admin” links to `/admin/login`, which has a **public** “Register new admin device” toggle and a client-side secret. | **Resolved in paper (app P0 remains)** | Paper now says Add Admin navigates to the login/registration page; it no longer claims secure provisioning. Do not demo this path until admin registration is hardened. |
| G4 | Manage user roles, ban users (Ch. 1 Objectives; Ch. 4 Fig. 16) | “Make admin” and “Ban user” only show `(Demo Only)` alerts. Role display/filter is real. | **Resolved in paper** | Paper explicitly labels “Make Admin” and “Ban User” as demonstration placeholders. Implement server-side actions if desired. |
| G5 | Data verification queue for AI sightings and community posts (Ch. 4 Fig. 17) | `/admin/verification` lists pending sightings and community posts, supports filters, approve/reject, and notifies authors of approved posts. | **Aligned** | No change. |
| G6 | Scan database with total/verified/pending stats, search, status filters (Ch. 4 Fig. 18) | `/admin/species` provides the scan database, search, and status filters. | **Aligned** | No change. |
| G7 | Content manager for modules, lessons, quiz batches (Ch. 4 Fig. 21) | `/admin/content` manages modules, lessons, and quiz batches. | **Aligned** | No change. |
| G8 | Reported content moderation: dismiss/delete flagged comments (Ch. 4 Fig. 22) | `/admin/reports` is a comment-moderation center for `reported_comments`. | **Aligned** | Do not confuse this page with “biodiversity reports”; the paper’s Figure 22 is moderation. |
| G9 | Maintenance mode / system control (Ch. 3 Security Requirements; Ch. 4 Admin Settings) | `/admin/settings` toggles `system_settings.maintenance_mode`; `MaintenanceGuard` blocks non-admin routes with a full-screen notice. | **Aligned (client-side)** | Note it is a client-side guard; API routes are not blocked. Do not oversell it as a security boundary. |
| G10 | N/A — app-only admin surfaces | `/admin/students` manages `stairway_students` for Stairway Foundation; it is absent from the admin menu. `/admin/settings` has an “Email notifications — weekly summary reports” toggle that only stores metadata; no email sender exists. | **Undocumented / nonfunctional** | Keep `/admin/students` hidden; it is intentionally omitted from the paper. Hide the email toggle unless email is implemented. |

### H. Security, roles, and access control

| ID | Paper claim (source) | App reality (evidence) | Status | Defense action |
|---|---|---|---|---|
| H1 | Secure authentication with encrypted passwords (Ch. 3 Security Requirements) | Supabase Auth handles email/password, email verification, password reset, Google OAuth, and Facebook OAuth. | **Aligned** | Paper now lists these flows. If asked, say Supabase Auth hashes passwords; the app never stores them. |
| H2 | Strict RBAC for Learners, Educators, Administrators (Ch. 1 Scope; Ch. 3 Table 2; Ch. 3 Security Requirements) | `src/proxy.js` gates `/admin` by `user.user_metadata.role`, and `/dashboard`, `/scanner`, `/profile` by login. `user_metadata` is user-editable in Supabase. | **Resolved in paper (app P0 remains)** | Paper now says role-based route guards rather than strict RBAC. The app still trusts `user_metadata.role`; move roles to `app_metadata` or a `profiles` table and enforce server-side. |
| H3 | Admin login is exclusively for authorized administrators (Ch. 4 Fig. 13) | `/admin/login` has a visible “Register new admin device” toggle. The secret is hard-coded as `CAPSTONE2026` in client JS, and signup writes `role: 'admin'` into `user_metadata`. The source even comments “Security Theater for Defense.” | **Resolved in paper (residual sentence removed in revision 3; app P0 remains)** | Revision 2 removes the access-code claim from the login/security descriptions; Revision 3 removes the Additional Implemented Features subsection, so the residual access-code sentence (former paragraph [181]) no longer appears in the paper. Harden the app. |
| H4 | RLS restricts student permissions and protects educator data (Ch. 3 Security Requirements; Ch. 3 Table 5 survey item 4.2) | Repo SQL with policies exists for `class_chat`, `community_events`, and `species_academy`. `profile_avatars.sql` and `realtime.sql` contain no policies. No repo SQL for `sightings`, `user_progress`, `notifications`, `classes`, `class_materials`, `class_enrollments`, `system_settings`, or `reported_comments`. | **Partial (paper scoped; verify app)** | Ch. 3 item 4.2 now says “supported modules,” but Ch. 4 Table 11 item 4.2 still has the original unrestricted wording. Soften that copy and run the §6 RLS audit on core tables. |
| H5 | Admin user listing works securely | `/admin/users` calls `supabase.rpc('get_all_users')`. The function definition is not in the repo. If it is `SECURITY DEFINER` without an admin check, any authenticated user can list all accounts. | **Verify** | Inspect `pg_get_functiondef` and test the RPC as a normal student. Add an admin check if missing. |
| H6 | Automated confidence-gating routes only low-confidence or hazardous sightings to review (Ch. 3 Security Requirements) | Every AI scan is inserted with `status: 'Pending'`; all scans go to admin review, regardless of confidence. | **Resolved in paper** | Paper now says all AI and community submissions are Pending and confidence scores guide review. This is stricter and defensible. |
| H7 | Input validation and encrypted API communications (Ch. 3 Security Requirements) | Scan API validates mode, image/audio presence, size limits, and returns structured errors; production traffic uses HTTPS. | **Aligned** | No change. |

### I. Platform, UI, and technology

| ID | Paper claim (source) | App reality (evidence) | Status | Defense action |
|---|---|---|---|---|
| I1 | Android mobile app (Ch. 1 Hardware Interface; Ch. 3 Deployment) | Capacitor Android project exists (`android/`), and `/download` serves `public/BioSight.apk` (~38 MB). | **Aligned** | Demo the APK install and native camera/mic/GPS. |
| I2 | iOS smartphones supported (Ch. 1 Hardware Interface) | No `ios/` project. Only Android + responsive web/PWA. | **Resolved in paper** | Paper says the current release targets Android and web, and that an iOS build is not included. |
| I3 | Responsive mobile/web application (Ch. 1 Scope; Ch. 3 Table 2) | Next.js app with PWA manifest and responsive layouts; deployable as web + Android. | **Aligned** | No change. |
| I4 | Dark mode, responsive layouts, glassmorphism styling (Ch. 3 Table 2; Ch. 3 Table 5 survey) | `/settings` toggles dark mode via `localStorage`; UI uses glassmorphism. Tagalog is limited to facts/local names; UI is English. | **Resolved in paper (UI aligned)** | Paper now says English UI with bilingual ecological facts and local names. |
| I5 | Next.js, React, Tailwind, Supabase, Gemini, Leaflet (Ch. 3 Software Interface) | `package.json` confirms Next.js 16, React 19, Supabase, Gemini SDK, Leaflet/react-leaflet, Recharts, Capacitor, `idb-keyval`. | **Aligned** | No change, except SQLite (B1). |
| I6 | Gemini Flash-Lite / Gemini 2.5 (Ch. 3 Software Specifications; Ch. 4 Fig. 19; admin settings label) | Scan route uses `gemini-3.8-flash`, `gemini-3.6-flash`, `gemini-3-flash-preview`, `gemini-3.5-flash-lite`; chat/species/intelligence use `gemini-3.5-flash-lite`; quiz uses 2.0/2.5/3.5 Flash-Lite. Admin settings says “Gemini 2.5 (Active).” | **Resolved in paper (app label remains)** | Paper now says Gemini 3.x Flash/Flash-Lite fallback chain. Change the admin settings label to match. |
| I7 | N/A — app-only/orphan surfaces | `/ar` is a 3D/AR marine viewer (sea turtle, great white shark, bottlenose dolphin, clownfish, manta ray, brain coral) not linked in navigation and not Mindoro-focused. `/vault` is an offline image vault. `/download` is an APK page. `/species` and `/sighting` are catalog/detail pages. | **Resolved in paper / intentionally omitted** | Paper documents the vault, download page, species catalog/detail pages, notifications, CSV export, and manual quizzes. The AR viewer and Stairway Foundation directory remain intentionally omitted; keep them hidden. |

---

## 2. Part A — App features not described in the original Chapters 1–3

These are real, user-facing features that the paper does not mention (or mentions only indirectly). They are not automatically problems, but the panel may ask “where is this in the paper?” Decide whether to document, hide, or remove each one. The list is intentionally exhaustive: major features and small UI additions are both included, with minor items marked as implementation details.

> **Post-alignment note:** this is the pre-edit baseline. Revision 2 now documents Google/Facebook OAuth, email verification/reset, the privacy page, the offline image vault, the notification center, local notifications, likes, the share sheet, species catalog/detail pages, admin scan edit/delete, manual quizzes, CSV export, APK distribution, PWA/Capacitor packaging, avatars, App Sounds, and educator self-signup in “Additional Implemented Features.” **Revision 3 removed that subsection** and instead added the core-feature wording for the app’s “Learn more about this species” deeper-species information action. The AR viewer and Stairway directory remain intentionally omitted. Public admin registration and the admin email-notification toggle remain cleanup items.

| Feature | Evidence | Why it matters | Recommendation |
|---|---|---|---|
| Google OAuth sign-in | `SocialAuthButtons`, `NativeOAuthBridge`, auth callback | At the time of the original audit, the paper said only “secure authentication”; revision 2 documents social sign-in. | No further edit needed; social sign-in is now in the aligned paper. |
| Email verification and password reset | `/signup`, `/login`, `/forgot-password`, `/auth/reset-password` | Standard auth flows were not described in the original Chapters 1–3; revision 2 adds them. | No further edit needed. |
| Privacy policy page | `/privacy` | The app has a full privacy policy, but the original paper did not mention it; revision 2 adds it. | No further edit needed. |
| Offline image vault | `/vault`, `src/utils/offlineVault.js` | The paper described an offline library, not an image vault; revision 2 now describes the vault. | No further edit needed. |
| In-app notification center | `/notifications`, `notifications` table, `NotificationBridge` | The DFD mentioned notifications, but the app has a full center; revision 2 adds it. | No further edit needed. |
| Native local/push notifications | `@capacitor/local-notifications`, `@capacitor/background-runner` | The original paper did not describe push notifications; revision 2 adds them. | No further edit needed. |
| Post likes | `/community`, `post_likes`, `toggleLike` | The paper described a community forum, not likes/reactions; revision 2 adds them. | No further edit needed. |
| Native share sheet | `/community`, `handleShare`, `@capacitor/share` | The original paper did not describe sharing posts to other apps; revision 2 adds it. | No further edit needed. |
| Species catalog and sighting detail | `/species`, `/sighting` | The paper referenced species info and scan records, not dedicated catalog/detail pages; revision 2 adds them. | No further edit needed. |
| Admin species CRUD | `/admin/species/edit` | The paper described the scan database and content manager, not species catalog editing; revision 2 adds it. | No further edit needed. |
| Manual quiz authoring | `/education`, `ManualQuizModal` | Educators can build quizzes; the paper only described premade lessons/quizzes; revision 2 adds it. | No further edit needed. |
| Admin CSV export | `/admin` “Export CSV” | Supports the paper’s reports claim, but the original paper did not describe the export; revision 2 adds it. | No further edit needed. |
| APK distribution page | `/download`, `public/BioSight.apk` | The paper said mobile deployment, but not a download page; revision 2 adds it. | No further edit needed. |
| PWA/Capacitor wrapper | `manifest.json`, `capacitor.config.ts`, `android/` | Implementation detail was not in the paper; revision 2 adds it. | No further edit needed. |
| Profile avatar upload/emoji picker | `/settings`, `ProfileAvatar`, Supabase Storage upload | The paper did not describe profile customization; revision 2 adds it. | No further edit needed. |
| App Sounds toggle | `/settings` (`sound`, `biosight_sound`) | Minor UI preference was not in the paper; revision 2 adds it. | No further edit needed. |
| AR/3D marine viewer | `/ar` | Orphan page, not in navigation, and its six models (sea turtle, great white shark, bottlenose dolphin, clownfish, manta ray, brain coral) are marine, not Mindoro terrestrial wildlife. It is outside the paper’s scope. | Hide/remove, or document as an experimental 3D preview. Do not present it as a core Mindoro feature. |
| Stairway Foundation student directory | `/admin/students`, `stairway_students` | Orphan admin page, absent from the admin menu, and not in the paper. It appears to be a partner-specific pilot. | Hide/remove, or document as a pilot deployment for Stairway Foundation. |
| Educator self-signup | `/educator/signup` | Self-declares the educator role with no approval step; the original paper assumed verified educator access; revision 2 documents self-service signup. | No further edit needed. |
| Public admin self-registration | `/admin/login` | Directly contradicted the old “exclusive authorized administrators” claim and was a security hole; revision 2 removed the claim, and the app path remains. | **Remove/fix in app; keep out of paper.** |
| Admin email notification toggle | `/admin/settings` | The UI promises “weekly summary reports,” but no email sender exists. | Hide/remove until implemented; otherwise a panelist may ask to see the email. |
| Admin profile and password settings | `/admin/settings` | Admin can update name, email, and password; revision 2 adds this. | No further edit needed, but mention account management if asked. |

---

## 3. Part B — Original paper claims that were missing or overclaimed in the app

Severity reflects defense risk: **Critical** = could invalidate a security/technical claim or expose data; **High** = visible feature mismatch a panelist may ask to see; **Medium** = wording overreach; **Low** = terminology/polish.

> **Post-alignment note:** this table records the original overclaims and their severity. Revision 2 resolves the wording in every row. Item 3 and item 12 still retain app-side actions; item 8 is now a map policy decision; item 22 is an app/demo UI fix. See the resolution register and §1 for current status.

| # | Paper claim (source) | App reality | Severity | Best fix |
|---|---|---|---|---|
| 1 | Offline-first **SQLite** caching (Ch. 1 Scope; Ch. 3 Software Interface; Ch. 3 Technical Background; Ch. 3 Table 4) | IndexedDB (`idb-keyval`); no SQLite dependency. | **Critical** | Replace “SQLite” with “IndexedDB” everywhere, or implement SQLite (not realistic before defense). |
| 2 | Offline observations **automatically synchronize** to Supabase on reconnect (Ch. 1 Scope; Ch. 3 Table 2) | No metadata queue or sync worker; offline saves an image to a vault; user manually re-scans online. | **Critical** | Reword to “offline photo vault for deferred scanning; cloud save occurs on re-scan.” |
| 3 | Strict RBAC / secure role-based access (Ch. 1 Scope; Ch. 3 Table 2; Ch. 3 Security Requirements) | `user_metadata.role` is trusted by the proxy and can be edited by the user; admin signup is public with a client-side secret. | **Critical** | Fix role storage and admin provisioning; then update the paper’s security section with how it is enforced. |
| 4 | Automated cloud database backups (Ch. 3 Security Requirements) | No app-level backup feature; Supabase platform backups depend on plan and are not demonstrated. | **Critical / verify** | Verify Supabase backups; if present, say “Supabase-managed backups.” Otherwise remove. |
| 5 | iOS smartphone support (Ch. 1 Hardware Interface) | No `ios/` project; Android + web only. | **High** | Reword to “Android APK and responsive web; iOS planned.” |
| 6 | Interactive GIS **heatmaps** (Ch. 1 Scope; Ch. 3 Table 2; Ch. 3 Software Interface; Ch. 3 System Overview) | Leaflet markers only; no heatmap layer. | **High** | Reword to “color-coded threat markers,” or add `leaflet.heat`. |
| 7 | Safe versus alert **zones** across Mindoro (Ch. 4 Fig. 27) | Safe/alert markers and counts, but no geographic zone polygons. | **High** | Reword to “safe/alert status per sighting and counts,” or add zones. |
| 8 | Map shows **verified** data points (Ch. 4 Fig. 27) | Map query includes `Pending` sightings. | **High** | Add `.eq('status', 'Verified')` to `/map` query. Quick fix. |
| 9 | Integrated donation portal with GCash/PayPal/bank transfer (Ch. 3 Table 2; Ch. 4 Fig. 31) | Information page; “Proceed to Payment” opens MBCFI’s external donation page; manual bank details shown. No in-app payment or donation records. | **High** | Reword “integrated payment portal” to “donation information page linking to MBCFI’s official channels.” |
| 10 | Comprehensive conservation reports / structured analytical reports (Ch. 1 Objectives; Ch. 3 Table 2; Ch. 3 System Overview) | AI narrative report + CSV export; no PDF/structured export or report archive. | **High** | Reword to “AI-generated ecosystem intelligence report + CSV dashboard export.” |
| 11 | In-app live virtual lecture hosting with screen share/document presentation (Ch. 1 Scope; Ch. 3 Table 2; Ch. 4 Fig. 33) | External Jitsi room opens in a new window; no embedded player or attendance. | **High** | Reword to “Jitsi Meet launcher + class chat,” or embed Jitsi. |
| 12 | Manage user roles and ban users (Ch. 1 Objectives; Ch. 4 Fig. 16) | “Make admin” and “Ban user” are `(Demo Only)`; only role display/filter is real. | **High** | Implement server-side role/ban actions, or reword to “role directory and filtering.” |
| 13 | Researchers and educators validate observations (Ch. 3 Use Case) | Verification is admin-only. | **Medium** | Reword to “administrators validate; educators track class analytics,” or add an educator verifier role. |
| 14 | Leaderboards (Ch. 1 Definition of Terms) | Not implemented; not in Table 2. | **Low / Medium** | Remove from the glossary or label “future enhancement.” |
| 15 | Personal streak counts / learning streaks (Ch. 4 Fig. 25 description) | Only a 3-day streak badge; no live counter. | **Medium** | Reword to “3-day field streak badge,” or add a streak counter. |
| 16 | Weekly scan activity on the user dashboard (Ch. 4 Fig. 25 description) | No weekly chart on `/dashboard`; admin has activity charts. | **Medium** | Remove from the user-dashboard paragraph, or add a 7-day chart. |
| 17 | Bilingual & inclusive **interface** (Ch. 3 Table 2) | English UI; bilingual English/Tagalog facts and local names. | **Medium** | Reword to “English interface with bilingual ecological facts and local names.” |
| 18 | Automated confidence-gating that routes only low-confidence/hazardous sightings to review (Ch. 3 Security Requirements) | All AI scans are `Pending`; admin reviews everything. | **Low / Medium** | Reword: “all AI submissions are queued; confidence scores guide review.” This is stricter and defensible. |
| 19 | “Daily active users” metric (Ch. 3 Development; Ch. 4 Fig. 14) | Unique users who submitted scans per day, not all active users. | **Low** | Reword to “daily contributing explorers,” or compute true DAU. |
| 20 | Gemini Flash-Lite / Gemini 2.5 (Ch. 3 Software Specifications; Ch. 4 Fig. 19; admin settings) | Gemini 3.x fallback chain; admin settings says “Gemini 2.5 (Active).” | **Low** | Update paper and settings label to “Gemini 3.x Flash/Flash-Lite fallback chain.” |
| 21 | 15 unlockable, persisted milestone badges (Ch. 1 Objectives; Ch. 3 Table 2) | 15 badges are computed client-side; no badge table/unlock records. | **Low** | Say “15 achievement badges computed from activity.” Functionally visible, so not a major gap. |
| 22 | XP leveling from gamified learning (Ch. 1 Objectives; Ch. 3 Table 2) | XP is `scanCount * 10`; quiz “+XP” is displayed but not added to profile XP. | **Medium** | Fix XP calculation or remove the quiz “+XP” display. |
| 23 | Secure educator access parameters (Ch. 4 Educator Portal description) | Educator signup self-declares the role; no approval. | **Low / Medium** | Say “educator signup” rather than “verified educator access,” or add approval. |
| 24 | Offline-ready access tokens (Ch. 4 Login description) | Supabase persists the session, but dashboard data still needs the network; “offline-ready access” is not a full offline mode. | **Low** | Remove “offline-ready access tokens” or clarify “cached session.” |

---

## 4. Research-only content — do not treat as app gaps

The following are part of the research paper’s methodology/evaluation and are **not expected to be app features**. Do not let a reviewer turn them into a missing-screen checklist:

- Chapter 2 literature review, related systems, and synthesis.
- Agile SDLC, UTAUT model, survey questionnaire, respondent demographics, and statistical treatment.
- Gantt chart, implementation plan, and sprint schedule.
- Testing narrative (functional, integration, usability). The repo has no automated test suite, so prepare manual test evidence instead.
- Chapter 4 evaluation results and recommendations. These describe the study, not additional requirements.

One caveat: the survey includes the item **“RLS properly restricts student permissions, preserving educator data integrity”** (Table 5, item 4.2). That is an evaluation claim about the app; it must be true. Revision 2 scopes the Chapter 3 wording to “supported modules (such as class chat, community events, and species academy),” but Chapter 4 Table 11 still carries the original unrestricted wording. Soften that copy too, and verify RLS before presenting the survey results.

---

## 5. Priority fix plan

### P0 — Fix before the defense (security and data privacy)

1. **Remove public admin self-registration.**
   - File: `src/app/admin/login/page.js`.
   - Remove the `isSignUp` path, the “Register new admin device” toggle, and the hard-coded `CAPSTONE2026` secret.
   - Remove the comment `// Security Theater for Defense`.
   - Provision admin accounts manually in Supabase Auth, or via a server-side invite endpoint.

2. **Stop trusting `user_metadata.role`.**
   - Files: `src/proxy.js`, `src/app/admin/login/page.js`, `src/app/admin/users/page.js`.
   - Store roles in `app_metadata` (server-controlled) or a `profiles` table with RLS.
   - Update the proxy to read the trusted role, not the user-editable metadata.
   - Test: create a normal account, call `supabase.auth.updateUser({ data: { role: 'admin' } })`, and confirm `/admin` stays blocked.

3. **Audit `get_all_users`.**
   - The RPC is called from `/admin/users` but its SQL is not in the repo.
   - Verify it is `SECURITY DEFINER` **and** checks the caller’s admin role. If not, any authenticated user can list all accounts.
   - Add a guard or replace it with an admin-only server route.

4. **Verify RLS on all core tables.**
   - At minimum: `sightings`, `user_progress`, `notifications`, `classes`, `class_materials`, `class_enrollments`, `system_settings`, `reported_comments`, `stairway_students`.
   - The repo only has policies for `class_chat`, `community_events`, and `species_academy`.
   - If a table has RLS off, the public anon key can read/write it. Fix before defense.

5. **Decide the public map’s pending-sighting policy.**
   - File: `src/app/map/page.js`.
   - The app currently plots every sighting with GPS, including `Pending`. Revision 2 now states this explicitly, so it is no longer a paper mismatch.
   - If MBCFI wants the public map limited to verified records, add `.eq('status', 'Verified')` and update the Data Verification paragraph to match.
   - If pending sightings stay visible, keep the paper’s “Pending status” wording and be ready to explain why unverified locations are public.

6. **Fix the quiz XP inconsistency.**
   - Either persist quiz XP into the profile total, or remove the “Earned +X XP” display on the lesson result screen. A panelist comparing quiz results to profile XP will notice.
   - The paper now says “scan-derived XP” and “session-level quiz feedback,” so this is an app/demo fix only.

### P1 — Paper edits (completed in revision 2)

These edits required no code changes. All are now applied in `public/BioSigh1_Aligned2.docx`:

- Leaderboards removed from the glossary and claims.
- Personal streak counts removed; the profile's computed badges remain an app-side feature.
- Weekly user-dashboard activity removed; admin weekly activity retained.
- Heatmaps and safe/alert zones replaced with color-coded markers and safe/alert counts.
- Integrated payment portal replaced with the MBCFI donation information page and external GCash/PayPal links.
- Comprehensive conservation reports replaced with AI-assisted intelligence reports and CSV dashboard export, with no persistent report archive.
- In-app live lecture hosting replaced with external Jitsi Meet launchers in a separate browser window plus persistent class chat.
- Role management reworded to role display/filtering; “Make Admin” and “Ban User” labeled demonstration placeholders.
- Educator validation replaced with administrator validation and educator analytics.
- Bilingual interface replaced with English UI plus bilingual ecological facts and local names.
- Confidence-gating replaced with all submissions Pending and confidence scores guiding review.
- “Daily active users” replaced with “daily contributing explorers.”
- Gemini 2.5 replaced with the Gemini 3.x Flash/Flash-Lite fallback chain.
- 15 unlockable badges replaced with 15 achievement badges computed from activity.

**Residual paper edit (resolved in revision 3):** paragraph [181] in the now-removed “Additional Implemented Features” subsection said administrator registration is access-code-protected; the subsection was removed in revision 3, so the residual sentence no longer appears in the paper.

### P2 — Cleanup and demo hygiene

- Hide or remove `/ar` (out-of-scope marine AR viewer, not in navigation).
- Hide or remove `/admin/students` (Stairway Foundation pilot, not in the paper or admin menu).
- Hide the admin “Email notifications — weekly summary reports” toggle until email sending exists.
- Keep the “Make admin” / “Ban user” demo labels or hide the actions; do not present them as working.
- Change the admin settings model label from “Gemini 2.5 (Active)” to the Gemini 3.x fallback chain.
- Refresh any screenshot or diagram that still shows SQLite, heatmaps, zones, leaderboards/streaks, “Gemini 2.5,” or Google-only sign-in. Check at least Figures 14, 19, 25, 27, and 33, plus the architecture/ERD diagrams. Embedded media in revision 2 is unchanged from revision 1.
- Prepare a manual test script: scanner (all four modes), GPS, offline vault, offline lesson/quiz, class join/chat, Jitsi room, admin verification, pending-map policy, RLS denial test.

---

## 6. Defense verification checklist

### Supabase RLS audit

Run in the Supabase SQL editor and save the output as evidence:

```sql
-- Which public tables have RLS enabled?
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;

-- What policies exist?
select schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
order by tablename, policyname;
```

Check specifically:

- `sightings`: students can insert their own, read verified/public rows, and cannot update/delete others.
- `user_progress`: students can read/upsert only their own rows.
- `notifications`: users can read/update only their own rows.
- `classes`, `class_materials`, `class_enrollments`: only the educator and enrolled students can access class content.
- `system_settings`: only admins can update maintenance mode.
- `reported_comments`: only admins can read/resolve reports.
- `stairway_students`: only admins (or remove the page).
- Storage buckets: `sightings` and `avatars` policies match the intended visibility.

### `get_all_users` RPC

```sql
select pg_get_functiondef('public.get_all_users'::regproc);
```

Confirm `SECURITY DEFINER` plus an explicit `is_admin`/role check. Then test as a normal student:

```js
// In the browser console on a student account:
const { data, error } = await supabase.rpc('get_all_users');
console.log({ data, error });
```

Expected: permission denied or empty. If it returns all users, fix immediately.

### Auth settings

- Disable public admin signup (code change).
- Decide whether ordinary signup is open; if open, ensure new users default to `learner`.
- Confirm email confirmation and password reset work.
- Confirm Google OAuth redirect URLs include the production domain and the native callback.

### Backups

- Supabase Dashboard → Project Settings → Database → Backups.
- Note the plan, frequency, retention, and whether point-in-time recovery is enabled.
- Paper now says backups are managed at the Supabase platform level and are not an in-app feature. Verify the plan only if asked.

### Offline demo script

1. Turn on airplane mode.
2. Scan a photo → confirm it saves to `/vault` and explains “scan later when online.”
3. Open `/downloads` → read a downloaded lesson and take its quiz offline.
4. Turn the network back on.
5. Open `/vault` → re-scan the saved image → confirm the sighting is inserted as `Pending`.
6. Be explicit: this is a **photo vault + deferred scan**, not automatic metadata sync.

### Map and verification demo

1. Submit a scan as a student → status `Pending`.
2. Confirm it appears in `/admin/verification` but **not** in `/community`.
3. Check `/map`: under the current paper wording, it appears with a `Pending` status. If the team chooses a verified-only public map, it should not appear until approved; update the Data Verification paragraph if that policy changes.
4. Approve it in admin → confirm it changes to Verified on the map/community feed.

### Live session demo

1. Open `/educator/class` → Live tab → “Open Live Classroom.”
2. Confirm the Jitsi room opens in a new window.
3. Confirm class chat remains available in the app.
4. Say “external Jitsi room” rather than “embedded live classroom” if asked.

---

## 7. Suggested paper wording replacements

These replacements were applied in revisions 1–2. Keep them as a reference for slides, handouts, or older copies; `public/BioSigh1_Aligned2.docx` already uses the right-hand wording.

| Current paper wording | Defensible replacement |
|---|---|
| “offline-first SQLite device caching with automated cloud database synchronization” | “offline-capable photo vault and downloadable lessons using IndexedDB; AI identification and cloud synchronization require connectivity” |
| “client-side SQLite caching for offline field usability” | “client-side IndexedDB storage for offline photos and downloaded lessons” |
| “automatically synchronizing records to Supabase upon reconnection” | “saving observations to Supabase when the user re-scans a vault photo online” |
| “strict Role-Based Access Control (RBAC)” | “role-based route guards for learners, educators, and administrators, with RLS policies for supported modules” |
| “admin login page ... exclusively for authorized administrators” | “administrator login page; access is checked by role-based route guards” (paper does not claim server-side provisioning) |
| “automated cloud database backups” | “backups are managed at the Supabase platform level and are not an in-app feature” |
| “Android and iOS smartphones” | “Android smartphones and responsive web browsers; an iOS build is not included” |
| “interactive species distribution heatmaps” | “interactive Leaflet map with color-coded threat markers and safe/alert counts” |
| “safe versus alert zones across Mindoro” | “safe/alert status per sighting, summarized in map counts” |
| “verified data points in real time” | “verified sightings refresh in real time; pending sightings remain visible with a Pending status” |
| “integrated Support Us donation portal (GCash, PayPal, Bank Transfer)” | “Support Us donation information page linking to MBCFI’s official online donation page for GCash and PayPal, with manual bank details” |
| “generates comprehensive conservation reports” | “generates AI-assisted ecosystem intelligence reports and CSV dashboard exports, without a persistent report archive” |
| “host live virtual lectures with screen sharing” | “launches Jitsi Meet live sessions in a separate browser window and provides persistent class chat” |
| “manage user roles and ban users” | “view and filter user roles; Make Admin and Ban User are demonstration placeholders” |
| “researchers and educators validate observations” | “administrators validate observations; educators monitor class analytics” |
| “Bilingual & Inclusive Interface” | “English interface with bilingual English/Tagalog ecological facts and local names” |
| “automated confidence-gating routes low-confidence or hazardous sightings to review” | “all AI submissions enter an administrative verification queue; confidence scores guide review” |
| “daily active users” | “daily contributing explorers (unique users submitting scans)” |
| “15 unlockable milestone badges” | “15 achievement badges computed from scan and learning activity” |
| “Gemini Flash-Lite / Gemini 2.5” | “Gemini 3.x Flash/Flash-Lite models with automatic fallback” |

---

## 8. Likely panel questions — safe answers

Use these answers for the aligned paper. Where an answer depends on a P0 fix, the qualifier says so; do not claim the fix is done until it is.

| Likely question | Safe answer |
|---|---|
| “Where is the SQLite offline database?” | “The aligned paper uses IndexedDB for the offline image vault and downloaded lessons; there is no SQLite. AI identification and cloud persistence require connectivity, as the Scope states.” |
| “Can a normal user make themselves admin?” | “Admin routes are role-gated, and the paper no longer claims server-side provisioning. The current build still uses an access-code-gated registration path and user-editable role metadata; moving both server-side is our top hardening item. We do not present the access code as a security boundary.” |
| “Show me your RLS policies.” | “The paper says RLS policies are defined for class chat, community events, and species academy, and the survey item is scoped to those supported modules. We are verifying the remaining core tables in the Supabase dashboard.” |
| “Where is the heatmap / safe-alert zone?” | “The paper and app use color-coded safe/alert markers and counts. A heatmap layer and zone polygons are not claimed and would be future enhancements.” |
| “Where are the leaderboards and streaks?” | “The paper no longer claims leaderboards or live streak tracking. The profile has 15 computed achievement badges, including a 3-day field streak badge.” |
| “Is iOS supported?” | “The paper says the current release targets Android and the web; an iOS build is not included.” |
| “Show the live virtual classroom.” | “The educator launches a Jitsi Meet room in a separate browser window; class chat remains inside BioSight. It is an external live-session integration, not an embedded video stack.” |
| “Show the donation portal.” | “The app provides a donation information page linking to MBCFI’s official GCash/PayPal page, plus manual bank details. Payment processing and donor records stay outside BioSight.” |
| “Show the conservation reports.” | “The AI Intelligence page generates an AI-assisted narrative report from verified logs; the admin dashboard exports CSV. There is no persistent report archive, and the paper says so.” |
| “Why does every scan say Pending?” | “We require admin verification for every AI and community submission to protect data quality; confidence scores guide the reviewer. This is stricter than low-confidence-only routing.” |
| “Why does the map show pending sightings?” | “Pending sightings remain visible with a Pending status and are not presented as verified. If MBCFI prefers a verified-only public map, we will filter the query and update the paper.” |
| “Why does the quiz say +XP but my profile XP does not change?” | “The paper describes scan-derived XP. The quiz result’s +XP is session-level feedback and is not added to profile XP; the app label is out of sync and should be fixed.” |

---

## 9. Evidence map

### Paper

- `public/Capstone Papers.pdf`
- `public/BioSigh1.docx` — original paper, untouched
- `public/BioSigh1_Aligned.docx` — revision 1
- `public/BioSigh1_Aligned2.docx` — revision 3, current aligned paper
- `docs/PAPER_ALIGNMENT_CHANGELOG.md` — revision 1 and 2 edit record
- Extracted text used for the audit: `C:\Users\Admin\AppData\Local\Temp\opencode\capstone-paper.txt`
- Key sections: Ch. 1 Scope/Objectives/Definition of Terms; Ch. 3 Table 2 (Functional Requirements), Security Requirements, System Architecture, Software Interface; Ch. 4 Figures 13–33.

### App

| Area | Files |
|---|---|
| Scanner / AI | `src/app/scanner/page.js`, `src/app/api/scan/route.js`, `src/app/species/page.js`, `src/app/sighting/page.js` |
| Offline | `src/utils/offlineVault.js`, `src/utils/offlineLessons.js`, `src/app/vault/page.js`, `src/app/downloads/page.js`, `src/components/OfflineLessonReader.js`, `src/components/OfflineBanner.js` |
| Learning | `src/app/education/page.js`, `src/app/education/lesson/page.js`, `src/app/api/species-lesson/route.js`, `src/app/api/generate-quiz/route.js`, `src/app/chat/page.js`, `src/app/api/chat/route.js` |
| Dashboard / gamification | `src/app/dashboard/page.js`, `src/app/profile/page.js` |
| Educator | `src/app/educator/page.js`, `src/app/educator/class/page.js`, `src/app/class/page.js`, `src/components/ClassChat.js`, `src/components/ManualQuizModal.js` |
| Community | `src/app/community/page.js`, `supabase/community_events.sql` |
| Map | `src/app/map/page.js`, `src/components/MonitoringMap.js`, `src/components/MapWrapper.js`, `src/components/MapLoader.js` |
| Admin | `src/app/admin/page.js`, `src/app/admin/verification/page.js`, `src/app/admin/species/page.js`, `src/app/admin/species/edit/page.js`, `src/app/admin/progress/page.js`, `src/app/admin/content/page.js`, `src/app/admin/reports/page.js`, `src/app/admin/users/page.js`, `src/app/admin/intelligence/page.js`, `src/app/admin/settings/page.js`, `src/app/admin/students/page.js`, `src/app/admin/login/page.js`, `src/app/admin/layout.js` |
| Auth / security | `src/proxy.js`, `src/app/login/page.js`, `src/app/signup/page.js`, `src/app/educator/login/page.js`, `src/app/educator/signup/page.js`, `src/app/forgot-password/page.js`, `src/app/auth/reset-password/page.js` |
| Donations | `src/app/donate/page.js` |
| Platform | `package.json`, `capacitor.config.ts`, `android/`, `public/manifest.json`, `public/BioSight.apk` |
| SQL present in repo | `supabase/class_chat.sql`, `supabase/community_events.sql`, `supabase/species_academy.sql`, `supabase/profile_avatars.sql`, `supabase/realtime.sql` |

---

## 10. Bottom line for the defense

- **Defend the core with confidence:** four-mode AI scanner, GPS/Supabase storage, BioBot, AI species courses, quizzes, class codes/chat, community moderation, Leaflet markers, admin verification/analytics, maintenance mode. These are real and demonstrable.
- **The paper is aligned:** revisions 1–3 removed the old SQLite/automatic-sync, iOS, heatmap/zone, leaderboard/streak, integrated-payment, comprehensive-report, and in-app-live-host claims, added the “Learn more about this species” core-feature wording, and removed the Additional Implemented Features block. Use `public/BioSigh1_Aligned2.docx`; do not reintroduce the old wording.
- **Do not claim these as complete:** server-side admin provisioning, server-controlled roles, RLS on every core table, a guarded `get_all_users`, or persisted quiz XP.
- **Decide one policy:** pending sightings stay visible with a Pending status (current paper) or the public map is filtered to Verified. Whichever you choose, make the app and the Data Verification paragraph match.
- **Before the defense:** harden the admin path, run the RLS/RPC audit, refresh any stale screenshots or diagrams, and rehearse the manual demo script.

If there is time for only one code change, fix the admin role/signup path. If there is time for only one demo decision, do not open the admin registration screen; demo the verification queue and role-filtered user directory instead.
