// The world engine: entities on the stage, the rules, and the tasks that
// carry out commands over time. Knows nothing about drawing.
(function () {
  var SM = globalThis.SM = globalThis.SM || {};
  var L = SM.lexicon, C = SM.colours;
  SM.STAGE = SM.STAGE || { W: 960, H: 420, GROUND: 330 };
  var W = SM.STAGE.W;

  var HALF_WIDTH = { biped: 24, quadruped: 40, apple: 14, ball: 16, box: 24, rock: 24, flower: 14,
                     tree: 52, house: 72, fence: 62, sun: 30, cloud: 40 };
  var HEIGHT = { box: 36, rock: 28, house: 95, fence: 46, tree: 170, apple: 26, ball: 30, flower: 60, sun: 56, cloud: 44 };

  // People, animals and monsters are creatures: nobody eats them, they
  // only say OUCH, as in 1982. Everything else can be eaten.
  function isCreature(def) { return !!(def.person || def.animal || def.monster); }

  // What a creature says when something tries to hurt it (Dave, 2026-12-30):
  // OUCH as in 1982, or a line a child can take to heart.
  var HURT_LINES = ["OUCH!", "That is not nice.", "That hurts.", "STOP.", "OUCH!"];
  // Or the creature sees it coming, holds up a hand and stops it first.
  var STOP_LINES = ["Do not do that!", "Do not do that!", "STOP."];
  function pick(list, rnd) { return list[Math.floor(rnd() * list.length)]; }
  var SLOTS = [200, 520, 360, 700, 110, 620, 450, 800, 270, 880, 560, 60, 740, 330];
  var SPEED = { walk: 120, run: 260, hop: 150 };

  function World() { this.reset(); }

  // chance; tests replace it
  World.prototype.random = function () { return Math.random(); };

  World.prototype.reset = function () {
    this.entities = [];
    this.queue = [];
    this.running = [];
    this.particles = [];
    this.bubbles = [];
    this.time = 0;
    this.order = 0;
    this.onSentence = null;
    this.notes = [];
  };

  World.prototype.get = function (id) {
    for (var i = 0; i < this.entities.length; i++) if (this.entities[i].id === id && this.entities[i].alive) return this.entities[i];
    return null;
  };

  // most recently touched first; the shape the parser expects
  World.prototype.alive = function () {
    return this.entities.filter(function (e) { return e.alive; })
      .sort(function (a, b) { return b.lastTouched - a.lastTouched; })
      .map(function (e) {
        return { id: e.id, kind: e.kind, gender: e.def.gender, person: !!e.def.person, animal: !!e.def.animal,
                 scale: e.scale, group: e.group };
      });
  };

  // Sizes of the rig families at scale 1, half width and height.
  var RIG_SIZE = { biped: [24, 135], quadruped: [40, 72], bird: [18, 40], swimmer: [28, 30],
                   crawler: [40, 14], octopus: [30, 50], spider: [24, 20] };
  function spriteDims(kind) { return SM.spriteDims && SM.spriteDims[kind]; }
  World.prototype.halfWidth = function (e) {
    var base = HALF_WIDTH[e.kind] || (RIG_SIZE[e.family] ? RIG_SIZE[e.family][0] : 0);
    if (!base) { var dims = spriteDims(e.kind); base = dims && dims.hw ? dims.hw : 20; }
    return base * e.scale * (e.def && e.def.widthMul || 1);
  };
  World.prototype.height = function (e) {
    if (e.family === "biped") return 135 * e.scale * (e.def.heightMul || 1);
    if (RIG_SIZE[e.family]) return RIG_SIZE[e.family][1] * e.scale * (e.def.heightMul || 1);
    var base = HEIGHT[e.kind];
    if (!base) { var dims = spriteDims(e.kind); base = dims && dims.h ? dims.h : 30; }
    return base * e.scale;
  };

  World.prototype.place = function (e) {
    var self = this;
    if (e.family === "sky") {
      var skies = this.entities.filter(function (o) { return o.alive && o.family === "sky" && o !== e; });
      e.x = e.kind === "sun" ? 860 : 160 + skies.length * 120;
      e.skyY = e.kind === "sun" ? 70 : 60 + (skies.length % 2) * 30;
      return;
    }
    var others = this.entities.filter(function (o) { return o.alive && o !== e && o.family !== "sky" && !o.heldBy; });
    var hw = this.halfWidth(e);
    for (var i = 0; i < SLOTS.length; i++) {
      var x = SLOTS[i];
      var free = true;
      for (var j = 0; j < others.length; j++) {
        if (Math.abs(others[j].x - x) < hw + self.halfWidth(others[j]) + 18) { free = false; break; }
      }
      if (free) { e.x = x; e.facing = x > W / 2 ? -1 : 1; return; }
    }
    e.x = 80 + Math.random() * (W - 160);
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
      if (!base) {
        var d = names[part];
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
      e.present[part] = !!(names[part] || spec.present || spec.colour);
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
            blinkUntil: 0, eatK: 0, onTop: null };
      this.entities.push(e);
      e.scale = cmd.scale || 1;
      this.place(e);
    }
    this.applySpec(e, cmd);
    return e;
  };

  World.prototype.applySpec = function (e, cmd) {
    var self = this;
    if (cmd.parts) {
      Object.keys(cmd.parts).forEach(function (p) {
        var s = cmd.parts[p];
        var cur = e.specs[p] || {};
        if (s.colour) cur.colour = s.colour;
        if (s.shade) cur.shade = s.shade;
        if (s.present) cur.present = true;
        e.specs[p] = cur;
      });
    }
    if (cmd.scale && cmd.type === "set") e.scale = cmd.scale;
    else if (cmd.scale && cmd.scale !== 1) e.scale = cmd.scale;
    if (cmd.face) e.face = cmd.face;
    this.recolour(e);
    e.lastTouched = this.order++;
  };

  World.prototype.remove = function (id) {
    var e = this.get(id);
    if (!e) return;
    e.alive = false;
    if (e.held) { var h = this.get(e.held); if (h) h.heldBy = null; }
    if (e.heldBy) { var o = this.get(e.heldBy); if (o && o.held === id) o.held = null; }
  };

  World.prototype.bubble = function (e, text, seconds, size) {
    this.bubbles.push({ id: e.id, text: text, until: this.time + (seconds || 1.6), born: this.time, size: size || "normal" });
    if (this.onBubble) this.onBubble(e, text);
  };

  World.prototype.hearts = function (x, y, n) {
    for (var i = 0; i < (n || 4); i++) {
      this.particles.push({ kind: "heart", x: x + (Math.random() - 0.5) * 20, y: y - Math.random() * 10,
                            vx: (Math.random() - 0.5) * 20, vy: -30 - Math.random() * 25, life: 1.4, age: 0 });
    }
  };

  World.prototype.puff = function (x, y) {
    for (var i = 0; i < 8; i++) {
      var a = Math.random() * Math.PI * 2;
      this.particles.push({ kind: "puff", x: x, y: y, vx: Math.cos(a) * 40, vy: Math.sin(a) * 40 - 10, life: 0.7, age: 0 });
    }
  };

  // ---------- commands and tasks ----------

  // Apply an instant command now (spawn, set, remove). Others are queued.
  World.prototype.apply = function (cmd) {
    switch (cmd.type) {
      case "spawn": return this.spawn(cmd);
      case "set": { var e = this.get(cmd.id); if (e) this.applySpec(e, cmd); return e; }
      case "remove": this.remove(cmd.id); return null;
    }
    return null;
  };

  World.prototype.enqueue = function (commands) {
    var self = this;
    commands.forEach(function (c) { self.queue.push(c); });
  };

  World.prototype.busy = function () { return this.running.length > 0 || this.queue.length > 0; };

  World.prototype.baseline = function (e) {
    return e.family === "sky" ? (e.skyY || 70) : SM.STAGE.GROUND;
  };

  World.prototype.setPose = function (e, pose) {
    if (e.pose === pose) return;
    if (SM.rigs && e.family === "biped") {
      e.blendFrom = SM.rigs.bipedJoints(e, this.time).P;
      e.blendK = 0;
      e.blend = true;
    } else if (SM.rigs && e.family !== "quadruped") {
      e.blendFrom = SM.rigs.propPose(e, this.time);
      e.blendK = 0;
      e.blend = true;
    }
    e.pose = pose;
    if (pose !== "walk" && pose !== "run" && pose !== "hop") e.phase = 0;
  };

  World.prototype.startTask = function (cmd) {
    var self = this;
    if (cmd.type === "parallel") {
      cmd.items.forEach(function (c) { self.startTask(c); });
      return;
    }
    if (cmd.type === "mark") { if (this.onSentence) this.onSentence(cmd.sentence); return; }
    if (cmd.type === "spawn" || cmd.type === "set" || cmd.type === "remove") { this.apply(cmd); return; }
    var e = this.get(cmd.id);
    if (!e) return;
    e.lastTouched = this.order++;
    if (cmd.face) e.face = cmd.face;
    // once a thing acts, it is alive: from then on it has a face
    e.animate = true;
    var task = null;
    if (cmd.type === "move") task = this.makeMove(e, cmd);
    else if (cmd.type === "act") task = this.makeAct(e, cmd);
    if (task) this.running.push(task);
  };

  World.prototype.standingX = function (e, target, prep) {
    var side = prep === "behind" ? -1 : 1;
    var gap = this.halfWidth(target) + this.halfWidth(e) + 4;
    if (prep === "on" || prep === "onto" || prep === "in" || prep === "into" || prep === "under") return target.x;
    // a thing in the sky is reached by standing under it
    if (target.family === "sky" && e.family !== "sky") return target.x;
    var dirn = target.x >= e.x ? 1 : -1;
    return target.x - dirn * gap * side;
  };

  World.prototype.makeMove = function (e, cmd) {
    var self = this;
    var gait = cmd.gait || "walk";
    var speed = (SPEED[gait] || 120) * (cmd.speed || 1) * Math.sqrt(e.scale);
    var target = cmd.to && cmd.to.target ? this.get(cmd.to.target) : null;
    var prep = cmd.to && cmd.to.prep;
    var goalX = null;
    if (!target) {
      if (cmd.to && cmd.to.home) {
        var home = this.entities.filter(function (o) { return o.alive && o.kind === "house"; })[0];
        if (home) { target = home; prep = "to"; }
      }
    }
    if (!target) {
      var d = cmd.to && cmd.to.dir;
      if (d === "away") goalX = e.x > W / 2 ? W - 40 : 40;
      else if (d === "back") goalX = e.x - e.facing * 160;
      else if (d === "around") goalX = e.x + e.facing * 120;
      else goalX = e.x + e.facing * 170;
      goalX = Math.max(40, Math.min(W - 40, goalX));
    }
    if (e.pose === "sit" || e.pose === "sleep") this.setPose(e, "stand");
    if (e.onTop) e.onTop = null;
    // a thing being carried wriggles free before it goes anywhere
    if (e.heldBy) this.release(e);
    var fixedSide = null;
    return {
      e: e,
      update: function (dt) {
        var tx;
        if (target) {
          if (!target.alive) return true;
          if (fixedSide === null) fixedSide = target.x >= e.x ? 1 : -1;
          tx = self.standingX(e, target, prep);
          var under = target.family === "sky" && e.family !== "sky";
          if (!under && prep !== "on" && prep !== "onto" && prep !== "in" && prep !== "into" && prep !== "under") {
            tx = target.x - fixedSide * (self.halfWidth(target) + self.halfWidth(e) + 4) * (prep === "behind" ? -1 : 1);
          }
        } else tx = goalX;
        var dx = tx - e.x;
        if (Math.abs(dx) < 3) {
          e.x = tx;
          self.setPose(e, "stand");
          e.y = 0;
          if (target && (prep === "on" || prep === "onto") && target.family !== "sky" && target.onTop !== e.id) { e.onTop = target.id; }
          if (target && (prep === "in" || prep === "into") && target.def.container) { e.inside = target.id; }
          else e.inside = null;
          e.facing = target ? (target.x >= e.x ? 1 : -1) : e.facing;
          if (target && Math.abs(target.x - e.x) < 2) e.facing = fixedSide || e.facing;
          return true;
        }
        e.facing = dx > 0 ? 1 : -1;
        if (e.pose !== gait) self.setPose(e, gait);
        var step = Math.min(Math.abs(dx), speed * dt);
        e.x += Math.sign(dx) * step;
        e.phase += dt * speed / (gait === "run" ? 28 : 22);
        if (gait === "hop") e.y = -Math.abs(Math.sin(e.phase * 0.6)) * 22 * e.scale;
        return false;
      }
    };
  };

  // Let go of a carried thing: it lands on the ground beside its carrier.
  World.prototype.release = function (e) {
    var holder = this.get(e.heldBy);
    if (holder && holder.held === e.id) holder.held = null;
    e.heldBy = null;
    e.overhead = false;
    e.heldY = undefined;
    if (holder) e.x = Math.max(30, Math.min(W - 30, holder.x + holder.facing * (this.halfWidth(holder) + this.halfWidth(e) + 6)));
    e.y = 0;
  };

  World.prototype.needsApproach = function (e, target) {
    var gap = this.halfWidth(target) + this.halfWidth(e) + 10;
    return Math.abs(target.x - e.x) > gap;
  };

  World.prototype.makeAct = function (e, cmd) {
    var self = this;
    var target = cmd.target ? this.get(cmd.target) : null;
    var verb = cmd.verb;
    var def = L.verbs[verb] || {};
    var approach = null;
    if (target && (def.needsObject || cmd.prep) && this.needsApproach(e, target)) {
      approach = this.makeMove(e, { gait: "walk", to: { target: target.id, prep: cmd.prep && cmd.prep !== "on" ? cmd.prep : "to" }, speed: cmd.speed });
    }
    var phase = approach ? "approach" : "act";
    var t0 = null;
    var done = false;
    var speedMul = cmd.speed || 1;
    // A creature about to be hurt may stop it first: hand up, "Do not do
    // that!", and the attacker halts short. Decided now, played out below.
    var hurts = verb === "eat" && target && target !== e && isCreature(target.def);
    var stopsIt = hurts && self.random() < 0.5;
    var stopped = false;
    function stopIt() {
      stopped = true;
      verb = "stopped";
      self.setPose(e, "stand");
      e.face = "sad";
      target.facing = e.x >= target.x ? 1 : -1;
      if (target.pose === "sit" || target.pose === "sleep") target.onTop = null;
      self.setPose(target, "stop");
      self.bubble(target, pick(STOP_LINES, self.random), 2.0);
      target.stopUntil = self.time + 1.6;
      phase = "act";
      t0 = self.time;
    }
    function begin() {
      t0 = self.time;
      if (stopsIt && !stopped && target.alive) { stopIt(); return; }
      if (target && target.alive && Math.abs(target.x - e.x) > 2) e.facing = target.x >= e.x ? 1 : -1;
      switch (verb) {
        case "jump": self.setPose(e, "jump"); break;
        case "dance": self.setPose(e, "dance"); break;
        case "wave": self.setPose(e, "wave"); break;
        case "sit":
          if (target && (cmd.prep === "on" || cmd.prep === "onto") && target.family !== "sky" && target.onTop !== e.id) e.onTop = target.id;
          self.setPose(e, "sit"); break;
        case "stand": e.onTop = null; self.setPose(e, "stand"); break;
        case "sleep": self.setPose(e, "sleep"); e.face = "neutral"; break;
        case "eat":
          if (!target || !target.alive || target === e) { done = true; break; }
          self.setPose(e, "eat");
          if (isCreature(target.def)) {
            self.bubble(target, pick(HURT_LINES, self.random), 1.8);
            target.blinkUntil = self.time + 1.0;
            target.face = "surprised";
          }
          break;
        case "hug":
          // both turn to each other and wrap their arms round
          if (!target || !target.alive || target === e) { done = true; break; }
          self.setPose(e, "hug");
          if (!target.heldBy && target.pose !== "sleep") {
            target.facing = e.x >= target.x ? 1 : -1;
            if (Math.abs(target.x - e.x) < 2) target.facing = -e.facing;
            self.setPose(target, "hug");
          }
          target.face = "happy";
          self.hearts((e.x + target.x) / 2, Math.min(self.baseline(e) - self.height(e) * 0.8, self.baseline(target) - self.height(target) * 0.8), 5);
          break;
        case "pick up":
          // anything can pick up anything; a thing bigger than its holder
          // is lifted overhead
          if (!target || !target.alive || target === e || target.held === e.id) { done = true; break; }
          self.setPose(e, "bend");
          break;
        case "put down":
          // put down X only works when X is what it is holding
          if (target && target !== e && e.held !== target.id) {
            if (target.heldBy === e.id) break;
            if (e.heldBy === target.id) self.bubble(e, "I am not holding the " + target.kind + "!", 1.8);
            else if (e.held) self.bubble(e, "I am holding the " + self.get(e.held).kind + ".", 1.8);
            else self.bubble(e, "I am not holding the " + target.kind + ".", 1.8);
            done = true; break;
          }
          if (!e.held) { self.bubble(e, "My hands are empty.", 1.6); done = true; break; }
          self.setPose(e, "bend");
          break;
        default: done = true;
      }
    }
    if (phase === "act") begin();
    return {
      e: e,
      update: function (dt) {
        if (phase === "approach") {
          if (stopsIt && target.alive && Math.abs(target.x - e.x) <= self.halfWidth(target) + self.halfWidth(e) + 70) { stopIt(); return false; }
          if (approach.update(dt)) { phase = "act"; begin(); }
          return false;
        }
        if (done) return true;
        var el = (self.time - t0) * speedMul;
        switch (verb) {
          case "stopped":
            if (el > 1.6) { if (target.alive && target.pose === "stop") self.setPose(target, "stand"); return true; }
            return false;
          case "jump": {
            var T = 0.75, k = Math.min(1, el / T);
            e.y = -4 * 70 * e.scale * k * (1 - k);
            if (k >= 1) { e.y = 0; self.setPose(e, "stand"); return true; }
            return false;
          }
          case "dance": if (el > 2.0) { self.setPose(e, "stand"); return true; } return false;
          case "wave": if (el > 1.3) { self.setPose(e, "stand"); return true; } return false;
          case "sit": return el > 0.4;
          case "stand": return el > 0.3;
          case "sleep": return el > 1.0;
          case "eat": {
            if (!target.alive) { self.setPose(e, "stand"); return true; }
            var protectedOne = isCreature(target.def);
            var T2 = protectedOne ? 1.0 : 1.3;
            var k2 = Math.min(1, el / T2);
            if (!protectedOne) {
              target.eatK = k2;
              var hp = SM.rigs ? SM.rigs.handPoint(e, self.time) : { x: e.x, y: SM.STAGE.GROUND - 40 };
              target.x += (hp.x - target.x) * Math.min(1, dt * 6);
              target.eatY = hp.y;
              if (target.heldBy) { var holder0 = self.get(target.heldBy); if (holder0 && holder0 !== e) holder0.held = null; target.heldBy = null; }
            }
            if (k2 >= 1) {
              if (!protectedOne) { self.puff(target.x, target.eatY || (SM.STAGE.GROUND - 30 * target.scale)); self.remove(target.id); }
              self.setPose(e, "stand");
              e.face = "happy";
              return true;
            }
            return false;
          }
          case "hug":
            if (el > 1.4) {
              self.setPose(e, "stand"); e.face = "happy";
              if (target.alive && target.pose === "hug") self.setPose(target, "stand");
              return true;
            }
            return false;
          case "pick up":
            if (el > 0.45) {
              if (target.alive) {
                if (target.heldBy) { var other = self.get(target.heldBy); if (other) other.held = null; }
                if (e.held && e.held !== target.id) { var old = self.get(e.held); if (old) { old.heldBy = null; old.x = e.x - e.facing * (self.halfWidth(e) + 10); } }
                e.held = target.id; target.heldBy = e.id; target.onTop = null; target.inside = null;
                target.overhead = self.height(target) > self.height(e) * 0.9 || target.family === "scenery";
                if (target.pose !== "stand") self.setPose(target, "stand");
              }
              self.setPose(e, "stand");
              return true;
            }
            return false;
          case "put down":
            if (el > 0.4) {
              var held = self.get(e.held);
              if (held) self.release(held);
              e.held = null;
              self.setPose(e, "stand");
              return true;
            }
            return false;
        }
        return true;
      }
    };
  };

  World.prototype.update = function (dt) {
    var self = this;
    this.time += dt;
    // start the next command when nothing is running
    while (this.running.length === 0 && this.queue.length) {
      this.startTask(this.queue.shift());
    }
    this.running = this.running.filter(function (task) { return !task.update(dt); });
    // held things follow hands; blends advance
    this.entities.forEach(function (e) {
      if (!e.alive) return;
      if (e.blend) { e.blendK = Math.min(1, (e.blendK || 0) + dt / 0.28); if (e.blendK >= 1) e.blend = false; }
      if (e.heldBy) {
        var holder = self.get(e.heldBy);
        if (!holder) { e.heldBy = null; return; }
        var hp;
        if (e.overhead) hp = { x: holder.x, y: self.baseline(holder) - self.height(holder) - 4 + (holder.y || 0) };
        else hp = SM.rigs ? SM.rigs.handPoint(holder, self.time) : { x: holder.x, y: SM.STAGE.GROUND - 40 };
        e.x = hp.x;
        e.heldY = hp.y;
        e.facing = holder.facing;
      }
      // things on top ride along with whatever they sit on
      if (e.onTop) {
        var base = self.get(e.onTop);
        if (!base || base.heldBy === e.id || base.onTop === e.id) e.onTop = null;
        else { e.x = base.x; e.facing = base.pose === "walk" || base.pose === "run" || base.pose === "hop" ? base.facing : e.facing; }
      }
      if (e.kind === "cloud") { e.x += dt * 6; if (e.x > W + 60) e.x = -60; }
    });
    this.particles.forEach(function (p) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.kind === "heart") p.vy -= 10 * dt; });
    this.particles = this.particles.filter(function (p) { return p.age < p.life; });
    this.bubbles = this.bubbles.filter(function (b) { return b.until > self.time; });
  };

  SM.World = World;
  SM.HALF_WIDTH = HALF_WIDTH;
  SM.HEIGHT = HEIGHT;
  SM.isCreature = isCreature;
  SM.HURT_LINES = HURT_LINES;
  SM.STOP_LINES = STOP_LINES;
})();
