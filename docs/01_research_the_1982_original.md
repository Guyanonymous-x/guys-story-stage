# The Story Machine (Spinnaker / DesignWare, 1982) - findings and a plan for a modern version

Written 2026-12-30.

## 1. What the original was

- Published by Spinnaker Software (Cambridge, MA), developed by DesignWare Inc.
  Designer and original programmer: Jim Schuyler, founder of DesignWare.
  Price $34.95. Ages 5 to 9.
- Released late 1982 for Apple II, Atari 800 and DOS; 1983 for VIC-20,
  Commodore 64 and TI-99/4A. Each platform was a separate program with
  different features. Atari and VIC-20 drew the story in black and white.
  The C64 version is the most complete and the one Nick Montfort studied.
- Screen: top area is the picture (a side-on stage with sprites), below it
  the story text as typed, a numeric menu along the top
  (1-REPLAY 2-SAVE 3-DICTIONARY 4-EXIT).
- Vocabulary: about 40 to 45 words on one screen, in seven groups:
  articles (the, a, an), demonstratives (this, that, those, these),
  pronouns (he, she, it, they), possessives (his, her, its),
  nouns (13), verbs (11), prepositions (at, by, to, in ...).
  Nouns confirmed from sources: boy, girl, dog, cat, apple, box, store,
  house, fence, tree, rock, flower, bumpus (a monster). That is 13.
  Verbs confirmed: eat, run, walk, jump, dance, kiss, go, is/are, zot
  (a nonsense destructive verb). Plurals with -s. Present tense only.
  The complete official list is not online as text; it is on the
  DICTIONARY screen of the program and in the manual.
- How typing worked:
  - As you type a noun, the thing appears on the stage at once
    ("A BOY" makes a boy appear; "AN APPLE" makes an apple appear).
  - The sentence is acted out when you type the period.
    ESC replays the whole story so far.
  - A word not in the vocabulary gets a slash through it and is erased.
    An ungrammatical sentence is crossed out and removed.
    Typing "THE BOY RUN" then space gets a number-agreement message.
- Grammar rules it enforced:
  1. A sentence begins with an article, pronoun or demonstrative.
  2. Present tense verbs only.
  3. A verb is followed by a period or a prepositional phrase
     ("run to a house").
  4. A pronoun can only mean the last noun that was a subject.
  5. Every sentence ends with a period.
  6. At most four actors on the stage at once.
- It was a small physical simulation, not just pictures:
  - "THE BOY EATS THE APPLE" was refused with MUST BE CLOSER until the boy
    had walked to the apple. Then the apple slowly disappeared.
  - CAN'T DO IT FROM HERE meant something was blocking the path.
  - IT'S FULL and NO SPACE came from putting things in a box or filling
    the stage.
  - Eating or zotting removes the object. But the boy, girl, cat and dog
    only blink and "OUCH!" appears. The manual: "It is not nice to hurt
    other people. The STORY MACHINE won't let you act out a story that
    hurts any human or animal characters."
- Everything can act. A rock can eat, a fence can dance, an apple can
  kiss a store. Montfort calls this a flat, animistic world and argues it
  is most of the fun. The nonsense words bumpus and zot are part of that.
- Each thing had its own musical leitmotif (the William Tell Overture for
  the fence, for example), played after an action.
- C64 modes: (1) Watch a story (the computer writes random grammatical
  sentences and animates them), (2) Take turns writing a story with the
  computer, (3) Write your own story, (4) Watch a saved story,
  (5) Make up names for characters. Disks held 15 stories.
- Reception:
  - Compute!, March 1983: "The idea ... is excellent and educationally
    valid" but "in its present form it could well be more frustrating than
    educational"; the reviewer had "more being rejected than accepted".
  - Apple User, Feb 1984, 74%: "quite limited" vocabulary; "most of the
    youngsters I know write longer stories than Story Machine can
    accept"; present tense only was hard for children; but "good colour,
    sound and animation", "a novel package that children largely enjoy".

## 2. What matters from it

Worth keeping:
- Instant feedback while typing. The noun appears the moment it is typed.
  This is the whole hook.
- A real little world with positions, distance, containers and
  consequences, so sentences are events, not captions.
