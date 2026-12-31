// Every verb of the version 1 vocabulary (docs/02_vocabulary_v1.md section 2)
// and the together and social verbs of docs/08_v1_contract.md section 6.
// This file only names behaviour; the world carries it out.
(function () {
  var SM = globalThis.SM = globalThis.SM || {};
  var data = SM.data = SM.data || {};
  var verbs = data.verbs = data.verbs || {};

  function add(word, verb, extra) {
    if (extra) Object.keys(extra).forEach(function (key) { verb[key] = extra[key]; });
    verbs[word] = verb;
  }
  // travels, with a gait
  function move(word, grade, gait, extra) {
    add(word, { kind: "move", gait: gait, grade: grade, together: true }, extra);
  }
  // does something where it is, or to a target
  function act(word, grade, effect, extra) {
    add(word, { kind: "act", effect: effect, grade: grade }, extra);
  }
  function scene(word, grade, weather, extra) {
    add(word, { kind: "scene", effect: word, weather: weather, grade: grade }, extra);
  }
  // D64: changes the time of day (sky phase). skyVerb verbs only mean
  // this when the subject is the sky or "it"; otherwise the parser uses
  // the fallback verb (the sun sets, but the boy sets the cup down).
  function timeOfDay(word, grade, time, extra) {
    add(word, { kind: "scene", effect: word, time: time, grade: grade }, extra);
  }

  // shorthand for the flags
  var TOGETHER = { together: true };
  var SOCIAL = { social: true };
  var BOTH = { together: true, social: true };
  var OBJECT = { needsObject: true };
  var AIMED = { needsObject: true, social: true };
  var AIMED_TOGETHER = { needsObject: true, social: true, together: true };
  function join() {
    var out = {};
    Array.prototype.slice.call(arguments).forEach(function (flags) {
      Object.keys(flags).forEach(function (key) { out[key] = flags[key]; });
    });
    return out;
  }

  // ---------- moving ----------

  move("walk", "K", "walk", SOCIAL);
  move("run", "K", "run");
  move("hop", "K", "hop");
  act("jump", "K", "jump", TOGETHER);
  move("skip", "1", "skip");
  move("crawl", "1", "crawl");
  move("tiptoe", "2", "tiptoe");
  move("sneak", "2", "sneak", { face: "silly" });
  move("march", "1", "march");
  act("dance", "K", "dance", BOTH);
  move("roll", "1", "roll");
  move("slide", "1", "slide");
  move("spin", "1", "spin");
  move("climb", "1", "climb", { needsObject: true });
  move("fly", "K", "fly");
  move("swim", "K", "swim");
  move("dive", "2", "dive");
  act("fall", "1", "fall", TOGETHER);
  act("float", "2", "float", TOGETHER);
  act("swing", "1", "swing", TOGETHER);
  act("ride", "1", "ride", join(OBJECT, TOGETHER));
  act("drive", "2", "ride", join(OBJECT, TOGETHER));
  // D81: getting on and off a mount, a seat or whatever it stands on
  act("get on", "1", "get on", OBJECT);
  act("get off", "1", "get off");
  act("get down", "1", "get off");

  // ---------- going somewhere and stopping ----------

  move("go", "K", "walk");
  move("come", "K", "walk");
  act("leave", "1", "leave", TOGETHER);
  act("enter", "2", "enter", join(OBJECT, TOGETHER));
  act("exit", "2", "exit", TOGETHER);
  act("stop", "K", "stop");
  act("wait", "1", "wait", TOGETHER);
  act("stay", "1", "wait", TOGETHER);
  act("follow", "1", "follow", AIMED);
  act("chase", "1", "chase", AIMED_TOGETHER);

  // ---------- body position ----------

  act("sit", "K", "sit", join(BOTH, { pose: "sit" }));
  act("sit down", "K", "sit", join(TOGETHER, { pose: "sit" }));
  act("stand", "K", "stand", join(TOGETHER, { pose: "stand" }));
  act("stand up", "K", "stand", join(TOGETHER, { pose: "stand" }));
  act("lie down", "1", "lie down", join(TOGETHER, { pose: "lieDown" }));
  act("kneel", "2", "kneel", join(TOGETHER, { pose: "kneel" }));
  act("bow", "2", "bow", BOTH);
  act("turn", "1", "turn");
  act("turn around", "1", "turn around");
  act("look", "K", "look", join(SOCIAL, { pose: "look" }));
  act("look at", "K", "look at", AIMED);
  act("hide", "K", "hide", join(TOGETHER, { pose: "hide" }));

  // ---------- sleeping and waking ----------

  act("sleep", "K", "sleep", join(BOTH, { pose: "sleep" }));
  act("wake up", "K", "wake", { pose: "stand" });
  act("dream", "1", "dream", TOGETHER);

  // ---------- hands and objects ----------

  act("pick up", "1", "pick up", OBJECT);
  act("put down", "1", "put down");
  // D80: "puts the cup on the table": fetch it and set it there (stacks on a thing)
  act("put", "1", "place", OBJECT);
  act("hold", "K", "hold", OBJECT);
  act("put on", "K", "put on", OBJECT);
  act("take off", "K", "take off", OBJECT);
  act("carry", "1", "carry", AIMED);
  act("drop", "1", "drop");
  act("give", "K", "give", join(AIMED, { recipient: true }));
  act("take", "K", "take", OBJECT);
  act("throw", "1", "throw", join(AIMED, { recipient: true }));
  act("catch", "1", "catch", SOCIAL);
  act("kick", "1", "kick", join(AIMED, { recipient: true }));
  act("push", "1", "push", AIMED);
  act("pull", "1", "pull", OBJECT);
  act("open", "K", "open", OBJECT);
  act("close", "1", "close", OBJECT);
  act("lift", "2", "pick up", OBJECT);
  act("dig", "1", "dig", TOGETHER);
  act("dig up", "2", "dig up", OBJECT);
  act("plant", "1", "plant", join(OBJECT, TOGETHER));
  act("water", "1", "water", join(OBJECT, TOGETHER));
  act("build", "1", "build", join(OBJECT, TOGETHER));
  act("break", "1", "break", OBJECT);
  act("fix", "1", "fix", join(OBJECT, TOGETHER));
  act("paint", "1", "paint", TOGETHER);
  act("wash", "1", "wash", TOGETHER);
  act("cut", "1", "cut", OBJECT);

  // ---------- eating and drinking ----------

  act("eat", "K", "eat", join(OBJECT, TOGETHER));
  act("drink", "K", "drink", join(OBJECT, TOGETHER));
  act("bite", "1", "bite", OBJECT);
  act("lick", "1", "lick", OBJECT);
  act("cook", "2", "cook", join(OBJECT, TOGETHER));

  // ---------- faces and feelings ----------

  act("smile", "K", "smile", join(BOTH, { face: "happy" }));
  act("laugh", "K", "laugh", join(BOTH, { face: "happy" }));
  act("cry", "K", "cry", join(TOGETHER, { face: "sad" }));
  act("frown", "2", "frown", join(TOGETHER, { face: "grumpy" }));
  act("yawn", "1", "yawn", join(TOGETHER, { face: "sleepy" }));
  act("wink", "2", "wink", join(SOCIAL, { face: "silly" }));
  act("blush", "3", "blush", { face: "shy" });
  act("shiver", "2", "shiver", join(TOGETHER, { face: "scared" }));
  act("sweat", "3", "sweat", TOGETHER);
  act("nod", "2", "nod", TOGETHER);
  act("shake", "1", "shake", TOGETHER);
  act("shrug", "3", "shrug", TOGETHER);

  // ---------- talking and sound ----------

  act("say", "K", "say");
  act("shout", "1", "shout", TOGETHER);
  act("whisper", "2", "whisper", BOTH);
  act("sing", "K", "sing", BOTH);
  act("talk", "K", "talk", BOTH);
  act("call", "1", "call", SOCIAL);
  // D75: talk between characters. Each way of talking has its own bubble
  // and voice; ask and tell take a listener ("asks the dog where the bone
  // is", "tells the dog to sit"); think and wonder draw a thought cloud.
  act("ask", "K", "ask", SOCIAL);
  act("tell", "1", "tell", SOCIAL);
  act("answer", "1", "answer", SOCIAL);
  act("mumble", "2", "mumble");
  act("cheer", "1", "cheer", BOTH);
  act("think", "1", "think", { pose: "think" });
  act("wonder", "2", "wonder", { pose: "think" });
  act("roar", "1", "roar", join(TOGETHER, { sound: "ROAR" }));
  act("bark", "1", "bark", join(TOGETHER, { sound: "WOOF" }));
  act("meow", "1", "meow", join(TOGETHER, { sound: "MEOW" }));
  act("moo", "1", "moo", join(TOGETHER, { sound: "MOO" }));

  // ---------- being with others ----------

  act("hug", "K", "hug", join(AIMED_TOGETHER, { face: "happy" }));
  act("wave", "K", "wave", BOTH);
  act("point", "1", "point", SOCIAL);
  act("tickle", "1", "tickle", AIMED);
  act("scare", "1", "scare", AIMED);
  act("help", "K", "help", AIMED_TOGETHER);
  act("play", "K", "play", join(BOTH, { face: "happy" }));
  act("fight", "2", "fight", BOTH);
  act("share", "1", "share", join(AIMED_TOGETHER, { recipient: true }));
  act("high five", "1", "high five", join(AIMED_TOGETHER, { face: "happy" }));

  // ---------- doing things with and for others ----------

  act("race", "1", "race", BOTH);
  act("tag", "1", "tag", AIMED);
  act("feed", "1", "feed", join(AIMED, { recipient: true }));
  act("read", "K", "read", join(BOTH, { recipient: true }));
  act("show", "1", "show", join(AIMED, { recipient: true }));
  act("visit", "2", "visit", AIMED_TOGETHER);
  act("meet", "2", "meet", AIMED);
  act("greet", "3", "greet", AIMED);
  act("thank", "2", "thank", join(AIMED, { face: "happy" }));
  act("tease", "3", "tease", join(AIMED, { face: "silly" }));
  act("copy", "2", "copy", AIMED);
  act("lead", "2", "lead", AIMED);
  act("fist bump", "2", "fist bump", AIMED_TOGETHER);
  act("shake hands", "2", "shake hands", AIMED_TOGETHER);

  // ---------- changing ----------

  act("grow", "1", "grow", TOGETHER);
  act("shrink", "2", "shrink", TOGETHER);
  act("appear", "2", "appear", TOGETHER);
  act("disappear", "2", "disappear", TOGETHER);
  act("turn into", "2", "turn into", OBJECT);
  act("change", "2", "change");
  act("melt", "2", "melt", TOGETHER);
  act("freeze", "2", "freeze", TOGETHER);
  act("glow", "3", "glow", TOGETHER);
  act("explode", "3", "explode");
  act("wake", "1", "wake", { pose: "stand" });

  // ---------- nonsense ----------

  act("zot", "K", "zot", OBJECT);
  act("boing", "K", "boing", TOGETHER);
  act("wiggle", "K", "wiggle", TOGETHER);

  // ---------- weather and scene ----------

  scene("rain", "K", "rain");
  scene("snow", "K", "snow");
  scene("shine", "1", "sun");
  scene("blow", "1", "wind");
  scene("get dark", "1", "night");
  timeOfDay("get light", "1", "day");
  timeOfDay("set", "1", "sunset", { skyVerb: true, fallback: "put down" });
  timeOfDay("rise", "1", "sunrise", { skyVerb: true, fallback: "float" });

  // ---------- being ----------

  add("is", { kind: "be", grade: "K" });
  add("are", { kind: "be", grade: "K" });
  add("has", { kind: "be", grade: "K" });

  // ---------- irregular forms ----------

  var irregular = data.irregularVerbs = data.irregularVerbs || {};
  function forms(base, list) {
    list.forEach(function (form) { irregular[form] = base; });
  }

  forms("run", ["ran", "running"]);
  forms("put on", ["puts on", "putting on"]);
  forms("take off", ["takes off", "taking off", "took off", "taken off"]);
  forms("eat", ["ate", "eaten"]);
  forms("go", ["went", "gone"]);
  forms("come", ["came"]);
  forms("sit", ["sat", "sitting"]);
  forms("fall", ["fell", "fallen"]);
  forms("fly", ["flew", "flown", "flys"]);
  forms("swim", ["swam", "swum", "swimming"]);
  forms("hide", ["hid", "hidden"]);
  forms("sleep", ["slept"]);
  forms("wake", ["woke", "woken"]);
  forms("give", ["gave", "given"]);
  forms("take", ["took", "taken"]);
  forms("catch", ["caught"]);
  forms("throw", ["threw", "thrown"]);
  forms("break", ["broke", "broken"]);
  forms("grow", ["grew", "grown"]);
  forms("build", ["built"]);
  forms("say", ["said"]);
  forms("tell", ["told"]);
  forms("think", ["thought"]);
  forms("sing", ["sang", "sung"]);
  forms("drink", ["drank", "drunk"]);
  forms("look at", ["saw", "seen"]);
  forms("stand", ["stood"]);
  forms("lie down", ["lay", "lying"]);
  forms("kneel", ["knelt"]);
  forms("bite", ["bit", "bitten", "stung"]);
  forms("dig", ["dug", "digging"]);
  forms("cut", ["cutting"]);
  forms("shake", ["shook", "shaken"]);
  forms("shrink", ["shrank", "shrunk"]);
  forms("freeze", ["froze", "frozen"]);
  forms("blow", ["blew", "blown"]);
  forms("shine", ["shone"]);
  forms("ride", ["rode", "ridden"]);
  forms("drive", ["drove", "driven"]);
  forms("spin", ["spun", "spinning"]);
  forms("slide", ["slid"]);
  forms("swing", ["swung"]);
  forms("dive", ["dove"]);
  forms("lead", ["led"]);
  forms("feed", ["fed"]);
  forms("meet", ["met"]);
  forms("fight", ["fought"]);
  forms("pick up", ["got"]);
  forms("hold", ["held"]);
  forms("paint", ["wrote", "written"]);
  forms("read", ["read"]);
  forms("carry", ["brought"]);
  forms("bow", ["bent"]);
  forms("swing", ["hung"]);
  forms("leave", ["left"]);
  forms("glow", ["lit"]);
  forms("drop", ["lost"]);
  forms("build", ["made"]);
  forms("put", ["puts", "putting"]);
  forms("call", ["rang"]);
  forms("rise", ["rose", "risen", "rising"]);
  forms("set", ["setting"]);
  forms("give", ["sent", "sold"]);
  forms("throw", ["shot"]);
  forms("talk", ["spoke", "spoken"]);
  forms("take", ["stole", "stolen"]);
  forms("stop", ["stuck"]);
  forms("wash", ["swept"]);
  forms("show", ["taught"]);
  forms("break", ["tore", "torn"]);
  forms("nod", ["understood"]);
  forms("race", ["won"]);
  forms("is", ["was"]);
  forms("are", ["were"]);
  forms("has", ["had"]);

  // every form of the verbs that are two words
  var phrases = {
    "pick up": ["picks up", "picked up", "picking up"],
    "put down": ["puts down", "putting down"],
    "lie down": ["lies down", "lay down", "laying down", "lying down", "lied down"],
    "turn around": ["turns around", "turned around", "turning around"],
    "look at": ["looks at", "looked at", "looking at"],
    "wake up": ["wakes up", "woke up", "waked up", "waking up"],
    "high five": ["high fives", "highs five", "high fived", "high fiving"],
    "fist bump": ["fist bumps", "fists bump", "fist bumped", "fist bumping"],
    "shake hands": ["shakes hands", "shook hands", "shaking hands"],
    "turn into": ["turns into", "turned into", "turning into"],
    "get dark": ["gets dark", "got dark", "getting dark"],
    "get light": ["gets light", "got light", "getting light"],
    "sit down": ["sits down", "sat down", "sitting down"],
    "stand up": ["stands up", "stood up", "standing up"],
    "dig up": ["digs up", "dug up", "digging up"],
    "get on": ["gets on", "got on", "getting on"],
    "get off": ["gets off", "got off", "getting off"],
    "get down": ["gets down", "got down", "getting down"]
  };
  Object.keys(phrases).forEach(function (base) { forms(base, phrases[base]); });
})();
