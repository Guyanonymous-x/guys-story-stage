// Surprises: twists on the things kids try first (D53 group 2). The dog on the
// bed bounces and gets a pillow on the head, the cat slides back down the tree,
// the dog fetches the ball, the horse rears, the dragon hiccups fire, the robot
// dances like a robot, the frog becomes a prince, the monster squeezes under
// the bed, the sad baby is comforted slowly, the chased cat turns the tables,
// the ladder tips over, the painted dog shakes paint on the painter, the
// digging dog finds a hat, the ball in the pond comes up on a frog, the knight
// on fire dives into the pond, and the chair cracks under the bear.
var assert = require("assert");
var SM = globalThis.SM;

function world(rnd) {
  var w = new SM.World();
  var count = 0, sentence = 0;
  w.names = {};
  w.random = function () { return rnd === undefined ? 0 : rnd; };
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
  w.saw = function (text, seconds, check) {
    w.say(text);
    var seen = false;
    for (var i = 0; i < seconds * 60 && w.busy(); i++) { w.update(1 / 60); if (check()) seen = true; }
    return seen;
  };
  w.find = function (kind) { return w.entities.filter(function (ent) { return ent.kind === kind && ent.alive; })[0]; };
  w.bubbleFor = function (e) { return w.bubbles.filter(function (bb) { return bb.id === e.id; })[0]; };
  w.bubbleText = function (e) { var bb = w.bubbleFor(e); return bb ? bb.text : ""; };
  return w;
}

test("twist: the dog jumps on the bed, bounces, and ends up with a pillow on its head", function () {
  var w = world();
  w.say("The bed is here."); w.until(10);
  var bounced = w.saw("The dog jumps on the bed.", 20, function () { var dog = w.find("dog"); return dog && dog.y < -5 && dog.onTop; });
  assert.ok(bounced, "it bounced on the bed");
  var dog = w.find("dog"), pillow = w.find("pillow");
  assert.ok(pillow, "a pillow turned up");
  assert.strictEqual(pillow.heldBy, dog.id);
  assert.ok(pillow.overhead, "the pillow sits on its head");
  assert.strictEqual(dog.face, "silly");
});

test("twist: the cat climbs the tree, looks down, and slides back to the ground", function () {
  var w = world();
  w.say("The tree is here."); w.until(10);
  var meow = w.saw("The cat climbs the tree.", 20, function () { var cat = w.find("cat"); return cat && w.bubbleText(cat) === "Meow?"; });
  assert.ok(meow, "it had second thoughts at the top");
  var cat = w.find("cat");
  assert.strictEqual(cat.onTop, null, "it is not up the tree");
  assert.strictEqual(cat.y, 0);
  assert.strictEqual(cat.pose, "stand");
});

test("twist: throw the ball to the dog and it brings the ball back", function () {
  var w = world(0);
  w.say("The dog is here."); w.until(10);
  w.say("The boy is here."); w.until(10);
  var again = w.saw("The boy throws the ball to the dog.", 30, function () { var dog = w.find("dog"); return dog && w.bubbleText(dog) === "Again!"; });
  assert.ok(again, "the dog asked for another throw");
  var ball = w.find("ball"), boy = w.find("boy");
  assert.strictEqual(ball.heldBy, null, "the ball is on the ground");
  assert.ok(Math.abs(ball.x - boy.x) < 80, "the ball is back at the thrower's feet");
});

test("twist: the horse rears before it carries its rider", function () {
  var w = world();
  w.say("The horse is here."); w.until(10);
  var reared = w.saw("The boy rides the horse.", 30, function () { var horse = w.find("horse"); return horse && horse.pose === "jump" && w.bubbleText(horse) === "NEIGH!"; });
  assert.ok(reared, "it reared up with a neigh");
});

