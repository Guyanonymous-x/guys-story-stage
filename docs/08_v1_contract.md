# Version 1 build contract

How the pieces of version 1 fit together. Every file named here attaches
to the global SM object and runs unchanged in the browser (plain script
tags, no build step) and in Node (tests/run.js). Plain ASCII only, straight
quotes, no tabs, no AI or Claude marks anywhere. Read docs/02_vocabulary_v1.md
for the words and docs/03_design.md for the design. The engine (world.js,
parser.js, lexicon.js loader, renderer.js core) is owned by the lead
session; the files in section 7 are owned by helpers.

## 1. Load order (src/index.html and tests/run.js)

    js/core/colours.js
    js/data/nouns.js          SM.data.nouns
    js/data/verbs.js          SM.data.verbs, SM.data.irregularVerbs
    js/data/words.js          SM.data.adjectives, adverbs, prepositions, small words, synonyms, compounds
    js/parser/lexicon.js      merges SM.data.* into SM.lexicon (loader, lead)
    js/parser/parser.js
    js/stage/rigs.js          biped and quadruped joints, pose tables (lead)
    js/stage/poses.js         SM.poses.* extra poses for every rig family
    js/stage/rigs_animals.js  SM.rigs.bird / swimmer / crawler / octopus / spider joints
    js/engine/world.js
    js/stage/draw.js          SM.draw helpers (lead, split out of renderer.js)
    js/stage/draw_animals.js  SM.drawCharacter.quadruped species, bird, swimmer, crawler, octopus, spider
    js/stage/sprites.js       SM.sprites[kind], SM.spriteDims[kind]
    js/stage/renderer.js
    js/ui/*.js                page pieces (modes, settings, voices, speech, sound, export);
                              voices.js loads before speech.js and settings.js before both
    js/app.js

Each data or art file is a single (function () { ... })() block that
reads and extends SM. A file must not assume a later file has loaded.

## 2. The entity (what the world keeps for each thing on the stage)

    id        "boy_3"               unique
    kind      "boy"                 the noun
    def       SM.lexicon.nouns[kind]
    family    "biped" | "quadruped" | "bird" | "swimmer" | "crawler" | "octopus" | "spider" | "prop" | "scenery" | "sky" | "vehicle"
    x         stage x of the feet / base centre (0..960)
    y         height above the ground line, negative is up (jumps, flight)
    facing    1 faces right, -1 faces left (the renderer flips the drawing)
    scale     1 is normal; big 1.4, huge 1.9, giant 2.3, little 0.7, tiny 0.5
    colours   { part: "#rrggbb" }   resolved colours by part (skin, hair, shirt, fur, body, ...)
    present   { part: true }        which optional parts exist (hat, cape, glasses, ...)
    pose      "stand" | "walk" | ... (section 4)
    phase     gait phase in radians, advances while moving
    face      "neutral" | "happy" | "sad" | "angry" | "scared" | "sleepy" | "surprised" | "silly" | "shy" | "proud" | "grumpy" | "excited" | "brave"
    state     { open, broken, lit, full, wet, dirty, frozen, glowing, invisible, melted, cut, planted, grown } booleans, all optional
    held      id of the thing it holds, or null
    heldBy    id of its holder, or null
    overhead  true when the held thing is bigger than the holder (held above the head)
    onTop     id of the thing it sits or stands on, or null
    inside    id of the container it is in, or null
    riding    id of the thing it rides, or null
    eatK      0..1 how far it has been eaten (shrinks)
    animate   true once it has acted (things without limbs then show a face)
    speech    { text, size: "small" | "normal" | "big", until } current bubble, or null
    skyY      for family sky: height of the sky line it sits on

The world owns these fields. Drawing code reads them and never writes
them.

## 3. Noun definition (js/data/nouns.js)

    SM.data.nouns = {
      boy: { family: "biped", person: true, gender: "m", grade: "K",
             defaults: { skin: "skin2", hair: "brown", shirt: "red", pants: "blue", shoes: "navy" } },
      elephant: { family: "quadruped", animal: true, gender: "n", grade: "1", size: 1.9,
                  defaults: { fur: "grey" }, features: ["trunk", "bigEars", "tusks"], sound: "TOOT" },
      apple: { family: "prop", edible: true, size: 0.55, grade: "K", defaults: { body: "red" } },
      bike: { family: "vehicle", rideable: true, size: 1.0, grade: "1", defaults: { body: "red" } },
      house: { family: "scenery", container: true, size: 2.6, grade: "K",
               defaults: { wall: "white", roof: "grey", door: "brown" }, states: ["open"] },
      pond: { family: "scenery", water: true, size: 2.0, grade: "1", defaults: { body: "skyblue" } },
      rain: { family: "sky", weather: "rain", grade: "K" },
      ...
    };

Fields:

    family      required, one of section 2
    person, animal, monster   flags; a creature is any of these and is never eaten (OUCH rule)
    gender      "m" | "f" | "n" (pronouns he, she, it)
    grade       "K" | "1" | "2" | "3" | "4" | "5" the word wall band where it first appears
    size        default scale multiplier for props, scenery and vehicles (a tree is 2.4, an apple 0.55)
    heightMul   for bipeds: taller or shorter than a boy (giant 1.8, baby 0.55, kid 0.8)
    defaults    part names to colour names from SM.colours (cartoon, naturalHair, naturalSkin, naturalFur) or hex
    features    list of drawing features for animals and people (trunk, mane, stripes, spots, horns, beard, crown, ...)
    sound       what it says when it makes its noise (WOOF, MEOW, MOO, ROAR, ...)
    edible, drinkable, container, rideable, sittable, climbable, water, flies, swims, wearable
    wearPart    for clothes: which rig part the noun is ("hat" for cap, "shoes" for boots)
    states      which of section 2's state flags the sprite can draw
    weather     for sky nouns that change the whole scene: "rain" | "snow" | "wind" | "storm" | "fog" | "night" | "rainbow"
    plural      irregular plural if any ("mice", "children", "sheep", "feet")
    synonyms    list of words that mean this noun (also allowed in words.js)

Every noun in docs/02_vocabulary_v1.md section 1 must be here, each in one
of the families. Compound nouns (ice cream, hot dog, teddy bear, police
officer) are keys with a space and are also listed in compounds.

## 4. Poses (js/stage/poses.js) and rig joints

Pose names are shared by every family. The core poses already in rigs.js:
stand, walk, run, hop, jump, sit, sleep, dance, eat, lean, hug, bend,
wave, stop. Version 1 adds:

    skip, crawl, tiptoe, sneak, march, roll, spin, slide, climb, fly, swim,
    dive, fall, float, swing, ride, kneel, bow, look, hide, lieDown,
    throw, kick, push, pull, dig, paint, wash, cut, open, drink, cook,
    laugh, cry, yawn, shiver, nod, shake, shrug, point, tickle, scared,
    proud, shy, think, talk, sing, grow, shrinkPose, melt, frozen

poses.js registers a function per pose per family that edits the posture
object P in place:

    SM.poses = SM.poses || {};
    SM.poses.biped = SM.poses.biped || {};
    SM.poses.biped.kneel = function (P, e, t) { P.pelvisH = ...; P.legF = [..]; ... };
    SM.poses.quadruped.kneel = function (P, e, t) { ... };
    SM.poses.prop.kneel = function (P, e, t) { P.sy = 0.8; };

rigs.js calls SM.poses[family][pose] after its own switch when the pose
is not one it knows. Posture fields:

    biped P:     lean (deg, + forward), bounce (px up), pelvisH (px), legF, legB, armF, armB
                 (each [swing deg, bend deg]; 0 is straight down, + is forward),
                 headTilt (deg), lie (0..1 lying on the back), eyesClosed, mouthOpen,
                 handOpen, lookUp (deg)
    quadruped P: tilt (deg, + nose down), bounce, bodyH, legFN, legFF, legBN, legBF
                 ([swing, bend]), headDip (0..1), tailWag (deg), eyesClosed, lie (0..1)
    prop P:      dx, dy (px), rot (deg), sx, sy (scale about the base), lie (0..1), eyesClosed
    bird P:      bodyTilt, wingUp (deg, -90 folded to 90 raised), legF, legB, headTurn, bounce
    swimmer P:   tailWag (deg), bodyTilt, finFlap
    crawler P:   wave (0..1 how much the body undulates), lift (head up px), curl (0..1)

Every pose function must give finite numbers for every field it touches
and must look reasonable at any time t (it is called every frame).

rigs_animals.js gives the joints for the new families, in the thing's own
frame (feet or belly at (0,0), up is -y, forward is +x, scale u):

    SM.rigs.birdJoints(e, t)     -> { body, head, headR, beak, wingRoot, wingTip, legF, legB, footF, footB, tail, u, P }
    SM.rigs.swimmerJoints(e, t)  -> { body (centre), nose, tailBase, tailTip, finTop, finBottom, eye, u, P }
    SM.rigs.crawlerJoints(e, t)  -> { points: [ {x,y}, ... ] along the body nose first, head, headR, u, P }
    SM.rigs.octopusJoints(e, t)  -> { head, headR, arms: [ [p0, p1, p2], ... 8 ], u, P }
    SM.rigs.spiderJoints(e, t)   -> { body, head, legs: [ [hip, knee, foot], ... 8 ], u, P }

and a hand point for each (where held things go): SM.rigs.handPoint
already dispatches on family; add SM.rigs.handPoints[family] = function (e, t) -> { x, y } in
stage coordinates.

Sizes at scale 1: a bird stands about 40 px tall (an eagle 60, a flamingo
90, a penguin 55); a fish body is about 50 px long; a snake 90 px long and
10 px thick; a snail 30 px; an octopus 60 px wide.

## 5. Drawing

draw.js exports the cutout helpers used everywhere:

    SM.draw = { INK, EDGE, shadowOn(ctx), shadowOff(ctx),
                limb(ctx, a, b, width, colour), disc(ctx, x, y, r, colour, noEdge),
                poly(ctx, points, colour, noEdge), rrect(ctx, x, y, w, h, r, colour, noEdge),
                ellipse(ctx, x, y, rx, ry, colour), faceOn(ctx, cx, cy, r, e, J, time),
                faceFront(ctx, cx, cy, r, e, closed) }

Every piece has a thin dark outline (INK) and its own light drop shadow,
done by the helpers: use them for every shape, never raw fills, so the
whole stage reads as stacked paper (Dave's decision D16). Colours come
from e.colours[part], falling back to the noun defaults. No white sticker
edges.

Characters: SM.drawCharacter[family](ctx, e, J, time) draws one thing in
its own frame (the renderer has already translated to (x, base) and
flipped for facing). draw_animals.js provides:

    SM.drawCharacter.quadruped  species by e.kind and e.def.features (the renderer's own dog/cat
                                drawing is the fallback): cow, pig, horse, sheep, goat, rabbit, mouse,
                                rat, bear, lion, tiger, elephant, giraffe, zebra, deer, fox, wolf,
                                squirrel, raccoon, moose, camel, kangaroo, hippo, rhino, monkey, frog,
                                turtle, hamster, unicorn (a horse with a horn), dinosaur (long neck
                                and tail), dragon (wings, horns)
    SM.drawCharacter.bird       bird, duck, chicken, rooster, owl, penguin, eagle, parrot, crow, flamingo
    SM.drawCharacter.swimmer    fish, shark, whale, dolphin, seal
    SM.drawCharacter.crawler    snake, worm, snail, bee, butterfly, ant, bat, ladybug (bee, butterfly,
                                bat and ladybug fly: wings on the crawler rig, y above ground)
    SM.drawCharacter.octopus, SM.drawCharacter.spider

Faces follow e.face and P.eyesClosed. Held things are drawn by the
renderer at SM.rigs.handPoint, not by the character.

Biped variety (people, monsters, robot, giant, troll, alien, ghost) is in
the lead's renderer through e.def.features: beard, moustache, crown, hat
styles (cap, chef, firefighter, police, pirate, witch, wizard, knight,
crown, tiara), glasses, cape, wings (fairy), halo, antennae, oneEye,
horns, robotBody, ghostBody (no legs, wavy hem), long hair, bun,
ponytail, bald, greyHair, baby (big head).

Sprites: everything without a rig.

    SM.sprites[kind] = function (ctx, e, k, time) { ... }
    SM.spriteDims[kind] = { hw: 14, h: 26, face: [0, -13, 9] }

The origin is the centre of the base on the ground, up is -y, facing +x.
k is the scale to draw at, already including eating shrink; multiply
every length by k. hw is the half width and h the height at k = 1; face
is where the face goes when the thing acts (x, y, radius). Read e.state
for open, broken, lit, full, wet, dirty, frozen, melted, cut, planted,
grown and draw the matching look where the noun has that state. Read
e.colours.body (or the part names the noun's defaults declare: wall,
roof, door, trunk, leaves, stem, wheels, sail, ...). Sky things draw
centred on their sky line at k = 1 (the renderer does not scale them by
size). Water scenery (pond, lake, river, sea, puddle) draws flat on the
ground, wider than tall, and the world lets swimmers in it. Weather is
drawn by the renderer from SM.world.weather, not as a sprite: rain, snow,
wind lines, lightning, fog, night tint, rainbow arc.

## 6. Verb definition (js/data/verbs.js)

    SM.data.verbs = {
      walk:  { kind: "move", gait: "walk", grade: "K" },
      climb: { kind: "move", gait: "climb", needsObject: true, grade: "1" },
      throw: { kind: "act", effect: "throw", needsObject: true, grade: "1" },
      smile: { kind: "act", face: "happy", grade: "K" },
      rain:  { kind: "scene", weather: "rain", grade: "K" },
      is:    { kind: "be" },
      ...
    };
    SM.data.irregularVerbs = { ran: "run", flew: "fly", ... };

Doing things together (Dave, 2026-12-30: "add more interactive words,
like plays with, dances, etc", "chases"): every verb that can take
"with" + a thing makes both do it together. The data marks these with
together: true (play, dance, run, walk, hop, skip, jump, sit, sleep,
swim, sing, talk, laugh, eat, read, build, dig, hide, spin, march, fly,
roll, climb, ride, swing, fight (pillow), share), and the world turns
"the boy dances with the girl" into both dancing, facing each other,
and "the dog runs with the boy" into both running side by side. Verbs
aimed at someone (needsObject) that are social: hug, wave at, point at,
tickle, scare, help, chase, follow, talk to, sing to, look at, smile at,
laugh at (gently: the other one laughs too), play with, race, kick the
ball to, throw to, give, show, call, visit, meet, greet, thank, tease
(the other one frowns), push (slides them a step, they say "Hey!"),
carry, lead, copy (does the other one's pose), tag (touches, the other
one is "it" and chases back), high five, fist bump, shake hands, bow to,
dance with, sit with, walk with, sleep next to, read to, feed (gives
food, the other one eats it), kiss stays out (D22).

kind is move (travels), act (does something where it is or to a target),
be (is, are, has) or scene (weather and light). gait names a pose for
moving. effect names the world behaviour (one per verb in docs/02 section
2). face sets a face. pose sets a pose and stays. needsObject means the
sentence must name a thing. forms may list "past", "ing" and "s" when
they are not regular. The world (lead) implements every effect; the data
file only names them, exactly as spelled in docs/02's headings and lines.

## 7. Who owns what

    Helper A (words)    js/data/nouns.js, js/data/verbs.js, js/data/words.js
    Helper B (animals)  js/stage/poses.js, js/stage/rigs_animals.js, js/stage/draw_animals.js
    Helper C (sprites)  js/stage/sprites.js
    Helper D (page)     js/ui/*.js, css additions in css/ui.css, and app.js only where section 8 says
    Lead                everything else, the merge, the tests, the docs

Nobody edits another owner's files. A helper that needs a hook in an
engine file writes down exactly what it needs in its final report and the
lead adds it.

## 8. The page (Helper D)

app.js keeps: input, commit, story list with edit and x, replay, new
story, save and load, word wall, SM.app for the console. Helper D adds,
each in its own file under js/ui/, attached as SM.ui.<name> and started
from app.js by one call SM.ui.start(app) where app is SM.app:

    modes.js     Write your own (default); Take turns (the computer writes a sentence from the lexicon
                 in the style of the 1982 WATCH A STORY: random noun, verb, maybe an object or a
                 destination, grammatical, using what is on the stage half the time); Watch a story
                 (the computer writes a whole story of 6 to 10 lines and plays it);
                 Name your characters (a dialog that gives a thing on the stage a name; the parser
                 then accepts the name as that thing: SM.app.names = { "Rex": "dog_2" })
    settings.js  parent and teacher page: strict mode (only the word wall words), grade band for the
                 word wall (K-2, 3-5, all), read-aloud on/off, voice input on/off, sound on/off,
                 big text, high contrast, allow cartoon gulp (off by default), which packs are on
                 (version 1 had only the core; since 2026-12-30 the Animals and Fantasy packs,
                 on by default, saved as packsOff), and since 2026-12-30 a Voice section
                 (shown only where speechSynthesis exists): voiceName (the narrator's voice,
                 picked from the voices installed on the device; "" means the device's usual
                 voice, and a saved name the device lacks falls back to ""), voicePitch and
                 voiceSpeed (low / normal / high, slow / normal / fast) and animalSounds
                 (D55, on by default: animals speak in their own sounds). The picker fills
                 again on voiceschanged and is disabled with a note when no voice is
                 installed. Saved in localStorage under guyanonymous_story_machine_settings.
    voices.js    SM.ui.voices: who sounds how. The narrator takes the Voice settings
                 (pitch 0.7 / 1.0 / 1.3, rate 0.7 / 0.9 / 1.15). Every character kind gets a
                 pitch and rate offset from the narrator and a voice slot: TABLE names about
                 sixty kinds by hand (boy higher and quicker, man lower, dragon lowest and
                 slow, robot low and fast, ...); any other kind (packs included) gets an
                 offset from its gender, size and monster flag plus a hash of its name,
                 snapped to a grid (pitch -0.6..0.6, rate -0.25..0.35, steps of 0.05, never
                 0) and moved to the nearest free pair, so no two kinds ever sound the same
                 and none sounds like the narrator. character(kind, def, installed, settings)
                 picks a voice from the installed English voices (all voices when there is
                 no English one), never the narrator's own voice when another exists,
                 preferring a voice whose name reads as a woman's or a man's to match the
                 kind's gender, by slot. With one installed voice the kinds still differ by
                 pitch and rate; with none the voice is null and the browser's default reads.
                 Since D55 character() also returns manner and volume: MANNER names the
                 kinds that are scary, scared, loud, quiet, cute or whiny (mannerOf falls
                 back to scary for monsters, loud for size 1.5 up, cute for size 0.5 down,
                 else plain) and MANNERS gives each manner's volume (quiet 0.45, scared 0.6,
                 cute 0.8, plain and whiny 0.85, scary and loud 1). spokenLine(kind, def,
                 text, settings) is what is said aloud for a character's words: for a plain
                 animal (animal and not monster, with a sound that has letters) the sound
                 from ANIMAL_SOUNDS or the noun's own sound lower-cased, repeated about
                 once per word, at least twice and about forty letters at most, ending as
                 the words did (animalSpeech), unless settings.animalSounds is false;
                 otherwise the words shaped by the manner (shape): scary growls its sound
                 first, scared stutters the first word, loud ends with "!", whiny triples
                 the first vowel of the last word, quiet, cute and plain leave the words.
    speech.js    read-aloud with window.speechSynthesis: each committed line is read by the
                 narrator up to the quote, and what a character says is read in that
                 character's voice when its speech bubble appears (splitSpoken); say(text,
                 kind) passes the text through voices.spokenLine for a character and sets
                 the utterance's volume from its manner (D55). Word
                 reading (D45): a click on a word in a finished line reads that word; a
                 press of one second on a word in the sentence being typed reads it (a
                 plain click still places the caret); both work with mouse and touch and
                 whether or not Read aloud is on. Character voices need Read aloud on.
                 Voice input with webkitSpeechRecognition where it exists (a microphone
                 button). Pure helpers for tests: wordAt, indexAtX, splitSpoken, spoken.
    sound.js     short stings with WebAudio, no files: appear (pop), walk steps (soft), eat (crunch),
                 OUCH (boing), hug (chime), fall (thud), rain (hiss), each thing's signature phrase
                 of 3 to 5 notes played after it acts (1982 had a tune per thing).
    exporter.js  Save as picture (PNG of the stage), save as GIF of the whole story (write a small
                 GIF encoder, LZW, no library), save as video (MediaRecorder on canvas.captureStream,
                 webm), picture book PDF (one page per line: the stage picture and the sentence in
                 large type; write a minimal PDF with JPEG images, no library).
    wall.js      word wall by grade band, with the groups of docs/02 and a search box; a tap puts the
                 word in the sentence. printHtml(band, paper) / printWall(paper) / askPrint() make the
                 word bank posters (D39) from the words on the wall, which leave out words turned off
                 in Words in play and take in the packs that are on; inPlayNote() is the title line's
                 sentence about those (D58).
    words.js     the Words in play checklist (D57): listing(), turn(words, on), fileText() / parseFile()
                 / applyFile() for the saved choices, and a "Print these words" button that opens
                 wall.askPrint() (D58).
    layout: touch and tablet (buttons at least 44 px, word wall as a drawer on narrow screens),
                 keyboard-only use, aria labels and live region for hints, big text option.

Helper D may change app.js only to (1) call SM.ui.start(app) after
SM.app is made, (2) expose hooks on SM.app that the ui files need
(onLine(callback) fired for each committed line with its text and the
world, onBubble(callback), setStrict(words), names). Everything else
through SM.app and SM.World public methods.

## 9. Tests

tests/run.js loads the files in section 1 order and runs every
tests/*.test.js. Each helper adds a test file for its own files:

    tests/data.test.js      every noun in docs/02 is in SM.data.nouns with a valid family; every verb
                            has a kind; every colour default resolves; no duplicate keys; grades valid
    tests/animals.test.js   every family's joints are finite for every pose at t = 0, 0.5, 1.3;
                            every drawCharacter function runs against a fake 2d context without throwing
    tests/sprites.test.js   every noun without a rig has a sprite and dims; every sprite draws against
                            a fake 2d context without throwing, in every state it declares
    tests/ui.test.js        the sentence generator only makes sentences the parser accepts; the GIF
                            and PDF writers produce files with valid headers
    tests/speech.test.js    the voice table has no two kinds alike; every creature kind, packs
                            included, gets its own pitch and rate, with one voice, two, many or
                            none; gender matching and the narrator's voice kept for the narrator;
                            the word under a caret or a point; a line split between narrator and
                            speaker; the parser keeps a quote after a comma; sentences are not
                            split at a mark inside a quote

tests/fakeCanvas.js (lead) gives a fake 2d context that records calls
and accepts every method, for drawing tests in Node.

## 10. Style

Plain JavaScript (ES5 style functions, var, no modules, no classes, no
arrow functions, no template strings) so the files run from file:// in
any browser. Plain ASCII in every file. Comments say what, in plain
words. No console output except in tests. No network calls. No
libraries.
