// js/stage/poses.js: the version 1 poses for every rig family. Each pose
// edits the posture object P in place. Bipeds, quadrupeds and props are
// written out one by one. Birds, swimmers, crawlers, octopuses and spiders
// share one plain description of each pose (a "gesture") that each family
// turns into its own posture fields.
(function () {
  var SM = globalThis.SM = globalThis.SM || {};
  SM.poses = SM.poses || {};

  var RAD = Math.PI / 180;
  var sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min;

  // the moving cycle: follows the gait phase, or keeps going by the clock
  // when the thing acts without travelling
  function cyc(e, t) { return e.phase ? e.phase : (t || 0) * 6; }

  function table(name) { SM.poses[name] = SM.poses[name] || {}; return SM.poses[name]; }

  // ---------- biped ----------

  var B = table("biped");

  // height of the hips that puts the lower foot on the ground
  function stance(P) {
    function h(leg) { return 30 * cos(leg[0] * RAD) + 30 * cos((leg[0] - leg[1]) * RAD); }
    P.pelvisH = max(h(P.legF), h(P.legB), 8);
  }
  function legs(P, front, back) { P.legF = front; P.legB = back; stance(P); }
  function arms(P, front, back) { P.armF = front; P.armB = back; }

  B.skip = function (P, e, t) {
    var ph = cyc(e, t), s = sin(ph), c = cos(ph);
    P.legF = [30 * s, 80 * max(0, c)]; P.legB = [-30 * s, 80 * max(0, -c)];
    arms(P, [-55 * s, 25], [55 * s, 25]);
    P.bounce = 14 * abs(s); P.lean = 4; P.headTilt = -5;
  };
  B.crawl = function (P, e, t) {
    var s = sin(cyc(e, t));
    P.lean = 86; P.headTilt = -45; P.pelvisH = 30; P.bounce = 0;
    P.legF = [18 * s, 90 + 10 * s]; P.legB = [-18 * s, 90 - 10 * s];
    arms(P, [20 * s, 4], [-20 * s, 4]);
  };
  B.tiptoe = function (P, e, t) {
    var ph = cyc(e, t), s = sin(ph);
    P.legF = [16 * s, 12 * max(0, cos(ph))]; P.legB = [-16 * s, 12 * max(0, -cos(ph))];
    arms(P, [78 + 6 * s, 10], [-78 + 6 * s, -10]);
    P.bounce = 7 + 2 * abs(s); P.headTilt = -3;
  };
  B.sneak = function (P, e, t) {
    var ph = cyc(e, t) * 0.8, s = sin(ph), c = cos(ph);
    legs(P, [28 + 30 * s, 55 + 55 * max(0, c)], [28 - 30 * s, 55 + 55 * max(0, -c)]);
    P.lean = 30; P.headTilt = -16; P.bounce = 0;
    arms(P, [50 + 12 * s, 95], [35 - 12 * s, 95]);
  };
  B.march = function (P, e, t) {
    var ph = cyc(e, t), s = sin(ph);
    P.legF = [60 * max(0, s), 70 * max(0, s)]; P.legB = [60 * max(0, -s), 70 * max(0, -s)];
    arms(P, [-80 * s, 0], [80 * s, 0]);
    P.lean = 0; P.bounce = 2 * abs(cos(ph)); P.headTilt = -4;
  };
  // turn the whole figure about its hips; a is degrees, + head forward
  function turn(P, a, legF, legB, armF, armB) {
    P.lean = a; P.headTilt = 0;
    P.legF = [legF[0] - a, legF[1]]; P.legB = [legB[0] - a, legB[1]];
    P.armF = [armF[0] - a, armF[1]]; P.armB = [armB[0] - a, armB[1]];
  }
  B.roll = function (P, e, t) {
    var a = (cyc(e, t) / RAD) % 360;
    turn(P, a, [100, 130], [95, 130], [70, 40], [60, 40]);
    P.pelvisH = 34 + 45 * max(0, -cos(a * RAD)); P.bounce = 0;
  };
  B.spin = function (P, e, t) {
    var a = (cyc(e, t) * 0.8 / RAD) % 360;
    turn(P, a, [28, 0], [-28, 0], [100, 0], [-100, 0]);
    P.pelvisH = 62 + 30 * max(0, -cos(a * RAD)); P.bounce = 14;
  };
  B.slide = function (P, e, t) {
    legs(P, [52, 8], [20, 40]);
    P.lean = -24; P.headTilt = 8; P.bounce = 0.6 * sin(t * 14);
    arms(P, [105, 10], [-95, -10]);
  };
  B.climb = function (P, e, t) {
    var s = sin(cyc(e, t));
    arms(P, [145 + 35 * s, 15], [145 - 35 * s, 15]);
    P.legF = [45 - 35 * s, 90 - 40 * s]; P.legB = [45 + 35 * s, 90 + 40 * s];
    P.pelvisH = 58; P.bounce = 4 * abs(s); P.lean = 6; P.headTilt = -10;
  };
  B.fly = function (P, e, t) {
    var f = sin(t * 7);
    P.lean = 45; P.headTilt = -28; P.pelvisH = 58; P.bounce = 4 * f;
    P.legF = [-50 + 5 * f, 10]; P.legB = [-62 - 5 * f, 14];
    arms(P, [105 + 30 * f, 6], [-95 - 30 * f, -6]);
  };
  B.swim = function (P, e, t) {
    var ph = cyc(e, t), s = sin(ph * 1.6);
    // flat on the front, head first: kicking legs, arms stroking round
    P.lean = 84; P.headTilt = -38; P.pelvisH = 34; P.bounce = 3 * sin(ph);
    P.legF = [-86 + 18 * s, 14]; P.legB = [-86 - 18 * s, 14];
    arms(P, [(ph / RAD) % 360, 12], [(ph / RAD + 180) % 360, 12]);
  };
  B.dive = function (P, e, t) {
    var w = sin(t * 8);
    P.lean = 150; P.headTilt = -10; P.pelvisH = 92; P.bounce = 0;
    P.legF = [-150 + 4 * w, 6]; P.legB = [-164 - 4 * w, 6];
    arms(P, [28, 4], [14, 4]);
    P.handOpen = true;
  };
  B.fall = function (P, e, t) {
    var w = sin(t * 14);
    P.lean = -16; P.headTilt = -10; P.pelvisH = 56; P.bounce = 0;
    P.legF = [48 + 8 * w, 30]; P.legB = [-38 - 8 * w, 30];
    arms(P, [140 + 14 * w, 15], [-140 + 14 * w, -15]);
    P.mouthOpen = true; P.handOpen = true;
  };
  B.float = function (P, e, t) {
    var w = sin(t * 1.6);
    P.lean = 8 * w; P.headTilt = -6; P.pelvisH = 60; P.bounce = 8 + 4 * sin(t * 2);
    P.legF = [14 + 6 * w, 20]; P.legB = [-14 + 6 * w, 20];
    arms(P, [82 + 10 * w, 10], [-82 + 10 * w, -10]);
  };
  B.swing = function (P, e, t) {
    var s = sin(t * 3.2);
    P.pelvisH = 40; P.bounce = 0; P.lean = -16 * s; P.headTilt = 4 * s;
    P.legF = [62 + 32 * s, 40 - 30 * s]; P.legB = [56 + 32 * s, 40 - 30 * s];
    arms(P, [130, 30], [125, 30]);
  };
  B.ride = function (P, e, t) {
    P.pelvisH = 34; P.bounce = 1.5 * abs(sin(cyc(e, t)));
    P.lean = 14; P.headTilt = -8;
    P.legF = [72, 62]; P.legB = [64, 62];
    arms(P, [72, 14], [64, 14]);
  };
  B.kneel = function (P, e, t) {
    P.legF = [90, 90]; P.legB = [0, 90]; P.pelvisH = 31; P.bounce = 0.6 * sin(t * 2);
    P.lean = 4; arms(P, [35, 50], [-5, 20]);
  };
  B.bow = function (P, e, t) {
    legs(P, [4, 0], [-4, 0]);
    P.lean = 72 + 3 * sin(t * 2); P.headTilt = 14;
    arms(P, [-20, 0], [50, 110]);
    P.eyesClosed = true;
  };
  B.look = function (P, e, t) {
    P.lookUp = 30; P.headTilt = -30; P.lean = -6; P.bounce = 0.8 * sin(t * 2.2);
    arms(P, [130, 110], [-8, 10]);
  };
  B.hide = function (P, e, t) {
    legs(P, [78, 150], [62, 140]);
    P.lean = 46; P.headTilt = 30; P.bounce = 0.8 * sin(t * 9);
    arms(P, [110, 120], [95, 120]);
  };
  B.lieDown = function (P, e, t) {
    P.lie = 1; P.eyesClosed = false; P.bounce = 0.6 * sin(t * 2);
    P.legF = [14, 20]; P.legB = [-4, 4];
    arms(P, [22, 12], [-6, 8]);
  };
  B["throw"] = function (P, e, t) {
    var k = (cyc(e, t) * 0.8) % (Math.PI * 2);
    var wind = k < Math.PI;
    var a = wind ? -40 - 90 * sin(k / 2) : -130 + 250 * min(1, (k - Math.PI) / 1.2);
    legs(P, [24, 10], [-22, 6]);
    P.lean = wind ? -12 : 20; P.bounce = 0;
    arms(P, [a, wind ? 60 : 15], [wind ? 85 : -35, 15]);
    P.handOpen = !wind;
  };
  B.kick = function (P, e, t) {
    var k = max(0, sin(cyc(e, t) * 1.2));
    P.legF = [20 + 80 * k, 50 * (1 - k)]; P.legB = [-6, 6];
    P.pelvisH = 59; P.bounce = 0; P.lean = -8 - 10 * k;
    arms(P, [-30 - 30 * k, 20], [60 + 30 * k, 20]);
  };
  B.push = function (P, e, t) {
    var s = sin(cyc(e, t));
    legs(P, [42 + 12 * s, 58], [-34 + 12 * s, 6]);
    P.lean = 34; P.headTilt = -20; P.bounce = 0;
    arms(P, [96, 0], [88, 0]);
  };
  B.pull = function (P, e, t) {
    var s = sin(cyc(e, t));
    legs(P, [46 + 8 * s, 10], [6 + 8 * s, 40]);
    P.lean = -28; P.headTilt = 14; P.bounce = 0;
    arms(P, [86, 0], [78, 0]);
  };
  B.dig = function (P, e, t) {
    var s = sin(t * 7);
    legs(P, [24, 44], [-18, 30]);
    P.lean = 50 + 8 * s; P.headTilt = 6; P.bounce = 0;
    arms(P, [30 + 38 * s, 20], [12 + 38 * s, 20]);
  };
  B.paint = function (P, e, t) {
    legs(P, [8, 2], [-8, 2]);
    P.lean = 2; P.headTilt = -6; P.bounce = 0.8 * sin(t * 5);
    arms(P, [105 + 40 * sin(t * 5), 18], [-10, 14]);
  };
  B.wash = function (P, e, t) {
    var s = sin(t * 13);
    legs(P, [10, 10], [-10, 10]);
    P.lean = 16; P.headTilt = 8; P.bounce = 0;
    arms(P, [58 + 18 * s, 62 - 14 * s], [46 - 18 * s, 62 + 14 * s]);
  };
  B.cut = function (P, e, t) {
    var k = abs(sin(t * 6));
    legs(P, [10, 6], [-10, 6]);
    P.lean = 18; P.headTilt = 8; P.bounce = 0;
    arms(P, [50 + 70 * k, 20 + 40 * k], [52, 30]);
  };
  B.open = function (P, e, t) {
    legs(P, [22, 14], [-14, 2]);
    P.lean = 18 + 3 * sin(t * 3); P.headTilt = -4; P.bounce = 0;
    arms(P, [78, 8], [62, 22]);
    P.handOpen = true;
  };
  B.drink = function (P, e, t) {
    legs(P, [6, 0], [-6, 0]);
    P.lean = -8; P.headTilt = -16; P.bounce = 0.6 * sin(t * 6);
    arms(P, [78 + 3 * sin(t * 6), 108], [-8, 10]);
    P.mouthOpen = true;
  };
  B.cook = function (P, e, t) {
    var a = t * 6;
    legs(P, [8, 4], [-8, 4]);
    P.lean = 14; P.headTilt = 12; P.bounce = 0;
    arms(P, [45 + 14 * sin(a), 55 + 24 * cos(a)], [48, 42]);
  };
  B.laugh = function (P, e, t) {
    var s = abs(sin(t * 9));
    legs(P, [8, 12], [-8, 12]);
    P.lean = -12 - 4 * s; P.headTilt = -16; P.bounce = 4 * s;
    arms(P, [22, 92 + 8 * s], [-30, 70]);
    P.mouthOpen = true; P.eyesClosed = true;
  };
  B.cry = function (P, e, t) {
    var s = sin(t * 14);
    legs(P, [6, 8], [-6, 8]);
    P.lean = 16; P.headTilt = 30; P.bounce = 1.6 * s;
    arms(P, [62 + 3 * s, 132], [50 - 3 * s, 132]);
    P.eyesClosed = true; P.mouthOpen = true;
  };
  B.yawn = function (P, e, t) {
    var s = sin(t * 2);
    legs(P, [5, 0], [-5, 0]);
    P.lean = -8; P.headTilt = -14; P.bounce = 2 * s;
    arms(P, [160 + 8 * s, 22], [62, 125]);
    P.mouthOpen = true; P.eyesClosed = true;
  };
  B.shiver = function (P, e, t) {
    var s = sin(t * 40);
    legs(P, [8 + s, 18], [-2 + s, 18]);
    P.lean = 10 + 2.5 * s; P.headTilt = 8 - 2 * s; P.bounce = 0.8 * sin(t * 47);
    arms(P, [52 + 3 * s, 112], [44 - 3 * s, 112]);
  };
  B.nod = function (P, e, t) {
    legs(P, [3, 0], [-3, 0]);
    P.headTilt = 12 + 22 * sin(t * 7); P.bounce = 0.8 * abs(sin(t * 7));
    arms(P, [8, 10], [-8, 10]);
  };
  B.shake = function (P, e, t) {
    var s = sin(t * 11);
    legs(P, [3, 0], [-3, 0]);
    P.lean = 4 * s; P.headTilt = 20 * s; P.bounce = 0;
    arms(P, [20, 20], [-20, -20]);
  };
  B.shrug = function (P, e, t) {
    var k = 0.75 + 0.25 * sin(t * 4);
    legs(P, [5, 0], [-5, 0]);
    P.headTilt = 10; P.bounce = 3 * k;
    arms(P, [55 * k, 80], [-55 * k, -80]);
    P.handOpen = true;
  };
  B.point = function (P, e, t) {
    legs(P, [12, 4], [-10, 2]);
    P.lean = 4; P.headTilt = 2; P.bounce = 0.6 * sin(t * 3);
    arms(P, [92, 0], [-14, 12]);
  };
  B.tickle = function (P, e, t) {
    var s = sin(t * 26);
    legs(P, [26, 34], [-16, 14]);
    P.lean = 26; P.headTilt = -6; P.bounce = 1.5 * abs(sin(t * 9));
    arms(P, [76 + 14 * s, 26 - 18 * s], [64 - 14 * s, 26 + 18 * s]);
    P.handOpen = true;
  };
  B.scared = function (P, e, t) {
    var s = sin(t * 30);
    legs(P, [26, 44], [-20, 18]);
    P.lean = -18; P.headTilt = -8; P.bounce = s;
    arms(P, [138 + 3 * s, 32], [118 - 3 * s, 40]);
    P.mouthOpen = true; P.handOpen = true;
  };
  B.proud = function (P, e, t) {
    legs(P, [12, 0], [-12, 0]);
    P.lean = -10; P.headTilt = -10; P.bounce = 1.5 + 0.8 * sin(t * 2);
    arms(P, [-42, 95], [-58, 95]);
  };
  B.shy = function (P, e, t) {
    var s = sin(t * 2.4);
    legs(P, [-6, 4], [8, 4]);
    P.lean = 8 + 2 * s; P.headTilt = 26; P.bounce = 0;
    arms(P, [28 + 3 * s, 34], [20 + 3 * s, 46]);
  };
  B.think = function (P, e, t) {
    legs(P, [8, 2], [-6, 2]);
    P.headTilt = 6 + 3 * sin(t * 1.5); P.lean = 2; P.bounce = 0.6 * sin(t * 2);
    arms(P, [58, 132 + 4 * max(0, sin(t * 4))], [35, 75]);
  };
  B.talk = function (P, e, t) {
    var s = sin(t * 7);
    legs(P, [6, 2], [-6, 2]);
    P.headTilt = 4 * s; P.bounce = 1.5 * abs(s); P.lean = 3;
    arms(P, [48 + 18 * sin(t * 4), 60], [-10, 14]);
    P.mouthOpen = s > 0;
  };
  B.sing = function (P, e, t) {
    var s = sin(t * 4);
    legs(P, [9, 2], [-9, 2]);
    P.lean = 7 * sin(t * 2); P.headTilt = -12 + 5 * s; P.bounce = 2 * abs(s);
    arms(P, [78 + 10 * s, 40], [-62 - 10 * s, -30]);
    P.mouthOpen = true;
  };
  B.grow = B.shrinkPose = function (P, e, t) {
    legs(P, [5, 0], [-5, 0]);
    P.lean = 0; P.bounce = 0; arms(P, [10, 6], [-10, 6]);
  };
  B.melt = function (P, e, t) {
    var w = sin(t * 3);
    P.pelvisH = 9 + w; P.bounce = 0; P.lean = 38 + 4 * w; P.headTilt = 34;
    P.legF = [86, 4]; P.legB = [-86, -4];
    arms(P, [62 + 4 * w, 26], [-62 - 4 * w, -26]);
    P.eyesClosed = true;
  };
  B.frozen = function (P, e, t) {
    legs(P, [26, 20], [-20, 4]);
    P.lean = 10; P.headTilt = 0; P.bounce = 0;
    arms(P, [112, 50], [-64, 36]);
  };

  // ---------- quadruped ----------
  // tilt is degrees, + nose down. headDip + is head down, - is head up.

  var Q = table("quadruped");

  // fn(a) for front near, front far, back near, back far
  function qlegs(P, fn, ff, bn, bf) { P.legFN = fn; P.legFF = ff; P.legBN = bn; P.legBF = bf; }
  function walkLegs(P, ph, swing, bend) {
    var s = sin(ph), c = cos(ph);
    qlegs(P, [swing * s, bend * max(0, -c)], [-swing * s, bend * max(0, c)],
      [-swing * s, bend * max(0, c)], [swing * s, bend * max(0, -c)]);
  }
  function still(P) { qlegs(P, [2, 0], [-2, 0], [2, 0], [-2, 0]); }
  // up on the back legs with the front legs doing something
  function rear(P, tilt, fn, ff) { P.tilt = tilt; P.bodyH = 40; qlegs(P, fn, ff, [-12, 18], [-16, 18]); }

  Q.skip = function (P, e, t) {
    var ph = cyc(e, t), s = sin(ph);
    qlegs(P, [35 * s, 70 * max(0, s)], [-35 * s, 70 * max(0, -s)], [-30 * s, 40], [30 * s, 40]);
    P.bounce = 12 * abs(s); P.tilt = -6 * s; P.tailWag = 24 * s;
  };
  Q.crawl = function (P, e, t) {
    walkLegs(P, cyc(e, t), 34, 40);
    P.bodyH = 20; P.headDip = 0.45; P.bounce = 0; P.tailWag = 6;
  };
  Q.tiptoe = function (P, e, t) {
    walkLegs(P, cyc(e, t), 16, 14);
    P.bodyH = 40; P.bounce = 4 + 2 * abs(sin(cyc(e, t))); P.headDip = -0.3; P.tailWag = 25;
  };
  Q.sneak = function (P, e, t) {
    walkLegs(P, cyc(e, t) * 0.8, 24, 75);
    P.bodyH = 24; P.tilt = 8; P.headDip = 0.5; P.bounce = 0; P.tailWag = -12;
  };
  Q.march = function (P, e, t) {
    var s = sin(cyc(e, t)), a = max(0, s), b = max(0, -s);
    qlegs(P, [70 * a, 50 * a], [70 * b, 50 * b], [40 * b, 45 * b], [40 * a, 45 * a]);
    P.bounce = 2 * abs(s); P.headDip = -0.35; P.tailWag = 28;
  };
  Q.roll = function (P, e, t) {
    var a = (cyc(e, t) / RAD) % 360;
    P.tilt = a; P.bodyH = 34;
    qlegs(P, [40 - a, 60], [30 - a, 60], [-30 - a, 60], [-40 - a, 60]);
    P.eyesClosed = true; P.tailWag = 30;
  };
  Q.spin = function (P, e, t) {
    var a = (cyc(e, t) * 0.8 / RAD) % 360;
    P.tilt = a; P.bodyH = 44; P.bounce = 10;
    qlegs(P, [30 - a, 0], [55 - a, 0], [-30 - a, 0], [-55 - a, 0]);
    P.tailWag = 30;
  };
  // whirling after its own tail: running legs, body curled round, tail whipping
  Q.tailChase = function (P, e, t) {
    var ph = cyc(e, t), s = sin(ph), c = cos(ph);
    qlegs(P, [38 * s, 30 * max(0, -c)], [-38 * s, 30 * max(0, c)], [38 * s, 30 * max(0, -c)], [-38 * s, 30 * max(0, c)]);
    P.tilt = 10 + 8 * sin(t * 9); P.bounce = 3 * abs(c); P.headDip = 0.55; P.tailWag = 40 * sin(t * 16);
  };
  // sitting up, one front paw wiping over the face
  Q.wash = function (P, e, t) {
    var w = sin(t * 9);
    P.tilt = -30; P.bodyH = 41;
    qlegs(P, [112 + 12 * w, 118], [30, 0], [-70, 100], [-72, 100]);
    P.headDip = 0.5 + 0.12 * w; P.tailWag = 10 * sin(t * 3);
  };
  Q.slide = function (P, e, t) {
    P.tilt = -14; P.bodyH = 26; P.bounce = 0.6 * sin(t * 14);
    qlegs(P, [62, 0], [52, 0], [34, 70], [26, 70]); P.headDip = -0.2; P.tailWag = 20;
  };
  Q.climb = function (P, e, t) {
    var s = sin(cyc(e, t));
    P.tilt = -55; P.bodyH = 44; P.bounce = 4 * abs(s);
    qlegs(P, [125 + 30 * s, 25], [125 - 30 * s, 25], [-10 - 25 * s, 40], [-10 + 25 * s, 40]);
    P.tailWag = 10 * s;
  };
  Q.fly = function (P, e, t) {
    var f = sin(t * 8);
    P.tilt = -10; P.bounce = 6 * f;
    qlegs(P, [88 + 8 * f, 10], [78 + 8 * f, 10], [-78 - 8 * f, 12], [-88 - 8 * f, 12]);
    P.tailWag = 18 * f; P.headDip = -0.25;
  };
  Q.swim = function (P, e, t) {
    var ph = cyc(e, t);
    walkLegs(P, ph * 1.6, 55, 60);
    P.bodyH = 24; P.bounce = 3 * sin(ph); P.headDip = -0.7; P.tilt = -5; P.tailWag = 22 * sin(ph);
  };
  Q.dive = function (P, e, t) {
    P.tilt = 55; P.bodyH = 46; P.headDip = 0.6;
    qlegs(P, [55, 0], [45, 0], [-120, 10], [-130, 10]);
    P.tailWag = 30 + 4 * sin(t * 8);
  };
  Q.fall = function (P, e, t) {
    var w = sin(t * 14);
    P.tilt = -14 + 6 * w; P.bodyH = 40; P.headDip = -0.5;
    qlegs(P, [80 + 10 * w, 20], [45 - 10 * w, 20], [-45 + 10 * w, 20], [-80 - 10 * w, 20]);
    P.tailWag = 30;
  };
  Q.float = function (P, e, t) {
    var w = sin(t * 1.6);
    P.tilt = 8 * w; P.bodyH = 40; P.bounce = 7 + 4 * sin(t * 2);
    qlegs(P, [30 + 8 * w, 20], [18 - 8 * w, 20], [-18 + 8 * w, 20], [-30 - 8 * w, 20]);
    P.tailWag = 14 * w;
  };
  Q.swing = function (P, e, t) {
    var s = sin(t * 3.2);
    P.tilt = -30 + 14 * s; P.bodyH = 34;
    qlegs(P, [60 + 25 * s, 15], [52 + 25 * s, 15], [55 + 30 * s, 40], [47 + 30 * s, 40]);
    P.tailWag = -20 * s;
  };
  Q.ride = function (P, e, t) {
    P.tilt = -28; P.bodyH = 30; P.bounce = 1.5 * abs(sin(cyc(e, t)));
    qlegs(P, [72, 20], [64, 20], [78, 80], [70, 80]); P.tailWag = 14;
  };
  Q.kneel = function (P, e, t) {
    P.tilt = 14; P.bodyH = 28; P.bounce = 0.5 * sin(t * 2);
    qlegs(P, [70, 140], [-2, 0], [4, 0], [-4, 0]); P.headDip = 0.3;
  };
  Q.bow = function (P, e, t) {
    P.tilt = 24; P.bodyH = 30; P.headDip = 0.85; P.eyesClosed = true;
    qlegs(P, [82, 4], [72, 4], [0, 0], [-4, 0]); P.tailWag = 20 + 8 * sin(t * 5);
  };
  Q.look = function (P, e, t) {
    still(P); P.tilt = -8; P.headDip = -1; P.bounce = 0.8 * sin(t * 2.2); P.tailWag = 8 * sin(t * 3);
  };
  Q.hide = function (P, e, t) {
    P.bodyH = 16; P.headDip = 0.8; P.tilt = 6; P.bounce = 0.6 * sin(t * 9);
    qlegs(P, [70, 130], [66, 130], [-70, 130], [-66, 130]); P.tailWag = -40;
  };
  Q.lieDown = function (P, e, t) {
    P.lie = 1; P.bodyH = 17; P.eyesClosed = false; P.headDip = 0;
    qlegs(P, [86, 4], [80, 4], [-60, 100], [-66, 100]); P.tailWag = 10 * sin(t * 2);
  };
  Q["throw"] = function (P, e, t) {
    var k = (cyc(e, t) * 0.8) % (Math.PI * 2);
    var wind = k < Math.PI;
    still(P);
    P.tilt = wind ? 10 : -14; P.headDip = wind ? 0.8 : -0.9; P.tailWag = wind ? -10 : 20;
  };
  Q.kick = function (P, e, t) {
    var k = max(0, sin(cyc(e, t) * 1.2));
    still(P); P.tilt = -10 * k; P.legFN = [10 + 90 * k, 40 * (1 - k)]; P.bounce = 0;
  };
  Q.push = function (P, e, t) {
    var s = sin(cyc(e, t));
    P.tilt = 16; P.bodyH = 32; P.headDip = 0.5;
    qlegs(P, [30 + 10 * s, 10], [18 - 10 * s, 10], [-36 + 10 * s, 6], [-46 - 10 * s, 6]);
  };
  Q.pull = function (P, e, t) {
    var s = sin(cyc(e, t));
    P.tilt = 10; P.bodyH = 30; P.headDip = 0.25;
    qlegs(P, [46 + 8 * s, 0], [36 - 8 * s, 0], [30, 30], [20, 30]);
  };
  Q.dig = function (P, e, t) {
    var s = sin(t * 13);
    still(P); P.tilt = 18; P.headDip = 0.75;
    P.legFN = [35 + 40 * s, 30]; P.legFF = [35 - 40 * s, 30]; P.tailWag = 20 * sin(t * 6);
  };
  Q.paint = function (P, e, t) {
    rear(P, -24, [115 + 35 * sin(t * 5), 10], [8, 0]);
  };
  Q.wash = function (P, e, t) {
    var s = sin(t * 13);
    rear(P, -36, [75 + 22 * s, 55], [75 - 22 * s, 55]); P.headDip = 0.15;
  };
  Q.cut = function (P, e, t) {
    var k = abs(sin(t * 6));
    still(P); P.tilt = 6; P.headDip = 0.35; P.legFN = [40 + 55 * k, 10 + 50 * k];
  };
  Q.open = function (P, e, t) {
    still(P); P.tilt = 8; P.legFN = [80, 6 + 4 * sin(t * 4)]; P.headDip = 0.1;
  };
  Q.drink = function (P, e, t) {
    still(P); P.headDip = -0.85 + 0.08 * sin(t * 6); P.tilt = -8; P.eyesClosed = true; P.mouthOpen = true;
  };
  Q.cook = function (P, e, t) {
    var a = t * 6;
    rear(P, -22, [62 + 18 * sin(a), 40 + 22 * cos(a)], [6, 0]); P.headDip = 0.3;
  };
  Q.laugh = function (P, e, t) {
    var s = abs(sin(t * 9));
    still(P); P.tilt = -14 - 4 * s; P.headDip = -0.8; P.bounce = 4 * s; P.eyesClosed = true;
    P.tailWag = 25 * sin(t * 12); P.mouthOpen = true;
  };
  Q.cry = function (P, e, t) {
    still(P); P.headDip = 0.85; P.bodyH = 30; P.bounce = 1.6 * sin(t * 14); P.eyesClosed = true; P.tailWag = -30;
  };
  Q.yawn = function (P, e, t) {
    P.tilt = 14; P.bodyH = 30; P.headDip = -0.8; P.eyesClosed = true; P.mouthOpen = true;
    qlegs(P, [62 + 4 * sin(t * 2), 0], [54, 0], [-8, 0], [-12, 0]);
  };
  Q.shiver = function (P, e, t) {
    var s = sin(t * 40);
    qlegs(P, [3 + 2 * s, 10], [-3 + 2 * s, 10], [3 + 2 * s, 10], [-3 + 2 * s, 10]);
    P.tilt = 2 * s; P.bodyH = 31; P.bounce = sin(t * 47); P.headDip = 0.35; P.tailWag = -20 + 4 * s;
  };
  Q.nod = function (P, e, t) {
    still(P); P.headDip = 0.15 + 0.65 * sin(t * 7); P.bounce = 0.8 * abs(sin(t * 7));
  };
  Q.shake = function (P, e, t) {
    var s = sin(t * 11);
    still(P); P.tilt = 4 * s; P.headDip = 0.2 * cos(t * 22); P.tailWag = 28 * s;
  };
  Q.shrug = function (P, e, t) {
    var k = 0.75 + 0.25 * sin(t * 4);
    rear(P, -28, [55 * k, 90], [-10, 60]); P.headDip = 0.2;
  };
  Q.point = function (P, e, t) {
    still(P); P.tilt = -4; P.legFN = [92, 0]; P.headDip = -0.15; P.tailWag = -45;
  };
  Q.tickle = function (P, e, t) {
    var s = sin(t * 26);
    rear(P, -26, [70 + 20 * s, 30 - 20 * s], [70 - 20 * s, 30 + 20 * s]);
  };
  Q.scared = function (P, e, t) {
    var s = sin(t * 30);
    P.tilt = -16; P.bodyH = 38; P.bounce = s; P.headDip = -0.3; P.tailWag = 45;
    qlegs(P, [50, 15], [38, 15], [20, 20], [10, 20]);
  };
  Q.proud = function (P, e, t) {
    P.tilt = -14; P.bodyH = 40; P.headDip = -0.65; P.tailWag = 30 + 5 * sin(t * 3);
    qlegs(P, [14, 0], [8, 0], [-14, 0], [-18, 0]); P.bounce = 1 + 0.6 * sin(t * 2);
  };
  Q.shy = function (P, e, t) {
    P.headDip = 0.7; P.bodyH = 30; P.tailWag = -35 + 3 * sin(t * 2.4);
    qlegs(P, [-10, 0], [10, 0], [6, 0], [-6, 0]);
  };
  Q.think = function (P, e, t) {
    P.tilt = -28; P.bodyH = 34; P.headDip = 0.05 * sin(t * 1.5);
    qlegs(P, [100, 70 + 8 * max(0, sin(t * 4))], [10, 0], [-70, 100], [-72, 100]);
  };
  Q.talk = function (P, e, t) {
    var s = sin(t * 7);
    still(P); P.headDip = -0.2 + 0.15 * s; P.bounce = 1.5 * abs(s); P.tailWag = 14 * sin(t * 4); P.mouthOpen = s > 0;
  };
  Q.sing = function (P, e, t) {
    still(P); P.tilt = -12; P.headDip = -0.9 + 0.1 * sin(t * 4); P.bounce = 2 * abs(sin(t * 4));
    P.tailWag = 18 * sin(t * 4); P.mouthOpen = true;
  };
  Q.grow = Q.shrinkPose = function (P, e, t) { still(P); };
  Q.melt = function (P, e, t) {
    var w = sin(t * 3);
    P.lie = 1; P.bodyH = 12 + w; P.headDip = 0.9; P.eyesClosed = true; P.tailWag = -40;
    qlegs(P, [82, -10], [70, -10], [-70, 10], [-82, 10]);
  };
  Q.frozen = function (P, e, t) {
    P.headDip = -0.2; P.tailWag = 22;
    qlegs(P, [60, 45], [-22, 0], [-28, 10], [24, 20]);
  };

  // ---------- things without limbs ----------
  // dx, dy are px (scaled by the thing), rot is degrees + forward.

  var R = table("prop");

  function size(e) { return e.family === "sky" ? 1 : (e.scale || 1); }
  // half the thing's height in px, for turning about its middle
  function middle(e) {
    var dims = SM.spriteDims && SM.spriteDims[e.kind];
    var h = dims && dims.h ? dims.h / 2 : (SM.rigs && SM.rigs.propWidth ? SM.rigs.propWidth(e.kind) : 18);
    return h * size(e);
  }
  // turn about the middle instead of the base
  function twirl(P, e, deg) {
    var c = middle(e), a = deg * RAD;
    P.rot = deg; P.dx = -c * sin(a); P.dy = -c + c * cos(a);
  }
  function put(P, rot, sx, sy, dx, dy) { P.rot = rot; P.sx = sx; P.sy = sy; P.dx = dx || 0; P.dy = dy || 0; }

  R.skip = function (P, e, t) { var s = sin(cyc(e, t)); put(P, 12 * s, 1, 1 + 0.1 * abs(s), 0, -14 * abs(s) * size(e)); };
  R.crawl = function (P, e, t) { var s = sin(cyc(e, t)); put(P, 10, 1.18 + 0.1 * s, 0.6 - 0.05 * s); };
  R.tiptoe = function (P, e, t) { var ph = cyc(e, t); put(P, 4 * sin(ph), 0.88, 1.14, 0, (-4 - 2 * abs(sin(ph))) * size(e)); };
  R.sneak = function (P, e, t) { var s = sin(cyc(e, t) * 0.8); put(P, 20 + 5 * s, 1.1, 0.76 + 0.08 * abs(s), 0, -5 * max(0, s) * size(e)); };
  R.march = function (P, e, t) { var s = sin(cyc(e, t)); put(P, s > 0 ? 9 : -9, 0.97, 1.04, 0, -5 * abs(s) * size(e)); };
  R.roll = function (P, e, t) { twirl(P, e, (cyc(e, t) / RAD) % 360); P.sx = 1; P.sy = 1; };
  R.spin = function (P, e, t) {
    var a = cyc(e, t) * 1.4;
    put(P, 0, max(0.15, abs(cos(a))), 1.05, 0, -6 * size(e));
  };
  R.slide = function (P, e, t) { put(P, -18, 1.06, 0.94, 0, 0.6 * sin(t * 14)); };
  R.climb = function (P, e, t) { var s = sin(cyc(e, t)); put(P, 14 * s, 1 - 0.08 * s, 1 + 0.12 * s, 0, -4 * abs(s) * size(e)); };
  R.fly = function (P, e, t) { var f = sin(t * 9); put(P, 16 + 4 * f, 1 + 0.14 * f, 1 - 0.1 * f, 0, (-8 + 3 * f) * size(e)); };
  R.swim = function (P, e, t) { var ph = cyc(e, t); twirl(P, e, 70 + 8 * sin(ph * 1.6)); P.sx = 1; P.sy = 1; P.dy += 3 * sin(ph) * size(e); };
  R.dive = function (P, e, t) { twirl(P, e, 150 + 4 * sin(t * 8)); P.sx = 0.9; P.sy = 1.12; };
  R.fall = function (P, e, t) { twirl(P, e, -35 + 14 * sin(t * 12)); P.sx = 0.94; P.sy = 1.08; };
  R.float = function (P, e, t) { put(P, 9 * sin(t * 1.6), 1, 1, 3 * sin(t * 1.1) * size(e), (-10 + 4 * sin(t * 2)) * size(e)); };
  R.swing = function (P, e, t) { var s = sin(t * 3.2); put(P, 24 * s, 1, 1, 14 * s * size(e), (-8 + 5 * s * s) * size(e)); };
  R.ride = function (P, e, t) { put(P, 8, 1.04, 0.92, 0, -2 * abs(sin(cyc(e, t))) * size(e)); };
  R.kneel = function (P, e, t) { put(P, 6, 1.1, 0.8 + 0.008 * sin(t * 2)); };
  R.bow = function (P, e, t) { put(P, 48 + 3 * sin(t * 2), 1, 0.9); P.eyesClosed = true; };
  R.look = function (P, e, t) { put(P, -14, 0.96, 1.08 + 0.01 * sin(t * 2.2)); };
  R.hide = function (P, e, t) { put(P, 10 + 2 * sin(t * 9), 0.84, 0.55); };
  R.lieDown = function (P, e, t) { P.lie = 1; P.eyesClosed = false; P.sy = 1 + 0.02 * sin(t * 2); };
  R["throw"] = function (P, e, t) {
    var k = (cyc(e, t) * 0.8) % (Math.PI * 2);
    if (k < Math.PI) put(P, -26 * sin(k / 2), 1.08, 0.92);
    else put(P, 30 * min(1, (k - Math.PI) / 1.2), 0.94, 1.1);
  };
  R.kick = function (P, e, t) { var k = max(0, sin(cyc(e, t) * 1.2)); put(P, -28 * k, 1 + 0.06 * k, 1, 8 * k * size(e), -3 * k * size(e)); };
  R.push = function (P, e, t) { var s = sin(cyc(e, t)); put(P, 26, 1.08 + 0.04 * s, 0.94, (4 + 3 * s) * size(e)); };
  R.pull = function (P, e, t) { var s = sin(cyc(e, t)); put(P, -26, 1.08 + 0.04 * s, 0.94, (-4 - 3 * s) * size(e)); };
  R.dig = function (P, e, t) { var s = sin(t * 7); put(P, 36 + 16 * s, 1 + 0.06 * s, 0.9); };
  R.paint = function (P, e, t) { var s = sin(t * 5); put(P, 14 * s, 1, 1.06 + 0.04 * s); };
  R.wash = function (P, e, t) { var s = sin(t * 13); put(P, 7 * s, 1 + 0.08 * s, 1 - 0.08 * s, 2 * s * size(e)); };
  R.cut = function (P, e, t) { var k = abs(sin(t * 6)); put(P, 4 + 26 * k, 1 + 0.08 * k, 1 - 0.1 * k); };
  R.open = function (P, e, t) { put(P, 18 + 3 * sin(t * 3), 1.1, 0.98, 4 * size(e)); };
  R.drink = function (P, e, t) { put(P, -20 + 3 * sin(t * 6), 0.95, 1.07 + 0.02 * sin(t * 12)); };
  R.cook = function (P, e, t) { var a = t * 6; put(P, 10 + 8 * sin(a), 1 + 0.05 * cos(a), 1, 4 * cos(a) * size(e)); };
  R.laugh = function (P, e, t) { var s = abs(sin(t * 9)); put(P, -12, 1 - 0.08 * s, 1 + 0.12 * s, 0, -5 * s * size(e)); P.eyesClosed = true; };
  R.cry = function (P, e, t) { var s = sin(t * 14); put(P, 18, 1.05 - 0.04 * s, 0.86 + 0.05 * s); P.eyesClosed = true; };
  R.yawn = function (P, e, t) { var s = sin(t * 2); put(P, -10, 0.9 - 0.04 * s, 1.16 + 0.08 * s); P.eyesClosed = true; };
  R.shiver = function (P, e, t) { put(P, 3 * sin(t * 40), 0.97, 0.96, 1.6 * sin(t * 47) * size(e)); };
  R.nod = function (P, e, t) { var s = sin(t * 7); put(P, 12 + 14 * s, 1, 1 - 0.06 * max(0, s)); };
  R.shake = function (P, e, t) { var s = sin(t * 11); put(P, 6 * s, 1 - 0.1 * abs(s), 1, 5 * s * size(e)); };
  R.shrug = function (P, e, t) { var k = 0.75 + 0.25 * sin(t * 4); put(P, 0, 1 + 0.14 * k, 1 - 0.1 * k, 0, -5 * k * size(e)); };
  R.point = function (P, e, t) { put(P, 24 + 2 * sin(t * 3), 1.14, 0.94); };
  R.tickle = function (P, e, t) { var s = sin(t * 26); put(P, 16 + 8 * s, 1 + 0.05 * s, 1 - 0.05 * s); };
  R.scared = function (P, e, t) { var s = sin(t * 30); put(P, -20 + 2 * s, 0.92, 1.12, s * size(e)); };
  R.proud = function (P, e, t) { put(P, -8, 1.1, 1.1 + 0.015 * sin(t * 2), 0, -2 * size(e)); };
  R.shy = function (P, e, t) { put(P, 14 + 2 * sin(t * 2.4), 0.9, 0.88); };
  R.think = function (P, e, t) { put(P, -10 + 4 * sin(t * 1.5), 1, 1.02); };
  R.talk = function (P, e, t) { var s = sin(t * 7); put(P, 4 * s, 1 - 0.04 * s, 1 + 0.06 * s, 0, -2 * abs(s) * size(e)); };
  R.sing = function (P, e, t) { var s = sin(t * 4); put(P, 10 * sin(t * 2), 1 - 0.05 * s, 1.08 + 0.06 * s, 0, -2 * abs(s) * size(e)); };
  R.grow = R.shrinkPose = function (P, e, t) { put(P, 0, 1, 1); };
  R.melt = function (P, e, t) { var w = sin(t * 3); put(P, 0, 1.45 + 0.05 * w, 0.36 - 0.03 * w); P.eyesClosed = true; };
  R.frozen = function (P, e, t) { put(P, 9, 1, 1); };

  // ---------- bird, swimmer, crawler, octopus, spider ----------
  // A gesture: lean (deg + head down), rot (whole body turn), rise (px up),
  // dx, sx, sy, head (deg + down), armF / armB (-1 rest .. 1 raised high),
  // kick (front leg forward 0..1), stride (leg swing 0..1), cycle, tuck
  // (legs folded 0..1), wag (tail deg), ripple, curl, eyes, mouth, lie.

  function blank(e, t) {
    return { lean: 0, rot: 0, rise: 0, dx: 0, sx: 1, sy: 1, head: 0, armF: -1, armB: -1, kick: 0,
             stride: 0, cycle: cyc(e, t), tuck: 0, wag: 0, ripple: 0.25, curl: 0, eyes: false, mouth: false };
  }
  function flap(g, t, speed) { g.armF = sin(t * speed); g.armB = g.armF; }

  var GESTURE = {
    stand: function (g, e, t) { g.rise = 0.6 * sin(t * 2.2); g.wag = 8 * sin(t * 3); },
    walk: function (g) { var s = sin(g.cycle); g.stride = 0.7; g.rise = 2 * abs(cos(g.cycle)); g.head = 8 * s; g.wag = 14 * s; g.ripple = 0.8; },
    run: function (g) { var s = sin(g.cycle); g.stride = 1; g.lean = 12; g.rise = 5 * abs(cos(g.cycle)); g.armF = g.armB = -0.4 + 0.5 * s; g.wag = 22 * s; g.ripple = 1; },
    hop: function (g, e) { var air = e.y < -2; g.stride = 0; g.tuck = air ? 0.7 : 0.2; g.armF = g.armB = air ? 0.7 : -1; g.sy = air ? 1.08 : 0.92; g.curl = air ? 0 : 0.15; },
    jump: function (g) { g.lean = -12; g.tuck = 0.8; g.armF = g.armB = 1; g.sy = 1.12; g.sx = 0.93; },
    sit: function (g, e, t) { g.tuck = 1; g.lean = -12; g.sy = 0.94; g.curl = 0.35; g.ripple = 0.1; g.wag = 5 * sin(t * 2); },
    sleep: function (g, e, t) { g.tuck = 1; g.head = 30; g.eyes = true; g.curl = 0.75; g.ripple = 0; g.sy = 0.9 + 0.025 * sin(t * 2); },
    dance: function (g, e, t) { var a = t * 6; g.lean = 12 * sin(a * 0.7); g.rise = 6 * abs(sin(a * 0.5)); g.armF = sin(a); g.armB = -sin(a); g.stride = 0.6; g.cycle = a; g.wag = 30 * sin(a); g.ripple = 1; },
    eat: function (g, e, t) { g.head = 35 + 12 * sin(t * 12); g.lean = 10; g.mouth = sin(t * 12) > 0; },
    lean: function (g, e, t) { g.lean = 20; g.head = 6; g.wag = 20 * sin(t * 10); },
    hug: function (g, e, t) { g.lean = 14; g.armF = 0.35 + 0.05 * sin(t * 4); g.armB = 0.1; g.head = 10; g.curl = 0.4; g.wag = 25 * sin(t * 10); },
    bend: function (g) { g.lean = 34; g.head = 30; },
    wave: function (g, e, t) { g.armF = 0.6 + 0.4 * sin(t * 10); g.lean = -6; },
    stop: function (g) { g.armF = 0.55; g.lean = -12; g.head = -10; },
    preen: function (g, e, t) { g.head = 38 + 6 * sin(t * 12); g.lean = 8; g.armF = 0.35 + 0.15 * sin(t * 12); g.wag = 10 * sin(t * 6); g.ripple = 0.6; },

    skip: function (g) { var s = sin(g.cycle); g.stride = 1; g.rise = 13 * abs(s); g.armF = s; g.armB = -s; g.lean = -4 + 8 * s; g.wag = 25 * s; g.ripple = 1; },
    crawl: function (g) { g.stride = 0.8; g.sy = 0.72; g.sx = 1.14; g.head = 12; g.tuck = 0.3; g.ripple = 0.9; },
    tiptoe: function (g) { g.stride = 0.4; g.rise = 6 + 2 * abs(sin(g.cycle)); g.sy = 1.1; g.sx = 0.92; g.armF = g.armB = 0.15; g.head = -8; },
    sneak: function (g) { var s = sin(g.cycle * 0.8); g.cycle = g.cycle * 0.8; g.stride = 0.9; g.lean = 20; g.sy = 0.8; g.head = 14; g.armF = g.armB = -0.3; g.rise = 2 * max(0, s); g.ripple = 0.4; },
    march: function (g) { var s = sin(g.cycle); g.stride = 1.2; g.armF = 0.7 * s; g.armB = -0.7 * s; g.head = -10; g.rise = 3 * abs(s); g.sy = 1.04; },
    roll: function (g) { g.rot = (g.cycle / RAD) % 360; g.tuck = 0.8; g.curl = 0.8; g.eyes = true; g.rise = 6; },
    spin: function (g) { g.rot = (g.cycle * 1.3 / RAD) % 360; g.rise = 12; g.armF = g.armB = 0.3; },
    slide: function (g, e, t) { g.lean = -18; g.sx = 1.08; g.sy = 0.92; g.kick = 0.8; g.armF = g.armB = 0.1; g.dx = 0.8 * sin(t * 14); },
    climb: function (g) { var s = sin(g.cycle); g.lean = -48; g.stride = 0.9; g.armF = 0.5 + 0.5 * s; g.armB = 0.5 - 0.5 * s; g.rise = 4 + 4 * abs(s); g.head = -6; g.ripple = 1; },
    fly: function (g, e, t) { flap(g, t, 11); g.tuck = 0.9; g.lean = 8; g.rise = 16 + 4 * sin(t * 5); g.wag = 12 * sin(t * 5); g.ripple = 0.6; },
    swim: function (g) { var s = sin(g.cycle); g.stride = 1; g.rise = 3 * s; g.lean = 4 * s; g.armF = -0.2 + 0.7 * sin(g.cycle * 1.4); g.armB = -g.armF; g.wag = 30 * sin(g.cycle * 1.6); g.ripple = 1; },
    dive: function (g, e, t) { g.rot = 70 + 4 * sin(t * 8); g.rise = 12; g.tuck = 0.5; g.armF = g.armB = -0.6; g.wag = 25 * sin(t * 10); },
    fall: function (g, e, t) { var w = sin(t * 14); g.rot = -28 + 14 * sin(t * 6); g.rise = 8; g.armF = 0.8 + 0.2 * w; g.armB = 0.8 - 0.2 * w; g.kick = 0.6; g.mouth = true; g.stride = 0.8; g.cycle = t * 12; },
    float: function (g, e, t) { g.rot = 8 * sin(t * 1.6); g.rise = 12 + 4 * sin(t * 2); g.armF = g.armB = 0.05 + 0.2 * sin(t * 1.8); g.wag = 8 * sin(t * 2); },
    swing: function (g, e, t) { var s = sin(t * 3.2); g.rot = 24 * s; g.dx = 10 * s; g.rise = 8 + 5 * s * s; g.kick = 0.6 + 0.4 * s; g.armF = g.armB = 0.6; },
    ride: function (g) { g.tuck = 0.8; g.lean = -6; g.rise = 1.5 * abs(sin(g.cycle)); g.armF = 0; g.armB = -0.2; g.kick = 0.5; },
    kneel: function (g) { g.tuck = 0.7; g.lean = 14; g.head = 14; g.curl = 0.15; g.sy = 0.9; },
    bow: function (g, e, t) { g.lean = 45 + 3 * sin(t * 2); g.head = 30; g.eyes = true; g.armB = 0; },
    look: function (g, e, t) { g.lean = -14; g.head = -34; g.sy = 1.06; g.rise = 0.6 * sin(t * 2.2); },
    hide: function (g, e, t) { g.tuck = 1; g.sx = 0.78; g.sy = 0.6; g.head = 30; g.curl = 0.85; g.dx = 0.7 * sin(t * 9); },
    lieDown: function (g, e, t) { g.lie = true; g.tuck = 0.3; g.wag = 8 * sin(t * 2); g.ripple = 0.1; },
    "throw": function (g) {
      var k = (g.cycle * 0.8) % (Math.PI * 2);
      if (k < Math.PI) { g.lean = -18 * sin(k / 2); g.armF = -0.2 + sin(k / 2); g.head = -16; }
      else { g.lean = 22 * min(1, (k - Math.PI) / 1.2); g.armF = -0.2; g.head = 16; g.mouth = true; }
    },
    kick: function (g) { var k = max(0, sin(g.cycle * 1.2)); g.kick = k; g.lean = -14 * k; g.armB = -1 + 1.2 * k; },
    push: function (g) { g.lean = 28; g.kick = 0; g.stride = 0.6; g.armF = 0; g.armB = -0.1; g.sx = 1.08; g.dx = 3 + 2 * sin(g.cycle); g.head = 8; },
    pull: function (g) { g.lean = -26; g.stride = 0.4; g.armF = 0; g.armB = -0.1; g.dx = -3 - 2 * sin(g.cycle); g.kick = 0.5; },
    dig: function (g, e, t) { var s = sin(t * 9); g.lean = 30 + 8 * s; g.head = 32 + 14 * s; g.armF = -0.6 + 0.4 * s; g.armB = -0.6 - 0.4 * s; g.stride = 0.5; g.cycle = t * 9; },
    paint: function (g, e, t) { var s = sin(t * 5); g.armF = 0.4 + 0.6 * s; g.head = -12 * s; g.lean = -4; },
    wash: function (g, e, t) { var s = sin(t * 13); g.armF = 0.2 * s; g.armB = -0.2 * s; g.sx = 1 + 0.06 * s; g.sy = 1 - 0.06 * s; g.dx = 1.5 * s; g.wag = 20 * s; },
    cut: function (g, e, t) { var k = abs(sin(t * 6)); g.armF = 0.8 - 1.2 * k; g.lean = 4 + 18 * k; g.head = 18 * k; },
    open: function (g, e, t) { g.lean = 20 + 3 * sin(t * 3); g.armF = 0.05; g.armB = -0.2; g.dx = 3; },
    drink: function (g, e, t) { g.lean = -12; g.head = -30 + 5 * sin(t * 6); g.armF = 0.35; g.mouth = true; g.eyes = true; },
    cook: function (g, e, t) { var a = t * 6; g.armF = 0.05 + 0.3 * sin(a); g.lean = 10 + 5 * cos(a); g.head = 14; g.dx = 2 * cos(a); },
    laugh: function (g, e, t) { var s = abs(sin(t * 9)); g.lean = -14; g.head = -22; g.rise = 5 * s; g.mouth = true; g.eyes = true; g.armF = g.armB = -0.3 + 0.4 * s; g.wag = 20 * sin(t * 12); },
    cry: function (g, e, t) { var s = sin(t * 14); g.head = 34; g.lean = 14; g.sy = 0.88 + 0.04 * s; g.eyes = true; g.mouth = true; g.curl = 0.2; },
    yawn: function (g, e, t) { var s = sin(t * 2); g.head = -26; g.armF = 0.85 + 0.1 * s; g.sy = 1.1 + 0.05 * s; g.sx = 0.94; g.mouth = true; g.eyes = true; },
    shiver: function (g, e, t) { var s = sin(t * 40); g.dx = 1.3 * s; g.rot = 2.5 * s; g.sy = 0.94; g.tuck = 0.3; g.head = 10; g.wag = 6 * s; },
    nod: function (g, e, t) { var s = sin(t * 7); g.head = 8 + 30 * s; g.lean = 6 * s; },
    shake: function (g, e, t) { var s = sin(t * 11); g.lean = 7 * s; g.head = 12 * cos(t * 22); g.dx = 3 * s; g.wag = 25 * s; },
    shrug: function (g, e, t) { var k = 0.75 + 0.25 * sin(t * 4); g.armF = g.armB = k * 0.6; g.sy = 1 - 0.07 * k; g.rise = 4 * k; },
    point: function (g, e, t) { g.armF = 0; g.armB = -1; g.lean = 8; g.head = 2 * sin(t * 3); g.dx = 3; g.point = true; },
    tickle: function (g, e, t) { var s = sin(t * 26); g.armF = 0.1 + 0.35 * s; g.armB = 0.1 - 0.35 * s; g.lean = 16; g.wag = 16 * s; },
    scared: function (g, e, t) { var s = sin(t * 30); g.lean = -22; g.armF = 0.9 + 0.1 * s; g.armB = 0.9 - 0.1 * s; g.sy = 1.1; g.dx = -2 + s; g.mouth = true; g.wag = 30; },
    proud: function (g, e, t) { g.lean = -18; g.head = -14; g.sx = 1.1; g.sy = 1.08; g.rise = 1 + 0.6 * sin(t * 2); g.armF = g.armB = -0.45; g.wag = 26; },
    shy: function (g, e, t) { g.head = 30; g.sy = 0.9; g.sx = 0.94; g.lean = 8 + 2 * sin(t * 2.4); g.armF = -0.55; g.curl = 0.3; g.wag = -12; },
    think: function (g, e, t) { g.lean = -8; g.head = 8 * sin(t * 1.5); g.armF = 0.2 + 0.05 * max(0, sin(t * 4)); g.tuck = 0.2; },
    talk: function (g, e, t) { var s = sin(t * 7); g.head = 7 * s; g.rise = 1.5 * abs(s); g.mouth = s > 0; g.wag = 12 * sin(t * 4); },
    sing: function (g, e, t) { var s = sin(t * 4); g.lean = 9 * sin(t * 2); g.head = -22 + 6 * s; g.rise = 2 * abs(s); g.mouth = true; g.armF = g.armB = -0.2 + 0.3 * s; },
    grow: function () {},
    shrinkPose: function () {},
    melt: function (g, e, t) { var w = sin(t * 3); g.sx = 1.4 + 0.05 * w; g.sy = 0.4 - 0.03 * w; g.eyes = true; g.tuck = 1; g.curl = 0.1; g.ripple = 0; g.head = 26; },
    frozen: function (g) { g.lean = 8; g.stride = 0.8; g.cycle = 1.1; g.armF = 0.4; g.armB = -0.5; g.ripple = 0.7; g.wag = 18; }
  };

  // lieDown: how each family gets onto its back
  var BACK = { bird: -90, swimmer: 180, crawler: 180, octopus: 100, spider: 180 };

  function common(P, g) {
    P.rot = g.rot; P.sx = g.sx; P.sy = g.sy; P.dx = g.dx; P.rise = g.rise;
    P.eyesClosed = g.eyes; P.mouthOpen = g.mouth;
  }

  var APPLY = {
    bird: function (P, g) {
      var s = sin(g.cycle), c = cos(g.cycle);
      common(P, g);
      P.bodyTilt = g.lean; P.headTurn = g.head; P.bounce = 0; P.tuck = g.tuck;
      P.wingUp = g.armF * 90; P.wingB = g.armB * 90; P.tailWag = g.wag;
      P.legF = [34 * s * g.stride + 85 * g.kick, 55 * g.stride * max(0, c)];
      P.legB = [-34 * s * g.stride, 55 * g.stride * max(0, -c)];
    },
    swimmer: function (P, g) {
      common(P, g);
      P.bodyTilt = g.lean + g.head * 0.3;
      P.tailWag = g.wag || 12 * sin(g.cycle);
      P.finFlap = (g.armF + 1) * 35;
      P.finB = (g.armB + 1) * 35;
    },
    crawler: function (P, g) {
      common(P, g);
      P.wave = g.ripple; P.curl = g.curl;
      P.lift = max(0, (g.armF + 0.6) * 14) + max(0, -g.head) * 0.35 + max(0, -g.lean) * 0.3;
      P.dip = max(0, g.head + g.lean) * 0.12;
      P.bodyTilt = g.lean * 0.4;
      P.wingUp = sin(g.cycle * 2) * 40 + g.armF * 30;
    },
    octopus: function (P, g) {
      common(P, g);
      P.bodyTilt = g.lean * 0.7; P.headTurn = g.head;
      P.raiseF = (g.armF + 1) / 2; P.raiseB = (g.armB + 1) / 2;
      P.wave = max(0.2, max(g.stride, g.ripple)); P.cycle = g.cycle;
      P.curl = max(g.curl, g.tuck * 0.6); P.reach = g.kick;
    },
    spider: function (P, g) {
      common(P, g);
      P.bodyTilt = g.lean * 0.6; P.headTurn = g.head;
      P.raiseF = (g.armF + 1) / 2; P.raiseB = (g.armB + 1) / 2;
      P.stride = g.stride; P.cycle = g.cycle; P.tuck = g.tuck; P.reach = g.kick;
    }
  };

  Object.keys(APPLY).forEach(function (family) {
    var t_ = table(family);
    Object.keys(GESTURE).forEach(function (name) {
      t_[name] = function (P, e, t) {
        var g = blank(e, t);
        GESTURE[name](g, e, t);
        if (g.lie) g.rot = BACK[family];
        APPLY[family](P, g, e, t);
      };
    });
  });
})();
