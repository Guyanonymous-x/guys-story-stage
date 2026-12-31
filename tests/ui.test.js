// The page pieces: the sentence maker, the GIF and PDF writers, the word
// wall groups and the tunes.
var assert = require("assert");
var SM = globalThis.SM;

// the same "random" numbers every run
function seeded(seed) {
  var state = seed;
  return function () {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
}

function thing(id) {
  var kind = id.replace(/_.*$/, "");
  var def = SM.lexicon.nouns[kind];
  return { id: id, kind: kind, gender: def.gender, person: !!def.person, animal: !!def.animal, scale: 1 };
}

function creature(kind) {
  var def = SM.lexicon.nouns[kind] || {};
  return !!(def.person || def.animal || def.monster);
}

test("the computer's sentences always parse to an action, and never eat a creature", function () {
  var entities = [thing("boy_1"), thing("dog_2"), thing("apple_3"), thing("tree_4")];
  var random = seeded(7);
  var bad = [];
  for (var i = 0; i < 200; i++) {
    var text = SM.ui.modes.generate({ entities: entities, names: {}, random: random });
    var count = 0;
    var res = SM.parser.parse(text, {
      entities: entities, provisional: {}, names: {},
      nextId: function (kind) { return kind + "_new" + (++count); }
    }, {});
    if (!res.actions.length || res.unknown.length || res.corrections.length) bad.push(text);
    assert.ok(/^[A-Z].*\.$/.test(text), "not written as a sentence: " + text);
    var kinds = {};
    entities.forEach(function (e) { kinds[e.id] = e.kind; });
    res.spawns.forEach(function (c) { if (c.kind) kinds[c.id] = c.kind; });
    res.actions.forEach(function (action) {
      (action.type === "parallel" ? action.items : [action]).forEach(function (item) {
        if (item.verb === "eat" && creature(kinds[item.target])) bad.push("eats a creature: " + text);
      });
    });
  }
  assert.deepStrictEqual(bad, []);
});

test("the computer can write on an empty stage", function () {
  var random = seeded(11);
  for (var i = 0; i < 40; i++) {
    var text = SM.ui.modes.generate({ entities: [], random: random });
    var res = SM.parser.parse(text, { entities: [], nextId: function (kind) { return kind + "_" + i; } }, {});
    assert.ok(res.actions.length > 0, text);
  }
});

// read the image data of one frame back into pixel indexes
function unlzw(bytes, at) {
  var minSize = bytes[at++];
  var data = [];
  while (bytes[at]) {
    for (var i = 0; i < bytes[at]; i++) data.push(bytes[at + 1 + i]);
    at += bytes[at] + 1;
  }
  var clear = 1 << minSize, end = clear + 1;
  var size, table, previous = null, out = [], held = 0, bits = 0, pos = 0;
  function reset() {
    size = minSize + 1;
    table = [];
    for (var c = 0; c < clear; c++) table[c] = [c];
    table[clear] = null;
    table[end] = null;
    previous = null;
  }
  reset();
  for (;;) {
    while (bits < size) { assert.ok(pos < data.length, "ran out of data"); held |= data[pos++] << bits; bits += 8; }
    var code = held & ((1 << size) - 1);
    held >>= size;
    bits -= size;
    if (code === end) break;
    if (code === clear) { reset(); continue; }
    var entry = table[code];
    if (!entry) entry = previous.concat(previous[0]);
    for (var k = 0; k < entry.length; k++) out.push(entry[k]);
    if (previous && table.length < 4096) {
      table.push(previous.concat(entry[0]));
      if (table.length === (1 << size) && size < 12) size++;
    }
    previous = entry;
  }
  return out;
}

// the image descriptors of a GIF, walking its blocks
function images(bytes) {
  var at = 13 + 3 * 256;
  var found = [];
  function skip() { while (bytes[at]) at += bytes[at] + 1; at++; }
  while (bytes[at] !== 0x3b) {
    if (bytes[at] === 0x21) { at += 2; skip(); }
    else {
      assert.strictEqual(bytes[at], 0x2c);
      at += 10;
      found.push(unlzw(bytes, at));
      at++;
      skip();
    }
  }
  return found;
}

var PALETTE = [[0, 0, 0], [255, 0, 0], [0, 255, 0], [0, 0, 255]];

test("a 2 by 2 GIF with two frames", function () {
  var bytes = SM.ui.exporter.encodeGif([[0, 1, 2, 3], [3, 2, 1, 0]], 2, 2, 100, PALETTE);
  assert.strictEqual(String.fromCharCode.apply(null, bytes.slice(0, 6)), "GIF89a");
  assert.strictEqual(bytes[bytes.length - 1], 0x3b);
  assert.strictEqual(bytes[6] + bytes[7] * 256, 2);
  assert.strictEqual(bytes[8] + bytes[9] * 256, 2);
  var frames = images(bytes);
  assert.strictEqual(frames.length, 2);
  assert.deepStrictEqual(frames[0], [0, 1, 2, 3]);
  assert.deepStrictEqual(frames[1], [3, 2, 1, 0]);
});

test("a large GIF frame survives the code table filling up", function () {
  var random = seeded(3);
  var frame = new Uint8Array(200 * 120);
  for (var i = 0; i < frame.length; i++) frame[i] = i % 700 < 300 ? 5 : Math.floor(random() * 256);
  var frames = images(SM.ui.exporter.encodeGif([frame], 200, 120, 100, PALETTE));
  assert.strictEqual(frames[0].length, frame.length);
  assert.ok(frames[0].every(function (v, at) { return v === frame[at]; }), "pixels changed");
});

test("the GIF palette has 256 colours", function () {
  var palette = SM.ui.exporter.buildPalette(["#123456"], [10, 20, 30, 255]);
  assert.strictEqual(palette.length, 256);
});

test("the picture book PDF has a page per line and a true table of offsets", function () {
  // a JPEG header naming 960 x 420, enough for the writer
  var jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xc0, 0, 17, 8, 1, 164, 3, 192, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0xff, 0xd9]);
  var pages = [{ jpegBytes: jpeg, text: "The boy (Rex) walks to the tree." },
               { jpegBytes: jpeg, text: "He sits." },
               { jpegBytes: jpeg, text: "\u201cHello\u201d" }];
  var text = Buffer.from(SM.ui.exporter.buildPdf(pages)).toString("latin1");
  assert.strictEqual(text.slice(0, 8), "%PDF-1.4");
  assert.strictEqual(text.slice(-5), "%%EOF");
  assert.strictEqual(text.match(/\/Type \/Page\b/g).length, 3);
  assert.ok(text.indexOf("\\(Rex\\)") > 0, "brackets must be escaped");
  assert.ok(text.indexOf("/Width 960 /Height 420") > 0);
  var start = parseInt(/startxref\n(\d+)\n/.exec(text)[1], 10);
  assert.strictEqual(text.slice(start, start + 4), "xref");
  var rows = text.slice(start).split("\n").slice(2);
  for (var n = 1; n <= 3; n++) {
    var offset = parseInt(rows[n].slice(0, 10), 10);
    assert.strictEqual(text.slice(offset, offset + 7), n + " 0 obj");
  }
});

