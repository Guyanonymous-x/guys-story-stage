// Day, night, sunset and sunrise written into the story (D64). Dave: "add
// day/night, sunrise, sunset as options", "to write in the story. The boy
// looked at the moon. The girl watched the sunset. It is nighttime. etc".
// The sky has a phase (day, sunset, night, sunrise) that fades with an eased
// transition; the sun sinks at sunset, hides at night and climbs at sunrise.
var assert = require("assert");
var SM = globalThis.SM;

function world(surprises) {
  var w = new SM.World();
  var count = 0, sentence = 0;
  w.names = {};
  w.random = function () { return 0; };
  if (!surprises) w.settings = function () { return { surprises: false }; };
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

function parse(text) {
  var count = 0;
  return SM.parser.parse(text, { entities: [], provisional: {}, names: {},
                                 nextId: function (kind) { return kind + "_" + (++count); } }, {});
}

function sceneTime(res) {
  var scene = res.actions.filter(function (cmd) { return cmd.type === "scene"; })[0];
  return scene ? scene.time : null;
}

// ---------- data ----------

test("sky: day, sunset and sunrise are sky nouns drawn as the sun with a time", function () {
  var nouns = SM.lexicon.nouns;
  ["day", "sunset", "sunrise"].forEach(function (kind) {
    assert.ok(nouns[kind], kind + " is a noun");
    assert.strictEqual(nouns[kind].family, "sky", kind + " family");
    assert.strictEqual(nouns[kind].drawAs, "sun", kind + " drawn as the sun");
    assert.strictEqual(nouns[kind].time, kind, kind + " time");
    assert.ok(SM.sprites[kind] && SM.spriteDims[kind], kind + " sprite");
  });
  assert.strictEqual(nouns.night.weather, "night");
});

test("sky: the time-of-day synonyms map to day, sunset, sunrise and night", function () {
  var syn = SM.lexicon.synonyms;
  ["daytime", "afternoon", "noon", "midday", "daylight"].forEach(function (word) { assert.strictEqual(syn[word], "day", word); });
  ["dusk", "sundown", "twilight", "evening"].forEach(function (word) { assert.strictEqual(syn[word], "sunset", word); });
  ["dawn", "daybreak", "sunup", "morning"].forEach(function (word) { assert.strictEqual(syn[word], "sunrise", word); });
  ["nighttime", "midnight"].forEach(function (word) { assert.strictEqual(syn[word], "night", word); });
});

test("sky: set, rise and get light are scene verbs with a time; rose is a form of rise", function () {
  var verbs = SM.lexicon.verbs;
  assert.strictEqual(verbs.set.kind, "scene"); assert.strictEqual(verbs.set.time, "sunset");
  assert.strictEqual(verbs.rise.kind, "scene"); assert.strictEqual(verbs.rise.time, "sunrise");
  assert.strictEqual(verbs["get light"].kind, "scene"); assert.strictEqual(verbs["get light"].time, "day");
  assert.strictEqual(verbs["get dark"].weather, "night");
  assert.strictEqual(SM.lexicon.irregularVerbs.rose, "rise");
  assert.strictEqual(SM.lexicon.irregularVerbs["got light"], "get light");
});

// ---------- parser ----------

test("parser: It is nighttime / daytime / morning / evening spawn the sky word for that time", function () {
  assert.deepStrictEqual(parse("It is nighttime.").spawns.map(function (s) { return s.kind; }), ["night"]);
  assert.deepStrictEqual(parse("It is daytime.").spawns.map(function (s) { return s.kind; }), ["day"]);
  assert.deepStrictEqual(parse("It is morning.").spawns.map(function (s) { return s.kind; }), ["sunrise"]);
  assert.deepStrictEqual(parse("It is evening.").spawns.map(function (s) { return s.kind; }), ["sunset"]);
  assert.deepStrictEqual(parse("There is a sunrise.").spawns.map(function (s) { return s.kind; }), ["sunrise"]);
});

test("parser: The sun set / sets / is setting / rose / rises / is rising change the sky", function () {
  assert.strictEqual(sceneTime(parse("The sun set.")), "sunset");
  assert.strictEqual(sceneTime(parse("The sun sets.")), "sunset");
  assert.strictEqual(sceneTime(parse("The sun is setting.")), "sunset");
  assert.strictEqual(sceneTime(parse("The sun rose.")), "sunrise");
  assert.strictEqual(sceneTime(parse("The sun rises.")), "sunrise");
  assert.strictEqual(sceneTime(parse("The sun is rising.")), "sunrise");
  // the sun is spawned so there is something to see, and no flower for "rose"
  assert.deepStrictEqual(parse("The sun rose.").spawns.map(function (s) { return s.kind; }), ["sun"]);
});

test("parser: the sun going down or coming up, and the moon, change the sky instead of moving", function () {
  assert.strictEqual(sceneTime(parse("The sun went down.")), "sunset");
  assert.strictEqual(sceneTime(parse("The sun goes down.")), "sunset");
  assert.strictEqual(sceneTime(parse("The sun is going down.")), "sunset");
  assert.strictEqual(sceneTime(parse("The sun came up.")), "sunrise");
  assert.strictEqual(sceneTime(parse("The moon came up.")), "night");
  assert.strictEqual(sceneTime(parse("The moon went down.")), "day");
  assert.strictEqual(parse("The sun went down.").actions.filter(function (cmd) { return cmd.type === "move"; }).length, 0);
});

test("parser: It gets light / got dark are scene commands", function () {
  assert.strictEqual(sceneTime(parse("It gets light.")), "day");
  var dark = parse("It got dark.").actions.filter(function (cmd) { return cmd.type === "scene"; })[0];
  assert.ok(dark && dark.weather === "night");
});

test("parser: set and rise keep their everyday meaning when the subject is not the sky", function () {
  var put = parse("The boy sets the cup down.").actions.filter(function (cmd) { return cmd.type === "act"; })[0];
  assert.ok(put && put.verb === "put down", "set the cup down is put down");
  var floated = parse("The balloon rose.").actions.filter(function (cmd) { return cmd.type === "act"; })[0];
  assert.ok(floated && floated.verb === "float", "the balloon rose is float");
  assert.deepStrictEqual(parse("The boy picks a rose.").spawns.map(function (s) { return s.kind; }), ["boy", "flower"]);
  assert.strictEqual(parse("The boy sets the cup down.").actions.filter(function (cmd) { return cmd.type === "scene"; }).length, 0);
});

test("parser: ordinary things going down still move (the slide keeps working)", function () {
  var res = parse("The boy goes down the slide.");
  var move = res.actions.filter(function (cmd) { return cmd.type === "move"; })[0];
  assert.ok(move && move.to && move.to.target, "a move to the slide");
  assert.strictEqual(sceneTime(res), null);
  var down = parse("The bird flies down.").actions.filter(function (cmd) { return cmd.type === "move"; })[0];
  assert.ok(down && down.to.dir === "down");
});

test("parser: watching the sunset and looking at the moon are look-at actions on sky things", function () {
  var res = parse("The girl watched the sunset.");
  assert.deepStrictEqual(res.spawns.map(function (s) { return s.kind; }), ["girl", "sunset"]);
  var look = res.actions.filter(function (cmd) { return cmd.type === "act"; })[0];
  assert.ok(look && look.verb === "look at" && /^sunset/.test(look.target));
  var moon = parse("The boy looked at the moon.");
  assert.deepStrictEqual(moon.spawns.map(function (s) { return s.kind; }), ["boy", "moon"]);
});

test("parser: an -ing form in the irregular table is the doing form (is running, is sitting)", function () {
  var run = parse("The boy is running.").actions.filter(function (cmd) { return cmd.type === "move"; })[0];
  assert.ok(run && run.gait === "run");
  var sit = parse("The boy is sitting.").actions.filter(function (cmd) { return cmd.type === "act"; })[0];
  assert.ok(sit && sit.verb === "sit");
});

// ---------- world ----------

test("world: the sky starts as day and each scene time sets the phase and the night flag", function () {
  var w = world();
  assert.strictEqual(w.sky, "day"); assert.strictEqual(w.night, false);
  w.apply({ type: "scene", time: "sunset" });
  assert.strictEqual(w.sky, "sunset"); assert.strictEqual(w.night, false);
  w.apply({ type: "scene", time: "night" });
  assert.strictEqual(w.sky, "night"); assert.strictEqual(w.night, true);
  w.apply({ type: "scene", time: "sunrise" });
  assert.strictEqual(w.sky, "sunrise"); assert.strictEqual(w.night, false);
  w.apply({ type: "scene", time: "day" });
  assert.strictEqual(w.sky, "day");
  w.apply({ type: "scene", time: "night" });
  w.apply({ type: "scene", clear: true });
  assert.strictEqual(w.sky, "day"); assert.strictEqual(w.night, false);
});

test("world: a change of sky fades in with skyK going 0 to 1 over about 2.5 seconds", function () {
  var w = world();
  w.apply({ type: "scene", time: "night" });
  assert.strictEqual(w.skyFrom, "day"); assert.strictEqual(w.skyK, 0);
  w.run(1);
  assert.ok(w.skyK > 0.3 && w.skyK < 0.5, "part way after a second: " + w.skyK);
  w.run(2);
  assert.strictEqual(w.skyK, 1);
  // the same phase again does not restart the fade
  w.apply({ type: "scene", time: "night" });
  assert.strictEqual(w.skyK, 1);
});

test("world: the sky words and weather keep the phase in step (night noun, sun shines, get dark)", function () {
  var w = world();
  w.say("It is nighttime.");
  assert.strictEqual(w.sky, "night"); assert.strictEqual(w.night, true);
  w.say("The sun shines."); w.until(5);
  assert.strictEqual(w.sky, "day"); assert.strictEqual(w.night, false); assert.strictEqual(w.weather, null);
  w.say("It gets dark."); w.until(5);
  assert.strictEqual(w.sky, "night");
  w.say("It is morning.");
  assert.strictEqual(w.sky, "sunrise");
  w.say("It is daytime.");
  assert.strictEqual(w.sky, "day");
  w.say("The girl watched the sunset.");
  assert.strictEqual(w.sky, "sunset");
});

test("world: the sun sinks at sunset, hides at night and climbs back at sunrise", function () {
  var w = world();
  w.say("The sun shines.");
  var sun = w.find("sun");
  assert.strictEqual(sun.skyY, 70); assert.strictEqual(sun.alpha, 1);
  w.say("The sun set."); w.until(5);
  w.run(6);
  assert.strictEqual(sun.skyY, 200, "low at sunset"); assert.strictEqual(sun.alpha, 1);
  w.say("It is night.");
  w.run(6);
  assert.strictEqual(sun.skyY, 250, "behind the hills at night"); assert.strictEqual(sun.alpha, 0, "hidden at night");
  w.say("The sun rose."); w.until(5);
  assert.ok(sun.skyY >= 240, "a sunrise starts low");
  w.run(6);
  assert.strictEqual(sun.skyY, 130, "part way up at sunrise"); assert.strictEqual(sun.alpha, 1);
  w.say("It is day.");
  w.run(6);
  assert.strictEqual(sun.skyY, 70, "high in the day");
});

test("world: a sunrise spawned at night starts low and climbs; the moon rises at night", function () {
  var w = world();
  w.say("It is night.");
  w.say("There is a sunrise.");
  var rise = w.find("sunrise");
  assert.ok(rise, "the sunrise is on the stage");
  assert.strictEqual(rise.x, 860, "where the sun goes");
  assert.ok(rise.skyY >= 240 && rise.alpha === 0, "starts low and hidden");
  w.run(6);
  assert.strictEqual(rise.skyY, 130); assert.strictEqual(rise.alpha, 1);
  var w2 = world();
  w2.say("The boy looked at the moon.");
  var moon = w2.find("moon");
  assert.strictEqual(moon.skyY, 90, "the moon sits lower in the day");
  w2.say("The moon came up."); w2.until(5);
  assert.strictEqual(w2.sky, "night");
  w2.run(6);
  assert.strictEqual(moon.skyY, 60, "the moon climbs at night");
  // the night sky word fades away when the day comes back
  w2.say("It is nighttime.");
  var night = w2.find("night");
  w2.say("The sun came up."); w2.until(5);
  w2.run(6);
  assert.strictEqual(night.alpha, 0, "the night word fades in the day");
});

test("world: eating the sun makes it night and the burp brings the old sky back (a surprise)", function () {
  var w = world(true);
  w.say("It is sunset.");
  assert.strictEqual(w.sky, "sunset");
  w.say("The dragon is here. The sun is here.");
  w.say("The dragon eats the sun.");
  var sawNight = false;
  for (var i = 0; i < 20 * 60 && w.busy(); i++) { w.update(1 / 60); if (w.sky === "night") sawNight = true; }
  assert.ok(sawNight, "it went dark while the sun was eaten");
  assert.strictEqual(w.sky, "sunset", "the sky came back as it was");
  assert.ok(w.find("sun"), "the sun is back");
});

// ---------- renderer ----------

test("renderer: SM.SKY has the four phases and skyMix eases between them", function () {
  ["day", "sunset", "night", "sunrise"].forEach(function (phase) {
    var sky = SM.SKY[phase];
    assert.ok(/^#[0-9a-f]{6}$/.test(sky.top) && /^#[0-9a-f]{6}$/.test(sky.bottom), phase + " colours");
    assert.ok(sky.dim >= 0 && sky.dim <= 1 && sky.stars >= 0 && sky.stars <= 1, phase + " dim and stars");
  });
  assert.strictEqual(SM.SKY.night.stars, 1); assert.strictEqual(SM.SKY.day.stars, 0);
  var start = SM.skyMix({ sky: "night", skyFrom: "day", skyK: 0 });
  assert.strictEqual(start.top, SM.SKY.day.top); assert.strictEqual(start.dim, 0);
  var end = SM.skyMix({ sky: "night", skyFrom: "day", skyK: 1 });
  assert.strictEqual(end.top, SM.SKY.night.top); assert.strictEqual(end.dim, SM.SKY.night.dim);
  var mid = SM.skyMix({ sky: "night", skyFrom: "day", skyK: 0.5 });
  assert.ok(mid.dim > 0.2 && mid.dim < 0.25, "half way: " + mid.dim);
  assert.ok(mid.top !== start.top && mid.top !== end.top);
  // an old world with only the night flag still reads as night
  assert.strictEqual(SM.skyMix({ night: true }).dim, SM.SKY.night.dim);
});

test("renderer: every phase draws on a fake canvas, with and without a sun", function () {
  var renderer = new SM.Renderer(new SM.FakeCanvas(960, 540));
  ["day", "sunset", "night", "sunrise"].forEach(function (phase) {
    var w = world();
    w.say("The boy looked at the sun.");
    w.apply({ type: "scene", time: phase });
    w.run(1.2);
    renderer.draw(w);
    w.run(3);
    renderer.draw(w);
    assert.deepStrictEqual(renderer.ctx.bad || [], [], phase + " drew cleanly");
  });
});
