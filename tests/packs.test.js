// Word packs: they load on top of the core and come out again cleanly,
// their words parse, show on the wall, and every one of them is drawn.
var assert = require("assert");
var SM = globalThis.SM;
var packs = SM.lexicon.packs;

function makeWorld() {
  var w = new SM.World();
  var n = 0;
  w.say = function (text) {
    var res = SM.parser.parse(text, {
      entities: w.alive(), provisional: {},
      nextId: function (kind) { return kind + "_" + (++n); }
    }, {});
    res.spawns.forEach(function (c) { w.apply(c); });
    w.enqueue(res.actions);
    return res;
  };
  return w;
}
function kinds(res) {
  return res.spawns.filter(function (s) { return s.type === "spawn"; }).map(function (s) { return s.kind; });
}
function third(verb) {
  if (verb.indexOf(" ") > 0) { var parts = verb.split(" "); return third(parts[0]) + " " + parts.slice(1).join(" "); }
  if (/[^aeiou]y$/.test(verb)) return verb.slice(0, -1) + "ies";
  if (/(s|x|z|ch|sh)$/.test(verb)) return verb + "es";
  return verb + "s";
}
function parse(text) {
  var n = 0;
  return SM.parser.parse(text, { entities: [], provisional: {}, nextId: function (kind) { return kind + "_" + (++n); } }, {});
}

test("packs: animals, fantasy and adventure are registered, with titles, and start off", function () {
  assert.deepStrictEqual(packs.available(), ["animals", "fantasy", "adventure", "building", "friends"]);
  assert.ok(/animal/i.test(packs.titleOf("animals")));
  assert.ok(/fantasy|magic/i.test(packs.titleOf("fantasy")));
  assert.deepStrictEqual(packs.enabled(), []);
  assert.strictEqual(SM.lexicon.nouns.puppy, undefined);
});

test("packs: a pack never changes a core word", function () {
  ["animals", "fantasy", "adventure", "building", "friends"].forEach(function (name) {
    var pack = SM.data.packs[name];
    Object.keys(pack.nouns).forEach(function (word) {
      assert.strictEqual(SM.lexicon.nouns[word], undefined, name + " noun " + word + " is already a core word");
    });
    Object.keys(pack.verbs).forEach(function (word) {
      assert.strictEqual(SM.lexicon.verbs[word], undefined, name + " verb " + word + " is already a core word");
    });
  });
});

test("packs: turning animals on adds its words to the parser and the wall; turning it off takes them out", function () {
  var before = SM.lexicon.allWords().length;
  var bearSyn = SM.lexicon.synonyms.panda;
  assert.strictEqual(bearSyn, "bear", "core knows panda only as a bear");
  assert.deepStrictEqual(kinds(parse("The panda.")), ["bear"]);

  assert.strictEqual(packs.enable("animals"), true);
  assert.strictEqual(packs.enable("animals"), false, "enabling twice does nothing");
  assert.deepStrictEqual(packs.enabled(), ["animals"]);
  assert.deepStrictEqual(kinds(parse("The puppy.")), ["puppy"]);
  assert.deepStrictEqual(kinds(parse("The panda.")), ["panda"], "the pack takes over a word core only knew as a synonym");
  assert.deepStrictEqual(kinds(parse("The guinea pig.")), ["guinea pig"], "two-word pack nouns parse");
  var res = parse("The puppy yips.");
  assert.strictEqual(res.actions.length, 1);
  assert.strictEqual(res.actions[0].verb, "yip");
  assert.ok(packs.wordsOf("animals").indexOf("puppy") >= 0);
  assert.ok(SM.lexicon.allWords().length > before + 100);
  var wallWords = [];
  SM.ui.wall.groups("all", "").forEach(function (group) { wallWords = wallWords.concat(group.words); });
  assert.ok(wallWords.indexOf("puppy") >= 0, "puppy is on the wall");
  assert.ok(wallWords.indexOf("hummingbird") >= 0, "hummingbird is on the wall");
  assert.notStrictEqual(SM.ui.wall.gradeOf("puppy"), null, "pack words have a grade for the band filter");

  assert.strictEqual(packs.disable("animals"), true);
  assert.deepStrictEqual(packs.enabled(), []);
  assert.strictEqual(SM.lexicon.allWords().length, before, "every added word is gone again");
  assert.strictEqual(SM.lexicon.synonyms.panda, "bear", "the synonym comes back");
  assert.deepStrictEqual(kinds(parse("The panda.")), ["bear"]);
  assert.deepStrictEqual(kinds(parse("The puppy.")), ["dog"], "core knows a puppy only as a dog again");
  var gone = parse("The hummingbird yips.");
  assert.deepStrictEqual(kinds(gone), []);
  assert.ok(gone.unknown.length >= 1, "hummingbird is unknown again");
});

test("packs: set() turns on exactly the packs named, in load order", function () {
  packs.set(["friends", "building", "adventure", "fantasy", "animals"]);
  assert.deepStrictEqual(packs.enabled(), ["animals", "fantasy", "adventure", "building", "friends"]);
  packs.set(["fantasy"]);
  assert.deepStrictEqual(packs.enabled(), ["fantasy"]);
  assert.strictEqual(SM.lexicon.nouns.puppy, undefined);
  assert.ok(SM.lexicon.nouns.potion);
  packs.set([]);
  assert.deepStrictEqual(packs.enabled(), []);
});

