// js/stage/draw_animals.js: draws the four-legged animals, birds,
// swimmers, crawlers, the octopus and the spider as paper cutouts.
(function () {
  var SM = globalThis.SM = globalThis.SM || {};
  SM.drawCharacter = SM.drawCharacter || {};

  var RAD = Math.PI / 180;
  var sin = Math.sin, cos = Math.cos, max = Math.max, min = Math.min;
  var DARK = "#2b2b2b", WHITE = "#f7f6f1", PINK = "#f2a3b3", HORN = "#efe0bd", HOOF = "#4a3f38";

  // mix a #rrggbb colour with another, k from 0 to 1
  function mix(a, b, k) {
    function part(hex, i) {
      var v = parseInt(String(hex).slice(1 + i * 2, 3 + i * 2), 16);
      return isFinite(v) ? v : 140;
    }
    var out = "#";
    for (var i = 0; i < 3; i++) {
      var v = Math.round(part(a, i) * (1 - k) + part(b, i) * k);
      out += (v < 16 ? "0" : "") + v.toString(16);
    }
    return out;
  }
  function light(hex, k) { return mix(hex, "#ffffff", k === undefined ? 0.45 : k); }
  function dark(hex, k) { return mix(hex, "#000000", k === undefined ? 0.2 : k); }

  function pt(x, y) { return { x: x, y: y }; }
  function polar(p, deg, len) { return { x: p.x + cos(deg * RAD) * len, y: p.y + sin(deg * RAD) * len }; }
  function swing(p, deg, len) { return { x: p.x + sin(deg * RAD) * len, y: p.y + cos(deg * RAD) * len }; }
  function turn(p, c, deg) {
    var a = deg * RAD, x = p.x - c.x, y = p.y - c.y;
    return { x: c.x + x * cos(a) - y * sin(a), y: c.y + x * sin(a) + y * cos(a) };
  }

  function D() { return SM.draw; }
  function limb(ctx, a, b, w, c) { D().limb(ctx, a, b, max(0.5, w), c); }
  function disc(ctx, x, y, r, c, noEdge) { D().disc(ctx, x, y, max(0.3, r), c, noEdge); }
  function poly(ctx, pts, c, noEdge) { D().poly(ctx, pts, c, noEdge); }
  function tri(ctx, a, b, c, colour, noEdge) { poly(ctx, [a, b, c], colour, noEdge); }
  // an ellipse that can be turned, as a cutout
  function oval(ctx, x, y, rx, ry, deg, colour, noEdge) {
    var pts = [];
    for (var i = 0; i < 20; i++) {
      var a = i / 20 * Math.PI * 2;
      pts.push(turn(pt(x + cos(a) * rx, y + sin(a) * ry), pt(x, y), deg || 0));
    }
    poly(ctx, pts, colour, noEdge);
  }
  function chain(ctx, pts, w0, w1, colour) {
    for (var i = 0; i < pts.length - 1; i++) {
      var k = pts.length > 2 ? i / (pts.length - 2) : 0;
      limb(ctx, pts[i], pts[i + 1], w0 + (w1 - w0) * k, colour);
    }
  }
  function line(ctx, pts, width, colour) {
    ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath();
    pts.forEach(function (p, i) { if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); });
    ctx.stroke();
  }
  function face(ctx, x, y, r, e, J, time) { D().faceOn(ctx, x, y, r, e, J, time); }
  function hat(ctx, e, x, y, r) {
    if (!(e.present && e.present.hat && e.colours.hat)) return;
    D().rrect(ctx, x - r, y - r * 1.05, r * 2, r * 0.28, 2, e.colours.hat);
    D().rrect(ctx, x - r * 0.6, y - r * 1.8, r * 1.2, r * 0.85, 3, e.colours.hat);
  }

  // ====================================================================
  // four legs
  // ====================================================================

  // Body shape per species, all relative to the basic dog-sized rig:
  // fur is the colour when the noun gives none; leg, body, len, head are
  // multipliers; legW the leg thickness; neck moves the head (forward,
  // up); tilt is added to the pose.
  var BEASTS = {
    cow: { fur: "#f3f1ea", body: 1.25, len: 1.08, head: 1.05, legW: 11, neck: [3, 0], ears: "side", tail: "tuft", muzzle: "wide", features: ["patches", "udder", "horns", "hooves"] },
    pig: { fur: "#f2a7b5", body: 1.3, len: 0.98, leg: 0.65, head: 1.1, legW: 11, ears: "flop", tail: "curly", muzzle: "snout", features: ["hooves"] },
    horse: { fur: "#8d6748", leg: 1.3, head: 0.95, legW: 9, neck: [8, 14], ears: "pointed", tail: "flowing", muzzle: "long", features: ["mane", "hooves"] },
    sheep: { fur: "#f3f1ea", body: 1.2, leg: 0.8, head: 0.9, legW: 7, neck: [2, 2], ears: "side", tail: "puff", muzzle: "small", features: ["fluffy", "hooves"] },
    goat: { fur: "#d8cdbb", body: 0.95, head: 0.92, legW: 8, neck: [3, 6], ears: "side", tail: "stub", muzzle: "long", features: ["beard", "horns", "hooves"] },
    rabbit: { fur: "#c9b8a6", body: 1.15, len: 0.6, leg: 0.5, head: 1.05, legW: 9, neck: [-2, 6], tilt: -18, ears: "long", tail: "puff", muzzle: "small", features: ["haunch"] },
    mouse: { fur: "#a8a39a", body: 0.85, len: 0.62, leg: 0.4, head: 0.95, legW: 5, neck: [-2, -4], ears: "round", tail: "thin", muzzle: "pointy", features: ["whiskers", "bigRound"] },
    rat: { fur: "#77706a", body: 0.85, len: 0.82, leg: 0.4, head: 0.85, legW: 5, neck: [0, -5], ears: "round", tail: "thin", muzzle: "pointy", features: ["whiskers"] },
    bear: { fur: "#8d6748", body: 1.45, leg: 0.85, head: 1.18, legW: 15, neck: [0, 3], ears: "round", tail: "stub", muzzle: "big", features: [] },
    lion: { fur: "#e0a84a", body: 1.05, head: 1.05, legW: 11, neck: [3, 6], ears: "round", tail: "tuft", muzzle: "big", features: ["mane", "whiskers"] },
    tiger: { fur: "#e8862f", body: 1.08, len: 1.08, head: 1.08, legW: 11, neck: [2, 4], ears: "round", tail: "long", muzzle: "big", features: ["stripes", "whiskers"] },
    elephant: { fur: "#a3a5ad", body: 1.7, leg: 0.95, head: 1.35, legW: 18, neck: [1, 8], ears: "huge", tail: "tuft", muzzle: "none", features: ["trunk", "tusks"] },
    giraffe: { fur: "#eebc52", body: 1.0, len: 0.9, leg: 1.55, head: 0.85, legW: 9, neck: [14, 56], ears: "side", tail: "tuft", muzzle: "long", features: ["patches", "ossicones", "hooves", "longNeck"] },
    zebra: { fur: "#f3f1ea", leg: 1.2, head: 0.95, legW: 9, neck: [6, 12], ears: "pointed", tail: "tuft", muzzle: "long", features: ["stripes", "mane", "hooves"] },
    deer: { fur: "#b5793f", body: 0.95, leg: 1.25, head: 0.85, legW: 7, neck: [7, 16], ears: "leaf", tail: "stub", muzzle: "long", features: ["antlers", "hooves", "dots"] },
    fox: { fur: "#dd7a2e", body: 0.82, leg: 0.75, head: 0.95, legW: 7, neck: [2, 0], ears: "pointed", tail: "bushy", muzzle: "pointy", features: ["whiteTip"] },
    wolf: { fur: "#8b8f99", body: 0.98, head: 1.0, legW: 9, neck: [3, 4], ears: "pointed", tail: "bushy", muzzle: "long", features: [] },
    squirrel: { fur: "#b5652c", body: 0.95, len: 0.58, leg: 0.45, head: 1.0, legW: 7, neck: [-3, 6], tilt: -20, ears: "pointed", tail: "giant", muzzle: "small", features: ["haunch"] },
    raccoon: { fur: "#8d8a88", body: 1.0, len: 0.78, leg: 0.55, head: 1.0, legW: 8, neck: [0, 0], ears: "pointed", tail: "ringed", muzzle: "pointy", features: ["mask"] },
    moose: { fur: "#6e4b30", body: 1.35, leg: 1.4, head: 1.0, legW: 11, neck: [8, 12], ears: "leaf", tail: "stub", muzzle: "huge", features: ["antlers", "palms", "beard", "hooves"] },
    camel: { fur: "#cfa463", body: 1.05, leg: 1.35, head: 0.85, legW: 9, neck: [18, 24], ears: "round", tail: "tuft", muzzle: "long", features: ["hump", "hooves", "uNeck"] },
    kangaroo: { fur: "#c18a58", body: 1.15, len: 0.68, leg: 1.0, head: 0.85, legW: 9, neck: [2, 16], tilt: -46, ears: "leaf", tail: "thick", muzzle: "long", features: ["pouch", "bigBack"] },
    hippo: { fur: "#a78fa6", body: 1.75, len: 1.05, leg: 0.55, head: 1.35, legW: 15, neck: [6, -2], ears: "tiny", tail: "stub", muzzle: "huge", features: ["teeth"] },
    rhino: { fur: "#8f9096", body: 1.6, len: 1.08, leg: 0.7, head: 1.15, legW: 15, neck: [8, -5], ears: "leaf", tail: "tuft", muzzle: "big", features: ["nosehorn"] },
    monkey: { fur: "#8a5a34", body: 0.95, len: 0.68, leg: 0.9, head: 1.15, legW: 7, neck: [-1, 8], tilt: -24, ears: "human", tail: "curled", muzzle: "monkey", features: [] },
    frog: { fur: "#5cb54a", body: 1.1, len: 0.62, leg: 0.38, head: 1.1, legW: 7, neck: [-4, -2], tilt: -16, ears: "none", tail: "none", muzzle: "frog", features: ["bigEyes", "froglegs"] },
    turtle: { fur: "#7dab4a", body: 0.8, len: 0.9, leg: 0.3, head: 0.85, legW: 11, neck: [10, -6], ears: "none", tail: "point", muzzle: "none", features: ["shell"] },
    hamster: { fur: "#dfa860", body: 1.4, len: 0.62, leg: 0.3, head: 1.1, legW: 7, neck: [-6, -2], ears: "round", tail: "stub", muzzle: "small", features: ["whiskers"] },
    unicorn: { fur: "#f7f6f1", leg: 1.3, head: 0.95, legW: 9, neck: [8, 14], ears: "pointed", tail: "flowing", muzzle: "long", features: ["mane", "hooves", "unihorn", "rainbow"] },
    dinosaur: { fur: "#58a65c", body: 1.35, head: 0.9, legW: 14, neck: [20, 36], ears: "none", tail: "reptile", muzzle: "long", features: ["spines", "longNeck"] },
    dragon: { fur: "#4caf7a", body: 1.15, head: 1.0, legW: 10, neck: [10, 24], ears: "none", tail: "spade", muzzle: "big", features: ["wings", "horns", "spines", "longNeck"] },
    dog: { fur: "#8d6748", ears: "flop", tail: "long", muzzle: "big", features: [] }
  };

  // The species a creature is drawn as. A core kind is its own; a pack
  // creature names the core species it is built on (def.drawAs, or the
  // base of its look), and its look overrides that species entry by entry.
  function kindOf(e) {
    if (BEASTS[e.kind] || !e.def) return e.kind;
    var look = e.def.look;
    return (look && look.base) || e.def.drawAs || e.kind;
  }
  var packBeasts = {};
  function beastOf(e) {
    if (BEASTS[e.kind]) return BEASTS[e.kind];
    var def = e.def || {};
    if (!def.look) return BEASTS[def.drawAs] || BEASTS.dog;
    if (!packBeasts[e.kind]) {
      var base = BEASTS[def.look.base || def.drawAs] || BEASTS.dog, merged = {}, key;
      for (key in base) merged[key] = base[key];
      for (key in def.look) if (key !== "base") merged[key] = def.look[key];
      packBeasts[e.kind] = merged;
    }
    return packBeasts[e.kind];
  }

  // The skeleton of one species, built from the posture of the shared rig.
  function skeleton(e, Q) {
    var sp = beastOf(e), P = Q.P, u = Q.u;
    var legK = sp.leg || 1, bodyH = 30 * (sp.body || 1), bodyLen = max(68 * (sp.len || 1), bodyH * 1.12);
    var lying = P.lie > 0.5 || e.pose === "sleep";
    var sitting = e.pose === "sit";
    var airY = e.y || 0;
    var seg = 18 * legK * u;
    // how high the middle of the body rides when standing on straight legs
    var restH = 36 * legK + bodyH / 2 - 4;
    var cy = -(restH + (P.bodyH - 36) * legK + P.bounce) * u + airY;
    var tilt = P.tilt + (sitting || lying ? 0 : (sp.tilt || 0));
    if (sitting) { tilt = -34 + (sp.tilt || 0) * 0.5; cy = -(restH * 0.55 + bodyH * 0.22) * u + airY; }
    if (lying) cy = -(bodyH / 2 + 1) * u * (P.bodyH < 14 ? 0.7 : 1) + airY;
    // never let the body go through the ground
    var reach = Math.abs(sin(tilt * RAD)) * (bodyLen - bodyH) / 2 + bodyH / 2;
    if (cy > -reach * u + airY) cy = -reach * u + airY;
    var c = pt(0, cy);
    function at(dx, dy) { return turn(pt(dx * u, cy + dy * u), c, tilt); }
    var hx = max(4, bodyLen / 2 - bodyH * 0.3);
    var hipF = at(hx, bodyH / 2 - 7), hipB = at(-hx, bodyH / 2 - 7);
    var floor = airY;
    function leg(hip, a, back, far) {
      var knee, paw;
      var shift = far ? -4 * u : 0;
      hip = pt(hip.x + shift, hip.y);
      if (lying) {
        knee = pt(hip.x + (back ? -7 : 8) * u, floor - 6 * u);
        paw = pt(hip.x + (back ? 9 : 24) * u * max(0.6, legK), floor - 3 * u);
      } else if (sitting && back) {
        knee = pt(hip.x + 15 * u * max(0.6, legK), min(hip.y - 3 * u, floor - 12 * u * legK));
        paw = pt(hip.x + 20 * u * max(0.6, legK), floor - 3 * u);
      } else if (sitting) {
        knee = pt(hip.x + 3 * u, (hip.y + floor) / 2);
        paw = pt(hip.x + 6 * u, floor - 2 * u);
      } else {
        knee = swing(hip, a[0], seg);
        paw = swing(knee, a[0] - a[1], seg);
        if (airY > -2) {
          if (knee.y > floor) knee.y = floor;
          if (paw.y > floor) paw.y = floor;
        }
      }
      return { hip: hip, knee: knee, paw: paw };
    }
    var neckBase = at(bodyLen / 2 - 9, -bodyH / 2 + 9);
    var headR = 15 * (sp.head || 1) * u;
    var off = sp.neck || [0, 0];
    var up = pt(neckBase.x + (14 + off[0]) * u, neckBase.y - (12 + off[1]) * u);
    var down = pt(neckBase.x + (18 + off[0] * 1.2) * u, min(floor - headR * 0.8, neckBase.y + (20 + off[1] * 0.3) * u));
    var dip = P.headDip || 0;
    var headC;
    if (dip >= 0) headC = pt(up.x + (down.x - up.x) * dip, up.y + (down.y - up.y) * dip);
    else headC = pt(up.x + 5 * dip * u, up.y + 12 * dip * u);
    if (lying && dip > 0.5) headC = pt(headC.x, floor - headR);
    if (headC.y > floor - headR * 0.7) headC.y = floor - headR * 0.7;
    var tailBase = at(-bodyLen / 2 + 5, -bodyH / 2 + 10);
    return { sp: sp, u: u, P: P, tilt: tilt, bodyC: c, bodyLen: bodyLen * u, bodyH: bodyH * u, at: at,
             FN: leg(hipF, P.legFN, false, false), FF: leg(hipF, P.legFF, false, true),
             BN: leg(hipB, P.legBN, true, false), BF: leg(hipB, P.legBF, true, true),
             neckBase: neckBase, headC: headC, headR: headR, tailBase: tailBase, floor: floor,
             legW: (sp.legW || 10) * u, lying: lying };
  }

  function has(e, sp, name) {
    if (sp.features && sp.features.indexOf(name) >= 0) return true;
    return !!(e.def && e.def.features && e.def.features.indexOf(name) >= 0);
  }

  function trunkPoints(e, S, time) {
    var r = S.headR, hc = S.headC;
    var p0 = pt(hc.x + r * 0.65, hc.y + r * 0.05);
    var sway = sin(time * 2) * 6;
    var pose = e.pose;
    var angles = [55, 80, 100, 70];
    if (pose === "wave" || pose === "sing" || pose === "laugh" || pose === "yawn" || pose === "point") angles = pose === "point" ? [10, 5, 0, -5] : [20, -25, -60, -90];
    else if (pose === "drink" || pose === "eat") angles = [70, 120, 165, 210];
    var pts = [p0], p = p0;
    for (var i = 0; i < 4; i++) {
      p = polar(p, angles[i] + sway * (i / 3), r * 0.5);
      if (p.y > S.floor - 3 * S.u) p = pt(p.x, S.floor - 3 * S.u);
      pts.push(p);
    }
    return pts;
  }

  // ---------- tails ----------

  function tail(ctx, e, S, fur, belly, time) {
    var sp = S.sp, u = S.u, b = S.tailBase;
    var wag = (S.P.tailWag || 0) + 3 * sin(time * 3);
    var floor = S.floor;
    function path(start, angle, step, curve, n) {
      var pts = [start], p = start, a = angle;
      for (var i = 0; i < n; i++) {
        p = swing(p, a, step * u);
        if (p.y > floor - 3 * u) p = pt(p.x, floor - 3 * u);
        pts.push(p);
        a += curve + wag * 0.15;
      }
      return pts;
    }
    var pts, end, i;
    switch (sp.tail) {
      case "none": return;
      case "stub": limb(ctx, b, swing(b, -125 + wag, 9 * u), 7 * u, fur); return;
      case "point": limb(ctx, b, swing(b, -80 + wag * 0.4, 12 * u), 6 * u, fur); return;
      case "puff": disc(ctx, b.x - 5 * u, b.y, 9 * u, light(fur, 0.6)); return;
      case "thin":
        chain(ctx, path(b, -90 + wag, 11, -14, 4), 3 * u, 2 * u, PINK); return;
      case "curly":
        ctx.lineCap = "round";
        for (i = 0; i < 2; i++) {
          ctx.strokeStyle = i ? fur : SM.draw.INK; ctx.lineWidth = (i ? 3.4 : 5.8) * u;
          ctx.beginPath(); ctx.moveTo(b.x, b.y);
          ctx.quadraticCurveTo(b.x - 18 * u, b.y - 2 * u, b.x - 13 * u, b.y - (13 + wag * 0.1) * u);
          ctx.quadraticCurveTo(b.x - 5 * u, b.y - 18 * u, b.x - 7 * u, b.y - 7 * u);
          ctx.stroke();
        }
        return;
      case "tuft":
        pts = path(b, -70 + wag, 10, 26, 3);
        chain(ctx, pts, 4 * u, 3 * u, fur);
        end = pts[pts.length - 1];
        disc(ctx, end.x, end.y, 5 * u, has(e, sp, "mane") && kindOf(e) === "lion" ? dark(fur, 0.35) : dark(fur, 0.55));
        return;
      case "flowing": {
        var hairs = has(e, sp, "rainbow") ? ["#8e4bb8", "#2f80ed", "#ef6fa0"] : [dark(fur, 0.45), dark(fur, 0.4), dark(fur, 0.5)];
        for (i = 0; i < 3; i++) chain(ctx, path(b, -112 + wag + i * 14, 13, 30, 3), 9 * u, 5 * u, hairs[i]);
        return;
      }
      case "bushy":
      case "giant": {
        var big = sp.tail === "giant";
        pts = path(b, big ? -150 + wag * 0.5 : -100 + wag, big ? 17 : 12, big ? 26 : 4, big ? 4 : 3);
        for (i = 1; i < pts.length; i++) limb(ctx, pts[i - 1], pts[i], (big ? [13, 22, 24, 17] : [9, 15, 11])[i - 1] * u, big && i > 2 ? light(fur, 0.15) : fur);
        if (has(e, sp, "whiteTip")) { end = pts[pts.length - 1]; disc(ctx, end.x, end.y, 6 * u, WHITE); }
        return;
      }
      case "ringed":
        pts = path(b, -120 + wag, 8, 6, 5);
        for (i = 1; i < pts.length; i++) limb(ctx, pts[i - 1], pts[i], 11 * u, i % 2 ? fur : "#3a3a3a");
        return;
      case "thick":
        pts = [b, pt(b.x - 22 * u, min(floor - 7 * u, b.y + 18 * u)), pt(b.x - 40 * u, floor - 5 * u), pt(b.x - 56 * u, floor - (5 + wag * 0.3) * u)];
        chain(ctx, pts, 15 * u, 7 * u, fur); return;
      case "reptile":
      case "spade":
        pts = [b, pt(b.x - 24 * u, b.y + 8 * u), pt(b.x - 44 * u, min(floor - 6 * u, b.y + 18 * u)), pt(b.x - 62 * u, min(floor - 6 * u, b.y + (14 - wag * 0.4) * u))];
        chain(ctx, pts, 17 * u, 6 * u, fur);
        end = pts[3];
        if (sp.tail === "spade") tri(ctx, pt(end.x - 13 * u, end.y - 3 * u), pt(end.x + 2 * u, end.y - 10 * u), pt(end.x + 2 * u, end.y + 6 * u), dark(fur, 0.3));
        else limb(ctx, end, pt(end.x - 10 * u, end.y - 3 * u), 3 * u, fur);
        return;
      case "curled":
        pts = [b]; end = b;
        for (i = 0; i < 9; i++) { end = polar(end, 190 + i * 30 + wag * 0.4 * (i / 8), (10 - i * 0.6) * u); pts.push(end.y > floor - 3 * u ? pt(end.x, floor - 3 * u) : end); }
        chain(ctx, pts, 5 * u, 3.5 * u, fur); return;
      default:
        chain(ctx, path(b, -125 + wag, 11, 16, 3), 8 * u, 5 * u, fur);
    }
  }

  // ---------- body details ----------

  function bodyMarks(ctx, e, S, fur, belly, time) {
    var sp = S.sp, u = S.u;
    var hl = S.bodyLen / u / 2, hh = S.bodyH / u / 2;
    var at = S.at, i, p;
    function spot(fx, fy, rx, ry, colour) { p = at(fx * hl, fy * hh); oval(ctx, p.x, p.y, rx * u, ry * u, S.tilt, colour, true); }
    // the belly
    p = at(0, hh * 0.52);
    if (!has(e, sp, "fluffy") && !has(e, sp, "shell")) oval(ctx, p.x, p.y, hl * 0.66 * u, hh * 0.36 * u, S.tilt, belly, true);
    if (has(e, sp, "patches")) {
      var patch = kindOf(e) === "giraffe" ? "#8a5427" : (lum(fur) < 0.4 ? WHITE : "#3a3a3a");
      if (kindOf(e) === "giraffe") {
        [[-0.6, -0.3], [-0.2, 0.2], [0.2, -0.4], [0.55, 0.15], [-0.62, 0.45], [0.02, -0.55]].forEach(function (s) { spot(s[0], s[1], 6.5, 5.5, patch); });
      } else {
        spot(-0.45, -0.35, 13, 10, patch); spot(0.3, -0.05, 10, 12, patch); spot(0.62, -0.5, 6, 6, patch);
      }
    }
    if (has(e, sp, "stripes") && e.kind !== "raccoon") {
      var stripe = lum(fur) < 0.25 ? WHITE : "#2b2420";
      for (i = -2; i <= 2; i++) {
        var x = i * 0.3 * hl;
        tri(ctx, at(x - 3.2, -hh + 1), at(x + 3.2, -hh + 1), at(x - 2, hh * 0.35), stripe, true);
      }
    }
    if (has(e, sp, "spots") && !has(e, sp, "patches")) [[-0.5, -0.3], [-0.1, 0], [0.3, -0.45], [0.55, 0]].forEach(function (s) { spot(s[0], s[1], 4, 4, dark(fur, 0.3)); });
    if (has(e, sp, "dots")) [[-0.55, -0.45], [-0.3, -0.55], [-0.05, -0.45], [-0.45, -0.15]].forEach(function (s) { spot(s[0], s[1], 2.2, 2.2, WHITE); });
    if (has(e, sp, "fluffy")) {
      var wool = light(fur, 0.12);
      for (i = 0; i < 11; i++) {
        var a = i / 11 * Math.PI * 2;
        p = at(cos(a) * hl * 0.84, sin(a) * hh * 0.82);
        disc(ctx, p.x, p.y, 8.5 * u, wool);
      }
      p = at(0, 0); oval(ctx, p.x, p.y, hl * 0.86 * u, hh * 0.86 * u, S.tilt, wool, true);
      [[-0.45, -0.2], [0.1, 0.25], [0.45, -0.3], [-0.05, -0.45]].forEach(function (s) {
        p = at(s[0] * hl, s[1] * hh);
        ctx.strokeStyle = dark(wool, 0.15); ctx.lineWidth = 1.4 * u; ctx.beginPath(); ctx.arc(p.x, p.y, 4 * u, 0.1, 2.6); ctx.stroke();
      });
    }
  }

  function lum(hex) {
    var v = String(hex);
    var r = parseInt(v.slice(1, 3), 16), g = parseInt(v.slice(3, 5), 16), b = parseInt(v.slice(5, 7), 16);
    var out = (r * 0.3 + g * 0.59 + b * 0.11) / 255;
    return isFinite(out) ? out : 0.5;
  }

  // ---------- heads ----------

  function ears(ctx, e, S, fur, near) {
    var sp = S.sp, r = S.headR, hc = S.headC, u = S.u;
    var x = hc.x + (near ? -r * 0.45 : r * 0.15), col = near ? fur : dark(fur, 0.15);
    var flap = sin((e.phase || 0) * 2) * 2 * u;
    switch (sp.ears) {
      case "pointed":
        tri(ctx, pt(x - r * 0.38, hc.y - r * 0.55), pt(x - r * 0.15, hc.y - r * 1.65), pt(x + r * 0.35, hc.y - r * 0.75), col);
        if (near) tri(ctx, pt(x - r * 0.2, hc.y - r * 0.75), pt(x - r * 0.1, hc.y - r * 1.35), pt(x + r * 0.15, hc.y - r * 0.85), PINK, true);
        break;
      case "round": {
        var big = has(e, sp, "bigRound") ? 0.66 : 0.4;
        disc(ctx, x - r * 0.1, hc.y - r * 0.9, r * big, col);
        if (near) disc(ctx, x - r * 0.1, hc.y - r * 0.9, r * big * 0.55, PINK, true);
        break;
      }
      case "tiny": disc(ctx, x, hc.y - r * 0.95, r * 0.22, col); break;
      case "long":
        oval(ctx, x - r * 0.15 + (near ? 0 : r * 0.1), hc.y - r * 1.55, r * 0.3, r * 1.0, near ? -12 : 10, col);
        if (near) oval(ctx, x - r * 0.15, hc.y - r * 1.55, r * 0.14, r * 0.7, -12, PINK, true);
        break;
      case "side": oval(ctx, x - r * (near ? 0.35 : -0.1), hc.y - r * 0.6, r * 0.62, r * 0.27, near ? 22 : -35, col); break;
      case "leaf": oval(ctx, x - r * 0.2, hc.y - r * 1.05, r * 0.28, r * 0.68, near ? -38 : -8, col); break;
      case "flop":
        if (!near) break;
        oval(ctx, x - r * 0.15, hc.y - r * 0.35 + flap * 0.3, r * 0.32, r * 0.7, 30, dark(fur, 0.15));
        break;
      case "huge":
        if (!near) { oval(ctx, hc.x + r * 0.25, hc.y - r * 0.2, r * 0.55, r * 0.8, -12, dark(fur, 0.15)); break; }
        oval(ctx, hc.x - r * 0.7 - flap * 0.3, hc.y + r * 0.02, r * 0.78, r * 0.98, 14, fur);
        oval(ctx, hc.x - r * 0.72 - flap * 0.3, hc.y + r * 0.08, r * 0.5, r * 0.68, 14, mix(fur, PINK, 0.5), true);
        break;
      case "human":
        if (!near) break;
        disc(ctx, hc.x - r * 0.85, hc.y, r * 0.42, fur);
        disc(ctx, hc.x - r * 0.85, hc.y, r * 0.22, "#e8b996", true);
        break;
    }
  }

  function horns(ctx, e, S, fur, near) {
    var sp = S.sp, r = S.headR, hc = S.headC, u = S.u;
    var x = hc.x + (near ? -r * 0.15 : r * 0.35);
    var y = hc.y - r * 0.8;
    var col = near ? HORN : dark(HORN, 0.15);
    if (has(e, sp, "antlers")) {
      var bone = near ? "#d9bd8c" : "#bfa274";
      var top = pt(x - r * 0.45, y - r * 1.05);
      limb(ctx, pt(x, y), top, 3.5 * u, bone);
      if (has(e, sp, "palms")) {
        poly(ctx, [pt(top.x - r * 0.9, top.y - r * 0.2), pt(top.x - r * 0.65, top.y - r * 0.85), pt(top.x - r * 0.3, top.y - r * 0.45),
                   pt(top.x, top.y - r * 0.95), pt(top.x + r * 0.25, top.y - r * 0.4), pt(top.x + r * 0.75, top.y - r * 0.6),
                   pt(top.x + r * 0.5, top.y + r * 0.1), pt(top.x - r * 0.4, top.y + r * 0.2)], bone);
      } else {
        limb(ctx, pt((x + top.x) / 2, (y + top.y) / 2), pt(x + r * 0.45, y - r * 0.95), 3 * u, bone);
        limb(ctx, top, pt(top.x - r * 0.55, top.y - r * 0.35), 3 * u, bone);
        limb(ctx, top, pt(top.x + r * 0.15, top.y - r * 0.6), 3 * u, bone);
      }
    } else if (has(e, sp, "ossicones")) {
      limb(ctx, pt(x, y), pt(x - r * 0.1, y - r * 0.7), 3.5 * u, near ? fur : dark(fur, 0.15));
      disc(ctx, x - r * 0.1, y - r * 0.75, r * 0.2, "#8a5427");
    } else if (has(e, sp, "unihorn")) {
      if (!near) return;
      var tip = pt(hc.x + r * 0.95, hc.y - r * 2.1);
      tri(ctx, pt(hc.x + r * 0.05, hc.y - r * 0.85), tip, pt(hc.x + r * 0.55, hc.y - r * 0.65), "#f5d033");
      line(ctx, [pt(hc.x + r * 0.25, hc.y - r * 1.05), pt(hc.x + r * 0.62, hc.y - r * 0.98)], 1.2 * u, "#c99a1e");
      line(ctx, [pt(hc.x + r * 0.48, hc.y - r * 1.4), pt(hc.x + r * 0.74, hc.y - r * 1.34)], 1.2 * u, "#c99a1e");
    } else if (has(e, sp, "horns")) {
      if (kindOf(e) === "goat" || kindOf(e) === "dragon") {
        chain(ctx, [pt(x, y), pt(x - r * 0.45, y - r * 0.65), pt(x - r * 1.05, y - r * 0.65)], 4.5 * u, 3 * u, col);
      } else {
        chain(ctx, [pt(x, y), pt(x + r * 0.15, y - r * 0.5), pt(x + r * 0.5, y - r * 0.65)], 4.5 * u, 3 * u, col);
      }
    }
  }

  function mane(ctx, e, S, fur, behind) {
    var sp = S.sp, r = S.headR, hc = S.headC, u = S.u, i;
    if (!has(e, sp, "mane")) return;
    if (kindOf(e) === "lion") {
      if (!behind) return;
      var m = dark(fur, 0.3);
      for (i = 0; i < 11; i++) {
        var a = i / 11 * Math.PI * 2;
        disc(ctx, hc.x - r * 0.2 + cos(a) * r * 1.1, hc.y + sin(a) * r * 1.1, r * 0.48, m);
      }
      disc(ctx, hc.x - r * 0.2, hc.y, r * 1.2, m, true);
      return;
    }
    if (behind) return;
    var rainbow = ["#e0453a", "#f28c28", "#f5d033", "#4caf50", "#2f80ed", "#8e4bb8"];
    var hair = kindOf(e) === "zebra" ? "#2b2420" : dark(fur, 0.45);
    var top = pt(hc.x - r * 0.35, hc.y - r * 0.8), low = pt(S.neckBase.x - 9 * u, S.neckBase.y - 4 * u);
    for (i = 5; i >= 0; i--) {
      var k = i / 5;
      var p = pt(top.x + (low.x - top.x) * k, top.y + (low.y - top.y) * k);
      var col = has(e, sp, "rainbow") ? rainbow[i] : hair;
      if (kindOf(e) === "zebra") limb(ctx, p, pt(p.x - 7 * u, p.y - 4 * u), 5 * u, i % 2 ? hair : WHITE);
      else limb(ctx, p, pt(p.x - (7 + 2 * sin(k * 3)) * u, p.y + 7 * u), 8 * u, col);
    }
    limb(ctx, top, pt(top.x + r * 0.75, top.y + r * 0.05), 7 * u, has(e, sp, "rainbow") ? rainbow[0] : hair);
  }

  function muzzle(ctx, e, S, fur, belly) {
    var sp = S.sp, r = S.headR, hc = S.headC;
    var soft = kindOf(e) === "cow" ? "#f2b8ad" : light(fur, 0.4);
    var nose = null;
    switch (sp.muzzle) {
      case "wide": oval(ctx, hc.x + r * 0.72, hc.y + r * 0.45, r * 0.72, r * 0.52, 0, soft); nose = [1.02, 0.3, 0.1]; break;
      case "snout":
        oval(ctx, hc.x + r * 0.82, hc.y + r * 0.32, r * 0.62, r * 0.5, 0, soft);
        oval(ctx, hc.x + r * 1.28, hc.y + r * 0.3, r * 0.22, r * 0.46, 0, mix(fur, "#c4516b", 0.3));
        disc(ctx, hc.x + r * 1.28, hc.y + r * 0.15, r * 0.08, DARK, true); disc(ctx, hc.x + r * 1.28, hc.y + r * 0.45, r * 0.08, DARK, true);
        break;
      case "long":
        limb(ctx, pt(hc.x + r * 0.2, hc.y + r * 0.15), pt(hc.x + r * 1.2, hc.y + r * 0.55), r * 0.95, fur);
        oval(ctx, hc.x + r * 1.22, hc.y + r * 0.56, r * 0.46, r * 0.42, 22, kindOf(e) === "zebra" ? "#3a3a3a" : soft);
        nose = [1.45, 0.42, 0.11];
        break;
      case "small": disc(ctx, hc.x + r * 0.72, hc.y + r * 0.35, r * 0.48, soft); nose = [1.1, 0.22, 0.14]; break;
      case "pointy":
        tri(ctx, pt(hc.x + r * 0.25, hc.y - r * 0.2), pt(hc.x + r * 1.65, hc.y + r * 0.35), pt(hc.x + r * 0.3, hc.y + r * 0.85), soft);
        nose = [1.6, 0.32, 0.18];
        break;
      case "big": disc(ctx, hc.x + r * 0.78, hc.y + r * 0.35, r * 0.55, soft); nose = [1.2, 0.15, 0.2]; break;
      case "huge":
        oval(ctx, hc.x + r * 0.85, hc.y + r * 0.45, r * 0.92, r * 0.68, 0, kindOf(e) === "moose" ? light(fur, 0.18) : light(fur, 0.16));
        nose = [1.45, 0.12, 0.13];
        break;
      case "monkey": oval(ctx, hc.x + r * 0.42, hc.y + r * 0.2, r * 0.68, r * 0.74, 0, "#e8b996"); nose = [0.85, 0.2, 0.09]; break;
    }
    if (nose) disc(ctx, hc.x + r * nose[0], hc.y + r * nose[1], r * nose[2], DARK, true);
  }

  function extras(ctx, e, S, fur, time) {
    var sp = S.sp, r = S.headR, hc = S.headC, u = S.u, k;
    if (has(e, sp, "mask")) {
      oval(ctx, hc.x + r * 0.45, hc.y - r * 0.12, r * 0.65, r * 0.3, 0, "#3a3a3a", true);
      disc(ctx, hc.x + r * 0.28, hc.y - r * 0.12, r * 0.18, WHITE, true); disc(ctx, hc.x + r * 0.68, hc.y - r * 0.12, r * 0.18, WHITE, true);
    }
    if (has(e, sp, "bigEyes")) {
      disc(ctx, hc.x + r * 0.2, hc.y - r * 0.75, r * 0.42, fur); disc(ctx, hc.x + r * 0.8, hc.y - r * 0.68, r * 0.42, fur);
      disc(ctx, hc.x + r * 0.22, hc.y - r * 0.75, r * 0.28, WHITE, true); disc(ctx, hc.x + r * 0.8, hc.y - r * 0.68, r * 0.28, WHITE, true);
    }
    var fe = e.face || "neutral";
    var headFace = { face: (S.P.mouthOpen && fe === "neutral") ? "surprised" : fe };
    var closed = { P: { eyesClosed: !!S.P.eyesClosed } };
    if (has(e, sp, "bigEyes")) face(ctx, hc.x + r * 0.05, hc.y - r * 0.55, r * 1.1, headFace, closed, time);
    else face(ctx, hc.x, hc.y, r, headFace, closed, time);
    if (S.P.mouthOpen) oval(ctx, hc.x + r * 0.55, hc.y + r * 0.55, r * 0.2, r * 0.22, 0, "#8c3b3b", true);
    if (has(e, sp, "whiskers")) {
      for (k = -1; k <= 1; k++) line(ctx, [pt(hc.x + r * 0.9, hc.y + r * 0.4), pt(hc.x + r * 1.75, hc.y + r * 0.4 + k * r * 0.3)], 0.9, "#555555");
    }
    if (has(e, sp, "teeth")) {
      tri(ctx, pt(hc.x + r * 0.65, hc.y + r * 0.95), pt(hc.x + r * 0.8, hc.y + r * 1.3), pt(hc.x + r * 0.95, hc.y + r * 0.98), WHITE);
      tri(ctx, pt(hc.x + r * 1.15, hc.y + r * 0.95), pt(hc.x + r * 1.28, hc.y + r * 1.25), pt(hc.x + r * 1.42, hc.y + r * 0.92), WHITE);
    }
    if (has(e, sp, "beard")) tri(ctx, pt(hc.x + r * 0.25, hc.y + r * 0.8), pt(hc.x + r * 0.9, hc.y + r * 0.8), pt(hc.x + r * 0.4, hc.y + r * 1.75), kindOf(e) === "moose" ? dark(fur, 0.3) : light(fur, 0.3));
    if (has(e, sp, "nosehorn")) {
      tri(ctx, pt(hc.x + r * 1.05, hc.y + r * 0.05), pt(hc.x + r * 1.75, hc.y - r * 0.9), pt(hc.x + r * 1.55, hc.y + r * 0.18), HORN);
      tri(ctx, pt(hc.x + r * 0.7, hc.y - r * 0.15), pt(hc.x + r * 0.95, hc.y - r * 0.75), pt(hc.x + r * 1.1, hc.y - r * 0.1), HORN);
    }
    if (has(e, sp, "tusks")) {
      chain(ctx, [pt(hc.x + r * 0.55, hc.y + r * 0.55), pt(hc.x + r * 0.95, hc.y + r * 0.9), pt(hc.x + r * 1.45, hc.y + r * 0.8)], 4.5 * u, 3 * u, "#fbf4e2");
    }
    if (has(e, sp, "trunk")) {
      var pts = trunkPoints(e, S, time);
      chain(ctx, pts, r * 0.5, r * 0.28, fur);
    }
  }

  function shell(ctx, e, S, fur) {
    var u = S.u, c = S.bodyC;
    var col = (e.colours && e.colours.shell) || "#8a6a35";
    var w = S.bodyLen * 0.56, base = c.y + S.bodyH * 0.22, i;
    var pts = [];
    for (i = 0; i <= 10; i++) {
      var a = Math.PI + i / 10 * Math.PI;
      pts.push(turn(pt(c.x + cos(a) * w, base + sin(a) * S.bodyH * 1.1), c, S.tilt));
    }
    poly(ctx, pts, col);
    [[-0.45, -0.35], [0.05, -0.6], [0.5, -0.35]].forEach(function (s) {
      var p = turn(pt(c.x + s[0] * w, base + s[1] * S.bodyH * 1.1), c, S.tilt);
      oval(ctx, p.x, p.y, 8 * u, 6 * u, S.tilt, light(col, 0.22), true);
    });
    limb(ctx, turn(pt(c.x - w, base), c, S.tilt), turn(pt(c.x + w, base), c, S.tilt), 6 * u, light(col, 0.35));
  }

  function wing(ctx, S, fur, near, time) {
    var u = S.u;
    var root = S.at(near ? 2 : 12, -S.bodyH / u / 2 + 6);
    var f = sin(time * (S.floor < -2 ? 11 : 2.2)) * (S.floor < -2 ? 30 : 8);
    var a = (near ? 250 : 275) + f;
    var mid = polar(root, a, 30 * u), tip = polar(mid, a - 62, 30 * u);
    var col = near ? light(fur, 0.2) : dark(fur, 0.2);
    poly(ctx, [root, mid, tip, polar(root, a - 55, 36 * u), polar(root, a - 70, 27 * u), polar(root, a - 92, 30 * u), polar(root, a - 110, 16 * u)], col);
    limb(ctx, root, mid, 3.5 * u, dark(col, 0.2)); limb(ctx, mid, tip, 2.5 * u, dark(col, 0.2));
  }

  function beastLeg(ctx, e, S, leg, width, colour, back) {
    var sp = S.sp, u = S.u;
    var w = width, paw = leg.paw;
    if (has(e, sp, "bigBack")) w = back ? width * 1.5 : width * 0.65;
    if (has(e, sp, "bigBack") && !back && !S.lying) {
      var mid = pt((leg.hip.x + leg.knee.x) / 2 + 5 * u, (leg.hip.y + leg.knee.y) / 2);
      limb(ctx, leg.hip, mid, w, colour); limb(ctx, mid, pt(mid.x + 9 * u, mid.y + 7 * u), w * 0.85, colour);
      return;
    }
    if (has(e, sp, "froglegs") && back && !S.lying) {
      var k = pt(leg.hip.x - 17 * u, leg.hip.y - 9 * u);
      limb(ctx, leg.hip, k, w * 1.5, colour); limb(ctx, k, pt(paw.x - 4 * u, paw.y - 2 * u), w, colour);
      limb(ctx, pt(paw.x - 6 * u, paw.y - 2 * u), pt(paw.x + 13 * u, paw.y), 4.5 * u, colour);
      return;
    }
    limb(ctx, leg.hip, leg.knee, w, colour);
    limb(ctx, leg.knee, paw, w * (has(e, sp, "hooves") ? 0.85 : 1), colour);
    if (has(e, sp, "hooves")) disc(ctx, paw.x + u, paw.y - u, w * 0.52, kindOf(e) === "unicorn" ? "#d4a93a" : HOOF);
    else if (has(e, sp, "bigBack") && back) limb(ctx, paw, pt(paw.x + 18 * u, paw.y), w * 0.55, colour);
    else oval(ctx, paw.x + 3 * u, paw.y - w * 0.08, w * 0.62, w * 0.4, 0, colour);
    if (has(e, sp, "stripes") && e.kind !== "raccoon") {
      var s = kindOf(e) === "zebra" || lum(colour) > 0.25 ? "#2b2420" : WHITE;
      var mx = (leg.knee.x + paw.x) / 2, my = (leg.knee.y + paw.y) / 2;
      line(ctx, [pt(mx - w * 0.45, my), pt(mx + w * 0.45, my)], 2.4 * u, s);
      line(ctx, [pt(leg.knee.x - w * 0.45, leg.knee.y), pt(leg.knee.x + w * 0.45, leg.knee.y)], 2.4 * u, s);
    }
  }

  SM.drawCharacter.quadruped = function (ctx, e, Q, time) {
    time = time || 0;
    var S = skeleton(e, Q), sp = S.sp, u = S.u;
    var fur = (e.colours && e.colours.fur) || sp.fur;
    var belly = (e.colours && e.colours.belly) || light(fur, 0.35);
    var far = dark(fur, 0.18);
    var c = S.bodyC, hc = S.headC;
    var shelled = has(e, sp, "shell"), i;
    var legCol = fur;

    if (has(e, sp, "wings")) wing(ctx, S, fur, false, time);
    beastLeg(ctx, e, S, S.FF, S.legW, far, false);
    beastLeg(ctx, e, S, S.BF, S.legW, far, true);
    ears(ctx, e, S, fur, false);
    horns(ctx, e, S, fur, false);
    tail(ctx, e, S, fur, belly, time);

    // back spines sit behind the body
    if (has(e, sp, "spines")) {
      var spine = kindOf(e) === "dragon" ? "#f28c28" : dark(fur, 0.3);
      for (i = 0; i < 5; i++) {
        var x = -S.bodyLen / u * 0.38 + i * S.bodyLen / u * 0.17;
        var y = -S.bodyH / u / 2 + 3;
        tri(ctx, S.at(x - 6, y), S.at(x, y - 13), S.at(x + 6, y), spine);
      }
    }
    if (has(e, sp, "hump")) {
      var hp = S.at(-4, -S.bodyH / u / 2 + 1);
      oval(ctx, hp.x, hp.y, 19 * u, 18 * u, S.tilt, fur);
    }

    // body
    var half = max(0.1, (S.bodyLen - S.bodyH) / 2);
    var p1 = turn(pt(c.x - half, c.y), c, S.tilt), p2 = turn(pt(c.x + half, c.y), c, S.tilt);
    limb(ctx, p1, p2, S.bodyH, fur);
    if (has(e, sp, "bigBack") || has(e, sp, "haunch")) {
      var hh = S.at(-S.bodyLen / u * 0.28, S.bodyH / u * 0.12);
      disc(ctx, hh.x, hh.y, S.bodyH * 0.42, fur);
    }
    bodyMarks(ctx, e, S, fur, belly, time);
    if (has(e, sp, "udder")) {
      var ud = S.at(-S.bodyLen / u * 0.17, S.bodyH / u / 2 + 1);
      limb(ctx, pt(ud.x - 4 * u, ud.y), pt(ud.x - 5 * u, ud.y + 8 * u), 4 * u, PINK);
      limb(ctx, pt(ud.x + 4 * u, ud.y), pt(ud.x + 5 * u, ud.y + 8 * u), 4 * u, PINK);
      oval(ctx, ud.x, ud.y, 10 * u, 7 * u, S.tilt, PINK);
    }
    if (has(e, sp, "pouch")) {
      var po = S.at(5, S.bodyH / u * 0.22);
      oval(ctx, po.x, po.y, 11 * u, 12 * u, 0, belly);
      line(ctx, [pt(po.x - 10 * u, po.y - 5 * u), pt(po.x, po.y - 2 * u), pt(po.x + 10 * u, po.y - 5 * u)], 1.8 * u, SM.draw.INK);
    }
    if (shelled) shell(ctx, e, S, fur);

    // near legs
    beastLeg(ctx, e, S, S.BN, S.legW, legCol, true);
    beastLeg(ctx, e, S, S.FN, S.legW, legCol, false);

    // neck
    mane(ctx, e, S, fur, true);
    var neckW = (has(e, sp, "longNeck") ? (kindOf(e) === "giraffe" ? 13 : 16) : 15 * (sp.head || 1)) * u;
    if (has(e, sp, "uNeck")) {
      var low = pt(S.neckBase.x + 13 * u, S.neckBase.y + 4 * u);
      limb(ctx, S.neckBase, low, 13 * u, fur); limb(ctx, low, hc, 11 * u, fur);
    } else {
      limb(ctx, S.neckBase, hc, neckW, fur);
    }
    if (kindOf(e) === "giraffe") {
      for (i = 1; i <= 4; i++) {
        var k = i / 5;
        disc(ctx, S.neckBase.x + (hc.x - S.neckBase.x) * k + (i % 2 ? -2 : 2) * u, S.neckBase.y + (hc.y - S.neckBase.y) * k, 3.6 * u, "#8a5427", true);
      }
    }
    if (kindOf(e) === "dinosaur" || kindOf(e) === "dragon") {
      for (i = 1; i <= 3; i++) {
        var kk = i / 4;
        var bx = S.neckBase.x + (hc.x - S.neckBase.x) * kk - neckW * 0.4, by = S.neckBase.y + (hc.y - S.neckBase.y) * kk - 2 * u;
        tri(ctx, pt(bx + 2 * u, by - 6 * u), pt(bx - 9 * u, by - 3 * u), pt(bx + 1 * u, by + 5 * u), kindOf(e) === "dragon" ? "#f28c28" : dark(fur, 0.3));
      }
    }
    mane(ctx, e, S, fur, false);

    // head
    var head = kindOf(e) === "raccoon" || kindOf(e) === "fox" ? fur : (kindOf(e) === "sheep" ? "#5b4f4a" : fur);
    disc(ctx, hc.x, hc.y, S.headR, head);
    if (kindOf(e) === "sheep") {
      disc(ctx, hc.x - S.headR * 0.35, hc.y - S.headR * 0.85, S.headR * 0.5, light(fur, 0.12));
      disc(ctx, hc.x + S.headR * 0.2, hc.y - S.headR * 0.95, S.headR * 0.42, light(fur, 0.12));
    }
    ears(ctx, e, S, kindOf(e) === "sheep" ? head : fur, true);
    horns(ctx, e, S, fur, true);
    muzzle(ctx, e, S, head, belly);
    if (kindOf(e) === "frog") line(ctx, [pt(hc.x + S.headR * 0.1, hc.y + S.headR * 0.45), pt(hc.x + S.headR * 0.95, hc.y + S.headR * 0.35)], 1.4 * u, dark(fur, 0.4));
    extras(ctx, e, S, head, time);
    if (has(e, sp, "wings")) wing(ctx, S, fur, true, time);
    hat(ctx, e, hc.x, hc.y, S.headR);
  };

  // where a four-legged animal holds things: the mouth, or the trunk tip
  SM.rigs = SM.rigs || {};
  SM.rigs.handPoints = SM.rigs.handPoints || {};
  SM.rigs.handPoints.quadruped = function (e, t) {
    var G = (SM.STAGE && SM.STAGE.GROUND) || 330;
    var Q = SM.rigs.quadJoints(e, t);
    var p;
    if (kindOf(e) === "dog" || kindOf(e) === "cat" || !BEASTS[kindOf(e)]) p = pt(Q.headC.x + Q.headR * 0.9, Q.headC.y + Q.headR * 0.4);
    else {
      var S = skeleton(e, Q);
      if (has(e, S.sp, "trunk")) p = trunkPoints(e, S, t || 0)[4];
      else {
        var long = S.sp.muzzle === "long" || S.sp.muzzle === "huge" || S.sp.muzzle === "pointy";
        p = pt(S.headC.x + S.headR * (long ? 1.5 : 1), S.headC.y + S.headR * 0.55);
      }
    }
    return { x: e.x + (e.facing || 1) * p.x, y: G + p.y };
  };
  SM.rigs.beastSkeleton = skeleton;

  // ====================================================================
  // the whole-body turn and squash of the other rigs
  // ====================================================================

  function framed(ctx, J, draw) {
    var xf = J.xf;
    ctx.save();
    ctx.translate(xf.dx, xf.dy + xf.py);
    ctx.rotate(xf.rot * RAD);
    ctx.translate(0, -xf.py);
    ctx.scale(xf.sx, xf.sy);
    draw(J.local);
    ctx.restore();
  }
  function colourOf(e, fallback) {
    var c = e.colours || {};
    return c.fur || c.body || c.skin || fallback;
  }
  function eyeFace(J) { return { P: { eyesClosed: !!J.P.eyesClosed } }; }
  // an open mouth shows as surprised unless the face says otherwise
  function mood(e, J) {
    var f = e.face || "neutral";
    return { face: (J.P.mouthOpen && f === "neutral") ? "surprised" : f };
  }

  // ====================================================================
  // birds
  // ====================================================================

  var BIRD_COLOURS = { bird: "#4d9de0", duck: "#f5d033", chicken: "#f7f2e4", rooster: "#b5532b", owl: "#8d6748",
                       penguin: "#2f3542", eagle: "#6b4a2b", parrot: "#e0453a", crow: "#34343c", flamingo: "#f58aa8" };

  SM.drawCharacter.bird = function (ctx, e, J, time) {
    time = time || 0;
    var kind = BIRD_COLOURS[kindOf(e)] ? kindOf(e) : "bird";
    var fur = colourOf(e, BIRD_COLOURS[kind]);
    var belly = (e.colours && e.colours.belly) || (kind === "penguin" ? WHITE : light(fur, 0.4));
    var u = J.u;
    var orange = "#f2a02b";
    var legCol = kind === "flamingo" ? "#e8708f" : (kind === "crow" ? "#55555c" : orange);
    framed(ctx, J, function (L) {
      var b = L.body, h = L.head, r = J.headR, rx = J.rx, ry = J.ry;
      var tilt = J.P.bodyTilt || 0;
      var upright = !!J.shape.upright;
      function leg(hip, foot, colour) {
        var w = (kind === "flamingo" ? 2.6 : 3) * u;
        if (kind === "flamingo") {
          var knee = pt((hip.x + foot.x) / 2 - 4 * u, (hip.y + foot.y) / 2);
          limb(ctx, hip, knee, w, colour); limb(ctx, knee, foot, w, colour); disc(ctx, knee.x, knee.y, 2.2 * u, colour);
        } else limb(ctx, hip, foot, w, colour);
        limb(ctx, foot, pt(foot.x + 6 * u, foot.y), 2.6 * u, colour);
      }
      function wingShape(tip, colour, dx) {
        var root = pt(L.wingRoot.x + dx, L.wingRoot.y);
        var end = pt(tip.x + dx, tip.y);
        var a = Math.atan2(end.y - root.y, end.x - root.x) / RAD;
        var len = Math.sqrt((end.x - root.x) * (end.x - root.x) + (end.y - root.y) * (end.y - root.y));
        var broad = (kind === "eagle" ? 0.34 : kind === "penguin" ? 0.2 : 0.3) * len;
        var mid = pt((root.x + end.x) / 2, (root.y + end.y) / 2);
        var pts = [polar(root, a - 90, broad * 0.5), polar(mid, a - 90, broad), end];
        if (kind === "eagle") pts.push(polar(end, a + 140, len * 0.22), polar(mid, a + 95, broad * 1.25), polar(mid, a + 140, broad * 1.1));
        else pts.push(polar(mid, a + 90, broad));
        pts.push(polar(root, a + 90, broad * 0.6));
        poly(ctx, pts, colour);
      }
      // far leg and far wing
      leg(L.legB, L.footB, dark(legCol, 0.18));
      if (J.P.wingB > -60) {
        var farTip = polar(L.wingRoot, (upright ? 108 + (min(90, J.P.wingB) + 90) * 0.9 : 172 + (min(90, J.P.wingB) + 90) * 0.55), J.shape.wing * u);
        wingShape(farTip, dark(fur, 0.25), 6 * u);
      }
      // tail
      var t = L.tail;
      if (kind === "rooster") {
        var cols = ["#1f6f5c", "#2e3f73", "#3a8f6a", "#1f4f73"];
        for (var i = 0; i < 4; i++) {
          var p0 = pt(b.x - rx * 0.6, b.y - ry * 0.2);
          var p1 = pt(p0.x - (10 + i * 3) * u, p0.y - (19 - i * 3) * u);
          var p2 = pt(p1.x - (9 + i) * u, p1.y + (6 + i * 5 + sin(time * 3 + i) * 1.5) * u);
          chain(ctx, [p0, p1, p2], 6 * u, 3.5 * u, cols[i]);
        }
      } else if (kind === "parrot") {
        chain(ctx, [t, pt(t.x - 13 * u, t.y + 9 * u)], 7 * u, 5 * u, "#2f80ed");
        chain(ctx, [t, pt(t.x - 9 * u, t.y + 12 * u)], 6 * u, 4 * u, "#f5d033");
      } else if (kind === "chicken") {
        tri(ctx, pt(b.x - rx * 0.5, b.y - ry * 0.55), pt(t.x - 4 * u, t.y - 11 * u), pt(b.x - rx * 0.8, b.y + ry * 0.3), fur);
      } else if (kind === "duck") {
        tri(ctx, pt(b.x - rx * 0.6, b.y - ry * 0.4), pt(t.x - 3 * u, t.y - 6 * u), pt(b.x - rx * 0.7, b.y + ry * 0.4), fur);
      } else if (!upright && kind !== "flamingo") {
        var tail = kind === "eagle" ? WHITE : dark(fur, 0.1);
        tri(ctx, pt(b.x - rx * 0.65, b.y - ry * 0.3), pt(t.x - 8 * u, t.y - 4 * u), pt(t.x - 6 * u, t.y + 5 * u), tail);
      }
      // body
      oval(ctx, b.x, b.y, rx, ry, tilt, fur);
      if (kind !== "crow" && kind !== "flamingo") {
        var bp = turn(pt(b.x + rx * (upright ? 0.24 : 0.2), b.y + ry * (upright ? 0.12 : 0.3)), b, tilt);
        oval(ctx, bp.x, bp.y, rx * (upright ? 0.66 : 0.62), ry * (upright ? 0.76 : 0.55), tilt, belly, true);
      }
      if (kind === "owl") {
        for (var s = 0; s < 3; s++) {
          var sp_ = pt(b.x + (s - 0.6) * 5 * u, b.y + (4 + (s % 2) * 4) * u);
          line(ctx, [pt(sp_.x - 2 * u, sp_.y), pt(sp_.x, sp_.y + 2 * u), pt(sp_.x + 2 * u, sp_.y)], 1.2 * u, dark(fur, 0.2));
        }
      }
      // neck
      var neckCol = kind === "eagle" ? WHITE : fur;
      if (kind === "flamingo") {
        var bend = pt(L.neck.x + 9 * u, (L.neck.y + h.y) / 2 + 2 * u);
        var mid2 = pt(h.x - 6 * u, h.y + 6 * u);
        limb(ctx, L.neck, bend, 5.5 * u, fur); limb(ctx, bend, mid2, 5 * u, fur); limb(ctx, mid2, h, 5 * u, fur);
      } else if (!upright) limb(ctx, L.neck, h, r * 1.25, neckCol);
      // near leg
      leg(L.legF, L.footF, legCol);
      // ear tufts and combs behind the head
      if (kind === "owl") {
        tri(ctx, pt(h.x - r * 0.85, h.y - r * 0.35), pt(h.x - r * 0.8, h.y - r * 1.35), pt(h.x - r * 0.25, h.y - r * 0.85), fur);
        tri(ctx, pt(h.x + r * 0.3, h.y - r * 0.85), pt(h.x + r * 0.85, h.y - r * 1.35), pt(h.x + r * 0.9, h.y - r * 0.3), fur);
      }
      if (kind === "chicken" || kind === "rooster") {
        var cs = kind === "rooster" ? 1.5 : 1;
        disc(ctx, h.x - r * 0.45, h.y - r * 0.9, r * 0.28 * cs, "#e0453a");
        disc(ctx, h.x + r * 0.05, h.y - r * (1.0 + 0.12 * cs), r * 0.34 * cs, "#e0453a");
        disc(ctx, h.x + r * 0.5, h.y - r * 0.85, r * 0.28 * cs, "#e0453a");
      }
      if (kind === "bird") tri(ctx, pt(h.x - r * 0.3, h.y - r * 0.8), pt(h.x - r * 0.9, h.y - r * 1.5), pt(h.x + r * 0.25, h.y - r * 0.95), fur);
      // head
      var headCol = kind === "eagle" ? WHITE : (kind === "rooster" ? light(fur, 0.15) : fur);
      disc(ctx, h.x, h.y, r, headCol);
      if (kind === "penguin") oval(ctx, h.x + r * 0.34, h.y + r * 0.08, r * 0.62, r * 0.68, 0, WHITE, true);
      if (kind === "owl") oval(ctx, h.x + r * 0.3, h.y, r * 0.72, r * 0.72, 0, light(fur, 0.55), true);
      if (kind === "parrot") oval(ctx, h.x + r * 0.45, h.y, r * 0.48, r * 0.55, 0, WHITE, true);
      // beak
      var tip = L.beak;
      var open = J.P.mouthOpen ? 4 * u : 0;
      var bx = h.x + r * 0.82, by = h.y + r * 0.12;
      if (kind === "duck") {
        limb(ctx, pt(bx, by + 2 * u), pt(tip.x, tip.y + 2 * u), 5.5 * u, orange);
        limb(ctx, pt(bx, by + 6 * u), pt(tip.x - 3 * u, tip.y + 5 * u + open), 3.5 * u, dark(orange, 0.15));
      } else if (kind === "eagle") {
        poly(ctx, [pt(bx, by - 4 * u), pt(tip.x - 2 * u, tip.y - 3 * u), pt(tip.x + u, tip.y + 2 * u), pt(tip.x - 2 * u, tip.y + 6 * u), pt(tip.x - 2.5 * u, tip.y + 2 * u), pt(bx, by + 3 * u)], "#f5c033");
      } else if (kind === "parrot") {
        poly(ctx, [pt(bx - 2 * u, by - 6 * u), pt(tip.x - 2 * u, tip.y - 4 * u), pt(tip.x, tip.y + u), pt(tip.x - 3 * u, tip.y + 8 * u), pt(tip.x - 4 * u, tip.y + 2 * u), pt(bx - 2 * u, by + 2 * u)], "#3a3a3a");
        tri(ctx, pt(bx - u, by + 3 * u), pt(tip.x - 6 * u, tip.y + 5 * u + open), pt(bx, by + 6 * u), "#f5a623", false);
      } else if (kind === "flamingo") {
        chain(ctx, [pt(bx - u, by), pt(tip.x - 2 * u, tip.y + u), pt(tip.x - u, tip.y + 7 * u)], 4 * u, 3 * u, "#f7e3c4");
        disc(ctx, tip.x - u, tip.y + 7 * u, 2 * u, DARK);
      } else {
        var bc = kind === "crow" ? "#5a5a63" : orange;
        tri(ctx, pt(bx, by - 3.5 * u), tip, pt(bx, by + 2 * u), bc);
        tri(ctx, pt(bx, by + 2 * u), pt(tip.x - 2 * u, tip.y + 1.5 * u + open), pt(bx - u, by + 5 * u), dark(bc, 0.15));
      }
      if (kind === "chicken" || kind === "rooster") oval(ctx, h.x + r * 0.7, h.y + r * 0.95, r * 0.22, r * (kind === "rooster" ? 0.52 : 0.38), 0, "#e0453a");
      // face
      var closed = !!J.P.eyesClosed || e.face === "sleepy";
      if (kind === "owl") {
        [h.x + r * 0.02, h.x + r * 0.66].forEach(function (x) {
          disc(ctx, x, h.y - r * 0.1, r * 0.33, "#f5d033");
          if (closed) line(ctx, [pt(x - r * 0.22, h.y - r * 0.1), pt(x + r * 0.22, h.y - r * 0.1)], 2, DARK);
          else { disc(ctx, x, h.y - r * 0.1, r * 0.19, DARK, true); disc(ctx, x + r * 0.07, h.y - r * 0.17, r * 0.06, "#ffffff", true); }
        });
      } else {
        var ex = h.x + r * 0.35, ey = h.y - r * 0.18, er = max(1.6 * u, r * 0.2);
        if (kind === "crow" || (kind === "bird" && lum(headCol) < 0.3)) disc(ctx, ex, ey, er * 1.6, WHITE, true);
        if (closed) line(ctx, [pt(ex - er * 1.4, ey), pt(ex + er * 1.4, ey)], 1.6, DARK);
        else {
          var big = (e.face === "surprised" || e.face === "scared" || e.face === "excited") ? 1.35 : 1;
          disc(ctx, ex, ey, er * big, DARK, true); disc(ctx, ex + er * 0.35, ey - er * 0.35, er * 0.38, "#ffffff", true);
        }
        if (e.face === "angry" || e.face === "grumpy") line(ctx, [pt(ex - er * 1.5, ey - er * 2), pt(ex + er * 1.5, ey - er * 1.1)], 1.6, DARK);
        if (e.face === "sad" || e.face === "scared") line(ctx, [pt(ex - er * 1.5, ey - er * 1.1), pt(ex + er * 1.5, ey - er * 2)], 1.6, DARK);
        if (e.face === "happy" || e.face === "shy" || e.face === "excited") oval(ctx, ex, ey + r * 0.45, r * 0.22, r * 0.14, 0, PINK, true);
      }
      hat(ctx, e, h.x, h.y, r);
      // near wing, over everything
      var wc = kind === "penguin" ? dark(fur, 0.1) : (kind === "parrot" ? "#2f80ed" : (kind === "eagle" ? dark(fur, 0.15) : dark(fur, 0.12)));
      wingShape(L.wingTip, wc, 0);
      if (kind === "parrot") limb(ctx, L.wingRoot, pt((L.wingRoot.x + L.wingTip.x) / 2, (L.wingRoot.y + L.wingTip.y) / 2), 4 * u, "#f5d033");
    });
  };

  // ====================================================================
  // swimmers
  // ====================================================================

  var SWIM_COLOURS = { fish: "#f28c28", shark: "#8593a3", whale: "#4d7fb8", dolphin: "#7fa7c9", seal: "#8a7d72" };

  SM.drawCharacter.swimmer = function (ctx, e, J, time) {
    time = time || 0;
    var kind = SWIM_COLOURS[kindOf(e)] ? kindOf(e) : "fish";
    var fur = colourOf(e, SWIM_COLOURS[kind]);
    var belly = (e.colours && e.colours.belly) || light(fur, 0.55);
    var u = J.u, len = J.len, high = J.high;
    var finCol = dark(fur, 0.18);
    framed(ctx, J, function (L) {
      var c = L.body, tb = L.tailBase, tt = L.tailTip;
      var tilt = J.P.bodyTilt || 0;
      function T(x, y) { return turn(pt(c.x + x * len, c.y + y * high), c, tilt); }
      var a = Math.atan2(tt.y - tb.y, tt.x - tb.x) / RAD;
      function flukes(wide, deep) {
        poly(ctx, [polar(tb, a - 90, high * 0.22), polar(tt, a - 90, high * wide), polar(tb, a, len * deep),
                   polar(tt, a + 90, high * wide), polar(tb, a + 90, high * 0.22)], finCol);
      }
      function body(pts) { poly(ctx, pts.map(function (p) { return T(p[0], p[1]); }), fur); }
      function under(pts) { poly(ctx, pts.map(function (p) { return T(p[0], p[1]); }), belly, true); }
      var top = L.finTop;

      if (kind === "seal") {
        // rear flippers, a fat body rising to a round head, a front flipper
        flukes(0.8, 0.38);
        body([[-0.85, -0.25], [-0.45, -0.75], [0.1, -0.9], [0.4, -1.5], [0.7, -1.75], [0.96, -1.4], [1.05, -0.8], [0.88, -0.35], [0.75, 0.45], [0.3, 0.92], [-0.3, 0.9], [-0.85, 0.35]]);
        under([[0.82, -0.3], [0.68, 0.45], [0.28, 0.82], [-0.3, 0.8], [0.1, 0.35], [0.55, 0.0]]);
        var fr = T(0.2, 0.4);
        oval(ctx, lerpx(fr, L.finBottom, 0.6).x, lerpx(fr, L.finBottom, 0.6).y, high * 0.75, high * 0.32, Math.atan2(L.finBottom.y - fr.y, L.finBottom.x - fr.x) / RAD, finCol);
        var muz = T(0.94, -0.85);
        disc(ctx, muz.x, muz.y, high * 0.36, light(fur, 0.3));
        var nz = T(1.06, -1.0);
        disc(ctx, nz.x, nz.y, high * 0.12, DARK, true);
        for (var w = -1; w <= 1; w++) line(ctx, [muz, pt(muz.x + high * 0.8, muz.y + w * high * 0.22 + high * 0.12)], 0.9, "#444444");
        var hd = T(0.62, -1.15);
        face(ctx, hd.x, hd.y, high * 0.62, mood(e, J), eyeFace(J), time);
        hat(ctx, e, hd.x, hd.y - high * 0.2, high * 0.55);
        return;
      }

      if (kind === "whale") {
        flukes(1.05, 0.2);
        body([[-0.8, -0.14], [-0.4, -0.75], [0.15, -1.05], [0.7, -0.95], [0.98, -0.5], [1.02, 0.15], [0.85, 0.65], [0.4, 0.95], [-0.15, 0.85], [-0.8, 0.12]]);
        under([[1.0, 0.2], [0.83, 0.62], [0.4, 0.9], [-0.15, 0.8], [-0.5, 0.45], [0.2, 0.4], [0.65, 0.2]]);
        for (var g = 0; g < 3; g++) line(ctx, [T(0.8 - g * 0.12, 0.45 + g * 0.11), T(0.15 - g * 0.08, 0.55 + g * 0.11)], u * 0.8, dark(belly, 0.2));
        line(ctx, [T(0.99, 0.16), T(0.7, 0.3), T(0.45, 0.22)], u * 1.1, DARK);
        // the spout
        var base = T(0.42, -0.98);
        var h = (1 + 0.15 * sin(time * 5)) * high;
        var water = "#8fd0f5";
        limb(ctx, base, pt(base.x, base.y - h * 0.8), 3.2 * u, water);
        limb(ctx, pt(base.x, base.y - h * 0.8), pt(base.x - h * 0.45, base.y - h * 0.62), 2.6 * u, water);
        limb(ctx, pt(base.x, base.y - h * 0.8), pt(base.x + h * 0.45, base.y - h * 0.62), 2.6 * u, water);
        disc(ctx, base.x - h * 0.55, base.y - h * 0.45, 2.2 * u, water);
        disc(ctx, base.x + h * 0.55, base.y - h * 0.45, 2.2 * u, water);
      } else if (kind === "shark") {
        poly(ctx, [polar(tb, a - 90, high * 0.25), polar(tt, a - 80, high * 1.3), polar(tb, a, len * 0.2), polar(tt, a + 85, high * 0.8), polar(tb, a + 90, high * 0.25)], finCol);
        poly(ctx, [T(-0.3, -0.7), pt(top.x - len * 0.1, top.y - high * 0.35), T(0.25, -0.8)], finCol);
        body([[1.08, -0.05], [0.55, -0.75], [0, -1.0], [-0.5, -0.65], [-0.8, -0.18], [-0.8, 0.18], [-0.4, 0.65], [0.15, 0.85], [0.65, 0.7], [0.95, 0.32]]);
        under([[0.95, 0.28], [0.65, 0.66], [0.15, 0.8], [-0.4, 0.6], [-0.75, 0.18], [0, 0.22], [0.5, 0.1]]);
        // grin with teeth
        poly(ctx, [T(0.92, 0.26), T(0.42, 0.28), T(0.6, 0.62), T(0.8, 0.52)], "#8c3b3b", true);
        for (var th = 0; th < 4; th++) {
          var x = 0.45 + th * 0.12;
          tri(ctx, T(x, 0.28), T(x + 0.055, 0.46), T(x + 0.11, 0.28), WHITE, true);
        }
        for (var s = 0; s < 3; s++) line(ctx, [T(0.24 - s * 0.1, -0.3), T(0.19 - s * 0.1, 0.18)], u, dark(fur, 0.3));
      } else if (kind === "dolphin") {
        flukes(0.85, 0.18);
        poly(ctx, [T(-0.28, -0.8), pt(top.x - len * 0.18, top.y), T(0.16, -0.95)], finCol);
        limb(ctx, T(0.75, 0.05), T(1.15, 0.28), high * 0.42, fur);
        body([[0.82, -0.3], [0.55, -0.82], [0.05, -1.05], [-0.45, -0.7], [-0.8, -0.16], [-0.8, 0.16], [-0.35, 0.55], [0.2, 0.75], [0.65, 0.55], [0.85, 0.2]]);
        under([[0.83, 0.22], [0.65, 0.52], [0.2, 0.7], [-0.35, 0.52], [-0.75, 0.16], [0.1, 0.2], [0.6, 0.05]]);
        line(ctx, [T(1.14, 0.28), T(0.72, 0.18)], u, DARK);
      } else {
        flukes(0.95, 0.12);
        poly(ctx, [T(-0.45, -0.72), top, T(0.35, -0.85)], finCol);
        body([[1.0, 0], [0.72, -0.65], [0.2, -1.0], [-0.35, -0.82], [-0.78, -0.2], [-0.78, 0.2], [-0.35, 0.82], [0.2, 1.0], [0.72, 0.65]]);
        under([[0.82, 0.45], [0.2, 0.93], [-0.35, 0.76], [-0.7, 0.2], [0.1, 0.45]]);
        for (var sc = 0; sc < 3; sc++) {
          var p = T(-0.1 - sc * 0.2, -0.15 + (sc % 2) * 0.35);
          ctx.strokeStyle = dark(fur, 0.15); ctx.lineWidth = 1.1 * u; ctx.beginPath(); ctx.arc(p.x, p.y, high * 0.22, -1.2, 1.2); ctx.stroke();
        }
      }
      // the side fin
      var root = T(0.15, 0.3);
      tri(ctx, pt(root.x + high * 0.25, root.y), L.finBottom, pt(root.x - high * 0.35, root.y + high * 0.1), finCol);
      var f = T(kind === "whale" ? 0.55 : 0.35, kind === "whale" ? -0.3 : -0.1);
      face(ctx, f.x, f.y, high * (kind === "fish" ? 0.82 : kind === "whale" ? 0.55 : 0.7), mood(e, J), eyeFace(J), time);
      hat(ctx, e, f.x, f.y - high * 0.45, high * 0.6);
    });
  };
  function lerpx(a, b, k) { return pt(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k); }

  // ====================================================================
  // crawlers
  // ====================================================================

  var CRAWL_COLOURS = { snake: "#6fae45", worm: "#f29c9f", snail: "#d9b98a", bee: "#f5d033", butterfly: "#8e4bb8", ant: "#7a3b2a", bat: "#5b4a68", ladybug: "#e0453a" };

  SM.drawCharacter.crawler = function (ctx, e, J, time) {
    time = time || 0;
    if (kindOf(e) === "crab") { SM.drawCharacter.spider(ctx, e, J, time); return; }
    var kind = CRAWL_COLOURS[kindOf(e)] ? kindOf(e) : "snake";
    var fur = colourOf(e, CRAWL_COLOURS[kind]);
    var u = J.u, th = J.thick, r = J.headR;
    framed(ctx, J, function (L) {
      var pts = L.points, h = L.head, n = pts.length, mid = pts[5], tailEnd = pts[n - 1];
      var i, p, fast = J.hover ? 22 : 3;
      var beat = sin(time * fast) * 18 + (J.P.wingUp || 0) * 0.4;
      var ph = e.phase || time * 2;
      var moodNow = mood(e, J);
      function head(colour, radius) {
        disc(ctx, h.x, h.y, radius, colour);
        face(ctx, h.x, h.y, radius, moodNow, eyeFace(J), time);
      }
      function antennae(colour) {
        [[-0.1, -0.5], [0.55, 0.05]].forEach(function (s) {
          var tip = pt(h.x + r * (s[1] + 0.5), h.y - r * 2.0 + sin(time * 4 + s[0] * 9) * u);
          line(ctx, [pt(h.x + r * s[0], h.y - r * 0.7), tip], 1.4 * u, colour);
          disc(ctx, tip.x, tip.y, 1.8 * u, colour);
        });
      }
      function legs(count, colour, width) {
        for (var k = 0; k < count; k++) {
          var at = pts[2 + Math.round(k / max(1, count - 1) * (n - 5))];
          var step = sin(ph * 2 + k * Math.PI) * 2.5 * u;
          var knee = pt(at.x + (k - (count - 1) / 2) * 2 * u, at.y + th * 0.2);
          var foot = pt(knee.x + step + (k - (count - 1) / 2) * 2 * u, J.hover ? at.y + th : min(0, at.y + th * 0.75));
          limb(ctx, at, knee, width, colour); limb(ctx, knee, foot, width, colour);
        }
      }

      if (kind === "snake" || kind === "worm") {
        for (i = n - 1; i > 0; i--) limb(ctx, pts[i], pts[i - 1], th * (kind === "snake" ? min(1, 0.3 + (n - i) * 0.13) : 1), fur);
        for (i = n - 2; i > 1; i -= 1) {
          if (kind === "snake") disc(ctx, pts[i].x, pts[i].y - th * 0.06, th * 0.2, dark(fur, 0.25), true);
          else line(ctx, [pt(pts[i].x, pts[i].y - th * 0.45), pt(pts[i].x, pts[i].y + th * 0.45)], u, dark(fur, 0.18));
        }
        if (kind === "snake") {
          var flick = sin(time * 9) > 0.2 || J.P.mouthOpen;
          if (flick) {
            var tongue = pt(h.x + r * 1.9, h.y + r * 0.45);
            line(ctx, [pt(h.x + r * 0.8, h.y + r * 0.4), tongue, pt(tongue.x + 4 * u, tongue.y - 3 * u)], 1.5 * u, "#e0453a");
            line(ctx, [tongue, pt(tongue.x + 4 * u, tongue.y + 3 * u)], 1.5 * u, "#e0453a");
          }
        }
        head(fur, r);
        hat(ctx, e, h.x, h.y, r);
      } else if (kind === "snail") {
        var shellCol = (e.colours && e.colours.shell) || "#c9713d";
        for (i = n - 1; i > 0; i--) limb(ctx, pts[i], pts[i - 1], th, fur);
        var sc = pt(pts[6].x + u, pts[6].y - 9.5 * u);
        disc(ctx, sc.x, sc.y, 11 * u, shellCol);
        disc(ctx, sc.x + u, sc.y + u, 7 * u, light(shellCol, 0.25));
        disc(ctx, sc.x + 1.5 * u, sc.y + 1.5 * u, 3.5 * u, shellCol);
        [[-0.2, 0.2], [0.55, 1.1]].forEach(function (s) {
          var tip = pt(h.x + r * s[1], h.y - r * 2.1 + sin(time * 3 + s[1] * 4) * u);
          limb(ctx, pt(h.x + r * s[0], h.y - r * 0.5), tip, 2 * u, fur);
          disc(ctx, tip.x, tip.y, 2.2 * u, fur);
        });
        head(fur, r);
        hat(ctx, e, h.x, h.y, r);
      } else if (kind === "bee") {
        var wingCol = "#e6f4fd";
        oval(ctx, mid.x + 3 * u, mid.y - th * 0.75, 5 * u, 9 * u, 20 + beat, dark(wingCol, 0.08));
        tri(ctx, pt(tailEnd.x + 2 * u, tailEnd.y - 3 * u), pt(tailEnd.x - 5 * u, tailEnd.y), pt(tailEnd.x + 2 * u, tailEnd.y + 3 * u), DARK);
        legs(3, DARK, 1.6 * u);
        var bc = pt((pts[3].x + tailEnd.x) / 2, (pts[3].y + tailEnd.y) / 2);
        oval(ctx, bc.x, bc.y, 11 * u, th / 2, 0, fur);
        [-3.5, 3].forEach(function (dx) { oval(ctx, bc.x + dx * u, bc.y, 1.8 * u, th * 0.47, 0, "#2b2420", true); });
        antennae(DARK);
        head(fur, r);
        oval(ctx, mid.x - 2 * u, mid.y - th * 0.8, 5.5 * u, 10 * u, -22 - beat, wingCol);
      } else if (kind === "ladybug") {
        legs(3, DARK, 2 * u);
        var shellAt = pt((pts[2].x + tailEnd.x) / 2, mid.y);
        if (J.hover > 0 || e.pose === "fly") {
          oval(ctx, shellAt.x - 3 * u, shellAt.y - th * 0.7, 4 * u, 10 * u, -30 - beat, "#e6f4fd");
        }
        var dome = [];
        for (i = 0; i <= 10; i++) {
          var ang = Math.PI + i / 10 * Math.PI;
          dome.push(pt(shellAt.x + cos(ang) * 11.5 * u, shellAt.y + th * 0.25 + sin(ang) * th * 0.85));
        }
        antennae(DARK);
        disc(ctx, h.x, h.y, r, "#3a3a3a");
        poly(ctx, dome, fur);
        [[-6, -0.15], [0, -0.45], [5, -0.1], [-1, 0.05]].forEach(function (s) {
          disc(ctx, shellAt.x + s[0] * u, shellAt.y + s[1] * th, 2.2 * u, "#2b2420", true);
        });
        disc(ctx, h.x + r * 0.25, h.y - r * 0.12, r * 0.24, WHITE, true);
        disc(ctx, h.x + r * 0.7, h.y - r * 0.12, r * 0.24, WHITE, true);
        face(ctx, h.x, h.y, r, moodNow, eyeFace(J), time);
      } else if (kind === "ant") {
        var far = dark(fur, 0.25);
        [2, 5, 7].forEach(function (k, idx) {
          var step = sin(ph * 2 + idx * Math.PI + Math.PI) * 3 * u;
          line(ctx, [pts[k], pt(pts[k].x + (idx - 1) * 5 * u, pts[k].y - th * 0.3), pt(pts[k].x + (idx - 1) * 9 * u + step, min(0, pts[k].y + th * 0.8))], 1.8 * u, far);
        });
        oval(ctx, pts[8].x, pts[8].y - u, 8 * u, 6 * u, 0, fur);
        disc(ctx, pts[5].x, pts[5].y - u, 3.8 * u, fur);
        [3, 4, 6].forEach(function (k, idx) {
          var step = sin(ph * 2 + idx * Math.PI) * 3 * u;
          var at = pts[k];
          var knee = pt(at.x + (1 - idx) * 4 * u, at.y - th * 0.1);
          limb(ctx, at, knee, 1.6 * u, far);
          limb(ctx, knee, pt(knee.x + (1 - idx) * 4 * u + step, min(0, at.y + th * 0.8)), 1.6 * u, far);
        });
        antennae(far);
        head(fur, r);
        hat(ctx, e, h.x, h.y, r);
      } else if (kind === "butterfly") {
        var pattern = (e.colours && e.colours.belly) || "#f28c28";
        var flap = 0.6 + 0.4 * Math.abs(sin(time * (J.hover ? 9 : 2) + (J.P.wingUp || 0) * 0.02));
        var root = pt(mid.x, mid.y - th * 0.3);
        var draw2 = function (dx, colour, inner) {
          oval(ctx, root.x - 11 * u * flap + dx, root.y - 13 * u, 11 * u * flap, 14 * u, -18, colour);
          oval(ctx, root.x - 8 * u * flap + dx, root.y + 6 * u, 8 * u * flap, 9 * u, 22, colour);
          disc(ctx, root.x - 12 * u * flap + dx, root.y - 15 * u, 4.5 * u * flap, inner, true);
          disc(ctx, root.x - 9 * u * flap + dx, root.y + 6 * u, 3 * u * flap, "#f5d033", true);
          disc(ctx, root.x - 8 * u * flap + dx, root.y - 6 * u, 2 * u * flap, WHITE, true);
        };
        draw2(17 * u * flap, dark(fur, 0.2), dark(pattern, 0.2));
        limb(ctx, pts[1], tailEnd, th, "#3a3040");
        draw2(0, fur, pattern);
        antennae("#3a3040");
        head(light(fur, 0.35), r);
        hat(ctx, e, h.x, h.y, r);
      } else {
        // bat
        var wingUp = sin(time * (J.hover ? 10 : 2)) * (J.hover ? 14 : 4) + (J.P.wingUp || 0) * 0.15;
        var c = pt((h.x + mid.x) / 2 - u, mid.y);
        var membrane = dark(fur, 0.18);
        [1, -1].forEach(function (side) {
          var rt = pt(c.x + side * 4 * u, c.y - 3 * u);
          var lift = wingUp * u * (J.hover ? 1 : 0.4);
          poly(ctx, [rt, pt(rt.x + side * 12 * u, rt.y - 8 * u - lift), pt(rt.x + side * 27 * u, rt.y - 6 * u - lift * 1.4),
                     pt(rt.x + side * 22 * u, rt.y + 3 * u - lift * 0.8), pt(rt.x + side * 17 * u, rt.y + 1 * u - lift * 0.6),
                     pt(rt.x + side * 13 * u, rt.y + 8 * u - lift * 0.4), pt(rt.x + side * 8 * u, rt.y + 4 * u), pt(rt.x, rt.y + 9 * u)], membrane);
        });
        limb(ctx, pt(c.x - 2 * u, c.y + 7 * u), pt(c.x - 3 * u, c.y + 12 * u), 2 * u, membrane);
        limb(ctx, pt(c.x + 3 * u, c.y + 7 * u), pt(c.x + 4 * u, c.y + 12 * u), 2 * u, membrane);
        oval(ctx, c.x, c.y + u, 7 * u, 9 * u, 0, fur);
        tri(ctx, pt(h.x - r * 0.9, h.y - r * 0.3), pt(h.x - r * 0.7, h.y - r * 1.75), pt(h.x - r * 0.05, h.y - r * 0.85), fur);
        tri(ctx, pt(h.x + r * 0.2, h.y - r * 0.85), pt(h.x + r * 0.8, h.y - r * 1.7), pt(h.x + r * 0.95, h.y - r * 0.25), fur);
        head(light(fur, 0.15), r);
        tri(ctx, pt(h.x + r * 0.35, h.y + r * 0.45), pt(h.x + r * 0.45, h.y + r * 0.75), pt(h.x + r * 0.55, h.y + r * 0.45), WHITE, true);
        hat(ctx, e, h.x, h.y, r);
      }
    });
  };

  // ====================================================================
  // octopus
  // ====================================================================

  SM.drawCharacter.octopus = function (ctx, e, J, time) {
    time = time || 0;
    var fur = colourOf(e, "#b05fc0");
    var u = J.u;
    framed(ctx, J, function (L) {
      var h = L.head, r = J.headR, i;
      function arm(a, colour) {
        limb(ctx, a[0], a[1], 8 * u, colour);
        limb(ctx, a[1], a[2], 5.5 * u, colour);
        disc(ctx, (a[0].x + a[1].x) / 2, (a[0].y + a[1].y) / 2 + 1.5 * u, 1.5 * u, light(fur, 0.55), true);
        disc(ctx, (a[1].x + a[2].x) / 2, (a[1].y + a[2].y) / 2 + u, 1.2 * u, light(fur, 0.55), true);
      }
      for (i = 1; i < 8; i += 2) if (i !== 7) arm(L.arms[i], dark(fur, 0.18));
      oval(ctx, h.x, h.y, r, r * 1.05, (J.P.bodyTilt || 0), fur);
      oval(ctx, h.x - r * 0.35, h.y - r * 0.55, r * 0.22, r * 0.16, -30, light(fur, 0.45), true);
      oval(ctx, h.x, h.y + r * 0.78, r * 0.92, r * 0.42, 0, fur, true);
      for (i = 0; i < 7; i += 2) arm(L.arms[i], fur);
      arm(L.arms[7], fur);
      face(ctx, h.x - r * 0.05, h.y + r * 0.05, r * 0.95, mood(e, J), eyeFace(J), time);
      hat(ctx, e, h.x, h.y - r * 0.05, r);
    });
  };

  // ====================================================================
  // spider and crab
  // ====================================================================

  SM.drawCharacter.spider = function (ctx, e, J, time) {
    time = time || 0;
    var crab = kindOf(e) === "crab";
    var fur = colourOf(e, crab ? "#e0573a" : "#3f3548");
    var u = J.u;
    framed(ctx, J, function (L) {
      var b = L.body, h = L.head, i;
      var legW = (crab ? 4 : 2.6) * u;
      function leg(l, colour) { limb(ctx, l[0], l[1], legW, colour); limb(ctx, l[1], l[2], legW * 0.85, colour); }
      function claw(at, colour, open) {
        var a = open ? 34 : 18;
        disc(ctx, at.x, at.y, 5 * u, colour);
        tri(ctx, pt(at.x, at.y - 2 * u), polar(at, -55 - a, 13 * u), polar(at, -55, 5 * u), colour);
        tri(ctx, pt(at.x, at.y - 2 * u), polar(at, -55 + a, 13 * u), polar(at, -55, 5 * u), colour);
      }
      // far legs are the odd ones
      for (i = 1; i < 8; i += 2) if (i !== 7) leg(L.legs[i], crab ? dark(fur, 0.2) : light(fur, 0.12));
      if (crab) {
        var cc = pt((b.x + h.x) / 2, (b.y + h.y) / 2);
        for (i = 0; i < 8; i += 2) leg(L.legs[i], fur);
        oval(ctx, cc.x, cc.y, 17 * u, 10 * u, J.P.bodyTilt || 0, fur);
        var snap = J.P.mouthOpen || sin(time * 5) > 0.6;
        var f = L.legs[7][2], k = L.legs[0][2];
        var near = pt(f.x + u, min(f.y - 6 * u, cc.y - 2 * u)), far = pt(k.x - u, min(k.y - 6 * u, cc.y - 2 * u));
        limb(ctx, pt(cc.x + 11 * u, cc.y), near, 4 * u, fur); claw(near, fur, snap);
        limb(ctx, pt(cc.x - 11 * u, cc.y), far, 4 * u, fur); claw(far, fur, snap);
        [-4, 6].forEach(function (dx) {
          limb(ctx, pt(cc.x + dx * u, cc.y - 7 * u), pt(cc.x + dx * u, cc.y - 14 * u), 2.5 * u, fur);
          disc(ctx, cc.x + dx * u, cc.y - 15 * u, 3.6 * u, WHITE);
          if (J.P.eyesClosed) line(ctx, [pt(cc.x + (dx - 2.5) * u, cc.y - 15 * u), pt(cc.x + (dx + 2.5) * u, cc.y - 15 * u)], 1.4, DARK);
          else disc(ctx, cc.x + (dx + 0.8) * u, cc.y - 15 * u, 1.8 * u, DARK, true);
        });
        var mouth = e.face === "sad" ? -1 : 1;
        line(ctx, [pt(cc.x - 2 * u, cc.y + (2 - mouth) * u), pt(cc.x + u, cc.y + (2 + mouth) * u), pt(cc.x + 4 * u, cc.y + (2 - mouth) * u)], 1.4 * u, DARK);
        hat(ctx, e, cc.x + u, cc.y - 9 * u, 8 * u);
        return;
      }
      disc(ctx, b.x, b.y, J.bodyR, fur);
      oval(ctx, b.x - 2 * u, b.y - 4 * u, 3.5 * u, 2.5 * u, -25, light(fur, 0.35), true);
      for (i = 0; i < 8; i += 2) leg(L.legs[i], fur);
      leg(L.legs[7], fur);
      var r = J.headR * 1.1;
      disc(ctx, h.x, h.y, r, fur);
      disc(ctx, h.x + r * 0.22, h.y - r * 0.12, r * 0.3, WHITE, true);
      disc(ctx, h.x + r * 0.72, h.y - r * 0.12, r * 0.3, WHITE, true);
      disc(ctx, h.x - r * 0.1, h.y - r * 0.62, r * 0.14, WHITE, true);
      disc(ctx, h.x + r * 0.4, h.y - r * 0.68, r * 0.14, WHITE, true);
      face(ctx, h.x, h.y, r, mood(e, J), eyeFace(J), time);
      hat(ctx, e, h.x, h.y, r);
    });
  };
})();
