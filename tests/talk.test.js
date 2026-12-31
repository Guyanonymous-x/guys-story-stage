// Talk between characters (D75): ways of talking with their own bubbles
// and voices, questions and answers, asking and telling someone to do
// something, thought clouds with the thing thought of drawn inside, and
// two or more characters chatting turn about.
var assert = require("assert");
var SM = globalThis.SM;
var packs = SM.lexicon.packs;

// the core words only, whatever packs an earlier test file left on
function test(name, fn) {
  globalThis.test(name, function () {
    var was = packs.enabled();
    packs.set([]);
    try { fn(); } finally { packs.set(was); }
  });
}

function world() {
  var w = new SM.World();
  var count = 0, sentence = 0;
  w.names = {};
  w.random = function () { return 0; };
  w.settings = function () { return { surprises: true }; };
  w.said = [];
  w.poses = {};
  w.onBubble = function (e, text, style) { w.said.push({ kind: e.kind, text: text, style: style }); };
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
  w.tick = function () {
    w.update(1 / 60);
    w.sounds.length = 0;
    w.entities.forEach(function (ent) {
      if (!ent.alive) return;
      var seen = w.poses[ent.kind] = w.poses[ent.kind] || [];
      if (seen[seen.length - 1] !== ent.pose) seen.push(ent.pose);
    });
  };
  w.until = function (seconds) { for (var i = 0; i < seconds * 60 && w.busy(); i++) w.tick(); return !w.busy(); };
  w.run = function (seconds) { for (var i = 0; i < seconds * 60; i++) w.tick(); };
  w.find = function (kind) { return w.entities.filter(function (ent) { return ent.alive && ent.kind === kind; })[0]; };
  w.lines = function (kind) { return w.said.filter(function (line) { return line.kind === kind; }); };
  return w;
}
function stage(lines) {
  var w = world();
  lines.forEach(function (line) { w.say(line); });
  w.until(6);
  w.said.length = 0;
  w.poses = {};
  return w;
}
function parse(text, w) {
  var count = 100;
  return SM.parser.parse(text, { entities: w ? w.alive() : [], provisional: {}, names: {},
    nextId: function (kind) { return kind + "_" + (++count); } }, {});
}
function firstAct(res) { return res.actions.filter(function (act) { return act.type === "act"; })[0]; }

// ---------- parser: each way of talking ----------

test("talk: each new way of talking reads as its own verb with its own style", function () {
  var w = stage(["There is a boy.", "There is a dog."]);
  [["The boy mumbles.", "mumble", "mumble"],
   ["The boy mutters.", "mumble", "mumble"],
   ["The boy cheers.", "cheer", "cheer"],
   ["The boy whispers, \"Shh.\"", "whisper", "whisper"],
   ["The boy shouts hello.", "shout", "shout"],
   ["The boy yells hello.", "shout", "shout"],
   ["The boy sings.", "sing", "sing"],
   ["The boy laughs, \"You are funny.\"", "laugh", "laugh"],
   ["The boy cries, \"I lost my ball.\"", "cry", "cry"],
   ["The boy answers yes.", "answer", "answer"],
   ["The boy replies yes.", "answer", "answer"],
   ["The boy thinks about a dog.", "think", "think"],
   ["The boy imagines a dog.", "think", "think"],
   ["The boy wonders where the dog is.", "wonder", "wonder"],
   ["The boy asks the dog where the ball is.", "ask", "ask"],
   ["The boy tells the dog to sit.", "tell", "tell"],
   ["The dog growls.", "roar", "growl"]].forEach(function (row) {
    var act = firstAct(parse(row[0], w));
    assert.ok(act, row[0] + " gives an act");
    assert.strictEqual(act.verb, row[1], row[0] + " verb " + act.verb);
    assert.strictEqual(act.style, row[2], row[0] + " style");
  });
});

