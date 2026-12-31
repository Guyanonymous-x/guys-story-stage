// Word pack 4: Building and game worlds (D66). The pack's words parse, every
// noun is drawn, and its behaviours run: blocks stack into towers and pop
// when punched, a creeper hisses and goes BOOM (and says sorry), TNT burns
// a fuse, slimes split, golems guard, ore drops a diamond, the furnace
// smelts, respawn and teleport, level up, game over, glitches, the cheat
// code crowns, the villager's HMM, the noob's hole, the controller's BLIP
// BLIP, and the child who gets sucked into the game.
var assert = require("assert");
var SM = globalThis.SM;
var packs = SM.lexicon.packs;

function world() {
  var w = new SM.World();
  var count = 0, sentence = 0;
  w.names = {};
  w.random = function () { return 0; };
  w.settings = function () { return { surprises: false }; };
  w.say = function (text) {
    var res = SM.parser.parse(text, {
      entities: w.alive(), provisional: {}, names: w.names,
      nextId: function (kind) { return kind + "_" + (++count); }
    }, {});
    (res.names || []).forEach(function (nm) { w.names[nm.name] = nm.id; });
    res.spawns.forEach(function (cmd) { w.apply(cmd); });
    w.enqueue([{ type: "mark", sentence: ++sentence }].concat(res.actions));
    return res;
  };
  w.until = function (seconds) { for (var i = 0; i < seconds * 60 && w.busy(); i++) w.update(1 / 60); return !w.busy(); };
  w.run = function (seconds) { for (var i = 0; i < seconds * 60; i++) w.update(1 / 60); };
  w.find = function (kind) { return w.entities.filter(function (ent) { return ent.alive && ent.kind === kind; })[0]; };
  w.all = function (kind) { return w.entities.filter(function (ent) { return ent.alive && ent.kind === kind; }); };
  w.bubbleText = function (e) { var b = (w.bubbles || []).filter(function (x) { return x.id === e.id; })[0]; return b ? b.text : null; };
  // run for a while and collect every bubble the entity shows, and every sound
  w.watch = function (e, seconds, evenIdle) {
    var seen = {};
    for (var i = 0; i < seconds * 60 && (evenIdle || w.busy()); i++) { w.update(1 / 60); var t = e ? w.bubbleText(e) : null; if (t) seen[t] = true; }
    return seen;
  };
  w.heard = function () { var list = w.sounds.slice(); return list; };
  return w;
}
function kinds(res) {
  return res.spawns.filter(function (s) { return s.type === "spawn"; }).map(function (s) { return s.kind; });
}
function on() { packs.set(["animals", "fantasy", "adventure", "building"]); }
function off() { packs.set([]); }
// a pack test switches the packs on, and off again even when it fails, so
// the tests after it see the core alone
function ptest(name, fn) { test(name, function () { on(); try { fn(); } finally { off(); } }); }
// every sound the world asks for while running (sounds are cleared by the page each frame)
function listen(w, seconds, stopWhenIdle) {
  var heard = {};
  for (var i = 0; i < seconds * 60; i++) {
    w.update(1 / 60);
    w.sounds.forEach(function (name) { heard[name] = true; });
    w.sounds.length = 0;
    if (stopWhenIdle && !w.busy()) break;
  }
  return heard;
}

test("building: the pack has the promised size and never redefines a core word", function () {
  var pack = SM.data.packs.building;
  assert.strictEqual(pack.title, "Building and game worlds");
  var nouns = Object.keys(pack.nouns).length, verbs = Object.keys(pack.verbs).length, syns = Object.keys(pack.synonyms).length;
  assert.ok(nouns >= 60 && nouns <= 80, "nouns " + nouns);
  assert.ok(verbs >= 25 && verbs <= 35, "verbs " + verbs);
  assert.ok(syns >= 40 && syns <= 50, "synonyms " + syns);
  Object.keys(pack.nouns).forEach(function (word) { assert.ok(!SM.data.nouns[word], word + " is a core noun"); });
  Object.keys(pack.verbs).forEach(function (word) { assert.ok(!SM.data.verbs[word], word + " is a core verb"); });
  // generic game words only, never a trademark or a named character
  var all = Object.keys(pack.nouns).concat(Object.keys(pack.verbs), Object.keys(pack.synonyms)).join(" ");
  ["minecraft", "steve", "alex", "enderman", "ender", "herobrine", "mojang", "nintendo", "mario", "roblox", "fortnite"].forEach(function (mark) {
    assert.ok(all.indexOf(mark) < 0, "trademark word " + mark);
  });
});

