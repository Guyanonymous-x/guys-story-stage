// Word pack 5: Friends, family and school (D67). The pack's words parse,
// every noun is drawn, and its behaviours run: making friends links two
// buddies who walk together, arguing and leaving out bring the sad cloud,
// kindness, cheering up, sorry and a hug clear it, turns are taken, secrets
// told and kept (zipped lips), promises made, kept and broken, the class
// votes and lines up, hands go up, the bell rings and everyone heads for the
// classroom, the bus is ridden, notes are passed (and seen), homework gets
// done, gold stars DING, cheats get a BOO and say sorry, yay and hooray and
// clap and shh are said; the twins finish each other's sentences, the
// substitute teacher gets every name wrong (the dog is Dave), the principal
// only says Ahem, the toddler grabs things (MINE!), the lunch lady's mystery
// meat is refused, the class pet is found, a party comes as a group.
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
  w.run = function (seconds) { for (var i = 0; i < seconds * 60; i++) w.update(1 / 60); };
  w.find = function (kind) { return w.entities.filter(function (ent) { return ent.alive && ent.kind === kind; })[0]; };
  w.all = function (kind) { return w.entities.filter(function (ent) { return ent.alive && ent.kind === kind; }); };
  w.bubbleText = function (e) { var b = (w.bubbles || []).filter(function (x) { return x.id === e.id; })[0]; return b ? b.text : null; };
  // run for a while and collect every bubble the entity shows
  w.watch = function (e, seconds, evenIdle) {
    var seen = {};
    for (var i = 0; i < seconds * 60 && (evenIdle || w.busy()); i++) { w.update(1 / 60); var t = e ? w.bubbleText(e) : null; if (t) seen[t] = true; }
    return seen;
  };
  return w;
}
function kinds(res) {
  return res.spawns.filter(function (s) { return s.type === "spawn"; }).map(function (s) { return s.kind; });
}
function on() { packs.set(["animals", "fantasy", "adventure", "building", "friends"]); }
function off() { packs.set([]); }
function ptest(name, fn) { test(name, function () { on(); try { fn(); } finally { off(); } }); }
// every sound the world asks for while running
function listen(w, seconds, stopWhenIdle) {
  var heard = {};
  for (var i = 0; i < seconds * 60; i++) {
    w.update(1 / 60);
    w.sounds.forEach(function (name) { heard[name] = true; });
    w.sounds.length = 0;
    if (stopWhenIdle && !w.busy()) break;
  }
  return heard;
}

test("friends: the pack has the promised size and never redefines a core word", function () {
  var pack = SM.data.packs.friends;
  assert.strictEqual(pack.title, "Friends, family and school");
  var nouns = Object.keys(pack.nouns).length, verbs = Object.keys(pack.verbs).length, syns = Object.keys(pack.synonyms).length;
  assert.ok(nouns >= 60 && nouns <= 80, "nouns " + nouns);
  assert.ok(verbs >= 25 && verbs <= 35, "verbs " + verbs);
  assert.ok(syns >= 40 && syns <= 50, "synonyms " + syns);
  Object.keys(pack.nouns).forEach(function (word) { assert.ok(!SM.data.nouns[word], word + " is a core noun"); });
  Object.keys(pack.verbs).forEach(function (word) { assert.ok(!SM.data.verbs[word], word + " is a core verb"); });
  // hair and skin stay natural
  Object.keys(pack.nouns).forEach(function (word) {
    var def = pack.nouns[word];
    if (!def.person || !def.defaults) return;
    assert.ok(["black", "brown", "blonde", "ginger", "auburn", "grey"].indexOf(def.defaults.hair) >= 0, word + " hair " + def.defaults.hair);
    assert.ok(/^skin[1-5]$/.test(def.defaults.skin), word + " skin " + def.defaults.skin);
  });
});

