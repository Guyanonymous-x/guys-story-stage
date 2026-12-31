// Version 1 world rules: every verb kind, the scene, holding, wearing,
// rules, again, following, riding, and the gentle rules for hurting verbs.
var assert = require("assert");
var SM = globalThis.SM;

function run(world, seconds) {
  var steps = Math.ceil(seconds * 60);
  for (var i = 0; i < steps; i++) world.update(1 / 60);
}
function world() {
  var w = new SM.World();
  var n = 0;
  w.names = {};
  w.say = function (text) {
    var res = SM.parser.parse(text, {
      entities: w.alive(), provisional: {}, names: w.names,
      nextId: function (kind) { return kind + "_" + (++n); }
    }, {});
    (res.names || []).forEach(function (nm) { w.names[nm.name] = nm.id; });
    res.spawns.forEach(function (c) { w.apply(c); });
    w.enqueue(res.actions);
    return res;
  };
  w.until = function (seconds) { for (var i = 0; i < seconds * 60 && w.busy(); i++) w.update(1 / 60); return !w.busy(); };
  w.find = function (kind) { return w.entities.filter(function (e) { return e.kind === kind && e.alive; })[0]; };
  return w;
}

test("v1 world: gaits give their own pose and speed, fly lifts off, swim without water gets wet", function () {
  var w = world();
  w.say("The boy skips to the tree.");
  var poses = {};
  for (var i = 0; i < 600 && w.busy(); i++) { w.update(1 / 60); poses[w.find("boy").pose] = true; }
  assert.ok(poses.skip, "skip pose shown");
  var w2 = world();
  w2.say("The bird flies to the tree.");
  var lifted = false;
  for (var j = 0; j < 600 && w2.busy(); j++) { w2.update(1 / 60); if (w2.find("bird").y < -40) lifted = true; }
  assert.ok(lifted, "the bird went up into the air");
  assert.ok(!w2.busy());
  var w3 = world();
  w3.say("The boy swims.");
  assert.ok(w3.until(10));
  assert.ok(!w3.find("boy").state.wet, "no water: the boy does not get wet");
});

test("v1 world: scene commands set weather and night, wind blows a hat off", function () {
  var w = world();
  w.say("It rains.");
  run(w, 0.2);
  assert.strictEqual(w.weather, "rain");
  w.say("It is night.");
  run(w, 0.2);
  assert.strictEqual(w.night, true);
  w.say("The sun shines.");
  run(w, 0.2);
  assert.strictEqual(w.weather, null);
  var w2 = world();
  w2.say("The boy has a red hat.");
  run(w2, 0.3);
  var boy = w2.find("boy");
  assert.ok(boy.present.hat, "the boy wears a hat");
  w2.say("The wind blows.");
  run(w2, 2);
  assert.ok(!boy.present.hat, "the wind took the hat");
  assert.ok(w2.find("hat"), "the hat is a thing on the stage now");
});

test("v1 world: with a kite holds it, give passes it on, throw and catch, share makes a second helping", function () {
  var w = world();
  w.say("The girl with a kite walks to the boy.");
  var girl = w.find("girl"), kite = w.find("kite");
  assert.strictEqual(kite.heldBy, girl.id);
  assert.ok(w.until(10));
  w.say("The girl gives the kite to the boy.");
  assert.ok(w.until(10));
  assert.strictEqual(kite.heldBy, w.find("boy").id, "the boy holds the kite");
  var w2 = world();
  w2.random = function () { return 0.1; };
  w2.say("The boy throws the ball to the girl.");
  assert.ok(w2.until(12));
  var ball = w2.find("ball");
  assert.ok(ball.alive && Math.abs(ball.x - w2.find("girl").x) < 80, "the ball landed by the girl");
  var w3 = world();
  w3.say("The boy shares the apple with the girl.");
  assert.ok(w3.until(10));
  var apples = w3.entities.filter(function (e) { return e.kind === "apple" && e.alive; });
  assert.strictEqual(apples.length, 2, "two helpings");
});

test("v1 world: push moves a box, open sets its state, dig makes a hole, paint recolours", function () {
  var w = world();
  w.say("The boy pushes the box.");
  var box = w.find("box"), x0 = box.x;
  assert.ok(w.until(12));
  assert.ok(Math.abs(box.x - x0) > 50, "the box moved " + (box.x - x0));
  w.say("The boy opens the box.");
  assert.ok(w.until(10));
  assert.strictEqual(box.state.open, true);
  w.say("The boy digs.");
  assert.ok(w.until(10));
  assert.ok(w.find("hole"), "a hole appeared");
  w.say("The boy paints the box red.");
  assert.ok(w.until(10));
  assert.strictEqual(box.specs.body.colour, "red");
});

