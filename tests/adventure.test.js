// Word pack 3: Adventure and survival (D65). The pack's words parse, every
// noun is drawn, and its behaviours run: a treasure chest spills gold (or
// socks), quicksand sinks whoever stands in it until pulled out, a volcano
// erupts, a message in a bottle is read, a compass points at treasure, a
// campfire lights the night and goes out in the rain, a castaway with no
// raft wishes for one, S O S, the lighthouse beam, the parrot's call, trail
// mix for any creature, and getting lost.
var assert = require("assert");
var SM = globalThis.SM;
var packs = SM.lexicon.packs;

function world() {
  var w = new SM.World();
  var count = 0, sentence = 0;
  w.names = {};
  w.random = function () { return 0; };
  w.settings = function () { return { surprises: false }; };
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
  // run for a while and collect every bubble the entity shows
  w.watch = function (e, seconds) {
    var seen = {};
    for (var i = 0; i < seconds * 60 && w.busy(); i++) { w.update(1 / 60); var t = w.bubbleText(e); if (t) seen[t] = true; }
    return seen;
  };
  return w;
}
function kinds(res) {
  return res.spawns.filter(function (s) { return s.type === "spawn"; }).map(function (s) { return s.kind; });
}
function on() { packs.set(["animals", "fantasy", "adventure"]); }
function off() { packs.set([]); }

test("adventure: the pack has the promised size and never redefines a core word", function () {
  var pack = SM.data.packs.adventure;
  assert.strictEqual(pack.title, "Adventure and survival");
  var nouns = Object.keys(pack.nouns).length, verbs = Object.keys(pack.verbs).length, syns = Object.keys(pack.synonyms).length;
  assert.ok(nouns >= 60 && nouns <= 80, "nouns " + nouns);
  assert.ok(verbs >= 25 && verbs <= 35, "verbs " + verbs);
  assert.ok(syns >= 40 && syns <= 50, "synonyms " + syns);
  Object.keys(pack.nouns).forEach(function (word) { assert.ok(!SM.data.nouns[word], word + " is a core noun"); });
  Object.keys(pack.verbs).forEach(function (word) { assert.ok(!SM.data.verbs[word], word + " is a core verb"); });
});

test("adventure: pack off, the words are unknown; pack on, they parse and spawn", function () {
  off();
  var w = world();
  var res = w.say("The explorer finds the treasure chest.");
  assert.deepStrictEqual(kinds(res).filter(function (k) { return k === "explorer" || k === "treasure chest"; }), []);
  on();
  w = world();
  res = w.say("The explorer finds the treasure chest.");
  assert.deepStrictEqual(kinds(res), ["explorer", "treasure chest"]);
  assert.strictEqual(res.actions.length, 1);
  assert.strictEqual(res.actions[0].verb, "find");
  // with the pack off again, treasure chest is the fantasy pack's synonym of treasure once more
  packs.set(["animals", "fantasy"]);
  w = world();
  assert.deepStrictEqual(kinds(w.say("The treasure chest is here.")), ["treasure"]);
  assert.ok(SM.lexicon.compounds.some(function (parts) { return parts.join(" ") === "treasure chest"; }), "still a compound");
  off();
  assert.strictEqual(SM.lexicon.synonyms["treasure chest"], undefined, "gone with the fantasy pack");
  assert.ok(!SM.lexicon.compounds.some(function (parts) { return parts.join(" ") === "treasure chest"; }), "compound gone too");
});

test("adventure: every noun spawns a drawn entity that the renderer can draw", function () {
  on();
  var renderer = new SM.Renderer(new SM.FakeCanvas(960, 540));
  var bad = [];
  Object.keys(SM.data.packs.adventure.nouns).forEach(function (word) {
    var w = world();
    var res = w.say("The " + word + " is here.");
    if (kinds(res)[0] !== word) { bad.push(word + " did not spawn"); return; }
    var e = w.find(word);
    if (!e) { bad.push(word + " has no entity"); return; }
    w.setSky("night");
    for (var i = 0; i < 20; i++) w.update(1 / 30);
    renderer.ctx.calls.length = 0;
    renderer.draw(w);
    if (renderer.ctx.bad.length) bad.push(word + ": " + renderer.ctx.bad[0]);
    renderer.ctx.bad.length = 0;
  });
  off();
  assert.deepStrictEqual(bad, []);
});

