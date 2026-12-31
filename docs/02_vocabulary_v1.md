# Story Machine - proposed functional vocabulary, version 1

Draft 2026-12-30, for the closed core. Every word here does something on the
stage. Words that only decorate a sentence without changing the picture are
left out on purpose (they come with the open layer later).

Rule of thumb for K-5: the first grades get sight words and the concrete
world (Dolch and Fry lists cover most of the small words below); the upper
grades get adverbs, conjunctions, feelings and story words like suddenly,
because and finally.

Counts: 236 nouns, 103 verbs, 70 adjectives and shade words, 42 adverbs,
28 prepositions, about 60 small words (articles, pronouns, numbers,
conjunctions). Roughly 530 core words, plus a synonym layer of several
hundred more that map onto them.

------------------------------------------------------------------------

## 1. NOUNS (236)

Every noun is a thing that can appear on the stage, be an actor, and be
acted on. Anything can act (a rock can dance), as in 1982. Each group
shares one rig or one sprite type, which is what keeps the art job sane.

### People (36) - the two-legged template rig, swappable parts
boy, girl, baby, kid, man, woman, mom, dad, grandma, grandpa, brother,
sister, friend, teacher, doctor, nurse, farmer, chef, firefighter,
police officer, mail carrier, astronaut, pirate, knight, king, queen,
prince, princess, wizard, witch, fairy, clown, dancer, singer, robot,
giant

### Monsters and magic (8) - two-legged rig with odd parts
monster, ghost, dragon,
unicorn, dinosaur, troll, alien

### Animals, four legs (30) - the four-legged rig
dog, cat, cow, pig, horse, sheep, goat, rabbit, mouse, rat, bear, lion,
tiger, elephant, giraffe, zebra, deer, fox, wolf, squirrel, raccoon, moose,
camel, kangaroo, hippo, rhino, monkey (climbs), frog (hops), turtle,
hamster

### Animals, birds (10) - the bird rig (two legs, wings)
bird, duck, chicken, rooster, owl, penguin, eagle, parrot, crow, flamingo

### Animals, water and small (16) - the swim rig, the crawl rig, the fly rig
fish, shark, whale, dolphin, octopus, crab, seal, snake, worm, snail,
bee, butterfly, spider, ant, bat, ladybug

### Food (24) - flat sprites, all edible and drinkable
apple, banana, orange, pear, grapes, strawberry, watermelon, carrot, corn,
bread, sandwich, pizza, hot dog, hamburger, cheese, egg, cookie, cake, pie,
ice cream, candy, soup, milk, juice, water (also the word for the pond stuff)

### Things you can carry (48) - flat sprites, pick up / put down / throw
ball, box, bag, book, hat, crown, shoe, boot, coat, scarf, umbrella, kite,
balloon, drum, guitar, horn, bell, whistle, flag, key, coin, treasure,
present, toy, doll, teddy bear, blocks, puzzle, pencil, paper, letter, map,
phone, camera, flashlight, cup, bowl, spoon, pot, bucket, broom, shovel,
rope, ladder, stick, rock, feather, wand, seed

### Things you ride or drive (12) - roll along the ground, fly, or float
bike, scooter, wagon, car, truck, bus, train, tractor, boat, ship, plane,
rocket

### Furniture and house things (14) - sit on, sleep in, open, hide in
chair, table, bed, couch, door, window, lamp, clock, mirror, bathtub,
tent, blanket, pillow, nest

### Places and scenery (36) - stand on the stage, can be entered or climbed
house, school, store, barn, castle, tower, cave, bridge, gate, fence, wall,
road, path, hill, mountain, volcano, tree, bush, flower, garden, grass,
log, pond, pool, lake, river, sea, beach, island, farm, park, playground, swing,
slide, sandbox, puddle, hole
  - Whole scenes (D74): a place phrase sets the whole scene, a backdrop and
    a ground: beach (seaside, shore), jungle (rainforest), forest (woods),
    space (outer space), under the sea (underwater, deep sea, the bottom of
    the ocean), castle (palace), farm (farmyard), city (town), desert, snow
    (the North Pole, the South Pole, arctic), the moon, playground
    (schoolyard, school playground), cave, mountain. New on the word wall,
    under Where: jungle, forest, space, underwater, city, desert, north pole.
    "The boy plays at the beach.", "In the jungle, the monkey jumps.", "The
    story is at the beach." See docs/03 section 1.

