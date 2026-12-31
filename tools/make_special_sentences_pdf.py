"""Render docs/11_special_sentences.md as a PDF, with no PDF library: plain
PDF 1.4 with the built-in Helvetica fonts, letter paper, one column.

The markdown is simple and this reads only what it uses: a "# " title,
"## " section headings, paragraphs, and "- " bullets whose text before
" -- " is the sentence to type (set in bold) and after it what happens.
Continuation lines of a bullet or paragraph are indented or plain lines
up to the next blank line.

Run from the repository root:
    python -I tools/make_special_sentences_pdf.py
    python -I tools/make_special_sentences_pdf.py docs/11_special_sentences.md docs/11_special_sentences.pdf
"""
import io
import os
import sys

PAGE_W, PAGE_H = 612, 792
MARGIN = 54
TOP = PAGE_H - MARGIN
BOTTOM = MARGIN + 18
TITLE_SIZE = 17
HEAD_SIZE = 12.5
BODY_SIZE = 9.6
FOOT_SIZE = 7.5
LEADING = 1.3
BULLET_INDENT = 14

# Helvetica character widths (AFM, per 1000 em) for ASCII 32 to 126.
WIDTHS = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278,
          556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
          1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
          667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
          333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556,
          556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584]

# Helvetica-Bold character widths (AFM, per 1000 em) for ASCII 32 to 126.
BOLD_WIDTHS = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278,
               556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611,
               975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778,
               667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556,
               333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611,
               611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584]


def text_width(text, size, bold):
    table = BOLD_WIDTHS if bold else WIDTHS
    total = 0
    for char in text:
        code = ord(char)
        total += table[code - 32] if 32 <= code <= 126 else 556
    return total * size / 1000.0


def pdf_text(text):
    return text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


class Page:
    def __init__(self):
        self.ops = []

    def text(self, x, y, size, text, bold=False):
        font = "/F2" if bold else "/F1"
        self.ops.append("BT %s %.1f Tf %.1f %.1f Td (%s) Tj ET" % (font, size, x, y, pdf_text(text)))

    def line(self, x1, y1, x2, y2):
        self.ops.append("0.5 w %.1f %.1f m %.1f %.1f l S" % (x1, y1, x2, y2))


def parse(lines):
    """Blocks: ("title", text), ("head", text), ("para", text), ("bullet", sentence, rest)."""
    blocks = []
    current = None

    def close():
        nonlocal current
        if current:
            kind, text = current
            text = " ".join(text.split())
            if kind == "bullet":
                if " -- " in text:
                    sentence, rest = text.split(" -- ", 1)
                else:
                    sentence, rest = text, ""
                blocks.append(("bullet", sentence.strip(), rest.strip()))
            else:
                blocks.append((kind, text))
        current = None

    for raw in lines:
        line = raw.rstrip("\n")
        if not line.strip():
            close()
        elif line.startswith("# "):
            close()
            blocks.append(("title", line[2:].strip()))
        elif line.startswith("## "):
            close()
            blocks.append(("head", line[3:].strip()))
        elif line.startswith("- "):
            close()
            current = ("bullet", line[2:])
        elif current:
            current = (current[0], current[1] + " " + line.strip())
        else:
            current = ("para", line.strip())
    close()
    return blocks


class Layout:
    def __init__(self):
        self.pages = []
        self.page = None
        self.y = 0
        self.new_page()

    def new_page(self):
        self.page = Page()
        self.pages.append(self.page)
        self.y = TOP

    def need(self, height):
        if self.y - height < BOTTOM:
            self.new_page()

    def runs(self, runs, x_start, width, size, first_indent=0):
        """Lay out runs of (text, bold), wrapping words; returns nothing."""
        words = []
        for text, bold in runs:
            for word in text.split(" "):
                if word:
                    words.append((word, bold))
        space = text_width(" ", size, False)
        line_h = size * LEADING
        lines = []
        current, used, limit = [], 0, width - first_indent
        for word, bold in words:
            wide = text_width(word, size, bold)
            if current and used + space + wide > limit:
                lines.append(current)
                current, used, limit = [], 0, width
            if current:
                used += space
            current.append((word, bold))
            used += wide
        if current:
            lines.append(current)
        # keep a bullet's first two lines together
        self.need(line_h * min(2, len(lines)))
        for index, line in enumerate(lines):
            if self.y - line_h < BOTTOM:
                self.new_page()
            self.y -= line_h
            x = x_start + (first_indent if index == 0 else 0)
            # join neighbouring words of one weight into one piece of text,
            # so the font's own spacing is used inside a run
            pieces = []
            for word, bold in line:
                if pieces and pieces[-1][1] == bold:
                    pieces[-1][0] += " " + word
                else:
                    pieces.append([word, bold])
            for piece, bold in pieces:
                self.page.text(x, self.y, size, piece, bold)
                x += text_width(piece, size, bold) + space

    def gap(self, points):
        self.y -= points


