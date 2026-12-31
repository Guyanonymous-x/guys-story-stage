// Word packs: the helpers a pack file uses to describe its words.
// A pack is its own set of nouns, verbs, verb forms and synonyms, kept
// under SM.data.packs[name]. Nothing here touches the core tables: the
// lexicon loader merges a pack in when it is turned on and takes it out
// again when it is turned off (src/js/parser/lexicon.js, "word packs").
(function () {
  var SM = globalThis.SM = globalThis.SM || {};
  var data = SM.data = SM.data || {};
  data.packs = data.packs || {};

  // helpers shaped like the ones in nouns.js and verbs.js, writing into the pack
  function helpers(pack) {
    var nouns = pack.nouns, verbs = pack.verbs, irregular = pack.irregularVerbs, synonyms = pack.synonyms;
    function add(word, noun, extra) {
      if (extra) Object.keys(extra).forEach(function (key) { noun[key] = extra[key]; });
      nouns[word] = noun;
      return noun;
    }
    function person(word, gender, grade, skin, hair, shirt, pants, extra) {
      var defaults = { skin: skin, hair: hair, shirt: shirt, pants: pants, shoes: "navy" };
      var noun = add(word, { family: "biped", person: true, gender: gender, grade: grade, defaults: defaults });
      if (extra) {
        Object.keys(extra).forEach(function (key) { if (key !== "wear") noun[key] = extra[key]; });
        if (extra.wear) Object.keys(extra.wear).forEach(function (part) { defaults[part] = extra.wear[part]; });
      }
      return noun;
    }
    function dressed(word, gender, grade, skin, hair, dress, extra) {
      var noun = person(word, gender, grade, skin, hair, null, null, extra);
      delete noun.defaults.shirt;
      delete noun.defaults.pants;
      noun.defaults.dress = dress;
      return noun;
    }
    function monster(word, grade, skin, extra) {
      return add(word, { family: "biped", monster: true, gender: "n", grade: grade,
        defaults: { skin: skin, hair: skin, shirt: null, pants: null, shoes: null }, features: [] }, extra);
    }
    function beast(word, grade, size, fur, features, sound, extra) {
      return add(word, { family: "quadruped", animal: true, gender: "n", grade: grade, size: size,
        defaults: { fur: fur }, features: features, sound: sound }, extra);
    }
    function bird(word, grade, colour, sound, extra) {
      return add(word, { family: "bird", animal: true, gender: "n", grade: grade, size: 1,
        defaults: { fur: colour }, features: ["wings"], sound: sound, flies: true }, extra);
    }
    function critter(word, family, grade, size, colour, sound, extra) {
      return add(word, { family: family, animal: true, gender: "n", grade: grade, size: size,
        defaults: { fur: colour }, sound: sound }, extra);
    }
    function prop(word, grade, size, colour, extra) {
      return add(word, { family: "prop", gender: "n", grade: grade, size: size, defaults: { body: colour } }, extra);
    }
    function wear(word, grade, wearPart, colour, extra) {
      var noun = prop(word, grade, 0.7, colour, { wearable: true, wearPart: wearPart });
      if (extra) add(word, noun, extra);
      return noun;
    }
    function scene(word, grade, size, defaults, extra) {
      return add(word, { family: "scenery", gender: "n", grade: grade, size: size, defaults: defaults }, extra);
    }
    function building(word, grade, size, wall, roof, door, extra) {
      var noun = scene(word, grade, size, { wall: wall, roof: roof, door: door }, { container: true, states: ["open"] });
      if (extra) add(word, noun, extra);
      return noun;
    }
    function addVerb(word, verb, extra) {
      if (extra) Object.keys(extra).forEach(function (key) { verb[key] = extra[key]; });
      verbs[word] = verb;
      return verb;
    }
    function move(word, grade, gait, extra) {
      return addVerb(word, { kind: "move", gait: gait, grade: grade, together: true }, extra);
    }
    function act(word, grade, effect, extra) {
      return addVerb(word, { kind: "act", effect: effect, grade: grade }, extra);
    }
    // a noise an animal makes: shown as a sound word over its head
    function noise(word, grade, sound, extra) {
      return act(word, grade, "roar", join({ together: true, sound: sound }, extra || {}));
    }
    function forms(base, list) { list.forEach(function (form) { irregular[form] = base; }); }
    // a verb of more than one word: its endings are listed as forms
    function phrase(word, grade, effect, extra) {
      var verb = act(word, grade, effect, extra);
      var bits = word.split(" "), head = bits[0], tail = " " + bits.slice(1).join(" ");
      var ends = { s: head + "s", ed: head + "ed", ing: head.replace(/e$/, "") + "ing" };
      if (/[^aeiou]y$/.test(head)) { ends.s = head.slice(0, -1) + "ies"; ends.ed = head.slice(0, -1) + "ied"; }
      forms(word, [ends.s + tail, ends.ed + tail, ends.ing + tail]);
      return verb;
    }
    function join() {
      var out = {};
      Array.prototype.slice.call(arguments).forEach(function (flags) {
        if (flags) Object.keys(flags).forEach(function (key) { out[key] = flags[key]; });
      });
      return out;
    }
    function synonym(word, target) { synonyms[word] = target; }
    // how a pack word is drawn on the stage: the name of a core kind to
    // draw it as, or for a four-legged creature a look { base: coreKind,
    // ...entries that override the core species } (see draw_animals.js)
    function look(word, how) {
      var noun = nouns[word];
      if (!noun) throw new Error("look for unknown pack word " + word);
      if (typeof how === "string") { noun.drawAs = how; return noun; }
      noun.look = how;
      noun.drawAs = how.base;
      return noun;
    }
    return {
      add: add, person: person, dressed: dressed, monster: monster, beast: beast, bird: bird,
      critter: critter, prop: prop, wear: wear, scene: scene, building: building,
      verb: addVerb, move: move, act: act, noise: noise, forms: forms, phrase: phrase, join: join,
      synonym: synonym, look: look,
      TOGETHER: { together: true }, SOCIAL: { social: true }, BOTH: { together: true, social: true },
      OBJECT: { needsObject: true }, AIMED: { needsObject: true, social: true },
      AIMED_TOGETHER: { needsObject: true, social: true, together: true }
    };
  }

  // define a pack: fn gets the helpers and fills the tables
  data.definePack = function (name, title, fn) {
    var pack = { title: title, nouns: {}, verbs: {}, irregularVerbs: {}, synonyms: {}, colours: {} };
    fn(helpers(pack), pack);
    data.packs[name] = pack;
    return pack;
  };
})();
