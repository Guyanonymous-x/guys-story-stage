// Picking who does it (D72): group words (all the animals, the children,
// every toy), everyone / everything / nobody / someone, the other one, the
// biggest, the first, the red one, the one with the hat, each other,
// everyone else and the others.
var assert = require("assert");
var SM = globalThis.SM;
var L = SM.lexicon;

function ctx(entities, extra) {
  var n = 0;
  var c = {
    entities: entities || [],
    provisional: {},
    nextId: function (kind) { return kind + "_" + (++n); }
  };
  if (extra) Object.keys(extra).forEach(function (key) { c[key] = extra[key]; });
  return c;
}
function parse(text, c) { return SM.parser.parse(text, c || ctx(), {}); }
function spawnsOf(r) { return r.spawns.filter(function (s) { return s.type === "spawn"; }); }
function kinds(r) { return spawnsOf(r).map(function (s) { return s.kind; }); }
// every act or move in the result, flattened, in order
function acts(r) {
  var out = [];
  (function walk(list) {
    list.forEach(function (cmd) {
      if (cmd.type === "act" || cmd.type === "move" || cmd.type === "set") out.push(cmd);
      if (cmd.items) walk(cmd.items);
      if (cmd.then) walk(cmd.then);
    });
  })(r.actions);
  return out;
}
function doers(r) { return acts(r).map(function (cmd) { return cmd.id; }).sort(); }
function e(id, kind, extra) {
  var def = L.nouns[kind];
  var out = { id: id, kind: kind, gender: def.gender, person: !!def.person, animal: !!def.animal,
              monster: !!def.monster, scale: 1, colourWords: {}, has: [], order: 0 };
  if (extra) Object.keys(extra).forEach(function (key) { out[key] = extra[key]; });
  return out;
}
// a stage with a dog, a cat and a boy on it, boy most recent
function zoo() {
  return [e("boy_3", "boy", { order: 2 }), e("cat_2", "cat", { order: 1 }), e("dog_1", "dog", { order: 0 })];
}

// ---------- the words themselves ----------

test("selection: group words are their own class and read as groups, not plurals", function () {
  assert.deepStrictEqual(SM.parser.lookup("children").classes, ["group"]);
  assert.deepStrictEqual(SM.parser.lookup("people").classes, ["group"]);
  assert.ok(L.groups.animals && L.groups.toys && L.groups.food && L.groups.pets && L.groups.birds);
  assert.ok(L.superlatives.biggest === "max" && L.superlatives.smallest === "min");
  assert.ok(L.ordinals.first === 1 && L.ordinals.last === -1);
  assert.ok(L.pronouns.everything.every && L.pronouns.nobody.none && L.pronouns["each other"].reciprocal);
});

test("selection: group kinds come from the noun flags, youngest grade first", function () {
  var children = L.groupKinds("children");
  assert.ok(children.indexOf("boy") >= 0 && children.indexOf("girl") >= 0 && children.indexOf("kid") >= 0);
  assert.ok(children.indexOf("mom") < 0 && children.indexOf("teacher") < 0, "grown-ups are not children");
  assert.ok(L.groupKinds("grown-ups").indexOf("mom") >= 0 && L.groupKinds("grown-ups").indexOf("boy") < 0);
  var toys = L.groupKinds("toys");
  assert.ok(toys.indexOf("ball") >= 0 && toys.indexOf("doll") >= 0 && toys.indexOf("tree") < 0);
  assert.ok(L.groupKinds("animals").indexOf("dog") >= 0 && L.groupKinds("animals").indexOf("boy") < 0);
  assert.ok(L.groupKinds("birds").indexOf("bird") >= 0 && L.groupKinds("birds").indexOf("dog") < 0);
  assert.ok(L.groupKinds("food").indexOf("apple") >= 0);
  assert.ok(L.groupKinds("pets").indexOf("dog") >= 0 && L.groupKinds("pets").indexOf("lion") < 0);
});

test("selection: the group words sit on the wall with the things they stand for", function () {
  var areaOf = SM.wall && SM.wall.areaOf;
  if (!areaOf) return;
  assert.strictEqual(areaOf("animals", "Things"), "Animals");
  assert.strictEqual(areaOf("children", "Things"), "People");
  assert.strictEqual(areaOf("toys", "Things"), "Toys and things");
  assert.ok(SM.data.wall.Things.indexOf("animals") >= 0);
  assert.ok(SM.data.wall.Looks.indexOf("biggest") >= 0);
  assert.ok(SM.data.wall.Small.indexOf("everything") >= 0 && SM.data.wall.Small.indexOf("first") >= 0);
});

