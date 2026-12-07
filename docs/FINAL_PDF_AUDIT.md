# BioSight Final PDF Audit — `public/BioFinal - Copy.pdf`

**Audit date:** 2 December 2026  
**Paper audited:** `public/BioFinal - Copy.pdf` (101 pages; identical in size to `public/BioFinal.pdf`)  
**Scope:** Chapters I–V, tables, figures, references, and objective-to-evidence alignment  
**Verdict:** **Substantially aligned, but not yet defense-clean.** The four objectives are implemented and evidenced, the statistics are correct, and most figures are strong. However, one required table is missing, the evaluation terminology is still split between two naming systems, the paper contradicts itself on role management, and the ERD still exposes legacy content.

> Page numbers below are **PDF page numbers**, not the printed page numbers.

---

## 1. What already passes

- **Objective 1 evidence is excellent.** Figure 6 shows the Tamaraw result with **Critically Endangered**, **Aggressive**, bilingual facts, confidence, and the “Learn more” field course. This is the best single proof in the paper.
- **All four objectives have implementation evidence** in Chapter IV (Figures 14–39).
- **Statistics are correct.** 50 respondents; Functional Suitability 3.56, Performance Efficiency 3.51, Usability 3.66, Reliability 3.53; overall 3.57, all construct-level results “Strongly Agree.”
- **Item-level Likert labels are now correct.** Table 9 item 1.2 (3.30) and Table 10 item 2.2 (3.36) are labeled “Agree,” not “Strongly Agree.”
- **Respondent majority is now correct.** Students 20 (40%) are largest; volunteers/community 15 (30%) are second.
- **Chapter IV tables are renumbered 9–14** and the in-text references match.
- **Table 14 matches Table 8** on the six implementation phases and dates.
- **Objective 1 danger level is present** in the objectives, scope, Table 2, architecture, summary, and Chapter V (Safe / Aggressive / Poisonous).
- **No forbidden claims** about SQLite, heatmaps, leaderboards/streaks, integrated payments, in-app live hosting, or native iOS.

---

## 2. Must-fix before defense

### B1. Table 5 — Survey Questionnaire — is missing from the PDF

The table sequence jumps from **Table 4** (PDF p43) to **Table 6** (PDF p57). The Word source contains **Table 5. Survey Questionnaire** (18 rows: construct headings, items 1.1–1.4, 2.1–2.3, 3.1–3.3, 4.1–4.3, and the 4/3/2/1 columns), but the table and its caption do not appear in the PDF.

**Why it matters:** Chapter III must show the instrument used to produce the Chapter IV means. A missing Table 5 also makes the numbering visibly discontinuous.

**Fix:** Insert Table 5 from the Word source after “Testing and Evaluation” (PDF p56), or move it to an appendix and renumber the tables consistently. Do not leave the 4 → 6 gap.

---

### B2. Evaluation terminology is still split between two naming systems

The paper uses both names for the same constructs:

| Location | Current wording | Should be |
|---|---|---|
| PDF p25 | “functional suitability, performance efficiency, reliability, **security, maintainability**, and usability” (six) | Four only: Functional Suitability, Performance Efficiency, Usability, Reliability |
| PDF p84 | Table 9 caption: **“Functional Sustainability of the System”** | “Functional Suitability of the System” |
| PDF p84 | Table 9 item 1.4: “functional **sustainability**” | “functional **suitability**” |
| PDF p85 | Table 10 header: **“Operational Performance & Efficiency”** | “Performance Efficiency” |
| PDF p85 | Table 10 item 2.3: “operational performance and efficiency” | “performance efficiency” |
| PDF p88 | Table 13 rows: **“Functional Sustainability”**, **“Operational Performance & Efficiency”** | “Functional Suitability”, “Performance Efficiency” |
| PDF p93 | Chapter V summary: **“Functional Sustainability, Operational Performance & Efficiency”** | “Functional Suitability, Performance Efficiency” |
| PDF p94 | Conclusion 4: same two outdated names | Same two corrected names |

**Why it matters:** The panel will ask which ISO 25010 constructs were measured. The current text answers with two different sets of names, and p25 still claims six dimensions when only four were evaluated.

**Fix:** Standardize the entire paper to **Functional Suitability, Performance Efficiency, Usability, Reliability**. Remove “security” and “maintainability” from the p25 sentence, because neither was measured.

---

### B3. Role-management contradiction

