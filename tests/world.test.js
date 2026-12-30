var assert = require("assert");
var SM = globalThis.SM;

function run(world, seconds) {
  var steps = Math.ceil(seconds / (1 / 60));
  for (var i = 0; i < steps; i++) world.update(1 / 60);
}
function sentence(world, text) {
  var n = world.entities.length;
  var res = SM.parser.parse(text, {
    entities: world.alive(), provisional: {},
    nextId: function (kind) { return kind + "_" + (++n) + "_" + Math.random().toString(36).slice(2, 6); }
  }, {});
  res.spawns.forEach(function (c) { world.apply(c); });
  world.enqueue(res.actions);
  return res;
}

test("world: the boy walks to the tree and arrives beside it", function () {
  var w = new SM.World();
  sentence(w, "The boy walks to the tree.");
  var boy = w.entities[0], tree = w.entities[1];
  assert.strictEqual(boy.kind, "boy");
  run(w, 8);
  assert.ok(!w.busy(), "move finished");
  var gap = Math.abs(tree.x - boy.x);
  assert.ok(gap < w.halfWidth(tree) + w.halfWidth(boy) + 8, "boy is next to the tree, gap " + gap);
  assert.strictEqual(boy.pose, "stand");
});

test("world: eating an apple removes it, eating a dog only says OUCH", function () {
  var w = new SM.World();
  w.random = function () { return 0.9; }; // the hurt path, not the stop
  sentence(w, "The boy eats the apple.");
  run(w, 10);
  var apple = w.entities.filter(function (e) { return e.kind === "apple"; })[0];
  assert.strictEqual(apple.alive, false);
  sentence(w, "The boy eats the dog.");
  var dog = w.entities.filter(function (e) { return e.kind === "dog"; })[0];
  var ouch = false;
  for (var i = 0; i < 600; i++) {
    w.update(1 / 60);
    if (w.bubbles.some(function (b) { return SM.HURT_LINES.indexOf(b.text) >= 0; })) ouch = true;
  }
  assert.ok(ouch, "a hurt line is shown");
  assert.strictEqual(dog.alive, true);
  assert.ok(!w.busy());
});

test("world: the girl can hold up her hand and stop the dog before it bites", function () {
  var w = new SM.World();
  w.random = function () { return 0.1; };
  sentence(w, "The dog eats the girl.");
  var dog = w.entities[0], girl = w.entities[1];
  var sawStop = false, sawPose = false, closest = 1e9;
  for (var i = 0; i < 600; i++) {
    w.update(1 / 60);
    if (w.bubbles.some(function (b) { return SM.STOP_LINES.indexOf(b.text) >= 0; })) sawStop = true;
    if (girl.pose === "stop") sawPose = true;
    closest = Math.min(closest, Math.abs(dog.x - girl.x));
  }
  assert.ok(sawStop, "the stop line is said");
  assert.ok(sawPose, "the girl held up her hand");
  assert.ok(closest > w.halfWidth(dog) + w.halfWidth(girl) + 20, "the dog stopped short, closest " + closest);
  assert.strictEqual(girl.alive, true);
  assert.strictEqual(girl.face, "neutral");
  assert.strictEqual(dog.face, "sad");
  assert.ok(!w.busy());
  assert.strictEqual(girl.pose, "stand");

  var w2 = new SM.World();
  w2.random = function () { return 0.9; };
  sentence(w2, "The dog eats the girl.");
  var hurt = false;
  for (var j = 0; j < 600; j++) { w2.update(1 / 60); if (w2.bubbles.some(function (b) { return SM.HURT_LINES.indexOf(b.text) >= 0; })) hurt = true; }
  assert.ok(hurt, "with the other coin toss the girl is hurt and says so");
  assert.strictEqual(w2.entities[1].alive, true);
});

test("world: picking up a ball attaches it to the hand, putting down releases it", function () {
  var w = new SM.World();
  sentence(w, "The girl picks up the ball.");
  run(w, 10);
  var girl = w.entities[0], ball = w.entities[1];
  assert.strictEqual(girl.held, ball.id);
  assert.strictEqual(ball.heldBy, girl.id);
  sentence(w, "She puts down the ball.");
  run(w, 3);
  assert.strictEqual(girl.held, null);
  assert.strictEqual(ball.heldBy, null);
});

