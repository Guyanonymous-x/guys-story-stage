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

## Pack 2. Fantasy and magic (78 nouns, 35 verbs, 51 synonyms)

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
goose, gold coin, magic ring, poison apple, pumpkin coach, beanstalk.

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

## Packs still to build

Numbers 3 to 15 in docs/04 (adventure, building worlds, friends and
school, superheroes, dinosaurs, sports, mystery, science, space, scary,
crafting, vehicles, our planet). Each follows the same shape: one file in
src/js/data/packs/, sprites in draw_packs.js where the core rigs do not
fit, a test file, and a line in this document.
