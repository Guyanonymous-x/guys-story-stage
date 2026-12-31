// The voices (voices.js) and the word reading helpers (speech.js), which
// the browser pane cannot hear: the choices are checked here in Node.
var assert = require("assert");
var SM = globalThis.SM;
var V = SM.ui.voices;
var S = SM.ui.speech;
var nouns = SM.lexicon.nouns;

function creatureKinds() {
  return Object.keys(nouns).filter(function (kind) {
    var def = nouns[kind];
    return def.person || def.animal || def.monster;
  });
}

function pair(entry) { return entry.pitch.toFixed(2) + "/" + entry.rate.toFixed(2); }

var ONE_VOICE = [{ name: "Only Voice", lang: "en-US" }];
var TWO_VOICES = [{ name: "Microsoft Zira", lang: "en-US" }, { name: "Microsoft David", lang: "en-US" }];
var MANY = [
  { name: "Microsoft Zira", lang: "en-US" }, { name: "Microsoft David", lang: "en-US" },
  { name: "Google UK English Female", lang: "en-GB" }, { name: "Google UK English Male", lang: "en-GB" },
  { name: "Karen", lang: "en-AU" }, { name: "Daniel", lang: "en-GB" }, { name: "Hortense", lang: "fr-FR" }
];
var NORMAL = { voiceName: "", voicePitch: "normal", voiceSpeed: "normal" };

test("the hand-picked voice table has no two kinds alike and no zero offsets", function () {
  var seen = {};
  Object.keys(V.TABLE).forEach(function (kind) {
    var row = V.TABLE[kind];
    assert.ok(row[0] !== 0 && row[1] !== 0, kind + " has a zero offset");
    assert.ok(Math.abs(row[0]) <= 0.6 && row[1] >= -0.25 && row[1] <= 0.35, kind + " is out of range");
    assert.ok(row[2] >= 0 && row[2] < V.SLOTS, kind + " slot");
    var key = row[0].toFixed(2) + "/" + row[1].toFixed(2);
    assert.ok(!seen[key], kind + " sounds the same as " + seen[key]);
    seen[key] = kind;
  });
  ["boy", "girl", "man", "woman", "dog", "dragon", "witch"].forEach(function (kind) {
    assert.ok(V.TABLE[kind], kind + " is in the table");
  });
});

test("every creature kind gets its own voice, all different from each other", function () {
  var seen = {};
  creatureKinds().forEach(function (kind) {
    var entry = V.entryFor(kind, nouns[kind]);
    assert.ok(entry.pitch !== 0 && entry.rate !== 0, kind + " would sound like the narrator");
    var key = pair(entry);
    assert.ok(!seen[key], kind + " sounds the same as " + seen[key]);
    seen[key] = kind;
    // asking again gives the same answer
    assert.deepStrictEqual(V.entryFor(kind, nouns[kind]), entry);
  });
});

test("a kind the table does not name sits by its size and gender", function () {
  var big = V.entryFor("hippo", nouns.hippo);
  var small = V.entryFor("ladybug", nouns.ladybug);
  assert.ok(big.pitch < 0, "a hippo is low");
  assert.ok(small.pitch > 0, "a ladybug is high");
  assert.ok(small.rate > big.rate, "a ladybug is quicker than a hippo");
});

test("with one installed voice the characters still differ from the narrator and each other", function () {
  var narrator = V.narrator(ONE_VOICE, NORMAL);
  assert.strictEqual(narrator.voice, null, "no name saved: the device's usual voice");
  assert.strictEqual(narrator.pitch, 1);
  assert.strictEqual(narrator.rate, 0.9);
  var seen = {};
  creatureKinds().forEach(function (kind) {
    var who = V.character(kind, nouns[kind], ONE_VOICE, NORMAL);
    assert.strictEqual(who.voice, ONE_VOICE[0]);
    assert.ok(who.pitch !== narrator.pitch || who.rate !== narrator.rate, kind + " is the narrator");
    assert.ok(who.pitch >= 0.1 && who.pitch <= 1.9, kind + " pitch " + who.pitch);
    assert.ok(who.rate >= 0.45 && who.rate <= 1.5, kind + " rate " + who.rate);
    var key = who.pitch.toFixed(2) + "/" + who.rate.toFixed(2);
    assert.ok(!seen[key], kind + " sounds like " + seen[key]);
    seen[key] = kind;
  });
});

test("with no installed voices nothing breaks: the voice is null, the offsets still apply", function () {
  var who = V.character("dragon", nouns.dragon, [], NORMAL);
  assert.strictEqual(who.voice, null);
  assert.ok(who.pitch < 1, "a dragon is lower than the narrator");
  var narrator = V.narrator(null, {});
  assert.strictEqual(narrator.pitch, 1);
  assert.strictEqual(narrator.rate, 0.9);
});

