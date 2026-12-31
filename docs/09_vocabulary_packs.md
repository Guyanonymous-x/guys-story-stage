# Vocabulary packs

Added 2026-12-30. The first two packs from the order in docs/04 (Dave:
"ok, create 1 and 2 and integrate them into the app.").

## How a pack works

- A pack is one file in src/js/data/packs/, written with the helpers in
  pack.js (person, dressed, monster, beast, bird, critter, prop, wear,
  scene, building, move, act, noise, phrase, synonym, look). It defines
  itself with SM.data.definePack(name, title, fn).
- The lexicon loader (SM.lexicon.packs) merges a pack on top of the core
  words. A pack never changes a core word. It may add synonyms to core
  words, and it may take over a word that the core only knows as a
  synonym (puppy was a synonym of dog; with the Animals pack on it is its
  own small dog with floppy ears, and goes back to meaning dog when the
  pack is off).
- Packs are on by default. The settings dialog (Settings for parents and
  teachers, "Word packs") turns each one off or on; the choice is saved
  with the other settings as packsOff. The word wall redraws with the
  packs that are on, and the parser forgets its word caches when a pack
  changes.
- In the tests (Node) packs are off unless a test turns them on, so every
  core test still runs against the core alone. tests/packs.test.js
  covers the loader and both packs.
- Pack creatures draw with the core rigs where one fits (a puppy is a
  smaller dog with a bigger head; a pegasus is a horse with wings) and
  with their own sprites in src/js/stage/draw_packs.js where none does
  (the kraken, the phoenix, the sphinx and the rest of the fantasy
  creatures).

## Pack 1. Animals and creatures (96 nouns, 61 verbs, 45 synonyms)

Pets: puppy, kitten, bunny, guinea pig, gerbil, ferret, goldfish, budgie,
tortoise.

Farm: donkey, pony, bull, llama, alpaca, piglet, lamb, calf, foal, chick,
duckling, goose, turkey, goat kid.

Wild: panda, koala, sloth, hedgehog, otter, beaver, skunk, gorilla,
chimpanzee, cheetah, leopard, jaguar, polar bear, lizard, chameleon,
crocodile, chipmunk, porcupine, armadillo, hyena, buffalo, reindeer,
meerkat, warthog, cub, tiger cub, lion cub, wombat, platypus, walrus,
anteater, mole.

Sea: jellyfish, squid, seahorse, clownfish, starfish, lobster, eel,
stingray, orca, sea lion, manatee, puffer fish, swordfish, sea turtle.

Insects and small things: dragonfly, grasshopper, cricket, firefly,
mosquito, beetle, centipede, scorpion, cockroach, tadpole, earthworm.

Birds: hummingbird, peacock, swan, pigeon, ostrich, toucan, woodpecker,
seagull, vulture, hawk, robin, hen, pelican, puffin, canary, cockatoo.

Noises (each shows its word in a bubble and plays its sting): purr, hiss,
growl, howl, squeak, quack, oink, neigh, chirp, buzz, hoot, croak, cluck,
gobble, honk, baa, squawk, trumpet, yip, snort, bleat, yowl.

Ways of moving: gallop, trot, waddle, slither, scurry, prowl, swoop,
paddle, scamper, stalk, flutter, lumber.

Doing words: pounce, pounce on, burrow, nuzzle, fetch, sniff, nibble,
hatch, wag, perch, graze, hibernate, peck, scratch, pant, shed, molt,
curl up, groom, stampede, chomp, gnaw, flop, play dead, beg, roll over,
shake paws.

Synonyms added to core words: doggy, doggie, mutt, hound (dog); kitty,
kitty cat, tomcat (cat); birdie (bird); piggy, hog, sow (pig); horsey,
stallion, mare (horse); froggy (frog); ducky (duck); fishy (fish); cougar,
puma, mountain lion (lion); ape (gorilla); hare (rabbit); billy goat,
nanny goat (goat); ewe, ram (sheep); boar (warthog); gosling, cygnet
(duckling); joey (kangaroo); fawn, buck, doe (deer); woof (bark); ribbit
(croak); tweet, peep, cheep (chirp); yap, yelp (yip); whinny, bray
(neigh); caw, screech (squawk); snarl (growl).