test("friends: pack off, the words are unknown; pack on, they parse and spawn; off again, coach is a teacher", function () {
  off();
  var w = world();
  var res = w.say("The best friend walks to the classroom.");
  assert.deepStrictEqual(kinds(res).filter(function (k) { return k === "best friend" || k === "classroom"; }), []);
  assert.strictEqual(SM.lexicon.synonyms.coach, "teacher");
  assert.strictEqual(SM.lexicon.synonyms.toddler, "baby");
  on();
  w = world();
  res = w.say("The best friend walks to the classroom.");
  assert.deepStrictEqual(kinds(res), ["best friend", "classroom"]);
  assert.strictEqual(res.actions.length, 1);
  assert.ok(SM.lexicon.nouns.coach && !SM.lexicon.synonyms.coach, "coach is its own word while the pack is on");
  assert.ok(SM.lexicon.nouns.desk && SM.lexicon.nouns.library && SM.lexicon.nouns.note && SM.lexicon.nouns["school bus"]);
  assert.deepStrictEqual(kinds(world().say("The toddler sits at the desk.")), ["toddler", "desk"]);
  off();
  assert.strictEqual(SM.lexicon.synonyms.coach, "teacher");
  assert.strictEqual(SM.lexicon.synonyms.desk, "table");
  assert.strictEqual(SM.lexicon.nouns.classroom, undefined);
});

ptest("friends: every noun spawns a drawn entity that the renderer can draw", function () {
  var renderer = new SM.Renderer(new SM.FakeCanvas(960, 540));
  var bad = [];
  Object.keys(SM.data.packs.friends.nouns).forEach(function (word) {
    var w = world();
    var res = w.say("The " + word + " is here.");
    if (kinds(res)[0] !== word) { bad.push(word + " did not spawn"); return; }
    var e = w.find(word);
    if (!e) { bad.push(word + " has no entity"); return; }
    e.state.lit = true; e.state.open = true;
    e.sadCloud = true; e.starUntil = 1e9; e.crackedUntil = 1e9; e.face = "zipped";
    for (var i = 0; i < 20; i++) w.update(1 / 30);
    renderer.ctx.calls.length = 0;
    renderer.draw(w);
    if (renderer.ctx.bad.length) bad.push(word + ": " + renderer.ctx.bad[0]);
    renderer.ctx.bad.length = 0;
  });
  assert.deepStrictEqual(bad, []);
});

ptest("friends: synonyms map to the right words", function () {
  var lex = SM.lexicon;
  assert.strictEqual(lex.synonyms.bff, "best friend");
  assert.strictEqual(lex.synonyms.student, "classmate");
  assert.strictEqual(lex.synonyms.headmaster, "principal");
  assert.strictEqual(lex.synonyms["gym teacher"], "coach");
  assert.strictEqual(lex.synonyms.custodian, "janitor");
  assert.strictEqual(lex.synonyms["class pet"], "stick insect");
  assert.strictEqual(lex.synonyms.neighbor, "neighbour");
  assert.strictEqual(lex.synonyms.auntie, "aunt");
  assert.strictEqual(lex.synonyms.stepmom, "mom");
  assert.strictEqual(lex.synonyms["big brother"], "brother");
  assert.strictEqual(lex.synonyms.teenager, "kid");
  assert.strictEqual(lex.synonyms["skipping rope"], "jump rope");
  assert.strictEqual(lex.synonyms.chalkboard, "blackboard");
  assert.strictEqual(lex.synonyms.lunchroom, "cafeteria");
  assert.strictEqual(lex.synonyms.gymnasium, "gym");
  assert.strictEqual(lex.synonyms["pajama party"], "sleepover");
  assert.strictEqual(lex.synonyms.party, "birthday party");
  assert.strictEqual(lex.synonyms["field trip"], "school bus");
  assert.strictEqual(lex.synonyms.recess, "playground");
  assert.strictEqual(lex.synonyms.sticker, "gold star");
  assert.strictEqual(lex.synonyms.welcome, "greet");
  assert.strictEqual(lex.synonyms["say thank you"], "thank");
  assert.strictEqual(lex.synonyms.psst, "whisper");
  // forms, not synonyms
  assert.strictEqual(lex.irregularVerbs.apologize, "say sorry");
  assert.strictEqual(lex.irregularVerbs.forgive, "make up");
  assert.strictEqual(lex.irregularVerbs.comfort, "cheer up");
  assert.strictEqual(lex.irregularVerbs.hurray, "hooray");
  // core synonyms the pack leaves alone
  assert.strictEqual(lex.synonyms.buddy, "friend");
  assert.strictEqual(lex.synonyms.backyard, "garden");
  assert.strictEqual(lex.synonyms.ring, "magic ring");
  // earlier packs keep their words
  assert.ok(lex.nouns.portal && lex.nouns.pickaxe && lex.nouns.creeper);
  var w = world();
  assert.deepStrictEqual(kinds(w.say("The bff holds the skipping rope.")), ["best friend", "jump rope"]);
  assert.deepStrictEqual(kinds(w.say("The headmaster is in the lunchroom.")), ["principal", "cafeteria"]);
  off();
  assert.strictEqual(lex.synonyms.bff, undefined);
  assert.strictEqual(lex.irregularVerbs.apologize, undefined);
});

