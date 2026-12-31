// Surprises: idle habits (D53). When the stage has nothing to play, creatures
// left alone get up to things of their own: the dog chases its tail, a sleeper
// dreams and a sleeping dog scratches, the sleeping cat opens one eye at whoever
// walks past, the frog catches a fly, the horse flicks a fly off, the bird preens,
// the dragon snores smoke rings. A habit never holds the story up, and the next
// sentence drops it at once.
var assert = require("assert");
var SM = globalThis.SM;

function world(rnd) {
  var w = new SM.World();
  var count = 0, sentence = 0;
  w.names = {};
  w.random = function () { return rnd === undefined ? 0 : rnd; };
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
  w.find = function (kind) { return w.entities.filter(function (ent) { return ent.kind === kind && ent.alive; })[0]; };
  // run the idle stage for up to `seconds`, stopping as soon as `check` is true
  w.idle = function (seconds, check) {
    for (var i = 0; i < seconds * 60; i++) { w.update(1 / 60); if (check && check()) return true; }
    return check ? false : true;
  };
  w.bubbleFor = function (e) { return w.bubbles.filter(function (bb) { return bb.id === e.id; })[0]; };
  w.habitTasks = function () { return w.running.filter(function (task) { return task.habit; }); };
  return w;
}

test("habits: the dog left alone chases its tail, whirling round, then stands dizzy and happy", function () {
  var w = world();
  w.say("The dog walks."); assert.ok(w.until(20));
  var dog = w.find("dog"), facing0 = dog.facing, flipped = false;
  assert.ok(w.idle(8, function () { return dog.pose === "tailChase"; }), "the dog starts chasing its tail");
  assert.ok(!w.busy(), "a habit is not story work: the stage is not busy");
  w.idle(1.5, function () { if (dog.facing !== facing0) flipped = true; return false; });
  assert.ok(flipped, "it turns round and round");
  assert.ok(w.idle(4, function () { return dog.pose === "stand" && dog.face === "silly"; }), "then it stands, dizzy");
  assert.ok(w.idle(3, function () { return dog.face === "happy" && !w.habitTasks().length; }), "and ends happy, facing as before");
  assert.strictEqual(dog.facing, facing0);
});

test("habits: a new sentence drops the habit at once", function () {
  var w = world();
  w.say("The dog walks."); assert.ok(w.until(20));
  var dog = w.find("dog");
  assert.ok(w.idle(8, function () { return dog.pose === "tailChase"; }));
  w.say("The dog jumps.");
  w.update(1 / 60);
  assert.strictEqual(w.habitTasks().length, 0, "the habit task is gone");
  assert.notStrictEqual(dog.pose, "tailChase");
  assert.ok(w.until(20), "the jump plays");
});

test("habits: a sleeping dog dreams in a thought bubble and scratches with a back leg", function () {
  var w = world();
  w.say("The dog sleeps."); assert.ok(w.until(20));
  var dog = w.find("dog");
  assert.ok(w.idle(8, function () { var bb = w.bubbleFor(dog); return bb && bb.size === "thought" && /zzz/.test(bb.text); }), "a dream bubble");
  assert.ok(w.idle(2, function () { return dog.scratchUntil > w.time; }), "the back leg scratches");
  assert.strictEqual(dog.pose, "sleep", "it stays asleep");
});

test("habits: the sleeping cat opens one eye and follows whoever walks past", function () {
  var w = world();
  w.say("The cat sleeps."); assert.ok(w.until(20));
  w.say("The boy walks to the cat.");
  var cat = w.find("cat"), peeked = false, dir = 0;
  for (var i = 0; i < 20 * 60 && w.busy(); i++) { w.update(1 / 60); if (cat.peekUntil > w.time) { peeked = true; dir = cat.peekDir; } }
  assert.ok(peeked, "the eye opened while the boy walked");
  assert.ok(dir === 1 || dir === -1, "and looked his way");
  assert.strictEqual(cat.pose, "sleep");
  w.idle(1.5);
  assert.ok(!(cat.peekUntil > w.time), "the eye closes again once nothing moves");
});

test("habits: with Surprises off, nobody gets up to anything", function () {
  var w = world();
  w.settings = function () { return { surprises: false }; };
  w.say("The dog walks."); assert.ok(w.until(20));
  var dog = w.find("dog");
  assert.ok(!w.idle(15, function () { return dog.pose !== "stand" || w.habitTasks().length > 0; }), "15 quiet seconds, nothing happens");
});

test("habits: the frog's tongue catches a passing fly, gulp", function () {
  var w = world();
  w.say("The frog hops."); assert.ok(w.until(20));
  var frog = w.find("frog");
  function fly() { return w.particles.filter(function (p) { return p.kind === "fly"; })[0]; }
  assert.ok(w.idle(8, function () { return !!fly(); }), "a fly comes by");
  assert.ok(w.idle(3, function () { return frog.tongueUntil > w.time && frog.tongueTo; }), "the tongue shoots out");
  assert.ok(w.idle(2, function () { return !fly() && frog.face === "happy"; }), "the fly is gone and the frog is pleased");
  assert.ok(w.sounds.indexOf("gulp") >= 0, "gulp");
});

test("habits: a fly bothers the horse, the tail swishes and a hoof stamps it away", function () {
  var w = world();
  w.say("The horse walks."); assert.ok(w.until(20));
  var horse = w.find("horse");
  assert.ok(w.idle(8, function () { return w.particles.some(function (p) { return p.kind === "fly"; }); }), "a fly");
  assert.ok(w.idle(3, function () { return horse.flickUntil > w.time; }), "the tail flicks");
  assert.ok(w.idle(3, function () { return horse.stampUntil > w.time; }), "the hoof stamps");
  assert.ok(w.idle(3, function () { return !w.particles.some(function (p) { return p.kind === "fly"; }); }), "the fly is gone");
});

test("habits: the sleeping dragon snores smoke rings", function () {
  var w = world(0.99);
  w.say("The dragon sleeps."); assert.ok(w.until(20));
  assert.ok(w.idle(12, function () { return w.particles.some(function (p) { return p.kind === "ring"; }); }), "a smoke ring");
  assert.ok(w.sounds.indexOf("snore") >= 0, "a snore");
  assert.strictEqual(w.find("dragon").pose, "sleep");
});

test("habits: the bird preens and a feather drifts down", function () {
  var w = world();
  w.say("The bird hops."); assert.ok(w.until(20));
  var bird = w.find("bird");
  assert.ok(w.idle(8, function () { return bird.pose === "preen"; }), "preening");
  assert.ok(w.idle(3, function () { return w.particles.some(function (p) { return p.kind === "feather"; }); }), "a feather");
  assert.ok(w.idle(3, function () { return bird.pose === "stand"; }), "back to standing");
});

test("habits: the princess dreams of the prince who hugged her", function () {
  var w = world();
  w.say("The prince hugs the princess."); assert.ok(w.until(20));
  w.say("The princess sleeps."); assert.ok(w.until(20));
  var princess = w.find("princess");
  assert.ok(w.idle(8, function () { var bb = w.bubbleFor(princess); return bb && /prince/.test(bb.text); }), "dreaming of the prince");
});

test("habits: a creature only gets up to one thing at a time, and the stage stays unbusy throughout", function () {
  var w = world();
  w.say("The dog walks."); assert.ok(w.until(20));
  var most = 0;
  w.idle(20, function () { most = Math.max(most, w.habitTasks().length); assert.ok(!w.busy(), "never busy"); return false; });
  assert.ok(most >= 1 && most <= 1, "one habit at a time for one dog, saw " + most);
});