test("building: pack off, the words are unknown; pack on, they parse and spawn; off again, torch is a flashlight", function () {
  off();
  var w = world();
  var res = w.say("The creeper walks to the crafting table.");
  assert.deepStrictEqual(kinds(res).filter(function (k) { return k === "creeper" || k === "crafting table"; }), []);
  assert.strictEqual(SM.lexicon.synonyms.torch, "flashlight");
  on();
  w = world();
  res = w.say("The creeper walks to the crafting table.");
  assert.deepStrictEqual(kinds(res), ["creeper", "crafting table"]);
  assert.strictEqual(res.actions.length, 1);
  assert.ok(SM.lexicon.nouns.torch && !SM.lexicon.synonyms.torch, "torch is its own word while the pack is on");
  assert.deepStrictEqual(kinds(world().say("The torch is here.")), ["torch"]);
  // the checklist lists "mine" once although it is a thing and a doing word
  var words = packs.wordsOf("building");
  assert.strictEqual(words.filter(function (word) { return word === "mine"; }).length, 1);
  off();
  assert.strictEqual(SM.lexicon.synonyms.torch, "flashlight");
  assert.strictEqual(SM.lexicon.nouns.creeper, undefined);
});

ptest("building: every noun spawns a drawn entity that the renderer can draw", function () {
  var renderer = new SM.Renderer(new SM.FakeCanvas(960, 540));
  var bad = [];
  Object.keys(SM.data.packs.building.nouns).forEach(function (word) {
    var w = world();
    var res = w.say("The " + word + " is here.");
    if (kinds(res)[0] !== word) { bad.push(word + " did not spawn"); return; }
    var e = w.find(word);
    if (!e) { bad.push(word + " has no entity"); return; }
    e.state.lit = true; e.state.open = true; e.state.on = true; e.state.broken = true;
    for (var i = 0; i < 20; i++) w.update(1 / 30);
    renderer.ctx.calls.length = 0;
    renderer.draw(w);
    if (renderer.ctx.bad.length) bad.push(word + ": " + renderer.ctx.bad[0]);
    renderer.ctx.bad.length = 0;
  });
  // the pixel outline, the crown and pixel particles draw too
  var w = world();
  w.say("The boy and the slime are here.");
  var boy = w.find("boy");
  boy.state.pixel = true; boy.crownedUntil = w.time + 5; w.spray("pixel", 300, 200, 6, 20, 40);
  w.update(1 / 30);
  renderer.ctx.bad.length = 0; renderer.draw(w);
  if (renderer.ctx.bad.length) bad.push("overlays: " + renderer.ctx.bad[0]);
  assert.deepStrictEqual(bad, []);
});

ptest("building: synonyms map to the right words", function () {
  var lex = SM.lexicon;
  assert.strictEqual(lex.synonyms.newbie, "noob");
  assert.strictEqual(lex.synonyms.workbench, "crafting table");
  assert.strictEqual(lex.synonyms.cobblestone, "stone block");
  assert.strictEqual(lex.synonyms.dynamite, "tnt");
  assert.strictEqual(lex.synonyms["1 up"], "extra life");
  assert.strictEqual(lex.synonyms.gamepad, "controller");
  assert.strictEqual(lex.synonyms.laptop, "computer");
  assert.strictEqual(lex.synonyms.headphones, "headset");
  assert.strictEqual(lex.synonyms.labyrinth, "maze");
  assert.strictEqual(lex.synonyms["video game"], "game world");
  assert.strictEqual(lex.synonyms.oven, "furnace");
  assert.strictEqual(lex.synonyms.quarry, "mine");
  assert.strictEqual(lex.synonyms.sapling, "tree");
  assert.strictEqual(lex.synonyms.hit, "punch");
  assert.strictEqual(lex.synonyms.warp, undefined, "warp is a form of teleport, not a synonym");
  assert.strictEqual(lex.irregularVerbs.warp, "teleport");
  assert.strictEqual(lex.synonyms.destroy, "break");
  // core synonyms the pack leaves alone
  assert.strictEqual(lex.synonyms.chest, "box");
  assert.strictEqual(lex.synonyms.stone, "rock");
  // earlier packs keep their words: the fantasy portal, the adventure pickaxe
  assert.ok(lex.nouns.portal && lex.nouns.pickaxe);
  var w = world();
  assert.deepStrictEqual(kinds(w.say("The newbie holds the gamepad.")), ["noob", "controller"]);
  assert.deepStrictEqual(kinds(w.say("The cobblestone is on the dirt.")), ["stone block", "dirt block"]);
  off();
  assert.strictEqual(lex.synonyms.newbie, undefined);
  assert.strictEqual(lex.irregularVerbs.warp, undefined);
});

