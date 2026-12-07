# -*- coding: utf-8 -*-
"""Build Appendix G (Program Listing) for the BioSight capstone.

The layout follows the sample program-listing pages supplied by the user:
two dense Courier New columns, no shading, no line numbers, and an S-prefixed
page number at the top right of every page.
"""

from pathlib import Path
import re

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.style import WD_STYLE_TYPE
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "docs" / "BioSight_Appendix_G_Program_Listing.docx"

GREEN = RGBColor(0x1F, 0x5C, 0x3A)
BLACK = RGBColor(0x00, 0x00, 0x00)

SECTIONS = [
    {
        "title": "G.1  PROJECT CONFIGURATION AND BUILD FILES",
        "files": [
            "package.json",
            "next.config.ts",
            "capacitor.config.ts",
            "postcss.config.mjs",
            "eslint.config.mjs",
            "tsconfig.json",
            ".env.example",
            "public/manifest.json",
        ],
    },
    {
        "title": "G.2  DATABASE SCHEMA AND ROW-LEVEL SECURITY",
        "files": [
            "supabase/profile_avatars.sql",
            "supabase/admin_console.sql",
            "supabase/species_academy.sql",
            "supabase/class_chat.sql",
            "supabase/community_events.sql",
            "supabase/realtime.sql",
        ],
    },
    {
        "title": "G.3  APPLICATION SHELL, ROUTING, AND AUTHENTICATION",
        "files": [
            "src/app/layout.js",
            "src/app/page.js",
            "src/app/globals.css",
            "src/proxy.js",
            "src/lib/supabase.js",
            "src/lib/mailer.js",
            "src/app/login/page.js",
            "src/app/signup/page.js",
            "src/app/forgot-password/page.js",
            "src/app/auth/callback/page.js",
            "src/app/auth/reset-password/page.js",
            "src/components/NativeOAuthBridge.js",
            "src/components/SocialAuthButtons.js",
            "src/components/MaintenanceGuard.js",
            "src/components/LogoutButton.js",
            "src/hooks/useRedirectSignedIn.js",
            "src/utils/authRedirect.js",
            "src/utils/oauth.js",
        ],
    },
    {
        "title": "G.4  AI WILDLIFE SCANNER, AR VIEWER, AND SPECIES IDENTIFICATION",
        "files": [
            "src/app/scanner/page.js",
            "src/app/ar/page.js",
            "src/app/actions/identifySpecies.js",
            "src/app/actions/saveSighting.js",
            "src/app/api/scan/route.js",
            "src/utils/sound.js",
        ],
    },
    {
        "title": "G.5  DASHBOARD, MAP, SIGHTINGS, AND OFFLINE VAULT",
        "files": [
            "src/app/dashboard/page.js",
            "src/app/map/page.js",
            "src/app/sighting/page.js",
            "src/app/vault/page.js",
            "src/components/Map.js",
            "src/components/MapLoader.js",
            "src/components/MapWrapper.js",
            "src/components/MonitoringMap.js",
            "src/utils/offlineVault.js",
        ],
    },
    {
        "title": "G.6  COMMUNITY, MESSAGING, AND NOTIFICATIONS",
        "files": [
            "src/app/community/page.js",
            "src/app/chat/page.js",
            "src/app/notifications/page.js",
            "src/app/api/chat/route.js",
            "src/components/NotificationBridge.js",
            "src/utils/community.js",
            "public/runners/background.js",
        ],
    },
    {
        "title": "G.7  SPECIES ACADEMY AND LEARNING",
        "files": [
            "src/app/education/page.js",
            "src/app/education/lesson/page.js",
            "src/app/species/page.js",
            "src/app/api/generate-quiz/route.js",
            "src/app/api/species-lesson/route.js",
            "src/components/OfflineLessonReader.js",
            "src/utils/speciesLesson.js",
            "src/utils/offlineLessons.js",
        ],
    },
    {
        "title": "G.8  EDUCATOR COMMAND CENTER",
        "files": [
            "src/app/educator/page.js",
            "src/app/educator/login/page.js",
            "src/app/educator/signup/page.js",
            "src/app/educator/class/page.js",
            "src/app/class/page.js",
            "src/components/ClassChat.js",
            "src/components/ManualQuizModal.js",
        ],
    },
    {
        "title": "G.9  USER PROFILE, SETTINGS, AND DOWNLOADS",
        "files": [
            "src/app/profile/page.js",
            "src/app/settings/page.js",
            "src/app/downloads/page.js",
            "src/app/download/page.js",
            "src/app/donate/page.js",
            "src/app/privacy/page.js",
            "src/components/ProfileAvatar.js",
            "src/utils/avatar.js",
        ],
    },
    {
        "title": "G.10  ADMINISTRATION CONSOLE",
        "files": [
            "src/app/admin/layout.js",
            "src/app/admin/login/page.js",
            "src/app/admin/page.js",
            "src/app/admin/content/page.js",
            "src/app/admin/events/page.js",
            "src/app/admin/intelligence/page.js",
            "src/app/admin/progress/page.js",
            "src/app/admin/reports/page.js",
            "src/app/admin/settings/page.js",
            "src/app/admin/species/page.js",
            "src/app/admin/species/edit/page.js",
            "src/app/admin/students/page.js",
            "src/app/admin/users/page.js",
            "src/app/admin/verification/page.js",
            "src/app/api/admin/email/route.js",
            "src/app/api/intelligence/route.js",
            "src/components/admin/AdminUI.js",
            "src/components/admin/ExportMenu.js",
            "src/hooks/useAdminExport.js",
            "src/utils/adminExport.js",
        ],
    },
    {
        "title": "G.11  SHARED COMPONENTS, HOOKS, AND UTILITIES",
        "files": [
            "src/components/AppSplash.js",
            "src/components/MobileBackHandler.js",
            "src/components/OfflineBanner.js",
            "src/hooks/useRealtimeRefresh.js",
            "src/utils/supabaseClient.js",
        ],
    },
    {
        "title": "G.12  ANDROID NATIVE SHELL",
        "files": [
            "android/app/src/main/AndroidManifest.xml",
            "android/app/src/main/java/com/biosight/app/MainActivity.java",
            "android/app/build.gradle",
            "android/variables.gradle",
            "android/build.gradle",
            "android/settings.gradle",
            "android/gradle.properties",
        ],
    },
]

