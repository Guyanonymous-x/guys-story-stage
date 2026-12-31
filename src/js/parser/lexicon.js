// The phase 1 lexicon: the first words that work on the stage.
// The full list is docs/02_vocabulary_v1.md; this grows toward it.
(function () {
  var SM = globalThis.SM = globalThis.SM || {};

  // nouns: what appears on the stage
  var nouns = {
    boy:    { family: "biped", person: true, gender: "m", defaults: { skin: "skin2", hair: "brown", shirt: "red", pants: "blue", shoes: "navy" } },
    girl:   { family: "biped", person: true, gender: "f", defaults: { skin: "skin2", hair: "brown", dress: "yellow", shoes: "red" } },
    monster: { family: "biped", monster: true, gender: "n", heightMul: 1.15, defaults: { skin: "teal", hair: "teal", shirt: null, pants: null, shoes: null } },
    dog:    { family: "quadruped", animal: true, gender: "n", defaults: { fur: "brown" } },
    cat:    { family: "quadruped", animal: true, gender: "n", defaults: { fur: "grey" } },
    apple:  { family: "prop", shape: "apple", edible: true, size: 0.55, defaults: { body: "red" } },
    ball:   { family: "prop", shape: "ball", size: 0.6, defaults: { body: "blue" } },
    box:    { family: "prop", shape: "box", size: 1.0, container: true, defaults: { body: "tan" } },
    rock:   { family: "prop", shape: "rock", size: 0.8, defaults: { body: "grey" } },
    flower: { family: "prop", shape: "flower", size: 1.0, defaults: { body: "yellow", stem: "green" } },
    tree:   { family: "scenery", shape: "tree", size: 2.4, defaults: { leaves: "green", trunk: "brown" } },
    house:  { family: "scenery", shape: "house", size: 2.6, container: true, defaults: { wall: "white", roof: "grey", door: "brown" } },
    fence:  { family: "scenery", shape: "fence", size: 1.2, defaults: { body: "white" } },
    sun:    { family: "sky", shape: "sun", defaults: { body: "yellow" } },
    cloud:  { family: "sky", shape: "cloud", defaults: { body: "white" } }
  };

  // parts: things on a character that adjectives can colour
  var parts = {
    shirt: "shirt", "t-shirt": "shirt", top: "shirt", pants: "pants", trousers: "pants",
    shorts: "pants", jeans: "pants", dress: "dress", skirt: "dress", hat: "hat", cap: "hat",
    shoes: "shoes", shoe: "shoes", boots: "shoes", socks: "shoes", hair: "hair", eyes: "eyes",
    skin: "skin", fur: "fur", face: "skin", coat: "fur"
  };

  // verbs: what happens. kind move travels; kind act does something.
  var verbs = {
    walk:  { kind: "move", gait: "walk" },
    run:   { kind: "move", gait: "run" },
    hop:   { kind: "move", gait: "hop" },
    go:    { kind: "move", gait: "walk" },
    come:  { kind: "move", gait: "walk" },
    jump:  { kind: "act", anim: "jump" },
    dance: { kind: "act", anim: "dance" },
    sit:   { kind: "act", pose: "sit" },
    stand: { kind: "act", pose: "stand" },
    sleep: { kind: "act", pose: "sleep" },
    wake:  { kind: "act", pose: "stand" },
    eat:   { kind: "act", needsObject: true, effect: "eat" },
    hug:   { kind: "act", needsObject: true, effect: "hug" },
    "pick up":  { kind: "act", needsObject: true, effect: "pickup" },
    "put down": { kind: "act", effect: "putdown" },
    wave:  { kind: "act", anim: "wave" },
    is:    { kind: "be" },
    are:   { kind: "be" },
    has:   { kind: "be" }
  };

  var irregularVerbs = {
    ran: "run", ate: "eat", went: "go", came: "come", sat: "sit", slept: "sleep",
    stood: "stand", woke: "wake", was: "is", were: "are", had: "has",
    eaten: "eat", gone: "go", running: "run", sitting: "sit", hopping: "hop",
    hopped: "hop", "picks up": "pick up", "picked up": "pick up",
    "puts down": "put down", "wakes up": "wake", "woke up": "wake", "wake up": "wake"
  };

  // adjectives, by what they change
  var sizes = { big: 1.4, large: 1.4, huge: 1.9, enormous: 1.9, giant: 2.3, gigantic: 2.3,
                little: 0.7, small: 0.7, tiny: 0.5, wee: 0.5, tall: 1.3, short: 0.8 };
  var feelings = { happy: "happy", glad: "happy", sad: "sad", unhappy: "sad", angry: "angry",
                   mad: "angry", scared: "scared", afraid: "scared", sleepy: "sleepy", tired: "sleepy",
                   surprised: "surprised", silly: "silly" };
  var shades = { light: 1, dark: 1, pale: 1, bright: 1, deep: 1, dull: 1 };
  var colourWords = ["red", "orange", "yellow", "green", "blue", "purple", "pink", "brown",
                     "black", "white", "grey", "gray", "gold", "tan", "blonde", "blond",
                     "ginger", "auburn", "teal", "lime", "silver"];

  var adverbs = {
    quickly: { speed: 1.8 }, fast: { speed: 1.8 }, slowly: { speed: 0.5 },
    happily: { face: "happy" }, sadly: { face: "sad" }, quietly: { speed: 0.8 },
    loudly: {}, again: { repeat: true }, up: { dir: "up" }, down: { dir: "down" },
    away: { dir: "away" }, back: { dir: "back" }, home: { home: true },
    around: { dir: "around" }, together: { together: true }, now: {}, then: {}
  };

  var determiners = {
    a: "indef", an: "indef", one: "indef", another: "indef", some: "indef",
    the: "def", this: "def", that: "def", these: "def", those: "def",
    my: "def", your: "def", his: "def", her: "def", its: "def", their: "def", our: "def"
  };
  var pronouns = {
    he: { gender: "m" }, him: { gender: "m" }, she: { gender: "f" }, her: { gender: "f" },
    it: { thing: true }, they: { plural: true }, them: { plural: true }, everyone: { all: true }
  };
  var prepositions = {
    to: 1, at: 1, by: 1, in: 1, into: 1, on: 1, onto: 1, under: 1, over: 1, behind: 1,
    with: 1, toward: 1, towards: 1, near: 1, "next to": 1, beside: 1, "in front of": 1,
    "out of": 1, off: 1, from: 1, "away from": 1
  };
  // prepositions that can start a part phrase inside a noun phrase
  var partPrepositions = { in: 1, with: 1, wearing: 1, on: 1 };
  var conjunctions = { and: 1, then: 1, but: 1, so: 1 };
  var numbers = { two: 2, three: 3, four: 4, five: 5, six: 6 };

  // synonyms map onto core words
  var synonyms = {
    puppy: "dog", pup: "dog", doggy: "dog", hound: "dog", pooch: "dog",
    kitten: "cat", kitty: "cat",
    lad: "boy", lass: "girl",
    beast: "monster", creature: "monster",
    home: "house", cottage: "house", cabin: "house",
    stone: "rock", boulder: "rock", pebble: "rock",
    sprint: "run", dash: "run", race: "run", jog: "run", rush: "run", zoom: "run",
    stroll: "walk", wander: "walk",
    leap: "jump", bound: "jump", spring: "jump",
    bounce: "hop", skip: "hop",
    munch: "eat", gobble: "eat", chomp: "eat", nibble: "eat", devour: "eat",
    nap: "sleep", doze: "sleep", snooze: "sleep",
    grab: "pick up", lift: "pick up", drop: "put down",
    cuddle: "hug", embrace: "hug", squeeze: "hug", hugs: "hug", hugged: "hug", hugging: "hug",
    boogie: "dance", wiggle: "dance",
    quick: "quickly", rapidly: "quickly", speedily: "quickly", slow: "slowly",
    cheerful: "happy", joyful: "happy", gloomy: "sad", upset: "sad",
    gray: "grey", crimson: "red", scarlet: "red", navy: "blue", violet: "purple",
    turquoise: "teal", aqua: "teal", cyan: "teal",
    lilac: "purple", golden: "gold"
  };

  // compounds read as one word
  var compounds = [
    ["pick", "up"], ["picks", "up"], ["picked", "up"], ["picking", "up"],
    ["put", "down"], ["puts", "down"], ["putting", "down"],
    ["wake", "up"], ["wakes", "up"], ["woke", "up"],
    ["next", "to"], ["in", "front", "of"], ["out", "of"], ["away", "from"]
  ];

  // The full word data lives in js/data/*.js as SM.data.*; when it is
  // loaded it is merged over the tables above (a data entry wins).
  var data = SM.data || {};
  function merge(into, from) { if (from) Object.keys(from).forEach(function (key) { into[key] = from[key]; }); }
  merge(nouns, data.nouns);
  merge(verbs, data.verbs);
  merge(irregularVerbs, data.irregularVerbs);
  merge(parts, data.parts);
  merge(sizes, data.sizes);
  merge(feelings, data.feelings);
  merge(shades, data.shades);
  merge(adverbs, data.adverbs);
  // time phrases (D76) read as adverbs; the word wall keeps to data.adverbs
  merge(adverbs, data.timePhrases);
  merge(determiners, data.determiners);
  merge(pronouns, data.pronouns);
  merge(prepositions, data.prepositions);
  merge(partPrepositions, data.partPrepositions);
  merge(conjunctions, data.conjunctions);
  merge(numbers, data.numbers);
  merge(synonyms, data.synonyms);
  (data.colourWords || []).forEach(function (word) { if (colourWords.indexOf(word) < 0) colourWords.push(word); });
  (data.compounds || []).forEach(function (parts) { compounds.push(parts); });
  // compound nouns and verbs (keys with a space) are compounds too
  Object.keys(nouns).concat(Object.keys(verbs)).forEach(function (key) {
    if (key.indexOf(" ") >= 0) compounds.push(key.split(" "));
  });
  // each noun's own synonym list
  Object.keys(nouns).forEach(function (key) {
    (nouns[key].synonyms || []).forEach(function (word) { if (!synonyms[word]) synonyms[word] = key; });
  });
  // the pattern, state, speed and amount adjectives come through as their own classes
  var patterns = data.patterns || {};
  var states = data.states || {};
  var amounts = data.amounts || {};
  var manners = data.manners || {};
  // group words (animals, children, toys), picking words (biggest, first) (D72)
  var groups = data.groups || {};
  var superlatives = data.superlatives || {};
  var ordinals = data.ordinals || {};

  // the words turned off in Settings (words.js): not understood, not on the wall
  var off = {};

  // build the word index
  var index = {};
  function add(word, cls, data) {
    if (!index[word]) index[word] = { classes: [], data: {} };
    if (index[word].classes.indexOf(cls) < 0) index[word].classes.push(cls);
    index[word].data[cls] = data || true;
  }
  Object.keys(nouns).forEach(function (w) { add(w, "noun", nouns[w]); });
  Object.keys(parts).forEach(function (w) { add(w, "part", parts[w]); });
  Object.keys(verbs).forEach(function (w) { add(w, "verb", verbs[w]); });
  Object.keys(sizes).forEach(function (w) { add(w, "size", sizes[w]); });
  Object.keys(feelings).forEach(function (w) { add(w, "feeling", feelings[w]); });
  Object.keys(shades).forEach(function (w) { add(w, "shade", true); });
  colourWords.forEach(function (w) { add(w, "colour", w === "gray" ? "grey" : w); });
  Object.keys(adverbs).forEach(function (w) { add(w, "adverb", adverbs[w]); });
  Object.keys(determiners).forEach(function (w) { add(w, "det", determiners[w]); });
  Object.keys(pronouns).forEach(function (w) { add(w, "pronoun", pronouns[w]); });
  add("else", "else", 1);   // "everyone else" (D72)
  // "the dog that is red", "the boy who fell", "the dog, which is red," (D78); "that" stays a determiner
  ["who", "which", "whose"].forEach(function (w) { add(w, "rel", w); });
  // "bigger than the cat", "runs faster than the dog" (D82)
  add("than", "than", 1);
  add("as", "as", 1);
  Object.keys(prepositions).forEach(function (w) { add(w, "prep", true); });
  Object.keys(conjunctions).forEach(function (w) { add(w, "conj", true); });
  Object.keys(numbers).forEach(function (w) { add(w, "number", numbers[w]); });
  Object.keys(patterns).forEach(function (w) { add(w, "pattern", patterns[w]); });
  Object.keys(states).forEach(function (w) { add(w, "state", states[w]); });
  Object.keys(amounts).forEach(function (w) { add(w, "amount", amounts[w]); });
  Object.keys(manners).forEach(function (w) { add(w, "manner", manners[w]); });
  Object.keys(groups).forEach(function (w) { add(w, "group", groups[w]); });
  Object.keys(superlatives).forEach(function (w) { add(w, "superlative", superlatives[w]); });
  Object.keys(ordinals).forEach(function (w) { add(w, "ordinal", ordinals[w]); });

  // D74: the place words (the beach, the jungle, space): read in place
  // phrases by the parser; the multi-word ones read as one word
  var places = data.places || {};
  Object.keys(places).forEach(function (w) {
    if (places[w].alias) return;
    add(w, "place", places[w]);
    if (w.indexOf(" ") >= 0 && !compounds.some(function (parts) { return parts.join(" ") === w; })) compounds.push(w.split(" "));
  });
  function placeOnly(word) { return !!index[word] && index[word].classes.length === 1 && index[word].classes[0] === "place"; }

  SM.lexicon = {
    nouns: nouns, parts: parts, verbs: verbs, irregularVerbs: irregularVerbs,
    sizes: sizes, feelings: feelings, shades: shades, adverbs: adverbs,
    determiners: determiners, pronouns: pronouns, prepositions: prepositions,
    partPrepositions: partPrepositions, conjunctions: conjunctions, numbers: numbers,
    synonyms: synonyms, compounds: compounds, index: index,
    patterns: patterns, states: states, amounts: amounts, manners: manners,
    groups: groups, superlatives: superlatives, ordinals: ordinals,
    colourWords: colourWords, data: data,
    // the kinds a group word stands for, youngest grade first, in the order the words were defined (D72)
    groupKinds: function (word) {
      var spec = groups[word];
      if (!spec) return [];
      var rank = { K: 0, "1": 1, "2": 2, "3": 3, "4": 4, "5": 5 };
      return Object.keys(nouns).filter(function (kind) {
        var def = nouns[kind];
        return def.family !== "part" && !off[kind] && spec.test(def, kind);
      }).sort(function (left, right) {
        var lr = rank[nouns[left].grade] === undefined ? 2 : rank[nouns[left].grade];
        var rr = rank[nouns[right].grade] === undefined ? 2 : rank[nouns[right].grade];
        return lr - rr;
      });
    },

    // D74: the place a word names in a place phrase, or null
    places: places,
    placeOf: function (word) { var entry = places[word]; return entry && !off[word] ? entry.place : null; },
    allWords: function () {
      return Object.keys(index).concat(Object.keys(synonyms)).filter(function (word) { return !off[word]; });
    },
    // the words turned off in Settings: a word in this list is not understood
    setOff: function (list) {
      off = {};
      (list || []).forEach(function (word) { off[String(word).trim().toLowerCase()] = true; });
      if (SM.parser && SM.parser.resetCaches) SM.parser.resetCaches();
    },
    isOff: function (word) { return !!off[word]; },
    offWords: function () { return Object.keys(off); },
    grades: data.grades || null,
    negations: data.negations || null,
    rude: data.rude || [],
    // "s**t": the first and last letters stay, the rest are stars
    maskRude: function (word) {
      var plain = String(word).toLowerCase().replace(/[^a-z]/g, "");
      var list = data.rude || [];
      // the word itself, or it with a plain ending (shits, shitty, fucked): never a word that only contains one (hello, class)
      var stems = [plain, plain.replace(/(ing|ed|er|es|s|y)$/, ""), plain.replace(/(ies)$/, "y")];
      var hit = stems.some(function (stem) { return list.indexOf(stem) >= 0; });
      if (!hit) return word;
      var raw = String(word);
      if (raw.length <= 2) return raw[0] + "*";
      return raw[0] + new Array(raw.length - 1).join("*") + raw[raw.length - 1];
    },
    // the word wall groups (the full data file's wall when it is loaded)
    wall: data.wall || {
      Things: Object.keys(nouns),
      Doing: Object.keys(verbs).filter(function (v) { return verbs[v].kind !== "be"; }),
      Looks: Object.keys(sizes).slice(0, 6).concat(colourWords.slice(0, 11)).concat(Object.keys(shades).slice(0, 2)),
      Feelings: ["happy", "sad", "angry", "scared", "sleepy", "silly"],
      How: ["quickly", "slowly", "happily", "sadly", "again"],
      Where: ["to", "at", "in", "on", "under", "behind", "next to"],
      Small: ["a", "an", "the", "he", "she", "it", "they", "and", "then", "in", "with"]
    }
  };

  // ---------- word packs ----------
  // A pack (SM.data.packs[name]) is its own set of nouns, verbs, irregular
  // verb forms and synonyms, loaded on top of the core. A pack never changes
  // a core word (or a word of a pack loaded before it); it can add synonyms
  // to core words. Every table above is changed in place, so the parser,
  // the wall and the world see the words at once, and a pack comes out
  // again as cleanly as it went in.
  var packData = data.packs || (data.packs = {});
  var loaded = {};
  var loadOrder = [];

  function wordClass(word, cls) { return index[word] && index[word].classes.indexOf(cls) >= 0; }

  function pushWord(list, word) {
    if (list && list.indexOf(word) < 0) { list.push(word); return true; }
    return false;
  }

  function enablePack(name) {
    var pack = packData[name];
    if (!pack || loaded[name]) return false;
    var took = { nouns: [], verbs: [], forms: [], synonyms: [], compounds: [], wall: [], grades: [], colours: [], replaced: [] };
    var packNouns = pack.nouns || {}, packVerbs = pack.verbs || {}, packForms = pack.irregularVerbs || {};
    var packSyn = pack.synonyms || {};

    function takeCompound(key) {
      if (key.indexOf(" ") < 0) return;
      var already = compounds.some(function (parts) { return parts.join(" ") === key; });
      if (already) return;
      var parts = key.split(" ");
      compounds.push(parts);
      took.compounds.push(parts);
    }
    function takeGrade(word, grade) {
      if (!data.grades) return;
      var list = data.grades[grade] || data.grades["2"];
      var had = Object.keys(data.grades).some(function (level) { return data.grades[level].indexOf(word) >= 0; });
      if (!had && pushWord(list, word)) took.grades.push([grade, word]);
    }
    // a word the core only knows as a stand-in (panda for bear) becomes its own word while the pack is on
    function takeOver(word) {
      if (synonyms[word]) { took.replaced.push([word, synonyms[word]]); delete synonyms[word]; }
    }
    function takeSynonym(word, target) {
      // a place word ("forest", "woods") still takes a pack's thing of the same name
      if (synonyms[word] || (index[word] && !placeOnly(word))) return;
      synonyms[word] = target;
      took.synonyms.push(word);
      takeCompound(word);
    }

    Object.keys(packNouns).forEach(function (word) {
      if (nouns[word] || wordClass(word, "noun")) return;
      takeOver(word);
      nouns[word] = packNouns[word];
      add(word, "noun", packNouns[word]);
      took.nouns.push(word);
      takeCompound(word);
      takeGrade(word, packNouns[word].grade || "2");
      if (data.wall && pushWord(data.wall.Things, word)) took.wall.push(["Things", word]);
      (packNouns[word].synonyms || []).forEach(function (syn) { takeSynonym(syn, word); });
    });
    Object.keys(packVerbs).forEach(function (word) {
      if (verbs[word] || wordClass(word, "verb")) return;
      takeOver(word);
      verbs[word] = packVerbs[word];
      add(word, "verb", packVerbs[word]);
      took.verbs.push(word);
      takeCompound(word);
      takeGrade(word, packVerbs[word].grade || "2");
      if (data.wall && packVerbs[word].kind !== "be" && pushWord(data.wall.Doing, word)) took.wall.push(["Doing", word]);
    });
    Object.keys(packForms).forEach(function (form) {
      if (irregularVerbs[form] || index[form]) return;
      irregularVerbs[form] = packForms[form];
      took.forms.push(form);
      takeCompound(form);
    });
    Object.keys(packSyn).forEach(function (word) { takeSynonym(word, packSyn[word]); });
    if (pack.colours && SM.colours && SM.colours.cartoon) {
      Object.keys(pack.colours).forEach(function (word) {
        if (SM.colours.cartoon[word]) return;
        SM.colours.cartoon[word] = pack.colours[word];
        took.colours.push(word);
        if (colourWords.indexOf(word) < 0) { colourWords.push(word); add(word, "colour", word); }
      });
    }

    loaded[name] = took;
    loadOrder.push(name);
    if (SM.parser && SM.parser.resetCaches) SM.parser.resetCaches();
    return true;
  }

  function disablePack(name) {
    var took = loaded[name];
    if (!took) return false;
    function dropClass(word, cls) {
      var entry = index[word];
      if (!entry) return;
      entry.classes = entry.classes.filter(function (c2) { return c2 !== cls; });
      delete entry.data[cls];
      if (!entry.classes.length) delete index[word];
    }
    function dropFrom(list, word) {
      var at = list.indexOf(word);
      if (at >= 0) list.splice(at, 1);
    }
    took.nouns.forEach(function (word) { delete nouns[word]; dropClass(word, "noun"); });
    took.verbs.forEach(function (word) { delete verbs[word]; dropClass(word, "verb"); });
    took.forms.forEach(function (form) { delete irregularVerbs[form]; });
    took.synonyms.forEach(function (word) { delete synonyms[word]; });
    took.replaced.forEach(function (pair) { if (!synonyms[pair[0]]) synonyms[pair[0]] = pair[1]; });
    took.compounds.forEach(function (parts) { dropFrom(compounds, parts); });
    took.wall.forEach(function (pair) { if (data.wall) dropFrom(data.wall[pair[0]], pair[1]); });
    took.grades.forEach(function (pair) { if (data.grades) dropFrom(data.grades[pair[0]], pair[1]); });
    took.colours.forEach(function (word) {
      delete SM.colours.cartoon[word];
      dropFrom(colourWords, word);
      dropClass(word, "colour");
    });
    delete loaded[name];
    dropFrom(loadOrder, name);
    if (SM.parser && SM.parser.resetCaches) SM.parser.resetCaches();
    return true;
  }

  SM.lexicon.packs = {
    // every pack that has been registered, in the order the files loaded
    available: function () { return Object.keys(packData); },
    titleOf: function (name) { return (packData[name] && packData[name].title) || name; },
    enabled: function () { return loadOrder.slice(); },
    isOn: function (name) { return !!loaded[name]; },
    enable: enablePack,
    disable: disablePack,
    // turn on exactly these packs, in the order the files loaded
    set: function (names) {
      var want = names || [];
      // later packs come off first, so a word they took over from an earlier
      // pack goes back to that pack before it comes off in its turn
      Object.keys(packData).reverse().forEach(function (name) { if (want.indexOf(name) < 0) disablePack(name); });
      Object.keys(packData).forEach(function (name) { if (want.indexOf(name) >= 0) enablePack(name); });
    },
    // the words a pack has added (for the word wall and tests)
    wordsOf: function (name) {
      var took = loaded[name];
      if (!took) return [];
      // a word that is both a thing and a doing word (mine, Building pack) is listed once
      return took.nouns.concat(took.verbs.filter(function (word) { return took.nouns.indexOf(word) < 0; }));
    }
  };
})();
