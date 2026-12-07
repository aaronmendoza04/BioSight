# BioSight Final PDF Re-Audit — `public/BioFinal (1).pdf`

**Re-audit date:** 2 December 2026  
**Paper audited:** `public/BioFinal (1).pdf` (104 pages)  
**Previous paper:** `public/BioFinal - Copy.pdf` (101 pages)  
**Verdict:** **Improved, but still not defense-clean.** Table numbering, the p37–38 sentence, the use-case/activity diagrams, the context diagram, and Figure 17 are fixed. Five substantive issues remain: construct naming, Chapter V objective coverage, the role-management contradiction, the ERD, and the references.

> Page numbers are **PDF page numbers**.

---

## 1. What is now fixed

| Item | Status | Evidence |
|---|---|---|
| **Table numbering** | **Fixed** | Tables now run continuously: 5 Respondents, 6 Likert, 7 Implementation, 8–13 Chapter IV. No 4 → 6 gap. |
| **p37–38 broken sentence** | **Fixed** | Now reads “…community feed and donation information page foster public citizen science participation.” |
| **Use-Case “Manage Users”** | **Fixed** | Figure 10 now uses “Verify Sightings & Moderate Content” and “View Roster & Audit Logs.” |
| **Activity diagram role management** | **Fixed** | Figure 11 now uses “Verify Sightings & Moderate Content.” |
| **Context diagram user management** | **Fixed** | Admin inputs no longer list “User management.” |
| **Figure 17 “Add New” vs “Add Admin”** | **Fixed** | Screenshot now shows “Add admin”; text matches. |
| **Figure 20 Gemini 2.5** | **Explained, not recaptured** | Text now says the screenshot shows the 2.5 indicator “prior to upgrading the backend route to Gemini 3.x.” Honest, but the screenshot is still stale. |
| **Table 5–13 references** | **Fixed** | “Table 5 shows…,” “Table 12 summarizes…,” “Table 13 presents…” all match. |
| **Table 13 implementation dates** | **Still aligned** | Matches Table 7 phase dates. |
| **Respondent majority and Likert items** | **Still correct** | Students 40%; items 1.2 and 2.2 labeled “Agree.” |
| **Objective 1 danger level** | **Still present** | Objectives, scope, Table 2, architecture, summary, Chapter V. |

---

## 2. Still must-fix

### B1. Construct names still do not match ISO 25010

The paper now lists four constructs on p25, but uses the wrong names:

> “Functional **Sustainability**, Operational Performance & Efficiency, Usability, and Reliability.”

The same split appears inside the evaluation chapter:

- **Table 8 caption (p86):** “Functional **Sustainability** of the System”
- **Table 8 column heading (p86):** “Functional **Suitability**”
- **Table 8 item 1.4:** “functional **sustainability**”
- **Table 9 caption (p87):** “**Performance Efficiency** of the System”
- **Table 9 column heading (p87):** “**Operational Performance & Efficiency**”
- **Table 9 item 2.3:** “operational performance and efficiency”
- **Table 12 (p90):** “Functional **Sustainability**” and “Operational Performance & Efficiency”
- **Chapter V summary (p95):** same two names
- **Chapter V conclusion 4 (p96):** same two names

**Why it matters:** ISO/IEC 25010 uses **Functional Suitability** and **Performance Efficiency**. “Functional Sustainability” is not an ISO 25010 characteristic. The caption and the table header currently disagree on the same page.

**Fix:** Replace every occurrence of **“Functional Sustainability” → “Functional Suitability”** and **“Operational Performance & Efficiency” → “Performance Efficiency”** in:
- p25
- Table 8 caption and item 1.4 (p86)
- Table 9 column heading and item 2.3 (p87)
- Table 12 rows (p90)
- Chapter V summary and conclusion 4 (pp. 95–96)

---

### B2. Chapter V conclusions do not cover all four objectives

Current conclusions (pp. 95–97):

