// Surprises: keep-doing-it rewards (D53 group 15) and towers (D54). The same
// thing done sentence after sentence grows a little each time, and the tenth
// time pays off: the jumper goes off the top and parachutes down, the giant
// stomps, the crumb is carried off by an ant, the shout blows hats off, the
// spinner drills into the ground, the runner trips, the huggers float, the ball
// comes back with a dish, the sleeper floats in its dream, the word's letters
// pile up and topple. Nine things picked up in a stack sway and come down.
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
  // play the sentence and watch for `check` while it plays; true if it was ever seen
  w.saw = function (text, seconds, check) {
    w.say(text);
    var seen = false;
    for (var i = 0; i < seconds * 60 && w.busy(); i++) { w.update(1 / 60); if (check()) seen = true; }
    return seen;
  };
  w.find = function (kind) { return w.entities.filter(function (ent) { return ent.kind === kind && ent.alive; })[0]; };
  w.bubbleFor = function (e) { return w.bubbles.filter(function (bb) { return bb.id === e.id; })[0]; };
  w.bubbleText = function (e) { var bb = w.bubbleFor(e); return bb ? bb.text : ""; };
  w.repeat = function (text, times, seconds) { for (var i = 0; i < times; i++) { w.say(text); assert.ok(w.until(seconds || 20), "sentence " + (i + 1) + " finished"); } };
  return w;
}

test("keep doing it: the streak counts sentences in a row, once per sentence, and breaks when a sentence is skipped", function () {
  var w = world();
  w.say("The boy walks."); w.until(20);
  var boy = w.find("boy");
  assert.strictEqual(w.again(boy, "test"), 1);
  assert.strictEqual(w.again(boy, "test"), 1, "the same sentence counts once");
  w.say("The boy waves."); w.until(20);
  assert.strictEqual(w.again(boy, "test"), 2);
  w.say("The boy waves."); w.until(20);
  w.say("The boy waves."); w.until(20);
  assert.strictEqual(w.again(boy, "test"), 1, "a sentence without it starts over");
  w.settings = function () { return { surprises: false }; };
  w.say("The boy waves."); w.until(20);
  assert.strictEqual(w.again(boy, "test"), 1, "no streaks with Surprises off");
});

test("keep doing it: jumping again and again goes higher each time", function () {
  var w = world();
  w.say("The boy walks."); w.until(20);
  var boy = w.find("boy"), tops = [];
  for (var i = 0; i < 3; i++) {
    var top = 0;
    w.saw("The boy jumps.", 10, function () { if (boy.y < top) top = boy.y; return false; });
    tops.push(top);
  }
  assert.ok(tops[1] < tops[0] && tops[2] < tops[1], "each jump higher than the last: " + tops.join(", "));
});

test("keep doing it: the tenth jump in a row goes off the top of the stage and floats down by parachute", function () {
  var w = world();
  w.say("The boy walks."); w.until(20);
  var boy = w.find("boy");
  w.repeat("The boy jumps.", 9, 10);
  var offTop = false, chute = false;
  w.saw("The boy jumps.", 10, function () { if (boy.offTop) offTop = true; if (boy.chute) chute = true; return false; });
  assert.ok(offTop, "went off the top");
  assert.ok(chute, "came down by parachute");
  assert.ok(!boy.chute && !boy.offTop, "parachute put away on landing");
  assert.strictEqual(boy.y, 0);
  assert.ok(w.sounds.indexOf("boing") >= 0 && w.sounds.indexOf("thud") >= 0);
});

test("keep doing it: the tenth grow is a giant whose stomp shakes the ground and bounces everyone, then it shrinks back", function () {
  var w = world();
  w.say("The boy walks."); w.say("The dog walks."); w.until(30);
  var boy = w.find("boy"), dog = w.find("dog");
  w.repeat("The boy grows.", 9, 10);
  var dogHopped = false, shook = false;
  w.saw("The boy grows.", 10, function () { if (dog.y < -10) dogHopped = true; if (w.shakeUntil > w.time) shook = true; return false; });
  assert.ok(shook, "the ground shook");
  assert.ok(dogHopped, "the dog was bounced");
  w.until(5);
  assert.ok(Math.abs(boy.scale - 1) < 0.01, "back to its own size, got " + boy.scale);
});

test("keep doing it: the tenth shrink is crumb-sized; an ant carries it to the edge, it pops back to size and says thank you", function () {
  var w = world();
  w.say("The girl walks."); w.until(20);
  var girl = w.find("girl");
  w.repeat("The girl shrinks.", 9, 10);
  var carried = false, ant;
  w.saw("The girl shrinks.", 20, function () { ant = ant || w.find("ant"); if (girl.heldBy) carried = true; return false; });
  assert.ok(ant, "an ant came");
  assert.ok(carried, "the ant carried her");
  assert.ok(Math.abs(girl.scale - 1) < 0.01 || girl.growTo === 1, "back to her own size");
  assert.ok(girl.x <= 40 || girl.x >= 760, "set down at the edge of the stage, x " + girl.x);
  assert.strictEqual(w.bubbleText(girl), "Thank you!");
  assert.ok(!w.find("ant"), "the ant has gone");
});

