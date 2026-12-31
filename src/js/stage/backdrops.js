// Places as whole scenes (D74): the backdrop and the ground for each place.
// The renderer paints the sky for the time of day first; a backdrop draws
// over it (a tint where the place has its own sky, far shapes) and lays its
// own ground along the ground line. The night veil and the stars go on top
// afterwards, so day and night still work in every place. Flat paper
// pieces: far shapes with no outline, nearer ones with the sticker edge.
(function () {
  var SM = globalThis.SM = globalThis.SM || {};
  var D = SM.draw;
  var S = SM.STAGE || { W: 960, H: 420, GROUND: 330 };
  var G = S.GROUND, W = S.W;
  var disc = D.disc, poly = D.poly, rrect = D.rrect, ellipse = D.ellipse;

  function pt(x, y) { return { x: x, y: y }; }
  // the ground band: a main colour and a lighter top edge
  function ground(ctx, colour, top) {
    ctx.fillStyle = colour; ctx.fillRect(0, G - 14, W, 30);
    ctx.fillStyle = top; ctx.fillRect(0, G - 14, W, 6);
  }
  // a tint over the whole sky, for places with their own sky
  function tint(ctx, top, bottom, alpha) {
    var grad = ctx.createLinearGradient(0, 0, 0, G);
    grad.addColorStop(0, top); grad.addColorStop(1, bottom);
    var base = ctx.globalAlpha;
    ctx.globalAlpha = base * alpha;
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, G);
    ctx.globalAlpha = base;
  }
  function starField(ctx, time, count, colour) {
    var base = ctx.globalAlpha;
    for (var i = 0; i < count; i++) {
      var sx = (i * 211) % W, sy = (i * 67) % (G - 90);
      ctx.globalAlpha = base * (0.55 + 0.45 * Math.sin(time * 1.7 + i));
      disc(ctx, sx, sy, 1.2 + (i % 3) * 0.6, colour, true);
    }
    ctx.globalAlpha = base;
  }
  function pine(ctx, x, base, h, colour) {
    poly(ctx, [pt(x, base - h), pt(x + h * 0.32, base - h * 0.35), pt(x - h * 0.32, base - h * 0.35)], colour, true);
    poly(ctx, [pt(x, base - h * 0.7), pt(x + h * 0.4, base), pt(x - h * 0.4, base)], colour, true);
  }

  var B = {};

  // the beach: the sea along the horizon with little white waves, sand
  B.beach = function (ctx, time) {
    ctx.fillStyle = "#4fb3c8"; ctx.fillRect(0, G - 74, W, 62);
    ctx.fillStyle = "#7fd0de"; ctx.fillRect(0, G - 74, W, 8);
    for (var x = 20; x < W; x += 70) {
      var bob = Math.sin(time * 1.5 + x) * 2;
      ellipse(ctx, x + 18, G - 46 + bob, 16, 3, "#ffffff");
    }
    ellipse(ctx, 820, G - 76, 60, 14, "#c9b37e");
    ground(ctx, "#f2d49b", "#f8e4b8");
    [90, 300, 560, 760].forEach(function (sx) { ellipse(ctx, sx, G - 2, 4, 2.5, "#e8a6a0"); });
  };

  // the jungle: big leaves in two layers, hanging vines, dark soil
  B.jungle = function (ctx, time) {
    for (var x = -20; x < W + 40; x += 90) ellipse(ctx, x, G - 40, 70, 60, "#2e7d32");
    for (var y = 0; y < 2; y++) for (var x2 = 25 + y * 45; x2 < W; x2 += 110) ellipse(ctx, x2, G - 18 - y * 20, 46, 30, y ? "#43a047" : "#388e3c");
    [70, 240, 470, 690, 880].forEach(function (vx, i) {
      var sway = Math.sin(time * 0.8 + i) * 4;
      ctx.strokeStyle = "#33691e"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(vx, 0); ctx.quadraticCurveTo(vx + sway, 40, vx + sway * 1.5, 70 + (i % 3) * 18); ctx.stroke();
      ellipse(ctx, vx + sway * 1.5, 72 + (i % 3) * 18, 7, 4, "#558b2f");
    });
    ground(ctx, "#5d4037", "#689f38");
  };

  // the forest: rows of pine trees, a dark path of soil and grass
  B.forest = function (ctx) {
    for (var x = 10; x < W; x += 64) pine(ctx, x, G - 10, 120, "#5f8d5a");
    for (var x2 = 40; x2 < W; x2 += 90) pine(ctx, x2, G - 6, 90, "#2f6b3a");
    ground(ctx, "#6d8b3a", "#8bc34a");
  };

  // space: a night-dark sky with its own stars, a ringed planet, rocky ground
  B.space = function (ctx, time) {
    tint(ctx, "#05061a", "#1a1442", 0.94);
    starField(ctx, time, 70, "#fff8d0");
    disc(ctx, 760, 90, 34, "#ffb74d");
    ctx.strokeStyle = "#ffe0b2"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(760, 90, 58, 12, -0.3, 0, Math.PI * 2); ctx.stroke();
    disc(ctx, 160, 60, 14, "#80cbc4");
    ellipse(ctx, 300, G - 4, 160, 26, "#4a3f6b");
    ground(ctx, "#5e548e", "#7a70ab");
  };

  // under the sea: blue water over everything, light rays, bubbles, seaweed, sea floor
  B.undersea = function (ctx, time) {
    tint(ctx, "#0d47a1", "#4fc3f7", 0.88);
    var base = ctx.globalAlpha;
    ctx.globalAlpha = base * 0.18;
    [120, 380, 640, 860].forEach(function (rx) { poly(ctx, [pt(rx - 20, 0), pt(rx + 30, 0), pt(rx + 90, G), pt(rx - 10, G)], "#e3f2fd", true); });
    ctx.globalAlpha = base * 0.7;
    for (var i = 0; i < 14; i++) {
      var by = (G - ((time * 30 + i * 47) % G));
      disc(ctx, (i * 131) % W + Math.sin(time + i) * 6, by, 2 + (i % 3), "#e1f5fe", true);
    }
    ctx.globalAlpha = base;
    [60, 210, 400, 590, 790, 910].forEach(function (sx, j) {
      var sway = Math.sin(time * 1.2 + j) * 8;
      ctx.strokeStyle = "#2e7d32"; ctx.lineWidth = 6; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(sx, G - 8); ctx.quadraticCurveTo(sx + sway, G - 50, sx + sway * 1.4, G - 80 - (j % 2) * 20); ctx.stroke();
    });
    ground(ctx, "#d7b97f", "#e6cf9e");
    [130, 450, 700].forEach(function (px) { ellipse(ctx, px, G - 3, 7, 4, "#a1887f"); });
  };

  // the castle: grey walls and towers far off, flags, grass and a stone path
  B.castle = function (ctx, time) {
    var cx = 660, base = G - 12;
    rrect(ctx, cx - 140, base - 110, 280, 110, 2, "#9e9e9e");
    [-150, 110].forEach(function (dx) {
      rrect(ctx, cx + dx, base - 160, 40, 160, 2, "#8d8d8d");
      poly(ctx, [pt(cx + dx - 6, base - 160), pt(cx + dx + 20, base - 205), pt(cx + dx + 46, base - 160)], "#5c6bc0");
      var wave = Math.sin(time * 3 + dx) * 4;
      poly(ctx, [pt(cx + dx + 20, base - 205), pt(cx + dx + 44, base - 198 + wave), pt(cx + dx + 20, base - 190)], "#e53935", true);
    });
    for (var bx = cx - 140; bx < cx + 140; bx += 28) rrect(ctx, bx, base - 124, 16, 14, 1, "#9e9e9e", true);
    rrect(ctx, cx - 22, base - 52, 44, 52, 20, "#5d4037");
    ellipse(ctx, 200, G + 6, 260, 50, "#c5e1a5");
    ground(ctx, "#7cb342", "#9ccc65");
    ctx.fillStyle = "#bdbdbd"; ctx.fillRect(cx - 30, G - 14, 60, 30);
  };

  // the farm: a red barn and a fence on green hills, a ploughed field
  B.farm = function (ctx) {
    ellipse(ctx, 200, G + 8, 320, 70, "#c5e1a5");
    ellipse(ctx, 760, G + 10, 340, 80, "#b5d98f");
    var bx = 720, base = G - 30;
    rrect(ctx, bx - 60, base - 70, 120, 70, 2, "#c62828");
    poly(ctx, [pt(bx - 70, base - 70), pt(bx, base - 115), pt(bx + 70, base - 70)], "#8e2424");
    rrect(ctx, bx - 18, base - 40, 36, 40, 2, "#ffffff");
    ctx.strokeStyle = "#8d6e63"; ctx.lineWidth = 3;
    for (var fx = 20; fx < 520; fx += 34) { ctx.beginPath(); ctx.moveTo(fx, G - 14); ctx.lineTo(fx, G - 40); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(20, G - 32); ctx.lineTo(510, G - 32); ctx.stroke();
    ground(ctx, "#8d6e63", "#9ccc65");
    ctx.fillStyle = "#795548";
    for (var rx = 0; rx < W; rx += 40) ctx.fillRect(rx, G - 4, 24, 3);
  };

  // the city: a skyline of tall buildings with windows, a road with dashes
  B.city = function (ctx) {
    var tops = [150, 110, 180, 90, 140, 200, 120, 160, 100, 170];
    var shades = ["#90a4ae", "#78909c", "#b0bec5", "#8d99ae", "#a1a8c3"];
    for (var i = 0; i < tops.length; i++) {
      var x = i * 96, h = tops[i];
      rrect(ctx, x + 4, G - 14 - h, 88, h, 2, shades[i % shades.length], true);
      for (var wy = G - h; wy < G - 30; wy += 24) for (var wx = x + 14; wx < x + 84; wx += 22) rrect(ctx, wx, wy, 10, 12, 1, "#fff59d", true);
    }
    ground(ctx, "#616161", "#9e9e9e");
    ctx.fillStyle = "#ffffff";
    for (var dx = 10; dx < W; dx += 60) ctx.fillRect(dx, G + 1, 30, 3);
  };

  // the desert: sand dunes and cactuses, hot sand
  B.desert = function (ctx) {
    ellipse(ctx, 160, G + 4, 260, 60, "#f0c27b");
    ellipse(ctx, 620, G + 8, 330, 74, "#e9b15f");
    ellipse(ctx, 900, G + 4, 200, 50, "#f3cd8d");
    [[260, 70], [540, 54], [830, 62]].forEach(function (c) {
      var x = c[0], h = c[1], base = G - 12;
      rrect(ctx, x - 8, base - h, 16, h, 8, "#558b2f");
      rrect(ctx, x - 26, base - h * 0.7, 10, h * 0.35, 5, "#558b2f");
      rrect(ctx, x + 16, base - h * 0.85, 10, h * 0.4, 5, "#558b2f");
    });
    ground(ctx, "#e8b86d", "#f3cd8d");
  };

  // the snow (the North Pole): icy mountains with white caps, snowy hills, snow
  B.snow = function (ctx) {
    [[150, 140], [420, 180], [720, 150], [900, 120]].forEach(function (m) {
      var x = m[0], h = m[1];
      poly(ctx, [pt(x - h, G - 10), pt(x, G - 10 - h), pt(x + h, G - 10)], "#b3cde0", true);
      poly(ctx, [pt(x - h * 0.3, G - 10 - h * 0.7), pt(x, G - 10 - h), pt(x + h * 0.3, G - 10 - h * 0.7)], "#ffffff", true);
    });
    ellipse(ctx, 250, G + 6, 300, 50, "#eef5fb");
    ellipse(ctx, 760, G + 8, 320, 56, "#e3eef8");
    ground(ctx, "#f5f9ff", "#ffffff");
    ctx.fillStyle = "#cfe0f0"; ctx.fillRect(0, G + 10, W, 4);
  };

  // the moon: a dark sky with stars and the Earth, grey hills, moon dust and craters
  B.moon = function (ctx, time) {
    tint(ctx, "#07081c", "#22233f", 0.94);
    starField(ctx, time, 60, "#ffffff");
    disc(ctx, 180, 80, 30, "#1e88e5");
    ellipse(ctx, 170, 72, 12, 8, "#43a047");
    ellipse(ctx, 192, 92, 9, 6, "#43a047");
    ellipse(ctx, 300, G + 6, 300, 50, "#9e9e9e");
    ellipse(ctx, 780, G + 8, 320, 60, "#a8a8a8");
    ground(ctx, "#bdbdbd", "#d6d6d6");
    [140, 420, 690, 880].forEach(function (cx, i) { ellipse(ctx, cx, G - 2, 18 + (i % 2) * 8, 4, "#9a9a9a"); });
  };

  // the school playground: a brick school with windows, a fence, a hopscotch court
  B.playground = function (ctx) {
    var sx = 600, base = G - 14;
    rrect(ctx, sx - 160, base - 110, 320, 110, 2, "#c0644a");
    poly(ctx, [pt(sx - 170, base - 110), pt(sx, base - 150), pt(sx + 170, base - 110)], "#8d3f2e");
    for (var wx = sx - 140; wx < sx + 140; wx += 56) rrect(ctx, wx, base - 90, 34, 28, 2, "#bbdefb");
    rrect(ctx, sx - 20, base - 50, 40, 50, 2, "#1565c0");
    disc(ctx, sx, base - 128, 12, "#ffffff");
    ctx.strokeStyle = "#78909c"; ctx.lineWidth = 2;
    for (var fx = 10; fx < 380; fx += 14) { ctx.beginPath(); ctx.moveTo(fx, G - 14); ctx.lineTo(fx, G - 48); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(10, G - 44); ctx.lineTo(380, G - 44); ctx.stroke();
    ground(ctx, "#9e9e9e", "#bdbdbd");
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2;
    for (var hx = 140; hx < 300; hx += 32) ctx.strokeRect(hx, G - 12, 30, 24);
  };

  // the cave: a dark rock vault with stalactites and glowing crystals, rock floor
  B.cave = function (ctx, time) {
    tint(ctx, "#2b1d16", "#4e342e", 0.95);
    for (var x = 0; x < W; x += 60) {
      var len = 30 + ((x * 7) % 50);
      poly(ctx, [pt(x, 0), pt(x + 50, 0), pt(x + 25, len)], "#5d4037", true);
    }
    var base = ctx.globalAlpha;
    [[120, G - 40], [430, G - 70], [780, G - 50]].forEach(function (c, i) {
      ctx.globalAlpha = base * (0.7 + 0.3 * Math.sin(time * 2 + i));
      poly(ctx, [pt(c[0], c[1] - 22), pt(c[0] + 8, c[1]), pt(c[0], c[1] + 6), pt(c[0] - 8, c[1])], "#80deea");
    });
    ctx.globalAlpha = base;
    ellipse(ctx, 300, G + 6, 280, 46, "#6d4c41");
    ground(ctx, "#757575", "#8d8d8d");
  };

  // the mountain: big grey peaks with snow caps, green slopes, rocky ground
  B.mountain = function (ctx) {
    [[200, 210, "#8f9aa6"], [520, 250, "#7d8894"], [820, 200, "#95a1ad"]].forEach(function (m) {
      var x = m[0], h = m[1];
      poly(ctx, [pt(x - h * 0.9, G - 10), pt(x, G - 10 - h), pt(x + h * 0.9, G - 10)], m[2]);
      poly(ctx, [pt(x - h * 0.22, G - 10 - h * 0.76), pt(x, G - 10 - h), pt(x + h * 0.22, G - 10 - h * 0.76)], "#ffffff", true);
    });
    ellipse(ctx, 160, G + 6, 260, 46, "#9ccc65");
    ellipse(ctx, 760, G + 6, 280, 50, "#8bc34a");
    ground(ctx, "#8d8d8d", "#a5a5a5");
  };

  // the ground colour of each place (the tests and the docs read it)
  var GROUND = { beach: "#f2d49b", jungle: "#5d4037", forest: "#6d8b3a", space: "#5e548e", undersea: "#d7b97f",
                 castle: "#7cb342", farm: "#8d6e63", city: "#616161", desert: "#e8b86d", snow: "#f5f9ff",
                 moon: "#bdbdbd", playground: "#9e9e9e", cave: "#757575", mountain: "#8d8d8d" };

  SM.backdrops = B;
  SM.backdropGround = GROUND;
})();
