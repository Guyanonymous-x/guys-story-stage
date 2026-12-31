// Water to swim in (D63). Dave: "for all the swimming/paddling etc charasters
// do, there should be water - a pond, a pool - something that can be added they
// swim in." With no water on the stage a swimmer says "I wish there was a pond
// to swim in."; naming the water in the next sentence adds it and the swim
// happens in it. "pool" is a core water word.
var assert = require("assert");
var SM = globalThis.SM;

function world() {
  var w = new SM.World();
  var count = 0, sentence = 0;
  w.names = {};
  w.random = function () { return 0; };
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
  w.find = function (kind) { return w.entities.filter(function (ent) { return ent.alive && ent.kind === kind; })[0]; };
  w.bubbleText = function (e) { var b = (w.bubbles || []).filter(function (x) { return x.id === e.id; })[0]; return b ? b.text : null; };
  return w;
}

var WISH = "I wish there was a pond to swim in.";

test("water: a swimmer with no water on the stage wishes for a pond, always on", function () {
  var w = world();
  w.say("The boy is here.");
  var boy = w.find("boy");
  var wished = false;
  w.say("The boy swims.");
  for (var i = 0; i < 6 * 60 && w.busy(); i++) {
    w.update(1 / 60);
    if (w.bubbleText(boy) === WISH) wished = true;
  }
  assert.ok(wished, "the wish was said");
  assert.strictEqual(boy.pose, "stand");
  assert.ok(!boy.state.wet, "no water, so not wet");
  assert.ok(!w.find("pond"), "no pond appears by itself");

  var w2 = world();
  w2.settings = function () { return { surprises: false }; };
  w2.say("The girl is here.");
  var girl = w2.find("girl");
  var wished2 = false;
  w2.say("The girl swims.");
  for (var j = 0; j < 6 * 60 && w2.busy(); j++) { w2.update(1 / 60); if (w2.bubbleText(girl) === WISH) wished2 = true; }
  assert.ok(wished2, "the wish is said with Surprises off too");
});

test("water: naming the water in the next sentence adds it and the swim happens in it", function () {
  var w = world();
  w.say("The boy is here.");
  w.say("The boy swims.");
  w.until(6);
  var boy = w.find("boy");
  w.say("The boy swims in the pond.");
  var pond = w.find("pond");
  assert.ok(pond, "the pond is added by the sentence");
  w.until(10);
  assert.strictEqual(boy.pose, "swim");
  assert.strictEqual(boy.inWaterId, pond.id);
});

test("water: a pool is water and a swimmer finds it without naming it", function () {
  var w = world();
  var res = w.say("There is a pool to swim in.");
  var pool = w.find("pool");
  assert.ok(pool, "There is a pool puts a pool on the stage");
  assert.ok(pool.def.water, "a pool is water");
  w.say("The dog is here.");
  var dog = w.find("dog");
  w.say("The dog swims.");
  w.until(10);
  assert.strictEqual(dog.pose, "swim");
  assert.strictEqual(dog.inWaterId, pool.id);
  assert.ok(SM.sprites.pool && SM.spriteDims.pool, "the pool has a drawing");
  var def = SM.lexicon.lookup ? SM.lexicon.lookup("swimming pool") : null;
  if (def) assert.strictEqual(def.word || def.kind, "pool");
  void res;
});
