# BioSight Final Paper Audit — `public/BioFinal.docx`

**Audit date:** 29 November 2026  
**Paper audited:** `public/BioFinal.docx` (modified 29 Nov 2026, 3:24 PM)  
**Compared against:** current app in `src/`, `docs/ALIGNMENT_AUDIT.md`, and the four study objectives  
**Verdict:** **Content-aligned, not yet defense-clean.** All four objectives are implemented and shown in Chapter IV, and Chapter V now contains real evaluation results. The remaining problems are internal consistency, table/figure numbering, and a few claims that overstate what the app actually does.

> `P###` markers below are audit indices from the text extraction, not Word paragraph numbers. Search the quoted text to locate each item.

---

## 1. What is already aligned

- **Objective 1** — Multi-modal Species, Scat, Sound, and Footprint scanning; Gemini 3.x Flash/Flash-Lite fallback; bilingual facts; GPS geotagging; IndexedDB offline vault; “Learn more about this species.”
- **Objective 2** — BioBot tutor; auto-generated species courses; XP and leveling; 15 badges; Daily Expeditions; session-level quiz feedback.
- **Objective 3** — Educator Command Center; 6-character class codes; roster and quiz analytics; persistent class chat; external Jitsi Meet launchers.
- **Objective 4** — Admin verification queue; scan database; community/event moderation; user-role directory; GIS map; official MBCFI donation links; AI-assisted ecosystem report; CSV export.
- **Evaluation** — Chapter IV now reports 50 respondents and four measured constructs: Functional Suitability 3.56, Performance Efficiency 3.51, Usability 3.66, Reliability 3.53; overall 3.57.
- **Chapter V** — Summary, Conclusion, and Recommendation are present.
- **Scope guardrails** — No SQLite, heatmaps, leaderboards/streak counts, integrated payments, in-app live hosting, or role-management claim in the functional requirements.

---

## 2. Objective-to-evidence map

| Objective | Paper evidence | App evidence / figures | Status |
|---|---|---|---|
| **1. AI identification + conservation status + danger level + BioBot module** | P40; Table 2 row “Multi-Modal AI Wildlife Identification”; P125; P436 | Figure 27 (AI Wildlife Scanner Lens); Figure 6 (BioBot Field Course showing “Critically Endangered” and “Aggressive”); Figure 29 (Academy) | **Aligned in app; paper text omits danger level** |
| **2. Interactive learning hub + gamification** | P41; Table 2 rows “BioBot AI Tutor,” “Gamified Learning Engine” | Figure 8 (dashboard XP/level); Figure 29 (Academy); Figure 31 (offline library); Figure 5 (BioBot); Figure 7 (quiz builder) | **Aligned** |
| **3. Educator Command Center** | P42; Table 2 row “Educator Command Center” | Figures 33–39 (educator login, dashboard, create class, roster, curriculum, class chat, Jitsi launcher); Figure 7 | **Aligned** |
| **4. Cloud repository + admin dashboard** | P43; Table 2 rows “Admin-Reviewed Community & Events,” “Data Analytics & Ecosystem Reports,” “Administration & Moderation Module” | Figures 14–23 (admin login, dashboard, analytics, user management, verification, scan database, AI intelligence, events, content manager, reported content); Figure 28 (GIS map); Figure 32 (donation information) | **Aligned; two wording overclaims** |

**Important figure correction:** `BioFinal.docx` ends at **Figure 39**. Figure 38 is Class Group Chat; Figure 39 is Live Session Launcher. The older “Figure 41/42” references are stale.

---

## 3. Must-fix before defense

### B1. Evaluation model contradicts itself

- Chapter I defines **UTAUT** and its four acceptance constructs (`P75`).
- Chapter III says the evaluation covers **six** dimensions: functional suitability, performance efficiency, reliability, security, maintainability, and usability (`P119`).
- Chapter III also says the survey used “System Evaluation Metrics and the **UTAUT** model” (`P163`).
- Chapter IV measures **four ISO 25010 constructs** only (`P409`–`P422`).

**Why it matters:** The panel will ask which evaluation model was actually used. The results only support four ISO 25010 constructs.

**Fix:** Standardize the entire paper to the four measured ISO 25010 constructs: **Functional Suitability, Performance Efficiency, Usability, Reliability**.

- Replace the UTAUT definition in `P75` with an ISO/IEC 25010 definition.
- Rewrite `P119` to list only the four measured constructs.
- Replace “UTAUT model” in `P163` with “ISO/IEC 25010 Software Quality Model.”
- Rewrite the Chapter IV intro (`P408`) to name the four constructs instead of seven.

