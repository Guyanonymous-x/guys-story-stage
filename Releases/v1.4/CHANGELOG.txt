# Changelog

All notable changes to Guy's Story Stage (Guyanonymous' Story Machine). Newest first. Versions
follow major.minor.patch. A released version has a matching folder under
Releases/ (Releases/v1, Releases/v1.1, ...).

## Unreleased

## 1.4.0 - 2026-12-31

Richer language: nine of the ten additions of D73. Picking who does it
(everyone, all the animals), describing clauses (the dog that is red),
time and repetition (three times, a moment later), standing rules
(whenever, if, unless), where things are (on top of, between, behind),
talk between characters (ask, tell, answer), comparing and owning
(bigger than, the girl's ball), places as whole scenes (at the beach)
and richer movement (while, as, carrying, riding). The open layer
(item 10) is held for later.
Live page: https://guyanonymous-x.github.io/guys-story-stage/

- Where things are (D80, 2026-12-31). Place words put things in a spot: on top of,
  under, over, between X and Y, in, out of, next to, in front of, behind, on the left of
  and on the right of, at the top of and at the bottom of, and "the roof". "on the left"
  and "on the right" are the sides of the stage. A thing new in the sentence starts in
  its spot ("A cat sits on the table.", "There is a bird on the roof.", "A ball is
  between the boy and the girl.") instead of walking there. Things stack ("A box is on a
  box.", "Put the cup on the table, then the hat on the cup.", the second part borrowing
  the verb) and fall off with a puff when what is under them is picked up, thrown or
  kicked; a box that runs by itself carries its rider. Creatures stand, sit, lie and
  sleep on, in, under or behind things; "jumps out of the box" and "jumps off the table"
  land beside it; "puts the ball in the box" sets it inside. The spawn command gains at,
  move gains to.side and to.other (docs/03 section 1). D74 scene words still switch the
  scene. Tests in tests/space.test.js; examples in docs/11 section 15.

- Comparing and owning (D82, 2026-12-31). "The cat is bigger than the dog." makes the
  cat bigger than the dog; smaller, taller and shorter than, and "as big as", set the
  size from the other one's real size, and a comparison that is already true changes
  nothing. "The cat runs faster than the dog." is a race; "slower than" and "as fast
  as" too. Whoever holds a thing or is given it owns it: "The girl's ball bounces."
  bounces her ball (it used to move the girl), "The girl kicks her ball." kicks hers.
  "The boy whose hat is red waves." picks the boy in the red hat. New words than, as and
  whose; faster, slower and larger. Grows, turns into, gives, takes, shares, puts on and
  takes off now have tests. Tests in tests/change.test.js; examples in docs/11 section 17.

- Richer movement and two things at once (D81, 2026-12-31). "while" and "as" play two
  deeds of one doer on one body: "The dog jumps while it runs." hops as it runs, "The
  boy waves as he walks." waves while walking, "The girl sings while dancing." sings
  over the dance; deeds that both need the legs take turns. Manner shows for the whole
  deed: quickly, slowly, carefully, happily, sadly, angrily, sleepily (new), proudly,
  quietly and loudly lean, bounce, change the face and some the gait, with dust or a
  short line; loudly makes words big and quietly small. "picks the box up", "puts it
  down", "sets it down", "takes the hat off"; "drops it" drops what the doer holds;
  "carries it home" and "rides home". A flying mount (dragon, rocket) flies up and lands
  with its rider; new act verbs get on and get off ("gets down", "jumps off the horse").
  "The cat climbs down." comes down in the climbing pose. A dropped thing falls faster
  and faster and bounces twice; a kicked ball rolls and slows. New command fields
  manner, volume and home (docs/03 section 1). Tests in tests/movement.test.js; examples
  in docs/11 section 16.

- Standing rules and conditions (D79, 2026-12-31). "Whenever the dog barks,
  the cat jumps.", "The cat jumps every time the dog barks.", "each time"
  and "any time" make a rule that plays each time the trigger plays, until
  "Stop." or a new story. "If" with a deed waits for the next time and
  plays once ("If the dog barks, the cat runs."). "When" or "if" with a
  state plays at once if it is already true ("When it is night, the bat
  flies."), otherwise it waits ("When it gets dark, the owl sings.").
  "Unless it rains, the boy plays." plays now or not at all.
  Triggers can be one creature, any of a kind ("a dog"), a group word
  ("anyone"), the weather or the time of day; "it" and "they" in the result
  are the one that set it off. A rule cannot set itself off, rules chain at
  most 3 deep and at most 20 live at a time. New words whenever, unless,
  every time, each time, any time. New command rule (docs/03 section 1).
  "When the dog barks, the cat jumps." stays as in version 1, present or
  past: the bark and then the jump, at once. Tests in tests/standing.test.js;
  examples in docs/11 section 14.

- Describing clauses (D78, 2026-12-31). "The dog that is red jumps." picks the red dog,
  "The boy who has a hat waves." the boy with the hat, "The girl holding the kite runs."
  the girl holding it, "The dog with the ball sits." the dog holding the ball (no second
  ball), "The cat that the dog chased hides." the cat that was chased, "The dog that
  barked runs." and "The boy who fell cries." the one who did it earlier in the story.
  A clause that fits nobody brings a fitting one on; a deed nobody did asks "Which boy?
  No boy did that yet." With a or an the clause describes the new one: "A dog that is
  very big comes." "There is a girl who is happy." and "There are two dogs." now work
  with no "did not understand" note. Commas around the clause read the same. New words
  who and which on the wall. The parser returns each sentence's deeds and the app keeps
  the last 20; world.alive() gives face, holds and heldBy. Not yet: whose. Tests in
  tests/clauses.test.js; examples in docs/11 section 13. Decision D77: the roadmap comes
  before any push.

- Places as whole scenes (D74, 2026-12-31). A place phrase now sets the whole scene:
  "at the beach", "in the jungle", "in space", "under the sea", "on the farm", "The boy
  goes to the beach.", "At the beach, the boy jumps.", "The story is at the beach."
  Fourteen places (beach, jungle, forest, space, under the sea, castle, farm, city,
  desert, snow and the North Pole, the moon, playground, cave, mountain) with their other
  words; seven new words on the wall under Where. The scene command gains place (docs/03
  section 1); the stage fades to a paper-cutout backdrop and ground for each place
  (src/js/stage/backdrops.js), day and night still on top, and each place has a short
  sting. Under the sea, in space and on the moon things fall at half speed; in space and
  on the moon jumps float high; under the sea swimmers swim with no pond. "The boy walks
  to the castle." and "The boy walks to the house." still put the castle or the house on
  the stage. Tests in tests/scenes.test.js; examples in docs/11 section 11.

- Talk between characters (D75, 2026-12-31). New verbs ask, tell, answer, mumble,
  cheer, think and wonder (with reply, mutter, imagine and ponder, and told and
  thought). Each way of talking has its own bubble and voice: ask a "?" badge and a
  rising voice, tell a "!" badge, shout and cheer a spiky burst (cheer yellow, with
  confetti), whisper and mumble a dotted soft bubble, cry a wobbling pale blue one,
  laugh a bouncing one with "Ha ha!" in front, sing a lilac one, growl a jagged one
  in a low voice. "The boy asks the dog where the bone is." turns the question round
  and the dog answers "Woof?"; people answer "Yes!" with a nod, "Over there!" with a
  point at a thing on the stage, or "I don't know." with a shrug. "asks the girl to
  dance" and "tells the dog to sit" make the listener do it after the words; "tells
  the dog not to bark" stops it. "answers yes" nods, "answers no" shakes the head.
  "thinks about ice cream", "dreams of a pony" and "wonders where the cat is" show a
  thought cloud with the thing drawn small inside it, and nothing new on the stage.
  "The boy and the girl chat." and "They talk." face each other and take turns with
  small "..." bubbles. Fixed on the way: a question word after a talking verb was
  read as a manner word, so "wonders where the cat is" put a cat on the stage.
  Tests in tests/talk.test.js; docs/02 section 2, docs/03 section 1 and docs/11
  section 2 updated, special sentences PDF regenerated.

- Time, order and repetition (D76, 2026-12-31). Counts: "three times", "twice",
  "five times", "once", "again and again", "a few times", "one more time"; each count
  belongs to its own clause ("The boy jumps twice and the girl jumps three times.").
  "twice" now plays two times (it played three). How long: "for three seconds" plays
  the deed over and over, or holds a pose, until the time is up ("sleeps for five
  seconds" then wakes); "for a while" is 4 seconds, "for a long time" 8, "for a minute"
  20. Waits: "The boy waits.", "waits for two seconds", "a moment later", "after a
  while", "later" add a wait command before what comes next. Order: "first ... then
  ... finally", ", next", "soon"; "meanwhile" and "at the same time" start without
  waiting; "suddenly", at the start or between clauses ("and suddenly the cat
  jumps"), cuts what is playing short. "The cat runs after the dog jumps." plays the
  dog first; "Before the sun sets the boy goes home." plays the boy first. "until":
  "The dog runs until the cat comes." loops in the background until the cat's coming
  has played, 20 seconds at most; "Until the cat comes, the dog runs." the same.
  "keeps jumping" goes on in the background until "stops jumping", a new order for
  the same creature, or 20 seconds. New stage commands: wait { id?, seconds }, and
  the wrappers for { id, seconds, blocks } and until { id, blocks, trigger, cap }
  (docs/03 section 1). New adverbs soon, once, meanwhile, forever (46 in all), and
  the time phrases in src/js/data/words.js. Tests: tests/timing.test.js. Special
  sentences section 12.

- Picking who does it (D72, 2026-12-31): words that choose from what is already on the
  stage. Group words sit with the things they stand for on the wall and pick every one
  of their kind on stage: all the animals, the children (kids), the grown-ups (adults),
  the people, the pets, the birds, the bugs, the monsters, the toys, the food (snacks,
  treats), the things (stuff), the vehicles, the plants, the clothes; "every dog" means
  all the dogs; with nothing that fits, three come on as a group, youngest words first.
  Everyone / everybody is every creature on stage (three children come on when the
  stage is empty), everything is every thing, nobody / no one / nothing does nothing
  without a complaint, someone / somebody / anyone is one creature who is not already
  doing it, something / anything is one thing. Everyone else, someone else, the others
  and the rest leave out whoever this sentence and the last sentence named. Both of
  them is two, all of them is everyone. The other dog and the other one are the one not
  just named; another one is one more of whatever came last. The biggest / largest /
  tallest and the smallest / littlest / tiniest go by how big they stand (a horse beats
  a cat); the first, second ... fifth and the last go by when they came on; the red one
  and the big ones go by colour and size; the one with the hat and the boy in the red
  hat go by what they wear. Hug each other / one another makes each one do it to the
  other. New noun flags child and toy (core and Friends pack), entity order and worn
  parts in world.alive(), the app passes who the last sentence was about. Tests in
  tests/selection.test.js (27); docs/02 Small words and Amount, docs/03 section 3,
  docs/11 section 10, PDF regenerated.

- Roadmap (D73, 2026-12-31): the ten additions Dave approved for understanding more
  complex sentences, listed in docs/04 "Phase 7. Richer language", with the helper
  sessions working items 8 (scenes), 6 (talk) and 3 (timing) on their own branches.

## 1.3.0 - 2026-12-31

Three new word packs (Adventure and survival, Building and game worlds,
Friends, family and school), the surprises that come from mixing them with
the core and the earlier packs, water to swim in, and day, night, sunset
and sunrise written into the story. The word list PDF now covers the pack
words too.
Live page: https://guyanonymous-x.github.io/guys-story-stage/

- Tidy-up before v1.3.0 (2026-12-31). The word list PDF (tools/make_word_list_pdf.py)
  now carries the word packs: after the core pages, one section per pack, titled with
  the pack's title, its words by grade and group, with a line saying the pack can be
  turned off in Settings; the pack files are read from src/index.html so later packs
  are picked up without a change to the tool. README names the five packs and says
  what a pack is. Wiring of packs 3 to 5 checked: script order in index.html and
  tests/run.js, every pack word on the word wall with an area on the posters, the
  settings dialog's pack titles. Pack 16, School days, planned (D70): docs/04 and
  docs/09 "Packs still to build".

- When the packs meet (D69, 2026-12-31): the surprise interactions for packs 3, 4 and 5
  with the core, packs 1 and 2 and each other, the first run of the D68 rule. Always on:
  the vampire and the sun (cape over his head and "The sun, it hurts!" in daylight, fine
  under a tree, indoors, in the rain or after sunset, "Ahh, much better." when the sun
  sets, a yawn in the daytime shade), the magic mirror that sees nobody, garlic ("Not
  garlic!"), the coffin he sleeps in (CREAK, Zzz, "Good evening." on waking, night or an
  opened lid, hanging upside down from a tree like a bat when there is none, "Excuse me,
  that is mine." when someone else takes it), and every swimming creature of every pack
  using the pond or wishing for one. Behind Surprises: the creeper and the cat or dog, the
  puppy on the slime, the campfire and the creeper, the slime in the pond, the golem and
  the bully, the golem in quicksand, the wizard's dancing blocks, the unicorn in the mine,
  the principal pausing the game world, the skeleton off the minecart, the compass by the
  portal, the zombie at school, the explorer's field notes, the castaway and the
  gingerbread house, the kraken in the captain's hat, the mermaid and the map, the ice
  dragon and the volcano, the genie granting wishes, the teacher and the noob's hole, the
  mirror and the twins, the substitute teacher and the dragon, the campfire toasting held
  food, the hugged monster, the bully and the lion, and the goat and the mystery meat.
  New Fantasy pack words coffin (casket) and garlic with sprites; new stings creak and
  poof. Tests in tests/crosspack.test.js; listed in docs/11 section 9, PDF regenerated.

- Rule: every new word pack gets its surprise interactions (its words combined with the
  core words and every earlier pack's words) built, tested and listed in docs/11 before
  it is published (D68, 2026-12-31). CLAUDE.md Vocabulary, RELEASE_RULES.md R8.

- Word pack 5, Friends, family and school (D67, 2026-12-31). 78 nouns, 35 verbs and 46
  synonyms on top of the core: best friend, new kid, classmate, teammate, team captain,
  pen pal, bully, toddler, team, class, family, twin, twins, big sister, little brother,
  cousin, aunt, uncle, neighbour, babysitter, coach, principal, librarian, bus driver,
  lunch lady, crossing guard, janitor, substitute teacher, stick insect; lunchbox, lunch,
  juice box, pencil case, crayons, glue, scissors, ruler, notebook, homework, report
  card, gold star, friendship bracelet, invitation, card, board game, dice, jump rope,
  chalk, school bus, desk, whiteboard, blackboard, locker, globe, bookshelf, photo, note,
  secret, team flag, medal, mystery meat; classroom, gym, library, cafeteria, hallway,
  office, bus stop, bedroom, living room, kitchen, treehouse, front porch,
  neighbourhood, clubhouse, bake sale, sleepover, birthday party; make friends, team
  up, work together, take turns, be kind, say sorry, make up, cheer up, cheer for,
  include, invite, tell a secret, keep a secret, promise, keep a promise, break a
  promise, argue, leave out, feel left out, vote, agree, line up, raise a hand, ring the
  bell, ride the bus, pass a note, do homework, get a gold star, play fair, cheat, clap,
  yay, hooray, boo, shh. New sprites for every thing and place in draw_packs.js (a
  yellow school bus with a stop sign, boards, lockers, a spinning globe, steaming
  mystery meat, classrooms, a gym, a library, a treehouse, a birthday party with
  balloons and bunting), a bell sting, a zipped mouth, and a sad cloud, a gold star
  and a cracked heart drawn over the head in the renderer. What happens: two who make
  friends, team up or work together become buddies (hearts, "Friends!") and the buddy
  walks a step behind when the friend walks; arguing ("Did not!", "Did too!"), teasing
  and leaving out make the other sad under a grey cloud and part the buddies; a hug,
  kindness, cheering up, including, saying sorry or making up ("Friends again!") clears
  it; feeling left out walks to the edge and sits down ("Nobody picked me."); taking
  turns passes the held thing back and forth; a secret is told with psst and kept with
  zipped lips; promises are made with "I promise.", kept with a chime and broken with a
  cracked heart; a vote puts every hand up ("The class voted yes!"); lining up puts
  everyone in a row shortest first; the bell rings RING RING and everyone walks to the
  classroom or school; riding the bus brings a school bus if there is none, drives off
  and back ("We're here!"); a passed note sails to the reader and a teacher, substitute
  or principal nearby says "I saw that."; homework is done sitting down ("2 + 2 is 4!");
  a gold star DINGs over the head; cheating gets a BOO from the others and "Sorry. I'll
  play fair."; clap, yay, hooray (confetti), boo and shh say their own word, also when
  typed as "The boy shouts hooray."; a card given is thanked for. The humour: the
  principal only says "Ahem.", the substitute teacher gets every name wrong and the
  dog is "Dave" ("I'm not Dave!"), the lunch lady arrives with mystery meat nobody will
  eat ("Ew. No thanks."), the twins come as a pair and finish each other's sentences,
  the class pet stick insect cannot be seen until someone finds it, the toddler grabs
  the nearest thing with "MINE!", a team, a class and a family arrive as a group, and
  the bully starts grumpy and turns kind when hugged or treated kindly. A sentence with
  two subjects ("The boy and the girl take turns.") plays the effect once between them.
  Desk, library, classroom, note, coach and toddler are words of their own while the
  pack is on and synonyms again when it is off. tests/friends.test.js.
- Word pack 4, Building and game worlds (D66, 2026-12-31). 75 nouns, 34 verbs and 46
  synonyms on top of the core, generic game words only (no trademark or named
  character): player, gamer, builder, miner, villager, trader, avatar, noob, pro, boss,
  final boss, game master, coder; creeper, slime, golem, iron golem, snow golem, blaze,
  spider jockey, mob, monster in a box; block, dirt block, stone block, wood block,
  glass block, gold block, ore, diamond, iron, coal, torch, crafting table, furnace,
  anvil, storage chest, sign, lever, pressure plate, redstone, minecart, rail, elytra
  wings, axe, arrow, tnt, firework, potato, pumpkin, power-up, extra life, heart, high
  score, controller, console, computer, headset, cheat code, glitch; mine, mineshaft,
  village, house of blocks, pixel castle, fire world, void, snowy biome, spawn point,
  checkpoint, level, game world, arena, maze, server; mine, craft, place, stack, punch,
  smelt, trade, respawn, teleport, level up, power up, win, lose, game over, glitch out,
  lag, log in, log out, press start, pause, save the game, load the game, get sucked
  into the game, beat the boss, light the tnt, ride the minecart, open the portal, craft
  a sword, place a block, break a block, type, boom, ding. New sprites for all of them
  in draw_packs.js (cubes with a top face, a creeper, a slime, a blaze, a furnace that
  burns, TNT with a fuse, a minecart on rails, a pixel heart), hiss, boom, ding and blip
  stings, pixel particles, a pixel outline and a crown overlay in the renderer. What
  happens: blocks placed or stacked on blocks grow into a tower; a punched, broken or
  mined block pops into pixels; a creeper that reaches a person hisses SSSS, flashes and
  goes BOOM, flinging nearby things and popping blocks, nobody dies, and it says "Sorry.";
  TNT lit by a torch, a campfire or "light the TNT" burns a fuse and explodes the same
  way; "The player respawns." brings a vanished thing back at the spawn point with DING;
  teleport (and the Fantasy pack's teleport) is a flash and WHOOSH to a named place or a
  random spot; level up and power up glow and grow a little with LEVEL UP; "Game over."
  freezes everyone for two seconds, then they shrug and carry on; glitch out flickers,
  jumps about and shows the name backwards; a slime punched or jumped on splits in two;
  a golem follows the nearest person and shoves monsters away; mining ore drops a
  diamond; the furnace smelts ore into glowing iron; "The boy got sucked into the game."
  turns him to pixels; a controller in hand means sitting down to play with BLIP BLIP;
  the cheat code crowns everyone for a moment; the villager only says "Hmm."; the noob
  falls into the hole it digs. A word that is both a thing and a doing word (mine) is
  listed once in the word checklist. tests/building.test.js.
- Word pack 3, Adventure and survival (D65, 2026-12-31). 70 nouns, 30 verbs and 48
  synonyms on top of the core: explorer, adventurer, pirate captain, castaway, treasure
  hunter, ranger, sailor, camper, hiker, scout, archaeologist, mountaineer, diver;
  piranha, anaconda, cobra, leech, tarantula, wild boar; treasure chest, compass,
  lantern, canoe, raft, spyglass, binoculars, machete, first aid kit, water bottle,
  sleeping bag, campfire, fishing rod, net, pickaxe, trail mix, coconut, message in a
  bottle, journal, lock, gem, ruby, emerald, pearl, flare, life jacket, explorer hat;
  jungle, rainforest, swamp, desert, waterfall, cliff, canyon, glacier, iceberg,
  shipwreck, campsite, lighthouse, ruins, temple, pyramid, rope bridge, quicksand,
  oasis, flood, blizzard, sandstorm; explore, hike, search for, find, escape, survive,
  row, sail, send an SOS, erupt, get lost, light a fire, put out the fire, set up camp,
  read the map, bury and more. New sprites for all of them in draw_packs.js, a rumble
  and a glitter sting, lava and coin particles. What happens: "The pirate captain opens
  the treasure chest." glitters and spills gold (one chest in five holds socks); whoever
  stands still in quicksand sinks until pulled out; "The volcano erupts." rumbles,
  shakes and fountains lava; "The castaway opens the message in a bottle." reads it out;
  the compass needle points at the nearest treasure; the campfire glows at night and
  rain, a storm or a bucket of water puts it out; "The castaway escapes." with no raft
  wishes "I wish there was a raft to escape on.", with one climbs aboard; "The sailor
  sends an SOS." puts S O S over his head; the lighthouse beam sweeps at night; a parrot
  with a pirate captain on the stage says PIECES OF EIGHT; trail mix is food for any
  creature; "The hiker gets lost." spins and asks "Which way?". Packs now come off in
  reverse load order, so a word a later pack took over (treasure chest) goes back to
  the earlier pack cleanly. tests/adventure.test.js; SM_TEST_FULL=1 prints whole
  failure messages in tests/run.js.

- Day, night, sunset and sunrise written into the story (D64, 2026-12-31). "It is
  nighttime.", "The sun set.", "The sun went down.", "The sun rose.", "It is morning.",
  "It is daytime.", "The girl watched the sunset." and "There is a sunrise." change
  the sky, which fades between day, sunset, night and sunrise over about 2.5 seconds;
  the sun sinks at sunset, hides behind the hills at night and climbs back at sunrise,
  the moon rises at night, stars show at night and faintly at dusk and dawn. New sky
  words day, sunset, sunrise (drawn as the sun), scene verbs set, rise, get light, and
  the time words morning, evening, dusk, dawn, daytime, noon, midnight and more. "Set"
  and "rise" keep their everyday meaning for anything but the sky ("The boy set the cup
  down.", "The balloon rose."). The sun or moon going up or down is a sky change, not a
  move; "The boy goes down the slide." still moves. Doing forms in the irregular verb
  table ("is running", "is sitting", "is setting") now parse as doing forms.
  tests/sky.test.js.

- Water to swim in (D63). "pool" (swimming pool, wading pool) is a new core water word
  with its own drawing. A swimmer with no pond, lake, river, sea, pool or puddle on the
  stage looks each way and says "I wish there was a pond to swim in."; the child then
  names the water ("The boy swims in the pond.", "There is a pond.") and swims in it.
  The dry-land flail surprise now happens only when a dry place is named ("swims in
  the sandbox"). tests/water.test.js.

## 1.2.1 - 2026-12-31

A patch: swear words are never read aloud. A child who types one hears
"bleep" in its place; the typed text on screen stays as it is.
Live page: https://guyanonymous-x.github.io/guys-story-stage/

- Swear words are never read aloud (D61). A child who types one hears "bleep" in its
  place, from the narrator, from a character's bubble or from a word click; the typed text
  on screen is left as it is. Whole words with their usual endings are caught (shit,
  fucking, bitches, asshole), and words that only hold one inside (grass, class, hello,
  assess, Dickens) are read as they are. One list in src/js/ui/speech.js; a test checks
  that no word the stage understands is on it. tests/speech.test.js.

## 1.2.0 - 2026-12-31

Chaining with "and", the Surprises (eating again and again, idle habits,
keep-doing-it rewards, towers, twists on what kids try first, very strange
combinations), animals that speak in their own sounds, a Print button for
the stage and story, a Words in play checklist that saves, loads and
prints, and a PDF of every special sentence.
Live page: https://guyanonymous-x.github.io/guys-story-stage/

- 2026-12-30: Special sentences PDF (D59). docs/11_special_sentences.md
  lists every combination the stage answers with something out of the
  ordinary, one example sentence each: and-joining shapes, speaking lines
  and voices, the long-standing special verbs, the twists on what kids
  try first, idle habits, keep-doing-it rewards, towers, and the very
  strange combinations, with which ones sit behind the Surprises switch.
  tools/make_special_sentences_pdf.py renders it as
  docs/11_special_sentences.pdf (four letter pages, no library), the way
  the word list PDF is made. (Dave: "create a pdf file containing all the
  special combinations and sentences that can be used, or an example of
  each, that brings a unique response or accomplishes something weird or
  outside the common.")
- 2026-12-30: Print the words in play (D58). The Words in play checklist
  gets a "Print these words" button: the same choice as the word wall's
  Print (two letter sheets or one tabloid sheet) and the same posters, so
  the sheets hold exactly the words that are on, core and packs, in the
  grade band chosen in Settings. The poster's title line now says which
  word packs are on and how many words are turned off in Words in play,
  when either is so. Tests in tests/words.test.js. (Dave: "create a way to
  print the list of words currently active (organized in the poster format
  established)")
- 2026-12-30: Voices suit the speaker (D55). When an animal says something,
  the speech bubble keeps the child's words but the voice says the animal's
  own sound, repeated about once per word ("I love you so much" from the dog
  is heard as "Woof woof woof woof woof woof."; a cat meows, a cow moos, a
  rooster crows twice at most, a mouse squeaks a question as a question).
  Every animal has a sound, from a list of about seventy in voices.js or the
  sound its noun carries; dragons, monsters and people keep their words, and
  a silent creature like the starfish keeps its words too. A new switch in
  the Voice settings, "Animals speak in their own sounds", on by default,
  turns this off. Every kind of character also has a manner: scary (monster,
  dragon, troll, giant, wolf, shark, witch, ogre, vampire, ...), scared
  (mouse, rabbit, chicken, sheep, deer, fish, ...), loud (pirate, clown,
  rooster, elephant, king, dog, ...), quiet (fairy, snail, owl, ghost,
  grandma, wizard, cat, snake, ...), cute (baby, puppy, kitten, bunny, duck,
  bee, unicorn, princess, ...) or whiny (pig, goat, imp, camel); unlisted
  monsters are scary, big things loud, little things cute, the rest plain.
  The manner sets how loud the voice is (quiet creatures at under half
  volume, scared ones at six tenths, scary and loud ones at full) and shapes
  the spoken words: a scary creature growls its sound first ("Roar! I will
  eat you."), a scared one stutters its first word ("D-did you see that?"),
  a loud one ends with a shout, a whiny one stretches its last word ("I want
  the aaapple"). Pitch and speed per kind are unchanged. Tests in
  tests/speech.test.js. (Dave: "for the animals saying human words, have the
  actual words spoken aloud be replaced with the sounds the animal makes
  (e.g, ruff ruff, woof woof, meow meow, and whatever other sounds you come
  up with that go with each creature." and "for each voice you give
  characters, consider how that type of character might actually sound....
  are some scary, some scared, some loud, some quiet, some cute, some
  whiny.")
- 2026-12-30: Surprises, very strange combinations (behind the Surprises
  switch): a thing that is told to act wakes up, gets a face and says so
  ("Whee!" for a jumping rock, "Here I go!" for a walking tree, "Zzz..."
  for a sleeping house); a thing that is talked to wakes up and answers
  ("Did you just talk to me?", "I am a rock. I do not talk much."); a
  meal far too big (a house, a tree, a car, anything wider than the
  eater) is swallowed, the eater swells and wobbles, then BURPs it back
  out beside itself with a new burp sound and an "Excuse me."; eating the
  sun makes the stage night until it comes back; drinking something hard
  (a rock, a chair) goes "Clunk." and the thing is put down; a tiny
  lifter (the ant and the house) strains with "Hnnngh!" and then lifts
  it, proud; sitting on a tiny creature makes it scoot aside with a
  "Squeak!" and the sitter lands on the ground with an "Oof."; a creature
  that eats itself says "Ow!"; a creature that cannot fly floats up like
  a balloon with a "Wheee!", drifts, and comes gently down with a
  "Phew."; swimming on dry land is a flail, "Splash?" and "Where is the
  water?"; an animal or the baby at the wheel beeps "BEEP BEEP!" and the
  car zigzags; a planted creature pops back out of the ground with a
  "Pfft." Tests in tests/strange.test.js; the baseline tests in
  tests/everything.test.js now run with Surprises off, since they
  document the plain rules. (Dave's pick: "and for very strange
  combinations, see what you can come up with for what happens.")
- 2026-12-30: Surprises, things kids try first (group 2 of the candidate
  list, all 16, behind the Surprises switch): the dog that jumps on the
  bed bounces three times and gets a pillow on its head; the cat that
  climbs the tree looks down, says "Meow?" and slides back down the
  trunk; a ball thrown to a dog comes back and is dropped at the
  thrower's feet with "Again!"; a horse (any four-legged mount) rears
  with its sound before it goes and kicks up dust as it runs; the dragon
  gets three fiery hiccups after a meal; the robot dances like a robot,
  snapping from side to side with sparks, then spins right round; a
  person who hugs the frog turns it into a prince, who bows and says
  thank you; anything too tall to hide under a thing squeezes itself
  small to fit and grows back when it comes out; a hug for someone sad
  is a slow rock that lifts the face by steps, with one heart; a chased
  creature that reaches the edge stops, the chaser skids past, and the
  chase runs the other way ("My turn!"); the ladder a climber reaches the
  top of wobbles, tips slowly over and sets the climber down with "Oof!";
  a painted animal shakes and the painter's shirt gets the paint ("Hey!");
  a four-legged digger goes right down into its hole and comes up wearing
  a hat it found; a ball thrown or kicked into water splashes in and a
  frog comes up holding it over its head; fire breathed on someone makes
  them hot (red glow, steam, "Hot! Hot! Hot!"), run about and dive into
  the nearest water, or cool where they stand; a big beast (bear, horse,
  dragon) sitting on a chair cracks it over ("CRACK!" then "Oops.") and
  ends up sitting on the floor. A near miss with a thrown thing gets a
  "Bonk." Tests in tests/twists.test.js. (Dave's pick: "Kids try first
  (group 2)".)
- 2026-12-30: Words in play: Settings gets a "Words in play..." button
  that opens a checklist of every word the stage understands right now,
  the core words by wall group (Things, Doing, Looks, Feelings, How,
  Where, Small, and More for the words not on the wall), then each word
  pack that is on, with a tick box per word, All on / All off, All / None
  per group and a find box. A word ticked off is not understood in any
  form (runs, ran and its synonyms all follow "run"), is not corrected to
  a neighbour, leaves the word wall, and the hint says "The word 'ran' is
  turned off in Settings" instead of calling it unknown. Strict mode
  follows the list. The choices stay in the browser with the other
  settings, and Save to file writes them (with the packs that are off)
  to a .json file whose name the teacher types; Load from file reads one
  back, so a class can start with ten words or a chosen set. New page
  piece src/js/ui/words.js, lexicon setOff/isOff/offWords, parser
  turnedOff, wall and settings hooks, styles in ui.css, tests in
  tests/words.test.js (D57). (Dave: "And a way for users in settings to
  view an organized checklist of every word currently active (base, and
  the packs) and turn word functionality off and on and save their
  choices (in a file with choosable filename) that can be reloaded.")

- 2026-12-30: Print button in the header: one sheet with the stage
  picture as it is at that moment, the story under it in big letters
  (smaller in steps as the story gets longer) and a line for the child's
  name; a story with no lines yet prints the picture with a note. New
  page piece src/js/ui/printer.js, styles in ui.css, tests in
  tests/ui.test.js (D56). (Dave: "we also need a way for kids to print
  their story and the scene on the stage.")

- 2026-12-30: Surprises, part three: keep-doing-it rewards (docs/10 group
  15, D53) and towers (D54). The same shape as eating: a character that
  does the same thing in sentence after sentence builds toward a pay-off
  at the tenth, then the streak ends (world.again(e, key) counts once per
  sentence and restarts when a sentence breaks the run). Jumping: higher
  each time; the tenth goes off the top, "Wheee!", and the jumper floats
  down under a striped parachute to land with a puff, a thud and two
  little bounces. Growing: the tenth stomp shakes the whole stage, every
  grounded thing bounces with a surprised face, and the giant shrinks back
  with an "Oops." Shrinking: the tenth makes a crumb; an ant walks in from
  the nearer edge, carries it to the edge, and it pops back to size there,
  waving and saying "Thank you!" Shouting: bigger letters each time; the
  tenth is a blast that blows hats off everyone and leaves the shouter
  hoarse, so the next bubble is a whisper. Spinning: faster each time; the
  tenth drills the spinner into the ground to the waist, and it climbs out
  with a puff. Running: a rut darkens where the runner goes back and
  forth; the tenth trips it into a roll, "Whoa!", and a fall. Hugging the
  same one: faces go from surprised to silly; the tenth floats both up on
  hearts and down together. Throwing the same ball: farther each time; the
  tenth sails off the top and comes back with a satellite dish on it,
  "Huh?" Sleeping: longer "zzz" thought bubbles; the tenth floats the
  sleeper up in its dream bubble until it pops, "Huh?!", bump. Saying the
  same word: from the second time its letters drop out of the bubble and
  pile up on the ground in rows of four; the tenth and the pile topples
  onto the speaker. Towers: a thing held by a holder that is itself held
  rises with its holder (held chains lift together); when a pick-up makes
  a stack nine or more high, the whole stack sways, everyone fights for
  balance, it topples in a big dust cloud with a thud, and they all get up,
  brush off and say "Ouch!", "Are you okay?", "Let's not do that again."
  Tall stacks already shrank the picture to keep every figure in the
  window; things sent off the top on purpose (parachute, satellite) are
  left out of that. New sting blast; speech bubbles take a numeric size;
  the renderer draws ruts, letter piles, the parachute, the dish and the
  drilled-in spinner. Fifteen tests in tests/keep_doing.test.js. (Dave:
  "If users continually have different things pick up other things (or
  people) the stack keeps growing. ... if they have something held by
  something or someone, and another creature/object/character picks that
  something and it's 9 things up, allow it, and then have them start
  swaying and all trying to maintain balance till they all fall in a huge
  pile of dust, and then get up and brush themselves and each other off
  and say ouch, are you ok, lets not do that again, etc.")

- 2026-12-30: Surprises, part two: idle habits (docs/10 group 14, D53).
  When the stage has nothing to play for a couple of seconds, creatures
  left alone get up to things of their own, each a few seconds long and
  dropped the moment the next sentence arrives: the dog (and the cat, fox
  and anything else with a tail) chases its tail round and round, then
  stands dizzy with stars; a sleeper dreams in a thought bubble ("zzz ...
  a bone ...", by kind, or of whoever last hugged it) and a sleeping
  four-legs kicks and scratches with a back leg; the sleeping cat opens one
  eye a crack and its pupil follows anyone who moves past, closing again
  when they stop; the cat washes its face with a paw; a fly bothers the
  horse (cow, zebra, donkey) until its tail swishes and a hoof stamps it
  away; a fly drifts past the frog and its tongue shoots out, gulp; the
  bird preens and a feather drifts down; the monster peeks about and asks
  "Boo?"; the sleeping dragon snores smoke rings. Habits never count as
  story work (replay, export and the busy check ignore them) and only
  play with the Surprises switch on. New poses tailChase, wash, preen;
  new particles fly, ring, feather; new sounds snore and gulp. Eleven
  tests in tests/habits.test.js. (Dave: "think of other funny things to
  add.  the dog chases its tail.    when the dog is sleeping, have it
  dream and scratch itself.", "when sleeping have the cat open one eye
  and have it follow anyone who moves past it.")

- 2026-12-30: Decisions D54 and D55 logged for the next jobs: towers of
  things holding things (the stage picture shrinks when a stack would
  carry a figure out of the window; nine high, the pile sways, topples
  in a dust cloud and everyone gets up, brushes off and talks about it),
  and voices (animals speak their own sounds aloud in place of the
  human words; each kind of character sounds like itself). Not built
  yet.

- 2026-12-30: Surprises, part one: eating again and again. A character that
  eats something in sentence after sentence gets wider each time ("The dog
  eats the cake." typed twice in a row, then again and again); the tenth
  meal in a row sends it off round the stage like a balloon let go without
  being tied, shrinking back to normal as it goes, with a sputtering
  raspberry sound, to land where it stood. Any other sentence in between
  starts the count again; two things eaten in one sentence count once.
  Eating now makes a quick "nom nom nom" instead of the crunch. New
  settings switch "Surprises: special results for doing the same thing
  again and again", on by default, for this and the special results to
  come. Decisions D51 and D52, five tests in tests/surprises.test.js,
  rule in docs/03 section 5. (Dave: "If a character eats something twice
  in a row ... have it get wider (fatter), and if it does it again and
  again let it keep growing. if it eats something 10x in a row, then have
  it launch and blow around the screen and shrink back to normal size
  (with a suitable sound) landing again wher eit started as though it
  were a balloon letting all the air out becuase someone let it go without
  tying it.", "for the eating sound, can it be a quick 'nom nom nom'".)

- 2026-12-30: Decision D53: Dave picked the surprises to build first from
  docs/10: idle habits (group 14), keep-doing-it rewards (group 15), the
  twists on what kids try first (group 2), and results for very strange
  combinations ("see what you can come up with for what happens").

- 2026-12-30: docs/10_fun_interactions_candidates.md: a list of about a
  hundred candidate special results (funny, poignant, amazing) for Dave to
  choose from, nothing built yet: things kids will try first, biting and
  eating the wrong thing, magic on the wrong target, weather, animals and
  objects, size mismatches, monsters, vehicles, water and fire, sounds,
  poignant and amazing moments, idle habits animals do on their own, and
  the keep-doing-it rewards. (Dave: "Set a helper to identify combinations
  that could produce fun interactions beyond the normal.", "Consier ones
  that could be made funny or poignant or just amazing.", "surprises like
  these are rewards for these young wordsmiths.", "the dog chases its
  tail. when the dog is sleeping, have it dream and scratch itself.", "when
  sleeping have the cat open one eye and have it follow anyone who moves
  past it.")

- 2026-12-30: Chaining with "and" and commas. "The boy ate the apple and
  orange." eats both at once; "the apple, the orange and the banana" and
  "the boy, the girl and the dog" are lists; "throws the ball at the girl
  and the dog" and "says hello to the girl and the dog" happen once to
  each; "walks to the tree and the house" goes to one place after the
  other; "and then" works as one joiner. Two sentences joined with "and"
  where the second answers the first ("The girl chased the boy and the boy
  ran away.") now play at the same time instead of one after the other;
  unrelated pairs still take turns. "it" no longer points at the one doing
  the deed ("the dog catches it" is the ball). Decision D50, thirteen new
  parser tests, grammar note in docs/03 section 3. (Dave: "And add
  functionality to chaing two sentences together or objects together with
  and.", "The girl chased the boy and the boy ran away. it would do both at
  the same time.", "basically expanding the grammar and combinations that
  are understood.")

- 2026-12-31: Decision D49 logged in docs/05: character voices follow the
  "Read the story aloud" switch; word click and long press read regardless.

## 1.1.0 - 2026-12-31

Words read aloud on a click, a Voice section in the settings, speech
practice in each character's own voice, the first two word packs (Animals
and creatures, Fantasy and magic) and the feelings fix. Live page:
https://guyanonymous-x.github.io/guys-story-stage/

- 2026-12-30: Word reading. In a finished line, clicking a word reads it
  aloud; in the sentence being typed, pressing a word for one second
  before letting go reads it (a plain click still places the caret).
  Mouse and touch. Names are read as the voice best can. Works whether
  or not "Read the story aloud" is on, since a child asks for one word
  on purpose. (Dave: "For completed sentences, clicking on a word reads
  the word aloud. For a sentence in progress, click on the word for 1
  second before releasing and it's read aloud.", "to the best of its
  ability. like children's names.")
- 2026-12-30: A Voice section in the settings dialog, shown where the
  device can speak: who reads (a picker of the voices installed on this
  device, which is also how the gender changes), pitch low / normal /
  high and speed slow / normal / fast. Saved with the other settings;
  changing one says hello in the new voice. A device with no voices
  says so and reads with the browser's default. (Dave: "Can the voice
  be changed by users? pitch increased, gender changed?", "pitch
  decreased.", "just a few choices.", "As well as speed.", "What if
  it's not opened on a windows computer?")
- 2026-12-30: Speech practice. When a character says something ("The
  girl says to the boy, "That was not nice.""), the narrator reads the
  line up to the quote and the quoted words are read in the speaker's
  own voice as the speech bubble appears, while the two face each
  other. Character voices follow "Read the story aloud" so parents and
  teachers keep one switch for sound. (Dave: "have it read outloud in a
  different voice than the narators.")
- 2026-12-30: Default character voices in the new src/js/ui/voices.js.
  Every kind gets a pitch and speed offset from the narrator (a table
  for about sixty kinds, a grid rule for the rest, pack creatures
  included) so no two kinds sound the same and none sounds like the
  narrator, and a voice from the installed ones that matches the kind's
  gender where the voice names tell and is never the narrator's own
  when there is another. One installed voice still gives every kind
  its own pitch and speed. Documented in docs/08 under voices.js.
  tests/speech.test.js. (Dave: "figure out default voices for the
  characters with each different.")
- 2026-12-30: Fixes found on the way: a comma before the quote ("The
  girl says to the boy, "That was not nice."") lost the quote; a full
  stop inside a quote sent the sentence before the closing quote was
  typed and split a pasted line in two; a line ending with a closing
  quote got a second full stop. Sentences now end only outside a quote
  (SM.parser.splitSentences).

- 2026-12-30: The first two word packs, Animals and creatures (96 nouns,
  61 verbs) and Fantasy and magic (78 nouns, 35 verbs), in
  src/js/data/packs/, loaded on top of the core by the new pack loader
  in lexicon.js (SM.lexicon.packs). A pack never changes a core word; it
  can add synonyms to core words and can take over a word the core only
  knew as a synonym (puppy, kitten, bunny). Packs are on by default and
  are turned off per pack under "Word packs" in the settings dialog; the
  word wall follows. Pack creatures draw through the core rigs with
  size and feature changes (draw_animals.js, rigs_animals.js) or through
  new sprites in draw_packs.js (kraken, phoenix, sphinx, griffin and the
  rest); mermaids and mermen draw a tail instead of legs. Spell verbs
  (cast a spell, enchant, bewitch) glow and sparkle instead of zapping
  the target away; hex, curse and zap still zot. docs/09 lists every
  word. tests/packs.test.js. (Dave: "ok, create 1 and 2 and integrate
  them into the app.")
- 2026-12-30: Fixed "the girl gets mad at the boy." picking the boy up
  and "the boy makes the girl sad." building something. gets, becomes,
  turns, grows and looks followed by a feeling, size or colour word are
  now a change ("gets mad", "becomes sad", "gets very big", "turns red"),
  "makes <someone> <feeling>" changes that person's face, and a feeling
  aimed at someone ("is angry at the girl") turns the two to face each
  other with a new feel effect (a cry with tears for sad, a Grr! for
  angry, a shiver for scared, a wave for happy) instead of a walk over.
  "gets the rock" still picks it up and "makes a cake" still builds.
  (Dave: "why would she pick him up?", "same with things like the boy
  makes the girl sad.")
- 2026-12-30: Fixed printing the word bank. The print came out as one
  blank page (and the print preview was empty) because the rules that
  show the poster sheets and hide the rest of the page while printing
  were lost when the posters were restyled. A test now checks they are
  there. (Dave: "printing doesn't work. no preview, and a single white
  page comes out of the printer.")
- 2026-12-30: The word posters as PDFs to download: All, K-2 and 3-5,
  each on Letter and Tabloid, in Releases/v1, inside the zip under
  posters/, and attached to the release. tools/make_word_posters.js
  makes them with a headless Chrome through the app's own Print path.
  (Dave: "Include the PDFs as well for users to download.")

## 1.0.0 - 2026-12-30

The first release: the full version 1 of docs/04 phases 2-4. Live page:
https://guyanonymous-x.github.io/guys-story-stage/

### Added
- 2026-12-30: Version 1 build.
  - The app is now Guy's Story Stage (D29).
  - Full vocabulary: 274 nouns, 145 verbs, and the sizes, feelings,
    shades, patterns, states, amounts, adverbs, prepositions, pronouns
    and 977 synonyms of docs/02, in src/js/data/.
  - Full grammar in the parser: names (D34), I/me/we/you/they, plurals
    and "all the dogs", "no dogs", negation, adjectives after the object
    ("paints the fence red"), "with a kite" (held) and "with the girl"
    (together), part phrases with and ("a blue shirt and green shorts"),
    "is wearing", "is dancing", quotes and plain speech ("says I like
    cake"), then/and/while/when/if/because/before, "Dog, run!",
    imperatives, "Again.", turn into, scene sentences (It rains), strict
    word-wall mode, spoken words never count as unknown.
  - New engine: every verb has a behaviour (gaits with their own poses
    and speeds, fly for things with wings, swim in water or get wet,
    climb onto, ride, follow, chase and run away, tag, race, give, take,
    throw and catch, push, pull, open, close, dig, plant, water, build,
    break, fix, paint, wash, cut, cook, eat, drink, bite, lick, faces,
    say/shout/whisper/sing/talk/call, animal sounds, hug, wave, point,
    tickle, scare, help, play, share, high five, fist bump, shake hands,
    greet, thank, meet, visit, tease, copy, lead, feed, read, show, grow,
    shrink, appear, disappear, turn into, change, melt, freeze, glow,
    explode as confetti with nothing lost, zot, boing, wiggle), weather
    and night, wind that blows hats off, "when" rules, "again",
    cartoon-gulp setting, fights only with pillows, hurt verbs met with
    OUCH lines or the stop hand.
  - Five rig families drawn: bipeds, four-legged animals (30 species),
    birds, swimmers, crawlers, octopus and spider; 163 sprites with
    states (open, broken, lit, cut); weather, night, glow, speech bubble
    sizes and thought bubbles; more particle kinds.
  - The page: modes (Write your own, Take turns, Watch a story), word
    wall with search and grade bands, settings for parents and teachers,
    read-aloud and voice input, sounds, save as picture, GIF, video and
    PDF, "Play again".
  - Hair never covers the eyes (D30); the child who is neither boy nor
    girl (D31); garments that change (D32); random natural skin tones,
    kept with the story (D33).
  - The word wall folds away: a Hide button on the wall, and a Words
    button in the header to bring it back; the stage and the story then
    fill the window. Remembered between visits.
  - Licence: Guy's Story Stage Personal and Classroom Licence 1.0, the
    same terms as Guy's Atelier (free for personal use and a teacher's
    own class; organisations and commercial use need a paid licence;
    what children make is theirs).
  - Published: https://github.com/Guyanonymous-x/guys-story-stage, with
    the live page at https://guyanonymous-x.github.io/guys-story-stage/
    and the release zip, notes and printable word list attached to the
    v1.0.0 release.
  - Print the word bank: a Print button on the word wall prints every
    word of the current grade band as landscape posters, one tinted
    panel per group, Things on the first letter sheet and the other six
    groups on the second, or everything on one tabloid sheet. The long
    lists are sorted into areas (people, animals, monsters and magic,
    food and drink, toys and things, clothes, vehicles, places and
    buildings, plants, sky and weather; moving, with others, talking
    and sounds, faces, changing, weather; sizes, colours, light and
    dark, patterns, states). The words shrink only as far as each panel
    needs to fit.
  - A clear sans-serif font for children (Century Gothic, Trebuchet MS,
    Verdana, Segoe UI, Arial, in that order) on the page and the posters.
  - Swear words and words for private parts are starred in the program's
    messages ("I read 's**t' as 'ship'."); the child's own text is never
    changed.
  - Clothes drawn as worn: the shirt stops at the waist, the hips and
    legs below take the pants or shorts colour, and skirts and dresses
    hang over the legs so the legs show only below the hem.
  - The scene shrinks to fit: when a giant, a grown tree or something
    held overhead would pass the top of the window, the whole stage
    scales down about the ground line, and eases back afterwards.
  - Tests: data, animals, sprites, ui, parser, world, world_v1 and the
    everything suite (every noun through every verb): 95 tests.
- 2026-12-30: Phase 1, version 0.1.0 of the program in src/. Open
  src/index.html in a browser (or serve the src folder).
  - The stage: a side-on paper-cutout scene on a canvas. Every piece has
    a thin dark outline and its own light drop shadow, so layered parts
    read as stacked paper; ground shadows, sky, hills and a wooden stage
    front.
  - Fifteen nouns: boy, girl, monster, dog, cat, apple, ball, box, rock,
    flower, tree, house, fence, sun, cloud. Things appear as soon as the
    word is typed, before the sentence is finished.
  - Verbs: walk, run, hop, go, come, jump, dance, sit, stand, sleep, wake,
    eat, hug, pick up, put down, wave, is, are, has. Actions play when the
    period is typed.
  - Jointed paper-doll rigs for two-legged and four-legged characters,
    with walk, run, hop, sit, sleep, jump, dance, eat, hug, bend and wave
    poses, soft blending between poses, and held things that follow the
    hand.
  - World rules: walk to a thing before acting on it, eat removes a thing
    but people and animals only say OUCH, pick up and put down, sit on,
    size words, feelings on faces, plural groups, the four-legged and
    two-legged rigs do every verb.
  - Adjectives bind to parts: a boy in a green shirt, a green boy, a girl
    with blonde hair, the girl's blue dress; light, dark, pale, bright,
    deep and dull shade the colour they precede; natural hair and skin
    palettes.
  - Synonyms (puppy, sprint, munch ...), verb forms (ran, ate, hopping,
    danced), plurals, and near-spelling correction shown as a soft hint
    while the child's text is left as typed.
  - Pronouns he, she, it, they, her; group subjects (the boy and the dog);
    two clauses (the boy walks and the dog runs); adverbs quickly, slowly,
    happily, again.
  - Story list, word wall, Watch the story (replay), New story, saving in
    the browser between visits.
  - Tests: 34 parser and world tests, run with node tests/run.js.
- 2026-12-30: Anything can do anything the grammar allows. Every noun now
  plays every verb: a rock dances, a house eats an apple, a flower picks
  up a ball, a boy lifts a house overhead, a cloud carries a boy, the sun
  sleeps. Things without limbs act with their whole body (rock along to
  walk, sway to dance, lie down to sleep, lean in to hug), and once a
  thing has acted or has a feeling it shows a small face. The "Too big"
  and "Too heavy" refusals are gone: a thing bigger than its holder is
  lifted overhead. People, animals and the monster are creatures: nobody
  eats them, they say OUCH. Things walk up and stand under sky things.
  Tests: every noun through every verb (tests/everything.test.js).
- 2026-12-30: Things sitting on top ride along when their base moves
  (they used to be left in the air); they drop to the ground if the base
  is eaten or carried off.
- 2026-12-30: Each story line has edit and x controls. Editing puts the
  line back in the box (Enter or Go sends it, Escape cancels); taking a
  line out or changing it parses every line again in order and plays the
  story from the start, so the stage always matches the text.
- 2026-12-30: A thing being carried that is told to move wriggles free
  first, lands beside its carrier, then goes (it used to run for ever on
  the carrier's head).
- 2026-12-30: "put down X" only works when X is what the thing is holding;
  otherwise it says so ("I am not holding the boy!", "My hands are empty.")
  rather than doing nothing.
- 2026-12-30: Two or more sentences typed or pasted at once become
  separate story lines.
- 2026-12-30: kiss is out; hug is in. The hugger walks up, both turn to
  each other and wrap their arms round (four-legged ones rear up), hearts
  rise. cuddle, embrace and squeeze mean hug.
- 2026-12-30: Half the time a creature about to be hurt stops it first:
  it turns, holds up a hand (four-legged ones rear up with a paw out),
  says "Do not do that!" or "STOP.", and the attacker halts short and
  looks sorry. New stop pose for all rigs.
- 2026-12-30: When something tries to hurt a creature it now says one of
  OUCH!, That is not nice., That hurts., STOP. instead of always OUCH.
- 2026-12-30: The monster's default colour is teal green, so it shares
  nothing with the 1982 bumpus (a squat purple blob). New colour words
  teal, lime, silver, with turquoise, aqua and cyan as synonyms of teal.
- 2026-12-30: docs/07_children_interests_k6.md: research on the themes
  and interests of children from kindergarten to grade 6, grade by grade,
  with a ranked list of eighteen candidate vocabulary packs and about
  ninety sources. Written by a research helper, checked for plain
  characters.
- 2026-12-30: Repository created. Research on the 1982 original, the
  proposed functional vocabulary (version 1), three art style test renders
  (flat cutout, retro pixel, painted storybook), design document, build
  plan, decisions log, tooling notes, release rules.

### Decided
- Audience: children K-5; family, classroom and public use.
- Art: flat paper cutout, with jointed characters (arms, legs, heads bend
  and move at joints).
- Vocabulary: closed and hand-finished first, much expanded over 1982,
  designed so an open layer can be added later. Adjectives bind to the
  right part (a green boy in a shirt vs a boy in a green shirt), close
  synonyms work, light and dark shade words work per part.
- Vocabulary packs planned for future versions, each adding its own
  nouns, verbs and rigs on top of the core, now in the order set by the
  children's interests research (decision D26): animals and creatures,
  fantasy and magic, adventure, Minecraft-style building, friends and
  family and school and cooperation, superheroes, dinosaurs, sports and
  playground games, mystery, science, space, scary and spooky, crafting
  and collecting, vehicles, planet and fairness. Humour runs through all.
- Still open: where the language model for the later open layer runs
  (cloud or local).
