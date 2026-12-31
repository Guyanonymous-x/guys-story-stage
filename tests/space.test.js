// Where things are (D80): on top of, under, between, beside, behind, in
// front of, sides, top and bottom; spawning in place; stacking and falling.
// Roadmap item 5, space in more detail.
var assert = require("assert");
var SM = globalThis.SM;
var packsBefore = SM.lexicon.packs ? SM.lexicon.packs.enabled() : [];

function world() {
  if (SM.lexicon.packs) SM.lexicon.packs.set([]);
  var w = new SM.World();
  var count = 0, sentence = 0;
  w.names = {};
  w.said = [];
  var bubble = w.bubble;
  w.bubble = function (ent, text) { w.said.push(text); return bubble.apply(w, arguments); };
  w.random = function () { return 0; };
  w.settings = function () { return { surprises: true }; };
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
  w.get2 = function (id) { return w.entities.filter(function (ent) { return ent.id === id; })[0]; };
  return w;
}

// ---------- putting and stacking ----------

test("space: 'puts the cup on the table' carries the cup there and sets it on top (D80)", function () {
  var w = world();
  var res = w.say("The boy puts the cup on the table.");
  var act = res.actions[0];
  assert.strictEqual(act.verb, "put");
  assert.strictEqual(act.target, "cup_2");
  assert.strictEqual(act.other, "table_3");
  assert.strictEqual(act.prep, "on");
  assert.ok(w.until(20));
  var cup = w.get2("cup_2"), table = w.get2("table_3");
  assert.strictEqual(cup.onTop, "table_3");
  assert.strictEqual(cup.x, table.x);
  w.say("The boy puts the hat on the cup.");
  assert.ok(w.until(20));
  assert.strictEqual(w.get2("hat_4").onTop, "cup_2", "the hat stacks on the cup");
});

test("space: 'puts' is a verb of its own; 'puts on a hat' and 'put down' stay as they were (D80)", function () {
  var w = world();
  assert.strictEqual(w.say("The girl puts the ball on the box.").actions[0].verb, "put");
  assert.strictEqual(w.say("The boy puts on a hat.").actions[0].verb, "put on");
  assert.strictEqual(w.say("The girl puts down the ball.").actions[0].verb, "put down");
});

test("space: 'A box is on the box.' means another box, so the boxes stack (D80)", function () {
  var w = world();
  w.say("A box is on a box.");
  assert.ok(w.until(10));
  var res = w.say("A box is on the box.");
  var sp = res.spawns.filter(function (cmd) { return cmd.type === "spawn"; })[0];
  assert.ok(sp.at && sp.at.prep === "on", "it starts on top");
  assert.notStrictEqual(sp.at.target, sp.id, "never on itself");
  assert.ok(w.until(10));
  assert.ok(w.get2("box_3").onTop, "the third box is on the stack");
});

test("space: 'puts the ball in the box', 'under the table', 'next to the tree' set it there, not on top (D80)", function () {
  var w = world();
  w.say("There is a boy.");
  w.say("The boy puts the ball in the box.");
  assert.ok(w.until(20));
  assert.strictEqual(w.get2("ball_2").inside, "box_3");
  assert.ok(!w.get2("ball_2").onTop);
  w = world();
  w.say("There is a boy.");
  w.say("The boy puts the ball under the table.");
  assert.ok(w.until(20));
  assert.strictEqual(w.get2("ball_2").behind, "table_3");
  assert.ok(!w.get2("ball_2").onTop);
  w = world();
  w.say("There is a boy.");
  w.say("The boy puts the ball next to the tree.");
  assert.ok(w.until(20));
  var ball = w.get2("ball_2"), tree = w.get2("tree_3");
  assert.ok(!ball.onTop);
  var gap = Math.abs(ball.x - tree.x);
  assert.ok(gap > 20 && gap < 120, "beside the tree: " + gap);
});

// ---------- between, far from ----------

test("space: 'between the boy and the girl' is one spot midway (D80)", function () {
  var w = world();
  w.say("There is a boy and a girl.");
  var res = w.say("A ball is between the boy and the girl.");
  assert.deepStrictEqual(res.spawns[0].at, { target: "boy_1", prep: "between", other: "girl_2" });
  assert.strictEqual(res.actions.length, 0, "no walk: it is there at once");
  assert.ok(w.until(10));
  var mid = (w.get2("boy_1").x + w.get2("girl_2").x) / 2;
  assert.ok(Math.abs(w.get2("ball_3").x - mid) < 4, "the ball is midway");
});