test("twist: the dragon eats and gets fiery hiccups", function () {
  var w = world();
  w.say("The dragon is here."); w.until(10);
  var hic = w.saw("The dragon eats the cake.", 30, function () { var dragon = w.find("dragon"); return dragon && w.bubbleText(dragon) === "Hic!"; });
  assert.ok(hic, "it hiccuped");
  assert.strictEqual(w.find("dragon").face, "happy");
});

test("twist: the robot dances like a robot and spins at the end", function () {
  var w = world();
  var snapped = false, spun = false;
  w.saw("The robot dances.", 20, function () { var robot = w.find("robot"); if (robot && robot.sway) snapped = true; if (robot && robot.pose === "spin") spun = true; return true; });
  assert.ok(snapped, "it snapped from side to side");
  assert.ok(spun, "it spun round");
  var robot = w.find("robot");
  assert.strictEqual(robot.sway, 0);
  assert.strictEqual(robot.pose, "stand");
});

test("twist: a princess hugs the frog and it turns into a prince", function () {
  var w = world();
  w.say("The frog is here."); w.until(10);
  var thanks = w.saw("The princess hugs the frog.", 30, function () { var prince = w.find("prince"); return prince && w.bubbleText(prince) === "Thank you!"; });
  assert.ok(thanks, "the prince said thank you");
  assert.ok(!w.find("frog"), "no frog is left");
  assert.ok(w.find("prince"), "a prince stands there");
});

test("twist: a monster too big for under the bed squeezes down, and grows back when it comes out", function () {
  var w = world();
  w.say("The bed is here."); w.until(10);
  var bed = w.find("bed");
  var hid = w.saw("The monster hides under the bed.", 20, function () { var monster = w.find("monster"); return monster && monster.behind === bed.id; });
  assert.ok(hid, "it got under");
  var monster = w.find("monster");
  assert.ok(monster.scale < 0.5, "it squeezed itself small: " + monster.scale);
  w.say("The monster walks."); w.until(20);
  assert.ok(monster.growTo === 1 || monster.scale === 1, "it grows back to full size when it comes out");
});

test("twist: comforting a sad baby takes a slow hug, and the sad face lifts by steps", function () {
  var w = world();
  w.say("The baby cries."); w.until(20);
  var baby = w.find("baby");
  assert.strictEqual(baby.face, "sad");
  var rocked = false, lifted = false;
  w.saw("The mom hugs the baby.", 20, function () { var mom = w.find("mom"); if (mom && mom.sway) rocked = true; if (baby.face === "neutral") lifted = true; return true; });
  assert.ok(rocked, "the mom rocked");
  assert.ok(lifted, "the baby's face lifted by steps");
  assert.strictEqual(baby.face, "happy");
});

test("twist: chased into a corner, the cat turns and chases the dog", function () {
  var w = world();
  w.say("The cat is here."); w.until(10);
  w.say("The dog is here."); w.until(10);
  var cat = w.find("cat"), dog = w.find("dog");
  cat.x = 70; dog.x = 240;
  var turned = w.saw("The dog chases the cat.", 30, function () { return w.bubbleText(cat) === "My turn!" && dog.fleeing === cat.id; });
  assert.ok(turned, "the cat turned the tables");
  assert.strictEqual(cat.turned, false);
  assert.strictEqual(dog.turned, false);
});

test("twist: the ladder tips over slowly and sets the climber down", function () {
  var w = world();
  w.say("The ladder is here."); w.until(10);
  var whoa = w.saw("The boy climbs the ladder.", 30, function () { var boy = w.find("boy"); return boy && w.bubbleText(boy) === "Whoa!"; });
  assert.ok(whoa, "it wobbled first");
  var boy = w.find("boy"), ladder = w.find("ladder");
  assert.strictEqual(ladder.pose, "lieDown", "the ladder lies on the ground");
  assert.strictEqual(boy.y, 0);
  assert.strictEqual(boy.onTop, null);
  assert.strictEqual(boy.inFlight, false);
});

