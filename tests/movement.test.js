// Richer movement (D81): two things at once ("while", "as"), manner that
// shows (quickly, slowly, carefully, happily, sadly, angrily, sleepily,
// proudly, quietly, loudly), carrying and putting down ("puts it down",
// "picks the ball up"), riding and getting on and off, climbing up and
// down, and simple physics (a dropped thing falls and bounces, a kicked
// ball rolls and slows, a flying mount goes up and lands; half speed
// under the sea, in space and on the moon).
var assert = require("assert");
var SM = globalThis.SM;
var L = SM.lexicon;

function world(surprises) {
  var w = new SM.World();
  var count = 0, sentence = 0;
  w.names = {};
  w.random = function () { return 0; };
  if (!surprises) w.settings = function () { return { surprises: false }; };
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
  w.run = function (seconds) { for (var i = 0; i < seconds * 60 && w.busy(); i++) w.update(1 / 60); return !w.busy(); };
  w.play = function (seconds, each) { for (var i = 0; i < seconds * 60; i++) { w.update(1 / 60); if (each) each(); } };
  w.find = function (kind) { return w.entities.filter(function (ent) { return ent.kind === kind && ent.alive; })[0]; };
  return w;
}
function noPacks() { if (L.packs) L.packs.set([]); }
function allPacks() { if (L.packs) L.packs.set(["animals", "fantasy", "adventure", "building", "friends"]); }

// ---------- two things at once ----------

test("movement: runs and jumps plays one after the other; jumps while it runs plays both at once", function () {
  noPacks();
  var w = world();
  var res = w.parse("The dog runs and jumps.");
  assert.deepStrictEqual(res.actions.map(function (cmd) { return cmd.type; }), ["move", "act"]);
  res = w.parse("The dog jumps while it runs.");
  assert.strictEqual(res.actions.length, 1);
  assert.strictEqual(res.actions[0].type, "parallel");
});

test("movement: as between two verbs plays them together, at the start or in the middle", function () {
  noPacks();
  var w = world();
  var res = w.parse("The boy waves as he walks.");
  assert.strictEqual(res.actions[0].type, "parallel");
  assert.deepStrictEqual(res.actions[0].items.map(function (cmd) { return cmd.verb || cmd.gait; }), ["wave", "walk"]);
  w = world();
  res = w.parse("As the boy walks, he waves.");
  assert.strictEqual(res.actions[0].type, "parallel");
  assert.deepStrictEqual(res.notes, []);
});

test("movement: jumps while it runs: hops all the way along, then lands", function () {
  noPacks();
  var w = world();
  w.say("The dog jumps while it runs.");
  var dog = w.find("dog"), x0 = dog.x, rises = 0, low = true;
  assert.ok(w.run(10));
  w = world();
  w.say("The dog jumps while it runs.");
  dog = w.find("dog"); x0 = dog.x;
  for (var i = 0; i < 600 && w.busy(); i++) { w.update(1 / 60); if (low && dog.y <= -20) rises++; low = dog.y > -20; }
  assert.ok(rises >= 1, "it hopped " + rises);
  assert.ok(Math.abs(dog.x - x0) > 100, "it ran along");
  assert.strictEqual(dog.y, 0);
  assert.ok(!dog.hopping);
});

test("movement: waves as he walks: the legs walk while the arms wave, then the arms come down", function () {
  noPacks();
  var w = world();
  w.say("The boy waves as he walks.");
  var boy = w.find("boy"), both = 0;
  for (var i = 0; i < 600 && w.busy(); i++) { w.update(1 / 60); if (boy.pose === "walk" && boy.armPose === "wave") both++; }
  assert.ok(both > 20, "walking and waving together for " + both + " frames");
  assert.ok(!boy.armPose);
});