test("space: 'runs far from the boy' goes to the far end of the stage (D80)", function () {
  var w = world();
  w.say("There is a boy.");
  w.say("The dog runs far from the boy.");
  assert.ok(w.until(15));
  var boy = w.get2("boy_1"), dog = w.get2("dog_2");
  assert.ok(Math.abs(dog.x - boy.x) > 400, "far away: " + Math.abs(dog.x - boy.x));
});

// ---------- direction words as places, flying over ----------

test("space: 'climbs up the tree' reaches the top; the cat's climb-down surprise stays (D80)", function () {
  var w = world();
  var res = w.say("The cat climbs up the tree.");
  assert.strictEqual(res.actions[0].to.prep, "up");
  assert.strictEqual(res.actions[0].to.target, "tree_2");
  var w2 = world();
  w2.say("There is a tree.");
  w2.say("The boy climbs up the tree.");
  assert.ok(w2.until(15));
  assert.strictEqual(w2.get2("boy_2").onTop, "tree_1", "the boy is at the top");
});

test("space: 'walks around the tree' and 'goes down the hill' are places, not a plain walk to (D80)", function () {
  var w = world();
  w.say("There is a tree.");
  assert.strictEqual(w.say("The dog walks around the tree.").actions[0].to.prep, "around");
  assert.ok(w.until(15));
  var tree = w.get2("tree_1"), dog = w.get2("dog_2");
  assert.ok(dog.x < tree.x, "the dog ends on the far side of the tree");
});

test("space: 'The bird flies over the house.' hovers above the house (D80)", function () {
  var w = world();
  w.say("There is a house.");
  w.say("The bird flies over the house.");
  assert.ok(w.until(15));
  var bird = w.get2("bird_2"), house = w.get2("house_1");
  assert.strictEqual(bird.x, house.x);
  assert.ok(bird.y < -w.height(house), "above the roof");
  assert.ok(bird.hover);
});

// ---------- place words (spaceWords) ----------

function spotsOf(res) {
  return res.spawns.map(function (cmd) { return [cmd.kind, cmd.at || null]; });
}

test("space: top of, bottom of, left of and right of are place words (D80)", function () {
  var w = world();
  assert.deepStrictEqual(spotsOf(w.say("A cat is on top of the box.")), [["cat", { target: "box_2", prep: "on" }], ["box", null]]);
  w = world();
  assert.deepStrictEqual(spotsOf(w.say("The cat is at the bottom of the tree."))[0], ["cat", { target: "tree_2", prep: "bottom of" }]);
  w = world();
  assert.deepStrictEqual(spotsOf(w.say("The dog is to the left of the tree."))[0], ["dog", { target: "tree_2", prep: "left of" }]);
  w = world();
  assert.deepStrictEqual(spotsOf(w.say("The dog is on the right of the tree."))[0], ["dog", { target: "tree_2", prep: "right of" }]);
});

test("space: 'on the left' with no 'of' is a side of the stage (D80)", function () {
  var w = world();
  assert.deepStrictEqual(spotsOf(w.say("The dog is on the left.")), [["dog", { side: "left" }]]);
  assert.ok(w.until(5));
  assert.strictEqual(w.get2("dog_1").x, 120);
  w.say("The cat is on the right.");
  assert.ok(w.until(5));
  assert.strictEqual(w.get2("cat_2").x, SM.STAGE.W - 120);
  w.say("A bird is on the right.");
  assert.ok(w.until(5));
  assert.strictEqual(w.get2("bird_3").x, SM.STAGE.W - 190, "the next one stands further in");
});

test("space: 'the roof' is the roof of the newest house, or of a new house (D80)", function () {
  var w = world();
  var res = w.say("There is a bird on the roof.");
  assert.deepStrictEqual(spotsOf(res), [["bird", { target: "house_2", prep: "on" }], ["house", null]]);
  w = world();
  w.say("There is a house.");
  assert.deepStrictEqual(spotsOf(w.say("A bird is on the roof.")), [["bird", { target: "house_1", prep: "on" }]]);
  w = world();
  assert.deepStrictEqual(spotsOf(w.say("A bird is on the roof of the school.")), [["bird", { target: "school_2", prep: "on" }], ["school", null]]);
  assert.ok(w.until(5));
  assert.strictEqual(w.get2("bird_1").onTop, "school_2");
});

// ---------- sides ----------