- Everything can be an actor. Rocks dance. That is what children find
  funny and what makes them keep typing.
- Sentence-at-a-time structure, read back as a story at the end.
- Take-turns mode: the computer writes a sentence, the child writes one.
- Per-character sound signatures.

What failed then, and what fixes it now:
- Tiny vocabulary and rejection of most input. Children wanted to write
  more than it could accept. Modern language models remove the ceiling:
  any sentence can be understood, and anything can be drawn.
- Rigid grammar error messages. Today the program can accept the
  sentence, do its best, and gently show the corrected form rather than
  refusing.
- Present tense only. A modern parser handles tense and simply animates.
- Four actors, 15 stories a disk, 48K. No longer constraints.

## 3. What is around today

- Scribblenauts (2009 onward): type any noun and the object appears with
  real properties; adjectives in the sequel. A hand-built database of tens
  of thousands of objects. The closest spiritual descendant, but a puzzle
  game, not a writing tool, and no sentence-level narrative.
- Children's story apps (Pixloo, inonino, Storybox, Obooga, Storify):
  the child gives an idea or dictates, the app produces an illustrated
  storybook. All are "generate a page" tools, none animate live while the
  child types. None found that works word by word.
- Nick Montfort (MIT) published an academic paper on Story Machine in
  2025 and is building a small Python "nub" of its grammar.
- The original C64 and Apple II programs are on archive.org and run in
  emulators (VICE, AppleWin). Running one is the way to get the exact
  word list and behaviours.

## 4. Three ways to build a modern one

A. Faithful remake. Closed vocabulary (say 60 to 100 words), hand-made
   sprites, deterministic grammar and world. Instant, reliable, cheap,
   offline, teaches sentence structure. Keeps the original's ceiling.

B. Open world, simulated stage (recommended). The same kind of simulated
   stage as the original, but the sentence is understood by a language
   model that turns it into a small set of structured commands
   (spawn, move, act, remove, say), and the pictures come from a large
   pre-made library plus on-demand generation for anything new. The child
   can type anything; the program still keeps a consistent world.

C. Fully generative. Each sentence makes a new image or video clip.
   Looks richest but is slow (seconds per sentence), characters drift
   between pictures, costs per sentence, and nothing is "live". Not the
   Story Machine feel. Rejected for the core loop; could be an optional
   "make a picture book of my story" export at the end.

## 5. How I would build B

Two-tier understanding, so it feels instant:
- Tier 1, built in: a core vocabulary (a few hundred words) with a small
  grammar, resolved on every keystroke. A known noun appears the moment
  the word is complete, exactly like 1982. Known verbs run at the period.
  No network, no delay.
- Tier 2, language model: anything Tier 1 cannot parse goes to a fast
  model (Claude Haiku, or a small local model via Ollama for offline and
  no running cost) with a strict output schema: a list of actions on the
  world. Target under one second at the period. The world engine applies
  them the same way as Tier 1 actions.

A real world engine (the heart of it, and the part the original got right):
- Entities with position, size, state (eaten, in a box, asleep),
  plural groups, pronoun tracking (last subject, gender and number).