The paper says role assignment and banning are placeholders:

- **PDF p7:** “full server-side user role assignment and account banning remain placeholder controls reserved for future enhancement.”
- **PDF p65:** “the ‘Make Admin’ and ‘Ban User’ options function as demonstration placeholders pending full server-side administrative controls.”

But other places claim working user management:

- **PDF p61:** “administrators can monitor wildlife sightings, **manage user accounts**, review and verify submitted data…”
- **PDF p52 and p54:** “Administrators **manage users**…”
- **Figure 10 (Use-Case):** actor box **“Manage Users”** and **“System Settings.”**
- **Figure 13 (DFD):** process 1.0 “role assignment”; process 7.0 “**Manages users**, content, resources, system settings, and platform moderation.”

**Why it matters:** This is an internal contradiction the panel can expose with one question: “Is role management working, or is it a placeholder?”

**Fix (choose one story and apply it everywhere):**

- **If the demo shows Make Admin / Ban working:** update p7 and p65 to describe the implemented RPC-backed admin actions, and keep “manage users” in the figures.
- **If the demo shows “not installed yet”:** keep p7/p65, and change p61, p52, p54, Figure 10, and Figure 13 to **“review user accounts,” “view and filter user roles,”** and **“account review.”**

The safer defense story is the second one, because the paper’s own limitations already say placeholder.

---

### B4. ERD still contains legacy content and has no figure number

**PDF p54–55, Database Schema figure:**

- The figure is **unnumbered** but the text calls it **“Figure 10.”** Figure 10 is the Use-Case Diagram. This is a direct wrong reference.
- The ERD contains a table labeled **`stairway_students [LEGACY ROSTER]`**.
- The ERD’s system layer lists roles **`admin - educator - student - guest`**. The paper’s scope uses three roles (Learner, Educator, Administrator); `guest` is legacy.
- The schema also says “SUPABASE-MANAGED auth.users” and “15 user-owned tables,” which is fine, but the legacy table and guest role undercut the “final schema” claim.

**Fix:**

1. Remove `stairway_students` and the `guest` role from the ERD, or clearly mark them “decommissioned / not used in production.”
2. Give the schema a proper caption and number. The cleanest option: make it **Figure 14**, then shift Figures 14–39 to **15–40** and update captions/references. A lighter option is to caption it “Database Schema” without a number and change the text to “shown below,” but a final thesis should number it.
3. Change “The Database Schema presented in Figure 10” to the new number or “shown below.”

---

### B5. Chapter V conclusions do not cover all four objectives

Current Conclusion section (PDF p93–94) has four items:

1. General unified platform.
2. Objective 1 (AI scanning).
3. Objectives 2 and 3 combined (gamified learning + Educator Command Center).
4. Evaluation results.

**Objective 4 (MBCFI cloud repository and administrative dashboard) has no conclusion.** The grammar is also broken:

- “The researchers successfully **combining** gamified learning features…” → “The researchers successfully **combined**…”
- “The evaluation results **yielding** an overall mean…” → “The evaluation results, **with** an overall mean…, **demonstrate**…”

**Fix:** Use one conclusion per objective plus the evaluation. Suggested replacement:

> 1. BioSight successfully provides AI-powered Species, Scat, Sound, and Footprint scanning through the Gemini 3.x Flash/Flash-Lite fallback chain, returning bilingual ecological facts, conservation status, and a danger level (Safe, Aggressive, or Poisonous), with GPS geotagging when online, an IndexedDB vault for deferred scanning, and a “Learn more about this species” field course.
>
> 2. BioSight successfully provides an interactive learning hub through the BioBot AI tutor, auto-generated species courses, and gamified progression using scan-derived XP and leveling, achievement badges, Daily Expeditions, and session-level quiz feedback.
>
> 3. BioSight successfully integrates an Educator Command Center with 6-character class join codes, roster and quiz analytics, persistent group chats, and external Jitsi Meet live session launchers, connecting classroom instruction with field observations.
>
> 4. BioSight successfully provides MBCFI with a centralized cloud repository and administrative dashboard for reviewing and verifying wildlife logs, moderating community posts and events, viewing user-role directories, monitoring GIS conservation maps, presenting official donation information and links, and generating AI-assisted ecosystem intelligence reports with CSV exports.
>
> 5. The 50-respondent evaluation produced an overall mean of 3.57 (“Strongly Agree”) across Functional Suitability (3.56), Performance Efficiency (3.51), Usability (3.66), and Reliability (3.53), indicating positive software quality and operational readiness.

