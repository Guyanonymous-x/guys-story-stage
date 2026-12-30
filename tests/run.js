// Runs every *.test.js in this folder with Node. No packages needed.
//   node tests/run.js
var fs = require("fs");
var path = require("path");

var src = path.join(__dirname, "..", "src", "js");
[
  "core/colours.js",
  "parser/lexicon.js",
  "parser/parser.js",
  "stage/rigs.js",
  "engine/world.js"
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
  console.log("FAIL " + f.name);
  console.log("     " + (f.err && f.err.message ? f.err.message.split("\n")[0] : f.err));
});
console.log(passed + " passed, " + failed + " failed");
process.exit(failed ? 1 : 0);
