// When the packs meet (D69): the surprises that come from combining the
// words of packs 3, 4 and 5 with the core, with packs 1 and 2 and with
// each other. Dave (2026-12-31): "does the vampire with the sun out burst
// into flame? or hide under his cape moaning, 'The Sun, it hurts'. would
// he be fine standing under the tree?", "do the swimming/water creatures
// use the pond/pool?", "does he sleep only in a coffin too?" The vampire's
// rules and the water rule are always on; the rest sit behind Surprises.
var assert = require("assert");
var SM = globalThis.SM;
var packs = SM.lexicon.packs;

function world(surprises) {
  var w = new SM.World();
  var count = 0, sentence = 0;
  w.names = {};
  w.random = function () { return 0; };
  w.settings = function () { return { surprises: surprises !== false }; };
  w.heard = {};
  w.said = {};
  w.onBubble = function (e, text) { w.said[e.kind + ": " + text] = (w.said[e.kind + ": " + text] || 0) + 1; };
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
  w.tick = function () { w.update(1 / 60); w.sounds.forEach(function (name) { w.heard[name] = true; }); w.sounds.length = 0; };
  w.until = function (seconds) { for (var i = 0; i < seconds * 60 && w.busy(); i++) w.tick(); return !w.busy(); };
  w.run = function (seconds) { for (var i = 0; i < seconds * 60; i++) w.tick(); };
  w.find = function (kind) { return w.entities.filter(function (ent) { return ent.alive && ent.kind === kind; })[0]; };
  w.all = function (kind) { return w.entities.filter(function (ent) { return ent.alive && ent.kind === kind; }); };
  w.saidBy = function (kind, text) { return w.said[kind + ": " + text] || 0; };
  return w;
}
function on() { packs.set(["animals", "fantasy", "adventure", "building", "friends"]); }
function off() { packs.set([]); }
function ptest(name, fn) { test(name, function () { on(); try { fn(); } finally { off(); } }); }

// ---------- the vampire and the sun (always on) ----------

ptest("crosspack: in the day the vampire hides under his cape and moans once, with Surprises off too", function () {
  var w = world(false);
  w.say("The vampire stands in the sun.");
  w.until(6); w.run(2);
  var vamp = w.find("vampire");
  assert.ok(vamp.caped, "cape over his head");
  assert.strictEqual(w.saidBy("vampire", "The sun, it hurts!"), 1, "the moan comes once, not every frame");
  assert.ok(!vamp.state.hot && !vamp.state.lit && vamp.alive, "no flames, no harm");
  assert.strictEqual(w.sky, "day");
});

ptest("crosspack: under the tree, in the house or in the rain the vampire is fine and uncovered", function () {
  var w = world();
  w.say("There is a tree.");
  w.say("The vampire is here.");
  w.run(0.5);
  assert.ok(w.find("vampire").caped, "in the open he is covered");
  w.say("The vampire hides under the tree.");
  w.until(6); w.run(0.5);
  var vamp = w.find("vampire");
  assert.ok(!vamp.caped, "under the tree the cape comes down");
  assert.ok(w.shaded(vamp));
  w.say("The vampire goes into the house.");
  w.until(8); w.run(0.5);
  assert.ok(vamp.inside, "indoors");
  assert.ok(!vamp.caped, "indoors counts as shade");
  var w2 = world();
  w2.say("The vampire is here.");
  w2.run(0.5);
  assert.ok(w2.find("vampire").caped);
  w2.say("It rains.");
  w2.until(4); w2.run(0.5);
  assert.ok(!w2.find("vampire").caped, "storm clouds hide the sun");
});

ptest("crosspack: the vampire shuffles toward the nearest tree when left in the sun", function () {
  var w = world();
  w.say("There is a tree.");
  w.say("The vampire is here.");
  var vamp = w.find("vampire"), tree = w.find("tree");
  var gap0 = Math.abs(tree.x - vamp.x);
  w.run(3);
  assert.ok(Math.abs(tree.x - vamp.x) < gap0, "closer to the tree");
  w.run(12);
  assert.ok(!vamp.caped, "in the shade at last");
});

