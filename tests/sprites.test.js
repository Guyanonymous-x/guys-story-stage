// Every noun without a rig has a sprite and dims, and every sprite draws.
var fs = require("fs");
var path = require("path");
var assert = require("assert");

var SPRITE_HEADINGS = ["Food", "Things you can carry", "Things you ride or drive",
                       "Furniture and house things", "Places and scenery", "Sky and weather",
                       "Clothes and worn things"];
// drawn by renderer.js itself
var CORE = { apple: 1, ball: 1, box: 1, rock: 1, flower: 1, tree: 1, house: 1, fence: 1, sun: 1, cloud: 1 };
var STATES = ["open", "broken", "lit", "full", "wet", "dirty", "frozen", "melted", "cut", "planted", "grown", "empty"];

// the comma lists under each "###" heading of section 1
function spriteNouns() {
  var text = fs.readFileSync(path.join(__dirname, "..", "docs", "02_vocabulary_v1.md"), "utf8");
  var section = text.split(/^## /m).filter(function (part) { return /^1\. NOUNS/.test(part); })[0];
  var found = {};
  var headings = 0;
  section.split(/^### /m).slice(1).forEach(function (block) {
    var lines = block.split(/\r?\n/);
    var title = lines.shift();
    var wanted = SPRITE_HEADINGS.some(function (h) { return title.indexOf(h) === 0; });
    if (!wanted) return;
    headings++;
    var list = [];
    for (var i = 0; i < lines.length; i++) {
      if (/^\s+- /.test(lines[i])) break;
      list.push(lines[i]);
    }
    list.join(" ").replace(/\([^)]*\)/g, "").split(",").forEach(function (word) {
      var noun = word.trim();
      if (noun) found[noun] = true;
    });
  });
  assert.strictEqual(headings, SPRITE_HEADINGS.length, "headings found in the vocabulary");
  return Object.keys(found);
}

function entity(kind, state, eatK) {
  return { kind: kind, colours: {}, state: state, scale: 1, facing: 1, phase: 1.2, eatK: eatK, face: "neutral" };
}

function drawAll(state, eatK) {
  Object.keys(SM.sprites).forEach(function (kind) {
    [1, 0.5].forEach(function (k) {
      var ctx = new SM.FakeContext();
      try {
        SM.sprites[kind](ctx, entity(kind, state, eatK), k, 1.3);
      } catch (err) {
        throw new Error(kind + " at " + k + ": " + err.message);
      }
      assert.deepStrictEqual(ctx.bad, [], kind + " at " + k);
      assert.ok(ctx.calls.length > 0, kind + " drew nothing");
    });
  });
}

test("every noun without a rig has a sprite and dims", function () {
  var nouns = spriteNouns();
  assert.ok(nouns.length > 150, "only " + nouns.length + " nouns read");
  var missing = [];
  nouns.forEach(function (kind) {
    var rigsKnows = SM.rigs && SM.rigs.PROP_WIDTH && SM.rigs.PROP_WIDTH[kind];
    if (!SM.sprites[kind] && !CORE[kind]) missing.push(kind + " (sprite)");
    var dims = SM.spriteDims[kind];
    if (!dims) {
      if (!(CORE[kind] && rigsKnows)) missing.push(kind + " (dims)");
      return;
    }
    if (!(dims.hw > 0 && dims.h > 0)) missing.push(kind + " (size)");
    if (!(dims.face && dims.face.length === 3 && dims.face.every(isFinite) && dims.face[2] > 0)) missing.push(kind + " (face)");
  });
  assert.deepStrictEqual(missing, []);
});

test("every sprite draws", function () {
  drawAll({}, 0);
});

test("every sprite draws in each state and when bitten", function () {
  STATES.forEach(function (name) {
    var state = {};
    state[name] = true;
    drawAll(state, 0);
  });
  var all = {};
  STATES.forEach(function (name) { all[name] = true; });
  drawAll(all, 0.4);
  drawAll({}, 0.4);
});