BASE64_RE = re.compile(r"(data:[^;,\s]+;base64,)([A-Za-z0-9+/=]{400,})")
ELIDED = []


def rel(path):
    p = Path(path)
    try:
        p = p.relative_to(ROOT)
    except ValueError:
        pass
    return str(p).replace("\\", "/")


def read_listing(path):
    raw = path.read_bytes()
    text = None
    for encoding in ("utf-8-sig", "utf-8", "cp1252"):
        try:
            text = raw.decode(encoding)
            break
        except (UnicodeDecodeError, LookupError):
            continue
    if text is None:
        text = raw.decode("utf-8", errors="replace")

    text = text.replace("\r\n", "\n").replace("\r", "\n")
    lines = []
    for number, line in enumerate(text.split("\n"), 1):
        line = line.expandtabs(4).rstrip()

        def replace(match):
            payload = match.group(2)
            ELIDED.append((rel(path), number, len(payload)))
            return (
                match.group(1)
                + "[base64-encoded image data omitted: "
                + f"{len(payload):,} characters]"
            )

        lines.append(BASE64_RE.sub(replace, line))

    while lines and not lines[-1]:
        lines.pop()
    return lines or [""]


def set_style_font(style, name, size, bold=None, color=None):
    style.font.name = name
    style.font.size = Pt(size)
    if bold is not None:
        style.font.bold = bold
    if color is not None:
        style.font.color.rgb = color

    rPr = style.element.get_or_add_rPr()
    rFonts = rPr.get_or_add_rFonts()
    for attr in ("asciiTheme", "hAnsiTheme", "eastAsiaTheme", "cstheme"):
        key = qn("w:" + attr)
        if key in rFonts.attrib:
            del rFonts.attrib[key]
    for attr in ("ascii", "hAnsi", "eastAsia", "cs"):
        rFonts.set(qn("w:" + attr), name)

    if color is not None:
        color_el = rPr.find(qn("w:color"))
        if color_el is not None:
            for attr in ("themeColor", "themeShade", "themeTint"):
                color_el.attrib.pop(qn("w:" + attr), None)