test("world: colours resolve per part, light and dark differ, hair stays natural", function () {
  var w = new SM.World();
  sentence(w, "A boy in a light green shirt and a boy in a dark green shirt.");
  var boys = w.entities.filter(function (e) { return e.kind === "boy"; });
  assert.strictEqual(boys.length, 2);
  assert.notStrictEqual(boys[0].colours.shirt, boys[1].colours.shirt);
  var naturals = Object.keys(SM.colours.naturalSkin).map(function (k) { return SM.colours.naturalSkin[k]; });
  boys.forEach(function (b) { assert.ok(naturals.indexOf(b.colours.skin) >= 0, "skin is a natural tone"); });
  var w2 = new SM.World();
  sentence(w2, "A girl with blonde hair.");
  assert.strictEqual(w2.entities[0].colours.hair, SM.colours.naturalHair.blonde);
  var w3 = new SM.World();
  sentence(w3, "A green boy in a shirt.");
  assert.strictEqual(w3.entities[0].colours.skin, SM.colours.cartoon.green);
  assert.strictEqual(w3.entities[0].colours.shirt, SM.colours.cartoon.red);
});

test("world: a big dog is bigger, two things do not spawn on top of each other", function () {
  var w = new SM.World();
  sentence(w, "A big dog and a little cat.");
  var dog = w.entities[0], cat = w.entities[1];
  assert.ok(dog.scale > 1.2);
  assert.ok(cat.scale < 0.8);
  assert.ok(Math.abs(dog.x - cat.x) > w.halfWidth(dog) + w.halfWidth(cat));
});

test("world: jump goes up and comes back down", function () {
  var w = new SM.World();
  sentence(w, "The cat jumps.");
  var cat = w.entities[0];
  var highest = 0;
  for (var i = 0; i < 90; i++) { w.update(1 / 60); highest = Math.min(highest, cat.y); }
  assert.ok(highest < -30, "went up " + highest);
  assert.strictEqual(cat.y, 0);
});

test("world: a carried thing told to move wriggles free first and then goes", function () {
  var w = new SM.World();
  sentence(w, "The boy picks up the tree.");
  run(w, 12);
  var boy = w.entities[0], tree = w.entities[1];
  assert.strictEqual(boy.held, tree.id);
  sentence(w, "The tree runs.");
  run(w, 12);
  assert.ok(!w.busy(), "the run finished");
  assert.strictEqual(tree.heldBy, null);
  assert.strictEqual(boy.held, null);
  assert.ok(Math.abs(tree.x - boy.x) > w.halfWidth(boy) + w.halfWidth(tree), "the tree ran away from the boy");
  assert.strictEqual(tree.pose, "stand");
  // and the carrier can still act afterwards
  sentence(w, "He jumps.");
  run(w, 3);
  assert.ok(!w.busy());
});

test("world: put down names a thing; the tree cannot put down the boy who is carrying it", function () {
  var w = new SM.World();
  sentence(w, "The boy picks up the tree.");
  run(w, 12);
  var boy = w.entities[0], tree = w.entities[1];
  var res = sentence(w, "The tree puts down the boy.");
  assert.strictEqual(res.actions[0].target, boy.id, "the object is kept");
  var said = false;
  for (var i = 0; i < 300; i++) { w.update(1 / 60); if (w.bubbles.length) said = true; }
  assert.ok(said, "the tree says it is not holding the boy");
  assert.ok(!w.busy());
  assert.strictEqual(boy.held, tree.id, "the boy still holds the tree");
  sentence(w, "The boy puts down the tree.");
  run(w, 3);
  assert.strictEqual(boy.held, null);
  assert.strictEqual(tree.heldBy, null);
  sentence(w, "The boy puts down the tree.");
  var said2 = false;
  for (var j = 0; j < 200; j++) { w.update(1 / 60); if (w.bubbles.length) said2 = true; }
  assert.ok(said2, "putting down a thing not held gets a word, not a freeze");
  assert.ok(!w.busy());
});

test("world: a thing sitting on top rides along when its base moves", function () {
  var w = new SM.World();
  sentence(w, "The boy sits on the box.");
  run(w, 10);
  var boy = w.entities[0], box = w.entities[1];
  assert.strictEqual(boy.onTop, box.id);
  assert.strictEqual(boy.pose, "sit");
  sentence(w, "The box runs to the tree.");
  run(w, 12);
  assert.ok(!w.busy());
  assert.strictEqual(boy.onTop, box.id, "still on the box");
  assert.ok(Math.abs(boy.x - box.x) < 1, "the boy rode along, gap " + Math.abs(boy.x - box.x));
  assert.strictEqual(boy.pose, "sit");
  var tree = w.entities[2];
  assert.ok(Math.abs(box.x - tree.x) < w.halfWidth(box) + w.halfWidth(tree) + 8, "the box reached the tree");
  // the rider can still get off by itself
  sentence(w, "The boy walks to the tree.");
  run(w, 6);
  assert.strictEqual(boy.onTop, null);
});

test("world: a held thing follows the hand while walking", function () {
  var w = new SM.World();
  sentence(w, "The boy picks up the apple.");
  run(w, 10);
  sentence(w, "He walks to the house.");
  run(w, 1);
  var boy = w.entities[0], apple = w.entities[1];
  var hp = SM.rigs.handPoint(boy, w.time);
  assert.ok(Math.abs(apple.x - hp.x) < 1);
});