test("the word wall filters by search and keeps unknown grades", function () {
  var groups = SM.ui.wall.groups("all", "");
  assert.ok(groups.length > 0);
  SM.ui.wall.groups("all", "do").forEach(function (group) {
    group.words.forEach(function (word) { assert.ok(word.indexOf("do") >= 0, word); });
  });
  assert.strictEqual(SM.ui.wall.groups("K-2", "zzzz").length, 0);
});

test("every kind has its own short tune, the same each time", function () {
  var tune = SM.ui.sound.phrase("dog");
  assert.ok(tune.length >= 3 && tune.length <= 5);
  assert.deepStrictEqual(SM.ui.sound.phrase("dog"), tune);
  assert.notDeepStrictEqual(SM.ui.sound.phrase("cat"), tune);
  tune.forEach(function (note) { assert.ok(isFinite(note) && note > 0); });
});

test("the word bank prints as posters: two letter sheets or one tabloid sheet", function () {
  var wall = SM.ui.wall;
  var letter = wall.printHtml("all", "letter");
  assert.strictEqual((letter.match(/class="printPage"/g) || []).length, 2, "two letter sheets");
  assert.ok(letter.indexOf("<li>police officer</li>") > 0, "a two-word noun is there whole");
  ["Things", "Doing", "Looks", "Feelings", "How", "Where", "Small"].forEach(function (name) {
    assert.ok(letter.indexOf(">" + name + "<span>") > 0, name + " panel");
  });
  var firstSheet = letter.slice(0, letter.indexOf("class=\"printPage\"", 10));
  assert.ok(firstSheet.indexOf(">Things<span>") > 0 && firstSheet.indexOf(">Doing<span>") < 0, "Things alone on sheet one");
  var all = wall.groups("all", "").reduce(function (sum, group) { return sum + group.words.length; }, 0);
  assert.strictEqual((letter.match(/<li>/g) || []).length, all, "every word of the wall is printed once");
  // the long lists are sorted into areas: animals together, people together, moving apart from talking
  ["People", "Animals", "Food and drink", "Vehicles", "Places and buildings", "Moving", "Talking and sounds", "Colours", "Sizes"].forEach(function (area) {
    assert.ok(letter.indexOf(">" + area + "</li>") > 0, area + " area");
  });
  var things = wall.areasOf(wall.groups("all", "").filter(function (g) { return g.name === "Things"; })[0]);
  var animals = things.filter(function (a) { return a.name === "Animals"; })[0];
  assert.ok(animals && animals.words.indexOf("dog") >= 0 && animals.words.indexOf("octopus") >= 0 && animals.words.indexOf("boy") < 0, "animals together");
  var allAreaWords = things.reduce(function (sum, a) { return sum + a.words.length; }, 0);
  assert.strictEqual(allAreaWords, wall.groups("all", "").filter(function (g) { return g.name === "Things"; })[0].words.length, "no thing lost in the sorting");
  var tabloid = wall.printHtml("K-2", "tabloid");
  assert.strictEqual((tabloid.match(/class="printPage"/g) || []).length, 1, "one tabloid sheet");
  assert.ok(tabloid.indexOf("width:17in;height:11in") > 0, "tabloid landscape");
  assert.ok(tabloid.indexOf("Kindergarten to grade 2") > 0);
  assert.ok((tabloid.match(/<li>/g) || []).length < all, "the K-2 band prints fewer words");
  var css = require("fs").readFileSync(require("path").join(__dirname, "..", "src", "css", "ui.css"), "utf8");
  var printRules = css.slice(css.indexOf("body.printingWall > *:not(#printWall)"));
  assert.ok(printRules.indexOf("body.printingWall #printWall { display: block !important") > 0, "the sheets show on paper");
  assert.strictEqual(wall.pageStyle("letter"), "@page { size: 11in 8.5in; margin: 0; }");
  assert.strictEqual(wall.pageStyle("tabloid"), "@page { size: 17in 11in; margin: 0; }");
});

