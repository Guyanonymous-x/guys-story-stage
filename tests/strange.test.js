// Surprises: very strange combinations (D53). Dave: "and for very strange
// combinations, see what you can come up with for what happens." Things that
// are told to act wake up and say so; a thing talked to answers; a meal far
// too big comes back up with a BURP (the sun makes it night while swallowed);
// drinking something hard goes Clunk; a tiny lifter strains and then lifts;
// sitting on a tiny creature makes it scoot; eating yourself hurts; a creature
// that cannot fly floats like a balloon; swimming in something dry ends in a flail;
// an animal or baby at the wheel beeps and zigzags; a planted creature pops
// out of the ground. None of it with Surprises off.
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
  w.saw = function (text, seconds, check) {
    w.say(text);
    var seen = false;
    for (var i = 0; i < seconds * 60 && w.busy(); i++) { w.update(1 / 60); if (check()) seen = true; }
    return seen;
  };
  w.find = function (kind) { return w.entities.filter(function (ent) { return ent.kind === kind; })[0]; };
  w.bubbleFor = function (e) { return w.bubbles.filter(function (bb) { return bb.id === e.id; })[0]; };
  w.bubbleText = function (e) { var bb = w.bubbleFor(e); return bb ? bb.text : ""; };
  return w;
}

test("strange: a rock told to jump wakes up, gets a face and says Whee!", function () {
  var w = world();
  w.say("The rock is here.");
  var rock = w.find("rock");
  assert.ok(!rock.animate, "a rock that has done nothing has no face yet");
  var saidWhee = w.saw("The rock jumps.", 6, function () { return w.bubbleText(rock) === "Whee!"; });
  assert.ok(saidWhee, "the rock says Whee!");
  assert.ok(rock.state.awake, "the rock is awake now");
  assert.ok(rock.animate, "the rock has a face now");
  assert.strictEqual(rock.face, "happy");
});

test("strange: a tree told to walk says Here I go!", function () {
  var w = world();
  w.say("The tree is here.");
  var tree = w.find("tree");
  assert.ok(w.saw("The tree walks.", 8, function () { return w.bubbleText(tree) === "Here I go!"; }));
  assert.ok(tree.state.awake);
});

test("strange: a rock talked to answers back", function () {
  var w = world();
  w.say("The boy is here. The rock is here.");
  var rock = w.find("rock"), boy = w.find("boy");
  var replied = w.saw("The boy talks to the rock.", 8, function () {
    var text = w.bubbleText(rock);
    return text.length > 0 && text !== "Hello, rock!";
  });
  assert.ok(replied, "the rock said something back");
  assert.ok(rock.state.awake, "the rock woke up to answer");
  assert.strictEqual(rock.facing, boy.x < rock.x ? -1 : 1, "the rock faces the boy");
});

test("strange: a boy who eats the house burps it back and is his own size again", function () {
  var w = world();
  w.say("The boy is here. The house is here.");
  var boy = w.find("boy"), house = w.find("house");
  var wasGone = false, burped = false, grew = false;
  w.say("The boy eats the house.");
  for (var i = 0; i < 12 * 60 && w.busy(); i++) {
    w.update(1 / 60);
    if (!house.alive) wasGone = true;
    if (w.bubbleText(boy) === "BURP!") burped = true;
    if (boy.scale > 1.5) grew = true;
  }
  assert.ok(wasGone, "the house was swallowed");
  assert.ok(grew, "the boy swelled up");
  assert.ok(burped, "the boy burped");
  assert.ok(house.alive, "the house is back");
  assert.ok(Math.abs(boy.scale - 1) < 0.01, "the boy is back to his size: " + boy.scale);
  assert.ok(w.sounds.indexOf("burp") >= 0, "the burp sting played");
});

