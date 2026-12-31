# Design

How Guyanonymous' Story Machine is put together. Version 1 is the closed
vocabulary; the design leaves the sockets for the open layer.

## 1. The one rule that makes the later switch cheap

Everything that understands language produces the same thing: a short
list of stage commands. The stage never knows whether a command came from
the built-in grammar, from a language model, or from a replay file.

    Command = spawn | move | act | set | remove | say | scene | wait

    spawn  { id, kind: "boy", parts: { shirt: { colour: "green", shade: "dark" } }, size: 1.3, at: "left" }
    move   { id, to: { target: "tree", side: "near" }, gait: "walk", manner: "quickly" }
    act    { id, verb: "eat", object: "apple" }
    set    { id, part: "face", state: "happy" }
    remove { id, how: "eaten" }
    say    { id, text: "Hello", volume: "shout" }
    scene  { weather: "rain", time: "night", place: "beach" }
    wait   { id, seconds }                       (id may be left out: a plain pause)
    for    { id, seconds, blocks: [ ... ] }      (plays the blocks over and over, or holds a pose, that long)
    until  { id, blocks: [ ... ], trigger: { id, verb } or null, cap: 20 }
    rule   { trigger: { id or kind or group, verb } or { id or kind or group, state } or { state },
             blocks: [ ... ], once: true|false, unless: true|false }   (or { stop: true })

Talking acts (D75) carry a few more fields:

    act    { id, verb: "ask", target, text: "Where is the ball?", style: "ask", question: "where", about: "ball" }
    act    { id, verb: "think", style: "think", about: "ball", aboutParts: { body: { colour: "red" } }, aboutScale }
    act    { id, verb: "talk", chat: [ "boy_1", "girl_2" ] }

style is how the words are said (ask, tell, answer, shout, cheer, whisper,
mumble, sing, cry, laugh, growl, think, wonder, chat): it picks the
bubble's shape and changes the voice. question is the kind of question
asked (where, who, what, why, how, when, which, yesno); about is the thing
it names, or the thing thought of, which is drawn in the thought cloud and
never spawned. chat lists everyone who talks together, turn about. "asks
the girl to dance" gives the ask act and then the girl's own dance act.

time is one of day, sunset, night, sunrise (D64); the sky fades between
them. wait, for and until are D76: for holds up the story until its time is
up; until plays in the background and ends when the trigger deed has played,
when the creature gets a new order or a stop, or after cap seconds (at most
20). A block may carry meanwhile: true (starts without waiting for what is
playing) or sudden: true (cuts what is playing short), each after 0.8 s of it.

