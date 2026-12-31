// Word pack 2: Fantasy and magic. Mermaids, elves, dragons of every size,
// spells, potions and the things of fairy tales. Loaded on top of the core
// (which already has the wizard, witch, fairy, princess, knight, castle,
// wand, crown, unicorn and dragon); see docs/09_vocabulary_packs.md.
(function () {
  var SM = globalThis.SM = globalThis.SM || {};
  SM.data.definePack("fantasy", "Fantasy and magic", function (h) {
    var person = h.person, dressed = h.dressed, monster = h.monster, beast = h.beast, bird = h.bird;
    var critter = h.critter, prop = h.prop, wear = h.wear, building = h.building, act = h.act, move = h.move, phrase = h.phrase;
    var join = h.join, TOGETHER = h.TOGETHER, OBJECT = h.OBJECT, AIMED = h.AIMED, BOTH = h.BOTH;

    // ---------- folk of the sea, the woods and the lamp ----------
    dressed("mermaid", "f", "K", "skin2", "red", "teal", { features: ["tail", "longHair"], swims: true, sound: "SPLASH" });
    person("merman", "m", "2", "skin3", "black", null, null, { features: ["tail"], swims: true, sound: "SPLASH", plural: "mermen" });
    person("elf", "n", "1", "skin1", "blonde", "green", "green", { features: ["pointyEars"], heightMul: 0.9, plural: "elves", wear: { hat: "green", shoes: "brown" } });
    person("gnome", "m", "2", "skin2", "white", "blue", "brown", { features: ["beard"], heightMul: 0.55, wear: { hat: "red" } });
    person("dwarf", "m", "2", "skin2", "brown", "red", "brown", { features: ["beard"], heightMul: 0.7, plural: "dwarves", wear: { hat: "brown" } });
    person("genie", "m", "2", "skyblue", "black", "purple", "purple", { features: ["bald"], flies: true, sound: "POOF", wear: { hat: "gold", shoes: "gold" } });
    dressed("fairy godmother", "f", "2", "skin2", "white", "skyblue", { features: ["wings", "longHair"], flies: true, sound: "BIBBIDI" });
    dressed("tooth fairy", "f", "1", "skin1", "blonde", "white", { features: ["wings", "longHair"], flies: true, heightMul: 0.8, plural: "tooth fairies" });
    dressed("snow queen", "f", "2", "skin1", "white", "skyblue", { features: ["longHair"], wear: { hat: "silver" } });
    person("hero", "m", "2", "skin3", "brown", "red", "blue", { wear: { cape: "red" }, plural: "heroes" });
    dressed("heroine", "f", "3", "skin2", "black", "red", { wear: { cape: "red" } });
    person("squire", "m", "3", "skin2", "auburn", "navy", "brown", { heightMul: 0.85 });
    person("jester", "n", "2", "skin2", "brown", "purple", "green", { wear: { hat: "purple", shoes: "green" }, sound: "HA-HA" });
    person("sorcerer", "m", "3", "skin3", "black", "navy", "navy", { wear: { hat: "navy", cape: "navy" }, synonyms: ["sorceress"] });
    person("prince charming", "m", "2", "skin2", "blonde", "white", "navy", { wear: { cape: "red" } });

    // ---------- monsters and beasts of legend ----------
    monster("goblin", "1", "lime", { heightMul: 0.75, sound: "HEH-HEH", features: ["pointyEars"] });
    monster("ogre", "1", "lime", { heightMul: 1.6, sound: "GRUMBLE" });
    monster("yeti", "2", "white", { heightMul: 1.5, sound: "RAWR", synonyms: ["abominable snowman", "bigfoot", "sasquatch"] });
    monster("imp", "3", "red", { heightMul: 0.5, sound: "TEE-HEE", features: ["pointyEars", "horns"] });
    monster("cyclops", "3", "tan", { heightMul: 1.7, sound: "HRMM", features: ["oneEye"], plural: "cyclopes" });
    monster("werewolf", "2", "brown", { heightMul: 1.2, sound: "AWOOO", plural: "werewolves" });
    person("vampire", "m", "2", "white", "black", "black", "black", { wear: { cape: "black" }, sound: "BLAH", features: ["fangs"], vampire: true });
    person("zombie", "n", "2", "lime", "brown", "grey", "brown", { sound: "BRAINS", features: ["zombie"] });
    person("skeleton", "n", "2", "white", null, "white", "white", { features: ["bald", "bones"], sound: "RATTLE", wear: { shoes: "white" } });
    person("mummy", "n", "2", "cream", null, "cream", "cream", { features: ["bald", "wrapped"], sound: "MMMPH", wear: { shoes: "cream" }, plural: "mummies" });
    beast("pegasus", "2", 1.0, "white", ["mane", "hooves", "wings"], "NEIGH", { rideable: true, flies: true, plural: "pegasuses", synonyms: ["flying horse", "winged horse"] });
    beast("griffin", "3", 1.2, "gold", ["wings", "beak", "mane"], "SCREECH", { rideable: true, flies: true, synonyms: ["gryphon", "griffon"] });
    beast("baby dragon", "K", 0.6, "green", ["wings", "horns", "spines", "longNeck"], "SQUEAK", { flies: true, monster: true, synonyms: ["dragonling", "little dragon"] });
    beast("ice dragon", "2", 1.3, "skyblue", ["wings", "horns", "spines", "longNeck"], "FREEZE", { rideable: true, flies: true, monster: true });
    beast("fire dragon", "2", 1.3, "red", ["wings", "horns", "spines", "longNeck"], "WHOOSH", { rideable: true, flies: true, monster: true });
    beast("hellhound", "4", 1.1, "black", ["teeth"], "GROWL", { monster: true, synonyms: ["three-headed dog"] });
    beast("centaur", "3", 1.2, "brown", ["mane", "hooves", "human"], "HELLO");
    beast("sphinx", "4", 1.2, "gold", ["mane", "human", "wings"], "RIDDLE", { plural: "sphinxes" });
    bird("phoenix", "2", "orange", "SCREE", { glows: true, plural: "phoenixes", synonyms: ["firebird"] });
    bird("thunderbird", "4", "navy", "BOOM");
    critter("sea serpent", "crawler", "2", 1.4, "teal", "HISS", { swims: true, monster: true, seaDweller: true, synonyms: ["sea snake"] });
    critter("sea monster", "octopus", "1", 1.5, "teal", "GLUB", { swims: true, monster: true });
    critter("kraken", "octopus", "3", 1.8, "purple", "RUMBLE", { swims: true, monster: true });
    critter("giant spider", "spider", "2", 1.4, "black", "SKITTER", { monster: true });
    critter("basilisk", "crawler", "4", 1.3, "green", "HISSS", { monster: true });

    // ---------- magic things ----------
    prop("potion", "1", 0.6, "purple", { drinkable: true, container: true, states: ["open"] });
    // the vampire's things (D69): he sleeps in a coffin, and garlic sends him
    // backing away with a hand over his nose
    prop("coffin", "2", 1.6, "black", { container: true, states: ["open"], coffin: true, synonyms: ["casket", "vampire's coffin", "vampire coffin"] });
    prop("garlic", "1", 0.5, "white", { edible: true, garlic: true, synonyms: ["garlic bulb", "clove of garlic", "garlic clove"] });
    prop("cauldron", "2", 1.0, "black", { container: true, states: ["open"] });
    prop("crystal ball", "2", 0.6, "skyblue", { glows: true });
    prop("broomstick", "1", 1.2, "tan", { rideable: true, flies: true, synonyms: ["flying broom", "witch's broom"] });
    prop("magic carpet", "1", 1.0, "red", { rideable: true, flies: true, sittable: true, synonyms: ["flying carpet"] });
    prop("spellbook", "2", 0.6, "purple", { states: ["open"], synonyms: ["spell book", "book of spells"] });
    prop("spell", "1", 0.5, "gold", { floats: true, flies: true });
    prop("sword", "1", 0.8, "silver");
    prop("shield", "1", 0.8, "red");
    prop("throne", "2", 1.2, "gold", { sittable: true });
    prop("magic mirror", "2", 1.0, "silver", { sound: "MIRROR MIRROR" });
    prop("dragon egg", "1", 0.5, "white", { states: ["open"] });
    prop("golden egg", "1", 0.4, "gold");
    prop("fairy dust", "1", 0.4, "gold", { floats: true, synonyms: ["pixie dust", "magic dust"] });
    prop("magic bean", "2", 0.3, "green", { edible: true, synonyms: ["magic beans"] });
    wear("tiara", "1", "hat", "silver");
    wear("helmet", "2", "hat", "silver");
    wear("armor", "2", "coat", "silver", { synonyms: ["armour", "suit of armor", "suit of armour"] });
    prop("scroll", "2", 0.5, "cream", { states: ["open"] });
    prop("magic lamp", "2", 0.6, "gold", { synonyms: ["genie lamp", "genie's lamp"] });
    prop("wishing well", "2", 1.4, "grey", { container: true });
    wear("glass slipper", "2", "shoes", "skyblue", { synonyms: ["glass slippers"] });
    prop("golden goose", "3", 0.8, "gold", { sound: "HONK" });
    prop("gold coin", "1", 0.3, "gold", { synonyms: ["gold coins", "coin", "coins"] });
    prop("magic ring", "3", 0.3, "gold", { synonyms: ["ring"] });
    prop("poison apple", "2", 0.4, "red", { edible: true, synonyms: ["poisoned apple"] });
    prop("pumpkin coach", "3", 1.6, "orange", { rideable: true, synonyms: ["pumpkin carriage", "carriage", "coach"] });
    prop("beanstalk", "2", 3.2, "green", { climbable: true, synonyms: ["magic beanstalk"] });

    // ---------- magic places ----------
    building("dungeon", "2", 2.6, "grey", "black", "brown");
    building("cottage", "2", 2.2, "cream", "brown", "green", { synonyms: ["hut"] });
    building("gingerbread house", "2", 2.2, "brown", "pink", "red", { edible: true, synonyms: ["candy house"] });
    building("palace", "2", 3.0, "white", "gold", "gold", { climbable: true });
    building("fortress", "3", 3.0, "grey", "grey", "brown", { climbable: true, plural: "fortresses" });
    h.scene("drawbridge", "3", 2.0, { wall: "brown", roof: "brown", door: "brown" }, { states: ["open"] });
    h.scene("moat", "3", 2.4, { body: "blue" }, { water: true });
    h.scene("enchanted forest", "2", 3.0, { body: "green" }, { container: true, synonyms: ["magic forest", "dark forest", "forest", "woods"] });
    h.scene("fairy ring", "3", 1.4, { body: "lime" }, { sittable: true });
    h.scene("portal", "3", 1.8, { body: "purple" }, { container: true, glows: true, synonyms: ["magic portal", "magic door"] });

    // ---------- magic doing ----------
    phrase("cast a spell", "2", "glow", join(OBJECT, { sound: "ZAP" }));
    h.forms("cast a spell", ["cast a spell on", "casts a spell on", "casting a spell on"]);
    phrase("cast a spell on", "2", "glow", join(AIMED, { sound: "ZAP" }));
    act("enchant", "3", "glow", join(AIMED, { sound: "SHIMMER" }));
    act("bewitch", "3", "glow", join(AIMED, { sound: "SHIMMER" }));
    act("hex", "3", "zot", join(AIMED, { sound: "HEX" }), { plural: "hexes" });
    h.forms("hex", ["hexes", "hexed", "hexing"]);
    act("curse", "3", "zot", join(AIMED, { sound: "DOOM" }));
    act("zap", "K", "zot", join(OBJECT, { sound: "ZAP" }));
    act("brew", "2", "cook", join(OBJECT, TOGETHER));
    phrase("breathe fire", "1", "roar", join(TOGETHER, { sound: "WHOOSH" }));
    h.forms("breathe fire", ["breathes fire", "breathed fire", "breathing fire"]);
    phrase("grant a wish", "2", "glow", join(TOGETHER, { face: "happy" }));
    phrase("make a wish", "1", "dream", join(TOGETHER, { face: "happy" }));
    h.forms("make a wish", ["made a wish", "makes a wish", "making a wish"]);
    act("wish", "1", "dream", TOGETHER);
    act("transform", "3", "change", TOGETHER);
    act("shapeshift", "4", "change", TOGETHER);
    act("teleport", "3", "teleport", TOGETHER);
    act("levitate", "3", "float", TOGETHER);
    act("haunt", "2", "scare", AIMED);
    act("poof", "K", "disappear", join(TOGETHER, { sound: "POOF" }));
    act("joust", "3", "fight", BOTH);
    act("duel", "3", "fight", BOTH);
    act("defeat", "3", "fight", AIMED);
    act("rescue", "2", "help", join(h.AIMED_TOGETHER, { face: "happy" }));
    act("guard", "2", "stand", join(OBJECT, { pose: "stand" }));
    act("rule", "3", "wave", join(TOGETHER, { pose: "stand" }));
    act("curtsy", "3", "bow", BOTH);
    h.forms("curtsy", ["curtsies", "curtsied", "curtsying"]);
    phrase("bow down", "2", "bow", BOTH);
    act("bewilder", "4", "scare", AIMED);
    act("summon", "3", "call", h.SOCIAL);
    act("banish", "4", "scare", AIMED);
    act("bless", "3", "thank", join(AIMED, { face: "happy" }));
    act("prophesy", "5", "say", TOGETHER);
    h.forms("prophesy", ["prophesies", "prophesied", "prophesying"]);
    act("conjure", "4", "glow", join(TOGETHER, { sound: "ABRACADABRA" }));
    phrase("say the magic words", "1", "glow", join(TOGETHER, { sound: "ABRACADABRA" }));
    h.forms("say the magic words", ["says the magic words", "said the magic words", "saying the magic words"]);
    move("swoop down", "3", "fly");
    h.forms("swoop down", ["swoops down", "swooped down", "swooping down"]);
    move("gallop away", "3", "run");
    h.forms("gallop away", ["gallops away", "galloped away", "galloping away"]);

    // ---------- more words for core words ----------
    h.synonym("magical", "sparkly");
    h.synonym("enchanted", "sparkly");
    h.synonym("glittery", "sparkly");
    h.synonym("glitter", "glow");
    h.synonym("shimmer", "glow");
    h.synonym("twinkle", "glow");
    h.synonym("hover", "float");
    h.synonym("soar", "fly");
    h.synonym("magic wand", "wand");
    h.synonym("magic hat", "hat");
    h.synonym("wizard hat", "hat");
    h.synonym("witch hat", "hat");
    h.synonym("pointy hat", "hat");
    h.synonym("wizard tower", "tower");
    h.synonym("sea witch", "witch");
    h.synonym("good witch", "witch");
    h.synonym("wicked witch", "witch");
    h.synonym("evil queen", "queen");
    h.synonym("fairy queen", "fairy");
    h.synonym("pixie", "fairy");
    h.synonym("sprite", "fairy");
    h.synonym("nymph", "fairy");
    h.synonym("leprechaun", "gnome");
    h.synonym("hobbit", "dwarf");
    h.synonym("troll king", "troll");
    h.synonym("beast", "monster");
    h.synonym("creature", "monster");
    h.synonym("wyvern", "dragon");
    h.synonym("drake", "dragon");
    h.synonym("treasure chest", "treasure");
    h.synonym("jewels", "treasure");
    h.synonym("magic potion", "potion");
    h.synonym("love potion", "potion");
    h.synonym("elixir", "potion");
    h.synonym("magic sword", "sword");
    h.synonym("blade", "sword");
    h.synonym("dagger", "sword");
    h.synonym("lance", "sword");
    h.synonym("steed", "horse");
    h.synonym("charger", "horse");
    h.synonym("noble steed", "horse");
    h.synonym("kingdom", "castle");
    h.synonym("royal castle", "castle");
    h.synonym("lair", "cave");
    h.synonym("dragon's lair", "cave");
    h.synonym("dragon lair", "cave");
    h.synonym("vanish", "disappear");
    h.synonym("abracadabra", "say the magic words");
    h.synonym("hocus pocus", "say the magic words");
    h.synonym("alakazam", "say the magic words");
    h.synonym("bibbidi bobbidi boo", "say the magic words");

    // how each creature and thing is drawn: a core kind to borrow, with
    // the bits that make this one itself; things with no core stand-in
    // have their own drawing in stage/draw_packs.js
    h.look("pegasus", { base: "horse", features: ["mane", "hooves", "wings"] });
    h.look("griffin", { base: "lion", muzzle: "pointy", features: ["wings", "whiskers"] });
    h.look("baby dragon", { base: "dragon", body: 0.6, leg: 0.6, head: 1.2 });
    h.look("ice dragon", { base: "dragon", fur: "#a9d8f0" });
    h.look("fire dragon", { base: "dragon", fur: "#d9482f" });
    h.look("hellhound", { base: "wolf", body: 1.1, features: ["teeth"] });
    h.look("centaur", { base: "horse" });
    h.look("sphinx", { base: "lion", features: ["mane"] });
    h.look("phoenix", "eagle");
    h.look("thunderbird", "eagle");
    h.look("sea serpent", "snake");
    h.look("sea monster", "octopus");
    h.look("kraken", "octopus");
    h.look("giant spider", "spider");
    h.look("basilisk", "snake");
    h.look("broomstick", "broom");
    h.look("magic carpet", "blanket");
    h.look("spellbook", "book");
    h.look("magic mirror", "mirror");
    h.look("golden egg", "egg");
    h.look("magic bean", "seed");
    h.look("gold coin", "coin");
    h.look("poison apple", "apple");
    h.look("cottage", "house");
    h.look("gingerbread house", "house");
    h.look("palace", "castle");
    h.look("fortress", "castle");
    h.look("moat", "pond");
  });
})();