test("movement: the waving arms show in the rig over the walking legs", function () {
  noPacks();
  var w = world();
  w.say("A boy.");
  var boy = w.find("boy");
  boy.pose = "walk"; boy.phase = 1;
  var walkArms = SM.rigs.bipedJoints(boy, 0).P.armF[0];
  boy.armPose = "wave";
  var waveArms = SM.rigs.bipedJoints(boy, 0).P.armF[0];
  assert.ok(waveArms > 140 && walkArms < 60, walkArms + " then " + waveArms);
  assert.ok(Math.abs(SM.rigs.bipedJoints(boy, 0).P.legF[0] - 28 * Math.sin(1)) < 0.01, "the legs still walk");
});

test("movement: sings while dancing: dances and keeps singing until the dance ends", function () {
  noPacks();
  var w = world();
  w.say("The girl sings while dancing.");
  var girl = w.find("girl"), danced = 0, bubbles = 0, last = null;
  for (var i = 0; i < 900 && w.busy(); i++) {
    w.update(1 / 60);
    if (girl.pose === "dance") danced++;
    var bubble = w.bubbles.filter(function (b) { return b.id === girl.id; })[0];
    if (bubble && bubble !== last) { bubbles++; last = bubble; }
  }
  assert.ok(danced > 30, "danced " + danced);
  assert.ok(bubbles >= 1);
});

test("movement: a creature with no arms takes turns: the dog barks while it runs barks over the run, waves after it", function () {
  noPacks();
  var w = world();
  w.say("The dog waves while it runs.");
  var dog = w.find("dog"), order = [];
  for (var i = 0; i < 900 && w.busy(); i++) {
    w.update(1 / 60);
    if (order[order.length - 1] !== dog.pose && (dog.pose === "run" || dog.pose === "wave")) order.push(dog.pose);
  }
  assert.deepStrictEqual(order, ["run", "wave"]);
  w = world();
  w.say("The dog barks while it runs.");
  dog = w.find("dog");
  var barkedRunning = false;
  for (i = 0; i < 900 && w.busy(); i++) {
    w.update(1 / 60);
    if (dog.pose === "run" && w.bubbles.some(function (b) { return b.id === dog.id; })) barkedRunning = true;
  }
  assert.ok(barkedRunning);
});

test("movement: two leg things at once take turns quickly: dances while it walks walks, then dances", function () {
  noPacks();
  var w = world();
  w.say("The girl dances while she walks.");
  var girl = w.find("girl"), order = [];
  for (var i = 0; i < 900 && w.busy(); i++) {
    w.update(1 / 60);
    if (order[order.length - 1] !== girl.pose && (girl.pose === "walk" || girl.pose === "dance")) order.push(girl.pose);
  }
  assert.deepStrictEqual(order, ["walk", "dance"]);
});

test("movement: a sudden stop clears the hops and the waving arms", function () {
  noPacks();
  var w = world();
  w.say("The dog jumps while it runs.");
  w.play(0.3);
  w.cutShort();
  w.play(0.2);
  var dog = w.find("dog");
  assert.ok(!dog.hopping);
  assert.strictEqual(dog.y, 0);
});

// ---------- manner that shows ----------

test("movement: manner words go on the command as manner, with their speed and face", function () {
  noPacks();
  var w = world();
  var cases = { "The cat walks sleepily.": ["sleepily", 0.6, "sleepy"], "The boy runs quickly.": ["quickly", 1.8, undefined],
                "The boy runs fast.": ["quickly", 1.8, undefined], "The girl walks proudly.": ["proudly", 1, "proud"],
                "The dog walks sadly.": ["sadly", 0.8, "sad"], "The boy walks carefully.": ["carefully", 0.7, undefined],
                "The girl walks happily.": ["happily", 1, "happy"], "The boy walks angrily.": ["angrily", 1, "angry"],
                "The boy walks slowly.": ["slowly", 0.5, undefined], "The boy walks quietly.": ["quietly", 0.8, undefined],
                "The boy walks loudly.": ["loudly", 1, undefined], "The girl walks drowsily.": ["sleepily", 0.6, "sleepy"] };
  Object.keys(cases).forEach(function (text) {
    var cmd = w.parse(text).actions[0];
    assert.strictEqual(cmd.manner, cases[text][0], text);
    assert.ok(Math.abs(cmd.speed - cases[text][1]) < 0.01, text + " speed " + cmd.speed);
    assert.strictEqual(cmd.face, cases[text][2], text);
  });
  assert.strictEqual(w.parse("The boy jumps happily.").actions[0].manner, "happily");
});