place (D74) is one of beach, jungle, forest, space, undersea,
castle, farm, city, desert, snow, moon, playground, cave, mountain: the
whole scene. The world keeps it (World.placeName) and the stage fades to
its backdrop and ground (src/js/stage/backdrops.js) under the time of day,
so night and the stars still come over it. Under the sea, in space and on
the moon things fall at half speed; in space and on the moon a jump floats
high; under the sea a creature that swims swims without a pond. The parser
makes scene { place } from a place phrase and plays it before the rest of
the sentence (a second place in one sentence plays at its end):
  - at the start: "At the beach, the boy jumps."
  - a story sentence: "The story is at the beach.", "Our story takes place
    in space." (nothing else plays)
  - to, into, onto, toward: with go and come ("The boy goes to the beach."),
    with is, or when the place has no thing to draw; otherwise the place is
    a thing as before ("The boy walks to the castle." spawns the castle)
  - at, in, on, under, inside, through, across, around: the open places
    switch with any verb but a looking or throwing one ("The cow walks on
    the farm."); the castle, the cave and the mountain switch only with is,
    go, come, play, stay or live ("The boy plays in the cave."), and stay
    things otherwise ("The cat hides in the cave.")
  - the moon only with on, onto, to and into ("looks at the moon" is the sky)
  - a place word before a thing is not a place ("the beach ball")

Deeds (D78). Besides its commands the parser returns deeds: one
{ id, kind, verb, target, targetKind } for each doer of each clause it
played (not for a negated one or for is and has). The app keeps the last
20 and passes them back as ctx.deeds, so "the dog that barked" and "the
cat that the dog chased" can pick the one who did it or had it done to
them. A new story or an edited line starts the list again. world.alive()
gives each entity face, holds (the kind it holds), heldBy and heldByKind
as well as colourWords, has and order, and ownedBy (D82): whoever last
held the thing or was given it.

rule (D79) is a standing rule or a condition. The world keeps it and plays
its blocks, first in the queue, each time its trigger comes about after the
rule was told: a deed (verb, a gait for moves) by one creature (id), any of
a kind (kind: "dog") or any of a group (group: "anyone", "animals" and the
other D72 group words), or a state coming true: a creature's state
("hungry", "sad") or the sky and weather alone (state: "night", "day",
"sunset", "sunrise", "rain", "snow", "wind", "storm", "clear"). once: false
(whenever, every time, each time, any time) keeps it to the end of the story,
"Stop." (rule { stop: true }) or a new story; once: true (if, when) plays it
the next time only, and at once if the state is already true. unless: true
plays the blocks now if the trigger is not so and drops them if it is; it is
never kept. In blocks, the id "$who" means the creature that set the rule off
("Whenever a dog barks, it jumps."). A rule never sets itself off, rules set
each other off at most 3 deep in one chain, and at most 20 live at a time
(the oldest goes). "when" with a deed is not a rule: it stays the v1
when { trigger, then } in the present and the past ("When the dog barks, the
cat jumps.": the bark plays, then the jump, at once). Only "if" with a deed,
and "when" or "if" with a state, make a once rule.

Movement (D81) adds a few fields and two verbs:

    move   { id, to, gait: "walk", speed: 1.8, manner: "quickly" }
    act    { id, verb: "carry", target: "box_2", home: true, manner: "happily" }
    act    { id, verb: "say", text: "Hello", volume: "big", manner: "loudly" }
    act    { id, verb: "get on", target: "horse_3" }
    act    { id, verb: "get off" }               (target may be left out: off whatever it is on)
    parallel { items: [ move or act, act, ... ] }

manner is one of quickly, slowly, carefully, happily, sadly, angrily,
sleepily, proudly, quietly, loudly ("fast" is quickly). The stage shows it
on the body for the whole deed: a lean, a head tilt, a bounce, a face, and
for some a gait (happily skips, angrily and proudly march, quietly
tiptoes), a puff of dust (quickly, angrily, loudly) or a short line ("Shh.",
"Sigh.", "Yaaawn.", "STOMP STOMP!"). volume is big or small: loudly makes
the words of the deed big, quietly small. home: true sends a carry or a
ride to the house (or the edge of the stage when there is none).
get on and get off: on a horse, a dragon or a vehicle the doer sits on it
ready to ride; anything else it sits on. get off (also get down, and jump
off when it is on the thing) comes down from what it is on, to one side.

parallel items with the same id play on one body at once ("while", "as",
D81): the main item (a move first, else a leg deed such as dance) plays as
usual and the others lie on top of it as a layer while it lasts: a voice
(sing, say, shout) repeats its bubble, a jump or hop bounces the body up
and down, a hand deed (wave, clap, point, cheer) keeps the arms. A deed
that needs the legs or the whole body, or a far target, takes its turn
after the main one instead. Items with different ids start together as
before.

The entity list the world gives the parser (World.alive) now says what each
one holds (held), so "The dog drops it." drops what the dog carries.

Where things are (D80) adds these fields:

    spawn  { id, kind, at: { target, prep: "on", other? } }   (starts there: no walk over)
    spawn  { id, kind, at: { side: "left" } }                 (a side of the stage)
    move   { id, to: { side: "right" } }                      ("runs to the right")
    move   { id, to: { target, prep: "between", other } }     (midway between the two)
    act    { id, verb: "stand", target, prep: "between", other }

at is where a thing that is new in this sentence starts: "A cat sits on
the table.", "There is a bird on the roof.", "A ball is between the boy and
the girl." The world places it once the target (and other) exist: on top
(on a stack of things, top first), inside a container, under or behind,
hovering over (a flyer), beside, on a side of the thing, or between two.
side is left or right: 120 from that edge, and 70 further in for each
thing already there. Place words the parser makes from longer phrases:
"on top of", "at the top of" -> on; "at the bottom of" -> bottom of (beside
it, on the ground); "on/to the left of" -> left of, and right of; "on the
left" with no "of" is the side of the stage; "the roof" is the newest
roofed thing (a house if there is none), "the roof of the school" is the
school. Gapping: "Put the cup on the table, then the hat on the cup." reads
the second part with the verb of the first. A thing that stands on another
falls off when that one is picked up, thrown or kicked; a base that moves by
itself (or a vehicle) carries it along.

Everything in version 1 is written against this. The open layer, later, is
a second producer of the same commands.

## 2. Layers

1. Input: a text box under the stage. Each keystroke goes to the parser.
   Voice input (later) feeds the same box.
2. Parser (tier 1, built in): tokeniser, synonym and spelling normaliser,
   phrase builder, binder (adjective to part), sentence grammar, and the
   given-list that resolves pronouns. Emits commands at word boundaries
   (spawn as soon as a noun phrase is complete) and at the period (actions).
3. Parser (tier 2, later): a language model with a strict output schema
   that is exactly the command list above. Called only when tier 1 fails,
   or always in "open" mode. Not in version 1.
4. World engine: entities with position, size, facing, parts and state;
   groups for plurals; containers; distance and blocking rules; the OUCH
   rule; gravity for jumps and falls; water areas; weather.
5. Stage renderer: 2D canvas, side view, one ground line with depth rows
   so things can stand in front of or behind each other. Layered paper
   cutouts with a soft drop shadow, the look of the agreed style render.
6. Rigs and animation: paper-doll skeletons, tweened poses, procedural
   gaits. See section 4.
7. Sound: a short signature per character family, a sting per action
   family, optional text to speech reading each finished sentence.
   Voices suit the speaker (D55): what a character says is read in its
   kind's voice; an animal's words are heard as its own sound repeated
   (the bubble keeps the words; a Voice setting turns this off), and each
   kind has a manner (scary, scared, loud, quiet, cute, whiny or plain)
   that sets the voice's volume and shapes the spoken words (a growl
   first, a stutter, a shout, a stretched last word). See voices.js.
8. Story: the list of sentences and the commands they produced, saved as
   one JSON file; replay runs the commands again. Export to video, GIF
   and a picture book come from replay. Print (header button) puts the
   stage picture as it is at that moment and the story's lines on one
   sheet, with a line for the child's name; the picture is the canvas's
   PNG, the lines shrink in steps as the story gets longer (22 pt up to
   six lines, 18 to twelve, 14 to twenty, then 11).
9. Settings for parents and teachers: strict grammar on or off, the OUCH
   rule, word wall by grade, open layer on or off (later).
   Words in play (D57): a checklist of every word the stage understands,
   core words by wall group and then each pack that is on, one tick box
   per word. A word ticked off is kept in SM.settings.wordsOff; the
   lexicon's setOff list makes the parser treat it, its other forms and
   its synonyms as turned off (reported in result.turnedOff, never
   corrected to a neighbour, quoted words untouched), the wall hides it
   and strict mode's list leaves it out. Save to file writes
   { kind: "guys-story-stage-words", version, saved, packsOff, wordsOff }
   as .json under a name the teacher types; Load from file reads it back.
   Print these words (D58) prints the words that are on as the word
   bank posters (wall.js: two letter sheets or one tabloid sheet, the
   grade band from Settings); the posters' title line names the word
   packs that are on and counts the words turned off.

## 3. The parser, tier 1

### Tokens and normalising
- Lower case, split on spaces and punctuation, keep the period and quote
  marks as tokens.
- Compound words joined first (ice cream, hot dog, police officer).
- Each token looked up in the lexicon; then the synonym table; then, for
  words of four letters or more, a nearest match within two edits. The
  child's text is never changed; the corrected word shows in a soft colour
  under it.
- Verb forms: -s, -es, -ed, -ing and a table of irregular pasts all map
  to the base verb; plurals and irregular plurals map to the noun with
  count 2 or more.

### Phrases and binding
- A noun phrase is: determiner? number? (shade? colour | size | pattern |
  feeling | state)* noun ( in | with | wearing | holding | on ) noun-phrase*
- Each adjective binds to the head noun of its own phrase. The words in,
  with, wearing, holding, on and the possessive 's start a new phrase whose
  head is a part or a thing the character carries.
- A colour on a person or animal with no part named goes to the body
  (skin or fur). A colour on a thing goes to its main surface.
- Shade words (light, dark, pale, bright, deep, dull) attach to the colour
  that follows them; alone, they lighten or darken the thing's defaults.
- Natural palettes: hair colour words pick from a natural hair palette,
  skin colour words from a natural skin palette. A non-natural colour, or
  the words painted or dyed, switches to the cartoon palette on purpose.
- Picking from the stage (D72): a group word (animals, children, toys)
  stands for every entity on stage whose noun passes the group's test;
  "every X" is all the Xs; "the other X" and "the other one" leave out
  whoever this sentence and the last sentence named (the app passes
  those ids as ctx.recent); the biggest and smallest go by scale times
  the noun's natural height; the first and the last go by the entity's
  order on stage; "the red one", "the one with the hat" and "the boy in
  the red hat" filter by colour words and worn parts (world.alive() gives
  each entity its colourWords, has and order). Everyone, everything,
  nobody, someone, the others and the rest are pronoun specs (all,
  every, none, any, rest, two) resolved the same way; "each other" is
  settled per doer when the clause is emitted. With nothing that fits, a
  group word brings three of its kinds on as a group, youngest words
  first, and everyone on an empty stage brings three children.
