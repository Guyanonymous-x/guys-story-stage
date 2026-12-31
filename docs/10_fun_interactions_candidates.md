# Fun interactions: candidates for Dave to choose from

Candidates only, nothing built yet. Written 2026-12-30 from the v1 vocabulary,
the two word packs and what src/js/engine/world.js does today.

Dave's guiding line: "surprises like these are rewards for these young
wordsmiths." Each special result here is a reward a child earns by trying a
sentence, so the list favours results that make a child want to type the next
one and show a friend, and that reward curiosity about words: trying a new
verb, a new creature, a new pairing.

Every special result in this list would sit behind one on/off switch in the
settings dialog, next to the cartoon gulp, so none is forced on. Each candidate
is marked (funny), (poignant) or (amazing). Every example sentence uses only
words the app knows today (core list or a pack), except where the entry says a
new word is needed. The mechanism named at the end of each entry is one of the
shared ones in the closing section; "plain" means it is built from the tools the
engine already has (poses, bubbles, particles, arcs, scaling) with no new
mechanism. "(exists)" means the stage does most of it already, "(extend)" means
a small addition to an existing effect, "(new)" means a new effect.

## 1. What the engine already does specially (the baseline)

- jump: arcs over, onto or into a target; into water gives a splash and the wet state
- boing: a big spring with a BOING! bubble
- fall: tips over into lieDown with a dust puff, then stands up
- float / levitate: drifts up and down; balloons and flyers stay up (hover)
- swing: swings on a swing or rope with a sway
- ride: mounts anything rideable, quadruped or vehicle and runs it forward
- chase: the target flees with a scared face for 3.5 s, then "Got you!"
- feel: sad gives tears, angry a "Grr!", scared a shiver, happy a wave
- hug: both hug, hearts rise; tickle: the other laughs "Hee hee hee!"
- scare: "BOO!", the target hops with a scared face
- eat, bite, drink, lick: the food shrinks into the hand and vanishes in a puff
- creatures are protected: eat, bite, zot, kick, cut, cook, break, explode on a creature
  gives "OUCH!" or "Do not do that!" and nothing happens; the cartoon gulp setting
  instead swallows and spits out ("Ptooey!")
