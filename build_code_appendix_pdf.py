# -*- coding: utf-8 -*-
"""Build Appendix G (Program Listing) as a PDF.

The layout follows the sample program-listing pages: dense two-column
Courier New code, no shading or borders, subsystem/file headings in bold,
and an S-prefixed page number at the top right of every page.
"""

from pathlib import Path
import sys

import pymupdf

import build_code_appendix as source

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "docs" / "BioSight_Appendix_G_Program_Listing.pdf"

# ---------------------------------------------------------------------------
# Page geometry (US Letter, all values in points)
# ---------------------------------------------------------------------------
PAGE_W = 612.0
PAGE_H = 792.0
LEFT = 43.2          # 0.60 in
RIGHT = 43.2         # 0.60 in
TOP = 46.8           # 0.65 in
BOTTOM = 46.8        # 0.65 in
GAP = 20.0           # gutter between the two columns
COL_W = (PAGE_W - LEFT - RIGHT - GAP) / 2.0
MAX_BASELINE = PAGE_H - BOTTOM - 3.0

CODE_SIZE = 7.0
HEAD_SIZE = 7.0
LINE_H = 8.0
CODE_CHARS = 60
FIRST_BASELINE = 108.0   # below the APPENDIX G title on page 1
LATER_BASELINE = 56.0    # below the running page number on later pages

FONT_REGULAR = r"C:\Windows\Fonts\cour.ttf"
FONT_BOLD = r"C:\Windows\Fonts\courbd.ttf"


def split_code_line(text):
    """Wrap a source line at the fixed column width, preferring spaces."""
    if len(text) <= CODE_CHARS:
        return [text]
    chunks = []
    rest = text
    while len(rest) > CODE_CHARS:
        window = rest[:CODE_CHARS]
        cut = window.rfind(" ")
        if cut >= CODE_CHARS // 2:
            chunks.append(rest[:cut].rstrip())
            rest = rest[cut + 1 :]
        else:
            chunks.append(rest[:CODE_CHARS])
            rest = rest[CODE_CHARS:]
    if rest:
        chunks.append(rest)
    return chunks


def split_heading(text, limit=CODE_CHARS):
    """Wrap a heading, preferring word boundaries for section titles."""
    if len(text) <= limit:
        return [text]
    parts = []
    rest = text
    while len(rest) > limit:
        cut = rest.rfind(" ", 0, limit + 1)
        if cut < limit // 2:
            cut = limit
        parts.append(rest[:cut].rstrip())
        rest = rest[cut:].lstrip()
    if rest:
        parts.append(rest)
    return parts