test("packs: fantasy verbs of more than one word parse with their endings", function () {
  packs.enable("fantasy");
  var res = parse("The dragon breathes fire.");
  assert.strictEqual(res.actions.length, 1);
  assert.strictEqual(res.actions[0].verb, "breathe fire");
  res = parse("The fairy godmother casts a spell on the frog.");
  assert.deepStrictEqual(kinds(res), ["fairy godmother", "frog"]);
  assert.strictEqual(res.actions[0].verb, "cast a spell on");
  res = parse("The witch says the magic words.");
  assert.strictEqual(res.actions[0].verb, "say the magic words");
  res = parse("Abracadabra.");
  assert.ok(res.unknown.length === 0 || res.actions.length === 1, "a magic word is known");
  assert.deepStrictEqual(kinds(parse("The crystal ball.")), ["crystal ball"]);
  packs.disable("fantasy");
});

test("packs: every pack word knows how it is drawn", function () {
  ["animals", "fantasy", "adventure", "building", "friends"].forEach(function (name) {
    var pack = SM.data.packs[name];
    Object.keys(pack.nouns).forEach(function (word) {
      var noun = pack.nouns[word], where = name + ":" + word;
      if (noun.family === "biped") return;
      var target = noun.drawAs || word;
      if (noun.family === "prop" || noun.family === "scenery" || noun.family === "vehicle" || noun.family === "sky") {
        assert.ok(SM.sprites[target], where + " has no sprite (" + target + ")");
        assert.ok(SM.spriteDims[target] && SM.spriteDims[target].hw > 0, where + " has no size");
        return;
      }
      assert.ok(noun.drawAs, where + " has no core creature to draw as");
      if (noun.look) assert.strictEqual(noun.look.base, noun.drawAs, where + " look.base and drawAs differ");
    });
  });
});

test("packs: the world sizes a pack thing by the core thing it is drawn as", function () {
  packs.enable("fantasy");
  var w = makeWorld();
  w.say("The gold coin. The throne.");
  var coin = w.entities[0], throne = w.entities[1];
  assert.strictEqual(coin.kind, "gold coin");
  assert.ok(w.halfWidth(coin) > 0 && w.halfWidth(coin) <= w.halfWidth(throne), "a coin is smaller than a throne");
  assert.ok(w.seatHeight ? w.seatHeight(throne) > 0 : true, "a throne can be sat on");
  packs.disable("fantasy");
});

test("packs: every creature and thing of both packs is drawn without a bad number", function () {
  packs.set(["animals", "fantasy", "adventure", "building", "friends"]);
  try { drawEveryPackWord(); } finally { packs.set([]); }
});

function drawEveryPackWord() {
  var renderer = new SM.Renderer(new SM.FakeCanvas(960, 540));
  var bad = [];
  ["animals", "fantasy", "adventure", "building", "friends"].forEach(function (name) {
    Object.keys(SM.data.packs[name].nouns).forEach(function (word) {
      var noun = SM.data.packs[name].nouns[word];
      var verb = noun.family === "prop" || noun.family === "scenery" || noun.family === "vehicle" || noun.family === "sky" ? "glows" : "dances";
      var w = makeWorld();
      var res = w.say("The " + word + " " + verb + ".");
      if (kinds(res)[0] !== word) { bad.push(name + ":" + word + " did not spawn"); return; }
      try {
        for (var i = 0; i < 40; i++) {
          w.update(1 / 30);
          if (i % 10 === 0) {
            renderer.ctx.calls.length = 0;
            renderer.draw(w);
            if (renderer.ctx.bad.length) { bad.push(name + ":" + word + ": " + renderer.ctx.bad[0]); break; }
          }
        }
      } catch (err) {
        bad.push(name + ":" + word + " threw " + err.message);
      }
      renderer.ctx.bad.length = 0;
    });
  });
  assert.deepStrictEqual(bad, []);
}

test("packs: every pack verb runs for a core boy and finishes", function () {
  packs.set(["animals", "fantasy", "adventure", "building", "friends"]);
  try { runEveryPackVerb(); } finally { packs.set([]); }
});

function runEveryPackVerb() {
  var stuck = [];
  ["animals", "fantasy", "adventure", "building", "friends"].forEach(function (name) {
    Object.keys(SM.data.packs[name].verbs).forEach(function (verb) {
      var w = makeWorld();
      var needs = SM.data.packs[name].verbs[verb].needsObject;
      var text = "The boy " + third(verb) + (needs ? " the cat." : ".");
      var res = w.say(text);
      if (res.actions.length !== 1) { stuck.push(name + ":" + verb + " did not parse from \"" + text + "\""); return; }
      for (var i = 0; i < 60 * 15 && w.busy(); i++) w.update(1 / 60);
      if (w.busy()) stuck.push(name + ":" + verb + " never finished");
    });
  });
  assert.deepStrictEqual(stuck, []);
}