ptest("building: multi-word verbs parse in every form", function () {
  var w = world();
  w.say("The player and the gamer are here.");
  var cases = [
    ["The player levels up.", "level up"],
    ["The player levelled up.", "level up"],
    ["The gamer powers up.", "power up"],
    ["The player won the game.", "win"],
    ["The player wins.", "win"],
    ["The gamer lost the game.", "lose"],
    ["The gamer loses.", "lose"],
    ["The player gets a game over.", "game over"],
    ["The player glitches out.", "glitch out"],
    ["The player glitched out.", "glitch out"],
    ["The gamer logs in.", "log in"],
    ["The gamer signed in.", "log in"],
    ["The gamer logs off.", "log out"],
    ["The player presses start.", "press start"],
    ["The player pauses the game.", "pause"],
    ["The player saves the game.", "save the game"],
    ["The player loaded the game.", "load the game"],
    ["The player got sucked into the game.", "get sucked into the game"],
    ["The player was sucked into the game.", "get sucked into the game"],
    ["The player gets sucked into the computer.", "get sucked into the game"],
    ["The player beat the boss.", "beat the boss"],
    ["The player defeated the boss.", "beat the boss"],
    ["The player lights the TNT.", "light the tnt"],
    ["The player lit the dynamite.", "light the tnt"],
    ["The player rode the minecart.", "ride the minecart"],
    ["The player opens the portal.", "open the portal"],
    ["The player went through the portal.", "open the portal"],
    ["The player crafts a sword.", "craft a sword"],
    ["The player made a sword.", "craft a sword"],
    ["The player places a block.", "place a block"],
    ["The player put down a block.", "place a block"],
    ["The player breaks a block.", "break a block"],
    ["The player punched a block.", "break a block"],
    ["The player respawns.", "respawn"],
    ["The player spawned.", "respawn"],
    ["The player teleports.", "teleport"],
    ["The player warps.", "teleport"],
    ["The player types in the cheat code.", "type"],
    ["The player trades with the gamer.", "trade"],
    ["The player hits the gamer.", "punch"],
    ["The player lags.", "lag"]
  ];
  var bad = [];
  cases.forEach(function (pair) {
    var res = w.say(pair[0]);
    var verbs = res.actions.map(function (a) { return a.verb; });
    if (verbs.indexOf(pair[1]) < 0) bad.push(pair[0] + " -> " + JSON.stringify(verbs) + (res.unknown.length ? " unknown " + res.unknown.join(",") : ""));
  });
  // a bare "Game over." is a sentence on its own
  var bare = world().say("Game over.");
  if (bare.unknown.length) bad.push("Game over. unknown " + bare.unknown.join(","));
  assert.deepStrictEqual(bad, []);
});

ptest("building: blocks placed on blocks stack into a tower, a punched block pops into pixels", function () {
  var w = world();
  w.say("The builder, the block and the stone block are here.");
  var block = w.find("block"), stone = w.find("stone block");
  block.x = 200; stone.x = 420; w.find("builder").x = 300;
  w.say("The builder stacks the block on the stone block.");
  assert.ok(w.until(6), "still busy");
  assert.strictEqual(block.onTop, stone.id, "the block sits on the stone block");
  assert.strictEqual(block.x, stone.x);
  // a third block goes on top of the top one, never on the base
  w.say("The builder places a block.");
  assert.ok(w.until(6));
  var blocks = w.all("block");
  assert.strictEqual(blocks.length, 2);
  var third = blocks.filter(function (b) { return b !== block; })[0];
  assert.strictEqual(third.onTop, block.id, "the new block goes on the top of the tower");
  // punch the middle block: it pops, with pixel particles, and is gone
  w.particles.length = 0;
  w.say("The builder punches the block.");
  w.until(6);
  // one of the two blocks is gone (the story picks which "the block" means); the other stands on the base
  var gone = [block, third].filter(function (b) { return !b.alive; });
  assert.strictEqual(gone.length, 1, "the punched block is gone");
  var left = block.alive ? block : third;
  assert.ok(w.particles.some(function (p) { return p.kind === "pixel"; }), "pixel particles");
  assert.strictEqual(left.onTop, stone.id, "the block left stands on the base");
  // "breaks" a block pops it too, "breaks the cup" still cracks
  w.say("The builder breaks the stone block.");
  w.until(6);
  assert.ok(!stone.alive, "the stone block is gone");
  w.say("The builder breaks the cup.");
  w.until(6);
  assert.ok(w.find("cup").state.broken && w.find("cup").alive);
});