1. Multi-modal wildlife identification + GPS + conservation status + danger level + bilingual facts — **Objective 1**.
2. Leaflet GIS + IndexedDB + Supabase + administrative verification queues — **mixes Objective 1 and Objective 4**.
3. BioSight Academy + BioBot + AI Quiz Builder + gamification + community/volunteer tools — **Objective 2 plus community**.
4. Evaluation results — **evaluation**, but still uses the old construct names.

**Objective 3 — the Educator Command Center (class codes, rosters, analytics, group chat, Jitsi) — has no conclusion.** Objective 4 is only partial inside conclusion 2.

There are also grammar errors:

- Conclusion 2: “The researchers successfully **integrate** … **provides** MBCFI personnel…” → “The researchers successfully **integrated** … **providing**…” or “**integrating** … **provides**…”
- Conclusion 3: “The researchers successfully **incorporating** … **promote**…” → “The researchers successfully **incorporated** … **promoting**…” or “**incorporating** … **promote**…”
- Conclusion 3 ends without a period.

**Fix:** Use one conclusion per objective plus the evaluation:

> 1. BioSight successfully provides AI-powered Species, Scat, Sound, and Footprint scanning through the Gemini 3.x Flash/Flash-Lite fallback chain, returning bilingual ecological facts, conservation status, and a danger level (Safe, Aggressive, or Poisonous), with GPS geotagging when online, an IndexedDB vault for deferred scanning, and a “Learn more about this species” field course.
>
> 2. BioSight successfully provides an interactive learning hub through the BioBot AI tutor, auto-generated species courses, and gamified progression using scan-derived XP and leveling, achievement badges, Daily Expeditions, and session-level quiz feedback.
>
> 3. BioSight successfully integrates an Educator Command Center with 6-character class join codes, roster and quiz analytics, persistent group chats, and external Jitsi Meet live session launchers, connecting classroom instruction with field observations.
>
> 4. BioSight successfully provides MBCFI with a centralized cloud repository and administrative dashboard for reviewing and verifying wildlife logs, moderating community posts and events, viewing user-role directories, monitoring GIS conservation maps, presenting official donation information and links, and generating AI-assisted ecosystem intelligence reports with CSV exports.
>
> 5. The 50-respondent evaluation produced an overall mean of 3.57 (“Strongly Agree”) across Functional Suitability (3.56), Performance Efficiency (3.51), Usability (3.66), and Reliability (3.53), indicating positive software quality and operational readiness.

Also fix **“volunteer’s/community members”** on p95 to **“volunteers/community members.”**

---

### B3. Role-management contradiction remains

The limitation is now precise:

- **p7:** “full server-side user role assignment (Make Admin) and account restriction (Ban User) remain UI placeholders reserved for future enhancement.”
- **p66:** “the ‘Make Admin’ and ‘Ban User’ options function as demonstration placeholders pending full server-side administrative controls.”

But these still claim working user management:

- **p53:** “The diagram shows that administrators **manage users**, validate observations, and oversee system content.” The context diagram no longer shows user management, so the text now contradicts the figure.
- **p55:** “Administrators **manage users**, validate observation records…”
- **p62:** “administrators can monitor wildlife sightings, **manage user accounts**, review and verify submitted data…”
- **Figure 13 (DFD), process 1.0:** “profile management, and **role assignment**.”
- **Figure 13 (DFD), process 7.0:** “**Manages users**, content, resources, system settings, and platform moderation.”

**Fix:** Keep the placeholder story and change these to **“review user accounts,” “review and filter user roles,”** or **“account review.”** Specifically:
- p53 and p55: “Administrators **review user accounts**…”
- p62: “**review user accounts**”
- DFD 1.0: “profile management and **account review**”
- DFD 7.0: “**Reviews user accounts**, content, resources, system settings, and platform moderation.”

Alternatively, if the demo shows Make Admin/Ban working, update p7 and p66 instead. Do not leave both stories in the paper.

---

### B4. ERD still has legacy content and the wrong figure reference

**PDF pp. 55–56, Database Schema figure:**

- The ERD is still **unnumbered**.
- The text still says **“The Database Schema presented in Figure 10”** — Figure 10 is the Use-Case Diagram.
- The ERD still contains **`stairway_students [LEGACY ROSTER]`**.
- The ERD’s system layer still lists **`admin - educator - student - guest`**. The paper uses three roles; `guest` is legacy.

