# tools

Scripts used to make or check assets. Never shipped in a release.

- render_style_examples.py: the three art style test renders (Forge Neo, Moss Image). Only run when Forge Neo is free.
- make_word_list_pdf.py: the printable vocabulary by grade for a release (word_list_v<version>.pdf). Run as python -I tools/make_word_list_pdf.py <out> <version>.
- make_special_sentences_pdf.py: renders docs/11_special_sentences.md as docs/11_special_sentences.pdf, four letter pages, no library. Run from the repository root with no arguments after any change to the markdown.