test("strange: the dog eats the sun and it is night until the burp", function () {
  var w = world();
  w.say("The dog is here. The sun is here.");
  var sun = w.find("sun");
  var oldX = sun.x, oldY = sun.y;
  var wasNight = false;
  w.say("The dog eats the sun.");
  for (var i = 0; i < 12 * 60 && w.busy(); i++) {
    w.update(1 / 60);
    if (!sun.alive && w.night) wasNight = true;
  }
  assert.ok(wasNight, "it went dark while the sun was swallowed");
  assert.ok(!w.night, "day again after the burp");
  assert.ok(sun.alive, "the sun is back");
  assert.ok(Math.abs(sun.x - oldX) < 1 && Math.abs(sun.y - oldY) < 1, "the sun is back in the sky where it was");
});

test("strange: drinking a rock goes Clunk and the rock is still there", function () {
  var w = world();
  w.say("The boy is here. The rock is here.");
  var boy = w.find("boy"), rock = w.find("rock");
  assert.ok(w.saw("The boy drinks the rock.", 8, function () { return w.bubbleText(boy) === "Clunk."; }), "Clunk.");
  assert.ok(rock.alive, "the rock was not drunk");
  assert.ok(!rock.heldBy, "the rock is put down");
  assert.strictEqual(boy.face, "silly");
  assert.ok(w.sounds.indexOf("thud") >= 0);
});

test("strange: the ant strains, then lifts the house and is proud", function () {
  var w = world();
  w.say("The ant is here. The house is here.");
  var ant = w.find("ant"), house = w.find("house");
  var strained = false;
  w.say("The ant picks up the house.");
  for (var i = 0; i < 10 * 60 && w.busy(); i++) {
    w.update(1 / 60);
    if (w.bubbleText(ant) === "Hnnngh!") strained = true;
  }
  assert.ok(strained, "the ant strained first");
  assert.strictEqual(house.heldBy, ant.id, "the ant holds the house");
  assert.strictEqual(ant.face, "proud");
});

test("strange: sitting on the ant makes it scoot away and the boy lands with an Oof", function () {
  var w = world();
  w.say("The boy is here. The ant is here.");
  var boy = w.find("boy"), ant = w.find("ant");
  var antX = ant.x, squeaked = false, oofed = false;
  w.say("The boy sits on the ant.");
  for (var i = 0; i < 8 * 60 && w.busy(); i++) {
    w.update(1 / 60);
    if (w.bubbleText(ant) === "Squeak!") squeaked = true;
    if (w.bubbleText(boy) === "Oof.") oofed = true;
  }
  assert.ok(squeaked, "the ant squeaked");
  assert.ok(oofed, "the boy said Oof.");
  assert.ok(Math.abs(ant.x - antX) > 20, "the ant moved aside");
  assert.ok(!boy.onTop, "the boy is not on the ant");
  assert.strictEqual(ant.onTop, null);
});

test("strange: a boy who eats himself says Ow!", function () {
  var w = world();
  w.say("The boy is here.");
  var boy = w.find("boy");
  assert.ok(w.saw("The boy eats the boy.", 6, function () { return w.bubbleText(boy) === "Ow!"; }));
  assert.ok(boy.alive);
  assert.strictEqual(boy.face, "silly");
});

test("strange: a cow that flies floats up like a balloon and comes down with a Phew", function () {
  var w = world();
  w.say("The cow is here.");
  var cow = w.find("cow");
  var top = 0, wheee = false, phew = false;
  w.say("The cow flies.");
  for (var i = 0; i < 10 * 60 && w.busy(); i++) {
    w.update(1 / 60);
    if (cow.y < top) top = cow.y;
    if (w.bubbleText(cow) === "Wheee!") wheee = true;
    if (w.bubbleText(cow) === "Phew.") phew = true;
  }
  assert.ok(top < -90, "the cow floated well up: " + top);
  assert.ok(wheee && phew, "Wheee! then Phew.");
  assert.ok(Math.abs(cow.y) < 1, "the cow is back on the ground");
  assert.strictEqual(cow.pose, "stand");
});

