// The word data: everything in docs/02 is there and every entry hangs together.
var assert = require("assert");
var fs = require("fs");
var path = require("path");
var SM = globalThis.SM;
var L = SM.lexicon;
var C = SM.colours;

var doc = fs.readFileSync(path.join(__dirname, "..", "docs", "02_vocabulary_v1.md"), "utf8")
  .replace(/\r/g, "");

// the comma lists under each ### heading of one numbered section
function docWords(section) {
  var body = doc.split(new RegExp("^## " + section + "\\. ", "m"))[1].split(/^## /m)[0];
  var out = [];
  body.split(/^### /m).slice(1).forEach(function (block) {
    var lines = block.split("\n").slice(1);
    var list = [];
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      if (/^\s*-/.test(line)) break;
      if (!line.trim()) { if (list.length) break; continue; }
      list.push(line);
    }
    var text = list.join(" ").replace(/\([^)]*\)/g, "");
    text.split(",").forEach(function (word) {
      word = word.trim();
      if (word) out.push(word);
    });
  });
  return out;
}

function known(word, core) { return !!(core[word] || core[L.synonyms[word]]); }

var FAMILIES = ["biped", "quadruped", "bird", "swimmer", "crawler", "octopus", "spider", "prop",
                "scenery", "sky", "vehicle", "part"];
var GRADES = ["K", "1", "2", "3", "4", "5"];
var KINDS = ["move", "act", "be", "scene"];

test("data: every noun in the vocabulary document is in the lexicon", function () {
  var words = docWords(1);
  assert.ok(words.length > 220, "only read " + words.length + " nouns from the document");
  var missing = words.filter(function (word) { return !known(word, L.nouns); });
  assert.strictEqual(missing.join(", "), "");
});

test("data: every verb in the vocabulary document is in the lexicon", function () {
  var words = docWords(2);
  assert.ok(words.length > 90, "only read " + words.length + " verbs from the document");
  var missing = words.filter(function (word) { return !known(word, L.verbs); });
  assert.strictEqual(missing.join(", "), "");
});

test("data: the together and social verbs are there, and kiss is not", function () {
  ["play", "race", "tag", "feed", "read", "show", "give", "visit", "meet", "greet", "thank",
   "tease", "copy", "lead", "carry", "fist bump", "shake hands", "high five", "talk", "chase",
   "follow", "look", "smile", "laugh"].forEach(function (word) {
    assert.ok(L.verbs[word], word);
  });
  ["dance", "run", "walk", "sit", "sleep", "sing", "eat", "fight", "share"].forEach(function (word) {
    assert.ok(L.verbs[word].together, word + " is done together");
  });
  assert.ok(!L.verbs.kiss && !L.synonyms.kiss);
});

test("data: every noun has a valid family, grade and gender", function () {
  Object.keys(SM.data.nouns).forEach(function (word) {
    var noun = SM.data.nouns[word];
    assert.ok(FAMILIES.indexOf(noun.family) >= 0, word + " family " + noun.family);
    assert.ok(GRADES.indexOf(noun.grade) >= 0, word + " grade " + noun.grade);
    assert.ok(["m", "f", "n"].indexOf(noun.gender) >= 0, word + " gender");
    if (noun.family === "part") assert.ok(noun.part, word + " part name");
    if (noun.wearable) assert.ok(noun.wearPart, word + " wearPart");
  });
});

test("data: every default colour name resolves", function () {
  Object.keys(SM.data.nouns).forEach(function (word) {
    var defaults = SM.data.nouns[word].defaults;
    assert.ok(defaults, word + " has defaults");
    Object.keys(defaults).forEach(function (part) {
      var name = defaults[part];
      if (name === null) return;
      var natural = part === "skin" ? C.naturalSkin : part === "hair" ? C.naturalHair :
                    part === "fur" ? C.naturalFur : {};
      assert.ok(natural[name] || C.cartoon[name] || /^#[0-9a-f]{6}$/i.test(name),
                word + " " + part + " " + name);
    });
  });
});

test("data: every colour word resolves for a thing or a natural part", function () {
  SM.data.colourWords.forEach(function (word) {
    assert.ok(["other", "hair", "skin", "fur"].some(function (part) {
      return C.resolve(word, null, part);
    }), word);
  });
});

