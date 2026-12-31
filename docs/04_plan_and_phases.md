# Plan and phases

Estimates are working time, not calendar time. Each phase ends with
something Dave can open in a browser and try.

## Phase 0. Capture the original (half a day)
- Run the Commodore 64 or Apple II Story Machine in an emulator (VICE or
  AppleWin; the Apple II disk image is on archive.org).
- Record the exact 1982 word list, the error messages, the animation
  timings and the music phrases. Save notes and screenshots in docs/.
- Why: the research found the full list only in the program itself.
Can be skipped or done later; nothing else waits on it.

## Phase 1. The stage and the first words (one to two days)
- Static web page: stage canvas on top, text box below, word wall at the
  side.
- Command format and world engine skeleton (entities, positions, the
  ground line, depth rows).
- Biped rig with procedural walk and a few keyed poses; quadruped rig
  with trot; prop hop.
- Placeholder parts in the flat cutout style for 15 nouns and 10 verbs.
- Tier 1 parser for simple sentences, spawn on noun, act on period.
- Replay the story so far.
Done when: "The boy walks to the tree. He eats the apple." plays in the
browser.

## Phase 2. World rules and the full grammar (two to three days)
- Distance, blocking, containers, plurals and groups, pronouns, the OUCH
  rule, gravity, water, weather.
- Adjective binding to parts, shade words, natural palettes.
- Synonym table and near-spelling correction with the soft correction
  line.
- Compound sentences, adverbs, imperatives, strict mode.
- Save and load stories, sound signatures and stings.
Done when: every rule in docs/03_design.md section 5 has a test and every
example sentence in docs/02_vocabulary_v1.md plays.

## Phase 3. The full vocabulary and art (five to eight days plus art time)
- All rig families, the character template with swappable parts, every
  noun in the list drawn as parts or props with their states.
- Every verb's animation; every adjective's look; every adverb's effect.
- Art made in VectorCraft and the other ArtCraft apps, Blender where it
  helps, Forge Neo for concept sheets when it is free.
- Word wall by grade.
Done when: the whole version 1 vocabulary is functional.

## Phase 4. Modes, export, polish (two to three days)
- Take turns with the computer (random grammar, in the style of the 1982
  WATCH A STORY mode).
- Watch mode, export to video, GIF and picture book PDF.
- Name your characters. Voice input and read-aloud.
- Parent and teacher settings page.
- Touch and tablet layout, keyboard-only use, screen reader labels.

## Release 1
- Releases/v1/ holds the zipped web page, a README for parents and
  teachers, the changelog and the word list as a printable PDF.
- See RELEASE_RULES.md.

## Phase 5. Children (ongoing)
- Try it with children in each grade band, write down what they typed
  that did not work, add it.

## Vocabulary packs (versions after 1)

Each pack is its own word file (src/js/data/packs/<name>.js, written with
the helpers in pack.js), its own parts and props, and where needed its
own rigs and sprites, loaded on top of the core. A pack never changes a
core word; it can add synonyms to core words. The lexicon loader merges
packs in order, so a classroom can turn packs on and off. Packs 1 and 2
are built (2026-12-30) and packs 3, 4 and 5 (2026-12-31);
docs/09_vocabulary_packs.md lists their words.

Order of building, set from the children's interests research in
docs/07_children_interests_k6.md (Dave, 2026-12-30: "Use this ranking").
Strongest grades in brackets.

1. Animals and creatures: pets, farm, wild, sea, insects, baby animals
   (all grades, peak K-3)
2. Fantasy and magic: unicorns, mermaids, fairies, dragons, wizards,
   castles, princesses, spells (K-3)
3. Adventure and survival: quests, maps, islands, jungles, storms,
   treasure, escape (2-6)
4. Minecraft-style building and game worlds: blocks, mine, craft, portal,
   level, creeper, zombie, respawn, boss (1-6, peak 3-6)
5. Friends, family, school and cooperation: teams, best friends,
   siblings, teachers, fairness, kindness, help, share, team up (all)
6. Superheroes: capes, powers, villains, lairs, rescue, transform (K-3)
7. Dinosaurs and prehistoric: dinosaur names, eggs, fossils, volcanoes
   (K-2)
8. Sports and playground games: soccer, basketball, races, goals,
   trophies, with a K-3 sub-pack of tag, hide and seek, freeze tag,
   hopscotch (2-6)