def set_columns(section, count, gap_twips=360):
    sectPr = section._sectPr
    cols = sectPr.find(qn("w:cols"))
    if cols is None:
        cols = OxmlElement("w:cols")
        sectPr.append(cols)
    cols.set(qn("w:num"), str(count))
    cols.set(qn("w:space"), str(gap_twips))
    cols.set(qn("w:equalWidth"), "1")


def restart_page_numbering(section, start=1):
    sectPr = section._sectPr
    pgNumType = OxmlElement("w:pgNumType")
    pgNumType.set(qn("w:start"), str(start))
    sectPr.insert_element_before(
        pgNumType,
        "w:cols",
        "w:formProt",
        "w:vAlign",
        "w:noEndnote",
        "w:titlePg",
        "w:textDirection",
        "w:bidi",
        "w:rtlGutter",
        "w:docGrid",
        "w:printerSettings",
        "w:sectPrChange",
    )


def add_field(paragraph, instruction, size=9.0):
    run = paragraph.add_run()
    begin = OxmlElement("w:fldChar")
    begin.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = " " + instruction + " "
    separate = OxmlElement("w:fldChar")
    separate.set(qn("w:fldCharType"), "separate")
    text = OxmlElement("w:t")
    text.text = "1"
    end = OxmlElement("w:fldChar")
    end.set(qn("w:fldCharType"), "end")
    run._r.append(begin)
    run._r.append(instr)
    run._r.append(separate)
    run._r.append(text)
    run._r.append(end)
    run.font.name = "Times New Roman"
    run.font.size = Pt(size)


def add_heading(doc, text, style_name):
    p = doc.add_paragraph(style=style_name)
    p.add_run(text)
    return p


def add_code_block(doc, lines):
    """Write code as block paragraphs with line breaks (fast in Word)."""
    chunk_size = 90
    for start in range(0, len(lines), chunk_size):
        chunk = lines[start : start + chunk_size]
        p = doc.add_paragraph(style="BioSight Code")
        for offset, line in enumerate(chunk):
            if line:
                p.add_run(line)
            if offset < len(chunk) - 1:
                p.add_run().add_break()