- fight: only with a pillow or snowball, otherwise "The Story Stage likes everyone to be safe."
- zot (zap, hex, curse): sparks, a screen flash, a prop vanishes
- explode: POP! with confetti; the thing is back a moment later looking silly
- melt: flattens into a puddle pose with drips; help lifts it back up
- freeze: frozen pose, surprised face, snow sparkle; the frozen state
- glow (cast a spell, enchant): sparks and a glowing, lit state
- grow / shrink: smooth scaling between 0.2 and 4
- turn into: a puff and the entity becomes the new kind
- change / paint: recolours a part with a puff or paint spray
- dig makes a hole with dirt; plant and water make a seed grow into a flower
- cook: steam, an egg or bread becomes a cake, else soup
- throw / kick: an arc; a creature catches it 70 percent of the time
- race ("I won!"), tag (the tagged one chases back), feed, read, show ("Wow!")
- say / shout / whisper / sing: speech bubbles in three sizes, sing adds notes
- sound verbs (roar, bark, meow, moo, each creature's own sound) in a big bubble
- weather: rain, snow, wind (blows hats off), fog, night; states hot, cold,
  sick, old, hungry, invisible, strong, fast, slow

## 2. Things kids will try first

The ordinary sentences a child aged 5 to 10 types early and expects to look
good. Each says what the stage does today and one twist to make it better than
the generic animation. These are the first rewards, so they matter most.

Built 2026-12-30 (CHANGELOG, tests/twists.test.js), all 16, with these
narrowings for now: kissing stays out of the vocabulary (D22), so the
princess hugs the frog and the hug does the magic; the squeezed hider
stays small under the bed with no toes poking out, and grows back when
it comes out; the painter's whole shirt takes the paint rather than
spots; the digging dog comes up in a hat, not boots, since four-legged
figures draw no shoes; the robot spins whole rather than head only; the
chair tips over cracked rather than breaking into pieces, since nothing
draws a broken chair; the dragon hiccups after any meal, not only cake;
the fetched ball is dropped at the thrower's feet rather than put in
the hand.

- "The dog jumps on the bed." Today: a jump arc, lands standing on the bed.
  Twist (funny): the bed is springy: the dog bounces three times, smaller each
  time, and the pillow flies off and lands on its head. Needs: repeat bounce,
  pillow arc. Mechanism: bounce-off. (extend jump)
- "The cat climbs the tree." Today: climb gait to the tree, stops beside it.
  Twist (funny): the cat gets to the top, looks down, scared face, a small
  "Meow?" and slides back down the trunk backwards with scratch lines.
  Needs: hold at height, slide down, scratch particle. Mechanism:
  stuck-and-struggle. (extend climb)
- "The boy throws the ball and the dog catches it." Today: arc to the dog,
  caught 70 percent of the time, else a puff. Twist (funny): a catch has the dog
  run back and drop the ball at the boy's feet with "Again!"; a miss has the ball
  bonk the dog's nose and the dog go cross-eyed for a second. Needs: return
  walk, cross-eyed face. Mechanism: bounce-off. (extend throw)
- "The girl rides the horse." Today: mounts and runs forward. Twist (amazing):
  the horse rears up first (jump pose held half a second), the girl holds on,
  then they gallop off with a dust puff on every hoof-beat. Needs: rear pose,
  timed puffs. Mechanism: plain. (extend ride)
- "The dragon eats the cake." Today: eat pose, cake shrinks and vanishes.
  Twist (funny): one gulp, then the dragon hiccups a smoke ring every second for
  three seconds, surprised face each time. Needs: hiccup hop, ring puff.
  Mechanism: sneeze/shiver. (extend eat)
- "The robot dances." Today: the same dance as everyone. Twist (funny): a
  square dance: the lean snaps between fixed angles on a beat with a spark at
  each snap, and it ends with the head spinning once. Needs: per-kind dance
  flavour, head spin. Mechanism: spin-out. (extend dance)
- "The princess kisses the frog." Today: "kiss" is not a word, nothing happens.
  Twist (amazing): add kiss (a short hug with one heart); when the target is a
  frog, a puff and the frog turns into a prince, who bows. Needs: new word
  kiss, reuses turn into. Mechanism: swap-places. (new word)
- "The monster hides under the bed." Today: hides behind the bed in the hide
  pose. Twist (funny): the monster is too big: head and feet poke out at both
  ends, then it shrinks slowly until it fits with a tiny "eep". Needs: poke-out
  draw, shrink. Mechanism: fit. (extend hide)
- "The baby cries and the mom hugs the baby." Today: tears, then both hug
  with hearts. Twist (poignant): the tears stop one by one during the hug, the
  baby's face goes sad, then neutral, then happy, the mom sways gently, and one
  last heart drifts up slowly after they let go. Needs: face fade, sway.
  Mechanism: plain. (extend hug)
- "The dog chases the cat." Today: the cat flees for 3.5 s, "Got you!".
  Twist (funny): at the stage edge the cat stops dead, turns, arches in the
  scared pose, and the dog skids past; then the cat chases the dog back the
  other way. Needs: skid, role swap. Mechanism: chase-reversal. (extend chase)
- "The boy climbs the ladder." Today: climb gait, stops at the ladder.
  Twist (funny): at the top he wobbles, looks down, "Whoa!", and the ladder tips
  slowly like a falling tree, setting him down on his bottom in a puff.
  Needs: slow tip rotation. Mechanism: spin-out. (extend climb)
- "The girl paints the dog." Today: the fur changes colour with paint spray.
  Twist (funny): the dog shakes itself and paint drops fly onto the girl, who
  gets spots of the same colour on her shirt. Needs: shake pose on target,
  spotted spec. Mechanism: sneeze/shiver. (extend paint)
- "The dog digs a hole." Today: dig pose, a hole appears, dirt flies.
  Twist (funny): the dog digs so fast only its tail shows above the hole, legs
  kicking, then it pops up wearing the boots it found. Needs: half-hidden draw,
  spawn boots worn. Mechanism: stuck-and-struggle. (extend dig)
- "The boy kicks the ball into the pond." Today: the ball arcs to the pond
  and puffs. Twist (funny): a splash, then a frog surfaces with the ball on its
  head and says "Ribbit." Needs: water landing, spawn frog. Mechanism: splash.
  (extend kick)
- "The dragon breathes fire on the knight." Today: a WHOOSH! bubble, the
  knight looks surprised. Twist (funny): the knight's armour glows red, steam
  rises, he runs in a small circle and jumps into the nearest water with a
  splash and a "sss" bubble. Needs: glow tint, run loop, water search.
  Mechanism: splash. (extend breathe fire)
- "The bear sits on the chair." Today: sits on top of the chair. Twist
  (funny): CRACK! the chair breaks under the bear, who sits on the floor looking
  surprised and then shrugs. Needs: a size check on sit, broken state.
  Mechanism: fit. (extend sit)

## 3. Biting and eating the wrong thing

- "The vampire bites the tree." (funny) Fangs stuck in the trunk for two
  seconds; arms and legs push against the bark in the pull pose with a shake,
  then he pops free, falls on his back and says "BLAH!". Today: the tree gets
  a bite taken out of it like food. Needs: hold pose at target, small shake,
  pop puff, fall. Mechanism: stuck-and-struggle. (new)
- "The beaver bites the rock." (funny) A CLONK, the beaver's teeth chatter
  (shiver), it rubs its jaw; the rock is not even scratched. Needs: shiver on
  actor, bubble. Mechanism: bounce-off. (extend bite)
- "The goat eats the hat." (funny) The hat goes down in one gulp, the goat
  burps, and the hat pops back out onto the goat's own head, a bit squashed.
  Needs: re-spawn worn, scale 0.8. Mechanism: pop/burst. (extend eat)
- "The bee bites the balloon." (funny) POP! with confetti, and the bang
  spins the bee round and round, dizzy. Needs: explode
  on balloon, spin on actor. Mechanism: pop/burst. (extend bite)
- "The crocodile bites the puffer fish." (funny) The puffer fish puffs up to
  twice its size inside the open mouth, the crocodile cannot close its jaw, and
  spits it out: "Ptooey!" (the gulp line exists). Needs: grow target, held
  mouth. Mechanism: fit. (extend bite)
- "The mouse eats the cheese." (funny) The cheese is bigger than the mouse;
  it eats the lot, ends up round as a ball and rolls off the stage. Needs:
  widen scale, roll gait. Mechanism: spin-out. (extend eat)
- "The giant eats the cookie." (funny) Too small: the giant pinches it, it is
  gone in one tiny bite, he looks at his empty hand with a sad face and says
  "More?". Needs: size check, pinch pose. Mechanism: fit. (extend eat)
- "The puddle freezes. The dog licks the puddle." (funny) Tongue stuck to the
  ice; the dog pulls with all four legs, pops free with a "thwip" and sits down
  hard. Needs: frozen-target check, hold, pop. Mechanism: stuck-and-struggle.
  (new)

## 4. Magic on the wrong target

- "The wizard casts a spell on the rock." (funny) Rocks cannot be enchanted:
  the sparks bounce straight back and the wizard's hat turns into a flower.
  Needs: bounce spray, swap worn hat for a flower. Mechanism: bounce-off.
  (extend glow)
- "The witch zaps the mirror." (funny) The bolt reflects: a flash, the witch
  blinks, her face goes sooty black for two seconds and her hat is crooked.
  Needs: reflect on mirror kind, tint. Mechanism: bounce-off. (extend zot)
- "The fairy shrinks the elephant." (amazing) The elephant shrinks to mouse
  size, trumpets a tiny "toot" in the smallest bubble, and any mouse on stage
  looks huge beside it. Needs: shrink on target, bubble size by scale.
  Mechanism: fit. (extend shrink)
- "The wizard casts a spell on the cloud." (funny) The cloud rains only on the
  wizard and follows him wherever he walks. Needs: cloud follows actor, local
  rain. Mechanism: chase-reversal. (new)
- "The witch turns the prince into a frog." (funny) Works today. Twist: the
  frog keeps the crown, which is far too big and slides down over its eyes.
  Needs: keep worn items on turn into, oversize draw. Mechanism: fit.
  (extend turn into)
- "The wizard levitates the cow." (funny) The cow floats up with its legs
  paddling as if swimming and a "MOO?" bubble, then lands softly. Needs: swim
  pose while floating. Mechanism: plain. (extend float)
- "The fairy enchants the broomstick." (amazing) The broomstick sweeps back
  and forth by itself with little dust puffs, and the witch walks after it.
  Needs: prop move task, puffs. Mechanism: plain. (new)

## 5. Weather meets things

- "It is windy. The girl holds the umbrella." (funny) The umbrella lifts her
  off the ground and she floats across the stage, feet kicking. Needs: wind
  check on held umbrella, float with drift. Mechanism: plain. (new)
- "It rains on the robot." (funny) Sparks, a shiver, "ERROR" in a square
  bubble, and the robot runs under the nearest tree. Needs: weather hook per
  kind, run to shelter. Mechanism: sneeze/shiver. (new)
- "The lightning zaps the tree." (amazing) zap maps to zot. The tree glows,
  all its leaves fall as leaf particles, then they grow back one by one.
  Needs: leaf particle, regrow. Mechanism: pop/burst. (extend zot)
- "It snows on the lion." (funny) The mane fills with snow until the lion is
  a white ball, then it shakes it all off onto whoever stands nearest. Needs:
  snow build-up draw, shake, splatter. Mechanism: sneeze/shiver. (new)
- "The sun shines on the ice dragon." (funny) The ice dragon drips, sweats,
  shrinks a little and hides under the cloud. Needs: melt by weather, hide.
  Mechanism: melt/puddle. (extend melt)
- "The cloud rains on the flower." (poignant) The flower grows a size and
  turns its head to follow the sun. Today: water makes a planted thing grow.
  Needs: rain as water, turn to sun. Mechanism: plain. (extend water)

## 6. Animals meet objects

- "The fish rides the bike." (funny) The fish flops on the seat, the bike
  wobbles more and more and tips into the pond with a splash. Needs: wobble,
  water search, splash. Mechanism: splash. (extend ride)
- "The elephant sits on the balloon." (funny) POP! and the elephant shoots
  straight up in fright with a BOING. Needs: sit size check, explode, boing.
  Mechanism: pop/burst. (extend sit)
- "The cat pushes the cup off the table." (funny) The real cat move: the cup
  falls, cracks, and the cat looks straight at the child with a silly face.
  Needs: push off edge, fall for props, face. Mechanism: plain. (extend push)
- "The woodpecker pecks the robot." (funny) peck maps to bite. CLANG! and the
  woodpecker vibrates with crossed eyes. Needs: metal check, shiver on actor.
  Mechanism: bounce-off. (extend bite)
- "The monkey plays the drum." (funny) Drum beats with music notes, and
  everyone on stage starts dancing to it. Needs: play with instrument target,
  dance all. Mechanism: plain. (extend play)
- "The skunk hides in the car." (funny) A green PFFT puff fills the car and
  everyone inside jumps out holding their noses. Needs: green puff, exit all.
  Mechanism: pop/burst. (new)
- "The turtle races the rabbit." (poignant) The rabbit sprints ahead, lies
  down under a tree and sleeps; the turtle plods on and wins: "I won!"
  Needs: kind rule in race, sleep stop. Mechanism: chase-reversal. (extend race)
- "The chameleon sits on the rainbow." (amazing) The chameleon cycles through
  every colour of the rainbow, then settles on a sparkly one. Needs: colour
  cycle. Mechanism: plain. (extend sit)

## 7. Size mismatches

- "The giant rides the bike." (funny) Knees up by his ears, wheels squashed
  flat, three turns of the pedals and CRACK! the bike breaks. Needs: size
  check on ride, squash draw, broken state. Mechanism: fit. (extend ride)
- "The mouse scares the elephant." (funny) The elephant leaps onto the
  nearest chair or table, trunk up, "EEK!", and shivers up there. Needs: jump
  onto nearest prop, shiver. Mechanism: chase-reversal. (extend scare)
- "The giant hugs the mouse." (poignant) The giant kneels, lifts the mouse on
  one finger and holds it to his cheek; tiny hearts. Needs: kneel on size gap,
  finger hold point. Mechanism: fit. (extend hug)
- "The ant carries the apple." (amazing) The ant lifts the apple overhead,
  wobbles under it and walks off very slowly. Today: carry works, no wobble.
  Needs: wobble sway, slow gait by size gap. Mechanism: fit. (extend carry)
- "The baby rides the dinosaur." (amazing) The dinosaur lowers its head like
  a ramp, the baby climbs up and sits between the spines, and the dinosaur
  steps very carefully. Needs: ramp pose, slow gait. Mechanism: plain.
  (extend ride)
- "The giant sits in the car." (funny) The car squashes flat, his head comes
  out through the roof, and he drives off with the car round his waist like a
  skirt. Needs: squash draw, car worn. Mechanism: fit. (extend sit)

## 8. Monsters and people

- "The ghost hugs the boy." (poignant) The ghost's arms pass right through;
  it droops, sad; the boy hugs the air where it stands anyway and the ghost
  smiles; one heart. Needs: pass-through draw, face change. Mechanism: plain.
  (extend hug)
- "The vampire looks at the mirror." (poignant) No reflection: the mirror
  shows an empty frame and he looks sad; the girl paints his picture and shows
  him, and he beams. Needs: mirror draw rule, picture prop. Mechanism: plain.
  (new)
- "The zombie dances with the princess." (funny) Mid-dance the zombie's arm
  drops off; he picks it up and keeps dancing with it over his head. Needs:
  detachable part draw. Mechanism: plain. (extend dance)
- "The werewolf looks at the moon." (amazing) The moon rises, the scene goes
  dark, the werewolf howls (roar) and his fur grows thicker. Needs: night on
  look, grow fur. Mechanism: plain. (extend look)
- "The mummy runs." (funny) A bandage unwinds behind it right across the
  stage, until it stands as a skinny man in a wrap, blushing. Needs: trailing
  strip draw. Mechanism: spin-out. (extend run)
- "The kraken hugs the ship." (amazing) Eight arms wrap the ship, lift it out
  of the sea, set it gently on the beach, and wave bye. Needs: lift arc,
  arm wrap draw. Mechanism: plain. (extend hug)

## 9. Vehicles and places

- "The elephant rides the scooter." (funny) The scooter squashes to the
  ground; the elephant pushes with one foot, moves ten pixels, and stops.
  Needs: size check, squash draw. Mechanism: fit. (extend ride)
- "The boat drives on the road." (funny) It scrapes along with sparks and a
  horrible noise bubble ("SCREEE"), everyone winces, and it sighs with relief
  when it reaches the pond. Needs: spark trail. Mechanism: plain. (extend drive)
- "The train goes into the cave." (amazing) The train disappears into the
  dark with its headlight glowing, and comes out at the far side of the stage.
  Needs: hidden travel, glow dot. Mechanism: plain. (extend enter)
- "The rocket flies to the moon." (amazing) The rocket climbs, the scene goes
  to night, the moon grows huge, the rocket perches on it and plants a tiny
  flag. Needs: sky target, moon grow, flag spawn. Mechanism: plain. (extend fly)
- "The bus goes into the pond." (funny) A splash, then the bus floats like a
  boat and fish peer in through its windows. Needs: float state for vehicles.
  Mechanism: splash. (extend enter)
- "The car climbs the tree." (funny) Halfway up it sticks, wheels spinning
  with smoke puffs, then drops back with a bounce. Needs: hold at height,
  wheel spin. Mechanism: stuck-and-struggle. (extend climb)

## 10. Water, fire and ice

- "The snow queen hugs the fire dragon." (funny) A cloud of steam, both jump
  back: the queen a little melted, the dragon a little blue. Needs: steam
  burst, tint both. Mechanism: melt/puddle. (extend hug)
- "The penguin sits on the volcano." (funny) Its bottom gets hot: a squawk, a
  leap, and it slides on its belly down the slope into the sea. Needs: hot
  check, belly slide to water. Mechanism: splash. (extend sit)
- "The ice dragon breathes fire." (funny) It cannot: out comes a FREEZE puff
  that freezes its own nose, and it shivers and shakes it off. Needs: kind
  check, self-freeze, shake. Mechanism: sneeze/shiver. (extend breathe fire)
- "The elephant drinks the pond." (amazing) The pond shrinks to a puddle as
  it drinks, the fish flop, then the elephant sprays it all back out of its
  trunk. Needs: scale water, spray. Mechanism: splash. (extend drink)
- "The fire dragon swims in the lake." (funny) The lake bubbles like soup,
  steam everywhere, and the frogs hop out. Needs: steam, hop out. Mechanism:
  splash. (extend swim)
- "The puddle freezes. The boy slides on the puddle." (funny) He slides
  right across, spins twice and ends up sitting. Needs: frozen check on slide,
  spin. Mechanism: spin-out. (extend slide)

## 11. Sounds and speech

- "The mouse roars." (funny) A huge ROAR! bubble from the tiny mouse; the
  lion jumps and hides behind the tree. Needs: bubble size from word not
  scale, nearest big creature reacts. Mechanism: chase-reversal. (extend roar)
- "The lion sings." (poignant) A soft lullaby: every small animal on stage
  comes over, curls up against the lion and falls asleep. Needs: gather and
  sleep. Mechanism: plain. (extend sing)
- "The robot sings." (funny) Square notes, "BEEP BOOP LA", and any lamp on
  stage flickers in time. Needs: note shape, lamp flicker. Mechanism: plain.
  (extend sing)
- "The parrot copies the pirate." (funny) The parrot repeats the pirate's
  last bubble in a small bubble, then again; the pirate says "Stop that!" and
  the parrot says "Stop that!". Needs: last bubble memory. Mechanism: plain.
  (extend copy)
- "The boy shouts in the cave." (amazing) An echo: the bubble repeats three
  times from the cave, smaller and fainter each time. Needs: echo bubbles.
  Mechanism: plain. (extend shout)

## 12. Poignant moments

- "The sad giant gives the flower to the mouse." (poignant) The giant kneels;
  the flower is taller than the mouse, which hugs the stem; the giant's face
  goes from sad to happy. Needs: kneel on size gap. Mechanism: fit.
  (extend give)
- "The dog waits at the door. The boy comes in." (poignant) The dog sits
  facing the door, tail still, the light dims a little as time passes; when
  the boy comes in the dog runs to him and jumps up with hearts. Needs: wait
  keeps facing, reunion on enter. Mechanism: plain. (extend wait)
- "The yeti melts. The girl gives the umbrella to the yeti." (poignant) Under
  the umbrella the drips stop and the yeti rises halfway back up with a small
  smile. Needs: melt reverse under shade. Mechanism: melt/puddle. (extend melt)
- "The old dog sleeps. The boy sits with the dog." (poignant) The boy sits
  with a hand on the dog, and the dog's tail wags once in its sleep. Needs:
  hand-on pose, single wag. Mechanism: plain. (extend sit)
- "The little bird falls off the tree. The big bird catches the little bird."
  (poignant) The small one tumbles, the big one swoops and catches it on its
  back, and carries it up again. Needs: catch in flight exists; carry up.
  Mechanism: plain. (extend catch)
- "The ghost waves at the boy." (poignant) The boy cannot see it; the ghost
  waves, droops; then the dog sees it and wags, and the ghost smiles. Needs:
  unseen rule, dog reaction. Mechanism: plain. (extend wave)
- "The robot cries." (poignant) A robot cannot cry: one bolt-shaped tear and
  "Does not compute"; the girl hugs it and it glows warm. Needs: tear shape,
  glow on hug. Mechanism: plain. (extend cry)
- "The lion hugs the mouse." (poignant) The lion lies down so the mouse can
  reach, and the mouse hugs its nose. Needs: lie down on size gap. Mechanism:
  fit. (extend hug)
- "The robot gives the flower to the girl." (poignant) The robot holds it out
  stiffly, the girl takes it, and the robot's chest light turns pink. Needs:
  tint part. Mechanism: plain. (extend give)

## 13. Amazing moments

- "The whale lifts the boat." (amazing) The whale surfaces under the boat,
  lifts it high on its back with a spout of water, the people on board cheer,
  and it sets them down gently. Needs: lift arc, spout spray. Mechanism:
  splash. (extend lift)
- "The fire dragon breathes fire on the lamp." (amazing) Every lamp on stage
  lights in a chain, one after another, and the scene turns warm. Needs: lit
  chain, warm tint. Mechanism: plain. (extend breathe fire)
- "The wizard turns the rain into butterflies." (amazing) Each raindrop
  becomes a butterfly that flutters up, and the sky clears. Needs: butterfly
  particle, weather swap. Mechanism: swap-places. (new)
- "The fairy dances on the flower." (amazing) Every step sprouts a new
  flower, leaving a trail of flowers across the stage. Needs: spawn on step.
  Mechanism: plain. (extend dance)
- "The phoenix cries." (amazing) Its tears heal: anything broken nearby is
  fixed with a glow. Needs: fix nearby, glow. Mechanism: plain. (extend cry)
- "The octopus plays the drum." (amazing) Eight arms drum a roll, notes fill
  the sky and the fish leap out of the water in time. Needs: arm draw, timed
  leaps. Mechanism: plain. (extend play)
- "The giant lifts the house." (amazing) The giant lifts the whole house
  overhead; people wave from the windows; he sets it down one step over.
  Needs: lift scenery overhead, window wave. Mechanism: fit. (extend lift)
- "The pegasus carries the princess to the castle." (amazing) It flies up
  across the stage with the moon behind them and lands on the castle tower.
  Needs: fly with rider, land on scenery top. Mechanism: plain. (extend carry)

## 14. Idle habits: what animals do on their own when nothing is asked

Dave's own (2026-12-30): "the dog chases its tail. when the dog is sleeping,
have it dream and scratch itself." and "when sleeping have the cat open one eye
and have it follow anyone who moves past it." These play while a creature
stands idle or sleeps, unasked, so a child who pauses to think sees the stage
is alive. Each is a small rule on the idle or sleep pose, not a verb.

Built 2026-12-30 (CHANGELOG, tests/habits.test.js), all ten, with these
narrowings for now: the one-eye peek draws only on the cat (the kitten
is drawn by another routine); the monster peeks while standing, not from
a hiding place; the dream bubble is words, not a small picture.

- The dog chases its tail (funny): idle for a while, the dog spots its tail,
  spins after it three or four turns, flops down dizzy, gets up as if nothing
  happened. Also the cat, the fox and anything with a tail, less often.
  Needs: spin pose on idle timer, dizzy stars. Mechanism: spin-out. (new)
- The sleeping dog dreams and scratches (funny): a dream bubble over the
  sleeping dog shows a tiny bone or cat; one back leg kicks in its sleep, then
  it scratches behind its ear and settles. Needs: dream bubble with a small
  picture, kick and scratch on the sleep pose. Mechanism: plain. (new)
- The sleeping cat opens one eye (funny): anyone who walks past a sleeping cat
  is tracked by one open eye, which shuts again once they are gone. A face
  rule on the sleep pose, so any other sleeper can have it later. Needs: one-eye
  face, look-at while asleep. Mechanism: plain. (new)
- The cat washes its face (funny): idle, the cat licks a paw and wipes its
  face, then its ear. Mechanism: plain. (new)
- The horse flicks its tail at flies (funny): idle, a fly circles the horse,
  the tail swishes, the fly comes back, a stamp sends it off. Mechanism:
  plain. (new)
- The frog catches a passing fly (amazing): a fly drifts past the idle frog,
  the tongue shoots out and in, gulp, a small happy blink. Mechanism: plain.
  (new)
- The bird preens and shakes (funny): idle, feathers ruffle, a feather drifts
  down. Mechanism: plain. (new)
- The sleeping dragon snores smoke rings (amazing): each snore puffs a smoke
  ring that floats up; a child who types "The dragon sleeps." gets a show.
  Mechanism: plain. (extend sleep)
- The monster under anything peeks (funny): a sleeping or hiding monster
  peeks out with two eyes when the stage goes quiet, ducks back when anyone
  turns. Mechanism: plain. (new)
- The sleeping princess or prince snores a tiny "zzz" that drifts into a
  dream bubble of whoever last hugged them (poignant). Mechanism: plain. (new)

## 15. Keep doing it and see what happens

Built first: eating in sentence after sentence fattens the eater, and the
tenth meal launches it like a let-go balloon (D51). The same shape fits other
things a child will type again and again; each has a slow build and a pay-off
at the tenth, so the reward is for persistence.

Built 2026-12-30 (CHANGELOG, tests/keep_doing.test.js), all ten, with these
narrowings for now: the ant carries the crumb to the nearer edge and the
character pops back to size there, not on the ant's back; the trip is a
roll and then a fall, no dizzy stars; the floating huggers rise about 70 px;
the satellite dish stays on the ball afterwards; the fallen letters pile in
rows of four; the shout pay-off is in the shout verb only (a loud say does
not count); running wears a darkening rut, not a trench. Dave's tower rules
(D54) were built with this group.

Candidates:

- Jumping again and again (funny): each jump a little higher; the tenth goes
  off the top of the stage, a pause, and the jumper drops back with a
  parachute (or a flapping hat) and lands with a bounce. (new)
- Growing again and again (amazing): past a point the head pokes above the
  stage top and only the legs show; the tenth grow and the giant steps off
  the stage with one foot, the ground shakes, everything else bounces. (new)
- Shrinking again and again (funny): the tenth shrink makes the character
  the size of a crumb; an ant walks up and carries it off, and it comes back
  normal size on the ant's back, waving. (new)
- Shouting or roaring again and again (funny): each shout bigger letters;
  the tenth blows the hats off everyone, bends the trees and flattens the
  grass, and the shouter is hoarse: the next bubble is a whisper. (new)
- Spinning again and again (funny): faster each time; the tenth drills the
  spinner into the ground to the waist, and it climbs out with a puff. (new)
- Running back and forth again and again (funny): a worn path appears, then
  a trench; the tenth run and the runner trips on the groove and rolls to a
  stop, dizzy. (new)
- Hugging the same one again and again (poignant): the hugged one's face
  goes from happy to squashed; the tenth hug and both float up a little on
  hearts and come down together. (new)
- Kicking or throwing the same ball again and again (amazing): the ball goes
  farther each time; the tenth sails off the stage, a pause, and it comes
  back down with a satellite dish on it. (new)
- Sleeping again and again (funny): each nap longer snores; the tenth and
  the sleeper floats in its dream bubble above the bed until a sound wakes
  it with a bump. (new)
- Saying the same word again and again (funny): the word's letters start
  falling out of the bubble and piling up on the ground; the tenth and the
  pile topples onto the speaker. (new)

## 16. Very strange combinations: general rules for the pairings nobody planned

Dave: "and for very strange combinations, see what you can come up with for
what happens." A child will type things no list can cover (the cake sings,
the ant picks up the house, the boy drinks the rock), so these are rules
about kinds of mismatch rather than named pairs. Each one is a small, kind
surprise and the plain action still happens underneath.