ptest("crosspack: when the sun sets the vampire throws the cape back, Ahh, much better", function () {
  var w = world();
  w.say("The vampire is here.");
  w.run(0.5);
  assert.ok(w.find("vampire").caped);
  w.say("The sun set.");
  w.until(4); w.run(0.5);
  var vamp = w.find("vampire");
  assert.ok(!vamp.caped);
  assert.strictEqual(w.saidBy("vampire", "Ahh, much better."), 1);
  w.say("The sun rises.");
  w.until(4); w.run(0.5);
  assert.ok(!vamp.caped, "sunrise is still soft light");
  w.say("It is daytime.");
  w.until(4); w.run(0.5);
  assert.ok(vamp.caped, "full day again");
  assert.strictEqual(w.saidBy("vampire", "The sun, it hurts!"), 2, "a new day, one new moan");
});

ptest("crosspack: daytime in the shade makes the vampire sleepy", function () {
  var w = world();
  w.say("There is a tree.");
  w.say("The vampire hides under the tree.");
  w.until(6); w.run(3);
  var vamp = w.find("vampire");
  assert.strictEqual(vamp.face, "sleepy");
  assert.strictEqual(w.saidBy("vampire", "Yaaawn."), 1);
});

ptest("crosspack: the magic mirror sees nobody when the vampire looks in it", function () {
  var w = world(false);
  w.say("It is nighttime.");
  w.say("The vampire is here.");
  w.say("The vampire looks in the magic mirror.");
  w.until(5);
  assert.strictEqual(w.saidBy("magic mirror", "Mirror mirror... I see nobody."), 1);
  var w2 = world(false);
  w2.say("The boy looks in the mirror.");
  w2.until(5);
  assert.strictEqual(w2.saidBy("mirror", "Mirror mirror... I see nobody."), 0, "the boy has a reflection");
});

ptest("crosspack: garlic makes the vampire back away with a hand over his nose", function () {
  assert.ok(SM.lexicon.nouns.garlic && SM.lexicon.nouns.garlic.edible, "garlic is a food word of the fantasy pack");
  assert.ok(SM.sprites.garlic && SM.spriteDims.garlic, "garlic has a drawing");
  var w = world(false);
  w.say("It is nighttime.");
  w.say("The vampire is here.");
  w.say("The boy holds the garlic.");
  w.until(3);
  var vamp = w.find("vampire"), boy = w.find("boy");
  boy.x = vamp.x + 40;
  w.run(1.5);
  assert.strictEqual(w.saidBy("vampire", "Not garlic!"), 1);
  assert.ok(vamp.noseUntil > w.time - 2, "hand over the nose");
  assert.ok(Math.abs(vamp.x - boy.x) > 40, "he backed away");
});

// ---------- the coffin (always on) ----------

ptest("crosspack: the vampire sleeps in the coffin when there is one, lid closed, Zzz", function () {
  var noun = SM.lexicon.nouns.coffin;
  assert.ok(noun && noun.coffin && noun.container && noun.grade === "2", "coffin is a fantasy pack prop");
  assert.ok(SM.sprites.coffin && SM.spriteDims.coffin, "the coffin has a drawing");
  assert.strictEqual(SM.lexicon.synonyms.casket, "coffin");
  var w = world(false);
  w.say("The vampire is here.");
  w.say("There is a coffin.");
  w.say("The vampire sleeps.");
  w.until(8); w.run(3);
  var vamp = w.find("vampire"), coffin = w.find("coffin");
  assert.strictEqual(vamp.coffinId, coffin.id);
  assert.strictEqual(vamp.inside, coffin.id);
  assert.strictEqual(vamp.pose, "sleep");
  assert.strictEqual(coffin.state.open, false, "the lid is shut");
  assert.ok(w.heard.creak, "the lid creaks");
  assert.ok(w.saidBy("vampire", "Zzz") >= 1, "Zzz from the crack");
  assert.ok(!vamp.caped, "no sun inside a coffin");
});

