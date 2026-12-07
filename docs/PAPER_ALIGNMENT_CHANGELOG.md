# BioSight Paper Alignment — Change Log

**Prepared:** 19 November 2026  
**Original (untouched):** `public/BioSigh1.docx`  
**Revision 1:** `public/BioSigh1_Aligned.docx`  
**Revision 2:** `public/BioSigh1_Aligned2.docx`  
**Revision 3 (current):** `public/BioSigh1_Aligned2.docx` (content revised 24 November 2026)  
**Audit:** `docs/ALIGNMENT_AUDIT.md`  
**Scope:** Chapters 1–3 were treated as the requirements baseline; Chapter 4 was checked as the screen/feature description. Application code was not modified.

---

## 1. Method and integrity

- The `.docx` package was edited directly at the WordprocessingML text-node level, not regenerated from plain text.
- Formatting, paragraph styles, tables, figure captions, page layout, headers/footers, and all 42 embedded images were preserved.
- **75 paragraphs** were replaced and **6 paragraphs** were inserted for a new “Additional Implemented Features” subsection (after the Table 2 discussion and before “User Interface”).
- Every replacement was verified to land exactly once; no original paragraph was accidentally matched twice or left unchanged.
- The original `public/BioSigh1.docx` was not altered.

---

## 2. Substantive corrections

### 2.1 Offline architecture and data persistence

**Was:** “offline-first SQLite device caching with automated cloud database synchronization,” including automatic metadata sync in the scope, definitions, Table 2, software specifications, design, and conclusion.

**Now:** an **IndexedDB image vault** that stores captured photos for later scanning. AI classification, BioBot, and cloud record creation require connectivity; offline captures are re-scanned when the user is online. The paper explicitly states that there is **no automatic metadata synchronization queue**.

Updated in: project context, scope and delimitation, definition of terms, Table 2, software specifications, system design, and the summary of findings.

### 2.2 AI model naming and reporting

**Was:** “Gemini 2.5” and references to undefined “spatial movement” analyses.

**Now:** the actual **Gemini 3.x Flash / Flash-Lite fallback chain** used by the scanner, with “ecosystem intelligence and human–wildlife conflict reports” for the admin AI Intelligence page. The description now says the module generates an **AI-assisted narrative report**, rather than claiming automated spatial analysis.

### 2.3 Authentication and security

- Replaced Google-only OAuth wording with **Google and Facebook OAuth**, matching the login and sign-up screens.
- Admin registration is described honestly as **public but protected by an access code**; the paper no longer implies an invite-only or server-verified admin provisioning flow.
- Removed blanket RBAC wording. The paper now says interfaces are separated by **role-based route guards**, with **Row Level Security policies defined for class chat, community events, and species academy modules**.
- Removed the automatic-backup claim. The text now states that backups are **not exposed as an in-app feature** and are a Supabase platform-level concern.
- Kept the accurate claims: email verification, password reset, session persistence, HTTPS API communication, maintenance-mode lockdown, and administrator review of submissions.

### 2.4 Map

**Was:** heatmaps, safe/alert “zones,” species filters, and verified-only plotting.

**Now:** an interactive **Leaflet / react-leaflet** map with color-coded markers, **live refresh**, and **popups** showing species details and verification status. Pending sightings remain visible with a Pending status. The paper no longer claims species filters, heatmaps, zones, or detail-page navigation from the map.

### 2.5 Dashboard and gamification

- Removed the **3-day field streak badge**, leaderboard, enrolled-class panel, badge count, and “total XP” claims from the dashboard descriptions.
- The dashboard is described as showing XP/level progress, scans toward the next level, Daily Expeditions, and recent sightings.
- Retained the implemented **15 computed achievement badges**, which live on the profile/achievements area rather than the dashboard.
- Kept XP, levels, Daily Expeditions, quizzes, and badge progression where they are actually implemented.

### 2.6 Donations

**Was:** “links to MBCFI’s official GCash and PayPal channels.”

**Now:** the Support Us page links to **MBCFI’s official online donation page** for GCash and PayPal and displays bank-transfer details. Payment processing is explicitly described as occurring **outside the app**.

### 2.7 Live sessions

**Was:** in-app “virtual live teaching rooms.”

**Now:** educators launch a **Jitsi Meet room in a new browser window**. The text accurately separates the external video call from BioSight’s class group chat, which remains available before and after the call.

### 2.8 Administration, moderation, and roles