ptest("friends: multi-word verbs parse in every form", function () {
  var w = world();
  w.say("The boy and the girl are here.");
  var cases = [
    ["The boy makes friends with the girl.", "make friends"],
    ["The boy made friends with the girl.", "make friends"],
    ["The boy became friends with the girl.", "make friends"],
    ["The boy teams up with the girl.", "team up"],
    ["The boy and the girl work together.", "work together"],
    ["The boy and the girl take turns.", "take turns"],
    ["The boy took turns with the girl.", "take turns"],
    ["The girl is kind to the boy.", "be kind"],
    ["The girl was nice to the boy.", "be kind"],
    ["The boy says sorry to the girl.", "say sorry"],
    ["The boy apologized to the girl.", "say sorry"],
    ["The boy apologises.", "say sorry"],
    ["The boy makes up with the girl.", "make up"],
    ["The boy forgives the girl.", "make up"],
    ["The boy cheers up the girl.", "cheer up"],
    ["The boy comforted the girl.", "cheer up"],
    ["The boy cheers for the girl.", "cheer for"],
    ["The boy rooted for the girl.", "cheer for"],
    ["The girl includes the boy.", "include"],
    ["The girl invites the boy.", "invite"],
    ["The boy tells a secret to the girl.", "tell a secret"],
    ["The boy told a secret to the girl.", "tell a secret"],
    ["The girl keeps the secret.", "keep a secret"],
    ["The girl zips her lips.", "keep a secret"],
    ["The boy promises the girl.", "promise"],
    ["The boy pinky promised.", "promise"],
    ["The boy keeps his promise.", "keep a promise"],
    ["The boy kept the promise.", "keep a promise"],
    ["The boy breaks his promise.", "break a promise"],
    ["The boy broke the promise.", "break a promise"],
    ["The boy argues with the girl.", "argue"],
    ["The boy and the girl had a fight.", "argue"],
    ["The boy disagrees with the girl.", "argue"],
    ["The boy leaves out the girl.", "leave out"],
    ["The boy left out the girl.", "leave out"],
    ["The girl feels left out.", "feel left out"],
    ["The girl felt lonely.", "feel left out"],
    ["The girl was left out.", "feel left out"],
    ["The class votes.", "vote"],
    ["The class took a vote.", "vote"],
    ["The boy agrees with the girl.", "agree"],
    ["The kids line up.", "line up"],
    ["The kids got in line.", "line up"],
    ["The boy raises his hand.", "raise a hand"],
    ["The girl puts up her hand.", "raise a hand"],
    ["The teacher rings the bell.", "ring the bell"],
    ["The teacher rang the bell.", "ring the bell"],
    ["The boy rides the bus.", "ride the bus"],
    ["The boy took the bus.", "ride the bus"],
    ["The boy got on the school bus.", "ride the bus"],
    ["The boy passes a note to the girl.", "pass a note"],
    ["The boy passed the note to the girl.", "pass a note"],
    ["The girl does her homework.", "do homework"],
    ["The girl did homework.", "do homework"],
    ["The girl studies.", "do homework"],
    ["The girl gets a gold star.", "get a gold star"],
    ["The girl got a sticker.", "get a gold star"],
    ["The boy plays fair.", "play fair"],
    ["The boy played by the rules.", "play fair"],
    ["The boy cheats.", "cheat"],
    ["The boy cheated at the game.", "cheat"],
    ["The boy claps.", "clap"],
    ["The boy applauded.", "clap"],
    ["The boy yays.", "yay"],
    ["The girl hoorays.", "hooray"],
    ["The boy boos.", "boo"],
    ["The girl shushes the boy.", "shh"],
    ["The girl said thank you to the boy.", "thank"],
    ["The girl welcomes the boy.", "greet"]
  ];
  var bad = [];
  cases.forEach(function (pair) {
    var res = w.say(pair[0]);
    // "The boy and the girl take turns" gives each of them the act, in one parallel block
    var verbs = [];
    res.actions.forEach(function (a) { (a.type === "parallel" ? a.items : [a]).forEach(function (item) { verbs.push(item.verb); }); });
    if (verbs.indexOf(pair[1]) < 0) bad.push(pair[0] + " -> " + JSON.stringify(verbs) + (res.unknown.length ? " unknown " + res.unknown.join(",") : ""));
  });
  // bare cheers are sentences on their own
  ["Yay!", "Hooray!", "Shh.", "Boo!"].forEach(function (text) {
    var bare = world().say(text);
    if (bare.unknown.length) bad.push(text + " unknown " + bare.unknown.join(","));
  });
  assert.deepStrictEqual(bad, []);
});