### Sky and weather (15) - change the backdrop or fall from the top
sun, moon, star, cloud, rainbow, rain, snow, wind, storm, lightning, fog,
night, day, sunset, sunrise
  - day, sunset and sunrise are drawn as the sun and set the time of day
    (D64): "It is daytime.", "The girl watched the sunset.", "There is a
    sunrise.", "It is morning." (morning, dawn, daybreak, sunup are sunrise;
    dusk, sundown, twilight, evening are sunset; daytime, afternoon, noon,
    midday, daylight are day; nighttime, midnight are night)

### Clothes and worn things (18) - parts of a character that adjectives can colour
shirt, t-shirt, pants, shorts, dress, skirt, socks, shoes, boots, hat, cap,
coat, jacket, scarf, gloves, glasses, backpack, cape
  - each is a swappable part on the rig; "a boy in a green shirt" recolours
    the shirt part; "a girl with a red cape" adds the cape and lets her fly

### Body parts (12) - for gestures and for colouring the right part
head, face, hand, foot, nose, eyes, hair, beard, ears, tail, wing, skin
  - "a boy with green hair" colours only the hair; "wags tail" moves the
    tail; "skin" is only used when the child names it

------------------------------------------------------------------------

## 2. VERBS (103)

Each verb has one stage behaviour. Present tense is the base form; the
parser accepts -s, -ed, -ing and the common irregulars (ran, ate, went,
sat, fell, flew, swam, hid, slept, woke, gave, took, caught, threw, broke,
grew, built, said, told, thought, sang, drank, saw, came, did, had, was, were).

### Moving (22) - the actor travels; a destination comes from a preposition
walk, run, hop, jump, skip, crawl, tiptoe, sneak, march, dance, roll,
slide, spin, climb, fly, swim, dive, fall, float, swing, ride, drive
  - walk/run/skip/march/tiptoe/sneak: leg cycle at different speeds
  - hop/jump: arc; jump over X clears X
  - crawl: body low, arms and legs alternate
  - roll/spin: whole body rotates
  - slide: moves without leg cycle, leans back
  - climb: goes up a tree, ladder, hill, wall
  - fly: leaves the ground; birds, bats, planes, anyone with wings or a
    cape; everyone else gets a short hop and lands again (a gentle rule)
  - swim/dive: only in water; others wade and get wet
  - fall: drops with a bounce; fall off X, fall into X
  - float: slow drift up, used by balloons and anyone holding one
  - swing: on a swing or a rope
  - ride/drive: mounts the thing, which then moves with the actor; a
    flying mount (a dragon, a rocket) flies up in an arc and lands (D81)
  - get on X: sits on it ready to ride; get off, get down and jump off
    come down beside it (D81)
  - climb down: comes back down from what it climbed, in the climbing
    pose (D81)

### Going somewhere and stopping (10)
go, come, leave, enter, exit, stop, wait, stay, follow, chase
  - go to X / come here / leave: travel; enter X goes inside a house, cave,
    tent, box (actor hides inside); exit comes out again
  - follow/chase: continuous tracking of another actor; chase is faster
    and the other actor runs

### Body position (10)
sit, stand, lie down, kneel, bow, turn, turn around, look, look at, hide
  - sit on X / sit down; stand up; lie down (sleep pose without sleeping)
  - bow/kneel: rig poses
  - turn around: flips facing; turn left/right
  - look at X: head turns toward X, eyes follow
  - hide behind X / hide in X: moves behind or into X, partly covered

### Sleeping and waking (3)
sleep, wake up, dream
  - sleep: lies down, eyes shut, zzz; dream of X: thought bubble with X

### Hands and objects (24)
pick up, put down, hold, carry, drop, give, take, throw, catch, kick,
push, pull, open, close, lift, dig, plant, water, build, break, fix, paint,
wash, cut
  - pick up X: X attaches to the hand; carry moves with it; put down /
    drop releases (drop bounces)
  - split forms (D81): "picks the box up", "puts the ball down", "sets
    it down", "lifts it up", "takes the hat off"; "drops it" and "puts it
    down" drop what the doer is holding
  - a kicked ball, wheel, apple or barrel rolls on along the ground and
    slows; a dropped thing falls faster and faster and bounces twice (D81)
  - put X on/in/under/next to Y (D80): fetch X and set it there; things put
    on things stack, and fall off when the one under them is carried away
  - give X to Y: X moves from hand to hand
  - throw X at/to Y: arc, Y catches if told to, else it lands
  - kick X: X flies off in an arc
  - push/pull X: X slides along with the actor
  - open/close: doors, boxes, books, umbrellas, windows
  - dig: a hole appears; dig up X: X comes out of the ground
  - plant X: X goes in the ground and a sprout appears; water it and it
    grows (seed -> flower or tree)
  - build X: X assembles piece by piece (house, tower, castle, nest)
  - break X: X cracks and splits; fix X: puts it back
  - paint X [colour]: X changes colour with a brush stroke
  - wash X: bubbles, dirt comes off
  - cut X: X splits into two halves (food, rope, paper)