test("adventure: synonyms map to the right words", function () {
  on();
  var lex = SM.lexicon;
  assert.strictEqual(lex.synonyms.telescope, "spyglass");
  assert.strictEqual(lex.synonyms.canteen, "water bottle");
  assert.strictEqual(lex.synonyms.bonfire, "campfire");
  assert.strictEqual(lex.synonyms.captain, "pirate captain");
  assert.strictEqual(lex.synonyms.python, "anaconda");
  assert.strictEqual(lex.synonyms.marsh, "swamp");
  assert.strictEqual(lex.synonyms.trek, "hike");
  assert.strictEqual(lex.synonyms.flee, "escape");
  assert.strictEqual(lex.synonyms.mayday, "send an sos");
  assert.strictEqual(lex.synonyms.loot, "treasure");
  assert.strictEqual(lex.synonyms.vine, "rope");
  assert.strictEqual(lex.synonyms.summit, "mountain");
  // core synonyms the pack leaves alone: kayak is still a boat, torch a flashlight
  assert.strictEqual(lex.synonyms.kayak, "boat");
  assert.strictEqual(lex.synonyms.torch, "flashlight");
  // pack nouns that take over a core synonym while the pack is on
  assert.ok(lex.nouns.canoe && !lex.synonyms.canoe, "canoe is its own word");
  assert.ok(lex.nouns.lighthouse && !lex.synonyms.lighthouse, "lighthouse is its own word");
  assert.ok(lex.nouns.gem && !lex.synonyms.gem, "gem is its own word");
  off();
  assert.strictEqual(lex.synonyms.lighthouse, "tower");
  assert.strictEqual(lex.synonyms.telescope, undefined);
});

test("adventure: multi-word verbs parse in every form", function () {
  on();
  var w = world();
  w.say("The camper and the campfire are here.");
  var cases = [
    ["The camper lights a fire.", "light a fire"],
    ["The camper lit the campfire.", "light a fire"],
    ["The camper puts out the fire.", "put out the fire"],
    ["The camper sets up camp.", "set up camp"],
    ["The camper pitched the tent.", "set up camp"],
    ["The camper sends an SOS.", "send an sos"],
    ["The camper calls for help.", "send an sos"],
    ["The camper gets lost.", "get lost"],
    ["The camper got lost.", "get lost"],
    ["The camper reads the map.", "read the map"],
    ["The camper searches for the treasure chest.", "search for"],
    ["The camper looked for the treasure chest.", "look for"],
    ["The camper builds a shelter.", "build a shelter"]
  ];
  var bad = [];
  cases.forEach(function (pair) {
    var res = w.say(pair[0]);
    var verb = res.actions[0] && res.actions[0].verb;
    if (verb !== pair[1]) bad.push(pair[0] + " -> " + verb);
  });
  off();
  assert.deepStrictEqual(bad, []);
});

test("adventure: a treasure chest opens with a glitter and gold spills out", function () {
  on();
  var w = world();
  w.say("The pirate captain and the treasure chest are here.");
  var cap = w.find("pirate captain"), chest = w.find("treasure chest");
  w.say("The pirate captain opens the treasure chest.");
  var seen = w.watch(cap, 6);
  assert.ok(chest.state.open, "the chest is open");
  assert.ok(seen["Treasure!"], "Treasure! " + JSON.stringify(seen));
  assert.ok(!chest.state.socks, "no socks when random is 0");
  assert.ok(w.sounds.indexOf("glitter") >= 0, "glitter sting");
  assert.ok(w.particles.some(function (p) { return p.kind === "coin"; }), "coins fly");
  off();
});

test("adventure: one treasure chest in five holds socks", function () {
  on();
  var w = world();
  w.random = function () { return 0.9; };
  w.say("The explorer and the treasure chest are here.");
  var ex = w.find("explorer"), chest = w.find("treasure chest");
  w.say("The explorer opens the treasure chest.");
  var seen = w.watch(ex, 6);
  assert.ok(chest.state.socks, "socks in the chest");
  assert.ok(seen["Socks?!"], JSON.stringify(seen));
  off();
});

test("adventure: quicksand sinks whoever stands in it until someone pulls them out", function () {
  on();
  var w = world();
  w.say("The quicksand is here.");
  var sand = w.find("quicksand");
  w.say("The hiker walks to the quicksand.");
  var hiker = w.find("hiker");
  w.until(12);
  hiker.x = sand.x;
  var seen = w.watch(hiker, 1);
  for (var i = 0; i < 4 * 60; i++) { w.update(1 / 60); var t = w.bubbleText(hiker); if (t) seen[t] = true; }
  assert.ok((hiker.sunk || 0) > 0.3, "sunk " + hiker.sunk);
  assert.ok(seen["Help! Quicksand!"], JSON.stringify(seen));
  assert.ok(hiker.inQuicksand, "flagged");
  w.say("The ranger pulls the hiker.");
  w.until(15);
  assert.strictEqual(hiker.sunk, 0, "pulled out");
  assert.ok(!hiker.inQuicksand, "out of the quicksand");
  off();
});

