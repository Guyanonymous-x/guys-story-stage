// The cutout drawing helpers shared by every drawing file. Every piece
// gets a thin dark outline and its own light drop shadow, so the layered
// parts read as stacked paper.
(function () {
  var SM = globalThis.SM = globalThis.SM || {};
  var EDGE = 1.4;
  var INK = "#2a2622";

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

  // a rounded bar from a to b: limbs, trunks, stems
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
      ctx.fillStyle = INK;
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
  // a filled ellipse with an outline and shadow (noEdge for soft shadows on the ground)
  function ellipse(ctx, x, y, rx, ry, colour, withEdge) {
    if (withEdge) {
      shadowOn(ctx);
      ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(x, y, rx + EDGE, ry + EDGE, 0, 0, Math.PI * 2); ctx.fill();
      shadowOff(ctx);
    }
    ctx.fillStyle = colour; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  }

  // The eyes and mouth for a face. Shared by every family.
  var MOUTHS = {
    happy: function (ctx, cx, my, r) { ctx.arc(cx, my - r * 0.1, r * 0.34, 0.15 * Math.PI, 0.85 * Math.PI); },
    excited: function (ctx, cx, my, r) { ctx.arc(cx, my - r * 0.1, r * 0.38, 0.1 * Math.PI, 0.9 * Math.PI); },
    proud: function (ctx, cx, my, r) { ctx.arc(cx, my - r * 0.05, r * 0.3, 0.2 * Math.PI, 0.8 * Math.PI); },
    brave: function (ctx, cx, my, r) { ctx.moveTo(cx - r * 0.25, my); ctx.lineTo(cx + r * 0.25, my - r * 0.05); },
    sad: function (ctx, cx, my, r) { ctx.arc(cx, my + r * 0.3, r * 0.3, 1.15 * Math.PI, 1.85 * Math.PI); },
    grumpy: function (ctx, cx, my, r) { ctx.arc(cx, my + r * 0.25, r * 0.25, 1.2 * Math.PI, 1.8 * Math.PI); },
    shy: function (ctx, cx, my, r) { ctx.arc(cx + r * 0.1, my - r * 0.02, r * 0.16, 0.2 * Math.PI, 0.8 * Math.PI); },
    surprised: function (ctx, cx, my, r) { ctx.arc(cx, my, r * 0.16, 0, Math.PI * 2); },
    scared: function (ctx, cx, my, r) { ctx.arc(cx, my + r * 0.05, r * 0.18, 0, Math.PI * 2); },
    angry: function (ctx, cx, my, r) { ctx.moveTo(cx - r * 0.28, my); ctx.lineTo(cx + r * 0.28, my); },
    silly: function (ctx, cx, my, r) { ctx.arc(cx, my - r * 0.1, r * 0.36, 0.1 * Math.PI, 0.9 * Math.PI); },
    sleepy: function (ctx, cx, my, r) { ctx.arc(cx, my, r * 0.12, 0, Math.PI * 2); },
    neutral: function (ctx, cx, my, r) { ctx.arc(cx, my - r * 0.05, r * 0.26, 0.25 * Math.PI, 0.75 * Math.PI); },
    // a kept secret: lips zipped shut, a flat line with little teeth marks (Friends pack, D67)
    zipped: function (ctx, cx, my, r) {
      ctx.moveTo(cx - r * 0.3, my); ctx.lineTo(cx + r * 0.3, my);
      for (var zi = -2; zi <= 2; zi++) { ctx.moveTo(cx + zi * r * 0.12, my - r * 0.06); ctx.lineTo(cx + zi * r * 0.12, my + r * 0.06); }
    }
  };

  // A front-on face (things without a head of their own, and animals seen
  // from the side still use it on their face patch).
  function faceFront(ctx, cx, cy, r, e, closed) {
    var face = e.face || "neutral";
    var ex1 = cx - r * 0.38, ex2 = cx + r * 0.38, ey = cy - r * 0.15;
    ctx.fillStyle = "#2b2b2b"; ctx.strokeStyle = "#2b2b2b"; ctx.lineWidth = Math.max(1.5, r * 0.12); ctx.lineCap = "round";
    if (closed || face === "sleepy") {
      ctx.beginPath(); ctx.moveTo(ex1 - r * 0.16, ey); ctx.lineTo(ex1 + r * 0.16, ey); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ex2 - r * 0.16, ey); ctx.lineTo(ex2 + r * 0.16, ey); ctx.stroke();
    } else {
      var er = (face === "surprised" || face === "scared" || face === "excited") ? r * 0.2 : r * 0.14;
      disc(ctx, ex1, ey, er + r * 0.08, "#ffffff", true); disc(ctx, ex2, ey, er + r * 0.08, "#ffffff", true);
      disc(ctx, ex1, ey, er, "#2b2b2b", true); disc(ctx, ex2, ey, er, "#2b2b2b", true);
      disc(ctx, ex1 + er * 0.3, ey - er * 0.3, er * 0.3, "#ffffff", true);
      disc(ctx, ex2 + er * 0.3, ey - er * 0.3, er * 0.3, "#ffffff", true);
      if (face === "angry" || face === "grumpy" || face === "brave") {
        ctx.beginPath(); ctx.moveTo(ex1 - r * 0.2, ey - r * 0.4); ctx.lineTo(ex1 + r * 0.15, ey - r * 0.25); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ex2 + r * 0.2, ey - r * 0.4); ctx.lineTo(ex2 - r * 0.15, ey - r * 0.25); ctx.stroke();
      }
      if (face === "sad" || face === "scared") {
        ctx.beginPath(); ctx.moveTo(ex1 - r * 0.2, ey - r * 0.28); ctx.lineTo(ex1 + r * 0.15, ey - r * 0.4); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ex2 + r * 0.2, ey - r * 0.28); ctx.lineTo(ex2 - r * 0.15, ey - r * 0.4); ctx.stroke();
      }
    }
    var my = cy + r * 0.38;
    ctx.beginPath();
    (MOUTHS[face] || MOUTHS.neutral)(ctx, cx, my, r);
    ctx.stroke();
    if (face === "silly") { ctx.fillStyle = "#e57373"; ctx.beginPath(); ctx.ellipse(cx + r * 0.12, my + r * 0.2, r * 0.12, r * 0.18, 0, 0, Math.PI * 2); ctx.fill(); }
    if (face === "shy" || face === "excited") {
      ctx.fillStyle = "rgba(235,120,120,0.35)";
      ctx.beginPath(); ctx.ellipse(cx - r * 0.5, cy + r * 0.2, r * 0.18, r * 0.1, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + r * 0.5, cy + r * 0.2, r * 0.18, r * 0.1, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  // A face seen from the side, on a round head facing +x (people).
  function faceOn(ctx, cx, cy, r, e, J, time) {
    var face = e.face || "neutral";
    var closed = (J && J.P && J.P.eyesClosed) || face === "sleepy";
    var ex1 = cx + r * 0.28, ex2 = cx + r * 0.68, ey = cy - r * 0.12;
    ctx.fillStyle = "#2b2b2b"; ctx.strokeStyle = "#2b2b2b"; ctx.lineWidth = 2; ctx.lineCap = "round";
    if (closed) {
      ctx.beginPath(); ctx.moveTo(ex1 - r * 0.12, ey); ctx.lineTo(ex1 + r * 0.12, ey); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ex2 - r * 0.12, ey); ctx.lineTo(ex2 + r * 0.12, ey); ctx.stroke();
    } else {
      var er = (face === "surprised" || face === "scared" || face === "excited") ? r * 0.17 : r * 0.12;
      disc(ctx, ex1, ey, er, "#2b2b2b", true); disc(ctx, ex2, ey, er, "#2b2b2b", true);
      disc(ctx, ex1 + er * 0.35, ey - er * 0.35, er * 0.35, "#ffffff", true);
      disc(ctx, ex2 + er * 0.35, ey - er * 0.35, er * 0.35, "#ffffff", true);
      if (face === "angry" || face === "grumpy" || face === "brave") {
        ctx.beginPath(); ctx.moveTo(ex1 - r * 0.15, ey - r * 0.32); ctx.lineTo(ex1 + r * 0.15, ey - r * 0.22); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ex2 - r * 0.15, ey - r * 0.22); ctx.lineTo(ex2 + r * 0.15, ey - r * 0.32); ctx.stroke();
      }
      if (face === "sad" || face === "scared") {
        ctx.beginPath(); ctx.moveTo(ex1 - r * 0.15, ey - r * 0.22); ctx.lineTo(ex1 + r * 0.15, ey - r * 0.32); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ex2 - r * 0.15, ey - r * 0.32); ctx.lineTo(ex2 + r * 0.15, ey - r * 0.22); ctx.stroke();
      }
    }
    var mx = cx + r * 0.5, my = cy + r * 0.38;
    ctx.beginPath();
    (MOUTHS[face] || MOUTHS.neutral)(ctx, mx, my, r * 0.85);
    ctx.stroke();
    if (face === "silly") { ctx.fillStyle = "#e57373"; ctx.beginPath(); ctx.ellipse(mx + r * 0.1, my + r * 0.18, r * 0.1, r * 0.16, 0, 0, Math.PI * 2); ctx.fill(); }
    if (face === "shy" || face === "excited") {
      ctx.fillStyle = "rgba(235,120,120,0.35)";
      ctx.beginPath(); ctx.ellipse(cx + r * 0.45, cy + r * 0.22, r * 0.2, r * 0.11, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  SM.draw = { INK: INK, EDGE: EDGE, shadowOn: shadowOn, shadowOff: shadowOff,
              limb: limb, disc: disc, poly: poly, rrect: rrect, ellipse: ellipse,
              faceOn: faceOn, faceFront: faceFront, MOUTHS: MOUTHS };
})();
