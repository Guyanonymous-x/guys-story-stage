// The Words in play checklist (D57): words a teacher ticks off are not
// understood, the wall hides them, and the choices save to and load from a file.
var assert = require("assert");
var SM = globalThis.SM;

function parse(text) {
  var count = 0;
  return SM.parser.parse(text, {
    entities: [], provisional: {}, names: {},
    nextId: function (kind) { return kind + "_new" + (++count); }
  }, {});
}

function withOff(list, fn) {
  SM.lexicon.setOff(list);
  try { fn(); } finally { SM.lexicon.setOff([]); }
}

test("the lexicon remembers which words are off and drops them from allWords", function () {
  var before = SM.lexicon.allWords().length;
  withOff(["run", "Apple"], function () {
    assert.ok(SM.lexicon.isOff("run"));
    assert.ok(SM.lexicon.isOff("apple"), "lowercased");
    assert.ok(!SM.lexicon.isOff("jump"));
    assert.deepStrictEqual(SM.lexicon.offWords().sort(), ["apple", "run"]);
    var words = SM.lexicon.allWords();
    assert.strictEqual(words.length, before - 2);
    assert.ok(words.indexOf("run") < 0 && words.indexOf("apple") < 0);
  });
  assert.strictEqual(SM.lexicon.allWords().length, before);
  assert.ok(!SM.lexicon.isOff("run"));
});

test("a word that is off is not understood in any of its forms", function () {
  var res = parse("The boy runs.");
  assert.ok(res.actions.length > 0, "runs works before it is turned off");
  withOff(["run"], function () {
    ["The boy runs.", "The boy ran.", "The boy sprints."].forEach(function (text) {
      var off = parse(text);
      assert.strictEqual(off.actions.length, 0, text);
      assert.strictEqual(off.turnedOff.length, 1, text);
      assert.deepStrictEqual(off.unknown, [], "turned off is not unknown: " + text);
    });
    assert.deepStrictEqual(parse("The boy ran.").turnedOff, ["ran"]);
    var jumps = parse("The boy jumps.");
    assert.ok(jumps.actions.length > 0, "other words still work");
    assert.deepStrictEqual(jumps.turnedOff, []);
  });
  assert.ok(parse("The boy ran.").actions.length > 0, "turning it back on restores it");
});

test("an off word is not corrected to a neighbour, and quoted words stay free", function () {
  withOff(["jump"], function () {
    var res = parse("The boy jumps.");
    assert.strictEqual(res.actions.length, 0);
    assert.deepStrictEqual(res.corrections, []);
    assert.deepStrictEqual(res.turnedOff, ["jumps"]);
    var said = parse("The boy said \"jump\".");
    assert.deepStrictEqual(said.turnedOff, []);
    assert.ok(said.actions.length > 0);
  });
});

test("the word wall hides words that are off", function () {
  function onWall(word) {
    return SM.ui.wall.groups("all", "").some(function (group) { return group.words.indexOf(word) >= 0; });
  }
  assert.ok(onWall("dog"));
  withOff(["dog"], function () { assert.ok(!onWall("dog")); });
  assert.ok(onWall("dog"));
});

test("the checklist lists core words by wall group, then each pack with only its own words", function () {
  var packsBefore = SM.lexicon.packs.enabled().slice();
  SM.lexicon.packs.set(SM.lexicon.packs.available());
  try { checkListing(); } finally { SM.lexicon.packs.set(packsBefore); }
});

function checkListing() {
  var sections = SM.ui.words.listing();
  assert.strictEqual(sections[0].name, "core");
  var coreNames = sections[0].groups.map(function (group) { return group.name; });
  assert.ok(coreNames.indexOf("Things") >= 0 && coreNames.indexOf("Doing") >= 0, coreNames.join(","));
  var packNames = sections.slice(1).map(function (section) { return section.name; });
  assert.deepStrictEqual(packNames.sort(), SM.lexicon.packs.enabled().slice().sort());
  var seen = {};
  sections.forEach(function (section) {
    section.groups.forEach(function (group) {
      group.words.forEach(function (word) {
        assert.ok(!seen[word], "listed twice: " + word);
        seen[word] = true;
        assert.ok(SM.lexicon.index[word], "not a real word: " + word);
      });
    });
  });
  var coreWords = Object.keys(seen).filter(function (word) {
    return sections[0].groups.some(function (group) { return group.words.indexOf(word) >= 0; });
  });
  assert.ok(coreWords.indexOf("dog") >= 0);
  assert.ok(coreWords.indexOf("vampire") < 0, "pack words are not core");
  var fantasy = sections.filter(function (section) { return section.name === "fantasy"; })[0];
  assert.ok(fantasy && fantasy.groups[0].words.indexOf("vampire") >= 0);
  var listed = Object.keys(seen).length;
  assert.strictEqual(listed, Object.keys(SM.lexicon.index).length, "every core word is listed once");
  assert.ok(SM.lexicon.allWords().indexOf("sprint") >= 0 && !seen.sprint, "synonyms follow their core word and are not listed");
  var counts = SM.ui.words.counts();
  assert.strictEqual(counts.total, listed);
  assert.strictEqual(counts.on, listed);
}