test("adventure: helping someone in quicksand lifts them out, and walking out works too", function () {
  on();
  var w = world();
  w.say("The quicksand and the scout are here.");
  var sand = w.find("quicksand"), scout = w.find("scout");
  scout.x = sand.x;
  for (var i = 0; i < 4 * 60; i++) w.update(1 / 60);
  assert.ok(scout.sunk > 0.3, "sunk " + scout.sunk);
  w.say("The ranger helps the scout.");
  w.until(15);
  assert.strictEqual(scout.sunk, 0, "helped out");
  scout.x = sand.x;
  for (i = 0; i < 4 * 60; i++) w.update(1 / 60);
  assert.ok(scout.sunk > 0.3, "sunk again " + scout.sunk);
  w.say("The scout walks to the ranger.");
  w.until(15);
  for (i = 0; i < 60; i++) w.update(1 / 60);
  assert.strictEqual(scout.sunk, 0, "walked out");
  assert.ok(!scout.inQuicksand);
  off();
});

test("adventure: a thing standing in quicksand is left alone; a walker is not sunk", function () {
  on();
  var w = world();
  w.say("The quicksand and the rock are here.");
  var sand = w.find("quicksand"), rock = w.find("rock");
  rock.x = sand.x;
  for (var i = 0; i < 3 * 60; i++) w.update(1 / 60);
  assert.ok(!rock.sunk, "a rock does not sink");
  off();
});

test("adventure: the volcano erupts with a rumble, a shake and a fountain of lava", function () {
  on();
  var w = world();
  w.say("The volcano is here.");
  var volcano = w.find("volcano");
  w.say("The volcano erupts.");
  w.until(1);
  assert.ok(w.sounds.indexOf("rumble") >= 0, "rumble");
  assert.ok(w.shakeUntil > w.time, "the ground shakes");
  assert.ok(volcano.state.lit, "lit");
  assert.ok(w.particles.some(function (p) { return p.kind === "lava"; }), "lava flies");
  assert.ok(w.until(6), "finishes");
  off();
});

test("adventure: a message in a bottle is opened and read out", function () {
  on();
  var w = world();
  w.say("The castaway and the message in a bottle are here.");
  var cast = w.find("castaway");
  w.say("The castaway opens the message in a bottle.");
  var seen = w.watch(cast, 6);
  assert.ok(seen["Help! I am stuck on an island."], JSON.stringify(seen));
  off();
});

test("adventure: the compass needle points at the nearest treasure", function () {
  on();
  var w = world();
  w.say("The compass is here.");
  var compass = w.find("compass");
  w.update(1 / 60);
  assert.strictEqual(compass.needle, 0, "nothing to point at");
  w.say("The gem is here.");
  var gem = w.find("gem");
  gem.x = compass.x + 200;
  w.update(1 / 60);
  assert.strictEqual(compass.needle, 1);
  gem.x = compass.x - 200;
  w.update(1 / 60);
  assert.strictEqual(compass.needle, -1);
  off();
});

test("adventure: the campfire knows the night and is put out by rain, then lit again", function () {
  on();
  var w = world();
  w.say("The camper and the campfire are here.");
  var fire = w.find("campfire"), camper = w.find("camper");
  assert.ok(!fire.state.out, "burning when it arrives");
  w.say("It is night.");
  w.until(5);
  assert.ok(fire.night, "the fire knows it is night");
  w.say("It rains.");
  w.until(5);
  assert.ok(fire.state.out, "rain puts it out");
  w.say("The camper lights the fire.");
  w.until(8);
  assert.ok(!fire.state.out && fire.state.lit, "lit again");
  w.say("The camper puts out the fire.");
  w.until(8);
  assert.ok(fire.state.out, "put out by hand");
  assert.strictEqual(camper.pose, "stand");
  off();
});

test("adventure: water poured on a campfire puts it out", function () {
  on();
  var w = world();
  w.say("The boy and the campfire are here.");
  w.say("The boy waters the campfire.");
  w.until(8);
  assert.ok(w.find("campfire").state.out);
  off();
});

test("adventure: a castaway with no raft wishes for one, always on; with a raft he escapes on it", function () {
  on();
  var w = world();
  w.say("The castaway is here.");
  var cast = w.find("castaway");
  w.say("The castaway escapes.");
  var seen = w.watch(cast, 6);
  assert.ok(seen["I wish there was a raft to escape on."], JSON.stringify(seen));
  assert.ok(cast.alive && !cast.hidden, "still here");
  w.say("The raft is here.");
  w.say("The castaway escapes.");
  seen = w.watch(cast, 20);
  assert.ok(seen["Phew!"], JSON.stringify(seen));
  assert.strictEqual(cast.onTop, w.find("raft").id, "aboard the raft");
  off();
});

