# Guy's Story Stage

The modern Story Machine, by Guyanonymous. A child types a story and it is
acted out on a stage above the text, as they type, in the spirit of
Spinnaker's The Story Machine (1982). "The boy" makes a boy appear. "The
boy walks to the tree and eats an apple." makes him walk over and eat it.

Try it now: https://guyanonymous-x.github.io/guys-story-stage/

For children from kindergarten to grade 5, at home, in class and in
public settings. Version 1.2.1, released 2026-12-31. See CHANGELOG.md.

## What it does

- Type a sentence. The things you name appear on the stage at once, and
  the sentence is acted out when you type the period (or press Enter or
  Go).
- 274 things (people, animals, monsters, plants, food, toys, vehicles,
  buildings, weather), 145 doing words, and the colours, sizes, feelings,
  patterns, states, amounts, places and how-words that go with them,
  about 670 words on the word wall plus 977 everyday synonyms
  (docs/02_vocabulary_v1.md). Every word does something on the stage.
- Word packs on top of the core words: Animals and creatures, Fantasy and
  magic, Adventure and survival, Building and game worlds, and Friends,
  family and school (docs/09_vocabulary_packs.md). A pack is a set of
  extra things and doing words with their own drawings, sounds and
  behaviours, loaded over the core without changing a core word. Packs
  are on by default; each can be turned off in Settings for parents and
  teachers, and the word wall and posters follow.
- Anything can do anything the grammar allows. A rock can dance, a fence
  can hug a house, a tree can pick up a boy. Characters are jointed paper
  cutouts; animals, birds, fish, bugs, an octopus and a spider have rigs
  of their own.
- Nobody gets hurt. Eating, biting, kicking or zapping a person or animal
  gets "OUCH!" or "That is not nice." and a blink, as in 1982, or the
  creature holds up a hand and stops it first. Fights are pillow fights
  only. Explosions are confetti and nothing is lost.
- Children can make characters like themselves. Every person gets a skin
  tone from the natural range at random, with hair to match, and the
  child can name any tone, hair colour, garment or colour of garment.
  There is a child who is neither boy nor girl ("the kid", "the child",
  "they"), and "I" and "me" put the child's own character on the stage.
- Characters can be named: "Sally is a white girl with red hair. Sally is
  wearing a blue shirt and green shorts. She is dancing."
- Three ways to play: write your own, take turns with the computer, or
  watch a story the computer makes. Edit or delete any line and the
  story replays. Play the whole story again. Save it as a picture, a
  GIF, a video or a picture book PDF. Read it aloud. Print the story
  with the stage picture on one sheet, with a line for the child's name.
  Print the word bank on two letter sheets or one tabloid sheet.
- Settings for parents and teachers: strict mode (only the words on the
  wall), grade band, read-aloud, microphone, sounds, big text, high
  contrast, and whether the cartoon gulp is allowed. Words in play: a
  checklist of every word the stage understands, by group and by pack,
  to turn words off and on, saved to a file of your own name and loaded
  back, so a class can start with just ten words. Print these words
  makes the word posters from just the words that are on.
- Stories stay in the browser between visits. Nothing is sent anywhere.

## Sentences it understands

Some examples; the stage shows what it made of each one.

- The dog runs to the house. The cat sleeps under the tree.
- A big red monster and a little girl dance.
- The boy picks up the ball and throws it to the girl.
- The horse carries the boy to the river. The boy rides the horse home.
- The dog chases the cat. The cat hides behind the box.
- The girl with a kite skips to the beach and flies the kite.
- It rains. It is night. The wind blows. The sun shines.
- When the dog barks, the cat jumps. The boy jumps again.
- The frog turns into a prince. The witch makes the boy tiny.
- The farmer plants a seed and waters it. The tree grows.
- The boy says I like cake. The lion roars. The duck sings to the frog.
- The kids play tag. The boy and the girl race. They high five.
- Dog, run! Jump! Again.
- The boy's shirt is blue. The boy wears a dress. The girl takes off her
  hat. The man puts on a red coat.

Misspellings are corrected and shown ("elefant" plays as elephant);
unknown words are listed, never silently dropped. Anything in quotes is
said in a speech bubble.

## Try it

