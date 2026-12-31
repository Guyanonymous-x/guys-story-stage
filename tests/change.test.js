// Growing, turning into, comparing and owning (D82): "bigger than the cat",
// "as big as the dog", "runs faster than the dog", "the girl's ball", "her
// ball", "the boy whose hat is red", gives, takes, puts on and takes off.
var assert = require("assert");
var SM = globalThis.SM;
var L = SM.lexicon;

function packsOff() { L.packs.set([]); }

// a story played through the parser and the world, as the app does it
function stage() {
  var world = new SM.World();
  var count = 0, deeds = [];
  return {
    world: world,
    say: function (text) {
      var ctx = { entities: world.alive(), provisional: {}, deeds: deeds, nextId: function (kind) { return kind + "_" + (++count); } };
      var res = SM.parser.parse(text, ctx, {});
      deeds = deeds.concat(res.deeds || []).slice(-20);
      res.spawns.forEach(function (cmd) { world.apply(cmd); });
      world.enqueue(res.actions);
      for (var step = 0; step < 60 * 40 && world.busy(); step++) world.update(1 / 60);
      return res;
    },
    find: function (id) { return world.alive().filter(function (ent) { return ent.id === id; })[0]; },
    ofKind: function (kind) { return world.alive().filter(function (ent) { return ent.kind === kind; }); }
  };
}
// every act, move and set in the result, flattened, in order
function cmds(res) {
  var out = [];
  (function walk(list) {
    list.forEach(function (cmd) {
      if (cmd.type === "act" || cmd.type === "move" || cmd.type === "set") out.push(cmd);
      if (cmd.items) walk(cmd.items);
      if (cmd.then) walk(cmd.then);
      if (cmd.blocks) walk(cmd.blocks);
    });
  })(res.actions);
  return out;
}
function setOf(res, id) { return cmds(res).filter(function (cmd) { return cmd.type === "set" && cmd.id === id; })[0]; }
function movesOf(res) { return cmds(res).filter(function (cmd) { return cmd.type === "move"; }); }
function height(kind) { var def = L.nouns[kind] || {}; return def.heightMul || def.size || 1; }
function clean(res) { assert.deepStrictEqual(res.unknown, []); assert.deepStrictEqual(res.notes, []); }

// ---------- growing and turning into ----------

test("change: grows, gets bigger, shrinks, gets smaller, turns into (D82)", function () {
  packsOff();
  var play = stage();
  play.say("A dog comes.");
  var grow = play.say("The dog grows.");
  assert.strictEqual(cmds(grow)[0].verb, "grow");
  var bigger = play.say("The dog gets bigger.");
  assert.ok(setOf(bigger, "dog_1").scale > 1);
  var smaller = play.say("The dog gets smaller.");
  assert.ok(setOf(smaller, "dog_1").scale < 1);
  var shrink = play.say("The dog shrinks.");
  assert.strictEqual(cmds(shrink)[0].verb, "shrink");
  play.say("A frog comes.");
  var turn = play.say("The frog turns into a prince.");
  var act = cmds(turn).filter(function (cmd) { return cmd.verb === "turn into"; })[0];
  assert.ok(act && act.kind === "prince");
});

// ---------- comparing sizes ----------

test("change: The cat is bigger than the dog. makes it so (D82)", function () {
  packsOff();
  var play = stage();
  play.say("A dog comes."); play.say("A cat comes.");
  var res = play.say("The cat is bigger than the dog.");
  clean(res);
  var set = setOf(res, "cat_2");
  assert.ok(set.scale * height("cat") > height("dog"), "the cat ends up bigger than the dog");
  for (var step = 0; step < 60 * 3; step++) play.world.update(1 / 60);
  assert.ok(play.find("cat_2").scale * height("cat") > play.find("dog_1").scale * height("dog"));
});

test("change: bigger than when it is already so leaves the size alone (D82)", function () {
  packsOff();
  var play = stage();
  play.say("A dog comes."); play.say("A cat comes.");
  if (height("dog") <= height("cat")) return;
  var res = play.say("The dog is bigger than the cat.");
  assert.strictEqual(setOf(res, "dog_1").scale, 1);
});

