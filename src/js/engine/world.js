// The world engine: entities on the stage, the rules, and the tasks that
// carry out commands over time. Knows nothing about drawing.
(function () {
  var SM = globalThis.SM = globalThis.SM || {};
  var L = SM.lexicon, C = SM.colours;
  SM.STAGE = SM.STAGE || { W: 960, H: 420, GROUND: 330 };
  var W = SM.STAGE.W;
  var G = SM.STAGE.GROUND;

  var HALF_WIDTH = { apple: 14, ball: 16, box: 24, rock: 24, flower: 14, tree: 52, house: 72, fence: 62, sun: 30, cloud: 40 };
  var HEIGHT = { box: 36, rock: 28, house: 95, fence: 46, tree: 170, apple: 26, ball: 30, flower: 60, sun: 56, cloud: 44 };

  // People, animals and monsters are creatures: nobody eats them, they
  // only say OUCH, as in 1982. Everything else can be eaten.
  function isCreature(def) { return !!(def && (def.person || def.animal || def.monster)); }

  // What a creature says when something tries to hurt it (Dave, 2026-12-30):
  // OUCH as in 1982, or a line a child can take to heart.
  var HURT_LINES = ["OUCH!", "That is not nice.", "That hurts.", "STOP.", "OUCH!"];
  // Or the creature sees it coming, holds up a hand and stops it first.
  var STOP_LINES = ["Do not do that!", "Do not do that!", "STOP."];
  // verbs that would hurt a creature
  var HURT_VERBS = { eat: 1, bite: 1, zot: 1, kick: 1, cut: 1, cook: 1, break: 1, explode: 1 };
  var SAFE_LINE = "The Story Stage likes everyone to be safe.";
  function pick(list, rnd) { return list[Math.floor(rnd() * list.length)]; }
  // idle habits are tasks too, but they never hold the story up
  function isHabit(task) { return !!task.habit; }
  function notHabit(task) { return !task.habit; }
  // what the story waits for: not habits, not "keeps jumping" in the background (D76)
  function blocking(task) { return !task.habit && !task.background; }
  var SLOTS = [200, 520, 360, 700, 110, 620, 450, 800, 270, 880, 560, 60, 740, 330];
  var SPEED = { walk: 120, run: 260, hop: 150, skip: 170, crawl: 60, tiptoe: 70, sneak: 70, march: 110, roll: 180,
                slide: 160, spin: 140, climb: 60, fly: 220, swim: 130, dive: 200 };
  var MOVE_POSES = { walk: 1, run: 1, hop: 1, skip: 1, crawl: 1, tiptoe: 1, sneak: 1, march: 1, roll: 1, slide: 1,
                     spin: 1, climb: 1, fly: 1, swim: 1, dive: 1 };
  var SOUND_VERBS = { roar: "ROAR!", bark: "WOOF!", meow: "MEOW!", moo: "MOO!" };
  var SIT_POSES = { sit: 1, sleep: 1, lieDown: 1, kneel: 1, hide: 1, swing: 1, ride: 1, melt: 1, frozen: 1 };

  function clampX(x) { return Math.max(30, Math.min(W - 30, x)); }
  function sign(v) { return v > 0 ? 1 : v < 0 ? -1 : 0; }
  function lerp(a, b, k) { return a + (b - a) * k; }

  // D64: the sky has a time of day. "sun" for the sun and the sky words
  // drawn as it (day, sunset, sunrise), "moon" for the moon and the night.
  var SKY_PHASES = ["day", "sunset", "night", "sunrise"];
  function skyBody(e) {
    var def = L.nouns[e.kind] || {};
    if (def.family !== "sky") return null;
    var look = def.drawAs || e.kind;
    if (look === "sun") return "sun";
    if (look === "moon" || e.kind === "night") return "moon";
    return null;
  }
  // where the sun and the moon sit in each phase, and how plainly they show
  var SKY_SPOTS = {
    sun: { day: { y: 70, a: 1 }, sunset: { y: 200, a: 1 }, night: { y: 250, a: 0 }, sunrise: { y: 130, a: 1 } },
    moon: { day: { y: 90, a: 1 }, sunset: { y: 90, a: 1 }, night: { y: 60, a: 1 }, sunrise: { y: 90, a: 1 } }
  };

  function World() { this.reset(); }

  // chance; tests replace it
  World.prototype.random = function () { return Math.random(); };
  World.prototype.settings = function () { return SM.settings || {}; };

  // Skin and hair tones for people, drawn at random so the children on the
  // stage are not white by default (Dave, 2026-12-30). Each named colour is
  // in the natural palettes; a colour the child types always wins.
  var SKIN_TONES = ["pale", "light", "tan", "brown", "dark", "black"];
  var HAIR_FOR = { pale: ["blonde", "brown", "red", "black", "ginger"], light: ["blonde", "brown", "auburn", "black"],
                   tan: ["brown", "black", "auburn"], brown: ["black", "brown"], dark: ["black", "brown"], black: ["black"] };
  var GARMENT_PARTS = { shirt: 1, pants: 1, dress: 1, hat: 1, shoes: 1, coat: 1, scarf: 1, gloves: 1, glasses: 1, cape: 1 };

  World.prototype.reset = function (clearTones) {
    if (clearTones || !this.tones) this.tones = {};
    this.entities = [];
    this.queue = [];
    this.loops = [];
    this.running = [];
    this.particles = [];
    this.bubbles = [];
    this.rules = [];
    this.ruleNo = 0;        // D79: standing rules are numbered as they come
    this.time = 0;
    this.order = 0;
    this.onSentence = null;
    this.sentenceNo = 0;    // how many sentences have started playing
    this.sounds = [];       // stings for the sound module to play, oldest first
    this.eatStreak = null;  // { id, count, sentence }: the same eater, sentence after sentence
    this.idleFor = 0;       // seconds since the stage last had a command to play
    this.streaks = {};      // "id key" -> { count, sentence }: the same thing done sentence after sentence (D53 group 15)
    this.shakeUntil = 0;    // the ground shakes until this time (a giant's stomp)
    this.ruts = [];         // { x0, x1, depth }: paths worn by running back and forth
    this.piles = {};        // id -> { x, letters }: letters that fell out of a repeated word
    this.notes = [];
    this.weather = null;
    this.night = false;
    this.sky = "day";        // day | sunset | night | sunrise (D64)
    this.skyFrom = "day";    // the phase the sky is fading from
    this.skyK = 1;           // 0..1, how far the fade has got
    this.placeName = null;   // the whole scene (D74): null for the plain stage, or a name in PLACES
    this.placeFrom = null;   // the place the backdrop is fading from
    this.placeK = 1;         // 0..1, how far that fade has got
    this.lastBlock = null;
    this.flash = 0;
  };

  World.prototype.get = function (id) {
    for (var i = 0; i < this.entities.length; i++) if (this.entities[i].id === id && this.entities[i].alive) return this.entities[i];
    return null;
  };

  // most recently touched first; the shape the parser expects
  World.prototype.alive = function () {
    var self = this;
    return this.entities.filter(function (e) { return e.alive; })
      .sort(function (a, b) { return b.lastTouched - a.lastTouched; })
      .map(function (e) {
        var words = {};
        var has = [];
        Object.keys(e.specs).forEach(function (p) {
          if (e.specs[p].colour) words[p] = e.specs[p].colour;
          if (e.specs[p].present) has.push(p);
        });
        // order: when it came on the stage, for "the first dog" and "the last one" (D72)
        // face, holds and heldBy: for "the girl who is happy", "the girl holding the kite" (D78)
        var held = e.held ? self.get(e.held) : null, holder = e.heldBy ? self.get(e.heldBy) : null;
        return { id: e.id, kind: e.kind, gender: e.def.gender, person: !!e.def.person, animal: !!e.def.animal,
                 monster: !!e.def.monster, scale: e.scale, group: e.group, isMe: !!e.isMe, colourWords: words,
                 has: has, order: self.entities.indexOf(e), face: e.face || null,
                 holds: held ? held.kind : null, heldBy: holder ? holder.id : null, heldByKind: holder ? holder.kind : null,
                 // what it holds, for "The dog drops it." (D81)
                 held: e.held || null,
                 ownedBy: e.owner || null };
      });
  };

  // ---------- sizes ----------

  // Sizes of the rig families at scale 1, half width and height.
  var RIG_SIZE = { biped: [24, 135], quadruped: [40, 72], bird: [18, 40], swimmer: [28, 30],
                   crawler: [40, 14], octopus: [30, 50], spider: [24, 20] };
  var ANIMAL_RIGS = { bird: 1, swimmer: 1, crawler: 1, octopus: 1, spider: 1 };
  // a thing's drawn size: its own sprite's, or that of the core thing a pack thing is drawn as
  function spriteDims(kind) {
    if (!SM.spriteDims) return null;
    if (SM.spriteDims[kind]) return SM.spriteDims[kind];
    var def = L.nouns[kind];
    return def && def.drawAs ? SM.spriteDims[def.drawAs] : null;
  }
  function sizeMul(e) { return (e.def && e.def.size && e.family !== "prop" && e.family !== "scenery" && e.family !== "vehicle" && e.family !== "sky") ? e.def.size : 1; }
  World.prototype.halfWidth = function (e) {
    if (ANIMAL_RIGS[e.family] && SM.rigs && SM.rigs.animalSize) {
      var asz = SM.rigs.animalSize(e);
      if (asz && asz.hw) return asz.hw;
    }
    var base = HALF_WIDTH[e.kind] || (RIG_SIZE[e.family] ? RIG_SIZE[e.family][0] * sizeMul(e) : 0);
    if (!base) { var dims = spriteDims(e.kind); base = dims && dims.hw ? dims.hw : 20; }
    return base * e.scale * (e.def && e.def.widthMul || 1) * (e.wide || 1);
  };
  World.prototype.height = function (e) {
    if (ANIMAL_RIGS[e.family] && SM.rigs && SM.rigs.animalSize) {
      var asz = SM.rigs.animalSize(e);
      if (asz && asz.h) return asz.h;
    }
    if (e.family === "biped") return 135 * e.scale * (e.def.heightMul || 1);
    if (RIG_SIZE[e.family]) return RIG_SIZE[e.family][1] * e.scale * (e.def.heightMul || 1) * sizeMul(e);
    var base = HEIGHT[e.kind];
    if (!base) { var dims = spriteDims(e.kind); base = dims && dims.h ? dims.h : 30; }
    var h = base * e.scale;
    if (e.state && e.state.melted) h *= 0.3;
    return h;
  };
  // where something sits on this thing (a chair's seat, a horse's back)
  World.prototype.seatHeight = function (e) {
    var dims = spriteDims(e.kind);
    if (dims && dims.seat) return dims.seat * e.scale;
    if (e.family === "quadruped" || ANIMAL_RIGS[e.family]) return this.height(e) * 0.85;
    return this.height(e);
  };
  World.prototype.canFly = function (e) {
    var d = e.def || {};
    var feats = d.features || [];
    return !!(d.flies || feats.indexOf("wings") >= 0 || e.family === "bird" || (e.present && e.present.cape) ||
              e.kind === "balloon" || e.kind === "kite" || e.kind === "plane" || e.kind === "rocket" || e.family === "sky" ||
              (e.held && this.get(e.held) && this.get(e.held).kind === "balloon"));
  };
  // a pack creature that lives in water (fish, octopuses, the mermaid, the
  // sea serpent): on a stage with no water it wishes for a pond on arrival
  function waterDweller(def, kind) {
    if (!def || !def.swims || !isCreature(def)) return false;
    var inPack = Object.keys((SM.data && SM.data.packs) || {}).some(function (name) { return !!(SM.data.packs[name].nouns || {})[kind]; });
    if (!inPack) return false;
    return def.family === "swimmer" || def.family === "octopus" || (def.features || []).indexOf("tail") >= 0 || def.seaDweller === true;
  }
  World.prototype.canSwim = function (e) {
    var d = e.def || {};
    return !!(d.swims || e.family === "swimmer" || d.water || e.kind === "duck" || e.kind === "frog" || e.kind === "boat" || e.kind === "ship");
  };

  // ---------- placing ----------

  World.prototype.place = function (e) {
    var self = this;
    if (e.family === "sky") {
      var skies = this.entities.filter(function (o) { return o.alive && o.family === "sky" && o !== e; });
      var sunMoon = skyBody(e) === "sun" || e.kind === "moon";
      e.x = sunMoon ? 860 : 160 + (skies.length * 120) % 680;
      e.skyY = sunMoon ? 70 : e.kind === "rainbow" ? 120 : 60 + (skies.length % 2) * 30;
      if (skyBody(e)) { var spot = SKY_SPOTS[skyBody(e)][this.sky]; e.skyY = spot.y; e.alpha = spot.a; }
      return;
    }
    var others = this.entities.filter(function (o) { return o.alive && o !== e && o.family !== "sky" && !o.heldBy; });
    var hw = this.halfWidth(e);
    // places something is walking to are taken too
    var goals = this.running.map(function (task) { return task.goalX; }).filter(function (x) { return typeof x === "number"; });
    for (var i = 0; i < SLOTS.length; i++) {
      var x = SLOTS[i];
      var free = true;
      for (var j = 0; j < others.length; j++) {
        if (Math.abs(others[j].x - x) < hw + self.halfWidth(others[j]) + 18) { free = false; break; }
      }
      for (var g = 0; free && g < goals.length; g++) if (Math.abs(goals[g] - x) < hw + 40) free = false;
      if (free) { e.x = x; e.facing = x > W / 2 ? -1 : 1; return; }
    }
    e.x = 80 + this.random() * (W - 160);
    e.facing = e.x > W / 2 ? -1 : 1;
  };

  World.prototype.partKind = function (part) {
    if (part === "skin" || part === "hair" || part === "fur") return part;
    return "other";
  };

  World.prototype.recolour = function (e) {
    var self = this;
    var defaults = e.def.defaults || {};
    var names = {};
    Object.keys(defaults).forEach(function (p) { names[p] = defaults[p]; });
    Object.keys(e.specs).forEach(function (p) { if (!(p in names)) names[p] = null; });
    e.colours = {};
    e.present = {};
    Object.keys(names).forEach(function (part) {
      var spec = e.specs[part] || {};
      var kind = self.partKind(part);
      var base = null;
      if (spec.colour) base = C.resolve(spec.colour, spec.shade, kind);
      // "a pale girl", "a dark boy": the shade word alone names a skin tone
      if (!base && kind === "skin" && spec.shade && !spec.colour && C.naturalSkin[spec.shade]) base = C.naturalSkin[spec.shade];
      if (!base) {
        var d = names[part];
        // the drawn tone stands in for the default skin and hair
        if (e.tone && (part === "skin" || part === "hair") && d && !spec.colour && (e.def.features || []).indexOf("greyHair") < 0) d = e.tone[part];
        if (d) {
          base = (kind === "skin" && C.naturalSkin[d]) || (kind === "hair" && C.naturalHair[d]) ||
                 (kind === "fur" && C.naturalFur[d]) || C.cartoon[d] || d;
          if (spec.shade) base = C.applyShade(base, spec.shade);
        } else if (spec.present) {
          // a part the child named that has no default colour: a hat
          base = spec.colour ? C.resolve(spec.colour, spec.shade, kind) : C.applyShade(C.cartoon.red, spec.shade);
        }
      }
      if (base) e.colours[part] = base;
      e.present[part] = !!(names[part] || spec.present || spec.colour) && !spec.removed;
    });
  };

  World.prototype.spawn = function (cmd) {
    var def = L.nouns[cmd.kind];
    if (!def) return null;
    var e = this.get(cmd.id);
    if (e && e.kind !== cmd.kind) { this.remove(e.id); e = null; }
    if (!e) {
      e = { id: cmd.id, kind: cmd.kind, def: def, family: def.family, x: 0, y: 0, facing: 1, scale: 1,
            specs: {}, colours: {}, pose: "stand", phase: 0, held: null, heldBy: null, alive: true,
            face: "neutral", alpha: 1, group: cmd.group, appearT: this.time, lastTouched: this.order++,
            blinkUntil: 0, eatK: 0, onTop: null, inside: null, riding: null, state: {}, pattern: null,
            isMe: !!cmd.isMe, animate: false, hidden: false, hover: false, name: null };
      if (def.family === "part") return null;
      this.entities.push(e);
      e.scale = cmd.scale || 1;
      if (cmd.states) Object.keys(cmd.states).forEach(function (s) { e.state[s] = true; });
      if (def.person && !def.monster) this.pickTone(e);
      this.place(e);
      if (def.weather) this.setWeather(def.weather);
      if (def.time) this.setSky(def.time);
      if (def.water) e.animate = false;
      if (def.party || def.bully || def.hardToFind || def.lunchLady) this.friendArrives(e);
      if (waterDweller(def, cmd.kind) && !this.underSea() && !this.entities.some(function (o) { return o.alive && o.def.water; })) this.running.push(this.wishForWaterTask(e));
    }
    // D80: "A cat sits on the table.": a new thing starts in its spot, once what it is at is here too
    if (cmd.at && JSON.stringify(cmd.at) !== e.placedKey) { e.placedKey = JSON.stringify(cmd.at); e.pendingAt = cmd.at; }
    this.applySpec(e, cmd);
    this.placePending();
    return e;
  };

  // D80: a free spot on one side of the stage, a step further in for each thing already there
  World.prototype.sideSpot = function (e, side) {
    var self = this, x = side === "left" ? 120 : W - 120, step = side === "left" ? 70 : -70;
    for (var k = 0; k < 5; k++) {
      var taken = this.entities.some(function (o) { return o.alive && o !== e && !o.onTop && o.family !== "sky" && Math.abs(o.x - x) < 40 && !self.running.some(function (task) { return task.e === o; }); });
      if (!taken) break;
      x += step;
    }
    return x;
  };

  World.prototype.placePending = function () {
    var self = this;
    this.entities.forEach(function (ent) {
      var at = ent.pendingAt;
      if (!at || !ent.alive) return;
      if (at.target && !(self.get(at.target) && self.get(at.target).alive)) return;
      if (at.other && !(self.get(at.other) && self.get(at.other).alive)) return;
      ent.pendingAt = null;
      if (!self.running.some(function (task) { return task.e === ent; })) self.placeAt(ent, at);
    });
  };

  // D80: put a thing straight into its spot: a side of the stage, on top of (the top of a
  // stack), inside, under or behind, hovering over, between, or beside another thing
  World.prototype.placeAt = function (e, at) {
    if (at.side) { e.x = this.sideSpot(e, at.side); e.facing = at.side === "left" ? 1 : -1; return; }
    var target = this.get(at.target);
    if (!target || !target.alive || target === e) return;
    var other = at.other ? this.get(at.other) : null;
    var prep = at.prep;
    if ((prep === "over" || prep === "above") && target.family !== "sky" && this.canFly(e)) {
      e.x = target.x; e.y = -(this.height(target) + 30); e.hover = true; this.setPose(e, "fly"); return;
    }
    // on a stack of things: on the top thing (two cats on a box sit side by side on it, not on each other)
    if (SETTLE_ON[prep] && target.family !== "sky") {
      for (var guard = 0; guard < 20; guard++) {
        var above = this.entities.filter(function (o) { return o.alive && o !== e && o.onTop === target.id && !isCreature(o.def); })[0];
        if (!above) break;
        target = above;
      }
    }
    if (target === e) return;
    if (!this.settleAt(e, target, prep)) {
      var side = e.x >= target.x ? 1 : -1;
      e.x = this.standingX(e, target, prep, side, other);
    }
    if (Math.abs(target.x - e.x) > 2) e.facing = target.x >= e.x ? 1 : -1;
  };

  // The same tone every time this thing appears, so a replay looks the same;
  // "I" and "me" share one tone for the whole story.
  World.prototype.pickTone = function (e) {
    var key = e.isMe ? "me" : e.id;
    var tone = this.tones[key];
    if (!tone) {
      var skin = SKIN_TONES[Math.floor(this.random() * SKIN_TONES.length)];
      var hairs = HAIR_FOR[skin];
      tone = { skin: skin, hair: hairs[Math.floor(this.random() * hairs.length)] };
      this.tones[key] = tone;
    }
    e.tone = tone;
  };

  // Putting on one garment takes off what it replaces: a dress covers shirt
  // and pants, a shirt or pants replace a dress (a skirt keeps the shirt).
  World.prototype.garmentRules = function (e, part, spec) {
    if (!GARMENT_PARTS[part] || spec.removed) return;
    var specs = e.specs;
    function off(p) { specs[p] = { removed: true, present: false }; }
    if (part === "dress" && spec.style !== "skirt") { off("shirt"); off("pants"); }
    if (part === "dress" && spec.style === "skirt") { off("pants"); if (!(specs.shirt && !specs.shirt.removed) && !(e.def.defaults || {}).shirt) specs.shirt = { present: true, colour: "white" }; }
    if (part === "shirt" || part === "pants") {
      if (specs.dress && !specs.dress.removed && specs.dress.style !== "skirt") off("dress");
      else if ((e.def.defaults || {}).dress && !specs.dress) off("dress");
      var skirtOn = specs.dress && !specs.dress.removed && specs.dress.style === "skirt";
      if (part === "shirt" && !skirtOn && !(specs.pants && !specs.pants.removed) && !(e.def.defaults || {}).pants) specs.pants = { present: true, colour: "blue" };
      if (part === "pants" && !(specs.shirt && !specs.shirt.removed) && !(e.def.defaults || {}).shirt) specs.shirt = { present: true, colour: "white" };
    }
  };

  World.prototype.applySpec = function (e, cmd) {
    var self = this;
    if (cmd.parts) {
      Object.keys(cmd.parts).forEach(function (p) {
        var s = cmd.parts[p];
        var cur = e.specs[p] || {};
        if (s.colour) cur.colour = s.colour;
        if (s.shade) cur.shade = s.shade;
        if (s.present) { cur.present = true; cur.removed = false; }
        if (s.size) cur.size = s.size;
        if (s.pattern) cur.pattern = s.pattern;
        if (s.style !== undefined) cur.style = s.style;
        if (cmd.negate && GARMENT_PARTS[p]) { cur.removed = true; cur.present = false; }
        e.specs[p] = cur;
        if (s.present || s.colour) self.garmentRules(e, p, cur);
      });
    }
    if (cmd.scale && cmd.type === "set") this.growTo(e, cmd.scale, !!cmd.animate);
    else if (cmd.scale && cmd.scale !== 1) e.scale = cmd.scale;
    if (cmd.face) e.face = cmd.negate ? "neutral" : cmd.face;
    if (cmd.pattern) e.pattern = cmd.negate ? null : cmd.pattern;
    if (cmd.states) Object.keys(cmd.states).forEach(function (s) { e.state[s] = !cmd.negate; self.applyState(e, s, !cmd.negate); });
    this.recolour(e);
    e.lastTouched = this.order++;
  };

  // a state word with a look or a behaviour of its own
  World.prototype.applyState = function (e, state, on) {
    if (!on) { if (e.pose === "frozen" || e.pose === "shiver") this.setPose(e, "stand"); return; }
    switch (state) {
      case "frozen": this.setPose(e, "frozen"); e.face = "surprised"; break;
      case "cold": this.setPose(e, "shiver"); e.face = "scared"; break;
      case "hot": e.face = "sleepy"; this.setPose(e, "wave"); break;
      case "sick": e.face = "sad"; this.setPose(e, "lieDown"); break;
      case "old": e.specs.hair = { colour: "grey" }; e.slow = true; break;
      case "hungry": e.face = "sad"; this.lookAtFood(e); break;
      case "invisible": e.state.invisible = true; break;
      case "strong": e.strong = true; break;
      case "fast": e.quick = 1.8; break;
      case "slow": e.quick = 0.5; break;
    }
  };

  World.prototype.lookAtFood = function (e) {
    var food = this.entities.filter(function (o) { return o.alive && o.def.edible; })[0];
    if (food) e.facing = food.x >= e.x ? 1 : -1;
  };

  World.prototype.growTo = function (e, scale, animated) {
    if (animated) { e.growFrom = e.scale; e.growTo = scale; e.growK = 0; }
    else e.scale = scale;
  };

  World.prototype.sting = function (name) { this.sounds.push(name); };
  World.prototype.surprises = function () { return this.settings().surprises !== false; };

  // ---------- surprises: rewards for doing the same thing again and again ----------

  // "The dog eats the cake." sentence after sentence: the eater gets wider each
  // time; the tenth in a row sends it off round the stage like a let-go balloon,
  // shrinking back to normal, to land where it started (D51).
  World.prototype.fedAgain = function (e) {
    var streak = this.eatStreak;
    if (streak && streak.id === e.id && streak.sentence === this.sentenceNo) return 0;   // two things in one sentence count once
    if (streak && streak.id === e.id && streak.sentence === this.sentenceNo - 1) { streak.count++; streak.sentence = this.sentenceNo; }
    else this.eatStreak = streak = { id: e.id, count: 1, sentence: this.sentenceNo };
    if (!this.surprises() || streak.count < 2) return streak.count;
    if (streak.count >= 10) { this.eatStreak = null; this.running.push(this.balloonTask(e)); return streak.count; }
    e.wideTo = 1 + 0.16 * (streak.count - 1);
    if (streak.count >= 7) e.face = "surprised";
    return streak.count;
  };

  World.prototype.balloonTask = function (e) {
    var self = this;
    var x0 = e.x, wide0 = e.wide || 1, t0 = this.time, T = 3.4;
    var reach = Math.min(x0 - 40, W - 40 - x0, W * 0.42);
    e.inFlight = true; e.wideTo = undefined; e.face = "surprised";
    this.release(e);
    this.setPose(e, "spin");
    this.sting("raspberry");
    this.bubble(e, "Pfffft!", 1.2, "big");
    return {
      e: e, keepOnRemove: true,
      update: function (dt) {
        var k = Math.min(1, (self.time - t0) / T);
        var arc = Math.sin(k * Math.PI);
        e.x = clampX(x0 + Math.sin((self.time - t0) * 3.7) * reach * arc);
        e.y = -Math.min(260, G * 0.7) * arc + 18 * Math.sin((self.time - t0) * 17) * (1 - k);
        e.wide = lerp(wide0, 1, k);
        e.spin = (e.spin || 0) + 900 * dt * (1 - k * 0.5);
        e.facing = Math.cos((self.time - t0) * 3.7) >= 0 ? 1 : -1;
        if (k >= 1) {
          e.inFlight = false; e.x = x0; e.y = 0; e.wide = 1; e.spin = 0;
          self.setPose(e, "stand"); e.face = "silly";
          self.puff(e.x, G - self.height(e) / 2);
          self.sting("thud");
          return true;
        }
        return false;
      }
    };
  };

  // Keep-doing-it rewards (D53 group 15): the same actor doing the same thing
  // sentence after sentence. Returns how many sentences in a row, counting a
  // sentence once however many times it repeats inside. 1 when Surprises is off.
  World.prototype.again = function (e, key) {
    if (!this.surprises()) return 1;
    if (!this.streaks) this.streaks = {};
    var id = e.id + " " + key, streak = this.streaks[id];
    if (streak && streak.sentence === this.sentenceNo) return streak.count;
    if (streak && streak.sentence === this.sentenceNo - 1) { streak.count++; streak.sentence = this.sentenceNo; }
    else this.streaks[id] = streak = { count: 1, sentence: this.sentenceNo };
    return streak.count;
  };
  World.prototype.endStreak = function (e, key) { if (this.streaks) delete this.streaks[e.id + " " + key]; };

  // the tenth shrink: crumb-sized, an ant walks in, carries it to the edge of
  // the stage, and it pops back to its own size there, waving its thanks
  World.prototype.antTask = function (e) {
    var self = this;
    var ant = this.spawn({ type: "spawn", id: "ant_" + (this.order++), kind: "ant", parts: {}, scale: 1 });
    if (!ant) return { update: function () { return true; } };
    var edge = e.x < W / 2 ? 30 : W - 30, phase = 0, t0 = this.time;
    ant.x = edge; ant.y = 0; ant.facing = e.x >= edge ? 1 : -1;
    this.setPose(ant, "walk");
    return {
      e: ant, keepOnRemove: true,
      update: function (dt) {
        if (!ant.alive) return true;
        if (phase === 2) { if (self.time - t0 > 1.4) { self.puff(ant.x, G - 8); self.remove(ant.id); return true; } return false; }
        var goal = phase === 0 ? e.x : edge;
        var dx = goal - ant.x;
        if (Math.abs(dx) < 3) {
          if (phase === 0) { if (e.alive) self.attach(ant, e); phase = 1; }
          else {
            phase = 2; t0 = self.time;
            self.setPose(ant, "stand");
            if (e.alive) {
              self.release(e); self.growTo(e, 1, true); self.puff(e.x, G - 20);
              self.setPose(e, "wave"); e.catchUntil = self.time + 1.2; e.face = "happy";
              self.bubble(e, "Thank you!", 2.2);
            }
            ant.facing = e.x >= ant.x ? 1 : -1;
          }
          return false;
        }
        ant.facing = dx > 0 ? 1 : -1;
        ant.x += sign(dx) * Math.min(Math.abs(dx), 110 * dt);
        ant.phase += dt * 5;
        return false;
      }
    };
  };

  // the tenth shout: a blast that lifts every hat, bowls the others over and
  // bends the trees; the shouter is left hoarse (the next line is a whisper)
  World.prototype.blastTask = function (e) {
    var self = this, t0 = this.time, blown = [];
    this.sting("blast");
    this.entities.forEach(function (o) {
      if (!o.alive || o === e || o.heldBy || o.family === "sky") return;
      var away = o.x >= e.x ? 1 : -1;
      if (o.family === "scenery") { blown.push(o); return; }
      var hat = self.takeOff(o, "hat");
      if (hat) { hat.x = o.x; hat.y = -self.height(o); self.running.push(self.arcTask(hat, clampX(o.x + away * 120), 0, 0.8, 60, null)); }
      if (!o.onTop && !o.inFlight) o.y = Math.min(o.y || 0, -24);
      if (isCreature(o.def)) o.face = "surprised";
    });
    return {
      e: e, keepOnRemove: true,
      update: function () {
        var k = Math.min(1, (self.time - t0) / 1.2);
        blown.forEach(function (o) { o.sway = k < 1 ? Math.sin((self.time - t0) * 9) * 10 * (1 - k) : 0; });
        return k >= 1;
      }
    };
  };

  // a repeated word: its letters fall out of the bubble and pile up on the ground
  World.prototype.dropLetters = function (e, text) {
    var chars = text.replace(/\s+/g, "").split(""), self = this;
    var top = G - this.height(e) - 20 + (e.y || 0);
    chars.forEach(function (ch, idx) {
      self.particles.push({ kind: "letter", ch: ch, owner: e.id, x: e.x + (idx - chars.length / 2) * 9, y: top,
                            vx: (self.random() - 0.5) * 30, vy: 0, age: 0, life: 4, hue: self.random() });
    });
  };

  // the tenth time: the pile of letters flies at the speaker and bowls it over
  World.prototype.pileTopple = function (e) {
    var self = this, t0 = this.time, pile = this.piles[e.id];
    if (!pile) return { update: function () { return true; } };
    pile.letters.forEach(function (ch, idx) {
      self.particles.push({ kind: "letter", ch: ch, topple: true, x: pile.x + (idx % 4 - 1.5) * 13, y: G - 6 - Math.floor(idx / 4) * 12,
                            vx: (e.x - pile.x) * 1.6 + (self.random() - 0.5) * 40, vy: -170 - self.random() * 60, age: 0, life: 0.75 });
    });
    delete this.piles[e.id];
    return {
      e: e, keepOnRemove: true,
      update: function () {
        var el = self.time - t0;
        if (el > 0.5 && !this.hit) {
          this.hit = true;
          self.setPose(e, "fall"); e.fallUntil = self.time + 1.2; e.face = "surprised";
          self.bubble(e, "Oof!", 1.4); self.sting("thud");
        }
        return el > 1.4;
      }
    };
  };

  // the tenth spin in a row drills into the ground to the waist; a pause, then it climbs out
  World.prototype.drillTask = function (e) {
    var self = this, t0 = this.time, lastDirt = 0;
    if (e.heldBy) this.release(e);
    this.setPose(e, "spin"); e.face = "silly"; e.inFlight = true;
    return {
      e: e, keepOnRemove: true,
      update: function (dt) {
        var el = self.time - t0;
        if (el < 1.8) {
          e.spin = (e.spin || 0) + dt * 900 * e.facing;
          e.sunk = Math.min(0.5, Math.max(0, (el - 0.6) / 1.2) * 0.5);
          if (el > 0.6 && el - lastDirt > 0.15) { lastDirt = el; self.spray("dirt", e.x, G - 6, 3, 30, 90); }
        } else if (el < 2.6) {
          if (e.pose !== "stand") { self.setPose(e, "stand"); e.spin = 0; self.bubble(e, "Hmm.", 1.0); }
        } else if (el < 3.3) {
          if (e.pose !== "climb") self.setPose(e, "climb");
          e.sunk = 0.5 * (1 - (el - 2.6) / 0.7);
        } else {
          e.sunk = 0; e.inFlight = false; self.setPose(e, "stand"); e.face = "happy"; self.puff(e.x, G - 10);
          return true;
        }
        return false;
      }
    };
  };

  // the tenth throw or kick of the same thing: it sails off the top of the
  // stage and comes back a while later wearing a small satellite dish
  World.prototype.satelliteTask = function (thing, thrower) {
    var self = this, t0 = this.time, x0 = thing.x, y0 = thing.y || 0, top = -(G + 160);
    thing.inFlight = true; thing.offTop = false;
    return {
      e: thing, keepOnRemove: true,
      update: function () {
        var el = self.time - t0;
        if (el < 0.8) { var k = el / 0.8; thing.y = lerp(y0, top, k * k); thing.x = x0 + thrower.facing * 60 * k; if (el > 0.3) thing.offTop = true; }
        else if (el < 1.8) { thing.y = top; }
        else if (el < 2.8) { var kd = (el - 1.8) / 1.0; thing.y = lerp(top, 0, kd * kd); thing.x = lerp(x0 + thrower.facing * 60, x0, kd); if (thing.y > -(G * 0.55)) thing.offTop = false; thing.dish = true; }
        else {
          thing.y = 0; thing.inFlight = false; thing.offTop = false;
          self.puff(thing.x, G - 8); self.sting("thud");
          if (thrower.alive) { thrower.face = "surprised"; self.bubble(thrower, "Huh?", 1.2); }
          return true;
        }
        return false;
      }
    };
  };

  // the tenth hug of the same friend: the two of them float up on hearts and drift down again
  World.prototype.floatTask = function (a, b) {
    var self = this, t0 = this.time, pair = [a, b];
    pair.forEach(function (m) { m.inFlight = true; });
    return {
      e: a, keepOnRemove: true,
      update: function () {
        var el = self.time - t0, y;
        if (el < 1.2) y = -70 * (el / 1.2);
        else if (el < 2.0) y = -70 + Math.sin(el * 4) * 3;
        else if (el < 3.0) y = -70 * (1 - (el - 2.0) / 1.0);
        else {
          pair.forEach(function (m) { m.y = 0; m.inFlight = false; if (m.alive) { self.setPose(m, "stand"); m.face = "happy"; } });
          self.puff((a.x + b.x) / 2, G - 10);
          return true;
        }
        pair.forEach(function (m) { m.y = y; });
        if (Math.floor(el * 4) !== Math.floor((el - 1 / 60) * 4)) self.hearts((a.x + b.x) / 2, G + y - self.height(a) * 0.5, 2);
        return false;
      }
    };
  };

  // A rut wears into the ground where something runs back and forth.
  World.prototype.rutBetween = function (xa, xb) {
    var x0 = Math.min(xa, xb), x1 = Math.max(xa, xb);
    var rut = this.ruts.filter(function (r0) { return Math.abs(r0.x0 - x0) < 40 && Math.abs(r0.x1 - x1) < 40; })[0];
    if (rut) rut.depth = Math.min(8, rut.depth + 1);
    else this.ruts.push({ x0: x0, x1: x1, depth: 1 });
  };

  // Everything stacked above the bottom holder of e's chain, bottom first.
  World.prototype.stackOf = function (e) {
    var bottom = e, guard = 0, holder;
    while (bottom.heldBy && (holder = this.get(bottom.heldBy)) && guard++ < 40) bottom = holder;
    var list = [bottom], cur = bottom, next;
    while (cur.held && (next = this.get(cur.held)) && list.length < 40) { cur = next; list.push(cur); }
    return list;
  };

  // Towers (D54): nine things up, they sway, lose their balance and come down
  // in a heap of dust, then get up, brush each other off and talk it over.
  World.prototype.toppleTask = function (stack) {
    var self = this, t0 = this.time, bottom = stack[0], phase = 0;
    var LINES = ["Ouch!", "Are you okay?", "I'm okay.", "Let's not do that again."];
    stack.forEach(function (m) { if (isCreature(m.def)) m.face = "scared"; });
    this.bubble(stack[stack.length - 1], "Whoa!", 1.6);
    return {
      e: bottom, keepOnRemove: true,
      update: function () {
        var el = self.time - t0;
        if (phase === 0) {
          var k = Math.min(1, el / 2.5);
          stack.forEach(function (m, idx) { m.sway = Math.sin(el * (3 + idx * 0.4)) * 14 * k * (idx / stack.length); });
          if (el >= 2.5) {
            phase = 1;
            stack.forEach(function (m, idx) {
              m.sway = 0; m.held = null;
              if (idx > 0) { m.heldBy = null; m.overhead = false; m.heldY = undefined; m.onTop = null; m.y = -(idx * 26); }
              m.x = clampX(bottom.x + (self.random() - 0.5) * 220 + (idx % 2 ? 1 : -1) * idx * 9);
              m.inFlight = false; m.hover = false;
              self.setPose(m, "fall"); m.fallUntil = self.time + 1.6;
              if (isCreature(m.def)) m.face = "surprised";
            });
            for (var i = 0; i < 12; i++) self.puff(bottom.x + (self.random() - 0.5) * 260 + (i - 6) * 18, G - 10 - self.random() * 40);
            self.sting("thud");
          }
        } else if (phase === 1 && el > 4.2) {
          phase = 2;
          var said = 0;
          stack.forEach(function (m, idx) {
            if (!m.alive || !isCreature(m.def)) return;
            self.setPose(m, "bend"); self.puff(m.x, G - 14); m.face = "happy";
            if (said < LINES.length && idx % 2 === 0) self.bubble(m, LINES[said++], 2.0);
          });
        } else if (phase === 2 && el > 5.4) {
          stack.forEach(function (m) { if (m.alive && m.pose === "bend") self.setPose(m, "stand"); });
          return true;
        }
        return false;
      }
    };
  };

  World.prototype.remove = function (id, how) {
    var e = this.get(id);
    if (!e) return;
    e.alive = false;
    e.gone = how || "gone";
    if (e.held) { var h = this.get(e.held); if (h) { h.heldBy = null; h.y = 0; } }
    if (e.heldBy) { var o = this.get(e.heldBy); if (o && o.held === id) o.held = null; }
    var self = this;
    this.entities.forEach(function (r) {
      if (r.onTop === id) { r.onTop = null; r.y = 0; }
      if (r.inside === id) r.inside = null;
      if (r.riding === id) r.riding = null;
      if (r.following === id) r.following = null;
      if (r.fleeing === id) r.fleeing = null;
      if (r.behind === id) r.behind = null;
    });
    this.running = this.running.filter(function (task) { return !(task.e === e && task.keepOnRemove !== true); });
  };

  // style (D75) is how the words are said: ask, tell, answer, shout, cheer,
  // whisper, mumble, sing, cry, laugh, growl, think, wonder or chat; it picks
  // the bubble's shape and the voice. picture is a thing drawn small inside
  // a thought cloud (World.prototype.sketch); it is never on the stage.
  World.prototype.bubble = function (e, text, seconds, size, style, picture) {
    // D81: "barks loudly", "whispers quietly": the words are as big as the voice
    if (e.manner === "loudly" && (!size || size === "normal" || size === "small")) size = "big";
    else if (e.manner === "quietly" && (!size || size === "normal" || size === "big")) size = "small";
    this.bubbles = this.bubbles.filter(function (b) { return b.id !== e.id; });
    this.bubbles.push({ id: e.id, text: text, until: this.time + (seconds || 1.6), born: this.time, size: size || "normal",
                        style: style || null, picture: picture || null });
    if (this.onBubble) this.onBubble(e, text, style || null);
  };

  // D75: a thing as it would look on the stage, made only to be drawn in a
  // thought cloud: never added to the entities, never touched by the world.
  World.prototype.sketch = function (kind, parts, scale) {
    var def = L.nouns[kind];
    if (!def || def.family === "part") return null;
    var e = { id: "thought_" + kind.replace(/\s+/g, "_"), kind: kind, def: def, family: def.family, x: 0, y: 0, facing: 1,
              scale: scale || 1, specs: {}, colours: {}, pose: "stand", phase: 0, held: null, heldBy: null, alive: true,
              face: "happy", alpha: 1, appearT: -10, lastTouched: 0, blinkUntil: 0, eatK: 0, onTop: null, inside: null,
              riding: null, state: {}, pattern: null, isMe: false, animate: false, hidden: false, hover: false, name: null,
              sketch: true };
    if (def.person && !def.monster) e.tone = { skin: SKIN_TONES[0], hair: HAIR_FOR[SKIN_TONES[0]][0] };
    if (parts) {
      Object.keys(parts).forEach(function (p) {
        var s = parts[p] || {};
        e.specs[p] = { colour: s.colour, shade: s.shade, present: s.present || !!s.colour, style: s.style };
      });
    }
    this.recolour(e);
    return e;
  };

  World.prototype.spray = function (kind, x, y, n, spread, up) {
    for (var i = 0; i < (n || 6); i++) {
      this.particles.push({ kind: kind, x: x + (this.random() - 0.5) * (spread || 20), y: y - this.random() * 10,
                            vx: (this.random() - 0.5) * 40, vy: -(up || 30) - this.random() * 25, life: 1.4, age: 0,
                            hue: this.random() });
    }
  };
  World.prototype.hearts = function (x, y, n) { this.spray("heart", x, y, n || 4, 20, 30); };
  World.prototype.musicNotes = function (x, y, n) { this.spray("note", x, y, n || 4, 20, 25); };
  World.prototype.puff = function (x, y) {
    for (var i = 0; i < 8; i++) {
      var a = this.random() * Math.PI * 2;
      this.particles.push({ kind: "puff", x: x, y: y, vx: Math.cos(a) * 40, vy: Math.sin(a) * 40 - 10, life: 0.7, age: 0 });
    }
  };
  World.prototype.confetti = function (x, y) {
    for (var i = 0; i < 26; i++) {
      var a = this.random() * Math.PI * 2, sp = 60 + this.random() * 140;
      this.particles.push({ kind: "confetti", x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80, life: 1.6, age: 0, hue: this.random() });
    }
  };

  World.prototype.setWeather = function (weather) {
    if (weather === "sun" || weather === "clear") { this.weather = null; this.setSky("day"); return; }
    if (weather === "night") { this.setSky("night"); return; }
    this.weather = weather;
    this.weatherSince = this.time;
    if (weather === "wind") this.blowHats();
    if (weather === "rain" || weather === "storm") { var self = this; this.entities.forEach(function (o) { if (o.alive && o.def.fire) self.douse(o); }); }
  };

  // D64: the time of day changes with an eased fade; the sun sinks at
  // sunset, hides at night and climbs at sunrise (driftSky moves it).
  World.prototype.setSky = function (phase) {
    if (SKY_PHASES.indexOf(phase) < 0) return;
    this.night = phase === "night";
    if (phase === this.sky) return;
    this.skyFrom = this.sky; this.sky = phase; this.skyK = 0;
    if (phase === "sunrise") {
      // a sunrise starts with the sun low behind the hills, then it climbs
      this.entities.forEach(function (e) {
        if (e.alive && skyBody(e) === "sun" && (e.skyY || 70) < 180) { e.skyY = 250; e.alpha = 0; }
      });
    }
  };

  // D74: places as whole scenes. scene { place } switches the backdrop and
  // the ground; the time of day and the weather carry on over it. Under the
  // sea, in space and on the moon things fall at half speed; in space and on
  // the moon a jump floats; under the sea a swimmer swims without a pond.
  var PLACES = { beach: 1, jungle: 1, forest: 1, space: 1, undersea: 1, castle: 1, farm: 1, city: 1,
                 desert: 1, snow: 1, moon: 1, playground: 1, cave: 1, mountain: 1 };
  var LOW_GRAVITY = { undersea: 0.5, space: 0.5, moon: 0.5 };
  var FLOATY = { space: 1, moon: 1 };
  World.PLACES = PLACES;
  World.prototype.setPlace = function (place) {
    if (!PLACES[place] || place === this.placeName) return;
    this.placeFrom = this.placeName; this.placeName = place; this.placeK = 0;
    this.sting("place_" + place);
  };
  // 1 on the plain stage; 0.5 where things fall slowly
  World.prototype.gravityScale = function () { return LOW_GRAVITY[this.placeName] || 1; };
  World.prototype.floaty = function () { return !!FLOATY[this.placeName]; };
  World.prototype.underSea = function () { return this.placeName === "undersea"; };

  // each frame: the sun and the moon ease towards their place for the phase
  World.prototype.driftSky = function (e, dt) {
    var body = skyBody(e);
    if (!body) return;
    var spot = SKY_SPOTS[body][this.sky] || SKY_SPOTS[body].day;
    var alphaTo = spot.a;
    if (e.kind === "night" && this.sky !== "night") alphaTo = 0;
    var rate = Math.min(1, dt * 1.2);
    e.skyY = lerp(e.skyY === undefined ? 70 : e.skyY, spot.y, rate);
    e.alpha = lerp(e.alpha === undefined ? 1 : e.alpha, alphaTo, rate);
    if (Math.abs(e.skyY - spot.y) < 0.5) e.skyY = spot.y;
    if (Math.abs(e.alpha - alphaTo) < 0.01) e.alpha = alphaTo;
  };

  // wind blows hats off
  World.prototype.blowHats = function () {
    var self = this;
    this.entities.forEach(function (e) {
      if (!e.alive || !e.present || !e.present.hat || !L.nouns.hat) return;
      var hat = self.spawn({ type: "spawn", id: "hat_" + (self.order++), kind: "hat", parts: { body: { colour: e.specs.hat && e.specs.hat.colour } }, scale: e.scale });
      if (!hat) return;
      hat.x = e.x; hat.y = -self.height(e);
      e.specs.hat = { removed: true };
      self.recolour(e);
      self.running.push(self.arcTask(hat, clampX(e.x + 180), hat.y, 1.0, 40, null));
    });
  };

  // ---------- commands and tasks ----------

  // Apply an instant command now (spawn, set, remove, hold, wear, scene). Others are queued.
  World.prototype.apply = function (cmd) {
    var e;
    switch (cmd.type) {
      case "spawn": return this.spawn(cmd);
      case "set": e = this.get(cmd.id); if (e) { this.applySpec(e, cmd); if (cmd.animate) this.puff(e.x, G - this.height(e) / 2); } return e;
      case "remove": e = this.get(cmd.id); if (e) this.puff(e.x, G - this.height(e) / 2); this.remove(cmd.id, cmd.how); return null;
      case "hold": {
        e = this.get(cmd.id); var t = this.get(cmd.target);
        if (e && t && t !== e) this.attach(e, t);
        return e;
      }
      case "wear": {
        e = this.get(cmd.id); var w = this.get(cmd.target);
        if (e && w) this.putOn(e, w);
        return e;
      }
      case "scene":
        if (cmd.clear) { this.weather = null; this.setSky("day"); }
        if (cmd.weather) this.setWeather(cmd.weather);
        if (cmd.time) this.setSky(cmd.time);
        if (cmd.place) this.setPlace(cmd.place);
        return null;
    }
    return null;
  };

  // A garment on the stage goes onto its wearer; the loose one is gone.
  World.prototype.putOn = function (e, garment) {
    var def = garment.def || {};
    var part = def.wearPart;
    if (!part) { this.attach(e, garment); return false; }
    var style = GARMENT_STYLE[garment.kind] || null;
    var colour = (garment.specs.body && garment.specs.body.colour) || (def.defaults && def.defaults.body) || null;
    var spec = { present: true, removed: false, colour: colour, shade: garment.specs.body && garment.specs.body.shade, style: style };
    e.specs[part] = spec;
    this.garmentRules(e, part, spec);
    this.recolour(e);
    if (garment.heldBy) this.release(garment);
    this.remove(garment.id, "worn");
    return true;
  };
  var GARMENT_STYLE = { shorts: "shorts", skirt: "skirt", jeans: "jeans", "t-shirt": "tshirt", cap: "cap", boots: "boots", boot: "boots", socks: "socks", jacket: "jacket" };

  // Take a garment off: it drops to the ground beside the wearer as a thing.
  World.prototype.takeOff = function (e, part, reuse) {
    if (!e.present || !e.present[part]) return null;
    var colour = e.specs[part] && e.specs[part].colour;
    var style = e.specs[part] && e.specs[part].style;
    var kindFor = { shirt: style === "tshirt" ? "t-shirt" : "shirt", pants: style === "shorts" ? "shorts" : "pants", dress: style === "skirt" ? "skirt" : "dress",
                    hat: style === "cap" ? "cap" : "hat", shoes: style === "boots" ? "boots" : "shoes", coat: style === "jacket" ? "jacket" : "coat", scarf: "scarf", gloves: "gloves", glasses: "glasses", cape: "cape" };
    var kind = kindFor[part] || part;
    e.specs[part] = { removed: true, present: false };
    if (part === "dress" || part === "shirt" || part === "pants") {
      // nobody is left bare: plain underclothes stay on
      if (part === "dress") { e.specs.shirt = { present: true, colour: "white" }; e.specs.pants = { present: true, colour: "white", style: "shorts" }; }
      else if (part === "shirt") e.specs.shirt = { present: true, colour: "white", style: "tshirt" };
      else e.specs.pants = { present: true, colour: "white", style: "shorts" };
    }
    this.recolour(e);
    var thing = reuse && reuse.alive ? reuse : (L.nouns[kind] ? this.spawn({ type: "spawn", id: kind + "_" + (this.order++), kind: kind, parts: {}, scale: 1 }) : null);
    if (thing) {
      if (!colour) colour = (thing.def.defaults || {}).body;
      thing.specs.body = { colour: colour };
      this.recolour(thing);
      thing.x = clampX(e.x + e.facing * (this.halfWidth(e) + this.halfWidth(thing) + 6)); thing.y = 0;
    }
    return thing;
  };

  World.prototype.attach = function (holder, thing) {
    if (thing.heldBy) { var other = this.get(thing.heldBy); if (other && other !== holder) other.held = null; }
    if (holder.held && holder.held !== thing.id) { var old = this.get(holder.held); if (old) this.release(old); }
    holder.held = thing.id; thing.heldBy = holder.id; thing.onTop = null; thing.inside = null; thing.riding = null;
    // whoever holds a thing, or is given it, owns it from then on: "her ball" (D82)
    if (holder.def && (holder.def.person || holder.def.animal || holder.def.monster)) thing.owner = holder.id;
    thing.overhead = this.height(thing) > this.height(holder) * 0.9 || thing.family === "scenery";
    if (thing.pose !== "stand" && !MOVE_POSES[thing.pose]) this.setPose(thing, "stand");
    if (MOVE_POSES[thing.pose]) this.setPose(thing, "stand");
  };

  World.prototype.enqueue = function (commands) {
    var self = this;
    commands.forEach(function (c) { self.queue.push(c); });
  };

  World.prototype.busy = function () { return this.running.some(blocking) || this.queue.length > 0; };

  World.prototype.baseline = function (e) {
    return e.family === "sky" ? (e.skyY || 70) : G;
  };

  World.prototype.setPose = function (e, pose) {
    if (e.pose === pose) return;
    if (SM.rigs && e.family === "biped") {
      e.blendFrom = SM.rigs.bipedJoints(e, this.time).P;
      e.blendK = 0;
      e.blend = true;
    } else if (SM.rigs && e.family !== "quadruped" && !ANIMAL_RIGS[e.family]) {
      e.blendFrom = SM.rigs.propPose(e, this.time);
      e.blendK = 0;
      e.blend = true;
    }
    e.pose = pose;
    if (!MOVE_POSES[pose]) e.phase = 0;
  };

  World.prototype.startTask = function (cmd) {
    var self = this;
    this.dropHabits();
    if (cmd.type === "parallel") {
      this.lastBlock = cmd;
      // D81: two things one creature does at once share its body (see startTogether)
      var mine = {};
      cmd.items.forEach(function (c) {
        if ((c.type === "move" || c.type === "act") && c.id) (mine[c.id] = mine[c.id] || []).push(c);
      });
      cmd.items.forEach(function (c) {
        var same = c.id && mine[c.id];
        if (same && same.length > 1 && (c.type === "move" || c.type === "act")) { if (same[0] === c) self.startTogether(same); return; }
        self.startTask(c);
      });
      return;
    }
    if (cmd.type === "mark") { this.sentenceNo++; if (this.onSentence) this.onSentence(cmd.sentence); return; }
    if (cmd.type === "when") { this.rules.push(cmd); return; }
    if (cmd.type === "rule") { this.addRule(cmd); return; }
    if (cmd.type === "again") { if (this.lastBlock) this.startTask(JSON.parse(JSON.stringify(this.lastBlock))); return; }
    if (cmd.type === "wait") { this.running.push(this.waitTask(cmd)); return; }
    if (cmd.type === "for" || cmd.type === "until") { this.running.push(this.loopTask(cmd)); return; }
    if (cmd.type !== "move" && cmd.type !== "act") { this.apply(cmd); return; }
    var e = this.get(cmd.id);
    if (!e) return;
    // a new order ends whatever it kept doing in the background (D76)
    if (!this.inLoop) this.endLoopsOf(e);
    this.lastBlock = cmd;
    e.lastTouched = this.order++;
    if (cmd.face) e.face = cmd.face;
    // once a thing acts, it is alive: from then on it has a face
    e.animate = true;
    if (cmd.sudden) this.flash = 0.25;
    this.fireRules(e, cmd.type === "move" ? cmd.gait : cmd.verb, cmd);
    var task = null;
    // D81: "walks happily" skips, "walks proudly" marches, "walks quietly" tiptoes
    if (cmd.manner) cmd = this.mannerGait(e, cmd);
    if (cmd.type === "move") task = this.makeMove(e, cmd);
    else if (cmd.type === "act") task = this.makeAct(e, cmd);
    if (task) { task.fromCmd = true; task.startedAt = this.time; this.running.push(task); }
    if (task && cmd.manner) this.showManner(e, cmd, task);
    this.untilSeen(e, cmd.type === "move" ? cmd.gait : cmd.verb, task);
    return task;
  };

  // ---------- two things at once, and how it is done (D81) ----------
  // "The dog jumps while it runs.", "The boy waves as he walks.", "The girl
  // sings while dancing.": the body does one (a move first, else a verb of
  // the legs, else the first); the other is laid over it. The voice talks
  // or sings over anything; arms wave, clap or point while the legs walk; a
  // jump becomes hops on the way. Where the body cannot do both (no arms, a
  // second thing for the legs, something to walk over to first) they take
  // turns: the second right after the first.
  var LEG_VERBS = { jump: 1, hop: 1, dance: 1, kick: 1, sit: 1, stand: 1, kneel: 1, "lie down": 1, sleep: 1, fall: 1,
                    swing: 1, ride: 1, spin: 1, roll: 1, bow: 1, float: 1, "get on": 1, "get off": 1, chase: 1, follow: 1,
                    race: 1, lead: 1, climb: 1, carry: 1, hide: 1, enter: 1, leave: 1, exit: 1 };
  var VOICE_VERBS = { say: 1, shout: 1, whisper: 1, sing: 1, talk: 1, mumble: 1, tell: 1, ask: 1, answer: 1, cheer: 1,
                      call: 1, laugh: 1, cry: 1, giggle: 1, hum: 1, whistle: 1, yell: 1, bark: 1, meow: 1, moo: 1, roar: 1,
                      growl: 1, howl: 1, chirp: 1, quack: 1, oink: 1, neigh: 1, hiss: 1, squeak: 1, purr: 1, think: 1, wonder: 1 };
  var HOP_VERBS = { jump: 1, hop: 1 };
  var HOLD_ARMS = { wave: 1, clap: 1, point: 1, cheer: 1 };
  var NO_HOP_GAITS = { fly: 1, swim: 1, dive: 1, climb: 1, crawl: 1, roll: 1, slide: 1, spin: 1 };

  World.prototype.startTogether = function (items) {
    var self = this, e = this.get(items[0].id);
    if (!e || !e.alive) return;
    function effectOf(c) { var d = L.verbs[c.verb] || {}; return d.effect || c.verb; }
    var main = items.filter(function (c) { return c.type === "move"; })[0] ||
               items.filter(function (c) { return LEG_VERBS[c.verb] || LEG_VERBS[effectOf(c)]; })[0] || items[0];
    var task = this.startTask(main);
    this.watchEnd(task);
    var turns = [];
    items.forEach(function (c) {
      if (c === main) return;
      var how = self.layerOf(e, c, main);
      if (how === "turns") turns.push(c);
      else { e.lastTouched = self.order++; self.fireRules(e, c.verb); self.running.push(self.layerTask(e, c, task, how)); }
    });
    if (turns.length) self.running.push(self.turnsTask(task, turns));
  };

  // marks a task over when it ends or is cut short (the running list is
  // swapped out while tasks update, so it cannot be searched then)
  World.prototype.watchEnd = function (task) {
    if (!task || task.watched) return;
    var inner = task.update, stop = task.onStop;
    task.watched = true;
    task.update = function (dt) { var done = inner.call(task, dt); if (done) task.over = true; return done; };
    task.onStop = function () { task.over = true; if (stop) stop.call(task); };
  };
  function goesOn(task) { return !!task && !task.over && !!task.e && task.e.alive !== false; }

  // how the second thing fits over the first: voice, arms, hops, or turns
  World.prototype.layerOf = function (e, c, main) {
    if (c.type !== "act" || c.cancel) return "turns";
    var d = L.verbs[c.verb] || {}, effect = d.effect || c.verb;
    var target = c.target ? this.get(c.target) : null;
    var gait = main.type === "move" ? main.gait : null;
    if (VOICE_VERBS[c.verb] || VOICE_VERBS[effect] || SOUND_VERBS[c.verb]) return "voice";
    if ((HOP_VERBS[c.verb] || HOP_VERBS[effect]) && !target && !NO_HOP_GAITS[gait] && (gait || main.verb === "dance")) return "hop";
    if (LEG_VERBS[c.verb] || LEG_VERBS[effect]) return "turns";
    if (e.family !== "biped") return "turns";
    // something to walk over to first cannot be done on the way
    if (target && target !== e && target.heldBy !== e.id && !NO_APPROACH[effect] && this.needsApproach(e, target)) return "turns";
    return "arms";
  };

  // the second thing laid over the first, for as long as the first goes on
  World.prototype.layerTask = function (e, c, main, how) {
    var self = this, t0 = this.time, inner = null, said = null, lastSay = 0, armPose = null, hopT = 0;
    function first() { return goesOn(main); }
    function keepPose(fn) {
      var before = e.pose, blend = e.blend, from = e.blendFrom, k = e.blendK;
      var out = fn();
      if (e.pose !== before) {
        if (how === "arms" && !MOVE_POSES[e.pose] && !SIT_POSES[e.pose]) armPose = e.pose;
        e.pose = before; e.blend = blend; e.blendFrom = from; e.blendK = k;
      }
      if (how === "arms") e.armPose = armPose;
      return out;
    }
    function end() { if (e.armPose === armPose) e.armPose = null; if (how === "hop") { e.hopping = false; if (!e.inFlight) e.y = 0; } }
    if (how !== "hop") {
      inner = keepPose(function () { return self.makeAct(e, c); });
      if (!inner) return { e: e, fromCmd: true, update: function () { return true; } };
    }
    return {
      e: e, fromCmd: true, startedAt: t0, layer: how, onStop: end,
      update: function (dt) {
        if (!e.alive) { end(); return true; }
        if (how === "hop") {
          if (!first() || self.time - t0 > 20) { end(); return true; }
          // hops on the way: up and down while the legs go on
          var T = 0.55 / self.gravityScale(), height = 42 * (e.scale || 1) * (self.floaty() ? 1.6 : 1);
          hopT += dt;
          e.hopping = true;
          e.y = -height * Math.abs(Math.sin(Math.PI * hopT / T));
          return false;
        }
        if (inner) {
          var done = keepPose(function () { return inner.update(dt); });
          if (done) {
            inner = null;
            if (how === "voice") said = self.bubbles.filter(function (b) { return b.id === e.id; })[0] || said;
            if (!(how === "arms" && HOLD_ARMS[c.verb])) armPose = null;
            lastSay = self.time;
          } else {
            if (how === "voice" && !said) said = self.bubbles.filter(function (b) { return b.id === e.id; })[0] || null;
            return false;
          }
        }
        // the first goes on: keep waving, keep singing
        if (!first() || self.time - t0 > 20) { end(); return true; }
        if (how === "voice" && said && self.time - lastSay > 2.2) {
          lastSay = self.time;
          self.bubble(e, said.text, 1.6, said.size, said.style);
          if (said.style === "sing") self.musicNotes(e.x, G - self.height(e) - 10, 3);
        }
        if (how === "arms") e.armPose = armPose;
        return false;
      }
    };
  };

  // taking turns: the second one starts as soon as the first is done
  World.prototype.turnsTask = function (main, cmds) {
    var self = this, started = false;
    return { e: main ? main.e : null, fromCmd: true, update: function () {
      if (started) return true;
      if (goesOn(main)) return false;
      started = true;
      cmds.forEach(function (c) { self.startTask(c); });
      return true;
    } };
  };

  // the manner words that show (D81): face, a word at the start, a gait for a
  // walk, dust or stomps while it moves; the body shape is in rigs.js
  var MANNERS = {
    quickly: { dust: 0.22 }, slowly: {}, carefully: {},
    happily: { face: "happy", gait: "skip" }, sadly: { face: "sad", line: "Sigh." },
    angrily: { face: "angry", gait: "march", stomp: 0.4 }, sleepily: { face: "sleepy", line: "Yaaawn." },
    proudly: { face: "proud", gait: "march" }, quietly: { gait: "tiptoe", line: "Shh." },
    loudly: { stomp: 0.35, line: "STOMP STOMP!", lineMoves: true }
  };
  World.prototype.mannerGait = function (e, cmd) {
    var how = MANNERS[cmd.manner];
    if (!how || !how.gait || cmd.type !== "move" || cmd.gait !== "walk" || e.riding || e.family !== "biped") return cmd;
    var out = {};
    Object.keys(cmd).forEach(function (key) { out[key] = cmd[key]; });
    out.gait = how.gait;
    return out;
  };
  World.prototype.showManner = function (e, cmd, task) {
    var self = this, how = MANNERS[cmd.manner];
    if (!how) return;
    e.manner = cmd.manner; e.mannerUntil = this.time + 0.2;
    if (how.face && !cmd.face) e.face = how.face;
    if (how.line && (!how.lineMoves || cmd.type === "move")) this.bubble(e, how.line, 1.2, how.stomp ? "big" : "small");
    var inner = task.update, beat = 0;
    task.update = function (dt) {
      var done = inner.call(task, dt);
      var mover = task.e || e;
      e.manner = cmd.manner; e.mannerUntil = self.time + 0.2;
      var every = how.dust || how.stomp;
      if (every && MOVE_POSES[mover.pose] && mover.pose !== "fly" && mover.pose !== "swim") {
        beat += dt;
        if (beat > every) { beat = 0; self.puff(mover.x - mover.facing * self.halfWidth(mover) * (how.dust ? 0.8 : 0.2), G - 6); }
      }
      if (done) e.mannerUntil = 0;
      return done;
    };
  };

  // ---------- time, order and repetition (D76) ----------
  // A pause: "The boy waits.", "A moment later ..." Whoever waits looks about.
  World.prototype.waitTask = function (cmd) {
    var self = this, e = cmd.id ? this.get(cmd.id) : null, t0 = this.time;
    var seconds = Math.min(20, cmd.seconds || 2);
    if (e && e.alive && !e.heldBy) { this.setPose(e, "look"); e.animate = true; }
    return { e: e, fromCmd: true, startedAt: t0, update: function () {
      if (self.time - t0 < seconds) return false;
      if (e && e.alive && e.pose === "look") self.setPose(e, "stand");
      return true;
    } };
  };

  function idsIn(blocks, out) {
    (blocks || []).forEach(function (block) {
      if (!block) return;
      if (block.type === "parallel") idsIn(block.items, out);
      else if (block.type === "for" || block.type === "until") idsIn(block.blocks, out);
      else if (block.id && out.indexOf(block.id) < 0) out.push(block.id);
    });
    return out;
  }
  // poses that are kept, not done again, while "for five seconds" runs out
  var HELD_POSES = { sleep: 1, sit: 1, lieDown: 1, kneel: 1, hide: 1, look: 1 };

  // "for five seconds": the blocks play over and over (a held pose is just
  // kept) until the time is up, then stop; the sleeper wakes. "until" and
  // "keeps": the same in the background, until the trigger has played, a
  // new order or a stop comes, or 20 seconds pass.
  World.prototype.loopTask = function (cmd) {
    var self = this, t0 = this.time;
    var timed = cmd.type === "for";
    var limit = Math.min(20, timed ? (cmd.seconds || 1) : (cmd.cap || 20));
    var ents = idsIn(cmd.blocks, []).map(function (id) { return self.get(id); }).filter(function (e) { return e && e.alive; });
    function laps() { return JSON.parse(JSON.stringify(cmd.blocks || [])); }
    var loop = { e: ents[0] || null, loop: true, background: !timed, fromCmd: true, startedAt: t0,
                 kids: [], pending: laps(), trigger: cmd.trigger || null, triggered: false, ents: ents, over: false };
    function end() {
      if (loop.over) return;
      loop.over = true;
      loop.kids.forEach(function (kid) { if (kid.onStop) kid.onStop(); });
      loop.kids = []; loop.pending = [];
      self.loops = self.loops.filter(function (other) { return other !== loop; });
      ents.forEach(function (e) {
        if (!e.alive || e.heldBy) return;
        if (MOVE_POSES[e.pose] || HELD_POSES[e.pose] || e.pose === "jump" || e.pose === "dance") self.setPose(e, "stand");
        if (e.pose === "stand" && e.face === "neutral" && timed) e.face = "happy";
        e.inFlight = false;
      });
    }
    loop.onStop = end;
    loop.update = function (dt) {
      if (loop.over) return true;
      if (self.time - t0 >= limit || (loop.trigger && loop.triggered) || !ents.some(function (e) { return e.alive; })) { end(); return true; }
      loop.kids = loop.kids.filter(function (kid) { return !kid.update(dt); });
      if (loop.kids.length) return false;
      if (!loop.pending.length) {
        if (timed && ents.length && ents.every(function (e) { return HELD_POSES[e.pose]; })) return false;
        loop.pending = laps();
      }
      var outer = self.running;
      self.running = []; self.inLoop = loop;
      self.startTask(loop.pending.shift());
      loop.kids = self.running;
      self.running = outer; self.inLoop = null;
      return false;
    };
    if (!timed) this.loops.push(loop);
    return loop;
  };

  // "until the cat comes": the loop stops once the cat's coming has played
  World.prototype.untilSeen = function (e, verb, task) {
    this.loops.forEach(function (loop) {
      var trig = loop.trigger;
      if (!trig || loop.triggered || loop.watching || trig.id !== e.id || (trig.verb && trig.verb !== verb)) return;
      if (!task) { loop.triggered = true; return; }
      loop.watching = true;
      var inner = task.update;
      task.update = function (dt) { var done = inner.call(task, dt); if (done) loop.triggered = true; return done; };
    });
  };

  // a new order for a creature ends the loops it is in
  World.prototype.endLoopsOf = function (e) {
    this.loops.filter(function (loop) { return loop.ents.indexOf(e) >= 0; }).forEach(function (loop) { loop.onStop(); });
  };

  // "Suddenly ...": what is playing now is cut short and the sudden thing
  // starts; "Meanwhile ...": it starts without waiting. Either one waits for
  // a moment (0.8 s) of what is playing first.
  function jumpsIn(block) {
    if (!block) return false;
    if (block.meanwhile || block.sudden) return true;
    return block.type === "parallel" && (block.items || []).some(function (item) { return item.sudden; });
  }
  World.prototype.nextJumpsIn = function () {
    var at = 0;
    while (this.queue[at] && this.queue[at].type === "mark") at++;
    var block = this.queue[at];
    if (!jumpsIn(block)) return false;
    var self = this;
    var now = this.running.filter(function (task) { return blocking(task); });
    return now.every(function (task) { return task.startedAt === undefined || self.time - task.startedAt >= 0.8; });
  };
  World.prototype.cutShort = function () {
    var self = this;
    this.running = this.running.filter(function (task) {
      if (!task.fromCmd || task.habit || task.background) return true;
      if (task.onStop) task.onStop();
      var e = task.e;
      if (e && e.alive && !e.heldBy && (MOVE_POSES[e.pose] || e.pose === "jump")) { self.setPose(e, "stand"); e.inFlight = false; }
      return false;
    });
  };

  // ---------- standing rules and conditions (D79) ----------
  // rule { trigger, blocks, once, unless }: "Whenever the dog barks, the cat jumps." stays
  // to the end of the story, "Stop." or a new story; "If/When ..." plays once, the next
  // time; "Unless it rains, ..." plays now or not at all. A trigger is a deed ({ id, kind
  // or group, verb }), a creature's state ({ id, kind or group, state }) or the sky and
  // weather ({ state }). A rule never sets itself off, rules set each other off at most 3
  // deep, and at most 20 live at a time (the oldest goes). The old "when" rule of the v1
  // sentences ("When the dog barked, the cat jumped.") still fires once on its creature.
  var RULE_DEPTH = 3, RULE_MAX = 20;
  var SKY_STATES = { night: 1, day: 1, sunset: 1, sunrise: 1 };

  World.prototype.addRule = function (cmd) {
    if (cmd.stop) { this.rules = this.rules.filter(function (rule) { return rule.type !== "rule"; }); return; }
    var rule = JSON.parse(JSON.stringify(cmd));
    rule.no = ++this.ruleNo;
    var trig = rule.trigger || {};
    var now = trig.state ? this.stateWho(trig) : null;
    if (rule.unless) {
      // "Unless it rains, the boy plays.": now, or not at all
      if (!now && !(trig.verb && this.doingNow(trig))) this.queueRule(rule, null, []);
      return;
    }
    // "If it is night, the bat flies.": already true, so it plays at once
    if (now) this.queueRule(rule, now.e, []);
    if (now && rule.once) return;
    rule.was = !!now;
    this.rules.push(rule);
    var live = this.rules.filter(function (other) { return other.type === "rule"; });
    if (live.length > RULE_MAX) this.rules.splice(this.rules.indexOf(live[0]), 1);
  };

  // is this creature one the trigger means?
  World.prototype.ruleFits = function (trig, e) {
    if (!e || !e.alive) return false;
    if (trig.id) return e.id === trig.id;
    if (trig.kind) return e.kind === trig.kind;
    if (trig.group === "anyone") return !!(e.def.person || e.def.animal || e.def.monster);
    var spec = trig.group && L.groups ? L.groups[trig.group] : null;
    return !!(spec && spec.test(e.def, e.kind));
  };

  // the state a trigger names, if it is true now: { e } (the creature, or null for the sky)
  World.prototype.stateWho = function (trig) {
    var name = trig.state, self = this;
    if (trig.id || trig.kind || trig.group) {
      var found = this.entities.filter(function (o) {
        return self.ruleFits(trig, o) && ((o.state && o.state[name]) || o.face === name);
      })[0];
      return found ? { e: found } : null;
    }
    if (SKY_STATES[name]) return this.sky === name ? { e: null } : null;
    if (name === "clear") return this.weather ? null : { e: null };
    return this.weather === name ? { e: null } : null;
  };

  World.prototype.doingNow = function (trig) {
    var self = this;
    return this.entities.some(function (o) { return self.ruleFits(trig, o) && o.pose === trig.verb; });
  };

  // the rule's blocks go first in the queue, with "it" made the one that set it off
  World.prototype.queueRule = function (rule, who, chain) {
    var text = JSON.stringify(rule.blocks || []);
    if (text.indexOf('"$who"') >= 0) {
      if (!who) return;
      text = text.split('"$who"').join(JSON.stringify(who.id));
    }
    var blocks = JSON.parse(text);
    var tag = chain.concat([rule.no]);
    (function mark(list) {
      (list || []).forEach(function (block) {
        if (!block) return;
        block.ruleChain = tag;
        mark(block.items); mark(block.blocks);
      });
    })(blocks);
    this.queue = blocks.concat(this.queue);
  };

  // a deed has started: the rules waiting for it play after it
  World.prototype.fireRules = function (e, verb, cmd) {
    var self = this;
    var chain = (cmd && cmd.ruleChain) || [];
    var fired = [];
    this.rules = this.rules.filter(function (rule) {
      var t = rule.trigger || {};
      if (rule.type !== "rule") {
        if (t.id === e.id && (!t.verb || t.verb === verb)) { fired.push({ old: rule }); return false; }
        return true;
      }
      if (t.state || (t.verb && t.verb !== verb) || !self.ruleFits(t, e)) return true;
      // never itself, at most 3 deep, and not again while the last time still waits to play
      if (chain.indexOf(rule.no) >= 0 || chain.length >= RULE_DEPTH) return true;
      if (self.queue.some(function (block) { return block.ruleChain && block.ruleChain[block.ruleChain.length - 1] === rule.no; })) return true;
      fired.push({ rule: rule });
      return !rule.once;
    });
    fired.reverse().forEach(function (item) {
      if (item.old) self.queue = item.old.then.concat(self.queue);
      else self.queueRule(item.rule, e, chain);
    });
  };

  // the sky, the weather or a creature's state has changed: the rules waiting for it play
  World.prototype.checkStateRules = function () {
    var self = this;
    var fired = [];
    this.rules = this.rules.filter(function (rule) {
      if (rule.type !== "rule" || !rule.trigger || !rule.trigger.state) return true;
      var now = self.stateWho(rule.trigger);
      var was = rule.was;
      rule.was = !!now;
      if (!now || was) return true;
      fired.push({ rule: rule, who: now.e });
      return !rule.once;
    });
    fired.reverse().forEach(function (item) { self.queueRule(item.rule, item.who, []); });
  };

  World.prototype.standingX = function (e, target, prep, side, other) {
    var gap = this.halfWidth(target) + this.halfWidth(e) + 4;
    // D80: between two things, on a side of a thing, far from it
    if (prep === "between" && other && other.alive && other !== target) return (target.x + other.x) / 2;
    if (prep === "left of") return clampX(target.x - gap);
    if (prep === "right of") return clampX(target.x + gap);
    if (prep === "far from") return target.x < W / 2 ? W - 60 : 60;
    if (prep === "on" || prep === "onto" || prep === "upon" || prep === "on top of" || prep === "up" || prep === "in" || prep === "into" ||
        prep === "inside" || prep === "under" || prep === "underneath" || prep === "beneath" || prep === "below" ||
        prep === "over" || prep === "above") return target.x;
    // a thing in the sky is reached by standing under it
    if (target.family === "sky" && e.family !== "sky") return target.x;
    if (prep === "through" || prep === "across" || prep === "past" || prep === "around" || prep === "along" || prep === "down") return target.x + side * (gap + 30);
    if (prep === "behind") return target.x - target.facing * gap;
    if (prep === "in front of") return target.x + target.facing * gap;
    if (prep === "away from") return clampX(target.x - side * 260);
    return target.x - side * gap;
  };

  // D80: where a creature ends up when it stands, sits, lies or sleeps at a place:
  // on top of it, inside it (a container), or under or behind it. True when it settled.
  var SETTLE_ON = { on: 1, onto: 1, upon: 1, "on top of": 1, up: 1 };
  var SETTLE_IN = { "in": 1, into: 1, inside: 1 };
  var SETTLE_UNDER = { under: 1, underneath: 1, beneath: 1, below: 1, behind: 1 };
  World.prototype.settleAt = function (e, target, prep) {
    if (!target || target === e || !target.alive || !prep || e.riding || e.heldBy) return false;
    if (target.family === "sky" || target.heldBy === e.id || target.onTop === e.id || target.heldBy) return false;
    if (SETTLE_ON[prep]) { e.onTop = target.id; e.inside = null; e.behind = null; e.x = target.x; return true; }
    if (SETTLE_IN[prep] && target.def.container) { e.inside = target.id; e.onTop = null; e.behind = null; e.x = target.x; return true; }
    if (SETTLE_UNDER[prep]) {
      e.onTop = null; e.inside = null; e.behind = target.id; e.y = 0;
      e.x = prep === "behind" ? target.x - target.facing * this.halfWidth(target) * 0.5 : target.x;
      return true;
    }
    return false;
  };
  function settling(effect) {
    return {
      begin: function (c) { if (c.cmd.prep) c.self.settleAt(c.e, c.target, c.cmd.prep); effect.begin(c); },
      update: effect.update
    };
  }

  // Let go of a carried thing: it lands on the ground beside its carrier.
  World.prototype.release = function (e) {
    var holder = this.get(e.heldBy);
    if (holder && holder.held === e.id) holder.held = null;
    e.heldBy = null;
    e.overhead = false;
    e.heldY = undefined;
    if (holder) e.x = clampX(holder.x + holder.facing * (this.halfWidth(holder) + this.halfWidth(e) + 6));
    e.y = 0;
  };

  World.prototype.needsApproach = function (e, target) {
    var gap = this.halfWidth(target) + this.halfWidth(e) + 10;
    return Math.abs(target.x - e.x) > gap;
  };

  World.prototype.nearest = function (e, test) {
    var best = null, bestD = 1e9;
    this.entities.forEach(function (o) {
      if (!o.alive || o === e || !test(o)) return;
      var d = Math.abs(o.x - e.x);
      if (d < bestD) { bestD = d; best = o; }
    });
    return best;
  };

  World.prototype.inWater = function (e) {
    var self = this;
    return this.entities.filter(function (o) { return o.alive && o.def.water && Math.abs(o.x - e.x) < self.halfWidth(o); })[0] || null;
  };

  // A thing in the air that nothing holds comes down.
  // D80: what it stood on was carried or flung away: it drops from that height with a puff,
  // and a creature says so. Gravity brings it down.
  World.prototype.fallOffBase = function (e, base) {
    e.onTop = null;
    e.y = Math.min(e.y || 0, -this.seatHeight(base));
    this.puff(e.x, G - 8);
    if (isCreature(e.def)) { this.bubble(e, "Whoa!", 1.2); e.face = "surprised"; e.blinkUntil = this.time + 0.6; }
  };

  World.prototype.gravity = function (e, dt) {
    if (e.heldBy || e.hover || e.inFlight || e.hopping || e.family === "sky" || e.onTop) return;
    if (e.y < 0) { e.y = Math.min(0, e.y + 420 * this.gravityScale() * dt); }
    if (e.y > 0) e.y = 0;
  };

  // D81: a flying mount carries its rider up, along and down again, to a
  // place or a good way ahead; slower under the sea and in space
  World.prototype.rideFlight = function (mount, to, cmd) {
    var self = this, x0 = mount.x, el = 0;
    var x1 = to ? clampX(to.x - (to.x >= mount.x ? 1 : -1) * (this.halfWidth(to) + this.halfWidth(mount) + 4))
                : cmd && cmd.home ? x0 : clampX(mount.x + (mount.facing || 1) * 260);
    if (!to && cmd && cmd.home) {
      var house = this.nearest(mount, function (o) { return o.kind === "house"; });
      if (house) x1 = clampX(house.x - (house.x >= mount.x ? 1 : -1) * (this.halfWidth(house) + this.halfWidth(mount) + 4));
    }
    if (Math.abs(x1 - x0) < 40) x1 = clampX(x0 + (x0 > W / 2 ? -1 : 1) * 200);
    var T = (Math.abs(x1 - x0) / (220 * ((cmd && cmd.speed) || 1)) + 0.8) / this.gravityScale();
    var height = 120 * Math.sqrt(mount.scale || 1) * (this.floaty() ? 1.4 : 1);
    mount.facing = x1 >= x0 ? 1 : -1;
    mount.inFlight = true; mount.hover = false; mount.onTop = null;
    this.setPose(mount, "fly");
    return {
      update: function (dt) {
        if (!mount.alive) return true;
        el += dt;
        var k = Math.min(1, el / T);
        mount.x = lerp(x0, x1, k < 0.15 ? 0 : (k - 0.15) / 0.85);
        mount.y = -height * Math.pow(Math.max(0, 4 * k * (1 - k)), 0.5);
        mount.phase += dt * 8;
        if (k >= 1) { mount.y = 0; mount.inFlight = false; self.setPose(mount, "stand"); self.puff(mount.x, G - 6); return true; }
        return false;
      }
    };
  };

  // D81: something let go of falls faster and faster, then bounces a little
  // (twice, smaller each time); at half speed under the sea and in space
  World.prototype.dropTask = function (thing, onLand) {
    var self = this, y0 = Math.min(-4, thing.y || -40), t0 = this.time, stage = 0, tb = 0;
    var T = Math.max(0.2, Math.sqrt(-y0 / 450)) / this.gravityScale();
    var hops = [Math.min(16, -y0 * 0.18), Math.min(6, -y0 * 0.06)];
    thing.inFlight = true;
    return {
      e: thing, keepOnRemove: true,
      update: function () {
        if (!thing.alive || thing.heldBy) { thing.inFlight = false; return true; }
        var el = self.time - t0;
        if (stage === 0) {
          var k = Math.min(1, el / T);
          thing.y = y0 * (1 - k * k);
          if (k >= 1) { thing.y = 0; stage = 1; tb = self.time; self.puff(thing.x, G - 8); if (onLand) onLand(); }
          return false;
        }
        var h = hops[stage - 1], Tb = (0.12 + h / 90) / self.gravityScale(), kb = Math.min(1, (self.time - tb) / Tb);
        thing.y = -4 * h * kb * (1 - kb);
        if (kb >= 1) {
          thing.y = 0; stage++; tb = self.time;
          if (stage > hops.length || hops[stage - 1] < 1) { thing.inFlight = false; return true; }
        }
        return false;
      }
    };
  };

  // D81: a ball (or a wheel, a barrel) rolls along the ground and slows to a stop
  var ROLLS = /ball|wheel|marble|barrel|tire|tyre|coconut|pumpkin|orange|apple/;
  World.prototype.rollTask = function (thing, dir, distance, seconds) {
    var self = this, x0 = thing.x, t0 = this.time, pose0 = thing.pose;
    var x1 = clampX(x0 + dir * distance);
    seconds = seconds / Math.sqrt(this.gravityScale());
    return {
      e: thing, keepOnRemove: true,
      update: function () {
        if (!thing.alive || thing.heldBy || thing.inFlight) { thing.rolling = false; return true; }
        var k = Math.min(1, (self.time - t0) / seconds);
        var before = thing.x;
        thing.x = lerp(x0, x1, 1 - (1 - k) * (1 - k));
        thing.rolling = true;
        thing.spin = (thing.spin || 0) + (thing.x - before) * 3 * dir;
        if (thing.pose !== "roll") thing.pose = "roll";
        if (k >= 1) { thing.rolling = false; thing.spin = 0; thing.pose = pose0 === "roll" ? "stand" : pose0; return true; }
        return false;
      }
    };
  };

  // a short arc through the air to a spot (throws, kicks, drops, hats in the wind)
  World.prototype.arcTask = function (thing, toX, toY, seconds, height, onLand) {
    var self = this;
    var x0 = thing.x, y0 = thing.y || 0, t0 = this.time;
    thing.inFlight = true;
    seconds = seconds / this.gravityScale();   // D74: a slow arc under the sea and in space
    return {
      e: thing, keepOnRemove: true,
      update: function () {
        var k = Math.min(1, (self.time - t0) / seconds);
        thing.x = lerp(x0, toX, k);
        thing.y = lerp(y0, toY, k) - 4 * height * k * (1 - k);
        if (k >= 1) { thing.inFlight = false; thing.y = toY; if (onLand) onLand(); return true; }
        return false;
      }
    };
  };

  // ---------- moving ----------

  World.prototype.makeMove = function (e, cmd) {
    var self = this;
    var gait = cmd.gait || "walk";
    var mover = e;
    // on a horse or in a car, the mount does the moving
    if (e.riding) { var mount = this.get(e.riding); if (mount) { mover = mount; if (gait === "walk") gait = mount.family === "quadruped" ? "run" : "run"; } }
    // D74: under the sea, a creature that swims swims instead of walking or running
    if (this.underSea() && (gait === "walk" || gait === "run") && isCreature(mover.def) && this.canSwim(mover) && mover === e) gait = "swim";
    var flies = gait === "fly" && this.canFly(mover);
    var dives = gait === "dive";
    var swims = gait === "swim";
    if (gait === "fly" && !flies) {
      // no wings: a creature that tries to fly floats up like a balloon instead (strange combinations, D53)
      if (this.surprises() && isCreature(mover.def) && mover === e && !mover.inFlight && !mover.onTop && !mover.heldBy) return this.balloonFloatTask(mover, cmd);
      gait = "hop";
    }
    if (WAKE_GAITS[gait] && mover === e && mover.family !== "vehicle") this.wakeThing(mover, gait);
    // D81: "The cat climbs down." (or "climbs down the tree" from its top)
    if (gait === "climb" && mover === e && e.onTop && cmd.to && (cmd.to.dir === "down" || cmd.to.target === e.onTop)) return this.climbDownTask(e, cmd);
    if (gait === "climb" && !(cmd.to && cmd.to.target)) {
      var climbable = this.nearest(mover, function (o) { return o.def.climbable || o.family === "scenery"; });
      if (climbable) cmd.to = { target: climbable.id, prep: "on" };
    }
    var speed = (SPEED[gait] || 120) * (cmd.speed || 1) * (mover.quick || 1) * (mover.slow ? 0.6 : 1) * Math.sqrt(mover.scale);
    var target = cmd.to && cmd.to.target ? this.get(cmd.to.target) : null;
    var prep = cmd.to && cmd.to.prep;
    var other = cmd.to && cmd.to.other ? this.get(cmd.to.other) : null;
    if (gait === "spin" && !target) {
      var spins = this.again(mover, "spin");
      if (spins >= 10) { this.endStreak(mover, "spin"); return this.drillTask(mover); }
      speed *= 1 + 0.2 * (spins - 1);
    }
    var goalX = null;
    var dir = cmd.to && cmd.to.dir;
    if (!target && cmd.to && cmd.to.home) {
      var home = this.nearest(mover, function (o) { return o.kind === "house" || o.def.container && o.family === "scenery"; });
      if (home) { target = home; prep = "to"; }
    }
    if (!target && (dir === "inside" || prep === "inside")) {
      var box = this.nearest(mover, function (o) { return o.def.container; });
      if (box) { target = box; prep = "into"; }
    }
    if (!target && (swims || dives) && !this.underSea()) {
      var water = this.nearest(mover, function (o) { return o.def.water; });
      if (water) { target = water; prep = "into"; }
      // no water anywhere: the swimmer says so, and the child adds a pond (D63)
      else if (isCreature(mover.def) && mover === e && !mover.heldBy) return this.wishForWaterTask(mover);
    }
    if (!target && cmd.to && cmd.to.here) goalX = W / 2;
    if (!target && cmd.to && cmd.to.side) goalX = this.sideSpot(mover, cmd.to.side);   // D80
    if (!target && goalX === null) {
      if (dir === "away") goalX = mover.x > W / 2 ? W - 40 : 40;
      else if (dir === "back") goalX = mover.x - mover.facing * 160;
      else if (dir === "around") goalX = mover.x + mover.facing * 120;
      else if (dir === "left") goalX = mover.x - 170;
      else if (dir === "right") goalX = mover.x + 170;
      else if (dir === "there") goalX = mover.x > W / 2 ? 160 : W - 160;
      else if (dir === "outside") { goalX = mover.x + mover.facing * 90; mover.inside = null; }
      else if (dir === "up" || dir === "down") goalX = mover.x;
      else {
        var runs = gait === "run" ? this.again(mover, "run") : 1;
        if (runs >= 10) { this.endStreak(mover, "run"); cmd.trip = true; cmd.tumble = true; }
        var ahead = mover.x + mover.facing * 170;
        if (runs >= 2 && (ahead < 30 || ahead > W - 30)) mover.facing = -mover.facing;
        goalX = mover.x + mover.facing * 170;
        if (runs >= 2) this.rutBetween(mover.x, clampX(goalX));
      }
      goalX = clampX(goalX);
    }
    if (SIT_POSES[mover.pose]) this.setPose(mover, "stand");
    if (mover.onTop && !mover.riding) mover.onTop = null;
    // a thing being carried wriggles free before it goes anywhere
    if (mover.heldBy) this.release(mover);
    if (mover.hanging) this.unhang(mover, null);
    if (mover.coffinId) this.leaveCoffin(mover, null);
    if (mover.inside && prep !== "into" && prep !== "in") mover.inside = null;
    mover.following = null; mover.fleeing = null; mover.behind = null;
    if (dir === "down") mover.hover = false;
    var fixedSide = null;
    var startY = mover.y || 0;
    var climbing = false, climbY0 = 0, climbT = 0;
    var flyUp = dir === "up";
    var t0 = this.time;
    var tripped = false;
    var task = {
      e: mover, goalX: target ? target.x : goalX,
      update: function (dt) {
        var tx;
        if (target) {
          if (!target.alive) { self.setPose(mover, "stand"); return true; }
          if (fixedSide === null) {
            fixedSide = target.x >= mover.x ? 1 : -1;
            // stand on the side with room on the stage
            var tryX = self.standingX(mover, target, prep, fixedSide, other);
            if (tryX < 30 || tryX > W - 30) fixedSide = -fixedSide;
          }
          tx = self.standingX(mover, target, prep, fixedSide, other);
          task.goalX = tx;
        } else tx = goalX;
        // room beside the target when others already stand there
        if (target && tx !== target.x) {
          self.entities.forEach(function (o) {
            if (!o.alive || o === mover || o === target || o.heldBy || o.family === "sky" || o.onTop) return;
            if (Math.abs(o.x - tx) < self.halfWidth(o) + self.halfWidth(mover) - 2 && Math.abs(o.x - target.x) < Math.abs(tx - target.x) + 4) {
              tx = tx - fixedSide * (self.halfWidth(o) + self.halfWidth(mover) + 4);
            }
          });
        }
        var dx = tx - mover.x;
        var el = self.time - t0;
        // flying: up into the air while on the way, down at the end
        if (flies) {
          var cruise = -(80 + 40 * Math.min(1, el)) * Math.sqrt(mover.scale);
          if (flyUp) { mover.y = Math.max(cruise - 60, mover.y - 120 * dt); if (el > 1.2) { mover.hover = true; self.setPose(mover, "fly"); return true; } }
          else if (Math.abs(dx) > 60 || (target && target.family === "sky")) mover.y = Math.max(cruise, mover.y - 140 * dt);
          mover.inFlight = true;
        }
        if (climbing) {
          climbT += dt;
          var topY = -(self.seatHeight(target));
          mover.y = Math.max(topY, mover.y - speed * 1.2 * dt);
          mover.phase += dt * 6;
          if (mover.y <= topY + 0.5) {
            mover.y = 0; mover.onTop = target.id; self.setPose(mover, "stand"); mover.inFlight = false;
            if (self.surprises() && CATS[mover.kind] && target.kind === "tree") self.running.push(self.catTreeTask(mover, target));
            else if (self.surprises() && target.kind === "ladder" && isCreature(mover.def)) self.running.push(self.ladderTipTask(mover, target));
            return true;
          }
          return false;
        }
        if (Math.abs(dx) < 3) {
          mover.x = tx;
          mover.inFlight = false;
          var onto = prep === "on" || prep === "onto" || prep === "upon" || prep === "on top of" || prep === "up" || gait === "climb";
          if (target && onto && target.family !== "sky" && target.onTop !== mover.id && target.heldBy !== mover.id) {
            if (gait === "climb" && !climbing) { climbing = true; self.setPose(mover, "climb"); mover.inFlight = true; mover.y = 0; return false; }
            mover.onTop = target.id;
          }
          if (target && (prep === "in" || prep === "into" || prep === "inside") && target.def.container) { mover.inside = target.id; }
          else if (!(prep === "in" || prep === "into")) mover.inside = null;
          if (target && (prep === "behind")) mover.behind = target.id;
          if (target && (prep === "under" || prep === "underneath" || prep === "beneath" || prep === "below") && target.family !== "sky") mover.behind = target.id;
          // D80: a flyer over a thing hovers above it
          if (target && (prep === "over" || prep === "above") && target.family !== "sky" && flies) {
            mover.y = -(self.height(target) + 30); mover.hover = true; mover.inFlight = false;
            self.setPose(mover, "fly"); return true;
          }
          if (target && (prep === "over" || prep === "above") && target.family !== "sky" && !flies) {
            // jump over: land on the far side
            var farX = clampX(target.x + fixedSide * (self.halfWidth(target) + self.halfWidth(mover) + 6));
            self.running.push(self.arcTask(mover, farX, 0, 0.6, self.height(target) + 20, function () { self.setPose(mover, "stand"); }));
            self.setPose(mover, "jump");
            return true;
          }
          if (target && target.family === "sky" && flies) {
            mover.y = -(G - (target.skyY || 70)) + self.height(mover) * 0.3; mover.hover = true; mover.inFlight = false;
            self.setPose(mover, "fly"); return true;
          }
          var inWater = (swims || dives) && target && target.def.water;
          if (inWater) { self.setPose(mover, "swim"); mover.inWaterId = target.id; mover.y = 0; return true; }
          if (target && target.def.water && !self.canSwim(mover) && prep !== "over") { mover.state.wet = true; self.spray("drop", mover.x, G - 10, 6, 30, 50); }
          if (gait === "swim" && target && !target.def.water && target !== mover) {
            // swimming in something dry ("swims in the sandbox"): a flail, a puzzled look (strange combinations, D53)
            if (self.surprises() && isCreature(mover.def) && !self.inWater(mover) && !self.underSea()) { self.running.push(self.drySwimTask(mover)); return true; }
          }
          if (flies) { mover.y = 0; mover.hover = false; }
          // D74: under the sea a swimmer keeps swimming where it stops
          var keepSwim = self.underSea() && (swims || dives) && self.canSwim(mover) && !cmd.bow;
          self.setPose(mover, keepSwim ? "swim" : cmd.bow ? "bow" : "stand");
          if (cmd.bow) { mover.bowUntil = self.time + 0.8; }
          if (cmd.trip && !tripped) {
            tripped = true; self.setPose(mover, "fall"); mover.fallUntil = self.time + 0.9; self.bubble(mover, "Oops!", 1.2);
            if (cmd.tumble) { self.setPose(mover, "roll"); mover.spin = 0; mover.rollUntil = self.time + 0.7; mover.fallUntil = self.time + 1.7; mover.face = "silly"; self.bubble(mover, "Whoa!", 1.4); }
          }
          if (!flies) mover.y = startY < 0 && !mover.onTop ? 0 : mover.y;
          mover.facing = target ? (target.x >= mover.x ? 1 : -1) : mover.facing;
          if (target && Math.abs(target.x - mover.x) < 2) mover.facing = fixedSide || mover.facing;
          if (prep === "away from" || prep === "far from") mover.facing = -mover.facing;
          if (mover !== e) e.facing = mover.facing;
          return true;
        }
        mover.facing = dx > 0 ? 1 : -1;
        if (mover !== e) e.facing = mover.facing;
        if (mover.pose !== gait) self.setPose(mover, gait);
        if (mover !== e && e.pose !== "ride") self.setPose(e, "ride");
        var step = Math.min(Math.abs(dx), speed * dt);
        mover.x += sign(dx) * step;
        mover.phase += dt * speed / (gait === "run" ? 28 : gait === "crawl" || gait === "climb" ? 14 : 22);
        if (gait === "hop" || gait === "skip") mover.y = -Math.abs(Math.sin(mover.phase * 0.6)) * (gait === "hop" ? 22 : 10) * mover.scale;
        if (gait === "roll" || gait === "spin") mover.spin = (mover.spin || 0) + dt * speed * 2.2 * mover.facing;
        if (dives) mover.y = -Math.abs(Math.sin(Math.min(Math.PI, el * 3))) * 40;
        return false;
      }
    };
    return task;
  };

  // ---------- acting ----------

  // Each verb's behaviour: begin(c) sets things up, update(c, el, dt) returns
  // true when done. c has e (the actor), target, other, cmd, held, and self.
  var EFFECTS = {};
  function simplePose(pose, seconds, after) {
    return {
      begin: function (c) { c.self.setPose(c.e, pose); },
      update: function (c, el) { if (el > seconds) { if (after !== null) c.self.setPose(c.e, after || "stand"); return true; } return false; }
    };
  }
  function stayPose(pose, seconds) { return simplePose(pose, seconds, null); }
  function facePose(pose, face, seconds, keepFace) {
    return {
      begin: function (c) { c.self.setPose(c.e, pose); c.e.face = face; },
      update: function (c, el) { if (el > seconds) { c.self.setPose(c.e, "stand"); if (!keepFace) c.e.face = keepFace === false ? "neutral" : c.e.face; return true; } return false; }
    };
  }

  // the tenth jump in a row goes off the top of the stage, then floats down by parachute
  function rocketJump(c, el) {
    var e = c.e, self = c.self, top = -(G + 140);
    if (!c.launched) { c.launched = true; self.sting("boing"); self.bubble(e, "Wheee!", 1.2, "big"); e.face = "surprised"; }
    if (el < 0.6) { var ku = el / 0.6; e.y = top * ku * ku; if (el > 0.25) e.offTop = true; }
    else if (el < 1.4) { e.y = top; e.offTop = true; }
    else if (el < 3.8) {
      var kd = (el - 1.4) / 2.4;
      e.y = top * (1 - kd);
      e.offTop = e.y < -(G * 0.55);
      e.chute = true; e.sway = Math.sin(el * 3) * 6;
      if (e.pose !== "float") self.setPose(e, "float");
    } else {
      e.y = 0; e.chute = false; e.sway = 0; e.offTop = false; e.inFlight = false;
      self.puff(e.x, G - 8); self.sting("thud"); self.setPose(e, "stand"); e.face = "happy";
      self.running.push(self.arcTask(e, e.x, 0, 0.3, 24, function () { self.running.push(self.arcTask(e, e.x, 0, 0.25, 10, null)); }));
      return true;
    }
    return false;
  }
  EFFECTS.jump = {
    begin: function (c) {
      c.self.setPose(c.e, "jump");
      var t = c.target;
      if (t && (c.cmd.prep === "over" || c.cmd.prep === "across")) {
        var side = t.x >= c.e.x ? 1 : -1;
        c.landX = clampX(t.x + side * (c.self.halfWidth(t) + c.self.halfWidth(c.e) + 6));
        c.height = c.self.height(t) + 30;
      } else if (t && (c.cmd.prep === "out of" || c.cmd.prep === "off")) {
        // D81: "jumps off the horse": off what it sits on, from the top
        if (c.cmd.prep === "off" && c.e.onTop === t.id) { c.getOff = true; EFFECTS["get off"].begin(c); return; }
        // D80: "jumps out of the box", "jumps off the table": up and over the side, down beside it
        var outSide = c.e.facing >= 0 ? 1 : -1;
        if (t.x + outSide * 200 > W - 40 || t.x + outSide * 200 < 40) outSide = -outSide;
        c.landX = clampX(t.x + outSide * (c.self.halfWidth(t) + c.self.halfWidth(c.e) + 6));
        c.height = c.self.seatHeight(t) + 30;
        c.e.inside = null; c.e.behind = null;
      } else if (t && (c.cmd.prep === "on" || c.cmd.prep === "onto" || c.cmd.prep === "into" || c.cmd.prep === "in")) {
        c.landX = t.x; c.height = c.self.seatHeight(t) + 40; c.landOn = t;
        if (c.cmd.prep === "into" || c.cmd.prep === "in") { c.landIn = t; c.landOn = null; }
      } else {
        c.landX = c.e.x; c.height = 70 * c.e.scale;
        var jumps = c.self.again(c.e, "jump");
        if (jumps >= 10) { c.self.endStreak(c.e, "jump"); c.rocket = true; }
        else c.height *= 1 + 0.15 * (jumps - 1);
      }
      c.x0 = c.e.x; c.e.inFlight = true;
      if (c.e.onTop) c.e.onTop = null;
      c.e.riding = null;   // D81: jumping off a horse ends the ride
      // D74: a slow jump under the sea; in space and on the moon it floats high
      c.T = 0.75 / c.self.gravityScale();
      if (c.self.floaty() && !c.rocket) c.height *= 1.6;
    },
    update: function (c, el) {
      if (c.getOff) return EFFECTS["get off"].update(c, el);
      if (c.rocket) return rocketJump(c, el);
      var T = c.T || 0.75, k = Math.min(1, el / T);
      c.e.x = lerp(c.x0, c.landX, k);
      c.e.y = -4 * c.height * k * (1 - k);
      if (k >= 1) {
        c.e.y = 0; c.e.inFlight = false;
        if (c.landOn && c.landOn.alive) {
          c.e.onTop = c.landOn.id;
          if (c.landOn.kind === "bed" && isCreature(c.e.def) && c.self.surprises()) { c.self.running.push(c.self.bedBounceTask(c.e, c.landOn)); return true; }
        }
        if (c.landIn && c.landIn.alive) {
          if (c.landIn.def.water) { c.self.setPose(c.e, c.self.canSwim(c.e) ? "swim" : "stand"); c.e.state.wet = true; c.self.spray("drop", c.e.x, G - 10, 8, 40, 60); return true; }
          if (c.landIn.def.container) c.e.inside = c.landIn.id;
        }
        c.self.setPose(c.e, "stand"); return true;
      }
      return false;
    }
  };
  EFFECTS.boing = {
    begin: function (c) { c.self.setPose(c.e, "jump"); c.e.inFlight = true; c.self.bubble(c.e, "BOING!", 0.9, "big"); },
    update: function (c, el) {
      var T = 0.9, k = Math.min(1, el / T);
      c.e.y = -4 * 150 * c.e.scale * k * (1 - k);
      if (k >= 1) { c.e.y = 0; c.e.inFlight = false; c.self.setPose(c.e, "stand"); return true; }
      return false;
    }
  };
  EFFECTS.fall = {
    begin: function (c) {
      c.self.setPose(c.e, "fall");
      c.y0 = c.e.y || 0;
      if (c.e.onTop) { var base = c.self.get(c.e.onTop); c.e.onTop = null; c.e.riding = null; if (base) c.y0 = -c.self.seatHeight(base); c.e.x = clampX(c.e.x + c.e.facing * (c.self.halfWidth(base) + 10)); }
      if (c.e.hover) c.e.hover = false;
      if (c.target && (c.cmd.prep === "into" || c.cmd.prep === "in")) { c.landIn = c.target; c.e.x = c.target.x; }
      if (c.target && c.cmd.prep === "off") { c.e.onTop = null; c.y0 = -c.self.seatHeight(c.target); c.e.x = clampX(c.target.x + c.e.facing * (c.self.halfWidth(c.target) + 10)); }
      if (c.y0 >= 0) c.y0 = -30 * c.e.scale;
      c.e.y = c.y0; c.e.inFlight = true;
      c.T = 0.5 / c.self.gravityScale();   // D74: a slow fall under the sea and in space
    },
    update: function (c, el) {
      var T = c.T || 0.5, k = Math.min(1, el / T);
      c.e.y = c.y0 * (1 - k * k);
      if (k >= 1 && el < T + 0.8) { c.e.y = 0; if (c.e.pose !== "lieDown") { c.self.setPose(c.e, "lieDown"); c.self.puff(c.e.x, G - 6); } return false; }
      if (el >= T + 0.8) {
        c.e.inFlight = false; c.e.y = 0;
        if (c.landIn && c.landIn.alive) { if (c.landIn.def.container) c.e.inside = c.landIn.id; if (c.landIn.def.water) { c.e.state.wet = true; c.self.spray("drop", c.e.x, G - 10, 8, 40, 60); } }
        c.self.setPose(c.e, "stand"); return true;
      }
      return false;
    }
  };
  EFFECTS.float = {
    begin: function (c) { c.self.setPose(c.e, "float"); c.e.inFlight = true; c.y0 = c.e.y || 0; },
    update: function (c, el) {
      var T = 2.4;
      if (el < T / 2) c.e.y = c.y0 - 70 * (el / (T / 2));
      else c.e.y = c.y0 - 70 * (1 - (el - T / 2) / (T / 2));
      if (c.e.kind === "balloon" || c.self.canFly(c.e)) { if (el > T / 2) { c.e.hover = true; c.e.inFlight = false; return true; } }
      if (el >= T) { c.e.y = c.y0; c.e.inFlight = false; c.self.setPose(c.e, "stand"); return true; }
      return false;
    }
  };
  EFFECTS.swing = {
    begin: function (c) {
      var swing = c.target && (c.target.kind === "swing" || c.target.kind === "rope") ? c.target : c.self.nearest(c.e, function (o) { return o.kind === "swing" || o.kind === "rope"; });
      if (swing) { c.e.x = swing.x; c.e.onTop = swing.id; }
      c.self.setPose(c.e, "swing");
    },
    update: function (c, el) { c.e.sway = Math.sin(el * 4) * 30; if (el > 2.4) { c.e.sway = 0; c.self.setPose(c.e, "stand"); return true; } return false; }
  };
  EFFECTS.ride = {
    begin: function (c) {
      var t = c.target;
      if (!t || t === c.e || !(t.def.rideable || t.family === "quadruped" || t.family === "vehicle")) { c.self.bubble(c.e, "I cannot ride that.", 1.4); c.done = true; return; }
      c.e.riding = t.id; c.e.onTop = t.id; c.e.x = t.x; c.e.y = 0;
      c.self.setPose(c.e, "ride");
      t.lastTouched = c.self.order++;
      var dest = c.other ? { target: c.other.id, prep: c.cmd.prep } : c.cmd.home ? { home: true } : { dir: "forward" };
      // D81: a dragon, a bird or a rocket takes its rider up through the air and down again
      if (c.self.canFly(t) && t.kind !== "balloon" && t.kind !== "kite" && !t.def.water) { c.flight = c.self.rideFlight(t, c.other, c.cmd); return; }
      c.mount = c.self.makeMove(t, { type: "move", id: t.id, gait: "run", to: dest, speed: (c.cmd.speed || 1) * 1.2 });
    },
    update: function (c, el, dt) {
      if (c.done) return true;
      if (c.flight) {
        if (c.e.pose !== "ride") c.self.setPose(c.e, "ride");
        c.e.facing = c.target.facing;
        if (c.e.riding !== c.target.id) { c.target.inFlight = false; c.target.y = 0; return true; }
        return c.flight.update(dt);
      }
      c.e.facing = c.mount.e.facing;
      if (c.e.pose !== "ride") c.self.setPose(c.e, "ride");
      var mount = c.mount.e;
      if (c.self.surprises() && mount.family === "quadruped") {
        if (el < 0.5) {
          // the horse rears up before it goes
          if (mount.pose !== "jump") c.self.setPose(mount, "jump");
          if (!c.reared) { c.reared = true; c.self.bubble(mount, mount.def.sound ? mount.def.sound + "!" : "Whoa!", 1.0, "big"); }
          return false;
        }
        if (Math.floor(el / 0.3) !== Math.floor((el - dt) / 0.3)) c.self.puff(mount.x - mount.facing * c.self.halfWidth(mount) * 0.6, G - 6);
      }
      if (c.self.surprises() && mount.family === "vehicle" && (c.e.def.animal || c.e.kind === "baby")) {
        // an animal or a baby at the wheel: the car zigzags and beeps (strange combinations, D53)
        if (!c.beeped) { c.beeped = true; c.self.bubble(mount, "BEEP BEEP!", 1.2, "big"); c.e.face = "silly"; }
        var wobble = Math.sin(el * 7) * 16;
        mount.sway = wobble; c.e.sway = wobble;
        var arrived = c.mount.update(dt);
        if (arrived) { mount.sway = 0; c.e.sway = 0; }
        return arrived;
      }
      return c.mount.update(dt);
    }
  };
  // D81: "gets on the horse" sits on it ready to ride; on anything else it
  // sits on top. "gets off", "gets down" hop down beside whatever it was on.
  EFFECTS["get on"] = {
    begin: function (c) {
      var t = c.target;
      if (!t || t === c.e || !t.alive || t.family === "sky") { c.done = true; return; }
      if (t.def.rideable || t.family === "quadruped" || t.family === "vehicle") {
        if (c.e.held === t.id || t.held === c.e.id) { c.done = true; return; }
        c.e.riding = t.id; c.e.onTop = t.id; c.e.x = t.x; c.e.y = 0; c.e.inside = null;
        c.self.setPose(c.e, "ride"); c.e.facing = t.facing;
        c.self.puff(t.x, G - 6);
        return;
      }
      c.sit = true; c.cmd = { verb: "sit", prep: "on", target: t.id, id: c.e.id };
      EFFECTS.sit.begin(c);
    },
    update: function (c, el, dt) {
      if (c.done) return true;
      if (c.sit) return EFFECTS.sit.update(c, el, dt);
      return el > 0.5;
    }
  };
  EFFECTS["get off"] = {
    begin: function (c) {
      var e = c.e, self = c.self, base = e.onTop ? self.get(e.onTop) : null;
      if (c.target && c.target !== e && (!base || base !== c.target)) { self.bubble(e, "I am not on the " + c.target.kind + ".", 1.6); c.done = true; return; }
      if (!base) {
        if (e.y < -2 && !e.hover) { c.done = true; return; }
        self.bubble(e, "I am already down.", 1.4); c.done = true; return;
      }
      c.y0 = (base.y || 0) - self.seatHeight(base);
      c.x0 = e.x;
      var side = e.facing || 1;
      c.x1 = clampX(base.x + side * (self.halfWidth(base) + self.halfWidth(e) * 0.6 + 6));
      e.onTop = null; e.riding = null; e.inside = null;
      e.y = c.y0; e.inFlight = true;
      self.setPose(e, "jump");
      c.T = Math.max(0.35, Math.sqrt(-c.y0 / 400 + 0.1)) / self.gravityScale();
    },
    update: function (c, el) {
      if (c.done) return true;
      var k = Math.min(1, el / c.T);
      c.e.x = lerp(c.x0, c.x1, k);
      c.e.y = c.y0 * (1 - k * k) - 4 * 14 * k * (1 - k);
      if (k >= 1) { c.e.y = 0; c.e.inFlight = false; c.self.puff(c.e.x, G - 6); c.self.setPose(c.e, "stand"); return true; }
      return false;
    }
  };
  EFFECTS.leave = {
    begin: function (c) { c.walk = c.self.makeMove(c.e, { type: "move", id: c.e.id, gait: "walk", to: { dir: c.e.x > W / 2 ? "right" : "left" }, speed: 1 }); c.walk.goalX = c.e.x > W / 2 ? W + 60 : -60; },
    update: function (c, el, dt) {
      var edgeX = c.e.x > W / 2 ? W + 70 : -70;
      c.e.facing = edgeX > c.e.x ? 1 : -1;
      if (c.e.pose !== "walk") c.self.setPose(c.e, "walk");
      c.e.x += c.e.facing * 120 * dt; c.e.phase += dt * 5;
      if (Math.abs(c.e.x - edgeX) < 4) { c.e.hidden = true; c.e.offstage = true; c.self.setPose(c.e, "stand"); return true; }
      return false;
    }
  };
  EFFECTS.enter = {
    begin: function (c) {
      var t = c.target || c.self.nearest(c.e, function (o) { return o.def.container; });
      if (!t) { c.done = true; return; }
      c.walk = c.self.makeMove(c.e, { type: "move", id: c.e.id, gait: "walk", to: { target: t.id, prep: "into" }, speed: c.cmd.speed });
      if (t.def.states && t.def.states.indexOf("open") >= 0) t.state.open = true;
    },
    update: function (c, el, dt) { if (c.done) return true; return c.walk.update(dt); }
  };
  EFFECTS.exit = {
    begin: function (c) {
      var box = c.self.get(c.e.inside);
      c.e.inside = null;
      if (box) { c.e.x = clampX(box.x + box.facing * (c.self.halfWidth(box) + c.self.halfWidth(c.e))); c.e.facing = box.facing; }
      else if (c.e.offstage) { c.e.hidden = false; c.e.offstage = false; c.e.x = c.e.x > W / 2 ? W - 60 : 60; }
      c.self.setPose(c.e, "walk");
    },
    update: function (c, el) { c.e.phase += 0.1; if (el > 0.5) { c.self.setPose(c.e, "stand"); return true; } return false; }
  };
  EFFECTS.stop = {
    begin: function (c) {
      var e = c.e, self = c.self;
      self.running = self.running.filter(function (task) { if (task.e !== e || task.isThis) return true; if (task.onStop) task.onStop(); return false; });
      self.endLoopsOf(e);
      e.following = null; e.fleeing = null; e.hover = e.hover && c.cmd.cancel !== "fly";
      var cancel = c.cmd.cancel;
      if (cancel === "sleep" || cancel === "lie down" || cancel === "sit" || cancel === "hide" || cancel === "kneel") { self.setPose(e, "stand"); e.onTop = null; e.inside = null; e.behind = null; }
      else if (cancel === "hold" || cancel === "carry" || cancel === "pick up") { if (e.held) self.release(self.get(e.held)); e.held = null; }
      else if (cancel && L.verbs[cancel] && L.verbs[cancel].face) e.face = "neutral";
      else if (!cancel && e.pose !== "sleep" && e.pose !== "sit") self.setPose(e, "stand");
      if (cancel === "cry" || cancel === "laugh" || cancel === "smile") e.face = "neutral";
      if (cancel && !self.running.some(notHabit) && MOVE_POSES[e.pose]) self.setPose(e, "stand");
    },
    update: function (c, el) { return el > 0.3; }
  };
  EFFECTS.wait = simplePose("look", 1.5);
  EFFECTS.follow = {
    begin: function (c) {
      if (!c.target || c.target === c.e) { c.done = true; return; }
      c.e.following = c.target.id; c.e.chasing = false;
    },
    update: function (c, el) { return c.done || el > 1.5; }
  };
  EFFECTS.chase = {
    begin: function (c) {
      if (!c.target || c.target === c.e) { c.done = true; return; }
      c.e.following = c.target.id; c.e.chasing = true;
      c.target.fleeing = c.e.id; c.target.face = "scared";
      c.self.running.push({ e: c.target, keepOnRemove: true, until: c.self.time + 3.5, update: function () {
        if (c.self.time < this.until && c.target.fleeing) return false;
        c.target.fleeing = null; c.e.following = null; c.e.chasing = false;
        c.self.setPose(c.target, "stand"); c.self.setPose(c.e, "stand"); c.target.face = "neutral";
        return true;
      } });
    },
    update: function (c, el) { return c.done || el > 1.0; }
  };
  EFFECTS.sit = {
    begin: function (c) {
      var t = c.target;
      // sitting on something tiny and alive: it scoots away and the sitter lands on the ground (strange combinations, D53)
      if (t && t !== c.e && c.self.surprises() && isCreature(t.def) && !t.heldBy && t.onTop !== c.e.id && c.self.halfWidth(t) < c.self.halfWidth(c.e) * 0.6) {
        c.scoot = t; c.self.setPose(c.e, "sit"); return;
      }
      // D80: "sits under the tree", "sits behind the box": not on top of it
      if (t && SETTLE_UNDER[c.cmd.prep] && c.self.settleAt(c.e, t, c.cmd.prep)) { c.self.setPose(c.e, "sit"); return; }
      if (t && t !== c.e && (c.cmd.prep === "on" || c.cmd.prep === "onto" || c.cmd.prep === "in" || c.cmd.prep === "upon" || t.def.sittable || t.family === "prop" || t.family === "scenery" || t.family === "vehicle" || t.family === "quadruped") && t.family !== "sky" && t.onTop !== c.e.id && t.heldBy !== c.e.id) {
        c.e.onTop = t.id; c.e.x = t.x;
        // something far too wide for a little chair: it will not hold
        if (c.self.surprises() && t.def.sittable && t.family === "prop" && c.e.family === "quadruped" && (c.e.def.size || 1) * c.e.scale >= 1.4) c.crack = t;
      }
      c.self.setPose(c.e, "sit");
    },
    update: function (c, el) {
      if (c.scoot) {
        var small = c.scoot, sitter = c.e, world = c.self;
        if (el > 0.25 && !c.scooted) {
          c.scooted = true;
          if (small.alive) {
            small.x = clampX(small.x + (small.x >= sitter.x ? 1 : -1) * (world.halfWidth(sitter) + 40));
            small.facing = sitter.x >= small.x ? 1 : -1; small.blinkUntil = world.time + 0.5;
            world.bubble(small, "Squeak!", 1.0, "small");
          }
          sitter.y = 0; sitter.face = "surprised"; world.puff(sitter.x, G - 10); world.sting("thud");
        }
        if (el > 1.0 && !c.oof) { c.oof = true; sitter.face = "silly"; world.bubble(sitter, "Oof.", 1.2); }
        return el > 2.0;
      }
      if (c.crack) {
        var t = c.crack, e = c.e, self = c.self;
        if (el > 0.4 && !c.cracked) {
          c.cracked = true;
          t.state.broken = true; self.setPose(t, "lieDown"); t.x = clampX(t.x + e.facing * (self.halfWidth(e) + self.halfWidth(t)));
          e.onTop = null; e.y = 0; e.face = "surprised";
          self.puff(e.x, G - 10); self.sting("thud"); self.bubble(e, "CRACK!", 0.9, "big");
        }
        if (el > 1.3 && !c.oops) { c.oops = true; e.face = "silly"; self.bubble(e, "Oops.", 1.2); }
        return el > 2.2;
      }
      return el > 0.4;
    }
  };
  // D80: "The cat stands on the box.": it stays up there; "stands under the tree": under it
  EFFECTS.stand = { begin: function (c) {
    if (!c.e.riding && c.cmd.prep && c.self.settleAt(c.e, c.target, c.cmd.prep)) { c.self.setPose(c.e, "stand"); return; }
    c.e.onTop = c.e.riding ? c.e.onTop : null; c.e.riding = null; c.self.setPose(c.e, "stand");
  }, update: function (c, el) { return el > 0.3; } };
  EFFECTS["lie down"] = settling(stayPose("lieDown", 0.6));
  EFFECTS.kneel = settling(stayPose("kneel", 0.6));
  EFFECTS.bow = simplePose("bow", 1.1);
  EFFECTS.turn = { begin: function (c) { c.e.facing = c.cmd.dir === "left" ? -1 : c.cmd.dir === "right" ? 1 : -c.e.facing; }, update: function (c, el) { return el > 0.3; } };
  EFFECTS["turn around"] = EFFECTS.turn;
  EFFECTS.look = {
    begin: function (c) {
      if (c.target && c.target !== c.e) c.e.facing = c.target.x >= c.e.x ? 1 : -1;
      c.e.lookUp = !!(c.target && c.target.family === "sky") || c.cmd.dir === "up";
      c.self.setPose(c.e, "look");
    },
    update: function (c, el) { if (el > 1.2) { c.e.lookUp = false; c.self.setPose(c.e, "stand"); return true; } return false; }
  };
  EFFECTS["look at"] = EFFECTS.look;
  // a change of feeling: the face changes, turned to whoever caused it, with a small show for the strong ones (D46)
  EFFECTS.feel = {
    begin: function (c) {
      var e = c.e, self = c.self, face = c.cmd.face || "happy";
      var other = c.target && c.target !== c.e ? c.target : null;
      if (other) { e.facing = other.x >= e.x ? 1 : -1; if (!other.heldBy) other.facing = e.x >= other.x ? 1 : -1; }
      e.face = face;
      if (face === "sad") { self.setPose(e, "cry"); self.spray("tear", e.x, G - self.height(e) * 0.8, 4, 10, -20); }
      else if (face === "angry" || face === "grumpy") { self.setPose(e, "stop"); self.bubble(e, face === "angry" ? "Grr!" : "Hmph!", 1.0, "small"); }
      else if (face === "scared") self.setPose(e, "shiver");
      else if (face === "happy" || face === "excited" || face === "proud") self.setPose(e, "wave");
      else if (face === "sleepy") self.setPose(e, "sit");
      else self.setPose(e, "stand");
    },
    update: function (c, el) { if (el > 1.2) { c.self.setPose(c.e, "stand"); return true; } return false; }
  };
  EFFECTS.hide = {
    begin: function (c) {
      var t = c.target || c.self.nearest(c.e, function (o) { return o.family === "scenery" || o.def.container || o.family === "vehicle" || (o.family === "prop" && c.self.height(o) > c.self.height(c.e) * 0.5); });
      if (t && t !== c.e) {
        if ((c.cmd.prep === "in" || c.cmd.prep === "into" || c.cmd.prep === "inside") && t.def.container) { c.e.inside = t.id; c.e.x = t.x; }
        else if (c.self.surprises() && c.cmd.prep === "under" && isCreature(c.e.def) && c.self.height(c.e) > c.self.height(t) * 1.2) {
          // far too big to fit under there: it squeezes itself down until it does, and grows back when it comes out
          c.squeeze = t; c.e.x = t.x; c.scale0 = c.e.scale; c.e.squeezedFrom = c.e.scale;
          c.fit = c.e.scale * c.self.height(t) / c.self.height(c.e) * 0.9;
        }
        else { c.e.behind = t.id; c.e.x = t.x + (c.cmd.prep === "under" ? 0 : -t.facing * c.self.halfWidth(t) * 0.5); }
      }
      c.self.setPose(c.e, "hide");
    },
    update: function (c, el) {
      if (c.squeeze) {
        var k = Math.min(1, el / 1.2);
        c.e.scale = lerp(c.scale0, c.fit, k);
        if (k >= 1 && !c.e.behind && c.squeeze.alive) { c.e.behind = c.squeeze.id; c.self.puff(c.e.x, G - 10); c.self.bubble(c.e, "eep", 1.0, "small"); }
        return el > 1.8;
      }
      return el > 0.6;
    }
  };
  EFFECTS.sleep = {
    begin: function (c) {
      if (c.cmd.prep) c.self.settleAt(c.e, c.target, c.cmd.prep);   // D80: "sleeps in the box"
      c.self.setPose(c.e, "sleep"); c.e.face = "neutral";
      var naps = c.self.again(c.e, "sleep");
      if (naps >= 2 && naps < 10) { var zs = ""; for (var i = 0; i < naps; i++) zs += "z"; c.self.bubble(c.e, zs, 1.6, "thought"); }
      if (naps >= 10) { c.self.endStreak(c.e, "sleep"); c.dreamFloat = true; c.e.inFlight = true; c.self.bubble(c.e, "Zzzzzzzzzz", 3.4, "thought"); }
    },
    update: function (c, el) {
      if (!c.dreamFloat) return el > 1.0;
      // the tenth sleep: the sleeper floats up inside its dream, until a pop wakes it and it drops
      var e = c.e, self = c.self;
      if (el < 1.5) e.y = -60 * (el / 1.5);
      else if (el < 3.5) e.y = -60 + Math.sin(el * 2) * 4;
      else if (!c.popped) { c.popped = true; self.sting("pop"); e.inFlight = false; self.bubbles = self.bubbles.filter(function (b) { return b.id !== e.id; }); }
      else if (e.y >= 0) { self.setPose(e, "stand"); e.face = "surprised"; self.puff(e.x, G - 8); self.sting("thud"); self.bubble(e, "Huh?!", 1.4); return true; }
      return false;
    }
  };
  EFFECTS.wake = { begin: function (c) { c.self.setPose(c.e, "stand"); c.e.face = "happy"; if (c.target && c.target !== c.e) { c.self.setPose(c.target, "stand"); c.target.face = "surprised"; c.self.bubble(c.e, "Wake up!", 1.2); } }, update: function (c, el) { return el > 0.5; } };
  EFFECTS.dream = {
    begin: function (c) {
      c.self.setPose(c.e, "sleep");
      // D75: "The girl dreams of a pony.": the pony is in the cloud, not on the stage
      var picture = c.cmd.about ? c.self.sketch(c.cmd.about, c.cmd.aboutParts, c.cmd.aboutScale) : null;
      if (picture) { c.self.bubble(c.e, "zzz", 2.2, "thought", "think", picture); return; }
      c.self.bubble(c.e, c.target && c.target !== c.e ? "zzz ... " + c.target.kind + " ..." : "zzz ...", 2.2, "thought");
    },
    update: function (c, el) { return el > 2.0; }
  };

  // ---------- hands ----------

  EFFECTS["pick up"] = {
    begin: function (c) {
      var t = c.target;
      if (!t || !t.alive || t === c.e || t.held === c.e.id) { c.done = true; return; }
      c.self.setPose(c.e, "bend");
      // something far too big for the lifter: a strain first, then up it goes anyway (strange combinations, D53)
      if (c.self.surprises() && !t.heldBy && c.self.halfWidth(t) > c.self.halfWidth(c.e) * 2.5) { c.strain = true; c.self.bubble(c.e, "Hnnngh!", 1.0); }
    },
    update: function (c, el) {
      if (c.done) return true;
      if (c.strain) {
        if (el < 1.1) { c.e.sway = Math.sin(el * 40) * 3; return false; }
        c.e.sway = 0;
        if (c.target.alive) {
          c.self.attach(c.e, c.target);
          c.self.spray("spark", c.e.x, G - c.self.height(c.e) - 10, 8, 30, 30);
          c.self.bubble(c.e, "So strong!", 1.4); c.e.face = "proud";
          var stack2 = c.self.stackOf(c.e);
          if (stack2.length - 1 >= 9) c.self.running.push(c.self.toppleTask(stack2));
        }
        c.self.setPose(c.e, "stand"); return true;
      }
      if (el > 0.45) {
        if (c.target.alive) {
          c.self.attach(c.e, c.target);
          var stack = c.self.stackOf(c.e);
          if (stack.length - 1 >= 9 && c.self.surprises()) c.self.running.push(c.self.toppleTask(stack));
        }
        c.self.setPose(c.e, "stand"); return true;
      }
      return false;
    }
  };
  EFFECTS["put on"] = {
    begin: function (c) {
      var t = c.target;
      if (!t || t === c.e) { c.done = true; return; }
      if (!t.def.wearPart) { c.self.bubble(c.e, "I cannot wear a " + t.kind + ".", 1.6); c.done = true; return; }
      c.self.setPose(c.e, "bend");
    },
    update: function (c, el) { if (c.done) return true; if (el > 0.5 && !c.did) { c.did = true; if (c.target.alive) c.self.putOn(c.e, c.target); c.self.puff(c.e.x, G - c.self.height(c.e) * 0.6); } if (el > 0.9) { c.self.setPose(c.e, "stand"); c.e.face = "proud"; return true; } return false; }
  };
  EFFECTS["take off"] = {
    begin: function (c) {
      var t = c.target, e = c.e;
      var part = t ? (t.def.wearPart || t.kind) : null;
      // "takes off the hat" names a hat the parser put on the stage: that one becomes the dropped hat
      if (!part || !e.present || !e.present[part]) { c.self.bubble(e, part ? "I am not wearing a " + (t ? t.kind : part) + "." : "Take off what?", 1.6); if (t && t !== e && t.appearT === c.self.time) c.self.remove(t.id, "unused"); c.done = true; return; }
      c.part = part; c.reuse = t && t !== e && !t.heldBy ? t : null;
      c.self.setPose(e, "bend");
    },
    update: function (c, el) { if (c.done) return true; if (el > 0.5 && !c.did) { c.did = true; c.self.takeOff(c.e, c.part, c.reuse); } if (el > 0.9) { c.self.setPose(c.e, "stand"); return true; } return false; }
  };
  EFFECTS.hold = {
    begin: function (c) { if (c.target && c.target !== c.e) c.self.attach(c.e, c.target); c.self.setPose(c.e, "stand"); },
    update: function (c, el) { return el > 0.4; }
  };
  EFFECTS.carry = {
    begin: function (c) {
      if (!c.target || c.target === c.e) { c.done = true; return; }
      c.self.attach(c.e, c.target);
      var dest = c.other ? { target: c.other.id, prep: c.cmd.prep || "to" } : c.cmd.home ? { home: true } : { dir: "forward" };
      c.walk = c.self.makeMove(c.e, { type: "move", id: c.e.id, gait: "walk", to: dest, speed: c.cmd.speed });
    },
    update: function (c, el, dt) { return c.done || c.walk.update(dt); }
  };
  EFFECTS["put down"] = {
    begin: function (c) {
      var e = c.e, t = c.target, self = c.self;
      if (t && t !== e && e.held !== t.id) {
        if (t.heldBy === e.id) return;
        if (e.heldBy === t.id) self.bubble(e, "I am not holding the " + t.kind + "!", 1.8);
        else if (e.held) self.bubble(e, "I am holding the " + self.get(e.held).kind + ".", 1.8);
        else self.bubble(e, "I am not holding the " + t.kind + ".", 1.8);
        c.done = true; return;
      }
      if (!e.held) { self.bubble(e, "My hands are empty.", 1.6); c.done = true; return; }
      self.setPose(e, "bend");
    },
    update: function (c, el) {
      if (c.done) return true;
      if (el > 0.4) { var held = c.self.get(c.e.held); if (held) c.self.release(held); c.e.held = null; c.self.setPose(c.e, "stand"); return true; }
      return false;
    }
  };
  EFFECTS.drop = {
    begin: function (c) {
      var held = c.self.get(c.e.held);
      if (c.target && c.target !== c.e && c.e.held !== c.target.id) { c.self.bubble(c.e, "I am not holding the " + c.target.kind + ".", 1.6); c.done = true; return; }
      if (!held) { c.self.bubble(c.e, "My hands are empty.", 1.6); c.done = true; return; }
      var y0 = held.heldY !== undefined ? held.heldY - G : -40;
      c.self.release(held);
      held.y = y0;
      c.self.running.push(c.self.dropTask(held));
    },
    update: function (c, el) { return c.done || el > 0.5; }
  };
  EFFECTS.give = {
    begin: function (c) {
      var thing = c.target, to = c.other;
      if (thing && !to && c.cmd.prep === "to") { to = thing; thing = c.self.get(c.e.held); }
      if (!thing && c.e.held) { thing = c.self.get(c.e.held); }
      if (!thing || !to || to === c.e) { c.self.bubble(c.e, "Give what to whom?", 1.5); c.done = true; return; }
      if (thing.heldBy !== c.e.id) c.self.attach(c.e, thing);
      c.thing = thing; c.to = to;
      c.walk = c.self.needsApproach(c.e, to) ? c.self.makeMove(c.e, { type: "move", id: c.e.id, gait: "walk", to: { target: to.id, prep: "to" }, speed: c.cmd.speed }) : null;
      c.stage = c.walk ? 0 : 1;
    },
    update: function (c, el, dt) {
      if (c.done) return true;
      if (c.stage === 0) { if (c.walk.update(dt)) { c.stage = 1; c.t1 = el; c.self.setPose(c.e, "point"); } return false; }
      if (el - (c.t1 || 0) > 0.6) {
        if (c.thing.alive && c.to.alive) { c.self.attach(c.to, c.thing); c.to.face = "happy"; c.to.facing = c.e.x >= c.to.x ? 1 : -1; c.self.bubble(c.to, "Thank you!", 1.2); }
        c.self.setPose(c.e, "stand"); return true;
      }
      return false;
    }
  };
  EFFECTS.take = {
    begin: function (c) {
      var t = c.target;
      if (!t || t === c.e) { c.done = true; return; }
      var from = c.self.get(t.heldBy);
      if (from && from !== c.e) { from.face = "surprised"; c.self.bubble(from, "Hey!", 1.0); }
      c.self.setPose(c.e, "bend");
    },
    update: function (c, el) { if (c.done) return true; if (el > 0.45) { if (c.target.alive) c.self.attach(c.e, c.target); c.self.setPose(c.e, "stand"); return true; } return false; }
  };
  function flingEffect(pickFirst, height) {
    return {
      begin: function (c) {
        var thing = c.target, to = c.other;
        if (thing && !to && c.cmd.prep && (c.cmd.prep === "to" || c.cmd.prep === "at") && c.e.held) { to = thing; thing = c.self.get(c.e.held); }
        if (!thing || thing === c.e) { c.done = true; return; }
        if (pickFirst && thing.heldBy !== c.e.id) c.self.attach(c.e, thing);
        c.thing = thing; c.to = to;
        c.self.setPose(c.e, pickFirst ? "throw" : "kick");
        if (to && to !== c.e) c.e.facing = to.x >= c.e.x ? 1 : -1;
      },
      update: function (c, el) {
        if (c.done) return true;
        if (el > 0.35 && !c.flung) {
          c.flung = true;
          var thing = c.thing, to = c.to, self = c.self;
          if (thing.heldBy === c.e.id) { c.e.held = null; thing.heldBy = null; thing.overhead = false; }
          var flings = self.again(c.e, "fling " + thing.id);
          var landX = to ? clampX(to.x - (to.x >= c.e.x ? 1 : -1) * (self.halfWidth(to) + self.halfWidth(thing) + 4)) : clampX(c.e.x + c.e.facing * 220 * (1 + 0.15 * (flings - 1)));
          if (to && to.def.water) landX = to.x;
          var y0 = thing.heldY !== undefined ? thing.heldY - G : -20;
          thing.heldY = undefined; thing.y = y0; thing.onTop = null;
          if (flings >= 10) { self.endStreak(c.e, "fling " + thing.id); self.running.push(self.satelliteTask(thing, c.e)); }
          else
          { var caught = to && isCreature(to.def) && !HURT_VERBS[c.cmd.verb];
          self.running.push(self.arcTask(thing, landX, 0, 0.7, height, function () {
            if (to && to.def.water && to.alive) {
              // into the pond: a splash, and a frog comes up with it
              thing.state.wet = true; self.spray("drop", thing.x, G - 10, 10, 40, 70);
              if (self.surprises() && L.nouns.frog) self.frogFromPond(to, thing);
            }
            else if (caught && to.alive && thing.alive && self.random() < 0.7) {
              self.attach(to, thing); to.face = "happy"; self.setPose(to, "wave"); to.catchUntil = self.time + 0.6;
              if (self.surprises() && to.family === "quadruped" && thing.kind === "ball" && c.e.alive) self.running.push(self.fetchTask(to, thing, c.e));
            }
            else {
              self.puff(thing.x, G - 8);
              // D81: a kicked ball rolls on and slows down; a thrown one bounces once
              if (!pickFirst && ROLLS.test(thing.kind) && !to) self.running.push(self.rollTask(thing, c.e.facing, 170, 1.6));
              else if (thing.kind === "ball") self.running.push(self.arcTask(thing, clampX(thing.x + c.e.facing * 40), 0, 0.4, 20, null));
              if (self.surprises() && to && to.alive && isCreature(to.def) && !HURT_VERBS[c.cmd.verb] && Math.abs(thing.x - to.x) < self.halfWidth(to) + 24) { to.face = "silly"; to.blinkUntil = self.time + 0.6; self.bubble(to, "Bonk.", 1.0, "small"); }
            }
            if (to && isCreature(to.def) && HURT_VERBS[c.cmd.verb]) { self.bubble(to, pick(HURT_LINES, self.random), 1.8); to.blinkUntil = self.time + 1.0; to.face = "surprised"; }
          })); }
        }
        if (el > 0.8) { c.self.setPose(c.e, "stand"); return true; }
        return false;
      }
    };
  }
  EFFECTS.throw = flingEffect(true, 90);
  EFFECTS.kick = {
    begin: function (c) {
      var t = c.target;
      if (!t || t === c.e) { c.done = true; return; }
      if (isCreature(t.def)) {
        // kicking a creature hurts: it says so, and nothing flies
        c.self.setPose(c.e, "kick");
        c.self.bubble(t, pick(HURT_LINES, c.self.random), 1.8); t.blinkUntil = c.self.time + 1.0; t.face = "surprised";
        c.e.face = "sad"; c.hurt = true; return;
      }
      flingEffect(false, 60).begin(c);
    },
    update: function (c, el) {
      if (c.done) return true;
      if (c.hurt) { if (el > 0.9) { c.self.setPose(c.e, "stand"); return true; } return false; }
      return flingEffect(false, 60).update(c, el);
    }
  };
  EFFECTS.catch = {
    begin: function (c) {
      var self = c.self;
      var flying = c.target && c.target.inFlight ? c.target : self.nearest(c.e, function (o) { return o.inFlight; });
      if (flying) { self.running = self.running.filter(function (task) { return task.e !== flying; }); flying.inFlight = false; self.attach(c.e, flying); }
      else if (c.target && c.target !== c.e) self.attach(c.e, c.target);
      c.e.face = "happy"; self.setPose(c.e, "wave");
    },
    update: function (c, el) { if (el > 0.6) { c.self.setPose(c.e, "stand"); return true; } return false; }
  };
  function shoveEffect(pulling) {
    return {
      begin: function (c) {
        var t = c.target;
        if (!t || t === c.e) { c.done = true; return; }
        if (t.heldBy) c.self.release(t);
        c.dirn = t.x >= c.e.x ? 1 : -1;
        if (pulling) c.dirn = -c.dirn;
        c.e.facing = pulling ? -c.dirn : c.dirn;
        c.self.setPose(c.e, pulling ? "pull" : "push");
        c.dist = isCreature(t.def) ? 40 : 120;
        if (pulling && t.sunk) { c.dist = 90; c.self.unsink(t); }
        c.moved = 0;
        if (isCreature(t.def)) { t.face = "surprised"; c.self.bubble(t, "Hey!", 1.0); }
        if (c.other && c.cmd.prep === "to") { c.dist = Math.max(10, Math.abs(c.other.x - t.x) - c.self.halfWidth(c.other) - c.self.halfWidth(t)); }
      },
      update: function (c, el, dt) {
        if (c.done) return true;
        var step = Math.min(c.dist - c.moved, 90 * dt);
        if (step > 0) {
          var t = c.target;
          var nx = clampX(t.x + c.dirn * step);
          step = Math.abs(nx - t.x);
          t.x = nx; c.e.x = t.x - c.dirn * (c.self.halfWidth(t) + c.self.halfWidth(c.e) + 2);
          c.moved += step;
          if (t.pose !== "slide" && !isCreature(t.def)) c.self.setPose(t, "slide");
          c.e.phase += dt * 6;
          if (step <= 0.01) c.moved = c.dist;
          return false;
        }
        c.self.setPose(c.e, "stand"); if (c.target.pose === "slide") c.self.setPose(c.target, "stand");
        return true;
      }
    };
  }
  EFFECTS.push = shoveEffect(false);
  EFFECTS.pull = shoveEffect(true);
  function openEffect(open) {
    return {
      begin: function (c) {
        var t = c.target;
        if (!t || t === c.e) { c.done = true; return; }
        t.state.open = open;
        c.self.setPose(c.e, "open");
        if (!open) c.self.entities.forEach(function (o) { if (o.inside === t.id && o.alive) { /* stays inside, hidden */ } });
        // D65: a treasure chest opens with a glitter and gold spills out; one
        // chest in five holds socks. A message in a bottle is read out.
        if (open && t.def.spills) {
          c.self.sting("glitter");
          t.state.socks = c.self.random() > 0.8;
          if (t.state.socks) { c.e.face = "silly"; c.self.bubble(c.e, "Socks?!", 1.6); }
          else { c.e.face = "happy"; c.self.bubble(c.e, "Treasure!", 1.6); c.self.spray("coin", t.x, G - c.self.height(t), 10, c.self.halfWidth(t), 120); }
          c.self.spray("spark", t.x, G - c.self.height(t), 8, c.self.halfWidth(t) * 1.5, 40);
        }
        if (open && t.def.message) { c.e.face = "surprised"; c.self.bubble(c.e, t.def.message, 2.6); }
      },
      update: function (c, el) { if (c.done) return true; if (el > 0.7) { c.self.setPose(c.e, "stand"); return true; } return false; }
    };
  }
  EFFECTS.open = openEffect(true);
  EFFECTS.close = openEffect(false);
  EFFECTS.dig = {
    begin: function (c) {
      c.self.setPose(c.e, "dig");
      c.spot = clampX(c.e.x + c.e.facing * (c.self.halfWidth(c.e) + 16));
    },
    update: function (c, el) {
      if (el > 0.5 && !c.dug && L.nouns.hole) {
        c.dug = true;
        var hole = c.self.spawn({ type: "spawn", id: "hole_" + (c.self.order++), kind: "hole", parts: {}, scale: 1 });
        if (hole) { hole.x = c.spot; }
        c.self.spray("dirt", c.spot, G - 4, 8, 20, 40);
      }
      if (c.target && c.target !== c.e && el > 1.2 && !c.up) {
        // dig up X: it comes out of the ground
        c.up = true; c.target.x = c.spot; c.target.y = 0; c.target.state.planted = false; c.target.hidden = false; c.self.puff(c.spot, G - 10);
        if (c.target.sunk) c.self.unsink(c.target);
      }
      if (c.e.family === "quadruped" && !c.target && c.self.surprises()) {
        // a dog digs with its whole self: down it goes, and up it comes wearing a hat it found down there
        if (el > 0.5 && el < 1.3) { c.e.sunk = Math.min(0.8, (el - 0.5) / 0.8 * 0.8); if (Math.floor(el * 10) !== Math.floor((el - 1 / 60) * 10)) c.self.spray("dirt", c.e.x, G - 4, 3, c.self.halfWidth(c.e), 50); }
        else if (el >= 1.3 && el < 1.7) { c.e.sunk = 0.8 * (1 - (el - 1.3) / 0.4); }
        else if (el >= 1.7 && !c.found) {
          c.found = true; c.e.sunk = 0; c.self.puff(c.e.x, G - 10); c.e.face = "happy";
          if (L.nouns.hat && !(c.e.specs.hat && c.e.specs.hat.present)) {
            var hat = c.self.spawn({ type: "spawn", id: "hat_" + (c.self.order++), kind: "hat", parts: {}, scale: 1 });
            if (hat) { hat.x = c.e.x; c.self.putOn(c.e, hat); c.self.bubble(c.e, "Look!", 1.2); }
          }
        }
        if (el > 2.4) { c.e.sunk = 0; c.self.setPose(c.e, "stand"); return true; }
        return false;
      }
      if (el > 1.6) { c.self.setPose(c.e, "stand"); return true; }
      return false;
    }
  };
  EFFECTS["dig up"] = EFFECTS.dig;
  EFFECTS.plant = {
    begin: function (c) {
      var t = c.target;
      if (!t || t === c.e) { c.done = true; return; }
      if (t.heldBy) c.self.release(t);
      t.x = clampX(c.e.x + c.e.facing * (c.self.halfWidth(c.e) + 14)); t.state.planted = true; t.state.grown = false; t.onTop = null;
      if (t.family === "scenery") t.scale = Math.min(t.scale, 0.35);
      c.self.setPose(c.e, "dig");
    },
    update: function (c, el) {
      if (c.done) return true;
      if (el > 1.0) {
        c.self.setPose(c.e, "stand"); c.self.spray("dirt", c.target.x, G - 4, 6, 20, 30);
        if (c.self.surprises() && isCreature(c.target.def)) c.self.running.push(c.self.popOutTask(c.target));
        return true;
      }
      return false;
    }
  };
  EFFECTS.water = {
    begin: function (c) {
      var t = c.target;
      if (!t || t === c.e) { c.done = true; return; }
      c.self.setPose(c.e, "wash");
      t.state.wet = true;
      c.self.spray("drop", t.x, G - c.self.height(t) - 10, 8, 30, 10);
      if (t.def.fire) c.self.douse(t);
    },
    update: function (c, el) {
      if (c.done) return true;
      var t = c.target;
      if (el > 0.8 && t.state.planted && !c.grown) {
        c.grown = true; t.state.grown = true; t.state.planted = false;
        if (t.kind === "seed" && L.nouns.flower) { var where = t.x; c.self.remove(t.id, "grown"); var fl = c.self.spawn({ type: "spawn", id: "flower_" + (c.self.order++), kind: "flower", parts: {}, scale: 1 }); if (fl) { fl.x = where; fl.growFrom = 0.1; fl.growTo = 1; fl.growK = 0; } }
        else { t.growFrom = t.scale; t.growTo = Math.max(1, t.scale * 2); t.growK = 0; }
      }
      if (el > 1.4) { c.self.setPose(c.e, "stand"); return true; }
      return false;
    }
  };
  EFFECTS.build = {
    begin: function (c) {
      var t = c.target;
      if (!t || t === c.e) { c.done = true; return; }
      t.x = clampX(c.e.x + c.e.facing * (c.self.halfWidth(c.e) + c.self.halfWidth(t) + 8));
      t.growFrom = 0.05; t.growTo = t.scale; t.growK = 0; t.scale = 0.05; t.growSlow = 2.0;
      c.self.setPose(c.e, "paint"); c.e.facing = t.x >= c.e.x ? 1 : -1;
    },
    update: function (c, el) { if (c.done) return true; if (el > 2.2) { c.self.setPose(c.e, "stand"); c.e.face = "proud"; return true; } if (Math.floor(el * 4) !== Math.floor((el - 0.02) * 4)) c.self.puff(c.target.x, G - c.self.height(c.target) * 0.5); return false; }
  };
  EFFECTS.break = {
    begin: function (c) {
      var t = c.target;
      if (!t || t === c.e) { c.done = true; return; }
      if (isCreature(t.def)) { c.self.bubble(t, pick(HURT_LINES, c.self.random), 1.8); t.blinkUntil = c.self.time + 1; t.face = "surprised"; c.done = true; return; }
      c.self.setPose(c.e, "kick");
    },
    update: function (c, el) { if (c.done) return true; if (el > 0.4 && !c.did) { c.did = true; c.target.state.broken = true; c.self.puff(c.target.x, G - c.self.height(c.target) * 0.5); c.self.bubble(c.target, "CRACK!", 0.8, "big"); } if (el > 0.9) { c.self.setPose(c.e, "stand"); return true; } return false; }
  };
  EFFECTS.fix = {
    begin: function (c) { if (!c.target || c.target === c.e) { c.done = true; return; } c.self.setPose(c.e, "paint"); },
    update: function (c, el) { if (c.done) return true; if (el > 1.2) { c.target.state.broken = false; c.target.state.cut = false; c.self.puff(c.target.x, G - c.self.height(c.target) * 0.5); c.self.setPose(c.e, "stand"); c.target.face = "happy"; return true; } return false; }
  };
  EFFECTS.paint = {
    begin: function (c) {
      var t = c.target;
      c.self.setPose(c.e, "paint");
      if (!t || t === c.e) { c.self.spray("paint", c.e.x + c.e.facing * 30, G - 60, 6, 20, 20); return; }
      var names = Object.keys(C.cartoon);
      var colour = c.cmd.colour || names[Math.floor(c.self.random() * names.length)];
      var d = t.def || {};
      var part = d.person || d.monster ? "skin" : d.animal ? "fur" : (t.family === "scenery" && t.def.defaults && t.def.defaults.wall) ? "wall" : (t.def.defaults && t.def.defaults.leaves) ? "leaves" : "body";
      t.specs[part] = { colour: colour, shade: c.cmd.shade, painted: true };
      c.self.recolour(t);
      c.self.spray("paint", t.x, G - c.self.height(t) * 0.6, 8, c.self.halfWidth(t) * 1.5, 20);
      if (c.self.surprises() && d.animal && c.e.def.person) { c.shake = t; c.colour = colour; c.shade = c.cmd.shade; }
    },
    update: function (c, el) {
      if (c.shake && c.shake.alive) {
        // a wet painted animal does what animals do: shakes, and the painter wears the paint too
        if (el > 0.7 && !c.shook) {
          c.shook = true; c.shakeT = el;
          c.self.spray("paint", c.e.x, G - c.self.height(c.e) * 0.6, 10, c.self.halfWidth(c.e) * 2, 30);
          c.e.specs.shirt = { colour: c.colour, shade: c.shade, painted: true }; c.self.recolour(c.e);
          c.e.face = "surprised"; c.self.bubble(c.e, "Hey!", 1.2);
        }
        if (c.shook) { var sk = el - c.shakeT; c.shake.sway = sk < 0.5 ? Math.sin(sk * 40) * 5 : 0; }
      }
      if (el > 1.3) { if (c.shake) c.shake.sway = 0; c.self.setPose(c.e, "stand"); return true; }
      return false;
    }
  };
  EFFECTS.wash = {
    begin: function (c) {
      var t = c.target && c.target !== c.e ? c.target : c.e;
      c.self.setPose(c.e, "wash"); c.what = t;
      c.self.spray("bubble", t.x, G - c.self.height(t) * 0.7, 10, c.self.halfWidth(t) * 2, 30);
    },
    update: function (c, el) { if (el > 1.3) { c.what.state.dirty = false; c.what.state.wet = true; c.what.state.muddy = false; c.self.setPose(c.e, "stand"); return true; } return false; }
  };
  EFFECTS.cut = {
    begin: function (c) {
      var t = c.target;
      if (!t || t === c.e) { c.done = true; return; }
      if (isCreature(t.def)) { c.self.bubble(t, pick(HURT_LINES, c.self.random), 1.8); t.blinkUntil = c.self.time + 1; t.face = "surprised"; c.e.face = "sad"; c.done = true; return; }
      c.self.setPose(c.e, "cut");
    },
    update: function (c, el) { if (c.done) return true; if (el > 0.5 && !c.did) { c.did = true; c.target.state.cut = true; c.self.puff(c.target.x, G - c.self.height(c.target) * 0.5); } if (el > 1.0) { c.self.setPose(c.e, "stand"); return true; } return false; }
  };

  // ---------- eating and drinking ----------

  function eatEffect(kind) {
    return {
      begin: function (c) {
        var t = c.target, e = c.e, self = c.self;
        if (!t || !t.alive) { c.done = true; return; }
        if (t === e) {
          // eating yourself: it only hurts (strange combinations, D53)
          if (self.surprises() && kind !== "drink") { c.selfBite = true; self.setPose(e, "eat"); } else c.done = true;
          return;
        }
        self.setPose(e, kind === "drink" ? "drink" : "eat");
        c.protectedOne = isCreature(t.def) && !self.settings().cartoonGulp;
        c.gulp = isCreature(t.def) && !!self.settings().cartoonGulp;
        if (self.surprises() && !isCreature(t.def) && (kind === "eat" || kind === "drink")) {
          if (self.bigMeal(e, t)) { c.bigMeal = true; c.mealHome = { x: t.x, y: t.y }; }
          else if (kind === "drink" && !t.def.drinkable && !t.def.water && t.family !== "sky") c.clunk = true;
        }
        if (c.protectedOne) {
          self.bubble(t, pick(HURT_LINES, self.random), 1.8);
          t.blinkUntil = self.time + 1.0;
          t.face = "surprised";
        }
        if (kind === "bite") c.until = (t.eatK || 0) + 0.3;
      },
      update: function (c, el, dt) {
        if (c.done) return true;
        var t = c.target, e = c.e, self = c.self;
        if (!t.alive) { self.setPose(e, "stand"); return true; }
        if (c.selfBite) {
          if (el > 0.5 && !c.ow) { c.ow = true; self.bubble(e, "Ow!", 1.2, "big"); e.face = "sad"; e.blinkUntil = self.time + 0.6; }
          if (el > 1.1) { self.setPose(e, "stand"); e.face = "silly"; return true; }
          return false;
        }
        if (c.clunk) {
          // a rock is not a drink: it goes clunk and drops at the drinker's feet
          if (el > 0.6 && !c.clunked) {
            c.clunked = true; t.eatK = 0; t.eatY = undefined; t.y = 0; t.onTop = null;
            if (t.heldBy) self.release(t);
            t.x = clampX(e.x + e.facing * (self.halfWidth(e) + self.halfWidth(t) * 0.5));
            self.bubble(e, "Clunk.", 1.0); self.sting("thud"); e.face = "silly";
          }
          e.sway = c.clunked && el < 1.1 ? Math.sin(el * 40) * 3 : 0;
          if (el > 1.4) { e.sway = 0; self.setPose(e, "stand"); return true; }
          return false;
        }
        var T = c.protectedOne ? 1.0 : kind === "bite" || kind === "lick" ? 0.7 : 1.3;
        var k = Math.min(1, el / T);
        if (!c.protectedOne && kind !== "lick") {
          var from = c.k0 === undefined ? (c.k0 = t.eatK || 0) : c.k0;
          t.eatK = kind === "bite" ? Math.min(c.until, from + (c.until - from) * k) : from + (1 - from) * k;
          var hp = SM.rigs ? SM.rigs.handPoint(e, self.time) : { x: e.x, y: G - 40 };
          t.x += (hp.x - t.x) * Math.min(1, dt * 6);
          t.eatY = hp.y;
          if (t.heldBy) { var holder0 = self.get(t.heldBy); if (holder0 && holder0 !== e) holder0.held = null; t.heldBy = null; }
          t.onTop = null;
        }
        if (k >= 1) {
          if (!c.protectedOne && kind !== "bite" && kind !== "lick") {
            if (c.gulp) {
              // the cartoon gulp: swallowed whole and spat out again
              t.eatK = 0; t.eatY = undefined; t.x = clampX(e.x + e.facing * (self.halfWidth(e) + self.halfWidth(t) + 20)); t.y = -30; t.blinkUntil = self.time + 1;
              self.running.push(self.arcTask(t, t.x, 0, 0.4, 20, null));
              self.bubble(e, "Ptooey!", 1.2);
            } else {
              self.puff(t.x, t.eatY || (G - 30 * t.scale)); self.remove(t.id, "eaten"); c.fedAgain = kind === "eat";
              if (c.bigMeal) { c.fedAgain = false; self.running.push(self.burpTask(e, t, c.mealHome)); }
            }
          }
          if (kind === "bite" && t.eatK >= 0.98) { self.puff(t.x, t.eatY || (G - 30 * t.scale)); self.remove(t.id, "eaten"); }
          if (kind === "lick") { t.state.wet = true; }
          self.setPose(e, "stand");
          e.face = c.protectedOne ? "sad" : "happy";
          if (c.fedAgain) self.fedAgain(e);
          if (self.surprises() && e.kind === "dragon" && kind === "eat" && !c.protectedOne && !c.bigMeal) self.running.push(self.hiccupTask(e));
          return true;
        }
        return false;
      }
    };
  }
  EFFECTS.eat = eatEffect("eat");
  EFFECTS.drink = eatEffect("drink");
  EFFECTS.bite = eatEffect("bite");
  EFFECTS.lick = eatEffect("lick");
  EFFECTS.cook = {
    begin: function (c) {
      var t = c.target;
      if (!t || t === c.e) { c.done = true; return; }
      if (isCreature(t.def)) { c.self.bubble(t, pick(HURT_LINES, c.self.random), 1.8); t.face = "surprised"; c.e.face = "sad"; c.done = true; return; }
      c.self.setPose(c.e, "cook");
      c.pot = c.self.nearest(c.e, function (o) { return o.kind === "pot"; });
      if (c.pot) { if (t.heldBy) c.self.release(t); t.x = c.pot.x; t.hidden = true; }
    },
    update: function (c, el) {
      if (c.done) return true;
      if (Math.floor(el * 3) !== Math.floor((el - 0.02) * 3)) c.self.spray("steam", (c.pot || c.target).x, G - c.self.height(c.pot || c.target) - 6, 2, 10, 30);
      if (el > 1.8) {
        var t = c.target, into = t.kind === "egg" || t.kind === "bread" ? "cake" : "soup";
        if (L.nouns[into] && into !== t.kind) { var x = t.x; c.self.remove(t.id, "cooked"); var dish = c.self.spawn({ type: "spawn", id: into + "_" + (c.self.order++), kind: into, parts: {}, scale: 1 }); if (dish) { dish.x = x; dish.hidden = false; } }
        else { t.hidden = false; t.state.cooked = true; }
        c.self.setPose(c.e, "stand"); c.e.face = "happy"; return true;
      }
      return false;
    }
  };

  // ---------- faces ----------

  EFFECTS.smile = facePose("stand", "happy", 0.8, true);
  // D75: words laughed get a "Ha ha!" in front; words cried wobble in the bubble
  EFFECTS.laugh = {
    begin: function (c) {
      var words = c.cmd.text ? "Ha ha! " + c.cmd.text : "Ha ha ha!";
      c.self.setPose(c.e, "laugh"); c.e.face = "happy"; c.len = Math.max(1.4, 0.9 + words.length * 0.06);
      c.self.bubble(c.e, words, c.len, "normal", "laugh");
    },
    update: function (c, el) { if (el > c.len) { c.self.setPose(c.e, "stand"); return true; } return false; }
  };
  EFFECTS.cry = {
    begin: function (c) {
      c.self.setPose(c.e, "cry"); c.e.face = "sad"; c.self.spray("tear", c.e.x, G - c.self.height(c.e) * 0.8, 4, 10, -20);
      c.len = 1.6;
      if (c.cmd.text) { c.len = Math.max(1.6, 0.9 + c.cmd.text.length * 0.07); c.self.bubble(c.e, c.cmd.text, c.len, "normal", "cry"); }
    },
    update: function (c, el) { if (el > c.len) { c.self.setPose(c.e, "stand"); return true; } return false; }
  };
  EFFECTS.frown = facePose("stand", "grumpy", 0.8, true);
  EFFECTS.yawn = facePose("yawn", "sleepy", 1.2, true);
  EFFECTS.wink = { begin: function (c) { c.e.face = "silly"; c.e.winkUntil = c.self.time + 0.8; if (c.target && c.target !== c.e) c.e.facing = c.target.x >= c.e.x ? 1 : -1; }, update: function (c, el) { return el > 0.8; } };
  EFFECTS.blush = { begin: function (c) { c.e.face = "shy"; c.self.setPose(c.e, "shy"); }, update: function (c, el) { if (el > 1.2) { c.self.setPose(c.e, "stand"); return true; } return false; } };
  EFFECTS.shiver = facePose("shiver", "scared", 1.4, true);
  EFFECTS.sweat = { begin: function (c) { c.self.spray("drop", c.e.x, G - c.self.height(c.e) * 0.9, 5, 20, 10); c.e.face = "sleepy"; c.self.setPose(c.e, "wave"); }, update: function (c, el) { if (el > 1.0) { c.self.setPose(c.e, "stand"); return true; } return false; } };
  EFFECTS.nod = simplePose("nod", 1.0);
  EFFECTS.shake = simplePose("shake", 1.0);
  EFFECTS.shrug = simplePose("shrug", 1.0);

  // ---------- talking ----------

  function talkEffect(defaultText, size, notesToo) {
    return {
      begin: function (c) {
        var e = c.e, self = c.self;
        var t = c.target && c.target !== c.e ? c.target : null;
        if (t) { e.facing = t.x >= e.x ? 1 : -1; if (!t.heldBy) t.facing = e.x >= t.x ? 1 : -1; }
        var text = c.cmd.text;
        if (!text) text = typeof defaultText === "function" ? defaultText(c) : defaultText;
        if (e.def.onlySays) text = e.def.onlySays;
        self.setPose(e, notesToo ? "sing" : "talk");
        var bubbleSize = c.cmd.volume || size;
        if (e.hoarse) { bubbleSize = "small"; e.hoarse = false; }
        else if (bubbleSize === "big") {
          // shouting again and again: bigger letters each time; the tenth is a blast
          var shouts = self.again(e, "shout");
          bubbleSize = Math.min(44, 22 + 3 * (shouts - 1));
          if (shouts >= 10) { self.endStreak(e, "shout"); self.running.push(self.blastTask(e)); e.hoarse = true; }
        } else if (text.replace(/\s+/g, "").length) {
          // the same word again and again: its letters fall out and pile up; the tenth time the pile falls on the speaker
          var key = "say " + text.toLowerCase(), says = self.again(e, key);
          if (says >= 2 && says < 10) self.dropLetters(e, text);
          if (says >= 10) { self.endStreak(e, key); self.running.push(self.pileTopple(e)); }
        }
        self.bubble(e, text, Math.max(1.4, 0.9 + text.length * 0.06), bubbleSize, c.cmd.style || (notesToo ? "sing" : null));
        if (notesToo) self.musicNotes(e.x, G - self.height(e) - 10, 4);
        c.len = Math.max(1.2, 0.9 + text.length * 0.06);
        if (t && !notesToo) self.thingReply(e, t, c.len);
      },
      update: function (c, el) { if (el > c.len) { c.self.setPose(c.e, "stand"); return true; } return false; }
    };
  }
  EFFECTS.say = talkEffect("Hello!", "normal");
  EFFECTS.shout = talkEffect("HEY!", "big");
  EFFECTS.whisper = talkEffect("psst", "small");
  EFFECTS.sing = talkEffect("La la la!", "normal", true);
  EFFECTS.talk = talkEffect(function (c) { return c.target ? "Hello, " + c.target.kind + "!" : "Blah blah blah."; }, "normal");

  // ---------- talk between characters (D75) ----------

  EFFECTS.mumble = talkEffect("mumble mumble", "small");
  EFFECTS.tell = talkEffect(function (c) { return c.target ? "Listen, " + c.target.kind + "!" : "Listen!"; }, "normal");
  (function () {
    var cheer = talkEffect("Hooray!", "big");
    EFFECTS.cheer = {
      begin: function (c) { cheer.begin(c); c.e.face = "happy"; c.self.confetti(c.e.x, headTop(c.self, c.e)); },
      update: cheer.update
    };
  })();

  // A creature that cannot talk answers with its own noise: "Woof?"
  function noiseAnswer(e) {
    var sound = String(e.def.sound || "");
    if (!sound || !/[a-z]/i.test(sound)) return "Hmm?";
    return sound.charAt(0).toUpperCase() + sound.slice(1).toLowerCase() + "?";
  }
  function plainAnimal(def) { return !!(def && def.animal && !def.person && !def.monster); }

  // "The boy asks the dog where the bone is.": the question, then the one
  // asked answers in its own voice. An animal answers with its noise; a yes
  // or no question gets "Yes!" and a nod; asked where or who something is,
  // a thing that is on the stage gets "Over there!" and a point at it;
  // anything else gets "I don't know." and a shrug.
  (function () {
    var ask = talkEffect(function (c) { return c.target && c.target !== c.e ? "Can I ask you something?" : "Hmm?"; }, "normal");
    EFFECTS.ask = {
      begin: function (c) {
        ask.begin(c);
        var t = c.target && c.target !== c.e ? c.target : null;
        c.answers = !!(t && isCreature(t.def) && c.cmd.question);
        c.answered = false;
      },
      update: function (c, el) {
        if (!c.answers) return ask.update(c, el);
        if (el > c.len && !c.answered) {
          c.answered = true;
          c.self.setPose(c.e, "stand");
          c.self.answer(c.target, c.e, c.cmd);
        }
        if (el > c.len + 1.8) { if (c.target.alive) c.self.setPose(c.target, "stand"); return true; }
        return false;
      }
    };
  })();
  World.prototype.answer = function (who, asker, cmd) {
    if (!who.alive) return;
    var self = this, line, pose = "talk", thing = null;
    if (!who.heldBy) who.facing = asker.x >= who.x ? 1 : -1;
    if (plainAnimal(who.def)) line = noiseAnswer(who);
    else if (cmd.question === "yesno") { line = "Yes!"; pose = "nod"; }
    else if ((cmd.question === "where" || cmd.question === "who" || cmd.question === "which") && cmd.about) {
      thing = this.nearest(who, function (o) { return o.kind === cmd.about && o !== asker; });
      if (thing) { line = "Over there!"; pose = "point"; }
    }
    if (!line) { line = "I don't know."; pose = "shrug"; }
    if (thing) {
      if (Math.abs(thing.x - who.x) > 2 && !who.heldBy) who.facing = thing.x >= who.x ? 1 : -1;
      thing.bounceUntil = this.time + 0.6;
      if (!thing.inFlight && !thing.heldBy && !thing.def.water && thing.family !== "sky") self.running.push(self.arcTask(thing, thing.x, thing.y || 0, 0.4, 14, null));
    }
    this.setPose(who, pose);
    this.bubble(who, line, 1.8, "normal", "answer");
  };

  // "The dog answers yes.": a yes nods, a no shakes the head
  (function () {
    var answer = talkEffect("Okay!", "normal");
    EFFECTS.answer = {
      begin: function (c) {
        answer.begin(c);
        var words = String(c.cmd.text || "Okay!").toLowerCase();
        c.nod = /^(yes|yeah|yep|yup|sure|ok|okay|uh huh)\b/.test(words) || !c.cmd.text;
        c.shake = /^(no|nope|nah|never)\b/.test(words);
        if (c.nod || c.shake) c.self.setPose(c.e, c.shake ? "shake" : "nod");
      },
      update: answer.update
    };
  })();

  // "The boy thinks about ice cream.": a thought cloud with the ice cream
  // drawn small inside it; nothing new appears on the stage. "wonders"
  // adds a question mark; words thought are written in the cloud.
  function thinkEffect(style) {
    return {
      begin: function (c) {
        var e = c.e, self = c.self, cmd = c.cmd;
        var picture = cmd.about ? self.sketch(cmd.about, cmd.aboutParts, cmd.aboutScale) : null;
        var text = cmd.text || (picture ? (style === "wonder" ? "?" : "") : (style === "wonder" ? "Hmm?" : "Hmm..."));
        self.setPose(e, "think");
        c.len = Math.max(2.2, 0.9 + text.length * 0.07);
        self.bubble(e, text, c.len, "thought", style, picture);
      },
      update: function (c, el) { if (el > c.len) { c.self.setPose(c.e, "stand"); return true; } return false; }
    };
  }
  EFFECTS.think = thinkEffect("think");
  EFFECTS.wonder = thinkEffect("wonder");

  // "They talk.", "The boy and the girl chat.": they face each other and
  // small "..." bubbles go back and forth, one turn each, for a few seconds
  (function () {
    var talk = EFFECTS.talk;
    var TURN = 0.8, TURNS = 4;
    EFFECTS.talk = {
      begin: function (c) {
        var chat = c.cmd.chat || [];
        if (chat.length < 2 || chat.indexOf(c.e.id) < 0 || c.cmd.text) { c.plain = true; talk.begin(c); return; }
        var self = c.self, e = c.e;
        var others = chat.map(function (id) { return self.get(id); }).filter(function (o) { return o && o.alive && o !== e; });
        var near = others.sort(function (a, b) { return Math.abs(a.x - e.x) - Math.abs(b.x - e.x); })[0];
        if (near && Math.abs(near.x - e.x) > 2 && !e.heldBy) e.facing = near.x >= e.x ? 1 : -1;
        c.place = chat.indexOf(e.id); c.count = chat.length; c.turn = -1;
        c.len = TURN * Math.max(TURNS, chat.length * 2);
      },
      update: function (c, el) {
        if (c.plain) return talk.update(c, el);
        var slot = Math.floor(el / TURN);
        if (slot !== c.turn && slot % c.count === c.place && el < c.len) {
          c.turn = slot;
          c.self.setPose(c.e, "talk");
          c.self.bubble(c.e, "...", TURN * 0.9, "small", "chat");
        } else if (slot !== c.turn && slot % c.count !== c.place) {
          c.turn = slot;
          c.self.setPose(c.e, "stand");
        }
        if (el > c.len) { c.self.setPose(c.e, "stand"); return true; }
        return false;
      }
    };
  })();
  EFFECTS.call = {
    begin: function (c) {
      var t = c.target && c.target !== c.e ? c.target : null;
      c.self.setPose(c.e, "wave");
      c.self.bubble(c.e, c.cmd.text || (t ? "Hey, " + t.kind + "!" : "Hello!"), 1.6, "big");
      if (t) { t.facing = c.e.x >= t.x ? 1 : -1; t.face = "surprised"; c.come = c.self.makeMove(t, { type: "move", id: t.id, gait: "walk", to: { target: c.e.id, prep: "to" }, speed: 1 }); c.self.running.push(c.come); }
    },
    update: function (c, el) { if (el > 1.2) { c.self.setPose(c.e, "stand"); return true; } return false; }
  };
  function soundEffect(fallback) {
    return {
      begin: function (c) {
        var sound = (c.e.def.sound ? c.e.def.sound + "!" : null) || fallback;
        // D65: a parrot with a pirate captain on the stage has learnt his words
        if (c.e.kind === "parrot" && c.self.entities.some(function (o) { return o.alive && o.kind === "pirate captain"; })) sound = "PIECES OF EIGHT!";
        c.self.setPose(c.e, "talk");
        // D75: "The dog growls.", "The bear growls, "Go away."": a growl, in a jagged bubble
        if (c.cmd.style === "growl") { c.e.face = "grumpy"; c.self.bubble(c.e, c.cmd.text || "Grrr!", Math.max(1.4, 0.9 + String(c.cmd.text || "").length * 0.06), "normal", "growl"); }
        else c.self.bubble(c.e, sound, 1.4, "big");
        if (c.target && c.target !== c.e) { c.e.facing = c.target.x >= c.e.x ? 1 : -1; c.target.face = "surprised"; }
      },
      update: function (c, el) { if (el > 1.0) { c.self.setPose(c.e, "stand"); return true; } return false; }
    };
  }
  Object.keys(SOUND_VERBS).forEach(function (v) { EFFECTS[v] = soundEffect(SOUND_VERBS[v]); });
  // "The dragon breathes fire on the knight.": the knight gets hot, runs about
  // steaming, and dives into the nearest water, or cools off where it stands.
  (function () {
    var roar = EFFECTS.roar;
    EFFECTS.roar = {
      begin: function (c) {
        roar.begin(c);
        if (c.cmd.verb === "breathe fire" && c.target && c.target !== c.e && isCreature(c.target.def) && c.self.surprises()) {
          c.self.spray("spark", c.e.x + c.e.facing * c.self.halfWidth(c.e), G - c.self.height(c.e) * 0.8, 8, 20, 30);
          c.self.running.push(c.self.hotTask(c.target));
        }
      },
      update: roar.update
    };
  })();

  // ---------- with others ----------

  EFFECTS.hug = {
    begin: function (c) {
      var e = c.e, t = c.target, self = c.self;
      if (!t || !t.alive || t === e) { c.done = true; return; }
      self.setPose(e, "hug");
      if (!t.heldBy && t.pose !== "sleep") {
        t.facing = e.x >= t.x ? 1 : -1;
        if (Math.abs(t.x - e.x) < 2) t.facing = -e.facing;
        self.setPose(t, "hug");
      }
      c.comfort = self.surprises() && t.face === "sad";
      t.face = c.comfort ? "sad" : "happy";
      var hugs = self.again(e, "hug " + t.id);
      if (hugs >= 3) { e.face = hugs >= 5 ? "silly" : "surprised"; t.face = e.face; }
      if (hugs >= 10) { self.endStreak(e, "hug " + t.id); c.floatAway = true; }
      t.lastHuggedBy = e.id;
      self.hearts((e.x + t.x) / 2, Math.min(self.baseline(e) - self.height(e) * 0.8, self.baseline(t) - self.height(t) * 0.8), 5);
    },
    update: function (c, el) {
      if (c.done) return true;
      if (c.comfort) {
        // comforting someone sad takes a little longer: a slow rock, and the sad face lifts by steps
        c.e.sway = Math.sin(el * 3) * 4;
        if (el > 0.6 && c.target.face === "sad") c.target.face = "neutral";
        if (el > 1.3 && c.target.face === "neutral") c.target.face = "happy";
      }
      if (el > (c.comfort ? 2.2 : 1.4)) {
        c.e.sway = 0;
        if (c.floatAway && c.target.alive) { c.self.running.push(c.self.floatTask(c.e, c.target)); return true; }
        c.self.setPose(c.e, "stand"); c.e.face = "happy"; if (c.target.alive && c.target.pose === "hug") c.self.setPose(c.target, "stand");
        if (c.comfort && c.target.alive) c.self.spray("heart", (c.e.x + c.target.x) / 2, G - c.self.height(c.e), 1, 4, 12);
        if (c.self.surprises() && c.target.alive && c.target.kind === "frog" && c.e.def.person && L.nouns.prince) c.self.running.push(c.self.frogPrinceTask(c.e, c.target));
        return true;
      }
      return false;
    }
  };
  EFFECTS.wave = {
    begin: function (c) { if (c.target && c.target !== c.e) { c.e.facing = c.target.x >= c.e.x ? 1 : -1; c.target.face = "happy"; } c.self.setPose(c.e, "wave"); },
    update: function (c, el) { if (el > 1.3) { c.self.setPose(c.e, "stand"); return true; } return false; }
  };
  EFFECTS.point = {
    begin: function (c) {
      if (c.target && c.target !== c.e) { c.e.facing = c.target.x >= c.e.x ? 1 : -1; c.target.bounceUntil = c.self.time + 0.6; if (!c.target.inFlight && !c.target.heldBy) c.self.running.push(c.self.arcTask(c.target, c.target.x, c.target.y || 0, 0.4, 14, null)); }
      if (c.cmd.dir === "up") c.e.lookUp = true;
      c.self.setPose(c.e, "point");
    },
    update: function (c, el) { if (el > 1.2) { c.e.lookUp = false; c.self.setPose(c.e, "stand"); return true; } return false; }
  };
  EFFECTS.tickle = {
    begin: function (c) {
      var t = c.target; if (!t || t === c.e) { c.done = true; return; }
      c.self.setPose(c.e, "tickle"); c.e.facing = t.x >= c.e.x ? 1 : -1;
      if (!t.heldBy) t.facing = c.e.x >= t.x ? 1 : -1;
      c.self.setPose(t, "laugh"); t.face = "happy"; c.self.bubble(t, "Hee hee hee!", 1.6);
    },
    update: function (c, el) { if (c.done) return true; if (el > 1.6) { c.self.setPose(c.e, "stand"); if (c.target.alive) c.self.setPose(c.target, "stand"); return true; } return false; }
  };
  EFFECTS.scare = {
    begin: function (c) {
      var t = c.target; if (!t || t === c.e) { c.done = true; return; }
      c.self.setPose(c.e, "scared"); c.e.face = "angry"; c.self.bubble(c.e, "BOO!", 1.0, "big");
      c.e.facing = t.x >= c.e.x ? 1 : -1;
      t.face = "scared"; c.self.setPose(t, "scared"); t.inFlight = true; t.y = -30 * t.scale;
      c.self.running.push(c.self.arcTask(t, t.x, 0, 0.4, 10, function () { }));
    },
    update: function (c, el) { if (c.done) return true; if (el > 1.2) { c.self.setPose(c.e, "stand"); c.e.face = "happy"; if (c.target.alive) c.self.setPose(c.target, "stand"); return true; } return false; }
  };
  EFFECTS.help = {
    begin: function (c) {
      var t = c.target; if (!t || t === c.e) { c.done = true; return; }
      c.e.facing = t.x >= c.e.x ? 1 : -1;
      c.self.setPose(c.e, "pull");
      c.lift = t.pose === "lieDown" || t.pose === "fall" || t.pose === "sit" || t.pose === "sleep" || t.pose === "kneel" || t.pose === "melt";
    },
    update: function (c, el) {
      if (c.done) return true;
      if (el > 0.7 && c.lift && c.target.alive) { c.self.setPose(c.target, "stand"); c.target.state.melted = false; c.target.onTop = null; c.lift = false; }
      if (el > 0.7 && c.target.sunk && c.target.alive) { c.self.unsink(c.target); c.target.x = clampX(c.e.x - c.e.facing * (c.self.halfWidth(c.e) + c.self.halfWidth(c.target) + 4)); }
      if (el > 1.1) { c.self.setPose(c.e, "stand"); c.target.face = "happy"; c.e.face = "happy"; c.self.bubble(c.target, "Thanks!", 1.0); return true; }
      return false;
    }
  };
  EFFECTS.play = {
    begin: function (c) {
      c.self.setPose(c.e, "dance"); c.e.face = "happy";
      var t = c.target && c.target !== c.e ? c.target : null;
      if (t) { c.e.facing = t.x >= c.e.x ? 1 : -1; if (!t.heldBy && t.pose !== "sleep") { t.facing = c.e.x >= t.x ? 1 : -1; c.self.setPose(t, "dance"); t.face = "happy"; } }
    },
    update: function (c, el) {
      var e = c.e;
      if (Math.floor(el / 0.7) % 2 === 1) { if (e.pose !== "jump") c.self.setPose(e, "jump"); e.y = -30 * e.scale * Math.abs(Math.sin(el * 9)); e.inFlight = true; }
      else { if (e.pose !== "dance") c.self.setPose(e, "dance"); e.y = 0; e.inFlight = false; }
      if (el > 2.6) { e.y = 0; e.inFlight = false; c.self.setPose(e, "stand"); if (c.target && c.target.alive && c.target.pose === "dance") c.self.setPose(c.target, "stand"); return true; }
      return false;
    }
  };
  EFFECTS.fight = {
    begin: function (c) {
      var e = c.e, t = c.target, self = c.self;
      var held = self.get(e.held);
      var pillowy = (held && (held.kind === "pillow" || held.kind === "snowball")) || (t && (t.kind === "pillow" || t.kind === "snowball"));
      if (!pillowy) { self.bubble(e, SAFE_LINE, 2.4); self.setPose(e, "shrug"); c.refused = true; return; }
      self.setPose(e, "throw"); e.face = "happy";
      var who = t && isCreature(t.def) ? t : (c.with && self.get(c.with[0]));
      if (who) { self.setPose(who, "dance"); who.face = "happy"; self.hearts((e.x + who.x) / 2, G - 100, 3); }
      c.who = who;
    },
    update: function (c, el) { if (el > (c.refused ? 1.4 : 2.0)) { c.self.setPose(c.e, "stand"); if (c.who && c.who.alive) c.self.setPose(c.who, "stand"); return true; } return false; }
  };
  EFFECTS.share = {
    begin: function (c) {
      var thing = c.target, to = c.other || (c.with && c.self.get(c.with[0]));
      if (thing && !to && c.cmd.prep === "with") { to = thing; thing = c.self.get(c.e.held); }
      if (!thing || !to || to === c.e) { c.self.bubble(c.e, "Share what with whom?", 1.5); c.done = true; return; }
      thing.scale = Math.max(0.3, thing.scale * 0.7);
      var half = c.self.spawn({ type: "spawn", id: thing.kind + "_" + (c.self.order++), kind: thing.kind, parts: JSON.parse(JSON.stringify(thing.specs)), scale: thing.scale });
      if (half) { half.eatK = thing.eatK; c.self.attach(to, half); }
      if (thing.heldBy !== c.e.id) c.self.attach(c.e, thing);
      to.face = "happy"; c.e.face = "happy"; c.self.setPose(c.e, "point"); c.self.bubble(to, "Thank you!", 1.2);
      c.self.hearts((c.e.x + to.x) / 2, G - 110, 3);
    },
    update: function (c, el) { if (c.done) return true; if (el > 1.0) { c.self.setPose(c.e, "stand"); return true; } return false; }
  };
  function greetingEffect(pose, otherPose, line, seconds) {
    return {
      begin: function (c) {
        var e = c.e, t = c.target, self = c.self;
        if (t && t !== e) { e.facing = t.x >= e.x ? 1 : -1; if (!t.heldBy && t.pose !== "sleep") { t.facing = e.x >= t.x ? 1 : -1; self.setPose(t, otherPose); t.face = "happy"; } }
        self.setPose(e, pose); e.face = "happy";
        if (line) self.bubble(e, typeof line === "function" ? line(c) : line, 1.4);
      },
      update: function (c, el) { if (el > seconds) { c.self.setPose(c.e, "stand"); if (c.target && c.target.alive && c.target !== c.e) c.self.setPose(c.target, "stand"); return true; } return false; }
    };
  }
  EFFECTS["high five"] = greetingEffect("wave", "wave", "High five!", 1.0);
  EFFECTS["fist bump"] = greetingEffect("point", "point", "Boom!", 0.9);
  EFFECTS["shake hands"] = greetingEffect("point", "point", null, 1.2);
  EFFECTS.greet = greetingEffect("wave", "wave", "Hello!", 1.2);
  EFFECTS.thank = greetingEffect("bow", "stand", "Thank you!", 1.2);
  EFFECTS.meet = greetingEffect("point", "point", function (c) { return "Nice to meet you, " + (c.target ? c.target.kind : "friend") + "!"; }, 1.6);
  EFFECTS.visit = greetingEffect("wave", "wave", "Hello! Can I come in?", 1.6);
  EFFECTS.tease = {
    begin: function (c) {
      var t = c.target; if (!t || t === c.e) { c.done = true; return; }
      c.e.facing = t.x >= c.e.x ? 1 : -1; c.e.face = "silly"; c.self.setPose(c.e, "dance"); c.self.bubble(c.e, "Na na na!", 1.2);
      t.face = "grumpy"; if (!t.heldBy) t.facing = c.e.x >= t.x ? 1 : -1;
    },
    update: function (c, el) { if (c.done) return true; if (el > 1.3) { c.self.setPose(c.e, "stand"); return true; } return false; }
  };
  EFFECTS.copy = {
    begin: function (c) {
      var t = c.target; if (!t || t === c.e) { c.done = true; return; }
      c.e.facing = t.facing; c.e.face = t.face; c.self.setPose(c.e, t.pose === "stand" ? "dance" : t.pose);
      if (t.pose === "stand") c.self.setPose(t, "dance");
    },
    update: function (c, el) { if (c.done) return true; if (el > 1.6) { c.self.setPose(c.e, "stand"); if (c.target.alive && c.target.pose === "dance") c.self.setPose(c.target, "stand"); return true; } return false; }
  };
  EFFECTS.lead = {
    begin: function (c) {
      var t = c.target; if (!t || t === c.e) { c.done = true; return; }
      t.following = c.e.id; t.chasing = false;
      var dest = c.other ? { target: c.other.id, prep: c.cmd.prep || "to" } : { dir: "forward" };
      c.walk = c.self.makeMove(c.e, { type: "move", id: c.e.id, gait: "walk", to: dest, speed: c.cmd.speed });
    },
    update: function (c, el, dt) { if (c.done) return true; if (c.walk.update(dt)) { return true; } return false; }
  };
  EFFECTS.race = {
    begin: function (c) {
      var e = c.e, self = c.self;
      var other = c.target && c.target !== e ? c.target : (c.with && self.get(c.with[0]));
      var goal = e.x > W / 2 ? 60 : W - 60;
      c.runs = [self.makeMove(e, { type: "move", id: e.id, gait: "run", to: { dir: goal < e.x ? "left" : "right" }, speed: 1 })];
      c.runs[0].goalX = goal;
      if (other) { var r2 = self.makeMove(other, { type: "move", id: other.id, gait: "run", to: { dir: goal < other.x ? "left" : "right" }, speed: 0.9 + self.random() * 0.25 }); c.runs.push(r2); }
      c.goal = goal; c.who = other;
      self.bubble(e, "Ready, set, go!", 1.2);
    },
    update: function (c, el, dt) {
      var allDone = true;
      c.runs.forEach(function (run) {
        var m = run.e;
        if (run.finished) return;
        var dx = c.goal - m.x;
        if (Math.abs(dx) < 4) { run.finished = true; c.self.setPose(m, "stand"); if (!c.winner) { c.winner = m; m.face = "proud"; c.self.bubble(m, "I won!", 1.4); } return; }
        allDone = false;
        if (m.pose !== "run") c.self.setPose(m, "run");
        m.facing = dx > 0 ? 1 : -1;
        var sp = 260 * (run.speedMul || (run.speedMul = (c.self.random() * 0.3 + 0.85)));
        m.x += sign(dx) * Math.min(Math.abs(dx), sp * dt);
        m.phase += dt * 9;
      });
      return allDone;
    }
  };
  EFFECTS.tag = {
    begin: function (c) {
      var t = c.target; if (!t || t === c.e) { c.done = true; return; }
      c.walk = c.self.needsApproach(c.e, t) ? c.self.makeMove(c.e, { type: "move", id: c.e.id, gait: "run", to: { target: t.id, prep: "to" }, speed: 1 }) : null;
      c.stage = c.walk ? 0 : 1;
    },
    update: function (c, el, dt) {
      if (c.done) return true;
      if (c.stage === 0) { if (c.walk.update(dt)) { c.stage = 1; c.t1 = el; } return false; }
      if (!c.tagged) {
        c.tagged = true; var e = c.e, t = c.target, self = c.self;
        self.setPose(e, "point"); self.bubble(e, "Tag! You are it!", 1.4); t.face = "surprised";
        // now the other one chases back
        t.following = e.id; t.chasing = true; e.fleeing = t.id;
        self.running.push({ e: t, keepOnRemove: true, until: self.time + 3.5, update: function () {
          if (self.time < this.until && e.fleeing) return false;
          e.fleeing = null; t.following = null; t.chasing = false; self.setPose(e, "stand"); self.setPose(t, "stand"); return true;
        } });
      }
      if (el - (c.t1 || 0) > 0.7) { c.self.setPose(c.e, "stand"); return true; }
      return false;
    }
  };
  EFFECTS.feed = {
    begin: function (c) {
      var e = c.e, t = c.target, food = c.other, self = c.self;
      if (t && !isCreature(t.def) && food && isCreature(food.def)) { var sw = t; t = food; food = sw; }
      if (!t || t === e) { c.done = true; return; }
      if (!food) food = self.get(e.held);
      if (!food) food = self.nearest(e, function (o) { return o.def.edible && !o.heldBy; });
      if (!food) { self.bubble(e, "I have no food.", 1.4); c.done = true; return; }
      c.t = t; c.food = food;
      if (food.heldBy !== e.id) self.attach(e, food);
      e.facing = t.x >= e.x ? 1 : -1; if (!t.heldBy) t.facing = e.x >= t.x ? 1 : -1;
      self.setPose(e, "point");
    },
    update: function (c, el) {
      if (c.done) return true;
      if (el > 0.6 && !c.gave) {
        c.gave = true;
        if (c.food.alive && c.t.alive) {
          c.self.attach(c.t, c.food);
          c.eat = c.self.makeAct(c.t, { type: "act", id: c.t.id, verb: "eat", target: c.food.id });
          c.self.running.push(c.eat);
        }
        c.self.setPose(c.e, "stand"); return true;
      }
      return false;
    }
  };
  EFFECTS.read = {
    begin: function (c) {
      var e = c.e, self = c.self;
      var book = c.target && !isCreature(c.target.def) ? c.target : self.nearest(e, function (o) { return o.kind === "book" || o.kind === "letter" || o.kind === "map"; });
      var to = c.other || (c.target && isCreature(c.target.def) && c.target !== e ? c.target : null);
      if (book && book.heldBy !== e.id) self.attach(e, book);
      if (book) book.state.open = true;
      self.setPose(e, "look"); e.lookUp = false;
      self.bubble(e, c.cmd.text || "Once upon a time ...", 2.0);
      if (to) { to.facing = e.x >= to.x ? 1 : -1; self.setPose(to, "sit"); to.face = "happy"; c.to = to; }
    },
    update: function (c, el) { if (el > 2.0) { c.self.setPose(c.e, "stand"); return true; } return false; }
  };
  EFFECTS.show = {
    begin: function (c) {
      var e = c.e, thing = c.target, to = c.other, self = c.self;
      if (thing && isCreature(thing.def) && !to) { to = thing; thing = self.get(e.held); }
      if (!thing) { c.done = true; return; }
      if (thing.heldBy !== e.id && !isCreature(thing.def) && thing.family !== "scenery") self.attach(e, thing);
      self.setPose(e, "point");
      if (to && to !== e) { e.facing = to.x >= e.x ? 1 : -1; if (!to.heldBy) to.facing = e.x >= to.x ? 1 : -1; to.face = "surprised"; self.bubble(to, "Wow!", 1.2); }
      else { e.facing = thing.x >= e.x ? 1 : -1; }
    },
    update: function (c, el) { if (c.done) return true; if (el > 1.3) { c.self.setPose(c.e, "stand"); return true; } return false; }
  };

  // ---------- changing ----------

  // the tenth grow: a giant's stomp shakes the ground and bounces everyone, then it shrinks back, a little shy
  function giantStomp(c, el) {
    var e = c.e, self = c.self;
    if (el > 0.9 && !c.stomped) {
      c.stomped = true; self.shakeUntil = self.time + 1.2; self.sting("thud");
      self.setPose(e, "stand"); self.puff(e.x - 30, G - 8); self.puff(e.x + 30, G - 8);
      self.entities.forEach(function (o) {
        if (!o.alive || o === e || o.heldBy || o.onTop || o.inFlight || o.family === "sky" || o.family === "scenery") return;
        o.y = -28 - self.random() * 20;
        if (isCreature(o.def)) o.face = "surprised";
      });
    }
    if (el > 1.6 && !c.shrunk) { c.shrunk = true; self.growTo(e, 1, true); self.puff(e.x, G - self.height(e) / 2); self.bubble(e, "Oops.", 1.2); e.face = "shy"; }
    return el > 2.6;
  }
  EFFECTS.grow = {
    begin: function (c) {
      var grows = c.self.again(c.e, "grow");
      c.self.growTo(c.e, Math.min(4, (c.cmd.scale ? c.cmd.scale : c.e.scale * 1.5)), true); c.self.setPose(c.e, "grow");
      if (grows >= 10) { c.self.endStreak(c.e, "grow"); c.stomp = true; }
    },
    update: function (c, el) { if (c.stomp) return giantStomp(c, el); if (el > 0.9) { c.self.setPose(c.e, "stand"); return true; } return false; }
  };
  EFFECTS.shrink = {
    begin: function (c) {
      var shrinks = c.self.again(c.e, "shrink");
      if (shrinks >= 10) { c.self.endStreak(c.e, "shrink"); c.crumb = true; c.self.growTo(c.e, 0.08, true); }
      else c.self.growTo(c.e, Math.max(0.2, (c.cmd.scale ? c.cmd.scale : c.e.scale * 0.6)), true);
      c.self.setPose(c.e, "shrinkPose");
    },
    update: function (c, el) {
      if (c.crumb) { if (el > 0.9) { c.self.setPose(c.e, "stand"); c.self.running.push(c.self.antTask(c.e)); return true; } return false; }
      if (el > 0.9) { c.self.setPose(c.e, "stand"); return true; } return false;
    }
  };
  EFFECTS.appear = { begin: function (c) { c.e.hidden = false; c.e.offstage = false; c.e.appearT = c.self.time; c.self.puff(c.e.x, G - c.self.height(c.e) / 2); if (c.e.x < 0 || c.e.x > W) c.self.place(c.e); }, update: function (c, el) { return el > 0.5; } };
  EFFECTS.disappear = { begin: function (c) { c.e.fadeFrom = c.self.time; }, update: function (c, el) { if (el > 0.6) { c.e.hidden = true; c.e.fadeFrom = undefined; c.self.puff(c.e.x, G - c.self.height(c.e) / 2); if (c.e.held) { c.self.release(c.self.get(c.e.held)); c.e.held = null; } return true; } return false; } };
  EFFECTS["turn into"] = {
    begin: function (c) {
      var e = c.e, self = c.self, cmd = c.cmd;
      var kind = cmd.kind || (c.target && c.target.kind);
      var def = L.nouns[kind];
      if (!def || def.family === "part") { c.done = true; return; }
      self.puff(e.x, G - self.height(e) / 2);
      e.kind = kind; e.def = def; e.family = def.family;
      e.specs = {}; e.state = {}; e.pattern = cmd.pattern || null;
      e.scale = cmd.scale || 1; e.eatK = 0; e.onTop = e.onTop; e.pose = "stand"; e.phase = 0;
      if (cmd.states) Object.keys(cmd.states).forEach(function (s) { e.state[s] = true; });
      self.applySpec(e, { parts: cmd.parts || {}, face: cmd.face });
      e.appearT = self.time;
      if (def.family === "sky") { e.skyY = 70; }
    },
    update: function (c, el) { return el > 0.5; }
  };
  EFFECTS.change = {
    begin: function (c) {
      var e = c.e, self = c.self;
      var names = Object.keys(C.cartoon);
      var d = e.def || {};
      var part = c.cmd.part || (d.person ? "shirt" : d.monster ? "skin" : d.animal ? "fur" : "body");
      var colour = c.cmd.colour || names[Math.floor(self.random() * names.length)];
      e.specs[part] = { colour: colour, shade: c.cmd.shade, present: true };
      self.recolour(e); self.puff(e.x, G - self.height(e) / 2);
    },
    update: function (c, el) { return el > 0.5; }
  };
  EFFECTS.melt = {
    begin: function (c) { c.self.setPose(c.e, "melt"); c.e.face = "sad"; c.self.spray("drop", c.e.x, G - 10, 6, 40, 10); },
    update: function (c, el) { if (el > 1.4) { c.e.state.melted = true; return true; } return false; }
  };
  EFFECTS.freeze = {
    begin: function (c) { var who = c.target && c.target !== c.e ? c.target : c.e; who.state.frozen = true; c.self.setPose(who, "frozen"); who.face = "surprised"; c.self.spray("snow", who.x, G - c.self.height(who), 8, 40, 10); c.who = who; },
    update: function (c, el) { return el > 1.0; }
  };
  EFFECTS.glow = { begin: function (c) { var who = c.target && c.target !== c.e ? c.target : c.e; who.state.glowing = !c.cmd.cancel; who.state.lit = true; c.self.spray("spark", who.x, G - c.self.height(who) / 2, 8, 40, 20); }, update: function (c, el) { return el > 0.6; } };
  EFFECTS.explode = {
    begin: function (c) {
      var who = c.target && c.target !== c.e ? c.target : c.e;
      if (isCreature(who.def) && who !== c.e) { c.self.bubble(who, pick(HURT_LINES, c.self.random), 1.8); c.done = true; return; }
      c.who = who; c.self.setPose(who, "jump"); who.face = "surprised";
    },
    update: function (c, el) {
      if (c.done) return true;
      if (el > 0.5 && !c.popped) {
        c.popped = true; c.self.confetti(c.who.x, G - c.self.height(c.who) / 2); c.self.bubble(c.who, "POP!", 0.8, "big");
        // confetti only, nothing is lost: it is back a moment later, looking silly
        c.who.hidden = true;
      }
      if (el > 1.3 && c.who.hidden && c.who.alive) { c.who.hidden = false; c.who.appearT = c.self.time; c.self.setPose(c.who, "stand"); c.who.face = "silly"; c.self.puff(c.who.x, G - c.self.height(c.who) / 2); }
      return el > 1.4;
    }
  };
  EFFECTS.zot = {
    begin: function (c) {
      var t = c.target; if (!t || t === c.e) { c.done = true; return; }
      c.self.setPose(c.e, "point"); c.e.facing = t.x >= c.e.x ? 1 : -1;
      c.self.spray("spark", t.x, G - c.self.height(t) / 2, 10, 30, 40);
      c.self.flash = 0.15;
      if (isCreature(t.def)) { t.blinkUntil = c.self.time + 1.2; c.self.bubble(t, pick(HURT_LINES, c.self.random), 1.8); t.face = "surprised"; }
      else { c.self.puff(t.x, G - c.self.height(t) / 2); c.self.remove(t.id, "zotted"); }
    },
    update: function (c, el) { if (c.done) return true; if (el > 0.9) { c.self.setPose(c.e, "stand"); return true; } return false; }
  };
  EFFECTS.wiggle = simplePose("dance", 1.2);
  EFFECTS.dance = {
    begin: function (c) { c.self.setPose(c.e, "dance"); if (c.target && c.target !== c.e) { c.e.facing = c.target.x >= c.e.x ? 1 : -1; } c.robot = c.self.surprises() && c.e.kind === "robot"; },
    update: function (c, el) {
      if (c.robot) {
        // the robot dances like a robot: snaps from side to side with sparks, and spins right round at the end
        if (el < 1.7) {
          var step = Math.floor(el / 0.25);
          c.e.sway = (step % 2 ? 1 : -1) * 12 * c.e.scale;
          if (step !== c.lastStep) { c.lastStep = step; c.self.spray("spark", c.e.x, G - c.self.height(c.e) * 0.9, 3, 20, 30); if (step % 2) c.self.sting("step"); }
        } else {
          c.e.sway = 0;
          if (c.e.pose !== "spin") { c.self.setPose(c.e, "spin"); c.e.spin = 0; }
          c.e.spin = Math.min(360, (el - 1.7) / 0.3 * 360);
        }
      }
      if (el > 2.0) { c.e.sway = 0; c.e.spin = 0; c.self.setPose(c.e, "stand"); return true; }
      return false;
    }
  };
  EFFECTS.stopped = {
    begin: function () { },
    update: function (c, el) { if (el > 1.6) { if (c.target.alive && c.target.pose === "stop") c.self.setPose(c.target, "stand"); return true; } return false; }
  };

  // ---------- Adventure and survival (word pack 3, D65) ----------
  // "The explorer finds the treasure.": walk up to it, point, "Found it!"
  EFFECTS.find = {
    begin: function (c) {
      var t = c.target;
      if (!t || t === c.e) { c.done = true; return; }
      c.e.facing = t.x >= c.e.x ? 1 : -1;
      c.self.setPose(c.e, "point"); c.e.face = "happy";
      c.self.bubble(c.e, "Found it!", 1.4);
      c.self.spray("spark", t.x, G - c.self.height(t) / 2, 6, 30, 30);
      t.bounceUntil = c.self.time + 0.6;
    },
    update: function (c, el) { if (c.done) return true; if (el > 1.3) { c.self.setPose(c.e, "stand"); return true; } return false; }
  };
  function raftLike(o) { return !!(o.def.raft || (o.def.rideable && o.def.floats)); }
  // "The castaway escapes.": run to the raft (or boat) and climb aboard; with
  // no raft a castaway wishes for one; anyone else runs off the stage.
  EFFECTS.escape = {
    begin: function (c) {
      var e = c.e, self = c.self;
      var raft = self.nearest(e, raftLike);
      if (raft) { c.run = self.makeMove(e, { type: "move", id: e.id, gait: "run", to: { target: raft.id, prep: "onto" }, speed: 1 }); c.raft = raft; return; }
      if (e.def.castaway && isCreature(e.def)) { self.running.push(self.wishTask(e, "I wish there was a raft to escape on.", "raft")); c.done = true; return; }
      c.edgeX = e.x > W / 2 ? W + 70 : -70;
      self.setPose(e, "run");
    },
    update: function (c, el, dt) {
      if (c.done) return true;
      var e = c.e;
      if (c.run) {
        if (!c.run.update(dt)) return false;
        e.face = "happy"; c.self.bubble(e, "Phew!", 1.2); c.self.setPose(e, e.onTop ? "ride" : "stand");
        return true;
      }
      e.facing = c.edgeX > e.x ? 1 : -1;
      if (e.pose !== "run") c.self.setPose(e, "run");
      e.x += e.facing * 260 * dt; e.phase += dt * 8;
      if (Math.abs(e.x - c.edgeX) < 6) { e.hidden = true; e.offstage = true; c.self.setPose(e, "stand"); return true; }
      return false;
    }
  };
  // "The volcano erupts.": a rumble, the ground shakes and red lava jumps
  // from the top; the volcano stays lit (smoking) afterwards.
  EFFECTS.erupt = {
    begin: function (c) {
      c.self.sting("rumble"); c.self.shakeUntil = c.self.time + 1.4;
      c.e.state.lit = true; c.e.face = "surprised"; c.lastLava = -1;
      c.self.bubble(c.e, "RUMBLE!", 1.2, "big");
    },
    update: function (c, el) {
      var self = c.self, e = c.e;
      if (el < 2.2 && Math.floor(el * 8) !== c.lastLava) {
        c.lastLava = Math.floor(el * 8);
        self.spray("lava", e.x, G - self.height(e), 5, self.halfWidth(e) * 0.5, 170);
        self.spray("steam", e.x, G - self.height(e) - 10, 1, 20, 40);
      }
      if (el > 2.6) { if (e.face === "surprised") e.face = "neutral"; return true; }
      return false;
    }
  };
  // "The hiker gets lost.": a spin, a stop, "Which way?"
  EFFECTS.lost = {
    begin: function (c) { c.self.setPose(c.e, "spin"); c.e.face = "surprised"; c.e.spin = 0; },
    update: function (c, el, dt) {
      var e = c.e;
      if (el < 1.4) { e.spin = (e.spin || 0) + dt * 540 * e.facing; return false; }
      if (!c.asked) { c.asked = true; e.spin = 0; c.self.setPose(e, "look"); e.face = "scared"; c.self.bubble(e, "Which way?", 1.8); }
      if (el > 3.0) { c.self.setPose(e, "stand"); e.face = "neutral"; return true; }
      return false;
    }
  };
  // "The castaway sends an SOS.": both arms up and S O S over the head
  EFFECTS.sos = {
    begin: function (c) { c.self.setPose(c.e, "wave"); c.self.bubble(c.e, "S O S", 2.2, "big"); c.self.sting("chime"); },
    update: function (c, el) { if (el > 2.0) { c.self.setPose(c.e, "stand"); return true; } return false; }
  };
  // "The camper lights a fire.": the nearest campfire burns again; with none
  // on the stage the camper says so (the child adds one, as with the pond)
  EFFECTS.light = {
    begin: function (c) {
      var self = c.self, e = c.e;
      var fire = c.target && c.target.def.fire ? c.target : (e.def.fire ? e : self.nearest(e, function (o) { return o.def.fire; }));
      if (!fire) { e.face = "sad"; self.bubble(e, "I need a campfire.", 2.0); c.done = true; return; }
      c.fire = fire;
      if (fire !== e) { e.facing = fire.x >= e.x ? 1 : -1; self.setPose(e, "bend"); }
    },
    update: function (c, el) {
      if (c.done) return true;
      if (el > 0.6 && !c.lit) { c.lit = true; c.fire.state.out = false; c.fire.state.lit = true; c.self.spray("spark", c.fire.x, G - 20, 8, 20, 40); c.self.sting("crunch"); }
      if (el > 1.2) { if (c.fire !== c.e) c.self.setPose(c.e, "stand"); c.e.face = "happy"; return true; }
      return false;
    }
  };
  // "The camper puts out the fire."
  EFFECTS.douse = {
    begin: function (c) {
      var self = c.self, e = c.e;
      var fire = c.target && c.target.def.fire ? c.target : (e.def.fire ? e : self.nearest(e, function (o) { return o.def.fire && !o.state.out; }));
      if (!fire) { c.done = true; return; }
      c.fire = fire; e.facing = fire.x >= e.x ? 1 : -1; self.setPose(e, "wash");
    },
    update: function (c, el) {
      if (c.done) return true;
      if (el > 0.5 && !c.out) { c.out = true; c.self.douse(c.fire); }
      if (el > 1.1) { c.self.setPose(c.e, "stand"); return true; }
      return false;
    }
  };
  // "The pirate buries the treasure.": dug into the ground beside the digger;
  // "The pirate digs up the treasure." brings it back
  EFFECTS.bury = {
    begin: function (c) {
      var t = c.target;
      if (!t || t === c.e || isCreature(t.def)) { c.done = true; if (t && t !== c.e) { c.self.bubble(t, "Hey!", 1.0); t.face = "surprised"; } return; }
      if (t.heldBy) c.self.release(t);
      t.x = clampX(c.e.x + c.e.facing * (c.self.halfWidth(c.e) + c.self.halfWidth(t) + 6)); t.onTop = null;
      c.self.setPose(c.e, "dig");
    },
    update: function (c, el) {
      if (c.done) return true;
      var t = c.target;
      if (el > 0.4) t.sunk = Math.min(0.9, (el - 0.4) / 1.0 * 0.9);
      if (el > 0.4 && Math.floor(el * 6) !== c.lastDirt) { c.lastDirt = Math.floor(el * 6); c.self.spray("dirt", t.x, G - 4, 3, 24, 50); }
      if (el > 1.6) { t.sunk = 0.9; c.self.setPose(c.e, "stand"); c.e.face = "happy"; return true; }
      return false;
    }
  };
  // "The explorer reads the map.": a look at the map, then "This way!"
  EFFECTS.wayfind = {
    begin: function (c) {
      var self = c.self, e = c.e;
      var map = self.nearest(e, function (o) { return o.kind === "map" || o.kind === "treasure map" || o.kind === "compass"; });
      if (map && map.heldBy !== e.id && !map.heldBy) self.attach(e, map);
      if (map) map.state.open = true;
      self.setPose(e, "look"); e.lookUp = false;
    },
    update: function (c, el) {
      if (el > 1.0 && !c.said) { c.said = true; c.self.setPose(c.e, "point"); c.e.face = "happy"; c.self.bubble(c.e, "This way!", 1.4); }
      if (el > 2.2) { c.self.setPose(c.e, "stand"); return true; }
      return false;
    }
  };


  // ---------- Building and game worlds (word pack 4, D66) ----------
  function isBlock(o) { return !!(o && o.alive && o.def.block); }
  // the pile a block stands in: the block at the very top of its stack
  World.prototype.topOfStack = function (base) {
    var top = base, guard = 0, self = this;
    for (;;) {
      var above = self.entities.filter(function (o) { return o.alive && o.onTop === top.id; })[0];
      if (!above || ++guard > 20) return top;
      top = above;
    }
  };
  // a block that is broken or punched pops into pixels and is gone
  World.prototype.popBlock = function (block) {
    if (!block || !block.alive) return;
    var self = this;
    var y = G - this.height(block) / 2 + (block.y || 0);
    this.spray("pixel", block.x, y, 12, 30, 90);
    this.puff(block.x, y);
    this.sting("pop");
    this.bubble(block, "POP!", 0.7, "big");
    var stackers = this.entities.filter(function (o) { return o.alive && o.onTop === block.id; });
    this.remove(block.id, "popped");
    // whatever stood on it drops to where it stood
    stackers.forEach(function (o) { if (block.onTop) o.onTop = block.onTop; });
    if (block.def.ore) {
      var loot = L.nouns.diamond ? "diamond" : L.nouns.gem ? "gem" : L.nouns.coin ? "coin" : null;
      if (loot) {
        var drop = self.spawn({ type: "spawn", id: loot + "_" + (self.order++), kind: loot, parts: {}, scale: 1 });
        if (drop) { drop.x = block.x; drop.y = -40; drop.appearT = self.time; self.sting("chime"); self.bubble(drop, "DING!", 0.8, "big"); }
      }
    }
  };
  // "The miner mines the ore.": swing a pickaxe at it; a block pops, ore drops a gem
  EFFECTS.mine = {
    begin: function (c) {
      var t = c.target;
      c.self.setPose(c.e, "dig");
      if (t && t !== c.e && isCreature(t.def)) { c.self.bubble(t, pick(HURT_LINES, c.self.random), 1.8); c.done = true; c.self.setPose(c.e, "stand"); return; }
      c.hits = 0;
    },
    update: function (c, el) {
      if (c.done) return true;
      var hit = Math.floor(el / 0.4);
      if (hit > c.hits && hit <= 3) {
        c.hits = hit;
        var spot = c.target && c.target !== c.e ? c.target.x : c.e.x + c.e.facing * 30;
        c.self.spray(c.target && c.target.def.ore ? "spark" : "dirt", spot, G - 20, 4, 16, 50);
        c.self.sting("crunch");
        if (c.target && c.target !== c.e) c.target.bounceUntil = c.self.time + 0.2;
      }
      if (el > 1.3) {
        if (c.target && c.target !== c.e && isBlock(c.target)) c.self.popBlock(c.target);
        else if (!c.target || c.target === c.e) {
          var found = L.nouns.coal ? "coal" : L.nouns.coin ? "coin" : null;
          if (found) { var lump = c.self.spawn({ type: "spawn", id: found + "_" + (c.self.order++), kind: found, parts: {}, scale: 1 }); if (lump) { lump.x = clampX(c.e.x + c.e.facing * 40); c.self.puff(lump.x, G - 10); } }
        }
        c.self.setPose(c.e, "stand"); return true;
      }
      return false;
    }
  };
  // "The boy punches the block.": a block pops; a slime splits; a creature complains
  EFFECTS.punch = {
    begin: function (c) {
      var t = c.target;
      if (!t || t === c.e) { c.self.setPose(c.e, "kick"); c.swing = true; return; }
      if (t.def.slime) { c.self.setPose(c.e, "kick"); return; }
      if (isCreature(t.def)) { c.self.bubble(t, pick(HURT_LINES, c.self.random), 1.8); t.blinkUntil = c.self.time + 1; t.face = "surprised"; c.done = true; return; }
      c.self.setPose(c.e, "kick");
    },
    update: function (c, el) {
      if (c.done) return true;
      if (el > 0.4 && !c.did) {
        c.did = true;
        var t = c.target;
        if (t && t !== c.e) {
          if (t.def.slime) c.self.splitSlime(t);
          else if (isBlock(t)) c.self.popBlock(t);
          else { t.state.broken = true; c.self.puff(t.x, G - c.self.height(t) * 0.5); c.self.bubble(t, "CRACK!", 0.8, "big"); }
        } else c.self.puff(c.e.x + c.e.facing * 30, G - 50);
      }
      if (el > 0.9) { c.self.setPose(c.e, "stand"); return true; }
      return false;
    }
  };
  // "The builder places the block on the stone block.": fetch the block (or
  // what is held), carry it to the base, and set it on the top of the pile;
  // blocks stacked on blocks grow into a tower
  // D80: where "put" sets a thing other than on top: in a container, under or behind, beside
  var PUT_BESIDE = { "in": 1, into: 1, inside: 1, under: 1, underneath: 1, beneath: 1, below: 1, behind: 1,
                     "next to": 1, beside: 1, by: 1, near: 1, "left of": 1, "right of": 1, "in front of": 1 };
  EFFECTS.place = {
    begin: function (c) {
      var e = c.e, self = c.self, t = c.target;
      var held = self.get(e.held);
      var thing = null, onto = null;
      if (t && t !== e && held && held !== t) { thing = held; onto = t; }
      else if (t && t !== e) { thing = t; if (c.cmd.other) onto = self.get(c.cmd.other); }
      else if (held) { thing = held; }
      if (!thing || thing === onto) { c.done = true; return; }
      // no base named: stack it on the nearest block already placed
      if (!onto && isBlock(thing)) onto = self.nearest(thing, function (o) { return isBlock(o) && o !== thing && !o.heldBy && Math.abs(o.x - e.x) < 200; });
      c.thing = thing; c.onto = onto;
      c.stage = 0;
      if (thing.heldBy !== e.id) {
        if (self.needsApproach(e, thing)) { c.walk = self.makeMove(e, { type: "move", id: e.id, gait: "walk", to: { target: thing.id, prep: "to" }, speed: c.cmd.speed }); return; }
      }
      c.stage = 1; self.setPose(e, "bend");
    },
    update: function (c, el, dt) {
      if (c.done) return true;
      var e = c.e, self = c.self, thing = c.thing;
      if (!thing.alive) return true;
      if (c.stage === 0) { if (!c.walk.update(dt)) return false; c.stage = 1; c.t1 = el; self.setPose(e, "bend"); return false; }
      if (c.stage === 1) {
        if (el - (c.t1 || 0) < 0.3) return false;
        if (thing.heldBy !== e.id) { if (thing.heldBy) self.release(self.get(thing.heldBy)); thing.onTop = null; self.attach(e, thing); }
        if (c.onto && c.onto.alive && self.needsApproach(e, c.onto)) { c.walk = self.makeMove(e, { type: "move", id: e.id, gait: "walk", to: { target: c.onto.id, prep: "to" }, speed: c.cmd.speed }); c.stage = 2; return false; }
        c.stage = 3; c.t3 = el; self.setPose(e, "bend"); return false;
      }
      if (c.stage === 2) { if (!c.walk.update(dt)) return false; c.stage = 3; c.t3 = el; self.setPose(e, "bend"); return false; }
      if (el - c.t3 < 0.4) return false;
      if (!c.did) {
        c.did = true;
        self.release(e); thing.heldBy = null; e.held = null;
        thing.y = 0; thing.inside = null; thing.behind = null;
        var putPrep = c.cmd.prep;
        if (c.onto && c.onto.alive && c.onto !== thing && PUT_BESIDE[putPrep]) {
          // D80: "puts the ball in the box", "under the table", "next to the tree"
          thing.onTop = null;
          if ((putPrep === "in" || putPrep === "into" || putPrep === "inside") && c.onto.def.container) { thing.inside = c.onto.id; thing.x = c.onto.x; }
          else if (putPrep === "under" || putPrep === "underneath" || putPrep === "beneath" || putPrep === "below" || putPrep === "behind") { thing.behind = c.onto.id; thing.x = c.onto.x; }
          else thing.x = clampX(self.standingX(thing, c.onto, putPrep, e.x < c.onto.x ? 1 : -1));
        } else if (c.onto && c.onto.alive && c.onto !== thing) {
          var top = self.topOfStack(c.onto);
          if (top === thing) top = c.onto;
          thing.onTop = top.id; thing.x = top.x; thing.facing = top.facing;
          var count = 1, base = top, guard = 0;
          while (base && base.onTop && guard++ < 20) { count++; base = self.get(base.onTop); }
          if (count >= 2 && isBlock(thing)) self.bubble(e, "A tower!", 1.2);
        } else {
          thing.onTop = null; thing.x = clampX(e.x + e.facing * (self.halfWidth(e) + self.halfWidth(thing) + 4));
        }
        self.sting("thud"); self.puff(thing.x, G - 6);
      }
      if (el - c.t3 > 0.8) { self.setPose(e, "stand"); return true; }
      return false;
    }
  };
  // "The boy places a block.": a new block appears and goes on top of the
  // nearest pile of blocks, or beside him when there is none
  EFFECTS.placeblock = {
    begin: function (c) {
      var e = c.e, self = c.self;
      if (!L.nouns.block) { c.done = true; return; }
      var pile = self.nearest(e, function (o) { return isBlock(o) && !o.heldBy; });
      c.pile = pile;
      if (pile && self.needsApproach(e, pile)) { c.walk = self.makeMove(e, { type: "move", id: e.id, gait: "walk", to: { target: pile.id, prep: "to" }, speed: c.cmd.speed }); return; }
      c.t1 = 0; self.setPose(e, "bend");
    },
    update: function (c, el, dt) {
      if (c.done) return true;
      if (c.walk) { if (!c.walk.update(dt)) return false; c.walk = null; c.t1 = el; c.self.setPose(c.e, "bend"); return false; }
      if (el - c.t1 > 0.5 && !c.did) {
        c.did = true;
        var e = c.e, self = c.self;
        var block = self.spawn({ type: "spawn", id: "block_" + (self.order++), kind: "block", parts: {}, scale: 1 });
        if (block) {
          block.appearT = self.time;
          if (c.pile && c.pile.alive) { var top = self.topOfStack(c.pile); block.onTop = top.id; block.x = top.x; }
          else block.x = clampX(e.x + e.facing * (self.halfWidth(e) + 26));
          self.puff(block.x, G - 6); self.sting("thud");
        }
      }
      if (el - c.t1 > 0.9) { c.self.setPose(c.e, "stand"); return true; }
      return false;
    }
  };
  // "The boy breaks a block.": the nearest block pops
  EFFECTS.breakblock = {
    begin: function (c) {
      var self = c.self, e = c.e;
      var block = c.target && isBlock(c.target) ? c.target : self.nearest(e, isBlock);
      if (!block) { self.running.push(self.wishTask(e, "I wish there was a block to break.")); c.done = true; return; }
      c.block = block; e.facing = block.x >= e.x ? 1 : -1;
      self.setPose(e, "kick");
    },
    update: function (c, el) {
      if (c.done) return true;
      if (el > 0.4 && !c.did) { c.did = true; c.self.popBlock(c.block); }
      if (el > 0.9) { c.self.setPose(c.e, "stand"); return true; }
      return false;
    }
  };
  // "The builder crafts.": hammer at the table and something new appears
  EFFECTS.craft = {
    begin: function (c) {
      var self = c.self, e = c.e;
      var table = self.nearest(e, function (o) { return o.def.crafts; });
      c.table = table;
      if (table) e.facing = table.x >= e.x ? 1 : -1;
      self.setPose(e, "cook");
      c.want = c.target && c.target !== e && !isCreature(c.target.def) ? c.target : null;
    },
    update: function (c, el) {
      if (el > 0.5 && !c.hit1) { c.hit1 = true; c.self.sting("thud"); c.self.spray("spark", c.e.x + c.e.facing * 24, G - 50, 4, 14, 30); }
      if (el > 1.0 && !c.hit2) { c.hit2 = true; c.self.sting("thud"); c.self.spray("spark", c.e.x + c.e.facing * 24, G - 50, 4, 14, 30); }
      if (el > 1.5) {
        var self = c.self, e = c.e;
        if (c.want) { c.want.x = clampX(e.x + e.facing * 40); c.want.y = 0; c.want.appearT = self.time; self.puff(c.want.x, G - 20); }
        else {
          var kind = L.nouns.sword ? "sword" : L.nouns.axe ? "axe" : L.nouns.block ? "block" : null;
          if (kind) {
            var made = self.spawn({ type: "spawn", id: kind + "_" + (self.order++), kind: kind, parts: {}, scale: 1 });
            if (made) { made.x = clampX(e.x + e.facing * 40); made.appearT = self.time; self.puff(made.x, G - 20); self.sting("chime"); self.bubble(e, "Crafted!", 1.2); }
          }
        }
        self.setPose(e, "stand"); return true;
      }
      return false;
    }
  };
  // "The boy crafts a sword.": the Fantasy pack's sword if it is loaded, else an axe
  EFFECTS.craftsword = {
    begin: function (c) { EFFECTS.craft.begin(c); c.want = null; c.swordKind = L.nouns.sword ? "sword" : L.nouns.axe ? "axe" : null; if (!c.swordKind) { c.done = true; c.self.setPose(c.e, "stand"); } },
    update: function (c, el) {
      if (c.done) return true;
      if (el > 1.5 && !c.made) {
        c.made = true;
        var e = c.e, self = c.self;
        var made = self.spawn({ type: "spawn", id: c.swordKind + "_" + (self.order++), kind: c.swordKind, parts: {}, scale: 1 });
        if (made) { made.x = e.x; self.attach(e, made); self.sting("chime"); self.bubble(e, "Crafted!", 1.2); e.face = "proud"; }
        self.setPose(e, "stand"); return true;
      }
      return el > 1.5;
    }
  };
  // "The miner smelts the ore.": the ore goes into the furnace, the furnace
  // lights, and iron comes out
  EFFECTS.smelt = {
    begin: function (c) {
      var self = c.self, e = c.e;
      var furnace = self.nearest(e, function (o) { return o.def.furnace; });
      var ore = c.target && c.target !== e && c.target.def.ore ? c.target : self.nearest(e, function (o) { return o.def.ore; });
      if (!furnace) { self.running.push(self.wishTask(e, "I wish there was a furnace.")); c.done = true; return; }
      c.furnace = furnace; c.ore = ore;
      e.facing = furnace.x >= e.x ? 1 : -1;
      self.setPose(e, "cook");
    },
    update: function (c, el) {
      if (c.done) return true;
      if (el > 0.4 && !c.put) {
        c.put = true;
        if (c.ore && c.ore.alive) { if (c.ore.heldBy) { c.self.release(c.self.get(c.ore.heldBy)); c.ore.heldBy = null; } if (c.e.held === c.ore.id) c.e.held = null; c.ore.inside = c.furnace.id; c.ore.x = c.furnace.x; c.ore.onTop = null; }
        c.furnace.state.lit = true; c.self.sting("crunch");
      }
      if (el > 1.2) { c.self.setPose(c.e, "stand"); return true; }
      return false;
    }
  };
  // the furnace does the work on its own, each frame (gameRules)
  World.prototype.smeltOre = function (furnace, ore) {
    if (!ore.alive) return;
    var self = this;
    this.remove(ore.id, "smelted");
    var kind = L.nouns.iron ? "iron" : L.nouns.coin ? "coin" : null;
    if (!kind) return;
    var bar = this.spawn({ type: "spawn", id: kind + "_" + (this.order++), kind: kind, parts: {}, scale: 1 });
    if (!bar) return;
    bar.x = clampX(furnace.x + this.halfWidth(furnace) + 16); bar.appearT = this.time;
    bar.state.glowing = true; bar.glowUntil = this.time + 2.0;
    this.spray("spark", bar.x, G - 20, 6, 16, 40); this.sting("chime"); this.bubble(furnace, "DING!", 0.8, "big");
  };
  // "The trader trades with the boy.": they swap what they hold, or a coin for a thank you
  EFFECTS.trade = {
    begin: function (c) {
      var t = c.target;
      if (!t || t === c.e || !isCreature(t.def)) { c.done = true; return; }
      c.e.facing = t.x >= c.e.x ? 1 : -1; t.facing = c.e.x >= t.x ? 1 : -1;
      c.self.setPose(c.e, "point"); c.self.setPose(t, "point");
      c.self.bubble(c.e, "Trade?", 1.2);
    },
    update: function (c, el) {
      if (c.done) return true;
      if (el > 1.0 && !c.did) {
        c.did = true;
        var e = c.e, t = c.target, self = c.self;
        var mine = self.get(e.held), theirs = self.get(t.held);
        if (mine) { self.release(e); }
        if (theirs) { self.release(t); }
        if (mine) self.attach(t, mine);
        if (theirs) self.attach(e, theirs);
        if (!mine && !theirs && L.nouns.coin) {
          var coin = self.spawn({ type: "spawn", id: "coin_" + (self.order++), kind: "coin", parts: {}, scale: 1 });
          if (coin) { coin.x = t.x; self.attach(t, coin); }
        }
        self.sting("chime"); self.bubble(t, "Deal!", 1.2); t.face = "happy"; e.face = "happy";
      }
      if (el > 1.8) { c.self.setPose(c.e, "stand"); if (c.target.alive) c.self.setPose(c.target, "stand"); return true; }
      return false;
    }
  };
  // where a respawn lands: the spawn point if there is one, else where it started
  World.prototype.spawnSpot = function (e) {
    var point = this.entities.filter(function (o) { return o.alive && o.def.spawnPoint; })[0];
    return point ? point.x : (e.homeX !== undefined ? e.homeX : W / 2);
  };
  // "The player respawns.": a vanished or fallen thing is back with a DING
  EFFECTS.respawn = {
    begin: function (c) {
      var who = c.target && c.target !== c.e ? c.target : c.e;
      c.who = who;
      who.hidden = true; who.offstage = false;
    },
    update: function (c, el) {
      if (el > 0.5 && !c.back) {
        c.back = true;
        var who = c.who, self = c.self;
        who.hidden = false; who.appearT = self.time; who.y = 0; who.inFlight = false; who.sunk = 0; who.inQuicksand = false;
        who.x = self.spawnSpot(who); who.onTop = null; who.inside = null; who.riding = null; who.fallUntil = 0;
        who.state.broken = false; who.state.melted = false; who.state.frozen = false; who.state.pixel = false;
        who.alpha = 1; who.fadeFrom = undefined;
        if (isCreature(who.def)) { self.setPose(who, "stand"); who.face = "happy"; }
        self.spray("pixel", who.x, G - self.height(who) / 2, 10, 24, 60);
        self.sting("ding"); self.bubble(who, "DING!", 0.9, "big");
      }
      return el > 1.2;
    }
  };
  // "The boy teleports to the castle.": gone in a flash, back in another spot
  EFFECTS.teleport = {
    begin: function (c) {
      var e = c.e, self = c.self, t = c.target && c.target !== e ? c.target : null;
      if (t && !c.cmd.prep && isCreature(t.def) === false && !t.def.container && t.family !== "scenery") {
        // "teleports the block": the thing goes, not the teleporter
        c.who = t; t = null;
      } else c.who = e;
      var who = c.who;
      if (t) c.toX = clampX(t.x + (t.def.container || t.family === "scenery" ? 0 : (who.x >= t.x ? 1 : -1) * (self.halfWidth(t) + self.halfWidth(who) + 10)));
      else c.toX = clampX(60 + self.random() * (W - 120));
      c.into = t && t.def.container ? t : null;
      who.blinkUntil = self.time + 0.4;
      self.spray("pixel", who.x, G - self.height(who) / 2, 10, 24, 60);
      self.bubble(who, "WHOOSH!", 0.8, "big"); self.sting("boing");
    },
    update: function (c, el) {
      var who = c.who, self = c.self;
      if (el > 0.4 && !c.moved) {
        c.moved = true;
        who.hidden = true;
      }
      if (el > 0.7 && c.moved && !c.there) {
        c.there = true;
        who.hidden = false; who.appearT = self.time; who.x = c.toX; who.y = 0; who.onTop = null;
        who.inside = c.into ? c.into.id : null;
        who.blinkUntil = self.time + 0.3;
        self.spray("pixel", who.x, G - self.height(who) / 2, 10, 24, 60);
      }
      return el > 1.0;
    }
  };
  // "The boy levels up.": a glow, a little bigger, LEVEL UP
  EFFECTS.levelup = {
    begin: function (c) {
      var who = c.target && c.target !== c.e ? c.target : c.e, self = c.self;
      c.who = who;
      who.state.glowing = true; who.glowUntil = self.time + 2.0;
      var to = Math.min(2.0, who.scale * 1.12);
      self.growTo(who, to, true);
      self.spray("spark", who.x, G - self.height(who) / 2, 10, 30, 50);
      self.sting("ding");
      self.bubble(who, c.cmd.verb === "power up" ? "POWER UP!" : "LEVEL UP!", 1.4, "big");
      if (isCreature(who.def)) { self.setPose(who, "proud"); who.face = "proud"; }
    },
    update: function (c, el) { if (el > 1.4) { if (isCreature(c.who.def) && c.who.pose === "proud") c.self.setPose(c.who, "stand"); return true; } return false; }
  };
  // "The player wins.": confetti, YOU WIN, a proud dance
  EFFECTS.win = {
    begin: function (c) {
      var e = c.e, self = c.self;
      self.confetti(e.x, G - self.height(e)); self.sting("chime");
      self.bubble(e, "YOU WIN!", 1.6, "big"); e.face = "proud";
      if (isCreature(e.def)) self.setPose(e, "dance");
    },
    update: function (c, el) { if (el > 2.0) { if (c.e.pose === "dance") c.self.setPose(c.e, "stand"); return true; } return false; }
  };
  // "The player loses.": a sad trombone, a slump, "Try again?"
  EFFECTS.lose = {
    begin: function (c) {
      var e = c.e, self = c.self;
      self.sting("raspberry"); e.face = "sad";
      if (isCreature(e.def)) self.setPose(e, "cry");
      self.bubble(e, "GAME OVER", 1.6, "big");
    },
    update: function (c, el) {
      if (el > 1.8 && !c.again) { c.again = true; c.e.face = "neutral"; if (isCreature(c.e.def)) c.self.setPose(c.e, "shrug"); c.self.bubble(c.e, "Try again?", 1.2); }
      if (el > 2.8) { if (c.e.pose === "shrug") c.self.setPose(c.e, "stand"); return true; }
      return false;
    }
  };
  // "Game over.": everyone freezes for two seconds under GAME OVER, then
  // shrugs and carries on; "pause" is the same with PAUSED
  World.prototype.freezeAll = function (text, seconds) {
    var self = this, frozen = [];
    this.entities.forEach(function (o) {
      if (!o.alive || o.hidden || o.family === "sky" || o.family === "scenery") return;
      frozen.push({ e: o, pose: o.pose, face: o.face });
      if (isCreature(o.def)) { self.setPose(o, "stop"); o.face = "surprised"; }
      o.freezeUntil = self.time + seconds;
    });
    this.gameOverUntil = this.time + seconds; this.gameOverText = text;
    this.sting(text === "PAUSED" ? "blip" : "blast");
    return this.timedTask(null, function (el) {
      if (el < seconds) return false;
      self.gameOverUntil = 0;
      frozen.forEach(function (rec) {
        var o = rec.e; o.freezeUntil = 0;
        if (!o.alive) return;
        if (isCreature(o.def)) { self.setPose(o, "shrug"); o.face = "neutral"; o.shrugUntil = self.time + 0.9; }
      });
      return true;
    });
  };
  EFFECTS.gameover = {
    begin: function (c) {
      var self = c.self;
      self.bubble(c.e, "GAME OVER", 2.0, "big");
      self.running.push(self.freezeAll("GAME OVER", 2.0));
    },
    update: function (c, el) { return el > 2.1; }
  };
  EFFECTS.pause = {
    begin: function (c) {
      var self = c.self;
      self.bubble(c.e, "PAUSED", 1.6, "big");
      self.running.push(self.freezeAll("PAUSED", 1.6));
    },
    update: function (c, el) { return el > 1.7; }
  };
  // the name of a glitching thing, shown backwards in its bubble; letters
  // outside plain ASCII would not read, so those just say "glitch!"
  function glitchText(e) {
    var name = (e.name || e.kind || "glitch").toString();
    if (!/^[ -~]+$/.test(name)) return "glitch!";
    return name.split("").reverse().join("").toUpperCase();
  }
  // "The game glitches out.": flicker and jump between pixel positions
  EFFECTS.glitchout = {
    begin: function (c) {
      var who = c.target && c.target !== c.e ? c.target : c.e, self = c.self;
      c.who = who; c.x0 = who.x; c.lastJump = -1;
      who.blinkUntil = self.time + 1.4;
      self.bubble(who, glitchText(who), 1.4, "big"); self.sting("blip");
    },
    update: function (c, el) {
      var who = c.who, self = c.self;
      var step = Math.floor(el / 0.15);
      if (el < 1.4 && step !== c.lastJump) {
        c.lastJump = step;
        who.x = clampX(c.x0 + Math.round((self.random() - 0.5) * 6) * 24);
        who.facing = self.random() < 0.5 ? -1 : 1;
        self.spray("pixel", who.x, G - self.height(who) / 2, 3, 20, 30);
      }
      if (el >= 1.4) { who.x = c.x0; who.blinkUntil = 0; return true; }
      return false;
    }
  };
  // "The game lags.": everything stutters for a moment
  EFFECTS.lag = {
    begin: function (c) { c.self.bubble(c.e, "LAG...", 1.4, "big"); c.self.lagUntil = c.self.time + 1.4; c.self.sting("blip"); },
    update: function (c, el) { return el > 1.5; }
  };
  // "The player logs in.": a BLIP and a wave; "logs out": fades away for a moment
  EFFECTS.login = {
    begin: function (c) { var e = c.e, self = c.self; e.hidden = false; e.appearT = self.time; self.sting("blip"); self.bubble(e, "LOGGED IN", 1.2, "big"); if (isCreature(e.def)) { self.setPose(e, "wave"); e.face = "happy"; } },
    update: function (c, el) { if (el > 1.2) { if (c.e.pose === "wave") c.self.setPose(c.e, "stand"); return true; } return false; }
  };
  EFFECTS.logout = {
    begin: function (c) { var e = c.e, self = c.self; self.sting("blip"); self.bubble(e, "BYE!", 1.0); if (isCreature(e.def)) self.setPose(e, "wave"); },
    update: function (c, el) {
      if (el > 0.8 && !c.gone) { c.gone = true; c.e.fadeFrom = c.self.time; }
      if (el > 1.4) { c.e.hidden = true; c.e.fadeFrom = undefined; c.self.spray("pixel", c.e.x, G - c.self.height(c.e) / 2, 8, 24, 40); return true; }
      return false;
    }
  };
  // "The boy presses start.": BLIP, READY, GO
  EFFECTS.pressstart = {
    begin: function (c) { c.self.sting("blip"); c.self.bubble(c.e, "READY?", 0.9, "big"); if (isCreature(c.e.def)) c.self.setPose(c.e, "point"); },
    update: function (c, el) {
      if (el > 0.9 && !c.go) { c.go = true; c.self.sting("ding"); c.self.bubble(c.e, "GO!", 0.9, "big"); c.e.face = "happy"; }
      if (el > 1.8) { c.self.setPose(c.e, "stand"); return true; }
      return false;
    }
  };
  // "The boy saves the game.": remembers where everyone is; "loads the game" puts them back
  EFFECTS.savegame = {
    begin: function (c) {
      var self = c.self, saved = {};
      self.entities.forEach(function (o) { if (o.alive) saved[o.id] = { x: o.x, facing: o.facing, hidden: o.hidden }; });
      self.savedGame = saved;
      self.sting("chime"); self.bubble(c.e, "SAVED", 1.2, "big");
      if (isCreature(c.e.def)) c.self.setPose(c.e, "nod");
    },
    update: function (c, el) { if (el > 1.2) { c.self.setPose(c.e, "stand"); return true; } return false; }
  };
  EFFECTS.loadgame = {
    begin: function (c) {
      var self = c.self, saved = self.savedGame;
      if (!saved) { self.bubble(c.e, "No save!", 1.2); c.done = true; return; }
      self.entities.forEach(function (o) {
        var rec = saved[o.id];
        if (!o.alive || !rec) return;
        if (o.x !== rec.x || o.hidden !== rec.hidden) self.spray("pixel", o.x, G - self.height(o) / 2, 4, 20, 30);
        o.x = rec.x; o.facing = rec.facing; o.hidden = rec.hidden; o.appearT = self.time; o.onTop = o.onTop && self.get(o.onTop) && Math.abs(self.get(o.onTop).x - o.x) < 2 ? o.onTop : null;
      });
      self.sting("ding"); self.bubble(c.e, "LOADED", 1.2, "big");
    },
    update: function (c, el) { return c.done || el > 1.2; }
  };
  // "The boy got sucked into the game.": pulled toward the screen, turned to
  // pixels, and back in pixel form; a game world or computer on stage is the way in
  EFFECTS.suckedin = {
    begin: function (c) {
      var e = c.e, self = c.self;
      var screen = self.nearest(e, function (o) { return o.def.screen || o.kind === "game world" || o.def.controller; });
      c.toX = screen ? screen.x : e.x;
      c.x0 = e.x; c.scale0 = e.scale;
      e.face = "scared"; if (isCreature(e.def)) self.setPose(e, "fall");
      self.bubble(e, "WHOA!", 1.0, "big"); self.sting("boing");
      e.spin = 0;
    },
    update: function (c, el) {
      var e = c.e, self = c.self;
      if (el < 0.8) { e.x = lerp(c.x0, c.toX, el / 0.8); e.y = -40 * Math.sin(el / 0.8 * Math.PI); self.growTo(e, Math.max(0.3, 1 - el * 0.8), false); if (Math.floor(el * 10) % 2 === 0) self.spray("pixel", e.x, G - self.height(e) / 2, 2, 20, 40); return false; }
      if (!c.inside) { c.inside = true; e.hidden = true; e.y = 0; self.spray("pixel", c.toX, G - 60, 14, 30, 80); self.sting("blip"); }
      if (el > 1.6 && e.hidden) {
        e.hidden = false; e.appearT = self.time; e.x = c.x0; e.scale = c.scale0 || 1; e.growTo = undefined; e.growK = undefined;
        e.state.pixel = true; e.face = "surprised";
        if (isCreature(e.def)) self.setPose(e, "look");
        self.bubble(e, "I'm in the game!", 1.6); self.sting("ding");
      }
      if (el > 2.6) { if (e.pose === "look") self.setPose(e, "stand"); e.face = "happy"; return true; }
      return false;
    }
  };
  // "The boy beat the boss.": the nearest boss falls over, confetti, LEVEL UP
  EFFECTS.beatboss = {
    begin: function (c) {
      var e = c.e, self = c.self;
      var boss = c.target && c.target !== e && c.target.def.boss ? c.target : self.nearest(e, function (o) { return o.def.boss; });
      if (!boss) { self.running.push(self.wishTask(e, "I wish there was a boss to beat.")); c.done = true; return; }
      c.boss = boss; e.facing = boss.x >= e.x ? 1 : -1; boss.facing = -e.facing;
      self.setPose(e, "kick"); self.shakeUntil = self.time + 0.6; self.sting("thud");
      boss.face = "surprised"; boss.blinkUntil = self.time + 0.8;
      self.bubble(boss, "NOOO!", 1.2, "big");
    },
    update: function (c, el) {
      if (c.done) return true;
      var self = c.self, boss = c.boss, e = c.e;
      if (el > 0.6 && !c.down && boss.alive) { c.down = true; self.setPose(boss, "fall"); boss.fallUntil = self.time + 3.0; boss.face = "sad"; }
      if (el > 1.2 && !c.party) { c.party = true; self.confetti(e.x, G - self.height(e)); self.sting("ding"); self.bubble(e, "LEVEL UP!", 1.4, "big"); e.face = "proud"; self.setPose(e, "dance"); }
      if (el > 2.6) { if (e.pose === "dance") self.setPose(e, "stand"); return true; }
      return false;
    }
  };
  // "The boy lights the TNT.": the fuse starts; the explosion happens in gameRules
  World.prototype.lightTnt = function (tnt) {
    if (!tnt || !tnt.alive || tnt.state.lit) return;
    tnt.state.lit = true; tnt.fuseLeft = 2.0;
    this.sting("hiss"); this.bubble(tnt, "SSSS", 1.0);
  };
  EFFECTS.lighttnt = {
    begin: function (c) {
      var e = c.e, self = c.self;
      var tnt = c.target && c.target !== e && c.target.def.tnt ? c.target : self.nearest(e, function (o) { return o.def.tnt; });
      if (!tnt) { self.running.push(self.wishTask(e, "I wish there was some TNT.")); c.done = true; return; }
      c.tnt = tnt; e.facing = tnt.x >= e.x ? 1 : -1;
      self.setPose(e, "bend");
    },
    update: function (c, el) {
      if (c.done) return true;
      if (el > 0.4 && !c.lit) { c.lit = true; c.self.lightTnt(c.tnt); }
      if (el > 0.8) { c.self.setPose(c.e, "run"); c.e.facing = -c.e.facing; c.e.runUntil = c.self.time + 0.8; c.e.runDir = c.e.facing; return true; }
      return false;
    }
  };
  // "The player rides the minecart.": onto the cart and off along the stage with a RATTLE
  EFFECTS.ridecart = {
    begin: function (c) {
      var e = c.e, self = c.self;
      var cart = self.nearest(e, function (o) { return o.def.cart; });
      if (!cart) {
        if (L.nouns.minecart) { cart = self.spawn({ type: "spawn", id: "minecart_" + (self.order++), kind: "minecart", parts: {}, scale: 1 }); if (cart) { cart.x = clampX(e.x + e.facing * 60); cart.appearT = self.time; self.puff(cart.x, G - 10); } }
        if (!cart) { c.done = true; return; }
      }
      c.cart = cart;
      c.walk = self.makeMove(e, { type: "move", id: e.id, gait: "walk", to: { target: cart.id, prep: "onto" }, speed: 1 });
    },
    update: function (c, el, dt) {
      if (c.done) return true;
      var e = c.e, cart = c.cart, self = c.self;
      if (c.walk) { if (!c.walk.update(dt)) return false; c.walk = null; c.t1 = el; e.onTop = cart.id; e.riding = cart.id; self.setPose(e, "ride"); self.bubble(cart, "RATTLE!", 1.0, "big"); c.dir = cart.x > W / 2 ? -1 : 1; cart.facing = c.dir; e.face = "happy"; }
      var run = el - c.t1;
      if (run < 1.6) { cart.x = clampX(cart.x + c.dir * 170 * dt); cart.phase += dt * 10; if (Math.floor(run * 6) % 2 === 0) self.spray("spark", cart.x - c.dir * 20, G - 4, 1, 6, 20); return false; }
      return true;
    }
  };
  // "The boy opens the portal.": the Fantasy pack's portal (or a glass block
  // doorway) lights up and he steps through to the other side of the stage
  EFFECTS.openportal = {
    begin: function (c) {
      var e = c.e, self = c.self;
      var portal = self.nearest(e, function (o) { return o.kind === "portal" || o.def.portal; });
      if (!portal && L.nouns.portal) { portal = self.spawn({ type: "spawn", id: "portal_" + (self.order++), kind: "portal", parts: {}, scale: 1 }); if (portal) { portal.x = clampX(e.x + e.facing * 90); portal.appearT = self.time; } }
      if (!portal) { self.running.push(self.wishTask(e, "I wish there was a portal.", "portal")); c.done = true; return; }
      c.portal = portal; portal.state.glowing = true; portal.state.open = true; portal.state.lit = true;
      self.spray("spark", portal.x, G - self.height(portal) / 2, 10, 30, 40); self.sting("glitter");
      c.walk = self.makeMove(e, { type: "move", id: e.id, gait: "walk", to: { target: portal.id, prep: "to" }, speed: 1 });
    },
    update: function (c, el, dt) {
      if (c.done) return true;
      var e = c.e, self = c.self, portal = c.portal;
      if (c.walk) { if (!c.walk.update(dt)) return false; c.walk = null; c.t1 = el; e.blinkUntil = self.time + 0.4; self.bubble(e, "WHOOSH!", 0.8, "big"); return false; }
      if (el - c.t1 > 0.4 && !c.through) { c.through = true; e.hidden = true; self.spray("pixel", portal.x, G - 60, 10, 20, 60); }
      if (el - c.t1 > 0.9 && e.hidden) { e.hidden = false; e.appearT = self.time; e.x = clampX(portal.x + (portal.x > W / 2 ? -1 : 1) * 160); e.face = "surprised"; self.spray("pixel", e.x, G - self.height(e) / 2, 8, 20, 50); }
      return el - c.t1 > 1.2;
    }
  };
  // "The gamer types the cheat code.": tap tap tap, and everyone wears a crown for a moment
  EFFECTS.typecode = {
    begin: function (c) {
      var e = c.e, self = c.self;
      var code = c.target && c.target !== e && c.target.def.cheat;
      c.cheat = !!code || (c.cmd.text || "").toLowerCase().indexOf("cheat") >= 0 || c.cmd.verb !== "type";
      if (isCreature(e.def)) self.setPose(e, "sit");
      self.bubble(e, "tap tap tap", 1.2); self.sting("blip");
    },
    update: function (c, el) {
      if (el > 1.0 && !c.did) {
        c.did = true;
        var self = c.self;
        if (c.cheat) {
          self.sting("glitter");
          self.entities.forEach(function (o) { if (o.alive && isCreature(o.def) && !o.hidden) { o.crownedUntil = self.time + 2.5; o.face = "proud"; } });
          self.bubble(c.e, "CHEAT ON!", 1.2, "big");
        } else self.bubble(c.e, "...", 0.8);
      }
      if (el > 1.8) { if (c.e.pose === "sit") { c.e.onTop = null; c.self.setPose(c.e, "stand"); } return true; }
      return false;
    }
  };
  // a slime hit or landed on splits into two smaller slimes, down to a size that just squeaks
  World.prototype.splitSlime = function (slime) {
    if (!slime || !slime.alive || !slime.def.slime) return;
    var self = this;
    var count = this.entities.filter(function (o) { return o.alive && o.def.slime; }).length;
    this.sting("pop"); this.spray("pixel", slime.x, G - this.height(slime) / 2, 8, 20, 50);
    if (slime.scale <= 0.45 || count >= 8) { this.bubble(slime, "Squeak!", 1.0); slime.bounceUntil = this.time + 0.6; return; }
    this.bubble(slime, "SPLIT!", 0.9, "big");
    var small = slime.scale * 0.7;
    slime.scale = small; slime.blinkUntil = this.time + 0.3;
    var twin = this.spawn({ type: "spawn", id: "slime_" + (this.order++), kind: "slime", parts: {}, scale: small });
    if (!twin) return;
    twin.x = slime.x; twin.appearT = this.time; twin.specs = JSON.parse(JSON.stringify(slime.specs)); this.recolour(twin);
    var side = slime.x > W / 2 ? -1 : 1;
    this.running.push(this.arcTask(twin, clampX(slime.x + side * 50), 0, 0.4, 30));
    this.running.push(this.arcTask(slime, clampX(slime.x - side * 30), 0, 0.4, 24));
  };
  // a creeper goes off (or TNT): hiss done, flash done, BOOM: nearby things fly,
  // nobody is hurt, and the creeper is sorry about it
  World.prototype.gameBoom = function (bomb, sorry) {
    var self = this;
    var y = G - this.height(bomb) / 2;
    this.sting("boom"); this.shakeUntil = this.time + 0.8;
    this.bubble(bomb, "BOOM!", 1.2, "big");
    this.confetti(bomb.x, y); this.spray("pixel", bomb.x, y, 16, 40, 120); this.spray("spark", bomb.x, y, 10, 40, 80);
    this.entities.forEach(function (o) {
      if (!o.alive || o === bomb || o.hidden || o.family === "sky" || o.family === "scenery" || o.heldBy) return;
      var dx = o.x - bomb.x;
      if (Math.abs(dx) > 150) return;
      var dir = dx >= 0 ? 1 : -1;
      if (o.onTop) { o.onTop = null; o.y = 0; }
      if (isBlock(o) && Math.abs(dx) < 60) { self.popBlock(o); return; }
      var toX = clampX(o.x + dir * (120 - Math.abs(dx) * 0.4));
      if (isCreature(o.def)) { self.setPose(o, "fall"); o.face = "surprised"; o.fallUntil = self.time + 2.2; }
      self.running.push(self.arcTask(o, toX, 0, 0.6, 60, function () { if (isCreature(o.def)) { o.fallUntil = self.time + 1.2; } }));
    });
    if (bomb.def.tnt) { this.remove(bomb.id, "exploded"); return; }
    bomb.hidden = true; bomb.state.fuse = false; bomb.fuseLeft = 0; bomb.armed = false; bomb.cooldown = 6;
    this.running.push(this.timedTask(bomb, function (el) {
      if (!bomb.alive) return true;
      if (el < 1.2) return false;
      bomb.hidden = false; bomb.appearT = self.time; bomb.face = "sad";
      if (sorry) self.bubble(bomb, "Sorry.", 1.6);
      return true;
    }));
  };
  // "The TNT explodes." / "The creeper explodes.": the game way, not the core POP
  (function () {
    var explode = EFFECTS.explode;
    EFFECTS.explode = {
      begin: function (c) {
        var who = c.target && c.target !== c.e ? c.target : c.e;
        if (who.def.tnt || who.def.creeper) { c.game = who; if (who.def.tnt) c.self.lightTnt(who); else { who.state.fuse = true; who.fuseLeft = 0.8; c.self.sting("hiss"); c.self.bubble(who, "SSSS", 0.8); } return; }
        explode.begin(c);
      },
      update: function (c, el) { if (c.game) return el > 0.3; return explode.update(c, el); }
    };
    // "The boy breaks the block.": pops instead of cracking
    var brk = EFFECTS.break;
    EFFECTS.break = {
      begin: function (c) { if (c.target && c.target !== c.e && isBlock(c.target)) { c.block = c.target; c.self.setPose(c.e, "kick"); return; } brk.begin(c); },
      update: function (c, el) {
        if (c.block) { if (el > 0.4 && !c.did) { c.did = true; c.self.popBlock(c.block); } if (el > 0.9) { c.self.setPose(c.e, "stand"); return true; } return false; }
        return brk.update(c, el);
      }
    };
    // "The noob digs.": falls into the hole it dug, then climbs out
    var dig = EFFECTS.dig;
    EFFECTS.dig = {
      begin: dig.begin,
      update: function (c, el, dt) {
        var done = dig.update(c, el, dt);
        if (done && c.e.def.clumsy && !c.target && c.dug) c.self.running.push(c.self.fallInHoleTask(c.e, c.spot));
        return done;
      }
    };
  })();
  World.prototype.fallInHoleTask = function (e, spot) {
    var self = this;
    this.setPose(e, "fall"); e.face = "surprised"; e.x = spot; this.bubble(e, "Oops!", 1.0);
    return this.timedTask(e, function (el) {
      if (!e.alive) return true;
      if (el < 0.6) { e.sunk = Math.min(0.7, el / 0.6 * 0.7); return false; }
      if (el < 1.6) { if (e.pose !== "climb") self.setPose(e, "climb"); return false; }
      if (el < 2.2) { e.sunk = Math.max(0, 0.7 - (el - 1.6) / 0.6 * 0.7); return false; }
      e.sunk = 0; self.setPose(e, "stand"); e.face = "silly"; return true;
    });
  };
  // a golem follows and guards the nearest person; monsters that come close are pushed away
  World.prototype.golemGuard = function (golem, dt) {
    var self = this;
    if (!golem.following || !this.get(golem.following)) {
      var person = this.nearest(golem, function (o) { return o.def.person && !o.def.monster && !o.hidden; });
      if (person) golem.following = person.id;
    }
    var ward = this.get(golem.following);
    if (!ward) return;
    this.entities.forEach(function (m) {
      if (!m.alive || m === golem || m === ward || !m.def.monster || m.def.golem || m.hidden || m.heldBy || m.inFlight) return;
      if (Math.abs(m.x - ward.x) > 90 || Math.abs(m.x - golem.x) > 120) return;
      if (m.shovedAt && self.time - m.shovedAt < 2.5) return;
      m.shovedAt = self.time;
      var dir = m.x >= golem.x ? 1 : -1;
      golem.facing = dir; self.setPose(golem, "push"); golem.pushUntil = self.time + 0.6;
      self.bubble(golem, "BACK.", 1.0, "big"); self.sting("thud");
      if (m.def.creeper) { m.armed = false; m.cooldown = 4; m.state.fuse = false; m.fuseLeft = 0; }
      self.running.push(self.arcTask(m, clampX(m.x + dir * 110), 0, 0.5, 40, function () { if (isCreature(m.def) && m.family === "biped") { self.setPose(m, "fall"); m.fallUntil = self.time + 1.0; } }));
    });
  };
  // every frame: creepers arm near people, fuses burn down, furnaces smelt,
  // golems guard, slimes wobble, timed glows and crowns end
  World.prototype.gameRules = function (dt) {
    var self = this, time = this.time;
    var people = [], fires = [], furnaces = [];
    this.entities.forEach(function (o) {
      if (!o.alive || o.hidden) return;
      if (isCreature(o.def) && !o.def.monster) people.push(o);
      if (o.def.fire && (o.state.lit || !o.state.out) && o.kind !== "tnt") fires.push(o);
      if (o.def.furnace) furnaces.push(o);
    });
    this.entities.forEach(function (e) {
      if (!e.alive) return;
      if (e.glowUntil && time > e.glowUntil) { e.glowUntil = 0; e.state.glowing = false; }
      if (e.crownedUntil && time > e.crownedUntil) { e.crownedUntil = 0; if (e.face === "proud") e.face = "neutral"; }
      if (e.shrugUntil && time > e.shrugUntil) { e.shrugUntil = 0; if (e.pose === "shrug" || e.pose === "stop") self.setPose(e, "stand"); }
      if (e.pushUntil && time > e.pushUntil) { e.pushUntil = 0; if (e.pose === "push") self.setPose(e, "stand"); }
      if (e.runUntil) { if (time > e.runUntil) { e.runUntil = 0; if (e.pose === "run") self.setPose(e, "stand"); } else { e.x = clampX(e.x + e.runDir * 200 * dt); e.phase += dt * 8; } }
      if (e.hidden) return;
      if (e.def.creeper) {
        if (e.cooldown > 0) { e.cooldown -= dt; return; }
        if (e.state.fuse) {
          e.fuseLeft -= dt;
          if (e.fuseLeft <= 0) self.gameBoom(e, true);
          return;
        }
        var near = people.some(function (p) { return Math.abs(p.x - e.x) < self.halfWidth(p) + self.halfWidth(e) + 24 && !p.inFlight; });
        if (self.surprises()) {
          // a cat hisses or a dog barks first, and the creeper backs off: "Sorry, sorry." (D69)
          var pet = near ? self.nearest(e, function (p) { return (CATS[p.kind] || DOGS[p.kind]) && !p.hidden && !p.heldBy && Math.abs(p.x - e.x) < self.halfWidth(p) + self.halfWidth(e) + 24; }) : null;
          if (pet && e.sorryAt && time - e.sorryAt < 12) { near = false; e.cooldown = 2; }
          else if (pet) {
            near = false; e.cooldown = 4; e.face = "scared"; e.sorryAt = time;
            pet.face = "angry"; pet.facing = e.x >= pet.x ? 1 : -1; self.bubble(pet, CATS[pet.kind] ? "HISS!" : "WOOF!", 1.2, "big");
            self.bubble(e, "Sorry, sorry.", 1.4); self.sting("hiss");
            self.running.push(self.arcTask(e, clampX(e.x + (e.x >= pet.x ? 1 : -1) * 150), 0, 0.5, 30, null));
            self.running.push(self.timedTask(pet, function (el) { if (el < 1.4) return false; if (pet.alive && pet.face === "angry") pet.face = "proud"; return true; }));
          }
          // a campfire lights a creeper's fuse by itself
          if (!near && fires.some(function (f) { return Math.abs(f.x - e.x) < self.halfWidth(f) + self.halfWidth(e) + 10 && !f.heldBy; })) near = true;
        }
        if (near) { e.state.fuse = true; e.fuseLeft = 1.5; e.face = "surprised"; self.sting("hiss"); self.bubble(e, "SSSS", 1.4); }
      }
      if (e.def.tnt) {
        if (e.state.lit) {
          if (e.fuseLeft === undefined) e.fuseLeft = 2.0;
          e.fuseLeft -= dt;
          if (Math.floor(e.fuseLeft * 4) !== Math.floor((e.fuseLeft + dt) * 4)) self.spray("spark", e.x + 4, G - self.height(e) - 14, 1, 4, 20);
          if (e.fuseLeft <= 0) self.gameBoom(e, false);
        } else {
          var flame = fires.some(function (f) { return f !== e && (f.state.lit || f.def.fire) && !f.state.out && Math.abs(f.x - e.x) < self.halfWidth(f) + self.halfWidth(e) + 6 && !f.heldBy; });
          var held = fires.some(function (f) { return f.heldBy && Math.abs(f.x - e.x) < 40; });
          if (flame || held) self.lightTnt(e);
        }
      }
      if (e.def.furnace && e.state.lit) {
        var ore = self.entities.filter(function (o) { return o.alive && o.inside === e.id && o.def.ore; })[0];
        if (ore) { e.smeltT = (e.smeltT || 0) + dt; if (e.smeltT > 1.5) { e.smeltT = 0; self.smeltOre(e, ore); } }
        else { e.smeltT = 0; e.lonely = (e.lonely || 0) + dt; if (e.lonely > 6) { e.lonely = 0; e.state.lit = false; } }
      }
      if (e.def.golem && isCreature(e.def) && !e.heldBy && !e.inFlight && !e.fallUntil) self.golemGuard(e, dt);
      // a controller, console or computer in hand: sit down and play, BLIP BLIP
      if (isCreature(e.def) && !e.inFlight && !e.heldBy) {
        var pad = e.held ? self.get(e.held) : null;
        if (pad && pad.def.controller) {
          if (!e.gaming) { e.gaming = true; if (!SIT_POSES[e.pose]) self.setPose(e, "sit"); e.face = "happy"; self.sting("blip"); self.bubble(e, "BLIP BLIP", 1.4); e.nextBlip = time + 3; }
          else if (time > e.nextBlip) { e.nextBlip = time + 3 + self.random() * 2; self.sting("blip"); self.bubble(e, self.random() < 0.5 ? "BLIP BLIP" : "Yes!", 1.0); }
        } else if (e.gaming) { e.gaming = false; if (e.pose === "sit" && !e.onTop) self.setPose(e, "stand"); }
      }
      if (e.def.slime && !e.inFlight && !e.heldBy && !e.onTop) {
        if (!e.nextWobble || time > e.nextWobble) { e.nextWobble = time + 1.5 + self.random() * 2; e.bounceUntil = time + 0.5; }
      }
    });
  };
  // a slime that is jumped on splits; the villager only ever says HMM
  (function () {
    var jump = EFFECTS.jump;
    EFFECTS.jump = {
      begin: jump.begin,
      update: function (c, el, dt) {
        var done = jump.update(c, el, dt);
        if (done && c.landOn && c.landOn.alive && c.landOn.def.slime && !c.split) {
          c.split = true;
          if (SMALL_PETS[c.e.kind] && c.self.surprises()) { c.self.running.push(c.self.bounceOnSlimeTask(c.e, c.landOn)); return true; }
          c.e.onTop = null; c.e.y = 0; c.e.x = clampX(c.landOn.x + c.e.facing * 40); c.self.splitSlime(c.landOn);
        }
        return done;
      }
    };
  })();

  // ---------- Friends, family and school (word pack 5, D67) ----------
  // Two who make friends, team up or work together are buddies: when one
  // walks the other walks a step behind, until they argue. Teasing, arguing
  // or leaving someone out makes them sad with a small grey cloud over
  // their head; a hug, cheering up, including or saying sorry clears it.
  World.prototype.makeBuddies = function (a, b) {
    if (!a || !b || a === b) return;
    a.buddy = b.id; b.buddy = a.id;
  };
  World.prototype.breakBuddies = function (e) {
    if (!e) return;
    var other = e.buddy ? this.get(e.buddy) : null;
    if (other && other.buddy === e.id) other.buddy = null;
    e.buddy = null;
  };
  World.prototype.upset = function (t, by) {
    if (!t || !isCreature(t.def)) return;
    t.face = "sad"; t.sadCloud = true;
    this.breakBuddies(t); if (by) this.breakBuddies(by);
  };
  World.prototype.clearCloud = function (t) {
    if (!t) return;
    t.sadCloud = false;
    if (t.face === "sad" || t.face === "grumpy") t.face = "happy";
  };
  World.prototype.hasTask = function (e) {
    return this.running.some(function (task) { return task.e === e && notHabit(task); });
  };
  // a team, a class, a family or the twins come as a group: the one named
  // and the others, who walk with it
  World.prototype.spawnParty = function (e) {
    var party = e.def.party, self = this;
    if (!party || !L.nouns[party.kind]) return;
    e.party = [];
    var side = e.x < W / 2 ? 1 : -1;
    for (var i = 0; i < party.count; i++) {
      var member = this.spawn({ type: "spawn", id: party.kind + "_party" + (this.order++), kind: party.kind, parts: {}, scale: 1 });
      if (!member) continue;
      if (party.same && e.tone) member.tone = e.tone;
      member.x = clampX(e.x + side * (i + 1) * (this.halfWidth(e) * 2 + 12));
      member.facing = e.facing;
      member.buddy = e.id;
      e.party.push(member.id);
    }
  };
  // what a friends-pack person does the moment it arrives
  World.prototype.friendArrives = function (e) {
    var def = e.def;
    if (def.party) this.spawnParty(e);
    if (def.bully) e.face = "grumpy";
    if (def.hardToFind) e.state.invisible = true;
    if (def.lunchLady && L.nouns["mystery meat"]) {
      var glop = this.spawn({ type: "spawn", id: "mystery meat_" + (this.order++), kind: "mystery meat", parts: {}, scale: 1 });
      if (glop) this.attach(e, glop);
    }
  };
  // a buddy walks a step behind the friend who is walking
  World.prototype.walkWithBuddy = function (e, dt) {
    var b = this.get(e.buddy);
    if (!b || !(b.buddy === e.id || (b.party && b.party.indexOf(e.id) >= 0))) { e.buddy = null; return; }
    if (e.heldBy || e.riding || e.inside || e.inFlight || e.sunk || SIT_POSES[e.pose] || this.hasTask(e)) return;
    var moving = MOVE_POSES[b.pose] && this.hasTask(b) && !b.inside;
    var gap = this.halfWidth(b) + this.halfWidth(e) + 14;
    var dx = b.x - e.x;
    if (moving && Math.abs(dx) > gap + 16) {
      if (e.pose !== "walk") this.setPose(e, "walk");
      e.facing = dx > 0 ? 1 : -1;
      e.x += sign(dx) * Math.min(Math.abs(dx) - gap, 130 * dt);
      e.phase += dt * 5; e.buddyWalking = true;
    } else if (e.buddyWalking && !moving) { e.buddyWalking = false; if (e.pose === "walk") this.setPose(e, "stand"); }
  };
  World.prototype.friendRules = function (dt) {
    var self = this, time = this.time;
    this.entities.forEach(function (e) {
      if (!e.alive) return;
      if (e.zippedUntil && time > e.zippedUntil) { e.zippedUntil = 0; if (e.face === "zipped") e.face = "neutral"; }
      if (e.handUpUntil && time > e.handUpUntil) { e.handUpUntil = 0; if (e.pose === "wave") self.setPose(e, "stand"); }
      if (e.starUntil && time > e.starUntil) e.starUntil = 0;
      if (e.crackedUntil && time > e.crackedUntil) e.crackedUntil = 0;
      if (e.lookUntil && time > e.lookUntil) { e.lookUntil = 0; e.lookUp = false; if (e.face === "surprised") e.face = "neutral"; }
      if (e.buddy) self.walkWithBuddy(e, dt);
      // the toddler grabs the nearest thing: MINE!
      if (e.def.toddler && isCreature(e.def) && !e.held && !e.heldBy && !e.inFlight && !e.hidden && !self.hasTask(e)) {
        if (!e.nextGrab) e.nextGrab = time + 1.5;
        else if (time > e.nextGrab) {
          e.nextGrab = time + 6;
          var thing = self.nearest(e, function (o) { return o.family === "prop" && !o.heldBy && !o.def.container && Math.abs(o.x - e.x) < 140 && self.height(o) < self.height(e); });
          if (thing) { self.attach(e, thing); self.bubble(e, "MINE!", 1.2, "big"); e.face = "silly"; }
        }
      }
    });
  };
  // an effect done with a partner: the one named, a companion, or the nearest
  // person; walks up first when the partner is far
  function withPartner(opts) {
    return {
      begin: function (c) {
        var e = c.e, self = c.self;
        var t = c.target && c.target !== e ? c.target : null;
        var block = self.lastBlock && self.lastBlock.type === "parallel" ? self.lastBlock : null;
        function sameVerb(item) { return item.type === "act" && item.verb === c.cmd.verb && item.id !== e.id; }
        if (block && c.with && block.items.some(function (item) { return sameVerb(item) && c.with.indexOf(item.id) >= 0; })) { c.done = true; return; }
        if (!t && block) { var sib = block.items.filter(function (item) { return sameVerb(item) && item.with && item.with.indexOf(e.id) >= 0; })[0]; if (sib) t = self.get(sib.id); }
        if (!t && c.with) t = self.get(c.with[0]);
        if (!t && opts.pick) t = opts.pick(c);
        if (!t && opts.nearest) t = self.nearest(e, function (o) { return isCreature(o.def) && !o.hidden && !o.heldBy && !o.inside; });
        if (!t || !t.alive) { if (opts.none) opts.none(c); c.done = true; return; }
        c.t = t; c.began = 0;
        if (opts.approach !== false && self.needsApproach(e, t) && !e.riding && !e.heldBy && !t.heldBy) {
          c.walk = self.makeMove(e, { type: "move", id: e.id, gait: "walk", to: { target: t.id, prep: "to" }, speed: c.cmd.speed });
          return;
        }
        if (Math.abs(t.x - e.x) > 2) { e.facing = t.x >= e.x ? 1 : -1; if (!t.heldBy && !SIT_POSES[t.pose]) t.facing = e.x >= t.x ? 1 : -1; }
        opts.start(c);
      },
      update: function (c, el, dt) {
        if (c.done) return true;
        if (c.walk) {
          if (!c.walk.update(dt)) return false;
          c.walk = null; c.began = el;
          var e = c.e, t = c.t;
          if (t.alive && Math.abs(t.x - e.x) > 2) { e.facing = t.x >= e.x ? 1 : -1; if (!t.heldBy && !SIT_POSES[t.pose]) t.facing = e.x >= t.x ? 1 : -1; }
          opts.start(c);
          return false;
        }
        var run = el - c.began;
        if (opts.tick) opts.tick(c, run, dt);
        if (run > opts.len) { if (opts.end) opts.end(c); return true; }
        return false;
      }
    };
  }
  function standBoth(c) {
    if (c.e.alive && !SIT_POSES[c.e.pose]) c.self.setPose(c.e, "stand");
    if (c.t && c.t.alive && !SIT_POSES[c.t.pose] && !MOVE_POSES[c.t.pose]) c.self.setPose(c.t, "stand");
  }
  function headTop(self, e) { return self.baseline(e) - self.height(e) - 6; }
  // "The boy makes friends with the girl.", "team up", "work together": side
  // by side, a burst of hearts and sparks, "Friends!", and buddies from then on
  EFFECTS.befriend = withPartner({
    nearest: true,
    none: function (c) { c.self.running.push(c.self.wishTask(c.e, "I wish I had a friend to team up with.")); },
    start: function (c) {
      var e = c.e, t = c.t, self = c.self;
      self.setPose(e, "wave"); if (!SIT_POSES[t.pose]) self.setPose(t, "wave");
      e.face = "happy"; t.face = "happy";
      self.clearCloud(e); self.clearCloud(t);
      self.makeBuddies(e, t);
      self.hearts((e.x + t.x) / 2, Math.min(headTop(self, e), headTop(self, t)), 5);
      self.spray("spark", (e.x + t.x) / 2, G - self.height(e) * 0.6, 6, 40, 30);
      self.sting("chime");
      self.bubble(e, c.cmd.verb === "team up" ? "Team!" : c.cmd.verb === "work together" ? "Together!" : "Friends!", 1.4);
    },
    len: 1.4,
    end: standBoth
  });
  // "The boy and the girl take turns.": the thing one holds goes back and forth
  EFFECTS.turns = withPartner({
    nearest: true,
    none: function (c) { c.self.bubble(c.e, "Take turns with whom?", 1.5); },
    start: function (c) {
      var e = c.e, t = c.t, self = c.self;
      c.thing = self.get(e.held) || self.get(t.held) || null;
      c.swaps = 0;
      e.face = "happy"; t.face = "happy";
      self.bubble(e, "Your turn!", 1.0);
    },
    tick: function (c, run) {
      var want = Math.min(4, Math.floor(run / 0.7));
      if (want > c.swaps) {
        c.swaps = want;
        var e = c.e, t = c.t, self = c.self, thing = c.thing;
        if (thing && thing.alive) {
          var from = thing.heldBy === e.id ? e : t, to = from === e ? t : e;
          self.attach(to, thing); self.setPose(from, "point");
          self.bubble(to, want % 2 ? "My turn!" : "Your turn!", 0.9);
        } else {
          var who = want % 2 ? t : e, other = who === e ? t : e;
          self.setPose(who, "jump"); who.bounceUntil = self.time + 0.4; self.setPose(other, "stand");
          self.bubble(other, "Your turn!", 0.9);
        }
      }
    },
    len: 3.3,
    end: function (c) { standBoth(c); c.self.hearts((c.e.x + c.t.x) / 2, headTop(c.self, c.e), 3); }
  });
  // "The boy says sorry to the girl.", "make up", "forgive": a bow, "Sorry.",
  // "That's OK!", and a hug; the sad cloud goes and buddies are buddies again
  function sorryEffect(relink) {
    return withPartner({
      pick: function (c) {
        var self = c.self, e = c.e;
        return self.nearest(e, function (o) { return isCreature(o.def) && !o.hidden && (o.sadCloud || o.face === "sad" || o.face === "grumpy" || o.face === "angry"); });
      },
      nearest: true,
      none: function (c) { c.self.setPose(c.e, "bow"); c.e.bowUntil = c.self.time + 0.9; c.self.bubble(c.e, "Sorry.", 1.4); c.e.face = "sad"; },
      start: function (c) {
        var e = c.e, self = c.self;
        self.setPose(e, "bow"); e.face = "sad";
        self.bubble(e, relink ? "Let's make up. Sorry." : "Sorry.", 1.4);
      },
      tick: function (c, run) {
        var e = c.e, t = c.t, self = c.self;
        if (run > 0.8 && !c.ok) { c.ok = true; self.clearCloud(t); t.face = "happy"; self.bubble(t, relink ? "Friends again!" : "That's OK!", 1.2); }
        if (run > 1.6 && !c.hugged) {
          c.hugged = true; e.face = "happy";
          self.setPose(e, "hug"); if (!SIT_POSES[t.pose]) self.setPose(t, "hug");
          self.hearts((e.x + t.x) / 2, Math.min(headTop(self, e), headTop(self, t)), 4);
          if (relink) self.makeBuddies(e, t);
        }
      },
      len: 2.8,
      end: function (c) { c.e.face = "happy"; if (c.t.alive) c.t.face = "happy"; standBoth(c); }
    });
  }
  EFFECTS.sorry = sorryEffect(false);
  EFFECTS.makeup = sorryEffect(true);
  // "The girl is kind to the bully.": the sad one is glad; a bully turns kind
  EFFECTS.kind = withPartner({
    nearest: true,
    start: function (c) {
      var e = c.e, t = c.t, self = c.self;
      self.setPose(e, "wave"); e.face = "happy";
      self.bubble(e, t.def.bully ? "You can play with us." : "You are my friend.", 1.4);
    },
    tick: function (c, run) {
      var t = c.t, self = c.self;
      if (run > 0.9 && !c.said) {
        c.said = true; self.clearCloud(t); t.face = "happy";
        if (t.def.bully) { t.kindNow = true; self.bubble(t, "Sorry. Thanks.", 1.4); }
        else self.bubble(t, "Thanks!", 1.2);
        self.hearts((c.e.x + t.x) / 2, headTop(self, t), 3);
      }
    },
    len: 1.9,
    end: standBoth
  });
  // "The boy cheers up the girl.", "comforts": the cloud lifts, YAY
  EFFECTS.cheerup = withPartner({
    nearest: true,
    start: function (c) {
      var e = c.e, self = c.self;
      self.setPose(e, "wave"); e.face = "happy";
      self.bubble(e, "Cheer up!", 1.2);
    },
    tick: function (c, run) {
      var t = c.t, self = c.self;
      if (run > 0.8 && !c.cheered) {
        c.cheered = true; self.clearCloud(t); t.face = "happy";
        if (SIT_POSES[t.pose]) { t.onTop = null; self.setPose(t, "stand"); }
        self.bubble(t, "YAY!", 1.2, "big"); self.hearts(t.x, headTop(self, t), 3); self.sting("chime");
      }
    },
    len: 1.9,
    end: standBoth
  });
  // "The crowd cheers for the team.": a jump and "Go, team, go!"; the one cheered for stands proud
  EFFECTS.cheerfor = withPartner({
    nearest: true,
    approach: false,
    start: function (c) {
      var e = c.e, t = c.t, self = c.self;
      self.setPose(e, "dance"); e.face = "happy";
      self.bubble(e, "Go, " + (t.name || t.kind) + ", go!", 1.6, "big");
      t.face = "proud";
      self.confetti(e.x, headTop(self, e));
    },
    len: 1.6,
    end: standBoth
  });
  // "The girl includes the new kid.": "Come play with us!", and the other walks over
  EFFECTS.include = withPartner({
    nearest: true,
    approach: false,
    start: function (c) {
      var e = c.e, t = c.t, self = c.self;
      self.setPose(e, "wave"); e.face = "happy";
      self.bubble(e, "Come play with us!", 1.4);
      self.clearCloud(t); t.face = "happy";
      if (SIT_POSES[t.pose]) { t.onTop = null; self.setPose(t, "stand"); }
      c.come = self.needsApproach(t, e) && !t.heldBy ? self.makeMove(t, { type: "move", id: t.id, gait: "walk", to: { target: e.id, prep: "to" }, speed: 1 }) : null;
    },
    tick: function (c, run, dt) {
      if (c.come) { if (c.come.update(dt)) c.come = null; return; }
      if (!c.yay) { c.yay = true; c.self.bubble(c.t, "YAY!", 1.2, "big"); c.self.hearts((c.e.x + c.t.x) / 2, headTop(c.self, c.e), 3); c.self.makeBuddies(c.e, c.t); c.yayAt = run; }
    },
    len: 4.0,
    end: standBoth
  });
  // "The girl invites the boy.": "Come to my party!"; a card in hand goes to the guest
  EFFECTS.invite = withPartner({
    nearest: true,
    start: function (c) {
      var e = c.e, t = c.t, self = c.self;
      self.setPose(e, "point"); e.face = "happy";
      self.bubble(e, "Come to my party!", 1.4);
      var card = self.get(e.held);
      if (card && card.def.card) self.attach(t, card);
    },
    tick: function (c, run) { if (run > 0.9 && !c.yes) { c.yes = true; c.t.face = "happy"; c.self.bubble(c.t, "Yes please!", 1.2); } },
    len: 1.8,
    end: standBoth
  });
  // "The boy tells the girl a secret.": psst, and "..." from the listener
  EFFECTS.secret = withPartner({
    nearest: true,
    start: function (c) {
      var e = c.e, t = c.t, self = c.self;
      self.setPose(e, "talk");
      self.bubble(e, "psst psst psst", 1.2, "small");
      t.face = "surprised";
    },
    tick: function (c, run) {
      if (run > 0.9 && !c.dots) { c.dots = true; c.self.bubble(c.t, "...", 1.0, "small"); }
      if (run > 1.6 && !c.got) { c.got = true; c.t.face = "happy"; c.t.knowsSecret = true; c.self.bubble(c.t, "Ooh!", 0.9); }
    },
    len: 2.2,
    end: standBoth
  });
  // "The boy promises the girl.": pinkies out, "I promise."
  EFFECTS.promise = withPartner({
    nearest: true,
    start: function (c) {
      var e = c.e, t = c.t, self = c.self;
      self.setPose(e, "point"); if (!SIT_POSES[t.pose]) self.setPose(t, "point");
      e.face = "happy"; t.face = "happy"; e.promised = true;
      self.bubble(e, "I promise.", 1.4);
      self.hearts((e.x + t.x) / 2, Math.min(headTop(self, e), headTop(self, t)), 2);
    },
    len: 1.5,
    end: standBoth
  });
  // "The boy argues with the girl.": Did not! Did too!; the other is sad and the buddies part
  EFFECTS.argue = withPartner({
    nearest: true,
    start: function (c) {
      var e = c.e, t = c.t, self = c.self;
      e.face = "angry"; t.face = "angry";
      self.setPose(e, "shake"); if (!SIT_POSES[t.pose]) self.setPose(t, "shake");
      self.bubble(e, "Did not!", 0.8);
    },
    tick: function (c, run) {
      var e = c.e, t = c.t, self = c.self;
      if (run > 0.7 && !c.too) { c.too = true; self.bubble(t, "Did too!", 0.8); }
      if (run > 1.4 && !c.not) { c.not = true; self.bubble(e, "Did NOT!", 0.8, "big"); }
    },
    len: 2.2,
    end: function (c) {
      var e = c.e, t = c.t, self = c.self;
      standBoth(c);
      e.face = "grumpy"; self.upset(t, e);
      if (t.alive && !t.heldBy && !SIT_POSES[t.pose]) { t.x = clampX(t.x + (t.x >= e.x ? 1 : -1) * 24); t.facing = -t.facing; }
    }
  });
  // "The boy leaves the girl out.": a turned back, "You can't play.", and she is sad
  EFFECTS.leaveout = withPartner({
    nearest: true,
    approach: false,
    start: function (c) {
      var e = c.e, t = c.t, self = c.self;
      e.facing = t.x >= e.x ? -1 : 1; e.face = "grumpy";
      self.setPose(e, "stand");
      self.bubble(e, "You can't play.", 1.4);
      self.upset(t, e);
    },
    len: 1.6,
    end: function (c) { c.e.face = "neutral"; }
  });
  // "The new kid feels left out.": off to the edge, sits down under a cloud
  EFFECTS.leftout = {
    begin: function (c) {
      var e = c.e, self = c.self;
      c.goal = e.x < W / 2 ? 60 : W - 60;
      e.face = "sad"; e.sadCloud = true;
      if (SIT_POSES[e.pose]) { e.onTop = null; }
      self.breakBuddies(e);
    },
    update: function (c, el, dt) {
      var e = c.e, self = c.self;
      if (!c.there) {
        var dx = c.goal - e.x;
        if (Math.abs(dx) > 4 && el < 3) {
          if (e.pose !== "walk") self.setPose(e, "walk");
          e.facing = dx > 0 ? 1 : -1; e.x += sign(dx) * Math.min(Math.abs(dx), 110 * dt); e.phase += dt * 5;
          return false;
        }
        c.there = true; c.t1 = el;
        e.facing = e.x < W / 2 ? 1 : -1;
        self.setPose(e, "sit"); e.face = "sad";
        self.bubble(e, "Nobody picked me.", 1.8);
      }
      return el - c.t1 > 1.8;
    }
  };
  // "The girl keeps a secret.": zipped lips
  EFFECTS.keepsecret = {
    begin: function (c) {
      var e = c.e, self = c.self;
      e.face = "zipped"; e.zippedUntil = self.time + 4;
      self.setPose(e, "point");
      self.bubble(e, "My lips are sealed.", 1.4, "small");
    },
    update: function (c, el) { if (el > 1.2) { c.self.setPose(c.e, "stand"); return true; } return false; }
  };
  // "The boy keeps his promise.": proud, hearts and a chime
  EFFECTS.keeppromise = {
    begin: function (c) {
      var e = c.e, self = c.self;
      e.face = "proud"; e.promised = false;
      self.bubble(e, "I kept my promise!", 1.6);
      self.hearts(e.x, headTop(self, e), 4); self.sting("chime");
    },
    update: function (c, el) { return el > 1.6; }
  };
  // "The boy breaks his promise.": a cracked heart over his head; a friend is sad
  EFFECTS.breakpromise = {
    begin: function (c) {
      var e = c.e, self = c.self;
      e.face = "sad"; e.promised = false; e.crackedUntil = self.time + 3;
      self.bubble(e, "I broke my promise.", 1.8);
      self.sting("raspberry");
      var friend = self.nearest(e, function (o) { return isCreature(o.def) && !o.hidden; });
      if (friend) { friend.face = "sad"; c.friend = friend; }
    },
    update: function (c, el) { if (el > 2.0) { c.e.face = "neutral"; if (c.friend && c.friend.alive && c.friend.face === "sad") c.friend.face = "neutral"; return true; } return false; }
  };
  // an effect for the whole stage (a vote, lining up, the bell) runs once,
  // however many people the sentence named
  World.prototype.onceOnStage = function (c, key, seconds) {
    var busy = this.stageBusy || (this.stageBusy = {});
    if (busy[key] && busy[key] > this.time) { c.done = true; return false; }
    busy[key] = this.time + seconds;
    return true;
  };
  World.prototype.peopleOnStage = function () {
    return this.entities.filter(function (o) { return o.alive && !o.hidden && isCreature(o.def) && !o.heldBy; });
  };
  // "The class votes.": every hand goes up, and the result is announced
  EFFECTS.vote = {
    begin: function (c) {
      var e = c.e, self = c.self;
      if (!self.onceOnStage(c, "vote", 3)) return;
      self.bubble(e, "All in favour?", 1.4);
      c.voters = self.peopleOnStage();
      c.voters.forEach(function (o) { if (!SIT_POSES[o.pose]) self.setPose(o, "wave"); o.handUpUntil = self.time + 1.8; });
    },
    update: function (c, el) {
      if (c.done) return true;
      if (el > 1.7 && !c.told) {
        c.told = true;
        c.self.bubble(c.e, "The class voted yes!", 1.6, "big"); c.self.sting("chime");
        c.voters.forEach(function (o) { if (o.alive) o.face = "happy"; });
      }
      return el > 3.0;
    }
  };
  // "The kids line up.": everyone in a row, shortest first
  EFFECTS.lineup = {
    begin: function (c) {
      var e = c.e, self = c.self;
      if (!self.onceOnStage(c, "lineup", 4.5)) return;
      var people = self.peopleOnStage().filter(function (o) { return !o.riding && !o.inside; });
      people.sort(function (a, b) { return self.height(a) - self.height(b); });
      var spacing = 0;
      people.forEach(function (o) { spacing = Math.max(spacing, self.halfWidth(o) * 2 + 10); });
      var width = (people.length - 1) * spacing;
      var start = Math.max(50, Math.min(W - 50 - width, e.x - width / 2));
      c.goals = people.map(function (o, i) { return { e: o, x: start + i * spacing }; });
      self.bubble(e, "Line up!", 1.2, "big");
      c.goals.forEach(function (goal) { if (SIT_POSES[goal.e.pose]) { goal.e.onTop = null; self.setPose(goal.e, "stand"); } });
    },
    update: function (c, el, dt) {
      if (c.done) return true;
      var self = c.self, left = 0;
      c.goals.forEach(function (goal) {
        var o = goal.e; if (!o.alive) return;
        var dx = goal.x - o.x;
        if (Math.abs(dx) > 3 && el < 3.5) {
          left++;
          if (o.pose !== "walk") self.setPose(o, "walk");
          o.facing = dx > 0 ? 1 : -1; o.x += sign(dx) * Math.min(Math.abs(dx), 120 * dt); o.phase += dt * 5;
        } else if (o.pose === "walk") { self.setPose(o, "stand"); o.facing = 1; }
      });
      if (!left && !c.neat) { c.neat = true; c.lined = el; c.self.bubble(c.e, "A neat line!", 1.2); c.goals.forEach(function (goal) { if (goal.e.alive) { goal.e.face = "happy"; goal.e.facing = 1; } }); }
      return c.neat && el - c.lined > 1.0;
    }
  };
  // "The boy raises his hand.": an arm up, "Ooh, me!"
  EFFECTS.raisehand = {
    begin: function (c) {
      var e = c.e, self = c.self;
      self.setPose(e, "wave"); e.handUpUntil = self.time + 1.6; e.face = "happy";
      self.bubble(e, "Ooh! Me! Me!", 1.4);
    },
    update: function (c, el) { return el > 1.6; }
  };
  // "The teacher rings the bell.": RING RING, and everyone walks to the classroom or school
  EFFECTS.ringbell = {
    begin: function (c) {
      var e = c.e, self = c.self;
      if (!self.onceOnStage(c, "ringbell", 3)) return;
      var bell = self.get(e.held) && self.get(e.held).kind === "bell" ? self.get(e.held) : self.nearest(e, function (o) { return o.kind === "bell"; });
      self.setPose(e, "wave");
      self.bubble(bell || e, "RING RING!", 1.6, "big"); self.sting("bell");
      var room = self.nearest(e, function (o) { return (o.kind === "classroom" || o.kind === "school") && !o.heldBy; });
      c.walkers = [];
      if (room) {
        self.peopleOnStage().forEach(function (o) {
          if (o.riding || o.inside || !self.needsApproach(o, room)) return;
          o.face = "happy";
          c.walkers.push(self.makeMove(o, { type: "move", id: o.id, gait: o === e ? "walk" : "walk", to: { target: room.id, prep: "to" }, speed: 1 }));
        });
      } else self.peopleOnStage().forEach(function (o) { if (o !== e) { o.face = "surprised"; o.lookUp = true; o.lookUntil = self.time + 1.2; } });
    },
    update: function (c, el, dt) {
      if (c.done) return true;
      if (el > 0.8 && c.e.pose === "wave") c.self.setPose(c.e, "stand");
      c.walkers = c.walkers.filter(function (walk) { return !walk.update(dt); });
      return !c.walkers.length && el > 1.6;
    }
  };
  // "The kids ride the bus.": onto the school bus (one appears if there is none),
  // off to the edge and back, "We're here!"
  EFFECTS.ridebus = {
    begin: function (c) {
      var e = c.e, self = c.self;
      var bus = self.nearest(e, function (o) { return o.def.bus && !o.heldBy; });
      if (!bus && L.nouns["school bus"]) {
        bus = self.spawn({ type: "spawn", id: "school bus_" + (self.order++), kind: "school bus", parts: {}, scale: 1 });
        if (bus) { bus.x = clampX(e.x + e.facing * 120); bus.appearT = self.time; self.puff(bus.x, G - 20); }
      }
      if (!bus) { c.done = true; return; }
      c.bus = bus;
      c.walk = self.needsApproach(e, bus) ? self.makeMove(e, { type: "move", id: e.id, gait: "walk", to: { target: bus.id, prep: "to" }, speed: c.cmd.speed }) : null;
    },
    update: function (c, el, dt) {
      if (c.done) return true;
      var e = c.e, bus = c.bus, self = c.self;
      if (c.walk) { if (!c.walk.update(dt)) return false; c.walk = null; }
      if (!c.aboard) {
        c.aboard = true; c.t1 = el;
        if (SIT_POSES[e.pose]) e.onTop = null;
        self.setPose(e, "sit"); e.inside = bus.id; e.x = bus.x; e.face = "happy";
        c.dir = bus.x > W / 2 ? -1 : 1; bus.facing = c.dir;
        self.bubble(bus, "VROOM!", 1.2, "big"); self.sting("boing");
      }
      var run = el - c.t1;
      if (run < 1.3) { bus.x = clampX(bus.x + c.dir * 160 * dt); bus.phase += dt * 10; return false; }
      if (run < 1.5) return false;
      if (run < 2.8) { if (!c.turned) { c.turned = true; bus.facing = -c.dir; } bus.x = clampX(bus.x - c.dir * 160 * dt); bus.phase += dt * 10; return false; }
      if (!c.off) {
        c.off = true; e.inside = null; self.setPose(e, "stand");
        e.x = clampX(bus.x - bus.facing * (self.halfWidth(bus) + self.halfWidth(e) + 6)); e.facing = -bus.facing;
        self.bubble(e, "We're here!", 1.2);
      }
      return run > 3.6;
    }
  };
  // "The boy passes a note to the girl.": a folded note sails over; a teacher sees
  EFFECTS.passnote = withPartner({
    nearest: true,
    approach: false,
    start: function (c) {
      var e = c.e, t = c.t, self = c.self;
      var note = self.get(e.held);
      if (!note || !note.def.note) {
        note = L.nouns.note ? self.spawn({ type: "spawn", id: "note_" + (self.order++), kind: "note", parts: {}, scale: 1 }) : null;
        if (note) { note.x = e.x; note.appearT = self.time; }
      }
      self.setPose(e, "point"); e.face = "silly";
      if (note) {
        if (note.heldBy) self.release(note);
        note.y = -self.height(e) * 0.6;
        self.running.push(self.arcTask(note, t.x, 0, 0.8, 40, function () { if (t.alive && note.alive) { self.attach(t, note); t.face = "surprised"; self.bubble(t, "...", 1.0, "small"); } }));
      } else self.bubble(e, "psst", 1.0, "small");
      c.watcher = self.nearest(e, function (o) { return o.alive && !o.hidden && (o.def.sub || o.kind === "teacher" || o.kind === "principal") && o !== e && o !== t; });
    },
    tick: function (c, run) {
      var self = c.self;
      if (run > 0.6 && c.e.pose === "point") self.setPose(c.e, "stand");
      if (run > 1.4 && !c.read) { c.read = true; if (c.t.alive) { c.t.face = "happy"; self.bubble(c.t, "Hee hee.", 1.0); } }
      if (run > 1.9 && !c.seen && c.watcher && c.watcher.alive) {
        c.seen = true; c.watcher.face = "grumpy"; c.watcher.facing = c.e.x >= c.watcher.x ? 1 : -1;
        self.bubble(c.watcher, c.watcher.def.onlySays || "I saw that.", 1.4);
      }
    },
    len: 2.6,
    end: function (c) { c.e.face = "neutral"; }
  });
  // "The girl does her homework.": sits down, thinks, "Done!"
  EFFECTS.homework = {
    begin: function (c) {
      var e = c.e, self = c.self;
      if (SIT_POSES[e.pose]) e.onTop = null;
      self.setPose(e, "sit"); e.face = "neutral";
      self.bubble(e, "Hmm...", 1.0);
    },
    update: function (c, el) {
      var e = c.e, self = c.self;
      if (el > 1.0 && !c.sum) { c.sum = true; self.bubble(e, "2 + 2 is 4!", 1.2); e.face = "happy"; }
      if (el > 2.2 && !c.done2) { c.done2 = true; e.onTop = null; self.setPose(e, "stand"); e.face = "proud"; self.bubble(e, "Done!", 1.0); self.sting("chime"); }
      return el > 3.0;
    }
  };
  // "The boy gets a gold star.": a star over the head with a DING
  EFFECTS.goldstar = {
    begin: function (c) {
      var e = c.e, self = c.self;
      e.starUntil = self.time + 3.5; e.face = "proud"; e.bounceUntil = self.time + 0.5;
      self.sting("ding"); self.bubble(e, "DING!", 1.0, "big");
      self.spray("spark", e.x, headTop(self, e), 6, 30, 30);
    },
    update: function (c, el) { return el > 1.6; }
  };
  // "The team plays fair.": "Fair and square!" and smiles all round
  EFFECTS.playfair = {
    begin: function (c) {
      var e = c.e, self = c.self;
      self.setPose(e, "point"); e.face = "happy";
      self.bubble(e, "Fair and square!", 1.4);
      self.peopleOnStage().forEach(function (o) { if (o !== e) o.face = "happy"; });
    },
    update: function (c, el) { if (el > 1.4) { c.self.setPose(c.e, "stand"); return true; } return false; }
  };
  // "The boy cheats.": a peek, a BOO from the others, and "Sorry." after two seconds
  EFFECTS.cheat = {
    begin: function (c) {
      var e = c.e, self = c.self;
      self.setPose(e, "shy"); e.face = "silly";
      self.bubble(e, "Hee hee, I peeked.", 1.2);
      c.others = self.peopleOnStage().filter(function (o) { return o !== e; });
      c.others.forEach(function (o) { o.face = "grumpy"; o.facing = e.x >= o.x ? 1 : -1; });
    },
    update: function (c, el) {
      var e = c.e, self = c.self;
      if (el > 0.8 && !c.boo) { c.boo = true; var crowd = c.others.filter(function (o) { return o.alive; })[0]; if (crowd) self.bubble(crowd, "BOO!", 1.2, "big"); self.sting("raspberry"); }
      if (el > 2.0 && !c.sorry) { c.sorry = true; self.setPose(e, "bow"); e.face = "sad"; self.bubble(e, "Sorry. I'll play fair.", 1.6); }
      if (el > 2.6 && !c.fine) { c.fine = true; c.others.forEach(function (o) { if (o.alive && o.face === "grumpy") o.face = "neutral"; }); }
      if (el > 3.4) { self.setPose(e, "stand"); e.face = "neutral"; return true; }
      return false;
    }
  };
  // a word said out loud (clap, yay, hooray, boo, shh): the verb's own word in
  // a bubble, with its pose; hooray gets confetti
  EFFECTS.word = {
    begin: function (c) {
      var e = c.e, self = c.self;
      var def = L.verbs[c.cmd.verb] || {};
      var sound = def.sound || "YAY";
      var t = c.target && c.target !== e ? c.target : null;
      if (t) { e.facing = t.x >= e.x ? 1 : -1; if (sound === "SHH") { t.face = "surprised"; } if (sound === "BOO") t.face = "grumpy"; }
      self.setPose(e, def.pose === "jump" ? "jump" : def.pose || "talk");
      if (def.pose === "jump") { e.bounceUntil = self.time + 0.5; self.running.push(self.arcTask(e, e.x, 0, 0.5, 26, null)); }
      e.face = sound === "BOO" ? "grumpy" : sound === "SHH" ? "neutral" : "happy";
      self.bubble(e, sound + "!", 1.3, def.small ? "small" : "big");
      if (sound === "HOORAY") self.confetti(e.x, headTop(self, e));
      if (sound === "CLAP CLAP") self.sting("pop");
      if (sound === "BOO") self.sting("raspberry");
    },
    update: function (c, el) { if (el > 1.2) { c.self.setPose(c.e, "stand"); if (c.e.face === "grumpy") c.e.face = "neutral"; return true; } return false; }
  };
  // the humour: the twins finish each other's sentences, the substitute
  // teacher gets every name wrong (the dog is "Dave"), a bully who is hugged
  // turns kind, the class pet is found, mystery meat is not for eating, a
  // card given is a card received, teasing brings the sad cloud
  var WRONG_NAMES = ["Dave", "Bartholomew", "Susan", "Kevin", "Mildred", "Gerald"];
  function wrongName(t) {
    if (t.kind === "dog" || /dragon$/.test(t.kind)) return "Dave";
    return WRONG_NAMES[(t.kind.length + (t.name || "").length) % WRONG_NAMES.length];
  }
  World.prototype.otherTwin = function (e) {
    return this.nearest(e, function (o) { return o.def.twin && isCreature(o.def) && !o.hidden; });
  };
  function wrapTalk(name) {
    var inner = EFFECTS[name];
    EFFECTS[name] = {
      begin: function (c) {
        var e = c.e, self = c.self;
        var t = c.target && c.target !== e ? c.target : null;
        if (e.def.sub && t && isCreature(t.def) && !/\b(dave|mr|mrs|miss|ms)\b/i.test(c.cmd.text || "")) {
          var greeting = (c.cmd.text || "Good morning").replace(/[.!?]+$/, "");
          c.cmd.text = greeting.charAt(0).toUpperCase() + greeting.slice(1) + ", " + wrongName(t) + ".";
          t.face = "surprised";
          self.running.push(self.timedTask(t, function (el) { if (el < 1.4) return false; if (t.alive) self.bubble(t, "I'm not " + wrongName(t) + "!", 1.2); return true; }));
        }
        var said = (c.cmd.text || "").toLowerCase().replace(/[^a-z ]/g, "").trim();
        var cheer = L.verbs[said] ? said : L.irregularVerbs[said];
        if (cheer && L.verbs[cheer] && L.verbs[cheer].effect === "word" && !e.def.onlySays) { c.cmd.verb = cheer; c.cheer = true; EFFECTS.word.begin(c); return; }
        if (e.def.twin && !e.def.onlySays) {
          var partner = self.otherTwin(e);
          var text = c.cmd.text || (name === "say" ? "Hello!" : null);
          if (partner && text && text.indexOf(" ") > 0) {
            var words = text.split(" "), half = Math.ceil(words.length / 2);
            c.cmd.text = words.slice(0, half).join(" ") + "...";
            var rest = words.slice(half).join(" ");
            self.running.push(self.timedTask(partner, function (el) { if (el < 0.9) return false; if (partner.alive) { self.setPose(partner, "talk"); self.bubble(partner, "..." + rest, 1.4); partner.talkUntil = self.time + 1.0; } return true; }));
          }
        }
        inner.begin(c);
      },
      update: function (c, el, dt) { return c.cheer ? EFFECTS.word.update(c, el, dt) : inner.update(c, el, dt); }
    };
  }
  wrapTalk("say"); wrapTalk("talk"); wrapTalk("shout");
  (function () {
    var hug = EFFECTS.hug;
    EFFECTS.hug = {
      begin: function (c) {
        var t = c.target, self = c.self;
        hug.begin(c);
        if (c.done || !t || t === c.e) return;
        if (t.sadCloud) { t.sadCloud = false; }
        if (t.def.bully && !t.kindNow) {
          t.kindNow = true;
          self.running.push(self.timedTask(t, function (el) { if (el < 1.3) return false; if (t.alive) { t.face = "happy"; self.bubble(t, "Sorry. Friends?", 1.4); } return true; }));
        }
      },
      update: hug.update
    };
    var tease = EFFECTS.tease;
    EFFECTS.tease = {
      begin: function (c) {
        tease.begin(c);
        if (!c.done && c.target && c.target !== c.e) c.self.upset(c.target, c.e);
      },
      update: tease.update
    };
    var find = EFFECTS.find;
    EFFECTS.find = {
      begin: function (c) {
        find.begin(c);
        var t = c.target;
        if (t && t !== c.e && t.def.hardToFind && t.state.invisible) {
          var self = c.self;
          self.running.push(self.timedTask(t, function (el) { if (el < 1.0) return false; if (t.alive) { t.state.invisible = false; self.puff(t.x, G - 10); self.bubble(c.e, "Found it!", 1.2, "big"); self.bubble(t, "...", 1.0, "small"); c.e.face = "proud"; } return true; }));
        }
      },
      update: find.update
    };
    var eat = EFFECTS.eat;
    EFFECTS.eat = {
      begin: function (c) {
        var t = c.target, e = c.e, self = c.self;
        if (t && t !== e && t.def.mystery && !(LIKES_MYSTERY[e.kind] && self.surprises())) {
          e.face = "silly"; self.setPose(e, "shake");
          self.bubble(e, "Ew. No thanks.", 1.6);
          if (t.heldBy === e.id) self.release(t);
          c.ew = true; return;
        }
        eat.begin(c);
      },
      update: function (c, el, dt) {
        if (c.ew) { if (el > 1.4) { c.self.setPose(c.e, "stand"); c.e.face = "neutral"; return true; } return false; }
        return eat.update(c, el, dt);
      }
    };
    var give = EFFECTS.give;
    EFFECTS.give = {
      begin: give.begin,
      update: function (c, el, dt) {
        var done = give.update(c, el, dt);
        if (done && c.thing && c.thing.alive && c.thing.def.card && c.to && c.to.alive && c.thing.heldBy === c.to.id) {
          c.self.bubble(c.to, "Thanks! A card!", 1.4); c.self.hearts(c.to.x, headTop(c.self, c.to), 3);
        }
        return done;
      }
    };
  })();

  World.prototype.makeAct = function (e, cmd) {
    var self = this;
    var target = cmd.target ? this.get(cmd.target) : null;
    var other = cmd.other ? this.get(cmd.other) : null;
    var verb = cmd.verb;
    var def = L.verbs[verb] || {};
    var effectName = def.effect || verb;
    if (verb === "turn into") effectName = "turn into";
    var effect = EFFECTS[effectName] || (def.pose ? stayPose(def.pose, 0.6) : def.face ? facePose("stand", def.face, 0.8, true) : simplePose("dance", 1.0));
    var c = { e: e, target: target, other: other, cmd: cmd, self: this, with: cmd.with || null, done: false };
    var approach = null;
    var goesThere = target && target !== e && (def.needsObject || cmd.prep || def.social || def.recipient || verb === "sit" || verb === "jump" || verb === "hide");
    if (goesThere && !NO_APPROACH[effectName] && this.needsApproach(e, target) && !(target.heldBy === e.id) && !e.riding) {
      var p = cmd.prep;
      if (p === "on" || p === "onto" || p === "over" || p === "into" || p === "in" || p === "across" || p === "through") p = "to";
      var to = { target: target.id, prep: p || "to" };
      if (p === "between" && other) to.other = other.id; // D80: midway between the two
      approach = this.makeMove(e, { gait: cmd.speed > 1.5 ? "run" : "walk", to: to, speed: cmd.speed });
    }
    var phase = approach ? "approach" : "act";
    var t0 = null;
    var speedMul = cmd.speed || 1;
    // A creature about to be hurt may stop it first: hand up, "Do not do
    // that!", and the attacker halts short. Decided now, played out below.
    var hurts = HURT_VERBS[verb] && target && target !== e && isCreature(target.def) && !this.settings().cartoonGulp;
    var stopsIt = hurts && self.random() < 0.5;
    var stopped = false;
    function stopIt() {
      stopped = true;
      effect = EFFECTS.stopped;
      self.setPose(e, "stand");
      e.face = "sad";
      target.facing = e.x >= target.x ? 1 : -1;
      if (SIT_POSES[target.pose]) target.onTop = null;
      self.setPose(target, "stop");
      self.bubble(target, pick(STOP_LINES, self.random), 2.0);
      target.stopUntil = self.time + 1.6;
      phase = "act";
      t0 = self.time;
    }
    function begin() {
      t0 = self.time;
      if (stopsIt && !stopped && target.alive) { stopIt(); return; }
      if (target && target.alive && target !== e && Math.abs(target.x - e.x) > 2 && !target.heldBy) e.facing = target.x >= e.x ? 1 : -1;
      if (e.pose === "sleep" && verb !== "sleep" && verb !== "dream") self.setPose(e, "stand");
      if (e.hanging && verb !== "sleep" && effectName !== "wake") self.unhang(e, null);
      if (e.coffinId && verb !== "sleep" && verb !== "dream" && effectName !== "wake") self.leaveCoffin(e, null);
      if (cmd.bow) { self.setPose(e, "bow"); e.bowUntil = self.time + 0.7; }
      effect.begin(c);
      if (WAKE_LINES[verb]) self.wakeThing(e, verb);
    }
    if (phase === "act") begin();
    var task = {
      e: e, isThis: true,
      update: function (dt) {
        if (phase === "approach") {
          if (stopsIt && target.alive && Math.abs(target.x - e.x) <= self.halfWidth(target) + self.halfWidth(e) + 70) { stopIt(); return false; }
          if (approach.update(dt)) { phase = "act"; begin(); }
          return false;
        }
        if (c.done) { return true; }
        var el = (self.time - t0) * speedMul;
        if (e.bowUntil && self.time < e.bowUntil) return false;
        return effect.update(c, el, dt);
      }
    };
    return task;
  };
  var NO_APPROACH = { call: 1, point: 1, "look at": 1, look: 1, wave: 1, throw: 1, zot: 1, chase: 1, follow: 1, race: 1, scare: 0, show: 1, say: 1, shout: 1, whisper: 1, sing: 1, talk: 1, lead: 1, copy: 1, ride: 0, enter: 1, carry: 0,
                      ask: 1, tell: 1, answer: 1, mumble: 1, cheer: 1, think: 1, wonder: 1,
                      teleport: 1, respawn: 1, levelup: 1, glitchout: 1, lag: 1, place: 1,
                      cheerfor: 1, include: 1, leaveout: 1, leftout: 1, passnote: 1, word: 1, vote: 1, lineup: 1, raisehand: 1,
                      ringbell: 1, keepsecret: 1, keeppromise: 1, breakpromise: 1, goldstar: 1, homework: 1, playfair: 1, cheat: 1 };

  // ---------- very strange combinations (Surprises, D53) ----------
  // Dave (2026-12-30): "and for very strange combinations, see what you can
  // come up with for what happens." A thing that acts like a creature wakes
  // up and says so, and answers when it is talked to; a meal far too big
  // comes back up with a BURP (the sun from inside makes it night); a hard
  // thing cannot be drunk; a tiny lifter strains and lifts anyway; sitting on
  // something tiny squashes nobody; eating yourself only hurts; a creature
  // with no wings floats like a balloon; a swim on dry land is a puzzle; an
  // animal or a baby at the wheel zigzags; a planted creature pops back out.
  var WAKE_LINES = { jump: "Whee!", dance: "Boogie!", sing: "La la!", cry: "Boo hoo.", laugh: "Hee hee!", sleep: "Zzz...",
    talk: "Um... hello?", say: "Um... hello?", shout: "HEY!", whisper: "psst", wave: "Hi there!", eat: "Yum?", drink: "Glug?",
    dig: "Scrape scrape.", kick: "Hup!", hug: "Aww.", smile: "Hee.", yawn: "Yaaawn.", wiggle: "Wiggle wiggle!", sneeze: "Achoo!",
    read: "Hmm, words.", play: "Yay!", bow: "Ta-da!", nod: "Yes yes.", wink: "Wink!" };
  var WAKE_GAITS = { walk: "Here I go!", run: "Zoom!", hop: "Boing!", skip: "Tra la!", march: "Left, right!", tiptoe: "Shh.",
    sneak: "Sneaky sneaky.", crawl: "Wriggle.", climb: "Up I go!", swim: "Splish!", dive: "Splash!", dance: "Boogie!", spin: "Wheee!" };
  var THING_REPLIES = ["...hello?", "Did you just talk to me?", "I am a {kind}. I do not talk much.", "Oh! Hi!", "Nobody ever talks to me.", "Hello yourself!"];

  // A thing (not a creature) that does something only creatures do comes to
  // life: a face, a sparkle and a first small word.
  World.prototype.wakeThing = function (e, verb) {
    if (!this.surprises() || isCreature(e.def) || e.family === "sky" || e.def.water) return;
    if (e.state.awake) return;
    e.state.awake = true; e.animate = true;
    if (e.face === "neutral") e.face = "happy";
    this.bubble(e, WAKE_LINES[verb] || WAKE_GAITS[verb] || "Oh! I can move!", 1.4, "small");
    this.spray("spark", e.x, G - this.height(e) * 0.6, 6, 20, 20);
  };

  // Talked to, a thing answers once the speaker has finished.
  World.prototype.thingReply = function (speaker, thing, after) {
    var self = this;
    if (!this.surprises() || isCreature(thing.def) || thing.def.water) return;
    this.running.push(this.timedTask(thing, function (el) {
      if (el < after) return false;
      if (!thing.alive) return true;
      thing.state.awake = true; thing.animate = true;
      if (thing.face === "neutral") thing.face = "happy";
      if (thing.family !== "sky") thing.facing = speaker.x >= thing.x ? 1 : -1;
      self.bubble(thing, pick(THING_REPLIES, self.random).replace("{kind}", thing.kind), 1.8, "small");
      self.spray("spark", thing.x, self.baseline(thing) - self.height(thing) * 0.6, 6, 20, 20);
      return true;
    }));
  };

  // A meal is far too big when the thing is much wider than the eater, or a
  // building, a tree, a vehicle or something in the sky.
  World.prototype.bigMeal = function (e, t) {
    if (t.family === "building" || t.family === "scenery" || t.family === "sky" || t.family === "vehicle") return true;
    return this.halfWidth(t) > this.halfWidth(e) * 1.3;
  };

  // Swallowed whole: the eater swells to the size of the meal, wobbles, and
  // BURPs it back out beside itself. The sun swallowed makes the stage dark
  // until it comes back.
  World.prototype.burpTask = function (e, t, home) {
    var self = this, from = e.scale, wasSky = this.sky, burped = false;
    var oldX = home ? home.x : t.x, oldY = home ? home.y : t.y;
    var big = Math.min(2.6, Math.max(from * 1.6, this.halfWidth(t) / Math.max(1, this.halfWidth(e)) * from));
    this.growTo(e, big, true); e.face = "silly";
    if (t.kind === "sun") this.setSky("night");
    return this.timedTask(e, function (el) {
      if (!e.alive) { if (t.kind === "sun") self.setSky(wasSky); return true; }
      if (el < 1.6) { e.sway = Math.sin(el * 12) * 4; return false; }
      if (!burped) {
        burped = true; e.sway = 0;
        self.bubble(e, "BURP!", 1.2, "big"); self.sting("burp");
        self.spray("puff", e.x + e.facing * self.halfWidth(e), G - self.height(e) * 0.8, 10, 40, 30);
        // the thing comes back, a little surprised
        t.alive = true; t.gone = null; t.eatK = 0; t.eatY = undefined; t.heldBy = null; t.onTop = null; t.inFlight = false;
        t.lastTouched = self.order++; t.face = t.animate ? "surprised" : t.face;
        if (t.family === "sky") { t.x = oldX; t.y = oldY; }
        else {
          t.x = clampX(e.x + e.facing * (self.halfWidth(e) + self.halfWidth(t) + 10)); t.y = 0;
          self.running.push(self.arcTask(t, t.x, 0, 0.5, 30, null));
        }
        if (t.kind === "sun") self.setSky(wasSky);
        self.growTo(e, from, true);
        return false;
      }
      if (el > 2.6) { e.face = "happy"; self.bubble(e, "Excuse me.", 1.4, "small"); return true; }
      return false;
    });
  };

  // No wings, but trying to fly: up like a balloon, a drift, a gentle landing.
  World.prototype.balloonFloatTask = function (e, cmd) {
    var self = this;
    var dirX = cmd.to && cmd.to.dir === "left" ? -1 : cmd.to && cmd.to.dir === "right" ? 1 : e.facing;
    var target = cmd.to && cmd.to.target ? this.get(cmd.to.target) : null;
    if (target && target !== e) dirX = target.x >= e.x ? 1 : -1;
    e.inFlight = true; e.facing = dirX; e.face = "surprised";
    this.setPose(e, "jump"); this.bubble(e, "Wheee!", 1.4);
    return this.timedTask(e, function (el, dt) {
      if (!e.alive) return true;
      if (el < 1.2) e.y = -110 * (el / 1.2);
      else if (el < 3.2) { e.y = -110 + Math.sin(el * 3) * 5; e.sway = Math.sin(el * 2) * 6; e.x = clampX(e.x + dirX * 25 * dt); }
      else if (el < 4.4) { e.sway = 0; e.y = -110 * (1 - (el - 3.2) / 1.2); }
      else {
        e.y = 0; e.inFlight = false; e.sway = 0; self.setPose(e, "stand"); e.face = "happy";
        self.bubble(e, "Phew.", 1.2, "small"); self.puff(e.x, G - 10);
        return true;
      }
      return false;
    });
  };

  // Swimming with no water anywhere near: a flail on the ground, then a look around.
  World.prototype.drySwimTask = function (e) {
    var self = this, asked = false;
    this.setPose(e, "swim");
    return this.timedTask(e, function (el) {
      if (!e.alive) return true;
      if (el > 0.5 && !asked) { asked = true; self.bubble(e, "Splash?", 1.0); e.face = "surprised"; }
      if (el < 1.3) { e.sway = Math.sin(el * 20) * 4; return false; }
      e.sway = 0; self.setPose(e, "stand"); e.face = "silly";
      self.bubble(e, "Where is the water?", 1.6, "small");
      return true;
    });
  };

  // Swimming with no water on the stage at all (D63, Dave: "the swimmers with
  // no water say, I wish there was a pond to swim in."): a look each way,
  // then the wish. Always on. Naming the water in the next sentence adds it.
  World.prototype.wishForWaterTask = function (e) { return this.wishTask(e, "I wish there was a pond to swim in.", "pond"); };
  // the same look each way and wish, in other words (D65: a castaway with
  // no raft says "I wish there was a raft to escape on.")
  // With Surprises on and a genie on the stage, a wish for a thing (kind)
  // is granted: "Your wish is granted! POOF!" and the thing appears (D69).
  World.prototype.wishTask = function (e, text, kind) {
    var self = this, facing = e.facing, wished = false, granted = false;
    this.setPose(e, "stand");
    return this.timedTask(e, function (el) {
      if (!e.alive) return true;
      if (el < 0.5) e.facing = -facing;
      else if (el < 1.0) e.facing = facing;
      else if (!wished) { wished = true; e.face = "sad"; self.bubble(e, text, 2.6); }
      if (wished && !granted && el > 2.0 && kind && L.nouns[kind] && self.surprises()) {
        granted = true;
        var genie = self.nearest(e, function (o) { return o.kind === "genie" && !o.hidden; });
        if (genie) {
          genie.facing = e.x >= genie.x ? 1 : -1; self.setPose(genie, "wave"); genie.face = "happy"; genie.handUpUntil = self.time + 1.4;
          self.bubble(genie, "Your wish is granted! POOF!", 2.0, "big"); self.sting("poof");
          var gift = self.spawn({ type: "spawn", id: kind + "_" + (self.order++), kind: kind, parts: {}, scale: 1 });
          if (gift) { gift.x = clampX(e.x + e.facing * (self.halfWidth(e) + self.halfWidth(gift) + 30)); gift.appearT = self.time; self.puff(gift.x, G - self.height(gift) / 2); self.spray("spark", gift.x, G - self.height(gift), 8, self.halfWidth(gift), 40); }
          e.face = "happy"; self.bubble(e, "Thank you!", 1.4);
        }
      }
      if (el < 3.0) return false;
      if (e.face === "sad") e.face = "neutral";
      return true;
    });
  };

  // ---------- Adventure and survival (word pack 3, D65) ----------
  // Quicksand sinks whoever stands still in it until someone pulls them out,
  // a compass needle swings toward the nearest treasure, and every thing
  // knows whether it is night (the campfire's glow, the lighthouse beam).
  World.prototype.wildRules = function (dt) {
    var self = this;
    var night = this.sky === "night";
    var sands = [], treasures = [];
    this.entities.forEach(function (o) {
      if (!o.alive) return;
      o.night = night;
      if (o.def.quicksand) sands.push(o);
      if (o.def.treasure || o.kind === "treasure") treasures.push(o);
    });
    this.entities.forEach(function (e) {
      if (!e.alive) return;
      if (e.def.compass) {
        var near = null, best = Infinity;
        treasures.forEach(function (t) { var d = Math.abs(t.x - e.x); if (d < best) { best = d; near = t; } });
        e.needle = near ? (near.x >= e.x ? 1 : -1) : 0;
        // a portal nearby sends the needle spinning (D69)
        e.needleSpin = self.surprises() && self.entities.some(function (o) { return o.alive && o.kind === "portal" && Math.abs(o.x - e.x) < 150; });
      }
      if (!sands.length && !e.inQuicksand) return;
      if (!isCreature(e.def) || e.heldBy || e.inFlight || e.onTop || e.inside || e.hidden || (e.y || 0) < -2) return;
      var inSand = sands.some(function (q) { return Math.abs(q.x - e.x) < self.halfWidth(q) * 0.8; });
      var still = !MOVE_POSES[e.pose] && e.pose !== "jump";
      if (inSand && still && e.def.golem && self.surprises()) {
        // a golem sinks halfway, says "Hm.", and steps out unbothered (D69)
        if (!e.inQuicksand) { e.inQuicksand = true; e.sandT = 0; }
        e.sandT += dt;
        if (e.sandT < 2.5) e.sunk = Math.min(0.4, (e.sunk || 0) + dt * 0.2);
        else if (!e.sandSaid) { e.sandSaid = true; self.bubble(e, "Hm.", 1.2); }
        else if (e.sandT > 3.5) { var q0 = sands[0], side = e.x >= q0.x ? 1 : -1; e.x = clampX(q0.x + side * (self.halfWidth(q0) + self.halfWidth(e))); e.sunk = 0; e.inQuicksand = false; e.sandSaid = false; self.puff(e.x, G - 10); }
      } else if (inSand && still) {
        if (!e.inQuicksand) { e.inQuicksand = true; e.face = "scared"; self.bubble(e, "Help! Quicksand!", 1.8); }
        e.sunk = Math.min(0.85, (e.sunk || 0) + dt * 0.12);
      } else if (e.inQuicksand) {
        // walking out, or pulled out: up again
        e.sunk = Math.max(0, (e.sunk || 0) - dt * 0.6);
        if (e.sunk <= 0) { e.sunk = 0; e.inQuicksand = false; if (e.face === "scared") e.face = "neutral"; }
      }
    });
  };
  // pulled, helped or lifted out of the quicksand or dug up: no longer sunk
  World.prototype.unsink = function (t) {
    if (!t || !t.sunk) return;
    t.sunk = 0; t.inQuicksand = false;
    if (t.face === "scared") t.face = "happy";
    this.puff(t.x, G - 10);
  };
  // rain or a bucket of water puts a campfire out
  World.prototype.douse = function (t) {
    if (!t || !t.def.fire || t.state.out) return;
    t.state.out = true; t.state.lit = false;
    this.spray("steam", t.x, G - this.height(t), 6, 20, 30);
  };

  // A creature planted in the ground does not stay there.
  World.prototype.popOutTask = function (t) {
    var self = this;
    return this.timedTask(t, function (el) {
      if (el < 2.0) return false;
      if (!t.alive) return true;
      t.state.planted = false; t.face = "silly";
      self.spray("dirt", t.x, G - 4, 8, 30, 50); self.bubble(t, "Pfft.", 1.2);
      self.running.push(self.arcTask(t, t.x, 0, 0.4, 30, null));
      return true;
    });
  };

  // ---------- idle habits (Surprises, D53) ----------
  // Dave (2026-12-30): "the dog chases its tail. when the dog is sleeping,
  // have it dream and scratch itself." and "when sleeping have the cat open
  // one eye and have it follow anyone who moves past it." When the stage has
  // nothing to play, creatures left alone get up to things of their own.
  // A habit is a task flagged habit: true: it never counts as busy, and the
  // next command drops it at once. Only with the Surprises switch on.
  var CATS = { cat: 1, kitten: 1 };
  var DOGS = { dog: 1, puppy: 1 };
  var HORSEY = { horse: 1, pony: 1, cow: 1, zebra: 1, donkey: 1, camel: 1, llama: 1, alpaca: 1, deer: 1, goat: 1, sheep: 1 };
  var FROGS = { frog: 1, toad: 1 };
  var DREAMS = {
    dog: ["a bone", "a ball", "a squirrel", "a walk"], cat: ["a fish", "a mouse", "a sunny spot", "a ball of wool"],
    horse: ["a carrot", "a green field", "a race"], frog: ["a fat fly", "a lily pad"], bird: ["the sky", "a fat worm"],
    dragon: ["a knight", "a pile of gold", "a hot bath"], monster: ["a friend", "cookies"],
    prince: ["a castle", "a dragon to tame"], princess: ["a castle", "a dragon to ride"],
    person: ["cake", "flying", "a puppy", "a holiday"], animal: ["dinner", "a nap in the sun"]
  };
  function baseKind(e) { return (e.def && e.def.look && e.def.look.base) || e.kind; }
  function isKind(e, set) { return !!(set[e.kind] || set[baseKind(e)]); }
  function standing(e) { return e.pose === "stand" && !(e.y < -1); }
  function hasTail(e) { return e.family === "quadruped" && !isKind(e, FROGS) && !(e.def && e.def.look && e.def.look.tail === "none"); }
  function dreamOf(e, self) {
    var hugger = e.lastHuggedBy ? self.get(e.lastHuggedBy) : null;
    if (hugger && self.random() < 0.6) return hugger.kind;
    var list = DREAMS[e.kind] || DREAMS[baseKind(e)] || (e.def && e.def.person ? DREAMS.person : DREAMS.animal);
    return pick(list, self.random);
  }
  // step(el, dt) runs each frame and may return true to end early; end(cut)
  // tidies up, cut being true when a command interrupted the habit
  function habitTask(e, seconds, step, end) {
    var el = 0;
    function finish(cut) { e.habitBusy = false; if (end) end(cut); }
    return {
      habit: true, e: e,
      update: function (dt) {
        el += dt;
        if (!e.alive) { finish(true); return true; }
        if (step(el, dt) === true || el > seconds) { finish(false); return true; }
        return false;
      },
      cancel: function () { finish(true); }
    };
  }
  var HABITS = [
    // the dog spots its tail, whirls after it, catches up with itself dizzy
    { name: "tailChase",
      fits: function (e) { return hasTail(e) && standing(e) && !isKind(e, HORSEY); },
      start: function (e, self) {
        var x0 = e.x, facing0 = e.facing, lastFlip = 0;
        self.setPose(e, "tailChase");
        return habitTask(e, 3.4, function (el, dt) {
          if (el < 2.4) {
            e.phase += dt * 14;
            e.x = x0 + Math.sin(el * 9) * 6;
            if (el - lastFlip > 0.35) { lastFlip = el; e.facing = -e.facing; }
          } else if (e.pose === "tailChase") {
            self.setPose(e, "stand"); e.x = x0; e.facing = facing0; e.face = "silly";
            self.spray("spark", e.x, self.baseline(e) - self.height(e) - 6, 5, 24, 20);
          }
        }, function (cut) {
          if (e.pose === "tailChase") self.setPose(e, "stand");
          e.x = x0; e.facing = facing0;
          if (!cut) e.face = "happy";
        });
      } },
    // the cat licks a paw and wipes its face with it
    { name: "wash",
      fits: function (e) { return isKind(e, CATS) && standing(e); },
      start: function (e, self) {
        self.setPose(e, "wash");
        return habitTask(e, 2.6, function () {}, function () { if (e.pose === "wash") self.setPose(e, "stand"); });
      } },
    // a fly bothers the horse: the tail swishes, a stamp sends it off
    { name: "flick",
      fits: function (e) { return isKind(e, HORSEY) && standing(e); },
      start: function (e, self) {
        var back = -e.facing, stamped = false;
        var fly = self.fly(e.x + back * self.halfWidth(e) * 0.8, self.baseline(e) - self.height(e) * 0.6, 3.0);
        return habitTask(e, 2.8, function (el) {
          if (el > 1.0 && el < 1.9) e.flickUntil = self.time + 0.2;
          if (el > 1.9 && !stamped) {
            stamped = true; e.stampUntil = self.time + 0.5;
            self.puff(e.x + e.facing * self.halfWidth(e) * 0.6, self.baseline(e));
            fly.cvx = back * 140; fly.life = Math.min(fly.life, fly.age + 0.8);
          }
        }, function (cut) { if (cut) fly.life = 0; });
      } },
    // a fly drifts past the frog; the tongue shoots out, gulp
    { name: "frogFly",
      fits: function (e) { return isKind(e, FROGS) && standing(e); },
      start: function (e, self) {
        var mouthY = self.baseline(e) - self.height(e) * 0.7, caught = false;
        var fly = self.fly(e.x + e.facing * 130, mouthY - 10, 4.0);
        fly.cvx = -e.facing * 55; fly.rx = 8; fly.ry = 6;
        return habitTask(e, 2.4, function (el) {
          if (!caught && el > 1.3) {
            caught = true; e.tongueUntil = self.time + 0.35; e.tongueTo = { x: fly.x, y: fly.y };
            fly.life = fly.age + 0.18;
          }
          if (caught && el > 1.6 && e.face !== "happy") { e.face = "happy"; self.sting("gulp"); }
        }, function (cut) { if (cut) fly.life = 0; });
      } },
    // the bird tidies its feathers and one drifts down
    { name: "preen",
      fits: function (e) { return e.family === "bird" && standing(e); },
      start: function (e, self) {
        var dropped = false;
        self.setPose(e, "preen");
        return habitTask(e, 2.2, function (el) {
          if (!dropped && el > 1.2) {
            dropped = true;
            self.particles.push({ kind: "feather", x: e.x - e.facing * 6, y: self.baseline(e) - self.height(e) * 0.5, vx: 0, vy: 22, life: 2.0, age: 0 });
          }
        }, function () { if (e.pose === "preen") self.setPose(e, "stand"); });
      } },
    // the monster peeks about when the stage goes quiet: is anyone looking?
    { name: "monsterPeek",
      fits: function (e) { return !!(e.def && e.def.monster) && e.family === "biped" && standing(e); },
      start: function (e, self) {
        var facing0 = e.facing, turns = 0;
        self.setPose(e, "look"); e.face = "shy";
        return habitTask(e, 2.6, function (el) {
          var want = Math.floor(el / 0.7);
          if (want > turns && want < 3) { turns = want; e.facing = -e.facing; }
          if (el > 2.1 && e.pose === "look") { self.setPose(e, "stand"); e.facing = facing0; self.bubble(e, "Boo?", 0.9, "small"); }
        }, function () { if (e.pose === "look") self.setPose(e, "stand"); e.facing = facing0; });
      } },
    // a sleeper dreams in a thought bubble; a sleeping four-legs kicks and scratches
    { name: "dream",
      fits: function (e) { return e.pose === "sleep"; },
      start: function (e, self) {
        var kicked = false;
        self.bubble(e, "zzz ... " + dreamOf(e, self) + " ...", 2.8, "thought");
        return habitTask(e, 3.0, function (el) {
          if (!kicked && el > 0.9 && e.family === "quadruped") { kicked = true; e.scratchUntil = self.time + 1.3; }
        });
      } },
    // the sleeping dragon snores smoke rings
    { name: "snore",
      fits: function (e) { return e.pose === "sleep" && isKind(e, { dragon: 1 }); },
      start: function (e, self) {
        var snores = 0;
        return habitTask(e, 4.0, function (el) {
          var want = Math.min(3, Math.floor(el / 1.3) + 1);
          if (want > snores) {
            snores = want; self.sting("snore");
            self.particles.push({ kind: "ring", x: e.x + e.facing * self.halfWidth(e) * 0.95, y: self.baseline(e) - self.height(e) * 0.35,
                                  vx: e.facing * 12, vy: -24, life: 1.8, age: 0 });
          }
        });
      } }
  ];

  World.prototype.fly = function (x, y, seconds) {
    var fly = { kind: "fly", x: x, y: y, cx: x, cy: y, rx: 16, ry: 9, vx: 0, vy: 0, cvx: 0, life: seconds, age: 0 };
    this.particles.push(fly);
    return fly;
  };

  // a command starts: whatever the creatures were up to on their own stops
  World.prototype.dropHabits = function () {
    this.idleFor = 0;
    if (!this.running.some(isHabit)) return;
    this.running = this.running.filter(function (task) { if (!task.habit) return true; if (task.cancel) task.cancel(); return false; });
  };

  World.prototype.idleHabits = function (dt) {
    var self = this;
    var idle = this.queue.length === 0 && !this.running.some(notHabit);
    if (!idle || !this.surprises()) { this.idleFor = 0; return; }
    this.idleFor += dt;
    if (this.idleFor < 2.5) return;   // a breath after the last sentence
    this.entities.forEach(function (e) {
      if (!e.alive || !isCreature(e.def) || e.heldBy || e.inFlight || e.riding || e.inside || e.habitBusy) return;
      if (e.nextHabit === undefined) e.nextHabit = self.time + 2 + self.random() * 4;
      if (self.time < e.nextHabit) return;
      e.nextHabit = self.time + 6 + self.random() * 8;
      var fits = HABITS.filter(function (habit) { return habit.fits(e, self); });
      if (!fits.length) return;
      var task = pick(fits, self.random).start(e, self);
      if (task) { e.habitBusy = true; e.habit = task; self.running.push(task); }
    });
  };

  // the sleeping cat opens one eye a crack and follows whoever moves past
  World.prototype.peek = function () {
    var self = this;
    this.entities.forEach(function (e) {
      if (!e.alive || e.pose !== "sleep" || e.kind !== "cat" || !self.surprises()) return;
      var mover = null, best = 260;
      self.entities.forEach(function (o) {
        if (o === e || !o.alive || o.heldBy || o.family === "sky") return;
        var dist = Math.abs(o.x - e.x);
        if ((MOVE_POSES[o.pose] || o.inFlight) && dist < best) { best = dist; mover = o; }
      });
      if (mover) { e.peekDir = (mover.x - e.x) * e.facing >= 0 ? 1 : -1; e.peekUntil = self.time + 0.8; }
    });
  };

  // ---------- the clock ----------

  World.prototype.update = function (dt) {
    var self = this;
    this.time += dt;
    if (this.flash > 0) this.flash -= dt;
    // start the next command when nothing is running (or it jumps in: D76)
    while (this.queue.length && (!this.running.some(blocking) || this.nextJumpsIn())) {
      var nextCmd = this.queue.shift();
      if (nextCmd.type !== "mark" && (nextCmd.sudden || (nextCmd.type === "parallel" && jumpsIn(nextCmd) && !nextCmd.meanwhile))) this.cutShort();
      this.startTask(nextCmd);
    }
    // D79: rules that wait for the sky, the weather or a creature's state
    if (this.rules.length) this.checkStateRules();
    // tasks started by a running task (a thrown ball's flight) are kept
    var tasks = this.running;
    this.running = [];
    var kept = tasks.filter(function (task) { return !task.update(dt); });
    this.running = kept.concat(this.running);
    this.idleHabits(dt);
    this.wildRules(dt);
    this.gameRules(dt);
    this.friendRules(dt);
    this.vampireRules(dt);
    this.meetRules(dt);
    if (this.skyK < 1) this.skyK = Math.min(1, this.skyK + dt / 2.5);
    if (this.placeK < 1) this.placeK = Math.min(1, this.placeK + dt / 1.5);
    // held things follow hands; blends advance; followers follow
    this.entities.forEach(function (e) {
      if (!e.alive) return;
      if (e.family === "sky") self.driftSky(e, dt);
      if (e.blend) { e.blendK = Math.min(1, (e.blendK || 0) + dt / 0.28); if (e.blendK >= 1) e.blend = false; }
      if (e.growTo !== undefined && e.growK !== undefined) {
        e.growK = Math.min(1, e.growK + dt / (e.growSlow || 0.8));
        e.scale = lerp(e.growFrom, e.growTo, e.growK);
        if (e.growK >= 1) { e.scale = e.growTo; e.growTo = undefined; e.growK = undefined; e.growSlow = undefined; }
      }
      if (e.wideTo !== undefined) {
        e.wide = lerp(e.wide || 1, e.wideTo, Math.min(1, dt * 4));
        if (Math.abs(e.wide - e.wideTo) < 0.005) { e.wide = e.wideTo; e.wideTo = undefined; }
      }
      if (e.squeezedFrom !== undefined && !e.behind && e.pose !== "hide") { self.growTo(e, e.squeezedFrom, true); e.squeezedFrom = undefined; }
      if (e.fallUntil && self.time > e.fallUntil) { e.fallUntil = 0; if (e.pose === "fall") self.setPose(e, "stand"); }
      if (e.manner && !(self.time < e.mannerUntil)) e.manner = null;
      if (e.bowUntil && self.time > e.bowUntil) { e.bowUntil = 0; if (e.pose === "bow") self.setPose(e, "stand"); }
      if (e.catchUntil && self.time > e.catchUntil) { e.catchUntil = 0; if (e.pose === "wave") self.setPose(e, "stand"); }
      if (e.stopUntil && self.time > e.stopUntil) { e.stopUntil = 0; if (e.pose === "stop") self.setPose(e, "stand"); }
      if (e.rollUntil) {
        if (self.time > e.rollUntil) { e.rollUntil = 0; e.spin = 0; if (e.pose === "roll") self.setPose(e, "fall"); }
        else e.spin = (e.spin || 0) + dt * 700 * e.facing;
      }
      if (e.heldBy) {
        var holder = self.get(e.heldBy);
        if (!holder) { e.heldBy = null; return; }
        var hp;
        // a holder that is itself held, or in the air, lifts its load with it (towers, D54)
        var lift = (holder.heldBy && holder.heldY !== undefined ? holder.heldY + (holder.overhead ? 0 : 6 * holder.scale) - G : 0) + (holder.y || 0);
        if (e.overhead) hp = { x: holder.x, y: self.baseline(holder) - self.height(holder) - 4 + lift };
        else {
          hp = SM.rigs ? SM.rigs.handPoint(holder, self.time) : { x: holder.x, y: G - 40 };
          hp.y += lift;
        }
        hp.x += (holder.sway || 0) * holder.facing;
        e.x = hp.x;
        e.heldY = hp.y;
        e.facing = holder.facing;
      }
      // things on top ride along with whatever they sit on
      if (e.onTop) {
        var base = self.get(e.onTop);
        if (!base || base.heldBy === e.id || base.onTop === e.id) { e.onTop = null; e.riding = null; }
        // D80: a stack falls when what is under it is picked up, thrown or kicked away
        else if (!e.riding && !isCreature(base.def) && base.family !== "vehicle" && ((base.heldBy && base.heldBy !== e.id) || base.inFlight)) self.fallOffBase(e, base);
        else { e.x = base.x + (e.sway || 0) * 0.3; e.facing = MOVE_POSES[base.pose] ? base.facing : e.facing; }
      }
      if (e.inside) { var box = self.get(e.inside); if (box) e.x = box.x; }
      if (e.behind) { var wall = self.get(e.behind); if (!wall) e.behind = null; }
      self.follow(e, dt);
      self.gravity(e, dt);
      if (e.kind === "cloud" && !e.animate) { e.x += dt * 6; if (e.x > W + 60) e.x = -60; }
      if (e.inWaterId && !self.get(e.inWaterId)) { e.inWaterId = null; if (e.pose === "swim") self.setPose(e, "stand"); }
    });
    this.peek();
    this.particles.forEach(function (p) {
      p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.kind === "heart" || p.kind === "note" || p.kind === "steam" || p.kind === "bubble" || p.kind === "ring") p.vy -= 10 * dt;
      else if (p.kind === "fly") { p.cx += (p.cvx || 0) * dt; p.x = p.cx + Math.cos(p.age * 7) * p.rx; p.y = p.cy + Math.sin(p.age * 11) * p.ry; }
      else if (p.kind === "feather") p.vx = 26 * Math.sin(p.age * 5);
      else if (p.kind === "confetti" || p.kind === "drop" || p.kind === "dirt" || p.kind === "tear" || p.kind === "pixel") p.vy += 300 * self.gravityScale() * dt;
      else if (p.kind === "letter") {
        p.vy += 300 * dt;
        if (p.y >= G - 4 && !p.topple) {
          var pile = self.piles[p.owner] || (self.piles[p.owner] = { x: p.x, letters: [] });
          pile.letters.push(p.ch); if (pile.letters.length > 40) pile.letters.shift();
          p.age = p.life;
        }
      }
    });
    this.particles = this.particles.filter(function (p) { return p.age < p.life; });
    this.bubbles = this.bubbles.filter(function (b) { return b.until > self.time; });
  };

  // following, chasing and running away, every frame
  World.prototype.follow = function (e, dt) {
    var self = this;
    if (e.fleeing) {
      var chaser = this.get(e.fleeing);
      if (!chaser) { e.fleeing = null; return; }
      var away = e.x >= chaser.x ? 1 : -1;
      var nx = e.x + away * 200 * dt;
      if (nx < 40 || nx > W - 40) {
        nx = clampX(nx);
        if (this.surprises() && chaser.chasing && chaser.following === e.id && !e.turned) { e.x = nx; this.running.push(this.turnTablesTask(e, chaser)); return; }
      }
      else { if (e.pose !== "run") this.setPose(e, "run"); e.facing = away; e.phase += dt * 9; }
      e.x = nx;
      if (SIT_POSES[e.pose]) this.setPose(e, "run");
      return;
    }
    if (e.following) {
      var leader = this.get(e.following);
      if (!leader) { e.following = null; return; }
      var gap = this.halfWidth(leader) + this.halfWidth(e) + (e.chasing ? 6 : 30);
      var dx = leader.x - e.x;
      if (Math.abs(dx) > gap) {
        var sp = e.chasing ? 230 : 110;
        if (e.pose !== (e.chasing ? "run" : "walk")) this.setPose(e, e.chasing ? "run" : "walk");
        e.facing = dx > 0 ? 1 : -1;
        e.x += sign(dx) * Math.min(Math.abs(dx) - gap, sp * dt);
        e.phase += dt * (e.chasing ? 9 : 5);
        if (e.heldBy) this.release(e);
      } else if (MOVE_POSES[e.pose]) {
        this.setPose(e, "stand");
        if (e.chasing && leader.fleeing === e.id) { leader.fleeing = null; e.following = null; e.chasing = false; this.setPose(leader, "stand"); leader.face = "surprised"; this.bubble(e, "Got you!", 1.2); }
      }
    }
  };

  // ---------- surprises: twists on the things kids try first (D53, group 2) ----------

  // a task that runs fn(el, dt) every frame until it returns true
  // D81: climbing down: the climbing pose, hand under hand down to the ground,
  // at climbing speed, then standing at the foot of it
  World.prototype.climbDownTask = function (e, cmd) {
    var self = this, base = this.get(e.onTop), y0 = e.y || (base ? -this.seatHeight(base) : 0);
    var speed = SPEED.climb * (cmd.speed || 1) * Math.sqrt(e.scale || 1);
    var seconds = Math.max(0.4, -y0 / speed);
    e.onTop = null; e.riding = null; e.inFlight = true;
    self.setPose(e, "climb");
    function done() { e.y = 0; e.inFlight = false; if (e.alive) self.setPose(e, "stand"); }
    var task = this.timedTask(e, function (el, dt) {
      if (!e.alive) { done(); return true; }
      if (e.pose !== "climb") self.setPose(e, "climb");
      e.phase += dt * speed / 14;
      var k = Math.min(1, el / seconds);
      e.y = y0 * (1 - k);
      if (k >= 1) { done(); return true; }
      return false;
    });
    task.onStop = done;
    return task;
  };

  World.prototype.timedTask = function (e, fn) {
    var self = this, t0 = this.time;
    return { e: e, keepOnRemove: true, update: function (dt) { return fn(self.time - t0, dt); } };
  };

  // The dog jumps on the bed: three bounces, then a pillow lands on its head.
  World.prototype.bedBounceTask = function (e, bed) {
    var self = this, heights = [36, 20, 10], hop = 0, hopT = 0, settled = false;
    e.inFlight = true; self.setPose(e, "jump");
    return this.timedTask(e, function (el) {
      if (!e.alive) return true;
      if (hop < heights.length) {
        var k = (el - hopT) / 0.32;
        if (k >= 1) { hop++; hopT = el; k = 0; self.sting("boing"); }
        var hgt = hop < heights.length ? heights[hop] * e.scale : 0;
        e.y = -4 * hgt * k * (1 - k);
        return false;
      }
      if (!settled) {
        settled = true; e.y = 0; e.inFlight = false; self.setPose(e, "sit");
        var pillow = self.nearest(e, function (o) { return o.kind === "pillow" && !o.heldBy; });
        if (!pillow && L.nouns.pillow) {
          pillow = self.spawn({ type: "spawn", id: "pillow_" + (self.order++), kind: "pillow", parts: {}, scale: 1 });
          if (pillow) pillow.x = clampX(bed.x - e.facing * 90);
        }
        if (!pillow) return true;
        var top = -(self.seatHeight(bed) + self.height(e)) + 10;
        self.running.push(self.arcTask(pillow, e.x, top, 0.5, 40, function () {
          if (!e.alive || !pillow.alive) { pillow.y = 0; return; }
          self.attach(e, pillow); pillow.overhead = true; e.face = "silly"; self.bubble(e, "Oof.", 1.2);
        }));
        return false;
      }
      return el > hopT + 1.4;
    });
  };

  // The cat climbs the tree: it gets to the top, finds it is high up there, and slides back down the trunk.
  World.prototype.catTreeTask = function (cat, tree) {
    var self = this, top = -self.seatHeight(tree), said = false;
    return this.timedTask(cat, function (el) {
      if (!cat.alive || !tree.alive) return true;
      if (el < 0.6) { if (!said) { said = true; cat.face = "scared"; self.bubble(cat, "Meow?", 1.2, "small"); } return false; }
      if (el < 1.4) {
        var k = (el - 0.6) / 0.8;
        cat.onTop = null; cat.inFlight = true; cat.x = tree.x;
        if (cat.pose !== "climb") self.setPose(cat, "climb");
        cat.y = top * (1 - k);
        if (Math.floor(el * 10) !== Math.floor((el - 1 / 60) * 10)) self.spray("dirt", tree.x, G + cat.y - 6, 2, 10, 10);
        return false;
      }
      cat.y = 0; cat.inFlight = false; cat.x = clampX(tree.x + cat.facing * (self.halfWidth(tree) * 0.5 + self.halfWidth(cat)));
      self.setPose(cat, "stand"); cat.face = "neutral"; self.puff(cat.x, G - 8);
      return true;
    });
  };

  // Throw the ball to the dog: it runs the ball back and drops it at the thrower's feet.
  World.prototype.fetchTask = function (dog, ball, thrower) {
    var self = this, run = null, doneAt = -1;
    return this.timedTask(dog, function (el, dt) {
      if (!dog.alive || !thrower.alive) return true;
      if (el < 0.7) return false;
      if (doneAt < 0) {
        if (!run) run = self.makeMove(dog, { type: "move", id: dog.id, gait: "run", to: { target: thrower.id, prep: "to" }, speed: 1 });
        if (!run.update(dt)) return false;
        doneAt = el;
        if (ball.alive && ball.heldBy === dog.id) { self.release(ball); ball.x = clampX(thrower.x + (dog.x >= thrower.x ? 1 : -1) * (self.halfWidth(thrower) + self.halfWidth(ball) + 2)); ball.y = 0; }
        dog.face = "happy"; self.setPose(dog, "sit"); self.bubble(dog, "Again!", 1.4);
        return false;
      }
      return el > doneAt + 1.2;
    });
  };

  // The dragon eats something: three little fiery hiccups.
  World.prototype.hiccupTask = function (e) {
    var self = this, hics = 0, hicAt = -1;
    e.inFlight = true;
    return this.timedTask(e, function (el) {
      if (!e.alive) return true;
      if (hics < 3 && el > 0.8 + hics * 0.9) {
        hics++; hicAt = el;
        e.face = "surprised"; self.bubble(e, "Hic!", 0.7, "small");
        var mx = e.x + e.facing * self.halfWidth(e), my = G - self.height(e) * 0.8;
        self.spray("ring", mx, my, 3, 10, 50); self.spray("spark", mx, my, 4, 10, 40);
        e.y = -10 * e.scale;
      }
      if (hicAt >= 0 && el - hicAt > 0.15) { e.y = 0; hicAt = -1; }
      if (el > 3.6) { e.y = 0; e.inFlight = false; e.face = "happy"; return true; }
      return false;
    });
  };

  // A person hugs the frog: it turns into a prince, who bows his thanks.
  World.prototype.frogPrinceTask = function (hugger, frog) {
    var self = this, turned = false, bowed = false;
    return this.timedTask(frog, function (el) {
      if (!frog.alive) return true;
      if (el < 0.4) return false;
      if (!turned) {
        turned = true;
        self.hearts(frog.x, G - self.height(frog) - 10, 4);
        EFFECTS["turn into"].begin({ e: frog, self: self, cmd: { kind: "prince" }, target: null });
        frog.facing = hugger.x >= frog.x ? 1 : -1;
        if (hugger.alive) { hugger.face = "surprised"; hugger.facing = frog.x >= hugger.x ? 1 : -1; }
        return false;
      }
      if (el > 0.9 && !bowed) { bowed = true; self.setPose(frog, "bow"); frog.bowUntil = self.time + 1.1; self.bubble(frog, "Thank you!", 1.4); }
      return el > 2.2;
    });
  };

  // The ball lands in the pond: a frog comes up holding it over its head.
  World.prototype.frogFromPond = function (pond, thing) {
    var frog = this.spawn({ type: "spawn", id: "frog_" + (this.order++), kind: "frog", parts: {}, scale: 1 });
    if (!frog) return null;
    frog.x = pond.x; frog.y = 0; frog.state.wet = true; frog.facing = thing.x >= pond.x ? -1 : 1;
    if (thing.alive) { this.attach(frog, thing); thing.overhead = true; }
    this.bubble(frog, "Ribbit.", 1.4);
    return frog;
  };

  // Hot from dragon fire: a run about, steaming, then a dive into the nearest water, or a cool-down where it stands.
  World.prototype.hotTask = function (t) {
    var self = this, x0 = t.x, water = null, dived = false, said = false;
    t.state.hot = true; t.face = "scared";
    return this.timedTask(t, function (el, dt) {
      if (!t.alive) return true;
      if (el < 0.3) return false;
      if (!said) { said = true; self.bubble(t, "Hot! Hot! Hot!", 1.4, "big"); }
      if (el < 1.5) {
        if (t.pose !== "run") self.setPose(t, "run");
        var ph = (el - 0.3) * 6;
        t.facing = Math.cos(ph) >= 0 ? 1 : -1; t.x = clampX(x0 + Math.sin(ph) * 50); t.phase += dt * 9;
        if (Math.floor(el / 0.15) !== Math.floor((el - dt) / 0.15)) self.spray("steam", t.x, G - self.height(t), 2, self.halfWidth(t), 40);
        return false;
      }
      if (!dived) {
        dived = true;
        water = self.nearest(t, function (o) { return !!o.def.water; });
        if (water) {
          self.setPose(t, "jump");
          self.running.push(self.arcTask(t, water.x, 0, 0.6, 60 + self.height(t) * 0.3, function () {
            t.state.hot = false; t.state.wet = true; self.spray("drop", t.x, G - 10, 12, 50, 70); self.spray("steam", t.x, G - self.height(t) * 0.5, 6, 30, 30);
            self.setPose(t, self.canSwim(t) ? "swim" : "stand"); t.face = "happy"; self.bubble(t, "Ahh.", 1.2, "small");
          }));
        } else self.setPose(t, "stand");
        return false;
      }
      if (!water) { if (el > 2.6) { t.state.hot = false; t.face = "neutral"; self.spray("steam", t.x, G - self.height(t), 4, 20, 30); return true; } return false; }
      return el > 2.6 && !t.inFlight;
    });
  };

  // Chased into a corner, the chased one stops, the chaser skids past, and the roles swap.
  World.prototype.turnTablesTask = function (runner, chaser) {
    var self = this, swapped = false;
    runner.turned = true; chaser.turned = true;
    runner.fleeing = null; chaser.following = null; chaser.chasing = false;
    self.setPose(runner, "stop"); runner.face = "scared"; runner.facing = chaser.x >= runner.x ? 1 : -1; runner.stopUntil = self.time + 0.5;
    return this.timedTask(runner, function (el, dt) {
      function finish() {
        chaser.fleeing = null; runner.following = null; runner.chasing = false; runner.turned = false; chaser.turned = false;
        if (runner.alive) { self.setPose(runner, "stand"); runner.face = "neutral"; }
        if (chaser.alive) { self.setPose(chaser, "stand"); chaser.face = "neutral"; }
        return true;
      }
      if (!runner.alive || !chaser.alive) return finish();
      if (el < 0.5) {
        // the chaser cannot stop in time and skids past
        if (chaser.pose !== "run") self.setPose(chaser, "run");
        chaser.x = clampX(chaser.x + chaser.facing * 160 * dt * (1 - el / 0.5));
        if (Math.floor(el * 10) !== Math.floor((el - dt) * 10)) self.puff(chaser.x - chaser.facing * self.halfWidth(chaser) * 0.5, G - 6);
        return false;
      }
      if (!swapped) {
        swapped = true;
        runner.face = "happy"; self.bubble(runner, "My turn!", 1.2);
        chaser.face = "scared"; chaser.fleeing = runner.id; chaser.facing = chaser.x >= runner.x ? 1 : -1;
        runner.following = chaser.id; runner.chasing = true;
        return false;
      }
      if (!chaser.fleeing || el > 3.5) return finish();
      return false;
    });
  };

  // The boy climbs the ladder: it wobbles, tips slowly over, and sets him down on the ground.
  World.prototype.ladderTipTask = function (climber, ladder) {
    var self = this, hgt = self.seatHeight(ladder), dir = climber.facing || 1, x0 = ladder.x, said = false, landed = false;
    climber.inFlight = true;
    return this.timedTask(climber, function (el) {
      if (!climber.alive || !ladder.alive) { climber.inFlight = false; climber.sway = 0; ladder.sway = 0; ladder.tipping = false; return true; }
      if (el < 0.7) {
        if (!said) { said = true; climber.face = "scared"; self.bubble(climber, "Whoa!", 1.2); }
        climber.sway = Math.sin(el * 14) * 6 * (el / 0.7); ladder.sway = climber.sway * 0.5;
        return false;
      }
      if (el < 1.6) {
        var k = (el - 0.7) / 0.9, a = k * k * Math.PI * 0.45;
        climber.sway = 0; ladder.sway = 0; climber.onTop = null;
        ladder.tipping = true; ladder.inFlight = true; ladder.spin = a * 180 / Math.PI * dir;
        ladder.x = x0 + dir * Math.sin(a) * hgt / 2; ladder.y = hgt / 2 * (1 - Math.cos(a));
        climber.x = clampX(x0 + dir * Math.sin(a) * hgt); climber.y = -Math.cos(a) * hgt;
        if (climber.pose !== "climb") self.setPose(climber, "climb");
        return false;
      }
      if (!landed) {
        landed = true;
        ladder.tipping = false; ladder.inFlight = false; ladder.spin = 0; ladder.y = 0; ladder.x = clampX(x0 + dir * hgt / 2); ladder.facing = -dir; self.setPose(ladder, "lieDown");
        climber.y = 0; climber.inFlight = false; climber.x = clampX(x0 + dir * (hgt + self.halfWidth(climber)));
        self.setPose(climber, "sit"); climber.face = "silly"; self.puff(climber.x, G - 10); self.sting("thud"); self.bubble(climber, "Oof!", 1.2);
        return false;
      }
      if (el > 2.6) { self.setPose(climber, "stand"); climber.face = "neutral"; return true; }
      return false;
    });
  };

  // ---------- when the packs meet (D69) ----------
  // Dave (2026-12-31): "does the vampire with the sun out burst into flame?
  // or hide under his cape moaning, 'The Sun, it hurts'. would he be fine
  // standing under the tree?" He hides under his cape, moans once, shuffles
  // to the shade and is fine under a tree, indoors, in the rain or after
  // sunset; nothing burns. "does he sleep only in a coffin too?" Yes: with a
  // coffin he climbs in and the lid creaks shut; with none he hangs upside
  // down from a branch like a bat. A mirror shows nobody, garlic sends him
  // backing off with a hand over his nose. The vampire's rules are always
  // on. Below them, the cross-pack surprises (Surprises switch): creepers
  // and cats, zombies at school, the kraken in the captain's hat and more.
  function treeLike(o) {
    return !!(o && o.alive && (o.kind === "tree" || o.def.shape === "tree" || o.def.drawAs === "tree" || o.kind === "enchanted forest" || o.def.forest));
  }
  function isBuilding(o) { return !!(o && o.alive && o.family === "scenery" && o.def.container && !treeLike(o) && o.kind !== "hole"); }
  function isMirror(o) { return !!(o && o.alive && (o.kind === "mirror" || o.def.drawAs === "mirror")); }
  var SMALL_PETS = { cat: 1, kitten: 1, dog: 1, puppy: 1, bunny: 1, hamster: 1, mouse: 1, chick: 1, duckling: 1 };
  var LIKES_MYSTERY = { goat: 1, pig: 1, piglet: 1, warthog: 1, "goat kid": 1 };
  // out of the sun: night, sunset or sunrise, storm clouds, indoors, behind
  // or right beside a tree
  World.prototype.shaded = function (e) {
    var self = this;
    if (this.sky !== "day" || this.weather === "rain" || this.weather === "storm") return true;
    if (e.inside || e.hidden) return true;
    if (e.behind && treeLike(this.get(e.behind))) return true;
    return this.entities.some(function (o) { return treeLike(o) && !o.hidden && Math.abs(o.x - e.x) < self.halfWidth(o) * 1.1 + self.halfWidth(e); });
  };
  World.prototype.vampireRules = function (dt) {
    var self = this, sky = this.sky, time = this.time;
    var day = sky === "day" && this.weather !== "rain" && this.weather !== "storm";
    var nightFell = sky === "night" && this.lastSky !== "night";
    this.lastSky = sky;
    this.entities.forEach(function (e) {
      if (!e.alive || !e.def.vampire) return;
      // asleep in the coffin or hanging from a branch: Zzz, until night falls
      if (e.coffinId || e.hanging) {
        if (e.coffinId && !self.get(e.coffinId)) { e.coffinId = null; e.inside = null; self.setPose(e, "stand"); return; }
        if (nightFell) { if (e.coffinId) self.leaveCoffin(e, "Good evening."); else self.unhang(e, "Good evening."); return; }
        if (!e.nextZ || time > e.nextZ) { e.nextZ = time + 2.2; self.bubble(e, "Zzz", 1.6, "thought"); }
        return;
      }
      if (e.hidden) return;
      var still = !self.hasTask(e) && !e.heldBy && !e.riding && !e.inFlight && !e.onTop && !SIT_POSES[e.pose];
      var sunlit = day && !self.shaded(e);
      if (sunlit) {
        if (!e.caped) { e.caped = true; e.face = "sad"; if (!e.moaned) { e.moaned = true; self.bubble(e, "The sun, it hurts!", 1.8); } }
        // shuffles toward the nearest tree when nothing else is asked of him
        var shade = still ? self.nearest(e, function (o) { return treeLike(o) && !o.hidden; }) : null;
        if (shade) {
          var dx = shade.x - e.x;
          e.facing = dx > 0 ? 1 : -1; e.x += sign(dx) * Math.min(Math.abs(dx), 45 * dt); e.phase += dt * 4;
          if (e.pose !== "walk") self.setPose(e, "walk");
          e.shuffling = true;
        }
      } else {
        if (e.shuffling) { e.shuffling = false; if (e.pose === "walk") self.setPose(e, "stand"); }
        if (e.caped) {
          e.caped = false;
          if (!day) { e.face = "happy"; self.bubble(e, "Ahh, much better.", 1.6); }
          else if (e.face === "sad") e.face = "neutral";
        }
        // daytime in the shade still makes him sleepy: one yawn, heavy eyes
        if (day) {
          if (!e.yawned && (still || e.pose === "hide")) { e.yawned = true; self.bubble(e, "Yaaawn.", 1.2, "small"); if (still) { self.setPose(e, "yawn"); e.yawnUntil = time + 1.2; } }
          if (e.face === "neutral") e.face = "sleepy";
        }
      }
      if (!day) { e.moaned = false; if (e.yawned) { e.yawned = false; if (e.face === "sleepy") e.face = "neutral"; } }
      if (e.yawnUntil && time > e.yawnUntil) { e.yawnUntil = 0; if (e.pose === "yawn") self.setPose(e, "stand"); }
      // garlic held or lying near: "Not garlic!", a hand over the nose, and he backs away
      var garlic = self.nearest(e, function (o) { return o.def.garlic && !o.hidden && o.heldBy !== e.id; });
      var reach = garlic ? self.halfWidth(e) + self.halfWidth(garlic) + 50 : 0;
      if (garlic && Math.abs(garlic.x - e.x) < reach) {
        if (!e.garlicked) { e.garlicked = true; e.noseUntil = time + 2.2; e.face = "scared"; self.bubble(e, "Not garlic!", 1.6); }
        if (still) {
          var away = e.x >= garlic.x ? 1 : -1;
          e.x = clampX(e.x + away * 90 * dt); e.facing = -away; e.phase += dt * 6;
          if (e.pose !== "walk") self.setPose(e, "walk");
          e.backing = true;
        }
      } else if (e.garlicked && (!garlic || Math.abs(garlic.x - e.x) > reach + 40)) { e.garlicked = false; if (e.face === "scared") e.face = "neutral"; }
      if (e.backing && (!garlic || Math.abs(garlic.x - e.x) >= reach)) { e.backing = false; if (e.pose === "walk") self.setPose(e, "stand"); }
    });
  };
  // out of the coffin: the lid lifts and he sits up
  World.prototype.leaveCoffin = function (e, line) {
    var coffin = this.get(e.coffinId);
    e.coffinId = null; e.inside = null;
    if (coffin && coffin.alive) { coffin.state.open = true; e.x = clampX(coffin.x + coffin.facing * this.halfWidth(coffin) * 0.5); }
    this.setPose(e, "stand");
    if (line) { e.face = "happy"; this.bubble(e, line, 1.6); } else if (e.face === "sleepy") e.face = "neutral";
  };
  // down from the branch
  World.prototype.unhang = function (e, line) {
    if (!e.hanging) return;
    e.hanging = false; e.hover = false; e.inFlight = false;
    e.y = Math.min(-20, (e.hangY || 0) - this.height(e)); e.hangY = 0;
    this.setPose(e, "stand");
    if (line) { e.face = "happy"; this.bubble(e, line, 1.6); } else if (e.face === "sleepy") e.face = "neutral";
  };
  // no coffin: up to the nearest branch (or roof edge) and hang upside down, wrapped in the cape
  World.prototype.hangTask = function (e, perch) {
    var self = this, x0 = e.x, y0 = e.y || 0, hung = false;
    var branchH = Math.max(this.height(e) + 24, treeLike(perch) ? this.height(perch) * 0.72 : this.height(perch) + 4);
    var toX = clampX(perch.x + (treeLike(perch) ? (e.x >= perch.x ? 1 : -1) * this.halfWidth(perch) * 0.45 : 0));
    var toY = -branchH + this.height(e);
    e.inFlight = true; e.hover = true; e.caped = false; e.shuffling = false;
    this.setPose(e, "fly");
    return this.timedTask(e, function (el) {
      if (!e.alive) return true;
      if (!perch.alive && !hung) { e.inFlight = false; e.hover = false; self.setPose(e, "stand"); return true; }
      var k = Math.min(1, el / 1.1);
      if (!hung) { e.x = lerp(x0, toX, k); e.y = lerp(y0, toY, k); e.facing = toX >= x0 ? 1 : -1; }
      if (k < 1) return false;
      if (!hung) {
        hung = true;
        e.y = 0; e.inFlight = false; e.hover = true; e.hanging = true; e.hangY = toY;
        self.setPose(e, "stand"); e.face = "sleepy"; e.nextZ = self.time + 2.4;
        self.bubble(e, "No coffin? This will do.", 1.8);
        return false;
      }
      return el > 2.4;
    });
  };
  // someone else is asleep in his coffin: the vampire comes over and taps the lid
  World.prototype.tapLidTask = function (owner, coffin) {
    var self = this, walk = null, t1 = null;
    return this.timedTask(owner, function (el, dt) {
      if (!owner.alive || !coffin.alive) return true;
      if (walk === null) walk = self.needsApproach(owner, coffin) ? self.makeMove(owner, { type: "move", id: owner.id, gait: "walk", to: { target: coffin.id, prep: "to" }, speed: 1 }) : false;
      if (walk) { if (!walk.update(dt)) return false; walk = false; }
      if (t1 === null) { t1 = el; owner.facing = coffin.x >= owner.x ? 1 : -1; self.setPose(owner, "wave"); self.sting("thud"); owner.face = "grumpy"; self.bubble(owner, "Excuse me, that is mine.", 2.0); }
      if (el - t1 > 2.0) { self.setPose(owner, "stand"); owner.face = "neutral"; return true; }
      return false;
    });
  };
  (function () {
    var sleep = EFFECTS.sleep;
    EFFECTS.sleep = {
      begin: function (c) {
        var e = c.e, self = c.self, t = c.target && c.target !== e ? c.target : null;
        var coffin = t && t.def.coffin ? t : (e.def.vampire ? self.nearest(e, function (o) { return o.def.coffin && !o.hidden; }) : null);
        if (coffin && self.entities.some(function (o) { return o.alive && o !== e && o.inside === coffin.id; })) coffin = null;
        if (coffin) {
          c.coffin = coffin;
          if (self.needsApproach(e, coffin)) c.walk = self.makeMove(e, { type: "move", id: e.id, gait: "walk", to: { target: coffin.id, prep: "to" }, speed: c.cmd.speed });
          return;
        }
        if (e.def.vampire && !e.heldBy && !e.riding) {
          var perch = self.nearest(e, function (o) { return (treeLike(o) || isBuilding(o)) && !o.hidden; });
          if (perch) { self.running.push(self.hangTask(e, perch)); c.done = true; return; }
        }
        sleep.begin(c);
      },
      update: function (c, el, dt) {
        if (c.done) return true;
        if (c.coffin) {
          var e = c.e, self = c.self, coffin = c.coffin;
          if (c.walk) { if (!c.walk.update(dt)) return false; c.walk = null; c.t1 = el; }
          if (c.t1 === undefined) c.t1 = 0;
          if (!c.lidDown) {
            c.lidDown = true;
            if (!coffin.alive) { sleep.begin(c); c.coffin = null; return false; }
            coffin.state.open = false; e.inside = coffin.id; e.x = coffin.x; e.coffinId = coffin.id;
            self.setPose(e, "sleep"); e.face = "neutral"; e.caped = false; e.nextZ = self.time + 0.6;
            self.sting("creak");
            if (!e.def.vampire) {
              var owner = self.nearest(e, function (o) { return o.def.vampire && !o.hidden && !o.coffinId && !o.hanging; });
              if (owner) self.running.push(self.tapLidTask(owner, coffin));
            }
          }
          return el - c.t1 > 1.0;
        }
        return sleep.update(c, el, dt);
      }
    };
    var wake = EFFECTS.wake;
    EFFECTS.wake = {
      begin: function (c) {
        var self = c.self, t = c.target && c.target !== c.e ? c.target : null;
        if (c.e.coffinId) self.leaveCoffin(c.e, "Good evening.");
        if (c.e.hanging) self.unhang(c.e, "Good evening.");
        if (t && t.coffinId) self.leaveCoffin(t, t.def.vampire ? "Good evening." : null);
        if (t && t.hanging) self.unhang(t, "Good evening.");
        wake.begin(c);
      },
      update: wake.update
    };
    // the lid lifted by anyone: whoever sleeps inside sits up
    var open = EFFECTS.open;
    EFFECTS.open = {
      begin: function (c) {
        open.begin(c);
        var t = c.target, self = c.self;
        if (!c.done && t && t.def.coffin) {
          self.entities.forEach(function (o) {
            if (!o.alive || o.coffinId !== t.id) return;
            self.running.push(self.timedTask(o, function (el) { if (el < 0.4) return false; if (o.alive && o.coffinId === t.id) self.leaveCoffin(o, o.def.vampire ? "Good evening." : "Good morning."); return true; }));
          });
        }
      },
      update: open.update
    };
    // the mirror: it shows no vampire, and cannot tell the twins apart
    var look = EFFECTS.look;
    EFFECTS.look = {
      begin: function (c) {
        look.begin(c);
        var e = c.e, t = c.target, self = c.self;
        if (!t || t === e || !isMirror(t)) return;
        if (e.def.vampire) {
          self.running.push(self.timedTask(t, function (el) { if (el < 0.6) return false; if (t.alive) { self.bubble(t, "Mirror mirror... I see nobody.", 2.2); t.animate = true; t.face = "surprised"; } if (e.alive) e.face = "silly"; return true; }));
        } else if (e.def.twin && self.surprises()) {
          var twin = self.otherTwin(e);
          self.running.push(self.timedTask(t, function (el) {
            if (el < 0.6) return false;
            if (t.alive) { self.bubble(t, "Mirror mirror, which is which?", 2.2); t.animate = true; t.face = "surprised"; }
            if (twin && twin.alive) { twin.face = "silly"; self.bubble(twin, "I'm me!", 1.4); }
            if (e.alive) e.face = "silly";
            return true;
          }));
        }
      },
      update: look.update
    };
    EFFECTS["look at"] = EFFECTS.look;
  })();

  // ---------- the cross-pack surprises (Surprises switch) ----------
  // a slime that gets into water comes apart in bubbles and gathers itself
  // on the bank, dizzy
  World.prototype.dissolveSlimeTask = function (slime, water) {
    var self = this, side = slime.x >= water.x ? 1 : -1, out = false;
    slime.dissolving = true;
    return this.timedTask(slime, function (el) {
      if (!slime.alive) return true;
      if (el < 0.9) {
        slime.alpha = 1 - el / 0.9;
        if (Math.floor(el * 10) !== Math.floor((el - 1 / 60) * 10)) self.spray("bubble", slime.x, G - 10, 2, self.halfWidth(slime), 50);
        return false;
      }
      if (!out) {
        out = true;
        slime.inWaterId = null; slime.x = clampX(water.x + side * (self.halfWidth(water) + self.halfWidth(slime) + 10)); slime.alpha = 1;
        self.setPose(slime, "stand"); slime.face = "silly"; slime.state.wet = true; slime.animate = true;
        self.puff(slime.x, G - self.height(slime) / 2); self.bubble(slime, "Whoa. Dizzy.", 1.6);
        return false;
      }
      slime.sway = el < 2.4 ? Math.sin(el * 14) * 4 : 0;
      if (el > 2.4) { slime.dissolving = false; return true; }
      return false;
    });
  };
  // a puppy or kitten lands on a slime: it is a trampoline, three boings
  World.prototype.bounceOnSlimeTask = function (pet, slime) {
    var self = this, heights = [40, 26, 14], hop = 0, hopT = 0;
    pet.inFlight = true; pet.onTop = null; self.setPose(pet, "jump"); pet.face = "excited";
    self.sting("boing"); self.bubble(pet, "Boing!", 0.8);
    return this.timedTask(pet, function (el, dt) {
      if (!pet.alive) return true;
      if (hop < heights.length) {
        hopT += dt;
        var dur = 0.5, k = Math.min(1, hopT / dur);
        pet.y = -4 * heights[hop] * k * (1 - k);
        if (slime.alive) { pet.x = slime.x; slime.bounceUntil = self.time + 0.3; }
        if (k >= 1) { hop++; hopT = 0; if (hop < heights.length) { self.sting("boing"); self.bubble(pet, "Boing!", 0.8); } }
        return false;
      }
      pet.y = 0; pet.inFlight = false; pet.x = clampX(pet.x + pet.facing * (self.halfWidth(slime) + self.halfWidth(pet) + 6));
      self.setPose(pet, "stand"); pet.face = "happy";
      if (slime.alive) { slime.face = "happy"; self.bubble(slime, "Again?", 1.2, "small"); }
      return true;
    });
  };
  // every frame, with Surprises on: the kraken borrows the captain's hat, a
  // slime in the pond comes apart, the golem stands up to the bully, the
  // campfire toasts whatever is held near it
  World.prototype.meetRules = function (dt) {
    if (!this.surprises()) return;
    var self = this, time = this.time;
    var fires = this.entities.filter(function (o) { return o.alive && o.def.fire && o.kind !== "tnt" && !o.state.out && !o.hidden; });
    this.entities.forEach(function (e) {
      if (!e.alive || e.hidden) return;
      if (e.family === "octopus" && e.def.monster && !e.hatColour) {
        var captain = self.nearest(e, function (o) { return o.kind === "pirate captain" && o.present && o.present.hat && !o.hidden; });
        if (captain && Math.abs(captain.x - e.x) < 170) {
          e.hatColour = captain.colours.hat || "#222";
          captain.specs.hat = { removed: true, present: false }; self.recolour(captain);
          captain.face = "surprised"; self.bubble(captain, "That's my hat!", 1.8); captain.facing = e.x >= captain.x ? 1 : -1;
          e.face = "happy"; e.animate = true; self.puff(e.x, G - self.height(e)); self.sting("pop");
          self.running.push(self.timedTask(e, function (el) { if (el < 1.8) return false; if (e.alive) self.bubble(e, "GLUB.", 1.2, "big"); return true; }));
        }
      }
      if (e.def.slime && !e.dissolving && !e.heldBy && !e.inFlight) {
        var water = self.inWater(e);
        if (water) self.running.push(self.dissolveSlimeTask(e, water));
      }
      if (e.def.golem && isCreature(e.def) && !e.heldBy && !e.inFlight) {
        var bully = self.nearest(e, function (o) { return o.def.bully && !o.kindNow && !o.golemed && !o.hidden && Math.abs(o.x - e.x) < 200; });
        if (bully) {
          var picked = self.nearest(bully, function (o) { return isCreature(o.def) && !o.def.bully && !o.def.golem && !o.hidden && Math.abs(o.x - bully.x) < 150; });
          if (picked) {
            bully.golemed = true; bully.kindNow = true;
            var dir = bully.x >= picked.x ? 1 : -1;
            e.x = clampX(bully.x - dir * (self.halfWidth(bully) + self.halfWidth(e) + 6)); e.facing = dir;
            self.setPose(e, "stop"); e.stopUntil = time + 1.6; self.sting("thud");
            self.bubble(e, "BE KIND.", 1.6, "big");
            bully.face = "surprised";
            self.running.push(self.timedTask(bully, function (el) { if (el < 1.4) return false; if (bully.alive) { bully.face = "happy"; self.clearCloud(bully); self.bubble(bully, "Okay. Sorry.", 1.4); } return true; }));
          }
        }
      }
      if (e.def.edible && e.heldBy && !e.toasted && fires.length) {
        var holder = self.get(e.heldBy);
        var fire = fires.filter(function (f) { return Math.abs(f.x - e.x) < self.halfWidth(f) + self.halfWidth(e) + 40; })[0];
        if (fire && holder && isCreature(holder.def)) {
          e.toasted = true; e.state.toasted = true;
          self.spray("spark", e.x, G - self.height(holder) * 0.5, 5, 10, 30); self.spray("steam", e.x, G - self.height(holder) * 0.6, 2, 8, 30);
          holder.face = "happy"; self.bubble(holder, "Mmm. Toasty.", 1.6);
        }
      }
    });
  };
  // the explorer takes notes on everything, a hugged monster blushes, the
  // bully picks on the wrong animal, the mermaid reads the map her own way,
  // the ice dragon freezes the eruption, the wizard's spell makes the blocks
  // dance, the skeleton comes off the minecart in pieces, the castaway finds
  // the gingerbread house, the unicorn turns ore to diamonds, the principal
  // pauses the game, the zombie goes to school
  (function () {
    var find = EFFECTS.find;
    EFFECTS.find = {
      begin: function (c) {
        find.begin(c);
        var e = c.e, t = c.target, self = c.self;
        if (c.done || !t || t === e || e.kind !== "explorer" || !self.surprises()) return;
        if (t.def.creeper) {
          self.bubble(e, "A green pillar. It hisses!", 2.0); e.face = "surprised";
          t.cooldown = 4; t.face = "happy"; self.bubble(t, "SSSS", 1.4); self.sting("hiss");
        } else if (t.def.animal) {
          self.bubble(e, "A wild " + t.kind + "! Fascinating.", 2.0);
          t.face = "proud"; if (!t.heldBy) t.facing = e.x >= t.x ? 1 : -1;
        }
      },
      update: find.update
    };
    var hug = EFFECTS.hug;
    EFFECTS.hug = {
      begin: function (c) {
        hug.begin(c);
        var t = c.target, self = c.self;
        if (c.done || !t || t === c.e || !t.def.monster || t.hugged || !self.surprises()) return;
        t.hugged = true;
        self.running.push(self.timedTask(t, function (el) { if (el < 1.2) return false; if (t.alive) { t.face = "shy"; self.bubble(t, "Nobody ever hugs me.", 1.8); self.hearts(t.x, headTop(self, t), 3); } return true; }));
      },
      update: hug.update
    };
    var tease = EFFECTS.tease;
    EFFECTS.tease = {
      begin: function (c) {
        tease.begin(c);
        var e = c.e, t = c.target, self = c.self;
        if (c.done || !t || t === e || !e.def.bully || !t.def.animal || !self.surprises()) return;
        if ((t.def.size || 1) < 1.2 && !/ROAR|GRR|GROWL|SNAP|HISS|TRUMPET/.test(t.def.sound || "")) return;
        self.running.push(self.timedTask(e, function (el) {
          if (el < 0.8) return false;
          if (!c.roared) { c.roared = true; if (t.alive) { t.face = "angry"; self.bubble(t, (t.def.sound || "GRR") + "!", 1.4, "big"); } e.face = "scared"; self.setPose(e, "shiver"); return false; }
          if (el < 1.9) return false;
          if (e.alive) { e.kindNow = true; e.face = "happy"; self.setPose(e, "stand"); self.bubble(e, "Eep! Sorry!", 1.4); }
          if (t.alive) t.face = "happy";
          return true;
        }));
      },
      update: tease.update
    };
    var wayfind = EFFECTS.wayfind;
    EFFECTS.wayfind = {
      begin: function (c) {
        wayfind.begin(c);
        var e = c.e, self = c.self;
        if (e.def.swims && (e.def.features || []).indexOf("tail") >= 0 && self.surprises()) c.seaward = self.nearest(e, function (o) { return !!o.def.water; }) || true;
      },
      update: function (c, el, dt) {
        if (c.seaward && el > 1.0 && !c.said) {
          c.said = true;
          var e = c.e, self = c.self;
          self.setPose(e, "point"); e.face = "surprised"; self.bubble(e, "X marks the... sea?", 1.8);
          if (c.seaward !== true) e.facing = c.seaward.x >= e.x ? 1 : -1;
        }
        return wayfind.update(c, el, dt);
      }
    };
    var erupt = EFFECTS.erupt;
    EFFECTS.erupt = {
      begin: function (c) {
        erupt.begin(c);
        var e = c.e, self = c.self;
        var icy = self.surprises() ? self.nearest(e, function (o) { return o.kind === "ice dragon" && !o.hidden && Math.abs(o.x - e.x) < 240; }) : null;
        if (icy) { c.icy = icy; icy.facing = e.x >= icy.x ? 1 : -1; self.bubble(icy, "FREEZE!", 1.4, "big"); }
      },
      update: function (c, el, dt) {
        if (c.icy && !c.frozen && el > 1.0) {
          c.frozen = true;
          var e = c.e, self = c.self;
          e.state.lit = false; e.state.frozen = true; e.face = "surprised";
          self.spray("spark", e.x, G - self.height(e), 12, self.halfWidth(e), 60); self.sting("glitter");
          self.bubble(e, "Brr. An ice sculpture!", 2.0);
        }
        if (c.icy && c.frozen) { if (el > 2.6) { if (c.e.face === "surprised") c.e.face = "neutral"; return true; } return false; }
        return erupt.update(c, el, dt);
      }
    };
    var glow = EFFECTS.glow;
    EFFECTS.glow = {
      begin: function (c) {
        glow.begin(c);
        var e = c.e, t = c.target, self = c.self;
        if (!t || t === e || !isBlock(t) || !self.surprises()) return;
        var blocks = self.entities.filter(function (o) { return isBlock(o) && !o.heldBy; });
        if (blocks.length < 2) return;
        c.blocks = blocks;
        blocks.forEach(function (b) { b.bounceUntil = self.time + 1.2; b.animate = true; b.face = "happy"; self.spray("spark", b.x, G - self.height(b), 3, 20, 30); });
        self.sting("glitter"); self.bubble(e, "Dance, blocks, dance!", 1.6);
      },
      update: function (c, el, dt) {
        if (c.blocks && !c.stacked && el > 1.3) {
          c.stacked = true;
          var self = c.self, base = c.target.alive ? c.target : c.blocks[0];
          var below = null;
          c.blocks.forEach(function (b) {
            if (!b.alive) return;
            b.onTop = null; b.x = base.x; b.y = 0; b.face = "neutral";
            if (below) b.onTop = below.id;
            below = b;
          });
          self.puff(base.x, G - 10); self.sting("thud");
        }
        if (c.blocks) return el > 1.6;
        return glow.update(c, el, dt);
      }
    };
    var ridecart = EFFECTS.ridecart;
    EFFECTS.ridecart = {
      begin: ridecart.begin,
      update: function (c, el, dt) {
        var done = ridecart.update(c, el, dt);
        var e = c.e, self = c.self;
        if (done && e.kind === "skeleton" && !c.rattled && self.surprises()) {
          c.rattled = true;
          e.onTop = null; e.riding = null; e.y = 0;
          e.x = clampX(c.cart.x + c.dir * (self.halfWidth(c.cart) + self.halfWidth(e)));
          self.setPose(e, "fall"); e.face = "surprised"; e.blinkUntil = self.time + 1.2;
          self.puff(e.x, G - 20); self.sting("crunch"); self.bubble(e, "RATTLE RATTLE!", 1.4, "big");
          self.running.push(self.timedTask(e, function (el2) { if (el2 < 1.4) return false; if (e.alive) { self.setPose(e, "stand"); e.face = "proud"; self.bubble(e, "All my bones. Phew.", 1.6); } return true; }));
        }
        return done;
      }
    };
    var eat = EFFECTS.eat;
    EFFECTS.eat = {
      begin: function (c) {
        var e = c.e, t = c.target, self = c.self;
        if (t && t !== e && t.kind === "gingerbread house" && e.def.castaway && self.surprises()) {
          c.gingerbread = true;
          e.facing = t.x >= e.x ? 1 : -1; self.setPose(e, "eat"); e.face = "excited";
          self.sting("crunch"); self.spray("spark", e.x + e.facing * self.halfWidth(e), G - self.height(e) * 0.7, 4, 10, 20);
          return;
        }
        if (t && t !== e && t.def.mystery && LIKES_MYSTERY[e.kind] && self.surprises()) {
          c.likesIt = true;
          var cook = self.nearest(e, function (o) { return o.def.lunchLady && !o.hidden; });
          if (cook) self.running.push(self.timedTask(cook, function (el) { if (el < 1.4) return false; if (cook.alive) { cook.face = "proud"; self.bubble(cook, "Finally! Someone likes it.", 1.8); } return true; }));
        }
        eat.begin(c);
      },
      update: function (c, el, dt) {
        if (c.gingerbread) {
          if (el > 0.9 && !c.said) { c.said = true; c.self.bubble(c.e, "Saved! And delicious.", 1.8); c.e.face = "happy"; }
          if (el > 1.8) { c.self.setPose(c.e, "stand"); return true; }
          return false;
        }
        var done = eat.update(c, el, dt);
        if (done && c.likesIt && c.e.alive) c.self.bubble(c.e, "Yum!", 1.2);
        return done;
      }
    };
    var enter = EFFECTS.enter;
    EFFECTS.enter = {
      begin: function (c) {
        c.room = c.target || c.self.nearest(c.e, function (o) { return o.def.container; });
        enter.begin(c);
      },
      update: function (c, el, dt) {
        var done = enter.update(c, el, dt);
        var e = c.e, room = c.room, self = c.self;
        if (!done || !room || !room.alive || c.met || !self.surprises()) return done;
        c.met = true;
        if (e.kind === "unicorn" && room.kind === "mine") {
          var ores = self.entities.filter(function (o) { return o.alive && o.def.ore; });
          if (ores.length) {
            ores.forEach(function (o) { o.state.glowing = true; o.glowUntil = self.time + 1.2; self.spray("spark", o.x, G - self.height(o), 4, 20, 30); });
            self.sting("glitter");
            self.running.push(self.timedTask(e, function (el2) {
              if (el2 < 1.2) return false;
              ores.forEach(function (o) {
                if (!o.alive || !L.nouns.diamond) return;
                var gem = self.spawn({ type: "spawn", id: "diamond_" + (self.order++), kind: "diamond", parts: {}, scale: 1 });
                if (gem) { gem.x = o.x; gem.appearT = self.time; }
                self.puff(o.x, G - self.height(o) / 2); self.remove(o.id, "magic");
              });
              return true;
            }));
          }
        } else if (e.def.onlySays === "Ahem." && room.kind === "game world") {
          self.bubble(e, "Ahem.", 1.4);
          self.running.push(self.timedTask(e, function (el2) { if (el2 < 0.8) return false; self.running.push(self.freezeAll("PAUSED", 2.0)); return true; }));
        } else if (e.kind === "zombie" && room.kind === "classroom") {
          self.setPose(e, "sit"); e.face = "happy";
          self.running.push(self.timedTask(e, function (el2) {
            if (el2 < 0.6) return false;
            if (!c.asked) {
              c.asked = true;
              if (e.alive) { self.setPose(e, "wave"); e.handUpUntil = self.time + 1.6; self.bubble(e, "Braaains?", 1.6); }
              return false;
            }
            if (el2 < 1.8) return false;
            var teacher = self.nearest(e, function (o) { return (o.kind === "teacher" || o.def.sub || o.def.onlySays === "Ahem.") && !o.hidden; });
            if (teacher) { teacher.facing = e.x >= teacher.x ? 1 : -1; teacher.face = "grumpy"; self.bubble(teacher, "Not today.", 1.4); }
            return true;
          }));
        }
        return done;
      }
    };
    // the noob in the hole: the teacher has a question
    var fallIn = World.prototype.fallInHoleTask;
    World.prototype.fallInHoleTask = function (e, spot) {
      var self = this, task = fallIn.call(this, e, spot);
      if (e.def.clumsy && this.surprises()) {
        var teacher = this.nearest(e, function (o) { return (o.kind === "teacher" || o.def.sub) && !o.hidden; });
        if (teacher) this.running.push(this.timedTask(teacher, function (el) { if (el < 1.0) return false; if (teacher.alive) { teacher.facing = e.x >= teacher.x ? 1 : -1; self.bubble(teacher, "Did you read the instructions?", 2.0); } return true; }));
      }
      return task;
    };
  })();

  SM.World = World;
  SM.HALF_WIDTH = HALF_WIDTH;
  SM.HEIGHT = HEIGHT;
  SM.isCreature = isCreature;
  SM.HURT_LINES = HURT_LINES;
  SM.STOP_LINES = STOP_LINES;
  SM.HURT_VERBS = HURT_VERBS;
  SM.SAFE_LINE = SAFE_LINE;
  SM.EFFECTS = EFFECTS;
})();