test("space: 'runs to the right' runs to that side; an existing dog 'is on the left' goes there at once (D80)", function () {
  var w = world();
  w.say("There is a dog.");
  var res = w.say("The dog runs to the right.");
  assert.deepStrictEqual(res.actions[0].to, { side: "right" });
  assert.ok(w.until(15));
  assert.strictEqual(w.get2("dog_1").x, SM.STAGE.W - 120);
  res = w.say("The dog is on the left.");
  assert.strictEqual(res.actions[0].instant, true);
  assert.ok(w.until(15));
  assert.strictEqual(w.get2("dog_1").x, 120);
});

// ---------- spawning in place ----------

test("space: sitting, hiding and being somewhere start the new one there, with no walk (D80)", function () {
  [["A cat sits on the table.", { target: "table_2", prep: "on" }],
   ["A boy hides behind the tree.", { target: "tree_2", prep: "behind" }],
   ["There is a cat in the box.", { target: "box_2", prep: "in" }],
   ["The cat is under the table.", { target: "table_2", prep: "under" }]].forEach(function (row) {
    var w = world();
    var res = w.say(row[0]);
    assert.deepStrictEqual(res.spawns[0].at, row[1], row[0]);
    res.actions.forEach(function (act) { assert.notStrictEqual(act.type, "move", row[0] + ": no walk"); });
  });
  var w = world();
  w.say("There is a cat in the box.");
  assert.ok(w.until(5));
  assert.strictEqual(w.get2("cat_1").inside, "box_2");
});

test("space: 'There are two cats on the box.' puts both cats on the box (D80)", function () {
  var w = world();
  var res = w.say("There are two cats on the box.");
  assert.deepStrictEqual(spotsOf(res), [["cat", { target: "box_3", prep: "on" }], ["cat", { target: "box_3", prep: "on" }], ["box", null]]);
  assert.ok(w.until(5));
  assert.strictEqual(w.get2("cat_1").onTop, "box_3");
  assert.strictEqual(w.get2("cat_2").onTop, "box_3");
});

test("space: a bird over the tree hovers; a cat at the bottom of the tree stands beside it (D80)", function () {
  var w = world();
  w.say("A bird is over the tree.");
  assert.ok(w.until(5));
  var bird = w.get2("bird_1"), tree = w.get2("tree_2");
  assert.ok(bird.hover && bird.y < -w.height(tree), "above the tree");
  w = world();
  w.say("The cat is at the bottom of the tree.");
  assert.ok(w.until(5));
  assert.ok(!w.get2("cat_1").onTop, "on the ground");
  assert.ok(Math.abs(w.get2("cat_1").x - w.get2("tree_2").x) < 120, "next to the tree");
});

// ---------- settling where you are ----------

test("space: standing on a box stays up; sitting under a tree, lying down under it, sleeping in a box (D80)", function () {
  var w = world();
  w.say("There is a box.");
  w.say("The cat stands on the box.");
  assert.ok(w.until(10));
  assert.strictEqual(w.get2("cat_2").onTop, "box_1", "stands on the box");
  w = world();
  w.say("There is a tree.");
  w.say("The boy sits under the tree.");
  assert.ok(w.until(10));
  assert.strictEqual(w.get2("boy_2").behind, "tree_1");
  assert.strictEqual(w.get2("boy_2").pose, "sit");
  w = world();
  w.say("There is a tree.");
  w.say("The boy lies down under the tree.");
  assert.ok(w.until(10));
  assert.strictEqual(w.get2("boy_2").behind, "tree_1");
  w = world();
  w.say("There is a box.");
  w.say("The cat sleeps in the box.");
  assert.ok(w.until(10));
  assert.strictEqual(w.get2("cat_2").inside, "box_1");
});

test("space: 'The cat stands between the boy and the girl.' walks to the middle (D80)", function () {
  var w = world();
  w.say("There is a boy and a girl.");
  w.say("There is a cat.");
  var res = w.say("The cat stands between the boy and the girl.");
  assert.strictEqual(res.actions[0].other, "girl_2");
  assert.ok(w.until(15));
  var mid = (w.get2("boy_1").x + w.get2("girl_2").x) / 2;
  assert.ok(Math.abs(w.get2("cat_3").x - mid) < 4, "midway: " + w.get2("cat_3").x);
});