test("change: smaller than and as big as (D82)", function () {
  packsOff();
  var play = stage();
  play.say("A dog comes."); play.say("A cat comes.");
  var smaller = play.say("The dog is smaller than the cat.");
  assert.ok(setOf(smaller, "dog_1").scale * height("dog") < height("cat"));
  var same = play.say("The cat is as big as the dog.");
  clean(same);
  var dogSize = play.find("dog_1").scale * height("dog");
  var catSize = setOf(same, "cat_2").scale * height("cat");
  assert.ok(Math.abs(dogSize - catSize) < 0.05, "the same size: " + dogSize + " and " + catSize);
});

test("change: taller than brings the other one if it is not there (D82)", function () {
  packsOff();
  var play = stage();
  var res = play.say("The boy is taller than the giraffe.");
  clean(res);
  assert.strictEqual(play.ofKind("giraffe").length, 1);
  var boy = play.ofKind("boy")[0];
  assert.ok(setOf(res, boy.id).scale * height("boy") > height("giraffe"));
});

// ---------- comparing speeds ----------

test("change: runs faster than, walks slower than, runs as fast as: a race (D82)", function () {
  packsOff();
  var play = stage();
  play.say("A dog comes."); play.say("A cat comes.");
  var faster = movesOf(play.say("The cat runs faster than the dog."));
  assert.strictEqual(faster.length, 2);
  assert.strictEqual(faster[0].id, "cat_2"); assert.strictEqual(faster[1].id, "dog_1");
  assert.ok(faster[0].speed > faster[1].speed);
  var slower = movesOf(play.say("The cat walks slower than the dog."));
  assert.ok(slower[0].speed < slower[1].speed);
  var even = play.say("The cat runs as fast as the dog.");
  clean(even);
  var pair = movesOf(even);
  assert.strictEqual(pair.length, 2);
  assert.strictEqual(pair[0].speed, pair[1].speed);
});

// ---------- owning ----------

test("change: a given thing is owned; the girl's ball and her ball pick it (D82)", function () {
  packsOff();
  var play = stage();
  play.say("A ball comes.");
  play.say("The boy gives the ball to the girl.");
  var girl = play.ofKind("girl")[0];
  assert.strictEqual(play.find("ball_1").ownedBy, girl.id);
  play.say("A ball comes.");
  var bounce = play.say("The girl's ball bounces.");
  clean(bounce);
  assert.strictEqual(movesOf(bounce)[0].id, "ball_1", "the ball, not the girl, and hers");
  var kick = play.say("The girl kicks her ball.");
  assert.strictEqual(cmds(kick)[0].target, "ball_1");
});

test("change: the girl's ball with nobody owning one takes any ball, or brings one (D82)", function () {
  packsOff();
  var play = stage();
  play.say("A girl comes.");
  var res = play.say("The girl's ball rolls.");
  clean(res);
  assert.strictEqual(play.ofKind("ball").length, 1);
  assert.strictEqual(movesOf(res)[0].id, play.ofKind("ball")[0].id);
  play.say("The girl's ball rolls.");
  assert.strictEqual(play.ofKind("ball").length, 1, "no second ball");
});

test("change: the boy whose hat is red (D82)", function () {
  packsOff();
  var play = stage();
  play.say("A boy wearing a red hat comes.");
  play.say("A boy comes.");
  var res = play.say("The boy whose hat is red waves.");
  clean(res);
  assert.strictEqual(cmds(res)[0].id, "boy_1");
});

test("change: takes, gives, shares, puts on and takes off (D82)", function () {
  packsOff();
  var play = stage();
  play.say("A dog comes."); play.say("A ball comes.");
  play.say("The dog takes the ball.");
  assert.strictEqual(play.find("ball_2").heldBy, "dog_1");
  var share = play.say("The girl shares the cake.");
  assert.ok(cmds(share).some(function (cmd) { return cmd.verb === "share"; }));
  play.say("A boy comes.");
  var boy = play.ofKind("boy")[0];
  play.say("The boy puts on a hat.");
  assert.ok(play.find(boy.id).has.indexOf("hat") >= 0);
  play.say("The boy takes off his hat.");
  assert.ok(play.find(boy.id).has.indexOf("hat") < 0);
});

test("change: than, as and whose are words (D82)", function () {
  packsOff();
  ["than", "as", "whose"].forEach(function (word) {
    assert.ok(SM.lexicon.index[word] || SM.lexicon.lookup && SM.lexicon.lookup(word), word);
  });
});
