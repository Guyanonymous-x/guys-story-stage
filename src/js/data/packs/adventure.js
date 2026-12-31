// Word pack 3: Adventure and survival. Explorers, castaways and pirate
// captains, treasure chests and compasses, jungles, deserts, waterfalls and
// quicksand, storms at sea and the ways out of trouble. Loaded on top of the
// core (which already has the pirate, map, treasure, key, rope, shovel,
// tent, backpack, flashlight, whistle, cave, volcano, mountain, bridge,
// island, river, sea, path, storm and lightning, and the verbs climb, hide,
// dig, dig up, sneak and crawl); see docs/09_vocabulary_packs.md.
(function () {
  var SM = globalThis.SM = globalThis.SM || {};
  SM.data.definePack("adventure", "Adventure and survival", function (h) {
    var person = h.person, dressed = h.dressed, beast = h.beast, critter = h.critter, prop = h.prop, wear = h.wear;
    var scene = h.scene, building = h.building, act = h.act, move = h.move, phrase = h.phrase;
    var join = h.join, TOGETHER = h.TOGETHER, OBJECT = h.OBJECT, BOTH = h.BOTH;

    // ---------- people on a quest ----------
    person("explorer", "m", "2", "skin3", "brown", "tan", "brown", { wear: { hat: "tan", shoes: "brown" }, sound: "ONWARD" });
    dressed("adventurer", "f", "3", "skin2", "auburn", "green", { features: ["ponytail"], wear: { hat: "tan", shoes: "brown" }, sound: "LET'S GO" });
    person("pirate captain", "m", "2", "skin2", "black", "red", "black", { features: ["pirate", "beard"], heightMul: 1.1,
      wear: { hat: "black", shoes: "black", cape: "red" }, sound: "PIECES OF EIGHT", synonyms: ["captain", "sea captain"] });
    person("castaway", "n", "3", "skin3", "brown", "cream", "brown", { features: ["beard"], castaway: true, sound: "HELP", wear: { shoes: null } });
    dressed("treasure hunter", "f", "2", "dark", "black", "orange", { features: ["bun"], wear: { hat: "brown", shoes: "brown" }, sound: "TREASURE" });
    person("ranger", "m", "2", "skin4", "black", "green", "green", { features: ["cap"], heightMul: 1.05, wear: { hat: "green", shoes: "brown" }, sound: "THIS WAY" });
    person("sailor", "m", "1", "skin2", "blonde", "white", "navy", { features: ["cap"], wear: { hat: "white", shoes: "black" }, sound: "AHOY" });
    person("camper", "n", "1", "skin1", "ginger", "red", "navy", { features: ["cap"], wear: { hat: "red", shoes: "brown" }, sound: "S'MORES" });
    dressed("hiker", "f", "2", "skin3", "brown", "teal", { features: ["ponytail"], wear: { hat: "orange", shoes: "brown" }, sound: "KEEP GOING" });
    person("survivor", "n", "3", "skin4", "black", "grey", "brown", { sound: "I MADE IT", wear: { shoes: "brown" } });
    person("scout", "n", "2", "skin2", "brown", "tan", "green", { features: ["cap"], heightMul: 0.9, wear: { hat: "green", scarf: "yellow", shoes: "brown" }, sound: "BE PREPARED" });
    dressed("archaeologist", "f", "4", "skin1", "grey", "tan", { features: ["glasses", "bun"], wear: { hat: "tan", shoes: "brown" }, sound: "EUREKA" });
    person("mountaineer", "m", "4", "skin2", "auburn", "red", "navy", { features: ["beard"], wear: { hat: "red", shoes: "black" }, sound: "SUMMIT" });
    person("diver", "n", "2", "skin3", "black", "black", "black", { features: ["glasses"], swims: true, sound: "BLUB", wear: { shoes: "black" } });
    person("fisherman", "m", "2", "skin2", "grey", "yellow", "green", { features: ["beard", "cap"], wear: { hat: "yellow", shoes: "black" }, sound: "GOT ONE", plural: "fishermen" });

    // ---------- creatures of the wild (the rest live in Animals) ----------
    critter("piranha", "swimmer", "3", 0.5, "red", "CHOMP", { swims: true });
    critter("anaconda", "crawler", "4", 1.4, "green", "HISSS", { synonyms: ["python", "boa", "boa constrictor"] });
    critter("cobra", "crawler", "3", 1.0, "tan", "HISS");
    critter("leech", "crawler", "4", 0.4, "black", "SLURP", { plural: "leeches" });
    critter("tarantula", "spider", "3", 0.8, "brown", "SKITTER");
    beast("wild boar", "3", 0.9, "brown", ["tusks"], "GRUNT");

    // ---------- the kit ----------
    prop("treasure map", "1", 0.8, "cream", { states: ["open"] });
    prop("treasure chest", "1", 1.0, "brown", { container: true, states: ["open"], spills: true, treasure: true, synonyms: ["pirate chest", "treasure box"] });
    prop("compass", "2", 0.5, "gold", { compass: true, plural: "compasses" });
    prop("lantern", "2", 0.7, "gold", { states: ["lit"], synonyms: ["oil lamp"] });
    h.add("canoe", { family: "vehicle", gender: "n", grade: "2", size: 1.4, rideable: true, floats: true, swims: true, raft: true,
      sound: "SPLASH", defaults: { body: "red" } });
    h.add("raft", { family: "vehicle", gender: "n", grade: "1", size: 1.4, rideable: true, floats: true, swims: true, raft: true,
      sound: "SPLASH", defaults: { body: "tan" }, synonyms: ["log raft"] });
    prop("spyglass", "3", 0.6, "gold", { synonyms: ["telescope"] });
    prop("binoculars", "2", 0.6, "black", { plural: "binoculars" });
    prop("machete", "4", 0.8, "silver");
    prop("first aid kit", "2", 0.6, "white", { container: true, states: ["open"], synonyms: ["medical kit", "first-aid kit"] });
    prop("water bottle", "1", 0.5, "blue", { drinkable: true, states: ["full"], synonyms: ["canteen"] });
    prop("sleeping bag", "1", 1.2, "purple", { sittable: true });
    prop("campfire", "1", 1.0, "orange", { fire: true, states: ["lit", "out"], synonyms: ["fire", "bonfire", "camp fire"] });
    prop("fishing rod", "2", 1.0, "tan", { synonyms: ["fishing pole"] });
    prop("net", "2", 0.8, "white", { container: true, synonyms: ["fishing net"] });
    prop("pickaxe", "3", 0.9, "grey", { synonyms: ["pick axe", "pick"] });
    prop("trail mix", "2", 0.5, "tan", { edible: true, synonyms: ["gorp"] });
    prop("coconut", "1", 0.5, "brown", { edible: true });
    prop("message in a bottle", "2", 0.6, "teal", { container: true, states: ["open"], message: "Help! I am stuck on an island.",
      synonyms: ["bottle", "message bottle", "bottle with a message"] });
    prop("journal", "3", 0.6, "brown", { states: ["open"], synonyms: ["logbook", "diary", "log book"] });
    prop("lock", "2", 0.4, "gold", { states: ["open"], synonyms: ["padlock"] });
    prop("gem", "2", 0.4, "purple", { treasure: true, synonyms: ["gemstone"] });
    prop("ruby", "3", 0.4, "red", { treasure: true, plural: "rubies" });
    prop("emerald", "3", 0.4, "green", { treasure: true });
    prop("pearl", "3", 0.3, "white", { treasure: true });
    prop("flare", "4", 0.6, "red", { glows: true, states: ["lit"] });
    wear("life jacket", "2", "coat", "orange", { synonyms: ["life vest"] });
    wear("explorer hat", "2", "hat", "tan", { synonyms: ["safari hat", "pith helmet", "adventure hat"] });

    // ---------- places and dangers ----------
    scene("jungle", "2", 3.2, { body: "green" }, { container: true, synonyms: ["wilderness"] });
    scene("rainforest", "3", 3.2, { body: "green" }, { container: true, synonyms: ["rain forest"] });
    scene("swamp", "2", 2.6, { body: "green" }, { water: true, synonyms: ["marsh", "bog"] });
    scene("desert", "2", 3.0, { body: "tan" }, { synonyms: ["sand dune", "sand dunes", "dunes"] });
    scene("waterfall", "2", 2.8, { body: "blue" }, { water: true, climbable: true, synonyms: ["falls"] });
    scene("cliff", "2", 2.8, { body: "grey" }, { climbable: true, sittable: true, synonyms: ["ledge"] });
    scene("canyon", "3", 3.0, { body: "orange" }, { climbable: true, synonyms: ["gorge"] });
    scene("glacier", "4", 3.0, { body: "skyblue" }, { climbable: true, sittable: true });
    scene("iceberg", "2", 2.6, { body: "skyblue" }, { climbable: true, sittable: true, synonyms: ["ice berg"] });
    scene("shipwreck", "2", 3.0, { body: "brown" }, { container: true, climbable: true, synonyms: ["wreck", "sunken ship"] });
    scene("campsite", "1", 2.6, { body: "green" }, { container: true, synonyms: ["camp site", "base camp"] });
    building("lighthouse", "2", 3.2, "white", "red", "navy", { climbable: true, states: ["open", "lit"] });
    scene("ruins", "3", 2.8, { body: "grey" }, { climbable: true, plural: "ruins", synonyms: ["ruin", "old ruins"] });
    building("temple", "3", 3.0, "cream", "gold", "brown", { climbable: true });
    scene("pyramid", "2", 3.2, { body: "tan" }, { climbable: true, container: true });
    scene("rope bridge", "3", 2.6, { body: "tan" }, { climbable: true, synonyms: ["swinging bridge"] });
    scene("quicksand", "3", 1.6, { body: "tan" }, { quicksand: true, plural: "quicksand" });
    scene("oasis", "3", 2.4, { body: "blue" }, { water: true, plural: "oases" });
    scene("flood", "3", 3.2, { body: "teal" }, { water: true, synonyms: ["tidal wave", "tsunami", "flood water"] });
    h.add("blizzard", { family: "sky", gender: "n", grade: "3", defaults: { body: "white" }, weather: "snow", drawAs: "snow", synonyms: ["snowstorm"] });
    h.add("sandstorm", { family: "sky", gender: "n", grade: "3", defaults: { body: "tan" }, weather: "wind", drawAs: "wind", synonyms: ["dust storm"] });

    // ---------- doing ----------
    move("explore", "2", "walk");
    move("hike", "2", "walk");
    move("wander", "3", "walk");
    move("cross", "2", "walk");
    h.forms("cross", ["crosses"]);
    act("camp", "2", "sit", join(TOGETHER, { pose: "sit", face: "happy" }));
    act("search", "2", "look", join(TOGETHER, { pose: "look" }));
    h.forms("search", ["searches"]);
    phrase("search for", "2", "find", OBJECT);
    h.forms("search for", ["searches for"]);
    phrase("hunt for", "2", "find", OBJECT);
    phrase("look for", "1", "find", OBJECT);
    act("find", "1", "find", OBJECT);
    h.forms("find", ["found"]);
    act("discover", "3", "find", OBJECT);
    act("escape", "2", "escape", TOGETHER);
    h.forms("escape", ["get away", "gets away", "got away", "getting away"]);
    act("survive", "3", "wave", join(TOGETHER, { face: "happy" }));
    act("rescue", "2", "help", join(h.AIMED_TOGETHER, { face: "happy" }));
    act("row", "2", "ride", join(OBJECT, TOGETHER));
    act("sail", "2", "ride", join(OBJECT, TOGETHER));
    act("signal", "3", "wave", BOTH);
    h.forms("signal", ["signalled", "signalling"]);
    phrase("send an sos", "3", "sos", TOGETHER);
    h.forms("send an sos", ["sent an sos", "send an s o s", "sends an s o s", "sent an s o s",
      "call for help", "calls for help", "called for help", "calling for help"]);
    act("erupt", "3", "erupt", TOGETHER);
    phrase("get lost", "1", "lost", TOGETHER);
    h.forms("get lost", ["got lost", "gotten lost"]);
    phrase("light a fire", "2", "light", TOGETHER);
    h.forms("light a fire", ["lit a fire", "light the fire", "lights the fire", "lit the fire", "lighting the fire",
      "light the campfire", "lights the campfire", "lit the campfire", "lighting the campfire"]);
    phrase("build a fire", "2", "light", TOGETHER);
    h.forms("build a fire", ["built a fire", "build the fire", "builds the fire", "built the fire", "building the fire"]);
    phrase("make a fire", "2", "light", TOGETHER);
    h.forms("make a fire", ["made a fire", "make the fire", "makes the fire", "made the fire", "making the fire",
      "start a fire", "starts a fire", "started a fire", "starting a fire"]);
    phrase("put out the fire", "2", "douse", TOGETHER);
    h.forms("put out the fire", ["put out the campfire", "puts out the campfire", "putting out the campfire"]);
    phrase("set up camp", "2", "sit", join(TOGETHER, { pose: "sit", face: "happy" }));
    h.forms("set up camp", ["make camp", "makes camp", "made camp", "making camp", "pitch the tent", "pitches the tent",
      "pitched the tent", "pitching the tent", "set up the tent", "sets up the tent", "setting up the tent"]);
    phrase("build a shelter", "3", "sit", join(TOGETHER, { pose: "sit", face: "happy" }));
    h.forms("build a shelter", ["built a shelter", "build the shelter", "builds the shelter", "built the shelter", "building the shelter"]);
    phrase("read the map", "2", "wayfind", TOGETHER);
    h.forms("read the map", ["read the treasure map", "reads the treasure map", "reading the treasure map"]);
    phrase("follow the map", "2", "wayfind", TOGETHER);
    phrase("find the way", "2", "wayfind", TOGETHER);
    h.forms("find the way", ["found the way"]);
    act("bury", "2", "bury", OBJECT);
    h.forms("bury", ["buries", "buried", "burying"]);

    // ---------- more words for core words ----------
    h.synonym("trek", "hike");
    h.synonym("journey", "hike");
    h.synonym("roam", "explore");
    h.synonym("venture", "explore");
    h.synonym("seek", "search");
    h.synonym("uncover", "discover");
    h.synonym("flee", "escape");
    h.synonym("sos", "send an sos");
    h.synonym("mayday", "send an sos");
    h.synonym("send a signal", "signal");
    h.synonym("blow up", "erupt");
    h.synonym("treasure island", "island");
    h.synonym("desert island", "island");
    h.synonym("rapids", "river");
    h.synonym("lagoon", "lake");
    h.synonym("cove", "beach");
    h.synonym("shore", "beach");
    h.synonym("sand", "beach");
    h.synonym("cavern", "cave");
    h.synonym("tunnel", "cave");
    h.synonym("hideout", "cave");
    h.synonym("peak", "mountain");
    h.synonym("summit", "mountain");
    h.synonym("lookout", "cliff");
    h.synonym("campground", "campsite");
    h.synonym("monsoon", "rain");
    h.synonym("avalanche", "snow");
    h.synonym("volcano island", "volcano");
    h.synonym("lava", "volcano");
    h.synonym("shipmate", "sailor");
    h.synonym("first mate", "sailor");
    h.synonym("deckhand", "sailor");
    h.synonym("pirate king", "pirate captain");
    h.synonym("backpacker", "hiker");
    h.synonym("mountain climber", "mountaineer");
    h.synonym("rock climber", "mountaineer");
    h.synonym("scuba diver", "diver");
    h.synonym("pirate ship", "ship");
    h.synonym("x marks the spot", "treasure map");
    h.synonym("loot", "treasure");
    h.synonym("booty", "treasure");
    h.synonym("doubloon", "coin");
    h.synonym("doubloons", "coin");
    h.synonym("hiking boots", "boots");
    h.synonym("walking stick", "stick");
    h.synonym("survival kit", "first aid kit");
    h.synonym("vine", "rope");
    h.synonym("vines", "rope");

    // how each creature and thing is drawn: a core kind to borrow, with
    // the bits that make this one itself; things with no core stand-in
    // have their own drawing in stage/draw_packs.js
    h.look("piranha", "fish");
    h.look("anaconda", "snake");
    h.look("cobra", "snake");
    h.look("leech", "worm");
    h.look("tarantula", "spider");
    h.look("wild boar", { base: "pig", ears: "pointed", tail: "tuft", features: ["tusks"] });
    h.look("treasure map", "map");
    h.look("journal", "book");
    h.look("ruby", "gem");
    h.look("emerald", "gem");
    h.look("rainforest", "jungle");
    h.look("flood", "sea");
  });
})();