### Eating and drinking (5)
eat, drink, bite, lick, cook
  - eat X: X shrinks away in bites; eat a person or animal: they say
    OUCH and blink, as in 1982, unless the parent setting allows cartoon
    gulp-and-spit-out
  - drink X: cup tips, X empties; bite X: one chunk missing; lick X:
    tongue; cook X: X goes in the pot, steam, becomes soup or cake

### Faces and feelings (12)
smile, laugh, cry, frown, yawn, wink, blush, shiver, sweat, nod, shake
(head), shrug
  - all are face and head poses; blush is a soft natural pink on the
    cheeks only, never a flat patch

### Talking and sound (17)
say, shout, whisper, sing, talk, call, roar, bark, meow, moo,
ask, tell, answer, mumble, cheer, think, wonder (D75)
  - say "X": a speech bubble with the quoted words, read aloud if voice
    is on; shout makes big letters, whisper tiny ones
  - sing: music notes; animals make their own noise bubble
  - each way of talking has its own bubble and voice (D75): ask a "?"
    badge and a rising voice, tell a "!" badge, shout and cheer a spiky
    burst (cheer in yellow, with confetti), whisper and mumble a dotted
    edge and a soft voice, cry a pale blue bubble that wobbles, laugh one
    that bounces ("Ha ha!" in front), sing a lilac one, growl a jagged
    edge and a low voice
  - ask someone where / who / if / why ...: the question, turned round
    ("Where is the ball?"), then the one asked answers in its own voice:
    an animal with its noise ("Woof?"), a yes or no question "Yes!" and a
    nod, where a thing on the stage is "Over there!" and a point, anything
    else "I don't know." and a shrug
  - ask or tell someone to do something: the words ("Will you dance?",
    "Sit!"), then the one asked does it; told not to, they stop
  - answer yes nods, answer no shakes the head
  - think about / dream of / wonder: a thought cloud with the thing drawn
    small inside it; nothing new comes onto the stage; wondering where
    writes the question in the cloud
  - talk or chat with two or more: they face each other and small "..."
    bubbles go back and forth, one turn each
  - synonyms: speak = say, reply = answer, mutter = mumble, imagine =
    think, ponder = wonder; yell stays a shout

### Being with others (10)
hug, wave, point, tickle, scare, help, play, fight (pillow only),
share, high five
  - hug: both turn to each other, arms around, hearts; wave at X: hand up
  - (kiss was removed on 2026-12-30: decision D22)
  - point at X: arm out, X gets a little bounce
  - tickle X: X laughs and wriggles; scare X: X jumps and goes wide-eyed
  - help X up: pulls X to standing; play with X: both bounce and toss a
    ball; share X with Y: X splits in two, one each
  - fight: only pillows or snowballs; anything else is refused gently
    with "Story Machine likes everyone to be safe" and a suggestion

### Changing (12)
grow, shrink, appear, disappear, turn into, change, melt, freeze, glow,
explode (confetti only), wake, stop
  - grow: gets bigger; shrink: smaller; a huge dog or a tiny elephant is
    the funniest thing in the program
  - appear/disappear: fade in or out
  - turn into X: morphs into X with a puff; the frog turns into a prince
  - change colour / change hat: swaps the part
  - melt: slumps into a puddle (snowman, ice cream); freeze: goes blue
    and still; glow: light outline; explode: bursts into confetti and is
    gone (no fire, no injury)

### Nonsense (3)
zot (from 1982: a bolt and a puff; removes a thing, people only blink),
boing (bounces straight up), wiggle (shakes all joints)

### Weather and scene (8)
rain, snow, shine, blow, get dark, get light, set, rise
  - it rains / it snows / the sun shines / the wind blows / it gets dark:
    backdrop and particle changes; wind blows hats off
  - the sun set / sets / is setting, the sun rose / rises, it gets light
    (D64): the sky fades to sunset, sunrise or day. "The sun went down.",
    "The sun came up.", "The moon came up." do the same. Set and rise
    keep their everyday meaning for anything else: "The boy set the cup
    down." puts it down, "The balloon rose." floats.

