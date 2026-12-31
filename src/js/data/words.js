// Adjectives, adverbs, prepositions, small words, synonyms, compounds, the
// word wall and the grade lists. Loads after nouns.js and verbs.js.
(function () {
  var SM = globalThis.SM = globalThis.SM || {};
  var data = SM.data = SM.data || {};

  // "a b c" -> { a: value, b: value, c: value }
  function table(words, value) {
    var out = {};
    words.split(" ").forEach(function (word) { out[word] = value; });
    return out;
  }

  // ---------- parts of a character or thing that can be described ----------

  data.parts = {
    shirt: "shirt", "t-shirt": "shirt", top: "shirt", pants: "pants", trousers: "pants",
    shorts: "pants", jeans: "pants", dress: "dress", skirt: "dress", hat: "hat", cap: "hat",
    shoe: "shoes", shoes: "shoes", boot: "shoes", boots: "shoes", socks: "shoes",
    coat: "coat", jacket: "coat", scarf: "scarf", gloves: "gloves", glasses: "glasses",
    backpack: "backpack", cape: "cape",
    hair: "hair", eyes: "eyes", skin: "skin", fur: "fur", feathers: "fur", scales: "fur",
    face: "skin", head: "head", hand: "hand", hands: "hand", foot: "foot", feet: "foot",
    nose: "nose", ears: "ears", tail: "tail", wing: "wings", wings: "wings",
    beard: "beard", mane: "mane", horn: "horns", horns: "horns", trunk: "trunk",
    shell: "shell", wheels: "wheels", roof: "roof", door: "door", wall: "wall",
    leaves: "leaves", stem: "stem", sail: "sail"
  };

  // ---------- adjectives ----------

  data.sizes = {
    big: 1.4, little: 0.7, tiny: 0.5, huge: 1.9, giant: 2.3, tall: 1.3, short: 0.8, long: 1.3,
    large: 1.4, small: 0.7, wee: 0.5, mini: 0.5, enormous: 1.9, gigantic: 1.9
  };

  // feeling word -> face; the other words for them are in the synonyms
  data.feelings = {
    happy: "happy", sad: "sad", angry: "angry", mad: "angry", scared: "scared", shy: "shy",
    sleepy: "sleepy", tired: "sleepy", surprised: "surprised", excited: "excited",
    silly: "silly", proud: "proud", grumpy: "grumpy", brave: "brave"
  };

  data.shades = table("light dark pale bright deep dull", 1);

  data.colourWords = ("red orange yellow green blue purple pink brown black white grey gray " +
    "gold tan blonde blond ginger auburn teal lime silver navy cream skyblue").split(" ");

  data.patterns = {
    spotted: "spots", striped: "stripes", fluffy: "fluffy", shiny: "shiny",
    sparkly: "sparkly", muddy: "muddy", wet: "wet", dry: "dry"
  };

  data.states = {};
  ("hungry full hot cold sick dirty clean broken old young loud quiet fast slow strong " +
    "invisible").split(" ").forEach(function (word) { data.states[word] = word; });

  data.amounts = {
    many: 4, some: 3, few: 2, all: "all", no: 0, more: 1, another: 1, every: "all",
    both: 2, lots: 5, "lots of": 5, each: "all", "all of": "all", "both of": 2,
    // "the other dog": one that is not the one just named (D72)
    other: "other"
  };

  // ---------- picking words (D72) ----------

  // "the biggest dog", "the smallest one": the largest or smallest of them
  data.superlatives = {
    biggest: "max", largest: "max", hugest: "max", tallest: "max", longest: "max",
    smallest: "min", littlest: "min", tiniest: "min", shortest: "min"
  };
  // "the first dog", "the last one": by the order they came on the stage
  data.ordinals = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, last: -1 };

  // ---------- group words (D72) ----------

  // "all the animals", "the children", "every toy", "three animals": a group
  // word stands for every thing on the stage that passes its test, and
  // puts a few of them on when there are none. Each word says which area
  // of the word wall it belongs to.
  var PLANT_WORDS = table("tree bush flower garden grass log seed vine cactus", 1);
  var PET_WORDS = table("dog cat rabbit hamster mouse fish bird parrot turtle frog goldfish bunny puppy kitten", 1);
  var BUG_WORDS = table("bug bee ant spider butterfly ladybug worm beetle fly caterpillar snail moth grasshopper cricket firefly dragonfly mosquito wasp", 1);
  data.groups = {};
  function group(words, area, test) {
    words.split(" ").forEach(function (word) {
      data.groups[word] = { area: area, test: test, plural: /s$/.test(word) || word === "people" || word === "children" };
    });
  }
  group("people person persons", "People", function (def) { return !!def.person; });
  group("children kids", "People", function (def) { return !!(def.person && def.child); });
  group("grown-ups grown-up grownups grownup adults adult", "People", function (def) { return !!(def.person && !def.child); });
  group("animals animal", "Animals", function (def) { return !!def.animal; });
  group("pets", "Animals", function (def, kind) { return !!(def.animal && PET_WORDS[kind]); });
  group("birds", "Animals", function (def) { return def.family === "bird"; });
  group("bugs bug insects insect", "Animals", function (def, kind) { return !!(def.animal && BUG_WORDS[kind]); });
  group("monsters", "Monsters and magic", function (def) { return !!def.monster; });
  group("things thing stuff", "Toys and things", function (def) { return def.family === "prop" || def.family === "vehicle"; });
  group("toys", "Toys and things", function (def) { return !!def.toy; });
  group("food foods snacks snack treats treat", "Food and drink", function (def) { return !!(def.edible || def.drinkable); });
  group("vehicles vehicle", "Vehicles", function (def) { return def.family === "vehicle"; });
  group("plants plant", "Plants", function (def, kind) { return !!PLANT_WORDS[kind]; });
  group("clothes clothing", "Clothes", function (def) { return !!def.wearable; });

  // ---------- adverbs ----------

  data.adverbs = {
    // manner
    // manner: the word in "manner" goes on the command and shows on the stage:
    // speed, bounce, face and pose (D81)
    quickly: { speed: 1.8, manner: "quickly" }, fast: { speed: 1.8, manner: "quickly" },
    slowly: { speed: 0.5, manner: "slowly" },
    quietly: { speed: 0.8, quiet: true, manner: "quietly" }, loudly: { loud: true, manner: "loudly" },
    happily: { face: "happy", manner: "happily" }, sadly: { face: "sad", speed: 0.8, manner: "sadly" },
    angrily: { face: "angry", manner: "angrily" }, sleepily: { face: "sleepy", speed: 0.6, manner: "sleepily" },
    carefully: { speed: 0.7, manner: "carefully" }, clumsily: { trip: true }, proudly: { face: "proud", manner: "proudly" },
    sneakily: { speed: 0.6, face: "silly", sneak: true }, wildly: { speed: 1.5, face: "silly" },
    gently: { speed: 0.7, gentle: true }, bravely: { face: "brave" }, politely: { bow: true },
    // direction and place
    up: { dir: "up" }, down: { dir: "down" }, left: { dir: "left" }, right: { dir: "right" },
    away: { dir: "away" }, back: { dir: "back" }, forward: { dir: "forward" },
    backward: { dir: "back" }, here: { dir: "here" }, there: { dir: "there" },
    home: { home: true }, around: { dir: "around" }, inside: { dir: "inside" },
    outside: { dir: "outside" },
    // D80: a side of the stage
    "on the left": { side: "left" }, "on the right": { side: "right" },
    // time and order
    again: { repeat: true }, now: { order: "now" }, then: { order: "then" },
    suddenly: { cut: true }, first: { order: "first" }, next: { order: "next" },
    finally: { order: "finally" }, twice: { times: 2 }, together: { together: true },
    later: { order: "later", wait: 2 }, soon: { order: "later", wait: 1 },
    once: { times: 1 }, meanwhile: { parallel: true }, forever: { keep: true },
    // degree
    very: { degree: 2 }, too: { degree: 2 }
  };

  // Time phrases (D76), each read as one word: how many times ("three
  // times", "again and again"), how long ("for five seconds", "for a
  // while"), how long before ("a moment later", "after a while"), at the same
  // time, and forever. Not on the word wall: they are made of wall words.
  // Nothing lasts or waits longer than 20 seconds.
  var timePhrases = data.timePhrases = {
    "again and again": { times: 3 }, "over and over": { times: 3 }, "over and over again": { times: 3 },
    "one more time": { repeat: 1 }, "a few times": { times: 3 }, "a couple of times": { times: 2 },
    "many times": { times: 5 }, "lots of times": { times: 5 },
    "for a second": { seconds: 1 }, "for a moment": { seconds: 1 }, "for a bit": { seconds: 2 },
    "for a little while": { seconds: 2 }, "for a few seconds": { seconds: 3 }, "for a while": { seconds: 4 },
    "for a long time": { seconds: 8 }, "for a long while": { seconds: 8 }, "for ages": { seconds: 8 },
    "for a minute": { seconds: 20 },
    "a second later": { wait: 1 }, "a moment later": { wait: 1 }, "a bit later": { wait: 2 },
    "a little later": { wait: 2 }, "a few seconds later": { wait: 3 }, "a while later": { wait: 4 },
    "a long time later": { wait: 8 }, "much later": { wait: 6 },
    "after a second": { wait: 1 }, "after a moment": { wait: 1 }, "after a bit": { wait: 2 },
    "after a few seconds": { wait: 3 }, "after a while": { wait: 4 }, "after a long time": { wait: 8 },
    "at the same time": { parallel: true }, "at the very same time": { parallel: true },
    "for ever": { keep: true }, "all the time": { keep: true },
    "once upon a time": { story: true }
  };
  var countWords = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
    "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];
  countWords.forEach(function (word, at) {
    var count = at + 1;
    [word, String(count)].forEach(function (said) {
      var unit = count === 1 ? "second" : "seconds";
      timePhrases[said + (count === 1 ? " time" : " times")] = { times: count };
      timePhrases["for " + said + " " + unit] = { seconds: count };
      timePhrases[said + " " + unit + " later"] = { wait: count };
      timePhrases["after " + said + " " + unit] = { wait: count };
    });
  });

  // ---------- small words ----------

  data.determiners = table("a an some another one", "indef");
  "the this that these those my your his her its their our every".split(" ").forEach(function (word) {
    data.determiners[word] = "def";
  });

  data.pronouns = {
    i: { speaker: true }, me: { speaker: true }, you: { listener: true },
    he: { gender: "m" }, him: { gender: "m" }, she: { gender: "f" }, her: { gender: "f" },
    it: { thing: true }, we: { plural: true }, us: { plural: true },
    they: { plural: true }, them: { plural: true },
    // whole-stage words (D72): everyone is every creature, everything is
    // every thing and creature; nobody and nothing pick no one at all
    everyone: { all: true }, everybody: { all: true }, everything: { every: true },
    nobody: { none: true }, "no one": { none: true }, nothing: { none: true },
    someone: { any: true }, somebody: { any: true }, anyone: { any: true }, anybody: { any: true },
    something: { any: true, thing: true }, anything: { any: true, thing: true },
    // "the others", "the rest", "everyone else": the ones not just named
    others: { rest: true }, "the rest": { rest: true },
    // "both": the last two
    both: { two: true },
    // "hug each other": each does it to the other
    "each other": { reciprocal: true }, "one another": { reciprocal: true }
  };

  data.prepositions = table("to at by in into on off under over behind between through " +
    "across around up down with toward towards near past along from onto upon inside " +
    "outside above below underneath beneath after before beside wearing wears wear wore", 1);
  ["out of", "in front of", "next to", "away from", "far from"].forEach(function (word) {
    data.prepositions[word] = 1;
  });

  // prepositions that can start a part phrase inside a noun phrase
  data.partPrepositions = table("in with wearing wears wear wore on", 1);

  data.conjunctions = table("and then but or so because while until when if after before as", 1);
  // D79: standing rules and conditions: "Whenever the dog barks, ...", "every time", "unless"
  ["whenever", "unless", "every time", "each time", "any time"].forEach(function (word) {
    data.conjunctions[word] = 1;
  });

  data.numbers = {
    one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
    eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
    seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, "a dozen": 12
  };

  // Words the program never says back in full: swear words and words for
  // private parts, slang and proper (Dave, 2026-12-30: "it should read
  // I read 's**t' as 'ship'"). The child's own text is never changed;
  // only the program's messages mask them.
  data.rude = ("shit shite shitty crap crappy fuck fucking fucker fucked motherfucker damn dammit goddamn hell bitch bitchy " +
    "bastard asshole arsehole ass arse butt butthole bum bugger bollocks bloody wanker wank twat cunt piss pissed pissing " +
    "dick dickhead cock prick penis wiener willy weenie pecker dong knob balls ballsack testicles nuts scrotum " +
    "vagina vulva pussy cooch coochie fanny clit clitoris boobs boobies tits titties breasts nipples " +
    "sex sexy horny porn slut whore hoe skank retard retarded spaz nigger nigga fag faggot dyke tranny kike chink spic wetback " +
    "pee poop poo turd fart puke barf").split(" ");

  data.negations = {
    not: 1, "don't": 1, "doesn't": 1, "didn't": 1, "can't": 1, never: 1,
    "do not": 1, "does not": 1, "did not": 1
  };

  // ---------- synonyms ----------

  // core word: other words for it, separated by commas
  var groups = {
    // people
    "boy": "lad,little boy,young man,laddie,schoolboy",
    "girl": "lass,little girl,young woman,lassie,schoolgirl",
    "baby": "infant,toddler,newborn,babies",
    "kid": "child,kiddo,youngster",
    "man": "mister,gentleman,guy,men",
    "woman": "lady,women,ladies",
    "mom": "mommy,mummy,mum,mama,momma,mother,mam",
    "dad": "daddy,papa,dada,father,pa,pop pop",
    "grandma": "granny,nana,gramma,grandmother,nanny,grammy,nan",
    "grandpa": "grampa,grandfather,granddad,grandad,gramps,poppy",
    "brother": "bro,bubba",
    "sister": "sis,sissy",
    "friend": "buddy,pal,bestie,freind,chum",
    "teacher": "coach,professor,tutor",
    "doctor": "doc,vet,dentist",
    "farmer": "rancher",
    "chef": "baker,cooker",
    "firefighter": "fireman,firewoman,fire fighter,fire man",
    "police officer": "cop,policeman,policewoman,police man,police,sheriff",
    "mail carrier": "mailman,postman,mail man,postie",
    "astronaut": "spaceman",
    "pirate": "buccaneer",
    "king": "emperor",
    "queen": "empress",
    "wizard": "magician,sorcerer",
    "witch": "sorceress",
    "fairy": "fairies,pixie,fairie",
    "clown": "jester",
    "dancer": "ballerina",
    "singer": "popstar",
    "robot": "android,bot",
    "giant": "ogre",
    // monsters and magic
    "monster": "beast,creature,monsta",
    "ghost": "spook,phantom,spirit",
    "dragon": "wyvern",
    "unicorn": "unicorns,uni",
    "dinosaur": "t rex,trex,t-rex,dino,raptor,triceratops",
    "alien": "martian,spacey",
    // animals
    "dog": "puppy,pup,hound,doggy,doggie,pooch,doggo,mutt,puppy dog,doge",
    "cat": "kitten,kitty,kitty cat,pussycat,tabby,meowy",
    "cow": "calf,bull,moo cow,cows",
    "pig": "piggy,piggie,piglet,hog",
    "horse": "horsey,horsie,pony,foal,mare,stallion",
    "sheep": "lamb,ram,lambie",
    "goat": "billy goat,nanny goat",
    "rabbit": "bunny,bunny rabbit,hare,bunnies,bun bun",
    "mouse": "mice,mousey",
    "bear": "bear cub,grizzly,panda,polar bear",
    "lion": "lioness,lion cub",
    "tiger": "tiger cub,leopard,cheetah",
    "elephant": "ellie",
    "giraffe": "girafe",
    "deer": "fawn,reindeer",
    "fox": "foxy",
    "wolf": "wolves",
    "raccoon": "racoon,coon",
    "hippo": "hippopotamus",
    "rhino": "rhinoceros",
    "monkey": "ape,chimp,chimpanzee,gorilla,monkee",
    "frog": "toad,froggy,tadpole",
    "turtle": "tortoise",
    "hamster": "gerbil,guinea pig",
    "bird": "birdie,birdy,birdies,robin,seagull",
    "duck": "ducky,duckie,duckling,goose,geese",
    "chicken": "hen,chick,chickie,chicks",
    "penguin": "pengwin",
    "parrot": "birdbrain",
    "crow": "raven",
    "fish": "fishy,fishie,goldfish,fishes",
    "dolphin": "porpoise",
    "seal": "walrus,sea lion",
    "octopus": "squid,octopi",
    "crab": "lobster",
    "snake": "serpent,snakey",
    "worm": "earthworm,caterpillar",
    "snail": "slug",
    "bee": "bumblebee,honeybee,wasp",
    "butterfly": "moth,butterflies",
    "spider": "tarantula,spidey",
    "ant": "beetle,bug",
    "ladybug": "ladybird",
    // food
    "banana": "nana fruit",
    "grapes": "grape",
    "strawberry": "berry,berries,strawberries",
    "watermelon": "melon",
    "bread": "toast,bun,roll of bread",
    "hot dog": "hotdog,sausage",
    "hamburger": "burger,cheeseburger",
    "cookie": "biscuit,cooky",
    "cake": "cupcake,birthday cake",
    "ice cream": "ice-cream,icecream,popsicle,ice lolly",
    "candy": "sweets,sweet,lolly,lollipop,chocolate,candies",
    "soup": "stew,broth",
    "juice": "soda,pop,lemonade,smoothie",
    // things
    "ball": "balls,football,soccer ball,beach ball,basketball,baseball",
    "box": "crate,carton,chest",
    "bag": "sack,purse,handbag",
    "book": "storybook,story book",
    "balloon": "baloon,balloons",
    "drum": "drums",
    "guitar": "banjo,ukulele",
    "horn": "trumpet,trombone",
    "whistle": "flute",
    "flag": "banner",
    "coin": "money,penny,pennies,nickel,quarter,dime",
    "treasure": "jewels,jewel,gems,gem",
    "present": "gift,prezzie",
    "toy": "plaything,yoyo",
    "doll": "dolly,dollie",
    "teddy bear": "teddy,teddies,teddybear,stuffie",
    "blocks": "block,bricks,brick",
    "puzzle": "jigsaw",
    "pencil": "pen,crayon,marker",
    "letter": "note,postcard",
    "phone": "telephone,cellphone,cell phone,tablet",
    "flashlight": "torch",
    "cup": "mug,glass",
    "bowl": "dish,plate",
    "spoon": "fork",
    "pot": "pan",
    "bucket": "pail",
    "broom": "mop",
    "shovel": "spade",
    "rope": "string",
    "rock": "stone,boulder,pebble,rocks",
    "stick": "twig,branch",
    "wand": "magic wand",
    "seed": "acorn",
    // things to ride or drive
    "bike": "bicycle,tricycle,trike,motorbike,motorcycle",
    "scooter": "skateboard,skates",
    "wagon": "cart,sled,sleigh",
    "car": "auto,automobile,vehicle,race car,taxi,jeep",
    "truck": "lorry,fire truck,dump truck,van",
    "bus": "school bus",
    "train": "choo choo,locomotive",
    "boat": "canoe,raft,rowboat,sailboat,kayak",
    "ship": "submarine",
    "plane": "airplane,aeroplane,jet,helicopter,aircraft",
    "rocket": "spaceship,space ship,rocket ship,ufo",
    // furniture and house
    "chair": "seat,stool,throne,bench",
    "table": "desk",
    "bed": "crib,cot,bunk",
    "couch": "sofa,settee",
    "lamp": "lantern,candle",
    "clock": "alarm clock",
    "bathtub": "bath,tub,bath tub",
    "tent": "teepee",
    "blanket": "quilt,rug,blankie",
    "pillow": "cushion",
    // places
    "house": "home,cottage,cabin,hut,mansion,houses",
    "school": "classroom,library",
    "store": "shop,market,supermarket,mall",
    "barn": "stable,shed",
    "castle": "palace,fort",
    "tower": "lighthouse,skyscraper",
    "cave": "den",
    "road": "street,highway",
    "path": "trail,sidewalk",
    "tree": "oak,pine,palm tree,christmas tree",
    "bush": "shrub,hedge",
    "flower": "rose,daisy,tulip,sunflower,blossom",
    "garden": "yard,backyard",
    "grass": "lawn,meadow",
    "log": "stump",
    "river": "stream,creek",
    "sea": "ocean",
    "pool": "swimming pool,wading pool,paddling pool",
    "farm": "ranch",
    "sandbox": "sandpit",
    "hole": "pit",
    // sky and weather
    "cloud": "clouds",
    "rain": "raindrops,shower",
    "snow": "snowflake,snowflakes",
    "wind": "breeze",
    "storm": "thunderstorm,hurricane,tornado",
    "lightning": "thunder,lightning bolt",
    "fog": "mist",
    "night": "nighttime,midnight",
    "day": "daytime,afternoon,noon,midday,daylight",
    "sunset": "dusk,sundown,twilight,evening",
    "sunrise": "dawn,daybreak,sunup,morning",
    // clothes and body
    "shirt": "sweater,jumper,hoodie,blouse",
    "pants": "trousers,jeans,slacks",
    "dress": "gown,frock",
    "shoes": "sneakers,sandals,slippers,trainers",
    "cape": "cloak",
    "glasses": "spectacles,sunglasses",
    "foot": "toe,paw",
    "eyes": "eye",
    "ears": "ear",
    "hand": "fingers,finger",
    // moving
    "walk": "stroll,wander,step,go on foot,stomp,waddle,trot",
    "run": "sprint,dash,jog,rush,zoom,bolt,scamper,scurry,gallop,hurry,speed",
    "jump": "leap,bound,spring,vault",
    "hop": "bounce",
    "skip": "prance,frolic",
    "crawl": "creep,slither,squirm",
    "tiptoe": "tip toe",
    "sneak": "prowl,slink",
    "march": "parade",
    "dance": "boogie,twirl and dance,jig,groove",
    "roll": "tumble,somersault",
    "slide": "glide,skate,ski,sledge",
    "spin": "twirl,whirl,rotate",
    "climb": "scramble,clamber",
    "fly": "soar,flap,zip",
    "swim": "paddle,splash,wade",
    "dive": "plunge",
    "fall": "trip,slip,tip over,flop",
    "float": "drift,hover",
    "swing": "sway",
    "go": "travel,move",
    "come": "arrive,return",
    "leave": "depart,exit the stage",
    "stop": "halt,freeze up,quit",
    "wait": "pause,linger",
    "follow": "trail after,tag along with",
    "chase": "hunt,pursue,run after",
    // body position
    "sit": "perch,squat",
    "lie down": "lie,lies,rest,relax,lay on",
    "bow": "curtsy",
    "look": "gaze",
    "look at": "watch,see,stare at,stare,peek at,peek,gaze at,observe,spy",
    "hide": "duck down,sneak away",
    "sleep": "nap,doze,snooze,slumber,go to sleep,fall asleep",
    "wake up": "get up",
    // hands
    "pick up": "grab,snatch,collect,gather,get",
    "put down": "set down,place,lay down on,let go of,release",
    "hold": "grip,clutch,keep",
    "carry": "haul,lug,tote",
    "give": "pass,offer,send,lend",
    "take": "steal,borrow",
    "throw": "toss,fling,chuck,hurl,pitch",
    "catch": "capture,trap",
    "push": "shove,nudge",
    "pull": "tug,drag,yank",
    "close": "shut,slam",
    "dig": "scoop,burrow",
    "plant": "sow,grow a seed",
    "build": "make,construct,assemble",
    "break": "smash,crack,snap,wreck,crash,rip,tear",
    "fix": "repair,mend",
    "paint": "color,colour,draw,write,decorate",
    "wash": "scrub,rinse,bathe,wipe,sweep",
    "cut": "chop,slice,snip,trim",
    // eating
    "eat": "munch,gobble,chomp,nibble,devour,snack on,taste,feast on,gulp,swallow,consume",
    "drink": "sip,slurp,guzzle",
    "bite": "sting,nip,peck",
    "lick": "slobber",
    "cook": "bake,fry,boil",
    // faces
    "smile": "grin,beam",
    "laugh": "giggle,chuckle,cackle,snicker,lol",
    "cry": "sob,weep,bawl,whimper,wail",
    "frown": "scowl,pout,sulk,glare",
    "shiver": "tremble,quiver,shudder",
    "shake": "shake head",
    // talking
    "say": "speak",
    "answer": "reply",
    "shout": "yell,scream,holler,shriek",
    "whisper": "murmur",
    "mumble": "mutter",
    "think": "imagine",
    "wonder": "ponder",
    "sing": "hum,quack,oink,baa,neigh,squeak,buzz,ribbit,tweet,hoot,toot,chirp,purr,honk,cluck,woof",
    "talk": "chat,chatter,gossip",
    "call": "phone up,shout for",
    "roar": "growl,howl",
    "bark": "yap,ruff",
    "moo": "low",
    // being with others
    "hug": "cuddle,squeeze,embrace,snuggle,hugs",
    "wave": "wave at,waving at",
    "point": "point at",
    "tickle": "tickles",
    "scare": "frighten,spook out,startle,boo,surprise",
    "help": "rescue,save,assist,heal",
    "play": "plays with,have fun,join,play games",
    "fight": "pillow fight,snowball fight,battle,wrestle",
    "share": "split with,divide",
    "meet": "say hello to,welcome to",
    "greet": "say hi to,welcome",
    "thank": "thanks",
    "tease": "poke fun at,mock",
    "copy": "imitate,mimic",
    "lead": "guide",
    "tag": "tap",
    "feed": "give food to",
    "read": "read to",
    "show": "teach,present to",
    "visit": "call on,drop in on",
    "race": "win,compete with",
    "high five": "hi five,high-five,highfive",
    "fist bump": "fist-bump,fistbump",
    "shake hands": "handshake",
    // changing
    "grow": "get big,get tall,gets big,gets tall,got big,got tall",
    "shrink": "get small,get tiny,gets small,gets tiny,got small,got tiny",
    "appear": "show up,pop up",
    "disappear": "vanish,go away,goes away,went away,fade",
    "turn into": "become,transform into",
    "change": "switch,swap",
    "melt": "thaw",
    "glow": "sparkle,shimmer,twinkle",
    "explode": "blow up,burst",
    "wiggle": "jiggle,wriggle",
    // being
    "is": "am,be,feels,seems",
    "has": "have,own,owns",
    // adjectives
    "big": "bigger,fat,great,larger",
    "huge": "massive,humongous,ginormous,jumbo",
    "little": "teeny,itty bitty,small little,smaller",
    "tiny": "teeny tiny,weeny,miniature,itsy bitsy",
    "tall": "taller,high",
    "short": "shorter,stubby",
    "long": "longer",
    "happy": "cheerful,joyful,pleased,merry,jolly,delighted",
    "sad": "gloomy,upset,miserable,lonely",
    "angry": "cross,furious,annoyed",
    "scared": "frightened,terrified,nervous,worried",
    "sleepy": "drowsy,exhausted,sleeping beauty",
    "surprised": "amazed,shocked,astonished",
    "excited": "thrilled,eager",
    "silly": "funny,goofy,wacky,crazy,zany",
    "shy": "timid,bashful",
    "proud": "smug",
    "grumpy": "grouchy,cranky,moody",
    "brave": "bold,fearless,heroic",
    "red": "crimson,scarlet",
    "blue": "sapphire",
    "purple": "violet,lilac",
    "pink": "rosy",
    "teal": "turquoise,aqua,cyan",
    "gold": "golden",
    "skyblue": "sky blue",
    "fluffy": "furry,fuzzy,soft",
    "shiny": "glossy,glittery",
    "sparkly": "pretty,beautiful,lovely,magic,magical",
    "spotted": "spotty,dotted,polka dot",
    "striped": "stripy,stripey",
    "muddy": "messy",
    "wet": "soggy,damp",
    "hungry": "starving",
    "sick": "ill,poorly",
    "dirty": "filthy,grubby,stinky,smelly",
    "clean": "tidy",
    "cold": "chilly,freezing",
    "hot": "warm,boiling",
    "old": "ancient,elderly",
    "young": "new",
    "loud": "noisy",
    "strong": "mighty,powerful",
    "invisible": "unseen",
    // adverbs
    "quickly": "quick,speedily,rapidly,in a hurry,swiftly,hurriedly,faster",
    "slowly": "sluggishly,lazily,slower",
    "quietly": "softly,silently",
    "loudly": "noisily",
    "happily": "cheerfully,joyfully,gladly,merrily",
    "sadly": "unhappily,gloomily",
    "angrily": "crossly,madly,furiously",
    "carefully": "cautiously",
    "sleepily": "drowsily,tiredly",
    "bravely": "boldly",
    "gently": "kindly,nicely",
    "politely": "please",
    "suddenly": "all of a sudden",
    "finally": "at last,in the end,lastly",
    "again": "once more",
    "backward": "backwards",
    "forward": "forwards,ahead",
    "here": "over here",
    "there": "over there",
    "outside": "outdoors",
    "inside": "indoors",
    // small words
    "because": "becuase,cause,becos,cuz",
    "everyone": "every one"
  };

  data.synonyms = {};
  Object.keys(groups).forEach(function (core) {
    groups[core].split(",").forEach(function (word) { data.synonyms[word] = core; });
  });

  // ---------- compounds, read as one word ----------

  data.compounds = [];
  var seen = {};
  function compound(phrase) {
    if (phrase.indexOf(" ") < 0 || seen[phrase]) return;
    seen[phrase] = true;
    data.compounds.push(phrase.split(" "));
  }
  [data.nouns, data.verbs, data.irregularVerbs, data.synonyms, data.prepositions,
   data.numbers, data.amounts, data.negations, data.pronouns, data.conjunctions].forEach(function (source) {
    Object.keys(source || {}).forEach(compound);
  });
  compound("on top of");
  data.synonyms["on top of"] = "on";
  Object.keys(timePhrases).forEach(compound);

  // ---------- grades ----------

  var grades = data.grades = { K: [], "1": [], "2": [], "3": [], "4": [], "5": [] };
  var graded = {};
  function give(grade, word) {
    if (graded[word]) return;
    graded[word] = grade;
    grades[grade].push(word);
  }
  function giveAll(grade, words) { words.split(" ").forEach(function (word) { give(grade, word); }); }

  // nouns and verbs carry their own grade
  [data.nouns, data.verbs].forEach(function (source) {
    Object.keys(source || {}).forEach(function (word) { give(source[word].grade, word); });
  });
  giveAll("K", "big little red orange yellow green blue purple pink brown black white " +
    "happy sad mad hot cold wet animals people things everything nothing " +
    "a an the this that my your his her its some one two three four five six seven eight nine ten " +
    "i you he she it we they me and " +
    "to at in on up down with here there not no all");
  ["in front of", "next to", "out of"].forEach(function (word) { give("1", word); });
  giveAll("1", "tiny huge tall short long grey gold tan teal lime silver " +
    "angry scared sleepy tired silly surprised " +
    "dry dirty clean old young fast slow full " +
    "these those their our him them us another many other both " +
    "children kids toys food birds pets monsters first last biggest smallest else " +
    "into by under over behind off near from around after before " +
    "but or so when if then again now home away back too very " +
    "don't eleven twelve");
  giveAll("2", "giant light dark bright navy cream skyblue gray blonde blond " +
    "excited shy brave spotted striped fluffy shiny muddy sparkly " +
    "hungry sick broken loud quiet strong " +
    "every both few more lots everyone nobody someone everybody " +
    "off onto inside outside between beside past along through across toward far " +
    "quickly slowly quietly loudly happily sadly " +
    "left right forward first next later together " +
    "because while never can't doesn't didn't wearing wears wear wore " +
    "thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty");
  giveAll("3", "pale proud grumpy invisible ginger towards upon above below " +
    "angrily carefully suddenly finally twice until meanwhile forever sleepily as");
  giveAll("4", "deep dull auburn underneath beneath proudly sneakily bravely politely " +
    "gently wildly clumsily backward");
  ["lots of", "a dozen"].forEach(function (word) { give("2", word); });
  ["away from", "far from"].forEach(function (word) { give("2", word); });
  ["do not", "does not", "did not"].forEach(function (word) { give("2", word); });

  // ---------- places as whole scenes (D74) ----------
  // A place word in a place phrase ("at the beach", "in the jungle", "on the
  // moon", "under the sea") switches the whole scene: the parser turns the
  // phrase into scene { place } and the stage draws that place's backdrop
  // and ground. Each word names one of the fourteen places. alias: matched
  // in a place phrase but not put in the word index, because the word must
  // stay what it already is ("mountains" is the plural of mountain).
  data.PLACE_NAMES = ["beach", "jungle", "forest", "space", "undersea", "castle", "farm", "city",
                      "desert", "snow", "moon", "playground", "cave", "mountain"];
  data.places = {
    beach: { place: "beach", grade: "1" }, seaside: { place: "beach", grade: "2" }, shore: { place: "beach", grade: "2" },
    jungle: { place: "jungle", grade: "2" }, rainforest: { place: "jungle", grade: "3", alias: true },
    "rain forest": { place: "jungle", grade: "3", alias: true },
    forest: { place: "forest", grade: "1" }, woods: { place: "forest", grade: "1" },
    space: { place: "space", grade: "1" }, "outer space": { place: "space", grade: "2" },
    underwater: { place: "undersea", grade: "2" }, "deep sea": { place: "undersea", grade: "3" },
    castle: { place: "castle", grade: "1" }, palace: { place: "castle", grade: "2" },
    farm: { place: "farm", grade: "1" }, farmyard: { place: "farm", grade: "2" },
    city: { place: "city", grade: "1" }, town: { place: "city", grade: "1" },
    desert: { place: "desert", grade: "2" },
    snow: { place: "snow", grade: "K" }, "north pole": { place: "snow", grade: "2" },
    "south pole": { place: "snow", grade: "3" }, arctic: { place: "snow", grade: "3" },
    moon: { place: "moon", grade: "1" },
    playground: { place: "playground", grade: "1" }, schoolyard: { place: "playground", grade: "2" },
    "school playground": { place: "playground", grade: "2" }, "school yard": { place: "playground", grade: "2", alias: true },
    cave: { place: "cave", grade: "2" },
    mountain: { place: "mountain", grade: "2" }, mountains: { place: "mountain", grade: "2", alias: true }
  };
  // the place words that are not already things go on the wall under Where
  var placeWall = ["jungle", "forest", "space", "underwater", "city", "desert", "north pole"];
  placeWall.forEach(function (word) { give(data.places[word].grade, word); });

  // ---------- the word wall ----------

  function unique(list) {
    return list.filter(function (word, at) { return list.indexOf(word) === at; });
  }
  var beVerbs = [];
  var doing = [];
  Object.keys(data.verbs || {}).forEach(function (word) {
    (data.verbs[word].kind === "be" ? beVerbs : doing).push(word);
  });
  var feelingWords = Object.keys(data.feelings);
  var looks = unique([].concat(
    "big little tiny huge giant tall short long".split(" "), data.colourWords,
    Object.keys(data.shades), Object.keys(data.patterns),
    Object.keys(data.states), ["large", "small", "wee", "mini", "enormous", "gigantic"],
    Object.keys(data.superlatives)));
  var how = Object.keys(data.adverbs);
  var where = Object.keys(data.prepositions).concat(["on top of"]).concat(placeWall);
  var small = unique([].concat(
    Object.keys(data.determiners), Object.keys(data.pronouns), Object.keys(data.conjunctions),
    Object.keys(data.numbers), Object.keys(data.amounts), Object.keys(data.negations), beVerbs,
    Object.keys(data.ordinals), ["else", "who", "which", "whose", "than", "as"]));

  data.wall = {
    // the group words (animals, children, toys) sit with the things they stand for
    Things: Object.keys(data.nouns || {}).concat(Object.keys(data.groups)),
    Doing: doing,
    Looks: looks,
    Feelings: feelingWords,
    How: how,
    Where: where,
    Small: small
  };

  // anything on the wall without a grade yet belongs with the upper grades
  Object.keys(data.wall).forEach(function (group) {
    data.wall[group].forEach(function (word) { give("2", word); });
  });
})();