- The Moderation Center now says it reviews **reported comments only** — not user posts — and lists the actual columns: report age, reason, author handle, comment text, and Dismiss/Delete actions.
- User management is described as **role display and filtering**; the paper no longer claims working promotion or banning actions.
- The Scan Database description matches the actual **All / Verified / Pending / Rejected** filters, search, refresh, and administrator edit/delete of **scan records** (not species entities).
- The Data Verification description matches the queue for AI sightings and manual community posts, including the “All caught up!” empty state and map visibility of Pending records.
- Maintenance mode is described as an administrative lockdown enforced automatically by the app, not as a separate automated detection system.
- Removed “daily active users” and similar analytics wording where the dashboard actually shows daily submissions and contributing explorers.

### 2.9 Educator features

- Class codes are confirmed as **6-character** codes.
- The Educator Command Center is described with its real capabilities: classroom creation, roster and quiz analytics, class group chat, curriculum builder (modules, lessons, files, quizzes), and external Jitsi live sessions.
- Educator self-service registration is documented.
- Manual quiz authoring is documented for **multiple-choice, identification, and enumeration** questions, alongside AI-generated quizzes.

---

## 3. New “Additional Implemented Features” subsection

Six paragraphs were inserted after the Table 2 explanation to document features that existed in the app but were missing from the paper:

1. Authentication options (email/password, Google, Facebook), email verification, password reset, session persistence, and the privacy policy page.
2. Profile features: avatar upload or emoji selection, dark mode, and the App Sounds preference.
3. Offline image vault, deferred scanning, in-app notification center, and Android local notifications.
4. Species catalog and sighting detail pages, administrator edit/delete of scan records, CSV export, post likes, comment reporting, native share sheet, manual quiz authoring, and admin profile/password settings.
5. Distribution as an Android APK and installable PWA (Capacitor), plus educator self-signup and access-code-protected admin registration.

The subsection deliberately avoids claiming features that are only planned or demo-only.

---

## 4. Terminology and consistency cleanup

- Standardized “admin-reviewed,” “moderated,” “Pending,” “Verified,” and “Rejected” usage.
- Replaced “automatic class group messaging” with “automatic class group chats” where appropriate.
- Corrected donation, map, dashboard, and AI-report terminology across Chapters 1, 2, 3, and 4.
- Updated the conclusion/summary so it no longer reintroduces SQLite, automatic sync, or outdated AI-model wording.
- Preserved the paper’s existing “BioSigh1” filename spelling and did not rename the original file.

---

## 5. Deliberately omitted app routes

These exist in the repository but were judged orphaned or outside the paper’s scope and were **not** added:

- **AR viewer** — not part of the documented core modules or navigation.
- **Stairway student directory** — orphan/out-of-scope screen not connected to the paper’s stated workflows.

Research-only content (literature review, Agile/UTAUT methodology, the 50-respondent evaluation, Gantt chart, and implementation plan) was left alone; it is not an app-feature gap.

---

## 6. Embedded screenshots and diagrams that may still show old labels

Images were intentionally **not retouched**. The surrounding text now matches the app, but raster content can still contradict the revised captions. Before final submission, retake or crop any image that visibly shows:

- **“SQLite,” “offline sync,” or “auto-sync”** in architecture diagrams or screenshots.
- **“Gemini 2.5”** or older model labels.
- **Google-only social sign-in** buttons.
- **Heatmaps, safe/alert zones, or species filters** on the map.
- **Leaderboards, streak badges, or enrolled-class counters** on the dashboard.
- **GCash/PayPal “channels”** wording on the Support Us page.
- In-app live-room wording instead of the external Jitsi Meet launch.

Areas most likely to need a fresh screenshot: the Chapter 3 architecture/design diagrams, Figure 17 (Data Verification), Figure 19 (AI Intelligence), Figure 22 (Reported Content), Figure 25 (User Dashboard), Figure 27 (Conservation Map), Figure 31 (Support Us), and Figure 33 (Live Session Launcher).

---

## 7. Validation performed

| Check | Result |
|---|---|
| Paragraph replacements | 75 / 75 landed exactly once |
| Inserted paragraphs | 6 |
| WordprocessingML well-formedness | Passed |
| OPC package | 54 package files (53 OPC parts); `[Content_Types].xml` present |
| Embedded media | 42 files preserved |
| Word open test | Passed (98 pages, 11,127 words) |
| Output size | 8,626,205 bytes |
| Old terms | `SQLite`, `Gemini 2.5`, `heatmap`, `daily active`, `leaderboard`, `3-day field streak`, `Google OAuth`, `administrator species`, `flagged comments and user posts`, `species filters`, `enrolled classes`, `total XP earned` — all 0 occurrences |
| Original file | Untouched |

---

## 8. Known residual issues outside the alignment edit