### Being (3)
is, are, has
  - is/are + adjective: sets a state (the dog is happy, the boy is big)
  - is/are + preposition: places something (the cat is on the table)
  - has: attaches a thing (the girl has a kite)

------------------------------------------------------------------------

## 3. ADJECTIVES (70, including shade words)

Each one changes how a thing looks or behaves. "The big red dog" builds
the dog big and red before it appears.

### Size (8)
big, little, tiny, huge, giant, tall, short, long

### Colour (12)
red, orange, yellow, green, blue, purple, pink, brown, black, white, grey,
gold

### Pattern and surface (8)
spotted, striped, fluffy, shiny, sparkly, muddy, wet, dry

### Feeling (14) - face plus a matching idle pose
happy, sad, angry, mad, scared, shy, sleepy, tired, surprised, excited,
silly, proud, grumpy, brave
  - brave makes the actor stand tall and walk toward scary things instead
    of away

### State (12)
hungry (looks at food), full, hot (fans self), cold (shivers), sick,
dirty, clean, broken, old (grey hair, slower), young, loud, quiet

### Speed and manner as adjectives (4)
fast, slow, strong (can lift anything), invisible (outline only)

### Amount (12)
many, some, all, no, more, another, both, lots of, each, every, other,
all of / both of
  - many dogs: a group of 3 to 5; all the dogs: the whole group
  - every dog = all the dogs; the other dog = the dog not just named;
    both of them = two; all of them = everyone (D72)

### Picking words (D72)
biggest (largest, hugest), tallest, longest, smallest (littlest,
tiniest), shortest; first, second, third, fourth, fifth, last; one, ones
  - the biggest dog, the smallest one: by how big they stand on the
    stage, so a horse is bigger than a cat
  - the first dog, the last one: by when they came on
  - the red one, the big ones, the one with the hat, the boy in the red
    hat: by colour, size and what they wear
  - another one: one more of whatever came last

### Shade modifiers (6) - go in front of a colour and shift it
light, dark, pale, bright, deep, dull
  - "a light green shirt" and "a dark green shirt" are two different greens
    on the shirt only. "pale blue", "bright red", "deep purple", "dull
    brown" likewise. They stack with size words: "a big dark blue truck".
  - light or dark with no colour after them lighten or darken the thing's
    own default colours ("a dark house" is the house in shadow colours).
  - Natural colours stay natural. Hair words (blonde, red, brown, black,
    grey, white, auburn, ginger) pick from a natural hair palette, and skin
    words (brown, tan, pale, dark) pick from a natural skin palette, unless
    the child says "painted", "dyed" or gives a non-natural colour (green
    hair, blue skin), which then goes cartoon-bright on purpose. This is
    the same problem the Wildcards pictures have, solved by palette, not by
    prompt wording.

### How adjectives find their noun
The parser attaches each adjective to the head noun of its own phrase.
A new phrase starts at in, with, wearing, on, holding, and at the
possessive ('s). So:
  - "a green boy in a shirt"      -> boy skin green, shirt default colour
  - "a boy in a green shirt"      -> shirt green, boy natural
  - "a boy with green hair"       -> hair green only
  - "a big boy in a tiny red hat" -> boy big, hat tiny and red
  - "a tall girl with a small dog"-> girl tall, dog small
  - "the girl's blue dress"       -> dress blue
  - "the dog's long tail"         -> tail long
  - "a boy wearing dark blue boots and a light blue cap"
                                  -> boots dark blue, cap light blue
  - "a happy dog" sets a feeling; "a dog is happy" sets it later;
    "the dog gets happy" animates the change
A colour on a whole person or animal with no part named goes to the body
(skin or fur). A colour on a thing goes to its main surface; "a red car
with black wheels" splits by part the same way as clothes.

------------------------------------------------------------------------

## 4. ADVERBS (49)

### Manner (17) - change speed, posture and face during an action
quickly, fast, slowly, quietly, loudly, happily, sadly, angrily, carefully,
clumsily (trips at the end), proudly, sneakily, wildly, gently, bravely,
politely (a little bow first), sleepily (D81; also drowsily, tiredly)
  - D81: quickly, slowly, carefully, happily, sadly, angrily, sleepily,
    proudly, quietly and loudly show on the body for the whole deed (see
    docs/03 section 1, manner)

### Direction and place (14) - tell a move where to go without a noun
up, down, left, right, away, back, forward, backward, here, there, home,
around, inside, outside, on the left, on the right (D80: a side of the
stage, "The dog is on the left.", "The cat runs to the right.")

### Time and order (14) - sequence the story
again, now, then, suddenly (a jump cut and a sting), first, next, finally,
twice, together, later, soon, once, meanwhile, forever
  - again replays the last action; twice runs it two times; once runs it
    one time; together makes the last two actors act at once
  - suddenly cuts short what is playing; meanwhile starts without waiting;
    later and soon wait a moment first; forever keeps doing it (D76)
  - Time phrases (D76), each read as one word: "N times" (one to twenty),
    "for N seconds", "N seconds later", "after N seconds", "for a while"
    (4 s), "for a long time" (8 s), "for a minute" (20 s), "a moment
    later" (1 s), "after a while" (4 s), "again and again", "over and
    over" (3 times), "a few times" (3), "a couple of times" (2), "one more
    time", "at the same time", "for ever", "once upon a time" (a story
    opening, plays nothing)
  - Joiners (D76): "after" and "before" between two clauses set the order
    they play in; "until" loops the first clause until the second has
    played (20 s at most); "keeps" / "keeps on" + -ing repeats until
    stopped; "stops" + -ing stops it