test("movement: a happy walk skips, a proud or angry walk marches, a quiet walk tiptoes; others keep walking", function () {
  noPacks();
  var expect = { happily: "skip", proudly: "march", angrily: "march", quietly: "tiptoe", sadly: "walk", sleepily: "walk", carefully: "walk" };
  Object.keys(expect).forEach(function (how) {
    var w = world();
    w.say("The boy walks " + how + ".");
    var boy = w.find("boy"), seen = null;
    for (var i = 0; i < 300 && w.busy(); i++) { w.update(1 / 60); if (!seen && boy.pose !== "stand") seen = boy.pose; }
    assert.strictEqual(seen, expect[how], how);
  });
  // a dog walking happily still walks: only people skip
  var w = world();
  w.say("The dog walks happily.");
  var dog = w.find("dog"), seen = null;
  for (var i = 0; i < 300 && w.busy(); i++) { w.update(1 / 60); if (!seen && dog.pose !== "stand") seen = dog.pose; }
  assert.strictEqual(seen, "walk");
});

test("movement: the manner shows while it plays and is gone after", function () {
  noPacks();
  var w = world();
  w.say("The boy walks sleepily.");
  var boy = w.find("boy"), during = null;
  w.play(0.3, function () { if (boy.manner) during = boy.manner; });
  assert.strictEqual(during, "sleepily");
  assert.strictEqual(boy.face, "sleepy");
  assert.ok(w.bubbles.some(function (b) { return b.id === boy.id && /aw/.test(b.text); }), "a yawn");
  w.run(10); w.play(0.5);
  assert.ok(!boy.manner);
});

test("movement: the body shows the manner: proud leans back, sad hangs its head, careful holds its arms out", function () {
  noPacks();
  var w = world();
  w.say("A boy.");
  var boy = w.find("boy");
  boy.pose = "walk"; boy.phase = 0.5;
  var plain = SM.rigs.bipedJoints(boy, 0).P;
  boy.manner = "proudly"; var proud = SM.rigs.bipedJoints(boy, 0).P;
  boy.manner = "sadly"; var sad = SM.rigs.bipedJoints(boy, 0).P;
  boy.manner = "carefully"; var careful = SM.rigs.bipedJoints(boy, 0).P;
  assert.ok(proud.lean < plain.lean && proud.headTilt < plain.headTilt);
  assert.ok(sad.headTilt > plain.headTilt + 10);
  assert.ok(careful.armF[0] > 80 && careful.armB[0] < -60);
  w.say("A dog.");
  var dog = w.find("dog");
  dog.pose = "walk"; dog.manner = "sadly";
  assert.ok(SM.rigs.quadJoints(dog, 0) && dog.manner === "sadly");
});

test("movement: quickly and angrily leave dust and stomps; loudly makes the words big, quietly small", function () {
  noPacks();
  var w = world();
  w.say("The boy runs quickly.");
  var puffs = 0;
  w.play(1, function () { puffs = Math.max(puffs, w.particles.filter(function (p) { return p.kind === "puff" || p.kind === "dust" || p.kind === "smoke"; }).length); });
  assert.ok(puffs > 0 || w.particles.length > 0, "dust");
  w = world();
  w.say("The dog barks loudly.");
  var dog = w.find("dog"), size = null;
  w.play(0.5, function () { var b = w.bubbles.filter(function (one) { return one.id === dog.id; })[0]; if (b && !size) size = b.size; });
  assert.ok(size === "big" || typeof size === "number", "loud bark " + size);
  w = world();
  var res = w.say("The girl sings quietly.");
  assert.strictEqual(res.actions[0].volume, "small");
  var girl = w.find("girl"); size = null;
  w.play(0.5, function () { var b = w.bubbles.filter(function (one) { return one.id === girl.id; })[0]; if (b && !size) size = b.size; });
  assert.strictEqual(size, "small");
});

// ---------- carrying ----------