### B2. Table 8 is used twice; every later table number is off by one

- `Table 8. Implementation Plan` — Chapter III (`P271`).
- `Table 8. Functional Sustainability of the System` — Chapter IV (`P410`).

The actual table sequence is 1 Gantt, 2 Functional Requirements, 3 Laptop, 4 Software, 5 Questionnaire, 6 Respondents, 7 Likert, 8 Implementation Plan, then the Chapter IV tables.

**Fix:** Renumber Chapter IV tables and all in-text references:

| Current | Correct |
|---|---|
| Table 8 — Functional Sustainability | **Table 9** |
| Table 9 — Performance Efficiency | **Table 10** |
| Table 10 — Usability | **Table 11** |
| Table 11 — Reliability | **Table 12** |
| Table 12 — Summary Results | **Table 13** |
| Table 13 — Implementation Results | **Table 14** |

Also update `P411`, `P414`, `P417`, `P420`, `P422`, and `P426`.

### B3. Two item-level means are interpreted incorrectly

The paper’s own four-point scale (`Table 7`) is:

| Range | Interpretation |
|---|---|
| 3.50–4.00 | Strongly Agree |
| 2.50–3.49 | Agree |
| 1.50–2.49 | Disagree |
| 1.00–1.49 | Strongly Disagree |

Two rows violate it:

- **Functional Suitability item 1.2 = 3.30** — labeled “Strongly Agree”; should be **“Agree.”**
- **Performance Efficiency item 2.2 = 3.36** — labeled “Strongly Agree”; should be **“Agree.”**

The construct-level means (3.56, 3.51, 3.66, 3.53) and the overall 3.57 are correctly “Strongly Agree.” The error is item-level only.

### B4. Table 6 narrative reverses the largest group

`P264` says: “Most of the respondents are volunteers and community members (30%), followed by students (40%)…”

**Fix:** “Most of the respondents are students (40%), followed by volunteers and community members (30%), researchers and educators (10%), MBCFI personnel (10%), and IT experts (10%).”

### B5. The implementation timeline contradicts itself

Chapter III’s plan (`Table 8`) and Chapter IV’s results (`Table 13`, soon Table 14) give different dates:

| Activity | Chapter III plan | Chapter IV results |
|---|---|---|
| Requirements | Oct 15–Nov 1, 2025 | Oct 15–31, 2025 |
| Data gathering | Nov 1–30, 2025 | Nov 1–16, 2025 |
| Planning/design | Nov 22, 2025–Jan 25, 2026 | Nov 15–Jan 16, **2025** (impossible) |
| Development | Jan 3–Jun 3, 2026 | Dec 15, 2025–May 27, 2026 |
| Testing | Jul 5–Aug 1, 2026 | Jan 26–May 19, 2026 |
| Finalization | Aug 1–Oct 1, 2026 | Aug 16–Oct 20, 2026 |

**Why it matters:** The Chapter IV table is presented as actual results, but it conflicts with the approved plan and contains a year that ends before it starts.

**Fix:** Choose one authoritative timeline. Recommended: make Chapter IV reflect the actual dates, then update Chapter III’s plan to match; at minimum, correct `November 15–January 16, 2025` to **2026** and align testing/finalization. If the plan is authoritative, rewrite Chapter IV’s “Targeted Date” column to match Table 8.

### B6. Role-management claims exceed the implementation

- `P300`: “administrators can … **manage user accounts**.”
- `P312`: “Make Admin” and “Ban User” are **demonstration placeholders** pending full server-side controls.
- `P436`: “**role and content moderation**.”
- `P452`: “complete full server-side administrative controls for **user role management**” is future work.

**Fix:** Use “review user accounts,” “view/filter user roles,” and “content moderation and user-directory review.” Do not claim role changes are functional.

Also soften the diagram narratives that say administrators “manage users” (`P222`, `P236`, `P241`) to “review user accounts and roles.”

### B7. Objective 1 still omits the danger level

The app returns **conservation status plus a danger level** (`Safe`, `Aggressive`, `Poisonous`), and Figure 6 shows both “Critically Endangered” and “Aggressive.” The paper mentions conservation status and bilingual facts but not danger level in:

- The Objective 1 statement (`P40`).
- Table 2’s multi-modal row (`R2`).
- The emerging-technology description (`P125`).
- The scope (`P45`).
- The Chapter V summary (`P436`).