### Degree (2)
very (doubles an adjective: very big), too (too big to fit in the box)

------------------------------------------------------------------------

## 5. PREPOSITIONS (28)

All of them place things or give a destination, and the stage checks the
geometry (must be close enough, nothing in the way, the box must have room).

to, at, by, in, into, on, onto, out of, off, under, over, behind,
in front of, next to, beside, between, through, across, around, up, down,
with, toward, away from, near, far from, past, along

D80 adds longer place phrases made of these words: on top of, at the top
of (on), at the bottom of (beside it, on the ground), on the left of, to
the left of, on the right of, to the right of (left of, right of), and
"the roof" or "the roof of the school" (on the house or the school).
"between the boy and the girl" is one spot midway.

------------------------------------------------------------------------

## 6. SMALL WORDS (about 60)

Articles and determiners: a, an, the, this, that, these, those, my, your,
his, her, its, their, our
Pronouns: I, you, he, she, it, we, they, me, him, them, everyone,
everybody, everything, nobody, no one, nothing, someone, somebody,
anyone, anybody, something, anything, others, the rest, both,
each other, one another, else (D72)
  - pronouns point at the most recent matching actor (she = last girl,
    woman or female animal named; they = the last group)
  - everyone and everybody: every creature on stage (an empty stage gets
    three children); everything: every thing; nobody, no one and
    nothing: nothing happens, no complaint; someone, somebody, anyone:
    one creature who is not already doing it; something, anything: one
    thing; everyone else, someone else, the others, the rest: not the
    ones this sentence or the last one named; hug each other: each one
    hugs the other
Group words (on the wall with the things they stand for): people
(person), children (kids), grown-ups (adults), animals, pets, birds,
bugs (insects), monsters, things (stuff), toys, food (snacks, treats),
vehicles, plants, clothes
  - all the animals, the children, every toy: every one of that kind on
    the stage; with none there, three come on as a group, youngest words
    first. No animals: they go.
Numbers: one, two, three, four, five, six, seven, eight, nine, ten
Conjunctions and story words: and, then, but, or, so, because, while,
as, until, when, if (if the dog barks, the cat runs: a rule that waits)
Rule words (D79): whenever, every time, each time, any time (a rule that
stays: whenever the dog barks, the cat jumps), unless (unless it rains, the
boy plays: now or not at all)
  - while and as between two deeds of one doer play both at once on one
    body (D81): "The dog jumps while it runs.", "The boy waves as he walks."
Yes/no helpers: not, don't, can't (the dog does not sleep: cancels)
Describing clauses (D78): that, which, who after a noun phrase, and an -ing
word or with, holding, carrying, wearing
  - the dog that is red, the girl who is happy, the cat that is very big:
    picks the one that is so; the boy who has a hat, the girl who has red
    hair, the girl holding the kite, the dog with the ball: the one with it
  - the dog that barked, the boy who fell, the girl dancing: the one who did
    it earlier in the story (the last 20 deeds); the cat that the dog
    chased, the ball that the boy kicked: the one it was done to
  - with a or an the clause describes the new one; There is / There are
    bring them on; commas around the clause read the same
  - whose (D82): the boy whose hat is red, the girl whose kite is blue