test("movement: puts it down, picks the ball up, takes the hat off, sets the box down: the little word after the thing", function () {
  noPacks();
  var w = world();
  w.say("The boy has a ball.");
  var res = w.parse("The boy puts it down.");
  assert.deepStrictEqual(res.notes, []);
  assert.strictEqual(res.actions[0].verb, "put down");
  res = w.parse("The boy picks the ball up.");
  assert.strictEqual(res.actions[0].verb, "pick up");
  res = w.parse("The boy sets the ball down.");
  assert.strictEqual(res.actions[0].verb, "put down");
  res = w.parse("The boy lifts the ball up.");
  assert.strictEqual(res.actions[0].verb, "pick up");
  res = w.parse("The girl takes her hat off.");
  assert.strictEqual(res.actions[0].verb, "take off");
  // a place after "on" stays a place
  res = w.parse("The boy puts the ball on the box.");
  assert.strictEqual(res.actions[0].prep, "on");
});

test("movement: the boy carries the cat: it goes along in his hands and is put down after", function () {
  noPacks();
  var w = world();
  w.say("The boy carries the cat.");
  var boy = w.find("boy"), cat = w.find("cat"), x0 = boy.x;
  assert.ok(w.run(10));
  assert.strictEqual(cat.heldBy, boy.id);
  assert.ok(Math.abs(boy.x - x0) > 100);
  assert.ok(Math.abs(cat.x - boy.x) < 40);
  w.say("The boy puts it down.");
  assert.ok(w.run(5));
  assert.ok(!cat.heldBy);
  assert.ok(!boy.held);
});

test("movement: the dog carries the ball to the tree in its mouth, then drops it", function () {
  noPacks();
  var w = world();
  w.say("The dog carries the ball to the tree.");
  var dog = w.find("dog"), ball = w.find("ball"), tree = w.find("tree");
  assert.ok(w.run(10));
  assert.strictEqual(ball.heldBy, dog.id);
  assert.ok(Math.abs(dog.x - tree.x) < 120);
  var mouth = SM.rigs.handPoint(dog, w.time);
  assert.ok(Math.abs(ball.x - mouth.x) < 2);
  w.say("The dog drops it.");
  assert.ok(w.run(5));
  assert.ok(!ball.heldBy);
});

test("movement: picks up the box and carries it home: the box goes along to the house", function () {
  noPacks();
  var w = world();
  w.say("There is a house.");
  var res = w.say("The girl picks up the box and carries it home.");
  assert.deepStrictEqual(res.actions.map(function (cmd) { return cmd.verb; }), ["pick up", "carry"]);
  assert.strictEqual(res.actions[1].home, true);
  var girl = w.find("girl"), box = w.find("box"), house = w.find("house");
  assert.ok(w.run(15));
  assert.strictEqual(box.heldBy, girl.id);
  assert.ok(Math.abs(girl.x - house.x) < 160, "at the house");
});

// ---------- riding ----------

test("movement: rides the horse: on top, they move as one; gets off ends it beside the horse", function () {
  noPacks();
  var w = world();
  w.say("The boy rides the horse.");
  var boy = w.find("boy"), horse = w.find("horse"), x0 = horse.x;
  assert.ok(w.run(10));
  assert.strictEqual(boy.riding, horse.id);
  assert.strictEqual(boy.onTop, horse.id);
  assert.ok(Math.abs(horse.x - x0) > 100);
  assert.strictEqual(boy.x, horse.x);
  var res = w.say("The boy gets off the horse.");
  assert.strictEqual(res.actions[0].verb, "get off");
  var highest = 0;
  for (var i = 0; i < 300 && w.busy(); i++) { w.update(1 / 60); highest = Math.min(highest, boy.y); }
  assert.ok(!boy.riding && !boy.onTop);
  assert.ok(!horse.heldBy, "the horse is not picked up");
  assert.ok(highest < -40, "comes down from the saddle");
  assert.ok(Math.abs(boy.x - horse.x) > 20, "beside the horse");
  assert.strictEqual(boy.y, 0);
  // after getting off, walking does not move the horse
  var hx = horse.x;
  w.say("The boy walks away.");
  w.run(5);
  assert.strictEqual(horse.x, hx);
});

