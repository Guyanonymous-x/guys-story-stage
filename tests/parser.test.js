var assert = require("assert");
var SM = globalThis.SM;

function ctx(entities, provisional) {
  var n = 0;
  return {
    entities: entities || [],
    provisional: provisional || {},
    nextId: function (kind) { return kind + "_" + (++n); }
  };
}
function parse(text, c, opts) { return SM.parser.parse(text, c || ctx(), opts || {}); }
function spawnsOf(r) { return r.spawns.filter(function (s) { return s.type === "spawn"; }); }
function kinds(r) { return spawnsOf(r).map(function (s) { return s.kind; }); }

test("a boy appears", function () {
  var r = parse("The boy.");
  assert.deepStrictEqual(kinds(r), ["boy"]);
  assert.strictEqual(r.actions.length, 0);
});

test("the boy walks to the tree: two spawns and a move", function () {
  var r = parse("The boy walks to the tree.");
  assert.deepStrictEqual(kinds(r), ["boy", "tree"]);
  assert.strictEqual(r.actions.length, 1);
  assert.strictEqual(r.actions[0].type, "move");
  assert.strictEqual(r.actions[0].gait, "walk");
  assert.strictEqual(r.actions[0].to.target, spawnsOf(r)[1].id);
});

test("he eats the apple: pronoun finds the boy, apple spawns, act with target", function () {
  var c = ctx([{ id: "boy_1", kind: "boy", gender: "m", person: true, scale: 1 }]);
  var r = parse("He eats the apple.", c);
  assert.deepStrictEqual(kinds(r), ["apple"]);
  assert.strictEqual(r.actions[0].type, "act");
  assert.strictEqual(r.actions[0].verb, "eat");
  assert.strictEqual(r.actions[0].id, "boy_1");
  assert.strictEqual(r.actions[0].target, spawnsOf(r)[0].id);
});

test("the dog is reused when one exists, a dog makes a new one", function () {
  var c = ctx([{ id: "dog_1", kind: "dog", gender: "n", animal: true, scale: 1 }]);
  var r1 = parse("The dog runs.", c);
  assert.strictEqual(spawnsOf(r1).length, 0);
  assert.strictEqual(r1.actions[0].id, "dog_1");
  var r2 = parse("A dog runs.", c);
  assert.strictEqual(spawnsOf(r2).length, 1);
});

test("a boy in a green shirt colours the shirt only", function () {
  var r = parse("A boy in a green shirt walks.");
  var s = spawnsOf(r)[0];
  assert.strictEqual(s.kind, "boy");
  assert.strictEqual(s.parts.shirt.colour, "green");
  assert.strictEqual(s.parts.skin, undefined);
});

test("a green boy in a shirt colours the skin", function () {
  var r = parse("A green boy in a shirt walks.");
  var s = spawnsOf(r)[0];
  assert.strictEqual(s.parts.skin.colour, "green");
  assert.strictEqual(s.parts.shirt.colour, undefined);
  assert.strictEqual(s.parts.shirt.present, true);
});

test("light green and dark green shirts are different shades on the shirt", function () {
  var a = spawnsOf(parse("A boy in a light green shirt."))[0];
  var b = spawnsOf(parse("A boy in a dark green shirt."))[0];
  assert.strictEqual(a.parts.shirt.shade, "light");
  assert.strictEqual(b.parts.shirt.shade, "dark");
  var ha = SM.colours.resolve("green", "light", "shirt");
  var hb = SM.colours.resolve("green", "dark", "shirt");
  assert.notStrictEqual(ha, hb);
});

test("a boy with green hair colours the hair; natural blonde stays natural", function () {
  var r = parse("A boy with green hair.");
  assert.strictEqual(spawnsOf(r)[0].parts.hair.colour, "green");
  var blonde = SM.colours.resolve("blonde", null, "hair");
  assert.strictEqual(blonde, SM.colours.naturalHair.blonde);
  var greenHair = SM.colours.resolve("green", null, "hair");
  assert.strictEqual(greenHair, SM.colours.cartoon.green);
});