ptest("crosspack: waking up, night falling or anyone opening the lid gets the vampire up: Good evening", function () {
  var w = world(false);
  w.say("The vampire is here.");
  w.say("There is a coffin.");
  w.say("The vampire sleeps.");
  w.until(8);
  w.say("The vampire wakes up.");
  w.until(3);
  var vamp = w.find("vampire"), coffin = w.find("coffin");
  assert.ok(!vamp.coffinId && !vamp.inside);
  assert.strictEqual(coffin.state.open, true);
  assert.strictEqual(w.saidBy("vampire", "Good evening."), 1);
  w.say("The vampire sleeps.");
  w.until(8);
  assert.strictEqual(vamp.coffinId, coffin.id);
  w.say("It is nighttime.");
  w.run(1);
  assert.ok(!vamp.coffinId, "night falls and he is up");
  assert.strictEqual(w.saidBy("vampire", "Good evening."), 2);
  w.say("The vampire sleeps.");
  w.until(8);
  w.say("The girl opens the coffin.");
  w.until(6);
  assert.ok(!vamp.coffinId, "the lid lifted by the girl");
  assert.strictEqual(w.saidBy("vampire", "Good evening."), 3);
});

ptest("crosspack: with no coffin the vampire hangs upside down from the tree like a bat", function () {
  var w = world(false);
  w.say("There is a tree.");
  w.say("The vampire is here.");
  w.say("The vampire sleeps.");
  w.until(8); w.run(3);
  var vamp = w.find("vampire");
  assert.ok(vamp.hanging, "hanging");
  assert.ok(vamp.hangY < 0, "up in the tree");
  assert.notStrictEqual(vamp.pose, "sleep", "not lying down like the others");
  assert.strictEqual(w.saidBy("vampire", "No coffin? This will do."), 1);
  assert.ok(w.saidBy("vampire", "Zzz") >= 1);
  w.say("It is nighttime.");
  w.run(2);
  assert.ok(!vamp.hanging && !vamp.hangY, "night brings him down");
  assert.strictEqual(w.saidBy("vampire", "Good evening."), 1);
  var w2 = world(false);
  w2.say("The vampire is here.");
  w2.say("The vampire sleeps.");
  w2.until(6);
  assert.strictEqual(w2.find("vampire").pose, "sleep", "nothing to hang from: he lies down after all");
  var w3 = world(false);
  w3.say("There is a tree.");
  w3.say("The vampire sleeps.");
  w3.until(8);
  assert.ok(w3.find("vampire").hanging);
  w3.say("The vampire wakes up.");
  w3.until(3);
  assert.ok(!w3.find("vampire").hanging);
});

ptest("crosspack: anyone may sleep in the coffin; the vampire taps the lid, Excuse me, that is mine", function () {
  var w = world(false);
  w.say("It is nighttime.");
  w.say("The vampire is here.");
  w.say("There is a coffin.");
  w.say("The boy sleeps in the coffin.");
  w.until(12);
  var boy = w.find("boy"), coffin = w.find("coffin");
  assert.strictEqual(boy.coffinId, coffin.id);
  assert.strictEqual(boy.pose, "sleep");
  assert.strictEqual(w.saidBy("vampire", "Excuse me, that is mine."), 1);
  w.say("The girl opens the coffin.");
  w.until(6);
  assert.ok(!boy.coffinId, "the boy sits up");
  assert.strictEqual(w.saidBy("boy", "Good morning."), 1);
});

// ---------- water: every swimmer of every pack uses the pond (D63, always on) ----------

var WISH = "I wish there was a pond to swim in.";
function swimmers() {
  var list = [];
  ["animals", "fantasy", "adventure", "building", "friends"].forEach(function (name) {
    var nouns = SM.data.packs[name].nouns;
    Object.keys(nouns).forEach(function (word) {
      var def = nouns[word];
      if (def.swims && SM.isCreature(def)) list.push({ pack: name, word: word });
    });
  });
  return list;
}