## Pack 2. Fantasy and magic (80 nouns, 35 verbs, 51 synonyms)

People: mermaid, merman, elf, gnome, dwarf, genie, fairy godmother, tooth
fairy, snow queen, hero, heroine, squire, jester, sorcerer, prince
charming, vampire, zombie, skeleton, mummy.

Monsters: goblin, ogre, yeti, imp, cyclops, werewolf.

Creatures: pegasus, griffin, baby dragon, ice dragon, fire dragon,
hellhound, centaur, sphinx, phoenix, thunderbird, sea serpent, sea
monster, kraken, giant spider, basilisk.

Things: potion, cauldron, crystal ball, broomstick, magic carpet,
spellbook, spell, sword, shield, throne, magic mirror, dragon egg, golden
egg, fairy dust, magic bean, scroll, magic lamp, wishing well, golden
goose, gold coin, magic ring, poison apple, pumpkin coach, beanstalk,
coffin (casket), garlic (D69).

To wear: tiara, helmet, armor, glass slipper.

Places: dungeon, cottage, gingerbread house, palace, fortress, drawbridge,
moat, enchanted forest, fairy ring, portal.

Magic: cast a spell, cast a spell on, enchant, bewitch (a glow and
sparkles on the target; nothing is zapped away), hex, curse, zap (the zot
and a puff of smoke), brew, breathe fire, grant a wish, make a wish, wish,
transform, shapeshift, teleport, levitate, haunt, poof, summon, banish,
bless, prophesy, conjure, say the magic words (abracadabra, hocus pocus,
alakazam, bibbidi bobbidi boo).

Knights and courts: joust, duel, defeat, rescue, guard, rule, curtsy, bow
down, bewilder, swoop down, gallop away.

Synonyms added to core words: magical, enchanted, glittery (sparkly);
glitter, shimmer, twinkle (glow); hover (float); soar (fly); magic wand
(wand); magic hat, wizard hat, witch hat, pointy hat (hat); wizard tower
(tower); sea witch, good witch, wicked witch (witch); evil queen (queen);
fairy queen, pixie, sprite, nymph (fairy); leprechaun (gnome); hobbit
(dwarf); troll king (troll); beast, creature (monster); wyvern, drake
(dragon); treasure chest, jewels (treasure); magic potion, love potion,
elixir (potion); magic sword, blade, dagger, lance (sword); steed,
charger, noble steed (horse); kingdom, royal castle (castle); lair,
dragon's lair, dragon lair (cave); vanish (disappear).

## Humour in both packs

The skunk's call is PFFT and the puffer fish's is PUFF, playing dead and
rolling over are tricks any creature can do, the jester's call is HA-HA,
poof makes a thing vanish with a POOF, the poison apple can be eaten, and
the magic words (abracadabra and the rest) work on anything.

## Pack 3. Adventure and survival (70 nouns, 30 verbs, 48 synonyms)

People: explorer, adventurer, pirate captain, castaway, treasure hunter,
ranger, sailor, camper, hiker, survivor, scout, archaeologist,
mountaineer, diver, fisherman. Each has a call: ONWARD, LET'S GO, PIECES
OF EIGHT, HELP, TREASURE, THIS WAY, AHOY, S'MORES, KEEP GOING, I MADE IT,
BE PREPARED, EUREKA, SUMMIT, BLUB, GOT ONE.

Creatures (the jaguar, crocodile, scorpion, vulture and mosquito are in
Animals): piranha, anaconda, cobra, leech, tarantula, wild boar.

Things: treasure map, treasure chest, compass, lantern, canoe, raft,
spyglass, binoculars, machete, first aid kit, water bottle, sleeping bag,
campfire, fishing rod, net, pickaxe, trail mix, coconut, message in a
bottle, journal, lock, gem, ruby, emerald, pearl, flare.

To wear: life jacket, explorer hat.

Places and dangers: jungle, rainforest, swamp, desert, waterfall, cliff,
canyon, glacier, iceberg, shipwreck, campsite, lighthouse, ruins, temple,
pyramid, rope bridge, quicksand, oasis, flood, blizzard, sandstorm. The
core already has the cave, volcano, mountain, bridge, island, river, sea,
path, storm and lightning.