test("data: every verb has a kind and a grade, moves have gaits, acts have effects", function () {
  Object.keys(SM.data.verbs).forEach(function (word) {
    var verb = SM.data.verbs[word];
    assert.ok(KINDS.indexOf(verb.kind) >= 0, word + " kind");
    assert.ok(GRADES.indexOf(verb.grade) >= 0, word + " grade");
    if (verb.kind === "move") assert.ok(verb.gait, word + " gait");
    if (verb.kind === "act") assert.ok(verb.effect, word + " effect");
    if (verb.kind === "scene") assert.ok(verb.weather || verb.time, word + " weather or time");
  });
});

test("data: every irregular form maps to an existing verb", function () {
  Object.keys(SM.data.irregularVerbs).forEach(function (form) {
    var base = SM.data.irregularVerbs[form];
    assert.ok(L.verbs[base], form + " -> " + base);
  });
});

test("data: no synonym maps to a missing word, and none hides a core word", function () {
  assert.ok(Object.keys(SM.data.synonyms).length >= 400, "at least 400 synonyms");
  Object.keys(L.synonyms).forEach(function (word) {
    assert.ok(L.index[L.synonyms[word]], word + " -> " + L.synonyms[word]);
  });
  // a core word wins over a synonym, so such an entry only counts when it
  // adds a noun to a word that is something else ("home", "jeans")
  var hidden = Object.keys(SM.data.synonyms).filter(function (word) {
    return L.index[word] && !L.nouns[SM.data.synonyms[word]];
  });
  assert.strictEqual(hidden.join(", "), "");
});

test("data: a synonym reads as its core word", function () {
  [["puppy", "dog"], ["mommy", "mom"], ["bunny rabbit", "rabbit"], ["t rex", "dinosaur"],
   ["cop", "police officer"], ["giggle", "laugh"], ["lorry", "truck"]].forEach(function (pair) {
    assert.strictEqual(SM.parser.lookup(pair[0]).word, pair[1], pair[0]);
  });
});

test("data: every word of more than one word is a compound", function () {
  var have = {};
  L.compounds.forEach(function (parts) { have[parts.join(" ")] = true; });
  [L.nouns, L.verbs, L.synonyms, SM.data.irregularVerbs, L.prepositions, L.numbers,
   L.amounts, SM.data.negations].forEach(function (source) {
    Object.keys(source).forEach(function (word) {
      if (word.indexOf(" ") >= 0) assert.ok(have[word], word);
    });
  });
});

test("data: phrases are read as one word", function () {
  ["picks up", "lay down", "looked at", "woke up", "turns into", "got dark", "shook hands",
   "high fives", "in front of", "on top of", "ice cream", "teddy bear"].forEach(function (phrase) {
    var tokens = SM.parser.classify(phrase);
    assert.strictEqual(tokens.length, 1, phrase);
    assert.ok(!tokens[0].unknown, phrase);
  });
});

test("data: the word wall covers every noun and verb", function () {
  var on = {};
  Object.keys(SM.data.wall).forEach(function (group) {
    SM.data.wall[group].forEach(function (word) { on[word] = true; });
  });
  Object.keys(SM.data.nouns).concat(Object.keys(SM.data.verbs)).forEach(function (word) {
    assert.ok(on[word], word);
  });
  assert.strictEqual(Object.keys(SM.data.wall).join(" "), "Things Doing Looks Feelings How Where Small");
});

test("data: every word wall word is known and has one grade", function () {
  var count = {};
  Object.keys(SM.data.grades).forEach(function (grade) {
    assert.ok(GRADES.indexOf(grade) >= 0, grade);
    SM.data.grades[grade].forEach(function (word) { count[word] = (count[word] || 0) + 1; });
  });
  Object.keys(SM.data.wall).forEach(function (group) {
    SM.data.wall[group].forEach(function (word) {
      assert.strictEqual(count[word], 1, word + " grades");
      assert.ok(L.index[word] || L.synonyms[word] || SM.data.amounts[word] !== undefined || SM.data.negations[word],
                word + " is not in the word index");
    });
  });
});

test("data: forty nine adverbs and the fourteen feelings", function () {
  // 42 until D76 added soon, once, meanwhile and forever; D80 added on the left and on the right; D81 added sleepily
  assert.strictEqual(Object.keys(SM.data.adverbs).length, 49);
  ["happy", "sad", "angry", "mad", "scared", "shy", "sleepy", "tired", "surprised", "excited",
   "silly", "proud", "grumpy", "brave"].forEach(function (word) {
    assert.ok(SM.data.feelings[word], word);
  });
});