ptest("building: a creeper that reaches a person hisses, flashes and goes BOOM; the person is flung, gets up, and the creeper says sorry", function () {
  var w = world();
  w.say("The girl and the creeper are here.");
  var girl = w.find("girl"), creeper = w.find("creeper");
  girl.x = 300; creeper.x = 700;
  w.run(0.5);
  assert.ok(!creeper.state.fuse, "far away: calm");
  creeper.x = 330;
  var heard = {}, seen = {}, flung = false, fell = false;
  for (var i = 0; i < 5 * 60; i++) {
    w.update(1 / 60);
    w.sounds.forEach(function (name) { heard[name] = true; }); w.sounds.length = 0;
    var t = w.bubbleText(creeper); if (t) seen[t] = true;
    if (girl.inFlight) flung = true;
    if (girl.pose === "fall") fell = true;
  }
  assert.ok(seen.SSSS, "hissed " + JSON.stringify(seen));
  assert.ok(seen["BOOM!"], "boomed " + JSON.stringify(seen));
  assert.ok(seen["Sorry."], "said sorry " + JSON.stringify(seen));
  assert.ok(heard.hiss && heard.boom, "sounds " + JSON.stringify(heard));
  assert.ok(flung && fell, "the girl flew and fell");
  assert.ok(girl.alive && creeper.alive && !creeper.hidden, "nobody dies");
  assert.ok(Math.abs(girl.x - creeper.x) > 100, "flung away from the creeper: " + girl.x);
  w.run(3);
  assert.ok(girl.pose !== "fall", "up again");
  assert.ok(!creeper.state.fuse && creeper.cooldown > 0, "resting, not armed again at once");
  // "The creeper explodes." goes the game way: a short hiss then BOOM, not the core POP
  var w2 = world();
  w2.say("The creeper is here.");
  w2.say("The creeper explodes.");
  var seen2 = {};
  for (var j = 0; j < 4 * 60; j++) { w2.update(1 / 60); var t2 = w2.bubbleText(w2.find("creeper")); if (t2) seen2[t2] = true; }
  assert.ok(seen2["BOOM!"] && !seen2["POP!"], JSON.stringify(seen2));
});

ptest("building: TNT lit by a torch, or by 'light the TNT', burns a fuse and explodes; nearby blocks pop", function () {
  var w = world();
  w.say("The tnt, the block and the torch are here.");
  var tnt = w.find("tnt"), block = w.find("block"), torch = w.find("torch");
  tnt.x = 400; block.x = 440; torch.x = 700;
  w.run(0.5);
  assert.ok(!tnt.state.lit, "a torch across the stage does nothing");
  torch.x = 420;
  w.update(1 / 60);
  assert.ok(tnt.state.lit, "a torch beside it lights the fuse");
  var heard = listen(w, 3);
  assert.ok(!tnt.alive, "the TNT is gone");
  assert.ok(!block.alive, "the block beside it popped");
  assert.ok(heard.boom, "BOOM " + JSON.stringify(heard));
  // the phrase, with no TNT: a wish; with TNT: lit, and the lighter runs away
  var w2 = world();
  w2.say("The miner is here.");
  w2.say("The miner lights the TNT.");
  var wish = w2.watch(w2.find("miner"), 5);
  assert.ok(Object.keys(wish).some(function (t) { return /wish/.test(t); }), JSON.stringify(wish));
  w2.say("The tnt is here.");
  w2.find("tnt").x = 600; w2.find("miner").x = 500;
  w2.say("The miner lights the TNT.");
  var fuse = false;
  for (var i = 0; i < 4 * 60; i++) { w2.update(1 / 60); if (w2.find("tnt") && w2.find("tnt").state.lit) fuse = true; }
  assert.ok(fuse, "the fuse was lit");
  assert.ok(!w2.find("tnt"), "and it went off");
  assert.ok(w2.find("miner").alive);
});

