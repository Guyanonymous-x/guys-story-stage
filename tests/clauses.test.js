// Describing clauses (D78): "the dog that is red", "the boy who has a hat",
// "the girl holding the kite", "the dog that barked", "the cat that the dog
// chased", "the dog, which is red,", "There is a girl who is happy."
var assert = require("assert");
var SM = globalThis.SM;
var L = SM.lexicon;

function packsOff() { L.packs.set([]); }
function packsOn() { L.packs.set(["animals", "fantasy", "adventure", "building", "friends"]); }

// a story played through the parser and the world, as the app does it,
// with the last 20 deeds handed to the parser
function stage() {
  var world = new SM.World();
  var n = 0, deeds = [];
  return {
    world: world,
    say: function (text) {
      var ctx = { entities: world.alive(), provisional: {}, deeds: deeds, nextId: function (kind) { return kind + "_" + (++n); } };
      var res = SM.parser.parse(text, ctx, {});
      deeds = deeds.concat(res.deeds || []).slice(-20);
      res.spawns.forEach(function (cmd) { world.apply(cmd); });
      world.enqueue(res.actions);
      for (var i = 0; i < 60 * 40 && world.busy(); i++) world.update(1 / 60);
      return res;
    }
  };
}
function spawnsOf(r) { return r.spawns.filter(function (s) { return s.type === "spawn"; }); }
// every act or move in the result, flattened, in order
function acts(r) {
  var out = [];
  (function walk(list) {
    list.forEach(function (cmd) {
      if (cmd.type === "act" || cmd.type === "move") out.push(cmd);
      if (cmd.items) walk(cmd.items);
      if (cmd.then) walk(cmd.then);
      if (cmd.blocks) walk(cmd.blocks);
    });
  })(r.actions);
  return out;
}
function doer(r) { var all = acts(r); return all.length ? all[0].id : null; }

// ---------- picking by what it is like ----------

test("clauses: the dog that is red picks the red dog, the blue one the blue dog", function () {
  packsOff();
  var s = stage();
  s.say("A red dog comes.");
  s.say("A blue dog comes.");
  var red = s.say("The dog that is red jumps.");
  assert.strictEqual(spawnsOf(red).length, 0, "nothing new comes");
  assert.strictEqual(doer(red), "dog_1");
  assert.strictEqual(doer(s.say("The dog that is blue barks.")), "dog_2");
  assert.strictEqual(doer(s.say("The dog which is red sits.")), "dog_1");
});

test("clauses: a clause never recolours the one it picks", function () {
  packsOff();
  var s = stage();
  s.say("A blue dog comes.");
  var r = s.say("The dog that is red jumps.");
  var spawned = spawnsOf(r);
  assert.strictEqual(spawned.length, 1, "a red dog comes, the blue one stays blue");
  assert.strictEqual(spawned[0].parts.fur.colour, "red");
  assert.strictEqual(doer(r), spawned[0].id);
  assert.ok(!r.spawns.some(function (cmd) { return cmd.type === "set"; }));
});

test("clauses: on an empty stage the dog that is red comes red and jumps", function () {
  packsOff();
  var r = stage().say("The dog that is red jumps.");
  var spawned = spawnsOf(r);
  assert.strictEqual(spawned.length, 1);
  assert.strictEqual(spawned[0].kind, "dog");
  assert.strictEqual(spawned[0].parts.fur.colour, "red");
  assert.strictEqual(acts(r)[0].verb, "jump");
});

test("clauses: commas around the clause read the same", function () {
  packsOff();
  var s = stage();
  s.say("A red dog comes.");
  s.say("A blue dog comes.");
  var r = s.say("The dog, which is red, runs.");
  assert.strictEqual(doer(r), "dog_1");
  assert.strictEqual(acts(r)[0].gait, "run");
  assert.deepStrictEqual(r.notes, []);
});