test("crosspack: every swims:true creature of every pack swims in the pond, and wishes for one when there is none", function () {
  on();
  try {
    var list = swimmers();
    assert.ok(list.length >= 30, "the packs have swimmers: " + list.length);
    var bad = [];
    list.forEach(function (item) {
      var w = world(false);
      w.say("There is a pond.");
      var pond = w.find("pond");
      w.say("The " + item.word + " is here.");
      var e = w.find(item.word);
      if (!e) { bad.push(item.pack + ":" + item.word + " did not spawn"); return; }
      w.say("The " + item.word + " swims.");
      w.until(15);
      if (e.pose !== "swim" || e.inWaterId !== pond.id) bad.push(item.pack + ":" + item.word + " did not swim in the pond (pose " + e.pose + ", water " + e.inWaterId + ")");
      if (w.saidBy(item.word, WISH)) bad.push(item.pack + ":" + item.word + " wished with a pond right there");
      var w2 = world(false);
      w2.say("The " + item.word + " is here.");
      w2.say("The " + item.word + " swims.");
      w2.until(15);
      var dry = w2.find(item.word);
      if (!w2.saidBy(item.word, WISH)) bad.push(item.pack + ":" + item.word + " did not wish for a pond");
      if (dry.pose === "swim" || dry.inWaterId) bad.push(item.pack + ":" + item.word + " swam on dry ground");
    });
    assert.deepStrictEqual(bad, []);
  } finally { off(); }
});

ptest("crosspack: a water creature that arrives on a dry stage wishes for a pond at once", function () {
  ["mermaid", "kraken", "piranha", "goldfish", "sea serpent"].forEach(function (word) {
    var w = world(false);
    w.say("The " + word + " is here.");
    w.until(5);
    assert.strictEqual(w.saidBy(word, WISH), 1, word + " wishes on arrival");
    var w2 = world(false);
    w2.say("There is a pool.");
    w2.say("The " + word + " is here.");
    w2.until(5);
    assert.strictEqual(w2.saidBy(word, WISH), 0, word + " has a pool and says nothing");
  });
  var w3 = world(false);
  w3.say("The crocodile is here.");
  w3.until(5);
  assert.strictEqual(w3.saidBy("crocodile", WISH), 0, "a crocodile lives on land too");
});

// ---------- pack 4 meets the core and pack 1 ----------

ptest("crosspack: a cat hisses or a dog barks at the creeper, which backs off: Sorry, sorry", function () {
  var w = world();
  w.say("The cat is here.");
  w.say("The creeper walks to the cat.");
  w.until(8); w.run(1);
  var creeper = w.find("creeper");
  assert.strictEqual(w.saidBy("cat", "HISS!"), 1);
  assert.strictEqual(w.saidBy("creeper", "Sorry, sorry."), 1);
  assert.ok(!creeper.state.fuse && creeper.alive, "no fuse, no boom");
  assert.ok(!w.heard.boom);
  var w2 = world();
  w2.say("The puppy is here.");
  w2.say("The creeper walks to the puppy.");
  w2.until(8); w2.run(1);
  assert.strictEqual(w2.saidBy("puppy", "WOOF!"), 1);
  assert.strictEqual(w2.saidBy("creeper", "Sorry, sorry."), 1);
});

ptest("crosspack: a puppy or kitten on a slime bounces like a trampoline instead of splitting it", function () {
  var w = world();
  w.say("The puppy is here.");
  w.say("The slime is here.");
  w.say("The puppy jumps on the slime.");
  w.until(10);
  assert.strictEqual(w.all("slime").length, 1, "the slime is whole");
  assert.strictEqual(w.saidBy("puppy", "Boing!"), 3);
  assert.ok(w.heard.boing);
  assert.strictEqual(w.saidBy("slime", "Again?"), 1);
});

ptest("crosspack: the golem stands between the bully and his target: BE KIND, and the bully is kind", function () {
  var w = world();
  w.say("The girl is here.");
  w.say("The bully is here.");
  w.say("The golem is here.");
  var bully = w.find("bully"), golem = w.find("golem"), girl = w.find("girl");
  bully.x = girl.x + 110; golem.x = bully.x + 150;
  w.run(3);
  assert.ok(Math.abs(golem.x - (bully.x - 60)) < 30, "the golem stands between them: " + golem.x + " vs bully " + bully.x);
  assert.strictEqual(w.saidBy("golem", "BE KIND."), 1);
  assert.ok(bully.kindNow);
  assert.strictEqual(w.saidBy("bully", "Okay. Sorry."), 1);
  assert.strictEqual(bully.face, "happy");
});

