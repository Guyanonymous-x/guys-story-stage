"""Write the printable word list PDF for a release, by grade, with no
PDF library: plain PDF 1.4 with the built-in Helvetica fonts.

Run from the repository root:
    node tools/dump_words.js > words.json   (or let this script run it)
    python -I tools/make_word_list_pdf.py Releases/v1/word_list_v1.0.0.pdf
"""
import json
import os
import subprocess
import sys

PAGE_W, PAGE_H = 612, 792          # letter, points
MARGIN = 40
COLUMNS = 5
LINE = 11
BODY_SIZE = 9
HEAD_SIZE = 13
TITLE_SIZE = 18
GRADE_NAMES = [("K", "Kindergarten"), ("1", "Grade 1"), ("2", "Grade 2"),
               ("3", "Grade 3"), ("4", "Grade 4"), ("5", "Grade 5")]
GROUP_ORDER = ["Things", "Doing", "Looks", "Feelings", "How", "Where", "Small"]

DUMP = r"""
globalThis.SM = {};
var fs = require("fs"), path = require("path");
"core/colours.js data/nouns.js data/verbs.js data/words.js parser/lexicon.js".split(" ").forEach(function (file) {
  eval(fs.readFileSync(path.join("src/js", file), "utf8"));
});
var data = SM.data, lex = SM.lexicon, grades = data.grades || {};
function gradeOf(word) {
  var found = Object.keys(grades).filter(function (key) { return Array.isArray(grades[key]) && grades[key].indexOf(word) >= 0; })[0];
  if (found) return found;
  var entry = lex.nouns[word] || lex.verbs[word];
  return entry && entry.grade ? String(entry.grade) : "2";
}
var out = {};
Object.keys(data.wall).forEach(function (group) {
  var seen = {};
  out[group] = data.wall[group].filter(function (word) { if (seen[word]) return false; seen[word] = true; return true; })
    .map(function (word) { return [word, gradeOf(word)]; });
});
process.stdout.write(JSON.stringify(out));
"""


def pdf_text(text):
    return text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


class Page:
    def __init__(self):
        self.ops = []

    def text(self, x, y, size, text, bold=False):
        font = "/F2" if bold else "/F1"
        self.ops.append("BT %s %d Tf %.1f %.1f Td (%s) Tj ET" % (font, size, x, y, pdf_text(text)))

    def line(self, x1, y1, x2, y2):
        self.ops.append("%.1f %.1f m %.1f %.1f l S" % (x1, y1, x2, y2))


def build(words_by_group, version):
    pages = []
    col_w = (PAGE_W - 2 * MARGIN) / COLUMNS
    for grade_key, grade_name in GRADE_NAMES:
        groups = []
        for group in GROUP_ORDER:
            picked = [word for word, grade in words_by_group.get(group, []) if grade == grade_key]
            if picked:
                groups.append((group, picked))
        if not groups:
            continue
        page = Page()
        pages.append(page)
        top = PAGE_H - MARGIN
        page.text(MARGIN, top - TITLE_SIZE, TITLE_SIZE, "Guy's Story Stage: words for " + grade_name, True)
        count = sum(len(picked) for _, picked in groups)
        page.text(MARGIN, top - TITLE_SIZE - 14, BODY_SIZE,
                  "%d new words at this grade. Earlier grades' words stay in play. Version %s." % (count, version))
        page.line(MARGIN, top - TITLE_SIZE - 20, PAGE_W - MARGIN, top - TITLE_SIZE - 20)
        y = top - TITLE_SIZE - 34
        col = 0
        bottom = MARGIN

        def place(line_text, size, bold):
            nonlocal y, col, page
            if y < bottom:
                col += 1
                y = top - TITLE_SIZE - 34
                if col >= COLUMNS:
                    page = Page()
                    pages.append(page)
                    page.text(MARGIN, top - HEAD_SIZE, HEAD_SIZE, "Guy's Story Stage: words for " + grade_name + " (continued)", True)
                    col = 0
                    y = top - HEAD_SIZE - 20
            page.text(MARGIN + col * col_w, y, size, line_text, bold)
            y -= LINE

        for group, picked in groups:
            if y < bottom + 3 * LINE:
                y = bottom - 1
            place(group, HEAD_SIZE - 2, True)
            for word in picked:
                place(word, BODY_SIZE, False)
            y -= LINE * 0.5
    return pages


def write_pdf(pages, out_path):
    objects = []

    def add(obj):
        objects.append(obj)
        return len(objects)

    font1 = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")
    font2 = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>")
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
    with open(out_path, "w", encoding="ascii", newline="\n") as handle:
        handle.write("\n".join(out))


def main():
    out_path = sys.argv[1]
    version = sys.argv[2] if len(sys.argv) > 2 else "1.0.0"
    dump = subprocess.run(["node", "-e", DUMP], capture_output=True, text=True, check=True)
    words_by_group = json.loads(dump.stdout)
    pages = build(words_by_group, version)
    os.makedirs(os.path.dirname(out_path) or ".", exist_ok=True)
    write_pdf(pages, out_path)
    print("wrote", out_path, len(pages), "pages")


if __name__ == "__main__":
    main()