- **Duplicate figure numbers in Chapter 4.** The educator section restarts at “Figure 27,” duplicating earlier user-side figure numbers. This is pre-existing and was not changed because renumbering all captions and in-text references was outside the requested alignment work.
- **Screenshot sample data.** Some screenshots show counts, names, or statuses that will not match a fresh install; this is normal for documentation but should be acknowledged during the defense.
- **No TOC field.** The document has no automatic table-of-contents field, so no TOC update is required after the inserted subsection.

---

## 9. Revision 2 (22 November 2026)

**File:** `public/BioSigh1_Aligned2.docx`  
**Relationship to revision 1:** retains all revision 1 corrections and adds wording refinements. The original `public/BioSigh1.docx` remains untouched.

### Validation

| Check | Result |
|---|---|
| OPC package | 54 package files (53 OPC parts); valid package |
| Embedded media | 42 files, all byte-identical to revision 1 |
| Word open test | Passed (100 pages, 11,289 words) |
| Output size | 8,877,807 bytes |
| Key old terms | No `SQLite`, `Gemini 2.5`, `heatmap`, `leaderboard`, `streak`, or Google-only OAuth claims |

### Substantive refinements

- Objectives and scope now qualify GPS geotagging as “when online” and use “scan-derived XP and leveling” plus “session-level quiz feedback.”
- Table 2 and the design sections describe external Jitsi Meet launchers in a separate browser window and persistent class chat.
- Donations are described as an information page linking to MBCFI’s official online page; in-app payment processing and donor record management are explicitly excluded.
- Reports are described as AI-assisted ecosystem intelligence reports plus CSV export, with no persistent report archive.
- The software interface is split into two paragraphs and names the `offlineVault` implementation.
- The login/security description no longer claims access-code registration; administrative access is described as role-checked route guards plus `/admin/login`.
- User management explicitly labels “Make Admin” and “Ban User” as demonstration placeholders.
- The Chapter 3 RLS survey item is scoped to “supported modules (such as class chat, community events, and species academy).”
- “Active explorers” is replaced with “contributing explorers,” and the fixed “38” AI-report sample count is removed.
- Formatting fixes: “Web Browse” → “Web Browser,” Table 4 caption moved above the table, and one long paragraph split.

### Residual issues

- Paragraph [181] in “Additional Implemented Features” still says administrator registration is access-code-protected.
- Chapter 4 Table 11 item 4.2 still uses the original unrestricted RLS wording.
- Embedded screenshots and diagrams were not retouched and may still show outdated labels. See §6.

---

## 10. Revision 3 (24 November 2026) — “Learn More About This Species” and Removal of the Additional Implemented Features Subsection

**File:** `public/BioSigh1_Aligned2.docx` (now carrying revision 3 content; revision 2 content superseded)  
**Relationship to revision 2:** retains all revision 1 and revision 2 corrections and adds the core-feature wording for deeper species information; removes the inserted “Additional Implemented Features” subsection.

### What changed in revision 3

1. **Added core-feature coverage for the app feature “Learn more about this species.”** Deeper species information opened from the AI scanner and sighting detail flows is now documented directly in the two core sections:
   - Chapter 1 objective clause added to the AI-powered tools objective: “The system provides deeper species information through the feature ‘Learn more about this species.’”
   - Chapter 3 core-feature clause added to the AI wildlife scanner feature paragraph: “The user can open deeper species information through the feature ‘Learn more about this species.’”

2. **Removed the “Additional Implemented Features” subsection** (heading, content paragraphs, and trailing empty paragraph). The user requested that features be placed in their proper core locations rather than residing in an additional-features block.

### Validation

| Check | Result |
|---|---|
| Word open test | Passed (98 pages, 11,097 words) |
| Output size | 8,622,144 bytes |
| OPC package | 54 package files (53 OPC parts); valid package |
| Embedded media | 42 files preserved |
| WordprocessingML well-formedness | Passed |
| Old terms | “Additional Implemented Features” — 0 occurrences; “Learn more about this species” — present as core-feature wording |

### Word count reconciliation

- Revision 2 validated total: 11,289 words (100 pages).
- Revision 3 adds two short clauses (~29 words) and removes the “Additional Implemented Features” subsection (221 words including the heading).
- Predicted final total: 11,289 − 221 + 29 = **11,097 words** — measured **11,097 words** ✓.
- Final page count: **98 pages** (down from 100 after removal of the subsection).

### Residual issues

- None new from the revision 3 edit; the previously flagged residual access-code sentence is gone with the removed subsection.
- Chapter 4 Table 11 item 4.2 wording and screenshot staleness remain as previously noted.
