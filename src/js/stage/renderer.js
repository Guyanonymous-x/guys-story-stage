// Draws the world on a canvas in the flat paper-cutout look: flat fills,
// a white sticker edge on every piece, soft ground shadows.
(function () {
  var SM = globalThis.SM = globalThis.SM || {};
  var C = SM.colours;
  var S = SM.STAGE;
  var G = S.GROUND, W = S.W, H = S.H;
  // The cutout helpers live in draw.js (shared with the helpers' files).
  var D = SM.draw;
  var EDGE = D.EDGE, INK = D.INK;
  var shadowOn = D.shadowOn, shadowOff = D.shadowOff;
  var limb = D.limb, disc = D.disc, poly = D.poly, rrect = D.rrect, ellipse = D.ellipse;
  var faceOn = D.faceOn, faceFront = D.faceFront;

  function Renderer(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
  }

  function easeOutBack(k) { var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); }
  function easeInOut(k) { return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; }
  function lerpNum(a, b, k) { return a + (b - a) * k; }
  function lerpHex(a, b, k) {
    var out = "#";
    for (var i = 1; i < 7; i += 2) {
      var v = Math.round(lerpNum(parseInt(a.substr(i, 2), 16), parseInt(b.substr(i, 2), 16), k));
      out += (v < 16 ? "0" : "") + v.toString(16);
    }
    return out;
  }

  // D64: the sky for each time of day. top and bottom are the gradient;
  // dim is the navy veil over the whole stage; stars is how plainly they show.
  SM.SKY = {
    day: { top: "#dceefa", bottom: "#f6fbf6", dim: 0, stars: 0 },
    sunset: { top: "#7b6fc0", bottom: "#ffc48a", dim: 0.1, stars: 0.25 },
    night: { top: "#35508a", bottom: "#9db4d8", dim: 0.45, stars: 1 },
    sunrise: { top: "#a9c4ee", bottom: "#ffe0b0", dim: 0.05, stars: 0.15 }
  };
  // the sky as it looks now: the phase it is fading to, mixed with the one it left
  SM.skyMix = function (world) {
    var phase = world.sky || (world.night ? "night" : "day");
    var to = SM.SKY[phase] || SM.SKY.day;
    var from = SM.SKY[world.skyFrom] || to;
    var k = world.skyK === undefined ? 1 : easeInOut(Math.min(1, Math.max(0, world.skyK)));
    return { top: lerpHex(from.top, to.top, k), bottom: lerpHex(from.bottom, to.bottom, k),
             dim: lerpNum(from.dim, to.dim, k), stars: lerpNum(from.stars, to.stars, k) };
  };
  var RIGGED = { biped: 1, quadruped: 1, bird: 1, swimmer: 1, crawler: 1, octopus: 1, spider: 1 };
  var PARTICLE_COLOURS = { note: "#5c6bc0", confetti: "rainbow", drop: "#64b5f6", dirt: "#8d6e63", tear: "#64b5f6",
                           bubble: "rgba(200,230,255,0.8)", steam: "rgba(230,230,230,0.8)", spark: "#ffd54f",
                           snow: "#ffffff", paint: "rainbow", lava: "#ff5a36", coin: "#f2c233", pixel: "rainbow" };

  // ---------- background ----------

  Renderer.prototype.background = function (ctx, world) {
    var mix = SM.skyMix(world);
    var sky = ctx.createLinearGradient(0, 0, 0, G);
    sky.addColorStop(0, mix.top); sky.addColorStop(1, mix.bottom);
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    // D74: the place's backdrop and ground, faded in over the one it left
    var place = this.backdropName(world.placeName), from = this.backdropName(world.placeFrom);
    var k = world.placeK === undefined ? 1 : easeInOut(Math.min(1, Math.max(0, world.placeK)));
    if (k < 1 && from !== place) {
      this.scenery(ctx, from, world);
      // the new place comes in with its own fresh sky over the old one
      ctx.globalAlpha = k; ctx.fillStyle = sky; ctx.fillRect(0, 0, W, G + 16);
      this.scenery(ctx, place, world); ctx.globalAlpha = 1;
    } else this.scenery(ctx, place, world);
    // the stage front
    ctx.fillStyle = "#b98b5e"; ctx.fillRect(0, G + 16, W, H - G - 16);
    ctx.fillStyle = "#a3754a";
    for (var x = 0; x < W; x += 48) ctx.fillRect(x, G + 16, 2, H - G - 16);
    ctx.fillRect(0, G + 16, W, 3);
  };

  // the backdrop a place draws with: its own, or null for the plain stage
  Renderer.prototype.backdropName = function (place) {
    return place && SM.backdrops && SM.backdrops[place] ? place : null;
  };
  // the far shapes and the ground of a place, or the plain stage's hills and grass
  Renderer.prototype.scenery = function (ctx, place, world) {
    if (place) { SM.backdrops[place](ctx, world.time || 0); return; }
    // soft far hills
    ellipse(ctx, 180, G + 10, 300, 60, "#dcedc8");
    ellipse(ctx, 700, G + 14, 380, 70, "#d4e8bd");
    // grass
    ctx.fillStyle = "#9ccc65"; ctx.fillRect(0, G - 14, W, 30);
    ctx.fillStyle = "#aed581"; ctx.fillRect(0, G - 14, W, 6);
  };

  // ---------- characters ----------

  // the sprite for a thing: its own, or the core thing a pack thing is drawn as
  function spriteOf(e) {
    if (!SM.sprites) return null;
    return SM.sprites[e.kind] || (e.def && e.def.drawAs ? SM.sprites[e.def.drawAs] : null) || null;
  }

  Renderer.prototype.biped = function (ctx, e, J, time) {
    var col = e.colours, present = e.present;
    var feats = e.def.features || [];
    function has(name) { return feats.indexOf(name) >= 0; }
    var u = J.u;
    var skin = col.skin || "#e8b996";
    var shirt = present.shirt && col.shirt ? col.shirt : null;
    var pants = present.pants && col.pants ? col.pants : null;
    var dress = present.dress && col.dress ? col.dress : null;
    var shoes = present.shoes && col.shoes ? col.shoes : null;
    var coat = present.coat && col.coat ? col.coat : null;
    var scarf = present.scarf && col.scarf ? col.scarf : null;
    var gloves = present.gloves && col.gloves ? col.gloves : null;
    var style = function (part) { return (e.specs[part] && e.specs[part].style) || null; };
    var shorts = style("pants") === "shorts";
    var skirt = style("dress") === "skirt";
    var hair = col.hair || "#6b4a2b";
    var monster = !!e.def.monster;
    var upperArmCol = coat || shirt || (dress && !skirt ? dress : null) || skin;
    var thighCol = pants || skin;
    var shinCol = (pants && !shorts) ? pants : skin;
    // the shirt (or the bodice of a dress) stops at the waist; the hips
    // below it are the pants, or the top of the skirt
    var torsoCol = coat || shirt || (dress && !skirt ? dress : null) || skin;
    var hipsCol = pants || dress || skin;
    var dk = C.darker;
    var armW = 11 * u, legW = 13 * u;
    var waist = { x: J.shoulder.x + (J.pelvis.x - J.shoulder.x) * 0.7, y: J.shoulder.y + (J.pelvis.y - J.shoulder.y) * 0.7 };
    var halfBody = (monster ? 18 : 13.5) * u;

    // wings behind the body: worn ones in their colour (the fairy), pale
    // ones for a creature born with them
    if (present.wings || has("wings")) {
      var wingCol = (present.wings && col.wings) || "#e8f3ff";
      var ws = J.shoulder, flap = Math.sin((time || 0) * 9) * 4 * u;
      for (var wi = -1; wi <= 1; wi += 2) {
        poly(ctx, [{ x: ws.x, y: ws.y + 2 * u }, { x: ws.x + wi * 26 * u, y: ws.y - 24 * u - flap },
                   { x: ws.x + wi * 32 * u, y: ws.y + 2 * u }, { x: ws.x + wi * 16 * u, y: ws.y + 24 * u + flap }], wingCol);
      }
    }
    // a worn cape hangs from the shoulders behind the body (the king, the
    // hero, the vampire); it swings a little with each step
    var cape = present.cape && col.cape ? col.cape : null;
    if (cape && !e.hanging) {
      var cs0 = J.shoulder, cp0 = J.pelvis, swing = Math.sin((time || 0) * 3) * 3 * u + (e.pose === "walk" || e.pose === "run" ? -8 * u : 0);
      var hem = cp0.y + 24 * u;
      poly(ctx, [{ x: cs0.x - 14 * u, y: cs0.y - 4 * u }, { x: cs0.x + 14 * u, y: cs0.y - 4 * u },
                 { x: cp0.x + 22 * u + swing, y: hem }, { x: cp0.x - 20 * u + swing, y: hem }], cape);
    }
    // back arm
    limb(ctx, J.shoulder, J.elbowB, armW, dk(upperArmCol));
    limb(ctx, J.elbowB, J.handB, armW, dk(skin));
    // a fish tail (the mermaid) takes the place of both legs and the shoes
    var fishTail = has("tail");
    // back leg
    if (!fishTail) {
      limb(ctx, J.hipB, J.kneeB, legW, dk(thighCol));
      limb(ctx, J.kneeB, J.ankleB, legW, dk(shinCol));
      if (shoes) disc(ctx, J.ankleB.x + 2 * u, J.ankleB.y + 2 * u, 6 * u, dk(shoes));
    }
    // torso down to the waist, then the hips in the colour of what is worn below
    limb(ctx, waist, J.shoulder, (monster ? 36 : 27) * u, torsoCol);
    poly(ctx, [
      { x: waist.x - halfBody, y: waist.y }, { x: waist.x + halfBody, y: waist.y },
      { x: J.pelvis.x + halfBody, y: J.pelvis.y + 7 * u }, { x: J.pelvis.x - halfBody, y: J.pelvis.y + 7 * u }
    ], hipsCol);
    // front leg
    if (!fishTail) {
      limb(ctx, J.hipF, J.kneeF, legW, thighCol);
      limb(ctx, J.kneeF, J.ankleF, legW, shinCol);
      if (shoes) disc(ctx, J.ankleF.x + 2 * u, J.ankleF.y + 2 * u, 6 * u, shoes);
    }
    // the fish tail runs from the waist down and ends in flukes where the
    // feet would be; it takes the skirt's place
    if (fishTail) {
      var tailCol = dress || pants || "#3cb4a4";
      var tipY = Math.max(J.ankleF.y, J.ankleB.y), tipX = (J.ankleF.x + J.ankleB.x) / 2;
      poly(ctx, [{ x: waist.x - halfBody - u, y: waist.y - 2 * u }, { x: waist.x + halfBody + u, y: waist.y - 2 * u },
                 { x: tipX + 5 * u, y: tipY - 8 * u }, { x: tipX - 5 * u, y: tipY - 8 * u }], tailCol);
      poly(ctx, [{ x: tipX, y: tipY - 11 * u }, { x: tipX + 24 * u, y: tipY + 3 * u }, { x: tipX + 10 * u, y: tipY - 3 * u },
                 { x: tipX, y: tipY + 1 * u }, { x: tipX - 10 * u, y: tipY - 3 * u }, { x: tipX - 24 * u, y: tipY + 3 * u }], tailCol);
      for (var sy = 0; sy < 3; sy++) {
        var scaleY = waist.y + (tipY - waist.y) * (0.25 + sy * 0.22), scaleW = halfBody * (1 - sy * 0.25);
        ctx.strokeStyle = C.darker(tailCol); ctx.lineWidth = 1.5; ctx.beginPath();
        ctx.arc(waist.x, scaleY - scaleW * 0.6, scaleW, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      }
      dress = null;
    }
    // a skirt, or the skirt of a dress, hangs over the legs to just above
    // the knee: the legs show below the hem, never through it
    if (dress) {
      var hemY = J.pelvis.y + (Math.max(J.kneeF.y, J.kneeB.y) - J.pelvis.y) * 0.8;
      var topY = skirt ? waist.y : waist.y - 2 * u;
      poly(ctx, [
        { x: waist.x - halfBody - 0.5 * u, y: topY }, { x: waist.x + halfBody + 0.5 * u, y: topY },
        { x: J.pelvis.x + 21 * u, y: hemY }, { x: J.pelvis.x - 21 * u, y: hemY }
      ], dress);
    }
    if (coat) {
      // a coat hangs open over everything, down past the hips
      var cs = J.shoulder, cp = J.pelvis;
      poly(ctx, [
        { x: cs.x - 15 * u, y: cs.y - 2 * u }, { x: cs.x + 15 * u, y: cs.y - 2 * u },
        { x: cp.x + 17 * u, y: cp.y + 12 * u }, { x: cp.x - 17 * u, y: cp.y + 12 * u }
      ], coat);
      limb(ctx, { x: cs.x, y: cs.y + 6 * u }, { x: cp.x, y: cp.y + 8 * u }, 4 * u, C.darker(coat));
    }
    if (scarf) {
      var ns = J.shoulder;
      limb(ctx, { x: ns.x - 12 * u, y: ns.y - 4 * u }, { x: ns.x + 12 * u, y: ns.y - 4 * u }, 9 * u, scarf);
      limb(ctx, { x: ns.x + 6 * u, y: ns.y - 2 * u }, { x: ns.x + 10 * u, y: ns.y + 22 * u }, 7 * u, scarf);
    }
    // head
    var hc = J.headC, r = J.headR * (monster ? 1.15 : 1);
    // hair behind the head: long at the back for girls and women, a short
    // bob on both sides for the child (kid). The fringe in front always
    // stops above the eyes (Dave, 2026-12-30: "the girls covers her eyes").
    var gender = e.def.gender;
    var bald = feats.indexOf("bald") >= 0;
    if (!monster && gender === "f") {
      disc(ctx, hc.x - r * 0.85, hc.y + r * 0.45, r * 0.34, hair);
      disc(ctx, hc.x - r * 0.95, hc.y + r * 1.0, r * 0.3, hair);
    } else if (!monster && gender === "n" && !bald && feats.indexOf("baby") < 0) {
      disc(ctx, hc.x - r * 0.82, hc.y + r * 0.3, r * 0.36, hair);
      disc(ctx, hc.x + r * 0.78, hc.y + r * 0.3, r * 0.3, hair);
    }
    // pointed ears (elves, goblins, imps) stick out before the head goes on
    if (has("pointyEars")) {
      poly(ctx, [{ x: hc.x - r * 0.8, y: hc.y - r * 0.05 }, { x: hc.x - r * 1.75, y: hc.y - r * 0.75 }, { x: hc.x - r * 0.65, y: hc.y + r * 0.45 }], skin);
      poly(ctx, [{ x: hc.x + r * 0.8, y: hc.y - r * 0.05 }, { x: hc.x + r * 1.75, y: hc.y - r * 0.75 }, { x: hc.x + r * 0.65, y: hc.y + r * 0.45 }], skin);
    }
    disc(ctx, hc.x, hc.y, r, skin);
    // a beard hangs from the jaw in the hair colour; the mouth sits in it
    if (has("beard") && !monster) {
      poly(ctx, [{ x: hc.x - r * 0.8, y: hc.y + r * 0.2 }, { x: hc.x + r * 0.8, y: hc.y + r * 0.2 }, { x: hc.x + r * 0.5, y: hc.y + r * 1.3 },
                 { x: hc.x, y: hc.y + r * 1.6 }, { x: hc.x - r * 0.5, y: hc.y + r * 1.3 }], hair);
    }
    // hair cap: the fringe line sits at fringeY, well above the eyes at -0.12 r
    var fringeY = hc.y - r * 0.45;
    if (!monster && !bald) {
      shadowOn(ctx);
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(hc.x, hc.y, r + 1.5 + EDGE, Math.PI * 1.0, Math.PI * 2.0);
      ctx.lineTo(hc.x + r + 1.5, fringeY); ctx.lineTo(hc.x - r - 1.5, fringeY); ctx.fill();
      shadowOff(ctx);
    }
    ctx.fillStyle = hair; ctx.beginPath();
    if (monster) {
      // horns instead of hair
      poly(ctx, [{ x: hc.x - r * 0.5, y: hc.y - r * 0.7 }, { x: hc.x - r * 0.75, y: hc.y - r * 1.7 }, { x: hc.x - r * 0.15, y: hc.y - r * 0.9 }], "#f2e3c6");
      poly(ctx, [{ x: hc.x + r * 0.5, y: hc.y - r * 0.7 }, { x: hc.x + r * 0.75, y: hc.y - r * 1.7 }, { x: hc.x + r * 0.15, y: hc.y - r * 0.9 }], "#f2e3c6");
    } else if (bald) {
      // a ring of hair round the sides
      disc(ctx, hc.x - r * 0.9, hc.y - r * 0.1, r * 0.3, hair); disc(ctx, hc.x + r * 0.85, hc.y - r * 0.1, r * 0.22, hair);
    } else if (gender === "f") {
      ctx.arc(hc.x, hc.y, r + 1.5, Math.PI * 1.0, Math.PI * 2.0); ctx.lineTo(hc.x + r + 1.5, fringeY + r * 0.1); ctx.lineTo(hc.x - r - 1.5, fringeY); ctx.fill();
    } else {
      ctx.arc(hc.x, hc.y, r + 1.5, Math.PI * 1.05, Math.PI * 1.95); ctx.lineTo(hc.x + r * 0.95, fringeY); ctx.lineTo(hc.x - r * 0.95, fringeY + r * 0.05); ctx.fill();
    }
    if (present.hat && col.hat) {
      rrect(ctx, hc.x - r * 1.15, hc.y - r * 0.95, r * 2.3, r * 0.28, 3, col.hat);
      rrect(ctx, hc.x - r * 0.7, hc.y - r * 1.75, r * 1.4, r * 0.9, 4, col.hat);
    }
    if (monster) {
      disc(ctx, hc.x + r * 0.35, hc.y - r * 0.1, r * 0.34, "#ffffff");
      disc(ctx, hc.x + r * 0.42, hc.y - r * 0.08, r * 0.16, "#2b2b2b", true);
      ctx.strokeStyle = "#2b2b2b"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(hc.x + r * 0.4, hc.y + r * 0.35, r * 0.35, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
      poly(ctx, [{ x: hc.x + r * 0.2, y: hc.y + r * 0.55 }, { x: hc.x + r * 0.3, y: hc.y + r * 0.85 }, { x: hc.x + r * 0.4, y: hc.y + r * 0.55 }], "#ffffff", true);
    } else {
      faceOn(ctx, hc.x, hc.y, r, e, J, time);
      if (has("fangs")) {
        poly(ctx, [{ x: hc.x + r * 0.15, y: hc.y + r * 0.5 }, { x: hc.x + r * 0.3, y: hc.y + r * 0.5 }, { x: hc.x + r * 0.22, y: hc.y + r * 0.78 }], "#ffffff");
        poly(ctx, [{ x: hc.x + r * 0.5, y: hc.y + r * 0.5 }, { x: hc.x + r * 0.65, y: hc.y + r * 0.5 }, { x: hc.x + r * 0.57, y: hc.y + r * 0.78 }], "#ffffff");
      }
    }
    // front arm
    limb(ctx, J.shoulder, J.elbowF, armW, upperArmCol);
    limb(ctx, J.elbowF, J.handF, armW, coat ? coat : skin);
    if (gloves) { disc(ctx, J.handF.x, J.handF.y, 7 * u, gloves); disc(ctx, J.handB.x, J.handB.y, 7 * u, dk(gloves)); }
    if (e.pose === "stop") {
      // an open palm, fingers up
      disc(ctx, J.handF.x, J.handF.y, 8 * u, skin);
      for (var fi = -1; fi <= 1; fi++) limb(ctx, { x: J.handF.x + fi * 3.5 * u, y: J.handF.y - 4 * u }, { x: J.handF.x + fi * 4.5 * u, y: J.handF.y - 12 * u }, 4 * u, skin);
    } else {
      disc(ctx, J.handF.x, J.handF.y, 5 * u, skin, true);
    }
    // garlic too close: a hand clapped over the nose (D69)
    if (e.noseUntil > time) disc(ctx, hc.x + r * 0.35, hc.y + r * 0.3, r * 0.4, skin);
    // the vampire in the sun: the cape pulled up over his head, only the
    // fangs showing underneath (D69). Hanging upside down to sleep, the cape
    // wraps the whole body like a bat's wings.
    if ((e.caped || e.hanging) && cape) {
      var top = hc.y - r * 1.4, bottom = e.hanging ? Math.max(J.ankleF.y, J.ankleB.y) + 2 * u : J.pelvis.y + 6 * u;
      var wobble = Math.sin((time || 0) * 6) * 2 * u;
      poly(ctx, [{ x: hc.x, y: top - 4 * u }, { x: hc.x + r * 1.5 + wobble, y: hc.y + r * 0.2 }, { x: J.pelvis.x + 24 * u, y: bottom },
                 { x: J.pelvis.x, y: bottom - 6 * u }, { x: J.pelvis.x - 24 * u, y: bottom }, { x: hc.x - r * 1.5 - wobble, y: hc.y + r * 0.2 }], cape);
      if (e.caped) {
        poly(ctx, [{ x: hc.x + r * 0.1, y: hc.y + r * 0.95 }, { x: hc.x + r * 0.3, y: hc.y + r * 0.95 }, { x: hc.x + r * 0.2, y: hc.y + r * 1.2 }], "#ffffff");
        poly(ctx, [{ x: hc.x + r * 0.5, y: hc.y + r * 0.95 }, { x: hc.x + r * 0.7, y: hc.y + r * 0.95 }, { x: hc.x + r * 0.6, y: hc.y + r * 1.2 }], "#ffffff");
      }
    }
  };

  Renderer.prototype.quadruped = function (ctx, e, Q, time) {
    var fur = e.colours.fur || "#8d6748";
    var dk = C.darker(fur), lt = C.lighter(fur, 0.18);
    var u = Q.u;
    var cat = e.kind === "cat";
    var legW = 10 * u;
    // far legs
    limb(ctx, Q.hipF, Q.FF.knee, legW, dk); limb(ctx, Q.FF.knee, Q.FF.paw, legW, dk);
    limb(ctx, Q.hipB, Q.BF.knee, legW, dk); limb(ctx, Q.BF.knee, Q.BF.paw, legW, dk);
    // tail
    for (var i = 0; i < Q.tail.length - 1; i++) limb(ctx, Q.tail[i], Q.tail[i + 1], (cat ? 5 : 7) * u * (1 - i * 0.15), fur);
    // body
    var a = Q.tilt * Math.PI / 180;
    var half = (Q.bodyLen - Q.bodyH) / 2;
    var p1 = { x: Q.bodyC.x - Math.cos(a) * half, y: Q.bodyC.y - Math.sin(a) * half };
    var p2 = { x: Q.bodyC.x + Math.cos(a) * half, y: Q.bodyC.y + Math.sin(a) * half };
    limb(ctx, p1, p2, Q.bodyH, fur);
    // near legs
    limb(ctx, Q.hipB, Q.BN.knee, legW, fur); limb(ctx, Q.BN.knee, Q.BN.paw, legW, fur);
    limb(ctx, Q.hipF, Q.FN.knee, legW, fur); limb(ctx, Q.FN.knee, Q.FN.paw, legW, fur);
    // head
    var hc = Q.headC, r = Q.headR;
    limb(ctx, Q.neckBase, hc, 14 * u, fur);
    if (cat) {
      poly(ctx, [{ x: hc.x - r * 0.7, y: hc.y - r * 0.5 }, { x: hc.x - r * 0.55, y: hc.y - r * 1.5 }, { x: hc.x - r * 0.05, y: hc.y - r * 0.85 }], fur);
      poly(ctx, [{ x: hc.x + r * 0.1, y: hc.y - r * 0.85 }, { x: hc.x + r * 0.45, y: hc.y - r * 1.5 }, { x: hc.x + r * 0.75, y: hc.y - r * 0.45 }], fur);
    }
    disc(ctx, hc.x, hc.y, r, fur);
    if (!cat) limb(ctx, { x: hc.x - r * 0.5, y: hc.y - r * 0.4 }, { x: hc.x - r * 0.85, y: hc.y + r * 0.7 }, 8 * u, dk);
    disc(ctx, hc.x + r * 0.75, hc.y + r * 0.3, r * 0.5, lt);
    disc(ctx, hc.x + r * 1.1, hc.y + r * 0.2, r * 0.17, "#2b2b2b", true);
    var closed = Q.P.eyesClosed;
    if (closed && e.peekUntil > time) {
      // one eye open a crack, the pupil on whoever is passing (the sleeping cat)
      disc(ctx, hc.x + r * 0.38, hc.y - r * 0.22, r * 0.16, "#ffffff", true);
      disc(ctx, hc.x + r * 0.38 + r * 0.07 * (e.peekDir || 1), hc.y - r * 0.19, r * 0.1, "#2b2b2b", true);
      ctx.fillStyle = fur; ctx.beginPath(); ctx.arc(hc.x + r * 0.38, hc.y - r * 0.22, r * 0.17, Math.PI, 2 * Math.PI); ctx.fill();
    }
    else if (closed) { ctx.strokeStyle = "#2b2b2b"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(hc.x + r * 0.2, hc.y - r * 0.2); ctx.lineTo(hc.x + r * 0.5, hc.y - r * 0.2); ctx.stroke(); }
    else {
      disc(ctx, hc.x + r * 0.38, hc.y - r * 0.22, r * 0.16, "#2b2b2b", true);
      disc(ctx, hc.x + r * 0.43, hc.y - r * 0.27, r * 0.06, "#ffffff", true);
    }
    if (e.face === "happy") { ctx.strokeStyle = "#2b2b2b"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(hc.x + r * 0.75, hc.y + r * 0.55, r * 0.25, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke(); }
    if (cat) {
      ctx.strokeStyle = "#555"; ctx.lineWidth = 1;
      for (var k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(hc.x + r * 0.8, hc.y + r * 0.3); ctx.lineTo(hc.x + r * 1.6, hc.y + r * 0.3 + k * r * 0.25); ctx.stroke(); }
    }
    if (e.present.hat && e.colours.hat) {
      rrect(ctx, hc.x - r * 1.0, hc.y - r * 1.05, r * 2.0, r * 0.26, 3, e.colours.hat);
      rrect(ctx, hc.x - r * 0.6, hc.y - r * 1.8, r * 1.2, r * 0.85, 4, e.colours.hat);
    }
  };

  // ---------- props and scenery ----------

  Renderer.prototype.prop = function (ctx, e, time, kIn) {
    var k = (kIn !== undefined ? kIn : e.scale) * (1 - (e.eatK || 0));
    var col = e.colours;
    var body = col.body || "#999";
    // sprites.js draws everything (with its states); the table below is the phase 1 fallback
    var sprite = spriteOf(e);
    if (sprite) { sprite(ctx, e, k, time); return; }
    switch (e.kind) {
      case "apple":
        disc(ctx, 0, -13 * k, 13 * k, body);
        limb(ctx, { x: 0, y: -24 * k }, { x: 2 * k, y: -31 * k }, 3 * k, "#6d4c41");
        ellipse(ctx, 6 * k, -29 * k, 6 * k, 3 * k, "#66bb6a");
        break;
      case "ball":
        disc(ctx, 0, -15 * k, 15 * k, body);
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 4 * k; ctx.beginPath(); ctx.arc(0, -15 * k, 10 * k, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
        break;
      case "box":
        rrect(ctx, -22 * k, -36 * k, 44 * k, 36 * k, 3 * k, body);
        ctx.fillStyle = C.darker(body, 0.1); ctx.fillRect(-22 * k, -36 * k, 44 * k, 5 * k);
        ctx.fillStyle = C.darker(body, 0.18); ctx.fillRect(-1 * k, -31 * k, 2 * k, 31 * k);
        break;
      case "rock":
        poly(ctx, [{ x: -22 * k, y: 0 }, { x: -18 * k, y: -18 * k }, { x: -4 * k, y: -28 * k }, { x: 12 * k, y: -24 * k },
                   { x: 22 * k, y: -10 * k }, { x: 20 * k, y: 0 }], body);
        ellipse(ctx, -4 * k, -16 * k, 6 * k, 3 * k, C.lighter(body, 0.15));
        break;
      case "flower": {
        var stem = col.stem || "#4caf50";
        limb(ctx, { x: 0, y: 0 }, { x: 0, y: -46 * k }, 4 * k, stem);
        ellipse(ctx, -8 * k, -22 * k, 8 * k, 4 * k, stem);
        ellipse(ctx, 8 * k, -30 * k, 8 * k, 4 * k, stem);
        for (var i = 0; i < 6; i++) {
          var a = i / 6 * Math.PI * 2;
          disc(ctx, Math.cos(a) * 9 * k, -50 * k + Math.sin(a) * 9 * k, 6 * k, body);
        }
        disc(ctx, 0, -50 * k, 6 * k, C.darker(body, 0.25));
        break;
      }
      case "tree": {
        var trunk = col.trunk || "#8d6748", leaves = col.leaves || "#4caf50";
        rrect(ctx, -9 * k, -78 * k, 18 * k, 78 * k, 4 * k, trunk);
        disc(ctx, -28 * k, -92 * k, 32 * k, leaves);
        disc(ctx, 28 * k, -96 * k, 32 * k, leaves);
        disc(ctx, 0, -120 * k, 40 * k, C.lighter(leaves, 0.06));
        break;
      }
      case "house": {
        var wall = col.wall || "#f7f6f1", roof = col.roof || "#9b9b9b", door = col.door || "#8d6748";
        rrect(ctx, -62 * k, -88 * k, 124 * k, 88 * k, 3 * k, wall);
        poly(ctx, [{ x: -72 * k, y: -86 * k }, { x: 0, y: -136 * k }, { x: 72 * k, y: -86 * k }], roof);
        rrect(ctx, -14 * k, -46 * k, 28 * k, 46 * k, 4 * k, door);
        rrect(ctx, 22 * k, -70 * k, 26 * k, 26 * k, 2 * k, "#bfe3f7");
        ctx.fillStyle = "#ffffff"; ctx.fillRect(34 * k, -70 * k, 2 * k, 26 * k); ctx.fillRect(22 * k, -58 * k, 26 * k, 2 * k);
        rrect(ctx, -46 * k, -70 * k, 26 * k, 26 * k, 2 * k, "#bfe3f7");
        ctx.fillStyle = "#ffffff"; ctx.fillRect(-34 * k, -70 * k, 2 * k, 26 * k); ctx.fillRect(-46 * k, -58 * k, 26 * k, 2 * k);
        break;
      }
      case "fence":
        for (var p = -2; p <= 2; p++) {
          var px = p * 26 * k;
          poly(ctx, [{ x: px - 5 * k, y: 0 }, { x: px - 5 * k, y: -38 * k }, { x: px, y: -46 * k }, { x: px + 5 * k, y: -38 * k }, { x: px + 5 * k, y: 0 }], body);
        }
        rrect(ctx, -58 * k, -32 * k, 116 * k, 6 * k, 2 * k, body);
        rrect(ctx, -58 * k, -16 * k, 116 * k, 6 * k, 2 * k, body);
        break;
      case "sun":
        ctx.strokeStyle = "#ffe082"; ctx.lineWidth = 4 * k; ctx.lineCap = "round";
        for (var s = 0; s < 10; s++) {
          var sa = s / 10 * Math.PI * 2 + time * 0.2;
          ctx.beginPath(); ctx.moveTo(Math.cos(sa) * 34 * k, Math.sin(sa) * 34 * k); ctx.lineTo(Math.cos(sa) * 46 * k, Math.sin(sa) * 46 * k); ctx.stroke();
        }
        disc(ctx, 0, 0, 28 * k, body);
        break;
      case "cloud":
        disc(ctx, -22 * k, 4 * k, 18 * k, body); disc(ctx, 22 * k, 6 * k, 16 * k, body); disc(ctx, 0, -6 * k, 24 * k, body);
        break;
      default:
        disc(ctx, 0, -14 * k, 14 * k, body);
    }
  };

  // ---------- the frame ----------

  Renderer.prototype.baseY = function (world, e) {
    if (e.heldBy && e.heldY !== undefined) return e.heldY + (e.overhead ? 0 : 6 * e.scale);
    if (e.eatK && e.eatY !== undefined) return e.eatY + 6 * e.scale;
    if (e.onTop) { var t = world.get(e.onTop); if (t) return this.baseY(world, t) - world.seatHeight(t) + (t.y || 0); }
    if (e.family === "sky") return e.skyY || 70;
    return G;
  };

  Renderer.prototype.stars = function (ctx, time, show) {
    if (show === undefined) show = 1;
    for (var i = 0; i < 40; i++) {
      var sx = (i * 173) % W, sy = (i * 97) % (G - 120);
      var tw = 0.6 + 0.4 * Math.sin(time * 2 + i);
      ctx.globalAlpha = tw * show; disc(ctx, sx, sy, 1.5 + (i % 3) * 0.5, "#fff8d0", true);
    }
    ctx.globalAlpha = 1;
  };

  // Rain, snow, wind, storm, fog: particles and tints over the whole scene.
  Renderer.prototype.weather = function (ctx, world) {
    var w = world.weather, time = world.time;
    if (world.flash > 0) { ctx.fillStyle = "rgba(255,255,255," + Math.min(0.7, world.flash * 3) + ")"; ctx.fillRect(0, 0, W, H); }
    if (!w) return;
    var i, x, y;
    if (w === "rain" || w === "storm") {
      if (w === "storm") { ctx.fillStyle = "rgba(40,50,80,0.28)"; ctx.fillRect(0, 0, W, H); }
      ctx.strokeStyle = "rgba(90,140,220,0.7)"; ctx.lineWidth = 1.5; ctx.beginPath();
      for (i = 0; i < 90; i++) {
        x = (i * 131 + time * 60) % W; y = (i * 71 + time * 420) % (G + 10);
        ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 12);
      }
      ctx.stroke();
      if (w === "storm" && Math.sin(time * 1.7) > 0.985) {
        ctx.fillStyle = "rgba(255,255,255,0.5)"; ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = "#fff59d"; ctx.lineWidth = 4; ctx.beginPath();
        var bx = 200 + (Math.floor(time) * 311) % 560; ctx.moveTo(bx, 0); ctx.lineTo(bx - 20, 90); ctx.lineTo(bx + 10, 100); ctx.lineTo(bx - 15, 200); ctx.stroke();
      }
    } else if (w === "snow") {
      for (i = 0; i < 70; i++) {
        x = (i * 131 + Math.sin(time + i) * 20 + time * 10) % W; y = (i * 71 + time * 50) % (G + 6);
        disc(ctx, x, y, 2 + (i % 3), "#ffffff", true);
      }
      ctx.fillStyle = "rgba(255,255,255,0.75)"; ctx.fillRect(0, G - 14, W, 8);
    } else if (w === "wind") {
      ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = 2;
      for (i = 0; i < 8; i++) {
        y = 40 + i * 35; x = (time * 260 + i * 160) % (W + 200) - 100;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 40, y - 10, x + 80, y); ctx.quadraticCurveTo(x + 100, y + 6, x + 110, y - 4); ctx.stroke();
      }
    } else if (w === "fog") {
      for (i = 0; i < 5; i++) {
        y = G - 30 - i * 40; x = (time * 12 + i * 200) % (W + 400) - 200;
        ctx.fillStyle = "rgba(235,238,240,0.45)"; ctx.beginPath(); ctx.ellipse(x, y, 260, 26, 0, 0, Math.PI * 2); ctx.fill();
      }
    } else if (w === "rainbow") {
      var cols = ["#e53935", "#fb8c00", "#fdd835", "#43a047", "#1e88e5", "#5e35b1", "#8e24aa"];
      ctx.lineWidth = 9; ctx.globalAlpha = 0.7;
      for (i = 0; i < cols.length; i++) { ctx.strokeStyle = cols[i]; ctx.beginPath(); ctx.arc(W / 2, G + 60, 380 - i * 9, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke(); }
      ctx.globalAlpha = 1;
    }
  };

  // A speech bubble. style (D75) gives each way of talking its own shape:
  // ask a question mark badge, tell an exclamation badge, shout and cheer a
  // spiky burst (cheer in yellow), whisper and mumble a dotted edge, cry a
  // pale blue bubble that wobbles, laugh one that bounces, sing a lilac one,
  // growl a jagged edge with dark red words, think and wonder a cloud, chat
  // a small "..." bubble. picture (a sketch from the world) is drawn small
  // inside the cloud.
  var BUBBLE_FILL = { cheer: "#fff6c2", cry: "#e6f2ff", sing: "#f3e9ff", growl: "#fff1ec" };
  var BUBBLE_FONT = "px 'Century Gothic', 'Trebuchet MS', Verdana, 'Segoe UI', Arial, sans-serif";
  function burst(ctx, cx, cy, rx, ry, points, depth, colour) {
    ctx.fillStyle = colour; ctx.beginPath();
    for (var i = 0; i < points * 2; i++) {
      var a = i / (points * 2) * Math.PI * 2, r = i % 2 ? 1 : 1 + depth;
      ctx.lineTo(cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r);
    }
    ctx.closePath(); ctx.fill();
  }
  function jagged(ctx, left, top, w, h, colour) {
    var step = 8, i;
    ctx.fillStyle = colour; ctx.beginPath(); ctx.moveTo(left, top);
    for (i = step; i <= w; i += step) { ctx.lineTo(left + i - step / 2, top - 4); ctx.lineTo(left + i, top); }
    for (i = step; i <= h; i += step) { ctx.lineTo(left + w + 4, top + i - step / 2); ctx.lineTo(left + w, top + i); }
    for (i = w - step; i >= 0; i -= step) { ctx.lineTo(left + i + step / 2, top + h + 4); ctx.lineTo(left + i, top + h); }
    for (i = h - step; i >= 0; i -= step) { ctx.lineTo(left - 4, top + i + step / 2); ctx.lineTo(left, top + i); }
    ctx.closePath(); ctx.fill();
  }
  function cloud(ctx, left, top, w, h, colour) {
    var bumps = Math.max(3, Math.round(w / 22)), r = h * 0.32, i;
    rrect(ctx, left, top, w, h, h / 2, colour, true);
    for (i = 0; i < bumps; i++) {
      var bx = left + (i + 0.5) / bumps * w;
      disc(ctx, bx, top + 3, r, colour, true);
      disc(ctx, bx, top + h - 3, r * 0.8, colour, true);
    }
  }
  function badge(ctx, cx, cy, mark, colour) {
    disc(ctx, cx, cy, 8, colour, true);
    ctx.fillStyle = "#ffffff"; ctx.font = "bold 12" + BUBBLE_FONT; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(mark, cx, cy + 1);
  }

  Renderer.prototype.bubble = function (ctx, x, y, text, age, size, style, picture, world, time) {
    var px = typeof size === "number" ? size : size === "big" ? 22 : size === "small" ? 12 : 16;
    var quiet = style === "whisper" || style === "mumble";
    ctx.font = (size === "small" || quiet ? "italic " : "bold ") + px + BUBBLE_FONT;
    var thought = size === "thought" || style === "think" || style === "wonder";
    var tw = text ? ctx.measureText(text).width : 0;
    var w = tw + 20, h = px + 14;
    var pic = picture && world ? picture : null;
    var picH = 0;
    if (pic) { picH = 46; w = Math.max(w, 64); h = picH + (text ? px + 10 : 12); }
    if (thought && !pic) h += 6;
    var pop = Math.min(1, age / 0.2);
    ctx.save();
    ctx.translate(x, y);
    if (style === "cry") ctx.translate(Math.sin(age * 14) * 1.6, 0);
    if (style === "laugh") ctx.translate(0, -Math.abs(Math.sin(age * 12)) * 3);
    ctx.scale(pop, pop);
    x = Math.max(-x + w / 2 + 4, 0);
    var left = -w / 2 + x, top = -h, fill = BUBBLE_FILL[style] || "#ffffff";
    if (thought) {
      cloud(ctx, left, top, w, h, "#ffffff");
      disc(ctx, 0, 6, 4, "#ffffff", true); disc(ctx, -4, 14, 2.5, "#ffffff", true);
    } else if (style === "shout" || style === "cheer") {
      burst(ctx, x, top + h / 2, w / 2 + 6, h / 2 + 5, Math.max(8, Math.round(w / 12)), 0.22, fill);
      poly(ctx, [{ x: -6 + x, y: -1 }, { x: 6 + x, y: -1 }, { x: 0, y: 8 }], fill, true);
    } else if (style === "growl") {
      jagged(ctx, left, top, w, h, fill);
      poly(ctx, [{ x: -6 + x, y: -1 }, { x: 6 + x, y: -1 }, { x: 0, y: 8 }], fill, true);
    } else {
      rrect(ctx, left, top, w, h, 10, fill, true);
      poly(ctx, [{ x: -6 + x, y: -1 }, { x: 6 + x, y: -1 }, { x: 0, y: 8 }], fill, true);
    }
    if (quiet) {
      ctx.save();
      ctx.strokeStyle = "#9e9e9e"; ctx.lineWidth = 1.5;
      if (ctx.setLineDash) ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.rect(left + 2, top + 2, w - 4, h - 4); ctx.stroke();
      if (ctx.setLineDash) ctx.setLineDash([]);
      ctx.restore();
    }
    if (style === "ask" || (style === "wonder" && !pic)) badge(ctx, left + w - 2, top + 2, "?", "#5c6bc0");
    if (style === "tell") badge(ctx, left + w - 2, top + 2, "!", "#ef8a3c");
    if (style === "cry") disc(ctx, left + 6, top + h + 4, 2.5, "#64b5f6", true);
    if (pic) {
      // the thing thought of, drawn small and whole inside the cloud
      ctx.save();
      var ph = world.height(pic) || 40, phw = world.halfWidth(pic) || 20;
      var k = Math.min(1, (picH - 8) / ph, (w - 20) / (phw * 2));
      ctx.translate(x, top + 6 + picH - 4);
      ctx.scale(k, k);
      this.figure(ctx, world, pic, time || 0);
      ctx.restore();
      if (style === "wonder") badge(ctx, left + w - 2, top + 2, "?", "#5c6bc0");
    }
    if (text) {
      ctx.font = (size === "small" || quiet ? "italic " : "bold ") + px + BUBBLE_FONT;
      ctx.fillStyle = style === "growl" ? "#8e2a1f" : quiet ? "#666" : "#333"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(text, x, pic ? -(px + 10) / 2 : -h / 2);
    }
    ctx.restore();
  };

  // A thing drawn on its own at the origin, standing on y = 0, the way the
  // stage draws it but with no shadow, glow or marks (D75 thought clouds).
  Renderer.prototype.figure = function (ctx, world, e, time) {
    var DC = SM.drawCharacter || {};
    if (e.family === "biped") { this.biped(ctx, e, SM.rigs.bipedJoints(e, time), time); return; }
    if (e.family === "quadruped") {
      var Q = SM.rigs.quadJoints(e, time);
      if (DC.quadruped && e.kind !== "dog" && e.kind !== "cat") DC.quadruped(ctx, e, Q, time);
      else this.quadruped(ctx, e, Q, time);
      return;
    }
    if (RIGGED[e.family] && DC[e.family]) {
      var jointsFn = SM.rigs[e.family + "Joints"];
      DC[e.family](ctx, e, jointsFn ? jointsFn(e, time) : null, time);
      return;
    }
    var k = e.family === "sky" ? 1 : e.scale;
    if (e.family === "sky") ctx.translate(0, -world.height(e) / 2);
    this.prop(ctx, e, time, k);
  };

  // Marks on the ground: ruts worn by running back and forth, and piles of
  // letters that fell out of a word said again and again (D53 group 15).
  Renderer.prototype.ground = function (ctx, world) {
    (world.ruts || []).forEach(function (rut) {
      ctx.globalAlpha = Math.min(0.5, 0.07 * rut.depth);
      ctx.fillStyle = "#8d6e4c";
      ctx.fillRect(rut.x0, G - 3, rut.x1 - rut.x0, 7);
    });
    ctx.globalAlpha = 1;
    var piles = world.piles || {};
    Object.keys(piles).forEach(function (id) {
      var pile = piles[id];
      ctx.save();
      ctx.fillStyle = "#333"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
      ctx.font = "bold 14px 'Century Gothic', 'Trebuchet MS', Verdana, 'Segoe UI', Arial, sans-serif";
      pile.letters.forEach(function (ch, idx) {
        var row = Math.floor(idx / 4), col = idx % 4;
        ctx.save();
        ctx.translate(pile.x + (col - 1.5) * 13 + (row % 2) * 5, G - 2 - row * 12);
        ctx.rotate(((idx * 37) % 20 - 10) * Math.PI / 180);
        ctx.fillText(ch, 0, 0);
        ctx.restore();
      });
      ctx.restore();
    });
  };

  // a striped parachute canopy above a figure of height h (the tenth jump)
  Renderer.prototype.parachute = function (ctx, h) {
    var r = Math.max(34, h * 0.55), top = -h * 0.75;
    ctx.strokeStyle = "#555"; ctx.lineWidth = 1.2; ctx.beginPath();
    for (var i = -2; i <= 2; i++) { ctx.moveTo(i * r * 0.45, top); ctx.lineTo(0, 0); }
    ctx.stroke();
    for (var s = 0; s < 6; s++) {
      ctx.fillStyle = s % 2 ? "#ffffff" : "#e5484d";
      ctx.beginPath(); ctx.moveTo(0, top);
      ctx.arc(0, top, r, Math.PI + s * Math.PI / 6, Math.PI + (s + 1) * Math.PI / 6); ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = "#555"; ctx.beginPath(); ctx.arc(0, top, r, Math.PI, 0); ctx.stroke();
  };

  // a little satellite dish on top of something that went into orbit and came back
  Renderer.prototype.dish = function (ctx, k) {
    k = Math.max(0.6, k);
    ctx.strokeStyle = "#777"; ctx.lineWidth = 2 * k; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -10 * k); ctx.stroke();
    ctx.save(); ctx.translate(0, -12 * k); ctx.rotate(-0.5);
    ellipse(ctx, 0, 0, 9 * k, 4 * k, "#d8d8d8"); ctx.strokeStyle = "#777"; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(0, 0, 9 * k, 4 * k, 0, 0, Math.PI * 2); ctx.stroke();
    disc(ctx, 0, -5 * k, 1.8 * k, "#e5484d", true);
    ctx.restore();
  };

  Renderer.prototype.draw = function (world) {
    var ctx = this.ctx;
    var time = world.time;
    var self = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    this.background(ctx, world);
    var skyNow = SM.skyMix(world);
    if (skyNow.dim > 0.001) { ctx.fillStyle = "rgba(20,30,80," + skyNow.dim.toFixed(3) + ")"; ctx.fillRect(0, 0, W, H); }
    if (skyNow.stars > 0.01) this.stars(ctx, time, skyNow.stars);

    var alive = world.entities.filter(function (e) { return e.alive && !e.hidden; });
    // When something would pass the top of the window (a giant, a grown
    // tree, a house held overhead), the whole scene shrinks about the
    // ground line until it fits, and eases back when it no longer needs to.
    var top = G;
    alive.forEach(function (e) {
      if (e.family === "sky" || e.offTop || e.chute) return;   // off the top on purpose: no zooming after it
      var yTop = self.baseY(world, e) + (e.y || 0) - world.height(e);
      if (yTop < top) top = yTop;
    });
    var margin = world.bubbles.length ? 60 : 24;
    var target = top < margin ? (G - margin) / (G - top) : 1;
    target = Math.max(0.25, Math.min(1, target));
    if (this.zoom === undefined) this.zoom = target;
    var dt = this.lastTime !== undefined ? Math.max(0, Math.min(0.1, time - this.lastTime)) : 0;
    this.lastTime = time;
    this.zoom += (target - this.zoom) * Math.min(1, dt * 5);
    if (Math.abs(target - this.zoom) < 0.002) this.zoom = target;
    ctx.save();
    ctx.translate(W / 2, G); ctx.scale(this.zoom, this.zoom); ctx.translate(-W / 2, -G);
    if (world.shakeUntil > time) ctx.translate(0, Math.sin(time * 60) * 5 * Math.min(1, world.shakeUntil - time));
    this.worldTransform = [this.zoom, 0, 0, this.zoom, W / 2 - this.zoom * W / 2, G - this.zoom * G];
    this.ground(ctx, world);
    var order = { sky: 0, scenery: 1, prop: 2, vehicle: 2, quadruped: 3, biped: 3, bird: 3, swimmer: 3, crawler: 3, octopus: 3, spider: 3 };
    function rank(e) {
      if (e.heldBy) return e.overhead ? 5 : 4;
      if (e.behind || e.inside) return 0.5;
      if (e.onTop && !e.heldBy) return 3.5;
      return order[e.family] !== undefined ? order[e.family] : 2;
    }
    var sorted = alive.slice().sort(function (a, b) {
      var oa = rank(a), ob = rank(b);
      if (oa !== ob) return oa - ob;
      return a.lastTouched - b.lastTouched;
    });
    sorted.forEach(function (e) { self.entity(ctx, world, e, time); });

    // particles
    world.particles.forEach(function (p) {
      var k = 1 - p.age / p.life;
      ctx.globalAlpha = Math.max(0, k);
      if (PARTICLE_COLOURS[p.kind]) {
        var pc = PARTICLE_COLOURS[p.kind];
        var colour = pc === "rainbow" ? "hsl(" + Math.floor((p.hue || 0) * 360) + ",85%,55%)" : pc;
        if (p.kind === "note") {
          ctx.fillStyle = colour; ctx.font = "bold 16px 'Century Gothic', 'Trebuchet MS', Verdana, 'Segoe UI', Arial, sans-serif"; ctx.fillText(p.hue > 0.5 ? "\u266A" : "\u266B", p.x, p.y);
        } else if (p.kind === "confetti") {
          ctx.fillStyle = colour; ctx.fillRect(p.x - 3, p.y - 2, 6, 4);
        } else if (p.kind === "pixel") {
          ctx.fillStyle = "hsl(" + Math.floor((p.hue || 0.5) * 120 + 80) + ",80%,60%)"; ctx.fillRect(Math.round(p.x / 4) * 4 - 3, Math.round(p.y / 4) * 4 - 3, 6, 6);
        } else if (p.kind === "spark") {
          ctx.fillStyle = colour; ctx.beginPath(); ctx.moveTo(p.x, p.y - 5); ctx.lineTo(p.x + 2, p.y); ctx.lineTo(p.x, p.y + 5); ctx.lineTo(p.x - 2, p.y); ctx.fill();
        } else disc(ctx, p.x, p.y, p.kind === "steam" ? 5 + (1 - k) * 8 : 3, colour, true);
      } else if (p.kind === "heart") {
        ctx.fillStyle = "#ef6fa0";
        var s = 6 + (1 - k) * 4;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y + s);
        ctx.bezierCurveTo(p.x - s * 1.6, p.y - s * 0.4, p.x - s * 0.6, p.y - s * 1.3, p.x, p.y - s * 0.4);
        ctx.bezierCurveTo(p.x + s * 0.6, p.y - s * 1.3, p.x + s * 1.6, p.y - s * 0.4, p.x, p.y + s);
        ctx.fill();
      } else if (p.kind === "fly") {
        ctx.globalAlpha = Math.min(1, k * 4);
        disc(ctx, p.x, p.y, 2.2, "#333333", true);
        ctx.strokeStyle = "rgba(120,120,120,0.9)"; ctx.lineWidth = 1; ctx.beginPath();
        ctx.moveTo(p.x - 1, p.y - 1); ctx.lineTo(p.x - 4, p.y - 4); ctx.moveTo(p.x + 1, p.y - 1); ctx.lineTo(p.x + 4, p.y - 4); ctx.stroke();
      } else if (p.kind === "ring") {
        ctx.strokeStyle = "rgba(110,110,110,0.9)"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(p.x, p.y, 4 + (1 - k) * 12, 0, Math.PI * 2); ctx.stroke();
      } else if (p.kind === "letter") {
        ctx.save(); ctx.fillStyle = "#333"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.font = "bold 14px 'Century Gothic', 'Trebuchet MS', Verdana, 'Segoe UI', Arial, sans-serif";
        ctx.translate(p.x, p.y); ctx.rotate(p.age * 3 * ((p.hue || 0) - 0.5)); ctx.fillText(p.ch, 0, 0); ctx.restore();
      } else if (p.kind === "feather") {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(0.5 * Math.sin(p.age * 5));
        ellipse(ctx, 0, 0, 7, 2.5, "#f5f5f5"); ctx.strokeStyle = "#bdbdbd"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-7, 0); ctx.lineTo(7, 0); ctx.stroke();
        ctx.restore();
      } else {
        disc(ctx, p.x, p.y, 6 + (1 - k) * 10, "#e0e0e0", true);
      }
      ctx.globalAlpha = 1;
    });
    // bubbles
    world.bubbles.forEach(function (b) {
      var e = world.get(b.id);
      if (!e) return;
      var y = self.baseY(world, e) - (e.family === "sky" ? world.height(e) * 0.5 : world.height(e)) - 14 + (e.y || 0);
      if (e.hangY) y = self.baseY(world, e) + e.hangY - 10;
      self.bubble(ctx, e.x, y, b.text, time - b.born, b.size, b.style, b.picture, world, time);
    });
    ctx.restore();
    this.weather(ctx, world);
  };

  Renderer.prototype.entity = function (ctx, world, e, time) {
    var baseY = this.baseY(world, e);
    var limbed = !!RIGGED[e.family];
    var DC = SM.drawCharacter || {};
    ctx.save();
    // shadow on the ground
    if (!e.heldBy && !e.eatK && e.family !== "sky") {
      var hw = world.halfWidth(e);
      ellipse(ctx, e.x, baseY + 3, hw * 1.05, 5, "rgba(0,0,0,0.13)");
    }
    ctx.translate(e.x, baseY);
    if (e.sunk) {
      // drilled into the ground: only what is above the ground line shows
      ctx.beginPath(); ctx.rect(-W, -H * 2, W * 2, H * 2); ctx.clip();
      ctx.translate(0, e.sunk * world.height(e));
    }
    var pop = Math.min(1, (time - e.appearT) / 0.4);
    var ps = pop < 1 ? Math.max(0.01, easeOutBack(pop)) : 1;
    ctx.scale(ps * e.facing * (e.wide || 1), ps);
    if (e.hangY) {
      // asleep upside down (the vampire with no coffin, D69): the feet grip
      // the branch and the head hangs below it
      var hh = world.height(e);
      ctx.translate(0, e.hangY - hh / 2); ctx.rotate(Math.PI); ctx.translate(0, hh / 2);
    }
    var alpha = 1;
    if (e.blinkUntil > time) alpha = Math.sin(time * 40) > 0 ? 1 : 0.3;
    if (e.inside) alpha = Math.min(alpha, 0.35);
    if (e.fadeFrom !== undefined) alpha = Math.min(alpha, Math.max(0, 1 - (time - e.fadeFrom) / 0.6));
    if (e.state && e.state.invisible) alpha = Math.min(alpha, 0.22);
    if (e.alpha !== undefined && e.alpha < 1) alpha = Math.min(alpha, Math.max(0, e.alpha));
    if (e.state && e.state.glowing) {
      var gr = ctx.createRadialGradient(0, -world.height(e) / 2, 4, 0, -world.height(e) / 2, world.height(e) * 0.8);
      gr.addColorStop(0, "rgba(255,235,120,0.55)"); gr.addColorStop(1, "rgba(255,235,120,0)");
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, -world.height(e) / 2, world.height(e) * 0.8, 0, Math.PI * 2); ctx.fill();
    }
    if (e.state && e.state.hot) {
      // hot from dragon fire: a red glow
      var hg = ctx.createRadialGradient(0, -world.height(e) / 2, 4, 0, -world.height(e) / 2, world.height(e) * 0.8);
      hg.addColorStop(0, "rgba(255,90,40,0.5)"); hg.addColorStop(1, "rgba(255,90,40,0)");
      ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(0, -world.height(e) / 2, world.height(e) * 0.8, 0, Math.PI * 2); ctx.fill();
    }
    if (e.state && e.state.pixel) {
      // sucked into the game: a ring of square pixels around the body (Building pack, D66)
      var ph = world.height(e), pw = world.halfWidth(e), pt = time * 2;
      for (var pi = 0; pi < 10; pi++) {
        var pa = pi / 10 * Math.PI * 2 + pt, px = Math.cos(pa) * (pw + 10), py = -ph / 2 + Math.sin(pa) * (ph / 2 + 10);
        ctx.fillStyle = pi % 2 ? "#5ad2ff" : "#8bd346"; ctx.fillRect(Math.round(px / 3) * 3 - 3, Math.round(py / 3) * 3 - 3, 6, 6);
      }
    }
    if (e.crownedUntil > time) {
      // the cheat code: a gold crown on everyone for a moment (Building pack, D66)
      var ctop = -world.height(e) - 2 + (e.y || 0), cw = Math.min(24, world.halfWidth(e));
      ctx.fillStyle = "#f2c233"; ctx.beginPath(); ctx.moveTo(-cw, ctop); ctx.lineTo(-cw, ctop - 14); ctx.lineTo(-cw / 2, ctop - 6); ctx.lineTo(0, ctop - 16); ctx.lineTo(cw / 2, ctop - 6); ctx.lineTo(cw, ctop - 14); ctx.lineTo(cw, ctop); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#e8323c"; ctx.beginPath(); ctx.arc(0, ctop - 5, 2.5, 0, Math.PI * 2); ctx.fill();
    }
    if (e.sadCloud) {
      // left out, teased or argued with: a small grey cloud with two drops over the head (Friends pack, D67)
      var sct = -world.height(e) - 18 + (e.y || 0), scb = Math.sin(time * 2) * 1.5;
      ctx.fillStyle = "#9aa5b1";
      ctx.beginPath(); ctx.arc(-9, sct + scb, 7, 0, Math.PI * 2); ctx.arc(0, sct - 5 + scb, 9, 0, Math.PI * 2); ctx.arc(10, sct + scb, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(-14, sct + scb, 28, 6);
      ctx.fillStyle = "#5ad2ff";
      var sdk = (time * 1.5) % 1;
      ctx.beginPath(); ctx.arc(-5, sct + 9 + sdk * 10, 1.8, 0, Math.PI * 2); ctx.arc(6, sct + 12 + ((sdk + 0.5) % 1) * 10, 1.8, 0, Math.PI * 2); ctx.fill();
    }
    if (e.starUntil > time) {
      // a gold star for good work, held over the head for a moment (Friends pack, D67)
      var stt = -world.height(e) - 16 + (e.y || 0), str = 10 + Math.sin(time * 6) * 1.5;
      ctx.fillStyle = "#f2c233"; ctx.beginPath();
      for (var sti = 0; sti < 10; sti++) { var sta = -Math.PI / 2 + sti * Math.PI / 5, srr = sti % 2 ? str * 0.45 : str; ctx.lineTo(Math.cos(sta) * srr, stt + Math.sin(sta) * srr); }
      ctx.closePath(); ctx.fill();
    }
    if (e.crackedUntil > time) {
      // a broken promise: a cracked red heart over the head (Friends pack, D67)
      var cht = -world.height(e) - 18 + (e.y || 0);
      ctx.fillStyle = "#e8323c"; ctx.beginPath();
      ctx.arc(-5, cht - 3, 6, 0, Math.PI * 2); ctx.arc(5, cht - 3, 6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-10.5, cht - 1); ctx.lineTo(0, cht + 10); ctx.lineTo(10.5, cht - 1); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, cht - 8); ctx.lineTo(-2, cht - 3); ctx.lineTo(2, cht + 1); ctx.lineTo(-1, cht + 7); ctx.stroke();
    }
    if (e.sway) ctx.translate(e.sway * e.facing, 0);
    if (e.spin && (e.pose === "roll" || e.pose === "spin" || e.tipping)) {
      var cy = -world.height(e) / 2 + (e.y || 0);
      ctx.translate(0, cy); ctx.rotate(e.spin * Math.PI / 180 * e.facing); ctx.translate(0, -cy);
    }
    ctx.globalAlpha = alpha;
    var PP = null;
    if (e.family === "biped") this.biped(ctx, e, SM.rigs.bipedJoints(e, time), time);
    else if (e.family === "quadruped") {
      var Q = SM.rigs.quadJoints(e, time);
      if (DC.quadruped && e.kind !== "dog" && e.kind !== "cat") DC.quadruped(ctx, e, Q, time);
      else this.quadruped(ctx, e, Q, time);
    }
    else if (limbed && DC[e.family]) {
      var jointsFn = SM.rigs[e.family + "Joints"];
      DC[e.family](ctx, e, jointsFn ? jointsFn(e, time) : null, time);
    }
    else {
      // a thing without limbs acts with its whole body
      PP = SM.rigs.propPose(e, time);
      var k = e.family === "sky" ? 1 : e.scale;
      var hwp = SM.rigs.propWidth(e.kind) * k;
      ctx.translate(PP.dx, PP.dy - hwp * PP.lie + (e.y || 0));
      ctx.rotate((PP.rot - 80 * PP.lie) * Math.PI / 180);
      ctx.scale(PP.sx, PP.sy);
      this.prop(ctx, e, time, k);
      var shrink = 1 - (e.eatK || 0);
      if ((e.animate || e.face !== "neutral") && shrink > 0.3 && !(e.def && e.def.water)) {
        var f = SM.rigs.propFace(e.kind);
        ctx.save();
        ctx.translate(f[0] * k * shrink, 0);
        ctx.scale(e.facing, 1);
        faceFront(ctx, 0, f[1] * k * shrink, f[2] * k * shrink, e, PP.eyesClosed);
        ctx.restore();
      }
    }
    if (e.hatColour && e.family !== "biped") {
      // a hat on a creature that has no head slot for one (the kraken in the pirate captain's hat, D69)
      var hty = -world.height(e) + (e.y || 0) + 6, hhw = Math.min(26, world.halfWidth(e) * 0.7);
      rrect(ctx, -hhw, hty - 4, hhw * 2, 6, 2, e.hatColour);
      rrect(ctx, -hhw * 0.6, hty - 20, hhw * 1.2, 17, 3, e.hatColour);
    }
    ctx.globalAlpha = 1;
    if (e.chute || e.dish) {
      var wt2 = this.worldTransform || [1, 0, 0, 1, 0, 0];
      ctx.setTransform(wt2[0], wt2[1], wt2[2], wt2[3], wt2[4], wt2[5]);
      ctx.translate(e.x + (e.sway || 0) * e.facing, baseY + (e.y || 0) - world.height(e));
      if (e.chute) this.parachute(ctx, world.height(e));
      if (e.dish) this.dish(ctx, e.scale);
    }
    // the frog's tongue, out and back in a third of a second (idle habit)
    if (e.tongueUntil > time && e.tongueTo) {
      var wtt = this.worldTransform || [1, 0, 0, 1, 0, 0];
      ctx.setTransform(wtt[0], wtt[1], wtt[2], wtt[3], wtt[4], wtt[5]);
      ctx.translate(e.x, baseY);
      var tk = Math.sin(Math.PI * Math.min(1, Math.max(0, 1 - (e.tongueUntil - time) / 0.35)));
      var mx = e.facing * world.halfWidth(e) * 0.85, my = -world.height(e) * 0.7;
      var tx = mx + (e.tongueTo.x - e.x - mx) * tk, ty = my + (e.tongueTo.y - baseY - my) * tk;
      ctx.strokeStyle = "#ef6fa0"; ctx.lineWidth = Math.max(2, 3 * e.scale); ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(tx, ty); ctx.stroke();
      disc(ctx, tx, ty, Math.max(2, 3 * e.scale), "#ef6fa0", true);
    }
    // sleeping z's
    if (e.pose === "sleep") {
      var wt = this.worldTransform || [1, 0, 0, 1, 0, 0];
      ctx.setTransform(wt[0], wt[1], wt[2], wt[3], wt[4], wt[5]);
      ctx.translate(e.x, baseY);
      var zx = limbed ? 30 * e.scale : SM.rigs.propWidth(e.kind) * e.scale * 0.6;
      var zy = limbed ? 30 * e.scale : Math.min(40, world.height(e) * 0.5);
      ctx.fillStyle = "#5c6bc0"; ctx.font = "bold 14px 'Century Gothic', 'Trebuchet MS', Verdana, 'Segoe UI', Arial, sans-serif";
      for (var i = 0; i < 3; i++) {
        var ph = (time * 0.8 + i * 0.33) % 1;
        ctx.globalAlpha = 1 - ph;
        ctx.fillText("z", e.facing * (zx + i * 8), -zy - ph * 30 - i * 8);
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  };

  SM.Renderer = Renderer;
})();
