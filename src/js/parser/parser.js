// Tier 1 parser: typed text in, stage commands out.
// The command format is docs/03_design.md section 1. Nothing here touches
// the stage; the controller applies what comes back.
(function () {
  var SM = globalThis.SM = globalThis.SM || {};
  var L = SM.lexicon;

  // ---------- words ----------

  var QUOTE_OPEN = "\u201C", QUOTE_CLOSE = "\u201D";
  var NEGATIONS = { not: 1, "don't": 1, "doesn't": 1, "didn't": 1, "can't": 1, "won't": 1, never: 1, dont: 1, doesnt: 1, didnt: 1, cant: 1 };
  var SCALE_UP_MIN = 1.1, SCALE_DOWN_MAX = 0.9;

  function tokenize(text) {
    var out = [];
    var re = new RegExp("[\"" + QUOTE_OPEN + "][^\"" + QUOTE_CLOSE + "]*[\"" + QUOTE_CLOSE + "]?|[A-Za-z][A-Za-z'\\-]*|[0-9]+|[.!?,]", "g");
    var m;
    while ((m = re.exec(text))) {
      var raw = m[0];
      if (raw.charAt(0) === "\"" || raw.charAt(0) === QUOTE_OPEN) {
        out.push({ raw: raw, quote: raw.slice(1).replace(/["\u201D]$/, ""), start: m.index, end: m.index + raw.length });
      } else {
        out.push({ raw: raw, start: m.index, end: m.index + raw.length });
      }
    }
    return out;
  }

  function mergeCompounds(tokens) {
    var out = [];
    var i = 0;
    while (i < tokens.length) {
      var matched = null;
      for (var c = 0; c < L.compounds.length; c++) {
        var comp = L.compounds[c];
        if (i + comp.length > tokens.length) continue;
        var ok = true;
        for (var k = 0; k < comp.length; k++) {
          if (tokens[i + k].quote !== undefined || tokens[i + k].raw.toLowerCase() !== comp[k]) { ok = false; break; }
        }
        if (ok && (!matched || comp.length > matched.length)) matched = comp;
      }
      if (matched) {
        out.push({ raw: tokens.slice(i, i + matched.length).map(function (t) { return t.raw; }).join(" "),
                   start: tokens[i].start, end: tokens[i + matched.length - 1].end });
        i += matched.length;
      } else {
        out.push(tokens[i]);
        i++;
      }
    }
    return out;
  }

  function direct(word) {
    if (L.index[word]) {
      var e = { word: word, classes: L.index[word].classes.slice() };
      // a word that is also a synonym of a noun ("home" -> house) can be that noun
      var alt = L.synonyms[word];
      if (alt && L.nouns[alt] && e.classes.indexOf("noun") < 0) { e.alt = alt; e.classes.push("noun"); }
      return e;
    }
    if (L.synonyms[word] && L.index[L.synonyms[word]]) {
      return { word: L.synonyms[word], classes: L.index[L.synonyms[word]].classes.slice(), via: word };
    }
    return null;
  }

  // strip verb and noun endings and see what is left
  function byEnding(word) {
    var cands = [];
    function push(base, form) { if (base && base.length >= 2) cands.push({ base: base, form: form }); }
    if (/ing$/.test(word)) {
      var b = word.slice(0, -3);
      push(b, "ing"); push(b + "e", "ing");
      if (b.length > 2 && b[b.length - 1] === b[b.length - 2]) push(b.slice(0, -1), "ing");
    }
    if (/ied$/.test(word)) push(word.slice(0, -3) + "y", "past");
    if (/ed$/.test(word)) {
      push(word.slice(0, -1), "past");
      push(word.slice(0, -2), "past");
      var b2 = word.slice(0, -2);
      if (b2.length > 2 && b2[b2.length - 1] === b2[b2.length - 2]) push(b2.slice(0, -1), "past");
    }
    if (/ies$/.test(word)) push(word.slice(0, -3) + "y", "s");
    if (/ves$/.test(word)) { push(word.slice(0, -3) + "f", "s"); push(word.slice(0, -3) + "fe", "s"); }
    if (/es$/.test(word)) push(word.slice(0, -2), "s");
    if (/s$/.test(word)) push(word.slice(0, -1), "s");
    for (var i = 0; i < cands.length; i++) {
      var d = direct(cands[i].base);
      if (!d) continue;
      var isVerb = d.classes.indexOf("verb") >= 0;
      var isNoun = d.classes.indexOf("noun") >= 0 || d.classes.indexOf("part") >= 0;
      if (cands[i].form === "s") {
        if (isNoun) d.plural = true;
        if (isVerb) d.form = "s";
        return d;
      }
      if (isVerb) { d.form = cands[i].form; d.classes = ["verb"]; return d; }
    }
    return null;
  }

  // irregular plurals that the data lists (mice -> mouse, children -> kid)
  var pluralIndex = null;
  function irregularPlural(word) {
    if (!pluralIndex) {
      pluralIndex = {};
      Object.keys(L.nouns).forEach(function (kind) {
        var pl = L.nouns[kind].plural;
        if (pl) pluralIndex[pl] = kind;
      });
      // children and people are group words (D72), not plurals of kid and man
      if (!pluralIndex.mice && L.nouns.mouse) pluralIndex.mice = "mouse";
      if (!pluralIndex.feet && L.nouns.foot) pluralIndex.feet = "foot";
    }
    return pluralIndex[word] || null;
  }

  function editDistance(a, b) {
    var m = a.length, n = b.length;
    var prev = [], cur = [];
    for (var j = 0; j <= n; j++) prev[j] = j;
    for (var i = 1; i <= m; i++) {
      cur = [i];
      for (var jj = 1; jj <= n; jj++) {
        var cost = a[i - 1] === b[jj - 1] ? 0 : 1;
        cur[jj] = Math.min(prev[jj] + 1, cur[jj - 1] + 1, prev[jj - 1] + cost);
      }
      prev = cur;
    }
    return prev[n];
  }

  var allWordsCache = null;
  function nearestWord(word) {
    if (word.length < 4) return null;
    var limit = word.length >= 7 ? 2 : 1;
    if (!allWordsCache) allWordsCache = L.allWords();
    var best = null, bestD = limit + 1;
    for (var i = 0; i < allWordsCache.length; i++) {
      var w = allWordsCache[i];
      if (Math.abs(w.length - word.length) > limit) continue;
      var d = editDistance(word, w);
      if (d < bestD) { bestD = d; best = w; }
    }
    return best;
  }

  function fuzzy(word) {
    var near = nearestWord(word);
    if (near) return near;
    // an inflected near miss: "jumpd" -> strip "d", "jump" is a word
    var forms = [/ing$/, /ied$/, /ed$/, /d$/, /es$/, /s$/];
    for (var f = 0; f < forms.length; f++) {
      if (forms[f].test(word)) {
        var stripped = word.replace(forms[f], forms[f].source === "ied$" ? "y" : "");
        if (stripped.length >= 3) {
          var d = direct(stripped);
          if (d) return stripped;
          var n2 = nearestWord(stripped);
          if (n2) return n2;
        }
      }
    }
    return null;
  }

  function lookup(raw, names) {
    var w = raw.toLowerCase();
    var possessive = false;
    if (/'s$/.test(w)) { possessive = true; w = w.slice(0, -2); }
    if (/^[0-9]+$/.test(w)) {
      return { word: w, classes: ["number"], number: parseInt(w, 10), raw: raw, possessive: false };
    }
    // a name the child gave a thing on the stage wins over everything
    if (names) {
      var nameKey = Object.keys(names).filter(function (n) { return n.toLowerCase() === w; })[0];
      if (nameKey) return { word: w, classes: ["name"], nameOf: names[nameKey], raw: raw, possessive: possessive };
    }
    var e = direct(w);
    // a word that is a noun and also a past verb form ("rose": the flower, or the sun rose) keeps both
    if (e && L.irregularVerbs[w] && e.classes.indexOf("verb") < 0 && L.verbs[L.irregularVerbs[w]]) {
      e.classes.push("verb"); e.verbWord = L.irregularVerbs[w]; e.form = /ing$/.test(w) ? "ing" : "past";
    }
    if (!e && NEGATIONS[w]) e = { word: w, classes: ["neg"] };
    if (!e && L.irregularVerbs[w]) {
      e = direct(L.irregularVerbs[w]);
      // "running", "setting": an -ing form in the table is the doing form, not the past
      if (e) { e.form = /ing$/.test(w) ? "ing" : "past"; e.classes = ["verb"]; }
    }
    if (!e) {
      var pk = irregularPlural(w);
      if (pk) { e = direct(pk); if (e) e.plural = true; }
    }
    if (!e) e = byEnding(w);
    // a word that is a part and also a verb form ("leaves", "waters", "fishes") keeps both
    if (e && e.classes.indexOf("verb") < 0 && !e.unknown) {
      var asVerb = byEnding(w);
      if (asVerb && asVerb.classes.indexOf("verb") >= 0 && asVerb.word !== e.word) {
        e.classes.push("verb"); e.verbWord = asVerb.word; e.form = asVerb.form;
      }
    }
    if (!e && !NO_FUZZ[w]) {
      var near = fuzzy(w);
      if (near) {
        e = direct(near) || byEnding(near);
        if (e) {
          e.corrected = { from: raw, to: near };
          // keep a verb's tense when the typo was on an inflected form
          if (e.classes.indexOf("verb") >= 0 && /(ed|d)$/.test(w) && !e.form) e.form = "past";
        }
      }
    }
    // a word turned off in Settings is not understood, in any of its forms
    if (e && !e.unknown && L.isOff && (L.isOff(w) || L.isOff(e.word))) e = { word: w, classes: [], unknown: true, off: true };
    if (!e) e = { word: w, classes: [], unknown: true };
    e.raw = raw;
    e.possessive = possessive;
    return e;
  }

  var NAMING_NEXT = { is: 1, was: 1, has: 1, had: 1, wears: 1, likes: 1, loves: 1, and: 1 };
  function classify(text, names) {
    var toks = mergeCompounds(tokenize(text));
    return toks.map(function (t, i) {
      if (t.quote !== undefined) return { raw: t.raw, word: t.quote, quote: t.quote, classes: ["quote"], start: t.start, end: t.end };
      if (/^[.!?,]$/.test(t.raw)) return { raw: t.raw, word: t.raw, classes: ["punct"], start: t.start, end: t.end };
      var e = lookup(t.raw, names);
      e.start = t.start; e.end = t.end;
      e.capital = /^[A-Z]/.test(t.raw);
      // "Sally is a girl": a capitalised word that is only a near miss of a word is a name, not a typo
      if (e.capital && e.corrected) {
        var nextRaw = toks[i + 1] ? toks[i + 1].raw.toLowerCase() : "";
        if (i > 0 || NAMING_NEXT[nextRaw]) e = { word: t.raw.toLowerCase(), classes: [], unknown: true, raw: t.raw, possessive: e.possessive, start: t.start, end: t.end, capital: true };
      }
      return e;
    });
  }

  // ---------- grammar ----------

  function has(tok, cls) { return !!tok && tok.classes.indexOf(cls) >= 0; }
  function isDegree(tok) { return !!tok && !!(L.adverbs[tok.word] && L.adverbs[tok.word].degree); }
  function isAdjective(tok) {
    return has(tok, "shade") || has(tok, "colour") || has(tok, "size") || has(tok, "feeling") ||
           has(tok, "pattern") || has(tok, "state") || has(tok, "manner") || has(tok, "superlative") ||
           (has(tok, "adverb") && isDegree(tok));
  }
  function startsNP(tok) {
    return has(tok, "det") || has(tok, "number") || has(tok, "amount") || isAdjective(tok) ||
           has(tok, "noun") || has(tok, "group") || has(tok, "pronoun") || has(tok, "name");
  }
  // "the one", "the red ones": a head that means whatever fits (D72)
  function isOneHead(tok) { return !!tok && (tok.word === "one" || tok.word === "ones") && !tok.quote; }
  function isComma(tok) { return has(tok, "punct") && tok.word === ","; }
  function creatureKind(kind) { var d = L.nouns[kind]; return !!(d && (d.person || d.animal || d.monster)); }
  // "sun" for the sun and the sky words drawn as it, "moon" for the moon and the night, else null
  function skyBody(e) {
    if (!e) return null;
    var d = L.nouns[e.kind] || {};
    if (d.family !== "sky") return null;
    var look = d.drawAs || e.kind;
    if (look === "sun") return "sun";
    if (look === "moon" || e.kind === "night") return "moon";
    return null;
  }
  function nounFollows(tok) { return !!tok && (has(tok, "noun") || has(tok, "group") || has(tok, "part") || isAdjective(tok)); }
  // words the fuzzer must leave alone (kiss is out on purpose: D22)
  var NO_FUZZ = { kiss: 1, kisses: 1, kissed: 1, kissing: 1 };
  var GARMENT_STYLES = { shorts: "shorts", skirt: "skirt", jeans: "jeans", "t-shirt": "tshirt", top: "tshirt", cap: "cap", boots: "boots", boot: "boots", socks: "socks", jacket: "jacket" };
  var destinationPreps = { to: 1, toward: 1, towards: 1, at: 1, into: 1, near: 1, "next to": 1, beside: 1,
                           by: 1, on: 1, onto: 1, upon: 1, in: 1, inside: 1, "in front of": 1, behind: 1, under: 1,
                           underneath: 1, beneath: 1, below: 1, over: 1, above: 1, through: 1, across: 1, around: 1,
                           up: 1, down: 1, past: 1, along: 1, between: 1, "out of": 1, off: 1, "away from": 1,
                           "far from": 1, from: 1, "on top of": 1, "left of": 1, "right of": 1, "bottom of": 1 };
  var TOGETHER_PREP = "with";
  var MORPH_VERBS = { "turn into": 1, become: 1, "change into": 1 };
  // "gets mad", "becomes sad", "turns red", "gets very big": with a describing word next,
  // these are a change of feeling, size or colour, not a pick-up or a morph (D46)
  var CHANGE_WORDS = /^(get|gets|got|getting|gotten|become|becomes|became|becoming|turn|turns|turned|turning|grow|grows|grew|growing|look|looks|looked|looking)$/i;
  var TALK_VERBS = { say: 1, shout: 1, whisper: 1, sing: 1, talk: 1, call: 1, ask: 1, answer: 1, yell: 1, tell: 1, read: 1,
                     mumble: 1, cheer: 1, cry: 1, laugh: 1, think: 1, wonder: 1 };
  // after these, whatever follows is the words said ("says I like you"), unless it starts with the/a
  var PLAIN_SPEECH = { say: 1, shout: 1, whisper: 1, yell: 1, answer: 1, ask: 1, tell: 1, mumble: 1 };
  // D75: how a line is said, from the word the child typed: its bubble and
  // its voice (see world.js TALK_STYLES and voices.js STYLES)
  var SPEECH_STYLE = { ask: "ask", tell: "tell", answer: "answer", shout: "shout", yell: "shout", cheer: "cheer",
                       whisper: "whisper", mumble: "mumble", sing: "sing", cry: "cry", laugh: "laugh",
                       growl: "growl", snarl: "growl", think: "think", wonder: "wonder", dream: "think" };
  // "asks the dog where the bone is", "tells the dog to sit": the one spoken to comes first
  var LISTENER_VERBS = { ask: 1, tell: 1, answer: 1 };
  // "thinks about ice cream", "dreams of a pony": the thing is pictured, never spawned
  var THINK_VERBS = { think: 1, wonder: 1, dream: 1 };
  var ABOUT_WORDS = { about: 1, of: 1 };
  var QUESTION_WORDS = { where: "where", what: "what", who: "who", whose: "who", why: "why", how: "how", when: "when",
                         which: "which", "if": "yesno", whether: "yesno" };
  var YESNO_START = { "do": 1, does: 1, did: 1, is: 1, are: 1, was: 1, were: 1, can: 1, could: 1, will: 1, would: 1,
                      have: 1, has: 1, may: 1, shall: 1, should: 1 };
  var QUESTION_AUX = { is: 1, are: 1, was: 1, were: 1, can: 1, could: 1, will: 1, would: 1 };
  // a question or an order ends at these joiners ("... where the bone is and the dog barks")
  var TALK_STOP = { and: 1, then: 1, but: 1, so: 1 };
  function lower(tok) { return tok ? String(tok.raw || "").toLowerCase() : ""; }
  function capitalFirst(text) { return text.charAt(0).toUpperCase() + text.slice(1); }
  // a word the child said, not a word for the stage: never unknown, never corrected
  function spokenWord(tok) { tok.spoken = true; tok.unknown = false; tok.corrected = null; }
  // "where the bone is" -> "Where is the bone?"; "if it is hungry" -> "Is it hungry?"
  function questionText(raws) {
    var lead = String(raws[0] || "").toLowerCase();
    var rest = raws.slice(1), words = raws.slice();
    var aux = -1;
    for (var k = 1; k < rest.length; k++) if (QUESTION_AUX[String(rest[k]).toLowerCase()]) { aux = k; break; }
    if (QUESTION_WORDS[lead] === "yesno") {
      words = aux > 0 ? [rest[aux]].concat(rest.slice(0, aux), rest.slice(aux + 1)) : ["do", "you", "know", "if"].concat(rest);
    } else if (QUESTION_WORDS[lead] && aux > 0) {
      words = [raws[0], rest[aux]].concat(rest.slice(0, aux), rest.slice(aux + 1));
    }
    return capitalFirst(words.join(" ").replace(/[.!?]+$/, "")) + "?";
  }
  // the kind of question a line asks, from its first word
  function questionKind(text) {
    var first = String(text || "").toLowerCase().replace(/^[^a-z]+/, "").split(/[^a-z']+/)[0];
    if (QUESTION_WORDS[first]) return QUESTION_WORDS[first];
    if (YESNO_START[first] && /\?\s*$/.test(text)) return "yesno";
    return /\?\s*$/.test(String(text || "")) ? "what" : null;
  }
  // the first thing a line names ("Where is the bone?" names the bone)
  function namedKind(words) {
    for (var i = 0; i < words.length; i++) {
      var e = direct(String(words[i]).toLowerCase().replace(/[^a-z' -]/g, "")) || byEnding(String(words[i]).toLowerCase().replace(/[^a-z' -]/g, ""));
      if (!e) continue;
      var kind = e.classes.indexOf("noun") >= 0 ? (L.nouns[e.word] ? e.word : e.alt) : null;
      if (kind && L.nouns[kind]) return kind;
    }
    return null;
  }
  // Clause joiners: how the second clause plays against the first.
  // "the cat runs after the dog barks": the barking comes first, as with because (D76);
  // "the dog runs until the cat comes": the running goes on until the cat has come (D76)
  var JOIN = { and: "then", then: "then", but: "then", so: "then", because: "cause", after: "cause",
               while: "parallel", until: "until", when: "when", "if": "if", before: "before", or: "then",
               // D79: standing rules: "whenever", "every time" stay; "if" and "when" wait once; "unless"
               whenever: "always", "every time": "always", "each time": "always", "any time": "always",
               unless: "unless", as: "parallel" };
  // the joiners that make a rule (D79)
  var RULE_JOINS = { always: 1, "if": 1, when: 1, "when-after": 1, unless: 1 };
  // D81: a verb and its little word with the thing between them: "puts it down",
  // "picks the ball up", "takes the hat off", "sets the box down"
  var HELD_VERBS = { drop: 1, "put down": 1, throw: 1 };
  var SPLIT_VERBS = {
    put: { down: "put down", on: "put on" }, puts: { down: "put down", on: "put on" },
    putting: { down: "put down", on: "put on" },
    set: { down: "put down" }, sets: { down: "put down" }, setting: { down: "put down" },
    pick: { up: "pick up" }, picks: { up: "pick up" }, picked: { up: "pick up" }, picking: { up: "pick up" },
    lift: { up: "pick up" }, lifts: { up: "pick up" }, lifted: { up: "pick up" }, lifting: { up: "pick up" },
    take: { off: "take off" }, takes: { off: "take off" }, took: { off: "take off" }, taking: { off: "take off" }
  };

  function Parser(tokens, ctx, options) {
    this.T = tokens;
    this.p = 0;
    this.ctx = ctx;
    this.partial = !!options.partial;
    this.spawns = [];
    this.actions = [];
    this.notes = [];
    this.unknown = [];
    this.corrections = [];
    this.provisional = {};
    this.names = [];
    this.local = [];      // entities touched in this sentence, most recent first
    this.npCount = 0;
    this.strictMissing = [];
    this.turnedOff = [];  // words typed that are turned off in Settings
    this.deeds = [];      // who did what in this sentence, for "the dog that barked" later (D78)
    this.noRelative = false;
  }

  Parser.prototype.at = function (k) { return this.T[k === undefined ? this.p : k] || null; };

  function creatureLike(e) { return !!(e.person || e.animal || e.monster || e.kind === "monster"); }
  function bodyPartOf(def) {
    def = def || {};
    if (def.person || def.monster) return "skin";
    if (def.animal) return "fur";
    return "body";
  }

  Parser.prototype.pushAdjective = function (adjs, t, pendingShade, degree) {
    if (has(t, "colour")) adjs.push({ type: "colour", value: L.index[t.word].data.colour, shade: pendingShade });
    else if (has(t, "size")) {
      var v = L.sizes[t.word];
      if (degree) v = 1 + (v - 1) * 1.6;
      adjs.push({ type: "size", value: v });
    }
    else if (has(t, "feeling")) adjs.push({ type: "feeling", value: L.feelings[t.word] });
    else if (has(t, "superlative")) adjs.push({ type: "super", value: L.superlatives[t.word] });
    else if (has(t, "pattern")) adjs.push({ type: "pattern", value: L.patterns[t.word] });
    else if (has(t, "state")) adjs.push({ type: "state", value: L.states[t.word] });
    else if (has(t, "manner")) adjs.push({ type: "state", value: L.manners[t.word] });
  };

  Parser.prototype.parseNP = function (mode) {
    var save = this.p;
    var np = { det: null, count: 1, plural: false, adjs: [], kind: null, parts: {}, pronoun: null, amount: null,
               head: null, scale: 1, face: null, wholeShade: null, start: save, nameOf: null, states: {}, pattern: null };
    var t = this.at();
    if (!t) return null;
    if (has(t, "name")) { np.nameOf = t.nameOf; np.det = "def"; this.p++; np.end = this.p; return np; }
    if (mode === "outer" && has(t, "pronoun")) {
      // "her" is a determiner when a noun phrase follows it: "her red hat"
      var next = this.at(this.p + 1);
      var isDetToo = has(t, "det") && next && startsNP(next) && !has(next, "pronoun") && !has(next, "det");
      if (!isDetToo) return this.finishPronoun(np, t);
    }
    if (has(t, "det")) {
      np.det = L.determiners[t.word];
      np.detWord = t.word;
      // "every dog": a determiner that is also an amount means all of them (D72)
      if (has(t, "amount") && L.amounts[t.word] === "all") { np.amount = "all"; np.plural = true; }
      this.p++;
    }
    t = this.at();
    // "the others", "the rest": a pronoun after the (D72)
    if (mode === "outer" && np.det && t && has(t, "pronoun") && (L.pronouns[t.word] || {}).rest) return this.finishPronoun(np, t);
    if (t && has(t, "amount")) {
      var am = L.amounts[t.word];
      np.amount = am;
      if (typeof am === "number") { np.count = am; np.plural = am !== 1; if (am === 0) np.amount = "none"; }
      else if (am === "all") np.plural = true;
      else if (am === "other") { np.other = true; np.amount = null; }
      if (!np.det) np.det = t.word === "another" ? "indef" : "def";
      this.p++;
      if (this.at() && has(this.at(), "det") && !isOneHead(this.at())) this.p++;   // all the dogs, but not "the other one"
      // "all of them", "both of them": the amount sits on a pronoun (D72)
      if (mode === "outer" && this.at() && has(this.at(), "pronoun") && !startsNP(this.at(this.p + 1))) return this.finishPronoun(np, this.at());
    }
    t = this.at();
    // "the first dog", "the last one": by the order they came on (D72)
    if (np.det && t && has(t, "ordinal") && (nounFollows(this.at(this.p + 1)) || isOneHead(this.at(this.p + 1)))) {
      np.pick = L.ordinals[t.word];
      this.p++;
      t = this.at();
    }
    // "the one", "the other one": whatever fits, before the number one is read as a count (D72)
    if (mode === "outer" && (np.det || np.other) && isOneHead(t) && !nounFollows(this.at(this.p + 1))) return this.finishOneHead(np, t);
    if (t && has(t, "number")) {
      np.count = t.number !== undefined ? t.number : L.numbers[t.word];
      np.plural = np.count !== 1;
      if (!np.det) np.det = "indef";
      this.p++;
    }
    var pendingShade = null, degree = false;
    while ((t = this.at()) && isAdjective(t)) {
      if (has(t, "shade")) { pendingShade = t.word; this.p++; continue; }
      if (has(t, "adverb") && isDegree(t)) { degree = true; this.p++; continue; }
      // "the giant walks", "the orange rolls": the noun, unless a noun follows
      if (has(t, "noun") && !nounFollows(this.at(this.p + 1))) break;
      // "the giant slides.": the next word is a noun and a verb, with no verb after it, so it is the verb
      if (has(t, "noun") && has(this.at(this.p + 1), "verb") && !has(this.at(this.p + 2), "verb") && !nounFollows(this.at(this.p + 2))) break;
      this.pushAdjective(np.adjs, t, pendingShade, degree);
      pendingShade = null; degree = false;
      this.p++;
    }
    if (pendingShade) np.wholeShade = pendingShade;
    t = this.at();
    if (mode === "part") {
      if (t && has(t, "part")) { np.head = L.parts[t.word]; np.headWord = t.word; this.p++; np.end = this.p; return np; }
      if (t && has(t, "noun") && !t.possessive) {
        // "with a kite", "holding a ball": a thing carried, not a part;
        // "wearing a cap": a garment, worn
        np.kind = L.nouns[t.word] ? t.word : t.alt;
        var ndef = L.nouns[np.kind] || {};
        if (ndef.wearable && ndef.wearPart) { np.head = ndef.wearPart; np.headWord = np.kind; np.garment = true; }
        this.p++;
        np.carried = !np.garment;
        np.end = this.p;
        return np;
      }
      this.p = save;
      return null;
    }
    if (t && has(t, "noun")) {
      np.kind = L.nouns[t.word] ? t.word : t.alt;
      if (t.plural) { np.plural = true; if (np.count === 1) np.count = 3; }
      this.p++;
      // "her ball", "his kite": the one that person holds or was given (D82)
      if (mode === "outer" && OWNER_WORDS[np.detWord] && !(L.nouns[np.kind] || {}).wearPart) { np.ownerWord = np.detWord; np.byClause = true; }
      if (t.possessive) {
        var owned = this.parseNP("part");
        if (owned && owned.head) this.attachPart(np, owned);
        // "the girl's ball": the ball, hers (D82)
        else if (owned && owned.carried && mode === "outer") this.becomeOwned(np, owned);
      }
    } else if (t && has(t, "group") && mode === "outer") {
      // "the animals", "all the children", "every toy": a group word (D72)
      np.group = t.word;
      if (L.groups[t.word].plural || t.plural) { np.plural = true; if (np.count === 1) np.count = 3; }
      this.p++;
    } else if (mode === "outer" && isOneHead(t) && (np.det || np.other || np.adjs.length || np.pick !== undefined)) {
      // "the red one", "the big ones" (D72)
      return this.finishOneHead(np, t);
    } else {
      this.p = save;
      return null;
    }
    // part phrases: in a green shirt, with red hair, wearing a hat, holding a ball
    while ((t = this.at()) && L.partPrepositions[t.word]) {
      var save2 = this.p;
      this.p++;
      var inner = this.parseNP("part");
      if (inner && inner.head) {
        this.attachPart(np, inner);
        // "wearing a blue shirt and green shorts"
        while (this.at() && this.at().word === "and" && has(this.at(), "conj")) {
          var save3 = this.p; this.p++;
          var more = this.parseNP("part");
          if (more && more.head) this.attachPart(np, more); else { this.p = save3; break; }
        }
      }
      else if (inner && inner.carried && t.word !== "on" && t.word !== "in" && !creatureKind(inner.kind)) { np.carries = np.carries || []; np.carries.push(inner); }
      else { this.p = save2; break; }
    }
    if (mode === "outer") this.parseRelative(np);
    this.applyOuterAdjectives(np);
    np.end = this.p;
    return np;
  };

  // a pronoun phrase, with "else" after it: "everyone else", "someone else" (D72)
  Parser.prototype.finishPronoun = function (np, t) {
    np.pronoun = t.word;
    this.p++;
    var next = this.at();
    if (next && has(next, "else")) { np.exclude = true; this.p++; }
    np.end = this.p;
    return np;
  };

  // "the one", "the red ones", "the one with the hat": no kind of its own (D72)
  Parser.prototype.finishOneHead = function (np, t) {
    np.anyKind = true;
    if (t.word === "ones") { np.plural = true; if (np.count === 1) np.count = 3; }
    if (!np.det) np.det = "def";
    this.p++;
    // "the one with the hat", "the one in the red shirt"
    while ((t = this.at()) && L.partPrepositions[t.word]) {
      var save = this.p;
      this.p++;
      var inner = this.parseNP("part");
      if (inner && inner.head) this.attachPart(np, inner);
      else { this.p = save; break; }
    }
    // "the one that is red", "the one who barked" (D78)
    this.parseRelative(np);
    np.end = this.p;
    return np;
  };

  // ---------- describing clauses (D78) ----------
  // "the dog that is red", "the boy who has a hat", "the girl holding the kite",
  // "the dog that barked", "the cat that the dog chased", "the dog, which is red,".
  // Read after a noun phrase; with "the" they pick from the stage like "the red
  // one" (D72), with "a" they describe the new one as the adjectives would.
  var REL_WORDS = { that: 1, which: 1, who: 1 };
  var HOLD_VERBS = { hold: 1, carry: 1, has: 1 };
  function isRelWord(tok) { return !!tok && !tok.quote && REL_WORDS[String(tok.raw || "").toLowerCase()] === 1; }
  function verbOf(tok) { return L.verbs[tok.word] ? tok.word : (tok.verbWord || tok.word); }
  function isBeTok(tok) { return has(tok, "verb") && verbOf(tok) !== "has" && (L.verbs[verbOf(tok)] || {}).kind === "be"; }
  // where a clause stops: the main verb, a comma, a joining word or the end
  function clauseEnds(tok) { return !tok || has(tok, "verb") || has(tok, "neg") || isComma(tok) || has(tok, "conj") || has(tok, "punct"); }

  // a noun phrase read for its words only, with no clause of its own
  Parser.prototype.plainNP = function () {
    var was = this.noRelative;
    this.noRelative = true;
    var out = this.parseNP("outer");
    this.noRelative = was;
    return out;
  };

  Parser.prototype.parseRelative = function (np) {
    if (this.noRelative) return false;
    var save = this.p, t = this.at(), commaed = false, ok = false;
    if (isComma(t) && isRelWord(this.at(this.p + 1))) { commaed = true; this.p++; t = this.at(); }
    if (t && !t.quote && String(t.raw || "").toLowerCase() === "whose") { this.p++; ok = this.whoseBody(np); }
    else if (isRelWord(t)) { this.p++; ok = this.relativeBody(np); }
    else if (t && has(t, "verb") && t.form === "ing" && !has(t, "noun")) ok = this.participle(np, false);
    if (!ok) { this.p = save; return false; }
    np.byClause = true;
    // "The dog, which is red, jumps.": the closing comma before the main verb
    if (commaed && isComma(this.at()) && (has(this.at(this.p + 1), "verb") || has(this.at(this.p + 1), "neg"))) this.p++;
    return true;
  };

  Parser.prototype.relativeBody = function (np) {
    var t = this.at();
    if (!t) return false;
    if (isBeTok(t)) {
      this.p++;
      var next = this.at();
      // "who is holding a kite", "that is dancing"
      if (next && has(next, "verb") && next.form === "ing") return this.participle(np, true);
      // "who is in a red shirt", "that is wearing a hat"
      if (next && L.partPrepositions[next.word] && next.word !== "on") {
        this.p++;
        return this.ownedPhrase(np) && clauseEnds(this.at());
      }
      // "that is red", "who is very happy", "which are big"
      var vp = { adjs: [] };
      this.collectAdjectives(vp);
      var adjs = vp.adjs.filter(function (a) { return a.type !== "shade"; });
      if (!adjs.length || !clauseEnds(this.at())) return false;
      adjs.forEach(function (a) { np.adjs.push(a); });
      np.clauseAdjs = adjs;
      return true;
    }
    // "who has a hat", "that has red hair", "who holds a kite"
    if (has(t, "verb") && HOLD_VERBS[verbOf(t)]) {
      this.p++;
      return this.ownedPhrase(np) && clauseEnds(this.at());
    }
    // "the cat that the dog chased", "the ball that the boy has"
    if (startsNP(t) && !has(t, "verb")) {
      var by = this.plainNP();
      var v = this.at();
      if (!by || !(by.kind || by.pronoun || by.nameOf) || !v || !has(v, "verb")) return false;
      var verb = verbOf(v);
      this.p++;
      if (verb === "has" || verb === "hold" || verb === "carry") np.heldBy = { kind: by.kind || null, id: by.nameOf || null };
      else if ((L.verbs[verb] || {}).kind === "be") return false;
      else np.doneTo = { verb: verb, byKind: by.kind || null, byId: by.nameOf || null };
      this.deedRest({});
      return clauseEnds(this.at());
    }
    // "the dog that barked", "the boy who fell", "the girl who kicked the ball"
    if (has(t, "verb")) {
      this.p++;
      np.deed = { verb: verbOf(t) };
      this.deedRest(np.deed);
      return clauseEnds(this.at());
    }
    return false;
  };

  // "holding the kite", "carrying a box": a thing carried; "dancing": a deed,
  // read as a clause only when the main verb follows ("The girl dancing waves."),
  // so "The boy sees the girl dancing." is left as it was
  Parser.prototype.participle = function (np, afterBe) {
    var t = this.at(), save = this.p;
    var verb = verbOf(t);
    this.p++;
    if (HOLD_VERBS[verb]) {
      if (this.ownedPhrase(np) && clauseEnds(this.at())) return true;
      this.p = save;
      return false;
    }
    var deed = { verb: verb };
    this.deedRest(deed);
    var next = this.at();
    if (afterBe ? clauseEnds(next) : (next && (has(next, "verb") || has(next, "neg")))) { np.deed = deed; return true; }
    this.p = save;
    return false;
  };

  // "a hat", "red hair", "a kite and a hat": parts worn and things carried
  Parser.prototype.ownedPhrase = function (np) {
    var any = false;
    for (;;) {
      var save = this.p;
      var inner = this.parseNP("part");
      if (inner && inner.head) this.attachPart(np, inner);
      else if (inner && inner.carried && !creatureKind(inner.kind)) { np.carries = np.carries || []; np.carries.push(inner); }
      else { this.p = save; return any; }
      any = true;
      // "a hat and a kite"; "and the girl" starts something else
      if (!(this.at() && this.at().word === "and" && has(this.at(), "conj"))) return true;
      var andAt = this.p;
      this.p++;
      var peek = this.at(), after = this.at(this.p + 1);
      var nextNoun = has(peek, "noun") ? peek : has(after, "noun") ? after : null;
      if (!nextNoun || creatureKind(nextNoun.word)) { this.p = andAt; return true; }
    }
  };

  // the rest of a deed: "quickly", "the ball", "over the fence"; the thing done to is kept
  Parser.prototype.deedRest = function (deed) {
    var t;
    while ((t = this.at()) && has(t, "adverb") && !isDegree(t) && !has(t, "conj") && !has(t, "verb")) this.p++;
    if (startsNP(this.at()) && !has(this.at(), "verb")) {
      var obj = this.plainNP();
      if (obj && obj.kind) deed.targetKind = obj.kind;
    }
    while ((t = this.at()) && (has(t, "prep") || (has(t, "adverb") && !isDegree(t) && !has(t, "conj") && !has(t, "verb")))) {
      var save = this.p;
      this.p++;
      if (!has(t, "prep")) continue;
      var pnp = this.plainNP();
      if (!pnp) { this.p = save; break; }
    }
  };

  Parser.prototype.attachPart = function (np, inner) {
    var spec = { present: true };
    inner.adjs.forEach(function (a) {
      if (a.type === "colour") { spec.colour = a.value; if (a.shade) spec.shade = a.shade; }
      else if (a.type === "size") spec.size = a.value;
      else if (a.type === "pattern") spec.pattern = a.value;
    });
    if (inner.wholeShade && !spec.shade) spec.shade = inner.wholeShade;
    // shorts are short pants, a skirt is a short dress: the style rides on the part
    if (GARMENT_STYLES[inner.headWord]) spec.style = GARMENT_STYLES[inner.headWord];
    else if (inner.headWord && L.parts[inner.headWord]) spec.style = null;
    np.parts[inner.head] = spec;
    np.hasPartPhrase = true;
  };

  Parser.prototype.applyOuterAdjectives = function (np) {
    var def = L.nouns[np.kind] || {};
    var bodyPart = bodyPartOf(def);
    np.adjs.forEach(function (a) {
      if (a.type === "colour") {
        if (!np.parts[bodyPart]) np.parts[bodyPart] = {};
        np.parts[bodyPart].colour = a.value;
        if (a.shade) np.parts[bodyPart].shade = a.shade;
      } else if (a.type === "size") {
        np.scale *= a.value;
      } else if (a.type === "feeling") {
        np.face = a.value;
      } else if (a.type === "pattern") {
        np.pattern = a.value;
      } else if (a.type === "state") {
        np.states[a.value] = true;
      }
    });
    if (np.wholeShade) {
      if (!np.parts[bodyPart]) np.parts[bodyPart] = {};
      if (!np.parts[bodyPart].shade) np.parts[bodyPart].shade = np.wholeShade;
    }
  };

  function hasSpec(np) {
    return Object.keys(np.parts).length > 0 || np.scale !== 1 || !!np.face || !!np.pattern || Object.keys(np.states).length > 0;
  }

  Parser.prototype.entityById = function (id) {
    var i;
    for (i = 0; i < this.local.length; i++) if (this.local[i].id === id) return this.local[i];
    var ents = this.ctx.entities || [];
    for (i = 0; i < ents.length; i++) if (ents[i].id === id) return ents[i];
    return null;
  };

  Parser.prototype.touch = function (e) {
    this.local = this.local.filter(function (x) { return x.id !== e.id; });
    this.local.unshift(e);
  };

  Parser.prototype.known = function () {
    var all = this.local.concat(this.ctx.entities || []);
    var seen = {};
    return all.filter(function (e) { if (seen[e.id]) return false; seen[e.id] = true; return true; });
  };

  Parser.prototype.findKind = function (np) {
    var all = this.known();
    var sizeAdj = np.adjs.filter(function (a) { return a.type === "size"; })[0];
    var colourAdj = np.adjs.filter(function (a) { return a.type === "colour"; })[0];
    // "the boy with the hat", "the boy in the red hat": the one who has it, when more than one could (D72)
    var wanted = Object.keys(np.parts).filter(function (part) { return np.parts[part].present && !np.parts[part].colour; });
    var coloured = Object.keys(np.parts).filter(function (part) { return np.parts[part].colour; });
    var best = null;
    for (var i = 0; i < all.length; i++) {
      var e = all[i];
      if (e.kind !== np.kind) continue;
      if (coloured.length && e.colourWords) {
        if (coloured.every(function (part) { return e.colourWords[part] === np.parts[part].colour; })) return e;
        if (!best) best = e;
        continue;
      }
      if (wanted.length && e.has) {
        if (wanted.every(function (part) { return e.has.indexOf(part) >= 0; })) return e;
        if (!best) best = e;
        continue;
      }
      if (sizeAdj) {
        var big = sizeAdj.value > 1;
        if ((big && e.scale > SCALE_UP_MIN) || (!big && e.scale < SCALE_DOWN_MAX)) return e;
        if (!best) best = e;
        continue;
      }
      if (colourAdj && e.colourWords) {
        var bp = bodyPartOf(L.nouns[e.kind]);
        if (e.colourWords[bp] === colourAdj.value) return e;
        if (!best) best = e;
        continue;
      }
      return e;
    }
    return best;
  };

  Parser.prototype.allOfKind = function (kind) {
    return this.known().filter(function (e) { return e.kind === kind; });
  };

  // the ones a selecting word leaves out: whoever this sentence has named so far,
  // and whoever the last sentence was about (D72)
  Parser.prototype.excluded = function () {
    var out = (this.currentSubjects || []).slice();
    this.local.forEach(function (e) { if (out.indexOf(e.id) < 0) out.push(e.id); });
    (this.ctx.recent || []).forEach(function (id) { if (out.indexOf(id) < 0) out.push(id); });
    return out;
  };

  Parser.prototype.findPronoun = function (word, np) {
    var spec = L.pronouns[word] || {};
    var all = this.known();
    var out = [];
    var self = this;
    // "all of them", "all of us": everyone (D72)
    if (np && np.amount === "all" && spec.plural) spec = { all: true };
    // "everyone else", "someone else": not the ones just named (D72)
    if (np && np.exclude) {
      var left = this.excluded();
      all = all.filter(function (e) { return left.indexOf(e.id) < 0; });
    }
    if (spec.none) return [];
    if (spec.every) return all.length ? all.slice() : "spawnAll";
    if (spec.all) {
      var creatures = all.filter(function (e) { return creatureLike(e); });
      return creatures.length ? creatures : "spawnAll";
    }
    if (spec.rest) {
      var skip = this.excluded();
      var rest = all.filter(function (e) { return skip.indexOf(e.id) < 0; });
      var restCreatures = rest.filter(function (e) { return creatureLike(e); });
      if (restCreatures.length) return restCreatures;
      return rest.length ? rest : null;
    }
    if (spec.two) {
      var grouped = all.filter(function (e) { return e.group; })[0];
      if (grouped) return all.filter(function (e) { return e.group === grouped.group; }).slice(0, 2);
      var pair = all.filter(function (e) { return creatureLike(e); }).slice(0, 2);
      return pair.length === 2 ? pair : null;
    }
    if (spec.any) {
      var doers = this.currentSubjects || [];
      var pool = all.filter(function (e) { return doers.indexOf(e.id) < 0 && (spec.thing ? !creatureLike(e) : creatureLike(e)); });
      return pool.length ? [pool[0]] : null;
    }
    if (spec.thing && !spec.plural) {
      var doers = this.currentSubjects || [];
      var others = all.filter(function (e) { return !e.person && doers.indexOf(e.id) < 0; });
      var plain = others.filter(function (e) { return !creatureLike(e); })[0];
      if (plain) return [plain];
      if (others.length) return [others[0]];
    }
    if (spec.me || word === "i" || word === "me") {
      var me = all.filter(function (e) { return e.isMe; })[0];
      return me ? [me] : "me";
    }
    if (word === "we" || word === "us") {
      var me2 = all.filter(function (e) { return e.isMe; })[0];
      var other = all.filter(function (e) { return !e.isMe && creatureLike(e); })[0];
      var both = [me2 || "me"];
      if (other) both.push(other);
      return both;
    }
    if (word === "you") {
      var you = all.filter(function (e) { return creatureLike(e) && !e.isMe; })[0];
      return you ? [you] : null;
    }
    // "they" alone is first the child who is neither he nor she
    if (spec.plural && (word === "they" || word === "them")) {
      var neither = all.filter(function (x) { return x.person && x.gender === "n" && !x.group; });
      if (neither.length === 1 && !all.some(function (x) { return x.group; })) return [neither[0]];
    }
    for (var i = 0; i < all.length; i++) {
      var e = all[i];
      if (spec.plural) {
        if (e.group) {
          var g = e.group;
          return all.filter(function (x) { return x.group === g; });
        }
        out.push(e);
        if (out.length === 2) return out;
        continue;
      }
      if (spec.gender === "m" && e.gender === "m") return [e];
      if (spec.gender === "f" && e.gender === "f") return [e];
      if (spec.thing && !e.person) return [e];
    }
    return out.length ? out : null;
  };

  // "I" and "me": the child, a kid on the stage
  Parser.prototype.spawnMe = function () {
    var kind = L.nouns.kid ? "kid" : L.nouns.boy ? "boy" : Object.keys(L.nouns)[0];
    var id = this.ctx.nextId ? this.ctx.nextId(kind) : kind + "_me";
    var def = L.nouns[kind];
    this.spawns.push({ type: "spawn", id: id, kind: kind, parts: {}, scale: 1, isMe: true });
    var fake = { id: id, kind: kind, gender: def.gender, person: !!def.person, animal: !!def.animal, scale: 1, isMe: true };
    this.local.unshift(fake);
    return fake;
  };

  Parser.prototype.resolveNP = function (np) {
    if (np.resolved) return np.resolved;
    var self = this;
    np.index = this.npCount++;
    var ids = [];
    if (np.nameOf) {
      var named = this.entityById(np.nameOf);
      if (named) this.touch(named);
      np.resolved = [np.nameOf];
      return np.resolved;
    }
    if (np.pronoun) {
      // "hug each other": settled per doer in emitClause, nothing to find here (D72)
      if ((L.pronouns[np.pronoun] || {}).reciprocal) { np.reciprocal = true; np.resolved = []; return np.resolved; }
      var found = this.findPronoun(np.pronoun, np);
      if (found === "me") found = [this.spawnMe()];
      // "Everyone dances." on an empty stage: three children come on to do it (D72)
      if (found === "spawnAll") found = this.spawnChildren();
      if (!found) {
        if (!this.partial) this.notes.push("I don't know who '" + np.pronoun + "' is yet.");
        np.resolved = [];
        return np.resolved;
      }
      // "both of them", "two of them": only that many (D72)
      if (typeof np.amount === "number" && np.amount > 0 && found.length > np.count) found = found.slice(0, np.count);
      found.forEach(function (e) { if (e === "me") e = self.spawnMe(); self.touch(e); ids.push(e.id); });
      np.resolved = ids;
      return ids;
    }
    var def = L.nouns[np.kind];
    // a body part on its own ("the tail wags") means its owner
    if (def && def.family === "part") {
      var owner = this.known().filter(function (e) { return creatureLike(e); })[0];
      np.resolved = owner ? [owner.id] : [];
      if (owner) this.touch(owner);
      return np.resolved;
    }
    // "the dog that is red", "the boy who fell", "the one holding the kite" (D78)
    if (np.byClause && np.det !== "indef") return this.resolveByClause(np);
    // group words, "the other one", "the red one", "the biggest dog", "the first one" (D72)
    if (np.anyKind || np.group || np.other || np.pick !== undefined || hasSuper(np)) return this.resolveSelection(np);
    if (np.amount === "none") {
      this.allOfKind(np.kind).forEach(function (e) { self.spawns.push({ type: "remove", id: e.id, how: "gone" }); });
      np.resolved = [];
      return np.resolved;
    }
    // "all the dogs", "the dogs": every one there is
    if (np.amount === "all" || (np.plural && np.det === "def")) {
      var every = this.allOfKind(np.kind);
      if (every.length) {
        if (hasSpec(np)) every.forEach(function (e) { self.spawns.push(self.setCommand(e.id, np)); });
        every.forEach(function (e) { self.touch(e); ids.push(e.id); });
        np.resolved = ids;
        return ids;
      }
      if (np.amount === "all") np.count = Math.max(np.count, 3);
    }
    var n = np.plural ? np.count : 1;
    var group = n > 1 ? "g" + np.index : undefined;
    // the same noun phrase while the sentence is still being typed
    var provisionalIds = [];
    for (var k = 0; k < n; k++) {
      var pid = this.ctx.provisional && this.ctx.provisional[np.index + ":" + k];
      var pe = pid ? this.entityById(pid) : null;
      if (pe && pe.kind === np.kind) provisionalIds.push(pid);
    }
    if (provisionalIds.length === n) {
      for (var k2 = 0; k2 < n; k2++) {
        this.spawns.push(this.spawnCommand(provisionalIds[k2], np, group));
        this.provisional[np.index + ":" + k2] = provisionalIds[k2];
        this.touch(this.entityById(provisionalIds[k2]));
        ids.push(provisionalIds[k2]);
      }
      np.resolved = ids;
      this.spawnCarried(np, ids);
      return ids;
    }
    // "the dog with the bone": the one holding it, when one does (D78)
    if (np.det !== "indef" && n === 1 && np.carries) {
      var holder = this.holderFor(np, this.allOfKind(np.kind));
      if (holder) { this.touch(holder); np.resolved = [holder.id]; return np.resolved; }
    }
    if (np.det !== "indef" && n === 1) {
      var existing = this.findKind(np);
      if (existing) {
        if (hasSpec(np)) this.spawns.push(this.setCommand(existing.id, np));
        this.touch(existing);
        np.resolved = [existing.id];
        this.spawnCarried(np, np.resolved);
        return np.resolved;
      }
    }
    if (!def) { np.resolved = []; return np.resolved; }
    for (var j = 0; j < n; j++) {
      var id = this.ctx.nextId ? this.ctx.nextId(np.kind) : np.kind + "_" + np.index + "_" + j;
      this.provisional[np.index + ":" + j] = id;
      this.spawns.push(this.spawnCommand(id, np, group));
      this.local.unshift({ id: id, kind: np.kind, gender: def.gender, person: !!def.person, monster: !!def.monster,
                           animal: !!def.animal, scale: np.scale, group: group, colourWords: colourWordsOf(np) });
      ids.push(id);
    }
    np.resolved = ids;
    this.spawnCarried(np, ids);
    return ids;
  };

  function colourWordsOf(np) {
    var out = {};
    Object.keys(np.parts).forEach(function (p) { if (np.parts[p].colour) out[p] = np.parts[p].colour; });
    return out;
  }

  // ---------- picking what is already there (D72) ----------

  function hasSuper(np) { return np.adjs.some(function (a) { return a.type === "super"; }); }
  // how big a thing stands on the stage, for biggest and smallest
  function sizeOf(e) {
    var def = L.nouns[e.kind] || {};
    return (e.scale || 1) * (def.heightMul || def.size || 1);
  }
  function orderOf(e) { return e.order === undefined ? Infinity : e.order; }

  // the things on the stage a selecting phrase can mean, most recent first
  Parser.prototype.candidatesFor = function (np) {
    var spec = np.group ? L.groups[np.group] : null;
    var out = this.known().filter(function (e) {
      var def = L.nouns[e.kind] || {};
      if (np.kind && e.kind !== np.kind) return false;
      if (spec && !spec.test(def, e.kind)) return false;
      return true;
    });
    if (np.other) {
      var skip = this.excluded();
      out = out.filter(function (e) { return skip.indexOf(e.id) < 0; });
    }
    // describing words narrow it down: "the red one", "the big animals", "the one with the hat"
    var colour = np.adjs.filter(function (a) { return a.type === "colour"; })[0];
    if (colour) {
      out = out.filter(function (e) {
        var bp = bodyPartOf(L.nouns[e.kind]);
        return e.colourWords && e.colourWords[bp] === colour.value;
      });
    }
    var size = np.adjs.filter(function (a) { return a.type === "size"; })[0];
    if (size) {
      var big = size.value > 1;
      var fit = out.filter(function (e) { return big ? e.scale > SCALE_UP_MIN : e.scale < SCALE_DOWN_MAX; });
      if (fit.length || np.anyKind) out = fit;
    }
    Object.keys(np.parts).forEach(function (part) {
      if (!np.parts[part].present) return;
      var wearing = out.filter(function (e) { return e.has && e.has.indexOf(part) >= 0; });
      if (wearing.length || np.anyKind) out = wearing;
    });
    if (np.byClause) out = this.clauseFilter(np, out);
    return out;
  };

  // ---------- picking by a describing clause (D78) ----------

  // the ones holding every thing named: "the dog with the bone", "the girl holding the kite"
  Parser.prototype.holderFor = function (np, list) {
    var wanted = np.carries || [];
    return list.filter(function (e) {
      return wanted.every(function (inner) { return !inner.kind || e.holds === inner.kind; });
    })[0] || null;
  };

  // who did what, this sentence and the ones before, most recent last (last 20)
  Parser.prototype.allDeeds = function () {
    return (this.ctx.deeds || []).concat(this.deeds);
  };

  Parser.prototype.clauseFilter = function (np, list) {
    var self = this;
    var deeds = this.allDeeds();
    var adjs = np.clauseAdjs || [];
    var size = adjs.filter(function (a) { return a.type === "size"; })[0];
    var feel = adjs.filter(function (a) { return a.type === "feeling"; })[0];
    var coloured = Object.keys(np.parts).filter(function (part) { return np.parts[part].colour; });
    var out = list.filter(function (e) {
      if (size && !(size.value > 1 ? e.scale > SCALE_UP_MIN : e.scale < SCALE_DOWN_MAX)) return false;
      if (feel && e.face !== feel.value) return false;
      if (coloured.length && !coloured.every(function (part) { return !!e.colourWords && e.colourWords[part] === np.parts[part].colour; })) return false;
      if (np.carries && !self.holderFor(np, [e])) return false;
      if (np.deed && !deeds.some(function (d) {
        return d.id === e.id && d.verb === np.deed.verb && (!np.deed.targetKind || d.targetKind === np.deed.targetKind);
      })) return false;
      if (np.doneTo && !deeds.some(function (d) {
        return d.target === e.id && d.verb === np.doneTo.verb && (!np.doneTo.byKind || d.kind === np.doneTo.byKind) &&
               (!np.doneTo.byId || d.id === np.doneTo.byId);
      })) return false;
      if (np.heldBy && !(e.heldBy && (!np.heldBy.kind || e.heldByKind === np.heldBy.kind) && (!np.heldBy.id || e.heldBy === np.heldBy.id))) return false;
      return true;
    });
    // "the girl's ball", "her ball": hers if she has one, else any (D82)
    if (np.owner || np.ownerWord) {
      var owners = this.ownerIds(np);
      var mine = out.filter(function (e) { return owners.indexOf(e.heldBy) >= 0 || owners.indexOf(e.ownedBy) >= 0; });
      if (mine.length) out = mine;
    }
    return out;
  };

  // a clause that fits nobody: a fitting one comes ("The dog that is red jumps." brings
  // a red dog), but a deed nobody did asks which one
  Parser.prototype.resolveByClause = function (np) {
    var asked = np.deed || np.doneTo || np.heldBy;
    if (asked && !this.candidatesFor(np).length) {
      var there = np.kind ? this.allOfKind(np.kind).length > 0 : this.known().length > 0;
      if (there || np.anyKind) {
        if (!this.partial) this.notes.push(np.kind ? "Which " + np.kind + "? No " + np.kind + " did that yet." : "Which one? Say what it is.");
        np.resolved = [];
        return np.resolved;
      }
    }
    return this.resolveSelection(np);
  };

  // ---------- owning and comparing (D82) ----------

  var OWNER_WORDS = { his: "he", her: "she", their: "they", its: "it" };

  // "the girl's ball": the phrase becomes the ball, with the girl as its owner
  Parser.prototype.becomeOwned = function (np, owned) {
    var owner = {};
    Object.keys(np).forEach(function (key) { owner[key] = np[key]; });
    np.owner = owner;
    np.kind = owned.kind;
    np.adjs = owned.adjs || [];
    np.parts = {};
    np.plural = false; np.count = 1;
    np.det = "def";
    np.byClause = true;
  };

  // the ids of the owner a possessive names: the girl in "the girl's ball", she in "her ball"
  Parser.prototype.ownerIds = function (np) {
    if (np.owner) {
      var found = this.candidatesFor(np.owner);
      return found.length ? [found[0].id] : [];
    }
    var word = OWNER_WORDS[np.ownerWord];
    var list = word ? this.findPronoun(word) : null;
    if (!list || typeof list === "string") return [];
    return list.map(function (e) { return e.id; });
  };

  // "the girl whose hat is red", "the boy whose kite is blue"
  Parser.prototype.whoseBody = function (np) {
    var owned = this.parseNP("part");
    if (!owned || !isBeTok(this.at())) return false;
    this.p++;
    var vp = { adjs: [] };
    this.collectAdjectives(vp);
    if (!vp.adjs.length || !clauseEnds(this.at())) return false;
    owned.adjs = (owned.adjs || []).concat(vp.adjs);
    if (owned.head) { this.attachPart(np, owned); return true; }
    if (owned.carried && !creatureKind(owned.kind)) { np.carries = np.carries || []; np.carries.push(owned); return true; }
    return false;
  };

  // "is bigger than the cat", "is as big as the cat": a size from the other one's size
  Parser.prototype.applyThan = function (id, vp, items) {
    var size = vp.adjs.filter(function (a) { return a.type === "size"; })[0];
    if (!size) return;
    if (!vp.thanIds) vp.thanIds = this.resolveNP(vp.than) || [];
    var other = this.entityById(vp.thanIds[0]);
    if (!other || other.id === id) return;
    var me = this.entityById(id) || {};
    var mine = L.nouns[me.kind] || {}, theirs = L.nouns[other.kind] || {};
    var theirSize = (other.scale || other.size || 1) * (theirs.heightMul || theirs.size || 1);
    var factor = vp.compare === "same" ? 1 : size.value > 1 ? THAN_STEP : 1 / THAN_STEP;
    var scale = theirSize * factor / (mine.heightMul || mine.size || 1);
    // already so ("The dog is bigger than the cat." with a big dog): it stays as it is
    var now = me.scale || me.size || 1;
    if (vp.compare === "than" && (size.value > 1 ? now >= scale : now <= scale)) scale = now;
    scale = Math.max(0.25, Math.min(3, Math.round(scale * 100) / 100));
    var set = items.filter(function (it) { return it.type === "set" && it.id === id; }).pop();
    if (set) set.scale = scale;
  };
  var THAN_STEP = 1.3;

  // remember who did what, for "the dog that barked" in a later sentence
  Parser.prototype.noteDeeds = function (ids, targetId, verb) {
    var self = this;
    var target = targetId ? this.entityById(targetId) : null;
    ids.forEach(function (id) {
      var e = self.entityById(id) || {};
      self.deeds.push({ id: id, kind: e.kind || null, verb: verb, target: targetId || null, targetKind: target ? target.kind : null });
    });
  };

  // the biggest, the smallest, the first, the last of a list, or null when the phrase does not pick one
  Parser.prototype.pickFrom = function (list, np) {
    var sup = np.adjs.filter(function (a) { return a.type === "super"; })[0];
    if (sup && list.length) {
      var sorted = list.slice().sort(function (left, right) { return sizeOf(left) - sizeOf(right); });
      return sup.value === "max" ? sorted[sorted.length - 1] : sorted[0];
    }
    if (np.pick !== undefined && list.length) {
      var byOrder = list.slice().sort(function (left, right) { return orderOf(left) - orderOf(right); });
      if (np.pick === -1) return byOrder[byOrder.length - 1];
      return byOrder[np.pick - 1] || null;
    }
    return null;
  };

  Parser.prototype.resolveSelection = function (np) {
    var self = this;
    var ids = [];
    var cands = this.candidatesFor(np);
    // "No animals.": they go
    if (np.amount === "none") {
      cands.forEach(function (e) { self.spawns.push({ type: "remove", id: e.id, how: "gone" }); });
      np.resolved = [];
      return np.resolved;
    }
    var picked = this.pickFrom(cands, np);
    if (picked) {
      this.touch(picked);
      np.resolved = [picked.id];
      return np.resolved;
    }
    var wantAll = np.amount === "all" || (np.plural && np.det !== "indef");
    if (cands.length && np.det !== "indef" && (np.pick === undefined || np.anyKind)) {
      var chosen = wantAll ? cands : cands.slice(0, np.count);
      chosen.forEach(function (e) { self.touch(e); ids.push(e.id); });
      np.resolved = ids;
      return ids;
    }
    // "another one": one more of whatever came last
    var latest = this.known()[0];
    if (np.anyKind && !(np.det === "indef" && latest)) {
      if (!this.partial) this.notes.push("Which one? Say what it is.");
      np.resolved = [];
      return np.resolved;
    }
    // nothing fits: a few come on, as "all the dogs" does on an empty stage
    var kinds = np.group ? L.groupKinds(np.group) : (np.kind ? [np.kind] : (np.anyKind ? [latest.kind] : []));
    if (!kinds.length) { np.resolved = []; return np.resolved; }
    var count = np.plural ? Math.max(np.count, wantAll ? 3 : 1) : 1;
    var group = count > 1 ? "g" + np.index : undefined;
    var sup = np.adjs.filter(function (a) { return a.type === "super"; })[0];
    var savedKind = np.kind, savedScale = np.scale;
    if (sup) np.scale *= sup.value === "max" ? 1.5 : 0.6;
    for (var j = 0; j < count; j++) {
      var kind = kinds[j % kinds.length];
      var def = L.nouns[kind];
      var pid = this.ctx.provisional && this.ctx.provisional[np.index + ":" + j];
      var pe = pid ? this.entityById(pid) : null;
      var id = pe && pe.kind === kind ? pid : (this.ctx.nextId ? this.ctx.nextId(kind) : kind + "_" + np.index + "_" + j);
      this.provisional[np.index + ":" + j] = id;
      np.kind = kind;
      this.spawns.push(this.spawnCommand(id, np, group));
      if (!pe) {
        this.local.unshift({ id: id, kind: kind, gender: def.gender, person: !!def.person, monster: !!def.monster,
                             animal: !!def.animal, scale: np.scale, group: group, colourWords: colourWordsOf(np) });
      } else this.touch(pe);
      ids.push(id);
    }
    np.kind = savedKind; np.scale = savedScale;
    np.resolved = ids;
    this.spawnCarried(np, ids);
    return ids;
  };

  // "Everyone dances." with nobody there: three children come on
  Parser.prototype.spawnChildren = function () {
    var kinds = L.groupKinds("children").slice(0, 3);
    if (!kinds.length) kinds = ["boy", "girl", "kid"].filter(function (kind) { return !!L.nouns[kind]; });
    if (!kinds.length) return null;
    var self = this;
    var group = "g" + (this.npCount++);
    return kinds.map(function (kind) {
      var def = L.nouns[kind];
      var id = self.ctx.nextId ? self.ctx.nextId(kind) : kind + "_all";
      self.spawns.push({ type: "spawn", id: id, kind: kind, parts: {}, scale: 1, group: group });
      var fake = { id: id, kind: kind, gender: def.gender, person: !!def.person, animal: !!def.animal, monster: !!def.monster, scale: 1, group: group };
      self.local.unshift(fake);
      return fake;
    });
  };

  // "a girl with a kite": the kite appears in her hand
  Parser.prototype.spawnCarried = function (np, ids) {
    var self = this;
    if (!np.carries || !ids.length) return;
    np.carries.forEach(function (inner) {
      inner.det = "indef";
      inner.states = inner.states || {};
      var cids = self.resolveNP(inner);
      if (cids.length) self.spawns.push({ type: "hold", id: ids[0], target: cids[0] });
    });
  };

  Parser.prototype.spawnCommand = function (id, np, group) {
    var cmd = { type: "spawn", id: id, kind: np.kind, parts: np.parts, scale: np.scale,
                face: np.face || undefined, group: group };
    if (np.pattern) cmd.pattern = np.pattern;
    if (Object.keys(np.states).length) cmd.states = np.states;
    return cmd;
  };

  Parser.prototype.setCommand = function (id, np) {
    var cmd = { type: "set", id: id, parts: np.parts, scale: np.scale !== 1 ? np.scale : undefined, face: np.face || undefined };
    if (np.pattern) cmd.pattern = np.pattern;
    if (Object.keys(np.states).length) cmd.states = np.states;
    return cmd;
  };

  Parser.prototype.collectAdverbs = function (vp) {
    var t;
    while ((t = this.at()) && has(t, "adverb") && !isDegree(t)) { vp.advs.push(t.word); this.p++; }
  };

  // is the next word a feeling, size, colour or state word (after any "very" or "light")?
  Parser.prototype.changeAhead = function () {
    var i = this.p, t;
    while ((t = this.at(i)) && (has(t, "shade") || (has(t, "adverb") && isDegree(t)))) i++;
    return !!(t && (has(t, "feeling") || has(t, "size") || has(t, "colour") || has(t, "state")) &&
              !(this.at(i + 1) && (has(this.at(i + 1), "noun") || has(this.at(i + 1), "part"))));
  };

  Parser.prototype.collectAdjectives = function (vp) {
    var t, pendingShade = null, degree = false;
    while ((t = this.at()) && isAdjective(t)) {
      if (has(t, "shade")) { pendingShade = t.word; this.p++; continue; }
      if (has(t, "adverb") && isDegree(t)) { degree = true; this.p++; continue; }
      this.pushAdjective(vp.adjs, t, pendingShade, degree);
      pendingShade = null; degree = false;
      this.p++;
    }
    if (pendingShade) vp.adjs.push({ type: "shade", value: pendingShade });
  };

  Parser.prototype.parseVP = function () {
    var t = this.at();
    var negated = false;
    // "the dog suddenly runs", "the cat first jumps": a time word before the verb (D76)
    var before = [], startP = this.p;
    while (t && has(t, "adverb") && !has(t, "conj") && !has(t, "verb") && !isDegree(t) && L.adverbs[t.word] && !L.adverbs[t.word].dir) {
      before.push(t.word); this.p++; t = this.at();
    }
    if (before.length && !(t && (has(t, "verb") || has(t, "neg")))) { this.p = startP; return null; }
    // does not / doesn't / never + verb
    while (t && (has(t, "neg") || ((t.word === "do" || t.word === "does" || t.word === "did") && has(this.at(this.p + 1), "neg")))) {
      if (has(t, "neg")) negated = true;
      this.p++;
      t = this.at();
    }
    if (!t || !has(t, "verb")) return null;
    // "keeps jumping", "keep on running": again and again until stopped; "stops jumping": stop it (D76)
    var lead = String(t.raw || "").toLowerCase();
    var keeps = /^(keep|keeps|kept|keeping)$/.test(lead), stops = t.word === "stop";
    if (keeps || stops) {
      var skip = this.at(this.p + 1) && this.at(this.p + 1).word === "on" && keeps ? 2 : 1;
      var ing = this.at(this.p + skip);
      if (ing && has(ing, "verb") && ing.form === "ing") {
        var backK = this.p;
        this.p += skip;
        var inner = this.parseVP();
        if (inner) {
          if (keeps) inner.keep = true; else inner.negated = true;
          inner.advs = before.concat(inner.advs);
          return inner;
        }
        this.p = backK;
      }
    }
    var verbWord = L.verbs[t.word] ? t.word : (t.verbWord || t.word);
    var vp = { verb: verbWord, def: L.verbs[verbWord] || {}, form: t.form, object: null, pps: [], advs: [], adjs: [],
               start: this.p, negated: negated, text: null, morph: null,
               style: SPEECH_STYLE[t.via] || SPEECH_STYLE[verbWord] || null };
    this.p++;
    vp.advs = before;
    if (TALK_VERBS[verbWord]) {
      // D75: "wonders where the cat is", "asks where the ball is": the
      // question word starts the words said, it is not a manner word
      var adv;
      while ((adv = this.at()) && has(adv, "adverb") && !isDegree(adv) && !QUESTION_WORDS[lower(adv)]) { vp.advs.push(adv.word); this.p++; }
    } else this.collectAdverbs(vp);
    if (vp.def.kind !== "be" && CHANGE_WORDS.test(t.raw || "") && this.changeAhead()) {
      vp.verb = "is"; vp.def = L.verbs.is || {}; vp.change = true;
    }
    if (vp.def.kind === "be" && this.at() && has(this.at(), "verb") && this.at().form === "ing" && vp.verb !== "has") {
      // "is dancing", "was running": the doing word is the verb
      return this.parseVP();
    }
    if (vp.def.kind === "be") {
      // "is happy", "gets very big", "is a dog" (a new thing or a change)
      // "is as big as the cat", "is bigger than the cat" (D82)
      var asAs = this.at() && this.at().word === "as" && this.at(this.p + 2) && this.at(this.p + 2).word === "as";
      if (asAs) this.p++;
      this.collectAdjectives(vp);
      if (asAs && this.at() && this.at().word === "as") {
        this.p++;
        vp.than = this.plainNP(); vp.compare = "same";
      } else if (has(this.at(), "than")) {
        this.p++;
        vp.than = this.plainNP(); vp.compare = "than";
      }
      // "is wearing a blue shirt and green shorts", "is in a red dress"
      if (vp.verb !== "has" && this.at() && L.partPrepositions[this.at().word] && this.at().word !== "with") {
        var saveW = this.p;
        var holder = { parts: {}, hasPartPhrase: false };
        this.p++;
        var g = this.parseNP("part");
        if (g && g.head) {
          this.attachPart(holder, g);
          while (this.at() && this.at().word === "and" && has(this.at(), "conj")) {
            var saveA = this.p; this.p++;
            var g2 = this.parseNP("part");
            if (g2 && g2.head) this.attachPart(holder, g2); else { this.p = saveA; break; }
          }
          vp.parts = holder.parts;
          return this.finishVP(vp);
        }
        this.p = saveW;
      }
      if (vp.verb !== "has" && has(this.at(), "det") && L.determiners[this.at().word] === "indef" && startsNP(this.at(this.p + 1))) {
        var save0 = this.p;
        var what = this.parseNP("outer");
        if (what && what.kind) { vp.morph = what; return this.finishVP(vp); }
        this.p = save0;
      }
    }
    if (MORPH_VERBS[vp.verb]) {
      var m = this.parseNP("outer");
      if (m && m.kind) vp.morph = m;
      return this.finishVP(vp);
    }
    // D75: thoughts, questions, orders and answers
    if (THINK_VERBS[vp.verb] && this.thought(vp)) return this.finishVP(vp);
    if (LISTENER_VERBS[vp.verb]) {
      var told = this.listenerTalk(vp);
      if (told === "order") return vp;
      if (told) return this.finishVP(vp);
    }
    // what is said: a quote, or the rest of the sentence after a talking verb
    if (TALK_VERBS[vp.verb] || vp.style === "growl") {
      var q = this.at();
      // a comma may come before the quote: The girl says, "Hello."
      if (isComma(q) && has(this.at(this.p + 1), "quote")) { this.p++; q = this.at(); }
      if (q && has(q, "quote")) { vp.text = q.quote; this.p++; }
      else if (q && !has(q, "prep") && !has(q, "conj") && !has(q, "punct") &&
               (PLAIN_SPEECH[vp.verb] || (vp.verb === "sing" && /^(a|the)$/i.test(q.raw) && /^songs?$/i.test((this.at(this.p + 1) || {}).raw || "")) ||
                (!startsNP(q) && !has(q, "adverb") && !has(q, "verb")))) {
        var words = [];
        while ((q = this.at()) && !has(q, "punct") && !(has(q, "conj") && q.word !== "and")) {
          // "says hello to the girl": the words stop where the listener starts
          if (has(q, "prep") && (q.word === "to" || q.word === "at") && startsNP(this.at(this.p + 1))) break;
          words.push(q.raw); q.spoken = true; q.corrected = null; q.unknown = false; this.p++;
        }
        vp.text = words.join(" ");
        // "sings a song": the song is the singing, not the words
        if (vp.verb === "sing" && /^(a |the )?songs?$/i.test(vp.text)) vp.text = null;
      }
    }
    if (!vp.object && startsNP(this.at())) {
      var saveO = this.p;
      var o = this.parseNP("outer");
      // "Before the sun sets the boy goes home": a thing followed by its own verb starts the next clause (D76)
      if (o && this.leadClause && !vp.def.needsObject && this.at() && (has(this.at(), "verb") || has(this.at(), "neg")) &&
          this.at().form !== "ing") { this.p = saveO; o = null; }
      if (o) { vp.object = o; vp.objects = this.moreNPs(); }
    }
    this.splitVerb(vp);
    // "paints the fence red", "makes the dog big"
    this.collectAdjectives(vp);
    return this.finishVP(vp);
  };

  // D75: "thinks about ice cream", "dreams of a pony", "wonders where the
  // dog is": the thing is pictured in a thought cloud and never spawned; a
  // question wondered is written in the cloud. True when it read one.
  Parser.prototype.thought = function (vp) {
    var t = this.at();
    if (!t) return false;
    if (ABOUT_WORDS[lower(t)] && startsNP(this.at(this.p + 1))) {
      var save = this.p;
      this.p++;
      var thing = this.parseNP("outer");
      if (thing && thing.kind) { spokenWord(t); vp.aboutNP = thing; return true; }
      this.p = save;
      return false;
    }
    if (vp.verb === "wonder" && QUESTION_WORDS[lower(t)]) {
      var q = this.question();
      vp.text = q.text; vp.question = q.kind; vp.aboutKind = q.about;
      return true;
    }
    return false;
  };

  // The words of a question, from a question word to the end of the clause:
  // { text: "Where is the bone?", kind: "where", about: "bone" }.
  Parser.prototype.question = function () {
    var raws = [], words = [], q;
    var kind = QUESTION_WORDS[lower(this.at())] || "what";
    while ((q = this.at()) && !has(q, "punct") && !has(q, "quote") && !(TALK_STOP[lower(q)] && raws.length)) {
      raws.push(q.raw); words.push(q.word); spokenWord(q); this.p++;
    }
    var about = null;
    for (var i = 1; i < words.length && !about; i++) {
      var w = String(words[i] || "");
      if (L.nouns[w]) about = w;
    }
    return { text: questionText(raws), kind: kind, about: about };
  };

  // "asks the dog where the bone is", "asks the girl to dance", "tells the
  // dog to sit", "tells the boy, "Hello."", "answers the boy": the one spoken
  // to is the target. "order" when the listener is given a deed of its own
  // (vp.order, played after the words as the listener's own clause), true
  // when the words were read here, false to read them the usual way.
  Parser.prototype.listenerTalk = function (vp) {
    var save = this.p, listener = null;
    if (startsNP(this.at()) && !QUESTION_WORDS[lower(this.at())]) {
      // "asks the boy who is there": the question, not a describing clause (D78)
      listener = this.plainNP();
      if (listener && !listener.kind && !listener.pronoun && !listener.nameOf) listener = null;
      if (!listener) this.p = save;
    }
    var next = this.at();
    var notTo = next && has(next, "neg") && lower(this.at(this.p + 1)) === "to";
    if (listener && vp.verb !== "answer" && (lower(next) === "to" || notTo) && has(this.at(this.p + (notTo ? 2 : 1)), "verb")) {
      this.p += notTo ? 2 : 1;
      var from = this.p;
      var deed = this.parseVP();
      if (deed) {
        if (notTo) deed.negated = true;
        var said = this.T.slice(from, deed.end).map(function (tok) { return tok.raw; }).join(" ").replace(/[.!?,]+$/, "");
        vp.object = listener;
        vp.order = { np: listener, vp: deed };
        vp.text = vp.verb === "ask" ? "Will you " + (notTo ? "not " : "") + said + "?" : capitalFirst((notTo ? "do not " : "") + said) + "!";
        vp.end = this.p;
        return "order";
      }
      this.p = save;
      return false;
    }
    if (next && QUESTION_WORDS[lower(next)] && vp.verb !== "answer") {
      var q = this.question();
      vp.object = listener;
      vp.text = q.text; vp.question = q.kind; vp.aboutKind = q.about;
      return true;
    }
    if (listener) {
      // a quote, or nothing more, after someone: "tells the boy, "Hello."", "answers the girl"
      var ending = !next || has(next, "punct") || has(next, "conj") || has(next, "prep") || has(next, "adverb") ||
                   has(next, "quote") || (isComma(next) && has(this.at(this.p + 1), "quote"));
      var someone = listener.pronoun || listener.nameOf || creatureKind(listener.kind);
      if (someone || ending) { vp.object = listener; return false; }
      this.p = save;
    }
    return false;
  };

  // "the apple and orange", "the girl and the boy": more things joined to a
  // noun phrase with "and". A thing followed by a verb starts a new clause
  // instead ("... the apple and the dog runs"), so it is left alone.
  Parser.prototype.moreNPs = function (inSubject) {
    var more = [];
    for (;;) {
      var joiner = this.at();
      if (!joiner || !startsNP(this.at(this.p + 1))) break;
      var byComma = isComma(joiner);
      if (!byComma && !(joiner.word === "and" && has(joiner, "conj"))) break;
      var save = this.p;
      this.p++;
      var np = this.parseNP("outer");
      if (!np) { this.p = save; break; }
      var next = this.at();
      // a comma only joins a list that goes on: "the boy, the girl and the dog"
      if (byComma && !(next && (isComma(next) || (next.word === "and" && has(next, "conj"))) && startsNP(this.at(this.p + 1)))) { this.p = save; break; }
      // a thing followed by its own verb is a new clause, not one more thing
      if (!inSubject && (has(next, "verb") || has(next, "neg"))) { this.p = save; break; }
      more.push(np);
    }
    return more;
  };

  // D81: "puts it down", "picks the ball up": the little word after the thing
  // makes the verb the two-word verb. Only a word that is not the start of a
  // place ("puts the cat on the box" keeps on as a place).
  Parser.prototype.splitVerb = function (vp) {
    var first = this.T[vp.start], next = this.at();
    if (!vp.object || !first || !next) return;
    var table = SPLIT_VERBS[lower(first)];
    var verb = table && table[lower(next)];
    if (!verb || !L.verbs[verb]) return;
    if (startsNP(this.at(this.p + 1))) return;
    vp.verb = verb;
    vp.def = L.verbs[verb];
    first.corrected = null; first.unknown = false;
    next.unknown = false;
    this.p++;
  };

  Parser.prototype.finishVP = function (vp) {
    var t;
    // "runs faster than the dog": a race (D82)
    if (!vp.than && vp.def && vp.def.kind !== "be" && has(this.at(), "than")) {
      var saveT = this.p;
      this.p++;
      var rival = this.plainNP();
      if (rival) { vp.than = rival; vp.compare = "speed"; } else this.p = saveT;
    }
    // "runs as fast as the dog": side by side, at one speed
    if (!vp.than && vp.def && vp.def.kind !== "be" && this.at() && this.at().word === "as" &&
        has(this.at(this.p + 1), "adverb") && this.at(this.p + 2) && this.at(this.p + 2).word === "as") {
      var saveS = this.p;
      var how = this.at(this.p + 1).word;
      this.p += 3;
      var even = this.plainNP();
      if (even) { vp.than = even; vp.compare = "samespeed"; if (vp.advs.indexOf(how) < 0) vp.advs.push(how); } else this.p = saveS;
    }
    while ((t = this.at()) && (has(t, "prep") || (has(t, "adverb") && L.adverbs[t.word] && L.adverbs[t.word].dir))) {
      var save = this.p;
      this.p++;
      if (!has(t, "prep")) { vp.advs.push(t.word); continue; }
      var o2 = this.parseNP("outer");
      // "the cat runs after the dog barks": a thing and its own verb after "after" or "before" is a clause (D76)
      if (o2 && has(t, "conj") && (has(this.at(), "verb") || has(this.at(), "neg"))) { this.p = save; break; }
      if (o2) vp.pps.push({ prep: t.word, np: o2, more: this.moreNPs() });
      else {
        // a bare direction: "goes up", "falls down", "runs away"
        if (L.adverbs[t.word] && L.adverbs[t.word].dir) { vp.advs.push(t.word); continue; }
        this.p = save; break;
      }
    }
    this.collectAdverbs(vp);
    // a quote after everything: The boy says to the dog "Hello". A comma
    // may come first: The girl says to the boy, "That was not nice."
    var talks = TALK_VERBS[vp.verb] || vp.style === "growl";
    if (talks && vp.text === null && isComma(this.at()) && has(this.at(this.p + 1), "quote")) this.p++;
    if (talks && vp.text === null && has(this.at(), "quote")) { vp.text = this.at().quote; this.p++; }
    if (LISTENER_VERBS[vp.verb] && vp.text !== null && !vp.question) {
      vp.question = questionKind(vp.text);
      if (vp.question) vp.aboutKind = namedKind(vp.text.split(/\s+/));
    }
    vp.end = this.p;
    return vp;
  };

  // "barked", "ran", "was": told as past ("gets dark" is read as one word, still the present) (D79)
  function pastTense(tok) {
    if (!tok || tok.form !== "past") return false;
    var first = String(tok.raw || "").toLowerCase().split(" ")[0];
    return first === "was" || first === "were" || !/s$/.test(first);
  }

  Parser.prototype.parseSubjects = function () {
    var subjects = [];
    var subj = this.parseNP("outer");
    if (!subj) return subjects;
    subjects.push(subj);
    // "the boy and the dog ...", "the boy, the girl and the dog ...": a group subject
    return subjects.concat(this.moreNPs(true));
  };

  // subject? verb-phrase (joiner subject? verb-phrase)*
  Parser.prototype.parseClauses = function (subjects) {
    var clauses = [];
    var join = null;
    var self = this;
    // ", finally", ", next", "a moment later", ", meanwhile,": time and order words between clauses (D76)
    function timeJoin() {
      var at = self.p, wait = 0, parallel = false, sudden = false, any = false, tok;
      if (isComma(self.at(at))) at++;
      while ((tok = self.at(at)) && has(tok, "adverb") && !has(tok, "conj") && L.adverbs[tok.word] &&
             (L.adverbs[tok.word].order || L.adverbs[tok.word].wait || L.adverbs[tok.word].parallel || L.adverbs[tok.word].cut)) {
        var info = L.adverbs[tok.word];
        if (info.wait) wait += info.wait;
        if (info.parallel) parallel = true;
        if (info.cut) sudden = true;
        any = true; at++;
      }
      if (!any) return null;
      if (isComma(self.at(at))) at++;
      return { at: at, wait: wait, sudden: sudden, join: parallel ? "parallel" : "then" };
    }
    var wait = 0, cutIn = false, gapped = null;
    for (;;) {
      var verbTok = gapped ? this.at(gapped.start) : this.at();
      var vp = gapped || this.parseVP();
      gapped = null;
      if (!vp) break;
      // D79: "When the dog barked, the cat jumped." tells what happened; the present waits for it
      clauses.push({ subjects: subjects, vp: vp, join: join, word: join ? this.joinWord : null, wait: wait, cutIn: cutIn,
                     past: pastTense(verbTok), from: verbTok ? this.T.indexOf(verbTok) : -1, to: this.p });
      wait = 0; cutIn = false;
      this.joinWord = null;
      if (isComma(this.at()) && has(this.at(this.p + 1), "conj")) this.p++;
      var t = this.at();
      var timed = timeJoin();
      if (timed) {
        var saveT = this.p;
        this.p = timed.at;
        var moreT = startsNP(this.at()) ? this.parseSubjects() : [];
        if (has(this.at(), "verb") || has(this.at(), "neg")) {
          if (moreT.length) subjects = moreT;
          join = timed.join; wait = timed.wait; cutIn = timed.sudden; this.joinWord = null;
          continue;
        }
        this.p = saveT;
      }
      // "Before the sun sets the boy goes home": no comma, the next thing and its verb carry on
      if (this.leadClause && clauses.length === 1 && t && startsNP(t)) {
        this.leadClause = false;
        var saveL = this.p;
        var moreL = this.parseSubjects();
        if (moreL.length && (has(this.at(), "verb") || has(this.at(), "neg"))) { subjects = moreL; join = "then"; this.joinWord = ","; continue; }
        this.p = saveL;
      }
      this.leadClause = false;
      // "When the dog barks, the cat jumps.": a comma and a new subject carry on
      if (t && isComma(t) && startsNP(this.at(this.p + 1))) {
        var saveC = this.p;
        this.p++;
        var moreC = this.parseSubjects();
        if (moreC.length && (has(this.at(), "verb") || has(this.at(), "neg"))) { subjects = moreC; join = "then"; this.joinWord = ","; continue; }
        this.p = saveC;
      }
      if (!t || !has(t, "conj")) break;
      var save = this.p;
      join = JOIN[t.word] || "then";
      this.joinWord = t.word;
      this.p++;
      // "and then the girl kicks it", "and, then": the second joiner says the same
      if (isComma(this.at()) && has(this.at(this.p + 1), "conj")) this.p++;
      if (this.at() && has(this.at(), "conj") && (this.at().word === "then" || this.at().word === "and")) { join = "then"; this.p++; }
      // "and a moment later the cat ...", "and meanwhile the cat ..."
      var timed2 = timeJoin();
      if (timed2) { this.p = timed2.at; wait = timed2.wait; cutIn = timed2.sudden; if (timed2.join === "parallel") join = "parallel"; }
      if (startsNP(this.at())) {
        var save2 = this.p;
        var more = this.parseSubjects();
        if (more.length && (has(this.at(), "verb") || has(this.at(), "neg"))) { subjects = more; continue; }
        this.p = save2;
      }
      // D80: "..., then the hat on the cup": no verb of its own, so it borrows the one before
      if (!has(this.at(), "verb") && !has(this.at(), "neg")) {
        gapped = this.gapClause(clauses[clauses.length - 1].vp);
        if (gapped) continue;
        this.p = save; break;
      }
    }
    return clauses;
  };

  // D80: gapping. "Put the cup on the table, then the hat on the cup." The part after the
  // joiner is a thing and a place with no verb: read it with the verb of the part before.
  // Only when the part before had a thing and a place too.
  Parser.prototype.gapClause = function (prevVp) {
    if (!prevVp || !prevVp.object || !prevVp.pps.length || prevVp.negated || !startsNP(this.at())) return null;
    var verbTok = this.at(prevVp.start);
    if (!verbTok || !has(verbTok, "verb")) return null;
    var copy = {};
    for (var key in verbTok) if (Object.prototype.hasOwnProperty.call(verbTok, key)) copy[key] = verbTok[key];
    copy.gap = true;
    var at = this.p;
    this.T.splice(at, 0, copy);
    var vp = this.parseVP();
    if (vp && vp.object && vp.pps.length) return vp;
    this.T.splice(at, 1);
    this.p = at;
    return null;
  };

  Parser.prototype.lastActor = function () {
    var all = this.known();
    return all.filter(function (e) { return creatureLike(e); })[0] || all[0] || null;
  };

  Parser.prototype.parseSentence = function () {
    var subjects = [];
    var leading = null;
    // "When the dog barks, the cat runs." "While ..." "After ..." "Before ..."
    if (has(this.at(), "conj") && JOIN[this.at().word] && this.at().word !== "and" && this.at().word !== "then" && this.at().word !== "but" && this.at().word !== "so") {
      leading = JOIN[this.at().word];
      this.p++;
    }
    // "Sally is a white girl with red hair.": a name for a new thing, then anything more she does
    var named = null;
    var n0 = this.at(), n1 = this.at(this.p + 1), n2 = this.at(this.p + 2);
    if (n0 && n0.unknown && n0.capital && n1 && has(n1, "verb") && (n1.word === "is" || n1.word === "are") &&
        n2 && (has(n2, "det") || isAdjective(n2) || has(n2, "noun")) && !has(n2, "pronoun")) {
      var saveN = this.p;
      this.p += 2;
      var npN = this.parseNP("outer");
      if (npN && npN.kind) {
        npN.det = "indef";
        this.resolveNP(npN);
        var idN = npN.resolved && npN.resolved[0];
        if (idN) { this.names.push({ name: n0.raw, id: idN }); named = npN; n0.spoken = true; }
      }
      if (!named) this.p = saveN;
    }
    if (named) {
      subjects = [named];
      // ", and she dances" / "and dances"
      if (isComma(this.at())) this.p++;
      if (this.at() && has(this.at(), "conj")) this.p++;
      if (startsNP(this.at())) { var saveS = this.p; var moreS = this.parseSubjects(); if (moreS.length && has(this.at(), "verb")) subjects = moreS; else this.p = saveS; }
      var clausesN = has(this.at(), "verb") ? this.parseClauses(subjects) : [];
      return { subjects: [], clauses: clausesN };
    }
    // "Dog, run!": the one spoken to comes first
    var vocative = null;
    if (startsNP(this.at())) {
      var save = this.p;
      var np0 = this.parseNP("outer");
      if (np0 && isComma(this.at()) && (has(this.at(this.p + 1), "verb") || has(this.at(this.p + 1), "neg"))) { vocative = np0; this.p++; }
      else this.p = save;
    }
    subjects = vocative ? [vocative] : this.parseSubjects();
    if (!subjects.length && (has(this.at(), "verb") || has(this.at(), "neg"))) {
      // imperative: "Jump!" / "Run, dog!" addresses the one named after, else the last actor
      var saveV = this.p;
      var vpTry = this.parseVP();
      var addressee = null;
      if (vpTry && isComma(this.at()) && startsNP(this.at(this.p + 1))) { this.p++; addressee = this.parseNP("outer"); }
      this.p = saveV;
      if (addressee) { subjects = [addressee]; this.addressee = addressee; }
      else {
        var last = this.lastActor();
        if (last) subjects = [{ resolved: [last.id], pronoun: "you", index: -1, adjs: [], parts: {}, scale: 1, states: {} }];
        else if (!this.partial) this.notes.push("Who should do that? Name someone first.");
      }
    }
    var clauses = subjects.length ? this.parseClauses(subjects) : [];
    // skip the ", dog" of "Run, dog!" once read
    if (this.addressee && isComma(this.at())) { this.p++; this.parseNP("outer"); }
    if (leading && clauses.length > 1) {
      // the leading word belongs to the first clause: swap so the joiner sits on the second
      clauses[1].join = leading === "when" ? "when-after" : leading === "before" ? "then" : leading === "then" ? "then" : leading;
      if (leading === "parallel") clauses[1].join = "parallel";
      if (leading === "cause") clauses[1].join = "cause-after";
    }
    return { subjects: subjects, clauses: clauses };
  };

  // D80: "A box is on the box.": in a place phrase, "the box" is another box than the one
  // doing it, when there is one
  Parser.prototype.resolvePlaceNP = function (np) {
    if (!np.resolved && np.kind && np.det === "def" && !np.plural && !np.pronoun && !np.nameOf && !hasSpec(np) &&
        !np.other && np.pick === undefined && !np.group && !np.anyKind) {
      var doers = this.currentSubjects || [];
      var mine = this.findKind(np);
      if (mine && doers.indexOf(mine.id) >= 0) {
        var another = this.allOfKind(np.kind).filter(function (e) { return doers.indexOf(e.id) < 0; })[0];
        if (another) { this.touch(another); np.resolved = [another.id]; return np.resolved; }
      }
    }
    return this.resolveNP(np);
  };

  // D80: a moving verb, one thing after it and a direction word before it: "up the tree"
  var DIR_PLACES = { up: "up", down: "down", around: "around", inside: "into", outside: "outside" };
  Parser.prototype.dirPlace = function (def, manner, objIds, dest) {
    if (def.kind !== "move" || dest || objIds.length !== 1 || !DIR_PLACES[manner.dir]) return null;
    return { target: objIds[0], prep: DIR_PLACES[manner.dir], all: objIds.slice() };
  };

  // D80: the spot a clause names: a place phrase, or a side of the stage
  var STAY_PUT = { sit: 1, stand: 1, "lie down": 1, lie: 1, sleep: 1, hide: 1, kneel: 1, "sit down": 1, "stand up": 1, rest: 1, nap: 1 };
  Parser.prototype.spotOf = function (dest, manner) {
    if (dest) return dest.other ? { target: dest.target, prep: dest.prep, other: dest.other } : { target: dest.target, prep: dest.prep };
    return manner.side ? { side: manner.side } : null;
  };
  // D80: a thing that first appears in this sentence starts at its spot (spawn { at }); false if it was here before
  Parser.prototype.spawnAt = function (id, at) {
    if (at.target === id || at.other === id) return false;
    var sp = this.spawns.filter(function (s) { return s.type === "spawn" && s.id === id; })[0];
    if (!sp) return false;
    if (!sp.at) sp.at = at;
    return true;
  };
  // D80: "There is a bird on the roof.", "There are two cats on the mat.": read as "A bird is on the roof."
  var BE_WORDS = { is: 1, are: 1, was: 1, were: 1 };
  Parser.prototype.thereIs = function () {
    var T = this.T;
    if (!T[0] || lowerRaw(T[0]) !== "there" || !T[1] || !BE_WORDS[lowerRaw(T[1])] || !startsNP(T[2])) return;
    for (var q = 2; q < T.length; q++) {
      var tok = T[q];
      if (has(tok, "prep") || (has(tok, "adverb") && L.adverbs[tok.word] && L.adverbs[tok.word].side)) break;
      if (has(tok, "quote") || (has(tok, "verb") && !has(tok, "noun") && !has(tok, "part") && !isAdjective(tok)) ||
          (has(tok, "conj") && tok.word !== "and") || (has(tok, "punct") && !isComma(tok))) return;
    }
    if (q >= T.length || q === 2) return;
    this.T = T.slice(2, q).concat([T[1]]).concat(T.slice(q));
  };
  function lowerRaw(tok) { return tok && tok.quote === undefined ? String(tok.raw || "").toLowerCase() : ""; }

  Parser.prototype.destinationFrom = function (vp) {
    var dest = null;
    var self = this;
    for (var i = 0; i < vp.pps.length; i++) {
      var pp = vp.pps[i];
      if (pp.prep === TOGETHER_PREP) continue;
      var ids = this.resolvePlaceNP(pp.np);
      (pp.more || []).forEach(function (np) { ids = ids.concat(self.resolveNP(np)); });
      if (!dest && destinationPreps[pp.prep] && ids.length) {
        dest = { target: ids[0], prep: pp.prep, all: ids };
        // D80: "between the boy and the girl": one spot, midway between the two
        if (pp.prep === "between" && ids.length > 1) { dest.other = ids[1]; dest.all = [ids[0]]; }
      }
    }
    return dest;
  };

  Parser.prototype.companionsFrom = function (vp) {
    var out = [];
    var self = this;
    vp.pps.forEach(function (pp) {
      if (pp.prep !== TOGETHER_PREP) return;
      [pp.np].concat(pp.more || []).forEach(function (np) { self.resolveNP(np).forEach(function (id) { out.push(id); }); });
    });
    return out;
  };

  Parser.prototype.mannerFrom = function (vp) {
    var m = { speed: 1, repeat: 0 };
    vp.advs.forEach(function (a) {
      var d = L.adverbs[a] || {};
      if (d.speed) m.speed *= d.speed;
      if (d.face) m.face = d.face;
      if (d.dir) m.dir = d.dir;
      if (d.side) m.side = d.side;   // D80: "on the left"
      if (d.repeat) m.repeat = d.repeat === true ? 1 : d.repeat;
      if (d.home) m.home = true;
      if (d.together) m.together = true;
      if (d.bow) m.bow = true;
      if (d.trip) m.trip = true;
      if (d.cut) m.sudden = true;
      if (d.here) m.here = true;
      if (d.pose) m.pose = d.pose;
      // D76: how many times, for how long, how long before, at the same time, forever
      if (d.times) m.times = d.times;
      if (d.seconds) m.seconds = Math.min(20, d.seconds);
      if (d.wait) m.wait = Math.min(20, (m.wait || 0) + d.wait);
      if (d.keep) m.keep = true;
      if (d.parallel) m.parallel = true;
      // D81: how it is done shows on the stage
      if (d.manner) m.manner = d.manner;
      if (d.loud) m.volume = "big";
      if (d.quiet) m.volume = "small";
    });
    if (vp.keep) m.keep = true;
    if (m.times) m.repeat = m.times - 1;
    return m;
  };

  Parser.prototype.emitSet = function (id, vp, items) {
    var set = { type: "set", id: id, parts: {}, animate: true };
    var any = false;
    var e = this.entityById(id) || {};
    var bodyPart = bodyPartOf(L.nouns[e.kind]);
    vp.adjs.forEach(function (a) {
      any = true;
      if (a.type === "size") set.scale = a.value;
      else if (a.type === "feeling") set.face = a.value;
      else if (a.type === "pattern") set.pattern = a.value;
      else if (a.type === "state") { set.states = set.states || {}; set.states[a.value] = true; }
      else if (a.type === "shade") set.parts[bodyPart] = { shade: a.value };
      else set.parts[bodyPart] = { colour: a.value, shade: a.shade || undefined };
    });
    if (vp.parts) { Object.keys(vp.parts).forEach(function (p) { set.parts[p] = vp.parts[p]; any = true; }); }
    if (vp.negated && any) set.negate = true;
    if (any) items.push(set);
    return any;
  };

  // true when every id is a sun-like or moon-like sky thing (sun, day, sunset, sunrise, moon, night)
  Parser.prototype.allSky = function (ids) {
    var self = this;
    return ids.length > 0 && ids.every(function (id) { return !!skyBody(self.entityById(id)); });
  };
  // the sky phase a sun or moon going up or down asks for, or null
  Parser.prototype.skyMove = function (ids, dir) {
    if (dir !== "up" && dir !== "down") return null;
    var body = skyBody(this.entityById(ids[0]));
    if (body === "sun") return dir === "up" ? "sunrise" : "sunset";
    return dir === "up" ? "night" : "day";
  };

  Parser.prototype.emitClause = function (clause) {
    var self = this;
    var vp = clause.vp;
    var def = vp.def || {};
    var subjIds = [];
    // weather: "It rains." "It gets dark." "The sun shines."
    var sceneOnly = def.kind === "scene" && clause.subjects.length === 1 && clause.subjects[0].pronoun === "it";
    if (!sceneOnly) clause.subjects.forEach(function (np) { subjIds = subjIds.concat(self.resolveNP(np)); });
    this.currentSubjects = subjIds;
    // D64: "The sun set." changes the sky; "The boy set the cup down." is the everyday verb
    if (def.skyVerb && !sceneOnly && !this.allSky(subjIds) && L.verbs[def.fallback]) {
      vp.verb = def.fallback; def = vp.def = L.verbs[def.fallback];
    }
    // "hug each other": each doer does it to the other one (D72)
    var reciprocal = !!(vp.object && vp.object.pronoun && (L.pronouns[vp.object.pronoun] || {}).reciprocal);
    var objIds = vp.object && !reciprocal ? this.resolveNP(vp.object) : [];
    (vp.objects || []).forEach(function (np) { objIds = objIds.concat(self.resolveNP(np)); });
    // D81: "The dog carries the ball to the tree. The dog drops it.": it is
    // what the doer holds, not the last thing named
    if (vp.object && vp.object.pronoun === "it" && HELD_VERBS[def.effect || vp.verb] && subjIds.length === 1 && objIds.length === 1) {
      var holder = this.entityById(subjIds[0]);
      if (holder && holder.held && holder.held !== objIds[0] && this.entityById(holder.held)) objIds = [holder.held];
    }
    var dest = this.destinationFrom(vp);
    clause.actorIds = subjIds.slice();
    clause.targetIds = objIds.concat(dest ? dest.all : []).concat(reciprocal ? subjIds : []);
    function otherOf(id) { return subjIds.filter(function (x) { return x !== id; })[0] || null; }
    var companions = this.companionsFrom(vp);
    var manner = this.mannerFrom(vp);
    // D80: "climbs up the tree", "walks around the house", "goes down the hill": the direction word is the place
    var placed = this.dirPlace(def, manner, objIds, dest);
    if (placed) { dest = placed; objIds = []; }
    if (this.partial) return null;
    // D64: "The sun went down." / "The moon came up." change the sky instead of moving the sun
    var skyDir = def.kind === "move" && !dest && !objIds.length && this.allSky(subjIds) ? this.skyMove(subjIds, manner.dir) : null;
    if (skyDir) return [{ type: "scene", time: skyDir }];
    if (def.kind === "scene") {
      var scene = { type: "scene" };
      if (def.weather) scene.weather = def.weather;
      if (def.time) scene.time = def.time;
      if (def.clear || vp.negated) scene.clear = true;
      return [scene];
    }
    if (!subjIds.length) return null;
    if (reciprocal && subjIds.length < 2) {
      this.notes.push("Each other needs two. Name who.");
      return null;
    }
    var items = [];
    var compIds = companions.filter(function (id) { return subjIds.indexOf(id) < 0; });
    // D75: "They talk.", "The boy and the girl chat.", "The boy talks with the girl.": a chat, turn about
    var chat = vp.verb === "talk" && vp.text === null && !objIds.length && !dest && subjIds.concat(compIds).length >= 2 ?
               subjIds.concat(compIds) : null;
    function moveCommand(id) {
      var to;
      if (dest) { to = { target: dest.target, prep: dest.prep }; if (dest.other) to.other = dest.other; }
      else if (reciprocal) to = { target: otherOf(id), prep: "to" };
      else if (objIds.length) to = { target: objIds[0], prep: "to" };
      else if (manner.side) to = { side: manner.side };   // D80: "runs to the left"
      else if (manner.home) to = { home: true };
      else if (manner.here) to = { here: true };
      else to = { dir: manner.dir || "forward" };
      var cmd = { type: "move", id: id, gait: def.gait || "walk", to: to, speed: manner.speed, face: manner.face };
      if (manner.manner) cmd.manner = manner.manner;
      if (manner.trip) cmd.trip = true;
      if (manner.sudden) cmd.sudden = true;
      if (manner.bow) cmd.bow = true;
      if (compIds.length) cmd.with = compIds.concat(subjIds).filter(function (x) { return x !== id; });
      return cmd;
    }
    function actCommand(id, target, other, prep) {
      var cmd = { type: "act", id: id, verb: vp.verb, target: target || null, other: other || null, prep: prep || null,
                  speed: manner.speed, face: manner.face };
      if (vp.text !== null) {
        cmd.text = vp.text;
        cmd.volume = def.volume || (vp.verb === "shout" || vp.verb === "yell" || vp.verb === "cheer" ? "big" :
                                    vp.verb === "whisper" || vp.verb === "mumble" ? "small" : "normal");
      }
      // D81: how it is done, and "says it loudly", "sings quietly"
      if (manner.manner) cmd.manner = manner.manner;
      if (manner.volume && (vp.text !== null || vp.style || TALK_VERBS[vp.verb])) cmd.volume = manner.volume;
      // "carries it home", "rides the horse home"
      if (manner.home && !other) cmd.home = true;
      // D75: how it is said, what is asked, what is thought of, who chats
      if (vp.style) cmd.style = vp.style;
      if (vp.question) cmd.question = vp.question;
      if (vp.aboutKind) cmd.about = vp.aboutKind;
      if (vp.aboutNP) {
        cmd.about = vp.aboutNP.kind;
        if (Object.keys(vp.aboutNP.parts || {}).length) cmd.aboutParts = vp.aboutNP.parts;
        if (vp.aboutNP.scale && vp.aboutNP.scale !== 1) cmd.aboutScale = vp.aboutNP.scale;
      }
      if (chat) cmd.chat = chat;
      if (manner.sudden) cmd.sudden = true;
      if (manner.bow) cmd.bow = true;
      if (manner.trip) cmd.trip = true;
      if (manner.dir) cmd.dir = manner.dir;
      var col = vp.adjs.filter(function (a) { return a.type === "colour"; })[0];
      if (col) { cmd.colour = col.value; cmd.shade = col.shade || undefined; }
      var size = vp.adjs.filter(function (a) { return a.type === "size"; })[0];
      if (size) cmd.scale = size.value;
      var feel = vp.adjs.filter(function (a) { return a.type === "feeling"; })[0];
      if (feel) cmd.face = feel.value;
      return cmd;
    }
    var waited = false;
    subjIds.forEach(function (id) {
      // "The boy waits.", "waits for two seconds": a pause in the story (D76)
      if (vp.verb === "wait" && !vp.negated && !objIds.length && !dest && !compIds.length) {
        items.push({ type: "wait", id: id, seconds: manner.seconds || 2 });
        waited = true;
        return;
      }
      if (vp.negated && def.kind !== "be") {
        items.push({ type: "act", id: id, verb: "stop", cancel: vp.verb });
        return;
      }
      if (vp.morph) {
        items.push({ type: "act", id: id, verb: "turn into", kind: vp.morph.kind, parts: vp.morph.parts, scale: vp.morph.scale,
                     face: vp.morph.face || undefined, pattern: vp.morph.pattern || undefined, states: vp.morph.states });
        return;
      }
      if (def.kind === "move") {
        items.push(moveCommand(id));
      } else if (def.kind === "act") {
        var target = reciprocal ? otherOf(id) : (objIds[0] || null);
        var other = null, prep = null;
        if (dest) {
          if (!target) { target = dest.target; prep = dest.prep; if (dest.other) other = dest.other; }
          else { other = dest.target; prep = dest.prep; }
        }
        // D80: "A cat sits on the table.": a new thing starts in its spot; "The cat sits on the left.": it goes there first
        if (STAY_PUT[vp.verb] && !vp.negated) {
          var spot = self.spotOf(dest, manner);
          if (spot && !self.spawnAt(id, spot) && spot.side) items.push({ type: "move", id: id, gait: "walk", to: spot, speed: manner.speed });
        }
        if (!target && compIds.length && !def.together) { target = compIds[0]; prep = TOGETHER_PREP; }
        if (def.needsObject && !target && !compIds.length) {
          self.notes.push("What does it " + vp.verb + "? Say what.");
          return;
        }
        // "makes the girl sad": the girl's feeling changes; nothing is built (D46)
        var made = vp.verb === "build" && objIds.length ? vp.adjs.filter(function (a) { return a.type === "feeling"; })[0] : null;
        if (made) {
          objIds.forEach(function (oid) { items.push({ type: "act", id: oid, verb: "feel", face: made.value, target: id }); });
          return;
        }
        var cmd = actCommand(id, target, other, prep);
        if (compIds.length) cmd.with = compIds.slice();
        items.push(cmd);
        if (objIds.length > 1) objIds.slice(1).forEach(function (oid) { items.push(actCommand(id, oid, other, prep)); });
        // "throws the ball at the girl and the boy", "says hello to the girl and the dog": once to each
        if (dest && dest.all.length > 1) dest.all.slice(1).forEach(function (did) {
          items.push(other ? actCommand(id, target, did, prep) : actCommand(id, did, null, prep));
        });
      } else if (def.kind === "be") {
        // "gets mad at the boy", "is angry with the dog": a feeling aimed at someone is shown to them,
        // not a walk over to them (D46)
        var felt = vp.adjs.filter(function (a) { return a.type === "feeling"; })[0];
        var feltAt = felt && dest && (dest.prep === "at" || dest.prep === "with") &&
                     creatureKind((self.entityById(dest.target) || {}).kind) ? dest.target : null;
        self.emitSet(id, vp, items);
        if (vp.than) self.applyThan(id, vp, items);
        if (felt && (vp.change || feltAt)) items.push({ type: "act", id: id, verb: "feel", face: felt.value, target: feltAt });
        if (vp.verb === "has" && objIds.length) {
          objIds.forEach(function (oid) {
            var oe = self.entityById(oid) || {};
            var odef = L.nouns[oe.kind] || {};
            if (odef.wearable && odef.wearPart) items.push({ type: "wear", id: id, target: oid, part: odef.wearPart });
            else items.push({ type: "hold", id: id, target: oid });
          });
        }
        // D80: "A ball is between the boy and the girl.": a new thing starts there; one already here goes there
        var place = feltAt ? null : self.spotOf(dest, manner);
        if (place && !vp.negated && !self.spawnAt(id, place)) items.push({ type: "move", id: id, gait: "walk", to: place, speed: 1, instant: def.instant !== false });
      }
    });
    // "the cat runs faster than the dog": the dog runs too, at its own speed (D82)
    if (vp.than && (vp.compare === "speed" || vp.compare === "samespeed") && def.kind === "move") {
      if (!vp.thanIds) vp.thanIds = self.resolveNP(vp.than) || [];
      var leader = items.filter(function (it) { return it.type === "move" && subjIds.indexOf(it.id) >= 0; })[0];
      vp.thanIds.forEach(function (rid) {
        if (subjIds.indexOf(rid) >= 0) return;
        var race = moveCommand(rid);
        race.speed = vp.compare === "samespeed" && leader ? leader.speed : 1;
        items.push(race);
      });
    }
    // doing it together: the companions do the same thing
    if (compIds.length && (def.kind === "move" || (def.kind === "act" && def.together)) && !(def.recipient && vp.object)) {
      compIds.forEach(function (cid) {
        if (def.kind === "move") items.push(moveCommand(cid));
        else {
          var c2 = actCommand(cid, def.needsObject ? (objIds[0] || null) : null, null, null);
          c2.with = subjIds.slice();
          items.push(c2);
        }
      });
    }
    if (!items.length) return null;
    if (!vp.negated && def.kind !== "be") this.noteDeeds(subjIds.concat(compIds), objIds[0] || (dest ? dest.target : null), vp.verb);
    if (manner.together && this.actions.length) {
      var prev = this.actions.pop();
      items = (prev.type === "parallel" ? prev.items : [prev]).concat(items);
    }
    var block = items.length > 1 ? { type: "parallel", items: items } : items[0];
    var out = [block];
    // "walks to the tree and the house": one place after the other
    if (def.kind === "move" && dest && dest.all.length > 1 && !vp.negated) {
      dest.all.slice(1).forEach(function (did) {
        var legs = subjIds.concat(compIds).map(function (id) { var leg = moveCommand(id); leg.to = { target: did, prep: dest.prep }; return leg; });
        out.push(legs.length > 1 ? { type: "parallel", items: legs } : legs[0]);
      });
    }
    for (var r = 0; r < manner.repeat; r++) out.push(JSON.parse(JSON.stringify(block)));
    // D75: "asks the girl to dance": after the words, the one asked does it
    if (vp.order) {
      var deed = this.emitClause({ subjects: [vp.order.np], vp: vp.order.vp });
      if (deed) out = out.concat(deed);
    }
    // D76: "for five seconds" plays it over and over (or holds it) for that long, then stops;
    // "keeps jumping" goes on in the background until stopped or 20 seconds
    var firstId = firstAction(block).id;
    if (manner.seconds && !waited && !vp.negated) out = [{ type: "for", id: firstId, seconds: manner.seconds, blocks: out }];
    if (manner.keep && !vp.negated) out = [{ type: "until", id: firstId, blocks: out, trigger: null, cap: 20 }];
    if (manner.wait) out.unshift({ type: "wait", seconds: manner.wait });
    clause.parallel = !!manner.parallel;
    clause.sudden = !!manner.sudden || !!clause.cutIn;
    return out;
  };

  // the block itself, or the first one that does something (past a wait)
  function firstBlockOf(out) {
    for (var k = 0; k < out.length; k++) if (out[k].type !== "wait") return out[k];
    return out[0] || {};
  }
  function shares(listA, listB) { return (listA || []).some(function (id) { return (listB || []).indexOf(id) >= 0; }); }
  // the second clause is a reaction when its actors were acted on in the
  // first (or act back on the first's actors) and nobody acts in both
  function reacts(prev, next) {
    if (!prev || !prev.actorIds || !next.actorIds) return false;
    if (shares(prev.actorIds, next.actorIds)) return false;
    return shares(prev.targetIds, next.actorIds) || shares(next.targetIds, prev.actorIds);
  }
  function firstCommand(block) { return block.type === "parallel" ? block.items[0] : block; }
  // the first thing done in a block, inside any "for" or "until" (D76)
  function firstAction(block) {
    if (!block) return {};
    if (block.type === "parallel") return firstAction(block.items[0]);
    if (block.type === "for" || block.type === "until") return firstAction(block.blocks[0]);
    return block;
  }
  function firstOf(blocks) {
    for (var k = 0; k < blocks.length; k++) if (blocks[k].type !== "wait") return firstAction(blocks[k]);
    return {};
  }
  function asItems(block) { return block.type === "parallel" ? block.items : [block]; }

  // the clauses of a sentence, one after the other, joined by their joiners
  Parser.prototype.emitClauses = function (clauses, leadWord) {
    var self = this;
    var blocks = [];
    var lastLen = 0;
    clauses.forEach(function (c, i) {
      var out = self.emitClause(c);
      if (!out) return;
      var join = i === 0 ? null : (c.join || "then");
      // "The girl chases the boy and the boy runs away.": the one acted on
      // reacts at the same time, so "and" plays both together
      if (join === "then" && c.word === "and" && reacts(clauses[i - 1], c)) join = "parallel";
      // D76: "Before the sun sets, the boy goes home": the going comes first; "Until the cat comes, the dog runs"
      if (i === 1 && leadWord === "before") join = "cause";
      if (i === 1 && leadWord === "until") join = "until-after";
      if (join === "before") join = "then";
      if (i > 0 && c.parallel) join = "parallel";
      if (i === 0 && c.parallel) firstBlockOf(out).meanwhile = true;
      if (c.sudden) firstBlockOf(out).sudden = true;
      if (c.wait && join !== "parallel") out = [{ type: "wait", seconds: Math.min(20, c.wait) }].concat(out);
      if (!join || !lastLen) { blocks = blocks.concat(out); lastLen = out.length; return; }
      var prevBlocks = blocks.splice(blocks.length - lastLen, lastLen);
      if (join === "parallel") {
        var merged = { type: "parallel", items: asItems(prevBlocks[prevBlocks.length - 1]).concat(asItems(out[0])) };
        blocks = blocks.concat(prevBlocks.slice(0, -1)).concat([merged]).concat(out.slice(1));
      } else if (join === "when") {
        // "the cat runs when the dog barks": the first clause waits for the second
        var trig = firstOf(out);
        blocks.push({ type: "when", trigger: { id: trig.id, verb: trig.verb || trig.gait }, then: prevBlocks });
        blocks = blocks.concat(out);
      } else if (join === "when-after") {
        // "When the dog barks, the cat runs": the second waits for the first
        var trig2 = firstOf(prevBlocks);
        blocks.push({ type: "when", trigger: { id: trig2.id, verb: trig2.verb || trig2.gait }, then: out });
        blocks = blocks.concat(prevBlocks);
      } else if (join === "cause") {
        // "the boy runs because the dog barks": the cause plays first
        blocks = blocks.concat(out).concat(prevBlocks);
      } else if (join === "until" || join === "until-after") {
        // "the dog runs until the cat comes": the running goes on (in the background) until the
        // coming has played, at most 20 seconds; the coming starts after a short beat (D76)
        var loopBlocks = join === "until" ? prevBlocks : out;
        var stopBlocks = join === "until" ? out : prevBlocks;
        var trig3 = firstOf(stopBlocks);
        var loop = loopBlocks.length === 1 && loopBlocks[0].type === "until" ? loopBlocks[0]
          : { type: "until", id: firstOf(loopBlocks).id, blocks: loopBlocks, cap: 20 };
        loop.trigger = { id: trig3.id, verb: trig3.verb || trig3.gait };
        blocks = blocks.concat([loop, { type: "wait", seconds: 2 }]).concat(stopBlocks);
        lastLen = stopBlocks.length + 2;
        return;
      } else {
        blocks = blocks.concat(prevBlocks).concat(out);
      }
      lastLen = out.length;
    });
    return blocks;
  };

  // ---------- standing rules and conditions (D79) ----------
  // "Whenever the dog barks, the cat jumps." "The cat jumps every time the dog barks."
  // "If the dog barks, the cat runs." "When it gets dark, the owl hoots." "Unless it rains,
  // the boy plays." The sentence makes one rule command (docs/03 section 1); the world
  // keeps it and plays its blocks when the trigger deed plays or the state comes true.
  var SCENE_STATES = { night: "night", nighttime: "night", "night time": "night", dark: "night", day: "day",
                       daytime: "day", light: "day", morning: "sunrise", sunrise: "sunrise", dawn: "sunrise",
                       evening: "sunset", sunset: "sunset", dusk: "sunset", raining: "rain", rainy: "rain",
                       snowing: "snow", snowy: "snow", windy: "wind", stormy: "storm", sunny: "clear", clear: "clear" };
  var WHO_PRONOUNS = { it: 1, he: 1, she: 1, they: 1, him: 1, her: 1, them: 1 };
  // "Whenever the boy claps, he ..." but not "she"; a group ("anyone") takes any of them
  function pronounFits(word, def) {
    if (!def) return true;
    if (word === "he" || word === "him") return def.gender === "m" || (!def.gender && !def.person);
    if (word === "she" || word === "her") return def.gender === "f" || (!def.gender && !def.person);
    if (word === "it") return !def.person;
    return true;
  }

  Parser.prototype.ruleSentence = function (sentence, leadWord) {
    var clauses = sentence.clauses, at = -1;
    for (var i = 1; i < clauses.length; i++) if (RULE_JOINS[clauses[i].join]) { at = i; break; }
    if (at < 0) return null;
    var lead = clauses[at].join === "when-after" || (at === 1 && !!leadWord && !!RULE_JOINS[JOIN[leadWord]]);
    var how = clauses[at].join === "when-after" ? "when" : clauses[at].join;
    var trigC = lead ? clauses[at - 1] : clauses[at];
    function asBefore() {
      // "if" waits as "when" always did (v1)
      clauses.forEach(function (c) { if (c.join === "if") c.join = lead && c === clauses[at] ? "when-after" : "when"; });
      return null;
    }
    // "When the dog barked, the cat jumped.": told as it happened, both play (v1)
    if ((how === "when" || how === "if") && trigC.past) return asBefore();
    // "When the dog barks, the cat jumps.": children tell stories in the present, so "when"
    // with a deed stays v1 narration too; only "when" with a state ("when it is night",
    // "when the dog is hungry", "when the sun sets") is a rule. Checked before ruleTrigger,
    // which settles the trigger's creature as it reads it.
    if (how === "when" && this.deedClause(trigC)) return asBefore();
    var trig = this.ruleTrigger(trigC);
    if (!trig) return asBefore();
    var results = lead ? clauses.slice(at) : clauses.slice(0, at);
    var rest = lead ? [] : clauses.slice(at + 1);
    results[0].join = null;
    // "Whenever a dog barks, it wags its tail.": it is the one that barked
    var stand = null;
    var whoId = trig.who ? "$who" : trig.trigger.id;
    var whoKind = trig.trigger.kind || (this.entityById(trig.trigger.id) || {}).kind;
    var whoDef = whoKind ? L.nouns[whoKind] || {} : null;
    if (whoId) {
      results.forEach(function (c) {
        c.subjects.concat(c.vp.object ? [c.vp.object] : []).forEach(function (np) {
          if (np.pronoun && WHO_PRONOUNS[np.pronoun] && !np.resolved && pronounFits(np.pronoun, whoDef)) np.resolved = [whoId];
        });
      });
      var kindDef = trig.who && trig.trigger.kind ? whoDef : null;
      if (kindDef) {
        stand = { id: "$who", kind: trig.trigger.kind, gender: kindDef.gender, person: !!kindDef.person, animal: !!kindDef.animal,
                  monster: !!kindDef.monster, scale: 1, colourWords: {} };
        this.local.unshift(stand);
      }
    }
    var blocks = this.emitClauses(results, null);
    if (stand) this.local = this.local.filter(function (e) { return e.id !== "$who"; });
    var out = [];
    if (blocks.length) {
      var rule = { type: "rule", trigger: trig.trigger, blocks: blocks, once: how !== "always" };
      if (how === "unless") rule.unless = true;
      out.push(rule);
    }
    return out.concat(this.emitClauses(rest, null));
  };

  // is this clause a deed (bark, run) rather than a state, the weather or the sky?
  Parser.prototype.deedClause = function (clause) {
    var vp = clause.vp, def = vp.def || {};
    var np = clause.subjects[0] || null;
    if (def.kind !== "move" && def.kind !== "act") return false;
    return !(np && np.kind && (L.nouns[np.kind] || {}).family === "sky");
  };

  // who sets a rule off: one creature, any of a kind, or a group (D72 words)
  Parser.prototype.ruleWho = function (np) {
    if (!np) return null;
    var info = np.pronoun ? L.pronouns[np.pronoun] || {} : {};
    if (info.any || info.all) { np.resolved = []; return { trigger: { group: "anyone" }, who: true }; }
    if (np.group) { np.resolved = []; return { trigger: { group: np.group }, who: true }; }
    if (np.kind && !np.nameOf && !np.pronoun && (np.det === "indef" || np.plural || np.amount === "all")) {
      np.resolved = [];
      return { trigger: { kind: np.kind }, who: true };
    }
    var ids = this.resolveNP(np);
    return ids.length ? { trigger: { id: ids[0] } } : null;
  };

  // what sets a rule off: a deed, a creature's state, the weather or the time of day
  Parser.prototype.ruleTrigger = function (clause) {
    var vp = clause.vp, def = vp.def || {};
    var np = clause.subjects[0] || null;
    if (vp.negated) return null;
    // "whenever it rains", "when it gets dark", "when the sun sets"
    var sky = np && np.kind && (L.nouns[np.kind] || {}).family === "sky";
    if (def.kind === "scene" || (sky && (def.kind === "move" || def.skyVerb))) {
      var scene = (this.emitClause(clause) || []).filter(function (c) { return c.type === "scene"; })[0];
      if (!scene && this.partial) return { trigger: { state: "night" } };
      if (!scene) return null;
      var state = scene.clear ? "clear" : (scene.time || scene.weather);
      if (state === "sun") state = "clear";
      if (state && np && np.pronoun === "it") np.resolved = [];
      return state ? { trigger: { state: state } } : null;
    }
    if (def.kind === "be") {
      // "if it is night", "when it is windy"
      if (np && np.pronoun === "it") {
        for (var k = clause.from + 1; k < clause.to && k < this.T.length; k++) {
          var word = lower(this.T[k]);
          if (SCENE_STATES[word]) { np.resolved = []; return { trigger: { state: SCENE_STATES[word] } }; }
        }
      }
      // "when the dog is hungry", "if the boy is sad"
      var adj = vp.adjs.filter(function (a) { return a.type === "state" || a.type === "feeling"; })[0];
      if (!adj) return null;
      var whoS = this.ruleWho(np);
      if (!whoS) return null;
      whoS.trigger.state = adj.value;
      return whoS;
    }
    if (def.kind !== "move" && def.kind !== "act") return null;
    var who = this.ruleWho(np);
    if (!who) return null;
    who.trigger.verb = def.kind === "move" ? (def.gait || "walk") : vp.verb;
    return who;
  };

  Parser.prototype.run = function () {
    var self = this;
    // D80: "There is a bird on the roof." reads as "A bird is on the roof."
    this.thereIs();
    // "There is a girl who is happy.", "There are two dogs.": they come on (D78)
    var t0 = this.at(0);
    if (t0 && String(t0.raw || "").toLowerCase() === "there" && isBeTok(this.at(1)) && startsNP(this.at(2))) this.p = 2;
    // "A moment later, ...", "First, ...", "Meanwhile ...", "Suddenly ...": time words that start the sentence (D76)
    var leadAdvs = [], lt;
    while ((lt = this.at()) && has(lt, "adverb") && !isDegree(lt) && L.adverbs[lt.word] && !L.adverbs[lt.word].dir &&
           !(has(lt, "conj") && lt.word !== "then") && (!has(lt, "verb") || lt.word === "then")) {
      leadAdvs.push(lt.word); this.p++;
      if (isComma(this.at())) this.p++;
    }
    var leadWord = this.at() && has(this.at(), "conj") && JOIN[this.at().word] ? this.at().word : null;
    this.leadClause = !!leadWord && leadWord !== "and" && leadWord !== "then" && leadWord !== "but" && leadWord !== "so";
    var sentence = this.parseSentence();
    this.leadClause = false;
    if (leadAdvs.length && sentence.clauses.length) sentence.clauses[0].vp.advs = leadAdvs.concat(sentence.clauses[0].vp.advs);
    // D79: "Whenever the dog barks, the cat jumps.": a rule instead of a play
    var ruled = this.ruleSentence(sentence, leadWord);
    // subjects with no verb still appear ("The boy.")
    sentence.subjects.forEach(function (np) { self.resolveNP(np); });
    var blocks = ruled || this.emitClauses(sentence.clauses, leadWord);
    // D79: "Stop." on its own ends the standing rules as well
    var bare = this.T.filter(function (t) { return !has(t, "punct"); });
    if (bare.length === 1 && lower(bare[0]) === "stop") blocks.unshift({ type: "rule", stop: true });
    // "Again." on its own: do the last thing once more
    if (!sentence.clauses.length && this.T.length && this.T.every(function (t) { return has(t, "adverb") || has(t, "punct"); })) {
      var again = this.T.filter(function (t) { return has(t, "adverb") && L.adverbs[t.word] && L.adverbs[t.word].repeat; })[0];
      if (again) blocks.push({ type: "again" });
    }
    this.actions = this.actions.concat(blocks);
    // "Rex is a dog.": a new thing gets a name
    var first = this.T[0];
    if (!this.names.length && first && first.unknown && first.capital && has(this.T[1], "verb") && this.T[1].word === "is") {
      var sp = this.spawns.filter(function (s) { return s.type === "spawn"; })[0];
      if (sp) this.names.push({ name: first.raw, id: sp.id });
    }
    // whatever is left: things named after a word we do not know still appear
    var leftover = [];
    while (this.p < this.T.length) {
      if (startsNP(this.at())) {
        var np = this.parseNP("outer");
        if (np) { this.resolveNP(np); continue; }
      }
      var t = this.at();
      if (!t.unknown && !has(t, "det") && !has(t, "punct") && !has(t, "conj") && !has(t, "quote")) leftover.push(t.raw);
      this.p++;
    }
    this.T.forEach(function (t) {
      if (t.unknown && t.off && !t.spoken) { if (self.turnedOff.indexOf(t.raw) < 0) self.turnedOff.push(t.raw); }
      else if (t.unknown && !t.spoken && self.unknown.indexOf(t.raw) < 0 && !self.names.some(function (n) { return n.name === t.raw; })) self.unknown.push(t.raw);
      if (t.corrected) self.corrections.push(t.corrected);
    });
    if (!this.partial && leftover.length && !this.unknown.length && !this.turnedOff.length) {
      this.notes.push("I did not understand: " + leftover.map(L.maskRude).join(" "));
    }
    // strict mode: only the allowed words play
    var strict = this.ctx.strict;
    if (strict && !this.partial) {
      var allowed = {};
      strict.forEach(function (w) { allowed[String(w).toLowerCase()] = true; });
      this.T.forEach(function (t) {
        if (has(t, "punct") || has(t, "quote") || has(t, "name") || t.spoken) return;
        var w = String(t.word || "").toLowerCase();
        if (!allowed[w] && !allowed[t.raw.toLowerCase()] && !(t.via && allowed[t.via])) self.strictMissing.push(t.raw);
      });
      if (this.strictMissing.length) {
        this.notes.unshift("Not on the word wall: " + this.strictMissing.map(L.maskRude).join(", "));
        this.actions = [];
        this.spawns = [];
      }
    }
    return {
      spawns: this.spawns, actions: this.actions, notes: this.notes, unknown: this.unknown,
      corrections: this.corrections, provisional: this.provisional, names: this.names,
      strictMissing: this.strictMissing, turnedOff: this.turnedOff, deeds: this.deeds,
      complete: sentence.clauses.length > 0 || sentence.subjects.length > 0
    };
  };

  // ---------- places as whole scenes (D74) ----------
  // A place phrase switches the whole scene: "at the beach", "in the jungle",
  // "in space", "on the moon", "under the sea", "at the bottom of the ocean",
  // "underwater". The phrase is taken out of the sentence before the grammar
  // reads it, and the sentence plays after scene { place }. When it switches:
  //   - always at the start of a sentence, before any verb: "At the beach, the boy jumps."
  //   - always in a story sentence: "The story is at the beach." (nothing else plays)
  //   - "to", "into", "onto", "toward": with go and come ("The boy goes to the beach."),
  //     with is and are, or when the place has no thing to draw ("walks to the jungle"
  //     with the adventure pack off); otherwise the place is a thing, as before
  //     ("walks to the castle" spawns the castle)
  //   - "at", "in", "on", "under", "inside", "through", "across", "around": the open
  //     places (beach, farm, playground, jungle, forest, space, under the sea, city,
  //     desert, snow, moon) switch with any verb except a looking or throwing one
  //     ("looks at the beach"); the castle, the cave and the mountain switch only
  //     with is, go, come, play, stay or live ("The boy plays in the cave."), and
  //     stay things otherwise ("The cat hides in the cave.", "sits on the mountain")
  //   - the moon only with on, onto, to and into ("looks at the moon" is the sky)
  //   - "the beach ball", "the farm animals": a place word before a thing is not a place
  var PLACE_PREPS = { at: 1, "in": 1, on: 1, to: 1, into: 1, onto: 1, under: 1, inside: 1, through: 1,
                      across: 1, around: 1, toward: 1, towards: 1, upon: 1 };
  var TO_PREPS = { to: 1, into: 1, onto: 1, toward: 1, towards: 1 };
  var MOON_PREPS = { on: 1, onto: 1, to: 1, into: 1, upon: 1 };
  var PLACE_SKIP = { the: 1, a: 1, an: 1, this: 1, that: 1, our: 1, my: 1, big: 1, dark: 1, sunny: 1,
                     sandy: 1, snowy: 1, busy: 1, hot: 1, cold: 1, far: 1, faraway: 1, wild: 1, huge: 1 };
  var GO_VERBS = { go: 1, come: 1, travel: 1, "return": 1, visit: 1, arrive: 1, move: 1 };
  var STAY_VERBS = { play: 1, stay: 1, live: 1, wait: 1, camp: 1 };
  var LOOK_VERBS = { look: 1, "look at": 1, see: 1, watch: 1, stare: 1, point: 1, wave: 1, throw: 1,
                     kick: 1, shout: 1, yell: 1, bark: 1, roar: 1, peek: 1, aim: 1, smile: 1, laugh: 1 };
  var LANDMARKS = { castle: 1, cave: 1, mountain: 1 };
  var SEA_WORDS = { sea: 1, ocean: 1, water: 1, waves: 1 };

  function lower(t) { return String(t.raw || "").toLowerCase(); }
  function verbBases(t) {
    var raw = lower(t).replace(/'s$/, "");
    return [t.verbWord || t.word, raw, raw.replace(/s$/, ""), raw.replace(/es$/, ""), raw.replace(/d$/, ""),
            raw.replace(/ed$/, ""), raw.replace(/ing$/, ""), raw.replace(/ies$/, "y")];
  }
  function isVerbTok(t) { return has(t, "verb") && !has(t, "noun") && !has(t, "place"); }
  // the verb of the clause a place phrase sits in: back to the last joiner
  function verbBefore(T, at) {
    for (var k = at - 1; k >= 0; k--) {
      if (has(T[k], "conj") && T[k].word !== "and") return null;
      if (isVerbTok(T[k])) return T[k];
      if (has(T[k], "conj")) return null;
    }
    return null;
  }
  function inSet(set, t) { return !!t && verbBases(t).some(function (base) { return set[base]; }); }
  function isBe(t) {
    if (!t) return false;
    var def = L.verbs[t.verbWord || t.word];
    return !!def && def.kind === "be" && (t.word === "is" || t.word === "are" || t.word === "am" || t.word === "be");
  }
  // a thing on the stage can be drawn for this word (a scenery sprite)
  function hasScenery(word) {
    var def = L.nouns[word] || L.nouns[L.synonyms[word]];
    return !!def && def.family === "scenery";
  }

  // the place phrase that starts at T[at] (a preposition), or null
  function placeAt(T, at, ctx) {
    var prep = lower(T[at]);
    if (!PLACE_PREPS[prep]) return null;
    var words = [], owner = [];
    for (var k = at + 1; k < T.length && words.length < 9; k++) {
      if (T[k].quote !== undefined || has(T[k], "punct")) break;
      lower(T[k]).split(" ").forEach(function (word) { words.push(word); owner.push(k); });
    }
    var w0 = 0;
    while (w0 < words.length && PLACE_SKIP[words[w0]]) w0++;
    var found = null;
    if (words[w0] === "bottom" && words[w0 + 1] === "of") {
      // "at the bottom of the sea"
      var w1 = w0 + 2;
      while (w1 < words.length && PLACE_SKIP[words[w1]]) w1++;
      if (SEA_WORDS[words[w1]]) found = { place: "undersea", word: words[w1], last: w1 };
    } else if (prep === "under" && SEA_WORDS[words[w0]]) {
      found = { place: "undersea", word: words[w0], last: w0 };
    } else {
      for (var n = 3; n >= 1 && !found; n--) {
        if (w0 + n > words.length) continue;
        var key = words.slice(w0, w0 + n).join(" ");
        var place = L.placeOf ? L.placeOf(key) : null;
        if (place) found = { place: place, word: key, last: w0 + n - 1 };
      }
    }
    if (!found) return null;
    // the phrase must end on a whole word
    var end = owner[found.last];
    if (owner[found.last + 1] === end) return null;
    // "the beach ball", "the castle door": the place word names a thing that follows
    var next = T[end + 1];
    if (next && (has(next, "noun") || has(next, "part")) && !has(next, "verb") && !has(next, "det")) return null;
    if (found.place === "moon" && !MOON_PREPS[prep]) return null;
    // a word turned off in Settings, or one not on the word wall in strict mode, stays as it was
    if (L.isOff && L.isOff(found.word)) return null;
    if (ctx.strict) {
      var allowed = {};
      ctx.strict.forEach(function (word) { allowed[String(word).toLowerCase()] = true; });
      if (!allowed[found.word] && !(found.place === "undersea" && allowed.under)) return null;
    }
    return { place: found.place, word: found.word, prep: prep, start: at, end: end };
  }

  function placeSwitches(found, verb, fronted, story) {
    if (story || fronted) return true;
    var be = isBe(verb), go = inSet(GO_VERBS, verb);
    if (found.prep === "at" && inSet(LOOK_VERBS, verb)) return false;
    var sprite = hasScenery(found.word);
    if (TO_PREPS[found.prep]) return be || go || !sprite;
    if (!LANDMARKS[found.place]) return !inSet(LOOK_VERBS, verb) || !sprite;
    return be || go || inSet(STAY_VERBS, verb) || !sprite;
  }

  // "The story is at the beach.", "Our story takes place in space."
  function storySentence(T) {
    for (var k = 0; k < Math.min(3, T.length); k++) {
      var raw = lower(T[k]);
      if (raw === "story" || raw === "tale") return true;
      if (!has(T[k], "det") && !has(T[k], "pronoun") && raw !== "our" && raw !== "this") return false;
    }
    return false;
  }

  // Find the place phrases that switch the scene; take them out of the tokens.
  function findPlaces(tokens, ctx) {
    var T = tokens.slice();
    var scenes = [];
    var story = storySentence(T);
    for (var i = 0; i < T.length; i++) {
      if (T[i].quote !== undefined) continue;
      if (lower(T[i]) === "underwater" && L.placeOf && L.placeOf("underwater") &&
          !(ctx.strict && ctx.strict.map(function (word) { return String(word).toLowerCase(); }).indexOf("underwater") < 0)) {
        scenes.push("undersea"); T.splice(i, 1); i--; continue;
      }
      var found = placeAt(T, i, ctx);
      if (!found) continue;
      var fronted = !T.slice(0, i).some(isVerbTok);
      if (!placeSwitches(found, verbBefore(T, i), fronted, story)) continue;
      scenes.push(found.place);
      var end = found.end;
      if (fronted && T[end + 1] && isComma(T[end + 1])) end++;
      T.splice(i, end - i + 1);
      i--;
    }
    if (story && scenes.length) T = [];
    return { tokens: T, scenes: scenes };
  }

  // D81: "picks the ball up": pick on its own is a pickaxe in the adventure
  // pack and a near miss for kick otherwise; with its up after the thing it is
  // the verb pick up (splitVerb then reads the up)
  var PICK_FORMS = { pick: "", picks: "s", picked: "past", picking: "ing" };
  function pickUpApart(tokens) {
    tokens.forEach(function (tok, i) {
      var form = PICK_FORMS[String(tok.raw || "").toLowerCase()];
      if (form === undefined || !tokens[i - 1] || has(tokens[i - 1], "det")) return;
      for (var k = i + 1; k < tokens.length && k <= i + 7; k++) {
        var next = tokens[k], raw = String(next.raw || "").toLowerCase();
        if (raw === "up") {
          if (k > i + 1) {
            tok.word = "pick up"; tok.classes = ["verb"]; tok.corrected = null; tok.via = undefined; tok.plural = false;
            if (form) tok.form = form; else delete tok.form;
          }
          return;
        }
        if ((has(next, "verb") && !has(next, "noun")) || has(next, "conj") || has(next, "prep") || next.word === ",") return;
      }
    });
  }

  // D80: place phrases of more than one word become one token before parsing:
  // "at the top of" -> on, "at the bottom of" -> bottom of, "to the left of" -> left of,
  // "on the right" -> a side adverb, "on the roof (of the house)" -> on the house.
  // Runs after findPlaces, so a scene phrase ("at the bottom of the sea") is already gone.
  var SPACE_LEADS = { on: 1, to: 1, at: 1 };
  var ROOF_WORDS = { roof: 1, rooftop: 1, rooftops: 1, roofs: 1 };
  var ROOFED_KINDS = ["house", "school", "castle", "barn", "shed", "hut", "cabin", "church", "tower", "palace",
                      "car", "bus", "truck", "van", "train", "tent"];
  function spaceRaw(tok) { return tok && tok.quote === undefined ? String(tok.raw || "").toLowerCase() : ""; }
  function spaceTok(word, classes, from) {
    var raw = from.map(function (tok) { return tok.raw; }).join(" ");
    return { word: word, classes: classes, raw: raw, start: from[0].start, end: from[from.length - 1].end,
             possessive: false };
  }
  function roofedTok(ctx, roof) {
    var ents = (ctx.entities || []).filter(function (ent) { return ent.alive !== false && ROOFED_KINDS.indexOf(ent.kind) >= 0; });
    var kind = ents.length ? ents[ents.length - 1].kind : "house";
    var tok = lookup(kind, null);
    tok.raw = roof.raw; tok.start = roof.start; tok.end = roof.end; tok.capital = false;
    return tok;
  }
  function spaceWords(T, ctx) {
    var out = [];
    for (var i = 0; i < T.length; i++) {
      var w0 = spaceRaw(T[i]), w1 = spaceRaw(T[i + 1]), w2 = spaceRaw(T[i + 2]), w3 = spaceRaw(T[i + 3]);
      // "on/at/to the top of", "at the bottom of", "on/to the left of", "on the right"
      if (SPACE_LEADS[w0] && w1 === "the" && (w2 === "top" || w2 === "bottom") && w3 === "of") {
        out.push(spaceTok(w2 === "top" ? "on" : "bottom of", ["prep"], T.slice(i, i + 4)));
        i += 3; continue;
      }
      if (SPACE_LEADS[w0] && w1 === "the" && (w2 === "left" || w2 === "right")) {
        if (w3 === "of") { out.push(spaceTok(w2 + " of", ["prep"], T.slice(i, i + 4))); i += 3; continue; }
        out.push(spaceTok("on the " + w2, ["adverb"], T.slice(i, i + 3)));
        i += 2; continue;
      }
      // "stands left of the girl"
      if ((w0 === "left" || w0 === "right") && w1 === "of" && out.length && !has(out[out.length - 1], "det")) {
        out.push(spaceTok(w0 + " of", ["prep"], T.slice(i, i + 2)));
        i += 1; continue;
      }
      // "on the roof", "on the roof of the school": the roof is the house's top
      var prev = out[out.length - 1], prev2 = out[out.length - 2];
      if (ROOF_WORDS[w0] && prev && has(prev, "det") && prev2 && has(prev2, "prep")) {
        if (w1 === "of" && T[i + 2]) { out.pop(); i += 1; continue; }
        out.push(roofedTok(ctx, T[i]));
        continue;
      }
      out.push(T[i]);
    }
    return out;
  }

  function parse(text, ctx, options) {
    options = options || {};
    ctx = ctx || {};
    var tokens = classify(text, ctx.names);
    if (options.partial) {
      // the last word is still being typed unless a space or punctuation follows it
      if (tokens.length && !/[\s.!?,]$/.test(text)) tokens.pop();
    }
    // sentence-final punctuation goes; commas stay for "Run, dog!"
    tokens = tokens.filter(function (t) { return !(has(t, "punct") && t.word !== ","); });
    pickUpApart(tokens);
    // D74: a place phrase becomes scene { place } and leaves the sentence
    var places = findPlaces(tokens, ctx);
    var parser = new Parser(spaceWords(places.tokens, ctx), ctx, options);
    var res = parser.run();
    if (places.scenes.length && !options.partial) {
      var scenes = places.scenes.map(function (place) { return { type: "scene", place: place }; });
      // the first place sets the scene for the sentence; any later one comes after it
      res.actions = [scenes[0]].concat(res.actions).concat(scenes.slice(1));
      res.complete = true;
    }
    return res;
  }

  // Two or more sentences typed at once, split at . ! or ? but never inside
  // a quote: The girl says to the boy, "That was not nice." is one sentence.
  // A closing quote right after the mark stays with its sentence.
  function splitSentences(text) {
    text = String(text || "");
    var pieces = [], start = 0, inQuote = false, pos = 0;
    while (pos < text.length) {
      var ch = text.charAt(pos);
      if (ch === '"') {
        inQuote = !inQuote;
        // a quote that ends with a mark ends the sentence: "Run away!" The knight runs.
        if (!inQuote && pos > start && /[.!?]/.test(text.charAt(pos - 1))) {
          pieces.push(text.slice(start, pos + 1).trim());
          start = pos + 1;
        }
      } else if (!inQuote && /[.!?]/.test(ch)) {
        while (pos + 1 < text.length && /[.!?]/.test(text.charAt(pos + 1))) pos++;
        if (pos + 1 < text.length && text.charAt(pos + 1) === '"') pos++;
        pieces.push(text.slice(start, pos + 1).trim());
        start = pos + 1;
      }
      pos++;
    }
    var rest = text.slice(start).trim();
    if (rest) pieces.push(rest);
    return pieces.filter(function (piece) { return piece.length > 0; });
  }

  SM.parser = { parse: parse, classify: classify, tokenize: tokenize, lookup: lookup, editDistance: editDistance,
                splitSentences: splitSentences,
                NEGATIONS: NEGATIONS, TALK_VERBS: TALK_VERBS, MORPH_VERBS: MORPH_VERBS, JOIN: JOIN,
                resetCaches: function () { pluralIndex = null; allWordsCache = null; } };
})();
