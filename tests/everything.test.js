// Anything can do anything the grammar allows: every noun through every
// verb, with and without an object, must play out and finish.
var assert = require("assert");
var SM = globalThis.SM;

function makeWorld() {
  var w = new SM.World();
  var n = 0;
  // these are the plain rules: the Surprises switch is off here
  // (tests/strange.test.js covers it on)
  w.settings = function () { return { surprises: false }; };
  w.say = function (text) {
    var res = SM.parser.parse(text, {
      entities: w.alive(), provisional: {},
      nextId: function (kind) { return kind + "_" + (++n); }
    }, {});
    res.spawns.forEach(function (c) { w.apply(c); });
    w.enqueue(res.actions);
    return res;
  };
  w.run = function (seconds) {
    var steps = Math.ceil(seconds * 60);
    for (var i = 0; i < steps; i++) w.update(1 / 60);
  };
  return w;
}

// body parts (head, tail) are not things of their own on the stage
var nouns = Object.keys(SM.lexicon.nouns).filter(function (n) { return SM.lexicon.nouns[n].family !== "part"; });
var verbs = Object.keys(SM.lexicon.verbs).filter(function (v) { return SM.lexicon.verbs[v].kind !== "be"; });

function third(verb) {
  if (verb === "go") return "goes";
  if (verb.indexOf(" ") > 0) { var parts = verb.split(" "); return third(parts[0]) + " " + parts[1]; }
  return verb + "s";
}

test("everything: every noun does every verb alone and finishes", function () {
  nouns.forEach(function (noun) {
    verbs.forEach(function (verb) {
      var w = makeWorld();
      var text = "The " + noun + " " + third(verb) + ".";
      var res = w.say(text);
      assert.ok(res.unknown.length === 0, text + " had unknown words " + res.unknown);
      var actor = w.entities[0];
      assert.strictEqual(actor.kind, noun, text);
      var poses = {};
      for (var i = 0; i < 60 * 12 && w.busy(); i++) { w.update(1 / 60); poses[actor.pose] = true; }
      assert.ok(!w.busy(), text + " never finished");
      assert.ok(actor.alive, text + " killed the actor");
      if (SM.lexicon.verbs[verb].kind === "move") {
        var gait = SM.lexicon.verbs[verb].gait;
        // the gentle rule: things without wings get a short hop instead of a flight
        if (gait === "fly" && !w.canFly(actor)) gait = "hop";
        // a creature with no water on the stage wishes for a pond instead of swimming (D63)
        var creature = actor.def.person || actor.def.animal || actor.def.monster;
        if ((gait === "swim" || gait === "dive") && creature) gait = "stand";
        assert.ok(poses[gait], text + " never showed the " + gait + " gait");
      }
      if (verb === "jump") assert.ok(poses.jump, text + " never jumped");
      if (verb === "dance") assert.ok(poses.dance, text + " never danced");
      if (verb === "sleep") assert.strictEqual(actor.pose, "sleep", text);
      if (verb === "sit") assert.strictEqual(actor.pose, "sit", text);
    });
  });
});

test("everything: every noun does every verb to an apple and to a boy", function () {
  var objectVerbs = ["eat", "hug", "pick up"];
  nouns.forEach(function (noun) {
    objectVerbs.forEach(function (verb) {
      ["apple", "boy"].forEach(function (object) {
        if (object === noun) return;
        var w = makeWorld();
        var text = "The " + noun + " " + third(verb) + " the " + object + ".";
        w.say(text);
        var actor = w.entities[0], target = w.entities[1];
        assert.strictEqual(target.kind, object, text);
        for (var i = 0; i < 60 * 15 && w.busy(); i++) w.update(1 / 60);
        assert.ok(!w.busy(), text + " never finished");
        assert.ok(actor.alive, text);
        if (verb === "eat") {
          if (object === "apple") assert.strictEqual(target.alive, false, text + " should remove the apple");
          else assert.strictEqual(target.alive, true, text + " must not remove the boy");
        }
        if (verb === "pick up") {
          assert.strictEqual(actor.held, target.id, text + " should hold the " + object);
          assert.strictEqual(target.heldBy, actor.id, text);
        }
        if (verb === "hug") { assert.strictEqual(target.face, "happy", text); assert.strictEqual(actor.pose, "stand", text); assert.strictEqual(target.pose, "stand", text); }
      });
    });
  });
});