9. Mystery and detective: clues, suspects, footprints, codes, disguises,
   traps (3-6)
10. Science: experiments, inventions, machines, the body, weather,
    nature, labs, robots, potions that bubble and go wrong (2-5)
11. Space: rockets, planets, astronauts, aliens, moon, stars (2-5)
12. Scary and spooky: ghosts, haunted houses, zombies, friendly monsters
    for the young ones (4-6)
13. Crafting, making and collecting: drawing, slime, blocks, baking,
    costumes, trading cards (K-4)
14. Vehicles and machines: cars, trucks, diggers, trains, planes, boats
    (K-1)
15. Planet and fairness: oceans, plastic, recycling, endangered animals,
    peace (3-6)
16. School days (added 2026-12-31, Dave: "add to the list a pack for
    elementary school words, classrooms, etc"): subjects and periods
    (math, reading, spelling, science class, art, music, gym, recess,
    lunch), classroom things (pencil sharpener, eraser, glue stick,
    calendar, clock, flag, alphabet chart, class hamster, hall pass),
    school events (show and tell, spelling bee, picture day, field day,
    book fair, science fair, talent show, first day of school), and
    doing words (sharpen, erase, colour in, cut out, present, read aloud,
    sit criss-cross, take attendance, go to recess). Pack 5 already has
    the people, places and kindness words of school. (K-5)

Running through every pack, not a pack of its own: humour. Slapstick,
silly names, burps and pranks are the top wish of seven children in ten,
so every pack carries funny verbs, props and reactions. Princesses and
fairies live inside Fantasy. Cooperation lives inside pack 5 and in the
verbs of packs 3, 6 and 8 rather than as a pack of its own. Pop culture
and YouTube are left out: they date too fast for a program meant to last.

## Build mode (versions after 1)

Build a person, build a monster, build an outfit: the child describes
what they want in sentences and watches it assemble, part by part, then
names it and uses it in stories. Examples: "He has three eyes and a long
purple tail." "She wears a striped shirt, a green cape and big boots."
"It has six legs and wings." The rig system has to allow a variable
number of each part (eyes, arms, legs, tails, wings, horns) and parts
drawn in layers over the body, which is why the paper-doll rigs are kept
as joint lists rather than fixed drawings. Built characters are saved
with the story and can be shared between stories. (Dave, 2026-12-30.)

## Phase 6. The open layer (later, after the model decision)
- Tier 2 parser against the same command format.
- On-demand props in the locked style with a sketch placeholder and a
  cache.
- Child-safe filter, local model option, teacher lock to the core.

## Phase 7. Richer language (D73, approved 2026-12-31)
The ten additions Dave approved for understanding more complex sentences
and showing them on the stage. Each is built on its own branch with tests
and docs, then merged into main at a clean boundary. Numbers are the order
they were listed, not the order they are built.
1. Selection and picking words: all the animals, everyone, the other one,
   the biggest, the first, the red one, each other (D72, branch
   additions, Stage 3). Done.
2. Describing clauses: the dog that is red, the boy who has a hat, the
   girl holding the kite (who / that / which and -ing describers).
3. Time, order and repetition: first / next / finally, twice, three
   times, for a while, until, after that, keeps on (D76, branch timing,
   Helper C).
4. Standing rules and conditions: whenever, if, unless, every time the
   dog barks the cat jumps.
5. Space in more detail: on top of, between, inside, up the tree, next to
   on the left, spawning in place, stacking.
6. Talk between characters: speech styles (shouts, whispers), questions
   and answers, tells X to do Y, thought bubbles (D75, branch talk,
   Helper B).
7. Change, comparison and ownership: grows, shrinks, turns into, bigger
   than, gives (ownership moves), puts on and takes off.
8. Places as whole scenes: the beach, the jungle, space, under the sea
   (backdrop, ground and sky swap, camera, crowds) (D74, branch scenes,
   Helper A).
9. Richer movement and doing two things at once: manner adverbs,
   combined actions (runs and jumps), carrying, riding and climbing
   poses, simple physics.
10. Open layer tier 2: a language model to the same command schema,
    composable sprites, asking the child one plain question.
Items 2 and 7 touch the same parser code as item 1 and follow it. Items
4, 5, 9 and 10 are not yet assigned.