test("clauses: who is happy picks by the face, very big by the size", function () {
  packsOff();
  var s = stage();
  s.say("A sad girl comes.");
  s.say("A happy girl comes.");
  assert.strictEqual(doer(s.say("The girl who is happy waves.")), "girl_2");
  assert.strictEqual(doer(s.say("The girl who is sad waves.")), "girl_1");
  s.say("A big cat comes.");
  s.say("A small cat comes.");
  assert.strictEqual(doer(s.say("The cat that is big sits.")), "cat_3");
  assert.strictEqual(doer(s.say("The cat that is small sits.")), "cat_4");
});

test("clauses: who has a hat and who has red hair pick by the part", function () {
  packsOff();
  var s = stage();
  s.say("A boy comes.");
  s.say("A boy with a hat comes.");
  assert.strictEqual(doer(s.say("The boy who has a hat waves.")), "boy_2");
  s.say("A girl with red hair comes.");
  s.say("A girl with black hair comes.");
  assert.strictEqual(doer(s.say("The girl who has red hair jumps.")), "girl_3");
  assert.strictEqual(doer(s.say("The girl that has black hair jumps.")), "girl_4");
  assert.strictEqual(doer(s.say("The boy who is wearing a hat sits.")), "boy_2");
});

test("clauses: the girl holding the kite and the dog with the ball pick the one holding it", function () {
  packsOff();
  var s = stage();
  s.say("A girl holding a kite comes.");
  s.say("A girl comes.");
  var r = s.say("The girl holding the kite runs.");
  assert.strictEqual(spawnsOf(r).length, 0);
  assert.strictEqual(doer(r), "girl_1");
  assert.strictEqual(doer(s.say("The girl who is holding the kite jumps.")), "girl_1");
  s.say("A dog comes.");
  s.say("A dog with a ball comes.");
  var w = s.say("The dog with the ball sits.");
  assert.strictEqual(spawnsOf(w).length, 0, "no second ball");
  assert.strictEqual(doer(w), "dog_5");
});

// ---------- describing on spawn ----------

test("clauses: a clause after a describes the new one as adjectives would", function () {
  packsOff();
  var big = spawnsOf(stage().say("A dog that is very big comes."))[0];
  assert.ok(big.scale > 1.5, "very big");
  var happy = spawnsOf(stage().say("A girl who is happy comes."))[0];
  assert.strictEqual(happy.face, "happy");
  var hat = spawnsOf(stage().say("A boy wearing a red hat walks."))[0];
  assert.strictEqual(hat.parts.hat.colour, "red");
  var kite = stage().say("A girl holding a kite comes.");
  assert.ok(kite.spawns.some(function (cmd) { return cmd.type === "hold"; }));
});

test("clauses: There is a girl who is happy. and There are two dogs. bring them on", function () {
  packsOff();
  var r = stage().say("There is a girl who is happy.");
  assert.strictEqual(spawnsOf(r).length, 1);
  assert.strictEqual(spawnsOf(r)[0].face, "happy");
  assert.deepStrictEqual(r.notes, []);
  var two = stage().say("There are two dogs.");
  assert.strictEqual(spawnsOf(two).length, 2);
  assert.deepStrictEqual(two.notes, []);
});

// ---------- deeds done earlier ----------

test("clauses: the dog that barked and the boy who fell are the ones who did it", function () {
  packsOff();
  var s = stage();
  s.say("A dog comes.");
  s.say("A dog comes.");
  s.say("The dog barks.");
  var r = s.say("The dog that barked runs.");
  assert.strictEqual(doer(r), "dog_2");
  s.say("A boy comes.");
  s.say("The boy falls.");
  s.say("A boy comes.");
  assert.strictEqual(doer(s.say("The boy who fell cries.")), "boy_3");
});