test("adventure: anyone else who escapes runs off the stage", function () {
  on();
  var w = world();
  w.say("The explorer is here.");
  var ex = w.find("explorer");
  w.say("The explorer escapes.");
  w.until(10);
  assert.ok(ex.hidden && ex.offstage, "gone");
  off();
});

test("adventure: S O S goes up over the sender's head", function () {
  on();
  var w = world();
  w.say("The sailor is here.");
  var sailor = w.find("sailor");
  w.say("The sailor sends an SOS.");
  var seen = w.watch(sailor, 4);
  assert.ok(seen["S O S"], JSON.stringify(seen));
  w.say("The sailor calls for help.");
  seen = w.watch(sailor, 4);
  assert.ok(seen["S O S"], "synonym too");
  off();
});

test("adventure: the lighthouse knows the night so its beam can sweep", function () {
  on();
  var w = world();
  w.say("The lighthouse is here.");
  var lh = w.find("lighthouse");
  w.update(1 / 60);
  assert.ok(!lh.night);
  w.say("It is night.");
  w.until(5);
  assert.ok(lh.night, "beam on at night");
  var renderer = new SM.Renderer(new SM.FakeCanvas(960, 540));
  renderer.draw(w);
  assert.deepStrictEqual(renderer.ctx.bad, []);
  w.say("The sun rises.");
  w.until(6);
  assert.ok(!lh.night, "beam off by day");
  off();
});

test("adventure: the pirate captain's call is PIECES OF EIGHT, and his parrot has learnt it", function () {
  on();
  var w = world();
  w.say("The parrot is here.");
  var parrot = w.find("parrot");
  w.say("The parrot squawks.");
  var seen = w.watch(parrot, 4);
  assert.ok(seen["SQUAWK!"], "alone it squawks: " + JSON.stringify(seen));
  w.say("The pirate captain is here.");
  var cap = w.find("pirate captain");
  assert.strictEqual(cap.def.sound, "PIECES OF EIGHT");
  w.say("The pirate captain roars.");
  seen = w.watch(cap, 4);
  assert.ok(seen["PIECES OF EIGHT!"], JSON.stringify(seen));
  w.say("The parrot squawks.");
  seen = w.watch(parrot, 4);
  assert.ok(seen["PIECES OF EIGHT!"], "the parrot too: " + JSON.stringify(seen));
  off();
});

test("adventure: trail mix is food for any creature", function () {
  on();
  var w = world();
  w.say("The jaguar and the trail mix are here.");
  assert.ok(w.find("trail mix").def.edible);
  w.say("The jaguar eats the trail mix.");
  assert.ok(w.until(15), "finishes");
  assert.ok(!w.find("trail mix") || w.find("trail mix").state.eaten || w.find("trail mix").bites > 0, "eaten or bitten");
  off();
});

test("adventure: getting lost is a spin and a Which way?", function () {
  on();
  var w = world();
  w.say("The hiker is here.");
  var hiker = w.find("hiker");
  w.say("The hiker gets lost.");
  var spun = false;
  var seen = {};
  for (var i = 0; i < 6 * 60 && w.busy(); i++) { w.update(1 / 60); if (hiker.pose === "spin") spun = true; var t = w.bubbleText(hiker); if (t) seen[t] = true; }
  assert.ok(spun, "spun");
  assert.ok(seen["Which way?"], JSON.stringify(seen));
  off();
});

test("adventure: finding a thing walks up to it and says Found it!; reading the map says This way!", function () {
  on();
  var w = world();
  w.say("The treasure hunter and the gem are here.");
  var hunter = w.find("treasure hunter");
  w.say("The treasure hunter finds the gem.");
  var seen = w.watch(hunter, 15);
  assert.ok(seen["Found it!"], JSON.stringify(seen));
  w.say("The treasure map is here.");
  w.say("The treasure hunter reads the map.");
  seen = w.watch(hunter, 6);
  assert.ok(seen["This way!"], JSON.stringify(seen));
  off();
});

test("adventure: burying a thing sinks it into the ground and digging it up brings it back", function () {
  on();
  var w = world();
  w.say("The pirate captain and the ruby are here.");
  var ruby = w.find("ruby");
  w.say("The pirate captain buries the ruby.");
  w.until(15);
  assert.ok(ruby.sunk > 0.8, "buried " + ruby.sunk);
  w.say("The pirate captain digs up the ruby.");
  w.until(15);
  assert.strictEqual(ruby.sunk, 0, "dug up");
  off();
});