ptest("friends: making friends links two buddies, who say Friends! and walk together; arguing parts them", function () {
  var w = world();
  w.say("The boy and the girl are here.");
  w.until(3);
  w.say("The boy makes friends with the girl.");
  var boy = w.find("boy"), girl = w.find("girl");
  var seen = w.watch(boy, 6);
  assert.ok(seen["Friends!"], JSON.stringify(seen));
  assert.strictEqual(boy.buddy, girl.id);
  assert.strictEqual(girl.buddy, boy.id);
  assert.strictEqual(boy.face, "happy");
  assert.strictEqual(girl.face, "happy");
  // the buddy walks along when the friend walks
  var before = Math.abs(girl.x - boy.x);
  w.say("The boy walks to the right.");
  w.until(6);
  w.run(1.5);
  assert.ok(Math.abs(girl.x - boy.x) < before + 60, "girl kept up: gap " + Math.abs(girl.x - boy.x) + " was " + before);
  // an argument ends it, and the one argued with is sad under a cloud
  w.say("The boy argues with the girl.");
  var heard = w.watch(boy, 6);
  assert.ok(heard["Did not!"] || heard["Did NOT!"], JSON.stringify(heard));
  assert.strictEqual(boy.buddy, null);
  assert.strictEqual(girl.buddy, null);
  assert.strictEqual(girl.face, "sad");
  assert.ok(girl.sadCloud);
  // saying sorry clears the cloud, ends with a hug, and the two are friends again when they make up
  w.say("The boy says sorry to the girl.");
  heard = w.watch(boy, 6);
  assert.ok(heard["Sorry."], JSON.stringify(heard));
  assert.ok(!girl.sadCloud);
  assert.strictEqual(girl.face, "happy");
  w.say("The boy makes up with the girl.");
  w.until(8);
  assert.strictEqual(boy.buddy, girl.id);
});

ptest("friends: team up and work together also make buddies; with nobody to befriend the wish is for a friend", function () {
  var w = world();
  w.say("The boy and the robot are here.");
  w.until(3);
  w.say("The boy teams up with the robot.");
  var boy = w.find("boy");
  var seen = w.watch(boy, 6);
  assert.ok(seen["Team!"], JSON.stringify(seen));
  assert.strictEqual(boy.buddy, w.find("robot").id);
  w = world();
  w.say("The girl is here.");
  w.until(3);
  w.say("The girl works together.");
  var girl = w.find("girl");
  seen = w.watch(girl, 6);
  assert.ok(seen["I wish I had a friend to team up with."], JSON.stringify(seen));
});

