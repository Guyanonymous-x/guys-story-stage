// Paper-doll rigs: joint positions for each pose, pure numbers, no drawing.
// Angles are degrees. For legs and arms, 0 is straight down and positive
// swings forward (toward the way the character faces). A second number is
// the knee or elbow bend. Lengths are in stage units at scale 1.
(function () {
  var SM = globalThis.SM = globalThis.SM || {};
  SM.STAGE = SM.STAGE || { W: 960, H: 420, GROUND: 330 };

  var RAD = Math.PI / 180;
  function dir(deg) { var a = deg * RAD; return { x: Math.sin(a), y: Math.cos(a) }; }
  function add(p, d, len) { return { x: p.x + d.x * len, y: p.y + d.y * len }; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  // Poses beyond the core ones live in poses.js as SM.poses[family][pose].
  // Returns true when one was applied.
  function extraPose(family, e, P, t) {
    var table = SM.poses && SM.poses[family];
    var fn = table && table[e.pose];
    if (!fn) return false;
    fn(P, e, t);
    return true;
  }

  // Width and face of a thing without a rig: the core table here, then
  // SM.spriteDims from sprites.js.
  function propWidth(kind) {
    if (PROP_WIDTH[kind]) return PROP_WIDTH[kind];
    var dims = SM.spriteDims && SM.spriteDims[kind];
    return dims && dims.hw ? dims.hw : 20;
  }
  function propFace(kind) {
    if (PROP_FACE[kind]) return PROP_FACE[kind];
    var dims = SM.spriteDims && SM.spriteDims[kind];
    return dims && dims.face ? dims.face : [0, -14, 10];
  }

  // ---------- biped ----------

  var BIPED = { thigh: 30, shin: 30, torso: 46, neck: 6, headR: 19, upperArm: 21, foreArm: 21, hipGap: 4 };

  // D81: how it is done shows in the body: lean (+ forward), head (+ down),
  // a bounce while moving, arms held out to balance
  var MANNER_BODY = {
    quickly: { lean: 6 }, slowly: { head: 4 }, carefully: { lean: 6, head: 8, armsOut: true },
    happily: { bounce: 4, head: -4 }, sadly: { lean: 6, head: 16 }, angrily: { lean: 8, head: 6, fists: true },
    sleepily: { lean: 4, head: 18 }, proudly: { lean: -6, head: -10 }, quietly: { lean: 6, head: 6 },
    loudly: { head: -6, fists: true }
  };
  var MANNER_QUAD = {
    quickly: { tilt: -4 }, happily: { bounce: 3, wag: 25 }, sadly: { dip: 0.5, wag: -1 }, sleepily: { dip: 0.4 },
    proudly: { tilt: -8 }, angrily: { dip: 0.3, tilt: 4 }, carefully: { dip: 0.2 }, quietly: { dip: 0.2 }
  };
  function moving(pose) { return pose === "walk" || pose === "run" || pose === "skip" || pose === "march" || pose === "tiptoe" || pose === "sneak"; }

  function bipedPosture(e, t) {
    var P = { lean: 0, bounce: 0, pelvisH: BIPED.thigh + BIPED.shin, legF: [0, 0], legB: [0, 0],
              armF: [8, 10], armB: [-8, 10], headTilt: 0, lie: 0, eyesClosed: false };
    var ph = e.phase || 0;
    var s = Math.sin(ph), c = Math.cos(ph);
    var air = e.y < -2;
    switch (e.pose) {
      case "walk":
        P.legF = [28 * s, 26 * Math.max(0, c)]; P.legB = [-28 * s, 26 * Math.max(0, -c)];
        P.armF = [-30 * s, 18]; P.armB = [30 * s, 18];
        P.bounce = 3 * Math.abs(c); P.lean = 4; break;
      case "run":
        P.legF = [46 * s, 55 * Math.max(0, c)]; P.legB = [-46 * s, 55 * Math.max(0, -c)];
        P.armF = [-50 * s, 75]; P.armB = [50 * s, 75];
        P.bounce = 6 * Math.abs(c); P.lean = 14; break;
      case "hop":
        P.legF = air ? [22, 50] : [2, 6]; P.legB = air ? [18, 50] : [-2, 6];
        P.armF = air ? [45, 25] : [-15, 10]; P.armB = air ? [40, 25] : [-20, 10]; break;
      case "sit":
        P.pelvisH = BIPED.shin + 2; P.legF = [88, 86]; P.legB = [92, 90];
        P.armF = [28, 35]; P.armB = [22, 35]; break;
      case "sleep":
        P.lie = 1; P.eyesClosed = true; P.legF = [6, 6]; P.legB = [-4, 4];
        P.armF = [25, 15]; P.armB = [-5, 10]; break;
      case "jump":
        P.legF = [35, 70]; P.legB = [28, 70]; P.armF = [165, 0]; P.armB = [160, 0]; break;
      case "dance": {
        var tt = t * 6;
        P.lean = 10 * Math.sin(tt * 0.7); P.headTilt = 8 * Math.sin(tt * 0.7);
        P.armF = [120 + 35 * Math.sin(tt), 15]; P.armB = [120 - 35 * Math.sin(tt), 15];
        P.legF = [18 * Math.sin(tt * 0.5), 22]; P.legB = [-18 * Math.sin(tt * 0.5), 22];
        P.bounce = 5 * Math.abs(Math.sin(tt * 0.5)); break;
      }
      case "eat":
        P.armF = [95 + 8 * Math.sin(t * 12), 128]; P.armB = [-5, 10]; P.lean = 5; P.headTilt = 6; break;
      case "lean":
        P.lean = 24; P.headTilt = 12; P.armF = [38, 20]; P.armB = [25, 20]; break;
      case "hug":
        // arms out and round, a small lean in, head tipped
        P.lean = 10; P.headTilt = 10; P.armF = [62 + 3 * Math.sin(t * 4), 78]; P.armB = [48, 90]; P.legF = [4, 2]; P.legB = [-4, 2]; break;
      case "bend":
        P.lean = 58; P.armF = [75, 10]; P.armB = [65, 10]; P.legF = [6, 28]; P.legB = [-6, 28]; break;
      case "wave":
        P.armF = [165 + 15 * Math.sin(t * 10), 25]; P.armB = [-8, 10]; break;
      case "stop":
        // hand up, palm out, feet planted: "Do not do that!"
        P.armF = [100, 80]; P.armB = [-12, 8]; P.lean = -4; P.legF = [10, 4]; P.legB = [-10, 4]; break;
      default:
        if (!extraPose("biped", e, P, t)) P.bounce = 1.2 * Math.sin(t * 2.2);
    }
    // D81: two things at once: the arms do the other one ("waves as he walks")
    if (e.armPose && e.armPose !== e.pose && !P.lie) {
      var A = bipedPosture({ pose: e.armPose, phase: e.phase, y: e.y, def: e.def, scale: e.scale, facing: e.facing, family: e.family }, t);
      P.armF = A.armF; P.armB = A.armB;
    }
    var how = e.manner && !P.lie ? MANNER_BODY[e.manner] : null;
    if (how) {
      P.lean += how.lean || 0;
      P.headTilt += how.head || 0;
      if (how.bounce && moving(e.pose)) P.bounce += how.bounce * Math.abs(Math.sin(ph));
      if (how.armsOut && !e.armPose && moving(e.pose)) { P.armF = [95, 5]; P.armB = [-80, 5]; }
      if (how.fists && !e.armPose && moving(e.pose)) { P.armF = [P.armF[0] * 0.6 + 20, 110]; P.armB = [P.armB[0] * 0.6 - 10, 110]; }
    }
    if (e.blend && e.blendFrom && e.blendK < 1) {
      // soft change between poses
      var Q = e.blendFrom, k = e.blendK;
      ["lean", "bounce", "pelvisH", "headTilt", "lie"].forEach(function (key) { P[key] = lerp(Q[key], P[key], k); });
      ["legF", "legB", "armF", "armB"].forEach(function (key) {
        P[key] = [lerp(Q[key][0], P[key][0], k), lerp(Q[key][1], P[key][1], k)];
      });
    }
    return P;
  }

  // Joint positions in the character's own frame: feet at (0,0), up is -y,
  // forward is +x. The renderer flips for facing.
  function bipedJoints(e, t) {
    var P = bipedPosture(e, t);
    var u = (e.scale || 1) * ((e.def && e.def.heightMul) || 1);
    var airY = e.y || 0;
    var pelvis = { x: 0, y: -(P.pelvisH + P.bounce) * u + airY };
    var hipF = { x: pelvis.x + BIPED.hipGap * u, y: pelvis.y };
    var hipB = { x: pelvis.x - BIPED.hipGap * u, y: pelvis.y };
    var kneeF = add(hipF, dir(P.legF[0]), BIPED.thigh * u);
    var ankleF = add(kneeF, dir(P.legF[0] - P.legF[1]), BIPED.shin * u);
    var kneeB = add(hipB, dir(P.legB[0]), BIPED.thigh * u);
    var ankleB = add(kneeB, dir(P.legB[0] - P.legB[1]), BIPED.shin * u);
    var up = dir(180 - P.lean);
    var shoulder = add(pelvis, up, BIPED.torso * u);
    var headC = add(shoulder, dir(180 - P.lean - P.headTilt), (BIPED.neck + BIPED.headR) * u);
    var shF = { x: shoulder.x + 1 * u, y: shoulder.y + 2 * u };
    var shB = { x: shoulder.x - 1 * u, y: shoulder.y + 2 * u };
    var elbowF = add(shF, dir(P.armF[0]), BIPED.upperArm * u);
    var handF = add(elbowF, dir(P.armF[0] + P.armF[1]), BIPED.foreArm * u);
    var elbowB = add(shB, dir(P.armB[0]), BIPED.upperArm * u);
    var handB = add(elbowB, dir(P.armB[0] + P.armB[1]), BIPED.foreArm * u);
    var J = { pelvis: pelvis, hipF: hipF, hipB: hipB, kneeF: kneeF, ankleF: ankleF, kneeB: kneeB, ankleB: ankleB,
              shoulder: shoulder, headC: headC, elbowF: elbowF, handF: handF, elbowB: elbowB, handB: handB,
              headR: BIPED.headR * u, u: u, P: P, lean: P.lean, headTilt: P.headTilt };
    if (P.lie > 0) {
      // lie down: turn the whole figure onto its back along the ground
      var ang = P.lie * Math.PI / 2 * -1;
      var lift = 15 * u * P.lie;
      Object.keys(J).forEach(function (k) {
        var p = J[k];
        if (!p || typeof p.x !== "number") return;
        var x = p.x, y = p.y;
        J[k] = { x: x * Math.cos(ang) - y * Math.sin(ang), y: x * Math.sin(ang) + y * Math.cos(ang) - lift };
      });
      J.lying = true;
    }
    return J;
  }

  // ---------- quadruped ----------

  var QUAD = { bodyLen: 68, bodyH: 30, legSeg: 18, headR: 15, standH: 47 };

  function quadPosture(e, t) {
    var P = { tilt: 0, bounce: 0, bodyH: QUAD.standH, legFN: [0, 0], legFF: [0, 0], legBN: [0, 0], legBF: [0, 0],
              headDip: 0, tailWag: 0, eyesClosed: false, lie: 0 };
    var ph = e.phase || 0;
    var s = Math.sin(ph), c = Math.cos(ph);
    var air = e.y < -2;
    switch (e.pose) {
      case "walk":
        P.legFN = [25 * s, 22 * Math.max(0, -c)]; P.legBF = [25 * s, 22 * Math.max(0, -c)];
        P.legFF = [-25 * s, 22 * Math.max(0, c)]; P.legBN = [-25 * s, 22 * Math.max(0, c)];
        P.bounce = 2 * Math.abs(c); P.tailWag = 10 * s; break;
      case "run":
        P.legFN = [40 * s, 35 * Math.max(0, -c)]; P.legBF = [40 * s, 35 * Math.max(0, -c)];
        P.legFF = [-40 * s, 35 * Math.max(0, c)]; P.legBN = [-40 * s, 35 * Math.max(0, c)];
        P.bounce = 5 * Math.abs(c); P.tilt = -4; P.tailWag = 15 * s; break;
      case "hop": case "jump":
        P.legFN = P.legFF = air ? [40, 20] : [5, 5]; P.legBN = P.legBF = air ? [-40, 20] : [-5, 5]; P.tilt = air ? -10 : 0; break;
      case "sit":
        P.tilt = -32; P.bodyH = QUAD.standH - 6; P.legBN = [-70, 100]; P.legBF = [-72, 100];
        P.legFN = [28, 0]; P.legFF = [30, 0]; break;
      case "sleep":
        P.lie = 1; P.bodyH = QUAD.bodyH / 2 + 2; P.eyesClosed = true;
        P.legFN = [60, 90]; P.legFF = [62, 90]; P.legBN = [-60, 90]; P.legBF = [-62, 90];
        // dreaming: a back leg kicks and scratches (idle habit)
        if (e.scratchUntil > t) P.legBN = [-60 + 28 * Math.sin(t * 28), 60 + 25 * Math.abs(Math.sin(t * 28))];
        break;
      case "eat":
        P.headDip = 1; P.tilt = 10; P.legFN = [8, 0]; P.legFF = [6, 0]; break;
      case "dance": {
        var tt = t * 6;
        P.bounce = 6 * Math.abs(Math.sin(tt * 0.5)); P.tilt = -12 + 8 * Math.sin(tt * 0.7);
        P.legFN = [30 + 20 * Math.sin(tt), 10]; P.legFF = [30 - 20 * Math.sin(tt), 10];
        P.tailWag = 25 * Math.sin(tt); break;
      }
      case "lean":
        P.tilt = -10; P.headDip = 0.2; P.tailWag = 20 * Math.sin(t * 10); break;
      case "hug":
        // up on the back legs, both front legs reaching round
        P.tilt = -35; P.bodyH = QUAD.standH + 2; P.legBN = [-28, 36]; P.legBF = [-30, 36];
        P.legFN = [70 + 3 * Math.sin(t * 4), 30]; P.legFF = [60, 35]; P.tailWag = 25 * Math.sin(t * 10); break;
      case "wave":
        P.legFN = [80 + 15 * Math.sin(t * 10), 10]; P.tilt = -15; break;
      case "stop":
        // up on the back legs, a front paw held out
        P.tilt = -40; P.bodyH = QUAD.standH + 4; P.legBN = [-30, 40]; P.legBF = [-32, 40];
        P.legFN = [85, 0]; P.legFF = [45, 20]; break;
      default:
        if (!extraPose("quadruped", e, P, t)) { P.bounce = 0.8 * Math.sin(t * 2.5); P.tailWag = 8 * Math.sin(t * 3); }
        // the horse's tail swishes at a fly, a hoof stamps (idle habit)
        if (e.flickUntil > t) P.tailWag = 50 * Math.sin(t * 22);
        if (e.stampUntil > t) P.legFN = [25, 45 * Math.abs(Math.sin(t * 16))];
    }
    // D81: how it is done: a wagging tail, a head hung low, a proud nose up
    var how = e.manner && !P.lie ? MANNER_QUAD[e.manner] : null;
    if (how) {
      P.tilt += how.tilt || 0;
      P.headDip = Math.max(P.headDip, how.dip || 0);
      if (how.bounce && moving(e.pose)) P.bounce += how.bounce * Math.abs(Math.sin(ph));
      if (how.wag > 0) P.tailWag = how.wag * Math.sin(t * 16);
      else if (how.wag < 0) P.tailWag = 0;
    }
    return P;
  }

  function rot(p, deg) {
    var a = deg * RAD;
    return { x: p.x * Math.cos(a) - p.y * Math.sin(a), y: p.x * Math.sin(a) + p.y * Math.cos(a) };
  }

  function quadJoints(e, t) {
    var P = quadPosture(e, t);
    var u = (e.scale || 1) * (e.def && e.def.size ? e.def.size : 1);
    var airY = e.y || 0;
    var bodyC = { x: 0, y: -(P.bodyH + P.bounce) * u + airY };
    // tilt is + nose down
    function at(dx, dy) { var r = rot({ x: dx * u, y: dy * u }, P.tilt); return { x: bodyC.x + r.x, y: bodyC.y + r.y }; }
    var hipF = at(QUAD.bodyLen / 2 - 8, QUAD.bodyH / 2 - 4);
    var hipB = at(-(QUAD.bodyLen / 2 - 8), QUAD.bodyH / 2 - 4);
    function leg(hip, a) {
      var knee = add(hip, dir(a[0]), QUAD.legSeg * u);
      var paw = add(knee, dir(a[0] - a[1]), QUAD.legSeg * u);
      return { knee: knee, paw: paw };
    }
    var neckBase = at(QUAD.bodyLen / 2 - 2, -QUAD.bodyH / 2 + 4);
    var headC = P.headDip
      ? { x: neckBase.x + 14 * u, y: neckBase.y + 24 * u * P.headDip }
      : { x: neckBase.x + 10 * u, y: neckBase.y - 12 * u };
    var tailBase = at(-QUAD.bodyLen / 2 + 2, -QUAD.bodyH / 2 + 6);
    var tail = [tailBase];
    var tang = -135 + P.tailWag;
    for (var i = 0; i < 3; i++) {
      tail.push(add(tail[tail.length - 1], dir(tang), 9 * u));
      tang += 15 + P.tailWag * 0.5;
    }
    return {
      bodyC: bodyC, tilt: P.tilt, bodyLen: QUAD.bodyLen * u, bodyH: QUAD.bodyH * u,
      hipF: hipF, hipB: hipB,
      FN: leg(hipF, P.legFN), FF: leg({ x: hipF.x - 3 * u, y: hipF.y }, P.legFF),
      BN: leg(hipB, P.legBN), BF: leg({ x: hipB.x - 3 * u, y: hipB.y }, P.legBF),
      neckBase: neckBase, headC: headC, headR: QUAD.headR * u, tail: tail, u: u, P: P
    };
  }

  // ---------- things without limbs ----------
  // Anything can act. A rock walks by rocking along, dances by swaying,
  // sleeps by lying down, hugs by leaning in. The posture is a small
  // transform of the whole cutout about its base: shift, turn, squash.
  // Where each shape's face sits, in the shape's own frame at scale 1:
  // [x, y, radius]. The face is also the mouth, where held or eaten
  // things go.
  var PROP_FACE = {
    apple: [0, -13, 9], ball: [0, -15, 10], box: [0, -20, 13], rock: [0, -14, 10],
    flower: [0, -50, 6.5], tree: [0, -44, 10], house: [0, -62, 12], fence: [0, -34, 8],
    sun: [0, 0, 16], cloud: [0, -2, 12]
  };
  var PROP_WIDTH = { apple: 14, ball: 16, box: 24, rock: 24, flower: 14, tree: 52, house: 72, fence: 62, sun: 30, cloud: 40 };

  function propPose(e, t) {
    var P = { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1, lie: 0, eyesClosed: false };
    var ph = e.phase || 0;
    var s = Math.sin(ph), c = Math.cos(ph);
    var air = (e.y || 0) < -2;
    switch (e.pose) {
      case "walk": P.rot = 7 * s; P.dy = -3 * Math.abs(c); break;
      case "run": P.rot = 12 + 6 * s; P.dy = -6 * Math.abs(c); P.sx = 1.06; P.sy = 0.96; break;
      case "hop": if (air) { P.sx = 0.9; P.sy = 1.12; } else { P.sx = 1.1; P.sy = 0.9; } break;
      case "jump": P.sx = 0.92; P.sy = 1.1; break;
      case "sit": P.sx = 1.12; P.sy = 0.82; break;
      case "sleep": P.lie = 1; P.eyesClosed = true; break;
      case "dance": {
        var tt = t * 6;
        P.rot = 14 * Math.sin(tt * 0.7); P.dy = -5 * Math.abs(Math.sin(tt * 0.5));
        P.sy = 1 + 0.05 * Math.sin(tt); P.sx = 1 - 0.04 * Math.sin(tt); break;
      }
      case "eat": P.rot = 10; P.sy = 1 + 0.06 * Math.sin(t * 12); break;
      case "lean": P.rot = 22; break;
      case "hug": P.rot = 16; P.sx = 1.04; P.sy = 0.98; break;
      case "bend": P.rot = 32; P.sy = 0.92; break;
      case "wave": P.rot = 8 * Math.sin(t * 10); break;
      case "stop": P.rot = -6; P.sy = 1.06; break;
      default: if (!extraPose("prop", e, P, t)) P.sy = 1 + 0.012 * Math.sin(t * 2.2);
    }
    if (e.blend && e.blendFrom && e.blendK < 1 && e.blendFrom.sx !== undefined) {
      var Q = e.blendFrom, k = e.blendK;
      ["dx", "dy", "rot", "sx", "sy", "lie"].forEach(function (key) { P[key] = lerp(Q[key], P[key], k); });
    }
    return P;
  }

  // Where a prop's face (and mouth) is, in stage coordinates, after its
  // pose. baseY is the ground line or the sky line the prop stands on.
  function propFacePoint(e, t, baseY) {
    var f = propFace(e.kind);
    var k = e.family === "sky" ? 1 : (e.scale || 1);
    var P = propPose(e, t);
    var hw = propWidth(e.kind) * k;
    var fx = f[0] * k * P.sx, fy = f[1] * k * P.sy;
    var ang = (P.rot - 80 * P.lie) * RAD * (e.facing || 1);
    var rx = fx * Math.cos(ang) - fy * Math.sin(ang);
    var ry = fx * Math.sin(ang) + fy * Math.cos(ang);
    return { x: e.x + (e.facing || 1) * (rx + P.dx), y: baseY + ry + P.dy - hw * P.lie + (e.y || 0), r: f[2] * k };
  }

  // The point a held thing hangs from, in stage coordinates.
  function handPoint(e, t) {
    var G = SM.STAGE.GROUND;
    if (e.family === "biped") {
      var J = bipedJoints(e, t);
      return { x: e.x + e.facing * J.handF.x, y: G + J.handF.y };
    }
    if (SM.rigs.handPoints && SM.rigs.handPoints[e.family]) return SM.rigs.handPoints[e.family](e, t);
    if (e.family === "quadruped") {
      var Q = quadJoints(e, t);
      return { x: e.x + e.facing * (Q.headC.x + Q.headR * 0.9), y: G + Q.headC.y + Q.headR * 0.4 };
    }
    var baseY = e.family === "sky" ? (e.skyY || 70) : G;
    var fp = propFacePoint(e, t, baseY);
    return { x: fp.x + (e.facing || 1) * fp.r * 0.9, y: fp.y + fp.r * 0.6 };
  }

  SM.rigs = { bipedJoints: bipedJoints, quadJoints: quadJoints, handPoint: handPoint, handPoints: {},
              propPose: propPose, propFacePoint: propFacePoint, PROP_FACE: PROP_FACE, PROP_WIDTH: PROP_WIDTH,
              propWidth: propWidth, propFace: propFace, extraPose: extraPose,
              BIPED: BIPED, QUAD: QUAD, dir: dir, clamp01: clamp01 };
})();
