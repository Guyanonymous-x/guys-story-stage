# Release rules

How a release of Guy's Story Stage (Guyanonymous' Story Machine) is made. Read before any
release. Nothing is released until Dave says release.

- R1. Releases live in Releases/<version>/ inside this working folder:
  Releases/v1, Releases/v1.1, Releases/v2, and so on. The folder name is
  the version without the patch number unless a patch is released on its
  own (Releases/v1.0.1).
- R2. Each release folder holds:
  - Guys_Story_Stage_v<version>.zip: the web page and assets,
    ready to unzip and open, or to put on a web server.
  - README_Guys_Story_Stage.txt: for parents and teachers, how
    to open it, what it does, the settings, the licence line.
  - CHANGELOG.txt: the changelog up to this version.
  - word_list_v<version>.pdf: the printable vocabulary by grade.
  - Word_Posters_<band>_<paper>_v<version>.pdf: the word bank posters
    for All, K-2 and 3-5 on Letter and Tabloid, made with
    `node tools/make_word_posters.js Releases/v<n> <version>` (a headless
    Chrome prints them through the app's own Print path). They also go
    in the zip under posters/.
  - RELEASE_NOTES.md: what is new in this version, in plain words.
- R3. Before a release: all tests pass; every sentence in the vocabulary
  examples plays; the changelog's Unreleased section is moved under the
  new version with the date; the version number is in the page title and
  the settings page; the zip is unzipped into an empty folder and opened
  in a browser as a check.
- R4. Tools, tests, raw concept renders and working files are never in
  the zip. Only what the page needs to run.
- R5. Nothing is pushed to any remote or published anywhere without
  Dave's yes for that exact action, each time. No force pushes, no
  resets of main.
- R6. The release commit message is "Release v<version>" and the commit
  is tagged v<version>. The same tag is a GitHub release on
  https://github.com/Guyanonymous-x/guys-story-stage with the zip, the
  poster and word list PDFs and the release notes attached, and the live page at
  https://guyanonymous-x.github.io/guys-story-stage/ is served from main.
- R7. Plain characters only in every release file. No AI or Claude marks.
- R8. No release with a new word pack until that pack's surprise
  interactions are built and tested: the unexpected behaviours and special
  effects from combining its words with the core words and with every
  earlier pack's words, each with a test in tests/ and a line in
  docs/11_special_sentences.md (Dave, 2026-12-31: "part of this process is
  ensuring the new packs that the unexpected behaviors/special effects, etc
  from word comingations using the new pack words, old pack words, base
  words are all addded." "Which should be done eveytime new packs are added
  before publishing").