test("turning words off and on edits the saved list through settings", function () {
  var realSettings = SM.ui.settings;
  var realValues = SM.settings;
  SM.settings = { wordsOff: [], packsOff: [] };
  SM.ui.settings = { set: function (key, value) { SM.settings[key] = value; if (key === "wordsOff") SM.lexicon.setOff(value); } };
  try {
    SM.ui.words.turn(["cat", "dog"], false);
    assert.deepStrictEqual(SM.settings.wordsOff.slice().sort(), ["cat", "dog"]);
    assert.ok(SM.lexicon.isOff("cat"));
    assert.strictEqual(SM.ui.words.counts().on, SM.ui.words.counts().total - 2);
    SM.ui.words.turn(["cat"], true);
    assert.deepStrictEqual(SM.settings.wordsOff, ["dog"]);
    SM.ui.words.turn(["dog"], false);
    assert.deepStrictEqual(SM.settings.wordsOff, ["dog"], "no doubles");
    SM.ui.words.turn(["dog"], true);
    assert.deepStrictEqual(SM.settings.wordsOff, []);
    assert.ok(!SM.lexicon.isOff("dog"));
  } finally {
    SM.ui.settings = realSettings;
    SM.settings = realValues;
    SM.lexicon.setOff([]);
  }
});

test("the choices save to a file and load back", function () {
  var realValues = SM.settings;
  SM.settings = { wordsOff: ["run", "apple"], packsOff: ["fantasy"] };
  try {
    var text = SM.ui.words.fileText();
    assert.ok(/\n$/.test(text));
    var body = JSON.parse(text);
    assert.strictEqual(body.kind, "guys-story-stage-words");
    assert.deepStrictEqual(body.wordsOff, ["apple", "run"]);
    assert.deepStrictEqual(body.packsOff, ["fantasy"]);
    var back = SM.ui.words.parseFile(text);
    assert.deepStrictEqual(back, { wordsOff: ["apple", "run"], packsOff: ["fantasy"] });
    var loose = SM.ui.words.parseFile(JSON.stringify({ kind: "guys-story-stage-words", wordsOff: [" Run ", "run", "apple"] }));
    assert.deepStrictEqual(loose, { wordsOff: ["run", "apple"], packsOff: [] });
  } finally {
    SM.settings = realValues;
  }
});

test("a file that is not a words file is refused with a plain message", function () {
  ["not json", "{}", "[]", JSON.stringify({ kind: "something-else" })].forEach(function (text) {
    assert.throws(function () { SM.ui.words.parseFile(text); }, /not a words file/, text);
  });
  assert.throws(function () { SM.ui.words.parseFile(JSON.stringify({ kind: "guys-story-stage-words", wordsOff: "run" })); }, /not a list/);
  assert.throws(function () { SM.ui.words.parseFile(JSON.stringify({ kind: "guys-story-stage-words", wordsOff: [1] })); }, /not a word/);
});

test("the file name is cleaned and ends in .json", function () {
  assert.strictEqual(SM.ui.words.fileName(""), "my-words.json");
  assert.strictEqual(SM.ui.words.fileName("  "), "my-words.json");
  assert.strictEqual(SM.ui.words.fileName("Grade 1 words"), "Grade 1 words.json");
  assert.strictEqual(SM.ui.words.fileName("week1.json"), "week1.json");
  assert.strictEqual(SM.ui.words.fileName("a/b:c*d?e\"f<g>h|i"), "a-b-c-d-e-f-g-h-i.json");
});

test("the saved date is the local day", function () {
  var now = new Date();
  var body = JSON.parse(SM.ui.words.fileText());
  var want = now.getFullYear() + "-" + ("0" + (now.getMonth() + 1)).slice(-2) + "-" + ("0" + now.getDate()).slice(-2);
  assert.strictEqual(body.saved, want);
});

// ---------- printing the words in play (D58) ----------

test("the posters print only the words in play and say what is on", function () {
  var wall = SM.ui.wall;
  var packsBefore = SM.lexicon.packs.enabled();
  SM.lexicon.packs.set([]);
  try {
    assert.ok(wall.printHtml("all", "letter").indexOf("<li>dog</li>") > 0, "dog prints while it is on");
    assert.strictEqual(wall.inPlayNote(), "", "nothing to note with no pack on and no word off");
    withOff(["dog", "cat"], function () {
      var html = wall.printHtml("all", "letter");
      assert.ok(html.indexOf("<li>dog</li>") < 0 && html.indexOf("<li>cat</li>") < 0, "words ticked off stay off the paper");
      assert.ok(html.indexOf("2 words are turned off in Words in play.") > 0, "the sheet says how many are off");
    });
    withOff(["dog"], function () { assert.strictEqual(wall.inPlayNote(), "1 word is turned off in Words in play."); });
    SM.lexicon.packs.set(["animals"]);
    var withPack = wall.printHtml("all", "letter");
    assert.ok(withPack.indexOf("<li>puppy</li>") > 0, "a pack word prints when its pack is on");
    assert.ok(withPack.indexOf("Word packs on: " + SM.lexicon.packs.titleOf("animals") + ".") > 0, "the sheet names the pack");
    withOff(["puppy"], function () {
      assert.ok(wall.printHtml("all", "letter").indexOf("<li>puppy</li>") < 0, "a pack word ticked off stays off the paper too");
    });
  } finally { SM.lexicon.packs.set(packsBefore); }
  assert.strictEqual(typeof wall.askPrint, "function", "Words in play opens the same print choice as the wall");
});