def build(blocks):
    lay = Layout()
    width = PAGE_W - 2 * MARGIN
    for block in blocks:
        kind = block[0]
        if kind == "title":
            lay.runs([(block[1], True)], MARGIN, width, TITLE_SIZE)
            lay.gap(6)
            lay.page.line(MARGIN, lay.y, PAGE_W - MARGIN, lay.y)
            lay.gap(8)
        elif kind == "head":
            lay.need(HEAD_SIZE * 4)
            lay.gap(8)
            lay.y -= HEAD_SIZE
            lay.page.text(MARGIN, lay.y, HEAD_SIZE, block[1], True)
            lay.gap(4)
        elif kind == "para":
            lay.runs([(block[1], False)], MARGIN, width, BODY_SIZE)
            lay.gap(4)
        elif kind == "bullet":
            sentence, rest = block[1], block[2]
            runs = [(sentence, True)]
            if rest:
                runs.append((" " + rest, False))
            lay.need(BODY_SIZE * LEADING * 2)
            lay.page.text(MARGIN + 2, lay.y - BODY_SIZE * LEADING, BODY_SIZE, "-")
            lay.runs(runs, MARGIN + BULLET_INDENT, width - BULLET_INDENT, BODY_SIZE)
            lay.gap(2.5)
    total = len(lay.pages)
    for number, page in enumerate(lay.pages, 1):
        foot = "Guy's Story Stage: special sentences. Page %d of %d." % (number, total)
        page.text(MARGIN, MARGIN - 8, FOOT_SIZE, foot)
    return lay.pages


def write_pdf(pages, out_path):
    objects = []

    def add(obj):
        objects.append(obj)
        return len(objects)

    # WinAnsiEncoding keeps the apostrophe straight (StandardEncoding draws it curly)
    font1 = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>")
    font2 = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>")
    page_ids = []
    pages_id_placeholder = len(objects) + 1 + 2 * len(pages)
    for page in pages:
        stream = "\n".join(page.ops)
        content = add("<< /Length %d >>\nstream\n%s\nendstream" % (len(stream), stream))
        page_ids.append(add("<< /Type /Page /Parent %d 0 R /MediaBox [0 0 %d %d] /Contents %d 0 R "
                            "/Resources << /Font << /F1 %d 0 R /F2 %d 0 R >> >> >>"
                            % (pages_id_placeholder, PAGE_W, PAGE_H, content, font1, font2)))
    kids = " ".join("%d 0 R" % pid for pid in page_ids)
    pages_id = add("<< /Type /Pages /Kids [%s] /Count %d >>" % (kids, len(page_ids)))
    assert pages_id == pages_id_placeholder
    catalog = add("<< /Type /Catalog /Pages %d 0 R >>" % pages_id)
    out = ["%PDF-1.4"]
    offsets = []
    position = len(out[0]) + 1
    for index, obj in enumerate(objects):
        offsets.append(position)
        piece = "%d 0 obj\n%s\nendobj" % (index + 1, obj)
        out.append(piece)
        position += len(piece) + 1
    xref_at = position
    out.append("xref\n0 %d\n0000000000 65535 f " % (len(objects) + 1))
    for offset in offsets:
        out.append("%010d 00000 n " % offset)
    out.append("trailer\n<< /Size %d /Root %d 0 R >>\nstartxref\n%d\n%%%%EOF" % (len(objects) + 1, catalog, xref_at))
    with io.open(out_path, "w", encoding="ascii", newline="\n") as handle:
        handle.write("\n".join(out))


def main():
    source = sys.argv[1] if len(sys.argv) > 1 else "docs/11_special_sentences.md"
    out_path = sys.argv[2] if len(sys.argv) > 2 else "docs/11_special_sentences.pdf"
    with io.open(source, "r", encoding="ascii") as handle:
        blocks = parse(handle.readlines())
    pages = build(blocks)
    os.makedirs(os.path.dirname(out_path) or ".", exist_ok=True)
    write_pdf(pages, out_path)
    print("wrote", out_path, len(pages), "pages", len(blocks), "blocks")


if __name__ == "__main__":
    main()