test("the narrator's settings move every character with them, inside the allowed range", function () {
  ["low", "normal", "high"].forEach(function (pitch) {
    ["slow", "normal", "fast"].forEach(function (speed) {
      var settings = { voiceName: "", voicePitch: pitch, voiceSpeed: speed };
      var narrator = V.narrator(ONE_VOICE, settings);
      creatureKinds().forEach(function (kind) {
        var who = V.character(kind, nouns[kind], ONE_VOICE, settings);
        assert.ok(who.pitch > 0 && who.pitch <= 2, kind + " at " + pitch + ": pitch " + who.pitch);
        assert.ok(who.rate >= 0.1 && who.rate <= 10, kind + " at " + speed + ": rate " + who.rate);
        assert.ok(who.pitch !== narrator.pitch || who.rate !== narrator.rate, kind + " is the narrator at " + pitch + "/" + speed);
      });
    });
  });
});

test("characters take a voice other than the narrator's when the device has more than one", function () {
  var settings = { voiceName: "Microsoft Zira", voicePitch: "normal", voiceSpeed: "normal" };
  assert.strictEqual(V.narrator(TWO_VOICES, settings).voice.name, "Microsoft Zira");
  creatureKinds().forEach(function (kind) {
    var who = V.character(kind, nouns[kind], TWO_VOICES, settings);
    assert.strictEqual(who.voice.name, "Microsoft David", kind + " should not share the narrator's voice");
  });
});

test("girls and women get a voice with a woman's name, boys and men a man's, when the names tell", function () {
  var settings = { voiceName: "Daniel", voicePitch: "normal", voiceSpeed: "normal" };
  assert.strictEqual(V.guessGender(MANY[0]), "f");
  assert.strictEqual(V.guessGender(MANY[1]), "m");
  assert.strictEqual(V.guessGender({ name: "Voice 3" }), null);
  ["girl", "woman", "mom", "witch", "queen"].forEach(function (kind) {
    assert.strictEqual(V.guessGender(V.character(kind, nouns[kind], MANY, settings).voice), "f", kind);
  });
  ["boy", "man", "dad", "king", "wizard"].forEach(function (kind) {
    var who = V.character(kind, nouns[kind], MANY, settings);
    assert.strictEqual(V.guessGender(who.voice), "m", kind);
    assert.notStrictEqual(who.voice.name, "Daniel", kind + " should not share the narrator's voice");
  });
  // the French voice is never offered while English ones exist
  assert.deepStrictEqual(V.usable(MANY).map(function (v) { return v.name; }).indexOf("Hortense"), -1);
  assert.strictEqual(V.usable([MANY[6]]).length, 1, "with only a French voice, that voice is used");
});

test("a saved voice that this device does not have falls back to the usual voice", function () {
  var narrator = V.narrator(TWO_VOICES, { voiceName: "Samantha", voicePitch: "high", voiceSpeed: "slow" });
  assert.strictEqual(narrator.voice, null);
  assert.strictEqual(narrator.pitch, 1.3);
  assert.strictEqual(narrator.rate, 0.7);
});

// ---------- word reading ----------

test("the word under a character index, and none on spaces or punctuation", function () {
  var text = "The girl says to the boy, \"That was not nice.\"";
  assert.deepStrictEqual(S.wordAt(text, 0), { word: "The", start: 0, end: 3 });
  assert.deepStrictEqual(S.wordAt(text, 5), { word: "girl", start: 4, end: 8 });
  assert.deepStrictEqual(S.wordAt(text, 8), { word: "girl", start: 4, end: 8 }, "a caret right after a word reads that word");
  assert.strictEqual(S.wordAt(text, 24).word, "boy", "a caret between boy and the comma reads boy");
  assert.strictEqual(S.wordAt(text, 25), null, "the space after the comma");
  assert.strictEqual(S.wordAt(text, 26), null, "the quote mark");
  assert.deepStrictEqual(S.wordAt(text, 28).word, "That", "inside the quote");
  assert.strictEqual(S.wordAt(text, text.length - 2).word, "nice", "the caret after nice, before the full stop");
  assert.strictEqual(S.wordAt(text, text.length - 1), null, "the closing quote mark");
  assert.strictEqual(S.wordAt(text, -1), null);
  assert.strictEqual(S.wordAt("", 0), null);
});

