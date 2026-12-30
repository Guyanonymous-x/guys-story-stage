# Release rules

How a release of Guyanonymous' Story Machine is made. Read before any
release. Nothing is released until Dave says release.

- R1. Releases live in Releases/<version>/ inside this working folder:
  Releases/v1, Releases/v1.1, Releases/v2, and so on. The folder name is
  the version without the patch number unless a patch is released on its
  own (Releases/v1.0.1).
- R2. Each release folder holds:
  - Guyanonymous_Story_Machine_v<version>.zip: the web page and assets,
    ready to unzip and open, or to put on a web server.
  - README_Guyanonymous_Story_Machine.txt: for parents and teachers, how
    to open it, what it does, the settings, the licence line.
  - CHANGELOG.txt: the changelog up to this version.
  - word_list_v<version>.pdf: the printable vocabulary by grade.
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
  is tagged v<version>.
- R7. Plain characters only in every release file. No AI or Claude marks.