test("selection: the words that are also something else still work the old way", function () {
  // "rest" is still a verb (lie down); the pronoun is "the rest"
  assert.strictEqual(SM.parser.lookup("rests").word, "lie down");
  var r = parse("The dog rests.");
  assert.strictEqual(acts(r)[0].verb, "lie down");
  // "one" after a verb is still the number one
  var r2 = parse("One dog and two cats.");
  assert.deepStrictEqual(kinds(r2), ["dog", "cat", "cat"]);
});

// ---------- all the animals, the children, every toy ----------

test("selection: all the animals picks the animals on stage and not the boy", function () {
  var r = parse("All the animals run.", ctx(zoo()));
  assert.deepStrictEqual(kinds(r), []);
  assert.deepStrictEqual(doers(r), ["cat_2", "dog_1"]);
});

test("selection: the children picks the children on stage; grown-ups stay out", function () {
  var stage = zoo().concat([e("mom_4", "mom", { order: 3 })]);
  var r = parse("The children wave.", ctx(stage));
  assert.deepStrictEqual(doers(r), ["boy_3"]);
  var r2 = parse("The grown-ups wave.", ctx(stage));
  assert.deepStrictEqual(doers(r2), ["mom_4"]);
  var r3 = parse("All the people sit.", ctx(stage));
  assert.deepStrictEqual(doers(r3), ["boy_3", "mom_4"]);
});

test("selection: every dog means all the dogs", function () {
  var stage = [e("dog_1", "dog"), e("dog_2", "dog"), e("cat_3", "cat")];
  var r = parse("Every dog sits.", ctx(stage));
  assert.deepStrictEqual(doers(r), ["dog_1", "dog_2"]);
});

test("selection: with nothing that fits, a few come on, youngest words first", function () {
  var r = parse("All the animals run.");
  assert.strictEqual(kinds(r).length, 3);
  kinds(r).forEach(function (kind) { assert.ok(L.nouns[kind].animal, kind + " is an animal"); });
  assert.ok(spawnsOf(r)[0].group && spawnsOf(r)[0].group === spawnsOf(r)[2].group, "they come as a group");
  assert.strictEqual(doers(r).length, 3);
  var r2 = parse("The toys fall.");
  assert.strictEqual(kinds(r2).length, 3);
  kinds(r2).forEach(function (kind) { assert.ok(L.nouns[kind].toy, kind + " is a toy"); });
  var r3 = parse("A bird flies.");
  assert.deepStrictEqual(kinds(r3), ["bird"]);
});

test("selection: a group word as the object", function () {
  var stage = [e("dog_1", "dog"), e("dog_2", "dog"), e("cat_3", "cat")];
  var r = parse("The cat chases all the dogs.", ctx(stage));
  var targets = acts(r).map(function (cmd) { return cmd.target; }).sort();
  assert.deepStrictEqual(targets, ["dog_1", "dog_2"]);
  acts(r).forEach(function (cmd) { assert.strictEqual(cmd.id, "cat_3"); });
});

test("selection: no animals sends the animals away", function () {
  var r = parse("No animals.", ctx(zoo()));
  var gone = r.spawns.filter(function (s) { return s.type === "remove"; }).map(function (s) { return s.id; }).sort();
  assert.deepStrictEqual(gone, ["cat_2", "dog_1"]);
});

// ---------- everyone, everything, nobody, someone ----------

test("selection: everyone is every creature, everything is every thing", function () {
  var stage = zoo().concat([e("ball_4", "ball")]);
  assert.deepStrictEqual(doers(parse("Everyone jumps.", ctx(stage))), ["boy_3", "cat_2", "dog_1"]);
  assert.deepStrictEqual(doers(parse("Everything falls.", ctx(stage))), ["ball_4", "boy_3", "cat_2", "dog_1"]);
  assert.deepStrictEqual(doers(parse("Everybody dances.", ctx(stage))), ["boy_3", "cat_2", "dog_1"]);
});

test("selection: everyone on an empty stage brings three children on", function () {
  var r = parse("Everyone dances.");
  assert.strictEqual(kinds(r).length, 3);
  kinds(r).forEach(function (kind) { assert.ok(L.nouns[kind].child, kind + " is a child"); });
  assert.strictEqual(doers(r).length, 3);
  assert.deepStrictEqual(r.notes, []);
});

test("selection: nobody, no one and nothing do nothing, without a complaint", function () {
  ["Nobody runs.", "No one jumps.", "Nothing moves."].forEach(function (text) {
    var r = parse(text, ctx(zoo()));
    assert.deepStrictEqual(acts(r), [], text);
    assert.deepStrictEqual(r.notes, [], text);
    assert.deepStrictEqual(r.unknown, [], text);
  });
});

