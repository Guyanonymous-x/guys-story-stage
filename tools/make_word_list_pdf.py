"""Write the printable word list PDF for a release, by grade, with no
PDF library: plain PDF 1.4 with the built-in Helvetica fonts.

The core words come first, one page per grade. After them comes one
section per word pack (the pack files named in src/index.html, so a new
pack is picked up without a change here), its words by grade and group,
with a line saying the pack can be turned off in Settings.

Run from the repository root:
    python -I tools/make_word_list_pdf.py Releases/v1/word_list_v1.0.0.pdf 1.0.0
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
// the pack files in the order the page loads them (pack.js first)
var page = fs.readFileSync("src/index.html", "utf8");
var packFiles = [];
page.replace(/<script src="js\/(data\/packs\/[^"]+)"/g, function (whole, file) { packFiles.push(file); return whole; });
["core/colours.js", "data/nouns.js", "data/verbs.js", "data/words.js"].concat(packFiles, ["parser/lexicon.js"]).forEach(function (file) {
  eval(fs.readFileSync(path.join("src/js", file), "utf8"));
});
var data = SM.data, lex = SM.lexicon, grades = data.grades || {};
function gradeOf(word) {
  var found = Object.keys(grades).filter(function (key) { return Array.isArray(grades[key]) && grades[key].indexOf(word) >= 0; })[0];
  if (found) return found;
  var entry = lex.nouns[word] || lex.verbs[word];
  return entry && entry.grade ? String(entry.grade) : "2";
}
// the core words by wall group, with every pack off
var core = {};
Object.keys(data.wall).forEach(function (group) {
  var seen = {};
  core[group] = data.wall[group].filter(function (word) { if (seen[word]) return false; seen[word] = true; return true; })
    .map(function (word) { return [word, gradeOf(word)]; });
});
// each pack's own words, the pack turned on alone: its things and doing words
var packs = [];
var loader = lex.packs;
if (loader) {
  loader.available().forEach(function (name) {
    loader.set([name]);
    var groups = { Things: [], Doing: [] };
    loader.wordsOf(name).forEach(function (word) {
      groups[lex.nouns[word] ? "Things" : "Doing"].push([word, gradeOf(word)]);
    });
    packs.push({ name: name, title: loader.titleOf(name), groups: groups });
  });
  loader.set([]);
}
process.stdout.write(JSON.stringify({ core: core, packs: packs }));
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


def section(pages, title, subtitle, blocks):
    """One titled run of pages: headed blocks of words flow down the columns
    and on to continuation pages. blocks is a list of (heading, size, words)."""
    col_w = (PAGE_W - 2 * MARGIN) / COLUMNS
    page = Page()
    pages.append(page)
    top = PAGE_H - MARGIN
    page.text(MARGIN, top - TITLE_SIZE, TITLE_SIZE, title, True)
    page.text(MARGIN, top - TITLE_SIZE - 14, BODY_SIZE, subtitle)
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
                page.text(MARGIN, top - HEAD_SIZE, HEAD_SIZE, title + " (continued)", True)
                col = 0
                y = top - HEAD_SIZE - 20
        page.text(MARGIN + col * col_w, y, size, line_text, bold)
        y -= LINE

    for heading, size, words in blocks:
        # a heading near the foot of a column moves to the next column; a
        # heading with no words of its own (a grade) keeps room for the next
        if y < bottom + (3 if words else 4) * LINE:
            y = bottom - 1
        place(heading, size, True)
        for word in words:
            place(word, BODY_SIZE, False)
        if words:
            y -= LINE * 0.5


def build(words_by_group, version):
    """The core words: one page (or more) per grade."""
    pages = []
    for grade_key, grade_name in GRADE_NAMES:
        groups = []
        for group in GROUP_ORDER:
            picked = [word for word, grade in words_by_group.get(group, []) if grade == grade_key]
            if picked:
                groups.append((group, HEAD_SIZE - 2, picked))
        if not groups:
            continue
        count = sum(len(picked) for _, _, picked in groups)
        section(pages, "Guy's Story Stage: words for " + grade_name,
                "%d new words at this grade. Earlier grades' words stay in play. Version %s." % (count, version),
                groups)
    return pages


def build_pack(pack, version):
    """One word pack: its words by grade, things then doing words, in one
    run of pages headed with the pack's title."""
    pages = []
    blocks = []
    total = 0
    for grade_key, grade_name in GRADE_NAMES:
        at_grade = []
        for group in GROUP_ORDER:
            picked = [word for word, grade in pack["groups"].get(group, []) if grade == grade_key]
            if picked:
                at_grade.append((group, BODY_SIZE + 1, picked))
                total += len(picked)
        if at_grade:
            blocks.append((grade_name, HEAD_SIZE - 2, []))
            blocks.extend(at_grade)
    if not blocks:
        return pages
    section(pages, "Guy's Story Stage: " + pack["title"] + " (word pack)",
            "%d words on top of the core words, by the grade they first appear. "
            "This pack can be turned off in Settings for parents and teachers. Version %s." % (total, version),
            blocks)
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
    dumped = json.loads(dump.stdout)
    pages = build(dumped["core"], version)
    for pack in dumped["packs"]:
        pages.extend(build_pack(pack, version))
    os.makedirs(os.path.dirname(out_path) or ".", exist_ok=True)
    write_pdf(pages, out_path)
    print("wrote", out_path, len(pages), "pages")


if __name__ == "__main__":
    main()
