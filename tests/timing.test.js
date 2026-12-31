// Time, order and repetition (D74): counted repeats ("three times", "twice",
// "again and again"), how long ("for five seconds", "for a while"), waits
// ("waits", "a moment later"), order words ("first ... then ... finally"),
// "meanwhile", "suddenly", "after" and "before" between clauses, "until",
// "keeps jumping" and "stops jumping".
var assert = require("assert");
var SM = globalThis.SM;

function world() {
  var w = new SM.World();
  var count = 0, sentence = 0;
  w.names = {};
  w.random = function () { return 0; };
  w.parse = function (text) {
    return SM.parser.parse(text, {
      entities: w.alive(), provisional: {}, names: w.names,
      nextId: function (kind) { return kind + "_" + (++count); }
    }, {});
  };
  w.say = function (text) {
    var res = w.parse(text);
    (res.names || []).forEach(function (nm) { w.names[nm.name] = nm.id; });
    res.spawns.forEach(function (cmd) { w.apply(cmd); });
    w.enqueue([{ type: "mark", sentence: ++sentence }].concat(res.actions));
    return res;
  };
  // play while the story is busy (at most `seconds`); true if it finished
  w.run = function (seconds) { for (var i = 0; i < seconds * 60 && w.busy(); i++) w.update(1 / 60); return !w.busy(); };
  // play exactly `seconds`, busy or not, calling `each` every frame
  w.play = function (seconds, each) { for (var i = 0; i < seconds * 60; i++) { w.update(1 / 60); if (each) each(); } };
  w.find = function (kind) { return w.entities.filter(function (ent) { return ent.kind === kind && ent.alive; })[0]; };
  return w;
}

// how many separate jumps happen while it plays: each time it rises past 20 above the ground
function jumpCounter(e) {
  var low = e.y > -20, jumps = 0;
  return { tick: function () { if (low && e.y <= -20) jumps++; low = e.y > -20; }, count: function () { return jumps; } };
}

function verbsOf(actions, id) {
  return actions.filter(function (cmd) { return cmd.id === id; }).map(function (cmd) { return cmd.verb || cmd.gait; });
}

test("timing: three times plays the action three times, twice two, again and again three", function () {
  var w = world();
  var res = w.parse("The boy jumps three times.");
  assert.deepStrictEqual(res.actions.map(function (cmd) { return cmd.verb; }), ["jump", "jump", "jump"]);
  res = w.parse("The boy jumps twice.");
  assert.strictEqual(res.actions.length, 2);
  res = w.parse("The boy jumps again and again.");
  assert.strictEqual(res.actions.length, 3);
  res = w.parse("The boy jumps five times.");
  assert.strictEqual(res.actions.length, 5);
  res = w.parse("The boy jumps once.");
  assert.strictEqual(res.actions.length, 1);
});

test("timing: once more plays it one more time, the same as again", function () {
  var w = world();
  assert.strictEqual(w.parse("The dog jumps once more.").actions.length, w.parse("The dog jumps again.").actions.length);
});

test("timing: each count belongs to its own clause", function () {
  var w = world();
  w.say("The boy walks."); w.say("The girl walks."); w.run(20);
  var boy = w.find("boy"), girl = w.find("girl");
  var res = w.parse("The boy jumps twice and the girl jumps three times.");
  assert.strictEqual(verbsOf(res.actions, boy.id).length, 2);
  assert.strictEqual(verbsOf(res.actions, girl.id).length, 3);
});

test("timing: the counted jumps really play on the stage, one after another", function () {
  var w = world();
  w.say("The boy walks."); w.run(20);
  var boy = w.find("boy"), jumps = jumpCounter(boy);
  w.say("The boy jumps three times.");
  for (var i = 0; i < 20 * 60 && w.busy(); i++) { w.update(1 / 60); jumps.tick(); }
  assert.ok(!w.busy(), "finished");
  assert.ok(jumps.count() >= 3, "jumped three times, saw " + jumps.count());
});

test("timing: sleeps for five seconds stays asleep, then wakes and stands", function () {
  var w = world();
  w.say("The boy walks."); w.run(20);
  var boy = w.find("boy");
  var res = w.say("The boy sleeps for five seconds.");
  assert.strictEqual(res.actions[0].type, "for");
  assert.strictEqual(res.actions[0].seconds, 5);
  w.play(3);
  assert.strictEqual(boy.pose, "sleep", "still asleep at 3 seconds");
  assert.ok(w.busy(), "the story waits for the sleep");
  w.play(3);
  assert.strictEqual(boy.pose, "stand", "awake after 6 seconds");
  assert.ok(!w.busy());
});

