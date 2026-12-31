// The voices: the narrator's settings and a default voice for every
// character kind, chosen from whatever voices the device has installed.
// This is the one place the character voice table lives (D45, D47).
//
// A character voice is three things: which installed voice (a slot that
// is wrapped around the voices the device has), a pitch offset and a
// speed offset from the narrator. The offsets are never zero, and no two
// kinds get the same pair, so every kind differs from the narrator and
// from every other kind even on a device with one voice.
//
// Since D55 each kind also has a manner (scary, scared, loud, quiet, cute,
// whiny or plain) that sets how loud it speaks and shapes its words, and
// an animal's words are spoken as the animal's own sound.
(function () {
  var SM = globalThis.SM = globalThis.SM || {};
  SM.ui = SM.ui || {};

  // the narrator, by the settings: pitch low / normal / high, speed slow / normal / fast
  var NARRATOR_PITCH = { low: 0.7, normal: 1.0, high: 1.3 };
  var NARRATOR_RATE = { slow: 0.7, normal: 0.9, fast: 1.15 };

  // Offsets a character may take: pitch -0.6 .. +0.6 and speed -0.25 .. +0.35,
  // in steps of 0.05, never 0. With the narrator values above every result
  // stays inside what speechSynthesis accepts (pitch 0 to 2, rate 0.1 up).
  var PITCH_STEPS = [], RATE_STEPS = [];
  (function () {
    var i;
    for (i = -12; i <= 12; i++) if (i) PITCH_STEPS.push(i / 20);
    for (i = -5; i <= 7; i++) if (i) RATE_STEPS.push(i / 20);
  })();
  var SLOTS = 8;

  // The hand-picked voices: [pitch offset, speed offset, slot]. Children
  // high and a little quick, grown men low, big creatures lowest and
  // slow, small creatures highest and quick, robots flat and fast.
  var TABLE = {
    boy: [0.35, 0.10, 1], girl: [0.50, 0.05, 2], baby: [0.60, -0.15, 3], kid: [0.40, 0.15, 4],
    man: [-0.30, -0.05, 5], woman: [0.15, -0.05, 6], mom: [0.20, -0.10, 7], dad: [-0.35, -0.10, 0],
    grandma: [0.10, -0.25, 1], grandpa: [-0.45, -0.25, 2], brother: [0.30, 0.15, 3], sister: [0.45, 0.10, 4],
    friend: [0.25, 0.05, 5], teacher: [0.05, -0.05, 6], doctor: [-0.10, -0.10, 7], nurse: [0.20, 0.05, 0],
    farmer: [-0.25, -0.15, 1], chef: [-0.05, 0.10, 2], firefighter: [-0.20, 0.05, 3], astronaut: [-0.15, -0.05, 4],
    pirate: [-0.45, -0.05, 5], knight: [-0.35, 0.05, 6], king: [-0.40, -0.15, 7], queen: [0.10, -0.15, 0],
    prince: [-0.10, 0.05, 1], princess: [0.40, -0.05, 2], wizard: [-0.40, -0.20, 3], witch: [0.30, -0.15, 4],
    fairy: [0.60, 0.20, 5], clown: [0.35, 0.25, 6], dancer: [0.25, 0.10, 7], singer: [0.15, 0.10, 0],
    robot: [-0.25, 0.30, 1], giant: [-0.55, -0.25, 2], ghost: [-0.15, -0.25, 3], troll: [-0.55, -0.20, 4],
    alien: [0.25, 0.30, 5], monster: [-0.50, -0.15, 6], dragon: [-0.60, -0.20, 7], dinosaur: [-0.60, -0.10, 0],
    unicorn: [0.30, -0.10, 1], dog: [0.20, 0.20, 2], cat: [0.45, -0.05, 3], mouse: [0.60, 0.30, 4],
    bird: [0.55, 0.25, 5], bear: [-0.50, -0.10, 6], lion: [-0.55, -0.05, 7], elephant: [-0.60, -0.25, 0],
    frog: [-0.20, -0.20, 1], cow: [-0.30, -0.25, 2], pig: [0.05, 0.15, 3], horse: [-0.25, 0.10, 4],
    sheep: [0.10, -0.20, 5], duck: [0.50, 0.30, 6], owl: [-0.05, -0.25, 7], rabbit: [0.55, 0.15, 0],
    fox: [0.15, 0.20, 1], wolf: [-0.45, 0.05, 2], monkey: [0.45, 0.30, 3], snake: [-0.10, -0.20, 4],
    bee: [0.60, 0.35, 5], fish: [0.35, -0.20, 6], whale: [-0.60, -0.15, 7], shark: [-0.50, 0.10, 0]
  };

  // a small stable hash of a word, for the kinds the table does not name
  function hash(word) {
    var h = 7;
    for (var i = 0; i < word.length; i++) h = (h * 31 + word.charCodeAt(i)) % 100003;
    return h;
  }

  // Where a kind the table does not name should sit: big things low and
  // slow, small things high and quick, women and girls higher than men.
  function target(kind, def) {
    def = def || {};
    var size = def.size || 1;
    var pitch = 0, rate = 0;
    if (def.gender === "f") pitch += 0.25;
    if (def.gender === "m") pitch -= 0.25;
    if (size >= 1.5) { pitch -= 0.3; rate -= 0.1; }
    if (size <= 0.6) { pitch += 0.3; rate += 0.15; }
    if (def.monster) { pitch -= 0.2; rate -= 0.05; }
    var h = hash(kind);
    pitch += ((h % 5) - 2) * 0.05;
    rate += (((h >> 3) % 5) - 2) * 0.05;
    return { pitch: pitch, rate: rate };
  }

  function nearestStep(steps, value) {
    var best = steps[0];
    steps.forEach(function (s) { if (Math.abs(s - value) < Math.abs(best - value)) best = s; });
    return best;
  }

  function key(pitch, rate) { return pitch.toFixed(2) + "/" + rate.toFixed(2); }

  // the table as given, checked once for doubles
  var used = {};
  var entries = {};
  Object.keys(TABLE).forEach(function (kind) {
    var row = TABLE[kind];
    var entry = { pitch: row[0], rate: row[1], slot: row[2] };
    used[key(entry.pitch, entry.rate)] = kind;
    entries[kind] = entry;
  });

  // A voice entry for a kind: from the table, or made from the kind's
  // size and gender and kept clear of every pair already handed out.
  function entryFor(kind, def) {
    if (entries[kind]) return entries[kind];
    var want = target(kind, def);
    var pitch = nearestStep(PITCH_STEPS, want.pitch);
    var rate = nearestStep(RATE_STEPS, want.rate);
    // walk outwards from the wanted pair until a free one turns up
    var pi = PITCH_STEPS.indexOf(pitch), ri = RATE_STEPS.indexOf(rate);
    var found = null;
    for (var ring = 0; ring < PITCH_STEPS.length + RATE_STEPS.length && !found; ring++) {
      for (var dp = -ring; dp <= ring && !found; dp++) {
        for (var dr = -ring; dr <= ring && !found; dr++) {
          if (Math.abs(dp) !== ring && Math.abs(dr) !== ring) continue;
          var p = PITCH_STEPS[pi + dp], r = RATE_STEPS[ri + dr];
          if (p === undefined || r === undefined) continue;
          if (!used[key(p, r)]) found = { pitch: p, rate: r };
        }
      }
    }
    if (!found) found = { pitch: pitch, rate: rate }; // the grid is full (it holds 288 pairs)
    found.slot = hash(kind) % SLOTS;
    used[key(found.pitch, found.rate)] = kind;
    entries[kind] = found;
    return found;
  }

  // ---------- the installed voices ----------

  var FEMALE = /\b(zira|hazel|susan|samantha|victoria|karen|moira|tessa|fiona|kate|serena|allison|ava|joanna|salli|kendra|kimberly|amy|emma|nicole|olivia|aria|jenny|michelle|sonia|libby|natasha|clara|female|woman|girl)\b/i;
  var MALE = /\b(david|mark|daniel|alex|fred|tom|george|james|ryan|guy|brian|matthew|joey|justin|russell|arthur|william|liam|oliver|thomas|christopher|eric|male|man|boy)\b/i;

  // a guess at a voice's gender from its name; null when the name says nothing
  function guessGender(voice) {
    var name = (voice && voice.name) || "";
    if (FEMALE.test(name)) return "f";
    if (MALE.test(name)) return "m";
    return null;
  }

  // the voices worth offering: English first; everything if none is English
  function usable(installed) {
    installed = installed || [];
    var english = installed.filter(function (v) { return /^en\b/i.test(v.lang || ""); });
    return english.length ? english : installed.slice();
  }

  // the narrator's voice by its saved name, or null for the device default
  function narratorVoice(installed, settings) {
    var name = settings && settings.voiceName;
    if (!name) return null;
    var hit = (installed || []).filter(function (v) { return v.name === name; });
    return hit[0] || null;
  }

  // What the narrator speaks with: { voice, pitch, rate }.
  function narrator(installed, settings) {
    settings = settings || {};
    return {
      voice: narratorVoice(installed, settings),
      pitch: NARRATOR_PITCH[settings.voicePitch] || NARRATOR_PITCH.normal,
      rate: NARRATOR_RATE[settings.voiceSpeed] || NARRATOR_RATE.normal
    };
  }

  // What a character of this kind speaks with: { voice, pitch, rate, entry }.
  // The voice comes from the installed ones other than the narrator's,
  // matching the kind's gender when any voice's name gives it away; the
  // pitch and speed are the narrator's plus the kind's offsets.
  function character(kind, def, installed, settings) {
    var base = narrator(installed, settings);
    var entry = entryFor(kind, def);
    var pool = usable(installed);
    var mine = base.voice || (pool.length ? pool[0] : null);
    var others = pool.filter(function (v) { return v !== mine; });
    if (!others.length) others = pool;
    var gender = def && def.gender;
    if (gender === "f" || gender === "m") {
      var matching = others.filter(function (v) { return guessGender(v) === gender; });
      if (matching.length) others = matching;
    }
    var voice = others.length ? others[entry.slot % others.length] : null;
    var manner = mannerOf(kind, def);
    return {
      voice: voice,
      pitch: Math.round((base.pitch + entry.pitch) * 100) / 100,
      rate: Math.round((base.rate + entry.rate) * 100) / 100,
      volume: MANNERS[manner].volume,
      manner: manner,
      entry: entry
    };
  }

  // ---------- how a kind sounds (D55) ----------

  // What an animal says aloud in place of human words: its own sound, in
  // lower case so the voice reads it as a word. The speech bubble keeps
  // the child's words; only the spoken line changes. An animal not named
  // here uses the sound its noun carries ("WOOF" becomes "woof"). A kind
  // that is also a monster (the dragon) keeps its words: dragons talk.
  var ANIMAL_SOUNDS = {
    dog: "woof woof", puppy: "yip yip", cat: "meow", kitten: "mew mew", cow: "moo", pig: "oink oink",
    horse: "neigh", zebra: "neigh", unicorn: "neigh", sheep: "baa", goat: "maa", rabbit: "sniff sniff",
    bunny: "sniff sniff", mouse: "squeak squeak", rat: "squeak", hamster: "squeak", gerbil: "squeak",
    "guinea pig": "wheek wheek", ferret: "dook dook", bear: "grr", lion: "roar", tiger: "roar",
    dinosaur: "roar", elephant: "toot", giraffe: "hmmm", deer: "snort", rhino: "snort", fox: "yip yip",
    wolf: "aroo", squirrel: "chitter chitter", raccoon: "chirr", moose: "mrroo", camel: "grumph",
    kangaroo: "boing boing", hippo: "honk", monkey: "ooh ooh ah ah", frog: "ribbit", turtle: "snap",
    tortoise: "hmm", bird: "tweet tweet", budgie: "chirp chirp", duck: "quack quack", chicken: "cluck cluck",
    rooster: "cock-a-doodle-doo", owl: "hoot hoot", penguin: "honk", flamingo: "honk", eagle: "screech",
    parrot: "squawk", crow: "caw caw", fish: "blub blub", goldfish: "blub blub", shark: "chomp",
    whale: "whooo", dolphin: "eek eek", seal: "arf arf", octopus: "bloop", crab: "snip snip",
    snake: "hiss", worm: "squirm", snail: "slurp", bee: "buzz buzz", butterfly: "flutter flutter",
    ladybug: "tick tick"
  };

  // How a kind carries itself. Each manner sets the voice's loudness
  // (speechSynthesis volume, 0 to 1) and shapes the spoken words a little.
  var MANNERS = {
    scary: { volume: 1.0 },   // growls its sound first, if it has one
    scared: { volume: 0.6 },  // stutters the first word
    loud: { volume: 1.0 },    // ends every line with a shout
    quiet: { volume: 0.45 },  // speaks softly, the words as they are
    cute: { volume: 0.8 },    // small and sweet, the words as they are
    whiny: { volume: 0.85 },  // stretches the last word
    plain: { volume: 0.85 }
  };
  var MANNER = {};
  function manners(name, kinds) {
    kinds.split(" ").forEach(function (kind) { MANNER[kind.replace(/_/g, " ")] = name; });
  }
  manners("scary", "monster dragon dinosaur troll giant wolf shark lion tiger bear witch ogre werewolf vampire zombie cyclops yeti crocodile rhino");
  manners("scared", "mouse rat hamster gerbil chicken sheep deer worm fish goldfish squirrel rabbit");
  manners("loud", "rooster pirate clown elephant king firefighter parrot crow eagle monkey dog hippo moose seal jester genie");
  manners("quiet", "fairy snail turtle tortoise owl ghost grandma grandpa doctor nurse wizard mermaid merman butterfly cat fox snake mummy skeleton sloth");
  manners("cute", "baby puppy kitten bunny guinea_pig duck penguin bee budgie unicorn dolphin princess ladybug");
  manners("whiny", "pig goat imp camel");

  // The manner of a kind: from the list, else monsters are scary, big
  // things loud, little things cute and the rest plain.
  function mannerOf(kind, def) {
    if (MANNER[kind]) return MANNER[kind];
    def = def || {};
    if (def.monster) return "scary";
    var size = def.size || 1;
    if (size >= 1.5) return "loud";
    if (size <= 0.5) return "cute";
    return "plain";
  }

  function countWords(text) {
    return String(text || "").split(/\s+/).filter(Boolean).length;
  }

  function endMark(text) {
    var hit = /([.!?]+)\s*$/.exec(String(text || ""));
    return hit ? hit[1].charAt(hit[1].length - 1) : ".";
  }

  function capital(text) {
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  // An animal's line as its own sound, repeated about once per word of
  // what it says (at least twice, and no longer than about forty letters,
  // so a rooster crows twice where a cat meows eight times), ending the
  // way the words did. Null for anything that is not a plain animal.
  function animalSpeech(kind, def, text) {
    if (!def || !def.animal || def.monster) return null;
    var unit = ANIMAL_SOUNDS[kind] || (def.sound ? String(def.sound).toLowerCase() : null);
    if (!unit || !/[a-z]/i.test(unit)) return null; // "..." is a silent creature: it keeps its words
    var unitWords = countWords(unit);
    var count = Math.ceil(countWords(text) / unitWords);
    count = Math.max(2, Math.min(count, Math.max(2, Math.floor(40 / (unit.length + 1)))));
    var parts = [];
    for (var i = 0; i < count; i++) parts.push(unit);
    return capital(parts.join(" ")) + endMark(text);
  }

  // The words shaped by a manner: a growl before a scary line, a stutter
  // on a scared one, a shout at the end of a loud one, a stretched last
  // word on a whiny one. Quiet, cute and plain speak the words as they are.
  function shape(manner, def, text) {
    text = String(text || "").trim();
    if (!text) return text;
    if (manner === "scary" && def && def.sound) {
      var growl = capital(String(def.sound).toLowerCase());
      if (text.toLowerCase().indexOf(growl.toLowerCase()) !== 0) text = growl + "! " + text;
    } else if (manner === "scared") {
      text = text.replace(/^([A-Za-z])([A-Za-z']*)/, function (whole, first, rest) {
        if (whole === "I") return "I-I";
        if (rest.length < 2 || /[aeiouAEIOU]/.test(first)) return whole;
        return first + "-" + first.toLowerCase() + rest;
      });
    } else if (manner === "loud") {
      text = text.replace(/[.!?]*$/, "") + "!";
    } else if (manner === "whiny") {
      text = text.replace(/([A-Za-z']+)([^A-Za-z']*)$/, function (whole, word, tail) {
        if (word.length < 2) return whole;
        return word.replace(/[aeiouAEIOU]/, function (vowel) { return vowel + vowel.toLowerCase() + vowel.toLowerCase(); }) + tail;
      });
    }
    return text;
  }

  // D73: how a line is said changes the voice a little: pitch and speed
  // offsets and a loudness factor, on top of the kind's own voice. A
  // question rises, a whisper and a mumble are soft and slow, a shout and a
  // cheer are loud, a song is high and slow, a growl is low.
  var STYLES = {
    ask: { pitch: 0.15, rate: 0, volume: 1 },
    tell: { pitch: 0, rate: 0.05, volume: 1.1 },
    answer: { pitch: 0.05, rate: 0, volume: 1 },
    shout: { pitch: 0.1, rate: 0.05, volume: 1.3 },
    cheer: { pitch: 0.2, rate: 0.1, volume: 1.3 },
    whisper: { pitch: 0, rate: -0.1, volume: 0.4 },
    mumble: { pitch: -0.1, rate: -0.15, volume: 0.45 },
    sing: { pitch: 0.25, rate: -0.2, volume: 1 },
    cry: { pitch: 0.15, rate: -0.2, volume: 0.9 },
    laugh: { pitch: 0.15, rate: 0.1, volume: 1 },
    growl: { pitch: -0.35, rate: -0.1, volume: 1.1 },
    think: { pitch: 0, rate: -0.1, volume: 0.6 },
    wonder: { pitch: 0.1, rate: -0.1, volume: 0.6 },
    chat: { pitch: 0, rate: 0.1, volume: 0.7 }
  };
  function clampTo(value, low, high) { return Math.round(Math.min(high, Math.max(low, value)) * 100) / 100; }

  // A voice ({ pitch, rate, volume, ... }) changed for the way the line is said.
  function styled(who, style) {
    var s = STYLES[style];
    if (!s || !who) return who;
    var out = {};
    Object.keys(who).forEach(function (key) { out[key] = who[key]; });
    out.pitch = clampTo((who.pitch || 1) + s.pitch, 0.1, 2);
    out.rate = clampTo((who.rate || 1) + s.rate, 0.5, 2);
    out.volume = clampTo((who.volume === undefined ? 1 : who.volume) * s.volume, 0, 1);
    out.style = style;
    return out;
  }

  // The words as they are said for a way of talking: a question ends with a
  // question mark (the voice rises on it), a shout or a cheer with "!", a
  // laugh starts with "Ha ha!", a cry stretches its last word, a growl
  // starts with "Grrr".
  function styleLine(style, text) {
    text = String(text || "").trim();
    if (!text) return text;
    if (style === "ask" || style === "wonder") return text.replace(/[.!?]*$/, "") + "?";
    if (style === "shout" || style === "cheer") return text.replace(/[.!?]*$/, "") + "!";
    if (style === "laugh") return /^ha\b/i.test(text) ? text : "Ha ha! " + text;
    if (style === "growl") return /^gr+/i.test(text) ? text : "Grrr. " + text;
    if (style === "cry") {
      return text.replace(/([A-Za-z']+)([^A-Za-z']*)$/, function (whole, word, tail) {
        if (word.length < 2) return whole;
        return word.replace(/[aeiouAEIOU]/, function (vowel) { return vowel + vowel.toLowerCase() + vowel.toLowerCase(); }) + tail;
      });
    }
    return text;
  }

  // What is actually said aloud for a character's words: the animal's
  // sound (unless the animalSounds setting is off), else the words
  // shaped by the kind's manner.
  function spokenLine(kind, def, text, settings) {
    settings = settings || {};
    if (settings.animalSounds !== false) {
      var sound = animalSpeech(kind, def, text);
      if (sound) return sound;
    }
    return shape(mannerOf(kind, def), def, text);
  }

  SM.ui.voices = {
    NARRATOR_PITCH: NARRATOR_PITCH,
    NARRATOR_RATE: NARRATOR_RATE,
    TABLE: TABLE,
    SLOTS: SLOTS,
    entryFor: entryFor,
    narrator: narrator,
    character: character,
    ANIMAL_SOUNDS: ANIMAL_SOUNDS,
    MANNERS: MANNERS,
    MANNER: MANNER,
    mannerOf: mannerOf,
    animalSpeech: animalSpeech,
    shape: shape,
    spokenLine: spokenLine,
    STYLES: STYLES,
    styled: styled,
    styleLine: styleLine,
    usable: usable,
    guessGender: guessGender,
    // for tests: the pairs handed out so far, by kind
    handedOut: function () { return used; }
  };
})();