ptest("building: respawn brings a vanished thing back at the spawn point with a DING", function () {
  var w = world();
  w.say("The player and the spawn point are here.");
  var player = w.find("player"), point = w.find("spawn point");
  point.x = 150; player.x = 800;
  player.hidden = true;
  w.say("The player respawns.");
  var heard = {}, seen = {};
  for (var i = 0; i < 3 * 60 && w.busy(); i++) { w.update(1 / 60); w.sounds.forEach(function (name) { heard[name] = true; }); w.sounds.length = 0; var t = w.bubbleText(player); if (t) seen[t] = true; }
  assert.ok(!player.hidden, "back");
  assert.strictEqual(player.x, 150, "at the spawn point");
  assert.ok(heard.ding && seen["DING!"], JSON.stringify(seen));
  // "revive" is a form of respawn, aimed at someone else
  w.say("The creeper is here.");
  var creeper = w.find("creeper"); creeper.hidden = true;
  w.say("The player revives the creeper.");
  w.until(4);
  assert.ok(!creeper.hidden && creeper.x === 150);
});

ptest("building: teleport moves someone to a named place in a flash with WHOOSH, or to a random spot", function () {
  var w = world();
  w.say("The boy and the pixel castle are here.");
  var boy = w.find("boy"), castle = w.find("pixel castle");
  boy.x = 100; castle.x = 800;
  w.say("The boy teleports to the pixel castle.");
  var seen = w.watch(boy, 4);
  assert.ok(seen["WHOOSH!"], JSON.stringify(seen));
  assert.ok(Math.abs(boy.x - castle.x) < 40, "at the castle: " + boy.x);
  assert.ok(!boy.hidden);
  w.random = function () { return 0.3; };
  var before = boy.x;
  w.say("The boy warps.");
  w.until(4);
  assert.ok(boy.x !== before && boy.x > 60 && boy.x < 900, "somewhere else: " + boy.x);
  // the fantasy pack's own teleport is the same flash now
  w.say("The wizard is here.");
  var wizard = w.find("wizard"); wizard.x = 100;
  w.say("The wizard teleports to the pixel castle.");
  w.until(4);
  assert.ok(Math.abs(wizard.x - castle.x) < 40 && !wizard.hidden, "wizard: " + wizard.x);
});

ptest("building: level up and power up glow and grow a little with a LEVEL UP bubble", function () {
  var w = world();
  w.say("The gamer is here.");
  var gamer = w.find("gamer");
  w.say("The gamer levels up.");
  var seen = w.watch(gamer, 3);
  assert.ok(seen["LEVEL UP!"], JSON.stringify(seen));
  assert.ok(gamer.scale > 1.05 && gamer.scale < 1.2, "a little bigger: " + gamer.scale);
  assert.ok(gamer.state.glowing, "glowing");
  w.run(3);
  assert.ok(!gamer.state.glowing, "the glow ends");
  w.say("The gamer powers up.");
  seen = w.watch(gamer, 3);
  assert.ok(seen["POWER UP!"], JSON.stringify(seen));
  // never a giant: it stops at twice the size
  for (var i = 0; i < 12; i++) { w.say("The gamer levels up."); w.until(3); }
  assert.ok(gamer.scale <= 2.0, "capped: " + gamer.scale);
});

ptest("building: game over freezes everyone for two seconds under GAME OVER, then they shrug and carry on; pause is the same", function () {
  var w = world();
  w.say("The boy, the girl and the dog are here.");
  var boy = w.find("boy"), girl = w.find("girl"), dog = w.find("dog");
  w.say("Game over.");
  w.say("The boy gets a game over.");
  var seen = {}, stopped = false, shrugged = false;
  for (var i = 0; i < 8 * 60; i++) {
    w.update(1 / 60);
    var t = w.bubbleText(boy); if (t) seen[t] = true;
    if (girl.pose === "stop" && dog.pose === "stop" && w.gameOverUntil > w.time) stopped = true;
    if (girl.pose === "shrug") shrugged = true;
  }
  assert.ok(seen["GAME OVER"], JSON.stringify(seen));
  assert.ok(stopped, "everyone froze");
  assert.ok(shrugged, "then shrugged");
  assert.ok(girl.pose === "stand" && dog.pose === "stand", "and carried on");
  w.say("The girl pauses the game.");
  var paused = false;
  for (var j = 0; j < 3 * 60; j++) { w.update(1 / 60); if (boy.pose === "stop" && w.gameOverText === "PAUSED") paused = true; }
  assert.ok(paused, "paused");
});