ptest("crosspack: the wizard's spell makes the blocks dance and restack", function () {
  var w = world();
  w.say("The wizard is here.");
  for (var i = 0; i < 3; i++) { w.say("The boy places a block."); w.until(5); }
  assert.strictEqual(w.all("block").length, 3);
  w.say("The wizard casts a spell on the block.");
  w.until(6);
  var blocks = w.all("block");
  assert.strictEqual(w.saidBy("wizard", "Dance, blocks, dance!"), 1);
  assert.ok(blocks.every(function (b) { return Math.abs(b.x - blocks[0].x) < 1; }), "one column");
  assert.strictEqual(blocks.filter(function (b) { return b.onTop; }).length, 2, "two sit on another");
});

ptest("crosspack: the unicorn in the mine turns the ore to diamonds", function () {
  var w = world();
  w.say("The unicorn is here.");
  w.say("There is a mine.");
  w.say("The ore is here.");
  w.say("The unicorn enters the mine.");
  w.until(10);
  assert.ok(!w.find("ore"), "the ore is gone");
  assert.ok(w.find("diamond"), "a diamond in its place");
});

ptest("crosspack: the principal in the game world says Ahem and the game pauses", function () {
  var w = world();
  w.say("The boy is here.");
  w.say("The principal is here.");
  w.say("There is a game world.");
  w.say("The principal enters the game world.");
  var paused = false;
  for (var i = 0; i < 10 * 60 && w.busy(); i++) { w.tick(); if (w.gameOverText === "PAUSED" && w.gameOverUntil > w.time) paused = true; }
  assert.strictEqual(w.saidBy("principal", "Ahem."), 1);
  assert.ok(paused, "PAUSED showed");
});

ptest("crosspack: the skeleton comes off the minecart in a rattle of bones and puts itself back", function () {
  var w = world();
  w.say("The skeleton rides the minecart.");
  w.until(10);
  assert.strictEqual(w.saidBy("skeleton", "RATTLE RATTLE!"), 1);
  assert.strictEqual(w.saidBy("skeleton", "All my bones. Phew."), 1);
  assert.strictEqual(w.find("skeleton").face, "proud");
});

ptest("crosspack: the compass needle spins wildly near a portal", function () {
  var w = world();
  w.say("The compass is here.");
  w.say("There is a portal.");
  var compass = w.find("compass"), portal = w.find("portal");
  compass.x = portal.x + 60;
  w.run(0.5);
  assert.ok(compass.needleSpin);
  compass.x = portal.x + 400;
  w.run(0.5);
  assert.ok(!compass.needleSpin);
});

ptest("crosspack: the explorer takes notes on the creeper and on wild animals", function () {
  var w = world();
  w.say("The explorer finds the creeper.");
  w.until(6);
  assert.strictEqual(w.saidBy("explorer", "A green pillar. It hisses!"), 1);
  assert.ok(w.find("creeper").alive && !w.heard.boom, "it hissed and nothing more");
  w.say("The explorer finds the lion.");
  w.until(6);
  assert.strictEqual(w.saidBy("explorer", "A wild lion! Fascinating."), 1);
  assert.strictEqual(w.find("lion").face, "proud");
});

ptest("crosspack: a creeper beside a lit campfire lights its own fuse", function () {
  var w = world();
  w.say("There is a campfire.");
  w.say("The creeper is here.");
  var creeper = w.find("creeper"), fire = w.find("campfire");
  creeper.x = fire.x + 30;
  w.run(3);
  assert.strictEqual(w.saidBy("creeper", "SSSS"), 1);
  assert.ok(w.heard.boom, "a harmless confetti boom");
});

ptest("crosspack: a slime in the pond comes apart in bubbles and gathers itself on the bank, dizzy", function () {
  var w = world();
  w.say("There is a pond.");
  w.say("The slime swims.");
  w.until(12);
  var slime = w.find("slime"), pond = w.find("pond");
  assert.strictEqual(w.saidBy("slime", "Whoa. Dizzy."), 1);
  assert.ok(!slime.inWaterId && Math.abs(slime.x - pond.x) > w.halfWidth(pond), "on the bank");
  assert.strictEqual(slime.face, "silly");
  assert.strictEqual(slime.alpha, 1);
});