- A thing that is told to act wakes up (funny): a rock, a cake, a house or a
  tree told to jump, walk, dance, sing or sleep does it and, the first time,
  gets a face, sparkles and a line that fits the verb ("Whee!", "Here I
  go!", "Boogie!", "La la!", "Zzz...", "Ta-da!").
- A thing that is talked to answers (funny, a little poignant): the rock
  wakes, turns to the speaker and says one of "...hello?", "Did you just
  talk to me?", "I am a rock. I do not talk much.", "Oh! Hi!", "Nobody ever
  talks to me.", "Hello yourself!".
- A meal far too big comes back up (funny): the boy eats the house, the dog
  eats the sun, the rock eats the tree: the meal is swallowed, the eater
  swells and wobbles, BURPs it back out beside itself, and says "Excuse me."
  While the sun is swallowed the stage is night.
- Drinking something hard (funny): the boy drinks the rock: "Clunk.", the
  rock is put down, the boy looks silly.
- A tiny lifter (amazing): the ant picks up the house: "Hnnngh!", a shake,
  then up it goes with sparkles and "So strong!", the ant proud.
- Sitting on something tiny and alive (funny): the boy sits on the ant: the
  ant scoots aside with a "Squeak!", the boy lands on the ground, "Oof."
- Eating yourself (funny): "Ow!", a sad face, then a silly one.
- A creature that cannot fly tries to (amazing): the cow flies: up like a
  balloon with "Wheee!", a drift across the sky, a gentle landing, "Phew."
- Swimming on dry land (funny): the boy swims: a flail, "Splash?", then
  "Where is the water?"
- An animal or the baby at the wheel (funny): the cat drives the car: "BEEP
  BEEP!" and the car zigzags all the way.
- Planting a creature (funny): the boy plants the dog: the dog is planted,
  then pops back out of the ground with a "Pfft." A seed stays planted.

Built 2026-12-30 (all of the above, behind the Surprises switch; tests in
tests/strange.test.js). Example sentences: The rock jumps. The tree walks.
The cake sings. The boy talks to the rock. The boy eats the house. The dog
eats the sun. The boy drinks the rock. The ant picks up the house. The boy
sits on the ant. The boy eats the boy. The cow flies. The boy swims. The
cat drives the car. The baby drives the car. The boy plants the dog.

## Mechanisms

Ten shared mechanisms. Build one and several candidates come with it.

- stuck-and-struggle (5): hold the actor at the target, shake, pop free with a
  puff, fall. Vampire bites tree, dog licks frozen puddle, cat up the tree,
  dog in the hole, car up the tree.
- bounce-off (6): the action rebounds on the actor or lands with a bonk.
  Dog on the bed, ball on the dog's nose, beaver bites rock, spell on the rock,
  zap on the mirror, woodpecker on the robot.
- pop/burst (5): explode or a puff burst with a chain effect on the actor.
  Goat and hat, bee and balloon, lightning and tree, elephant on balloon,
  skunk in the car.
- chase-reversal (5): the small or chased one turns the tables. Cat chases
  dog, cloud follows wizard, turtle beats rabbit, mouse scares elephant,
  mouse roars.
- melt/puddle (3): melt by heat or shade, and the reverse. Ice dragon in the
  sun, snow queen and fire dragon, yeti and umbrella.
- fit, too big or too small (14): a size check changes the pose or breaks
  the thing. Monster under bed, bear on chair, crocodile and puffer fish, giant
  and cookie, fairy shrinks elephant, crown on frog, giant on bike, giant hugs
  mouse, ant and apple, giant in car, elephant on scooter, giant gives flower,
  lion hugs mouse, giant lifts house.
- splash (8): a water landing with spray, plus what climbs out. Ball into
  pond, knight into water, fish on bike, bus in pond, penguin into sea,
  elephant drinks pond, fire dragon in lake, whale lifts boat.
- sneeze/shiver (5): a shake that throws something off or out. Dragon
  hiccups, dog shakes paint, robot in rain, lion shakes snow, ice dragon
  freezes its nose.
- spin-out (5): a roll, spin or slow tip. Robot's head spin, ladder tips,
  mouse rolls, mummy unwinds, boy on the ice.
- swap-places (2): one thing becomes or replaces another. Frog to prince,
  rain to butterflies.
- plain (33): poses, bubbles, particles, arcs and scaling the engine already
  has, composed in a new way; no shared mechanism needed.

Totals: 111 candidates: 67 funny, 18 poignant, 26 amazing (sections 14 and 15
added 2026-12-30 from Dave's idle-habit ideas and the eating rule).

Words the examples need that the app lacks today: kiss (verb). Words Dave's
example and the brief mention that the app lacks: teeth (the vampire has fangs
as a drawn feature, not a word), snowman, fire as a thing (only breathe fire),
ice as a thing (frozen is a state), sneeze, magnet, sting (only the form "stung"
is known, as a past form of bite); candle is a synonym of lamp.