test("the girl's blue dress binds through the possessive", function () {
  var r = parse("The girl's blue dress.");
  assert.strictEqual(spawnsOf(r)[0].kind, "girl");
  assert.strictEqual(spawnsOf(r)[0].parts.dress.colour, "blue");
});

test("a big dog in a tiny red hat: size on the dog, colour on the hat", function () {
  var s = spawnsOf(parse("A big dog in a tiny red hat."))[0];
  assert.strictEqual(s.scale, 1.4);
  assert.strictEqual(s.parts.hat.colour, "red");
});

test("synonyms: the puppy sprints to the home", function () {
  var r = parse("The puppy sprints to the home.");
  assert.deepStrictEqual(kinds(r), ["dog", "house"]);
  assert.strictEqual(r.actions[0].gait, "run");
});

test("past tense: the boy ate the apple", function () {
  var r = parse("The boy ate the apple.");
  assert.strictEqual(r.actions[0].verb, "eat");
});

test("regular past and ing: walked, hopping, danced", function () {
  assert.strictEqual(SM.parser.lookup("walked").word, "walk");
  assert.strictEqual(SM.parser.lookup("hopping").word, "hop");
  assert.strictEqual(SM.parser.lookup("danced").word, "dance");
  assert.strictEqual(SM.parser.lookup("hugs").word, "hug");
  assert.strictEqual(SM.parser.lookup("hugged").word, "hug");
  assert.strictEqual(SM.parser.lookup("cuddles").word, "hug");
  assert.strictEqual(SM.parser.lookup("kiss").unknown, true);
});

test("plural nouns make a group of three", function () {
  var r = parse("The dogs run.");
  assert.strictEqual(spawnsOf(r).length, 3);
  assert.strictEqual(r.actions[0].type, "parallel");
  assert.strictEqual(r.actions[0].items.length, 3);
});

test("two cats makes two", function () {
  var r = parse("Two cats sleep.");
  assert.strictEqual(spawnsOf(r).length, 2);
});

test("misspelling is corrected and reported, text untouched", function () {
  var r = parse("The boy jumpd.");
  assert.strictEqual(r.actions[0].verb, "jump");
  assert.strictEqual(r.corrections.length, 1);
  assert.strictEqual(r.corrections[0].from, "jumpd");
  var r2 = parse("The elefant runs.");
  assert.strictEqual(r2.corrections[0].to, "elephant");
  var r3 = parse("The boy glorphulates.");
  assert.ok(r3.unknown.indexOf("glorphulates") >= 0);
});

test("unknown word is reported without crashing", function () {
  var r = parse("The boy zorps the apple.");
  assert.deepStrictEqual(r.unknown, ["zorps"]);
  assert.deepStrictEqual(kinds(r), ["boy", "apple"]);
});

test("group subject: the boy and the dog walk to the house", function () {
  var r = parse("The boy and the dog walk to the house.");
  assert.deepStrictEqual(kinds(r), ["boy", "dog", "house"]);
  assert.strictEqual(r.actions[0].type, "parallel");
  assert.strictEqual(r.actions[0].items.length, 2);
});

test("two clauses: the boy walks and the dog runs", function () {
  var r = parse("The boy walks and the dog runs.");
  assert.strictEqual(r.actions.length, 2);
  assert.strictEqual(r.actions[0].gait, "walk");
  assert.strictEqual(r.actions[1].gait, "run");
});

test("one subject two verbs: the boy jumps and dances", function () {
  var r = parse("The boy jumps and dances.");
  assert.strictEqual(r.actions.length, 2);
  assert.strictEqual(r.actions[0].id, r.actions[1].id);
});

test("adverbs: runs quickly, again repeats", function () {
  var r = parse("The boy runs quickly to the tree.");
  assert.strictEqual(r.actions[0].speed, 1.8);
  var r2 = parse("The boy jumps again.");
  assert.strictEqual(r2.actions.length, 2);
});

