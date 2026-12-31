// Standing rules and conditions (D79): "Whenever the dog barks, the cat
// jumps." lasts until "Stop." or a new story; "If/When ..." plays once, the
// next time; "Unless it rains, ..." plays now or not at all. Triggers can be
// one creature, a kind, a group word, the weather or the time of day.
var assert = require("assert");
var SM = globalThis.SM;
var packs = SM.lexicon.packs;

// the core words only, whatever packs an earlier test file left on
function test(name, fn) {
  globalThis.test(name, function () {
    var was = packs.enabled();
    packs.set([]);
    try { fn(); } finally { packs.set(was); }
  });
}

function world() {
  var w = new SM.World();
  var count = 0, sentence = 0;
  w.names = {};
  w.random = function () { return 0; };
  w.settings = function () { return { surprises: true }; };
  w.poses = {};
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
  // count each deed as the world starts it, by the doer's id
  var start = w.fireRules;
  w.fireRules = function (ent, verb, cmd) {
    (w.poses[ent.id] = w.poses[ent.id] || []).push(verb);
    return start.call(w, ent, verb, cmd);
  };
  w.tick = function () {
    w.update(1 / 60);
    w.sounds.length = 0;
  };
  w.until = function (seconds) { for (var i = 0; i < seconds * 60 && w.busy(); i++) w.tick(); return !w.busy(); };
  w.find = function (kind) { return w.entities.filter(function (ent) { return ent.alive && ent.kind === kind; })[0]; };
  w.all = function (kind) { return w.entities.filter(function (ent) { return ent.alive && ent.kind === kind; }); };
  // how many times this creature did this deed since the last clear
  w.times = function (ent, pose) { return (w.poses[ent.id] || []).filter(function (seen) { return seen === pose; }).length; };
  w.clear = function () { w.poses = {}; };
  w.live = function () { return w.rules.filter(function (rule) { return rule.type === "rule"; }); };
  return w;
}
function stage(lines) {
  var w = world();
  lines.forEach(function (line) { w.say(line); w.until(8); });
  w.clear();
  return w;
}
function parse(text, w) {
  var count = 100;
  return SM.parser.parse(text, { entities: w ? w.alive() : [], provisional: {}, names: {},
    nextId: function (kind) { return kind + "_" + (++count); } }, {});
}
function ruleOf(res) { return res.actions.filter(function (act) { return act.type === "rule"; })[0]; }

// ---------- 1. whenever, every time, each time ----------

test("standing: whenever, every time, each time and any time make a standing rule", function () {
  var w = stage(["There is a dog.", "There is a cat.", "There is a boy."]);
  ["Whenever the dog barks, the cat jumps.", "The cat jumps every time the dog barks.",
   "Each time the dog barks, the cat jumps.", "Any time the dog barks, the cat jumps."].forEach(function (text) {
    var rule = ruleOf(parse(text, w));
    assert.ok(rule, "a rule from: " + text);
    assert.strictEqual(rule.once, false, text);
    assert.strictEqual(rule.trigger.verb, "bark", text);
    assert.strictEqual(rule.trigger.id, w.find("dog").id, text);
    assert.strictEqual(rule.blocks[0].verb, "jump", text);
    assert.strictEqual(rule.blocks[0].id, w.find("cat").id, text);
  });
});

test("standing: a standing rule does not play when it is told, then plays every time", function () {
  var w = stage(["There is a dog.", "There is a cat."]);
  var cat = w.find("cat");
  w.say("Whenever the dog barks, the cat jumps.");
  w.until(8);
  assert.strictEqual(w.times(cat, "jump"), 0, "nothing barked yet");
  w.say("The dog barks.");
  w.until(8);
  assert.strictEqual(w.times(cat, "jump"), 1, "first bark");
  w.say("The dog barks.");
  w.until(8);
  assert.strictEqual(w.times(cat, "jump"), 2, "second bark");
  assert.strictEqual(w.live().length, 1, "the rule stays");
});

test("standing: Stop. clears the standing rules", function () {
  var w = stage(["There is a dog.", "There is a cat.", "Whenever the dog barks, the cat jumps."]);
  var cat = w.find("cat");
  w.say("Stop.");
  w.until(8);
  assert.strictEqual(w.live().length, 0);
  w.say("The dog barks.");
  w.until(8);
  assert.strictEqual(w.times(cat, "jump"), 0, "no rule after Stop.");
});