test("selection: someone is one creature, something is one thing", function () {
  var stage = zoo().concat([e("ball_4", "ball")]);
  assert.strictEqual(doers(parse("Someone waves.", ctx(stage))).length, 1);
  assert.strictEqual(doers(parse("Somebody waves.", ctx(stage))).length, 1);
  assert.deepStrictEqual(doers(parse("Something falls.", ctx(stage))), ["ball_4"]);
  // someone else is not the one doing it
  var r = parse("The dog chases someone.", ctx(stage));
  assert.strictEqual(acts(r)[0].id, "dog_1");
  assert.notStrictEqual(acts(r)[0].target, "dog_1");
});

// ---------- everyone else, the others, the rest ----------

test("selection: everyone else leaves out who the sentence and the last sentence named", function () {
  var r = parse("The dog jumps and everyone else dances.", ctx(zoo()));
  var dancers = acts(r).filter(function (cmd) { return cmd.verb === "dance"; }).map(function (cmd) { return cmd.id; }).sort();
  assert.deepStrictEqual(dancers, ["boy_3", "cat_2"]);
  var r2 = parse("Everyone else dances.", ctx(zoo(), { recent: ["dog_1"] }));
  assert.deepStrictEqual(doers(r2), ["boy_3", "cat_2"]);
});

test("selection: the others and the rest are whoever the last sentence left out", function () {
  var r = parse("The others sit.", ctx(zoo(), { recent: ["dog_1"] }));
  assert.deepStrictEqual(doers(r), ["boy_3", "cat_2"]);
  var r2 = parse("The rest sit.", ctx(zoo(), { recent: ["boy_3", "cat_2"] }));
  assert.deepStrictEqual(doers(r2), ["dog_1"]);
  assert.deepStrictEqual(r2.unknown, []);
});

// ---------- both, all of them ----------

test("selection: both of them is two, all of them is everyone", function () {
  var r = parse("Both of them dance.", ctx(zoo()));
  assert.strictEqual(doers(r).length, 2);
  var r2 = parse("All of them jump.", ctx(zoo()));
  assert.deepStrictEqual(doers(r2), ["boy_3", "cat_2", "dog_1"]);
});

// ---------- the other one, the biggest, the first, the red one ----------

test("selection: the other dog is the dog that was not just named", function () {
  var stage = [e("dog_2", "dog", { order: 1 }), e("dog_1", "dog", { order: 0 })];
  var r = parse("The other dog runs.", ctx(stage, { recent: ["dog_2"] }));
  assert.deepStrictEqual(doers(r), ["dog_1"]);
  var r2 = parse("The dog jumps and the other one runs.", ctx(stage));
  var runner = acts(r2).filter(function (cmd) { return cmd.type === "move"; })[0];
  var jumper = acts(r2).filter(function (cmd) { return cmd.verb === "jump"; })[0];
  assert.ok(runner && jumper && runner.id !== jumper.id, "two different dogs");
});

test("selection: the biggest and the smallest go by how big they stand", function () {
  var stage = [e("dog_2", "dog", { scale: 0.6 }), e("dog_1", "dog", { scale: 1.5 }), e("cat_3", "cat")];
  assert.deepStrictEqual(doers(parse("The biggest dog jumps.", ctx(stage))), ["dog_1"]);
  assert.deepStrictEqual(doers(parse("The smallest dog jumps.", ctx(stage))), ["dog_2"]);
  assert.deepStrictEqual(doers(parse("The smallest one jumps.", ctx(stage))), ["dog_2"]);
  // across kinds the natural size counts too: a cat is smaller than a horse
  var farm = [e("horse_1", "horse"), e("cat_2", "cat")];
  assert.deepStrictEqual(doers(parse("The biggest animal runs.", ctx(farm))), ["horse_1"]);
});

test("selection: the biggest dog with no dog on stage brings a big one on", function () {
  var r = parse("The biggest dog jumps.");
  assert.deepStrictEqual(kinds(r), ["dog"]);
  assert.ok(spawnsOf(r)[0].scale > 1, "it comes on big");
});