test("pick up as one word, put down", function () {
  var r = parse("The girl picks up the ball.");
  assert.strictEqual(r.actions[0].verb, "pick up");
  var r2 = parse("She puts down the ball.", ctx([{ id: "girl_1", kind: "girl", gender: "f", person: true, scale: 1 }]));
  assert.strictEqual(r2.actions[0].verb, "put down");
});

test("the cat is happy sets a face; the dog is big sets scale", function () {
  var r = parse("The cat is happy.");
  var set = r.actions[0];
  assert.strictEqual(set.type, "set");
  assert.strictEqual(set.face, "happy");
  var r2 = parse("The dog is big.");
  assert.strictEqual(r2.actions[0].scale, 1.4);
});

test("partial typing: a boy spawns once the word is complete", function () {
  var c = ctx();
  var r1 = parse("A bo", c, { partial: true });
  assert.strictEqual(spawnsOf(r1).length, 0);
  var r2 = parse("A boy ", c, { partial: true });
  assert.strictEqual(spawnsOf(r2).length, 1);
  var id = spawnsOf(r2)[0].id;
  assert.strictEqual(r2.provisional["0:0"], id);
  // the next keystrokes keep the same entity
  c.entities = [{ id: id, kind: "boy", gender: "m", person: true, scale: 1 }];
  c.provisional = r2.provisional;
  var r3 = parse("A boy walks to the ", c, { partial: true });
  assert.strictEqual(spawnsOf(r3)[0].id, id);
  assert.strictEqual(r3.actions.length, 0);
  var r4 = parse("A boy walks to the tree.", c, {});
  assert.strictEqual(spawnsOf(r4)[0].id, id);
  assert.strictEqual(r4.actions[0].to.target, spawnsOf(r4)[1].id);
});

test("pronoun with nobody known gives a note, not a crash", function () {
  var r = parse("He runs.");
  assert.ok(r.notes.length > 0);
  assert.strictEqual(r.actions.length, 0);
});

test("her as determiner and as pronoun", function () {
  var c = ctx([{ id: "girl_1", kind: "girl", gender: "f", person: true, scale: 1 },
               { id: "boy_1", kind: "boy", gender: "m", person: true, scale: 1 }]);
  var r = parse("The boy hugs her.", c);
  assert.strictEqual(r.actions[0].target, "girl_1");
  var r2 = parse("Her red hat.", c);
  assert.strictEqual(spawnsOf(r2).length, 1);
  assert.strictEqual(spawnsOf(r2)[0].kind, "hat");
});

test("the sun and a cloud spawn in the sky", function () {
  var r = parse("The sun and a cloud.");
  assert.deepStrictEqual(kinds(r), ["sun", "cloud"]);
});

test("rude words are starred in the program's messages, never in the story", function () {
  var mask = SM.lexicon.maskRude;
  assert.strictEqual(mask("shit"), "s**t");
  assert.strictEqual(mask("Shit"), "S**t");
  assert.strictEqual(mask("penis"), "p***s");
  assert.strictEqual(mask("ship"), "ship");
  assert.strictEqual(mask("hello"), "hello");
  var c = ctx(); c.strict = ["the", "boy", "jumps"];
  var r = parse("The shit boy jumps.", c);
  assert.ok(r.notes.join(" ").indexOf("s**t") >= 0, "the strict note stars it: " + r.notes.join(" "));
  assert.ok(r.notes.join(" ").indexOf("shit") < 0);
});

