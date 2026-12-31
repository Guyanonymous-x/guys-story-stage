// Places as whole scenes (D74, approved 2026-12-31 as one of the ten
// additions: "I approve all of these."). A place phrase ("at the beach",
// "in the jungle", "in space", "under the sea") switches the whole scene:
// scene { place } in the command list, a backdrop and a ground on the stage,
// day and night still on top. Under the sea, in space and on the moon things
// fall at half speed; in space and on the moon a jump floats; under the sea
// a swimmer swims without a pond.
var assert = require("assert");
var SM = globalThis.SM;
var L = SM.lexicon;

var PLACES = ["beach", "jungle", "forest", "space", "undersea", "castle", "farm", "city",
              "desert", "snow", "moon", "playground", "cave", "mountain"];

function world() {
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
  w.run = function (seconds) { for (var i = 0; i < seconds * 60; i++) w.update(1 / 60); };
  w.find = function (kind) { return w.entities.filter(function (ent) { return ent.alive && ent.kind === kind; })[0]; };
  return w;
}

function parse(text, ctx) {
  var count = 0;
  ctx = ctx || {};
  ctx.entities = ctx.entities || []; ctx.provisional = {}; ctx.names = {};
  ctx.nextId = function (kind) { return kind + "_" + (++count); };
  return SM.parser.parse(text, ctx, {});
}
function scenesOf(res) {
  return res.actions.filter(function (cmd) { return cmd.type === "scene" && cmd.place; }).map(function (cmd) { return cmd.place; });
}
function kindsOf(res) { return res.spawns.map(function (cmd) { return cmd.kind; }); }

// ---------- the places ----------