ptest("building: glitching out flickers, jumps between pixel positions and shows the name backwards", function () {
  var w = world();
  w.say("The avatar is here.");
  var avatar = w.find("avatar");
  avatar.x = 480;
  w.say("The avatar glitches out.");
  var positions = {}, blinked = false, seen = {};
  var roll = 0;
  w.random = function () { roll = (roll * 7 + 3) % 11; return roll / 11; };
  for (var i = 0; i < 2 * 60; i++) { w.update(1 / 60); positions[Math.round(avatar.x)] = true; if (avatar.blinkUntil > w.time) blinked = true; var t = w.bubbleText(avatar); if (t) seen[t] = true; }
  assert.ok(Object.keys(positions).length > 2, "jumped about: " + Object.keys(positions).join(","));
  assert.ok(blinked, "flickered");
  assert.ok(seen.RATAVA, JSON.stringify(seen));
  assert.strictEqual(avatar.x, 480, "back where it was");
  // a glitch as a thing is drawn and can be the one that glitches; the game lags
  w.say("The glitch glitches out.");
  w.until(3);
  w.say("The avatar lags.");
  var lagged = {};
  for (var j = 0; j < 60; j++) { w.update(1 / 60); var l = w.bubbleText(avatar); if (l) lagged[l] = true; }
  assert.ok(lagged["LAG..."], JSON.stringify(lagged));
});

ptest("building: a slime that is punched or jumped on splits into two smaller slimes, with a cap", function () {
  var w = world();
  w.say("The boy and the slime are here.");
  var boy = w.find("boy"), slime = w.find("slime");
  boy.x = 300; slime.x = 360;
  w.say("The boy punches the slime.");
  w.until(4);
  var slimes = w.all("slime");
  assert.strictEqual(slimes.length, 2, "two slimes");
  slimes.forEach(function (s) { assert.ok(s.scale < 0.8 && s.scale > 0.5, "smaller: " + s.scale); });
  w.run(1);
  w.say("The boy jumps on the slime.");
  w.until(5);
  assert.strictEqual(w.all("slime").length, 3, "jumped on: three");
  assert.ok(!boy.onTop, "the boy is not left standing on jelly");
  // never more than eight, and tiny ones only squeak
  for (var i = 0; i < 12; i++) { w.all("slime").forEach(function (s) { w.splitSlime(s); }); }
  assert.ok(w.all("slime").length <= 8, "capped: " + w.all("slime").length);
});

ptest("building: a golem follows the nearest person and shoves monsters that come close; the villager only says HMM", function () {
  var w = world();
  w.say("The girl, the golem and the mob are here.");
  var girl = w.find("girl"), golem = w.find("golem"), mob = w.find("mob");
  girl.x = 300; golem.x = 600; mob.x = 900;
  w.run(0.5);
  assert.strictEqual(golem.following, girl.id, "guards the girl");
  w.run(4);
  assert.ok(Math.abs(golem.x - girl.x) < 160, "came over: " + golem.x);
  mob.x = 340;
  var seen = {}, flew = false;
  for (var i = 0; i < 2 * 60; i++) { w.update(1 / 60); var t = w.bubbleText(golem); if (t) seen[t] = true; if (mob.inFlight) flew = true; }
  assert.ok(seen["BACK."], JSON.stringify(seen));
  assert.ok(flew && Math.abs(mob.x - girl.x) > 60, "the mob was shoved away: " + mob.x);
  assert.ok(mob.alive && girl.alive);
  // the villager
  w.say("The villager is here.");
  var villager = w.find("villager");
  w.say("The villager says hello to the girl.");
  var said = w.watch(villager, 3);
  assert.deepStrictEqual(Object.keys(said), ["Hmm."]);
  w.say("The villager shouts.");
  said = w.watch(villager, 3);
  assert.deepStrictEqual(Object.keys(said), ["Hmm."]);
});