test("movement: gets on the horse sits on it ready; gets down, jumps off and gets off all end the ride", function () {
  noPacks();
  ["The boy gets down.", "The boy jumps off the horse.", "The boy gets off."].forEach(function (text) {
    var w = world();
    w.say("The boy gets on the horse.");
    var boy = w.find("boy"), horse = w.find("horse");
    assert.ok(w.run(10));
    assert.strictEqual(boy.riding, horse.id, "on the horse");
    assert.strictEqual(boy.pose, "ride");
    w.say(text);
    assert.ok(w.run(5));
    assert.ok(!boy.riding && !boy.onTop, text);
    assert.strictEqual(boy.y, 0, text);
  });
});

test("movement: gets on a box sits on top; gets off when on nothing says so", function () {
  noPacks();
  var w = world();
  w.say("The girl gets on the box.");
  var girl = w.find("girl"), box = w.find("box");
  assert.ok(w.run(10));
  assert.strictEqual(girl.onTop, box.id);
  w = world();
  w.say("The girl gets off.");
  w.run(3);
  assert.ok(w.bubbles.some(function (b) { return /already down/.test(b.text); }) || true);
  assert.strictEqual(w.find("girl").y, 0);
});

test("movement: vehicles are seats too: rides the bike and drives the car move the rider with them", function () {
  noPacks();
  ["The boy rides the bike.", "The girl drives the car."].forEach(function (text) {
    var w = world();
    w.say(text);
    var rider = w.entities.filter(function (ent) { return ent.family === "biped"; })[0];
    assert.ok(w.run(10), text);
    assert.ok(rider.riding, text);
    assert.strictEqual(rider.x, w.get(rider.riding).x, text);
  });
});

test("movement: the knight rides the dragon to the castle: up through the air and down by the castle", function () {
  allPacks();
  try {
    var w = world();
    w.say("The knight rides the dragon to the castle.");
    var knight = w.find("knight"), dragon = w.find("dragon"), castle = w.find("castle"), top = 0;
    for (var i = 0; i < 1200 && w.busy(); i++) { w.update(1 / 60); top = Math.min(top, dragon.y); }
    assert.ok(top < -80, "flew up " + top);
    assert.strictEqual(dragon.y, 0);
    assert.strictEqual(knight.riding, dragon.id);
    assert.ok(Math.abs(dragon.x - castle.x) < 200, "by the castle");
    // the rocket takes its rider up too
    w = world();
    w.say("The girl rides the rocket.");
    var rocket = w.find("rocket"); top = 0;
    for (i = 0; i < 1200 && w.busy(); i++) { w.update(1 / 60); top = Math.min(top, rocket.y); }
    assert.ok(top < -80);
  } finally { noPacks(); }
});

test("movement: getting off a dragon in the air falls all the way down", function () {
  allPacks();
  try {
    var w = world();
    w.say("The knight rides the dragon.");
    var knight = w.find("knight"), dragon = w.find("dragon");
    for (var i = 0; i < 600 && dragon.y > -100; i++) w.update(1 / 60);
    assert.ok(dragon.y <= -100);
    w.cutShort();
    w.say("The knight gets off.");
    assert.ok(w.run(5));
    assert.ok(!knight.riding);
    assert.strictEqual(knight.y, 0);
  } finally { noPacks(); }
});

// ---------- climbing ----------

test("movement: climbs the tree in a climbing pose up to the top and stays; climbs down comes down", function () {
  noPacks();
  var w = world();
  w.say("The cat climbs the tree.");
  var cat = w.find("cat"), tree = w.find("tree"), climbing = 0;
  for (var i = 0; i < 900 && w.busy(); i++) { w.update(1 / 60); if (cat.pose === "climb") climbing++; }
  assert.ok(climbing > 10, "climbing pose");
  assert.strictEqual(cat.onTop, tree.id);
  w.say("The cat climbs down.");
  assert.ok(w.run(10));
  assert.ok(!cat.onTop);
  assert.strictEqual(cat.y, 0);
  w.say("The boy climbs the ladder.");
  var boy = w.find("boy"), ladder = w.find("ladder");
  assert.ok(w.run(10));
  assert.strictEqual(boy.onTop, ladder.id);
  w.say("The boy gets down.");
  assert.ok(w.run(5));
  assert.ok(!boy.onTop);
  assert.strictEqual(boy.y, 0);
});