test("v1 world: eat removes food, a creature says ouch or stops it, cartoon gulp spits out", function () {
  var w = world();
  w.random = function () { return 0.9; };
  w.say("The monster eats the boy.");
  assert.ok(w.until(12));
  var boy = w.find("boy");
  assert.ok(boy.alive, "the boy is never eaten");
  var w2 = world();
  w2.random = function () { return 0.1; };
  w2.say("The monster eats the boy.");
  var stopped = false;
  for (var i = 0; i < 720 && w2.busy(); i++) { w2.update(1 / 60); if (w2.find("boy").pose === "stop") stopped = true; }
  assert.ok(stopped, "the boy held up a hand");
  var w3 = world();
  w3.settings = function () { return { cartoonGulp: true }; };
  w3.random = function () { return 0.9; };
  w3.say("The monster eats the boy.");
  assert.ok(w3.until(12));
  assert.ok(w3.find("boy").alive, "spat out again");
});

test("v1 world: chase makes the other run away, follow keeps the gap, tag turns it round", function () {
  var w = world();
  w.say("The dog chases the cat.");
  var cat = w.find("cat"), cx = cat.x;
  run(w, 1.5);
  assert.ok(cat.fleeing, "the cat is fleeing");
  assert.ok(Math.abs(cat.x - cx) > 30, "the cat moved");
  run(w, 5);
  assert.ok(!cat.fleeing, "the chase ended");
  var w2 = world();
  w2.say("The duck follows the girl.");
  w2.say("The girl walks to the house.");
  assert.ok(w2.until(15));
  var duck = w2.find("duck"), girl = w2.find("girl");
  assert.ok(Math.abs(duck.x - girl.x) < 200, "the duck kept up, gap " + Math.abs(duck.x - girl.x));
});

test("v1 world: ride mounts the horse and the horse moves, the rider follows", function () {
  var w = world();
  w.say("The boy rides the horse to the tree.");
  assert.ok(w.until(15));
  var boy = w.find("boy"), horse = w.find("horse"), tree = w.find("tree");
  assert.strictEqual(boy.riding, horse.id);
  assert.ok(Math.abs(boy.x - horse.x) < 2, "the boy sits on the horse");
  assert.ok(Math.abs(horse.x - tree.x) < 160, "the horse reached the tree");
  w.say("The boy runs to the house.");
  assert.ok(w.until(15));
  assert.ok(Math.abs(boy.x - horse.x) < 2, "riding, the horse carried him");
});

test("v1 world: when rules fire once, again repeats the last block", function () {
  var w = world();
  w.say("When the dog barked, the cat jumped.");
  // told in the past, the sentence sets the rule and has the dog bark, so the cat jumps right away
  // (present "When the dog barks, ..." waits for the next bark: a standing rule, D79)
  var jumped = false;
  for (var i = 0; i < 600 && w.busy(); i++) { w.update(1 / 60); if (w.find("cat").pose === "jump") jumped = true; }
  assert.ok(jumped, "the cat jumped when the dog barked");
  assert.strictEqual(w.rules.length, 0);
  var w2 = world();
  w2.say("The boy jumps.");
  assert.ok(w2.until(5));
  w2.say("Again.");
  var again = false;
  for (var j = 0; j < 300 && w2.busy(); j++) { w2.update(1 / 60); if (w2.find("boy").pose === "jump") again = true; }
  assert.ok(again, "again jumps again");
});

test("v1 world: turn into keeps the thing but changes its kind, grow and shrink scale, disappear hides", function () {
  var w = world();
  w.say("The frog turns into a prince.");
  var e = w.entities[0];
  assert.ok(w.until(5));
  assert.strictEqual(e.kind, "prince");
  assert.strictEqual(e.family, "biped");
  w.say("The prince grows.");
  assert.ok(w.until(5));
  assert.ok(e.scale > 1.2, "grew to " + e.scale);
  w.say("The prince disappears.");
  assert.ok(w.until(5));
  assert.strictEqual(e.hidden, true);
  w.say("The prince appears.");
  assert.ok(w.until(5));
  assert.strictEqual(e.hidden, false);
});

test("v1 world: fight is only a pillow fight, sorry otherwise; explode is confetti and nothing is lost", function () {
  var w = world();
  var said = [];
  w.onBubble = function (e, text) { said.push(text); };
  w.say("The boy fights the dog.");
  assert.ok(w.until(5));
  assert.ok(said.indexOf(SM.SAFE_LINE) >= 0, "the safe line was said");
  var w2 = world();
  w2.say("The rock explodes.");
  assert.ok(w2.until(5));
  assert.ok(w2.find("rock").alive && !w2.find("rock").hidden, "the rock is back");
});