// ---------- pack 3 meets pack 2 ----------

ptest("crosspack: the castaway at the gingerbread house: Saved! And delicious", function () {
  var w = world();
  w.say("The castaway eats the gingerbread house.");
  w.until(8);
  assert.strictEqual(w.saidBy("castaway", "Saved! And delicious."), 1);
  assert.ok(w.find("gingerbread house"), "the house stands");
  assert.strictEqual(w.find("castaway").face, "happy");
});

ptest("crosspack: the kraken takes the pirate captain's hat and wears it: That's my hat!", function () {
  var w = world();
  w.say("The kraken is here.");
  w.say("The pirate captain walks to the kraken.");
  w.until(8); w.run(2.5);
  var kraken = w.find("kraken"), captain = w.find("pirate captain");
  assert.ok(kraken.hatColour, "the kraken wears the hat");
  assert.ok(!captain.present.hat, "the captain has none");
  assert.strictEqual(w.saidBy("pirate captain", "That's my hat!"), 1);
  assert.strictEqual(w.saidBy("kraken", "GLUB."), 1);
});

ptest("crosspack: the mermaid reads the treasure map and points at the sea", function () {
  var w = world();
  w.say("There is a pond.");
  w.say("The mermaid reads the treasure map.");
  w.until(8);
  assert.strictEqual(w.saidBy("mermaid", "X marks the... sea?"), 1);
});

ptest("crosspack: the ice dragon freezes the volcano's eruption into an ice sculpture", function () {
  var w = world();
  w.say("There is a volcano.");
  w.say("The ice dragon walks to the volcano.");
  w.until(8);
  w.say("The volcano erupts.");
  w.until(6);
  var volcano = w.find("volcano");
  assert.ok(volcano.state.frozen, "icicles on the volcano");
  assert.ok(!volcano.state.lit);
  assert.strictEqual(w.saidBy("ice dragon", "FREEZE!"), 1);
  assert.strictEqual(w.saidBy("volcano", "Brr. An ice sculpture!"), 1);
});

ptest("crosspack: a genie grants the castaway's and the swimmer's wishes: POOF, a raft, a pond", function () {
  var w = world();
  w.say("The genie is here.");
  w.say("The castaway escapes.");
  w.until(8);
  assert.strictEqual(w.saidBy("genie", "Your wish is granted! POOF!"), 1);
  assert.ok(w.find("raft"), "a raft appears");
  assert.ok(w.heard.poof);
  var w2 = world();
  w2.say("The genie is here.");
  w2.say("The boy swims.");
  w2.until(8);
  assert.ok(w2.find("pond"), "a pond appears for the swimmer");
  assert.strictEqual(w2.saidBy("boy", "Thank you!"), 1);
});

// ---------- pack 5 meets the core, pack 1 and pack 2 ----------

ptest("crosspack: the zombie goes to school, raises a hand, Braaains? Not today", function () {
  var w = world();
  w.say("The teacher is here.");
  w.say("There is a classroom.");
  w.say("The zombie enters the classroom.");
  w.until(10);
  assert.strictEqual(w.saidBy("zombie", "Braaains?"), 1);
  assert.strictEqual(w.saidBy("teacher", "Not today."), 1);
});

ptest("crosspack: the magic mirror cannot tell the twins apart", function () {
  var w = world();
  w.say("The twins look in the mirror.");
  w.until(6);
  assert.strictEqual(w.saidBy("mirror", "Mirror mirror, which is which?"), 1);
  assert.strictEqual(w.saidBy("twin", "I'm me!"), 1);
});

ptest("crosspack: the noob in the hole gets the teacher's question", function () {
  var w = world();
  w.say("The teacher is here.");
  w.say("The noob digs.");
  w.until(10);
  assert.strictEqual(w.saidBy("teacher", "Did you read the instructions?"), 1);
});

ptest("crosspack: the substitute teacher calls the dragon Dave too", function () {
  var w = world();
  w.say("The substitute teacher says hello to the dragon.");
  w.until(6);
  assert.strictEqual(w.saidBy("substitute teacher", "Hello, Dave."), 1);
  assert.strictEqual(w.saidBy("dragon", "I'm not Dave!"), 1);
});