Comparing (D82): than and as with a size or speed word
  - the cat is bigger than the dog, the dog is smaller than the cat, the
    boy is taller than the giraffe: makes it so (1.3 times the other's real
    size, or less); the cat is as big as the dog: the same size; already so:
    nothing changes; the other one comes on if it is not there
  - the cat runs faster than the dog, walks slower than, runs as fast as: a
    race, both move, at those speeds (faster, slower: quickly, slowly)
Owning (D82): his, her, their, its and 's
  - whoever holds a thing or is given it owns it; the girl's ball, her
    ball, his kite: the one that person owns or holds, else any one, else a
    new one; pets are not owned
Question words are not in version 1.

------------------------------------------------------------------------

## 6b. Synonyms, forms and near misses

Every core word carries a list of near synonyms that map to the same stage
action, sprite or setting. A child never has to guess the one right word.
The synonym layer is a table in a text file, so it grows without code.

Verbs (sample):
  run      <- sprint, dash, race, jog, rush, zoom, bolt
  walk     <- stroll, wander, step, go on foot
  jump     <- leap, bound, spring, vault
  hop      <- bounce (when alone; boing is kept as its own nonsense word)
  eat      <- munch, gobble, chomp, nibble, devour, snack on
  look at  <- watch, stare at, see, peek at, gaze at
  say      <- tell, yell (-> shout), murmur (-> whisper), ask, answer
  laugh    <- giggle, chuckle, cackle
  cry      <- sob, weep, bawl
  pick up  <- grab, lift, take (when followed by an object on the ground)
  throw    <- toss, fling, chuck, hurl
  hug      <- cuddle, squeeze, embrace
  scare    <- frighten, spook, startle
  shrink   <- get small, get tiny
  grow     <- get big, get tall
  sleep    <- nap, doze, snooze
  disappear<- vanish, go away, fade

Nouns (sample):
  dog      <- puppy, pup, hound, doggy, pooch
  cat      <- kitten, kitty
  boy      <- lad, little boy, young man
  girl     <- lass, little girl, young woman
  kid      <- child, children (-> kids)
  house    <- home, cottage, cabin, hut
  store    <- shop, market
  car      <- auto, automobile
  rock     <- stone, boulder (-> big rock), pebble (-> little rock)
  monster  <- beast, creature

Adjectives and adverbs (sample):
  big      <- large, giant, enormous (-> huge), gigantic (-> huge)
  little   <- small, wee, mini
  happy    <- glad, cheerful, joyful, pleased
  sad      <- unhappy, gloomy, upset
  angry    <- mad, cross, furious (-> very angry)
  scared   <- afraid, frightened, terrified (-> very scared)
  quickly  <- fast, speedily, rapidly, in a hurry
  slowly   <- sluggishly, lazily
  quietly  <- softly, silently
  pretty   <- beautiful, lovely (adds sparkle and a flower; cosmetic)

Also handled without being listed as separate words:
  - plurals and irregular plurals (children, mice, geese, feet, sheep)
  - verb forms: -s, -ed, -ing, and the irregular pasts
  - near spellings: a word within one or two letters of a core word, when
    it is four letters or longer, is taken as that word and shown
    corrected in a soft colour under the child's text (jumpd -> jumped,
    elefant -> elephant). The child's own text is never altered.
  - compound nouns: ice cream, hot dog, teddy bear, police officer are
    read as one word.

## 7. What this means for the art and rig job

- 5 rig families: two-legged (people, monsters, robot, penguin stands in
  for birds on foot), four-legged, bird (wings), swimmer (fish tail), and
  crawler (snake, worm, snail, insects). Octopus and spider get their own
  small rigs.
- About 44 characters from the two-legged template with swappable heads,
  hair, skin tones and clothes. About 56 animals as rigs across the
  families.
- About 110 flat sprites for food, things, vehicles, furniture.
- About 48 scenery pieces and backdrops, plus weather particles.
- Every object has a few states: whole and broken, open and closed,
  full and empty, lit and dark, as its verbs need.

## 8. Open questions for Dave

- Anything to cut? Fight (pillows only) and explode (confetti) are there
  because children will type them; they can go.
- Anything missing from your grandchildren's world? Named favourites are
  cheap to add while the templates are being built.
- Sight-word mode: show the K-2 words on a word wall by grade? The
  vocabulary file already carries a grade tag per word for that.
