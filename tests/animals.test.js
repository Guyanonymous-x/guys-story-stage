// Every pose of every family gives finite joints, and every animal draws
// against the fake canvas without a bad number.
var assert = require("assert");
var SM = globalThis.SM;

var CORE = ["stand", "walk", "run", "hop", "jump", "sit", "sleep", "dance", "eat", "lean", "hug", "bend", "wave", "stop"];
var ADDED = ["skip", "crawl", "tiptoe", "sneak", "march", "roll", "spin", "slide", "climb", "fly", "swim",
  "dive", "fall", "float", "swing", "ride", "kneel", "bow", "look", "hide", "lieDown",
  "throw", "kick", "push", "pull", "dig", "paint", "wash", "cut", "open", "drink", "cook",
  "laugh", "cry", "yawn", "shiver", "nod", "shake", "shrug", "point", "tickle", "scared",
  "proud", "shy", "think", "talk", "sing", "grow", "shrinkPose", "melt", "frozen"];
var ALL = CORE.concat(ADDED);
var FAMILIES = ["biped", "quadruped", "prop", "bird", "swimmer", "crawler", "octopus", "spider"];
var KINDS = {
  quadruped: ["cow", "pig", "horse", "sheep", "goat", "rabbit", "mouse", "rat", "bear", "lion", "tiger", "elephant",
    "giraffe", "zebra", "deer", "fox", "wolf", "squirrel", "raccoon", "moose", "camel", "kangaroo", "hippo", "rhino",
    "monkey", "frog", "turtle", "hamster", "unicorn", "dinosaur", "dragon", "unknownbeast"],
  bird: ["bird", "duck", "chicken", "rooster", "owl", "penguin", "eagle", "parrot", "crow", "flamingo"],
  swimmer: ["fish", "shark", "whale", "dolphin", "seal"],
  crawler: ["snake", "worm", "snail", "bee", "butterfly", "ant", "bat", "ladybug", "crab"],
  octopus: ["octopus"],
  spider: ["spider", "crab"]
};

function fake(family, kind, pose, phase, y) {
  return { id: kind + "_1", kind: kind, family: family, def: { features: [] }, colours: { fur: "#aa8866" },
    present: {}, x: 400, y: y, facing: 1, scale: 1, phase: phase, pose: pose, face: "neutral", state: {} };
}

function finite(value, path) {
  if (typeof value === "number") assert.ok(isFinite(value), path + " is " + value);
  else if (value && typeof value === "object") Object.keys(value).forEach(function (k) { finite(value[k], path + "." + k); });
}

function joints(e, t) {
  if (e.family === "biped") return SM.rigs.bipedJoints(e, t);
  if (e.family === "quadruped") return SM.rigs.quadJoints(e, t);
  if (e.family === "prop") return SM.rigs.propPose(e, t);
  return SM.rigs[e.family + "Joints"](e, t);
}

function each(fn) {
  [0, 0.5, 1.3].forEach(function (t) {
    [0, 2.1].forEach(function (phase) {
      [0, -20].forEach(function (y) { fn(t, phase, y); });
    });
  });
}

test("animals: every family has every version 1 pose", function () {
  FAMILIES.forEach(function (family) {
    ADDED.forEach(function (pose) {
      assert.strictEqual(typeof (SM.poses[family] && SM.poses[family][pose]), "function", family + " lacks " + pose);
    });
  });
});

test("animals: biped, quadruped and prop joints are finite in every pose", function () {
  ["biped", "quadruped", "prop"].forEach(function (family) {
    var kind = { biped: "boy", quadruped: "dog", prop: "ball" }[family];
    ALL.forEach(function (pose) {
      each(function (t, phase, y) {
        finite(joints(fake(family, kind, pose, phase, y), t), family + " " + pose);
      });
    });
  });
});

Object.keys(KINDS).forEach(function (family) {
  test("animals: " + family + " joints and drawing are sound for every species and pose", function () {
    KINDS[family].forEach(function (kind) {
      ALL.forEach(function (pose) {
        each(function (t, phase, y) {
          var e = fake(family, kind, pose, phase, y);
          var J = joints(e, t);
          var where = kind + " " + pose;
          finite(J, where);
          var ctx = new SM.FakeContext();
          SM.drawCharacter[family](ctx, e, J, t);
          assert.strictEqual(ctx.bad.length, 0, where + ": " + ctx.bad[0]);
          finite(SM.rigs.handPoints[family](e, t), where + " hand");
          if (family !== "quadruped") finite(SM.rigs.animalSize(e), where + " size");
        });
      });
    });
  });
});

test("animals: a noun size replaces the species size, and faces and hats draw", function () {
  var e = fake("bird", "eagle", "stand", 0, 0);
  assert.strictEqual(SM.rigs.birdJoints(e, 0).u, 1.5);
  e.def.size = 2;
  assert.strictEqual(SM.rigs.birdJoints(e, 0).u, 3);
  ["happy", "sad", "angry", "scared", "sleepy", "surprised", "silly", "shy"].forEach(function (face) {
    Object.keys(KINDS).forEach(function (family) {
      var animal = fake(family, KINDS[family][0], "stand", 0, 0);
      animal.face = face;
      animal.present = { hat: true };
      animal.colours.hat = "#2f80ed";
      var ctx = new SM.FakeContext();
      SM.drawCharacter[family](ctx, animal, joints(animal, 0.4), 0.4);
      assert.strictEqual(ctx.bad.length, 0, family + " " + face + ": " + ctx.bad[0]);
    });
  });
});
