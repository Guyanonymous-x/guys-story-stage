# Decisions log

Dated decisions, in Dave's own words where he typed them. Newest at the
bottom of each day. Nothing here is undone without a newer entry.

## 2026-12-30

- D1. The project: "A company named Spinaker used to make a game/program
  called The Story Machine (1982). ... I'd like to make a modern day version
  of this."
- D2. Audience: "This would be for family, classroom use, public use - but
  aimed at children from K-5".
- D3. Vocabulary preference: "I'd prefer an open vocabulary if possible".
  Then, after the pros and cons and the question whether closed could be
  switched to open later: "yes. But I'd like a much expanded vocabulary."
  Decision: build closed first, designed for the open layer to drop in,
  with a vocabulary of about 530 core words plus synonyms.
- D4. Art style: "flat cutout style, but I'd like things like legs and
  arms, heads, to be able to move, bend at joints, etc." Decision: flat
  paper cutout with 2D skeletal (paper-doll) rigs.
- D5. Adjective binding: "it should be able to see the difference between
  a green boy in a shirt and a boy in a green shirt, etc."
- D6. Synonyms and shades: "synonyms that closely match the vocabulary
  should also work. modified light light and dark should work (light green
  shirt vs dark green shirt) etc."
- D7. Model for the open layer: "for the LLM, I'll decide on that after
  the above decisions." Still open.
- D8. Repository: "make a working folder in GuysApps on Z:  build the
  respository for it. keep releases in Releases\v1 etc (in the working
  folder). make sure you poroduce documentation, changelogs, etc."
- D9. Forge Neo is shared: "don't use forge if it's in use. It is being
  used right now by wildcards 2027 lead 414 who will send you a message when
  it's done."
- D10. Other tools: "you can use the artcraft apps" "on my system" "or even
  blender on my system".

- D11. Vocabulary packs: "planend for future versions - vocabularly packs
  - dinosaur, other animals and creatures, playground games, superhero,
  space, minecraft, fantasy, mystery, adventure, cooperation, crafting",
  then "vocab pack to add: science". Each pack is its own word table and
  art set that drops in on top of the core (docs/04_plan_and_phases.md).