Doing: explore, hike, wander, cross, camp, search, search for, hunt for,
look for, find, discover, escape, survive, rescue, row, sail, signal, send
an SOS (call for help), erupt, get lost, light a fire, build a fire, make
a fire (start a fire), put out the fire, set up camp (make camp, pitch
the tent), build a shelter, read the map, follow the map, find the way,
bury. The core already has climb, hide, dig, dig up, sneak, crawl, swim,
follow, lead, help, read and open.

What happens: a treasure chest opens with a glitter and gold spills out
(one chest in five holds socks); quicksand slowly sinks whoever stands
still in it until someone pulls them out (or helps them, or they walk
out); the volcano erupts with a rumble, a shake and a fountain of lava;
a message in a bottle is read out when opened; the compass needle points
at the nearest treasure; the campfire lights the night and goes out in
rain, storm or a bucket of water; a castaway with no raft says "I wish
there was a raft to escape on."; S O S goes up over the sender's head;
the lighthouse beam sweeps at night; a parrot with a pirate captain on
the stage says PIECES OF EIGHT; trail mix is food for any creature;
getting lost is a spin and "Which way?"; a buried thing sinks into the
ground and digging it up brings it back.

Synonyms added to core and pack words: trek, journey (hike); roam,
venture (explore); seek (search); uncover (discover); flee (escape); sos,
mayday (send an sos); send a signal (signal); blow up (erupt); treasure
island, desert island (island); rapids (river); lagoon (lake); cove,
shore, sand (beach); cavern, tunnel, hideout (cave); peak, summit
(mountain); lookout (cliff); campground (campsite); monsoon (rain);
avalanche (snow); volcano island, lava (volcano); shipmate, first mate,
deckhand (sailor); pirate king (pirate captain); backpacker (hiker);
mountain climber, rock climber (mountaineer); scuba diver (diver); pirate
ship (ship); x marks the spot (treasure map); loot, booty (treasure);
doubloon, doubloons (coin); hiking boots (boots); walking stick (stick);
survival kit (first aid kit); vine, vines (rope); and on the pack's own
words captain, sea captain, python, boa, pirate chest, treasure box,
telescope, canteen, bonfire, fire, fishing pole, gorp, padlock, gemstone,
life vest, safari hat, pith helmet, wilderness, marsh, bog, dunes, falls,
ledge, gorge, wreck, base camp, ruin, swinging bridge, tidal wave,
snowstorm, dust storm and more.

Humour in this pack: the socks in the treasure chest, the castaway's HELP
and the survivor's I MADE IT, the camper's S'MORES, the diver's BLUB, the
parrot that has learnt the captain's PIECES OF EIGHT, and "Which way?"
from whoever gets lost.

## Pack 4. Building and game worlds (75 nouns, 34 verbs, 46 synonyms)

Generic game words only: creeper, block, crafting table, portal and
respawn are fine; no trademark, game title or named character is in the
pack.

People and players: player, gamer, builder, miner, villager, trader,
avatar, noob, pro, boss, final boss, game master, coder. Each has a call:
LET'S PLAY, ONE MORE LEVEL, BUILD IT, DIG DIG, HMM, TRADE?, READY, OOPS,
EASY, MWAHAHA, FINAL ROUND, GAME ON, HELLO WORLD.

Creatures and mobs: creeper, slime, golem, iron golem, snow golem, blaze,
spider jockey, mob, monster in a box. The creeper, slime and blaze have no
limbs: they are drawn with their own sprites and act with their whole
bodies. The golems are rigged bipeds.

Blocks: block, dirt block, stone block, wood block, glass block, gold
block, ore. Every block is drawn as a cube with a lighter top face and a
grid of pixels; blocks stack on each other.

Things: diamond, iron, coal, torch (its own word now; with the pack off,
torch is a flashlight again), crafting table, furnace, anvil, storage
chest (chest alone stays the core box), sign, lever, pressure plate,
redstone, minecart, rail, elytra wings (worn as a cape, so the wearer can
fly), axe, arrow, tnt, firework, potato, pumpkin, power-up, extra life,
heart, high score, controller, console, computer, headset, cheat code,
glitch.