test("gets mad at the boy is a feeling shown to him, not a pick-up (D46)", function () {
  var c = ctx([{ id: "boy_1", kind: "boy", gender: "m", person: true, scale: 1 },
               { id: "girl_2", kind: "girl", gender: "f", person: true, scale: 1 }]);
  var r = parse("The girl gets mad at the boy.", c);
  var items = r.actions[0].type === "parallel" ? r.actions[0].items : r.actions;
  var verbs = items.map(function (i) { return i.verb || i.type; });
  assert.ok(verbs.indexOf("pick up") < 0, "nobody is picked up: " + verbs.join(","));
  assert.ok(verbs.indexOf("move") < 0, "nobody walks over: " + verbs.join(","));
  var set = items.filter(function (i) { return i.type === "set"; })[0];
  assert.strictEqual(set.face, "angry");
  var feel = items.filter(function (i) { return i.verb === "feel"; })[0];
  assert.strictEqual(feel.id, "girl_2");
  assert.strictEqual(feel.target, "boy_1");
});

test("makes the girl sad changes her face; nothing is built (D46)", function () {
  var c = ctx([{ id: "boy_1", kind: "boy", gender: "m", person: true, scale: 1 },
               { id: "girl_2", kind: "girl", gender: "f", person: true, scale: 1 }]);
  var r = parse("The boy makes the girl sad.", c);
  assert.strictEqual(r.actions.length, 1);
  assert.strictEqual(r.actions[0].verb, "feel");
  assert.strictEqual(r.actions[0].id, "girl_2");
  assert.strictEqual(r.actions[0].face, "sad");
  assert.strictEqual(r.actions[0].target, "boy_1");
  // a thing is still made
  var r2 = parse("The boy makes a cake.", c);
  assert.strictEqual(r2.actions[0].verb, "build");
});

test("becomes sad, gets very big, turns red: changes, while gets the rock still picks it up (D46)", function () {
  var c = ctx([{ id: "boy_1", kind: "boy", gender: "m", person: true, scale: 1 }]);
  var r = parse("The boy becomes sad.", c);
  var items = r.actions[0].type === "parallel" ? r.actions[0].items : r.actions;
  assert.strictEqual(items.filter(function (i) { return i.type === "set"; })[0].face, "sad");
  assert.deepStrictEqual(r.notes, []);
  var r2 = parse("The boy gets very big.", c);
  assert.strictEqual(r2.actions[0].type, "set");
  assert.ok(r2.actions[0].scale > 1.5);
  var r3 = parse("The boy turns red.", c);
  assert.strictEqual(r3.actions[0].type, "set");
  var r4 = parse("The boy gets the rock.", c);
  assert.strictEqual(r4.actions[0].verb, "pick up");
});

// "and" chains things and sentences (D50)

function flat(r) {
  var out = [];
  r.actions.forEach(function (a) { if (a.type === "parallel") out = out.concat(a.items); else out.push(a); });
  return out;
}

test("and between two things: the boy ate the apple and orange eats both at once (D50)", function () {
  var r = parse("The boy ate the apple and orange.");
  assert.deepStrictEqual(kinds(r), ["boy", "apple", "orange"]);
  assert.strictEqual(r.actions.length, 1);
  assert.strictEqual(r.actions[0].type, "parallel");
  var targets = r.actions[0].items.map(function (i) { return i.target; });
  assert.deepStrictEqual(targets, [spawnsOf(r)[1].id, spawnsOf(r)[2].id]);
});

test("a comma list of things: the apple, the orange and the banana (D50)", function () {
  var r = parse("The boy eats the apple, the orange and the banana.");
  assert.deepStrictEqual(kinds(r), ["boy", "apple", "orange", "banana"]);
  assert.strictEqual(flat(r).filter(function (a) { return a.verb === "eat"; }).length, 3);
});

test("a comma list of doers: the boy, the girl and the dog dance together (D50)", function () {
  var r = parse("The boy, the girl and the dog dance.");
  assert.deepStrictEqual(kinds(r), ["boy", "girl", "dog"]);
  assert.strictEqual(r.actions[0].type, "parallel");
  assert.strictEqual(r.actions[0].items.length, 3);
});