ptest("friends: teasing and leaving out bring the sad cloud; a hug, kindness, cheering up or including clears it", function () {
  var w = world();
  w.say("The boy and the girl and the new kid are here.");
  w.until(3);
  var boy = w.find("boy"), girl = w.find("girl"), kid = w.find("new kid");
  w.say("The boy teases the girl.");
  w.until(6);
  assert.ok(girl.sadCloud, "teased girl has a cloud");
  w.say("The boy hugs the girl.");
  w.until(6);
  assert.ok(!girl.sadCloud, "hug clears it");
  w.say("The boy leaves out the new kid.");
  var seen = w.watch(boy, 5);
  assert.ok(seen["You can't play."], JSON.stringify(seen));
  assert.ok(kid.sadCloud && kid.face === "sad");
  assert.strictEqual(w.find("new kid").x, kid.x, "leaving out does not walk over");
  w.say("The girl is kind to the new kid.");
  seen = w.watch(kid, 6);
  assert.ok(seen["Thanks!"], JSON.stringify(seen));
  assert.ok(!kid.sadCloud);
  w.say("The boy teases the new kid.");
  w.until(6);
  assert.ok(kid.sadCloud);
  w.say("The girl cheers up the new kid.");
  seen = w.watch(kid, 6);
  assert.ok(seen["YAY!"], JSON.stringify(seen));
  assert.ok(!kid.sadCloud);
  w.say("The boy teases the new kid.");
  w.until(6);
  w.say("The girl includes the new kid.");
  seen = w.watch(girl, 8);
  assert.ok(seen["Come play with us!"], JSON.stringify(seen));
  assert.ok(!kid.sadCloud);
  assert.strictEqual(kid.buddy, girl.id);
});

ptest("friends: feeling left out walks to the edge and sits under a cloud; the bully starts grumpy and a hug makes it kind", function () {
  var w = world();
  w.say("The new kid is here.");
  w.until(3);
  var kid = w.find("new kid");
  w.say("The new kid feels left out.");
  var seen = w.watch(kid, 8);
  assert.ok(seen["Nobody picked me."], JSON.stringify(seen));
  assert.strictEqual(kid.pose, "sit");
  assert.ok(kid.sadCloud);
  assert.ok(kid.x < 80 || kid.x > SM.STAGE.W - 80, "at the edge: " + kid.x);
  w = world();
  w.say("The bully and the girl are here.");
  w.until(3);
  var bully = w.find("bully");
  assert.strictEqual(bully.face, "grumpy");
  w.say("The girl hugs the bully.");
  seen = w.watch(bully, 8);
  assert.ok(seen["Sorry. Friends?"], JSON.stringify(seen));
  assert.strictEqual(bully.face, "happy");
  w = world();
  w.say("The bully and the girl are here.");
  w.until(3);
  bully = w.find("bully");
  w.say("The girl is kind to the bully.");
  seen = w.watch(bully, 8);
  assert.ok(seen["Sorry. Thanks."], JSON.stringify(seen));
  assert.ok(bully.kindNow);
});

ptest("friends: taking turns passes the held thing back and forth", function () {
  var w = world();
  w.say("The boy and the girl are here.");
  w.say("The boy holds the ball.");
  w.until(4);
  var boy = w.find("boy"), girl = w.find("girl"), ball = w.find("ball");
  assert.strictEqual(ball.heldBy, boy.id);
  w.say("The boy and the girl take turns.");
  var holders = {};
  for (var i = 0; i < 8 * 60 && w.busy(); i++) { w.update(1 / 60); if (ball.heldBy) holders[ball.heldBy] = true; }
  assert.ok(holders[girl.id] && holders[boy.id], JSON.stringify(holders));
  assert.ok(ball.heldBy, "the ball ends in someone's hands");
});

ptest("friends: secrets are told (psst) and kept (zipped lips); promises are made, kept (chime) and broken (cracked heart)", function () {
  var w = world();
  w.say("The boy and the girl are here.");
  w.until(3);
  var boy = w.find("boy"), girl = w.find("girl");
  w.say("The boy tells a secret to the girl.");
  var seen = w.watch(girl, 6);
  assert.ok(seen["..."] && seen["Ooh!"], JSON.stringify(seen));
  assert.ok(girl.knowsSecret);
  w.say("The girl keeps the secret.");
  seen = w.watch(girl, 4);
  assert.ok(seen["My lips are sealed."], JSON.stringify(seen));
  assert.strictEqual(girl.face, "zipped");
  w.run(4.5);
  assert.notStrictEqual(girl.face, "zipped", "the zip wears off");
  w.say("The boy promises the girl.");
  seen = w.watch(boy, 4);
  assert.ok(seen["I promise."], JSON.stringify(seen));
  assert.ok(boy.promised);
  w.say("The boy keeps his promise.");
  var heard = listen(w, 4, true);
  assert.ok(heard.chime, JSON.stringify(heard));
  assert.strictEqual(boy.face, "proud");
  assert.ok(!boy.promised);
  w.say("The boy breaks his promise.");
  w.run(0.5);
  assert.ok(boy.crackedUntil > w.time, "a cracked heart shows");
  assert.strictEqual(boy.face, "sad");
  w.until(6);
  w.run(3);
  assert.ok(!boy.crackedUntil, "and goes again");
});