**Fix:** Add “danger level (Safe, Aggressive, or Poisonous)” to all five places. This is also the revised Objective 1 slide copy.

### B8. Chapter V does not close Objective 4 and merges Objectives 2 and 3

Current conclusions (`P440`–`P443`):

1. General platform conclusion.
2. Objective 1 (AI + offline).
3. Objectives 2 **and** 3 combined (gamification + Educator Command Center).
4. Evaluation result.

There is no explicit Objective 4 conclusion, even though Chapter IV demonstrates the admin dashboard.

**Fix:** Use one conclusion per objective, plus the evaluation conclusion. Suggested replacement text is in Section 5.

---

## 4. Should-fix alignment gaps

### 4.1 Chapter IV intro lists seven dimensions but measures four

`P408` says the assessment covers “Functionality, Reliability, Performance, Usability, Security, Compatibility, and Maintainability.” Only four are measured.

**Fix:** “This section presents the evaluation of BioSight across the four ISO/IEC 25010 software quality constructs measured in this study: Functional Suitability, Performance Efficiency, Usability, and Reliability.”

### 4.2 RLS wording is broader in Chapter IV than in Chapter III

- Chapter III Table 5 item 4.2 correctly scopes RLS to **supported modules** (class chat, community events, species academy).
- Chapter IV Table 11 item 4.2 says RLS broadly “restricts student permissions, preserving educator data integrity.”
- `P420` repeats the broad claim.

**Fix:** “Access controls and Row Level Security (RLS) policies on supported modules properly restrict unauthorized permissions and preserve educator data integrity.”

### 4.3 Terminology is inconsistent

| Current variants | Standardize to |
|---|---|
| Functional Sustainability / Functional Suitability | **Functional Suitability** |
| Operational Performance & Efficiency / Performance Efficiency | **Performance Efficiency** |

Change the questionnaire headings, construct definitions, table headings, summary table, Chapter V, and item 1.4/2.3 wording. This also fixes the missing space in `FunctionalSustainability` in Table 12.

### 4.4 Table 5 questionnaire is missing the “1” scale column

The header row is `| 4 | 3 | 2 |` with a blank fifth cell. Add **1** so the four-point scale is complete.

### 4.5 Figure numbering and references are broken

- The **Database Schema** section (`P243`) has no figure caption, but `P244` calls it “Figure 10.” Figure 10 is the Use-Case Diagram.
- `P241` says “Figure 12 presents the primary data flow,” but Diagram 0 is **Figure 13**; Figure 12 is the Context Diagram.

**Fix:** Add a numbered caption for the Database Schema (e.g., Figure 14) and shift Chapter IV figures accordingly, or use a lettered sub-figure if renumbering is too risky. Correct `P241` to “Figure 13.” Then update all subsequent figure references.

### 4.6 Context diagram, DFD, and ERD still contain legacy content

The context diagram/DFD narratives still describe **partner organizations** contributing resources and receiving reports (`P236`, `P241`), which is outside the current scope. The ERD still contains legacy `stairway_students` and a `guest` role.

**Fix:** Redraw the context diagram/DFD to the current actors (Learner, Educator, MBCFI Administrator, BioBot, external Gemini/Jitsi/donation channels), and regenerate the ERD from the current Supabase schema. If redrawing is not possible before defense, add a scope note and avoid presenting those diagrams as the final schema.

### 4.7 Figure 6 is the best Objective 1 evidence — use it explicitly

Figure 6 shows “Critically Endangered” and “Aggressive.” Its description (`P148`) only discusses the BioBot field course. Add one sentence that the same result screen displays conservation status and danger level, then opens the BioBot module.

### 4.8 Minor wording

- `P300` “After designing and evaluating” is awkward; use “This section presents the evaluation…”
- `Table 13` row “System Planning and Design | November 15–January 16, 2025” — fix year.
- `P437` “volunteer’s/community members” — use “volunteers/community members.”
- `P436` “role and content moderation” — see B6.

---

## 5. Suggested Chapter V replacement text

### Summary sentence to revise (`P436`)

> “…with bilingual ecological facts, **conservation status and danger level (Safe, Aggressive, or Poisonous)**, and deeper species exploration via ‘Learn more about this species’… and an administrative console with verification queues, **content moderation and user-directory review**, CSV export, and AI-assisted ecosystem intelligence reporting.”

### Conclusions (`P440`–`P443`)

Replace the four current bullets with:

1. BioSight provides a unified mobile and web platform that supports Mindoro wildlife identification, spatial biodiversity monitoring, environmental education, and citizen science engagement for the Mindoro Biodiversity Conservation Foundation Inc. (MBCFI).
2. **Objective 1:** BioSight successfully deploys AI-powered Species, Scat, Sound, and Footprint scanning through the Gemini 3.x Flash/Flash-Lite fallback chain, returning bilingual ecological facts, conservation status, and a danger level (Safe, Aggressive, or Poisonous), with GPS geotagging when online, an IndexedDB vault for deferred scanning, and a “Learn more about this species” field course.
3. **Objective 2:** BioSight provides an interactive learning hub through the BioBot AI tutor, auto-generated species courses, and gamified progression using scan-derived XP and leveling, achievement badges, Daily Expeditions, and session-level quiz feedback.
4. **Objective 3:** BioSight integrates an Educator Command Center with 6-character class join codes, roster and quiz analytics, persistent group chats, and external Jitsi Meet live session launchers, connecting classroom instruction with field observations.
5. **Objective 4:** BioSight provides MBCFI with a centralized cloud repository and administrative dashboard for reviewing and verifying wildlife logs, moderating community posts and events, viewing user role directories, monitoring GIS conservation maps, presenting official donation information and links, and generating AI-assisted ecosystem intelligence reports with CSV exports.
6. **Evaluation:** The 50-respondent evaluation produced an overall mean of 3.57 (“Strongly Agree”) across Functional Suitability (3.56), Performance Efficiency (3.51), Usability (3.66), and Reliability (3.53), indicating positive software quality and operational readiness.

### Recommendation to tighten (`P452`)

Keep the future-work wording for role management, but make it explicit that the current release only reviews roles:

> “…complete full server-side administrative controls for user role management, **which are currently limited to role display and filtering**…”

---

## 6. Statistical consistency check

| Construct | Mean | Rank | Correct interpretation |
|---|---:|---:|---|
| Usability | 3.66 | 1 | Strongly Agree |
| Functional Suitability | 3.56 | 2 | Strongly Agree |
| Reliability | 3.53 | 3 | Strongly Agree |
| Performance Efficiency | 3.51 | 4 | Strongly Agree |
| **Overall** | **3.57** | — | **Strongly Agree** |

Item-level corrections:

| Item | Mean | Current label | Correct label |
|---|---:|---|---|
| Functional Suitability 1.2 | 3.30 | Strongly Agree | **Agree** |
| Performance Efficiency 2.2 | 3.36 | Strongly Agree | **Agree** |

All other item means are at or above 3.50 and are correctly labeled.

---

## 7. Deck implications

The 7-slide deck (title, demo, Objectives 1–4, closing) can be built now, with these constraints:

- **Slide 3 (Objective 1):** Use the revised copy: “Scan species, scat, sound, or footprints with AI and see conservation status plus a danger level, then generate a BioBot learning module from the result.” Chips: `Critically Endangered` · `Safe / Aggressive / Poisonous` · `Bilingual facts`. Evidence: scanner result → status + danger level → BioBot module. Use Figure 6 as the hero proof, supported by Figure 27 and Figure 29.
- **Slide 5 (Objective 3):** Use Figure 38 (Class Group Chat) and Figure 39 (Live Session Launcher), not the stale Figure 41/42 labels.
- **Slide 6 (Objective 4):** Use Figure 18 (verification queue), Figure 17 (user directory), Figure 28 (GIS map), and Figure 20 (AI intelligence) with the CSV export.
- **Do not add a results slide** to the 7-slide plan. If the panel asks, cite 3.57 / “Strongly Agree” verbally.
- **Owner:** The paper names no individual owner. Keep **MBCFI** as the project owner/beneficiary unless the panel requires a person’s name.

---

## 8. Decisions needed

1. **Patch approval** — Apply the text-only fixes to a copy (`public/BioFinal_Audited.docx`), leaving the original untouched?
2. **Timeline source** — Use Chapter III’s plan or Chapter IV’s actual dates as the single source of truth?
3. **Diagram scope** — Redraw the ERD/context/DFD, or add a scope note and leave the diagrams as-is?
4. **Owner name** — Keep MBCFI, or replace it with an individual?
5. **Media** — Confirm the demo video and screenshots for the deck.

---

## 9. Bottom line

The substance is there: the app implements all four objectives, Chapter IV shows the matching screens, and Chapter V now reports real results. The paper is not yet safe to print because it tells three different stories about the evaluation model, duplicates a table number, misreads two Likert items, and contains an impossible date. Fix the eight blockers first; the rest is polish.