test("standing: a new story has no rules", function () {
  var w = stage(["There is a dog.", "There is a cat.", "Whenever the dog barks, the cat jumps."]);
  assert.strictEqual(w.live().length, 1);
  w.reset();
  assert.strictEqual(w.live().length, 0);
});

// ---------- 2. if and when ----------

test("standing: if with a deed waits for the next time, then plays once", function () {
  var text = "If the dog barks, the cat runs.";
  var w = stage(["There is a dog.", "There is a cat."]);
  var rule = ruleOf(parse(text, w));
  assert.strictEqual(rule.once, true);
  var cat = w.find("cat");
  w.say(text);
  w.until(8);
  assert.strictEqual(w.times(cat, "run"), 0, "waits");
  w.say("The dog barks.");
  w.until(8);
  assert.strictEqual(w.times(cat, "run"), 1, "once");
  w.say("The dog barks.");
  w.until(8);
  assert.strictEqual(w.times(cat, "run"), 1, "not again");
  assert.strictEqual(w.live().length, 0, "used up");
});

test("standing: when with a deed stays v1 narration in the present, both play at once", function () {
  ["When the dog barks, the cat jumps.", "The cat jumps when the dog barks.",
   "When a dog barks, the cat jumps."].forEach(function (text) {
    var w = stage(["There is a dog.", "There is a cat."]);
    var res = parse(text, w);
    assert.strictEqual(ruleOf(res), undefined, "no standing rule: " + text);
    var cat = w.find("cat");
    w.say(text);
    w.until(8);
    var barks = w.all("dog").reduce(function (sum, dog) { return sum + w.times(dog, "bark"); }, 0);
    assert.strictEqual(barks, 1, "a dog barks: " + text);
    assert.strictEqual(w.times(cat, "jump"), 1, "the cat jumps: " + text);
    assert.strictEqual(w.live().length, 0, "nothing kept: " + text);
  });
});

test("standing: when with a state is a rule, if with a state too", function () {
  var w = stage(["There is a bat.", "There is a dog.", "There is an apple."]);
  ["When it is night, the bat flies.", "If it is night, the bat flies.", "When the sun sets, the bat flies.",
   "When it rains, the bat flies.", "When the dog is hungry, it eats the apple."].forEach(function (text) {
    var rule = ruleOf(parse(text, w));
    assert.ok(rule && rule.trigger.state, "a state rule: " + text);
    assert.strictEqual(rule.once, true, text);
  });
});

test("standing: when told in the past keeps the v1 meaning, both play", function () {
  var w = stage(["There is a dog.", "There is a cat."]);
  var res = parse("When the dog barked, the cat jumped.", w);
  assert.strictEqual(ruleOf(res), undefined, "no standing rule");
  assert.ok(res.actions.some(function (act) { return act.type === "when"; }));
  var cat = w.find("cat"), dog = w.find("dog");
  w.say("When the dog barked, the cat jumped.");
  w.until(8);
  assert.strictEqual(w.times(dog, "bark"), 1);
  assert.strictEqual(w.times(cat, "jump"), 1);
});

test("standing: a state that is already true plays at once, otherwise it waits", function () {
  var w = stage(["There is a bat.", "It gets dark."]);
  var bat = w.find("bat");
  var rule = ruleOf(parse("If it is night, the bat flies.", w));
  assert.deepStrictEqual(rule.trigger, { state: "night" });
  w.say("If it is night, the bat flies.");
  w.until(8);
  assert.strictEqual(w.times(bat, "fly"), 1, "already night");
  assert.strictEqual(w.live().length, 0);

  var w2 = stage(["There is an owl."]);
  var owl = w2.find("owl");
  w2.say("When it gets dark, the owl sings.");
  w2.until(8);
  assert.strictEqual(w2.live().length, 1, "waits for the dark");
  w2.say("It gets dark.");
  w2.until(10);
  assert.strictEqual(w2.live().length, 0, "the dark came");
  assert.ok(w2.times(owl, "sing") >= 1, "the owl sang");
});