test("talk: cheer is loud, mumble is quiet, and told and thought are past forms", function () {
  var w = stage(["There is a boy.", "There is a dog."]);
  assert.strictEqual(firstAct(parse("The boy cheers, \"We won.\"", w)).volume, "big");
  assert.strictEqual(firstAct(parse("The boy mumbles, \"Okay.\"", w)).volume, "small");
  assert.strictEqual(firstAct(parse("The boy told the dog to sit.", w)).verb, "tell");
  assert.strictEqual(firstAct(parse("The boy thought about a dog.", w)).verb, "think");
});

test("talk: a question asked is turned round into a question, with its kind and the thing it names", function () {
  var w = stage(["There is a boy.", "There is a girl.", "There is a ball."]);
  var act = firstAct(parse("The boy asks the girl where the ball is.", w));
  assert.strictEqual(act.text, "Where is the ball?");
  assert.strictEqual(act.question, "where");
  assert.strictEqual(act.about, "ball");
  assert.strictEqual(act.target, w.find("girl").id);
  act = firstAct(parse("The boy asks the girl if she is happy.", w));
  assert.strictEqual(act.text, "Is she happy?");
  assert.strictEqual(act.question, "yesno");
  act = firstAct(parse("The boy asks the girl why the sky is blue.", w));
  assert.strictEqual(act.text, "Why is the sky blue?");
  assert.strictEqual(act.question, "why");
  act = firstAct(parse("The boy asks where the ball is.", w));
  assert.strictEqual(act.text, "Where is the ball?");
  act = firstAct(parse("The girl asks the boy, \"Do you like cake?\"", w));
  assert.strictEqual(act.question, "yesno");
  assert.strictEqual(act.target, w.find("boy").id);
});

test("talk: asking or telling someone to do something makes them do it after the words", function () {
  var w = stage(["There is a boy.", "There is a girl.", "There is a dog."]);
  var res = parse("The boy asks the girl to dance.", w);
  var acts = res.actions.filter(function (act) { return act.type === "act"; });
  assert.strictEqual(acts[0].verb, "ask");
  assert.strictEqual(acts[0].text, "Will you dance?");
  assert.strictEqual(acts[1].verb, "dance");
  assert.strictEqual(acts[1].id, w.find("girl").id, "the girl dances, not the boy");
  res = parse("The girl tells the dog to sit.", w);
  acts = res.actions.filter(function (act) { return act.type === "act"; });
  assert.strictEqual(acts[0].text, "Sit!");
  assert.strictEqual(acts[1].verb, "sit");
  assert.strictEqual(acts[1].id, w.find("dog").id);
  res = parse("The girl tells the dog not to bark.", w);
  acts = res.actions.filter(function (act) { return act.type === "act"; });
  assert.strictEqual(acts[0].text, "Do not bark!");
  assert.strictEqual(acts[1].verb, "stop", "told not to, the dog stops");
  assert.strictEqual(acts[1].id, w.find("dog").id);
  assert.strictEqual(res.spawns.length, 0);
});

test("talk: telling someone a quote speaks to them", function () {
  var w = stage(["There is a boy.", "There is a girl."]);
  var act = firstAct(parse("The girl tells the boy, \"Hello.\"", w));
  assert.strictEqual(act.verb, "tell");
  assert.strictEqual(act.text, "Hello.");
  assert.strictEqual(act.target, w.find("boy").id);
});

// ---------- thoughts spawn nothing ----------

test("talk: thinking about, dreaming of or wondering where puts nothing new on the stage", function () {
  var w = stage(["There is a boy.", "There is a girl."]);
  ["The boy thinks about ice cream.", "The girl dreams of a pony.", "The girl wonders where the cat is.",
   "The girl wonders quietly where the cat is.", "The boy thought about a red ball."].forEach(function (line) {
    var res = parse(line, w);
    assert.strictEqual(res.spawns.length, 0, line + " spawns nothing");
  });
  var act = firstAct(parse("The boy thought about a red ball.", w));
  assert.strictEqual(act.about, "ball");
  assert.strictEqual(act.aboutParts.body.colour, "red");
  act = firstAct(parse("The girl wonders where the cat is.", w));
  assert.strictEqual(act.text, "Where is the cat?");
  assert.strictEqual(act.about, "cat");
});