test("selection: the first, the second and the last go by when they came on", function () {
  var stage = [e("dog_3", "dog", { order: 2 }), e("dog_2", "dog", { order: 1 }), e("dog_1", "dog", { order: 0 })];
  assert.deepStrictEqual(doers(parse("The first dog waves.", ctx(stage))), ["dog_1"]);
  assert.deepStrictEqual(doers(parse("The second dog waves.", ctx(stage))), ["dog_2"]);
  assert.deepStrictEqual(doers(parse("The last dog waves.", ctx(stage))), ["dog_3"]);
  assert.deepStrictEqual(doers(parse("The last one waves.", ctx(stage))), ["dog_3"]);
});

test("selection: the red one and the blue one go by colour", function () {
  var stage = [e("dog_2", "dog", { colourWords: { fur: "blue" } }), e("dog_1", "dog", { colourWords: { fur: "red" } })];
  assert.deepStrictEqual(doers(parse("The red one jumps.", ctx(stage))), ["dog_1"]);
  assert.deepStrictEqual(doers(parse("The blue one runs.", ctx(stage))), ["dog_2"]);
  assert.deepStrictEqual(doers(parse("The red dog jumps.", ctx(stage))), ["dog_1"]);
  var r = parse("The green one jumps.", ctx(stage));
  assert.deepStrictEqual(acts(r), []);
  assert.ok(r.notes.length, "asks which one");
});

test("selection: the one with the hat and the boy in the red hat go by what they wear", function () {
  var stage = [e("boy_2", "boy", { has: ["hat"], colourWords: { hat: "blue" } }), e("boy_1", "boy", { has: ["hat"], colourWords: { hat: "red" } }), e("boy_0", "boy")];
  assert.deepStrictEqual(doers(parse("The boy in the red hat waves.", ctx(stage))).filter(function (id) { return id !== undefined; }), ["boy_1"]);
  assert.deepStrictEqual(doers(parse("The one with the blue hat jumps.", ctx(stage))), ["boy_2"]);
  var r = parse("The one with the hat jumps.", ctx([e("boy_1", "boy", { has: ["hat"] }), e("boy_0", "boy")]));
  assert.deepStrictEqual(doers(r), ["boy_1"]);
});

// ---------- each other ----------

test("selection: hug each other makes each one hug the other", function () {
  var stage = [e("girl_2", "girl"), e("boy_1", "boy")];
  var r = parse("The boy and the girl hug each other.", ctx(stage));
  var hugs = acts(r);
  assert.strictEqual(hugs.length, 2);
  var byId = {};
  hugs.forEach(function (cmd) { byId[cmd.id] = cmd.target; });
  assert.strictEqual(byId.boy_1, "girl_2");
  assert.strictEqual(byId.girl_2, "boy_1");
  assert.deepStrictEqual(r.notes, []);
  var r2 = parse("They look at one another.", ctx(stage));
  assert.strictEqual(acts(r2).length, 2);
});

test("selection: another one is one more of whatever came last", function () {
  var r = parse("Another one jumps.", ctx([e("dog_1", "dog")]));
  assert.deepStrictEqual(kinds(r), ["dog"]);
  assert.strictEqual(acts(r)[0].id, spawnsOf(r)[0].id);
});

test("selection: each other with only one needs two", function () {
  var r = parse("The boy hugs each other.", ctx([e("boy_1", "boy")]));
  assert.deepStrictEqual(acts(r), []);
  assert.ok(r.notes.length, "says it needs two");
});

// ---------- on the stage ----------

test("selection: world entities carry order and what they wear", function () {
  var w = new SM.World();
  var n = 0, recent = [];
  function say(text) {
    var res = SM.parser.parse(text, { entities: w.alive(), provisional: {}, recent: recent, nextId: function (kind) { return kind + "_" + (++n); } }, {});
    res.spawns.forEach(function (cmd) { w.apply(cmd); });
    // what the app passes as ctx.recent: who this sentence was about
    recent = [];
    (function walk(list) { list.forEach(function (cmd) { if (cmd.id && recent.indexOf(cmd.id) < 0) recent.push(cmd.id); if (cmd.items) walk(cmd.items); }); })(res.spawns.concat(res.actions));
    return res;
  }
  say("A boy in a red hat and a girl.");
  var alive = w.alive();
  var boy = alive.filter(function (x) { return x.kind === "boy"; })[0];
  var girl = alive.filter(function (x) { return x.kind === "girl"; })[0];
  assert.ok(boy.has.indexOf("hat") >= 0, "the boy has his hat");
  assert.strictEqual(boy.colourWords.hat, "red");
  assert.ok(boy.order < girl.order, "the boy came first");
  var r = say("The first one waves.");
  assert.deepStrictEqual(doers(r), [boy.id]);
  var r2 = say("Everyone else waves.");
  assert.deepStrictEqual(doers(r2), [girl.id]);
});