The ERD image was not changed between the two PDFs.

**Fix:**
1. Remove `stairway_students` and `guest` from the ERD.
2. Caption and number it. Cleanest: make it **Figure 14**, then shift Figures 14–39 to **15–40** and update captions. Or add it as **Figure 13a** if you want to avoid renumbering.
3. Change “presented in Figure 10” to the new number or “shown below.”

---

### B5. References still have duplicates and a broken fragment

The References section (pp. 99–104) still contains:

- **Duplicate entries:** CBD (2022) twice; GBIF (2023) “What is GBIF?” twice; IUCN (2024) twice; MBCFI (2024) “About MBCFI” twice; UNESCO (2023) “Education for Sustainable Development” twice and “Guidance for Generative AI” twice; UNEP (2022) twice.
- **Broken fragment (p99):** “counting, and describing wild animals in camera-trapimages.https://www.pnas.org/doi/10.1073/pnas. 1719 36711 5” — this is the old, split Norouzzadeh entry. The correct full entry now appears on pp. 101–102, so the fragment is a duplicate.
- **Stray line (p101):** “Norouzzadeh, M.” immediately before the full entry.
- **Orphaned URLs (p101):** “https://www.citizenscience.gov” and “https://www.iucn.org” at the top of the page, separated from their entries.
- **Broken spacing in URLs:** “ustai nable- development,” “1 0.1111/2041-210X.13075,” “ringe ropen.com,” etc.

**Fix:** Rebuild the reference list from the citations actually used, delete duplicates and the broken fragment, and run a final spacing/URL check.

---

## 3. Should-fix

| Item | Location | Note |
|---|---|---|
| **Survey instrument no longer in the paper** | pp. 57–59 | Table 5 is now Respondents. The 18-item questionnaire from the Word source is gone. The Chapter IV tables show the item wording, so this may be acceptable, but if your adviser expects the instrument in the manuscript, add it as an **Appendix** table (e.g., Table A1) rather than reopening the 1–13 numbering. |
| **Table 7 typo** | p60 | “November 1. 2025” → “November 1, 2025.” |
| **Figure 9 typo** | p48 | “Researches & Educators” → “Researchers & Educators.” |
| **Figure 12 discussion placement** | pp. 54–55 | The paragraph “Figure 12 presents…” appears after Figure 13. Move it before Figure 13, or relabel it to describe Figure 13. |
| **Partner organizations** | pp. 53–55; Figures 12–13 | The context diagram and DFD still show Partner Organizations (government, NGOs, academic institutions) and data-sharing requests. The app is MBCFI-only. Remove the entity or add a scope note that partner data sharing is a future integration. |
| **Figure 20 stale screenshot** | p69 | The text now explains the Gemini 2.5 indicator, but a screenshot showing 2.5 in a paper claiming 3.x is still a weak evidence point. Recapture with the 3.x label if possible. |
| **Figure 31 empty state** | p79 | “No downloads yet.” Does not prove offline download/read. Recapture with a downloaded course. |
| **Figure 37 empty state** | p83 | “Curriculum is empty.” Does not show the builder with content. Recapture with a module/lesson/quiz visible. |
| **Figure 32 payment wording** | p80 | “Proceed to Payment” can imply integrated payment. The text says external MBCFI links; add a caption note (“opens the official MBCFI donation page”) or recapture the external handoff. |
| **Recommendation run-on** | p97 | “…user role management add persistent archiving…” → add a comma/“and” between the two items, and before “continue refining.” |

---

## 4. Bottom line

The paper is closer. The remaining blockers are concentrated:

1. **Rename the constructs** to Functional Suitability and Performance Efficiency everywhere.
2. **Rewrite Chapter V conclusions** so all four objectives have one.
3. **Align the role story** — p53/p55/p62 and the DFD still say “manage users” while p7/p66 say placeholder.
4. **Clean the ERD** and number it; fix the “Figure 10” reference.
5. **Clean the references.**

Everything else is polish. The implementation evidence, statistics, respondent data, Likert labels, and Objective 1 danger-level proof are solid.
