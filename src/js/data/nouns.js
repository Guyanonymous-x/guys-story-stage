// Every noun of the version 1 vocabulary (docs/02_vocabulary_v1.md section 1).
// The shape is docs/08_v1_contract.md section 3.
(function () {
  var SM = globalThis.SM = globalThis.SM || {};
  var data = SM.data = SM.data || {};
  var nouns = data.nouns = data.nouns || {};

  // copy the extra fields onto a noun and keep it under its word
  function add(word, noun, extra) {
    if (extra) Object.keys(extra).forEach(function (key) { noun[key] = extra[key]; });
    nouns[word] = noun;
  }

  // ---------- people ----------

  function person(word, gender, grade, skin, hair, shirt, pants, extra) {
    var defaults = { skin: skin, hair: hair, shirt: shirt, pants: pants, shoes: "navy" };
    add(word, { family: "biped", person: true, gender: gender, grade: grade, defaults: defaults });
    if (extra) {
      if (extra.features) nouns[word].features = extra.features;
      if (extra.heightMul) nouns[word].heightMul = extra.heightMul;
      if (extra.plural) nouns[word].plural = extra.plural;
      if (extra.child) nouns[word].child = true;
      if (extra.wear) Object.keys(extra.wear).forEach(function (part) { defaults[part] = extra.wear[part]; });
    }
  }
  // the same with a dress in place of shirt and pants
  function dressed(word, gender, grade, skin, hair, dress, extra) {
    person(word, gender, grade, skin, hair, null, null, extra);
    delete nouns[word].defaults.shirt;
    delete nouns[word].defaults.pants;
    nouns[word].defaults.dress = dress;
  }

  person("boy", "m", "K", "skin2", "brown", "red", "blue", { child: true });
  dressed("girl", "f", "K", "skin2", "brown", "yellow", { child: true, wear: { shoes: "red" } });
  person("baby", "n", "K", "skin1", "blonde", "skyblue", "white", { child: true, features: ["baby"], heightMul: 0.55, plural: "babies", wear: { shoes: "white" } });
  // the child: neither boy nor girl, answers to kid or child, "they", and is who "I" and "me" put on the stage
  person("kid", "n", "K", "skin3", "auburn", "teal", "purple", { child: true, heightMul: 0.85, wear: { shoes: "orange" } });
  person("man", "m", "K", "skin3", "black", "green", "brown", { heightMul: 1.1, plural: "men" });
  dressed("woman", "f", "1", "dark", "black", "purple", { features: ["longHair"], heightMul: 1.05, plural: "women" });
  dressed("mom", "f", "K", "skin3", "black", "teal", { features: ["longHair"], heightMul: 1.05 });
  person("dad", "m", "K", "skin2", "auburn", "blue", "grey", { heightMul: 1.15 });
  dressed("grandma", "f", "1", "skin1", "grey", "pink", { features: ["bun", "greyHair", "glasses"] });
  person("grandpa", "m", "1", "skin4", "grey", "tan", "brown", { features: ["bald", "greyHair", "glasses"], heightMul: 1.05 });
  person("brother", "m", "1", "dark", "black", "orange", "navy", { child: true, heightMul: 0.9 });
  dressed("sister", "f", "1", "dark", "black", "pink", { child: true, features: ["ponytail"], heightMul: 0.85 });
  person("friend", "n", "K", "skin4", "black", "yellow", "purple", { child: true, heightMul: 0.95 });
  dressed("teacher", "f", "1", "skin4", "black", "green", { features: ["bun", "glasses"], heightMul: 1.05 });
  person("doctor", "f", "1", "skin3", "black", "white", "navy", { features: ["glasses", "ponytail"], heightMul: 1.05 });
  person("nurse", "m", "1", "skin4", "black", "teal", "teal", { features: ["cap"], heightMul: 1.05, wear: { hat: "white" } });
  person("farmer", "m", "1", "skin2", "ginger", "red", "blue", { features: ["cap"], heightMul: 1.1, wear: { hat: "tan", shoes: "brown" } });
  person("chef", "m", "2", "skin3", "black", "white", "grey", { features: ["chef", "moustache"], heightMul: 1.05, wear: { hat: "white" } });
  person("firefighter", "f", "1", "dark", "black", "orange", "black", { features: ["firefighter"], heightMul: 1.05, wear: { hat: "red", shoes: "black" } });
  person("police officer", "m", "1", "skin3", "brown", "navy", "navy", { features: ["police"], heightMul: 1.1, wear: { hat: "navy", shoes: "black" } });
  person("mail carrier", "f", "2", "skin1", "auburn", "skyblue", "navy", { features: ["cap", "ponytail"], heightMul: 1.05, wear: { hat: "navy" } });
  person("astronaut", "f", "2", "skin4", "black", "white", "white", { heightMul: 1.05, wear: { shoes: "silver" } });
  person("pirate", "m", "1", "skin3", "black", "white", "black", { features: ["pirate", "beard"], heightMul: 1.05, wear: { hat: "black", shoes: "brown" } });
  person("knight", "m", "2", "skin2", "brown", "silver", "grey", { features: ["knight"], heightMul: 1.1, wear: { hat: "silver", shoes: "grey" } });
  person("king", "m", "1", "skin3", "black", "purple", "navy", { features: ["crown", "beard", "cape"], heightMul: 1.1, wear: { hat: "gold", cape: "red" } });
  dressed("queen", "f", "1", "dark", "black", "purple", { features: ["crown", "longHair", "cape"], heightMul: 1.05, wear: { hat: "gold", cape: "red", shoes: "gold" } });
  person("prince", "m", "2", "skin4", "black", "teal", "white", { features: ["crown"], wear: { hat: "gold", shoes: "brown" } });
  dressed("princess", "f", "1", "skin1", "blonde", "pink", { features: ["tiara", "longHair"], wear: { hat: "gold", shoes: "pink" } });
  dressed("wizard", "m", "2", "skin2", "white", "navy", { features: ["wizard", "beard", "cape"], heightMul: 1.1, wear: { hat: "navy", cape: "purple", shoes: "brown" } });
  dressed("witch", "f", "1", "skin2", "black", "black", { features: ["witch", "longHair", "cape"], wear: { hat: "black", cape: "purple", shoes: "black" } });
  dressed("fairy", "f", "1", "dark", "auburn", "lime", { features: ["wings", "bun"], heightMul: 0.75, plural: "fairies", wear: { wings: "skyblue", shoes: "lime" } });
  person("clown", "m", "1", "white", "red", "yellow", "red", { features: ["cap"], wear: { hat: "blue", shoes: "red" } });
  dressed("dancer", "f", "2", "skin3", "black", "pink", { features: ["bun"], wear: { shoes: "pink" } });
  person("singer", "m", "2", "dark", "black", "purple", "black", { features: ["ponytail"], wear: { shoes: "silver" } });
  person("robot", "n", "1", "silver", "grey", "silver", "grey", { features: ["robotBody", "antennae"] });
  person("giant", "m", "1", "skin3", "brown", "green", "brown", { features: ["beard"], heightMul: 1.8, wear: { shoes: "brown" } });
  // ---------- monsters and magic ----------

  add("monster", { family: "biped", monster: true, gender: "n", grade: "K", heightMul: 1.15,
    defaults: { skin: "teal", hair: "teal", shirt: null, pants: null, shoes: null },
    features: ["oneEye", "horns"], sound: "ROAR" });
  add("ghost", { family: "biped", monster: true, gender: "n", grade: "1",
    defaults: { skin: "white", hair: null, shirt: "white" }, features: ["ghostBody"], sound: "BOO", flies: true });
  add("troll", { family: "biped", monster: true, gender: "n", grade: "2", heightMul: 1.3,
    defaults: { skin: "lime", hair: "orange", shirt: "brown", pants: "brown" }, features: ["longHair", "horns"], sound: "GRR" });
  add("alien", { family: "biped", monster: true, gender: "n", grade: "2", heightMul: 0.85,
    defaults: { skin: "lime", hair: null, shirt: "silver", pants: "silver", shoes: "purple" },
    features: ["antennae", "bald"], sound: "BEEP" });

  // ---------- animals with four legs ----------

  function beast(word, grade, size, fur, features, sound, extra) {
    add(word, { family: "quadruped", animal: true, gender: "n", grade: grade, size: size,
      defaults: { fur: fur }, features: features, sound: sound }, extra);
  }

  beast("dog", "K", 1, "brown", [], "WOOF");
  beast("cat", "K", 0.7, "grey", ["whiskers"], "MEOW");
  beast("cow", "K", 1.5, "white", ["spots", "horns"], "MOO");
  beast("pig", "K", 1.05, "pink", [], "OINK");
  beast("horse", "K", 1.6, "brown", ["mane"], "NEIGH", { rideable: true });
  beast("sheep", "1", 1.05, "white", [], "BAA", { plural: "sheep" });
  beast("goat", "1", 0.95, "tan", ["horns"], "MAA");
  beast("rabbit", "K", 0.6, "white", ["longEars", "whiskers"], "SNIFF");
  beast("mouse", "K", 0.35, "grey", ["whiskers", "bigEars"], "SQUEAK", { plural: "mice" });
  beast("rat", "1", 0.45, "brown", ["whiskers"], "SQUEAK");
  beast("bear", "K", 1.5, "brown", [], "GRR");
  beast("lion", "1", 1.35, "orange", ["mane", "whiskers"], "ROAR");
  beast("tiger", "1", 1.35, "orange", ["stripes", "whiskers"], "ROAR");
  beast("elephant", "1", 1.9, "grey", ["trunk", "bigEars", "tusks"], "TOOT", { rideable: true });
  beast("giraffe", "1", 2.0, "yellow", ["longNeck", "spots"], "HMMM");
  beast("zebra", "1", 1.45, "white", ["stripes", "mane"], "NEIGH");
  beast("deer", "1", 1.2, "tan", ["antlers"], "SNORT", { plural: "deer" });
  beast("fox", "1", 0.85, "orange", ["bushyTail", "whiskers"], "YIP", { plural: "foxes" });
  beast("wolf", "2", 1.1, "grey", ["bushyTail"], "AROOO", { plural: "wolves" });
  beast("squirrel", "2", 0.5, "brown", ["bushyTail"], "CHITTER");
  beast("raccoon", "2", 0.7, "grey", ["mask", "stripes", "bushyTail"], "CHIRR");
  beast("moose", "2", 1.7, "brown", ["antlers"], "MRROOO", { plural: "moose" });
  beast("camel", "2", 1.7, "tan", ["hump"], "GRUMPH", { rideable: true });
  beast("kangaroo", "2", 1.2, "tan", ["pouch", "longEars"], "BOING");
  beast("hippo", "2", 1.65, "grey", [], "HONK");
  beast("rhino", "2", 1.7, "grey", ["horn"], "SNORT");
  beast("monkey", "1", 0.8, "brown", ["bigEars"], "OOH OOH", { climbs: true });
  beast("frog", "K", 0.4, "lime", [], "RIBBIT", { hops: true, swims: true });
  beast("turtle", "1", 0.6, "lime", ["shell"], "SNAP", { swims: true });
  beast("hamster", "2", 0.35, "ginger", ["whiskers"], "SQUEAK");
  beast("unicorn", "1", 1.5, "white", ["mane", "horn"], "NEIGH", { rideable: true });
  beast("dinosaur", "1", 2.2, "green", ["longNeck"], "ROAR", { rideable: true });
  beast("dragon", "2", 1.9, "red", ["wings", "horns"], "ROAR", { rideable: true, flies: true, monster: true });

  // ---------- birds ----------

  function bird(word, grade, colour, sound, extra) {
    add(word, { family: "bird", animal: true, gender: "n", grade: grade, size: 1,
      defaults: { fur: colour }, features: ["wings"], sound: sound, flies: true }, extra);
  }

  bird("bird", "K", "blue", "TWEET");
  bird("duck", "K", "yellow", "QUACK", { swims: true });
  bird("chicken", "K", "white", "CLUCK", { flies: false });
  bird("rooster", "1", "red", "COCK-A-DOODLE-DOO", { flies: false });
  bird("owl", "1", "brown", "HOOT");
  bird("penguin", "1", "black", "HONK", { flies: false, swims: true });
  bird("eagle", "2", "brown", "SCREECH");
  bird("parrot", "2", "green", "SQUAWK");
  bird("crow", "2", "black", "CAW");
  bird("flamingo", "3", "pink", "HONK");

  // ---------- water and small ----------

  function critter(word, family, grade, size, colour, sound, extra) {
    add(word, { family: family, animal: true, gender: "n", grade: grade, size: size,
      defaults: { fur: colour }, sound: sound }, extra);
  }

  critter("fish", "swimmer", "K", 1, "orange", "BLUB", { swims: true, plural: "fish" });
  critter("shark", "swimmer", "2", 1.8, "grey", "CHOMP", { swims: true });
  critter("whale", "swimmer", "1", 3.0, "blue", "WHOOO", { swims: true });
  critter("dolphin", "swimmer", "2", 1.6, "skyblue", "EEK EEK", { swims: true });
  critter("seal", "swimmer", "2", 1.3, "grey", "ARF", { swims: true });
  critter("octopus", "octopus", "2", 1, "purple", "BLOOP", { swims: true, plural: "octopuses" });
  critter("crab", "crawler", "1", 1, "red", "SNIP", { swims: true });
  critter("snake", "crawler", "1", 1, "green", "HISS");
  critter("worm", "crawler", "1", 0.6, "pink", "SQUIRM");
  critter("snail", "crawler", "1", 0.8, "tan", "SLURP", { features: ["shell"] });
  critter("bee", "crawler", "K", 0.5, "yellow", "BUZZ", { flies: true, features: ["wings", "stripes"] });
  critter("butterfly", "crawler", "1", 0.7, "purple", "FLUTTER", { flies: true, features: ["wings"], plural: "butterflies" });
  critter("spider", "spider", "1", 0.8, "black", "SKITTER");
  critter("ant", "crawler", "1", 0.4, "black", "MARCH");
  critter("bat", "crawler", "2", 0.7, "black", "SQUEAK", { flies: true, features: ["wings"] });
  critter("ladybug", "crawler", "1", 0.4, "red", "TIK", { flies: true, features: ["wings", "spots"] });

  // ---------- things ----------

  // size, grade and main colour first; anything else in extra
  function prop(word, grade, size, colour, extra) {
    add(word, { family: "prop", gender: "n", grade: grade, size: size, defaults: { body: colour } }, extra);
  }
  function food(word, grade, size, colour, extra) {
    prop(word, grade, size, colour, { edible: true });
    if (extra) add(word, nouns[word], extra);
  }

  food("apple", "K", 0.55, "red", { shape: "apple" });
  food("banana", "K", 0.6, "yellow");
  food("orange", "K", 0.55, "orange");
  food("pear", "1", 0.6, "lime");
  food("grapes", "1", 0.6, "purple", { plural: "grapes" });
  food("strawberry", "1", 0.45, "red", { plural: "strawberries" });
  food("watermelon", "1", 0.9, "green");
  food("carrot", "K", 0.6, "orange");
  food("corn", "1", 0.65, "yellow");
  food("bread", "1", 0.8, "tan");
  food("sandwich", "1", 0.7, "tan");
  food("pizza", "1", 0.9, "orange");
  food("hot dog", "1", 0.7, "red");
  food("hamburger", "1", 0.7, "brown");
  food("cheese", "1", 0.6, "yellow");
  food("egg", "K", 0.45, "white", { states: ["broken"] });
  food("cookie", "K", 0.5, "tan");
  food("cake", "K", 0.9, "pink");
  food("pie", "1", 0.8, "tan");
  food("ice cream", "K", 0.7, "pink", { states: ["melted"] });
  food("candy", "1", 0.4, "red", { plural: "candies" });
  food("soup", "1", 0.7, "orange", { drinkable: true });
  food("milk", "K", 0.6, "white", { drinkable: true, states: ["full"] });
  food("juice", "K", 0.6, "orange", { drinkable: true, states: ["full"] });
  food("water", "K", 0.6, "skyblue", { drinkable: true, states: ["full", "frozen"] });

  prop("ball", "K", 0.6, "blue", { shape: "ball", toy: true });
  prop("box", "K", 1.0, "tan", { shape: "box", container: true, states: ["open", "broken"], plural: "boxes" });
  prop("bag", "K", 0.7, "brown", { container: true, states: ["open", "full"] });
  prop("book", "K", 0.6, "green", { states: ["open"] });
  prop("hat", "K", 0.6, "red", { wearable: true, wearPart: "hat" });
  prop("crown", "1", 0.6, "gold", { wearable: true, wearPart: "hat" });
  prop("shoe", "K", 0.5, "brown", { wearable: true, wearPart: "shoes" });
  prop("boot", "1", 0.6, "black", { wearable: true, wearPart: "shoes" });
  prop("coat", "1", 0.9, "navy", { wearable: true, wearPart: "coat" });
  prop("scarf", "1", 0.7, "red", { wearable: true, wearPart: "scarf", plural: "scarves" });
  prop("umbrella", "1", 1.0, "purple", { states: ["open"] });
  prop("kite", "1", 0.9, "orange", { flies: true, toy: true });
  prop("balloon", "K", 0.8, "red", { floats: true, flies: true, toy: true });
  prop("drum", "1", 0.8, "red", { toy: true });
  prop("guitar", "2", 1.0, "tan");
  prop("horn", "2", 0.7, "gold", { sound: "TOOT" });
  prop("bell", "1", 0.6, "gold", { sound: "DING" });
  prop("whistle", "2", 0.4, "silver", { sound: "TWEET" });
  prop("flag", "1", 1.1, "red");
  prop("key", "1", 0.45, "gold");
  prop("coin", "1", 0.3, "gold");
  prop("treasure", "2", 1.0, "gold", { container: true, states: ["open"] });
  prop("present", "K", 0.8, "red", { container: true, states: ["open"] });
  prop("toy", "K", 0.6, "blue", { toy: true });
  prop("doll", "K", 0.7, "pink", { toy: true });
  prop("teddy bear", "K", 0.8, "brown", { toy: true });
  prop("blocks", "K", 0.7, "yellow", { plural: "blocks", states: ["broken"], toy: true });
  prop("puzzle", "1", 0.7, "skyblue", { states: ["broken"], toy: true });
  prop("pencil", "K", 0.5, "yellow", { states: ["broken"] });
  prop("paper", "K", 0.6, "white", { states: ["cut", "wet"] });
  prop("letter", "1", 0.5, "cream", { states: ["open"] });
  prop("map", "2", 0.8, "cream", { states: ["open"] });
  prop("phone", "1", 0.45, "black", { sound: "RING" });
  prop("camera", "2", 0.55, "grey", { sound: "CLICK" });
  prop("flashlight", "2", 0.6, "grey", { states: ["lit"] });
  prop("cup", "K", 0.45, "blue", { container: true, states: ["full", "broken"] });
  prop("bowl", "1", 0.6, "white", { container: true, states: ["full", "broken"] });
  prop("spoon", "1", 0.45, "silver");
  prop("pot", "1", 0.7, "grey", { container: true, states: ["full"] });
  prop("bucket", "1", 0.7, "red", { container: true, states: ["full"] });
  prop("broom", "1", 1.2, "tan");
  prop("shovel", "2", 1.1, "grey");
  prop("rope", "2", 1.0, "tan", { climbable: true, states: ["cut"] });
  prop("ladder", "1", 1.8, "brown", { climbable: true, states: ["broken"] });
  prop("stick", "K", 0.8, "brown", { states: ["broken"] });
  prop("rock", "K", 0.8, "grey", { shape: "rock" });
  prop("feather", "2", 0.45, "white", { floats: true });
  prop("wand", "2", 0.6, "black", { states: ["lit", "broken"] });
  prop("seed", "1", 0.25, "brown", { states: ["planted", "grown"] });

  // ---------- things to ride or drive ----------

  function vehicle(word, grade, size, body, extra) {
    add(word, { family: "vehicle", gender: "n", grade: grade, size: size, rideable: true,
      defaults: { body: body, wheels: "black" } }, extra);
  }
  function vessel(word, grade, size, body) {
    add(word, { family: "vehicle", gender: "n", grade: grade, size: size, rideable: true,
      floats: true, swims: true, sound: "HOOONK", defaults: { body: body, sail: "white" } });
  }

  vehicle("bike", "K", 1.0, "red", { sound: "DING" });
  vehicle("scooter", "1", 0.9, "teal");
  vehicle("wagon", "1", 1.0, "red", { container: true });
  vehicle("car", "K", 1.3, "blue", { container: true, sound: "BEEP" });
  vehicle("truck", "K", 1.6, "green", { container: true, sound: "HONK" });
  vehicle("bus", "K", 1.9, "yellow", { container: true, sound: "BEEP", plural: "buses" });
  vehicle("train", "K", 2.2, "red", { container: true, sound: "CHOO CHOO" });
  vehicle("tractor", "1", 1.5, "green", { sound: "PUTT PUTT" });
  vessel("boat", "K", 1.4, "brown");
  vessel("ship", "1", 2.4, "navy");
  vehicle("plane", "1", 1.8, "white", { flies: true, sound: "ZOOM" });
  vehicle("rocket", "1", 1.8, "silver", { flies: true, sound: "WHOOSH" });

  // ---------- furniture and house things ----------

  prop("chair", "K", 1.0, "brown", { sittable: true });
  prop("table", "K", 1.2, "brown", { sittable: true, climbable: true });
  prop("bed", "K", 1.6, "blue", { sittable: true });
  prop("couch", "1", 1.7, "green", { sittable: true, plural: "couches" });
  prop("door", "K", 1.6, "brown", { container: true, states: ["open"] });
  prop("window", "K", 1.1, "skyblue", { states: ["open", "broken"] });
  prop("lamp", "1", 1.2, "yellow", { states: ["lit", "broken"] });
  prop("clock", "1", 0.8, "white", { sound: "TICK TOCK" });
  prop("mirror", "2", 1.3, "silver", { states: ["broken"] });
  prop("bathtub", "2", 1.5, "white", { container: true, sittable: true, states: ["full"] });
  prop("tent", "1", 1.8, "orange", { container: true, states: ["open"] });
  prop("blanket", "1", 1.1, "purple", { sittable: true });
  prop("pillow", "1", 0.7, "white", { sittable: true });
  prop("nest", "1", 0.7, "tan", { container: true });

  // ---------- places and scenery ----------

  function scene(word, grade, size, defaults, extra) {
    add(word, { family: "scenery", gender: "n", grade: grade, size: size, defaults: defaults }, extra);
  }
  function building(word, grade, size, wall, roof, door, extra) {
    scene(word, grade, size, { wall: wall, roof: roof, door: door }, { container: true, states: ["open"] });
    if (extra) add(word, nouns[word], extra);
  }

  building("house", "K", 2.6, "white", "grey", "brown", { shape: "house" });
  building("school", "K", 2.8, "red", "grey", "white");
  building("store", "1", 2.5, "cream", "teal", "brown");
  building("barn", "1", 2.7, "red", "brown", "white");
  building("castle", "1", 3.0, "grey", "blue", "brown", { climbable: true });
  building("tower", "2", 3.0, "tan", "red", "brown", { climbable: true });
  scene("cave", "2", 2.4, { body: "grey" }, { container: true });
  scene("bridge", "2", 2.4, { body: "brown" }, { climbable: true });
  scene("gate", "2", 1.4, { body: "brown" }, { states: ["open"] });
  scene("fence", "1", 1.2, { body: "white" }, { shape: "fence", climbable: true, states: ["broken"] });
  scene("wall", "1", 1.6, { body: "tan" }, { climbable: true, states: ["broken"] });
  scene("road", "1", 2.4, { body: "grey" });
  scene("path", "2", 2.0, { body: "tan" });
  scene("hill", "1", 2.6, { body: "green" }, { climbable: true, sittable: true });
  scene("mountain", "2", 3.6, { body: "grey" }, { climbable: true });
  scene("volcano", "3", 3.4, { body: "brown" }, { climbable: true });
  scene("tree", "K", 2.4, { leaves: "green", trunk: "brown" }, { shape: "tree", climbable: true });
  scene("bush", "1", 1.2, { body: "green" }, { plural: "bushes" });
  scene("flower", "K", 1.0, { body: "yellow", stem: "green" }, { shape: "flower", states: ["planted", "grown"] });
  scene("garden", "1", 2.0, { body: "green" });
  scene("grass", "K", 1.0, { body: "green" }, { states: ["cut"] });
  scene("log", "1", 1.2, { body: "brown" }, { climbable: true, sittable: true });
  scene("pond", "1", 2.0, { body: "skyblue" }, { water: true, states: ["frozen"] });
  scene("pool", "1", 2.2, { body: "skyblue" }, { water: true, states: ["frozen"] });
  scene("lake", "2", 2.8, { body: "blue" }, { water: true, states: ["frozen"] });
  scene("river", "2", 2.8, { body: "blue" }, { water: true, states: ["frozen"] });
  scene("sea", "1", 3.2, { body: "teal" }, { water: true });
  scene("beach", "1", 3.0, { body: "tan" });
  scene("island", "2", 2.8, { body: "tan" });
  scene("farm", "1", 2.8, { body: "green" });
  scene("park", "K", 2.6, { body: "green" });
  scene("playground", "1", 2.6, { body: "orange" });
  scene("swing", "K", 1.8, { body: "red" }, { sittable: true, rideable: true });
  scene("slide", "K", 1.8, { body: "blue" }, { climbable: true, sittable: true });
  scene("sandbox", "1", 1.4, { body: "tan" }, { container: true, sittable: true, plural: "sandboxes" });
  scene("puddle", "1", 1.0, { body: "skyblue" }, { water: true, states: ["frozen"] });
  scene("hole", "1", 1.0, { body: "brown" }, { container: true });

  // ---------- sky and weather ----------

  function sky(word, grade, colour, extra) {
    add(word, { family: "sky", gender: "n", grade: grade, defaults: { body: colour } }, extra);
  }

  sky("sun", "K", "yellow", { shape: "sun", states: ["lit"] });
  sky("moon", "K", "cream", { shape: "moon" });
  sky("star", "K", "gold", { states: ["lit"] });
  sky("cloud", "K", "white", { shape: "cloud" });
  sky("rainbow", "1", "red", { weather: "rainbow" });
  sky("rain", "K", "blue", { weather: "rain" });
  sky("snow", "K", "white", { weather: "snow" });
  sky("wind", "1", "skyblue", { weather: "wind" });
  sky("storm", "2", "grey", { weather: "storm" });
  sky("lightning", "2", "yellow", { weather: "storm" });
  sky("fog", "3", "silver", { weather: "fog" });
  sky("night", "1", "navy", { weather: "night" });
  // D64: the time of day is written into the story. Each of these is
  // drawn as the sun (so every noun spawns something to see) and sets
  // the sky phase.
  sky("day", "K", "yellow", { drawAs: "sun", time: "day" });
  sky("sunset", "1", "orange", { drawAs: "sun", time: "sunset" });
  sky("sunrise", "1", "yellow", { drawAs: "sun", time: "sunrise" });

  // ---------- clothes and worn things ----------

  // hat, shoe, boot, coat and scarf are listed above with the carried things
  function wear(word, grade, wearPart, colour, extra) {
    prop(word, grade, 0.7, colour, { wearable: true, wearPart: wearPart });
    if (extra) add(word, nouns[word], extra);
  }

  wear("shirt", "K", "shirt", "red");
  wear("t-shirt", "1", "shirt", "teal");
  wear("pants", "K", "pants", "blue", { plural: "pants" });
  wear("shorts", "1", "pants", "green", { plural: "shorts" });
  wear("dress", "K", "dress", "pink", { plural: "dresses" });
  wear("skirt", "1", "dress", "purple");
  wear("socks", "K", "shoes", "white", { plural: "socks" });
  wear("shoes", "K", "shoes", "brown", { plural: "shoes" });
  wear("boots", "1", "shoes", "black", { plural: "boots" });
  wear("cap", "1", "hat", "blue");
  wear("jacket", "1", "coat", "orange");
  wear("gloves", "1", "gloves", "purple", { plural: "gloves" });
  wear("glasses", "1", "glasses", "black", { plural: "glasses" });
  wear("backpack", "1", "backpack", "green");
  wear("cape", "2", "cape", "red", { flies: true });

  // ---------- body parts ----------

  function bodyPart(word, grade, part, colour, extra) {
    add(word, { family: "part", gender: "n", grade: grade, part: part, size: 0.6, defaults: { body: colour } }, extra);
  }

  bodyPart("head", "K", "head", "tan");
  bodyPart("face", "K", "skin", "tan");
  bodyPart("hand", "K", "hand", "tan");
  bodyPart("foot", "K", "foot", "tan", { plural: "feet" });
  bodyPart("nose", "K", "nose", "pink");
  bodyPart("eyes", "K", "eyes", "blue", { plural: "eyes" });
  bodyPart("hair", "1", "hair", "brown", { plural: "hair" });
  bodyPart("beard", "2", "beard", "brown");
  bodyPart("ears", "K", "ears", "pink", { plural: "ears" });
  bodyPart("tail", "1", "tail", "brown");
  bodyPart("wing", "1", "wings", "white");
  bodyPart("skin", "2", "skin", "tan");
})();