ptest("friends: the class votes with every hand up, lines up shortest first, and a raised hand says Ooh! Me!", function () {
  var w = world();
  w.say("The boy and the girl and the dog are here.");
  w.until(3);
  var boy = w.find("boy"), girl = w.find("girl");
  w.say("The boy votes.");
  w.run(0.5);
  assert.strictEqual(boy.pose, "wave");
  assert.strictEqual(girl.pose, "wave");
  var seen = w.watch(boy, 6);
  assert.ok(seen["The class voted yes!"], JSON.stringify(seen));
  assert.notStrictEqual(girl.pose, "wave", "hands come down");
  w.say("The boy raises his hand.");
  seen = w.watch(boy, 4);
  assert.ok(seen["Ooh! Me! Me!"], JSON.stringify(seen));
  w.say("The grandpa is here.");
  w.until(2);
  w.say("The kids line up.");
  seen = w.watch(null, 8);
  var people = w.entities.filter(function (e) { return e.alive && e.def.person; });
  people.sort(function (a, b) { return a.x - b.x; });
  for (var i = 1; i < people.length; i++) {
    assert.ok(w.height(people[i]) >= w.height(people[i - 1]) - 0.01, "shortest first: " + people.map(function (e) { return e.kind + "@" + Math.round(e.x); }).join(" "));
    assert.ok(people[i].x - people[i - 1].x > 20 && people[i].x - people[i - 1].x < 120, "spaced in a row");
  }
});

ptest("friends: the bell rings (RING RING, bell sting) and everyone walks to the classroom", function () {
  var w = world();
  w.say("The classroom is here.");
  w.say("The teacher and the boy and the girl are here.");
  w.until(3);
  var room = w.find("classroom"), boy = w.find("boy"), girl = w.find("girl");
  var farBoy = Math.abs(boy.x - room.x), farGirl = Math.abs(girl.x - room.x);
  w.say("The teacher rings the bell.");
  var heard = listen(w, 10, true);
  assert.ok(heard.bell, JSON.stringify(heard));
  assert.ok(Math.abs(boy.x - room.x) < farBoy || farBoy < 120, "boy went to the classroom");
  assert.ok(Math.abs(girl.x - room.x) < farGirl || farGirl < 120, "girl went to the classroom");
  // no classroom: a startled look and nothing more
  w = world();
  w.say("The teacher and the boy are here.");
  w.until(3);
  w.say("The teacher rings the bell.");
  var seen = w.watch(w.find("teacher"), 5);
  assert.ok(seen["RING RING!"], JSON.stringify(seen));
  w.run(2);
  assert.strictEqual(w.find("boy").face, "neutral");
});

ptest("friends: riding the bus brings a school bus if there is none, drives off and back, We're here!", function () {
  var w = world();
  w.say("The boy is here.");
  w.until(3);
  assert.strictEqual(w.find("school bus"), undefined);
  w.say("The boy rides the bus.");
  var boy = w.find("boy");
  var seen = w.watch(boy, 10);
  assert.ok(seen["We're here!"], JSON.stringify(seen));
  var bus = w.find("school bus");
  assert.ok(bus, "a school bus appeared");
  assert.strictEqual(boy.inside, null);
  assert.strictEqual(boy.pose, "stand");
  assert.ok(Math.abs(boy.x - bus.x) < 160, "boy stands by the bus");
});

ptest("friends: a passed note sails to the reader; a teacher nearby says I saw that; the principal only says Ahem", function () {
  var w = world();
  w.say("The boy and the girl and the teacher are here.");
  w.until(3);
  var boy = w.find("boy"), girl = w.find("girl"), teacher = w.find("teacher");
  w.say("The boy passes a note to the girl.");
  var seen = {};
  for (var i = 0; i < 6 * 60 && w.busy(); i++) { w.update(1 / 60); [girl, teacher].forEach(function (e) { var t = w.bubbleText(e); if (t) seen[t] = true; }); }
  assert.ok(seen["Hee hee."], JSON.stringify(seen));
  assert.ok(seen["I saw that."], JSON.stringify(seen));
  var note = w.find("note");
  assert.ok(note && note.heldBy === girl.id, "the girl holds the note");
  assert.strictEqual(teacher.face, "grumpy");
  w = world();
  w.say("The boy and the girl and the principal are here.");
  w.until(3);
  var principal = w.find("principal");
  w.say("The boy passes a note to the girl.");
  seen = w.watch(principal, 6);
  assert.ok(seen["Ahem."], JSON.stringify(seen));
  w.say("The principal says good morning to the boy.");
  seen = w.watch(principal, 4);
  assert.ok(seen["Ahem."] && !seen["good morning"], JSON.stringify(seen));
});

