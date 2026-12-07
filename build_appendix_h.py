# -*- coding: utf-8 -*-
"""Build Appendix H (Data Elements / Dictionary) for the BioSight capstone."""

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor

OUT = "docs/BioSight_Appendix_H_Data_Dictionary.docx"

# ---------------------------------------------------------------------------
# Data dictionary content
# Each column: (field, data type, size, default/constraint, description)
# ---------------------------------------------------------------------------

GROUPS = [
    (
        "H.1  Identity and Access",
        [
            (
                "profiles",
                "Stores the public profile of each BioSight account and its application role.",
                [
                    ("id", "uuid", "36", "NOT NULL", "PK. One-to-one with the Supabase Auth user ID."),
                    ("full_name", "text", "Variable", "NULL", "Display name used in the community, class lists, and group chat."),
                    ("email", "text", "Variable", "NULL", "Account email address used for identification and contact."),
                    ("role", "text", "Variable", "NULL", "Application role: explorer, educator, or admin. Null when no elevated role is assigned."),
                ],
            ),
            (
                "admin_audit_log",
                "Records every administrative action performed through the admin console.",
                [
                    ("id", "uuid", "36", "gen_random_uuid()", "PK. Unique audit entry."),
                    ("actor_id", "uuid", "36", "NULL", "FK \u2192 auth.users.id. Administrator who performed the action."),
                    ("actor_email", "text", "Variable", "NULL", "Email snapshot of the administrator."),
                    ("action", "text", "Variable", "NOT NULL", "Action performed (e.g., role_changed, user_banned, user_unbanned)."),
                    ("target_id", "uuid", "36", "NULL", "ID of the user or record affected by the action."),
                    ("target_email", "text", "Variable", "NULL", "Email snapshot of the affected user."),
                    ("details", "jsonb", "Variable", "'{}'::jsonb", "JSON payload with before/after values."),
                    ("created_at", "timestamptz", "8", "now()", "Date and time the action was recorded (UTC)."),
                ],
            ),
            (
                "admin_email_log",
                "Logs administrative emails sent from the console.",
                [
                    ("id", "uuid", "36", "gen_random_uuid()", "PK. Unique email log entry."),
                    ("sent_by", "uuid", "36", "NULL", "FK \u2192 auth.users.id. Administrator who sent the email."),
                    ("recipient", "text", "Variable", "NOT NULL", "Recipient email address."),
                    ("subject", "text", "Variable", "NOT NULL", "Email subject line."),
                    ("template", "text", "Variable", "'custom'", "Template used (e.g., custom, verification, announcement)."),
                    ("provider", "text", "Variable", "NULL", "Email provider or transport used."),
                    ("status", "text", "Variable", "'sent'", "Delivery status (e.g., sent, failed)."),
                    ("error", "text", "Variable", "NULL", "Error message when delivery fails."),
                    ("created_at", "timestamptz", "8", "now()", "Date and time the email was logged (UTC)."),
                ],
            ),
        ],
    ),
    (
        "H.2  Wildlife Records and Community",
        [
            (
                "species",
                "Reference catalog of Mindoro species used by the scanner, map, and Academy.",
                [
                    ("id", "uuid", "36", "gen_random_uuid()", "PK. Unique species record."),
                    ("common_name", "text", "Variable", "NOT NULL", "Common name (e.g., Tamaraw)."),
                    ("local_name", "text", "Variable", "NULL", "Local or Tagalog name."),
                    ("scientific_name", "text", "Variable", "NULL", "Scientific binomial name."),
                    ("family", "text", "Variable", "NULL", "Taxonomic family."),
                    ("status", "text", "Variable", "NULL", "Conservation or ecological status (e.g., Critically Endangered, Invasive)."),
                    ("danger_level", "text", "Variable", "NULL", "Safety classification (e.g., Safe, Aggressive, Poisonous, Venomous)."),
                    ("image", "text", "Variable", "NULL", "URL or storage path of the reference image."),
                    ("created_at", "timestamptz", "8", "now()", "Date and time the catalog entry was created (UTC)."),
                ],
            ),
            (
                "sightings",
                "Central record for AI wildlife scans and manual community posts.",
                [
                    ("sighting_id", "integer", "4", "NOT NULL", "PK. Auto-incrementing sighting number."),
                    ("user_id", "uuid", "36", "NOT NULL", "FK \u2192 auth.users.id. Owner or author of the record."),
                    ("species_id", "uuid", "36", "NULL", "Logical reference to species.id; null when the species is not in the catalog."),
                    ("image_url", "text", "Variable", "NULL", "Public URL of the photo in the sightings storage bucket."),
                    ("gps_latitude", "numeric", "Variable", "NULL", "Latitude captured with the observation."),
                    ("gps_longitude", "numeric", "Variable", "NULL", "Longitude captured with the observation."),
                    ("status", "text", "Variable", "'Pending'", "Moderation state: Pending, Verified, or Rejected."),
                    ("created_at", "timestamptz", "8", "now()", "Date and time the record was created (UTC)."),
                    ("common_name", "text", "Variable", "NULL", "Common name returned by the AI, or 'Community Post' for manual posts."),
                    ("scientific_name", "text", "Variable", "NULL", "Scientific name; 'N/A' for manual community posts."),
                    ("conservation_status", "text", "Variable", "NULL", "Conservation status returned by the AI."),
                    ("danger_level", "text", "Variable", "NULL", "Safety classification returned by the AI."),
                    ("user_name", "text", "Variable", "NULL", "Display name snapshot of the author."),
                    ("confidence", "integer", "4", "0", "AI confidence score from 0 to 100."),
                    ("danger_status", "text", "Variable", "NULL", "Denormalized danger label used by the map and community feed."),
                    ("description", "text", "Variable", "NULL", "Ecological fun fact (scans) or post text (community)."),
                    ("location", "text", "Variable", "NULL", "Human-readable location (e.g., Mindoro, Philippines)."),
                    ("species_name", "text", "Variable", "NULL", "Species name; 'Community Post' marks a manual post."),
                    ("local_name", "text", "Variable", "NULL", "Local or Tagalog species name."),
                    ("fun_fact_tagalog", "text", "Variable", "NULL", "Tagalog translation of the ecological fun fact."),
                ],
            ),
            (
                "post_likes",
                "Stores one like by a user on a sighting or community post.",
                [
                    ("id", "uuid", "36", "gen_random_uuid()", "PK. Unique like record."),
                    ("post_id", "integer", "4", "NOT NULL", "FK \u2192 sightings.sighting_id. Liked post."),
                    ("user_id", "uuid", "36", "NOT NULL", "FK \u2192 auth.users.id. User who liked the post."),
                    ("created_at", "timestamptz", "8", "now()", "Date and time the like was recorded (UTC)."),
                ],
            ),
            (
                "post_comments",
                "Stores comments written on sightings and community posts.",
                [
                    ("id", "uuid", "36", "gen_random_uuid()", "PK. Unique comment."),
                    ("post_id", "integer", "4", "NOT NULL", "FK \u2192 sightings.sighting_id. Commented post."),
                    ("user_id", "uuid", "36", "NOT NULL", "FK \u2192 auth.users.id. Comment author."),
                    ("user_name", "text", "Variable", "NULL", "Display name snapshot of the author."),
                    ("content", "text", "Variable", "NOT NULL", "Comment text."),
                    ("created_at", "timestamptz", "8", "now()", "Date and time the comment was posted (UTC)."),
                ],
            ),
            (
                "reported_comments",
                "Tracks user reports of inappropriate comments for admin review. Each user may report a given comment only once.",
                [
                    ("id", "uuid", "36", "gen_random_uuid()", "PK. Unique report."),
                    ("comment_id", "uuid", "36", "NOT NULL", "FK \u2192 post_comments.id. Reported comment."),
                    ("reporter_id", "uuid", "36", "NOT NULL", "FK \u2192 auth.users.id. User who filed the report."),
                    ("reason", "text", "Variable", "NOT NULL", "Reason selected by the reporter."),
                    ("status", "text", "Variable", "'pending'", "Report state (e.g., pending, reviewed)."),
                    ("created_at", "timestamptz", "8", "now()", "Date and time the report was filed (UTC)."),
                ],
            ),
            (
                "notifications",
                "Stores in-app notifications for likes, comments, event sign-ups, and post approvals.",
                [
                    ("id", "uuid", "36", "gen_random_uuid()", "PK. Unique notification."),
                    ("user_id", "uuid", "36", "NOT NULL", "FK \u2192 auth.users.id. Recipient of the notification."),
                    ("actor_name", "text", "Variable", "NULL", "Display name of the user who triggered the notification."),
                    ("type", "text", "Variable", "NOT NULL", "Notification type (e.g., like, comment, event_volunteer, post_approved)."),
                    ("message", "text", "Variable", "NOT NULL", "Human-readable notification text."),
                    ("post_id", "integer", "4", "NULL", "Related sighting or post ID, when applicable."),
                    ("is_read", "boolean", "1", "false", "Whether the recipient has read the notification."),
                    ("created_at", "timestamptz", "8", "now()", "Date and time the notification was created (UTC)."),
                ],
            ),
        ],
    ),
    (
        "H.3  Species Academy",
        [
            (
                "species_lessons",
                "Caches AI-generated field courses so each species course is generated once.",
                [
                    ("id", "uuid", "36", "gen_random_uuid()", "PK. Unique course."),
                    ("species_key", "text", "Variable", "NOT NULL; UQ", "Stable key used to retrieve a species course."),
                    ("common_name", "text", "Variable", "NOT NULL", "Common species name."),
                    ("scientific_name", "text", "Variable", "NULL", "Scientific name."),
                    ("local_name", "text", "Variable", "NULL", "Local or Tagalog name."),
                    ("conservation_status", "text", "Variable", "NULL", "Conservation status."),
                    ("danger_level", "text", "Variable", "NULL", "Safety classification."),
                    ("lesson_title", "text", "Variable", "'A BioSight Field Course'", "Course title."),
                    ("subtitle", "text", "Variable", "NULL", "Short course subtitle."),
                    ("overview", "text", "Variable", "NULL", "Course introduction."),
                    ("reading_minutes", "integer", "4", "8", "Estimated reading time (1\u201360 minutes)."),
                    ("sections", "jsonb", "Variable", "'[]'::jsonb", "Ordered array of lesson sections."),
                    ("how_to_help", "jsonb", "Variable", "'[]'::jsonb", "Array of conservation actions."),
                    ("quiz", "jsonb", "Variable", "'[]'::jsonb", "Array of quiz items."),
                    ("model", "text", "Variable", "'gemini-2.5-flash'", "AI model that generated the course."),
                    ("created_at", "timestamptz", "8", "now()", "Creation timestamp (UTC)."),
                    ("updated_at", "timestamptz", "8", "now()", "Last update timestamp (UTC)."),
                ],
            ),
            (
                "species_lesson_progress",
                "Tracks each student's progress and best score for a species course. Unique per user and course.",
                [
                    ("id", "uuid", "36", "gen_random_uuid()", "PK. Unique progress record."),
                    ("user_id", "uuid", "36", "NOT NULL", "FK \u2192 auth.users.id. Student."),
                    ("species_lesson_id", "uuid", "36", "NOT NULL", "FK \u2192 species_lessons.id. Course."),
                    ("is_completed", "boolean", "1", "false", "Whether the course was completed."),
                    ("passed", "boolean", "1", "false", "Whether the student passed the course quiz."),
                    ("best_score", "integer", "4", "0", "Highest quiz score achieved."),
                    ("total_questions", "integer", "4", "3", "Number of quiz questions."),
                    ("attempts", "integer", "4", "0", "Number of quiz attempts."),
                    ("last_answers", "jsonb", "Variable", "'{}'::jsonb", "Most recent answer set."),
                    ("completed_at", "timestamptz", "8", "NULL", "Completion timestamp (UTC)."),
                    ("created_at", "timestamptz", "8", "now()", "Creation timestamp (UTC)."),
                    ("updated_at", "timestamptz", "8", "now()", "Last update timestamp (UTC)."),
                ],
            ),
            (
                "species_expert_badges",
                "Awards the Species Expert badge after a student passes a species course. Unique per user and course.",
                [
                    ("id", "uuid", "36", "gen_random_uuid()", "PK. Unique badge award."),
                    ("user_id", "uuid", "36", "NOT NULL", "FK \u2192 auth.users.id. Student."),
                    ("species_lesson_id", "uuid", "36", "NOT NULL", "FK \u2192 species_lessons.id. Course."),
                    ("species_name", "text", "Variable", "NOT NULL", "Species name snapshot."),
                    ("badge_name", "text", "Variable", "'Species Expert'", "Badge label."),
                    ("score", "integer", "4", "0", "Score at the time the badge was awarded."),
                    ("awarded_at", "timestamptz", "8", "timezone('utc', now())", "Award timestamp (UTC)."),
                ],
            ),
        ],
    ),
    (
        "H.4  Educator Command Center",
        [
            (
                "classes",
                "Stores Educator Command Center classes and their join codes.",
                [
                    ("id", "uuid", "36", "gen_random_uuid()", "PK. Unique class."),
                    ("name", "text", "Variable", "NOT NULL", "Class name."),
                    ("code", "text", "Variable", "NOT NULL", "Six-character join code used by students."),
                    ("educator_id", "uuid", "36", "NOT NULL", "FK \u2192 auth.users.id. Class owner or educator."),
                    ("created_at", "timestamptz", "8", "now()", "Creation timestamp (UTC)."),
                ],
            ),
            (
                "class_enrollments",
                "Links students to the classes they joined. Unique per class and student.",
                [
                    ("id", "uuid", "36", "gen_random_uuid()", "PK. Unique enrollment."),
                    ("class_id", "uuid", "36", "NOT NULL", "FK \u2192 classes.id. Joined class."),
                    ("user_id", "uuid", "36", "NOT NULL", "FK \u2192 auth.users.id. Enrolled student."),
                    ("joined_at", "timestamptz", "8", "now()", "Join timestamp (UTC)."),
                ],
            ),
            (
                "class_modules",
                "Groups class materials into ordered modules.",
                [
                    ("id", "uuid", "36", "gen_random_uuid()", "PK. Unique module."),
                    ("class_id", "uuid", "36", "NOT NULL", "FK \u2192 classes.id. Parent class."),
                    ("title", "text", "Variable", "NOT NULL", "Module title."),
                    ("description", "text", "Variable", "NULL", "Module description."),
                    ("created_at", "timestamptz", "8", "now()", "Creation timestamp (UTC)."),
                ],
            ),
            (
                "class_materials",
                "Stores lessons, files, and quizzes inside class modules.",
                [
                    ("id", "uuid", "36", "gen_random_uuid()", "PK. Unique material."),
                    ("module_id", "uuid", "36", "NOT NULL", "FK \u2192 class_modules.id. Parent module."),
                    ("type", "text", "Variable", "NOT NULL", "Material type: lesson, file, or quiz."),
                    ("title", "text", "Variable", "NOT NULL", "Material title."),
                    ("content", "text", "Variable", "NULL", "Lesson body, file URL, or JSON quiz payload."),
                    ("created_at", "timestamptz", "8", "now()", "Creation timestamp (UTC)."),
                ],
            ),
            (
                "class_chat_messages",
                "Stores persistent group chat messages for each class.",
                [
                    ("id", "uuid", "36", "gen_random_uuid()", "PK. Unique message."),
                    ("class_id", "uuid", "36", "NOT NULL", "FK \u2192 classes.id. Class chat."),
                    ("sender_id", "uuid", "36", "NOT NULL", "FK \u2192 auth.users.id. Message author."),
                    ("sender_name", "text", "Variable", "NULL", "Display name snapshot."),
                    ("sender_role", "text", "Variable", "'student'", "Sender role: educator or student."),
                    ("content", "text", "Variable", "NOT NULL", "Message text (1\u20132,000 characters)."),
                    ("created_at", "timestamptz", "8", "now()", "Sent timestamp (UTC)."),
                ],
            ),
        ],
    ),
    (
        "H.5  Learning Content",
        [
            (
                "modules",
                "Top-level modules of the BioSight Academy curriculum.",
                [
                    ("id", "uuid", "36", "gen_random_uuid()", "PK. Unique module."),
                    ("title", "text", "Variable", "NOT NULL", "Module title."),
                    ("description", "text", "Variable", "NULL", "Module description."),
                    ("icon", "text", "Variable", "'\U0001F420'", "Emoji or icon identifier."),
                    ("order", "integer", "4", "NOT NULL", "Display order in the Academy."),
                    ("created_at", "timestamptz", "8", "now()", "Creation timestamp (UTC)."),
                ],
            ),
            (
                "lessons",
                "Lesson content inside Academy modules.",
                [
                    ("id", "uuid", "36", "gen_random_uuid()", "PK. Unique lesson."),
                    ("module_id", "uuid", "36", "NOT NULL", "FK \u2192 modules.id. Parent module."),
                    ("title", "text", "Variable", "NOT NULL", "Lesson title."),
                    ("content", "text", "Variable", "NULL", "Lesson body."),
                    ("category", "text", "Variable", "NULL", "Lesson category (e.g., Education)."),
                    ("author", "text", "Variable", "NULL", "Author name."),
                    ("status", "text", "Variable", "'Published'", "Publication status."),
                    ("views", "integer", "4", "0", "View counter."),
                    ("created_at", "timestamptz", "8", "now()", "Creation timestamp (UTC)."),
                    ("type", "text", "Variable", "'lesson'", "Content type (e.g., lesson)."),
                ],
            ),
            (
                "quizzes",
                "Quiz items attached to Academy lessons.",
                [
                    ("id", "uuid", "36", "gen_random_uuid()", "PK. Unique quiz item."),
                    ("lesson_id", "uuid", "36", "NOT NULL", "FK \u2192 lessons.id. Parent lesson."),
                    ("question", "text", "Variable", "NOT NULL", "Quiz question."),
                    ("options", "jsonb", "Variable", "NOT NULL", "Array of answer choices."),
                    ("correct_answer", "text", "Variable", "NOT NULL", "Correct answer."),
                    ("xp_reward", "integer", "4", "0", "Experience points awarded for a correct answer."),
                    ("created_at", "timestamptz", "8", "now()", "Creation timestamp (UTC)."),
                ],
            ),
            (
                "user_progress",
                "Tracks lesson and class-material completion and quiz scores.",
                [
                    ("id", "uuid", "36", "gen_random_uuid()", "PK. Unique progress record."),
                    ("user_id", "uuid", "36", "NOT NULL", "FK \u2192 auth.users.id. Student."),
                    ("lesson_id", "uuid", "36", "NULL", "Logical reference to lessons.id. Completed Academy lesson."),
                    ("is_completed", "boolean", "1", "false", "Completion flag."),
                    ("completed_at", "timestamptz", "8", "NULL", "Completion timestamp (UTC)."),
                    ("high_score", "integer", "4", "0", "Highest quiz score."),
                    ("saved_answers", "jsonb", "Variable", "NULL", "Saved answer set."),
                    ("material_id", "uuid", "36", "NULL", "Logical reference to class_materials.id. Completed class material."),
                    ("score", "integer", "4", "NULL", "Latest quiz score."),
                ],
            ),
        ],
    ),
    (
        "H.6  Community Events",
        [
            (
                "community_events",
                "Conservation events created by administrators for volunteers.",
                [
                    ("id", "uuid", "36", "gen_random_uuid()", "PK. Unique event."),
                    ("organizer_id", "uuid", "36", "NOT NULL", "FK \u2192 auth.users.id. Admin organizer."),
                    ("organizer_name", "text", "Variable", "NULL", "Organizer name snapshot."),
                    ("title", "text", "Variable", "NOT NULL", "Event title (3\u2013120 characters)."),
                    ("description", "text", "Variable", "NULL", "Event details (up to 2,000 characters)."),
                    ("category", "text", "Variable", "'Cleanup'", "Category: Cleanup, Monitoring, Planting, Education, Rescue, or Other."),
                    ("location", "text", "Variable", "NULL", "Event location."),
                    ("event_start", "timestamptz", "8", "NOT NULL", "Start date and time (UTC)."),
                    ("event_end", "timestamptz", "8", "NULL", "End date and time (UTC)."),
                    ("capacity", "integer", "4", "NULL", "Maximum number of volunteers."),
                    ("created_at", "timestamptz", "8", "now()", "Creation timestamp (UTC)."),
                ],
            ),
            (
                "event_volunteers",
                "Links volunteers to community events. Unique per event and user.",
                [
                    ("id", "uuid", "36", "gen_random_uuid()", "PK. Unique volunteer sign-up."),
                    ("event_id", "uuid", "36", "NOT NULL", "FK \u2192 community_events.id. Event."),
                    ("user_id", "uuid", "36", "NOT NULL", "FK \u2192 auth.users.id. Volunteer."),
                    ("volunteer_name", "text", "Variable", "NULL", "Volunteer name snapshot."),
                    ("created_at", "timestamptz", "8", "now()", "Sign-up timestamp (UTC)."),
                ],
            ),
        ],
    ),
    (
        "H.7  System Configuration",
        [
            (
                "system_settings",
                "Single-row table for platform-wide settings.",
                [
                    ("id", "integer", "4", "1", "PK. Fixed row identifier (always 1)."),
                    ("maintenance_mode", "boolean", "1", "false", "When true, the maintenance guard blocks normal app use."),
                ],
            ),
        ],
    ),
]


