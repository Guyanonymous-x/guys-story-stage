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
});

test("swear words are read as bleep, whatever their case or ending (D61)", function () {
  assert.strictEqual(S.clean("The dog said shit."), "The dog said bleep.");
  assert.strictEqual(S.clean("Fucking hell!"), "bleep bleep!");
  assert.strictEqual(S.clean("SHIT!"), "bleep!");
  assert.strictEqual(S.clean("bitches, an asshole, a motherfucker, bullshit, dumbass"),
    "bleep, an bleep, a bleep, bleep, bleep");
  assert.strictEqual(S.clean("damn it, you pissed me off"), "bleep it, you bleep me off");
});

test("ordinary words that hold a swear word inside are read as they are (D61)", function () {
  var plain = "The class sat on the grass and passed the ball. Hello Dickens, assess the shell, a cocktail, a title.";
  assert.strictEqual(S.clean(plain), plain);
});

test("no word the stage understands is bleeped (D61)", function () {
  var words = Object.keys(nouns);
  if (SM.lexicon.verbs) words = words.concat(Object.keys(SM.lexicon.verbs));
  words.forEach(function (word) {
    assert.strictEqual(S.clean(word), word, word + " would be bleeped");
  });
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

// ---------- voices suit the speaker (D55) ----------

function allPacksOn() { SM.lexicon.packs.set(SM.lexicon.packs.available()); }

test("an animal's words are spoken as its own sound, about as long as the words", function () {
  allPacksOn();
  assert.strictEqual(V.animalSpeech("dog", nouns.dog, "I love you so much"), "Woof woof woof woof woof woof.");
  assert.strictEqual(V.animalSpeech("cat", nouns.cat, "Hello"), "Meow meow.");
  assert.strictEqual(V.animalSpeech("cow", nouns.cow, "Come here, I am hungry now."), "Moo moo moo moo moo moo.");
  // the sound ends the way the words did
  assert.strictEqual(V.animalSpeech("mouse", nouns.mouse, "Did you see that?"), "Squeak squeak squeak squeak?");
  assert.strictEqual(V.animalSpeech("duck", nouns.duck, "Run!"), "Quack quack quack quack!");
  // a long sound is not repeated for every word: about forty letters at most
  var crow = V.animalSpeech("rooster", nouns.rooster, "Good morning everyone, wake up now please");
  assert.strictEqual(crow, "Cock-a-doodle-doo cock-a-doodle-doo.");
  var meows = V.animalSpeech("cat", nouns.cat, "one two three four five six seven eight nine ten eleven twelve");
  assert.ok(meows.length <= 45 && meows.split(" ").length >= 6, meows);
});

test("every animal has a sound to speak with, from the list or its noun; people and monsters keep their words", function () {
  allPacksOn();
  Object.keys(nouns).forEach(function (kind) {
    var def = nouns[kind];
    if (def.animal && !def.monster) {
      var line = V.animalSpeech(kind, def, "hello there");
      if (!/[a-z]/i.test(def.sound || "")) {
        // a silent creature (the starfish's sound is "...") keeps its words
        assert.strictEqual(line, null, kind + " is silent and should keep its words");
      } else {
        assert.ok(line && /^[A-Z][a-z]/.test(line) && /\.$/.test(line), kind + " has no sound: " + line);
      }
    } else if (def.person || def.monster) {
      assert.strictEqual(V.animalSpeech(kind, def, "hello there"), null, kind + " should keep its words");
    }
  });
  // a kind the list does not name falls back to its noun's sound, lower-cased
  assert.strictEqual(V.animalSpeech("thing", { animal: true, sound: "WHEEK" }, "Hi"), "Wheek wheek.");
  // the dragon is an animal and a monster: dragons talk
  assert.strictEqual(V.animalSpeech("dragon", nouns.dragon, "I will eat you."), null);
});

test("the animalSounds setting off keeps the words; on (the default) swaps them", function () {
  assert.strictEqual(V.spokenLine("dog", nouns.dog, "I love you", {}), "Woof woof woof woof.");
  assert.strictEqual(V.spokenLine("dog", nouns.dog, "I love you", { animalSounds: true }), "Woof woof woof woof.");
  assert.strictEqual(V.spokenLine("dog", nouns.dog, "I love you", { animalSounds: false }), "I love you!");
  assert.strictEqual(V.spokenLine("boy", nouns.boy, "I love you", {}), "I love you");
});

test("every creature kind has a manner and a volume the browser accepts", function () {
  allPacksOn();
  var counts = {};
  creatureKinds().forEach(function (kind) {
    var who = V.character(kind, nouns[kind], ONE_VOICE, NORMAL);
    assert.ok(V.MANNERS[who.manner], kind + " has a strange manner: " + who.manner);
    assert.ok(who.volume > 0 && who.volume <= 1, kind + " volume " + who.volume);
    assert.strictEqual(who.volume, V.MANNERS[who.manner].volume);
    counts[who.manner] = (counts[who.manner] || 0) + 1;
  });
  ["scary", "scared", "loud", "quiet", "cute", "whiny"].forEach(function (manner) {
    assert.ok(counts[manner] >= 3, "only " + (counts[manner] || 0) + " kinds are " + manner);
  });
  // every kind the manner list names is a real word on the stage
  Object.keys(V.MANNER).forEach(function (kind) { assert.ok(nouns[kind], kind + " is in the manner list but not a noun"); });
  Object.keys(V.ANIMAL_SOUNDS).forEach(function (kind) { assert.ok(nouns[kind], kind + " is in the sound list but not a noun"); });
});

test("the manners: monsters scary and loud, little animals scared and soft, fairies quiet, babies cute, pigs whiny", function () {
  allPacksOn();
  assert.strictEqual(V.mannerOf("monster", nouns.monster), "scary");
  assert.strictEqual(V.mannerOf("dragon", nouns.dragon), "scary");
  assert.strictEqual(V.mannerOf("mouse", nouns.mouse), "scared");
  assert.strictEqual(V.mannerOf("pirate", nouns.pirate), "loud");
  assert.strictEqual(V.mannerOf("fairy", nouns.fairy), "quiet");
  assert.strictEqual(V.mannerOf("baby", nouns.baby), "cute");
  assert.strictEqual(V.mannerOf("pig", nouns.pig), "whiny");
  assert.strictEqual(V.mannerOf("boy", nouns.boy), "plain");
  // a kind the list does not name: monsters scary, big things loud, little things cute
  assert.strictEqual(V.mannerOf("thing", { monster: true }), "scary");
  assert.strictEqual(V.mannerOf("thing", { size: 2 }), "loud");
  assert.strictEqual(V.mannerOf("thing", { size: 0.4 }), "cute");
  assert.strictEqual(V.mannerOf("thing", {}), "plain");
  var scary = V.MANNERS.scary.volume, scared = V.MANNERS.scared.volume, quiet = V.MANNERS.quiet.volume;
  assert.ok(scary > scared && scared > quiet, "scary is louder than scared, scared louder than quiet");
  assert.strictEqual(V.MANNERS.loud.volume, 1);
});

test("the manners shape the words: a growl, a stutter, a shout, a stretched last word", function () {
  allPacksOn();
  assert.strictEqual(V.shape("scary", nouns.dragon, "I will eat you."), "Roar! I will eat you.");
  assert.strictEqual(V.shape("scary", nouns.dragon, "Roar! Run!"), "Roar! Run!");
  assert.strictEqual(V.shape("scary", nouns.witch, "Come here, dearie."), "Come here, dearie.");
  assert.strictEqual(V.shape("scared", nouns.mouse, "Did you see that?"), "D-did you see that?");
  assert.strictEqual(V.shape("scared", nouns.mouse, "I am scared"), "I-I am scared");
  assert.strictEqual(V.shape("scared", nouns.mouse, "Oh no"), "Oh no");
  assert.strictEqual(V.shape("loud", nouns.pirate, "Give me the gold."), "Give me the gold!");
  assert.strictEqual(V.shape("loud", nouns.pirate, "Ahoy"), "Ahoy!");
  assert.strictEqual(V.shape("whiny", nouns.pig, "I want the apple"), "I want the aaapple");
  assert.strictEqual(V.shape("whiny", nouns.pig, "No!"), "Nooo!");
  assert.strictEqual(V.shape("quiet", nouns.fairy, "Make a wish"), "Make a wish");
  assert.strictEqual(V.shape("cute", nouns.baby, "Mama"), "Mama");
  assert.strictEqual(V.shape("plain", nouns.boy, "Hello"), "Hello");
  // what a character says aloud goes through its manner when it keeps its words
  assert.strictEqual(V.spokenLine("dragon", nouns.dragon, "I will eat you.", {}), "Roar! I will eat you.");
  assert.strictEqual(V.spokenLine("mouse", nouns.mouse, "Did you see that?", { animalSounds: false }), "D-did you see that?");
});