- Describing clauses (D78): after a noun phrase, that / which / who + is
  and adjectives, + is in or is wearing a part, + has, holds or carries a
  part or thing, + a verb (a deed), or + a noun phrase and a verb (done to
  it); also a bare -ing verb before the main verb, and holding or carrying.
  Commas around it read the same. With the (not a or an) the noun phrase
  is picked by candidatesFor narrowed by the clause (face, strict size,
  coloured parts, what it holds, the deeds); with nobody fitting, a deed
  asks which one and anything else spawns a fitting one. The listener of
  ask and tell is read without a clause, so "asks the boy who is there" is
  a question.
- Comparing and owning (D82): "is bigger than X" and "is as big as X" give
  a set with the scale worked out from X's scale times its noun's natural
  height; "runs faster than X" adds X's own move at speed 1 in the same
  parallel block ("as fast as": at the doer's speed). "the girl's ball"
  becomes the ball with an owner phrase; "her ball" carries the owner
  pronoun; both pick through candidatesFor, narrowed to the owner's own
  (ownedBy or heldBy) when there is one. "whose" + a part or thing + is +
  adjectives filters like "with a red hat".

### Sentences
- Subject verb (object) (preposition phrase)* (adverb)* .
- Compound sentences with and, then, but, so, because, while, until,
  when, if. "and" between two subjects makes a group; between two verbs
  makes a sequence.
- "and" and commas chain things as well as sentences (D50). Between two
  things after a verb ("ate the apple and orange", "the apple, the orange
  and the banana") the deed is done to each at once; after a preposition
  ("throws the ball at the girl and the dog", "says hello to the girl and
  the dog") it is done once to each; after a movement ("walks to the tree
  and the house") the places come one after the other. Comma lists work
  for doers too ("the boy, the girl and the dog dance"). "and then" is
  one joiner. A thing followed by its own verb starts a new sentence.
- Two sentences joined with "and" where the second answers the first
  (the doer of one is the target of the other: "the girl chased the boy
  and the boy ran away", "the boy hugs the girl and the girl smiles")
  play at the same time; other pairs take turns.
- "it" is the thing, never the one doing the deed: in "the dog chases it"
  it is whatever else is on stage, a plain thing before a creature.
- Imperatives are allowed ("Run, dog!") and address the last named actor.
- Time, order and repetition (D76). A count ("three times", "twice")
  copies its own clause's blocks. "for N seconds" wraps them in for; "keeps
  jumping" wraps them in until with no trigger; "stops jumping" is a stop
  with cancel. "waits", "a moment later", "after a while" put a wait block
  first. Order words ("first", "then", ", next", ", finally") between
  clauses mean one after the other; "meanwhile" and "at the same time" mean
  together; "suddenly" marks the next block sudden. "X after Y" plays Y
  first, "Before Y, X" plays X first, "X until Y" plays X in an until loop
  whose trigger is Y's deed, then a 2-second wait, then Y.
- Pronouns resolve to the most recent matching entity in the given-list
  (gender, number, person or animal or thing). "It" never resolves to a
  person.
- Strict mode (classroom switch): the 1982 behaviour, an ungrammatical
  sentence is marked and must be fixed before it plays. Default mode: the
  program does its best and shows the corrected sentence beneath.

### What tier 1 cannot do (and the open layer will)
- Sentences with words outside the lexicon and synonym table.
- Long chains of clauses, reported speech beyond "says", metaphor.
- New kinds of thing that need a new picture.
Tier 1 reports these as a "could not understand" command with the words it
did not know, which the stage shows as a gentle hint. That same report is
the trigger for tier 2 later.

## 4. Rigs and animation

### Rig families
- biped: people, monsters, robot, troll, alien, penguin, kangaroo on two
  legs. Bones: pelvis, spine, chest, neck, head, upper arm L/R, forearm L/R,
  hand L/R, thigh L/R, shin L/R, foot L/R. Optional: tail, wings, cape,
  hat, held item sockets in each hand.
- quadruped: dog, cat, horse, cow, lion and the rest. Bones: pelvis,
  spine, chest, neck, head, four legs in two segments each, tail (chain of
  three), ears.
- bird: body, neck, head, two legs, two wings (two segments), tail.
- swimmer: body, head, tail (chain), fins.
- crawler: a chain of five to eight segments (snake, worm, caterpillar);
  insects are a body with six short legs and optional wings.
- prop: no skeleton; a pivot at the base, squash and stretch, hop and
  wobble, and pop-on arms and legs for when a prop acts (the dancing rock).
Octopus and spider get their own small rigs.

### How a bend works
Each bone is a cutout piece pinned at its parent's joint. Hinge joints
rotate the piece. Where a soft curve is wanted (tails, stems, long necks,
the crawler body) the piece is cut into a chain of short bones and each
bends a little, which reads as a curve.

### Characters from a template
A person is a set of parts on the biped rig: head shape, hair piece, face
set (eyes, mouth, eyebrows, cheeks), skin colour, torso clothing, leg
clothing, shoes, and optional hat, glasses, cape, backpack. All parts are
drawn to the same joint positions, so every combination animates. The
same idea gives every quadruped its colour, pattern and ears.

### Poses and gaits
- Procedural gaits: walk, run, skip, march, tiptoe, sneak, crawl, hop,
  gallop, trot, waddle, slither, swim, fly. Each is a small function of
  time and speed that sets joint angles, so any character of the family
  can do any gait at any speed and size.
- Keyed poses: sit, kneel, bow, lie down, sleep, wave, point, hug, stop,
  pick up, throw, kick, dig, and the face set for every feeling.
- Tweens between poses with a little overshoot, which is what makes paper
  cutouts feel alive rather than slid about.

### Making the art
- Agreed look: docs/art-style-examples/style_1_flat_cutout.png.
- Parts are vector shapes (SVG) so they scale cleanly and recolour by
  part. Tools: VectorCraft and the other ArtCraft apps on Dave's system,
  Blender for any rig or animation work that is easier there, Forge Neo
  for concept renders only when it is free (docs/06_tooling.md).
- Each part is drawn once in a neutral pose on a shared template sheet
  with the joint positions marked.

## 5. The world engine rules (from 1982, kept and extended)

- Must be close enough: an action on another thing first walks the actor
  there, instead of refusing as in 1982. In strict mode it refuses with the
  original message, MUST BE CLOSER.
- Blocked path: the actor goes around if there is room, otherwise says
  CAN'T DO IT FROM HERE.
- Containers: boxes, bags, houses, caves, tents have room for a number of
  things by size; IT'S FULL when not.
- Four actors at once was the 1982 limit; here the stage holds as many as
  fit, and plurals make groups of three to five.
- Eat and zot remove things; people and animals say OUCH and blink. A
  parent setting allows the cartoon gulp and spit out.
- Fly: wings, capes, planes, rockets, balloons and the fairy fly; everyone
  else gets a short hop and lands.
- Swim: only in water; others wade and get wet.
- Grow and shrink change size with no limit except the stage.
- Surprises (settings switch, on by default): doing the same thing in
  sentence after sentence earns an escalating pay-off. Eating: wider each
  meal from the second; the tenth in a row launches the eater round the
  stage like a let-go balloon, shrinking back to normal, to land where it
  stood. The world counts sentences by the mark command the app sends
  before each one, so a sentence of anything else in between resets the
  count. Every keep-doing-it reward follows the same shape through
  World.again(entity, key): the same actor doing the same keyed thing
  (jump, grow, shrink, shout, spin, run, hug the same one, throw the same
  thing, sleep, say the same word) in sentence after sentence, counted
  once per sentence, builds from the second and pays off at the tenth,
  after which the streak ends. Towers: a held thing rises with its holder
  when the holder is held too; a pick-up that makes a stack nine or more
  high lets it happen, then the stack sways, topples in dust and everyone
  gets up, brushes off and talks about it. Idle habits:
  after about 2.5 quiet seconds, each creature that is standing or asleep
  and not held, carried or riding picks, at its own random moment, a
  habit that fits it (tail-chasing, washing, a fly to flick or catch,
  preening, peeking, dreaming, snoring). A habit is a task flagged habit,
  never counted as busy, cancelled by the next command. The sleeping
  cat's one open eye is a per-frame rule, not a task. Twists on the
  things kids try first (candidate list group 2) hang off the ordinary
  effects: a check at the end or start of jump, climb, ride, sit, hide,
  throw, dig, paint, eat, roar (breathe fire), hug, dance and the chase
  follow rule pushes a follow-on task (World.bedBounceTask, catTreeTask,
  fetchTask, hiccupTask, frogPrinceTask, turnTablesTask, ladderTipTask,
  hotTask, frogFromPond) built with World.timedTask(entity, fn). The
  ordinary effect stays exactly as it was with Surprises off. Very
  strange combinations (candidate list group 16) are general rules, not
  pairings: a prop, food, vehicle, building or piece of scenery that is
  told to act wakes up once (World.wakeThing: state.awake, a face, a
  line from WAKE_LINES or WAKE_GAITS); one that is talked to answers
  (World.thingReply); a meal wider than the eater, or any building,
  scenery, sky or vehicle, is a big meal (World.bigMeal) and comes back
  with World.burpTask; a hard drink clunks; a lifter less than two fifths
  the width of its load strains first; a creature less than three fifths
  the sitter's width scoots; a non-flyer told to fly gets
  World.balloonFloatTask instead of the hop; swimming with no water under
  the swimmer ends in World.drySwimTask; an animal or baby driving beeps
  and sways the car; a planted creature gets World.popOutTask.
- Weather and time change the backdrop and add particles; wind blows hats
  off; rain makes puddles; night makes the stars come out.

## 6. Files and formats

- lexicon: assets/lexicon/*.tsv, one row per word: word, class, maps-to,
  grade, notes. Synonyms are rows whose maps-to is another word.
- rigs: assets/rigs/<family>.json, bone tree with pivots and part slots.
- parts: assets/parts/<family>/<slot>/<name>.svg
- props: assets/props/<name>.svg with states as groups (whole, broken,
  open, closed, full, empty).
- sounds: assets/sounds/*.ogg
- stories: saved as JSON, { title, sentences: [{ text, commands }] }
- The whole program is static files; no server, no build step. Tests run
  in the browser and from the command line with Node.

## 7. Safety and privacy (public and classroom use)

- Version 1 sends nothing anywhere. Stories are saved on the device.
- The vocabulary itself is the content filter in version 1. The verbs fight
  (pillows or snowballs only) and explode (confetti) are the only edge.
- The open layer, when it comes, needs: a child-safe filter on commands
  and pictures, no child text leaving the device without a parent or
  school choosing that, and a local model option. Decided later with the
  model choice.