# ---------------------------------------------------------------------------
# Document helpers
# ---------------------------------------------------------------------------

def set_cell_shading(cell, fill):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), fill)
    tc_pr.append(shd)


def set_repeat_table_header(row):
    tr_pr = row._tr.get_or_add_trPr()
    tbl_header = OxmlElement("w:tblHeader")
    tbl_header.set(qn("w:val"), "true")
    tr_pr.append(tbl_header)


def prevent_row_split(row):
    tr_pr = row._tr.get_or_add_trPr()
    cant_split = OxmlElement("w:cantSplit")
    tr_pr.append(cant_split)


def set_cell_margins(cell, top=50, start=70, bottom=50, end=70):
    tc = cell._tc
    tc_pr = tc.get_or_add_tcPr()
    tc_mar = tc_pr.first_child_found_in("w:tcMar")
    if tc_mar is None:
        tc_mar = OxmlElement("w:tcMar")
        tc_pr.append(tc_mar)
    for m, v in (("top", top), ("start", start), ("bottom", bottom), ("end", end)):
        node = tc_mar.find(qn(f"w:{m}"))
        if node is None:
            node = OxmlElement(f"w:{m}")
            tc_mar.append(node)
        node.set(qn("w:w"), str(v))
        node.set(qn("w:type"), "dxa")