test("everything: moving to anything works for every noun, including the sun", function () {
  nouns.forEach(function (noun) {
    ["tree", "sun"].forEach(function (place) {
      if (place === noun) return;
      var w = makeWorld();
      var text = "The " + noun + " walks to the " + place + ".";
      w.say(text);
      var actor = w.entities[0], target = w.entities[1];
      for (var i = 0; i < 60 * 15 && w.busy(); i++) w.update(1 / 60);
      assert.ok(!w.busy(), text + " never finished");
      var gap = Math.abs(actor.x - target.x);
      var under = place === "sun" && actor.family !== "sky";
      var limit = under ? 4 : w.halfWidth(actor) + w.halfWidth(target) + 8;
      assert.ok(gap <= limit, text + " ended " + gap + " away");
    });
  });
});

test("everything: a boy lifts a house overhead, a cloud carries a boy, a rock eats a tree", function () {
  var w = makeWorld();
  w.say("The boy picks up the house.");
  w.run(12);
  var boy = w.entities[0], house = w.entities[1];
  assert.strictEqual(boy.held, house.id);
  assert.ok(house.overhead, "the house is held overhead");
  assert.ok(house.heldY < SM.STAGE.GROUND - w.height(boy) + 1, "the house sits above the boy's head");

  var w2 = makeWorld();
  w2.say("The cloud picks up the boy.");
  w2.run(12);
  var cloud = w2.entities[0], boy2 = w2.entities[1];
  assert.strictEqual(cloud.held, boy2.id);
  assert.ok(boy2.heldY < SM.STAGE.GROUND - 100, "the boy hangs in the sky at " + boy2.heldY);

  var w3 = makeWorld();
  w3.say("The rock eats the tree.");
  w3.run(14);
  var tree = w3.entities[1];
  assert.strictEqual(tree.alive, false, "the tree is eaten");
  assert.ok(w3.entities[0].animate, "the rock now has a face");
});

test("everything: nobody eats the monster, and nothing eats itself or its holder", function () {
  var w = makeWorld();
  w.say("The dog eats the monster.");
  var sawOuch = false;
  for (var i = 0; i < 60 * 12 && w.busy(); i++) { w.update(1 / 60); if (w.bubbles.length) sawOuch = true; }
  assert.ok(sawOuch, "OUCH shown");
  assert.strictEqual(w.entities[1].alive, true);

  var w2 = makeWorld();
  w2.say("The boy picks up the ball.");
  w2.run(10);
  w2.say("The ball eats the boy.");
  w2.run(10);
  assert.strictEqual(w2.entities[0].alive, true);
  assert.ok(!w2.busy());
});

test("everything: prop poses give numbers for every pose", function () {
  var poses = ["stand", "walk", "run", "hop", "jump", "sit", "sleep", "dance", "eat", "lean", "bend", "wave"];
  poses.forEach(function (pose) {
    var e = { kind: "rock", family: "prop", pose: pose, phase: 1.2, x: 100, y: pose === "hop" ? -10 : 0, facing: 1, scale: 1 };
    var P = SM.rigs.propPose(e, 0.7);
    ["dx", "dy", "rot", "sx", "sy", "lie"].forEach(function (key) { assert.ok(isFinite(P[key]), pose + " " + key); });
    var hp = SM.rigs.handPoint(e, 0.7);
    assert.ok(isFinite(hp.x) && isFinite(hp.y), pose + " hand point");
    if (pose === "sleep") assert.strictEqual(P.lie, 1);
  });
});

test("everything: the angry girl faces the boy and does not pick him up (D46)", function () {
  var w = makeWorld();
  w.say("The boy throws the rock at the girl.");
  w.run(6);
  w.say("The girl gets mad at the boy.");
  w.run(3);
  var boy = w.entities.filter(function (e) { return e.kind === "boy"; })[0];
  var girl = w.entities.filter(function (e) { return e.kind === "girl"; })[0];
  assert.strictEqual(boy.heldBy, null);
  assert.strictEqual(girl.face, "angry");
  assert.strictEqual(girl.facing, boy.x >= girl.x ? 1 : -1);
  w.say("The boy makes the girl happy.");
  w.run(3);
  assert.strictEqual(girl.face, "happy");
  assert.ok(!w.busy());
});