test("keep doing it: shouting again and again gets bigger letters; the tenth is a blast that blows hats off and leaves the shouter hoarse", function () {
  var w = world();
  w.say("The boy walks."); w.say("The girl in a red hat walks."); w.until(30);
  var boy = w.find("boy"), girl = w.find("girl");
  assert.ok(girl.present.hat, "the girl has a hat on");
  var sizes = [];
  for (var i = 0; i < 3; i++) { w.say("The boy shouts hello."); w.update(1 / 60); sizes.push(w.bubbleFor(boy).size); w.until(20); }
  assert.ok(typeof sizes[0] === "number" && sizes[1] > sizes[0] && sizes[2] > sizes[1], "bigger each time: " + sizes.join(", "));
  w.repeat("The boy shouts hello.", 6, 20);
  w.say("The boy shouts hello."); w.until(20);
  assert.ok(!girl.present.hat, "the girl's hat was blown off");
  assert.ok(w.find("hat"), "the hat is on the stage");
  assert.ok(w.sounds.indexOf("blast") >= 0);
  assert.ok(boy.hoarse, "the boy is hoarse");
  w.say("The boy says hi."); w.update(1 / 60);
  assert.strictEqual(w.bubbleFor(boy).size, "small", "the next line comes out as a whisper");
  w.until(20);
  assert.ok(!boy.hoarse);
});

test("keep doing it: spinning again and again gets faster; the tenth drills into the ground, then it climbs out", function () {
  var w = world();
  w.say("The boy walks."); w.until(20);
  var boy = w.find("boy"), dist = [];
  for (var i = 0; i < 2; i++) {
    var x0 = boy.x, moved = 0;
    w.say("The boy spins.");
    for (var f = 0; f < 30; f++) w.update(1 / 60);
    moved = Math.abs(boy.x - x0); dist.push(moved); w.until(20);
  }
  assert.ok(dist[1] > dist[0], "faster the second time: " + dist.join(", "));
  w.repeat("The boy spins.", 7, 20);
  var sunk = 0, climbed = false;
  w.saw("The boy spins.", 10, function () { if (boy.sunk > sunk) sunk = boy.sunk; if (boy.pose === "climb") climbed = true; return false; });
  assert.ok(sunk >= 0.45, "drilled in to the waist, got " + sunk);
  assert.ok(climbed, "climbed out");
  assert.strictEqual(boy.sunk, 0);
  assert.strictEqual(boy.pose, "stand");
});

test("keep doing it: running again and again goes back and forth and wears a rut; the tenth trips and rolls", function () {
  var w = world();
  w.say("The dog walks."); w.until(20);
  var dog = w.find("dog"), facings = [];
  for (var i = 0; i < 4; i++) { w.say("The dog runs."); w.update(1 / 60); facings.push(dog.facing); w.until(20); }
  assert.ok(facings.indexOf(1) >= 0 && facings.indexOf(-1) >= 0, "turned round at the edge: " + facings.join(", "));
  assert.ok(w.ruts.some(function (rut) { return rut.depth >= 2; }), "a rut is wearing in: " + JSON.stringify(w.ruts));
  w.repeat("The dog runs.", 5, 20);
  var rolled = false;
  w.saw("The dog runs.", 10, function () { if (dog.pose === "roll") rolled = true; return false; });
  assert.ok(rolled, "tripped and rolled");
  assert.strictEqual(w.bubbleText(dog), "Whoa!");
});

test("keep doing it: hugging the same friend ten times, the two of them float up on hearts and drift down", function () {
  var w = world();
  w.say("The boy walks."); w.say("The girl walks."); w.until(30);
  var boy = w.find("boy"), girl = w.find("girl");
  w.repeat("The boy hugs the girl.", 9, 20);
  var floated = false, hearts = false;
  w.saw("The boy hugs the girl.", 10, function () {
    if (boy.y < -50 && girl.y < -50) floated = true;
    if (w.particles.some(function (p) { return p.kind === "heart"; })) hearts = true;
    return false;
  });
  assert.ok(floated, "both floated up");
  assert.ok(hearts);
  assert.strictEqual(boy.y, 0); assert.strictEqual(girl.y, 0);
  assert.strictEqual(boy.pose, "stand"); assert.strictEqual(girl.pose, "stand");
});

test("keep doing it: throwing the same ball ten times, it sails off the top and comes back with a satellite dish", function () {
  var w = world();
  w.say("The boy walks."); w.say("The ball is red."); w.until(30);
  var boy = w.find("boy"), ball = w.find("ball");
  w.repeat("The boy throws the ball.", 9, 20);
  var offTop = false;
  w.saw("The boy throws the ball.", 10, function () { if (ball.offTop) offTop = true; return false; });
  assert.ok(offTop, "the ball went off the top");
  assert.ok(ball.dish, "it came back with a dish");
  assert.strictEqual(ball.y, 0);
  assert.strictEqual(boy.face, "surprised");
});