ptest("crosspack: the campfire toasts whatever is held near it: Mmm. Toasty", function () {
  var w = world();
  w.say("There is a campfire.");
  w.say("The boy holds the apple.");
  w.say("The boy walks to the campfire.");
  w.until(8); w.run(1);
  assert.strictEqual(w.saidBy("boy", "Mmm. Toasty."), 1);
  assert.ok(w.find("apple").state.toasted);
});

ptest("crosspack: the golem in the quicksand sinks halfway, Hm, and steps out", function () {
  var w = world();
  w.say("There is quicksand.");
  w.say("The golem is here.");
  var golem = w.find("golem"), sand = w.find("quicksand");
  golem.x = sand.x;
  var deepest = 0;
  for (var i = 0; i < 6 * 60; i++) { w.tick(); deepest = Math.max(deepest, golem.sunk || 0); }
  assert.ok(deepest > 0.3 && deepest <= 0.4, "halfway and no further: " + deepest);
  assert.strictEqual(w.saidBy("golem", "Hm."), 1);
  assert.strictEqual(w.saidBy("golem", "Help! Quicksand!"), 0);
  assert.strictEqual(golem.sunk, 0, "out again");
});

ptest("crosspack: a hugged monster blushes: Nobody ever hugs me", function () {
  var w = world();
  w.say("The boy hugs the troll.");
  w.until(6);
  assert.strictEqual(w.saidBy("troll", "Nobody ever hugs me."), 1);
  assert.strictEqual(w.find("troll").face, "shy");
  var w2 = world();
  w2.say("The girl hugs the ogre.");
  w2.until(6);
  assert.strictEqual(w2.saidBy("ogre", "Nobody ever hugs me."), 1);
});

ptest("crosspack: the bully teases the lion, the lion roars, the bully says sorry and turns kind", function () {
  var w = world();
  w.say("The bully teases the lion.");
  w.until(8);
  assert.strictEqual(w.saidBy("lion", "ROAR!"), 1);
  assert.strictEqual(w.saidBy("bully", "Eep! Sorry!"), 1);
  assert.ok(w.find("bully").kindNow);
});

ptest("crosspack: goats and pigs like the mystery meat, and the lunch lady is thrilled", function () {
  var w = world();
  w.say("The lunch lady is here.");
  w.say("The goat eats the mystery meat.");
  w.until(8);
  assert.strictEqual(w.saidBy("goat", "Yum!"), 1);
  assert.strictEqual(w.saidBy("goat", "Ew. No thanks."), 0);
  assert.strictEqual(w.saidBy("lunch lady", "Finally! Someone likes it."), 1);
  var w2 = world();
  w2.say("The boy eats the mystery meat.");
  w2.until(8);
  assert.strictEqual(w2.saidBy("boy", "Ew. No thanks."), 1, "everyone else still says no");
});

// ---------- the switch ----------

ptest("crosspack: with Surprises off the cross-pack jokes stay quiet, and the vampire still hides from the sun", function () {
  var w = world(false);
  w.say("The cat is here.");
  w.say("The creeper walks to the cat.");
  w.until(8); w.run(1);
  assert.strictEqual(w.saidBy("cat", "HISS!"), 0);
  assert.strictEqual(w.saidBy("creeper", "Sorry, sorry."), 0);
  w.say("The boy hugs the troll.");
  w.until(6);
  assert.strictEqual(w.saidBy("troll", "Nobody ever hugs me."), 0);
  w.say("The twins look in the mirror.");
  w.until(6);
  assert.strictEqual(w.saidBy("mirror", "Mirror mirror, which is which?"), 0);
  w.say("The genie is here.");
  w.say("The castaway escapes.");
  w.until(8);
  assert.ok(!w.find("raft"), "no wish granted");
  w.say("There is a pond.");
  w.say("The slime swims.");
  w.until(12);
  assert.strictEqual(w.saidBy("slime", "Whoa. Dizzy."), 0);
  assert.strictEqual(w.find("slime").pose, "swim", "a plain swim");
  w.say("The vampire is here.");
  w.run(1);
  assert.ok(w.find("vampire").caped, "the vampire's rules are always on");
});