- Online: https://guyanonymous-x.github.io/guys-story-stage/
- Offline: download the zip from the latest release
  (https://github.com/Guyanonymous-x/guys-story-stage/releases), unzip it
  and open index.html in any modern browser. Or open src/index.html from
  a copy of this repository. Or serve the src folder, for example
  `python -m http.server 8765 --directory src` and open
  http://localhost:8765.
- Run the tests with `node tests/run.js` (Node 18 or newer, no packages).
- Word posters to print or hand out, ready made as PDFs in Releases/v1.2.1
  and attached to the release: Word_Posters_All, Word_Posters_K-2 and
  Word_Posters_3-5, each as Letter (two landscape sheets, 8.5 x 11) and
  Tabloid (one landscape sheet, 11 x 17). The Print button on the word
  wall makes the same posters from the app.

Works in current Chrome, Edge, Firefox and Safari on a PC, Mac,
Chromebook, tablet or phone. Read-aloud and the microphone depend on what
the browser offers; the microphone is off until a parent or teacher turns
it on in Settings, because some browsers send the sound to their maker to
turn it into words.

## How it is built

A web page: HTML, CSS and JavaScript with no framework, no build step
and no server. Version 1 is a closed vocabulary, every word hand
finished, built so that an open layer (a language model for any
sentence, pictures drawn on demand) can be added later without
rewriting. The command format in docs/03_design.md is the contract
between the language and the stage; docs/08_v1_contract.md is the build
contract between the parts.

- src/index.html: the page.
- src/js/data/: nouns, verbs and the other words, with grades, synonyms
  and the word wall.
- src/js/parser/: the lexicon and the tier 1 parser (sentence to
  commands).
- src/js/engine/world.js: the world: things, rules, and every verb's
  behaviour over time.
- src/js/stage/: rigs, poses, animal rigs, drawing helpers, sprites and
  the renderer.
- src/js/ui/: the word wall, settings, speech, sound, exporters (picture,
  GIF, video, PDF) and the modes.
- src/js/app.js: the page logic: typing, committing, editing, replay,
  saving.
- tests/: one file per part, plus "everything": every noun through every
  verb, alone and with an object, must play out and finish.

## Folders

- docs/            research, vocabulary, design, plan, decisions, tooling, contract
- src/             the program
- assets/          art references
- tools/           scripts used to make or check things (never shipped)
- tests/           the tests
- Releases/        one folder per released version: Releases/v1, v1.1 ...
- CHANGELOG.md     every version, newest first
- RELEASE_RULES.md how a release is made

## Documents

1. docs/01_research_the_1982_original.md  what the original was and did
2. docs/02_vocabulary_v1.md               the vocabulary, by grade
3. docs/03_design.md                      how the program is put together
4. docs/04_plan_and_phases.md             the build plan and the word packs to come
5. docs/05_decisions_log.md               dated decisions, in the author's words
6. docs/06_tooling.md                     tools used for art and rigs
7. docs/07_children_interests_k6.md       what children K-6 like to read and write about
8. docs/08_v1_contract.md                 the build contract between the parts
9. docs/09_vocabulary_packs.md            the word packs built so far and every word in them
10. docs/10_fun_interactions_candidates.md the survey of surprises worth building, and which are in
11. docs/11_special_sentences.md          every sentence that brings a surprise, one example each
                                          (docs/11_special_sentences.pdf is the printable copy)

## What comes next

Word packs in the order children asked for them (docs/04): animals,
fantasy, adventure, building worlds and friends and school are in
(docs/09), then superheroes, dinosaurs, sports, mystery, science, space,
scary, crafting, vehicles, our planet. Then a build mode, and the open layer.

## Licence

Guy's Story Stage is free for personal and family use and for a
teacher's own class. Schools, school boards and districts, governments,
companies and other organisations that make it available, and anyone
using it commercially, need a paid licence: ask through this GitHub
page. You may share copies, changed or not, free of charge and not for
profit. The stories, pictures, videos and picture books children make
with it are theirs to use as they like. The full terms are in
LICENSE.md. Copyright (c) 2026 DRBPiercey.

## Credits and third-party licences

No third-party code or art is included. The fonts are the system's own.
The Story Machine (1982) was made by DesignWare for Spinnaker Software;
this program is a new work in its spirit and shares nothing with it but
the idea.