test("strange: a boy who swims in the sandbox asks where the water is", function () {
  var w = world();
  w.say("The boy is here. The sandbox is here.");
  var boy = w.find("boy");
  var splash = false;
  w.say("The boy swims in the sandbox.");
  for (var i = 0; i < 8 * 60 && w.busy(); i++) {
    w.update(1 / 60);
    if (w.bubbleText(boy) === "Splash?") splash = true;
  }
  assert.ok(splash, "Splash?");
  assert.strictEqual(w.bubbleText(boy), "Where is the water?");
  assert.strictEqual(boy.pose, "stand");
});

test("strange: swimming in a real pond is still a plain swim", function () {
  var w = world();
  w.say("The boy is here. The pond is here.");
  var boy = w.find("boy");
  var asked = w.saw("The boy swims in the pond.", 10, function () { return w.bubbleText(boy) === "Splash?"; });
  assert.ok(!asked, "no Splash? in a real pond");
});

test("strange: the cat at the wheel beeps and the car zigzags", function () {
  var w = world();
  w.say("The cat is here. The car is here.");
  var car = w.find("car"), cat = w.find("cat");
  var beeped = false, wobbled = false;
  w.say("The cat drives the car.");
  for (var i = 0; i < 10 * 60 && w.busy(); i++) {
    w.update(1 / 60);
    if (w.bubbleText(car) === "BEEP BEEP!") beeped = true;
    if (Math.abs(car.sway || 0) > 8) wobbled = true;
  }
  assert.ok(beeped, "BEEP BEEP!");
  assert.ok(wobbled, "the car wobbled");
  assert.strictEqual(cat.face, "silly");
  assert.ok(!car.sway, "the wobble stops at the end");
});

test("strange: a boy driving the car does not beep", function () {
  var w = world();
  w.say("The boy is here. The car is here.");
  var car = w.find("car");
  assert.ok(!w.saw("The boy drives the car.", 10, function () { return w.bubbleText(car) === "BEEP BEEP!"; }));
});

test("strange: a planted dog pops back out of the ground", function () {
  var w = world();
  w.say("The boy is here. The dog is here.");
  var dog = w.find("dog");
  var planted = false, pfft = false;
  w.say("The boy plants the dog.");
  for (var i = 0; i < 12 * 60 && w.busy(); i++) {
    w.update(1 / 60);
    if (dog.state.planted) planted = true;
    if (w.bubbleText(dog) === "Pfft.") pfft = true;
  }
  assert.ok(planted, "the dog was planted");
  assert.ok(pfft, "the dog said Pfft.");
  assert.ok(!dog.state.planted, "the dog is out of the ground");
});

test("strange: a planted seed stays planted", function () {
  var w = world();
  w.say("The boy is here. The seed is here.");
  var seed = w.find("seed");
  w.say("The boy plants the seed.");
  w.until(12);
  assert.ok(seed.state.planted, "the seed stays in the ground");
});

test("strange: none of it with Surprises off", function () {
  var w = world();
  w.settings = function () { return { surprises: false }; };
  w.say("The boy is here. The rock is here. The house is here. The cow is here.");
  var rock = w.find("rock"), house = w.find("house"), cow = w.find("cow"), boy = w.find("boy");
  assert.ok(!w.saw("The rock jumps.", 6, function () { return w.bubbleText(rock) !== ""; }), "the rock says nothing");
  assert.ok(!rock.state.awake);
  assert.ok(!w.saw("The boy talks to the rock.", 8, function () { return w.bubbleText(rock) !== ""; }), "the rock does not answer");
  w.say("The boy eats the house.");
  w.until(12);
  assert.ok(!house.alive, "the house stays eaten");
  assert.strictEqual(boy.scale, 1);
  var top = 0;
  w.say("The cow flies.");
  for (var i = 0; i < 10 * 60 && w.busy(); i++) { w.update(1 / 60); if (cow.y < top) top = cow.y; }
  assert.ok(top > -90, "the cow only hops: " + top);
  w.say("The sandbox is here.");
  assert.ok(!w.saw("The boy swims in the sandbox.", 8, function () { return w.bubbleText(boy) === "Splash?"; }), "no Splash?");
});
