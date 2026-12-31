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
- D29. The app is called Guy's Story Stage (2026-12-30). Dave asked for
  "Guy's ________"; the shortlist was Story Stage, Tale Spinner, Word
  Theatre, Story Box, Make-a-Story, and he chose: "go with that then."
  The repository folder keeps its old name. The subtitle stays "the
  modern Story Machine".
- D30. Hair never covers the eyes (2026-12-30: "fix their hair. the girls
  covers her eyes."). Every fringe stops well above the eye line; girls
  keep long hair at the back, the child has a short bob on both sides.
- D31. The child: a person who is neither boy nor girl, answers to "kid"
  and "child", takes "they" and "them", and is who "I" and "me" put on
  the stage, with their own look (2026-12-30: "have an androgenous child
  that is refered to as child or kid, instead of boy or girl").
- D32. Clothes change as well as their colours (2026-12-30: "let the
  child, boy, or girl change what they are wearing too. the colour. but
  also the garment."). "wears a dress", "is wearing a blue shirt and
  green shorts", "puts on a red coat", "takes off the hat", "has a
  green scarf" all work. A dress replaces shirt and pants; a shirt or
  pants replace a dress; a skirt keeps the shirt; shorts are short
  pants; a coat, scarf and gloves go over the rest. Nobody is ever left
  bare: taking a garment off leaves plain white underclothes. A garment
  taken off lies on the stage as a thing.
- D33. Skin tones are drawn at random (2026-12-30: "figure out ways that
  representation of different skin colours etc. can allow children to
  create characters to represent themselves instead of just white
  children by default. random skin colour on creation of the
  character?"). Every person gets a skin tone from the natural palette
  (pale, light, tan, brown, dark, black) with a hair colour that goes
  with it, picked when they first appear. A colour the child types
  ("a white girl", "a dark boy", "with red hair", "pale", "brown") always
  wins. The tones are kept with the story, so a replay or a reload shows
  the same people, and "I" and "me" keep one tone for the whole story.
- D34. Names with a description (2026-12-30: "let them be given names
  that can be used. Sally is a white girl with red hair. Sally is wearing
  a blue shirt and green shorts. She is dancing."). A capitalised word
  the program does not know, followed by "is", names the new thing in
  the rest of the sentence, look and all; from then on the name, "she",
  "he" or "they" find it, and "is wearing", "is dancing" and the rest
  act on it.
- D35. Page defaults chosen by the page helper, confirmed by Dave on
  2026-12-30 ("Yes, keep them"):
  grade band 3-5 shows every word with the 3-5 words first; voice input
  off until a parent or teacher turns it on; read-aloud off, sound on;
  "Watch a story" asks before clearing a story; a GIF is saved at half
  size and at most 1200 frames; a video has no sound; the computer's
  turn in Take turns never picks a hurtful, removing or two-object verb.
- D36. Published on GitHub as Guyanonymous-x/guys-story-stage, public,
  with the live page served from main (2026-12-30: "make a github
  repository for it for me, and push and release it there, with a live
  page, and full documentation, changelog, etc."; name and visibility
  chosen by Dave by dialog). Releases follow RELEASE_RULES.md; the zip is
  now named Guys_Story_Stage_v<version>.zip.
- D37. Licence: the same licence as Guy's Atelier (2026-12-30: "give it
  the same license I've given the atelier"), written out as Guy's Story
  Stage Personal and Classroom Licence 1.0 in LICENSE.md, replacing the
  PolyForm Noncommercial licence of the first draft.
- D38. The word wall can be hidden on a wide screen so the stage and the
  typing lines take the window (2026-12-30: "add a way to minimize the
  word bank on the right"). Hide on the wall, Words in the header; the
  choice is kept between visits.
- D39. The word bank prints on two letter sheets or one tabloid sheet
  (2026-12-30: "Add a way to print the wrod banks on 2 8.5x11 or 1
  tabloid sheet."), in the grade band chosen in Settings. Landscape
  posters in the Atelier's style, one tinted panel per group, Things on
  the first letter sheet and the rest on the second (2026-12-30: "these
  need to be better organized by category, and more the poster style
  (landscape orientation) used by the atelier. Things on one page, the
  rest on another?"). The long lists are sorted into areas: people,
  animals, food, clothes, vehicles, places, plants, sky; moving apart
  from talking ("put animals together in their own area, for example").
- D40. A clear sans-serif font for children on the page and the posters:
  Century Gothic, then Trebuchet MS, Verdana, Segoe UI, Arial
  (2026-12-30: "use a child-friendly font (to comic sans, not one that's
  weird, just one that's clear to read, and sans serif)").
- D41. Swear words and words for private parts are starred in the
  program's own messages, "I read 's**t' as 'ship'."; the child's text is
  never changed (2026-12-30: "instead of saying I read 'shit' as
  'ship'., it should read I read 's**t' as 'ship'.").
- D42. Clothes are drawn as worn: the shirt stops at the waist, below it
  the hips and legs take the colour of the pants or shorts, and a skirt
  or dress hangs over the legs, which show only below the hem
  (2026-12-30: "shirts should stop at teh wist. below that are the pants
  or shorts ... legs also show up outside skirts and dresses, not
  underneath.").
- D43. When anything on stage would pass the top of the window (a giant,
  a grown tree, a house held overhead) the whole scene shrinks about the
  ground line until it fits, and eases back when it no longer needs to
  (2026-12-30: "reduce the size of the images and scene so that
  everything fits in the window.").
- D44. The first two word packs are built and in the app: Animals and
  creatures, then Fantasy and magic, in the order from the children's
  interests research (2026-12-30: "ok, create 1 and 2 and integrate them
  into the app."). A pack never changes a core word, may add synonyms to
  core words, and may take over a word the core only knew as a synonym
  (puppy, kitten, bunny become their own small animals). Packs are on by
  default and parents and teachers turn each off in the settings dialog.
  Spell verbs glow and sparkle on their target rather than zapping it
  away; hex, curse and zap keep the zot. Humour runs through both packs.
- D45. Word reading, after the packs (2026-12-30: "an feature to add
  after the packs. For completed sentences, clicking on a word reads the
  word aloud. For a sentence in progress, click on the word for 1 second
  before releasing and it's read aloud."). The reader is the browser's
  own voice, which reads anything put in front of it "to the best of its
  ability. like children's names.", on any device with a web browser
  ("What if it's not opened on a windows computer?"). Users may change
  the voice: a pick from the voices on the device (which also changes
  the gender), pitch up or down and speed, and nothing more ("Can the
  voice be changed by users? pitch increased, gender changed?", "pitch
  decreased.", "just a few choices.", "As well as speed.").
- D46. Feelings are changes, not pick-ups (2026-12-30: "why would she
  pick him up?", "same with things like the boy makes the girl sad.").
  "gets mad", "becomes sad", "gets very big", "turns red" change the
  thing; "makes the girl sad" changes the girl's face and builds nothing;
  a feeling aimed at someone ("gets mad at the boy") turns the two to
  face each other and shows the feeling. "gets the rock" still picks it
  up and "makes a cake" still builds.
- D47. Speech practice and character voices, after the packs
  (2026-12-30: "And let users practice typing what someone says. The
  girl says to the boy, "That was not nice." for example would see her
  face him and say that sentence in a speech bubble and have it read
  outloud in a different voice than the narators.", "figure out default
  voices for the characters with each different."). A spoken line is
  read in the speaker's own voice, not the narrator's; every character
  kind gets a default voice from the device's voices, with pitch and
  speed set so that no two sound the same.

## 2026-12-31

- D48. Release 1.1.0 (2026-12-31: "ok, finish the current jobs, including
  the voice, and then push publish release etc."). The voice work (D45,
  D47), the word packs (D44) and the feelings fix (D46) go out as version
  1.1.0, pushed to GitHub with the release files in Releases/v1.1. Dave
  had answered "Not yet" to pushing the packs commit on its own earlier
  the same day; this order replaces that.

- D49. Character voices follow the "Read the story aloud" switch
  (2026-12-31: "Yes, log it"). Speech practice and dialogue are read in
  the character's own voice only while "Read the story aloud" is on.
  Clicking a word, or pressing it for one second, reads that word
  regardless of the switch. Built that way by the voice session in
  release 1.1.0; Dave confirmed it when asked after the release.

- D50. Chaining with "and" (2026-12-30: "And add functionality to chaing
  two sentences together or objects together with and. The boy ate the
  apple and orange. The boy ate the apple and he threw the orange at the
  girl.", "And if something like... The girl chased the boy and the boy
  ran away. it would do both at the same time.", "basically expanding the
  grammar and combinations that are understood."). "and" and commas join
  things as well as sentences: a deed with two things after it is done to
  both at once, once to each listener or target after a preposition, one
  place after the other for a walk. Two sentences joined with "and" where
  the second is the answer to the first (one's doer is the other's target)
  play at the same time; unrelated ones still take turns. Treated as a
  wider grammar with a test for each shape, not three one-off fixes.
- D51. Surprises: eating again and again (2026-12-30: "If a character eats
  something twice in a row (the same sentence twice in a row), have it get
  wider (fatter), and if it does it again and again let it keep growing.
  if it eats something 10x in a row, then have it launch and blow around
  the screen and shrink back to normal size (with a suitable sound)
  landing again wher eit started as though it were a balloon letting all
  the air out becuase someone let it go without tying it.", "be creative
  in that direction", and earlier "The special results could be optional
  for users in the settings menu.", "surprises like these are rewards for
  these young wordsmiths."). "Twice in a row" is read as the same eater
  eating in two sentences one after the other; any other sentence between
  starts the count again, and two things eaten in one sentence count as
  one meal. The eater widens by about a sixth of its width each meal from
  the second; the tenth meal launches it, and it lands where it took off,
  normal size, with the count cleared. The whole family of special results
  sits behind one settings switch, "Surprises", on by default. The balloon
  is the model for more keep-doing-it rewards (jumping, growing, shouting,
  spinning), listed in docs/10 for Dave to choose from.
- D52. The eating sound is a quick "nom nom nom" (2026-12-30: "for the
  eating sound, can it be a quick 'nom nom nom'"). Three short mouthy
  tones replace the crunch whenever a character eats; the balloon's
  raspberry is its own sound.
- D53. Which surprises to build first (2026-12-30, Dave's picks from
  docs/10: "Idle habits (group 14)", "Keep-doing-it (group 15)", "Kids try
  first (group 2)", "and for very strange combinations, see what you can
  come up with for what happens."). Built in that order, every one behind
  the Surprises switch. Very strange combinations (a sentence that pairs
  a doer, deed and thing that make no everyday sense) get a result of
  their own rather than the plain animation or a refusal; the session
  designs them and Dave judges them on the stage.
- D54. Towers of things holding things (2026-12-30: "If users continually
  have different things pick up other things (or people) the stack keeps
  growing.  I think I already mentioned reducing the scale of what's on
  the screen if the height takes any figures outside of the stage window
  area.  if they have something held by something or someone, and
  another creature/object/character picks that something and it's 9
  things up, allow it, and then have them start swaying and all trying to
  maintain balance till they all fall in a huge pile of dust, and then
  get up and brush themselves and each other off and say ouch, are you
  ok, lets not do that again, etc."). Two rules in the keep-doing-it
  group, behind the Surprises switch: the whole stage picture shrinks
  whenever a stack would carry any figure above the stage window; a
  stack nine high is allowed, then sways as everyone fights for balance,
  topples in a big dust cloud, and they all get up, brush themselves and
  each other off and talk about it.
- D55. Voices suit the speaker (2026-12-30: "for the animals saying human
  words, have the actual words spoken aloud be replaced with the sounds
  the animal makes (e.g, ruff ruff, woof woof, meow meow, and whatever
  other sounds you come up with that go with each creature." and "for
  each voice you give characters, consider how that type of character
  might actually sound.... are some scary, some scared, some loud, some
  quiet, some cute, some whiny."). The speech bubble keeps the child's
  words; the voice reads an animal's line as its own sound, repeated to
  about the length of the words. Each kind of character gets a voice
  shaped to how it would sound (pitch, rate, volume and manner).
- D56. Printing (2026-12-30: "we also need a way for kids to print their
  story and the scene on the stage."). A Print button makes a page of the
  stage picture as it is at that moment and the whole story text under
  it, and opens the browser's print dialog.
- D57. A words checklist with saved choices (2026-12-30: "And a way for
  users in settings to view an organized checklist of every word currently
  active (base, and the packs) and turn word functionality off and on and
  save their choices (in a file with choosable filename) that can be
  reloaded.  This way if they want the students to start with just 10
  words, they can, or focus the direction of the words they practice
  with."). Settings gets a Words section listing every word by list (base
  list, then each pack) with a tick box per word; a word ticked off is not
  understood by the parser; Save writes the choices to a file whose name
  the user types, Load reads one back.

- D58. The words in play print as the posters (2026-12-30: "create a way
  to print the list of words currently active (organized in the poster
  format established)"). A Print button in the Words in play checklist
  makes the word bank posters of D39 from the words that are on, core
  and packs, two letter sheets or one tabloid sheet; the title line says
  which packs are on and how many words are turned off.
- D59. A PDF of the special sentences (2026-12-30: "create a pdf file
  containing all the special combinations and sentences that can be
  used, or an example of each, that brings a unique response or
  accomplishes something weird or outside the common."). The list lives
  in docs/11_special_sentences.md, one example sentence per surprise with
  what happens and whether it needs the Surprises switch, and
  tools/make_special_sentences_pdf.py renders it as
  docs/11_special_sentences.pdf. The markdown is the source; the PDF is
  made again after any change to it.

- D60. Release 1.2.0 (2026-12-31: "wait for it to be completed and when
  it is, and its features integrated and tested, tehn push, publish,
  release etc.", then "after integrating the story stage word reading
  session's message telling you it's done, integrate what it's done (if
  not already done by it), test, push, publish, release (and live page)
  and finish for the evening."). Everything committed since 1.1.0
  (D49 to D59) goes out as 1.2.0, the same evening, with the release
  files in Releases/v1.2. "no more new word packs today."

- D61. Swear words are censored when read aloud (2026-12-31: "we need to censor
  swear words that are read aloud."). Every spoken line goes through one filter
  that says "bleep" for a swear word, whole words with their endings; the words
  on screen stay as the child typed them. The list lives in src/js/ui/speech.js.

- D62. Release 1.2.1 (2026-12-31: "push and release"; asked which version
  number, Dave chose v1.2.1). The swear-word bleep (D61), the one change since
  1.2.0, goes out as a patch release the same day, with the release files in
  Releases/v1.2.1.

- D63. Water to swim in (2026-12-31: "for all the swimming/paddling etc
  charasters do, there should be water - a pond, a pool - something that can
  be added they swim in."; asked what happens with no water: "have it be
  something added. perhaps the swimmers with no water say, I wish there was a
  pond to swim in."; "and then users type, the boy swims in the pond, and it
  appears. or There is a pond to swim in. etc"). "pool" (swimming pool) joins
  the core water words. A swimmer with no water on the stage looks each way
  and says "I wish there was a pond to swim in.", always on; naming the water
  in the next sentence adds it and the swim happens in it. The dry-land flail
  surprise now needs a dry place named ("swims in the sandbox").

- D64. Day, night, sunset and sunrise written into the story (2026-12-31:
  "and add day/night, sunrise, sunset as options"; "to write in the story.
  The boy looked at the moon. The girl watched the sunset. It is nighttime.
  etc"). The sky has a time of day (day, sunset, night, sunrise) that
  fades over about 2.5 seconds; the sun sinks at sunset, hides at night and
  climbs at sunrise, the moon rises at night. day, sunset and sunrise are
  sky words drawn as the sun so every noun shows something; set, rise and
  get light are scene verbs; morning and dawn mean sunrise, evening and
  dusk mean sunset (evening moved from night to sunset). The sun or moon
  going up or down is a sky change, not a move; set and rise fall back to
  put down and float when the subject is not the sky.

- D65. Word pack 3, Adventure and survival (2026-12-31: "Add the remaining
  word packs and related animations/illustrations/sounds/behaviours";
  "Forcus on building the packs first, then after building them all focus
  on the suprise interactions etc."). The third pack follows the shape of
  the first two: 70 nouns (explorers, castaways, a pirate captain, treasure
  chest, compass, canoe and raft, campfire, jungles, deserts, waterfalls,
  quicksand, lighthouse, pyramid), 30 verbs and 48 synonyms, every noun
  drawn, never redefining a core word. Its behaviours stay small and in the
  command shape: the chest spills gold (or socks), quicksand sinks whoever
  stands in it until pulled out, the volcano erupts, the compass points at
  treasure, the campfire lights the night and rain puts it out, a castaway
  with no raft wishes for one in the D63 way, S O S over the head, the
  lighthouse beam at night, "Which way?" when lost. Later packs come off
  before earlier ones, so a word a later pack took over goes back cleanly.

- D66. Word pack 4, Building and game worlds (2026-12-31: "Add the remaining
  word packs and related animations/illustrations/sounds/behaviours"). The
  fourth pack is the Minecraft-style one children asked for, built from
  generic game words only: creeper, slime, golem, block, crafting table,
  furnace, TNT, minecart, spawn point, level up, respawn, teleport; no
  trademark, game title or named character is in it. 75 nouns, 34 verbs and
  46 synonyms, every noun drawn (blocks as cubes, limbless creeper, slime
  and blaze with their own sprites), never redefining a core word. Its
  behaviours stay small and in the command shape: blocks stack into towers
  and pop into pixels when punched, a creeper that reaches a person hisses,
  flashes and goes BOOM with nobody hurt and a "Sorry." after, TNT burns a
  fuse, slimes split, golems guard, ore drops a diamond and the furnace
  smelts it, respawn and teleport, level up, game over freezes everyone for
  two seconds, the cheat code crowns everyone, the villager only says HMM,
  and "The boy got sucked into the game." turns him to pixels. The Fantasy
  pack's teleport uses the same flash. A word that is both a thing and a
  doing word (mine) is listed once in the checklist.

- D67. Word pack 5, Friends, family and school (2026-12-31: "Add the remaining
  word packs and related animations/illustrations/sounds/behaviours"). The
  fifth pack is the getting-along one: best friends, new kids, classmates,
  teams and classes that arrive as a group, twins, big sisters and little
  brothers, aunts and uncles, the principal, the librarian, the lunch lady
  and the substitute teacher; lunchboxes, gold stars, notes, the school
  bus; classrooms, the gym, the library, treehouses, sleepovers and
  birthday parties. 78 nouns, 35 verbs and 46 synonyms, every noun drawn,
  never redefining a core word (desk, library, classroom, note, coach and
  toddler were synonyms and become words of their own while the pack is
  on). Two who make friends, team up or work together are buddies: the
  buddy walks a step behind when the friend walks, until they argue.
  Teasing, arguing and leaving out bring a small grey sad cloud over the
  head; a hug, kindness, cheering up, including, sorry or making up clears
  it. The rest stays small and in the command shape: taking turns, telling
  and keeping secrets (zipped lips), promises kept and broken (a cracked
  heart), the vote with every hand up, lining up by height, the bell that
  sends everyone to the classroom, the bus that drives off and back, the
  passed note a teacher sees, homework, the gold star DING, the cheat's
  BOO and sorry, and cheers said as themselves. The humour: the principal
  only says "Ahem.", the substitute teacher calls the dog "Dave", nobody
  eats the mystery meat, the twins finish each other's sentences, the
  class pet cannot be seen until it is found, and the toddler says "MINE!".

- D68. Surprise interactions are part of every pack, before publishing
  (2026-12-31: "part of this process is ensuring the new packs that the
  unexpected behaviors/special effects, etc from word comingations using
  the new pack words, old pack words, base words are all addded." "Which
  should be done eveytime new packs are added before publishing"). A new
  pack is not ready for a release until the unexpected behaviours that
  come from combining its words with the core words and with every
  earlier pack's words are built, tested and listed in docs/11. Written
  into CLAUDE.md (Vocabulary) and RELEASE_RULES.md (R8). Also 2026-12-31:
  "after pack 5 get things tidied up and stop making new packs for now.
  make sure everything is added correctly to the app, and that it gets
  pushed, published, released, a live version etc.": packs 6 to 15 wait.

- D69. When the packs meet: the vampire, the water creatures and the
  cross-pack surprises (2026-12-31: "does the vampire with the sun out
  burst into flame? or hide under his cape  moaning, "The Sun, it hurts".
  would he be fine standing uunder the tree?"; "do the swimming/water
  creatures use the pond/pool?"; "does he sleep only in a coffin too?";
  "what you're listing fits the spirit of what these extras add to the
  fun for young writers"). The vampire never burns. In full daylight he
  pulls his cape over his head, moans "The sun, it hurts!" once and
  shuffles toward the nearest tree; under or beside a tree, inside a
  building, under rain or storm clouds, or at sunset, night and sunrise
  he is fine and uncovered, and when the sun sets he throws the cape back
  with "Ahh, much better." In the shade by day he yawns and is sleepy.
  The magic mirror sees nobody when he looks; garlic (a new Fantasy pack
  food) held or placed near him gets "Not garlic!", a hand over his nose
  and a step back. He sleeps only in a coffin (a new Fantasy pack thing,
  also casket): the lid creaks shut and Zzz rises; waking up, night
  falling or anyone opening the lid sits him up with "Good evening."
  With no coffin he hangs upside down from a tree or roof edge like a
  bat: "No coffin? This will do." Anyone else may sleep in the coffin;
  he taps the lid: "Excuse me, that is mine." All of this is always on,
  like the swimmers' wish (D63). Every swimming creature of every pack
  uses the pond, pool, lake, river, sea, moat or puddle on stage and
  wishes for one when there is none; creatures that live in water wish on
  arrival to a dry stage. Behind Surprises, the packs meet each other and
  the core: a cat or dog sends the creeper off with "Sorry, sorry."; a
  puppy bounces on the slime; a campfire lights a creeper's fuse; a slime
  dissolves in the pond and gathers itself on the bank; the golem stands
  between the bully and his target ("BE KIND."); the golem in quicksand
  says "Hm." and steps out; the wizard's spell makes the blocks dance and
  restack; the unicorn in the mine turns ore to diamonds; the principal
  pauses the game world; the skeleton rattles apart off the minecart; the
  compass spins near a portal; the zombie at school asks "Braaains?"
  ("Not today."); the explorer takes notes on creepers and wild animals;
  the castaway eats the gingerbread house ("Saved! And delicious."); the
  kraken wears the pirate captain's hat ("That's my hat!"); the mermaid
  reads the map toward the sea; the ice dragon freezes the eruption; a
  genie grants any wish on stage with POOF; the teacher asks the noob in
  his hole "Did you read the instructions?"; the mirror cannot tell the
  twins apart; the substitute teacher calls every dragon "Dave"; the
  campfire toasts whatever is held near it; a hugged monster blushes
  ("Nobody ever hugs me."); the bully who teases a big animal gets a roar
  and turns kind; goats and pigs love the mystery meat. Each has a test in
  tests/crosspack.test.js and a line in docs/11 section 9. This is the
  first run of the D68 rule for packs 3, 4 and 5.

- D70. A School days pack (2026-12-31: "add to the list a pack for
  elementary school words, classrooms, etc"). Added to the pack list in
  docs/04 as pack 16: subjects and periods, classroom things, school
  events and their doing words, for K-5. Pack 5 already holds the people,
  places and kindness words of school, so this one is the classroom day
  itself. On hold with packs 6 to 15 until Dave says go; docs/09 "Packs
  still to build" lists it.

- D71. Release 1.3.0 (2026-12-31: "after pack 5 get things tidied up and
  stop making new packs for now. make sure everything is added correctly
  to the app, and that it gets pushed, published, released, a live version
  etc."; "it still is adding the special interactions using the
  vocabulary packs can have with each other too.  After that is done, then
  realease."). Water (D63), day and night (D64), packs 3, 4 and 5 (D65 to
  D67), the pack rule (D68), the cross-pack surprises (D69) and the
  tidy-up (D70) go out as version 1.3.0, with the release files in
  Releases/v1.3, the tag v1.3.0, the GitHub release and the live page.

- D72. Picking who does it (2026-12-31: "while the packs are being done,
  add words that allow selection of what we already have....
  everything, everyone, all the children, all the animals, all the __,
  etc."). Group words (people, children, grown-ups, animals, pets,
  birds, bugs, monsters, things, toys, food, vehicles, plants, clothes)
  pick every one of their kind on the stage and bring three on, youngest
  words first, when none is there; every X is all the Xs; everyone and
  everybody are every creature (three children on an empty stage),
  everything every thing, nobody, no one and nothing do nothing with no
  complaint, someone and something are one; everyone else, someone else,
  the others and the rest leave out whoever this and the last sentence
  named; both of them is two and all of them is everyone; the other one
  and another one, the biggest and the smallest, the first and the last,
  the red one, the one with the hat and the boy in the red hat pick by
  what is on stage; hug each other makes each do it to the other. Built
  on the branch additions while the packs session finished v1.3.0 on
  main; tests in tests/selection.test.js, listed in docs/11 section 10.
- D73. The ten additions for richer language (2026-12-31: asked for "an
  organized list of 10 additions you'd make to greatly expand the
  programs ability to understand and produce visuals for more complex
  sentences, increased grammar understanding, etc."; "I approve all of
  these."). The list is docs/04 Phase 7: selection words (D72),
  describing clauses, time and repetition, standing rules, space in more
  detail, talk between characters, change and ownership, places as whole
  scenes, richer movement, and the open layer tier 2. Each is built on
  its own branch with tests and docs and merged at a clean boundary.

- D74. Places as whole scenes (approved 2026-12-31 as one of the ten
  additions, see D73; Dave: "I approve all of these."; built by Helper A
  on the branch scenes, item 8 of D73, after "Helper A, B, and C are
  there for you and stage 4 to use as needed"). A place phrase
  sets the whole scene instead of putting a thing on the stage: beach,
  jungle, forest, space, under the sea, castle, farm, city, desert, snow
  (the North Pole), the moon, playground, cave and mountain, with their
  other words (seaside, woods, outer space, underwater, town, schoolyard
  and the rest). The scene command gains place (docs/03 section 1); the
  stage fades to a paper-cutout backdrop and ground for the place, with
  day and night on top, and a short sting for each. Under the sea, in
  space and on the moon things fall at half speed; in space and on the
  moon jumps float; under the sea swimmers swim with no pond. Sentence
  shapes: a place at the start ("At the beach, the boy jumps."), a story
  sentence ("The story is at the beach."), going to a place ("The boy goes
  to the beach."), and being or moving in an open place ("The cow walks on
  the farm."). A place with a thing to draw stays a thing as a destination
  ("The boy walks to the castle." spawns the castle) or when hidden in or
  sat on ("The cat hides in the cave."). Core words, not a pack. The
  camera ("far away", "close up") was left out of this one.

- D84. Release 1.4.0 (2026-12-31). Asked in a dialog once every roadmap
  branch was merged, Dave answered: "If all is done other than item 10,
  then push publish release". Items 1 to 9 of D73 (D72, D74 to D76, D78 to
  D82) go out as version 1.4.0, with the release files in Releases/v1.4,
  the tag v1.4.0, the GitHub release and the live page. Item 10, the open
  layer (D83 kept for it), stays held.

## Standing rules carried in from Dave's global rules

- Plain characters only in every file: straight quotes, plain hyphens,
  ordinary spaces, no hidden characters. No AI or Claude marks anywhere,
  no Co-Authored-By lines in commits.
- Every main creature or person in a picture prompt gets its own name.
- Good results are kept as named variations, never overwritten.
- Ask Dave with a dialog box, never with a bare question in running text.
- D75. Talk between characters (approved 2026-12-31 as one of the ten
  additions, see D73: "I approve all of these."; built by Helper B on the
  branch talk, item 6 of D73). New core verbs ask,
  tell, answer, mumble, cheer, think and wonder; each way of talking
  (ask, tell, answer, shout, cheer, whisper, mumble, sing, cry, laugh,
  growl, think, wonder, chat) has its own bubble shape and a voice
  changed to suit it. A question asked is turned round ("asks the dog
  where the bone is" -> "Where is the bone?") and the one asked answers
  in its own voice: an animal with its noise, a yes or no question with
  "Yes!" and a nod, where or who a thing on the stage is with "Over
  there!" and a point, anything else with "I don't know." and a shrug.
  Asked or told to do something, the listener does it after the words;
  told not to, it stops. Answering yes nods, no shakes the head. Think
  about, dream of and wonder show a thought cloud with the thing drawn
  small inside it and never put it on the stage. Two or more who talk or
  chat face each other and take turns with small "..." bubbles. Growl
  stays a synonym of roar in the core (the Animals pack has it as its
  own noise) but always gets the growl bubble and voice. Synonyms moved:
  tell, ask and answer are no longer say; cheer is no longer shout;
  mumble and mutter are no longer whisper. Tests in tests/talk.test.js.

- D76. Time, order and repetition (approved 2026-12-31 as one of the ten
  additions, see D73; built by Helper C on the branch timing, item 3 of
  D73). Dave, 2026-12-31: "I approve all of these." Counts
  ("three times", "twice", "again and again"), how long ("for five
  seconds", "for a while" 4 s, "for a long time" 8 s), waits ("waits", "a
  moment later", "after a while"), order words (first, then, next,
  finally), "meanwhile" and "at the same time" (start without waiting),
  "suddenly" (cuts the current action short), "after" and "before"
  between clauses (the order the deeds play in, not the order they are
  written), "until" (loops until the other clause has played, 20 seconds
  at most) and "keeps jumping" / "stops jumping". The stage gets a wait
  command and two wrappers, for and until, in the command format of
  docs/03 section 1, so the open layer can produce them too. "twice" now
  means two times, not three. Not read yet: "for N minutes" (only "for a
  minute"). Tests in tests/timing.test.js, sentences in docs/11 section
  12.

- D77. The roadmap comes before any push (2026-12-31). Asked in a dialog
  where the four merges (additions, timing, talk, scenes) should go, Dave
  answered "Do all the roadmap items first": nothing more is pushed until
  the roadmap of D73 is built. He chose items "2 then 7, 4 Standing rules,
  5 and 9" to start now, and for item 10 (the open layer, its model still
  open since D7) "Hold item 10". Assignments: D78 describing clauses
  (Guy's Story Stage 4, branch clauses), D79 standing rules (Helper B 2,
  branch standing), D80 space (Helper A, branch space), D81 movement
  (Helper C 2, branch movement), D82 change and owning (Guy's Story Stage
  4, after D78), D83 kept for item 10.

- D78. Describing clauses (approved 2026-12-31 as one of the ten additions,
  see D73: "I approve all of these."; chosen to start first, "2 then 7", see
  D77; built by Guy's Story Stage 4 on the branch clauses, item 2 of D73). A
  clause after a noun phrase says which one: "The dog that is red jumps."
  "The boy who has a hat waves." "The girl holding the kite runs." "The dog
  with the ball sits." "The cat that the dog chased hides." "The dog that
  barked runs." "The boy who fell cries." With the, a clause picks from the
  stage like "the red one" (D72) and never changes the one it picks; when
  nobody fits, a fitting one comes ("The dog that is red jumps." with only a
  blue dog brings a red dog), but a deed nobody did gets "Which boy? No boy
  did that yet." and nothing plays. With a or an, the clause describes the
  new one as adjectives would ("A dog that is very big comes.", "A boy
  wearing a red hat walks."). "There is a girl who is happy." and "There are
  two dogs." bring them on. Commas around the clause read the same ("The
  dog, which is red, jumps."). An -ing clause with no who ("the girl
  dancing") is read only before the main verb, so "The boy sees the girl
  dancing." stays as it was. The parser now returns the deeds of each
  sentence (who, verb, to whom) and the app keeps the last 20 and hands
  them back (docs/03 section 1); world.alive() also gives each one's face,
  what it holds and who holds it. New words who and which, on the wall with
  the small words; that stays a determiner too. Left out: whose ("The girl
  whose dog is red waves."), which needs owning (item 7, D82). Tests in
  tests/clauses.test.js, sentences in docs/11 section 13.

- D79. Standing rules and conditions (approved 2026-12-31 as one of the
  ten additions, see D73; Dave: "I approve all of these."; then "Do all
  the roadmap items first", and item 4 was chosen to start on
  2026-12-31; built by Helper B on the branch standing). "Whenever the
  dog barks, the cat jumps.", "The cat jumps every time the dog barks.",
  "each time", "any time": a standing rule that plays each time the
  trigger plays, to the end of the story, "Stop." or a new story. "If"
  with a deed waits for the next time and plays once ("If the dog barks,
  the cat runs."). "When" or "if" with a state plays at once if the
  state is already true ("When it is night, the bat flies."), otherwise
  it waits ("When it gets dark, the owl sings.", "When the dog is hungry,
  it eats the apple."). "When" with a deed stays v1 narration in the
  present and the past: "When the dog barks, the cat jumps." plays the
  bark and then the jump at once, because children write their stories in
  the present tense (Guy's Story Stage 3, 2026-12-31, answering Helper
  B's question). "Unless it rains, the boy plays." plays now when it is not
  raining and not at all when it is, with no complaint. Triggers name one
  creature, any of a kind ("a dog"), a D72 group ("anyone"), the weather
  or the time of day; "it" and "they" in the result are the one that set
  it off. A rule cannot set itself off, rules chain at most 3 deep, at
  most 20 live at a time. "when" in a question to a character (D75)
  stays a question word. The command is rule in docs/03 section 1. Not read yet: "unless"
  with a deed checks only what is being done right now; "when the dog
  does not bark" is not a rule. Tests in tests/standing.test.js,
  sentences in docs/11 section 14.

- D80. Where things are: on top of, between, behind, spawning in place and
  stacking (approved 2026-12-31 as one of the ten additions, see D73;
  Dave: "I approve all of these."; then "Do all the roadmap items first";
  built by Helper A on the branch space, item 5 of D73). Place words: on
  top of, under, above and over, between X and Y, in, out of, next to,
  near and far from, in front of, behind, on the left of and on the right
  of, at the top of and at the bottom of, around, across, up and down,
  through; "on the left" and "on the right" with no "of" are the sides of
  the stage; "the roof" is a house's roof. A thing that is new in the
  sentence starts in its spot ("A cat sits on the table.", "There is a
  bird on the roof.", "A ball is between the boy and the girl.") instead
  of walking there. Things stack ("A box is on a box.", "Put the cup on
  the table, then the hat on the cup.") and fall off when what is under
  them is picked up, thrown or kicked; a creature can stand, sit, lie or
  sleep on, in, under or behind a thing; "jumps out of the box" and "jumps
  off the table" land beside it; "puts the ball in the box", "under the
  table" or "next to the tree" set it there. The spawn command gains at,
  and move gains to.side and to.other (docs/03 section 1). D74 places
  still switch the scene ("on the moon", "in the cave"). Core words, not a
  pack. Climbing and riding poses are item 9, not this. Tests in
  tests/space.test.js, sentences in docs/11 section 15.

- D81. Richer movement and doing two things at once (roadmap item 9 of
  D73, built by Helper C on the branch movement). Dave, 2026-12-31: "Do
  all the roadmap items first". "while" and "as" between two deeds of one
  doer play them on one body at once: the legs do one and the voice, the
  arms or a bounce the other ("The dog jumps while it runs.", "The boy
  waves as he walks.", "The girl sings while dancing."); "runs and jumps"
  still plays one after the other. Ten manner words show on the body for
  the whole deed (quickly or fast, slowly, carefully, happily, sadly,
  angrily, sleepily, proudly, quietly, loudly), sleepily is new. Carrying:
  "picks the box up", "puts it down", "drops it" (what the doer holds),
  "carries it home". Riding: a flying mount flies up and lands; "gets
  on", "gets off", "gets down", "jumps off" end or start a ride. Climbing:
  the climbing pose up, "climbs down" comes back down. Simple physics: a
  dropped thing falls faster and faster and bounces twice, a kicked ball
  rolls and slows, and both follow the half-speed places of D74. New
  command fields manner, volume and home, new act verbs get on and get
  off, and same-id parallel items as layers (docs/03 section 1). Not done:
  "says hello quietly" keeps the adverb in the words; "as big as" is not
  read; boats do not need water. Tests in tests/movement.test.js,
  sentences in docs/11 section 16.

- D82. Change, comparing and owning (approved 2026-12-31 as one of the ten
  additions, see D73: "I approve all of these."; "2 then 7", see D77; built
  by Guy's Story Stage 4 on the branch clauses after D78, item 7 of D73).
  Growing and turning into were already there (grows, shrinks, gets bigger,
  gets smaller, turns into, becomes) and stay as they were. New: comparing
  makes it so. "The cat is bigger than the dog." gives the cat a size 1.3
  times the dog's real size (a cat is smaller than a dog to start with);
  smaller, taller and shorter work the same way; "as big as" makes them the
  same size; when it is already so, the size stays. A missing other one
  comes on ("The boy is taller than the giraffe." brings a giraffe). "The
  cat runs faster than the dog." is a race: both run, the cat faster;
  "slower than" and "as fast as" likewise. Owning: whoever holds a thing or
  is given it owns it from then on (world.alive() gives ownedBy). "The
  girl's ball" is the ball, hers if she has one (it used to move the girl);
  "her ball", "his kite" and "their cake" pick the one that person owns or
  holds, and any one when they own none. "The boy whose hat is red waves."
  picks by a worn part or a held thing. Gives, takes, shares, puts on and
  takes off were there and are tested. New words than, as and whose on the
  wall with the small words; faster, slower and larger as other words for
  quickly, slowly and big. Left out: "bone" is not a word yet (it reads as
  "one"), so "The dog takes the bone." needs a new thing and its picture;
  pets are not owned ("the girl's dog" is any dog). Tests in
  tests/change.test.js, sentences in docs/11 section 17.