test("talk: a thought cloud carries a small picture of the thing, which is never on the stage", function () {
  var w = stage(["There is a boy."]);
  var before = w.entities.length;
  w.say("The boy thinks about a dog.");
  w.run(0.5);
  var cloud = w.bubbles.filter(function (b) { return b.id === w.find("boy").id; })[0];
  assert.ok(cloud, "a bubble");
  assert.strictEqual(cloud.style, "think");
  assert.strictEqual(cloud.size, "thought");
  assert.ok(cloud.picture && cloud.picture.kind === "dog", "the dog is in the cloud");
  assert.ok(cloud.picture.sketch);
  assert.strictEqual(w.entities.length, before, "no dog on the stage");
  assert.ok(!w.find("dog"));
  assert.strictEqual(w.find("boy").pose, "think");
  w.until(6);
  assert.strictEqual(w.find("boy").pose, "stand", "the thought ends");
});

test("talk: a dream of something shows it in the sleeper's cloud", function () {
  var w = stage(["There is a girl."]);
  w.say("The girl dreams of a horse.");
  w.run(0.5);
  var cloud = w.bubbles.filter(function (b) { return b.id === w.find("girl").id; })[0];
  assert.ok(cloud && cloud.picture && cloud.picture.kind === "horse");
  assert.strictEqual(w.find("girl").pose, "sleep");
  assert.ok(!w.find("horse"));
});

test("talk: wondering writes the question in the cloud", function () {
  var w = stage(["There is a girl."]);
  w.say("The girl wonders where the cat is.");
  w.run(0.5);
  assert.deepStrictEqual(w.lines("girl")[0], { kind: "girl", text: "Where is the cat?", style: "wonder" });
  assert.ok(!w.find("cat"));
});

test("talk: sketch refuses words that are not things", function () {
  var w = world();
  assert.strictEqual(w.sketch("nothing at all"), null);
  var pic = w.sketch("ball", { body: { colour: "red" } });
  assert.ok(pic && pic.kind === "ball" && pic.sketch);
  assert.strictEqual(w.entities.indexOf(pic), -1);
});

// ---------- answers ----------

test("talk: a dog asked a question answers with its own noise", function () {
  var w = stage(["There is a boy.", "There is a dog."]);
  w.say("The boy asks the dog where the bone is.");
  w.until(8);
  assert.deepStrictEqual(w.lines("boy")[0], { kind: "boy", text: "Where is the bone?", style: "ask" });
  var answer = w.lines("dog")[0];
  assert.ok(answer, "the dog answers");
  assert.strictEqual(answer.text, "Woof?");
  assert.strictEqual(answer.style, "answer");
});

test("talk: asked where a thing on the stage is, a person says Over there! and points", function () {
  var w = stage(["There is a boy.", "There is a girl.", "There is a ball."]);
  w.say("The boy asks the girl where the ball is.");
  w.until(8);
  assert.strictEqual(w.lines("girl")[0].text, "Over there!");
  assert.ok(w.poses.girl.indexOf("point") >= 0, "she points: " + w.poses.girl.join(","));
});

test("talk: a yes or no question gets Yes! and a nod; anything else I don't know. and a shrug", function () {
  var w = stage(["There is a boy.", "There is a girl."]);
  w.say("The boy asks the girl if she is happy.");
  w.until(8);
  assert.strictEqual(w.lines("girl")[0].text, "Yes!");
  assert.ok(w.poses.girl.indexOf("nod") >= 0);
  var w2 = stage(["There is a boy.", "There is a girl."]);
  w2.say("The boy asks the girl why the sky is blue.");
  w2.until(8);
  assert.strictEqual(w2.lines("girl")[0].text, "I don't know.");
  assert.ok(w2.poses.girl.indexOf("shrug") >= 0);
  var w3 = stage(["There is a boy.", "There is a girl."]);
  w3.say("The boy asks the girl where the ball is.");
  w3.until(8);
  assert.strictEqual(w3.lines("girl")[0].text, "I don't know.", "no ball on the stage");
});