test("clauses: a deed nobody did asks which one, and does nothing", function () {
  packsOff();
  var s = stage();
  s.say("A boy comes.");
  var r = s.say("The boy who fell cries.");
  assert.strictEqual(acts(r).length, 0);
  assert.deepStrictEqual(r.notes, ["Which boy? No boy did that yet."]);
  var empty = stage().say("The dog that barked runs.");
  assert.strictEqual(spawnsOf(empty).length, 1, "with no dog there, one comes");
});

test("clauses: the cat that the dog chased is the one chased", function () {
  packsOff();
  var s = stage();
  s.say("A cat comes.");
  s.say("A cat comes.");
  s.say("A dog comes.");
  s.say("The dog chases the cat.");
  var chased = acts(s.say("The dog chases the cat."))[0].target;
  var r = s.say("The cat that the dog chased hides.");
  assert.strictEqual(doer(r), chased);
  s.say("The boy kicks the ball.");
  assert.strictEqual(doer(s.say("The ball that the boy kicked rolls.")), "ball_5");
});

test("clauses: the dancing one is the one who danced, only before the main verb", function () {
  packsOff();
  var s = stage();
  s.say("A girl comes.");
  s.say("A girl comes.");
  s.say("The girl dances.");
  assert.strictEqual(doer(s.say("The girl dancing waves.")), "girl_2");
  // after the verb it is left as before: the girl is looked at, no clause
  var seen = s.say("The boy sees the girl dancing.");
  assert.ok(acts(seen).length >= 1);
});

test("clauses: the deeds of a sentence come back with the result, at most 20 kept by the app", function () {
  packsOff();
  var r = stage().say("The dog chases the cat.");
  assert.strictEqual(r.deeds.length, 1);
  assert.strictEqual(r.deeds[0].verb, "chase");
  assert.strictEqual(r.deeds[0].kind, "dog");
  assert.strictEqual(r.deeds[0].targetKind, "cat");
  var neg = stage().say("The dog does not bark.");
  assert.strictEqual(neg.deeds.length, 0, "not doing it is no deed");
  var w = new SM.World();
  w.apply({ type: "spawn", id: "girl_1", kind: "girl", parts: {}, scale: 1, face: "happy" });
  w.apply({ type: "spawn", id: "kite_2", kind: "kite", parts: {}, scale: 1 });
  w.apply({ type: "hold", id: "girl_1", target: "kite_2" });
  var snap = w.alive().filter(function (x) { return x.id === "girl_1"; })[0];
  assert.strictEqual(snap.holds, "kite");
  assert.strictEqual(snap.face, "happy");
  var kite = w.alive().filter(function (x) { return x.id === "kite_2"; })[0];
  assert.strictEqual(kite.heldByKind, "girl");
});

// ---------- what stays as it was ----------

test("clauses: that as a word before a noun, and who in a question, are left alone", function () {
  packsOff();
  var s = stage();
  s.say("A girl comes.");
  var ask = s.say("The girl asks the boy who is there.");
  var said = acts(ask).filter(function (cmd) { return cmd.verb === "ask"; })[0];
  assert.ok(said && /who is there/i.test(said.text), "the question is asked");
  var r = stage().say("The boy likes that dog.");
  assert.ok(spawnsOf(r).some(function (cmd) { return cmd.kind === "dog"; }));
});

test("clauses: with the five packs on, a clause still picks and pack words still read", function () {
  packsOn();
  var s = stage();
  s.say("A red dragon comes.");
  s.say("A green dragon comes.");
  assert.strictEqual(doer(s.say("The dragon that is green flies.")), "dragon_2");
  s.say("The dragon that is red roars.");
  assert.strictEqual(doer(s.say("The dragon that roared sleeps.")), "dragon_1");
  var beach = stage().say("At the beach, the girl who is happy jumps.");
  assert.ok(beach.actions.some(function (cmd) { return cmd.type === "scene" && cmd.place === "beach"; }));
  assert.strictEqual(acts(beach)[0].verb, "jump");
  packsOff();
});
