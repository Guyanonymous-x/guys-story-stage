// Word pack 4: Building and game worlds. Players, builders and miners,
// creepers that hiss and go BOOM, slimes that split, golems that guard,
// blocks that stack into towers and pop when punched, crafting tables,
// furnaces, TNT, minecarts, portals (the Fantasy pack's), spawn points,
// level-ups and game overs, and the child who gets sucked into the game.
// Generic game words only, never a trademark or a named character. Loaded
// on top of the core (which already has blocks, box, bed, door, ladder,
// fence, cake, cookie, bread, apple, carrot, map, star, robot, ghost, bat,
// cave, tower, farm, build, dig, break, explode); see
// docs/09_vocabulary_packs.md.
(function () {
  var SM = globalThis.SM = globalThis.SM || {};
  SM.data.definePack("building", "Building and game worlds", function (h) {
    var person = h.person, dressed = h.dressed, monster = h.monster, critter = h.critter, prop = h.prop, wear = h.wear;
    var scene = h.scene, building = h.building, act = h.act, phrase = h.phrase, noise = h.noise;
    var join = h.join, TOGETHER = h.TOGETHER, OBJECT = h.OBJECT, BOTH = h.BOTH;

    // ---------- people and players ----------
    person("player", "m", "1", "skin2", "brown", "teal", "navy", { sound: "LET'S PLAY", synonyms: ["player one", "player two", "video game player"] });
    dressed("gamer", "f", "2", "skin3", "black", "purple", { features: ["ponytail"], wear: { hat: "black" }, sound: "ONE MORE LEVEL" });
    person("builder", "m", "1", "skin1", "ginger", "orange", "blue", { features: ["cap"], wear: { hat: "yellow", shoes: "brown" }, sound: "BUILD IT" });
    person("miner", "m", "2", "skin4", "black", "grey", "brown", { features: ["cap", "beard"], wear: { hat: "yellow", shoes: "black" }, sound: "DIG DIG" });
    person("villager", "n", "2", "skin3", "brown", "green", "brown", { onlySays: "Hmm.", sound: "HMM", heightMul: 1.05, wear: { shoes: "brown" } });
    person("trader", "m", "3", "dark", "black", "gold", "purple", { features: ["beard"], wear: { hat: "purple", shoes: "black" }, sound: "TRADE?", synonyms: ["merchant", "shopkeeper"] });
    person("avatar", "n", "3", "skin2", "blonde", "blue", "blue", { sound: "READY" });
    person("noob", "n", "2", "skin1", "brown", "yellow", "green", { clumsy: true, sound: "OOPS", synonyms: ["newbie", "beginner"] });
    dressed("pro", "f", "3", "skin4", "black", "red", { features: ["bun"], wear: { hat: "red" }, sound: "EASY", synonyms: ["pro gamer", "pro player"] });
    monster("boss", "2", "purple", { boss: true, heightMul: 1.6, features: ["horns", "fangs"], sound: "MWAHAHA", plural: "bosses", synonyms: ["big boss", "boss monster"] });
    monster("final boss", "3", "red", { boss: true, heightMul: 2.0, features: ["horns", "fangs"], sound: "FINAL ROUND", plural: "final bosses", synonyms: ["end boss", "last boss"] });
    person("game master", "m", "3", "skin3", "grey", "navy", "black", { features: ["glasses", "beard"], wear: { hat: "navy", shoes: "black" }, sound: "GAME ON" });
    dressed("coder", "f", "3", "skin1", "auburn", "teal", { features: ["glasses", "ponytail"], sound: "HELLO WORLD", synonyms: ["programmer", "hacker"] });

    // ---------- creatures and mobs ----------
    // the creeper and the slime have no limbs: they are drawn with their own
    // sprites and act with their whole bodies, like a thing that wakes up
    h.add("creeper", { family: "prop", monster: true, gender: "n", grade: "2", size: 1.2, creeper: true, sound: "SSSS",
      defaults: { body: "green" } });
    h.add("slime", { family: "prop", monster: true, gender: "n", grade: "2", size: 1.0, slime: true, sound: "SQUISH",
      defaults: { body: "lime" }, synonyms: ["slime cube", "jelly cube"] });
    monster("golem", "2", "grey", { golem: true, heightMul: 1.5, sound: "STOMP", synonyms: ["stone golem", "rock golem"] });
    monster("iron golem", "3", "silver", { golem: true, heightMul: 1.7, sound: "CLANK" });
    monster("snow golem", "3", "white", { golem: true, heightMul: 1.2, sound: "BRRR", synonyms: ["snowman golem"] });
    h.add("blaze", { family: "prop", monster: true, gender: "n", grade: "3", size: 1.1, flies: true, glows: true, sound: "WHOOSH",
      defaults: { body: "orange" }, synonyms: ["fire mob"] });
    critter("spider jockey", "spider", "3", 1.2, "black", "CLATTER", { monster: true, synonyms: ["spider rider"] });
    monster("mob", "2", "lime", { heightMul: 0.9, sound: "GRR", synonyms: ["game monster"] });
    prop("monster in a box", "2", 1.0, "tan", { container: true, states: ["open"], sound: "BOO", plural: "monsters in a box",
      synonyms: ["monster box", "monster in the box"] });

    // ---------- blocks ----------
    prop("block", "1", 0.9, "tan", { block: true, stackable: true, states: ["broken"], synonyms: ["cube", "building block", "game block"] });
    prop("dirt block", "1", 0.9, "brown", { block: true, stackable: true, states: ["broken"], synonyms: ["dirt", "grass block", "mud block"] });
    prop("stone block", "1", 0.9, "grey", { block: true, stackable: true, states: ["broken"], synonyms: ["cobblestone", "cobble"] });
    prop("wood block", "1", 0.9, "brown", { block: true, stackable: true, states: ["broken"], synonyms: ["plank", "planks", "wood plank", "log block"] });
    prop("glass block", "2", 0.9, "skyblue", { block: true, stackable: true, states: ["broken"], synonyms: ["glass cube"] });
    prop("gold block", "2", 0.9, "gold", { block: true, stackable: true, treasure: true, states: ["broken"], synonyms: ["gold cube", "gold ingot", "gold bar"] });
    prop("ore", "3", 0.9, "grey", { block: true, ore: true, states: ["broken"], synonyms: ["iron ore", "gold ore", "diamond ore"] });

    // ---------- things ----------
    prop("diamond", "2", 0.5, "skyblue", { treasure: true });
    prop("iron", "3", 0.5, "silver", { synonyms: ["iron ingot", "iron bar"] });
    prop("coal", "3", 0.5, "black", { plural: "coal", synonyms: ["charcoal", "lump of coal"] });
    prop("torch", "2", 0.7, "brown", { fire: true, states: ["lit", "out"], synonyms: ["wall torch", "flaming torch"] });
    prop("crafting table", "2", 1.1, "brown", { crafts: true, sittable: false, synonyms: ["workbench", "work bench", "craft table"] });
    prop("furnace", "3", 1.1, "grey", { furnace: true, container: true, states: ["lit"], synonyms: ["smelter", "stone oven"] });
    prop("anvil", "3", 0.9, "black", { synonyms: ["iron anvil"] });
    prop("storage chest", "2", 1.0, "brown", { container: true, states: ["open"], synonyms: ["game chest", "loot chest", "item chest"] });
    prop("sign", "1", 0.9, "brown", { states: ["open"], synonyms: ["signpost", "sign post", "wooden sign"] });
    prop("lever", "3", 0.6, "grey", { states: ["on"], synonyms: ["switch", "button", "stone button"] });
    prop("pressure plate", "3", 0.6, "grey", { synonyms: ["step plate", "floor plate"] });
    prop("redstone", "3", 0.6, "red", { glows: true, plural: "redstone", synonyms: ["red stone", "redstone dust"] });
    h.add("minecart", { family: "vehicle", gender: "n", grade: "2", size: 1.2, rideable: true, cart: true, sound: "RATTLE",
      defaults: { body: "grey" }, synonyms: ["mine cart", "rail cart"] });
    scene("rail", "2", 1.8, { body: "grey" }, { rail: true, synonyms: ["rails", "track", "train track", "mine track"] });
    wear("elytra wings", "3", "cape", "grey", { synonyms: ["elytra", "glider wings"] });
    prop("axe", "2", 0.8, "grey", { synonyms: ["hatchet", "stone axe", "iron axe", "diamond axe"] });
    prop("arrow", "2", 0.7, "brown", { synonyms: ["arrows"] });
    prop("tnt", "2", 0.9, "red", { tnt: true, states: ["lit"], sound: "BOOM", plural: "tnt", synonyms: ["dynamite", "t n t", "tnt block"] });
    prop("firework", "2", 0.7, "red", { synonyms: ["fireworks", "firework rocket"] });
    prop("potato", "1", 0.5, "tan", { edible: true, plural: "potatoes", synonyms: ["baked potato", "spud"] });
    prop("pumpkin", "1", 0.8, "orange", { edible: true, synonyms: ["jack o lantern", "carved pumpkin"] });
    prop("power-up", "2", 0.6, "gold", { powerUp: true, glows: true, synonyms: ["powerup", "boost", "power mushroom"] });
    prop("extra life", "2", 0.5, "red", { life: true, sound: "DING", plural: "extra lives", synonyms: ["1 up", "one up", "spare life"] });
    prop("heart", "1", 0.5, "red", { life: true, synonyms: ["pixel heart", "health", "hit points", "health heart"] });
    prop("high score", "2", 1.0, "navy", { synonyms: ["score", "scoreboard", "leaderboard", "top score"] });
    prop("controller", "1", 0.6, "black", { controller: true, sound: "BLIP", synonyms: ["gamepad", "game controller", "remote", "joystick"] });
    prop("console", "2", 0.9, "black", { controller: true, sound: "BLIP", synonyms: ["game console", "gaming console"] });
    prop("computer", "2", 1.1, "silver", { controller: true, screen: true, sound: "BLIP", synonyms: ["pc", "laptop", "gaming pc", "monitor", "screen"] });
    wear("headset", "2", "hat", "black", { synonyms: ["headphones", "gaming headset"] });
    prop("cheat code", "3", 0.6, "cream", { cheat: true, synonyms: ["cheat", "cheats", "secret code"] });
    prop("glitch", "3", 0.7, "purple", { glitchy: true, plural: "glitches", synonyms: ["game glitch"] });

    // ---------- places ----------
    scene("mine", "2", 2.8, { body: "grey" }, { container: true, climbable: true, synonyms: ["gold mine", "diamond mine", "the mines"] });
    scene("mineshaft", "3", 2.8, { body: "brown" }, { container: true, climbable: true, synonyms: ["mine shaft", "shaft"] });
    scene("village", "2", 3.2, { body: "tan" }, { container: true, synonyms: ["town", "block village"] });
    building("house of blocks", "1", 2.8, "tan", "red", "brown", { synonyms: ["block house", "blocky house", "house made of blocks"] });
    building("pixel castle", "2", 3.2, "grey", "navy", "brown", { climbable: true, synonyms: ["block castle", "blocky castle"] });
    scene("fire world", "3", 3.2, { body: "red" }, { hot: true, synonyms: ["lava world", "fire land", "lava land"] });
    scene("void", "3", 3.2, { body: "black" }, { synonyms: ["the end", "end world", "empty world", "dark void"] });
    scene("snowy biome", "3", 3.0, { body: "white" }, { synonyms: ["snow biome", "ice biome", "snow world", "ice world", "biome"] });
    scene("spawn point", "2", 1.4, { body: "lime" }, { spawnPoint: true, synonyms: ["respawn point", "start point"] });
    scene("checkpoint", "2", 1.6, { body: "green" }, { checkpoint: true, synonyms: ["save point", "check point", "flag point"] });
    scene("level", "2", 2.2, { body: "blue" }, { climbable: true, sittable: true, synonyms: ["level one", "level 1", "level two", "level 2", "next level", "stage one"] });
    scene("game world", "2", 3.4, { body: "green" }, { container: true, synonyms: ["video game", "game", "computer game", "block world", "block game"] });
    scene("arena", "3", 3.2, { body: "tan" }, { container: true, synonyms: ["battle arena", "boss arena", "boss room"] });
    scene("maze", "2", 3.0, { body: "green" }, { container: true, synonyms: ["labyrinth", "hedge maze"] });
    prop("server", "3", 1.2, "black", { glows: true, synonyms: ["game server", "server rack"] });

    // ---------- doing ----------
    act("mine", "2", "mine", TOGETHER);
    act("craft", "2", "craft", TOGETHER);
    act("place", "1", "place", OBJECT);
    act("stack", "1", "place", OBJECT);
    act("punch", "2", "punch", OBJECT);
    h.forms("punch", ["punches"]);
    act("chop", "2", "punch", OBJECT);
    act("smelt", "3", "smelt", TOGETHER);
    act("trade", "3", "trade", BOTH);
    h.forms("trade", ["trades with", "traded with", "trading with"]);
    act("respawn", "2", "respawn", TOGETHER);
    h.forms("respawn", ["spawn", "spawns", "spawned", "spawning", "revive", "revives", "revived", "reviving"]);
    act("teleport", "3", "teleport", TOGETHER);
    h.forms("teleport", ["warp", "warps", "warped", "warping", "tp", "tps"]);
    phrase("level up", "1", "levelup", TOGETHER);
    h.forms("level up", ["levelled up", "levelling up", "levels-up", "level-up"]);
    phrase("power up", "1", "levelup", TOGETHER);
    h.forms("power up", ["powers-up", "power-up"]);
    act("win", "1", "win", TOGETHER);
    h.forms("win", ["won", "win the game", "wins the game", "won the game", "winning the game"]);
    act("lose", "1", "lose", TOGETHER);
    h.forms("lose", ["lost", "loses", "losing", "lose the game", "loses the game", "lost the game", "losing the game"]);
    phrase("game over", "1", "gameover", TOGETHER);
    h.forms("game over", ["gets a game over", "get a game over", "got a game over", "getting a game over", "game-over"]);
    phrase("glitch out", "3", "glitchout", TOGETHER);
    h.forms("glitch out", ["glitches out", "bug out", "bugs out", "bugged out", "bugging out"]);
    act("lag", "3", "lag", TOGETHER);
    h.forms("lag", ["lagged", "lagging"]);
    phrase("log in", "2", "login", TOGETHER);
    h.forms("log in", ["sign in", "signs in", "signed in", "signing in", "log on", "logs on", "logged on", "logging on"]);
    phrase("log out", "2", "logout", TOGETHER);
    h.forms("log out", ["sign out", "signs out", "signed out", "signing out", "log off", "logs off", "logged off", "logging off"]);
    phrase("press start", "1", "pressstart", TOGETHER);
    h.forms("press start", ["presses start", "hit start", "hits start"]);
    act("pause", "2", "pause", TOGETHER);
    h.forms("pause", ["pause the game", "pauses the game", "paused the game", "pausing the game"]);
    phrase("save the game", "2", "savegame", TOGETHER);
    h.forms("save the game", ["save game", "saves game", "saved game", "saving game"]);
    phrase("load the game", "2", "loadgame", TOGETHER);
    h.forms("load the game", ["load game", "loads game", "loaded game", "loading game", "load the save", "loads the save", "loaded the save"]);
    phrase("get sucked into the game", "2", "suckedin", TOGETHER);
    h.forms("get sucked into the game", ["got sucked into the game", "gotten sucked into the game", "is sucked into the game",
      "was sucked into the game", "are sucked into the game", "were sucked into the game", "sucked into the game",
      "get sucked into the video game", "gets sucked into the video game", "got sucked into the video game",
      "get sucked into the computer", "gets sucked into the computer", "got sucked into the computer",
      "get pulled into the game", "gets pulled into the game", "got pulled into the game"]);
    phrase("beat the boss", "2", "beatboss", TOGETHER);
    h.forms("beat the boss", ["beats the boss", "beat the final boss", "beats the final boss", "beating the final boss",
      "defeat the boss", "defeats the boss", "defeated the boss", "defeating the boss"]);
    phrase("light the tnt", "2", "lighttnt", TOGETHER);
    h.forms("light the tnt", ["lit the tnt", "light the dynamite", "lights the dynamite", "lit the dynamite", "lighting the dynamite"]);
    phrase("ride the minecart", "2", "ridecart", TOGETHER);
    h.forms("ride the minecart", ["rode the minecart", "ridden the minecart", "riding the minecart",
      "ride the mine cart", "rides the mine cart", "rode the mine cart", "riding the mine cart"]);
    phrase("open the portal", "3", "openportal", TOGETHER);
    h.forms("open the portal", ["go through the portal", "goes through the portal", "went through the portal", "going through the portal"]);
    phrase("craft a sword", "2", "craftsword", TOGETHER);
    h.forms("craft a sword", ["craft the sword", "crafts the sword", "crafted the sword", "crafting the sword", "make a sword", "makes a sword", "made a sword"]);
    phrase("place a block", "1", "placeblock", TOGETHER);
    h.forms("place a block", ["place the block", "places the block", "placed the block", "placing the block",
      "put down a block", "puts down a block", "put a block", "puts a block"]);
    phrase("break a block", "1", "breakblock", TOGETHER);
    h.forms("break a block", ["broke a block", "broken a block", "break the block", "breaks the block", "broke the block", "breaking the block",
      "punch a block", "punches a block", "punched a block", "punching a block"]);
    act("type", "2", "typecode", TOGETHER);
    h.forms("type", ["type in", "types in", "typed in", "typing in", "enter the cheat code", "enters the cheat code", "entered the cheat code"]);
    noise("boom", "1", "BOOM");
    noise("ding", "1", "DING");

    // ---------- more words for core and pack words ----------
    h.synonym("bricks of gold", "gold block");
    h.synonym("block of dirt", "dirt block");
    h.synonym("block of stone", "stone block");
    h.synonym("block of wood", "wood block");
    h.synonym("block of glass", "glass block");
    h.synonym("block of gold", "gold block");
    h.synonym("gems", "diamond");
    h.synonym("blue gem", "diamond");
    h.synonym("flame torch", "torch");
    h.synonym("crafting bench", "crafting table");
    h.synonym("oven", "furnace");
    h.synonym("treasure box", "storage chest");
    h.synonym("wagon cart", "minecart");
    h.synonym("rail track", "rail");
    h.synonym("explosive", "tnt");
    h.synonym("explosives", "tnt");
    h.synonym("mushroom", "power-up");
    h.synonym("lives", "extra life");
    h.synonym("points", "high score");
    h.synonym("gamepad controller", "controller");
    h.synonym("tv", "computer");
    h.synonym("television", "computer");
    h.synonym("cheat sheet", "cheat code");
    h.synonym("tunnel mine", "mine");
    h.synonym("quarry", "mine");
    h.synonym("hamlet", "village");
    h.synonym("block tower", "tower");
    h.synonym("pixel tower", "tower");
    h.synonym("sapling", "tree");
    h.synonym("lobby", "arena");
    h.synonym("game lobby", "arena");
    h.synonym("ice land", "snowy biome");
    h.synonym("pixel", "block");
    h.synonym("pixels", "block");
    h.synonym("hit", "punch");
    h.synonym("hits", "punch");
    h.synonym("whack", "punch");
    h.synonym("forge", "craft");
    h.synonym("destroy", "break");
    h.synonym("smash up", "break");
    h.synonym("blow up the tnt", "light the tnt");
    h.synonym("beam", "teleport");
    h.synonym("zoom", "teleport");
    h.synonym("victory", "win");
    h.synonym("quit", "log out");
    h.synonym("gg", "win");

    // how each thing is drawn: a core kind to borrow where one fits; the
    // rest have their own drawing in stage/draw_packs.js
    h.look("spider jockey", "spider");
  });
})();