test("and the dog runs is a new sentence, not one more thing eaten (D50)", function () {
  var r = parse("The boy eats the apple and the dog runs.");
  assert.strictEqual(r.actions.length, 2);
  assert.strictEqual(r.actions[0].verb, "eat");
  assert.strictEqual(r.actions[1].gait, "run");
});

test("throws the ball at the girl and the dog: once at each (D50)", function () {
  var r = parse("The boy throws the ball at the girl and the dog.");
  assert.deepStrictEqual(kinds(r), ["boy", "ball", "girl", "dog"]);
  var throws = flat(r).filter(function (a) { return a.verb === "throw"; });
  assert.strictEqual(throws.length, 2);
  assert.deepStrictEqual(throws.map(function (a) { return a.other; }), [spawnsOf(r)[2].id, spawnsOf(r)[3].id]);
});

test("says hello to the girl and the dog: once to each (D50)", function () {
  var r = parse("The boy says hello to the girl and the dog.");
  var says = flat(r).filter(function (a) { return a.verb === "say"; });
  assert.strictEqual(says.length, 2);
  assert.notStrictEqual(says[0].target, says[1].target);
});

test("walks to the tree and the house: one place after the other (D50)", function () {
  var r = parse("The boy walks to the tree and the house.");
  assert.strictEqual(r.actions.length, 2);
  assert.strictEqual(r.actions[0].to.target, spawnsOf(r)[1].id);
  assert.strictEqual(r.actions[1].to.target, spawnsOf(r)[2].id);
});

test("the girl chased the boy and the boy ran away: both at the same time (D50)", function () {
  var r = parse("The girl chased the boy and the boy ran away.");
  assert.strictEqual(r.actions.length, 1);
  assert.strictEqual(r.actions[0].type, "parallel");
  assert.strictEqual(r.actions[0].items[0].verb, "chase");
  assert.strictEqual(r.actions[0].items[1].to.dir, "away");
});

test("the boy hugs the girl and the girl smiles: a deed and its answer play together (D50)", function () {
  var r = parse("The boy hugs the girl and the girl smiles.");
  assert.strictEqual(r.actions.length, 1);
  assert.strictEqual(r.actions[0].type, "parallel");
});

test("unrelated sentences joined with and still take turns (D50)", function () {
  var r = parse("The boy eats the apple and he throws the orange at the girl.");
  assert.strictEqual(r.actions.length, 2);
  assert.strictEqual(r.actions[0].verb, "eat");
  assert.strictEqual(r.actions[1].verb, "throw");
});

test("and then: the boy kicks the ball and then the girl kicks it (D50)", function () {
  var r = parse("The boy kicks the ball and then the girl kicks it.");
  assert.deepStrictEqual(r.unknown, []);
  assert.strictEqual(r.actions.length, 2);
  assert.strictEqual(r.actions[1].verb, "kick");
  assert.strictEqual(r.actions[1].target, spawnsOf(r)[1].id);
  var r2 = parse("The boy runs and then jumps.");
  assert.strictEqual(r2.actions.length, 2);
  assert.strictEqual(r2.actions[1].verb, "jump");
});

test("it is the thing, never the one doing the deed: the dog catches the ball (D50)", function () {
  var r = parse("The boy throws the ball and the dog catches it.");
  var catches = flat(r).filter(function (a) { return a.verb === "catch"; })[0];
  assert.strictEqual(catches.id, spawnsOf(r)[2].id);
  assert.strictEqual(catches.target, spawnsOf(r)[1].id);
  var r2 = parse("The ball rolls and the dog chases it.");
  var chase = flat(r2).filter(function (a) { return a.verb === "chase"; })[0];
  assert.strictEqual(chase.target, spawnsOf(r2)[0].id);
});

test("wearing a red hat and blue shoes is still one outfit, not two deeds (D50)", function () {
  var r = parse("The girl is wearing a red hat and blue shoes.");
  assert.deepStrictEqual(r.unknown, []);
  assert.ok(r.actions.every(function (a) { return a.type !== "parallel"; }));
});