test("talk: answering yes nods, answering no shakes the head", function () {
  var w = stage(["There is a girl."]);
  w.say("The girl answers yes.");
  w.until(6);
  assert.ok(w.poses.girl.indexOf("nod") >= 0, "nod: " + w.poses.girl.join(","));
  var w2 = stage(["There is a girl."]);
  w2.say("The girl answers no.");
  w2.until(6);
  assert.ok(w2.poses.girl.indexOf("shake") >= 0, "shake: " + w2.poses.girl.join(","));
  assert.strictEqual(w2.lines("girl")[0].style, "answer");
});

test("talk: the one asked to dance dances after the question, the one told to sit sits", function () {
  var w = stage(["There is a boy.", "There is a girl."]);
  w.say("The boy asks the girl to dance.");
  w.until(10);
  assert.strictEqual(w.lines("boy")[0].text, "Will you dance?");
  assert.ok(w.poses.girl.indexOf("dance") >= 0, "she dances: " + w.poses.girl.join(","));
  assert.ok(!w.poses.boy || w.poses.boy.indexOf("dance") < 0, "he does not");
  var w2 = stage(["There is a girl.", "There is a dog."]);
  w2.say("The girl tells the dog to sit.");
  w2.until(10);
  assert.strictEqual(w2.lines("girl")[0].text, "Sit!");
  assert.strictEqual(w2.lines("girl")[0].style, "tell");
  assert.ok(w2.poses.dog.indexOf("sit") >= 0, "the dog sits: " + w2.poses.dog.join(","));
});

// ---------- ways of saying it on the stage ----------

test("talk: words laughed, cried, cheered, mumbled and growled carry their style to the bubble", function () {
  var w = stage(["There is a boy.", "There is a bear."]);
  w.say("The boy laughs, \"You are funny.\"");
  w.until(6);
  assert.deepStrictEqual(w.lines("boy")[0], { kind: "boy", text: "Ha ha! You are funny.", style: "laugh" });
  w.said.length = 0;
  w.say("The boy cries, \"I lost my ball.\"");
  w.until(6);
  assert.deepStrictEqual(w.lines("boy")[0], { kind: "boy", text: "I lost my ball.", style: "cry" });
  w.said.length = 0;
  w.say("The boy cheers.");
  w.until(6);
  assert.deepStrictEqual(w.lines("boy")[0], { kind: "boy", text: "Hooray!", style: "cheer" });
  w.said.length = 0;
  w.say("The boy mumbles.");
  w.until(6);
  assert.deepStrictEqual(w.lines("boy")[0], { kind: "boy", text: "mumble mumble", style: "mumble" });
  w.said.length = 0;
  w.say("The bear growls, \"Go away.\"");
  w.until(6);
  assert.deepStrictEqual(w.lines("bear")[0], { kind: "bear", text: "Go away.", style: "growl" });
});

test("talk: with the Animals pack on, growl is its own word and still growls in a jagged bubble", function () {
  packs.set(["animals"]);
  var w = stage(["There is a bear."]);
  var act = firstAct(parse("The bear growls, \"Go away.\"", w));
  assert.strictEqual(act.verb, "growl");
  assert.strictEqual(act.style, "growl");
  w.say("The bear growls, \"Go away.\"");
  w.until(6);
  assert.deepStrictEqual(w.lines("bear")[0], { kind: "bear", text: "Go away.", style: "growl" });
});

test("talk: a plain laugh and a plain cry still work as before", function () {
  var w = stage(["There is a boy."]);
  w.say("The boy laughs.");
  w.until(6);
  assert.strictEqual(w.lines("boy")[0].text, "Ha ha ha!");
  w.said.length = 0;
  w.say("The boy cries.");
  w.until(6);
  assert.strictEqual(w.lines("boy").length, 0, "crying alone has tears, no words");
});

// ---------- chat ----------

