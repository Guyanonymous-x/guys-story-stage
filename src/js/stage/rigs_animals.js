// js/stage/rigs_animals.js: joints for birds, swimmers, crawlers, the
// octopus and the spider. Pure numbers, no drawing. Frame: base at (0,0),
// up is -y, forward is +x. Every result carries the joints as they end up
// on screen, plus "local" (the joints before the whole body turns or
// squashes) and "xf" (that turn and squash) for the drawing code.
(function () {
  var SM = globalThis.SM = globalThis.SM || {};
  SM.rigs = SM.rigs || {};
  SM.rigs.handPoints = SM.rigs.handPoints || {};

  // Shape of each species at scale 1. size is used only when the noun
  // does not give its own def.size. base always applies: it enlarges
  // shapes that would otherwise be too small to read on the stage.
  var SHAPES = {
    bird: {
      bird: { rx: 14, ry: 10, leg: 9, headR: 9, beak: 8, neck: 0, wing: 17, size: 1 },
      duck: { rx: 17, ry: 11, leg: 7, headR: 9, beak: 10, neck: 3, wing: 18, size: 1 },
      chicken: { rx: 15, ry: 12, leg: 9, headR: 8, beak: 7, neck: 2, wing: 15, size: 1 },
      rooster: { rx: 15, ry: 12, leg: 12, headR: 8, beak: 7, neck: 5, wing: 16, size: 1.1 },
      owl: { rx: 14, ry: 15, leg: 4, headR: 13, beak: 3, neck: 0, wing: 19, upright: true, size: 1 },
      penguin: { rx: 13, ry: 21, leg: 4, headR: 10, beak: 8, neck: 0, wing: 22, upright: true, size: 1 },
      eagle: { rx: 15, ry: 10, leg: 9, headR: 8, beak: 7, neck: 2, wing: 28, size: 1, base: 1.5 },
      parrot: { rx: 12, ry: 11, leg: 7, headR: 10, beak: 6, neck: 0, wing: 17, size: 1 },
      crow: { rx: 15, ry: 9, leg: 9, headR: 8, beak: 10, neck: 0, wing: 19, size: 1 },
      flamingo: { rx: 15, ry: 9, leg: 42, headR: 6, beak: 9, neck: 27, wing: 16, size: 1 }
    },
    swimmer: {
      fish: { len: 25, high: 12, y: 14, size: 1 },
      shark: { len: 27, high: 10, y: 14, size: 1.8 },
      whale: { len: 27, high: 16, y: 17, size: 3 },
      dolphin: { len: 27, high: 10, y: 14, size: 1.8 },
      seal: { len: 26, high: 11, y: 11, size: 1.5 }
    },
    crawler: {
      snake: { len: 90, thick: 10, headR: 8, amp: 5, hover: 0, size: 1 },
      worm: { len: 48, thick: 7, headR: 4.5, amp: 4, hover: 0, size: 1 },
      snail: { len: 30, thick: 7, headR: 5.5, amp: 0.5, hover: 0, size: 1 },
      bee: { len: 24, thick: 15, headR: 7, amp: 0.6, hover: 26, size: 1, base: 1.7 },
      butterfly: { len: 20, thick: 6, headR: 5.5, amp: 1, hover: 30, size: 1, base: 1.6 },
      ant: { len: 26, thick: 8, headR: 6, amp: 0.8, hover: 0, size: 1, base: 2 },
      bat: { len: 16, thick: 14, headR: 8, amp: 0.6, hover: 40, size: 1, base: 1.5 },
      ladybug: { len: 22, thick: 15, headR: 6, amp: 0.4, hover: 0, size: 1, base: 2 },
      crab: { size: 1 }
    },
    octopus: { octopus: { size: 1 } },
    spider: { spider: { size: 1 }, crab: { size: 1.1 } }
  };
  var FIRST = { bird: "bird", swimmer: "fish", crawler: "snake", octopus: "octopus", spider: "spider" };

  var RAD = Math.PI / 180;
  var sin = Math.sin, cos = Math.cos, max = Math.max, min = Math.min;

  function pt(x, y) { return { x: x, y: y }; }
  function polar(p, deg, len) { return { x: p.x + cos(deg * RAD) * len, y: p.y + sin(deg * RAD) * len }; }
  function swing(p, deg, len) { return { x: p.x + sin(deg * RAD) * len, y: p.y + cos(deg * RAD) * len }; }
  function about(p, c, deg) {
    var a = deg * RAD, x = p.x - c.x, y = p.y - c.y;
    return { x: c.x + x * cos(a) - y * sin(a), y: c.y + x * sin(a) + y * cos(a) };
  }

  // a pack creature is rigged like the core species it is drawn as
  function drawAs(e) {
    var def = e.def || {};
    return def.drawAs || (def.look && def.look.base) || e.kind;
  }
  function shapeOf(e) {
    var family = SHAPES[e.family] ? e.family : "bird";
    return SHAPES[family][e.kind] || SHAPES[family][drawAs(e)] || SHAPES[family][FIRST[family]];
  }
  function unit(e, shape) {
    var size = e.def && e.def.size !== undefined ? e.def.size : shape.size;
    return (e.scale || 1) * (size || 1) * (shape.base || 1);
  }

  function posture(family, e, t, P) {
    var tableFor = SM.poses && SM.poses[family];
    if (tableFor) {
      var fn = tableFor[e.pose] || tableFor.stand;
      if (fn) fn(P, e, t || 0);
    }
    return P;
  }
  function base(extra) {
    var P = { rot: 0, sx: 1, sy: 1, dx: 0, rise: 0, eyesClosed: false, mouthOpen: false };
    Object.keys(extra).forEach(function (k) { P[k] = extra[k]; });
    return P;
  }

  // turn, squash and lift the finished figure
  function finish(e, local, P, u, pivot, extra) {
    var xf = { dx: (P.dx || 0) * u, dy: -(P.rise || 0) * u + (e.y || 0), py: pivot * P.sy, rot: P.rot || 0, sx: P.sx, sy: P.sy };
    function move(p) {
      var q = about(pt(p.x * xf.sx, p.y * xf.sy), pt(0, xf.py), xf.rot);
      return pt(q.x + xf.dx, q.y + xf.dy);
    }
    function walk(v) {
      if (Array.isArray(v)) return v.map(walk);
      if (v && typeof v.x === "number") return move(v);
      return v;
    }
    var J = {};
    Object.keys(local).forEach(function (k) { J[k] = walk(local[k]); });
    Object.keys(extra).forEach(function (k) { J[k] = extra[k]; });
    J.local = local; J.xf = xf; J.u = u; J.P = P;
    return J;
  }

  // ---------- birds ----------

  SM.rigs.birdJoints = function (e, t) {
    t = t || 0;
    var s = shapeOf(e), u = unit(e, s);
    var P = posture("bird", e, t, base({ bodyTilt: 0, wingUp: -90, wingB: -90, legF: [0, 0], legB: [0, 0],
                                         headTurn: 0, bounce: 0, tuck: 0, tailWag: 0 }));
    // in the air without a flying pose: flap anyway
    if (e.y < -2 && e.pose !== "fly") { P.wingUp = P.wingB = sin(t * 12) * 80; P.tuck = max(P.tuck, 0.6); }
    var legLen = s.leg * u;
    var drop = legLen * 0.85 * (P.tuck || 0) * (e.y < -2 ? 0 : 1);
    var by = -(s.leg + s.ry * 0.9) * u + drop - (P.bounce || 0) * u;
    var body = pt(0, by);
    function tilt(p) { return about(p, body, P.bodyTilt); }
    var neck = tilt(s.upright ? pt(s.rx * 0.12 * u, by - s.ry * 0.72 * u) : pt(s.rx * 0.72 * u, by - s.ry * 0.45 * u));
    var headAt = pt(neck.x + s.headR * (s.upright ? 0.05 : 0.25) * u + s.neck * 0.12 * u, neck.y - (s.headR * 0.6 + s.neck) * u);
    var head = about(headAt, neck, P.headTurn);
    var beak = about(pt(head.x + (s.headR + s.beak) * u, head.y + 1.5 * u), head, P.headTurn * 0.6);
    var wingRoot = tilt(pt((s.upright ? -1 : -2) * u, by - s.ry * (s.upright ? 0.35 : 0.3) * u));
    // folded wings lie back along the body (down the side when upright)
    var folded = s.upright ? 108 : 172;
    var span = s.upright ? 270 - folded : 98;
    var lifted = (min(90, max(-90, P.wingUp)) + 90) / 180;
    var wingTip = polar(wingRoot, folded + lifted * span + P.bodyTilt, s.wing * u);
    var tail = tilt(polar(pt(-s.rx * 0.95 * u, by + (s.upright ? s.ry * 0.6 : 0) * u), 195 + (P.tailWag || 0) * 0.4, 7 * u));
    function leg(x, a) {
      var hip = pt(x * u, by + s.ry * 0.75 * u);
      var len = -hip.y > 1 ? -hip.y : 1;
      if (e.y < -2) len = legLen + s.ry * 0.2 * u;
      var foot = swing(hip, a[0], max(len, legLen * 0.6));
      foot.y -= max(0, a[1]) / 90 * legLen * 0.5;
      if (foot.y > 0) foot.y = 0;
      return { hip: hip, foot: foot };
    }
    var f = leg(s.upright ? 5 : 4, P.legF), b = leg(s.upright ? -4 : -3, P.legB);
    // a flamingo stands on one leg
    if (e.kind === "flamingo" && (e.pose === "stand" || e.pose === "sleep" || e.pose === "think")) {
      b.foot = pt(b.hip.x + 9 * u, b.hip.y + legLen * 0.45);
    }
    var local = { body: body, head: head, beak: beak, wingRoot: wingRoot, wingTip: wingTip,
                  legF: f.hip, legB: b.hip, footF: f.foot, footB: b.foot, tail: tail, neck: neck };
    return finish(e, local, P, u, by, { headR: s.headR * u, rx: s.rx * u, ry: s.ry * u, shape: s });
  };

  // ---------- swimmers ----------

  SM.rigs.swimmerJoints = function (e, t) {
    t = t || 0;
    var s = shapeOf(e), u = unit(e, s);
    var P = posture("swimmer", e, t, base({ tailWag: 0, bodyTilt: 0, finFlap: 0, finB: 0 }));
    var cy = -s.y * u - 2 * u;
    var c = pt(0, cy);
    function tilt(p) { return about(p, c, P.bodyTilt); }
    var wag = (P.tailWag || 0) * 0.8 + 4 * sin(t * 4);
    var tailBase = tilt(pt(-s.len * 0.72 * u, cy));
    var tailTip = polar(tailBase, 180 - wag + P.bodyTilt, s.len * 0.45 * u);
    var local = {
      body: c,
      nose: tilt(pt(s.len * u, cy)),
      tailBase: tailBase,
      tailTip: tailTip,
      finTop: tilt(pt(-s.len * 0.2 * u, cy - (s.high + 8) * u)),
      finBottom: tilt(polar(pt(s.len * 0.15 * u, cy + s.high * 0.6 * u), 140 - (P.finFlap || 0), s.high * 1.1 * u)),
      eye: tilt(pt(s.len * 0.55 * u, cy - s.high * 0.25 * u))
    };
    return finish(e, local, P, u, cy, { len: s.len * u, high: s.high * u, shape: s });
  };

  // ---------- crawlers ----------

  var SEGMENTS = 10;
  SM.rigs.crawlerJoints = function (e, t) {
    t = t || 0;
    // a crab listed as a crawler still has eight legs and claws
    if (drawAs(e) === "crab") return SM.rigs.spiderJoints(e, t);
    var s = shapeOf(e), u = unit(e, s);
    var P = posture("crawler", e, t, base({ wave: 0.25, lift: 0, curl: 0, dip: 0, bodyTilt: 0, wingUp: 0 }));
    var moving = e.pose === "walk" || e.pose === "run" || e.pose === "swim" || e.pose === "crawl" || e.pose === "climb" || e.pose === "dance";
    var ph = e.phase ? e.phase : t * (moving ? 6 : 2);
    var hover = s.hover;
    if (e.pose === "sleep" || e.pose === "sit" || e.pose === "hide" || e.pose === "melt" || e.pose === "crawl") hover = 0;
    else if (hover) hover += 3 * sin(t * 4);
    if (!s.hover && (e.pose === "fly" || e.pose === "float")) hover = 0;
    var points = [];
    var i, k, x, y;
    var len = s.len * u, th = s.thick * u;
    for (i = 0; i < SEGMENTS; i++) {
      k = i / (SEGMENTS - 1);
      x = len * (0.5 - k);
      y = -th / 2 - (1 + sin(ph - i * 0.9)) * s.amp * u * P.wave;
      // head up at the front, or nose down
      var front = max(0, 1 - i / 4);
      y -= (P.lift || 0) * front * front * u * (s.len > 40 ? 1 : 0.4);
      y += (P.dip || 0) * front * u;
      if (P.curl > 0) {
        // wind into a flat coil
        var a = k * Math.PI * 2.4;
        var r = len * 0.2 * (1 - k * 0.45);
        x = x * (1 - P.curl) + (cos(a) * r) * P.curl;
        y = y * (1 - P.curl) + (-th / 2 - len * 0.1 + sin(a) * r * 0.5) * P.curl;
      }
      points.push(about(pt(x, y), pt(0, -th / 2), P.bodyTilt * (s.len > 40 ? 0.25 : 1)));
    }
    var head = pt(points[0].x, points[0].y - max(0, s.headR - s.thick / 2) * u);
    var lifted = -hover * u;
    points = points.map(function (p) { return pt(p.x, p.y + lifted); });
    head = pt(head.x, head.y + lifted);
    var local = { points: points, head: head };
    return finish(e, local, P, u, -th / 2 + lifted, { headR: s.headR * u, len: len, thick: th, hover: hover, shape: s });
  };

  // ---------- octopus ----------

  SM.rigs.octopusJoints = function (e, t) {
    t = t || 0;
    var s = shapeOf(e), u = unit(e, s);
    var P = posture("octopus", e, t, base({ bodyTilt: 0, headTurn: 0, raiseF: 0, raiseB: 0, wave: 0.25, cycle: 0, curl: 0, reach: 0 }));
    var head = about(pt(0, -32 * u), pt(0, -18 * u), P.bodyTilt + (P.headTurn || 0) * 0.4);
    var arms = [];
    var ph = P.cycle || t * 3;
    for (var i = 0; i < 8; i++) {
      var side = (i - 3.5) / 3.5;
      var p0 = pt(side * 13 * u, -20 * u + Math.abs(side) * -2 * u);
      var w = sin(ph + i * 1.7) * 6 * P.wave + sin(t * 2 + i) * 1.5;
      var p1 = pt(side * 24 * u + w * 0.5 * u, (-9 - Math.abs(w) * 0.5) * u);
      var p2 = pt(side * (30 - 14 * P.curl) * u + w * u, (-3 - 10 * P.curl - max(0, w) * 0.8) * u);
      var raise = i === 7 ? P.raiseF : i === 0 ? P.raiseB : 0;
      if (raise > 0) {
        var dirn = i === 7 ? 1 : -1;
        var up = -20 + raise * 100;
        p1 = pt(p0.x + dirn * cos(up * RAD * 0.5) * 17 * u, p0.y - sin(up * RAD * 0.5) * 17 * u);
        p2 = pt(p1.x + dirn * cos(up * RAD) * 17 * u + w * 0.4 * u, p1.y - sin(up * RAD) * 17 * u);
      }
      if (i >= 6 && P.reach > 0) p2 = pt(p2.x + 9 * P.reach * u, p2.y - 10 * P.reach * u);
      if (p2.y > 0) p2.y = 0;
      if (p1.y > -2 * u) p1.y = -2 * u;
      arms.push([p0, p1, p2]);
    }
    return finish(e, { head: head, arms: arms }, P, u, -24 * u, { headR: 18 * u, shape: s });
  };

  // ---------- spider (and crab) ----------

  SM.rigs.spiderJoints = function (e, t) {
    t = t || 0;
    var s = shapeOf(e), u = unit(e, s);
    var P = posture("spider", e, t, base({ bodyTilt: 0, headTurn: 0, raiseF: 0, raiseB: 0, stride: 0, cycle: 0, tuck: 0, reach: 0 }));
    var drop = 6 * (P.tuck || 0);
    // a crab on its back needs lifting so its eye stalks stay above ground
    if (drawAs(e) === "crab" && P.rot === 180) P.rise += 8;
    var cy = -(11 - drop * 0.7) * u;
    var centre = pt(0, cy);
    function tilt(p) { return about(p, centre, P.bodyTilt); }
    var body = tilt(pt(-6 * u, cy - u));
    var head = about(tilt(pt(7 * u, cy + u)), centre, (P.headTurn || 0) * 0.3);
    var legs = [];
    var ph = P.cycle || 0;
    var spread = [-24, -20, -16, -12, 12, 16, 20, 24];
    var bend = [12, 15, 17, 19, 19, 17, 15, 12];
    for (var i = 0; i < 8; i++) {
      // two groups of four take turns
      var beat = ph + (i % 2) * Math.PI;
      var step = sin(beat) * 5 * P.stride;
      var up = max(0, cos(beat)) * 5 * P.stride;
      var hip = tilt(pt((i - 3.5) * 1.4 * u, cy + u));
      var foot = pt((spread[i] * (1 - 0.3 * P.tuck) + step) * u, -up * u);
      var knee = pt((spread[i] * (0.74 - 0.1 * P.tuck) + step * 0.5) * u, cy - (bend[i] - drop * 1.6) * u - up * 0.6 * u);
      var raise = i === 7 ? P.raiseF : i === 0 ? P.raiseB : 0;
      if (raise > 0) {
        var dirn = i === 7 ? 1 : -1;
        knee = pt(knee.x + dirn * 3 * raise * u, knee.y - 7 * raise * u);
        foot = pt(foot.x + dirn * 5 * raise * u, foot.y - (26 * raise) * u);
      }
      if (i === 7 && P.reach > 0) foot = pt(foot.x + 6 * P.reach * u, foot.y - 12 * P.reach * u);
      legs.push([hip, knee, foot]);
    }
    return finish(e, { body: body, head: head, legs: legs }, P, u, cy, { bodyR: 9.5 * u, headR: 7 * u, shape: s });
  };

  // ---------- where held things go ----------

  function onStage(e, p) {
    var G = (SM.STAGE && SM.STAGE.GROUND) || 330;
    return { x: e.x + (e.facing || 1) * p.x, y: G + p.y };
  }
  SM.rigs.handPoints.bird = function (e, t) { return onStage(e, SM.rigs.birdJoints(e, t).beak); };
  SM.rigs.handPoints.swimmer = function (e, t) { return onStage(e, SM.rigs.swimmerJoints(e, t).nose); };
  SM.rigs.handPoints.crawler = function (e, t) {
    var J = SM.rigs.crawlerJoints(e, t);
    return onStage(e, { x: J.head.x + J.headR, y: J.head.y });
  };
  SM.rigs.handPoints.octopus = function (e, t) { return onStage(e, SM.rigs.octopusJoints(e, t).arms[7][2]); };
  SM.rigs.handPoints.spider = function (e, t) { return onStage(e, SM.rigs.spiderJoints(e, t).legs[7][2]); };

  // Half width and height of the standing animal at its current scale,
  // for the engine to use in place of its family-wide numbers.
  var BOX = { snake: [46, 16], worm: [26, 10], snail: [18, 24], bee: [16, 45], butterfly: [20, 55], ant: [16, 18],
              bat: [28, 62], ladybug: [14, 17], fish: [30, 30], seal: [30, 26], shark: [30, 30], whale: [32, 38],
              dolphin: [30, 28], octopus: [32, 50], spider: [24, 22], crab: [24, 22] };
  SM.rigs.animalSize = function (e) {
    var s = shapeOf(e), u = unit(e, s), box;
    if (e.family === "bird") box = [s.rx + 6, s.leg + s.ry * 1.7 + s.neck + s.headR * 1.4];
    else box = BOX[e.kind] || BOX[drawAs(e)] || BOX[FIRST[e.family]] || [20, 30];
    return { hw: box[0] * u, h: box[1] * u };
  };
  SM.rigs.ANIMAL_SHAPES = SHAPES;
})();