test("keep doing it: sleeping again shows a longer snore in a thought bubble; the tenth floats off in its dream until a pop drops it", function () {
  var w = world();
  w.say("The cat walks."); w.until(20);
  var cat = w.find("cat");
  w.say("The cat sleeps."); w.until(20);
  w.say("The cat sleeps."); w.update(1 / 60);
  assert.strictEqual(w.bubbleText(cat), "zz"); assert.strictEqual(w.bubbleFor(cat).size, "thought");
  w.until(20);
  w.say("The cat sleeps."); w.update(1 / 60);
  assert.strictEqual(w.bubbleText(cat), "zzz");
  w.until(20);
  w.repeat("The cat sleeps.", 6, 20);
  var floated = false;
  w.saw("The cat sleeps.", 15, function () { if (cat.y < -50) floated = true; return false; });
  assert.ok(floated, "floated up in its dream");
  assert.ok(w.sounds.indexOf("pop") >= 0, "the dream popped");
  assert.strictEqual(cat.y, 0);
  assert.strictEqual(w.bubbleText(cat), "Huh?!");
  assert.strictEqual(cat.face, "surprised");
});

test("keep doing it: saying the same word again drops its letters into a pile; the tenth time the pile falls on the speaker", function () {
  var w = world();
  w.say("The boy walks."); w.until(20);
  var boy = w.find("boy");
  w.say('The boy says "hello".'); w.until(20);
  assert.ok(!w.piles[boy.id], "no pile after one hello");
  var letters = false;
  w.saw('The boy says "hello".', 20, function () { if (w.particles.some(function (p) { return p.kind === "letter"; })) letters = true; return false; });
  assert.ok(letters, "letters fell out of the bubble");
  assert.ok(w.piles[boy.id] && w.piles[boy.id].letters.length === 5, "five letters on the ground");
  w.repeat('The boy says "hello".', 7, 20);
  assert.ok(w.piles[boy.id].letters.length > 5);
  var fell = false;
  w.saw('The boy says "hello".', 20, function () { if (boy.pose === "fall") fell = true; return false; });
  assert.ok(fell, "bowled over");
  assert.ok(!w.piles[boy.id], "the pile is gone");
  assert.ok(w.sounds.indexOf("thud") >= 0);
});

test("towers (D54): a holder that is held lifts its load with it", function () {
  var w = world();
  w.say("The boy walks."); w.say("The girl walks."); w.say("The man walks."); w.until(40);
  var boy = w.find("boy"), girl = w.find("girl"), man = w.find("man");
  w.say("The girl picks up the boy."); w.until(30);
  assert.strictEqual(boy.heldBy, girl.id);
  var lowY = boy.heldY;
  w.say("The man picks up the girl."); w.until(30);
  assert.strictEqual(girl.heldBy, man.id);
  w.update(1 / 60);
  assert.ok(boy.heldY < lowY - 20, "the boy rose with the girl: " + lowY + " -> " + boy.heldY);
  assert.deepStrictEqual(w.stackOf(boy).map(function (m) { return m.kind; }), ["man", "girl", "boy"]);
});

test("towers (D54): nine things up, the stack sways, comes down in a heap of dust, and everyone gets up, brushes off and talks it over", function () {
  var w = world();
  var kinds = ["boy", "girl", "man", "woman", "dog", "cat", "cow", "pig", "horse", "bear"];
  kinds.forEach(function (kind) { w.say("The " + kind + " walks."); w.until(30); });
  for (var i = 1; i < kinds.length - 1; i++) {
    w.say("The " + kinds[i] + " picks up the " + kinds[i - 1] + "."); assert.ok(w.until(40), "pick up " + i);
    assert.strictEqual(w.find(kinds[i - 1]).heldBy, w.find(kinds[i]).id, kinds[i] + " holds " + kinds[i - 1]);
  }
  assert.strictEqual(w.stackOf(w.find("boy")).length, 9, "eight things up so far");
  var bear = w.find("bear"), boy = w.find("boy"), swayed = false;
  w.saw("The bear picks up the horse.", 12, function () { if (Math.abs(boy.sway || 0) > 5) swayed = true; return false; });
  assert.ok(swayed, "the tower swayed");
  assert.ok(!w.find("horse").heldBy && !boy.heldBy, "everyone came down");
  assert.ok(w.sounds.indexOf("thud") >= 0);
  var said = w.bubbles.map(function (bb) { return bb.text; });
  assert.ok(said.indexOf("Ouch!") >= 0 && said.indexOf("Are you okay?") >= 0, "they talk it over: " + said.join(" / "));
  kinds.forEach(function (kind) { var e = w.find(kind); assert.ok(e.alive); assert.strictEqual(e.pose, "stand", kind + " stands"); });
  assert.ok(bear.alive);
});

test("keep doing it: with Surprises off there are no pay-offs", function () {
  var w = world();
  w.settings = function () { return { surprises: false }; };
  w.say("The boy walks."); w.until(20);
  var boy = w.find("boy");
  w.repeat("The boy jumps.", 10, 10);
  assert.ok(!boy.chute && !boy.offTop);
  w.repeat("The boy grows.", 10, 10);
  assert.strictEqual(w.shakeUntil, 0);
  assert.ok(boy.scale > 3, "just kept growing to the limit");
});