test("talk: two who chat face each other and take turns with small ... bubbles", function () {
  var w = stage(["There is a boy.", "There is a girl."]);
  var res = w.say("The boy and the girl chat.");
  var par = res.actions.filter(function (act) { return act.type === "parallel"; })[0];
  assert.ok(par, "they chat together");
  assert.strictEqual(par.items.length, 2);
  par.items.forEach(function (item) { assert.strictEqual(item.chat.length, 2); });
  w.until(8);
  var turns = w.said.map(function (line) { return line.kind; });
  assert.ok(turns.length >= 4, "turns: " + turns.join(","));
  for (var i = 1; i < turns.length; i++) assert.notStrictEqual(turns[i], turns[i - 1], "turn about: " + turns.join(","));
  w.said.forEach(function (line) { assert.strictEqual(line.text, "..."); assert.strictEqual(line.style, "chat"); });
  var boy = w.find("boy"), girl = w.find("girl");
  if (Math.abs(boy.x - girl.x) > 2) {
    assert.strictEqual(boy.facing, girl.x >= boy.x ? 1 : -1, "the boy faces the girl");
    assert.strictEqual(girl.facing, boy.x >= girl.x ? 1 : -1, "the girl faces the boy");
  }
});

test("talk: one who talks alone still says Blah blah blah.", function () {
  var w = stage(["There is a boy."]);
  w.say("The boy talks.");
  w.until(6);
  assert.strictEqual(w.lines("boy")[0].text, "Blah blah blah.");
});

// ---------- voices ----------

test("talk: voices change for the way a line is said", function () {
  var V = SM.ui.voices;
  var base = { pitch: 1, rate: 1, volume: 1, name: "x" };
  assert.strictEqual(V.styled(base, "nothing"), base, "no style, same voice");
  var whisper = V.styled(base, "whisper");
  assert.ok(whisper.volume < 0.5 && whisper.style === "whisper" && whisper.name === "x");
  assert.ok(V.styled(base, "growl").pitch < 1);
  assert.ok(V.styled(base, "ask").pitch > 1);
  assert.strictEqual(V.styled(base, "shout").volume, 1, "loudness never past 1");
  Object.keys(V.STYLES).forEach(function (style) {
    var voice = V.styled(base, style);
    assert.ok(voice.pitch >= 0.1 && voice.pitch <= 2 && voice.rate >= 0.5 && voice.rate <= 2, style);
  });
  assert.strictEqual(V.styleLine("ask", "Where is the ball."), "Where is the ball?");
  assert.strictEqual(V.styleLine("cheer", "We won"), "We won!");
  assert.strictEqual(V.styleLine("laugh", "You are funny."), "Ha ha! You are funny.");
  assert.strictEqual(V.styleLine("laugh", "Ha ha ha!"), "Ha ha ha!");
  assert.strictEqual(V.styleLine("growl", "Go away."), "Grrr. Go away.");
  assert.strictEqual(V.styleLine("cry", "I lost my ball."), "I lost my baaall.");
  assert.strictEqual(V.styleLine("whisper", "Shh."), "Shh.");
  assert.strictEqual(V.styleLine("ask", ""), "");
});

// ---------- drawing ----------

test("talk: every bubble style and a picture in a cloud draw cleanly", function () {
  var renderer = new SM.Renderer(new SM.FakeCanvas(960, 540));
  var w = stage(["There is a boy.", "There is a girl.", "There is a dog."]);
  var boy = w.find("boy");
  ["ask", "tell", "answer", "shout", "cheer", "whisper", "mumble", "sing", "cry", "laugh", "growl", "chat", null].forEach(function (style) {
    w.bubble(boy, "Hello there", 1, "normal", style);
    renderer.draw(w);
    w.run(0.2);
    renderer.draw(w);
  });
  ["dog", "horse", "ball", "ice cream", "tree", "sun"].forEach(function (kind) {
    var pic = w.sketch(kind);
    assert.ok(pic, kind);
    w.bubble(boy, "", 1, "thought", "think", pic);
    renderer.draw(w);
    w.bubble(boy, "Where is it?", 1, "thought", "wonder", pic);
    renderer.draw(w);
  });
  w.say("The girl thinks about a red ball.");
  w.run(0.5);
  renderer.draw(w);
  assert.deepStrictEqual(renderer.ctx.bad || [], [], "drew cleanly");
});