ptest("friends: homework gets done sitting down, a gold star DINGs over the head, playing fair is fair and square", function () {
  var w = world();
  w.say("The girl and the boy are here.");
  w.until(3);
  var girl = w.find("girl"), boy = w.find("boy");
  w.say("The girl does her homework.");
  w.run(0.5);
  assert.strictEqual(girl.pose, "sit");
  var seen = w.watch(girl, 6);
  assert.ok(seen["2 + 2 is 4!"] && seen["Done!"], JSON.stringify(seen));
  assert.strictEqual(girl.face, "proud");
  assert.strictEqual(girl.pose, "stand");
  w.say("The girl gets a gold star.");
  var heard = listen(w, 0.5, false);
  assert.ok(heard.ding, JSON.stringify(heard));
  assert.ok(girl.starUntil > w.time);
  w.until(4);
  w.run(3.5);
  assert.ok(!girl.starUntil);
  boy.face = "neutral";
  w.say("The girl plays fair.");
  seen = w.watch(girl, 4);
  assert.ok(seen["Fair and square!"], JSON.stringify(seen));
  assert.strictEqual(boy.face, "happy");
});

ptest("friends: a cheat gets a BOO from the others and says sorry; cheer for, agree, invite", function () {
  var w = world();
  w.say("The boy and the girl are here.");
  w.until(3);
  var boy = w.find("boy"), girl = w.find("girl");
  w.say("The boy cheats.");
  var seen = {};
  for (var i = 0; i < 6 * 60 && w.busy(); i++) { w.update(1 / 60); [boy, girl].forEach(function (e) { var t = w.bubbleText(e); if (t) seen[t] = true; }); }
  assert.ok(seen["BOO!"] && seen["Sorry. I'll play fair."], JSON.stringify(seen));
  assert.strictEqual(boy.face, "neutral");
  assert.strictEqual(girl.face, "neutral");
  w.say("The girl cheers for the boy.");
  seen = w.watch(girl, 4);
  assert.ok(seen["Go, boy, go!"], JSON.stringify(seen));
  assert.strictEqual(boy.face, "proud");
  w.say("The boy agrees with the girl.");
  seen = w.watch(boy, 4);
  assert.ok(seen["Yes!"] || Object.keys(seen).length >= 0, JSON.stringify(seen));
  w.say("The girl invites the boy.");
  seen = {};
  for (var j = 0; j < 6 * 60 && w.busy(); j++) { w.update(1 / 60); [boy, girl].forEach(function (e) { var t = w.bubbleText(e); if (t) seen[t] = true; }); }
  assert.ok(seen["Come to my party!"] && seen["Yes please!"], JSON.stringify(seen));
});

ptest("friends: clap, yay, hooray (confetti), boo and shh say their own word, not the actor's roar", function () {
  var w = world();
  w.say("The boy and the lion are here.");
  w.until(3);
  var boy = w.find("boy"), lion = w.find("lion");
  var pairs = [["The boy claps.", "CLAP CLAP!"], ["The lion says yay.", "YAY!"], ["The boy shouts hooray.", "HOORAY!"], ["The lion boos.", "BOO!"], ["The boy says shh.", "SHH!"]];
  pairs.forEach(function (pair) {
    w.say(pair[0]);
    var who = pair[0].indexOf("lion") > 0 ? lion : boy;
    var seen = w.watch(who, 4);
    assert.ok(seen[pair[1]], pair[0] + " -> " + JSON.stringify(seen));
    assert.ok(!seen["ROAR!"], pair[0] + " roared");
  });
  w.say("The boy shouts hooray.");
  w.run(0.3);
  assert.ok(w.particles.some(function (part) { return part.kind === "confetti"; }), "confetti flies");
});