test("apostrophes stay inside words and names are read as typed", function () {
  assert.strictEqual(S.wordAt("Sam's dog doesn't bark.", 2).word, "Sam's");
  assert.strictEqual(S.wordAt("Sam's dog doesn't bark.", 12).word, "doesn't");
  assert.strictEqual(S.wordAt("He said 'hi' there.", 9).word, "hi");
  assert.strictEqual(S.wordAt("Xochitl runs.", 3).word, "Xochitl");
});

test("the character index under a point, measuring the text", function () {
  function measure(s) { return s.length * 10; }
  assert.strictEqual(S.indexAtX("The dog", 0, measure), 0);
  assert.strictEqual(S.indexAtX("The dog", 5, measure), 0);
  assert.strictEqual(S.indexAtX("The dog", 15, measure), 1);
  assert.strictEqual(S.indexAtX("The dog", 45, measure), 4, "the d");
  assert.strictEqual(S.indexAtX("The dog", 200, measure), 7, "past the end");
  assert.strictEqual(S.indexAtX("The dog", -3, measure), 0);
  assert.strictEqual(S.wordAt("The dog", S.indexAtX("The dog", 55, measure)).word, "dog");
});

test("a line with a quote is split between the narrator and the speaker", function () {
  var text = "The girl says to the boy, \"That was not nice.\"";
  var actions = [{ type: "act", id: "girl_1", verb: "say", target: "boy_2", text: "That was not nice." }];
  assert.deepStrictEqual(S.splitSpoken(text, actions), [
    { text: "The girl says to the boy,", kind: null },
    { text: "That was not nice.", kind: "girl" }
  ]);
  assert.deepStrictEqual(S.splitSpoken("The dragon shouts \"Run away!\" to the knight.",
    [{ type: "act", id: "dragon_7", verb: "shout", text: "Run away!" }]), [
    { text: "The dragon shouts", kind: null },
    { text: "Run away!", kind: "dragon" },
    { text: "to the knight.", kind: null }
  ]);
  // in a parallel action too
  assert.deepStrictEqual(S.splitSpoken("The boy and the dog say \"Hi\".",
    [{ type: "parallel", items: [{ type: "act", id: "boy_1", text: "Hi" }, { type: "act", id: "dog_2", text: "Hi" }] }])[1],
    { text: "Hi", kind: "boy" });
  // no quote: all the narrator's
  assert.deepStrictEqual(S.splitSpoken("The boy walks to the tree.", [{ type: "act", id: "boy_1", verb: "walk" }]),
    [{ text: "The boy walks to the tree.", kind: null }]);
  assert.strictEqual(S.kindOf("mail carrier_12"), "mail carrier");
});

test("shouted capitals are read as words", function () {
  assert.strictEqual(S.spoken("HEY!"), "hey!");
  assert.strictEqual(S.spoken("I am OK."), "I am ok.");
  assert.strictEqual(S.spoken("BOING!"), "boing!");
});

test("the parser keeps a quote that comes after a comma", function () {
  var count = 0;
  function ctx() { return { entities: [], provisional: {}, names: {}, nextId: function (kind) { return kind + "_" + (++count); } }; }
  var res = SM.parser.parse("The girl says to the boy, \"That was not nice.\"", ctx(), {});
  assert.strictEqual(res.actions.length, 1);
  assert.strictEqual(res.actions[0].verb, "say");
  assert.strictEqual(res.actions[0].text, "That was not nice.");
  assert.strictEqual(res.actions[0].target, "boy_2");
  res = SM.parser.parse("The dragon shouts, \"Run away!\"", ctx(), {});
  assert.strictEqual(res.actions[0].text, "Run away!");
  assert.strictEqual(res.actions[0].volume, "big");
  // a comma with no quote after it still means nothing is said
  res = SM.parser.parse("The boy says, hello to the dog.", ctx(), {});
  assert.strictEqual(res.actions[0].text, undefined);
});

test("a full stop inside a quote does not end the sentence", function () {
  var split = SM.parser.splitSentences;
  assert.deepStrictEqual(split("The girl says to the boy, \"That was not nice.\""),
    ["The girl says to the boy, \"That was not nice.\""]);
  assert.deepStrictEqual(split("The dragon shouts, \"Run away! Now!\" The knight runs."),
    ["The dragon shouts, \"Run away! Now!\"", "The knight runs."]);
  assert.deepStrictEqual(split("The boy walks. The dog runs!  The cat sleeps"),
    ["The boy walks.", "The dog runs!", "The cat sleeps"]);
  assert.deepStrictEqual(split("Wow... really?!"), ["Wow...", "really?!"]);
  assert.deepStrictEqual(split("The boy walks."), ["The boy walks."]);
  assert.deepStrictEqual(split("   "), []);
});