test("twist: a painted dog shakes, and the painter gets the paint", function () {
  var w = world();
  w.say("The dog is here."); w.until(10);
  var hey = w.saw("The girl paints the dog blue.", 20, function () { var girl = w.find("girl"); return girl && w.bubbleText(girl) === "Hey!"; });
  assert.ok(hey, "the girl got splattered");
  var girl = w.find("girl");
  assert.ok(girl.specs.shirt && girl.specs.shirt.painted, "the painter's clothes are painted");
  assert.strictEqual(girl.specs.shirt.colour, "blue");
});

test("twist: a dog digs right down and comes up wearing a hat", function () {
  var w = world();
  var sunk = w.saw("The dog digs.", 20, function () { var dog = w.find("dog"); return dog && dog.sunk > 0.5; });
  assert.ok(sunk, "it went down into the hole");
  var dog = w.find("dog");
  assert.strictEqual(dog.sunk, 0);
  assert.ok(dog.specs.hat && dog.specs.hat.present, "it found a hat and wears it");
});

test("twist: the ball kicked into the pond comes back up on a frog's head", function () {
  var w = world();
  w.say("The pond is here."); w.until(10);
  w.say("The boy kicks the ball into the pond."); w.until(30);
  var frog = w.find("frog"), ball = w.find("ball");
  assert.ok(frog, "a frog came up");
  assert.ok(frog.state.wet);
  assert.ok(ball.state.wet, "the ball got wet");
  assert.strictEqual(ball.heldBy, frog.id);
  assert.ok(ball.overhead);
});

test("twist: fire-breathed-on, the knight runs about hot and dives into the pond", function () {
  var packs = SM.lexicon.packs;
  packs.set(["fantasy"]);
  try {
    var w = world();
    w.say("The pond is here."); w.until(10);
    w.say("The knight is here."); w.until(10);
    var knight = w.find("knight");
    var hot = w.saw("The dragon breathes fire on the knight.", 30, function () { return knight.state.hot && w.bubbleText(knight) === "Hot! Hot! Hot!"; });
    assert.ok(hot, "the knight got hot");
    assert.ok(!knight.state.hot, "cooled off");
    assert.ok(knight.state.wet, "in the pond");
    assert.strictEqual(knight.face, "happy");
  } finally { packs.set([]); }
});

test("twist: the chair cracks under the bear", function () {
  var w = world();
  w.say("The chair is here."); w.until(10);
  var crack = w.saw("The bear sits on the chair.", 20, function () { var bear = w.find("bear"); return bear && w.bubbleText(bear) === "CRACK!"; });
  assert.ok(crack, "it cracked");
  var bear = w.find("bear"), chair = w.find("chair");
  assert.strictEqual(chair.pose, "lieDown", "the chair is over");
  assert.ok(chair.state.broken);
  assert.strictEqual(bear.onTop, null);
  assert.strictEqual(bear.pose, "sit", "the bear sits on the floor");
});

test("twist: a dog on a chair is fine", function () {
  var w = world();
  w.say("The chair is here."); w.until(10);
  var crack = w.saw("The dog sits on the chair.", 20, function () { var dog = w.find("dog"); return dog && w.bubbleText(dog) === "CRACK!"; });
  assert.ok(!crack, "a little dog does not break a chair");
  assert.ok(!w.find("chair").state.broken);
});

test("twist: none of it with Surprises off", function () {
  var w = world();
  w.settings = function () { return { surprises: false }; };
  var spun = w.saw("The robot dances.", 20, function () { var robot = w.find("robot"); return robot && robot.pose === "spin"; });
  assert.ok(!spun, "the robot dances the plain dance");
  w.say("The chair is here."); w.until(10);
  w.say("The bear sits on the chair."); w.until(20);
  assert.strictEqual(w.find("chair").pose, "stand", "the chair holds");
  w.say("The tree is here."); w.until(10);
  w.say("The cat climbs the tree."); w.until(20);
  assert.strictEqual(w.find("cat").onTop, w.find("tree").id, "the cat stays up the tree");
});
