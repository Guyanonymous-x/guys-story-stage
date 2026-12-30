// Draws the world on a canvas in the flat paper-cutout look: flat fills,
// a white sticker edge on every piece, soft ground shadows.
(function () {
  var SM = globalThis.SM = globalThis.SM || {};
  var C = SM.colours;
  var S = SM.STAGE;
  var G = S.GROUND, W = S.W, H = S.H;
  // Every piece: a thin dark outline and a light drop shadow of its own,
  // so the layered parts read as stacked paper.
  var EDGE = 1.4;
  var INK = "#2a2622";

  function Renderer(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
  }

  // ---------- cutout helpers ----------

  function shadowOn(ctx) {
    ctx.shadowColor = "rgba(0,0,0,0.22)";
    ctx.shadowBlur = 3;
    ctx.shadowOffsetX = 1.5;
    ctx.shadowOffsetY = 2.5;
  }
  function shadowOff(ctx) {
    ctx.shadowColor = "rgba(0,0,0,0)";
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
  }

  function limb(ctx, a, b, w, colour) {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    shadowOn(ctx);
    ctx.strokeStyle = INK;
    ctx.lineWidth = w + EDGE * 2;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    shadowOff(ctx);
    ctx.strokeStyle = colour;
    ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  function disc(ctx, x, y, r, colour, noEdge) {
    if (!noEdge) {
      shadowOn(ctx);
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x, y, r + EDGE, 0, Math.PI * 2); ctx.fill();
      shadowOff(ctx);
    }
    ctx.fillStyle = colour; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  function poly(ctx, pts, colour, noEdge) {
    function path() {
      ctx.beginPath(); pts.forEach(function (p, i) { if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }); ctx.closePath();
    }
    if (!noEdge) {
      shadowOn(ctx);
      ctx.strokeStyle = INK; ctx.lineWidth = EDGE * 2; ctx.lineJoin = "round";
      path(); ctx.fill(); ctx.stroke();
      shadowOff(ctx);
    }
    ctx.fillStyle = colour;
    path(); ctx.fill();
  }
  function rrect(ctx, x, y, w, h, r, colour, noEdge) {
    function path(px, py, pw, ph, pr) {
      ctx.beginPath();
      ctx.moveTo(px + pr, py); ctx.lineTo(px + pw - pr, py); ctx.quadraticCurveTo(px + pw, py, px + pw, py + pr);
      ctx.lineTo(px + pw, py + ph - pr); ctx.quadraticCurveTo(px + pw, py + ph, px + pw - pr, py + ph);
      ctx.lineTo(px + pr, py + ph); ctx.quadraticCurveTo(px, py + ph, px, py + ph - pr);
      ctx.lineTo(px, py + pr); ctx.quadraticCurveTo(px, py, px + pr, py); ctx.closePath();
    }
    if (!noEdge) {
      shadowOn(ctx);
      ctx.fillStyle = INK; path(x - EDGE, y - EDGE, w + EDGE * 2, h + EDGE * 2, r + EDGE); ctx.fill();
      shadowOff(ctx);
    }
    ctx.fillStyle = colour; path(x, y, w, h, r); ctx.fill();
  }
  function ellipse(ctx, x, y, rx, ry, colour) {
    ctx.fillStyle = colour; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  }
  function easeOutBack(k) { var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); }

  // ---------- background ----------

  Renderer.prototype.background = function (ctx, world) {
    var sky = ctx.createLinearGradient(0, 0, 0, G);
    sky.addColorStop(0, "#dceefa"); sky.addColorStop(1, "#f6fbf6");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    // soft far hills
    ellipse(ctx, 180, G + 10, 300, 60, "#dcedc8");
    ellipse(ctx, 700, G + 14, 380, 70, "#d4e8bd");
    // grass
    ctx.fillStyle = "#9ccc65"; ctx.fillRect(0, G - 14, W, 30);
    ctx.fillStyle = "#aed581"; ctx.fillRect(0, G - 14, W, 6);
    // the stage front
    ctx.fillStyle = "#b98b5e"; ctx.fillRect(0, G + 16, W, H - G - 16);
    ctx.fillStyle = "#a3754a";
    for (var x = 0; x < W; x += 48) ctx.fillRect(x, G + 16, 2, H - G - 16);
    ctx.fillRect(0, G + 16, W, 3);
  };

  // ---------- characters ----------

  function faceOn(ctx, cx, cy, r, e, J, time) {
    var closed = (J && J.P && J.P.eyesClosed) || e.face === "sleepy";
    var ex1 = cx + r * 0.28, ex2 = cx + r * 0.68, ey = cy - r * 0.12;
    ctx.fillStyle = "#2b2b2b"; ctx.strokeStyle = "#2b2b2b"; ctx.lineWidth = 2; ctx.lineCap = "round";
    if (closed) {
      ctx.beginPath(); ctx.moveTo(ex1 - r * 0.12, ey); ctx.lineTo(ex1 + r * 0.12, ey); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ex2 - r * 0.12, ey); ctx.lineTo(ex2 + r * 0.12, ey); ctx.stroke();
    } else {
      var er = e.face === "surprised" ? r * 0.17 : r * 0.12;
      disc(ctx, ex1, ey, er, "#2b2b2b", true); disc(ctx, ex2, ey, er, "#2b2b2b", true);
      disc(ctx, ex1 + er * 0.35, ey - er * 0.35, er * 0.35, "#ffffff", true);
      disc(ctx, ex2 + er * 0.35, ey - er * 0.35, er * 0.35, "#ffffff", true);
      if (e.face === "angry") {
        ctx.beginPath(); ctx.moveTo(ex1 - r * 0.15, ey - r * 0.32); ctx.lineTo(ex1 + r * 0.15, ey - r * 0.22); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ex2 - r * 0.15, ey - r * 0.22); ctx.lineTo(ex2 + r * 0.15, ey - r * 0.32); ctx.stroke();
      }
    }
    var mx = cx + r * 0.5, my = cy + r * 0.38;
    ctx.beginPath();
    switch (e.face) {
      case "happy": ctx.arc(mx, my - r * 0.05, r * 0.28, 0.15 * Math.PI, 0.85 * Math.PI); break;
      case "sad": ctx.arc(mx, my + r * 0.25, r * 0.25, 1.15 * Math.PI, 1.85 * Math.PI); break;
      case "surprised": ctx.arc(mx, my, r * 0.14, 0, Math.PI * 2); break;
      case "angry": ctx.moveTo(mx - r * 0.22, my); ctx.lineTo(mx + r * 0.22, my); break;
      case "scared": ctx.arc(mx, my + r * 0.1, r * 0.16, 0, Math.PI * 2); break;
      case "silly": ctx.arc(mx, my - r * 0.05, r * 0.3, 0.1 * Math.PI, 0.9 * Math.PI); break;
      default: ctx.arc(mx, my - r * 0.02, r * 0.22, 0.25 * Math.PI, 0.75 * Math.PI);
    }
    ctx.stroke();
    if (e.face === "silly") { ctx.fillStyle = "#e57373"; ctx.beginPath(); ctx.ellipse(mx + r * 0.1, my + r * 0.18, r * 0.1, r * 0.16, 0, 0, Math.PI * 2); ctx.fill(); }
  }

  Renderer.prototype.biped = function (ctx, e, J, time) {
    var col = e.colours, present = e.present;
    var u = J.u;
    var skin = col.skin || "#e8b996";
    var shirt = present.shirt && col.shirt ? col.shirt : null;
    var pants = present.pants && col.pants ? col.pants : null;
    var dress = present.dress && col.dress ? col.dress : null;
    var shoes = present.shoes && col.shoes ? col.shoes : null;
    var hair = col.hair || "#6b4a2b";
    var monster = !!e.def.monster;
    var upperArmCol = shirt || dress || skin;
    var thighCol = pants || (dress ? skin : skin);
    var shinCol = pants || skin;
    var dk = C.darker;
    var armW = 11 * u, legW = 13 * u;

    // back arm
    limb(ctx, J.shoulder, J.elbowB, armW, dk(upperArmCol));
    limb(ctx, J.elbowB, J.handB, armW, dk(skin));
    // back leg
    limb(ctx, J.hipB, J.kneeB, legW, dk(thighCol));
    limb(ctx, J.kneeB, J.ankleB, legW, dk(shinCol));
    if (shoes) disc(ctx, J.ankleB.x + 2 * u, J.ankleB.y + 2 * u, 6 * u, dk(shoes));
    // torso
    limb(ctx, J.pelvis, J.shoulder, (monster ? 36 : 27) * u, shirt || dress || skin);
    if (dress) {
      var sx = J.shoulder, px = J.pelvis;
      poly(ctx, [
        { x: sx.x - 9 * u, y: sx.y + 10 * u }, { x: sx.x + 9 * u, y: sx.y + 10 * u },
        { x: px.x + 19 * u, y: px.y + 16 * u }, { x: px.x - 19 * u, y: px.y + 16 * u }
      ], dress);
    }
    // front leg
    limb(ctx, J.hipF, J.kneeF, legW, thighCol);
    limb(ctx, J.kneeF, J.ankleF, legW, shinCol);
    if (shoes) disc(ctx, J.ankleF.x + 2 * u, J.ankleF.y + 2 * u, 6 * u, shoes);
    // head
    var hc = J.headC, r = J.headR * (monster ? 1.15 : 1);
    if (!monster && e.def.gender === "f") {
      disc(ctx, hc.x - r * 0.85, hc.y + r * 0.45, r * 0.34, hair);
      disc(ctx, hc.x - r * 0.95, hc.y + r * 1.0, r * 0.3, hair);
    }
    disc(ctx, hc.x, hc.y, r, skin);
    // hair cap
    if (!monster) {
      shadowOn(ctx);
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(hc.x, hc.y, r + 1.5 + EDGE, Math.PI * 1.0, Math.PI * 2.0);
      ctx.lineTo(hc.x + r + 1.5, hc.y + r * (e.def.gender === "f" ? 0.1 : -0.2)); ctx.lineTo(hc.x - r - 1.5, hc.y + r * (e.def.gender === "f" ? 0.1 : -0.2)); ctx.fill();
      shadowOff(ctx);
    }
    ctx.fillStyle = hair; ctx.beginPath();
    if (monster) {
      // horns instead of hair
      poly(ctx, [{ x: hc.x - r * 0.5, y: hc.y - r * 0.7 }, { x: hc.x - r * 0.75, y: hc.y - r * 1.7 }, { x: hc.x - r * 0.15, y: hc.y - r * 0.9 }], "#f2e3c6");
      poly(ctx, [{ x: hc.x + r * 0.5, y: hc.y - r * 0.7 }, { x: hc.x + r * 0.75, y: hc.y - r * 1.7 }, { x: hc.x + r * 0.15, y: hc.y - r * 0.9 }], "#f2e3c6");
    } else if (e.def.gender === "f") {
      ctx.arc(hc.x, hc.y, r + 1.5, Math.PI * 1.0, Math.PI * 2.0); ctx.lineTo(hc.x + r + 1.5, hc.y + r * 0.1); ctx.lineTo(hc.x - r - 1.5, hc.y + r * 0.1); ctx.fill();
    } else {
      ctx.arc(hc.x, hc.y, r + 1.5, Math.PI * 1.05, Math.PI * 1.95); ctx.lineTo(hc.x + r * 0.95, hc.y - r * 0.25); ctx.lineTo(hc.x - r * 0.95, hc.y - r * 0.2); ctx.fill();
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
    }
    // front arm
    limb(ctx, J.shoulder, J.elbowF, armW, upperArmCol);
    limb(ctx, J.elbowF, J.handF, armW, skin);
    if (e.pose === "stop") {
      // an open palm, fingers up
      disc(ctx, J.handF.x, J.handF.y, 8 * u, skin);
      for (var fi = -1; fi <= 1; fi++) limb(ctx, { x: J.handF.x + fi * 3.5 * u, y: J.handF.y - 4 * u }, { x: J.handF.x + fi * 4.5 * u, y: J.handF.y - 12 * u }, 4 * u, skin);
    } else {
      disc(ctx, J.handF.x, J.handF.y, 5 * u, skin, true);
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
    var p1 = { x: Q.bodyC.x - Math.cos(a) * half, y: Q.bodyC.y + Math.sin(a) * half };
    var p2 = { x: Q.bodyC.x + Math.cos(a) * half, y: Q.bodyC.y - Math.sin(a) * half };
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
    if (closed) { ctx.strokeStyle = "#2b2b2b"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(hc.x + r * 0.2, hc.y - r * 0.2); ctx.lineTo(hc.x + r * 0.5, hc.y - r * 0.2); ctx.stroke(); }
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

  Renderer.prototype.prop = function (ctx, e, time) {
    var k = e.scale * (1 - (e.eatK || 0));
    var col = e.colours;
    var body = col.body || "#999";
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
    if (e.onTop) { var t = world.get(e.onTop); if (t) return this.baseY(world, t) - world.height(t) + (t.y || 0); }
    if (e.family === "sky") return e.skyY || 70;
    return G;
  };

  // A front-on face for things without a head of their own.
  function faceFront(ctx, cx, cy, r, e, closed) {
    var ex1 = cx - r * 0.38, ex2 = cx + r * 0.38, ey = cy - r * 0.15;
    ctx.fillStyle = "#2b2b2b"; ctx.strokeStyle = "#2b2b2b"; ctx.lineWidth = Math.max(1.5, r * 0.12); ctx.lineCap = "round";
    if (closed) {
      ctx.beginPath(); ctx.moveTo(ex1 - r * 0.16, ey); ctx.lineTo(ex1 + r * 0.16, ey); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ex2 - r * 0.16, ey); ctx.lineTo(ex2 + r * 0.16, ey); ctx.stroke();
    } else {
      var er = e.face === "surprised" ? r * 0.2 : r * 0.14;
      disc(ctx, ex1, ey, er + r * 0.08, "#ffffff", true); disc(ctx, ex2, ey, er + r * 0.08, "#ffffff", true);
      disc(ctx, ex1, ey, er, "#2b2b2b", true); disc(ctx, ex2, ey, er, "#2b2b2b", true);
      disc(ctx, ex1 + er * 0.3, ey - er * 0.3, er * 0.3, "#ffffff", true);
      disc(ctx, ex2 + er * 0.3, ey - er * 0.3, er * 0.3, "#ffffff", true);
      if (e.face === "angry") {
        ctx.beginPath(); ctx.moveTo(ex1 - r * 0.2, ey - r * 0.4); ctx.lineTo(ex1 + r * 0.15, ey - r * 0.25); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ex2 + r * 0.2, ey - r * 0.4); ctx.lineTo(ex2 - r * 0.15, ey - r * 0.25); ctx.stroke();
      }
    }
    var my = cy + r * 0.38;
    ctx.beginPath();
    switch (e.face) {
      case "happy": ctx.arc(cx, my - r * 0.1, r * 0.34, 0.15 * Math.PI, 0.85 * Math.PI); break;
      case "sad": ctx.arc(cx, my + r * 0.3, r * 0.3, 1.15 * Math.PI, 1.85 * Math.PI); break;
      case "surprised": ctx.arc(cx, my, r * 0.16, 0, Math.PI * 2); break;
      case "angry": ctx.moveTo(cx - r * 0.28, my); ctx.lineTo(cx + r * 0.28, my); break;
      case "scared": ctx.arc(cx, my + r * 0.05, r * 0.18, 0, Math.PI * 2); break;
      case "silly": ctx.arc(cx, my - r * 0.1, r * 0.36, 0.1 * Math.PI, 0.9 * Math.PI); break;
      default: ctx.arc(cx, my - r * 0.05, r * 0.26, 0.25 * Math.PI, 0.75 * Math.PI);
    }
    ctx.stroke();
    if (e.face === "silly") { ctx.fillStyle = "#e57373"; ctx.beginPath(); ctx.ellipse(cx + r * 0.12, my + r * 0.2, r * 0.12, r * 0.18, 0, 0, Math.PI * 2); ctx.fill(); }
  }

  Renderer.prototype.bubble = function (ctx, x, y, text, age) {
    ctx.font = "bold 16px 'Segoe UI', Arial, sans-serif";
    var w = ctx.measureText(text).width + 20, h = 30;
    var pop = Math.min(1, age / 0.2);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(pop, pop);
    x = Math.max(-x + w / 2 + 4, 0);
    rrect(ctx, -w / 2 + x, -h, w, h, 10, "#ffffff", true);
    poly(ctx, [{ x: -6 + x, y: -1 }, { x: 6 + x, y: -1 }, { x: 0, y: 8 }], "#ffffff", true);
    ctx.fillStyle = "#333"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(text, x, -h / 2);
    ctx.restore();
  };

  Renderer.prototype.draw = function (world) {
    var ctx = this.ctx;
    var time = world.time;
    var self = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    this.background(ctx, world);

    var alive = world.entities.filter(function (e) { return e.alive; });
    var order = { sky: 0, scenery: 1, prop: 2, quadruped: 3, biped: 3 };
    var sorted = alive.slice().sort(function (a, b) {
      var oa = a.heldBy ? (a.overhead ? 5 : 4) : order[a.family], ob = b.heldBy ? (b.overhead ? 5 : 4) : order[b.family];
      if (oa !== ob) return oa - ob;
      return a.lastTouched - b.lastTouched;
    });
    sorted.forEach(function (e) { self.entity(ctx, world, e, time); });

    // particles
    world.particles.forEach(function (p) {
      var k = 1 - p.age / p.life;
      ctx.globalAlpha = Math.max(0, k);
      if (p.kind === "heart") {
        ctx.fillStyle = "#ef6fa0";
        var s = 6 + (1 - k) * 4;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y + s);
        ctx.bezierCurveTo(p.x - s * 1.6, p.y - s * 0.4, p.x - s * 0.6, p.y - s * 1.3, p.x, p.y - s * 0.4);
        ctx.bezierCurveTo(p.x + s * 0.6, p.y - s * 1.3, p.x + s * 1.6, p.y - s * 0.4, p.x, p.y + s);
        ctx.fill();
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
      self.bubble(ctx, e.x, y, b.text, time - b.born);
    });
  };

  Renderer.prototype.entity = function (ctx, world, e, time) {
    var baseY = this.baseY(world, e);
    var limbed = e.family === "biped" || e.family === "quadruped";
    ctx.save();
    // shadow on the ground
    if (!e.heldBy && !e.eatK && e.family !== "sky") {
      var hw = world.halfWidth(e);
      ellipse(ctx, e.x, baseY + 3, hw * 1.05, 5, "rgba(0,0,0,0.13)");
    }
    ctx.translate(e.x, baseY);
    var pop = Math.min(1, (time - e.appearT) / 0.4);
    var ps = pop < 1 ? Math.max(0.01, easeOutBack(pop)) : 1;
    ctx.scale(ps * e.facing, ps);
    var alpha = 1;
    if (e.blinkUntil > time) alpha = Math.sin(time * 40) > 0 ? 1 : 0.3;
    if (e.inside) alpha = Math.min(alpha, 0.35);
    ctx.globalAlpha = alpha;
    var PP = null;
    if (e.family === "biped") this.biped(ctx, e, SM.rigs.bipedJoints(e, time), time);
    else if (e.family === "quadruped") this.quadruped(ctx, e, SM.rigs.quadJoints(e, time), time);
    else {
      // a thing without limbs acts with its whole body
      PP = SM.rigs.propPose(e, time);
      var k = e.family === "sky" ? 1 : e.scale;
      var hwp = (SM.rigs.PROP_WIDTH[e.kind] || 20) * k;
      ctx.translate(PP.dx, PP.dy - hwp * PP.lie + (e.y || 0));
      ctx.rotate((PP.rot - 80 * PP.lie) * Math.PI / 180);
      ctx.scale(PP.sx, PP.sy);
      this.prop(ctx, e, time);
      var shrink = 1 - (e.eatK || 0);
      if ((e.animate || e.face !== "neutral") && shrink > 0.3) {
        var f = SM.rigs.PROP_FACE[e.kind] || [0, -14, 10];
        ctx.save();
        ctx.scale(e.facing, 1);
        faceFront(ctx, f[0] * k * shrink, f[1] * k * shrink, f[2] * k * shrink, e, PP.eyesClosed);
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
    // sleeping z's
    if (e.pose === "sleep") {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.translate(e.x, baseY);
      var zx = limbed ? 30 * e.scale : (SM.rigs.PROP_WIDTH[e.kind] || 20) * e.scale * 0.6;
      var zy = limbed ? 30 * e.scale : Math.min(40, world.height(e) * 0.5);
      ctx.fillStyle = "#5c6bc0"; ctx.font = "bold 14px 'Segoe UI', Arial, sans-serif";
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