Also fix **“volunteer’s/community members”** on p93 to **“volunteers/community members.”**

---

### B6. References are duplicated and one entry is broken

The References section (PDF p96–101) needs a cleanup pass:

- **Duplicate entries:** CBD (2022) twice; GBIF (2023) “What is GBIF?” twice; IUCN (2024) twice; MBCFI (2024) twice; UNESCO (2023) “Education for Sustainable Development” twice and “Guidance for Generative AI” twice; UNEP (2022) twice.
- **Broken entry:** a reference begins mid-entry with “counting, and describing wild animals in camera-trapimages.https://www.pnas.org/doi/10.1073/pnas. 1719 36711 5” and is missing the author/year (Norouzzadeh et al., 2018). The entry is split across pages 96–97.
- Several URLs are broken by inserted spaces (“ustai nable- development”, “1 0.1111/2041-210X.13075”, “ringe ropen.com”).
- The list is not consistently alphabetical.

**Fix:** Rebuild the reference list from the citations actually used, remove duplicates, repair the Norouzzadeh entry, and run a final spacing/URL check.

---

### B7. Garbled sentence on PDF p37–38

The paragraph reads:

> “…launch Jitsi-based live sessions, while an admin-moderated community feed and **maintenance mode.** [page break] **donation information page foster** public citizen science participation.”

This is a broken sentence. It should read:

> “…launch Jitsi-based live sessions, while an admin-moderated community feed and **donation information page foster** public citizen science participation.”

Remove “maintenance mode.” from that position; it belongs with the admin controls, not the community sentence.

---

## 3. Figure audit — all 39 figures plus the ERD

### Diagrams (Figures 1–13 and the Database Schema)

| Figure | Page | Verdict | Notes |
|---|---|---|---|
| 1 Conceptual Framework | 9 | **Pass** | Clear input–process–output; danger level and 15 badges consistent. |
| 2 SDLC Agile Model | 25 | **Pass** | Clean six-phase Agile graphic. |
| 3 Live Video Canvas Streams | 28 | **Pass** | Scanner live-camera state. |
| 4 GIS Map Tiles | 28 | **Pass** | Map tiles and markers visible. |
| 5 Conversational AI | 29 | **Pass** | BioBot chat. |
| 6 BioBot Field Course | 30 | **Pass — strongest Objective 1 proof** | Shows Tamaraw, 77%, “Critically Endangered,” “Aggressive,” bilingual facts, “Learn more.” |
| 7 Educator AI Quiz Builder | 31 | **Pass** | Quiz builder and generate action visible. |
| 8 User Dashboard | 38 | **Pass** | Mobile and web dashboard. |
| 9 System Architecture | 48 | **Pass with typo** | “Researches & Educators” should be “Researchers & Educators.” |
| 10 Use-Case Diagram | 49 | **Issue** | “Manage Users” and “System Settings” overclaim; see B3. |
| 11 Activity Diagram | 51 | **Pass** | “View and Filter User Roles” is accurate; “Validate & Manage Observations” is accurate. |
| 12 Context Diagram | 52 | **Issue** | Includes **Partner Organizations** (government, NGOs, academic institutions) and “data sharing requests.” The app is MBCFI-only; this is a scope overclaim. |
| 13 Diagram 0 (DFD) | 53 | **Issue** | Same Partner Organization external entity; process 1.0 “role assignment”; process 7.0 “Manages users.” Align with B3 and remove the partner-org entity or add a scope note. |
| Database Schema | 54–55 | **Must-fix** | Unnumbered; referenced as “Figure 10”; contains `stairway_students [LEGACY ROSTER]` and `guest` role. See B4. |

**Layout note:** the paragraph that discusses Figure 12 (“Figure 12 presents the primary data flow…”) appears on p54, **after** Figure 13 on p53. Move the paragraph before Figure 13, or relabel the discussion to match the diagram it actually describes.

### Application screenshots (Figures 14–39)

All 39 figures are present, legible, and match their captions unless noted.

