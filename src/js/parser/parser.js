// Tier 1 parser: typed text in, stage commands out.
// The command format is docs/03_design.md section 1. Nothing here touches
// the stage; the controller applies what comes back.
(function () {
  var SM = globalThis.SM = globalThis.SM || {};
  var L = SM.lexicon;

  // ---------- words ----------

  function tokenize(text) {
    var out = [];
    var re = /[A-Za-z][A-Za-z'\-]*|[.!?,]/g;
    var m;
    while ((m = re.exec(text))) out.push({ raw: m[0], start: m.index, end: m.index + m[0].length });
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
          if (tokens[i + k].raw.toLowerCase() !== comp[k]) { ok = false; break; }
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

  function lookup(raw) {
    var w = raw.toLowerCase();
    var possessive = false;
    if (/'s$/.test(w)) { possessive = true; w = w.slice(0, -2); }
    var e = direct(w);
    if (!e && L.irregularVerbs[w]) {
      e = direct(L.irregularVerbs[w]);
      if (e) { e.form = "past"; e.classes = ["verb"]; }
    }
    if (!e) e = byEnding(w);
    if (!e) {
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
    if (!e) e = { word: w, classes: [], unknown: true };
    e.raw = raw;
    e.possessive = possessive;
    return e;
  }

  function classify(text) {
    var toks = mergeCompounds(tokenize(text));
    return toks.map(function (t) {
      if (/^[.!?,]$/.test(t.raw)) return { raw: t.raw, word: t.raw, classes: ["punct"], start: t.start, end: t.end };
      var e = lookup(t.raw);
      e.start = t.start; e.end = t.end;
      return e;
    });
  }

  // ---------- grammar ----------

  function has(tok, cls) { return !!tok && tok.classes.indexOf(cls) >= 0; }
  function startsNP(tok) {
    return has(tok, "det") || has(tok, "number") || has(tok, "shade") || has(tok, "colour") ||
           has(tok, "size") || has(tok, "feeling") || has(tok, "noun") || has(tok, "pronoun");
  }
  var destinationPreps = { to: 1, toward: 1, towards: 1, at: 1, into: 1, near: 1, "next to": 1, beside: 1,
                           by: 1, on: 1, onto: 1, in: 1, "in front of": 1, behind: 1, under: 1, over: 1 };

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
    this.local = [];      // entities touched in this sentence, most recent first
    this.npCount = 0;
  }

  Parser.prototype.at = function (k) { return this.T[k === undefined ? this.p : k] || null; };

  Parser.prototype.parseNP = function (mode) {
    var save = this.p;
    var np = { det: null, count: 1, plural: false, adjs: [], kind: null, parts: {}, pronoun: null,
               head: null, scale: 1, face: null, wholeShade: null, start: save };
    var t = this.at();
    if (!t) return null;
    if (mode === "outer" && has(t, "pronoun")) {
      // "her" is a determiner when a noun phrase follows it: "her red hat"
      var next = this.at(this.p + 1);
      var isDetToo = has(t, "det") && next && startsNP(next) && !has(next, "pronoun") && !has(next, "det");
      if (!isDetToo) { np.pronoun = t.word; this.p++; np.end = this.p; return np; }
    }
    if (has(t, "det")) { np.det = L.determiners[t.word]; this.p++; }
    t = this.at();
    if (t && has(t, "number")) { np.count = L.numbers[t.word]; np.plural = true; this.p++; }
    var pendingShade = null;
    while ((t = this.at()) && (has(t, "shade") || has(t, "colour") || has(t, "size") || has(t, "feeling"))) {
      if (has(t, "shade")) { pendingShade = t.word; this.p++; continue; }
      if (has(t, "colour")) np.adjs.push({ type: "colour", value: L.index[t.word].data.colour, shade: pendingShade });
      else if (has(t, "size")) np.adjs.push({ type: "size", value: L.sizes[t.word] });
      else np.adjs.push({ type: "feeling", value: L.feelings[t.word] });
      pendingShade = null;
      this.p++;
    }
    if (pendingShade) np.wholeShade = pendingShade;
    t = this.at();
    if (mode === "part") {
      if (t && has(t, "part")) { np.head = L.parts[t.word]; this.p++; np.end = this.p; return np; }
      this.p = save;
      return null;
    }
    if (t && has(t, "noun")) {
      np.kind = L.nouns[t.word] ? t.word : t.alt;
      if (t.plural) { np.plural = true; if (np.count === 1) np.count = 3; }
      this.p++;
      if (t.possessive) {
        var owned = this.parseNP("part");
        if (owned) this.attachPart(np, owned);
      }
    } else {
      this.p = save;
      return null;
    }
    // part phrases: in a green shirt, with red hair, wearing a hat
    while ((t = this.at()) && L.partPrepositions[t.word]) {
      var save2 = this.p;
      this.p++;
      var inner = this.parseNP("part");
      if (inner) this.attachPart(np, inner);
      else { this.p = save2; break; }
    }
    this.applyOuterAdjectives(np);
    np.end = this.p;
    return np;
  };

  Parser.prototype.attachPart = function (np, inner) {
    var spec = { present: true };
    inner.adjs.forEach(function (a) {
      if (a.type === "colour") { spec.colour = a.value; if (a.shade) spec.shade = a.shade; }
    });
    if (inner.wholeShade && !spec.shade) spec.shade = inner.wholeShade;
    np.parts[inner.head] = spec;
    np.hasPartPhrase = true;
  };

  Parser.prototype.applyOuterAdjectives = function (np) {
    var def = L.nouns[np.kind] || {};
    var bodyPart = def.person || def.monster ? "skin" : def.animal ? "fur" : "body";
    np.adjs.forEach(function (a) {
      if (a.type === "colour") {
        if (!np.parts[bodyPart]) np.parts[bodyPart] = {};
        np.parts[bodyPart].colour = a.value;
        if (a.shade) np.parts[bodyPart].shade = a.shade;
      } else if (a.type === "size") {
        np.scale *= a.value;
      } else if (a.type === "feeling") {
        np.face = a.value;
      }
    });
    if (np.wholeShade) {
      if (!np.parts[bodyPart]) np.parts[bodyPart] = {};
      if (!np.parts[bodyPart].shade) np.parts[bodyPart].shade = np.wholeShade;
    }
  };

  function hasSpec(np) {
    return Object.keys(np.parts).length > 0 || np.scale !== 1 || !!np.face;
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
    var best = null;
    for (var i = 0; i < all.length; i++) {
      var e = all[i];
      if (e.kind !== np.kind) continue;
      if (sizeAdj) {
        var big = sizeAdj.value > 1;
        if ((big && e.scale > 1.1) || (!big && e.scale < 0.9)) return e;
        if (!best) best = e;
        continue;
      }
      return e;
    }
    return best;
  };

  Parser.prototype.findPronoun = function (word) {
    var spec = L.pronouns[word];
    var all = this.known();
    var out = [];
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
      if (spec.all) return all.filter(function (x) { return x.person || x.animal || x.kind === "monster"; });
      if (spec.gender === "m" && e.gender === "m") return [e];
      if (spec.gender === "f" && e.gender === "f") return [e];
      if (spec.thing && !e.person) return [e];
    }
    return out.length ? out : null;
  };

  Parser.prototype.resolveNP = function (np) {
    if (np.resolved) return np.resolved;
    var self = this;
    np.index = this.npCount++;
    var ids = [];
    if (np.pronoun) {
      var found = this.findPronoun(np.pronoun);
      if (!found) {
        if (!this.partial) this.notes.push("I don't know who '" + np.pronoun + "' is yet.");
        np.resolved = [];
        return np.resolved;
      }
      found.forEach(function (e) { self.touch(e); ids.push(e.id); });
      np.resolved = ids;
      return ids;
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
      return ids;
    }
    if (np.det !== "indef" && n === 1) {
      var existing = this.findKind(np);
      if (existing) {
        if (hasSpec(np)) {
          this.spawns.push({ type: "set", id: existing.id, parts: np.parts,
                             scale: np.scale !== 1 ? np.scale : undefined, face: np.face || undefined });
        }
        this.touch(existing);
        np.resolved = [existing.id];
        return np.resolved;
      }
    }
    var def = L.nouns[np.kind];
    for (var j = 0; j < n; j++) {
      var id = this.ctx.nextId ? this.ctx.nextId(np.kind) : np.kind + "_" + np.index + "_" + j;
      this.provisional[np.index + ":" + j] = id;
      this.spawns.push(this.spawnCommand(id, np, group));
      this.local.unshift({ id: id, kind: np.kind, gender: def.gender, person: !!def.person,
                           animal: !!def.animal, scale: np.scale, group: group });
      ids.push(id);
    }
    np.resolved = ids;
    return ids;
  };

  Parser.prototype.spawnCommand = function (id, np, group) {
    return { type: "spawn", id: id, kind: np.kind, parts: np.parts, scale: np.scale,
             face: np.face || undefined, group: group };
  };

  Parser.prototype.collectAdverbs = function (vp) {
    var t;
    while ((t = this.at()) && has(t, "adverb")) { vp.advs.push(t.word); this.p++; }
  };

  Parser.prototype.parseVP = function () {
    var t = this.at();
    if (!t || !has(t, "verb")) return null;
    var vp = { verb: t.word, def: L.verbs[t.word], form: t.form, object: null, pps: [], advs: [], adjs: [], start: this.p };
    this.p++;
    this.collectAdverbs(vp);
    if (vp.def.kind === "be") {
      var pendingShade = null;
      while ((t = this.at()) && (has(t, "size") || has(t, "feeling") || has(t, "colour") || has(t, "shade"))) {
        if (has(t, "shade")) { pendingShade = t.word; this.p++; continue; }
        if (has(t, "size")) vp.adjs.push({ type: "size", value: L.sizes[t.word] });
        else if (has(t, "feeling")) vp.adjs.push({ type: "feeling", value: L.feelings[t.word] });
        else vp.adjs.push({ type: "colour", value: L.index[t.word].data.colour, shade: pendingShade });
        pendingShade = null;
        this.p++;
      }
    }
    if (startsNP(this.at())) {
      var o = this.parseNP("outer");
      if (o) vp.object = o;
    }
    while ((t = this.at()) && has(t, "prep")) {
      var save = this.p;
      this.p++;
      var o2 = this.parseNP("outer");
      if (o2) vp.pps.push({ prep: t.word, np: o2 });
      else { this.p = save; break; }
    }
    this.collectAdverbs(vp);
    vp.end = this.p;
    return vp;
  };

  Parser.prototype.parseSentence = function () {
    var subjects = [];
    var subj = this.parseNP("outer");
    if (subj) {
      subjects.push(subj);
      // "the boy and the dog ...": a group subject
      while (this.at() && this.at().word === "and" && startsNP(this.at(this.p + 1))) {
        var save = this.p;
        this.p++;
        var more = this.parseNP("outer");
        if (!more) { this.p = save; break; }
        subjects.push(more);
      }
    } else if (has(this.at(), "verb")) {
      // imperative: "Jump!" addresses the last actor
      var last = (this.ctx.entities || []).filter(function (e) { return e.person || e.animal || e.kind === "monster"; })[0];
      if (last) subjects.push({ resolved: [last.id], pronoun: "you", index: -1, adjs: [], parts: {}, scale: 1 });
      else if (!this.partial) this.notes.push("Who should do that? Name someone first.");
    }
    var clauses = [];
    var vp = this.parseVP();
    while (vp) {
      clauses.push({ subjects: subjects, vp: vp });
      var t = this.at();
      if (!t || !has(t, "conj")) break;
      var save2 = this.p;
      this.p++;
      if (startsNP(this.at())) {
        var save3 = this.p;
        var ns = this.parseNP("outer");
        if (ns && has(this.at(), "verb")) {
          subjects = [ns];
          vp = this.parseVP();
          continue;
        }
        this.p = save3;
      }
      vp = this.parseVP();
      if (!vp) { this.p = save2; break; }
    }
    return { subjects: subjects, clauses: clauses };
  };

  Parser.prototype.destinationFrom = function (vp) {
    var dest = null;
    for (var i = 0; i < vp.pps.length; i++) {
      var pp = vp.pps[i];
      var ids = this.resolveNP(pp.np);
      if (!dest && destinationPreps[pp.prep] && ids.length) dest = { target: ids[0], prep: pp.prep };
    }
    return dest;
  };

  Parser.prototype.mannerFrom = function (vp) {
    var m = { speed: 1 };
    vp.advs.forEach(function (a) {
      var d = L.adverbs[a] || {};
      if (d.speed) m.speed *= d.speed;
      if (d.face) m.face = d.face;
      if (d.dir) m.dir = d.dir;
      if (d.repeat) m.repeat = true;
      if (d.home) m.home = true;
    });
    return m;
  };

  Parser.prototype.emitClause = function (clause) {
    var self = this;
    var subjIds = [];
    clause.subjects.forEach(function (np) { subjIds = subjIds.concat(self.resolveNP(np)); });
    var vp = clause.vp;
    var objIds = vp.object ? this.resolveNP(vp.object) : [];
    var dest = this.destinationFrom(vp);
    var manner = this.mannerFrom(vp);
    if (this.partial) return;
    if (!subjIds.length) return;
    var items = [];
    var def = vp.def;
    subjIds.forEach(function (id) {
      if (def.kind === "move") {
        if (!dest && objIds.length) dest = { target: objIds[0], prep: "to" };
        var to = dest ? { target: dest.target, prep: dest.prep } : (manner.home ? { home: true } : { dir: manner.dir || "forward" });
        items.push({ type: "move", id: id, gait: def.gait, to: to, speed: manner.speed, face: manner.face });
      } else if (def.kind === "act") {
        if (def.needsObject) {
          var target = objIds[0] || (dest && dest.target) || null;
          if (!target) { self.notes.push("What does it " + vp.verb + "? Say what."); return; }
          items.push({ type: "act", id: id, verb: vp.verb, target: target, speed: manner.speed, face: manner.face });
        } else {
          // an object is optional here (put down the ball, sit on the box)
          items.push({ type: "act", id: id, verb: vp.verb, target: objIds[0] || (dest ? dest.target : null),
                       prep: dest ? dest.prep : null, speed: manner.speed, face: manner.face });
        }
      } else if (def.kind === "be") {
        var set = { type: "set", id: id, parts: {} };
        var any = false;
        var e = self.entityById(id) || {};
        var d2 = L.nouns[e.kind] || {};
        var bodyPart = d2.person || d2.monster ? "skin" : d2.animal ? "fur" : "body";
        vp.adjs.forEach(function (a) {
          any = true;
          if (a.type === "size") set.scale = a.value;
          else if (a.type === "feeling") set.face = a.value;
          else set.parts[bodyPart] = { colour: a.value, shade: a.shade || undefined };
        });
        if (any) items.push(set);
        if (vp.verb === "has" && objIds.length) items.push({ type: "act", id: id, verb: "pick up", target: objIds[0], instant: true });
        if (dest) items.push({ type: "move", id: id, gait: "walk", to: { target: dest.target, prep: dest.prep }, speed: 1 });
      }
    });
    if (!items.length) return;
    var block = items.length > 1 ? { type: "parallel", items: items } : items[0];
    this.actions.push(block);
    if (manner.repeat) this.actions.push(JSON.parse(JSON.stringify(block)));
  };

  Parser.prototype.run = function () {
    var sentence = this.parseSentence();
    var self = this;
    // subjects with no verb still appear ("The boy.")
    sentence.subjects.forEach(function (np) { self.resolveNP(np); });
    sentence.clauses.forEach(function (c) { self.emitClause(c); });
    // whatever is left: things named after a word we do not know still appear
    var leftover = [];
    while (this.p < this.T.length) {
      if (startsNP(this.at())) {
        var np = this.parseNP("outer");
        if (np) { this.resolveNP(np); continue; }
      }
      var t = this.at();
      if (!t.unknown && !has(t, "det")) leftover.push(t.raw);
      this.p++;
    }
    this.T.forEach(function (t) {
      if (t.unknown && self.unknown.indexOf(t.raw) < 0) self.unknown.push(t.raw);
      if (t.corrected) self.corrections.push(t.corrected);
    });
    if (!this.partial && leftover.length && !this.unknown.length) {
      this.notes.push("I did not understand: " + leftover.join(" "));
    }
    return {
      spawns: this.spawns, actions: this.actions, notes: this.notes, unknown: this.unknown,
      corrections: this.corrections, provisional: this.provisional,
      complete: sentence.clauses.length > 0 || sentence.subjects.length > 0
    };
  };

  function parse(text, ctx, options) {
    options = options || {};
    var tokens = classify(text);
    if (options.partial) {
      // the last word is still being typed unless a space or punctuation follows it
      if (tokens.length && !/[\s.!?,]$/.test(text)) tokens.pop();
    }
    tokens = tokens.filter(function (t) { return !has(t, "punct"); });
    var parser = new Parser(tokens, ctx || {}, options);
    return parser.run();
  }

  SM.parser = { parse: parse, classify: classify, tokenize: tokenize, lookup: lookup, editDistance: editDistance };
})();
