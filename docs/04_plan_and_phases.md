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

Each pack is its own word table (assets/lexicon/packs/<name>.tsv), its own
parts and props, and where needed its own rigs, loaded on top of the core.
A pack never changes a core word; it can add synonyms to core words. The
lexicon loader merges packs in order, so a classroom can turn packs on and
off. Planned packs (Dave, 2026-12-30), order to be set from the children's
interests research in docs/07_children_interests_k6.md:

- dinosaurs
- other animals and creatures
- playground games
- superheroes
- space
- Minecraft-style building
- fantasy
- mystery
- adventure
- cooperation
- crafting
- science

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
