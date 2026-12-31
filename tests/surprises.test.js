// Surprises: rewards for doing the same thing again and again (D51).
// Eating in sentence after sentence fattens the eater; the tenth in a row
// sends it off round the stage like a let-go balloon and back to where it was.
var assert = require("assert");
var SM = globalThis.SM;

function world() {
  var w = new SM.World();
  var count = 0, sentence = 0;
  w.names = {};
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
  return w;
}
function feed(w, times) {
  for (var i = 0; i < times; i++) { w.say("The dog eats the cake."); assert.ok(w.until(20), "eat " + (i + 1) + " finished"); settle(w); }
}
// the stage keeps drawing after the sentence is done: the width eases over about a second
function settle(w) { for (var i = 0; i < 90; i++) w.update(1 / 60); }

test("surprises: the second eat in a row widens the eater, and each one after widens it more", function () {
  var w = world();
  feed(w, 1);
  var dog = w.find("dog");
  assert.ok(!(dog.wide > 1), "one meal: normal width");
  feed(w, 1);
  assert.ok(dog.wide > 1.1, "two meals in a row: wider, got " + dog.wide);
  var after2 = dog.wide;
  feed(w, 1);
  assert.ok(dog.wide > after2 + 0.1, "three meals: wider still");
  assert.ok(w.halfWidth(dog) > w.halfWidth(w.find("dog")) * 0.99, "the body is measured wider too");
});

test("surprises: another sentence in between starts the count again", function () {
  var w = world();
  feed(w, 1);
  w.say("The dog jumps."); assert.ok(w.until(20));
  feed(w, 1);
  var dog = w.find("dog");
  assert.ok(!(dog.wide > 1), "a jump between two meals: no fattening, got " + dog.wide);
  assert.strictEqual(w.eatStreak.count, 1);
});

test("surprises: two things eaten in one sentence count as one meal", function () {
  var w = world();
  w.say("The dog eats the cake and the apple."); assert.ok(w.until(30));
  assert.strictEqual(w.eatStreak.count, 1);
  feed(w, 1);
  assert.strictEqual(w.eatStreak.count, 2);
  assert.ok(Math.abs(w.find("dog").wide - 1.16) < 0.02, "second meal width, got " + w.find("dog").wide);
});

test("surprises: the tenth meal in a row launches the eater like a let-go balloon, then it lands thin where it started", function () {
  var w = world();
  feed(w, 9);
  var dog = w.find("dog");
  var x0 = null, widest = dog.wide;
  assert.ok(widest > 2, "nine meals: very wide, got " + widest);
  w.say("The dog eats the cake.");
  var flew = false, highest = 0, farthest = 0;
  for (var i = 0; i < 60 * 30 && w.busy(); i++) {
    if (!dog.inFlight) x0 = dog.x;   // where it stood when it took off
    w.update(1 / 60);
    if (dog.inFlight) { flew = true; highest = Math.min(highest, dog.y); farthest = Math.max(farthest, Math.abs(dog.x - x0)); }
  }
  assert.ok(flew, "the dog took off");
  assert.ok(highest < -100, "it went high, " + highest);
  assert.ok(farthest > 60, "it blew about the stage, " + farthest);
  assert.ok(!w.busy(), "it came down");
  assert.strictEqual(dog.x, x0, "it landed where it started");
  assert.strictEqual(dog.y, 0);
  assert.strictEqual(dog.wide, 1, "back to normal size");
  assert.strictEqual(dog.pose, "stand");
  assert.strictEqual(w.eatStreak, null, "the count starts over");
  assert.ok(w.sounds.indexOf("raspberry") >= 0, "the balloon sound was asked for");
});

test("surprises: switched off in settings, eating again and again does nothing special", function () {
  var w = world();
  w.settings = function () { return { surprises: false }; };
  feed(w, 4);
  var dog = w.find("dog");
  assert.ok(!(dog.wide > 1), "no fattening when surprises are off");
  assert.ok(!dog.inFlight);
});