- Rules: walk before you can reach, blocking, containers with capacity,
  gravity for jumps, destructive verbs, a "nobody gets hurt" setting
  (on by default for young children, like the original's OUCH rule).
- Everything can act. No hierarchy. A fence can dance.

Rendering:
- A 2D side-on stage in the browser (HTML canvas, PixiJS or plain), so
  it runs on a PC, a tablet or a phone with no install, and I can publish
  it as an artifact for you to try at once.
- Layered cutout sprites with simple procedural animation (walk cycle by
  bobbing and leaning, jump arc, eat shrink, dance wiggle, kiss hop and
  hearts). Cutout style means one art pipeline covers thousands of nouns.
- Art library made in one locked style with image generation (your Forge
  Neo can do this in batches: transparent-background cutouts of each
  noun, front and side). New nouns the child types but we have not got
  get drawn on demand in the same style, with a pencil-sketch placeholder
  for the few seconds it takes, then cached forever.
- Sound: a short signature per character type, a sting per action, and
  optional text-to-speech reading each finished sentence back.

Modes, matching and extending the original:
- Write your own story (the main one).
- Take turns: the computer writes the next sentence (random from the
  grammar, or the model continues the story in the child's vocabulary).
- Watch: replay the finished story as a little film; export as video,
  GIF or a printable picture book.
- Name your characters.
- Dictionary / word wall: the Tier 1 words on screen to click or type,
  which is also how a non-reader starts.
- Optional voice input for children who cannot type yet.

Input handling that is kind:
- Never slash a word out. Unknown words are accepted and sent to Tier 2.
- Spelling: nearest known word is used and shown corrected in a soft
  colour under the child's text. The child's own text is never changed.
- Tense and agreement: accepted and animated; the corrected sentence is
  offered, not forced. A "strict grammar" switch for classroom use
  restores the 1982 behaviour.

Phases:
0. Run the C64 original in VICE for an afternoon to capture the exact
   word list, messages and timings. Half a day.
1. Prototype: stage, 15 nouns, 10 verbs, placeholder art, Tier 1 grammar,
   tweened animation, period triggers the action. Proves the feel.
   One to two days. Publishable as a web page you can try.
2. World rules: distance, blocking, containers, plurals, pronouns, the
   OUCH rule, sound signatures, save and replay. Two to three days.
3. Open vocabulary: Tier 2 model parsing, on-demand sprite generation
   with caching, style lock, the art library batch. Three to five days
   plus art generation time.
4. Modes and polish: take turns, watch, export, voice, name characters,
   settings for parents and teachers. Two to three days.
5. Try it with children and fix what they find.

Decisions needed from you before phase 1:
- Who it is for: your own family, a classroom, or a public release.
- Platform: web page first (my recommendation), or a desktop or tablet
  app from the start.
- Art style: retro pixel sprites as a nod to 1982, modern flat cutouts,
  or a painted storybook look.
- Whether a cloud model (small per-sentence cost, needs internet) or a
  local model (free, offline, slower on a weak PC) handles Tier 2.

## Sources

- Nick Montfort, "A Simple 1980s Story Machine with Lessons for
  Narrative and Computing", CMN 2025:
  https://nickm.com/articles/Montfort__Simple_1980s_Story_Machine.pdf
- Compute!, March 1983, Sheila Cory review:
  https://atarimagazines.com/compute/issue34/046_1_FACEMAKER_AND_STORY_MACHINE_FOR_APPLE_ATARI_AND_CBM.php
- Apple User, Feb 1984, Cliff McKnight review:
  https://everygamegoing.com/larticle/Story-Machine-000/40711
- Compute!, Dec 1982, new products note:
  https://www.atarimagazines.com/compute/issue30/045_1_New_Products_Spinnaker_Software_Corp._Markets_Home_Learning_And_Strategy_Games_For_Atari_And_Apple.php
- C64 Wiki: https://www.c64-wiki.com/wiki/Story_Machine
- Eli's Software Encyclopedia (Atari disk, 1982):
  https://elisoftware.org/wiki/Story_Machine_(Atari_8-Bit,_5_1/4%22_Disk)_Spinnaker_-_1982_USA,_Canada_Release
- Eli's Software Encyclopedia (C64 cartridge, 1983):
  https://elisoftware.org/wiki/Story_Machine_(C64,_Cartridge)_Spinnaker_-_1983_USA,_Canada_Release
- Spinnaker catalogue PDF:
  https://ia902606.us.archive.org/18/items/vgmuseum_spinnaker_spinnaker-catalog-alt3/spinnaker-catalog-alt3.pdf
- Apple II original (4am crack) on archive.org:
  https://archive.org/details/StoryMachine4amCrack
- Jim Schuyler interview (video, 2017):
  https://archive.org/details/jim-schuyler-founder-of-designware
- Scribblenauts: https://en.wikipedia.org/wiki/Scribblenauts
- Modern story apps found: Pixloo https://apps.apple.com/us/app/pixloo/id6757631465 ,
  inonino https://apps.apple.com/app/inonino/id6479371980 ,
  Obooga https://www.educationalappstore.com/website/obooga ,
  Build Me A Story https://www.educationalappstore.com/app/build-me-a-story