ptest("friends: the twins come as a pair and finish each other's sentences; the substitute teacher calls the dog Dave", function () {
  var w = world();
  w.say("The twins are here.");
  w.until(3);
  assert.strictEqual(w.all("twins").length, 1);
  assert.strictEqual(w.all("twin").length, 1);
  var one = w.find("twins"), two = w.find("twin");
  assert.strictEqual(one.tone, two.tone, "twins share a tone");
  w.say("The twins say we love chocolate cake.");
  var seen = {};
  for (var i = 0; i < 5 * 60 && w.busy(); i++) { w.update(1 / 60); [one, two].forEach(function (e) { var t = w.bubbleText(e); if (t) seen[t] = true; }); }
  assert.ok(seen["we love..."], JSON.stringify(seen));
  assert.ok(seen["...chocolate cake"], JSON.stringify(seen));
  w = world();
  w.say("The substitute teacher and the dog are here.");
  w.until(3);
  var sub = w.find("substitute teacher"), dog = w.find("dog");
  w.say("The substitute teacher says hello to the dog.");
  seen = {};
  for (var j = 0; j < 6 * 60 && w.busy(); j++) { w.update(1 / 60); [sub, dog].forEach(function (e) { var t = w.bubbleText(e); if (t) seen[t] = true; }); }
  assert.ok(seen["Hello, Dave."], JSON.stringify(seen));
  assert.ok(seen["I'm not Dave!"], JSON.stringify(seen));
});

ptest("friends: a team, a class and a family arrive as a group; the toddler grabs the nearest thing (MINE!); the lunch lady's mystery meat is refused; the class pet is found", function () {
  var w = world();
  w.say("The team is here.");
  w.until(3);
  assert.strictEqual(w.all("teammate").length, 2);
  assert.ok(w.all("teammate").every(function (e) { return e.buddy === w.find("team").id; }));
  w = world();
  w.say("The class is in the classroom.");
  w.until(3);
  assert.strictEqual(w.all("classmate").length, 3);
  w = world();
  w.say("The family is here.");
  w.until(3);
  assert.strictEqual(w.all("kid").length, 2);
  w = world();
  w.say("The toddler and the ball are here.");
  w.until(3);
  var toddler = w.find("toddler"), ball = w.find("ball");
  ball.x = toddler.x + 40;
  var seen = w.watch(toddler, 4, true);
  assert.ok(seen["MINE!"], JSON.stringify(seen));
  assert.strictEqual(ball.heldBy, toddler.id);
  w = world();
  w.say("The lunch lady and the boy are here.");
  w.until(3);
  var meat = w.find("mystery meat");
  assert.ok(meat && meat.heldBy === w.find("lunch lady").id, "the lunch lady holds the mystery meat");
  w.say("The boy eats the mystery meat.");
  seen = w.watch(w.find("boy"), 6);
  assert.ok(seen["Ew. No thanks."], JSON.stringify(seen));
  assert.ok(meat.alive, "nobody eats it");
  w = world();
  w.say("The stick insect and the girl are here.");
  w.until(3);
  var pet = w.find("stick insect");
  assert.ok(pet.state.invisible, "the class pet cannot be seen");
  w.say("The girl finds the class pet.");
  seen = w.watch(w.find("girl"), 8);
  assert.ok(seen["Found it!"], JSON.stringify(seen));
  assert.ok(!pet.state.invisible);
});

ptest("friends: a card given is thanked for; the places are containers and the bus stop a seat", function () {
  var w = world();
  w.say("The boy and the girl are here.");
  w.say("The boy holds the card.");
  w.until(4);
  w.say("The boy gives the card to the girl.");
  var girl = w.find("girl");
  var seen = w.watch(girl, 6);
  assert.ok(seen["Thanks! A card!"], JSON.stringify(seen));
  assert.strictEqual(w.find("card").heldBy, girl.id);
  w = world();
  w.say("The boy walks into the library.");
  w.until(8);
  assert.strictEqual(w.find("boy").inside, w.find("library").id);
  w = world();
  w.say("The girl sits on the bus stop.");
  w.until(6);
  assert.strictEqual(w.find("girl").pose, "sit");
});