- D12. Research: "have an agent research the most popular themes and
  interests of children from k-6 (e.g., grade 2's often love dinosaurs)"
  and "when the agent is done, show me the results". Findings go in
  docs/07_children_interests_k6.md.
- D13. Model for this session: Dave asked whether Sonnet or another model
  would do a better job. Answer given: keep the current model for the
  lead (parser, rigs, vocabulary are judgement-heavy); use Sonnet helpers
  for mechanical work later (drawing out hundreds of SVG parts, repetitive
  test passes, research agents). Never Opus 5.6 (global rule 14).
- D14. Phase 1 started on Dave's "Start phase 1", built and committed the
  same day as version 0.1.0.
- D15. "do not use bumpus as a word". The 1982 nonsense monster name is
  out of the program and its vocabulary; the monster is called monster.
  The research document still records that the 1982 program had it.
- D16. The look: "I don't like the sticker look (I know it's preliminary).
  Instead of the white outline, use a thin black outline, and produce light
  shadows for each layered part of the characters, objects, etc."
- D17. The monster: "make sure the monster doesn't copy the bumpus look",
  "I just don't want to clone it's description/look." The 1982 Commodore
  64 bumpus is a squat purple shaggy blob with a fringe of small legs.
  Ours is a tall two-legged horned cyclops, and its default colour is teal
  green rather than purple so that nothing of the old look carries over.
  Children can still type "a purple monster" and get one.
- D18. "The goal is for every object, person, creature to be able to do
  all the things the grammar allows." Every noun gets every verb: a rock
  can dance, a house can eat an apple, a flower can pick up a ball. Props
  and scenery get their own ways of walking, jumping, bending, holding
  and showing a face, and tests walk every noun through every verb.
- D19. Future addition, build mode: "future addtions: build a monster/build
  an outfit, build a person where they use sentences to describe a more
  detailed person/creature/outfit, etc." A child describes a person,
  creature or outfit in sentences (three eyes, a long purple tail, a
  striped shirt, big boots) and the rig and its parts are assembled from
  the description, then used in stories. Planned in
  docs/04_plan_and_phases.md.
- D20. Hurt lines: "If students use actions that can hurt a character
  (e.g., the dog eats the boy, having it say ouch, or respond with suitable
  lines about 'That is not nice.' or 'That hurts.' or 'STOP.'" A creature
  that something tries to hurt says one of: OUCH!, That is not nice., That
  hurts., STOP. (picked at random, OUCH twice as often). The same list
  will serve hit, kick, bite and the like when those verbs arrive.
- D21. Stopping it first: "Or the boy or girl can hold up their hand and
  stop the person before it happens, 'Do not do that!'" When something
  sets out to hurt a creature, half the time the creature sees it coming,
  turns, holds up a hand (a dog or cat rears up with a paw out) and says
  "Do not do that!" or "STOP."; the attacker halts short and looks sorry.
  The other half it happens and the creature says a hurt line (D20).
- D22. "remove kiss as a verb. add hug." Kiss is out of the vocabulary
  (the 1982 program had it). Hug is in: the hugger walks up, both turn to
  each other and wrap their arms round, hearts rise; cuddle, embrace and
  squeeze mean hug. The count in the "Being with others" group stays at
  ten with high five added to the list for later.
- D23. "have a way to delete or edit a line you've already typed." Each
  story line gets edit and x controls. Because lines build on each other
  (he, she, the dog), changing or removing one parses the whole story
  again in order and replays it from the start.
- D24. Carried things that act: "if the boy picks up the tree. and then I
  say the tree runs. it never stops running on the boy's head." A carried
  thing told to move wriggles free first and then goes. "the tree puts
  down the boy": put down names a thing, so it only works when that thing
  is held; otherwise the actor says so. Dave on the pick-up chain: "I
  appreciate that I can have a monster pick up a boy. and then a girl pick
  up the monster - and she picks up the monster who is still picking up
  the boy. that's good logic." Kept.
- D25. "if something is holding something, or has it on top, when that
  something runs or moves, the things it is holding or are on top of it
  should move with it." Held things already followed the hand; things on
  top now follow their base too, the whole stack moves together.
- D26. Pack order: "Use this ranking." The vocabulary packs are built in
  the order of the children's interests research: animals and creatures,
  fantasy and magic, adventure, Minecraft-style building, friends and
  family and school and cooperation, superheroes, dinosaurs, sports and
  playground games, mystery, science, space, scary and spooky, crafting
  and collecting, vehicles, planet and fairness. Humour runs through
  every pack. Full list in docs/04_plan_and_phases.md.
- D27. "add more interactive words, like plays with, dances, etc",
  "chases". Version 1 gets a full set of doing-things-together verbs:
  any action verb with "with" makes both do it (dances with, runs with,
  plays with, sits with, sings with), and the social verbs aimed at
  someone (chase, follow, talk to, sing to, race, tag, feed, read to,
  high five, fist bump, shake hands, copy, lead, greet, thank, tease,
  visit, meet, show, give) each have their own two-person behaviour.
  Listed in docs/08_v1_contract.md section 6.
- D28. Version 1 build: "go and make v1 now." "up to four helpers, but
  not fable models. use the best model for each task." The lead keeps
  the engine (parser, world, renderer core) and runs four helpers for
  the word data, the animal rigs and drawings, the sprites, and the
  page modes, each owning its own files per docs/08_v1_contract.md.

## Standing rules carried in from Dave's global rules

- Plain characters only in every file: straight quotes, plain hyphens,
  ordinary spaces, no hidden characters. No AI or Claude marks anywhere,
  no Co-Authored-By lines in commits.
- Every main creature or person in a picture prompt gets its own name.
- Good results are kept as named variations, never overwritten.
- Ask Dave with a dialog box, never with a bare question in running text.
