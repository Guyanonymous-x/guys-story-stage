// Runs every *.test.js in this folder with Node. No packages needed.
//   node tests/run.js
var fs = require("fs");
var path = require("path");

var src = path.join(__dirname, "..", "src", "js");
require(path.join(__dirname, "fakeCanvas.js"));
[
  "core/colours.js",
  "data/nouns.js",
  "data/verbs.js",
  "data/words.js",
  "data/packs/pack.js",
  "data/packs/animals.js",
  "data/packs/fantasy.js",
  "data/packs/adventure.js",
  "data/packs/building.js",
  "data/packs/friends.js",
  "parser/lexicon.js",
  "parser/parser.js",
  "stage/rigs.js",
  "stage/poses.js",
  "stage/rigs_animals.js",
  "engine/world.js",
  "stage/draw.js",
  "stage/draw_animals.js",
  "stage/sprites.js",
  "stage/draw_packs.js",
  "stage/backdrops.js",
  "stage/renderer.js",
  "ui/wall.js",
  "ui/settings.js",
  "ui/words.js",
  "ui/voices.js",
  "ui/speech.js",
  "ui/sound.js",
  "ui/exporter.js",
  "ui/printer.js",
  "ui/modes.js",
  "ui/start.js"
].forEach(function (file) {
  var full = path.join(src, file);
  if (fs.existsSync(full)) require(full);
});

var passed = 0, failed = 0;
var failures = [];
globalThis.test = function (name, fn) {
  try {
    fn();
    passed++;
  } catch (err) {
    failed++;
    failures.push({ name: name, err: err });
  }
};

fs.readdirSync(__dirname).filter(function (f) { return /\.test\.js$/.test(f); }).sort().forEach(function (f) {
  require(path.join(__dirname, f));
});

failures.forEach(function (f) {
  console.log("FAIL " + f.name); if (process.env.SM_TEST_FULL) console.log(f.err && f.err.message);
  console.log("     " + (f.err && f.err.message ? f.err.message.split("\n")[0] : f.err));
});
console.log(passed + " passed, " + failed + " failed");
process.exit(failed ? 1 : 0);