test("standing: a creature's state can be the trigger", function () {
  var w = stage(["There is a dog.", "There is an apple."]);
  var rule = ruleOf(parse("When the dog is hungry, it eats the apple.", w));
  assert.strictEqual(rule.trigger.state, "hungry");
  assert.strictEqual(rule.trigger.id, w.find("dog").id);
  w.say("When the dog is hungry, it eats the apple.");
  w.until(8);
  assert.strictEqual(w.live().length, 1, "not hungry yet");
  w.say("The dog is hungry.");
  w.until(10);
  assert.strictEqual(w.live().length, 0, "it went off");
  assert.ok(w.times(w.find("dog"), "eat") >= 1, "the dog ate");
});

// ---------- 3. unless ----------

test("standing: unless plays now when the thing is not so, and not at all when it is", function () {
  ["Unless it rains, the boy laughs.", "The boy laughs unless it rains."].forEach(function (text) {
    var w = stage(["There is a boy."]);
    var rule = ruleOf(parse(text, w));
    assert.strictEqual(rule.unless, true, text);
    assert.strictEqual(rule.trigger.state, "rain", text);
    var boy = w.find("boy");
    w.say(text);
    w.until(8);
    assert.strictEqual(w.times(boy, "laugh"), 1, "dry: " + text);
    assert.strictEqual(w.live().length, 0, "nothing kept: " + text);
  });
  var wet = stage(["There is a boy.", "It rains."]);
  assert.strictEqual(wet.weather, "rain", "it is raining");
  var res = wet.say("Unless it rains, the boy laughs.");
  wet.until(8);
  assert.strictEqual(wet.times(wet.find("boy"), "laugh"), 0, "raining, so not");
  assert.strictEqual((res.notes || []).length, 0, "no complaint: " + JSON.stringify(res.notes));
});

// ---------- 4. kinds, groups, weather ----------

test("standing: a kind trigger means any of that kind", function () {
  var w = stage(["There is a dog.", "There is another dog.", "There is a cat.",
    "Whenever a dog barks, the cat jumps."]);
  var dogs = w.all("dog"), cat = w.find("cat");
  assert.strictEqual(dogs.length, 2);
  assert.strictEqual(w.live()[0].trigger.kind, "dog");
  w.say("The second dog barks.");
  w.until(8);
  w.say("The first dog barks.");
  w.until(8);
  assert.strictEqual(w.times(cat, "jump"), 2, "either dog sets it off");
});

test("standing: a group word trigger means anyone in the group", function () {
  var w = stage(["There is a boy.", "There is a girl.", "There is a cat.",
    "Whenever anyone jumps, the cat laughs."]);
  var cat = w.find("cat");
  assert.strictEqual(w.live()[0].trigger.group, "anyone");
  w.say("The boy jumps.");
  w.until(8);
  w.say("The girl jumps.");
  w.until(8);
  assert.strictEqual(w.times(cat, "laugh"), 2);
});

test("standing: the weather can be a trigger", function () {
  var w = stage(["There is a boy.", "Whenever it rains, the boy runs."]);
  assert.deepStrictEqual(w.live()[0].trigger, { state: "rain" });
  w.say("It rains.");
  w.until(10);
  assert.ok(w.times(w.find("boy"), "run") >= 1, "the rain set it off");
  assert.strictEqual(w.live().length, 1, "it stays");
});

test("standing: the it of the weather or the sky asks nobody who it is", function () {
  var w = stage(["There is a boy."]);
  ["If it rains, the boy laughs.", "Unless it rains, the boy laughs.", "If it is night, the boy sleeps.",
   "When it gets dark, the boy sleeps.", "Whenever it snows, the boy jumps."].forEach(function (text) {
    var res = parse(text, w);
    assert.ok(ruleOf(res), "a rule: " + text);
    assert.strictEqual((res.notes || []).length, 0, text + " " + JSON.stringify(res.notes));
  });
});

// ---------- 5. it, they, the trigger's creature ----------

test("standing: it in the result is the creature that set the rule off", function () {
  var w = stage(["There is a dog.", "There is another dog.", "Whenever a dog barks, it jumps."]);
  var dogs = w.all("dog");
  assert.strictEqual(w.live()[0].blocks[0].id, "$who");
  w.say("The second dog barks.");
  w.until(8);
  assert.strictEqual(w.times(dogs[1], "jump"), 1, "the barking dog jumps");
  assert.strictEqual(w.times(dogs[0], "jump"), 0, "the quiet dog does not");
});