def style_table(table):
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    widths = [Inches(1.45), Inches(0.80), Inches(0.60), Inches(1.05), Inches(2.60)]
    for row in table.rows:
        prevent_row_split(row)
        for idx, cell in enumerate(row.cells):
            cell.width = widths[idx]
            cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
            set_cell_margins(cell)
    for idx, col in enumerate(table.columns):
        col.width = widths[idx]
    set_repeat_table_header(table.rows[0])


def add_heading(doc, text, size=12, space_before=14, space_after=4, color=None):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(space_before)
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.keep_with_next = True
    run = p.add_run(text)
    run.bold = True
    run.font.name = "Times New Roman"
    run.font.size = Pt(size)
    if color:
        run.font.color.rgb = RGBColor(*color)
    return p


def add_body(doc, text, size=11, italic=False, space_after=4, align=None, keep_with_next=False):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.line_spacing = 1.15
    p.paragraph_format.keep_with_next = keep_with_next
    if align:
        p.alignment = align
    run = p.add_run(text)
    run.italic = italic
    run.font.name = "Times New Roman"
    run.font.size = Pt(size)
    return p


def add_table(doc, columns):
    table = doc.add_table(rows=1, cols=5)
    table.style = "Table Grid"
    headers = ["Field", "Data Type", "Size", "Default / Constraint", "Description"]
    hdr = table.rows[0]
    for idx, name in enumerate(headers):
        cell = hdr.cells[idx]
        cell.text = ""
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_after = Pt(0)
        run = p.add_run(name)
        run.bold = True
        run.font.name = "Times New Roman"
        run.font.size = Pt(8.5)
        set_cell_shading(cell, "E2EFDA")
    for field, dtype, size, default, desc in columns:
        row = table.add_row()
        for idx, value in enumerate((field, dtype, size, default, desc)):
            cell = row.cells[idx]
            cell.text = ""
            p = cell.paragraphs[0]
            p.paragraph_format.space_after = Pt(0)
            p.paragraph_format.line_spacing = 1.0
            run = p.add_run(value)
            run.font.name = "Times New Roman"
            run.font.size = Pt(8.5)
            if idx == 0:
                run.bold = True
    style_table(table)
    return table