class ProgramListing:
    def __init__(self):
        self.doc = pymupdf.open()
        self.page = None
        self.page_no = 0
        self.col = 0
        self.y = 0.0
        self.toc = [[1, "APPENDIX G \u2014 Program Listing", 1]]

        self.code_font = pymupdf.Font(fontfile=FONT_REGULAR)
        self.bold_font = pymupdf.Font(fontfile=FONT_BOLD)
        self.advance = self.code_font.text_length("M", fontsize=CODE_SIZE)
        self.replaced = 0
        self.dropped = 0
        self.placed_code_lines = 0
        self.wrapped_code_lines = 0

    # -- text helpers -------------------------------------------------------
    def clean(self, text):
        """Keep only glyphs Courier New can draw, replacing the rest."""
        out = []
        for ch in text:
            cp = ord(ch)
            if cp in (0x200D, 0xFE0E, 0xFE0F):
                self.dropped += 1
                continue
            if 32 <= cp <= 126:
                out.append(ch)
            elif self.code_font.has_glyph(cp):
                out.append(ch)
            else:
                out.append("?")
                self.replaced += 1
        return "".join(out)

    def width(self, text, font, size):
        return font.text_length(text, fontsize=size)

    def mono_runs(self, text):
        """Split text into ASCII and non-ASCII runs.

        ASCII is written with a simple-encoded copy of Courier New so the
        PDF text layer keeps real spaces, hyphens, and punctuation.  The
        remaining glyphs use the Unicode-encoded copy of the same font.
        """
        runs = []
        current = ""
        current_ascii = None
        for ch in text:
            is_ascii = ord(ch) < 127
            if current and is_ascii != current_ascii:
                runs.append((current, current_ascii))
                current = ""
            current_ascii = is_ascii
            current += ch
        if current:
            runs.append((current, current_ascii))
        return runs

    def draw_mono(self, x, baseline, text, *, bold=False, align="left"):
        if not text:
            return
        step = self.advance if not bold else self.bold_font.text_length("M", fontsize=HEAD_SIZE)
        if align == "center":
            x += (COL_W - len(text) * step) / 2.0
        position = 0
        for run, is_ascii in self.mono_runs(text):
            fontname = (
                ("bolds" if bold else "codes")
                if is_ascii
                else ("bold" if bold else "code")
            )
            self.page.insert_text(
                (x + position * step, baseline),
                run,
                fontname=fontname,
                fontsize=HEAD_SIZE if bold else CODE_SIZE,
                color=(0, 0, 0),
            )
            position += len(run)

    # -- page and column flow ----------------------------------------------
    def column_x(self):
        return LEFT + self.col * (COL_W + GAP)

    def new_page(self):
        self.page_no += 1
        self.page = self.doc.new_page(width=PAGE_W, height=PAGE_H)
        self.page.insert_font(fontname="code", fontfile=FONT_REGULAR, set_simple=False)
        self.page.insert_font(fontname="codes", fontfile=FONT_REGULAR, set_simple=True)
        self.page.insert_font(fontname="bold", fontfile=FONT_BOLD, set_simple=False)
        self.page.insert_font(fontname="bolds", fontfile=FONT_BOLD, set_simple=True)
        self.draw_page_number()
        if self.page_no == 1:
            self.draw_title()
            self.y = FIRST_BASELINE
        else:
            self.y = LATER_BASELINE
        self.col = 0

    def advance_column(self):
        if self.col == 0:
            self.col = 1
            self.y = FIRST_BASELINE if self.page_no == 1 else LATER_BASELINE
        else:
            self.new_page()

    def ensure(self, line_count=1, space_before=0.0):
        while self.y + space_before + (line_count - 1) * LINE_H > MAX_BASELINE:
            self.advance_column()
            if self.y == LATER_BASELINE:
                space_before = 0.0
        return space_before

    # -- fixed page elements ------------------------------------------------
    def draw_page_number(self):
        label = f"S{self.page_no}"
        font = pymupdf.Font(fontname="tiro")
        size = 9.0
        x = PAGE_W - RIGHT - self.width(label, font, size)
        self.page.insert_text(
            (x, 30.0), label, fontname="tiro", fontsize=size, color=(0, 0, 0)
        )

    def draw_title(self):
        for text, baseline in (("APPENDIX G", 66.0), ("Program Listing", 84.0)):
            font = pymupdf.Font(fontname="tibo")
            size = 12.0
            x = (PAGE_W - self.width(text, font, size)) / 2.0
            self.page.insert_text(
                (x, baseline), text, fontname="tibo", fontsize=size, color=(0, 0, 0)
            )

    # -- content ------------------------------------------------------------
    def add_code_line(self, text):
        chunks = split_code_line(text)
        if len(chunks) > 1:
            self.wrapped_code_lines += len(chunks) - 1
        for chunk in chunks:
            self.ensure(1)
            self.draw_mono(self.column_x(), self.y, chunk)
            self.y += LINE_H
        self.placed_code_lines += 1

    def add_heading(self, text, *, section=False, toc_level=None):
        parts = split_heading(text)
        space_before = 6.0 if section else 3.0
        space_before = self.ensure(len(parts) + 2, space_before)
        for index, part in enumerate(parts):
            x_base = self.column_x()
            self.draw_mono(
                x_base,
                self.y + (space_before if index == 0 else 0.0),
                part,
                bold=True,
                align="center" if section else "left",
            )
            self.y = self.y + (space_before if index == 0 else 0.0) + LINE_H
        if toc_level is not None:
            self.toc.append([toc_level, text, self.page_no])

    def add_section(self, title):
        self.add_heading(title, section=True, toc_level=1)

    def add_file(self, path_text):
        self.add_heading(path_text, toc_level=2)

    # -- output -------------------------------------------------------------
    def build(self):
        self.new_page()
        for spec in source.SECTIONS:
            self.add_section(spec["title"])
            for path_text in spec["files"]:
                path = ROOT / path_text
                if not path.exists():
                    raise FileNotFoundError(f"Missing listing file: {path_text}")
                lines = source.read_listing(path)
                self.add_file(path_text)
                for line in lines:
                    self.add_code_line(self.clean(line))

        self.ensure(1, 6.0)
        self.draw_mono(
            self.column_x(),
            self.y + 6.0,
            "*** END OF APPENDIX G ***",
            bold=True,
            align="center",
        )

        self.doc.set_toc(self.toc)
        self.doc.set_metadata(
            {
                "title": "BioSight - Appendix G: Program Listing",
                "author": "BioSight Capstone Team",
                "subject": "Capstone Project Program Listing",
                "keywords": "BioSight; program listing; source code; appendix; capstone",
                "creator": "PyMuPDF",
                "producer": "PyMuPDF",
            }
        )
        OUT.parent.mkdir(parents=True, exist_ok=True)
        self.doc.save(OUT, garbage=4, deflate=True)
        self.doc.close()
        print(f"wrote {OUT.relative_to(ROOT)}", flush=True)


def main():
    listing = ProgramListing()
    listing.build()
    print("pages", listing.page_no, flush=True)
    print("listings", sum(len(spec["files"]) for spec in source.SECTIONS), flush=True)
    print("source code lines", listing.placed_code_lines, flush=True)
    print("wrapped continuation lines", listing.wrapped_code_lines, flush=True)
    print("replaced non-Courier glyphs", listing.replaced, flush=True)
    print("dropped zero-width glyphs", listing.dropped, flush=True)
    if source.ELIDED:
        for item in source.ELIDED:
            print("elided", item, flush=True)


if __name__ == "__main__":
    sys.exit(main())
