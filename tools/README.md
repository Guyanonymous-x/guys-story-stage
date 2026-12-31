# tools

Scripts used to make or check assets. Never shipped in a release.

- render_style_examples.py: the three art style test renders (Forge Neo, Moss Image). Only run when Forge Neo is free.
- make_word_list_pdf.py: the printable vocabulary by grade for a release (word_list_v<version>.pdf). Run from the repository root as python -I tools/make_word_list_pdf.py <out> <version>. The core words come first, one page per grade; then one section per word pack (read from the pack script tags in src/index.html, so a new pack is picked up on its own), the pack's words by grade and group, with a line saying the pack can be turned off in Settings.
- make_word_posters.js: the word bank posters (Word_Posters_<band>_<paper>_v<version>.pdf) printed from the live page in a headless Chrome or Edge, through the app's own Print path. Run as node tools/make_word_posters.js <outDir> <version>. The page starts with a fresh profile, so every word pack is on and the pack words are on the posters, with "Word packs on: ..." in the title line.
- make_special_sentences_pdf.py: renders docs/11_special_sentences.md as docs/11_special_sentences.pdf, four letter pages, no library. Run from the repository root with no arguments after any change to the markdown.