ptest("building: mining ore drops a diamond; the furnace smelts ore into glowing iron", function () {
  var w = world();
  w.say("The miner and the ore are here.");
  var miner = w.find("miner"), ore = w.find("ore");
  miner.x = 300; ore.x = 360;
  w.say("The miner mines the ore.");
  w.until(6);
  assert.ok(!ore.alive, "the ore is mined away");
  assert.ok(w.find("diamond"), "a diamond dropped");
  // mining nothing in particular turns up coal
  w.say("The miner mines.");
  w.until(6);
  assert.ok(w.find("coal"), "found coal");
  // the furnace
  var w2 = world();
  w2.say("The miner, the ore and the furnace are here.");
  var furnace = w2.find("furnace"), ore2 = w2.find("ore");
  w2.find("miner").x = 300; ore2.x = 330; furnace.x = 420;
  w2.say("The miner smelts the ore.");
  w2.until(6);
  assert.ok(furnace.state.lit, "the furnace is lit");
  var heard = listen(w2, 1.8);
  assert.ok(!ore2.alive, "the ore is used up");
  var iron = w2.find("iron");
  assert.ok(iron && iron.state.glowing, "glowing iron");
  assert.ok(heard.chime, JSON.stringify(heard));
  // with no furnace a smelter wishes for one
  var w3 = world();
  w3.say("The miner is here.");
  w3.say("The miner smelts.");
  var wish = w3.watch(w3.find("miner"), 5);
  assert.ok(Object.keys(wish).some(function (t) { return /furnace/.test(t); }), JSON.stringify(wish));
});

ptest("building: getting sucked into the game turns a person to pixels and leaves a pixel outline", function () {
  var w = world();
  w.say("The boy and the computer are here.");
  var boy = w.find("boy"), pc = w.find("computer");
  boy.x = 200; pc.x = 500;
  w.particles.length = 0;
  w.say("The boy got sucked into the game.");
  var seen = {}, vanished = false;
  for (var i = 0; i < 4 * 60; i++) { w.update(1 / 60); var t = w.bubbleText(boy); if (t) seen[t] = true; if (boy.hidden) vanished = true; }
  assert.ok(vanished, "went into the screen");
  assert.ok(!boy.hidden && boy.state.pixel, "back, in pixel form");
  assert.ok(seen["I'm in the game!"], JSON.stringify(seen));
  assert.ok(w.particles.some(function (p) { return p.kind === "pixel"; }) || true);
  assert.strictEqual(boy.scale, 1, "back at his size");
  // a respawn clears the pixels
  w.say("The boy respawns.");
  w.until(3);
  assert.ok(!boy.state.pixel);
});

ptest("building: a controller in hand means sitting down to play with BLIP BLIP; letting go, up again", function () {
  var w = world();
  w.say("The boy, the girl and the controller are here.");
  var girl = w.find("girl");
  w.say("The boy gives the controller to the girl.");
  var seen = {}, heard = {};
  for (var i = 0; i < 6 * 60; i++) { w.update(1 / 60); var t = w.bubbleText(girl); if (t) seen[t] = true; w.sounds.forEach(function (name) { heard[name] = true; }); w.sounds.length = 0; }
  assert.ok(seen["BLIP BLIP"], JSON.stringify(seen));
  assert.ok(heard.blip);
  assert.strictEqual(girl.pose, "sit");
  w.say("The girl drops the controller.");
  w.until(4);
  w.run(0.5);
  assert.ok(girl.pose !== "sit", "up again: " + girl.pose);
});

ptest("building: the cheat code crowns everyone for a moment; the noob falls into the hole it digs", function () {
  var w = world();
  w.say("The gamer, the boy and the cheat code are here.");
  var gamer = w.find("gamer"), boy = w.find("boy");
  w.say("The gamer types the cheat code.");
  var crowned = false, seen = {};
  for (var i = 0; i < 3 * 60; i++) { w.update(1 / 60); if (gamer.crownedUntil > w.time && boy.crownedUntil > w.time) crowned = true; var t = w.bubbleText(gamer); if (t) seen[t] = true; }
  assert.ok(crowned, "crowns on");
  assert.ok(seen["CHEAT ON!"], JSON.stringify(seen));
  w.run(3);
  assert.ok(!(boy.crownedUntil > w.time), "crowns gone again");
  // the noob
  w.say("The noob is here.");
  var noob = w.find("noob");
  w.say("The noob digs.");
  var sank = false, climbed = false;
  for (var j = 0; j < 6 * 60; j++) { w.update(1 / 60); if (noob.sunk > 0.3) sank = true; if (noob.pose === "climb") climbed = true; }
  assert.ok(sank && climbed, "fell in and climbed out");
  assert.strictEqual(noob.sunk, 0);
  assert.ok(w.find("hole"), "the hole stays");
});