def build():
    doc = Document()

    section = doc.sections[0]
    section.page_width = Inches(8.5)
    section.page_height = Inches(11)
    section.top_margin = Inches(0.65)
    section.bottom_margin = Inches(0.65)
    section.left_margin = Inches(0.6)
    section.right_margin = Inches(0.6)
    section.header_distance = Inches(0.28)
    section.footer_distance = Inches(0.3)
    section.different_first_page_header_footer = False

    normal = doc.styles["Normal"]
    set_style_font(normal, "Times New Roman", 10.5)
    normal.paragraph_format.space_after = Pt(0)

    code = doc.styles.add_style("BioSight Code", WD_STYLE_TYPE.PARAGRAPH)
    code.base_style = normal
    set_style_font(code, "Courier New", 7.0, color=BLACK)
    code.paragraph_format.space_before = Pt(0)
    code.paragraph_format.space_after = Pt(0)
    code.paragraph_format.line_spacing = 1.0
    code.paragraph_format.left_indent = Inches(0)
    code.paragraph_format.right_indent = Inches(0)
    code.paragraph_format.widow_control = False
    code.paragraph_format.keep_together = False
    code.paragraph_format.keep_with_next = False

    # Suppress red spell-check squiggles over source code.
    code_rPr = code.element.get_or_add_rPr()
    no_proof = OxmlElement("w:noProof")
    code_rPr.insert_element_before(
        no_proof,
        "w:snapToGrid",
        "w:vanish",
        "w:webHidden",
        "w:color",
        "w:spacing",
        "w:w",
        "w:kern",
        "w:position",
        "w:sz",
        "w:szCs",
        "w:highlight",
        "w:u",
        "w:effect",
        "w:bdr",
        "w:shd",
        "w:fitText",
        "w:vertAlign",
        "w:rtl",
        "w:cs",
        "w:em",
        "w:lang",
        "w:eastAsianLayout",
        "w:specVanish",
        "w:oMath",
    )

    section_heading = doc.styles.add_style("Code Section", WD_STYLE_TYPE.PARAGRAPH)
    section_heading.base_style = code
    set_style_font(section_heading, "Courier New", 7.5, bold=True, color=BLACK)
    section_heading.paragraph_format.space_before = Pt(7)
    section_heading.paragraph_format.space_after = Pt(2)
    section_heading.paragraph_format.keep_with_next = True
    section_heading.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER

    file_heading = doc.styles.add_style("Code File", WD_STYLE_TYPE.PARAGRAPH)
    file_heading.base_style = code
    set_style_font(file_heading, "Courier New", 7.2, bold=True, color=BLACK)
    file_heading.paragraph_format.space_before = Pt(4)
    file_heading.paragraph_format.space_after = Pt(0)
    file_heading.paragraph_format.keep_with_next = True
    file_heading.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT

    # S-prefixed page number at the top right of every page.
    header = section.header
    header_p = header.paragraphs[0]
    header_p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    header_p.paragraph_format.space_after = Pt(0)
    s_run = header_p.add_run("S")
    s_run.font.name = "Times New Roman"
    s_run.font.size = Pt(9.0)
    add_field(header_p, "PAGE", size=9.0)

    # Validate the manifest and load every listing before writing.
    all_listings = []
    for section_no, spec in enumerate(SECTIONS, 1):
        for file_no, path_text in enumerate(spec["files"], 1):
            path = ROOT / path_text
            if not path.exists():
                raise FileNotFoundError(f"Missing listing file: {path_text}")
            all_listings.append((path_text, path, read_listing(path)))

    expected_src = {
        rel(p)
        for p in (ROOT / "src").rglob("*")
        if p.is_file() and p.suffix.lower() in (".js", ".css")
    }
    expected_sql = {rel(p) for p in (ROOT / "supabase").glob("*.sql")}
    included = {item[0] for item in all_listings}
    missing_src = sorted(expected_src - included)
    missing_sql = sorted(expected_sql - included)
    if missing_src or missing_sql:
        raise RuntimeError(
            "The appendix is incomplete. Missing source: "
            + (", ".join(missing_src) if missing_src else "none")
            + "; missing SQL: "
            + (", ".join(missing_sql) if missing_sql else "none")
        )

    # Title (one column, at the top of the first page).
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(4)
    p.paragraph_format.space_after = Pt(0)
    run = p.add_run("APPENDIX G")
    run.bold = True
    run.font.name = "Times New Roman"
    run.font.size = Pt(12)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(6)
    run = p.add_run("Program Listing")
    run.bold = True
    run.font.name = "Times New Roman"
    run.font.size = Pt(12)

    # Switch to the two-column code layout on the same page.
    code_section = doc.add_section(WD_SECTION.CONTINUOUS)
    code_section.top_margin = Inches(0.65)
    code_section.bottom_margin = Inches(0.65)
    code_section.left_margin = Inches(0.6)
    code_section.right_margin = Inches(0.6)
    code_section.header_distance = Inches(0.28)
    code_section.footer_distance = Inches(0.3)
    set_columns(code_section, 2, gap_twips=300)
    restart_page_numbering(section, 1)
    if not code_section.header.is_linked_to_previous:
        code_section.header.is_linked_to_previous = True

    for spec in SECTIONS:
        add_heading(doc, spec["title"], "Code Section")
        for path_text in spec["files"]:
            lines = next(item[2] for item in all_listings if item[0] == path_text)
            add_heading(doc, path_text, "Code File")
            add_code_block(doc, lines)
            print(f"added {path_text} ({len(lines)} lines)", flush=True)

    p = doc.add_paragraph(style="BioSight Code")
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(6)
    run = p.add_run("*** END OF APPENDIX G ***")
    run.bold = True
    run.font.name = "Courier New"
    run.font.size = Pt(7)

    cp = doc.core_properties
    cp.title = "BioSight - Appendix G: Program Listing"
    cp.subject = "Capstone Project Program Listing"
    cp.author = "BioSight Capstone Team"
    cp.keywords = "BioSight; program listing; source code; appendix; capstone"
    cp.comments = "Complete source code listing generated from commit 31bb709."

    OUT.parent.mkdir(parents=True, exist_ok=True)
    doc.save(OUT)
    print("wrote", rel(OUT), flush=True)
    print("listings", len(all_listings), "lines", sum(len(item[2]) for item in all_listings), flush=True)
    for item in ELIDED:
        print("elided", item, flush=True)


if __name__ == "__main__":
    build()