test("timing: for a while is four seconds and for a long time is eight", function () {
  var w = world();
  assert.strictEqual(w.parse("The cat sleeps for a while.").actions[0].seconds, 4);
  assert.strictEqual(w.parse("The cat sleeps for a long time.").actions[0].seconds, 8);
});

test("timing: jumps for three seconds keeps jumping until the time is up, then stops", function () {
  var w = world();
  w.say("The boy walks."); w.run(20);
  var boy = w.find("boy"), jumps = jumpCounter(boy);
  w.say("The boy jumps for three seconds.");
  w.play(2.5, jumps.tick);
  assert.ok(w.busy(), "still jumping at 2.5 seconds");
  w.play(1.5, jumps.tick);
  assert.ok(!w.busy(), "done after 4 seconds");
  assert.ok(jumps.count() >= 2, "jumped more than once: " + jumps.count());
  assert.notStrictEqual(boy.pose, "jump");
  assert.strictEqual(boy.y, 0, "back on the ground");
});

test("timing: waits holds the story before the next action", function () {
  var w = world();
  w.say("The boy walks."); w.say("The dog walks."); w.run(20);
  var boy = w.find("boy"), dog = w.find("dog"), jumps = jumpCounter(dog);
  var res = w.say("The boy waits for two seconds.");
  assert.deepStrictEqual(res.actions, [{ type: "wait", id: boy.id, seconds: 2 }]);
  w.say("The dog jumps.");
  w.play(1.5, jumps.tick);
  assert.strictEqual(jumps.count(), 0, "the dog has not jumped yet at 1.5 seconds");
  w.play(2, jumps.tick);
  assert.strictEqual(jumps.count(), 1, "the dog jumps after the wait");
  assert.strictEqual(w.parse("The boy waits.").actions[0].seconds, 2, "a plain wait is two seconds");
});

test("timing: a moment later and after a while put a wait first", function () {
  var w = world();
  var res = w.parse("A moment later the cat runs.");
  assert.deepStrictEqual(res.actions[0], { type: "wait", seconds: 1 });
  assert.strictEqual(res.actions[1].gait, "run");
  res = w.parse("The boy runs after a while.");
  assert.deepStrictEqual(res.actions[0], { type: "wait", seconds: 4 });
  res = w.parse("The boy jumps and a moment later the girl jumps.");
  assert.deepStrictEqual(res.actions.map(function (cmd) { return cmd.type; }), ["act", "wait", "act"]);
});

test("timing: first, then, finally play in that order", function () {
  var w = world();
  var res = w.parse("First the boy jumps, then the dog runs, finally the cat sleeps.");
  assert.deepStrictEqual(res.actions.map(function (cmd) { return cmd.verb || cmd.gait; }), ["jump", "run", "sleep"]);
  res = w.parse("The boy jumps, next the girl jumps.");
  assert.strictEqual(res.actions.length, 2);
  assert.notStrictEqual(res.actions[0].id, res.actions[1].id);
});

test("timing: meanwhile and at the same time start without waiting", function () {
  var w = world();
  var res = w.parse("The boy jumps and meanwhile the girl runs.");
  assert.strictEqual(res.actions.length, 1);
  assert.strictEqual(res.actions[0].type, "parallel");
  assert.ok(w.parse("Meanwhile the cat runs.").actions[0].meanwhile);
  assert.ok(w.parse("The boy jumps at the same time.").actions[0].meanwhile);
  // on the stage: the cat starts running while the dog is still asleep
  w.say("The dog walks."); w.say("The cat walks."); w.run(20);
  var dog = w.find("dog"), cat = w.find("cat"), startX = cat.x;
  w.say("The dog sleeps for five seconds.");
  w.say("Meanwhile the cat runs.");
  w.play(2);
  assert.strictEqual(dog.pose, "sleep", "the dog still sleeps");
  assert.notStrictEqual(cat.x, startX, "the cat is already running");
});

test("timing: suddenly cuts a long walk short", function () {
  function walkTo(sudden) {
    var w = world();
    w.say("The dog walks to the tree."); w.run(30);
    var dog = w.find("dog"), tree = w.find("tree");
    dog.x = tree.x - 600; dog.pose = "stand";
    w.say(sudden ? "The dog walks to the tree and suddenly the cat jumps." : "The dog walks to the tree and the cat jumps.");
    w.run(30);
    return Math.abs(tree.x - dog.x);
  }
  var res = world().parse("The dog walks to the tree and suddenly the cat jumps.");
  assert.ok(res.actions[1].sudden, "the cat's jump is sudden");
  assert.ok(world().parse("Suddenly the dog barks.").actions[0].sudden);
  var full = walkTo(false), cut = walkTo(true);
  assert.ok(cut > full + 100, "the dog stopped well short of the tree: " + cut + " against " + full);
});