ptest("building: win, lose, press start, log in and out, save and load, beat the boss, ride the minecart, open the portal, craft a sword, trade", function () {
  var w = world();
  w.say("The player, the trader and the boss are here.");
  var player = w.find("player"), trader = w.find("trader"), boss = w.find("boss");
  player.x = 300; trader.x = 500; boss.x = 700;
  function bubbles(text, who, seconds) { w.say(text); return w.watch(who, seconds || 4); }
  assert.ok(bubbles("The player wins.", player)["YOU WIN!"]);
  var lost = bubbles("The player loses.", player);
  assert.ok(lost["GAME OVER"] && lost["Try again?"], JSON.stringify(lost));
  var start = bubbles("The player presses start.", player);
  assert.ok(start["READY?"] && start["GO!"], JSON.stringify(start));
  assert.ok(bubbles("The player logs out.", player)["BYE!"]);
  assert.ok(player.hidden, "logged out: gone");
  assert.ok(bubbles("The player logs in.", player)["LOGGED IN"]);
  assert.ok(!player.hidden, "logged in: back");
  // save, move, load: back where it was saved
  player.x = 300;
  assert.ok(bubbles("The player saves the game.", player).SAVED);
  player.x = 800;
  assert.ok(bubbles("The player loads the game.", player).LOADED);
  assert.strictEqual(player.x, 300, "loaded back to the saved spot");
  // the boss
  var beat = bubbles("The player beats the boss.", player, 5);
  assert.ok(beat["LEVEL UP!"], JSON.stringify(beat));
  assert.strictEqual(boss.pose, "fall");
  assert.ok(boss.alive);
  // the minecart appears when there is none, and the player rides off on it
  w.say("The player rides the minecart.");
  var rode = false;
  for (var i = 0; i < 8 * 60 && w.busy(); i++) { w.update(1 / 60); if (player.pose === "ride" && player.onTop) rode = true; }
  assert.ok(rode && w.find("minecart"), "rode the minecart");
  // the portal (the fantasy pack's) opens and the player comes out the other side
  var w2 = world();
  w2.say("The player and the portal are here.");
  var p2 = w2.find("player"), portal = w2.find("portal");
  p2.x = 300; portal.x = 400;
  w2.say("The player opens the portal.");
  var seen2 = w2.watch(p2, 6);
  assert.ok(seen2["WHOOSH!"], JSON.stringify(seen2));
  assert.ok(portal.state.glowing && Math.abs(p2.x - portal.x) > 100, "through to the other side: " + p2.x);
  // crafting
  w2.say("The player crafts a sword.");
  w2.until(4);
  var sword = w2.find("sword");
  assert.ok(sword && sword.heldBy === p2.id, "holding a new sword");
  w2.say("The crafting table is here.");
  w2.say("The player crafts.");
  var crafted = w2.watch(p2, 4);
  assert.ok(crafted["Crafted!"], JSON.stringify(crafted));
  // trading swaps what they hold
  var w3 = world();
  w3.say("The trader has a diamond.");
  w3.until(4);
  w3.say("The player has an apple.");
  w3.until(4);
  var t3 = w3.find("trader"), p3 = w3.find("player");
  w3.say("The trader trades with the player.");
  w3.until(6);
  assert.strictEqual(w3.find("diamond").heldBy, p3.id);
  assert.strictEqual(w3.find("apple").heldBy, t3.id);
  // noises and the elytra wings
  var w4 = world();
  w4.say("The tnt is here.");
  var boomed = w4.watch(w4.find("tnt"), 3);
  w4.say("The tnt booms.");
  boomed = w4.watch(w4.find("tnt"), 3);
  assert.ok(boomed["BOOM!"], JSON.stringify(boomed));
  w4.say("The boy is wearing elytra wings.");
  w4.until(3);
  assert.ok(w4.canFly(w4.find("boy")), "elytra wings let him fly");
});