test("space: 'Put the cup on the table, then the hat on the cup.' borrows the verb for the second part (D80)", function () {
  var w = world();
  w.say("There is a boy.");
  var res = w.say("Put the cup on the table, then the hat on the cup.");
  assert.deepStrictEqual(res.actions.map(function (act) { return [act.verb, act.target, act.prep, act.other]; }),
    [["put", "cup_2", "on", "table_3"], ["put", "hat_4", "on", "cup_2"]]);
  assert.ok(w.until(30));
  assert.strictEqual(w.get2("hat_4").onTop, "cup_2");
  assert.strictEqual(w.get2("cup_2").onTop, "table_3");
  w = world();
  assert.strictEqual(w.say("The dog runs and the cat.").actions.length, 1, "no gap without a thing and a place before");
});

test("space: 'jumps out of the box' and 'jumps off the table' land beside it (D80)", function () {
  var w = world();
  w.say("There is a cat in the box.");
  assert.ok(w.until(5));
  w.say("The cat jumps out of the box.");
  assert.ok(w.until(10));
  var cat = w.get2("cat_1"), box = w.get2("box_2");
  assert.ok(!cat.inside, "out of the box");
  assert.ok(Math.abs(cat.x - box.x) > 20, "beside it");
  w = world();
  w.say("A cat is on the table.");
  assert.ok(w.until(5));
  w.say("The cat jumps off the table.");
  assert.ok(w.until(10));
  assert.ok(!w.get2("cat_1").onTop, "off the table");
  assert.strictEqual(w.get2("cat_1").y, 0);
});

test("space: picking up or kicking what a thing stands on makes it fall; a box that runs keeps its rider (D80)", function () {
  var w = world();
  w.say("There is a boy.");
  w.say("A cat is on the box.");
  assert.ok(w.until(5));
  w.say("The boy picks up the box.");
  assert.ok(w.until(15));
  for (var i = 0; i < 60; i++) w.update(1 / 60);
  assert.ok(!w.get2("cat_2").onTop, "the cat fell off");
  assert.strictEqual(w.get2("cat_2").y, 0, "down on the ground");
  assert.ok(w.said.indexOf("Whoa!") >= 0, "the cat says so");
  w = world();
  w.say("There is a boy.");
  w.say("A cup is on the box.");
  assert.ok(w.until(5));
  w.say("The boy kicks the box.");
  assert.ok(w.until(15));
  assert.ok(!w.get2("cup_2").onTop, "the cup stays behind when the box flies");
  w = world();
  w.say("A cat is on the box.");
  assert.ok(w.until(5));
  w.say("The box runs to the tree.");
  assert.ok(w.until(15));
  assert.strictEqual(w.get2("cat_1").onTop, "box_2", "it rides along");
});

// ---------- scenes and packs ----------

test("space: D74 place words still switch the scene, packs off and all five on (D80)", function () {
  [[], ["animals", "fantasy", "adventure", "building", "friends"]].forEach(function (packs) {
    SM.lexicon.packs.set(packs);
    [["The cat is on the moon.", "moon"], ["The goat is on the mountain.", "mountain"],
     ["The boy plays in the cave.", "cave"], ["The fish swims at the bottom of the sea.", "undersea"]].forEach(function (row) {
      var count = 0;
      var res = SM.parser.parse(row[0], { entities: [], provisional: {}, names: {}, nextId: function (kind) { return kind + "_" + (++count); } }, {});
      var scenes = res.actions.filter(function (act) { return act.type === "scene"; }).map(function (act) { return act.place; });
      assert.deepStrictEqual(scenes, [row[1]], packs.length + " packs: " + row[0]);
      res.spawns.forEach(function (cmd) { assert.ok(!cmd.at, row[0] + ": a scene is not a spot"); });
    });
  });
  SM.lexicon.packs.set([]);
});

test("space: with all five packs on, the place words still place things (D80)", function () {
  SM.lexicon.packs.set(["animals", "fantasy", "adventure", "building", "friends"]);
  var count = 0;
  function parse(text) {
    return SM.parser.parse(text, { entities: [], provisional: {}, names: {}, nextId: function (kind) { return kind + "_" + (++count); } }, {});
  }
  assert.deepStrictEqual(parse("A cat is on top of the box.").spawns[0].at, { target: "box_2", prep: "on" });
  assert.deepStrictEqual(parse("The dragon is on the left.").spawns[0].at, { side: "left" });
  assert.deepStrictEqual(parse("A bird is on the roof of the school.").spawns[0].at, { target: "school_5", prep: "on" });
  SM.lexicon.packs.set([]);
});

// leave the packs as the earlier test files left them, for the files after this one
test("space: packs back as they were", function () {
  if (SM.lexicon.packs) SM.lexicon.packs.set(packsBefore);
});