test("printing the story puts the stage picture and every line on one sheet", function () {
  var printer = SM.ui.printer;
  var lines = ["The boy walks.", "The dog <barks> & \"runs\".", "The cat sleeps."];
  var html = printer.printHtml("data:image/png;base64,AAAA", lines, "My story");
  assert.strictEqual((html.match(/class="printStoryPage"/g) || []).length, 1, "one sheet");
  assert.ok(html.indexOf("<img class=\"printStoryPicture\" src=\"data:image/png;base64,AAAA\"") > 0, "the stage picture");
  assert.strictEqual((html.match(/<li>/g) || []).length, 3, "every line printed once");
  assert.ok(html.indexOf("<li>The dog &lt;barks&gt; &amp; &quot;runs&quot;.</li>") > 0, "lines are escaped");
  assert.ok(html.indexOf("font-size:22pt") > 0, "a short story prints in big letters");
  assert.ok(html.indexOf("printStoryName") > 0, "a line for the child's name");
  // the letters shrink in steps as the story grows
  assert.strictEqual(printer.fontPt(6), 22);
  assert.strictEqual(printer.fontPt(7), 18);
  assert.strictEqual(printer.fontPt(12), 18);
  assert.strictEqual(printer.fontPt(13), 14);
  assert.strictEqual(printer.fontPt(20), 14);
  assert.strictEqual(printer.fontPt(21), 11);
  var long = [];
  for (var i = 0; i < 15; i++) long.push("Line " + i + ".");
  assert.ok(printer.printHtml("", long, "My story").indexOf("font-size:14pt") > 0, "fifteen lines print smaller");
  // no picture, no story: still a sheet with a note
  var empty = printer.printHtml("", [], "My story");
  assert.ok(empty.indexOf("<img") < 0, "no picture when there is none");
  assert.ok(empty.indexOf("No story yet") > 0, "a note instead of lines");
  var css = require("fs").readFileSync(require("path").join(__dirname, "..", "src", "css", "ui.css"), "utf8");
  assert.ok(css.indexOf("body.printingStory > *:not(#printStory) { display: none !important; }") > 0, "only the sheet is on the paper");
  assert.ok(css.indexOf("body.printingStory #printStory { display: block !important; }") > 0, "the sheet shows on paper");
});