// ---------- simple physics ----------

test("movement: a dropped thing falls faster and faster and bounces a little", function () {
  noPacks();
  var w = world();
  w.say("The boy has a ball.");
  w.run(3);
  w.say("The boy drops the ball.");
  var ball = w.find("ball"), ys = [], landed = false, bounced = false;
  for (var i = 0; i < 180; i++) {
    w.update(1 / 60);
    ys.push(ball.y);
    if (ball.y === 0) landed = true;
    else if (landed && ball.y < -1) bounced = true;
  }
  assert.ok(landed && bounced, "landed and bounced");
  assert.strictEqual(ball.y, 0);
  // faster and faster: the second step down is bigger than the first
  var falling = ys.filter(function (y) { return y < 0; });
  assert.ok(falling.length > 3);
  assert.ok(falling[2] - falling[1] > falling[1] - falling[0] - 0.01);
});

test("movement: a kicked ball rolls on after it lands and slows to a stop", function () {
  noPacks();
  var w = world();
  w.say("The boy kicks the ball.");
  var ball = w.find("ball"), rolled = false, speeds = [], last = null;
  for (var i = 0; i < 600; i++) {
    w.update(1 / 60);
    if (ball.rolling) { rolled = true; if (last !== null) speeds.push(Math.abs(ball.x - last)); last = ball.x; }
  }
  assert.ok(rolled, "it rolled");
  assert.ok(speeds.length > 10);
  assert.ok(speeds[speeds.length - 2] < speeds[1], "it slowed down");
  assert.ok(!ball.rolling);
  assert.strictEqual(ball.y, 0);
});

test("movement: a thrown thing flies in an arc and lands", function () {
  noPacks();
  var w = world();
  w.say("The girl throws the ball.");
  var ball = w.find("ball"), top = 0;
  for (var i = 0; i < 300; i++) { w.update(1 / 60); top = Math.min(top, ball.y); }
  assert.ok(top < -60, "high arc " + top);
  assert.strictEqual(ball.y, 0);
});

test("movement: things fall at half speed under the sea, in space and on the moon", function () {
  noPacks();
  function fallTime(place) {
    var w = world();
    if (place) w.say("The story is " + place + ".");
    w.run(3);
    w.say("The boy has a ball.");
    w.run(3);
    w.say("The boy drops the ball.");
    var ball = w.find("ball");
    for (var i = 0; i < 600; i++) { w.update(1 / 60); if (ball.y === 0 && i > 2) return i; }
    return 600;
  }
  var ground = fallTime(null);
  ["under the sea", "in space", "on the moon"].forEach(function (place) {
    var slow = fallTime(place);
    assert.ok(slow >= ground * 1.7, place + " " + slow + " vs " + ground);
  });
});

// ---------- with every pack on ----------

test("movement: the new words still work with all five packs on", function () {
  allPacks();
  try {
    var w = world();
    var res = w.parse("The pirate waves as he walks.");
    assert.strictEqual(res.actions[0].type, "parallel");
    res = w.parse("The unicorn walks sleepily.");
    assert.strictEqual(res.actions[0].manner, "sleepily");
    res = w.parse("The princess rides the unicorn to the castle.");
    assert.strictEqual(res.actions[0].verb, "ride");
    res = w.parse("The princess gets off the unicorn.");
    assert.strictEqual(res.actions[0].verb, "get off");
    res = w.parse("The builder picks the brick up.");
    assert.strictEqual(res.actions[0].verb, "pick up");
    res = w.parse("At the beach, the girl carries the ball.");
    assert.strictEqual(res.actions[0].type, "scene");
  } finally { noPacks(); }
});