test("timing: after and before change the order of the clauses", function () {
  var w = world();
  var res = w.parse("The cat runs after the dog jumps.");
  assert.strictEqual(res.actions[0].verb, "jump", "the dog jumps first");
  assert.strictEqual(res.actions[1].gait, "run");
  res = w.parse("Before the sun sets the boy goes home.");
  assert.strictEqual(res.actions[0].type, "move", "the boy goes first");
  assert.ok(res.actions[0].to.home);
  assert.strictEqual(res.actions[1].time, "sunset");
  res = w.parse("The boy jumps five times after the dog sleeps for three seconds.");
  assert.strictEqual(res.actions[0].type, "for", "a duration on one side");
  assert.strictEqual(res.actions.length, 6, "and a count on the other");
});

test("timing: until loops in the background and stops once the trigger has played", function () {
  var w = world();
  var res = w.parse("The dog runs until the cat comes.");
  assert.strictEqual(res.actions[0].type, "until");
  assert.strictEqual(res.actions[0].cap, 20);
  assert.strictEqual(res.actions[0].trigger.verb, "walk");
  assert.strictEqual(res.actions[2].gait, "walk");
  w.say("The dog walks."); w.say("The cat walks."); w.run(20);
  w.say("The dog runs until the cat comes.");
  var ended = 0;
  for (var i = 0; i < 20 * 60; i++) { w.update(1 / 60); if (!w.loops.length && !ended) ended = w.time; }
  assert.ok(ended > 0, "the loop ended");
  assert.strictEqual(w.loops.length, 0);
  assert.ok(!w.busy());
  // leading until says the same
  res = w.parse("Until the cat comes the dog runs.");
  assert.strictEqual(res.actions[0].type, "until");
  assert.strictEqual(res.actions[0].trigger.verb, "walk");
});

test("timing: until with a trigger that never plays stops at twenty seconds", function () {
  var w = world();
  w.say("The dog walks."); w.say("The cat walks."); w.run(20);
  var cat = w.find("cat");
  w.enqueue([{ type: "until", id: w.find("dog").id, cap: 20, trigger: { id: cat.id, verb: "fly" },
               blocks: [{ type: "act", id: w.find("dog").id, verb: "jump", target: null, other: null, prep: null, speed: 1 }] }]);
  w.play(15);
  assert.strictEqual(w.loops.length, 1, "still going at 15 seconds");
  w.play(6);
  assert.strictEqual(w.loops.length, 0, "stopped by 21 seconds");
});

test("timing: keeps jumping goes on until stops jumping, and the story does not wait for it", function () {
  var w = world();
  w.say("The boy walks."); w.run(20);
  var boy = w.find("boy"), jumps = jumpCounter(boy);
  var res = w.say("The boy keeps jumping.");
  assert.strictEqual(res.actions[0].type, "until");
  assert.strictEqual(res.actions[0].trigger, null);
  w.play(4, jumps.tick);
  assert.ok(!w.busy(), "keeps jumping plays in the background");
  assert.ok(jumps.count() >= 2, "jumping over and over: " + jumps.count());
  res = w.say("The boy stops jumping.");
  assert.deepStrictEqual(res.actions[0], { type: "act", id: boy.id, verb: "stop", cancel: "jump" });
  w.play(2);
  assert.strictEqual(w.loops.length, 0, "stopped");
  var before = jumps.count();
  w.play(3, jumps.tick);
  assert.strictEqual(jumps.count(), before, "no more jumps");
});

test("timing: keeps jumping until the boy says stop ends when he says it", function () {
  var w = world();
  var res = w.parse("The dog keeps jumping until the boy says stop.");
  assert.strictEqual(res.actions[0].type, "until");
  assert.strictEqual(res.actions[0].trigger.verb, "say");
  assert.strictEqual(res.actions[2].text, "stop");
  w.say("The dog walks."); w.say("The boy walks."); w.run(20);
  w.say("The dog keeps jumping until the boy says stop.");
  w.play(10);
  assert.strictEqual(w.loops.length, 0, "the dog stopped when the boy said stop");
});

test("timing: a new order ends what it kept doing", function () {
  var w = world();
  w.say("The boy walks."); w.run(20);
  w.say("The boy keeps jumping.");
  w.play(2);
  assert.strictEqual(w.loops.length, 1);
  w.say("The boy sits.");
  w.play(2);
  assert.strictEqual(w.loops.length, 0);
});