test("scenes: fourteen places, each with a backdrop, a ground colour and a sound", function () {
  assert.deepStrictEqual(SM.data.PLACE_NAMES, PLACES);
  PLACES.forEach(function (place) {
    assert.ok(SM.World.PLACES[place], place + " is a world place");
    assert.strictEqual(typeof SM.backdrops[place], "function", place + " backdrop");
    assert.ok(/^#[0-9a-f]{6}$/i.test(SM.backdropGround[place]), place + " ground colour");
    assert.ok(SM.ui.sound.hasSting("place_" + place), place + " sting");
  });
});

test("scenes: every place word names one of the places, and the main ones are on the wall", function () {
  Object.keys(SM.data.places).forEach(function (word) {
    assert.ok(PLACES.indexOf(SM.data.places[word].place) >= 0, word);
  });
  ["jungle", "forest", "space", "underwater", "city", "desert", "north pole"].forEach(function (word) {
    assert.ok(SM.data.wall.Where.indexOf(word) >= 0, word + " on the wall");
    assert.ok(L.index[word], word + " in the word index");
  });
  // "outer space" and "north pole" read as one word
  assert.strictEqual(SM.parser.classify("outer space").length, 1);
  assert.strictEqual(SM.parser.classify("north pole").length, 1);
});

// ---------- each place word switches the scene ----------

test("scenes: each place switches the scene from a sentence", function () {
  [["The boy plays at the beach.", "beach"],
   ["The monkey jumps in the jungle.", "jungle"],
   ["The fox runs in the forest.", "forest"],
   ["The girl is in space.", "space"],
   ["The fish swims under the sea.", "undersea"],
   ["The king is in the castle.", "castle"],
   ["The cow walks on the farm.", "farm"],
   ["The man walks in the city.", "city"],
   ["The boy walks in the desert.", "desert"],
   ["The girl plays in the snow.", "snow"],
   ["The boy walks on the moon.", "moon"],
   ["The kids play in the playground.", "playground"],
   ["The boy plays in the cave.", "cave"],
   ["The goat is on the mountain.", "mountain"]].forEach(function (pair) {
    var res = parse(pair[0]);
    assert.deepStrictEqual(scenesOf(res), [pair[1]], pair[0]);
    assert.strictEqual(res.actions[0].type, "scene", pair[0] + ": the scene comes first");
    assert.ok(kindsOf(res).indexOf(pair[1]) < 0, pair[0] + ": no " + pair[1] + " thing");
  });
});

test("scenes: the other words for each place switch it too", function () {
  [["The boy plays at the seaside.", "beach"],
   ["The girl walks in the woods.", "forest"],
   ["The rocket flies into outer space.", "space"],
   ["The fish swims underwater.", "undersea"],
   ["The crab walks at the bottom of the ocean.", "undersea"],
   ["The boy swims under the water.", "undersea"],
   ["The man walks in the town.", "city"],
   ["The girl is at the North Pole.", "snow"],
   ["The bear walks in the arctic.", "snow"],
   ["The kids play in the schoolyard.", "playground"],
   ["The kids play in the school playground.", "playground"],
   ["The goat is in the mountains.", "mountain"]].forEach(function (pair) {
    assert.deepStrictEqual(scenesOf(parse(pair[0])), [pair[1]], pair[0]);
  });
});

// ---------- sentence shapes ----------

test("scenes: going to a place switches the scene and the one going walks on", function () {
  var res = parse("The boy goes to the beach.");
  assert.deepStrictEqual(scenesOf(res), ["beach"]);
  assert.deepStrictEqual(kindsOf(res), ["boy"]);
  assert.strictEqual(res.actions[1].type, "move");
  assert.deepStrictEqual(scenesOf(parse("The rocket flies to the moon.")), ["moon"]);
});

test("scenes: the story sentence sets the scene and nothing else", function () {
  ["The story is at the beach.", "Our story takes place at the beach.", "This story happens at the beach."].forEach(function (text) {
    var res = parse(text);
    assert.deepStrictEqual(res.actions, [{ type: "scene", place: "beach" }], text);
    assert.deepStrictEqual(res.spawns, [], text + ": no store, no beach");
    assert.deepStrictEqual(res.notes, [], text);
  });
});

test("scenes: a place at the start of the sentence sets the scene for the rest", function () {
  var res = parse("At the beach, the boy jumps.");
  assert.deepStrictEqual(scenesOf(res), ["beach"]);
  assert.strictEqual(res.actions[0].type, "scene");
  assert.strictEqual(res.actions[1].verb, "jump");
  var res2 = parse("In the jungle the monkey jumps.");
  assert.deepStrictEqual(scenesOf(res2), ["jungle"]);
  assert.strictEqual(res2.actions[1].verb, "jump");
});

test("scenes: two places in one sentence play in order", function () {
  var res = parse("The boy plays at the beach and then the girl goes to the city.");
  assert.deepStrictEqual(scenesOf(res), ["beach", "city"]);
  assert.strictEqual(res.actions[0].place, "beach");
  assert.strictEqual(res.actions[res.actions.length - 1].place, "city");
});

// ---------- what does not switch the scene ----------

test("scenes: a plain walk to a house does not switch the scene", function () {
  var res = parse("The boy walks to the house.");
  assert.deepStrictEqual(scenesOf(res), []);
  assert.deepStrictEqual(kindsOf(res), ["boy", "house"]);
  assert.strictEqual(res.actions[0].to.target, "house_2");
});

test("scenes: a place with a thing to draw stays a thing as a destination or a target", function () {
  [["The boy walks to the castle.", "castle"],
   ["The cat hides in the cave.", "cave"],
   ["The boy sits on the mountain.", "mountain"],
   ["The boy climbs the mountain.", "mountain"],
   ["The boy looks at the moon.", "moon"]].forEach(function (pair) {
    var res = parse(pair[0]);
    assert.deepStrictEqual(scenesOf(res), [], pair[0]);
    assert.ok(kindsOf(res).indexOf(pair[1]) >= 0, pair[0] + ": the " + pair[1] + " is a thing");
  });
});

test("scenes: a place word before a thing, the sea to swim in and the weather are not places", function () {
  assert.deepStrictEqual(scenesOf(parse("The boy kicks the beach ball.")), []);
  var sea = parse("The girl swims in the sea.");
  assert.deepStrictEqual(scenesOf(sea), []);
  assert.ok(kindsOf(sea).indexOf("sea") >= 0, "the sea is water to swim in (D63)");
  assert.deepStrictEqual(scenesOf(parse("It snows.")), []);
  assert.deepStrictEqual(scenesOf(parse("The boy dances under the moon.")), []);
});

test("scenes: a place word turned off, or not on the wall in strict mode, does not switch", function () {
  L.setOff(["jungle"]);
  try {
    assert.deepStrictEqual(scenesOf(parse("The boy plays in the jungle.")), []);
  } finally { L.setOff([]); }
  assert.deepStrictEqual(scenesOf(parse("The boy plays in the jungle.")), ["jungle"]);
  var strict = parse("The boy plays in the jungle.", { strict: ["the", "boy", "plays", "play", "in"] });
  assert.deepStrictEqual(scenesOf(strict), []);
  assert.ok(strict.strictMissing.indexOf("jungle") >= 0, "jungle is not on the wall");
});

test("scenes: a pack's thing still takes a place word's name ('woods' is the enchanted forest)", function () {
  var packs = L.packs;
  packs.set(["animals", "fantasy", "adventure"]);
  try {
    assert.strictEqual(SM.parser.lookup("woods").alt || SM.parser.lookup("woods").word, "enchanted forest");
    var res = parse("The fairy flies to the woods.");
    assert.deepStrictEqual(scenesOf(res), [], "a flight to the woods goes to the enchanted forest");
    assert.ok(kindsOf(res).indexOf("enchanted forest") >= 0);
    // "in the jungle" is still the whole scene with the pack's jungle on
    assert.deepStrictEqual(scenesOf(parse("The explorer walks in the jungle.")), ["jungle"]);
  } finally { packs.set([]); }
});

// ---------- the world and the stage ----------

test("scenes: the world keeps the place, fades to it and plays its sting", function () {
  var w = world();
  assert.strictEqual(w.placeName, null);
  w.say("The boy is at the beach.");
  w.run(0.2);
  assert.strictEqual(w.placeName, "beach");
  assert.ok(w.placeK < 1, "fading in");
  assert.ok(w.sounds.indexOf("place_beach") >= 0, "the beach sting");
  w.run(2);
  assert.strictEqual(w.placeK, 1);
  w.apply({ type: "scene", place: "nowhere" });
  assert.strictEqual(w.placeName, "beach", "an unknown place is ignored");
  w.apply({ type: "scene", place: "space" });
  assert.strictEqual(w.placeName, "space");
  assert.strictEqual(w.placeFrom, "beach");
  w.reset();
  assert.strictEqual(w.placeName, null);
});

test("scenes: day and night still work in every place", function () {
  var w = world();
  w.say("The girl is in space.");
  w.say("It is nighttime.");
  w.until(4);
  assert.strictEqual(w.placeName, "space");
  assert.strictEqual(w.sky, "night");
  w.say("The sun rises.");
  w.say("The boy plays at the beach.");
  w.until(6);
  assert.strictEqual(w.placeName, "beach");
  assert.strictEqual(w.sky, "sunrise", "a new place keeps the time of day");
  // the night veil still goes over a place's backdrop
  w.apply({ type: "scene", time: "night" });
  w.run(3);
  assert.ok(SM.skyMix(w).dim > 0.4);
});

test("scenes: the stage draws the place's backdrop, and both while it fades", function () {
  var called = [];
  var saved = {};
  PLACES.forEach(function (place) {
    saved[place] = SM.backdrops[place];
    SM.backdrops[place] = function (ctx, time) { called.push(place); return saved[place](ctx, time); };
  });
  try {
    var canvas = new SM.FakeCanvas(960, 420);
    var r = new SM.Renderer(canvas);
    var w = world();
    r.draw(w);
    assert.deepStrictEqual(called, [], "the plain stage draws no backdrop");
    PLACES.forEach(function (place) {
      called = [];
      w.placeName = place; w.placeFrom = null; w.placeK = 1;
      r.draw(w);
      assert.deepStrictEqual(called, [place], place);
    });
    called = [];
    w.placeName = "moon"; w.placeFrom = "farm"; w.placeK = 0.5;
    r.draw(w);
    assert.deepStrictEqual(called, ["farm", "moon"], "the old place, then the new one over it");
    assert.deepStrictEqual(canvas.ctx.bad, [], "every number is finite");
  } finally { PLACES.forEach(function (place) { SM.backdrops[place] = saved[place]; }); }
});

test("scenes: every backdrop draws by day and by night", function () {
  var canvas = new SM.FakeCanvas(960, 420);
  var r = new SM.Renderer(canvas);
  PLACES.forEach(function (place) {
    ["day", "night"].forEach(function (phase) {
      var w = world();
      w.apply({ type: "scene", place: place, time: phase });
      w.run(3);
      r.draw(w);
    });
  });
  assert.deepStrictEqual(canvas.ctx.bad, []);
});

// ---------- slow falls, floating jumps, swimmers ----------

function jumpTime(place) {
  var w = world();
  if (place) w.apply({ type: "scene", place: place });
  w.say("The boy jumps.");
  var steps = 0, top = 0;
  for (var i = 0; i < 600 && w.busy(); i++) {
    w.update(1 / 60); steps++;
    var boy = w.find("boy");
    top = Math.min(top, boy.y || 0);
  }
  return { seconds: steps / 60, top: -top };
}

test("scenes: under the sea, in space and on the moon things fall at half speed", function () {
  [null, "undersea", "space", "moon"].forEach(function (place) {
    var w = world();
    if (place) w.apply({ type: "scene", place: place });
    var ball = w.spawn({ type: "spawn", id: "ball_1", kind: "ball", parts: {} });
    ball.y = -200;
    w.gravity(ball, 0.1);
    assert.strictEqual(Math.round(-ball.y), place ? 179 : 158, (place || "plain") + " fall");
  });
  var plain = jumpTime(null), sea = jumpTime("undersea");
  assert.ok(sea.seconds > plain.seconds * 1.8, "a slow jump under the sea: " + sea.seconds + " vs " + plain.seconds);
  assert.ok(Math.abs(sea.top - plain.top) < 2, "as high as on the plain stage");
  // a fall takes twice as long too
  var w2 = world();
  w2.apply({ type: "scene", place: "undersea" });
  w2.say("The boy falls.");
  w2.run(0.6);
  assert.ok((w2.find("boy").y || 0) < 0, "still on the way down under the sea");
});

test("scenes: in space and on the moon a jump floats high and slow", function () {
  var plain = jumpTime(null);
  ["space", "moon"].forEach(function (place) {
    var floaty = jumpTime(place);
    assert.ok(floaty.top > plain.top * 1.5, place + " higher: " + floaty.top + " vs " + plain.top);
    assert.ok(floaty.seconds > plain.seconds * 1.8, place + " slower");
  });
});

test("scenes: under the sea a swimmer swims without a pond, and creatures that swim swim", function () {
  var dry = world();
  dry.say("The fish swims.");
  dry.until(15);
  assert.ok(dry.said.indexOf("I wish there was a pond to swim in.") >= 0, "on the plain stage the fish wishes for a pond (D63)");
  var w = world();
  w.say("The fish swims under the sea.");
  var fish = w.find("fish");
  var x0 = fish.x;
  w.run(0.4);
  assert.strictEqual(fish.pose, "swim");
  w.until(4);
  assert.ok(!w.said.some(function (said) { return /pond/.test(said); }), "no wish for a pond under the sea");
  assert.ok(Math.abs(fish.x - x0) > 50, "the fish swam along");
  assert.strictEqual(fish.pose, "swim", "and keeps swimming where it stops");
  // a duck told to walk under the sea swims instead
  w.say("The duck walks.");
  w.run(0.3);
  assert.strictEqual(w.find("duck").pose, "swim");
  // the boy still walks
  w.until(6);
  w.say("The boy walks.");
  w.run(0.3);
  assert.strictEqual(w.find("boy").pose, "walk");
});