test("v1 world: say shows the words, sound verbs use the animal's sound, names stick", function () {
  var w = world();
  var said = [];
  w.onBubble = function (e, text) { said.push(text); };
  w.say("The boy says I like cake.");
  assert.ok(w.until(5));
  assert.strictEqual(said[0], "I like cake");
  w.say("The cow roars.");
  assert.ok(w.until(5));
  assert.ok(/MOO/i.test(said[said.length - 1]), "a cow says moo, said " + said[said.length - 1]);
  w.say("Rex is a dog.");
  run(w, 0.2);
  var rex = w.find("dog");
  w.say("Rex jumps.");
  var jumped = false;
  for (var i = 0; i < 300 && w.busy(); i++) { w.update(1 / 60); if (rex.pose === "jump") jumped = true; }
  assert.ok(jumped, "Rex is the dog");
});

test("v1 world: garments change, a dress replaces shirt and pants, shorts and skirts are styles, take off drops it", function () {
  var w = world();
  w.say("The boy wears a dress.");
  var boy = w.find("boy");
  assert.ok(boy.present.dress, "the boy has a dress on");
  assert.ok(!boy.present.shirt && !boy.present.pants, "the shirt and pants came off");
  w.say("The boy is wearing a blue shirt and green shorts.");
  run(w, 0.3);
  assert.ok(boy.present.shirt && boy.present.pants && !boy.present.dress, "shirt and shorts on, dress off");
  assert.strictEqual(boy.specs.pants.style, "shorts");
  assert.strictEqual(boy.specs.shirt.colour, "blue");
  w.say("The boy puts on a red coat.");
  assert.ok(w.until(8));
  assert.ok(boy.present.coat, "the coat is on");
  assert.strictEqual(boy.specs.coat.colour, "red");
  assert.ok(!w.find("coat"), "no loose coat on the stage");
  w.say("The boy takes off the coat.");
  assert.ok(w.until(8));
  assert.ok(!boy.present.coat, "the coat is off");
  assert.ok(w.find("coat"), "the coat lies on the stage");
  var w2 = world();
  w2.say("The girl puts on a skirt.");
  assert.ok(w2.until(8));
  var girl = w2.find("girl");
  assert.strictEqual(girl.specs.dress.style, "skirt");
  assert.ok(girl.present.shirt, "a skirt keeps a shirt on");
});

test("v1 world: people get a drawn skin tone, a typed colour wins, replays keep the same tones, I stays the same", function () {
  var w = world();
  var seq = [0.95, 0.1, 0.05, 0.5, 0.3, 0.7];
  var i = 0;
  w.random = function () { return seq[(i++) % seq.length]; };
  w.say("The boy jumps.");
  var boy = w.find("boy");
  assert.strictEqual(boy.tone.skin, "black");
  assert.strictEqual(boy.colours.skin, SM.colours.naturalSkin.black);
  w.say("The pale girl with red hair waves.");
  var girl = w.find("girl");
  assert.strictEqual(girl.colours.skin, SM.colours.naturalSkin.pale);
  assert.strictEqual(girl.colours.hair, SM.colours.naturalHair.red);
  var tones = JSON.parse(JSON.stringify(w.tones));
  w.reset();
  assert.deepStrictEqual(w.tones, tones, "a replay keeps the tones");
  var w2 = world();
  w2.say("I jump.");
  w2.say("I run.");
  var mes = w2.entities.filter(function (e) { return e.isMe; });
  assert.ok(mes.length >= 1);
  mes.forEach(function (m) { assert.strictEqual(m.tone.skin, w2.tones.me.skin); });
});

test("v1 world: a named child keeps the name, with her look, clothes and pronoun", function () {
  var w = world();
  var res = w.say("Sally is a white girl with red hair.");
  assert.strictEqual(res.names.length, 1);
  var sally = w.find("girl");
  assert.strictEqual(sally.colours.skin, SM.colours.naturalSkin.white);
  assert.strictEqual(sally.colours.hair, SM.colours.naturalHair.red);
  w.say("Sally is wearing a blue shirt and green shorts.");
  run(w, 0.3);
  assert.strictEqual(sally.specs.shirt.colour, "blue");
  assert.strictEqual(sally.specs.pants.style, "shorts");
  w.say("She is dancing.");
  var danced = false;
  for (var i = 0; i < 300 && w.busy(); i++) { w.update(1 / 60); if (sally.pose === "dance") danced = true; }
  assert.ok(danced, "she danced");
  w.say("The kid waves.");
  var kid = w.find("kid");
  w.say("They jump.");
  var jumped = false;
  for (var j = 0; j < 400 && w.busy(); j++) { w.update(1 / 60); if (kid.pose === "jump") jumped = true; }
  assert.ok(jumped, "they is the kid");
});
