# Guy's Story Stage

The modern Story Machine, by Guyanonymous. A modern version of Spinnaker's The Story Machine (1982). A child types a
story, and the story is acted out on a stage above the text as they type.
"The boy" makes a boy appear. "The boy walks to the tree and eats an apple."
makes him walk over and eat it.

Aimed at children from kindergarten to grade 5, for family, classroom and
public use.

Status: version 0.1.0, phase 1. The stage, the first fifteen nouns and
nineteen verbs, jointed rigs, the tier 1 parser. Open src/index.html in a
browser to try it. See CHANGELOG.md.

## What it does

- Type a sentence; the things you name appear on the stage at once, and
  the sentence is acted out when you type the period.
- A large built-in vocabulary (about 530 core words plus synonyms), every
  word of which does something on the stage: see docs/02_vocabulary_v1.md.
- Characters are jointed paper cutouts: arms, legs and heads bend and move.
- Anything can act. A rock can dance, a fence can hug a store.
- Nobody gets hurt: eating a person or animal gets OUCH and a blink, as in
  1982. A parent or teacher setting controls how strict that is.
- Write your own story, take turns with the computer, watch the finished
  story back, and save it.

## Try it

Open src/index.html in any modern browser, or serve the src folder
(for example `python -m http.server 8765 --directory src` and open
http://localhost:8765). Type a sentence and end it with a period.
Run the tests with `node tests/run.js`.

## How it is built

Version 1 is a closed vocabulary (every word hand-finished) built so that
an open layer (a language model for any sentence, pictures drawn on
demand) can be added later without rewriting. See docs/03_design.md.

It is a web page: HTML, CSS and JavaScript with no build step and no
server, so it runs in any browser on a PC, Chromebook, tablet or phone,
and can be used offline once loaded.

## Folders

- docs/            research, vocabulary, design, plan, decisions, tooling
- src/             the program (web page, engine, parser, rigs)
- assets/          sprites, rigs, sounds, backdrops
- tools/           scripts used to make or check assets (never shipped)
- tests/           parser and engine tests
- Releases/        one folder per released version: Releases/v1, v1.1 ...
- CHANGELOG.md     every version, newest first
- RELEASE_RULES.md how a release is made

## Documents

1. docs/01_research_the_1982_original.md  what the original was and did
2. docs/02_vocabulary_v1.md               the proposed functional vocabulary
3. docs/03_design.md                      how the program is put together
4. docs/04_plan_and_phases.md             the build plan
5. docs/05_decisions_log.md               dated decisions, in Dave's words
6. docs/06_tooling.md                     Forge Neo, ArtCraft, Blender, rules

## Licence

PolyForm Noncommercial 1.0.0, see LICENSE.md. Stories and pictures children
make with the program are theirs.