def add_page_number_footer(section):
    footer = section.footer
    p = footer.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run()
    fld_begin = OxmlElement("w:fldChar")
    fld_begin.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = " PAGE "
    fld_end = OxmlElement("w:fldChar")
    fld_end.set(qn("w:fldCharType"), "end")
    run._r.append(fld_begin)
    run._r.append(instr)
    run._r.append(fld_end)
    run.font.name = "Times New Roman"
    run.font.size = Pt(9)


def build():
    doc = Document()

    # Page setup: Letter, 1-inch margins.
    sec = doc.sections[0]
    sec.page_width = Inches(8.5)
    sec.page_height = Inches(11)
    sec.top_margin = Inches(1)
    sec.bottom_margin = Inches(1)
    sec.left_margin = Inches(1)
    sec.right_margin = Inches(1)
    add_page_number_footer(sec)

    # Base style.
    normal = doc.styles["Normal"]
    normal.font.name = "Times New Roman"
    normal.font.size = Pt(11)
    normal.paragraph_format.space_after = Pt(4)

    # Title block.
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(2)
    run = p.add_run("APPENDIX H")
    run.bold = True
    run.font.name = "Times New Roman"
    run.font.size = Pt(14)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(10)
    run = p.add_run("Data Elements / Dictionary")
    run.bold = True
    run.font.name = "Times New Roman"
    run.font.size = Pt(13)

    add_body(
        doc,
        "This appendix documents the relational data elements of BioSight: An AI-Powered "
        "Mindoro Wildlife Identification, Monitoring, and Shared Educational Platform. "
        "The dictionary covers the application-owned PostgreSQL tables hosted on Supabase "
        "and groups them by module: Identity and Access, Wildlife Records and Community, "
        "Species Academy, Educator Command Center, Learning Content, Community Events, and "
        "System Configuration.",
        size=11,
        space_after=6,
    )

    add_body(
        doc,
        "Supabase Auth owns the auth.users table. Its primary key (id, uuid) is referenced "
        "by the application tables through user_id or id columns; Supabase-managed columns "
        "such as encrypted passwords and authentication timestamps are not redefined here.",
        size=10.5,
        italic=True,
        space_after=6,
    )

    add_heading(doc, "Conventions", size=11.5, space_before=4, space_after=3)
    conventions = [
        "PK = primary key; FK = foreign key; UQ = unique constraint.",
        "NULL means the column is optional; NOT NULL means the column is required.",
        "gen_random_uuid() and now() are PostgreSQL default functions.",
        "timestamptz values are stored in UTC; numeric sizes are shown as variable where PostgreSQL does not enforce a fixed length.",
        "\u201cLogical reference\u201d means the relationship is maintained by the application but is not enforced by a database foreign key.",
    ]
    for item in conventions:
        p = doc.add_paragraph(item, style="List Bullet")
        p.paragraph_format.space_after = Pt(1)
        for run in p.runs:
            run.font.name = "Times New Roman"
            run.font.size = Pt(10)

    add_body(
        doc,
        "The legacy stairway_students roster is retained only for backward compatibility and "
        "is excluded from this dictionary; current class rosters are derived from "
        "class_enrollments. The legacy guest role is likewise not part of the current "
        "explorer/educator/admin model. student_profiles is a Supabase Storage bucket, not a "
        "relational table.",
        size=9.5,
        italic=True,
        space_after=8,
    )

    table_no = 0
    for group_title, tables in GROUPS:
        add_heading(doc, group_title, size=12, space_before=14, space_after=4, color=(0x1F, 0x5C, 0x3A))
        for name, purpose, columns in tables:
            table_no += 1
            add_heading(
                doc,
                f"Table H.{table_no}. {name}",
                size=10.5,
                space_before=10,
                space_after=2,
            )
            add_body(
                doc,
                f"Purpose: {purpose}",
                size=9.5,
                italic=True,
                space_after=3,
                keep_with_next=True,
            )
            add_table(doc, columns)

    add_heading(doc, "Notes on Data Integrity", size=11.5, space_before=16, space_after=4)
    notes = [
        "All user-owned rows reference auth.users.id. Deleting an Auth user cascades to the user's dependent rows where the foreign key declares ON DELETE CASCADE.",
        "sightings.status is the moderation gate: only Verified records appear in the public community feed and map; AI results start as Pending.",
        "species_lessons, species_lesson_progress, and species_expert_badges are protected by Row Level Security so students can read only their own progress and badges.",
        "community_events and event_volunteers are protected by Row Level Security; only administrators can create events, and capacity is checked before a volunteer is accepted.",
        "class_chat_messages is protected by Row Level Security; membership is derived from classes.educator_id and class_enrollments.",
    ]
    for item in notes:
        p = doc.add_paragraph(item, style="List Bullet")
        p.paragraph_format.space_after = Pt(2)
        for run in p.runs:
            run.font.name = "Times New Roman"
            run.font.size = Pt(9.5)

    doc.save(OUT)
    print("wrote", OUT, "tables:", table_no)


if __name__ == "__main__":
    build()