| Figure | Page | Verdict | Notes |
|---|---|---|---|
| 14 Login Page | 62 | **Pass** | |
| 15 Admin Dashboard | 63 | **Pass** | Live counts and charts. |
| 16 Learning Analytics | 64 | **Pass** | Student progress table populated. |
| 17 User Management | 65 | **Pass with caption mismatch** | Screenshot button says **“Add New”**; text says “Add Admin.” Align the caption/text or the button. |
| 18 Data Verification | 66 | **Pass** | Pending queue with accept/reject. |
| 19 Scan Database | 67 | **Pass** | Populated grid. |
| 20 AI Intelligence | 68 | **Issue** | The model chip reads **“Gemini 2.5”**; the paper and scan route use Gemini 3.x. Recapture with the 3.x label, or explain the model selector. |
| 21 Events | 68 | **Weak** | 0 upcoming events; one past event named “AAA.” Functional, but not compelling evidence. Recapture with a real volunteer event if available. |
| 22 Content Manager | 69 | **Pass** | Modules, lessons, status counts. |
| 23 Reported Content | 70 | **Pass** | Moderation center with a sample report. |
| 24 Landing Page | 71 | **Pass** | |
| 25 Login / Auth Gateway | 71 | **Pass** | Google, Facebook, email. |
| 26 User Dashboard | 72 | **Pass** | |
| 27 AI Wildlife Scanner Lens | 73 | **Pass** | Pre-scan lens; Figure 6 carries the result proof. |
| 28 Conservation & Biodiversity Map | 74 | **Pass** | Mindoro Scops Owl, SAFE, VERIFIED. |
| 29 BioSight Academy | 75 | **Pass** | Field courses and join-class action. |
| 30 Community Engagement | 76 | **Weak** | 0 approved, 0 stories; the events section is populated. Recapture after seeding a story if possible. |
| 31 Offline Library | 77 | **Weak** | “No downloads yet” empty state. Does not prove offline download/read. Recapture with a downloaded course. |
| 32 Support Us & Donation | 78 | **Pass with caution** | “Proceed to Payment” and payment-method chips can imply integrated payment. The text correctly says external MBCFI links; add a caption note or recapture to show the external handoff. |
| 33 Educator Portal Login | 79 | **Pass** | |
| 34 Educator Command Center | 80 | **Pass** | |
| 35 Create Classroom Modal | 80 | **Pass** | Explicitly says join code and private chat are generated. |
| 36 Class Roster & Student Tracking | 81 | **Pass** | One student, zero quizzes; still demonstrates the roster. |
| 37 Curriculum Builder | 81 | **Weak** | “Curriculum is empty” empty state. Recapture with a module/lesson/quiz visible. |
| 38 Class Group Chat | 82 | **Pass** | |
| 39 Live Session Launcher | 83 | **Pass** | External Jitsi launcher. |

---

## 4. Minor fixes

- **PDF p59:** Table 8 reads “November 1. 2025” — change to “November 1, 2025.”
- **PDF p92:** “via ‘Learn more about this species’ an offline IndexedDB image vault” — add “and” or a comma before “an offline.”
- **PDF p95:** recommendation item 3 is a run-on: add a comma/“and” between “user role management” and “add persistent archiving,” and before “continue refining.”
- **PDF p83:** the Chapter IV intro says “Functionality, Performance, Usability and Reliability”; use the exact ISO labels for consistency with Tables 9–13.
- **PDF p60:** “using the Software Quality Model” — name it explicitly as the **ISO/IEC 25010 Software Quality Model**.
- **PDF p43:** Table 3 uses “1280 � 720” and “1920 � 1080”; the multiplication sign is likely a font/extraction artifact, but verify it renders as “×” in the final PDF.
- **PDF p1:** the title’s curly quotes extract as replacement characters (`�`); verify they render correctly in print, not just in extraction.

---

## 5. Recommended order of work

1. **Restore Table 5** and fix the broken p37–38 sentence.
2. **Unify the evaluation terminology** across p25, Tables 9/10/13, and Chapter V.
3. **Settle the role-management story** and update p61, p52, p54, Figure 10, and Figure 13.
4. **Clean the ERD** (remove legacy table/guest role), number it, and fix the “Figure 10” reference.
5. **Rewrite Chapter V conclusions** (five bullets above) and fix the recommendation run-on.
6. **Clean the references.**
7. **Recapture only the weak/stale screenshots:** Figure 20 (Gemini 3.x), Figure 31 (downloaded course), Figure 37 (populated curriculum), optionally Figures 21/30 and 32.
8. Re-export the PDF and run a final visual pass on the diagrams, table captions, and page breaks.

The paper does not need a content rewrite. It needs a consistency and production pass. The defense evidence itself is strong.