Places: mine, mineshaft, village, house of blocks, pixel castle, fire
world, void, snowy biome, spawn point, checkpoint, level, game world,
arena, maze, server. The Fantasy pack has the portal and the dungeon; the
core has the tower, cave, mountain, farm and the blocks toy.

Doing: mine, craft, place, stack, punch, chop, smelt, trade, respawn
(spawn, revive), teleport (warp, tp; the Fantasy pack's teleport does
the same flash now), level up, power up, win (won the game), lose (lost
the game), game over (gets a game over), glitch out (bug out), lag, log
in (sign in, log on), log out (sign out, log off), press start, pause
(pause the game), save the game, load the game, get sucked into the game
(got, was, is sucked into the game or the computer, pulled into the
game), beat the boss (defeat the boss), light the tnt (light the
dynamite), ride the minecart, open the portal (go through the portal),
craft a sword (make a sword), place a block (put down a block), break a
block (punch a block), type (type in, enter the cheat code), boom, ding.
The core already has build, dig, break, explode, glow, grow, sit, eat,
jump, kick, fly, shout, enter, freeze, play, ride and open.

What happens: a block placed or stacked on another block goes on the top
of the pile ("A tower!"); a punched, broken or mined block pops into
pixels and is gone, and whatever stood on it drops down; a creeper that
reaches a person hisses SSSS, flashes, and goes BOOM: nearby things fly,
blocks pop, the person is flung and gets up, nobody dies, and the creeper
comes back and says "Sorry."; TNT lit by a torch, a campfire or "light
the TNT" burns a two-second fuse and explodes the same way; respawn
brings a vanished or fallen thing back at the spawn point with a DING;
teleport is gone in a flash and back at a named place or a random spot
with WHOOSH; level up and power up glow and grow a little (never past
twice the size) with LEVEL UP; game over freezes everyone for two seconds
under GAME OVER, then they shrug and carry on (pause is the same with
PAUSED); glitch out flickers and jumps between pixel positions with the
name shown backwards (RATAVA); a slime that is punched or jumped on splits
into two smaller slimes, down to a squeak, never more than eight; a golem
follows the nearest person and shoves monsters that come close ("BACK.");
mining ore drops a diamond, mining nothing in particular turns up coal;
the furnace smelts ore put in it into glowing iron; "The boy got sucked
into the game." pulls him into the screen, turns him to pixels and brings
him back in pixel form ("I'm in the game!"); a controller, console or
computer in hand means sitting down to play with BLIP BLIP; the cheat
code puts a crown on everyone for a moment; the villager only ever says
"Hmm."; the noob falls into the hole it digs and climbs out; win, lose,
press start, log in and out, save the game and load the game (everyone
goes back to where they were saved), beat the boss (the boss falls over,
LEVEL UP), ride the minecart (one appears if there is none), open the
portal (the Fantasy pack's; he comes out the other side), craft a sword,
trade (they swap what they hold).

Synonyms added to core and pack words: player one, player two (player);
merchant, shopkeeper (trader); newbie, beginner (noob); pro gamer (pro);
big boss, boss monster (boss); end boss, last boss (final boss);
programmer, hacker (coder); slime cube, jelly cube (slime); stone golem,
rock golem (golem); cube, building block (block); dirt, grass block (dirt
block); cobblestone, cobble (stone block); plank, planks (wood block);
gold ingot, gold bar (gold block); iron ore, gold ore, diamond ore (ore);
iron ingot, iron bar (iron); charcoal (coal); workbench, work bench,
crafting bench (crafting table); smelter, oven (furnace); game chest, loot
chest, treasure box (storage chest); signpost (sign); switch, button
(lever); mine cart, rail cart (minecart); rails, track (rail); elytra
(elytra wings); hatchet (axe); dynamite, explosive (tnt); fireworks
(firework); powerup, boost, mushroom (power-up); 1 up, one up, lives
(extra life); pixel heart, health (heart); score, scoreboard,
leaderboard, points (high score); gamepad, joystick, remote (controller);
game console (console); pc, laptop, monitor, screen, tv (computer);
headphones (headset); cheat, cheats, secret code (cheat code); gold mine,
quarry (mine); mine shaft (mineshaft); town, hamlet (village); block
house (house of blocks); block castle (pixel castle); lava world (fire
world); the end, empty world (void); snow biome, ice world (snowy biome);
respawn point (spawn point); save point (checkpoint); level one, next
level (level); video game, game, computer game (game world); labyrinth
(maze); lobby (arena); game server (server); block tower, pixel tower
(tower); sapling (tree); hit, hits, whack (punch); forge (craft);
destroy, smash up (break); beam, zoom (teleport); victory, gg (win); quit
(log out).

Humour in this pack: the creeper's "Sorry." after it has blown everyone
over, the noob who falls into its own hole (OOPS), the villager's HMM to
everything, the crowns the cheat code hands out, the glitch that shows a
name backwards, the trader's TRADE? and the final boss's FINAL ROUND, the
coder's HELLO WORLD, and the monster in a box.

## Pack 5. Friends, family and school (78 nouns, 35 verbs, 46 synonyms)

The getting-along pack: the people a child meets every day, the things in
a schoolbag and a classroom, the places of home and school, and the doing
words of friendship: making friends, taking turns, being kind, saying
sorry, cheering someone up, lining up and raising a hand. Simple words at
K and 1, the longer ones at 2.

Friends and classmates: best friend (BEST FRIENDS), new kid (UM, HI),
classmate (PRESENT), teammate and team captain (GO TEAM, HUDDLE UP), pen
pal (DEAR FRIEND), bully (GIVE ME THAT; starts grumpy, and a hug or a kind
word turns it round with "Sorry."), toddler (MINE!; its own word now, with
the pack off it is a baby). A team, a class and a family arrive as a
group: the one named and two teammates, three classmates or two kids who
walk with it.

Family: twin and twins (JINX; the twins come as a pair with the same
colouring and finish each other's sentences), big sister (FOLLOW ME),
little brother (WAIT FOR ME), cousin, aunt (LOOK HOW BIG YOU ARE), uncle
(PULL MY FINGER), neighbour (HOWDY NEIGHBOUR), babysitter (BEDTIME).

Grown-ups at school: coach (HUSTLE; its own word now, a teacher with the
pack off), principal (only ever says "Ahem."), librarian (SHH), bus driver
(ALL ABOARD), lunch lady (NEXT; arrives holding the mystery meat), crossing
guard (STOP), janitor (WET FLOOR), substitute teacher (GOOD MORNING CLASS;
gets every name wrong, and the dog is always "Dave").

The class pet: stick insect, drawn as a worm and invisible until someone
finds it ("Found it!").

Things: lunchbox, lunch, juice box, pencil case, crayons, glue, scissors,
ruler, notebook, homework, report card, gold star (glows), friendship
bracelet, invitation, card (given to someone, it is thanked for), board
game, dice, jump rope, chalk, school bus (its own yellow bus with a stop
sign; rideable), desk, whiteboard, blackboard, locker, globe (spins),
bookshelf, photo, note (its own word now; with the pack off a note is a
letter), secret, team flag, medal, mystery meat (steaming, grey, and
nobody will eat it: "Ew. No thanks."). Desk, library, classroom, note,
coach and toddler were synonyms before; the pack makes them words of
their own and gives them back when it is turned off.

Places: classroom, gym, library, cafeteria, hallway, office, bus stop,
bedroom, living room, kitchen, treehouse, front porch, neighbourhood,
clubhouse, bake sale, sleepover, birthday party. The rooms and buildings
are containers (walk into the library); the bus stop and the front porch
can be sat on.

Doing words (35): make friends, team up, work together (all three link the
two as buddies: hearts, "Friends!", and the buddy walks a step behind when
the friend walks); take turns (the held thing goes back and forth, "Your
turn!", "My turn!"); be kind (is kind to, is nice to); say sorry
(apologize, apologise); make up (forgive, compromise); cheer up (comfort,
console); cheer for (cheer on, root for); include; invite; tell a secret
(psst psst psst and "..." from the listener); keep a secret (zip it: lips
zipped shut for four seconds, "My lips are sealed."); promise (pinky
promise, cross my heart); keep a promise (proud, hearts, a chime); break
a promise (a cracked heart over the head, a raspberry); argue (have a
fight, fall out, disagree, squabble, bicker, quarrel: "Did not!", "Did
too!", the other is sad under a cloud and the buddies part); leave out
(exclude, ignore: "You can't play." and the sad cloud); feel left out
(feel lonely, has no friends: a walk to the edge, a sit down under the
cloud, "Nobody picked me."); vote (take a vote: every hand up, "The class
voted yes!"); agree; line up (get in line, queue up: everyone in a row,
shortest first); raise a hand (put up a hand: "Ooh! Me! Me!"); ring the
bell (RING RING with a bell sting, and everyone on stage walks to the
classroom or school if there is one); ride the bus (take the bus, get on
the bus: a school bus appears if there is none, drives off and back,
"We're here!"); pass a note (the note sails over; a teacher, substitute
or principal nearby says "I saw that."); do homework (study: sit, "Hmm...
2 + 2 is 4!", "Done!" and proud); get a gold star (get a sticker, get a
medal: DING and a star over the head); play fair (play by the rules:
"Fair and square!" and smiles all round); cheat (the others frown, BOO,
and two seconds later "Sorry. I'll play fair."); clap (applaud: CLAP
CLAP); yay (yippee, woohoo: a jump); hooray (hurray, hurrah, hip hip
hooray: confetti); boo; shh (shush, hush). The cheer words are said as
themselves whichever way they come: "The boy shouts hooray." and "The
girl says yay." give HOORAY! and YAY!, not the actor's roar.

Sad cloud: teasing, arguing and leaving out put a small grey cloud with
two drops over the head and a sad face. A hug, kindness, cheering up,
including, saying sorry or making up clears it.

Synonyms (46): bff, best buddy, best mate (best friend); new girl, new
boy (new kid); student, pupil (classmate); meanie (bully); squad (team);
gym teacher, PE teacher (coach); head teacher, headmaster, headmistress
(principal); custodian, caretaker (janitor); substitute, supply teacher
(substitute teacher); class pet (stick insect); lollipop lady (crossing
guard); dinner lady (lunch lady); neighbor (neighbour); auntie (aunt);
sitter (babysitter); big brother, older brother (brother); little
sister, baby sister (sister); stepmom, stepmother, foster mom (mom);
stepdad, stepfather, foster dad (dad); grandparent (grandma); teenager,
teen (kid); crowd, audience (class); lunch box (lunchbox); skipping rope
(jump rope); sticker (gold star); worksheet, assignment (homework);
bookcase, shelf (bookshelf); chalkboard (blackboard); smartboard,
bulletin board (whiteboard); yellow bus (school bus); field trip, school
trip (school bus); gymnasium, sports hall, assembly (gym); lunchroom,
dining hall (cafeteria); hall, corridor (hallway); principal's office
(office); lounge, front room, family room (living room); tree house,
tree fort (treehouse); porch, front steps, doorstep (front porch);
neighborhood, our street (neighbourhood); club house, secret clubhouse
(clubhouse); cake stall (bake sale); pyjama party, pajama party, slumber
party (sleepover); party, birthday, tea party (birthday party); recess
(playground); welcome (greet); introduce (meet); say thank you, say
thanks (thank); psst (whisper); make fun of, tell on (tease).

Humour in this pack: the principal's "Ahem." to everything, the
substitute teacher who calls the dog "Dave" ("I'm not Dave!"), the lunch
lady's mystery meat that nobody will eat, the twins who finish each
other's sentences, the class pet nobody can see until it is found, the
toddler's "MINE!" as it grabs the nearest thing, the uncle's PULL MY
FINGER, and the cheat's BOO from the whole class.

## Packs still to build

Numbers 6 to 16 in docs/04 (superheroes, dinosaurs, sports, mystery,
science, space, scary, crafting, vehicles, our planet, and school days:
subjects, classroom things, school events and their doing words, added
2026-12-31 at Dave's request, "add to the list a pack for elementary
school words, classrooms, etc"). On hold until Dave says go.
Each follows the same shape: one file in src/js/data/packs/, sprites in
draw_packs.js where the core rigs do not fit, a test file, and a line in
this document.