test("standing: they in a group rule is the one who did it", function () {
  var w = stage(["There is a boy.", "There is a girl.", "If anyone runs, they fall."]);
  var boy = w.find("boy"), girl = w.find("girl");
  assert.strictEqual(w.live()[0].blocks[0].id, "$who");
  w.say("The girl runs.");
  w.until(10);
  assert.strictEqual(w.times(girl, "fall"), 1, "the girl falls");
  assert.strictEqual(w.times(boy, "fall"), 0, "the boy does not");
});

// ---------- 6. safety ----------

test("standing: a rule cannot set itself off", function () {
  var w = stage(["There is a dog.", "Whenever the dog barks, the dog barks."]);
  var dog = w.find("dog");
  w.say("The dog barks.");
  assert.ok(w.until(10), "the story comes to rest");
  assert.strictEqual(w.times(dog, "bark"), 2, "the bark and the rule's bark, no more");
});

test("standing: rules set each other off at most 3 deep", function () {
  var w = stage(["There is a dog.", "There is a cat.", "There is a boy.", "There is a girl.", "There is a bird.",
    "Whenever the dog barks, the cat jumps.", "Whenever the cat jumps, the boy laughs.",
    "Whenever the boy laughs, the girl sits.", "Whenever the girl sits, the bird sleeps."]);
  w.say("The dog barks.");
  assert.ok(w.until(15));
  assert.strictEqual(w.times(w.find("cat"), "jump"), 1, "depth 1");
  assert.strictEqual(w.times(w.find("boy"), "laugh"), 1, "depth 2");
  assert.strictEqual(w.times(w.find("girl"), "sit"), 1, "depth 3");
  assert.strictEqual(w.times(w.find("bird"), "sleep"), 0, "no depth 4");
});

test("standing: at most 20 rules live, the oldest goes", function () {
  var w = stage(["There is a dog.", "There is a cat."]);
  w.say("Whenever the cat sleeps, the dog sits.");
  for (var i = 0; i < 20; i++) w.say("Whenever the dog barks, the cat jumps.");
  w.until(8);
  var live = w.live();
  assert.strictEqual(live.length, 20);
  assert.ok(live.every(function (rule) { return rule.trigger.verb === "bark"; }), "the first rule went");
});

test("standing: a replayed story only fires a rule after its own sentence", function () {
  var w = world();
  w.say("There is a dog.");
  w.say("There is a cat.");
  w.say("The dog barks.");
  w.say("Whenever the dog barks, the cat jumps.");
  w.say("The dog barks.");
  w.until(20);
  assert.strictEqual(w.times(w.find("cat"), "jump"), 1, "the bark before the rule is not counted");
});

// ---------- 7. the command ----------

test("standing: the rule command has trigger, blocks, once and unless", function () {
  var w = stage(["There is a dog.", "There is a cat."]);
  var rule = ruleOf(parse("Unless it rains, the cat jumps.", w));
  assert.strictEqual(rule.type, "rule");
  assert.ok(rule.trigger && Array.isArray(rule.blocks));
  assert.strictEqual(typeof rule.once, "boolean");
  assert.strictEqual(rule.unless, true);
  var stop = parse("Stop.", w).actions[0];
  assert.deepStrictEqual(stop, { type: "rule", stop: true });
});

// ---------- 8. parser ----------

test("standing: when inside a question to a character stays a question word", function () {
  var w = stage(["There is a boy.", "There is a girl."]);
  var res = parse("The boy asks the girl when the bus comes.", w);
  assert.strictEqual(ruleOf(res), undefined, "no rule");
  var ask = res.actions.filter(function (act) { return act.verb === "ask"; })[0];
  assert.ok(ask, "an ask");
  assert.strictEqual(ask.question, "when");
});

test("standing: plain past narration is not a rule", function () {
  var w = stage(["There is a dog.", "There is a cat."]);
  var res = parse("The dog barked and the cat jumped.", w);
  assert.strictEqual(ruleOf(res), undefined);
});

test("standing: the joiners still read with all five packs on", function () {
  packs.set(["animals", "fantasy", "adventure", "building", "friends"]);
  var w = world();
  w.say("There is a dog.");
  w.say("There is a cat.");
  w.until(8);
  ["Whenever the dog barks, the cat jumps.", "If the dog barks, the cat runs.",
   "Unless it rains, the cat jumps.", "The cat jumps every time the dog barks."].forEach(function (text) {
    assert.ok(ruleOf(parse(text, w)), "a rule with packs on: " + text);
  });
});
