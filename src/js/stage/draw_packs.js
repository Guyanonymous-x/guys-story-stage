// Things the word packs bring that no core thing stands in for: drawn
// with the same kit as sprites.js (SM.spriteKit). A pack word that is
// drawn as a core thing (gold coin as coin, cottage as house) needs
// nothing here: its noun carries drawAs instead (see the pack's look
// table, data/packs/*.js). Creatures are drawn by draw_animals.js and
// renderer.js through the same drawAs and look data.
(function () {
  var SM = globalThis.SM = globalThis.SM || {};
  var K = SM.spriteKit;
  if (!K) return;
  var thing = K.thing, scenery = K.scenery, wearShape = K.wearShape, ride = K.ride;
  var dark = K.dark, light = K.light, mix = K.mix, dome = K.dome, starPoints = K.starPoints, curve = K.curve,
      steam = K.steam, ripples = K.ripples, doorway = K.doorway, win = K.win, leaf = K.leaf;
  var C = K.colours;
  var RED = C.RED, ORANGE = C.ORANGE, YELLOW = C.YELLOW, GREEN = C.GREEN, BLUE = C.BLUE, PURPLE = C.PURPLE,
      PINK = C.PINK, BROWN = C.BROWN, BLACK = C.BLACK, WHITE = C.WHITE, GREY = C.GREY, GOLD = C.GOLD,
      NAVY = C.NAVY, CREAM = C.CREAM, SKY = C.SKY, SILVER = C.SILVER, LEAF = C.LEAF, WOOD = C.WOOD, SOIL = C.SOIL;
  var PI = Math.PI, TAU = PI * 2;
  var sin = Math.sin, cos = Math.cos;

  // a few twinkling stars around a point; count stays small
  function sparkles(p, x, y, spread, t, colour, count) {
    for (var i = 0; i < (count || 4); i++) {
      var a = i * 2.4 + t * 0.6, r = spread * (0.5 + 0.5 * ((i * 7) % 5) / 4);
      var size = 2.5 + 2 * Math.abs(sin(t * 4 + i * 1.7));
      p.shape(starPoints(x + cos(a) * r, y + sin(a) * r * 0.7, size, size * 0.4), colour || WHITE, true);
    }
  }

  // ---------- Fantasy and magic: things ----------

  thing("potion", { hw: 14, h: 38, face: [0, -15, 7] }, PURPLE, function (p, s) {
    var glass = "#d6ecf7";
    p.disc(0, -14, 13, glass);
    p.rect(-5, -34, 10, 12, 2, glass);
    p.shape(curve(0, -14, 11, 11, 0.15 * PI, 0.85 * PI, 12).concat([-10.5, -12, 10.5, -12]), s.body, true);
    p.rect(-6, -38, 12, 5, 1.5, BROWN);
    var bob = sin(s.t * 3) * 1.5;
    p.disc(-4, -16 + bob, 1.6, light(s.body, 0.5), true);
    p.disc(3, -11 - bob, 1.2, light(s.body, 0.5), true);
    p.disc(5, -20, 2.2, WHITE, true);
  });

  thing("cauldron", { hw: 30, h: 46, face: [0, -24, 8] }, BLACK, function (p, s) {
    var brew = s.col.liquid || "#7ed957";
    p.bar(-18, -2, -22, -10, 5, s.body);
    p.bar(18, -2, 22, -10, 5, s.body);
    p.shape(curve(0, -24, 28, 22, 0.1 * PI, 0.9 * PI, 16), s.body);
    p.rect(-30, -40, 60, 10, 4, s.body);
    p.oval(0, -40, 26, 6, brew);
    for (var i = 0; i < 3; i++) {
      var rise = (s.t * 18 + i * 13) % 26;
      p.disc(-12 + i * 12, -42 - rise * 0.6, 2.5 - rise * 0.05, light(brew, 0.4), true);
    }
    steam(p, 0, -48, s.t);
  });

  thing("crystal ball", { hw: 16, h: 36, face: [0, -21, 7] }, "#a9d8f0", function (p, s) {
    p.shape([-14, 0, 14, 0, 9, -6, -9, -6], dark(GOLD, 0.2));
    p.rect(-8, -9, 16, 4, 2, GOLD);
    p.disc(0, -22, 14, s.body);
    var swirl = sin(s.t * 2) * 2;
    p.arc(0, -22 + swirl, 7, 0.2 * PI, 1.1 * PI, 1.4, light(s.body, 0.6));
    p.disc(-5, -28, 3.5, WHITE, true);
  });

  thing("sword", { hw: 12, h: 60, face: [0, -22, 6] }, SILVER, function (p, s) {
    p.shape([-4, -22, 0, -60, 4, -22], s.body);
    p.line([0, -26, 0, -52], 1, light(s.body, 0.5));
    p.rect(-12, -24, 24, 5, 2, GOLD);
    p.rect(-3, -19, 6, 15, 2, BROWN);
    p.disc(0, -2, 4, GOLD);
  });

  thing("shield", { hw: 20, h: 46, face: [0, -26, 8] }, BLUE, function (p, s) {
    p.shape([-20, -46, 20, -46, 20, -24, 0, 0, -20, -24], dark(s.body, 0.35));
    p.shape([-17, -43, 17, -43, 17, -24, 0, -4, -17, -24], s.body, true);
    p.rect(-17, -36, 34, 5, 0, GOLD, true);
    p.rect(-2.5, -43, 5, 36, 0, GOLD, true);
    p.disc(0, -32, 4, GOLD);
  });

  thing("spell", { hw: 18, h: 34, face: [0, -17, 6] }, YELLOW, function (p, s) {
    var pulse = 1 + 0.15 * sin(s.t * 6);
    p.shape(starPoints(0, -17, 12 * pulse, 5 * pulse, s.t), s.body);
    sparkles(p, 0, -17, 16, s.t, WHITE, 5);
  });

  thing("fairy dust", { hw: 18, h: 26, face: [0, -13, 5] }, GOLD, function (p, s) {
    sparkles(p, 0, -13, 14, s.t, s.body, 6);
    sparkles(p, 2, -10, 9, s.t + 3, PINK, 3);
  });

  thing("magic ring", { hw: 12, h: 26, face: [0, -11, 5] }, GOLD, function (p, s) {
    p.arc(0, -10, 8, 0, TAU, 4.5, dark(s.body, 0.3));
    p.arc(0, -10, 8, 0, TAU, 3, s.body);
    p.shape([-5, -19, 0, -26, 5, -19, 0, -14], RED);
    p.disc(-1.5, -21, 1.2, WHITE, true);
  });

  thing("scroll", { hw: 18, h: 32, face: [0, -16, 7] }, CREAM, function (p, s) {
    p.rect(-14, -28, 28, 24, 2, s.body);
    for (var i = 0; i < 4; i++) p.line([-9, -22 + i * 5, 9 - (i === 3 ? 6 : 0), -22 + i * 5], 1.2, dark(s.body, 0.45));
    p.rect(-18, -32, 36, 6, 3, dark(s.body, 0.12));
    p.rect(-18, -6, 36, 6, 3, dark(s.body, 0.12));
    p.disc(-18, -29, 3, dark(s.body, 0.3), true);
    p.disc(18, -29, 3, dark(s.body, 0.3), true);
  });

  thing("throne", { hw: 28, h: 72, face: [0, -56, 9], seat: 28 }, GOLD, function (p, s) {
    var cushion = s.col.cushion || RED;
    p.rect(-22, -72, 44, 46, 6, s.body);
    p.shape([-22, -72, -14, -84, -6, -72], s.body);
    p.shape([6, -72, 14, -84, 22, -72], s.body);
    p.shape([-6, -72, 0, -88, 6, -72], s.body);
    p.rect(-18, -66, 36, 34, 4, cushion);
    p.rect(-28, -34, 56, 10, 3, s.body);
    p.rect(-24, -30, 48, 6, 3, cushion);
    p.bar(-26, -34, -26, -48, 5, s.body);
    p.bar(26, -34, 26, -48, 5, s.body);
    p.bar(-22, 0, -22, -24, 5, dark(s.body, 0.2));
    p.bar(22, 0, 22, -24, 5, dark(s.body, 0.2));
    p.disc(0, -78, 3, RED);
  });

  thing("dragon egg", { hw: 15, h: 38, face: [0, -17, 7] }, "#5cb54a", function (p, s) {
    p.oval(0, -19, 14, 19, s.body);
    for (var row = 0; row < 3; row++) {
      for (var i = -1; i <= 1; i++) {
        var x = i * 7 + (row % 2) * 3.5, y = -30 + row * 8;
        if (Math.abs(x) < 11) p.arc(x, y, 3.5, 0.1 * PI, 0.9 * PI, 1.2, dark(s.body, 0.3));
      }
    }
    p.disc(-5, -28, 3, light(s.body, 0.5), true);
    if (s.st.broken) p.line([-4, -4, -1, -12, 3, -8, 6, -16], 1.5, dark(s.body, 0.6));
  }, { ownBroken: true });

  thing("magic lamp", { hw: 22, h: 28, face: [-4, -13, 6] }, GOLD, function (p, s) {
    p.oval(0, -4, 14, 3.5, dark(s.body, 0.25));
    p.shape(curve(-2, -12, 15, 9, 0.05 * PI, 0.95 * PI, 14).concat([-18, -14, 14, -14]), s.body);
    p.shape([12, -14, 22, -22, 20, -14, 13, -11], s.body);
    p.arc(-14, -17, 5, 0.6 * PI, 1.6 * PI, 2.5, s.body);
    p.rect(-6, -18, 10, 4, 2, s.body);
    p.disc(-1, -20, 2, s.body);
    if (s.st.rubbed || s.st.glowing) steam(p, 20, -26, s.t);
    p.disc(4, -14, 2, WHITE, true);
  });

  thing("golden goose", { hw: 22, h: 42, face: [9, -32, 5] }, GOLD, function (p, s) {
    p.bar(-6, -1, -6, -6, 2.5, ORANGE);
    p.bar(2, -1, 2, -6, 2.5, ORANGE);
    p.oval(-3, -16, 16, 10, s.body);
    p.shape([-19, -20, -26, -28, -14, -22], s.body);
    p.bar(8, -20, 11, -34, 6, s.body);
    p.disc(12, -36, 6, s.body);
    p.shape([17, -37, 25, -35, 17, -32], ORANGE);
    p.disc(13.5, -38, 1.3, BLACK, true);
    p.oval(-4, -14, 8, 5, light(s.body, 0.25), true);
  });

  ride("pumpkin coach", { hw: 36, h: 62, face: [-10, -40, 8], seat: 30 }, ORANGE, function (p, s) {
    p.disc(-20, -8, 8, dark(GOLD, 0.2));
    p.disc(20, -8, 8, dark(GOLD, 0.2));
    p.disc(-20, -8, 3, GOLD, true);
    p.disc(20, -8, 3, GOLD, true);
    p.oval(0, -36, 30, 24, s.body);
    for (var i = -2; i <= 2; i++) p.arc(i * 11, -36, 23, 0.5 * PI, 1.5 * PI, 1.4, dark(s.body, 0.25));
    p.rect(-8, -46, 16, 22, 6, NAVY);
    win(p, -3, -43, 6, 8, s.st.lit);
    p.disc(0, -36, 1.5, GOLD, true);
    p.bar(0, -60, 2, -66, 5, GREEN);
    leaf(p, 8, -62, 7, 3.5, LEAF);
  });

  // ---------- Fantasy and magic: worn things ----------

  wearShape("tiara", { hw: 16, h: 16, face: [0, -8, 5] }, SILVER, function (p, s) {
    p.arc(0, 2, 15, 1.05 * PI, 1.95 * PI, 3.5, s.body);
    p.shape([-9, -7, -6, -14, -3, -7], s.body);
    p.shape([-3, -8, 0, -16, 3, -8], s.body);
    p.shape([3, -7, 6, -14, 9, -7], s.body);
    p.disc(0, -15, 2.2, PINK);
    p.disc(-6, -13, 1.6, SKY);
    p.disc(6, -13, 1.6, SKY);
  });

  wearShape("helmet", { hw: 17, h: 26, face: [0, -12, 6] }, SILVER, function (p, s) {
    dome(p, 0, -6, 16, 18, s.body);
    p.rect(-16, -8, 32, 6, 2, dark(s.body, 0.2));
    p.rect(-9, -14, 18, 3, 1, BLACK, true);
    var sway = sin(s.t * 3) * 2;
    p.shape([-2, -24, 2, -24, 6 + sway, -34, -6 + sway, -30], RED);
  });

  wearShape("armor", { hw: 26, h: 48, face: [0, -22, 8] }, SILVER, function (p, s) {
    p.rect(-24, -46, 10, 12, 4, dark(s.body, 0.15));
    p.rect(14, -46, 10, 12, 4, dark(s.body, 0.15));
    p.shape([-20, -44, 20, -44, 22, -20, 14, -2, -14, -2, -22, -20], s.body);
    p.line([0, -40, 0, -8], 1.5, dark(s.body, 0.3));
    p.line([-16, -30, 16, -30], 1.5, dark(s.body, 0.3));
    p.disc(-8, -36, 1.8, dark(s.body, 0.4), true);
    p.disc(8, -36, 1.8, dark(s.body, 0.4), true);
  });

  wearShape("glass slipper", { hw: 16, h: 18, face: [-6, -8, 5] }, "#cfe9f7", function (p, s) {
    p.shape([-16, -2, -10, -14, -2, -16, 4, -12, 10, -6, 16, -2], s.body);
    p.shape([-15, -2, 16, -2, 15, 1, -14, 1], dark(s.body, 0.25), true);
    p.bar(12, -2, 13, 0, 3, dark(s.body, 0.25));
    p.disc(-8, -12, 1.8, WHITE, true);
  });

  // ---------- Fantasy and magic: scenery ----------

  scenery("wishing well", { hw: 40, h: 96, face: [0, -56, 9] }, GREY, function (p, s) {
    var stone = s.col.wall || s.body, roof = s.col.roof || RED;
    p.bar(-30, -30, -30, -78, 6, WOOD);
    p.bar(30, -30, 30, -78, 6, WOOD);
    p.shape([-40, -74, 0, -96, 40, -74], roof);
    p.bar(-6, -74, 6, -74, 5, WOOD);
    p.line([0, -72, 0, -50], 1.5, "#6d4c41");
    p.rect(-6, -52, 12, 10, 2, dark(GREY, 0.3));
    p.shape(curve(0, -30, 32, 14, PI, TAU, 14).concat([32, 0, -32, 0]), stone);
    p.oval(0, -30, 32, 8, "#4b6a8a");
    var stones = [-24, -16, -8, -26, 6, -18, 20, -24, -14, -6, 14, -8];
    for (var i = 0; i < stones.length; i += 2) p.rect(stones[i], stones[i + 1], 11, 6, 2, dark(stone, 0.12), true);
  });

  scenery("beanstalk", { hw: 32, h: 230, face: [0, -90, 8] }, GREEN, function (p, s) {
    var stalk = s.body, leaves = s.col.leaves || LEAF;
    for (var y = 0; y > -220; y -= 20) {
      var x1 = sin(y * 0.03) * 10, x2 = sin((y - 20) * 0.03) * 10;
      p.bar(x1, y, x2, y - 20, 9, stalk);
    }
    p.bar(sin(-220 * 0.03) * 10, -220, 4, -230, 6, stalk);
    for (var k = 0; k < 7; k++) {
      var ly = -30 - k * 30, side = k % 2 ? 1 : -1, lx = sin(ly * 0.03) * 10;
      leaf(p, lx + side * 16, ly - 2, 16, 7, leaves);
      p.line([lx + side * 4, ly, lx + side * 28, ly - 3], 1, dark(leaves, 0.3));
    }
    p.arc(sin(-100 * 0.03) * 10 - 12, -104, 5, 0, 1.5 * PI, 1.5, leaves);
  });

  scenery("portal", { hw: 32, h: 92, face: [0, -46, 8] }, PURPLE, function (p, s) {
    var swirl = s.t * 1.5;
    p.oval(0, -46, 32, 46, dark(s.body, 0.3));
    p.oval(0, -46, 26, 40, s.body, true);
    p.oval(0, -46, 18, 30, light(s.body, 0.35), true);
    p.arc(0, -46, 12, swirl, swirl + 1.3 * PI, 2.5, light(s.body, 0.7));
    p.arc(0, -46, 20, swirl + PI, swirl + 2.1 * PI, 2, light(s.body, 0.5));
    sparkles(p, 0, -46, 36, s.t, WHITE, 4);
  });

  scenery("fairy ring", { hw: 52, h: 22, face: [0, -10, 5] }, "#d7f0a8", function (p, s) {
    p.oval(0, -4, 52, 10, s.body);
    for (var i = 0; i < 9; i++) {
      var a = i / 9 * TAU, x = cos(a) * 44, y = -4 + sin(a) * 7;
      p.bar(x, y, x, y - 8, 4, CREAM);
      dome(p, x, y - 7, 7, 6, RED);
      p.disc(x - 2.5, y - 10, 1.4, WHITE, true);
      p.disc(x + 2.5, y - 9, 1.1, WHITE, true);
    }
    sparkles(p, 0, -12, 20, s.t, YELLOW, 3);
  });

  scenery("enchanted forest", { hw: 110, h: 176, face: [0, -56, 9] }, "#2e7d4f", function (p, s) {
    var trunk = s.col.trunk || "#4e342e", leaves = s.body;
    var trees = [[-72, 0.85], [0, 1], [72, 0.9], [-36, 0.7], [36, 0.75]];
    for (var i = 0; i < trees.length; i++) {
      var x = trees[i][0], m = trees[i][1];
      p.rect(x - 7 * m, -40 * m, 14 * m, 40 * m, 3, trunk);
      p.disc(x, -70 * m, 36 * m, i < 3 ? leaves : light(leaves, 0.15));
      p.disc(x - 18 * m, -56 * m, 24 * m, i < 3 ? leaves : light(leaves, 0.15));
      p.disc(x + 18 * m, -58 * m, 24 * m, i < 3 ? leaves : light(leaves, 0.15));
      p.disc(x, -96 * m, 26 * m, dark(leaves, 0.1));
    }
    sparkles(p, 0, -80, 80, s.t, "#ffe082", 6);
    p.disc(-60, -120, 2.5, "#ffe082", true);
    p.disc(50, -140, 2, "#ffe082", true);
  });

  scenery("drawbridge", { hw: 64, h: 76, face: [0, -34, 8] }, WOOD, function (p, s) {
    var plank = s.body, stone = s.col.wall || GREY;
    p.rect(-64, -70, 18, 70, 3, stone);
    p.rect(46, -70, 18, 70, 3, stone);
    p.rect(-66, -76, 22, 8, 2, dark(stone, 0.15));
    p.rect(44, -76, 22, 8, 2, dark(stone, 0.15));
    p.oval(0, -2, 48, 5, "#4b6a8a");
    if (s.st.open === false) {
      p.rect(-46, -8, 92, 8, 2, plank);
      for (var i = -3; i <= 3; i++) p.line([i * 12, -8, i * 12, 0], 1, dark(plank, 0.3));
      p.line([-46, -8, -56, -60], 1.6, "#555555");
      p.line([46, -8, 56, -60], 1.6, "#555555");
    } else {
      p.shape([-46, -4, -40, -70, -34, -70, -30, -4], plank);
      p.shape([30, -4, 34, -70, 40, -70, 46, -4], plank);
      p.line([-40, -70, -54, -66], 1.6, "#555555");
      p.line([40, -70, 54, -66], 1.6, "#555555");
    }
  });

  scenery("dungeon", { hw: 70, h: 96, face: [0, -50, 10] }, "#6f6a64", function (p, s) {
    var stone = s.col.wall || s.body, door = s.col.door || "#3e2b22";
    p.rect(-70, -96, 140, 96, 4, stone);
    var blocks = [-60, -86, -28, -86, 4, -86, 36, -86, -44, -72, -12, -72, 20, -72, 52, -72, -60, -40, 52, -40, -44, -24, 36, -24];
    for (var i = 0; i < blocks.length; i += 2) p.rect(blocks[i], blocks[i + 1], 26, 10, 2, dark(stone, 0.1), true);
    doorway(p, 0, 36, 56, door, s.st.open);
    p.rect(-52, -66, 20, 22, 2, BLACK);
    p.rect(32, -66, 20, 22, 2, BLACK);
    for (var b = 0; b < 3; b++) {
      p.line([-50 + b * 8, -66, -50 + b * 8, -44], 1.5, GREY);
      p.line([34 + b * 8, -66, 34 + b * 8, -44], 1.5, GREY);
    }
    p.line([-20, -80, -16, -86, -12, -82], 1.5, GREY);
  });

  // ---------- Adventure and survival (word pack 3, D65) ----------

  var blob = K.blob, TAN = C.TAN, WATER = C.WATER;
  var SAND = "#e8cf8e", ROCK = "#8d857c", ICE = "#cfe9f7", PALM = "#5a8f3c", MURK = "#6b8f4e";

  // a palm tree: a leaning trunk and a fan of fronds
  function palm(p, x, y, h, lean, trunkCol, leafCol) {
    var top = y - h, tx = x + lean * h * 0.3;
    p.bar(x, y, x + lean * h * 0.12, y - h * 0.45, 8, trunkCol);
    p.bar(x + lean * h * 0.12, y - h * 0.45, tx, top, 7, trunkCol);
    for (var i = 0; i < 5; i++) {
      var a = -PI * 0.1 - i * PI * 0.2;
      p.shape([tx, top, tx + cos(a) * 30 - sin(a) * 6, top + sin(a) * 18 - 4, tx + cos(a) * 44, top + sin(a) * 26 + 6, tx + cos(a) * 30 + sin(a) * 6, top + sin(a) * 18 + 4], leafCol);
    }
    p.disc(tx - 4, top + 4, 4, BROWN);
    p.disc(tx + 5, top + 5, 4, BROWN);
  }
  // flames that flicker with time
  function flames(p, x, y, t, m) {
    for (var i = 0; i < 3; i++) {
      var w = Math.sin(t * 9 + i * 2.1) * 3 * m, h = (22 + 6 * Math.sin(t * 7 + i)) * m, off = (i - 1) * 9 * m;
      p.shape([x + off - 8 * m, y, x + off + w, y - h, x + off + 8 * m, y], i === 1 ? ORANGE : "#ff7043");
    }
    p.shape([x - 4 * m, y, x + Math.sin(t * 11) * 2, y - 12 * m, x + 4 * m, y], YELLOW, true);
  }

  thing("treasure chest", { hw: 30, h: 44, face: [-12, -14, 7] }, "#8d5a2b", function (p, s) {
    var band = GOLD, wood = s.body;
    if (s.st.open) {
      p.shape([-28, -26, -32, -50, -18, -56, 18, -56, 32, -50, 28, -26], dark(wood, 0.35));
      p.rect(-30, -48, 60, 4, 1, band, true);
      if (s.st.socks) {
        p.shape([-16, -27, -16, -40, -8, -40, -8, -32, 0, -30, 0, -27], WHITE);
        p.shape([4, -27, 4, -42, 12, -42, 12, -34, 20, -31, 20, -27], RED);
        p.line([-16, -36, -8, -36], 1.2, RED);
      } else {
        blob(p, [-14, -28, 8, -2, -31, 10, 12, -29, 9, 22, -26, 6, -22, -26, 6], GOLD);
        p.disc(4, -36, 4.5, RED);
        p.disc(-12, -33, 3.5, BLUE);
        p.disc(14, -31, 3, GREEN);
        sparkles(p, 0, -40, 22, s.t, WHITE, 3);
      }
    } else {
      p.shape(curve(0, -26, 29, 18, PI, TAU, 14), wood);
      p.rect(-20, -42, 5, 16, 0, band, true);
      p.rect(15, -42, 5, 16, 0, band, true);
    }
    p.rect(-29, -26, 58, 26, 3, wood);
    p.rect(-20, -26, 5, 26, 0, band, true);
    p.rect(15, -26, 5, 26, 0, band, true);
    p.rect(-29, -27, 58, 4, 1, band);
    p.rect(-6, -25, 12, 12, 2, band);
    p.disc(0, -20, 2.2, BLACK, true);
    p.rect(-1, -20, 2, 4, 0, BLACK, true);
  });

  thing("compass", { hw: 15, h: 30, face: [0, -15, 6] }, GOLD, function (p, s) {
    p.rect(-4, -32, 8, 5, 2, s.body);
    p.disc(0, -15, 15, s.body);
    p.disc(0, -15, 11.5, WHITE, true);
    for (var i = 0; i < 4; i++) { var a = i * PI / 2; p.line([cos(a) * 8, -15 + sin(a) * 8, cos(a) * 10.5, -15 + sin(a) * 10.5], 1.2, BLACK); }
    // near a portal the needle spins wildly (D69); otherwise it points at treasure or drifts
    var needle = s.e && s.e.needleSpin ? s.t * 16 : s.e && s.e.needle ? (s.e.needle > 0 ? 0 : PI) : s.t * 1.5;
    p.shape([cos(needle) * 9, -15 + sin(needle) * 9, cos(needle + PI / 2) * 2.5, -15 + sin(needle + PI / 2) * 2.5, cos(needle - PI / 2) * 2.5, -15 + sin(needle - PI / 2) * 2.5], RED, true);
    p.shape([cos(needle + PI) * 9, -15 + sin(needle + PI) * 9, cos(needle + PI / 2) * 2.5, -15 + sin(needle + PI / 2) * 2.5, cos(needle - PI / 2) * 2.5, -15 + sin(needle - PI / 2) * 2.5], NAVY, true);
    p.disc(0, -15, 1.8, s.body, true);
  });

  thing("lantern", { hw: 12, h: 38, face: [0, -18, 6] }, GOLD, function (p, s) {
    var glass = s.st.lit ? "#fff3a8" : "#d6ecf7";
    p.arc(0, -34, 5, PI, TAU, 2.2, s.body);
    p.rect(-9, -32, 18, 5, 2, s.body);
    p.rect(-8, -27, 16, 20, 2, glass);
    p.bar(-8, -27, -8, -7, 2, s.body);
    p.bar(8, -27, 8, -7, 2, s.body);
    p.rect(-10, -8, 20, 8, 2, s.body);
    if (s.st.lit) { p.shape([-3, -12, 0, -23, 3, -12], ORANGE, true); p.shape([-1.5, -12, 0, -18, 1.5, -12], YELLOW, true); }
    else p.shape([-2, -12, 0, -16, 2, -12], GREY, true);
  });

  ride("canoe", { hw: 50, h: 26, face: [-22, -12, 6], seat: 10 }, RED, function (p, s) {
    p.oval(0, -2, 52, 5, WATER);
    p.shape([-50, -22, -34, -8, -14, -4, 14, -4, 34, -8, 50, -22, 40, -22, 20, -14, 0, -12, -20, -14, -40, -22], s.body);
    p.shape([-38, -20, -20, -13, 0, -11, 20, -13, 38, -20], light(s.body, 0.3), true);
    p.oval(0, -14, 28, 4, dark(s.body, 0.4), true);
    p.bar(-14, -16, -14, -11, 3, WOOD);
    p.bar(14, -16, 14, -11, 3, WOOD);
    ripples(p, 46, -2, s.t, 3);
  });

  ride("raft", { hw: 48, h: 22, face: [-24, -10, 6], seat: 10 }, TAN, function (p, s) {
    var log = s.body;
    p.oval(0, -2, 52, 5, WATER);
    for (var i = 0; i < 5; i++) p.bar(-44, -5 - i * 3.5 + 8, 44, -5 - i * 3.5 + 8, 7, i % 2 ? dark(log, 0.12) : log);
    p.rect(-46, -12, 92, 8, 3, log);
    for (var k = -3; k <= 3; k += 2) p.line([k * 13, -16, k * 13, -2], 1.4, dark(log, 0.4));
    p.line([-46, -8, 46, -8], 1.6, "#7a5a2a");
    p.bar(26, -12, 26, -22, 3, WOOD);
    p.shape([26, -22, 26, -14, 40, -17], WHITE);
    ripples(p, 44, -2, s.t, 3);
  });

  thing("spyglass", { hw: 26, h: 16, face: [-10, -8, 5] }, GOLD, function (p, s) {
    p.rect(-26, -13, 20, 11, 3, s.body);
    p.rect(-8, -11, 16, 8, 2, dark(s.body, 0.2));
    p.rect(6, -10, 20, 6, 2, s.body);
    p.oval(-26, -7.5, 2.5, 5.5, "#9fd3e8");
    p.oval(26, -7, 1.5, 3, "#9fd3e8");
    p.line([-22, -11, -10, -11], 1.2, light(s.body, 0.5));
  });

  thing("binoculars", { hw: 18, h: 22, face: [0, -11, 6] }, BLACK, function (p, s) {
    p.rect(-18, -20, 14, 20, 4, s.body);
    p.rect(4, -20, 14, 20, 4, s.body);
    p.rect(-6, -16, 12, 8, 2, dark(s.body, 0.3));
    p.oval(-11, -20, 6, 2.5, "#9fd3e8");
    p.oval(11, -20, 6, 2.5, "#9fd3e8");
    p.disc(0, -12, 2.2, GREY, true);
    p.line([-15, -14, -15, -6], 1.2, GREY);
    p.line([15, -14, 15, -6], 1.2, GREY);
  });

  thing("machete", { hw: 26, h: 16, face: [-10, -8, 5] }, SILVER, function (p, s) {
    p.shape([-10, -6, -8, -14, 14, -16, 26, -10, 22, -4, -10, -4], s.body);
    p.line([-6, -8, 18, -9], 1, light(s.body, 0.5));
    p.rect(-26, -10, 16, 7, 3, BROWN);
    p.disc(-21, -6.5, 1.3, GOLD, true);
    p.disc(-15, -6.5, 1.3, GOLD, true);
  });

  thing("first aid kit", { hw: 20, h: 32, face: [0, -14, 6] }, WHITE, function (p, s) {
    p.arc(0, -26, 7, PI, TAU, 3.5, GREY);
    if (s.st.open) {
      p.rect(-18, -40, 36, 14, 3, s.body);
      p.rect(-14, -36, 12, 6, 2, "#d6ecf7");
      p.rect(2, -36, 12, 6, 2, RED);
    }
    p.rect(-20, -26, 40, 26, 4, s.body);
    p.rect(-4, -22, 8, 18, 1, RED, true);
    p.rect(-9, -17, 18, 8, 1, RED, true);
    p.line([-20, -13, 20, -13], 1, GREY);
  });

  thing("water bottle", { hw: 9, h: 36, face: [0, -18, 5] }, BLUE, function (p, s) {
    var glass = light(s.body, 0.55);
    p.rect(-8, -28, 16, 28, 4, glass);
    if (s.st.full !== false) p.rect(-7, -22, 14, 21, 3, s.body, true);
    p.rect(-5, -34, 10, 7, 2, dark(s.body, 0.3));
    p.rect(-6, -30, 12, 3, 1, dark(s.body, 0.3), true);
    p.line([-5, -24, -5, -10], 1.4, WHITE);
  });

  thing("sleeping bag", { hw: 42, h: 18, face: [-28, -10, 5], seat: 10 }, PURPLE, function (p, s) {
    p.rect(-42, -16, 84, 16, 8, s.body);
    p.oval(-30, -9, 10, 6, light(s.body, 0.45), true);
    p.line([-16, -8, 38, -8], 1.6, dark(s.body, 0.35));
    for (var i = -8; i <= 32; i += 10) p.line([i, -10, i, -6], 1, dark(s.body, 0.35));
  });

  thing("campfire", { hw: 26, h: 50, face: [0, -8, 6] }, ORANGE, function (p, s) {
    var lit = !s.st.out;
    if (lit && s.e && s.e.night) {
      p.disc(0, -18, 46, "rgba(255,190,80,0.22)", true);
      p.disc(0, -16, 30, "rgba(255,210,110,0.22)", true);
    }
    for (var i = 0; i < 6; i++) { var a = i / 6 * TAU; p.disc(cos(a) * 24, -2 + sin(a) * 3, 4.5, GREY); }
    p.bar(-16, -4, 16, -10, 7, WOOD);
    p.bar(-16, -10, 16, -4, 7, dark(WOOD, 0.15));
    if (lit) { flames(p, 0, -10, s.t, 1); steam(p, 2, -40, s.t); }
    else { p.oval(0, -9, 12, 4, "#5a5553"); p.disc(0, -22 - (s.t * 10) % 14, 2.5, "rgba(200,200,200,0.6)", true); }
  });

  thing("fishing rod", { hw: 28, h: 62, face: [-14, -30, 5] }, TAN, function (p, s) {
    p.bar(-24, -4, 24, -60, 3.5, s.body);
    p.bar(-24, -4, -14, -18, 5, BROWN);
    p.disc(-10, -14, 4.5, GREY);
    p.disc(-10, -14, 1.5, BLACK, true);
    p.line([24, -60, 26, -30 + Math.sin(s.t * 2) * 2], 0.8, "#555555");
    p.arc(26, -27 + Math.sin(s.t * 2) * 2, 3, 0, 1.5 * PI, 1.2, SILVER);
    p.disc(26, -34 + Math.sin(s.t * 2) * 2, 2.5, RED, true);
  });

  thing("net", { hw: 22, h: 52, face: [0, -32, 6] }, WHITE, function (p, s) {
    p.bar(0, 0, 0, -22, 4, WOOD);
    p.oval(0, -38, 20, 15, "rgba(255,255,255,0.35)");
    p.arc(0, -38, 20, 0, TAU, 2.5, GREY);
    for (var i = -3; i <= 3; i++) { p.line([i * 6, -52 + Math.abs(i) * 3, i * 6, -24 - Math.abs(i) * 3], 0.8, s.body); p.line([-20 + Math.abs(i) * 3, -38 + i * 4.5, 20 - Math.abs(i) * 3, -38 + i * 4.5], 0.8, s.body); }
  });

  thing("pickaxe", { hw: 26, h: 50, face: [0, -24, 6] }, GREY, function (p, s) {
    p.bar(0, 0, 0, -40, 5, BROWN);
    p.shape([-26, -38, -14, -46, 0, -47, 14, -46, 26, -38, 20, -42, 0, -43, -20, -42], s.body);
    p.rect(-4, -48, 8, 8, 2, dark(s.body, 0.3));
  });

  thing("trail mix", { hw: 16, h: 28, face: [0, -12, 6] }, TAN, function (p, s) {
    var bag = light(s.body, 0.3);
    p.shape([-14, 0, -16, -22, -10, -28, 10, -28, 16, -22, 14, 0], bag);
    p.rect(-14, -27, 28, 4, 1, dark(bag, 0.3), true);
    var bits = [-7, -12, BROWN, 0, -16, PURPLE, 6, -10, RED, -3, -6, "#f4e1a8", 7, -18, GREEN, -8, -19, "#f4e1a8"];
    for (var i = 0; i < bits.length; i += 3) p.disc(bits[i], bits[i + 1], 2.6, bits[i + 2], true);
  });

  thing("coconut", { hw: 14, h: 28, face: [0, -13, 8] }, "#6d4c2f", function (p, s) {
    p.disc(0, -14, 14, s.body);
    for (var i = 0; i < 4; i++) p.arc(0, -14, 12, 0.2 + i * 0.5, 0.6 + i * 0.5, 1, dark(s.body, 0.3));
    p.disc(-4, -20, 2, dark(s.body, 0.6), true);
    p.disc(4, -20, 2, dark(s.body, 0.6), true);
    p.disc(0, -14, 2, dark(s.body, 0.6), true);
  });

  thing("message in a bottle", { hw: 11, h: 42, face: [0, -18, 5] }, "#8fd0c4", function (p, s) {
    var glass = light(s.body, 0.4);
    p.rect(-9, -28, 18, 28, 5, glass);
    p.rect(-4, -40, 8, 13, 2, glass);
    if (s.st.open) {
      p.rect(-3, -50, 6, 6, 2, BROWN);
      p.rect(12, -24, 14, 18, 1, CREAM);
      for (var i = 0; i < 3; i++) p.line([14, -20 + i * 5, 24, -20 + i * 5], 1, GREY);
    } else {
      p.rect(-3, -43, 6, 6, 2, BROWN);
      p.rect(-4, -24, 8, 18, 1, CREAM);
      p.line([-2, -20, 2, -20], 1, GREY);
      p.line([-2, -15, 2, -15], 1, GREY);
    }
    p.line([-6, -24, -6, -8], 1.4, WHITE);
  });

  thing("lock", { hw: 12, h: 32, face: [0, -10, 5] }, GOLD, function (p, s) {
    if (s.st.open) { p.arc(-2, -22, 8, PI, 1.75 * PI, 3.5, GREY); p.bar(-10, -22, -10, -16, 3.5, GREY); }
    else p.arc(0, -20, 8, PI, TAU, 3.5, GREY);
    p.rect(-12, -20, 24, 20, 4, s.body);
    p.disc(0, -12, 2.5, BLACK, true);
    p.rect(-1.2, -12, 2.4, 6, 0, BLACK, true);
  });

  thing("gem", { hw: 13, h: 26, face: [0, -13, 6] }, PURPLE, function (p, s) {
    p.shape([-13, -17, -7, -26, 7, -26, 13, -17, 0, 0], s.body);
    p.shape([-13, -17, 13, -17, 0, 0], dark(s.body, 0.2), true);
    p.shape([-7, -26, 7, -26, 4, -17, -4, -17], light(s.body, 0.35), true);
    p.line([-8, -22, -4, -19], 1.5, WHITE);
    sparkles(p, 0, -14, 16, s.t, WHITE, 3);
  });

  thing("pearl", { hw: 12, h: 20, face: [0, -11, 5] }, WHITE, function (p, s) {
    p.shape(curve(0, -4, 12, 6, 0, PI, 12).concat([12, -4, -12, -4]), "#e8c7b0");
    p.disc(0, -11, 7, s.body);
    p.disc(-2.5, -13.5, 2, WHITE, true);
    p.disc(2, -9, 1, "#f9d7e6", true);
  });

  thing("flare", { hw: 10, h: 36, face: [0, -16, 5] }, RED, function (p, s) {
    p.rect(-3, -22, 6, 22, 2, s.body);
    p.rect(-3, -8, 6, 8, 1, dark(s.body, 0.3), true);
    var pulse = 1 + 0.2 * sin(s.t * 12);
    p.disc(0, -26, 7 * pulse, "rgba(255,120,80,0.45)", true);
    p.shape(starPoints(0, -26, 5 * pulse, 2.2 * pulse, s.t * 3), YELLOW);
    steam(p, 2, -34, s.t);
  });

  wearShape("life jacket", { hw: 24, h: 46, face: [0, -22, 8] }, ORANGE, function (p, s) {
    p.shape([-22, -44, -8, -46, -8, -30, 8, -30, 8, -46, 22, -44, 22, -4, -22, -4], s.body);
    p.rect(-22, -30, 44, 5, 1, dark(s.body, 0.3), true);
    p.rect(-22, -16, 44, 5, 1, dark(s.body, 0.3), true);
    p.disc(0, -24, 2.2, BLACK, true);
    p.disc(0, -10, 2.2, BLACK, true);
    p.rect(-18, -40, 8, 6, 1, light(s.body, 0.4), true);
  });

  wearShape("explorer hat", { hw: 26, h: 20, face: [0, -8, 5] }, TAN, function (p, s) {
    p.oval(0, -2, 26, 5, s.body);
    dome(p, 0, -3, 14, 16, s.body);
    p.rect(-14, -6, 28, 4, 1, dark(s.body, 0.35), true);
    p.oval(0, -2, 24, 3.5, dark(s.body, 0.12), true);
  });

  scenery("jungle", { hw: 110, h: 180, face: [0, -60, 9] }, "#2e7d4f", function (p, s) {
    var leaves = s.body;
    p.oval(0, -4, 110, 10, dark(leaves, 0.2));
    palm(p, -70, -4, 120, 0.4, "#8a6a4a", PALM);
    palm(p, 72, -4, 140, -0.3, "#8a6a4a", PALM);
    p.rect(-8, -80, 16, 80, 3, "#5d4037");
    p.disc(0, -112, 44, leaves);
    p.disc(-30, -92, 30, light(leaves, 0.15));
    p.disc(32, -96, 30, light(leaves, 0.15));
    p.disc(0, -150, 30, dark(leaves, 0.1));
    for (var i = 0; i < 4; i++) { var x = -90 + i * 60; leaf(p, x, -24, 18, 8, light(leaves, 0.25)); p.line([x - 14, -22, x + 14, -26], 1, dark(leaves, 0.3)); }
    p.line([-8, -120, -30, -60, -10, -30], 2.5, "#4e7d3a");
    p.disc(-10, -30, 3, RED, true);
  });

  scenery("swamp", { hw: 84, h: 64, face: [-46, -14, 8] }, MURK, function (p, s) {
    var murk = s.body;
    p.oval(0, -4, 84, 11, murk);
    p.rect(50, -58, 8, 54, 2, "#5d4037");
    p.line([54, -50, 70, -62], 3, "#5d4037");
    p.line([54, -44, 40, -58], 3, "#5d4037");
    for (var i = 0; i < 5; i++) { var x = -70 + i * 14; p.bar(x, -4, x + 2, -34 - (i % 2) * 8, 3, "#7c8f3a"); p.rect(x - 1, -40 - (i % 2) * 8, 5, 10, 2, "#5d4037"); }
    p.oval(-10, -6, 12, 5, light(murk, 0.3));
    p.oval(22, -4, 10, 4, light(murk, 0.3));
    for (var k = 0; k < 3; k++) { var rise = (s.t * 0.8 + k * 0.33) % 1; p.disc(-30 + k * 25, -6 - rise * 10, 2 + rise * 2, "rgba(220,235,200,0.7)", true); }
    p.disc(4, -8, 3, YELLOW, true); p.disc(12, -8, 3, YELLOW, true);
    p.disc(4, -8, 1.2, BLACK, true); p.disc(12, -8, 1.2, BLACK, true);
  });

  scenery("desert", { hw: 110, h: 72, face: [-40, -20, 9] }, SAND, function (p, s) {
    var sand = s.body;
    dome(p, -50, 0, 70, 30, dark(sand, 0.08));
    dome(p, 50, 0, 80, 40, sand);
    dome(p, -20, 0, 60, 22, light(sand, 0.15));
    p.line([-60, -18, 10, -22], 1, dark(sand, 0.2));
    p.bar(60, -8, 60, -60, 9, "#4f9a4a");
    p.bar(52, -30, 42, -30, 7, "#4f9a4a"); p.bar(42, -30, 42, -46, 7, "#4f9a4a");
    p.bar(68, -40, 78, -40, 7, "#4f9a4a"); p.bar(78, -40, 78, -52, 7, "#4f9a4a");
    p.disc(-86, -6, 6, GREY); p.disc(-74, -4, 4, GREY);
    p.disc(20, -14, 2, WHITE, true);
  });

  scenery("waterfall", { hw: 72, h: 150, face: [-46, -70, 9] }, "#4a90d9", function (p, s) {
    var rock = ROCK, water = s.body;
    p.oval(0, -4, 72, 12, water);
    p.shape([-72, 0, -72, -140, -40, -150, -26, -146, -26, -40, -40, 0], rock);
    p.shape([72, 0, 72, -140, 40, -150, 26, -146, 26, -40, 40, 0], rock);
    p.rect(-26, -146, 52, 142, 0, light(water, 0.1), true);
    for (var i = 0; i < 5; i++) { var y = -140 + ((s.t * 120 + i * 30) % 130); p.line([-18 + i * 9, y, -18 + i * 9, y + 18], 2, WHITE); }
    p.oval(0, -8, 30, 6, WHITE, true);
    steam(p, -10, -16, s.t); steam(p, 12, -14, s.t + 1);
    p.disc(-56, -146, 10, "#43a047"); p.disc(56, -146, 10, "#43a047");
    ripples(p, 60, -4, s.t, 3);
  });

  scenery("cliff", { hw: 72, h: 140, face: [20, -70, 10], seat: 138 }, ROCK, function (p, s) {
    var rock = s.body;
    p.shape([-72, 0, -60, -60, -66, -100, -50, -138, 72, -138, 72, 0], rock);
    p.shape([-54, -138, 72, -138, 72, -132, -50, -130], "#43a047");
    p.line([-40, -40, 40, -44], 1.5, dark(rock, 0.3));
    p.line([-30, -80, 50, -86], 1.5, dark(rock, 0.3));
    p.line([-46, -112, 20, -116], 1.5, dark(rock, 0.3));
    p.rect(-60, -62, 30, 5, 2, dark(rock, 0.15));
    p.disc(50, -126, 4, GREY, true);
    p.disc(-58, -4, 5, GREY); p.disc(-46, -3, 3.5, GREY);
  });

  scenery("canyon", { hw: 110, h: 120, face: [-60, -60, 10] }, "#d2844a", function (p, s) {
    var rock = s.body;
    p.shape([-110, 0, -110, -110, -70, -120, -40, -100, -30, -60, -36, 0], rock);
    p.shape([110, 0, 110, -110, 70, -118, 42, -96, 30, -60, 36, 0], rock);
    for (var i = 0; i < 4; i++) { var y = -20 - i * 24; p.line([-100, y, -40, y - 4], 2, dark(rock, 0.2)); p.line([40, y - 4, 100, y], 2, dark(rock, 0.2)); }
    p.shape([-36, 0, -30, -60, 30, -60, 36, 0], "#f1d89a");
    p.line([-24, -30, 24, -30], 1, "#5a9bd5");
    p.disc(0, -72, 2, BLACK, true);
  });

  scenery("glacier", { hw: 110, h: 110, face: [0, -50, 10], seat: 108 }, ICE, function (p, s) {
    var ice = s.body;
    p.shape([-110, 0, -100, -40, -70, -70, -40, -60, -10, -108, 30, -80, 60, -96, 90, -50, 110, 0], ice);
    p.shape([-40, -60, -10, -108, 30, -80, 10, -40], light(ice, 0.4), true);
    p.line([-60, -30, -30, -50, -20, -20], 1.5, "#7fb2d8");
    p.line([40, -40, 60, -70], 1.5, "#7fb2d8");
    p.line([-96, -36, -70, -20], 1.2, "#7fb2d8");
    p.disc(-10, -90, 3, WHITE, true);
  });

  scenery("iceberg", { hw: 72, h: 110, face: [0, -52, 9], seat: 100 }, ICE, function (p, s) {
    var ice = s.body;
    p.oval(0, -4, 76, 10, WATER);
    p.shape([-60, -6, -50, -50, -20, -70, -8, -104, 20, -80, 40, -90, 60, -6], ice);
    p.shape([-8, -104, 20, -80, 10, -50, -14, -60], light(ice, 0.45), true);
    p.line([-30, -30, -10, -50], 1.4, "#7fb2d8");
    p.line([30, -40, 44, -70], 1.4, "#7fb2d8");
    ripples(p, 66, -4, s.t, 3);
  });

  scenery("shipwreck", { hw: 100, h: 112, face: [-50, -40, 9] }, WOOD, function (p, s) {
    var wood = s.body;
    dome(p, 0, 0, 100, 12, SAND);
    p.shape([-90, -20, -70, -60, 60, -70, 90, -30, 80, -10, -60, -4], wood);
    p.rect(-50, -58, 100, 6, 2, dark(wood, 0.3), true);
    p.rect(-40, -40, 12, 14, 3, BLACK);
    p.rect(14, -44, 12, 14, 3, BLACK);
    p.bar(10, -66, 0, -110, 6, dark(wood, 0.2));
    p.line([0, -110, -6, -120], 3, dark(wood, 0.2));
    p.shape([2, -104, 2, -74, -40, -70, -24, -92], "#e8e2d2");
    p.line([-30, -34, -10, -50, -22, -64], 1.6, dark(wood, 0.5));
    p.line([-76, -40, 30, -50], 1.2, dark(wood, 0.5));
    p.disc(-80, -6, 5, GREY); p.disc(70, -8, 4, "#e8c7b0");
  });

  scenery("campsite", { hw: 92, h: 72, face: [-50, -30, 8] }, "#5aa05a", function (p, s) {
    p.oval(0, -3, 92, 12, s.body);
    p.shape([-80, -4, -44, -62, -8, -4], ORANGE);
    p.shape([-52, -4, -44, -40, -36, -4], dark(ORANGE, 0.45));
    p.line([-44, -62, -44, -72], 2, WOOD);
    p.bar(30, -8, 70, -14, 8, WOOD);
    for (var i = 0; i < 5; i++) { var a = i / 5 * TAU; p.disc(16 + cos(a) * 14, -4 + sin(a) * 2, 3.5, GREY); }
    p.bar(6, -4, 26, -10, 5, WOOD); p.bar(6, -10, 26, -4, 5, dark(WOOD, 0.15));
    flames(p, 16, -10, s.t, 0.6);
    steam(p, 18, -34, s.t);
  });

  scenery("lighthouse", { hw: 44, h: 176, face: [0, -72, 9] }, WHITE, function (p, s) {
    var wall = s.col.wall || s.body, stripe = s.col.roof || RED, door = s.col.door || NAVY;
    var lit = s.st.lit || (s.e && s.e.night);
    if (lit && s.e && s.e.night) {
      var sweep = sin(s.t * 0.8) * 0.9;
      for (var side = -1; side <= 1; side += 2) {
        var a = side > 0 ? sweep : PI - sweep;
        p.shape([0, -156, cos(a - 0.12) * 190, -156 + sin(a - 0.12) * 190 * 0.35, cos(a + 0.12) * 190, -156 + sin(a + 0.12) * 190 * 0.35], "rgba(255,245,160,0.35)", true);
      }
    }
    p.shape([-34, 0, -24, -136, 24, -136, 34, 0], wall);
    for (var i = 0; i < 3; i++) { var y = -30 - i * 40, w = 34 - (30 + i * 40) * 0.07; p.shape([-w, y, -w + 1.2, y - 14, w - 1.2, y - 14, w, y], stripe, true); }
    p.rect(-30, -140, 60, 6, 2, dark(wall, 0.25));
    p.rect(-18, -164, 36, 24, 3, lit ? "#fff3a8" : "#d6ecf7");
    p.bar(-18, -164, -18, -140, 2.5, dark(wall, 0.4));
    p.bar(18, -164, 18, -140, 2.5, dark(wall, 0.4));
    p.bar(0, -164, 0, -140, 2.5, dark(wall, 0.4));
    if (lit) p.disc(0, -152, 6, YELLOW, true);
    p.shape([-22, -164, 0, -176, 22, -164], stripe);
    doorway(p, 0, 20, 36, door, s.st.open);
    win(p, -6, -90, 12, 12, s.st.lit);
  });

  scenery("ruins", { hw: 92, h: 104, face: [0, -40, 9] }, "#a8a39a", function (p, s) {
    var stone = s.body;
    p.rect(-92, -14, 184, 14, 3, dark(stone, 0.1));
    var cols = [-70, 90, -36, 50, 4, 100, 40, 30, 72, 70];
    for (var i = 0; i < cols.length; i += 2) {
      var x = cols[i], h = cols[i + 1];
      p.rect(x - 9, -14 - h, 18, h, 2, stone);
      p.line([x - 4, -20, x - 4, -14 - h + 6], 1, dark(stone, 0.2));
      p.line([x + 4, -20, x + 4, -14 - h + 6], 1, dark(stone, 0.2));
      p.shape([x - 9, -14 - h, x - 4, -14 - h - 6, x + 6, -14 - h - 3, x + 9, -14 - h], dark(stone, 0.15));
    }
    p.rect(-80, -112, 50, 10, 2, stone);
    p.shape([-20, -14, 36, -24, 40, -14], dark(stone, 0.15));
    p.line([72, -84, 80, -50, 70, -20], 2, "#4e7d3a");
    p.line([-70, -104, -62, -70], 2, "#4e7d3a");
    leaf(p, 78, -56, 6, 3, "#4e7d3a");
  });

  scenery("temple", { hw: 92, h: 124, face: [0, -60, 10] }, "#efe3c2", function (p, s) {
    var wall = s.col.wall || s.body, roof = s.col.roof || GOLD, door = s.col.door || BROWN;
    p.rect(-92, -12, 184, 12, 2, dark(wall, 0.15));
    p.rect(-84, -22, 168, 10, 2, dark(wall, 0.08));
    p.rect(-74, -92, 148, 70, 2, dark(wall, 0.2), true);
    for (var i = -3; i <= 3; i++) { if (i === 0) continue; var x = i * 22; p.rect(x - 7, -92, 14, 70, 2, wall); p.rect(x - 9, -94, 18, 5, 1, wall); }
    p.rect(-78, -100, 156, 8, 2, wall);
    p.shape([-84, -100, 0, -124, 84, -100], roof);
    p.disc(0, -108, 5, dark(roof, 0.3), true);
    doorway(p, 0, 26, 46, door, s.st.open);
  });

  scenery("pyramid", { hw: 110, h: 130, face: [0, -50, 10] }, "#d8b876", function (p, s) {
    var sand = s.body;
    p.shape([-110, 0, 0, -130, 110, 0], sand);
    p.shape([0, -130, 110, 0, 0, 0], dark(sand, 0.15), true);
    for (var i = 1; i < 6; i++) { var y = -i * 20, w = 110 * (1 - i / 6.5); p.line([-w, y, w, y], 1, dark(sand, 0.25)); }
    p.shape([-14, 0, 0, -26, 14, 0], "#3e2b22");
    p.shape([-6, -130, 0, -138, 6, -130], GOLD);
  });

  scenery("rope bridge", { hw: 100, h: 72, face: [0, -30, 8] }, "#c9a66b", function (p, s) {
    var plank = s.body, rope = "#7a5a2a";
    p.rect(-100, -64, 12, 64, 3, WOOD);
    p.rect(88, -64, 12, 64, 3, WOOD);
    p.rect(-98, -30, 10, 30, 2, dark(WOOD, 0.2), true);
    p.rect(88, -30, 10, 30, 2, dark(WOOD, 0.2), true);
    var sway = sin(s.t * 1.2) * 2;
    for (var i = 0; i < 9; i++) {
      var k = (i - 4) / 4, x = k * 80, y = -22 + 14 * k * k + sway * (1 - k * k);
      p.rect(x - 7, y - 3, 14, 6, 1, plank);
      p.line([x, y - 3, x, y - 34 + 10 * k * k], 1, rope);
    }
    p.line(curve(0, -8 + sway, 88, 14, PI, TAU, 16), 2.2, rope);
    p.line(curve(0, 12 + sway, 88, 36, PI, TAU, 16), 2.2, rope);
    p.line([-94, -58, -88, -22], 1.6, rope);
    p.line([94, -58, 88, -22], 1.6, rope);
  });

  scenery("quicksand", { hw: 56, h: 18, face: [0, -7, 5] }, "#cbb47a", function (p, s) {
    var sand = s.body;
    p.oval(0, -4, 56, 10, dark(sand, 0.1));
    p.oval(0, -4, 44, 7, sand, true);
    for (var i = 0; i < 4; i++) {
      var k = (s.t * 0.5 + i * 0.25) % 1, x = -30 + i * 20;
      p.arc(x, -4, 3 + k * 6, 0, TAU, 1, "rgba(120,100,60," + (0.6 * (1 - k)).toFixed(2) + ")");
    }
    p.bar(48, -4, 50, -28, 2.5, WOOD);
    p.rect(42, -40, 18, 12, 2, CREAM);
    p.rect(50, -37, 2.4, 5, 0, RED, true);
    p.disc(51.2, -30.5, 1.3, RED, true);
  });

  scenery("oasis", { hw: 72, h: 104, face: [-30, -14, 8] }, "#4a90d9", function (p, s) {
    p.oval(0, -3, 72, 10, SAND);
    p.oval(-10, -4, 46, 7, s.body);
    p.oval(-10, -4, 36, 4.5, light(s.body, 0.3), true);
    palm(p, 40, -4, 90, -0.3, "#a9764a", PALM);
    p.bar(-60, -6, -60, -20, 3, "#7c8f3a");
    p.bar(-54, -6, -52, -16, 3, "#7c8f3a");
    ripples(p, 40, -4, s.t, 3);
  });

  // ---------- Building and game worlds (word pack 4, D66) ----------
  var LIME = "#8bd346", STONE = "#8d8d8d", DIRT = "#8a5a2b", GRASS = "#6fbf3a", PIXEL = "#5ad2ff";

  // a cube seen a little from above: front face, lighter top face, darker
  // right side, with a grid of pixels on the front; broken ones crack
  function cube(p, s, half, frontCol, topCol, sideCol) {
    var d = half * 0.45;
    p.shape([-half, -half * 2, -half + d, -half * 2 - d, half + d, -half * 2 - d, half, -half * 2], topCol || light(frontCol, 0.3));
    p.shape([half, -half * 2, half + d, -half * 2 - d, half + d, -d, half, 0], sideCol || dark(frontCol, 0.3));
    p.rect(-half, -half * 2, half * 2, half * 2, 0, frontCol);
    var step = half / 2;
    for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) {
      if ((i + j) % 3 === 0) p.rect(-half + i * step + 1, -half * 2 + j * step + 1, step - 2, step - 2, 0, (i * 7 + j) % 2 ? dark(frontCol, 0.08) : light(frontCol, 0.1), true);
    }
    if (s.st.broken) {
      p.line([-half * 0.6, -half * 2, -half * 0.2, -half * 1.2, half * 0.3, -half * 1.0, 0, -half * 0.3], 2, dark(frontCol, 0.6));
      p.line([-half * 0.2, -half * 1.2, half * 0.5, -half * 1.7], 1.5, dark(frontCol, 0.6));
    }
  }
  function blockKind(kind, colour, topCol, extraDraw) {
    thing(kind, { hw: 22, h: 44, face: [0, -24, 6] }, colour, function (p, s) {
      cube(p, s, 20, s.body, topCol || light(s.body, 0.3));
      if (extraDraw) extraDraw(p, s);
    });
  }
  blockKind("block", "#c9a66b");
  blockKind("dirt block", DIRT, GRASS);
  blockKind("stone block", STONE);
  blockKind("wood block", "#a9764a");
  thing("glass block", { hw: 22, h: 44, face: [0, -24, 6] }, "#bfe6ff", function (p, s) {
    cube(p, s, 20, s.body, light(s.body, 0.3));
    p.line([-14, -36, -6, -36, -14, -28], 2.5, WHITE);
    p.line([8, -14, 14, -14, 14, -8], 2, WHITE);
  });
  blockKind("gold block", GOLD, null, function (p, s) { sparkles(p, 0, -22, 20, s.t, WHITE, 3); });
  blockKind("ore", STONE, null, function (p, s) {
    var gem = s.st.smelted ? SILVER : PIXEL;
    p.rect(-14, -32, 7, 7, 1, gem, true); p.rect(4, -26, 7, 7, 1, gem, true); p.rect(-6, -14, 7, 7, 1, gem, true); p.rect(10, -40, 6, 6, 1, gem, true);
  });

  thing("diamond", { hw: 14, h: 26, face: [0, -14, 5] }, PIXEL, function (p, s) {
    p.shape([-13, -17, -7, -26, 7, -26, 13, -17, 0, 0], s.body);
    p.shape([-7, -26, 7, -26, 0, -17], light(s.body, 0.4), true);
    p.line([-13, -17, 13, -17], 1.2, light(s.body, 0.5));
    sparkles(p, 0, -14, 14, s.t, WHITE, 2);
  });
  thing("iron", { hw: 16, h: 14, face: [0, -7, 4] }, SILVER, function (p, s) {
    p.shape([-16, 0, -12, -14, 12, -14, 16, 0], s.body);
    p.shape([-12, -14, 12, -14, 10, -10, -10, -10], light(s.body, 0.3), true);
  });
  thing("coal", { hw: 13, h: 20, face: [0, -10, 4] }, "#2b2b2b", function (p, s) {
    p.shape([-13, -4, -10, -16, -2, -20, 8, -18, 13, -8, 9, 0, -8, 0], s.body);
    p.rect(-6, -14, 4, 4, 0, "#555", true); p.rect(3, -10, 3, 3, 0, "#555", true);
  });
  thing("torch", { hw: 8, h: 40, face: [0, -14, 4] }, "#a9764a", function (p, s) {
    p.rect(-4, -26, 8, 26, 1, s.body);
    p.rect(-5, -30, 10, 6, 1, "#3b2a1e");
    if (!s.st.out) { flames(p, 0, -30, s.t, 0.5); p.disc(0, -32, 14, "rgba(255,210,90,0.18)", true); }
    else steam(p, 0, -32, s.t, 2);
  });
  thing("crafting table", { hw: 26, h: 44, face: [0, -24, 6] }, "#a9764a", function (p, s) {
    cube(p, s, 24, s.body, "#c9a66b");
    p.rect(-18, -44, 36, 2, 0, "#3b2a1e", true);
    p.rect(-14, -32, 10, 10, 1, GREY, true); p.rect(4, -32, 10, 10, 1, "#6b4a2b", true);
    p.rect(-14, -18, 10, 10, 1, "#6b4a2b", true); p.rect(4, -18, 10, 10, 1, GREY, true);
    p.line([-24, -24, 24, -24], 1.5, dark(s.body, 0.4)); p.line([0, -48, 0, 0], 1.5, dark(s.body, 0.4));
  });
  thing("furnace", { hw: 24, h: 48, face: [0, -40, 5] }, STONE, function (p, s) {
    cube(p, s, 22, s.body, light(s.body, 0.2));
    p.rect(-14, -30, 28, 12, 1, "#333");
    if (s.st.lit) { flames(p, 0, -19, s.t, 0.45); p.disc(0, -24, 20, "rgba(255,140,40,0.2)", true); }
    p.rect(-14, -14, 28, 10, 1, dark(s.body, 0.4));
    if (s.st.lit) steam(p, 10, -50, s.t, 3);
  });
  thing("anvil", { hw: 22, h: 30, face: [0, -24, 5] }, "#3a3a3a", function (p, s) {
    p.rect(-14, -8, 28, 8, 1, s.body);
    p.rect(-8, -18, 16, 10, 0, dark(s.body, 0.1));
    p.shape([-22, -30, 22, -30, 22, -20, 0, -18, -14, -20], s.body);
    p.shape([-22, -30, -14, -30, -14, -26, -22, -24], light(s.body, 0.5), true);
  });
  thing("storage chest", { hw: 26, h: 34, face: [0, -14, 6] }, "#a9764a", function (p, s) {
    var wood = s.body, band = "#4a4a4a";
    if (s.st.open) {
      p.rect(-26, -50, 52, 16, 2, dark(wood, 0.3));
      p.rect(-20, -30, 40, 4, 1, GOLD, true); p.rect(-12, -36, 6, 6, 1, PIXEL, true); p.rect(6, -34, 6, 6, 1, RED, true);
    } else p.rect(-26, -34, 52, 12, 2, dark(wood, 0.15));
    p.rect(-26, -22, 52, 22, 2, wood);
    p.rect(-26, -24, 52, 3, 0, band, true);
    p.rect(-5, -26, 10, 8, 1, band);
    p.rect(-2, -24, 4, 4, 0, GOLD, true);
  });
  thing("sign", { hw: 20, h: 44, face: [0, -34, 5] }, "#a9764a", function (p, s) {
    p.rect(-3, -22, 6, 22, 1, dark(s.body, 0.2));
    p.rect(-20, -44, 40, 22, 2, s.body);
    for (var i = 0; i < 3; i++) p.line([-14, -38 + i * 6, 2 + (i * 5) % 11, -38 + i * 6], 1.6, "#3b2a1e");
  });
  thing("lever", { hw: 12, h: 24, face: [0, -6, 3] }, STONE, function (p, s) {
    p.rect(-12, -8, 24, 8, 1, s.body);
    var on = s.st.on, tip = on ? 10 : -10;
    p.bar(0, -8, tip, -24, 3.5, "#6b4a2b");
    p.disc(tip, -24, 3.5, on ? RED : "#3b2a1e");
  });
  thing("pressure plate", { hw: 16, h: 6, face: [0, -3, 3] }, STONE, function (p, s) {
    p.rect(-16, -5, 32, 5, 1, s.body);
    p.rect(-12, -5, 24, 2, 0, light(s.body, 0.3), true);
  });
  thing("redstone", { hw: 14, h: 16, face: [0, -8, 4] }, "#d8322a", function (p, s) {
    p.shape([-14, -2, -8, -14, 0, -16, 8, -12, 14, -2, 8, 0, -8, 0], s.body);
    p.rect(-4, -10, 4, 4, 0, light(s.body, 0.4), true);
    p.disc(0, -8, 16 + 2 * sin(s.t * 4), "rgba(255,60,40," + (0.1 + 0.06 * sin(s.t * 4)).toFixed(2) + ")", true);
  });
  ride("minecart", { hw: 30, h: 28, face: [-14, -18, 5], seat: 16 }, STONE, function (p, s) {
    p.shape([-30, -28, 30, -28, 24, -8, -24, -8], s.body);
    p.rect(-24, -26, 48, 4, 0, light(s.body, 0.3), true);
    p.rect(-26, -20, 52, 3, 0, dark(s.body, 0.3), true);
    p.disc(-16, -5, 5, BLACK); p.disc(16, -5, 5, BLACK);
    p.disc(-16, -5, 2, GREY, true); p.disc(16, -5, 2, GREY, true);
  });
  scenery("rail", { hw: 70, h: 8, face: [0, -4, 3] }, STONE, function (p, s) {
    for (var i = -60; i <= 60; i += 20) p.rect(i - 5, -6, 10, 6, 0, "#7a5230", true);
    p.rect(-70, -7, 140, 2.5, 0, s.body, true);
    p.rect(-70, -3, 140, 2.5, 0, s.body, true);
  });
  wearShape("elytra wings", { hw: 30, h: 36, face: [0, -18, 6] }, "#6f6a7a", function (p, s) {
    var flap = sin(s.t * 6) * 4;
    p.shape([0, -30, -30, -36 + flap, -26, -10, -4, -2], s.body);
    p.shape([0, -30, 30, -36 + flap, 26, -10, 4, -2], s.body);
    p.line([-4, -24, -22, -30 + flap], 1.2, light(s.body, 0.4)); p.line([4, -24, 22, -30 + flap], 1.2, light(s.body, 0.4));
  });
  thing("axe", { hw: 14, h: 40, face: [0, -30, 4] }, STONE, function (p, s) {
    p.bar(4, 0, -4, -36, 4, "#6b4a2b");
    p.shape([-4, -40, -16, -36, -16, -22, -4, -22, 2, -32], s.body);
    p.line([-16, -36, -16, -22], 1.2, light(s.body, 0.5));
  });
  thing("arrow", { hw: 22, h: 10, face: [-14, -5, 3] }, "#a9764a", function (p, s) {
    p.bar(-22, -5, 12, -5, 2.5, s.body);
    p.shape([12, -10, 22, -5, 12, 0], GREY);
    p.shape([-22, -5, -16, -10, -12, -5, -16, 0], WHITE);
  });
  thing("tnt", { hw: 20, h: 40, face: [0, -24, 5] }, "#d8322a", function (p, s) {
    cube(p, s, 18, s.body, light(s.body, 0.25));
    p.rect(-18, -24, 36, 8, 0, CREAM, true);
    p.line([-11, -22, -11, -18], 2, BLACK); p.line([-13, -22, -9, -22], 2, BLACK);
    p.line([-2, -22, -2, -18, 2, -22, 2, -18], 1.6, BLACK);
    p.line([9, -22, 9, -18], 2, BLACK); p.line([7, -22, 11, -22], 2, BLACK);
    if (s.st.lit) { p.bar(0, -44, 4, -52, 1.5, "#3b2a1e"); p.shape(starPoints(4 + sin(s.t * 20) * 2, -54, 5, 2), YELLOW, true); p.disc(4, -54, 2.5, ORANGE, true); }
  });
  thing("firework", { hw: 10, h: 40, face: [0, -24, 4] }, "#d8322a", function (p, s) {
    p.bar(2, 0, 2, -22, 1.5, "#6b4a2b");
    p.rect(-6, -34, 12, 22, 2, s.body);
    p.shape([-6, -34, 0, -40, 6, -34], light(s.body, 0.3));
    p.rect(-6, -26, 12, 4, 0, CREAM, true);
    sparkles(p, 0, -36, 8, s.t, YELLOW, 2);
  });
  thing("potato", { hw: 13, h: 18, face: [0, -9, 4] }, "#c7a46a", function (p, s) {
    p.oval(0, -9, 13, 9, s.body);
    p.disc(-5, -12, 1.4, dark(s.body, 0.3), true); p.disc(5, -7, 1.4, dark(s.body, 0.3), true); p.disc(2, -13, 1.2, dark(s.body, 0.3), true);
  });
  thing("pumpkin", { hw: 18, h: 30, face: [0, -14, 6] }, ORANGE, function (p, s) {
    p.oval(0, -14, 18, 14, s.body);
    p.oval(-8, -14, 7, 13, dark(s.body, 0.08), true); p.oval(8, -14, 7, 13, dark(s.body, 0.08), true);
    p.rect(-2, -32, 5, 6, 1, "#5a7a2b");
    p.shape([-9, -20, -4, -14, -12, -14], BLACK, true); p.shape([9, -20, 12, -14, 4, -14], BLACK, true);
    p.shape([-8, -8, 8, -8, 5, -3, 2, -6, -2, -6, -5, -3], BLACK, true);
  });
  thing("power-up", { hw: 14, h: 26, face: [0, -8, 4] }, GOLD, function (p, s) {
    var bob = sin(s.t * 4) * 2;
    dome(p, 0, -12 + bob, 14, 14, RED);
    p.disc(-6, -18 + bob, 3, WHITE, true); p.disc(5, -20 + bob, 3, WHITE, true); p.disc(0, -14 + bob, 2.4, WHITE, true);
    p.rect(-8, -12 + bob, 16, 12, 2, CREAM);
    sparkles(p, 0, -14, 16, s.t, s.body, 2);
  });
  function pixelHeart(p, x, y, size, colour) {
    var u = size / 6;
    var cells = [1, 0, 2, 0, 4, 0, 5, 0, 0, 1, 1, 1, 2, 1, 3, 1, 4, 1, 5, 1, 6, 1, 0, 2, 1, 2, 2, 2, 3, 2, 4, 2, 5, 2, 6, 2, 1, 3, 2, 3, 3, 3, 4, 3, 5, 3, 2, 4, 3, 4, 4, 4, 3, 5];
    for (var i = 0; i < cells.length; i += 2) p.rect(x + (cells[i] - 3.5) * u, y + cells[i + 1] * u, u + 0.4, u + 0.4, 0, colour, true);
    p.rect(x - 2.5 * u, y + u, u, u, 0, light(colour, 0.5), true);
  }
  thing("heart", { hw: 14, h: 24, face: [0, -14, 4] }, "#e8323c", function (p, s) {
    var beat = 1 + 0.06 * Math.max(0, sin(s.t * 6));
    pixelHeart(p, 0, -24 * beat, 24 * beat, s.body);
  });
  thing("extra life", { hw: 16, h: 28, face: [0, -16, 4] }, "#3cb043", function (p, s) {
    var bob = sin(s.t * 3) * 2;
    pixelHeart(p, 0, -26 + bob, 22, s.body);
    p.rect(-7, -10 + bob, 14, 7, 1, WHITE, true);
    p.rect(-5, -8 + bob, 2, 3, 0, s.body, true); p.rect(-1, -8 + bob, 2, 3, 0, s.body, true); p.rect(3, -8 + bob, 2, 3, 0, s.body, true);
  });
  thing("high score", { hw: 30, h: 40, face: [0, -34, 4] }, NAVY, function (p, s) {
    p.rect(-30, -40, 60, 40, 3, s.body);
    p.rect(-26, -36, 52, 10, 1, dark(s.body, 0.3), true);
    for (var i = 0; i < 5; i++) p.rect(-22 + i * 10, -34, 6, 6, 0, YELLOW, true);
    for (var j = 0; j < 3; j++) { p.rect(-24, -22 + j * 7, 18, 3, 0, LIME, true); p.rect(4, -22 + j * 7, 10 + (j * 7) % 12, 3, 0, WHITE, true); }
  });
  thing("controller", { hw: 20, h: 16, face: [0, -8, 3] }, "#2b2b2b", function (p, s) {
    p.shape([-20, -14, 20, -14, 20, -4, 14, 0, 6, -4, -6, -4, -14, 0, -20, -4], s.body);
    p.rect(-14, -9, 3, 7, 0, GREY, true); p.rect(-16, -7, 7, 3, 0, GREY, true);
    p.disc(10, -11, 1.8, RED, true); p.disc(14, -8, 1.8, GREEN, true); p.disc(10, -5, 1.8, BLUE, true); p.disc(6, -8, 1.8, YELLOW, true);
  });
  thing("console", { hw: 24, h: 28, face: [0, -22, 4] }, "#2b2b2b", function (p, s) {
    p.rect(-24, -12, 48, 12, 2, s.body);
    p.rect(-20, -9, 40, 2, 0, dark(s.body, 0.4), true);
    p.disc(16, -6, 2, LIME, true);
    p.shape([-14, -12, 14, -12, 10, -24, -10, -24], GREY);
    p.disc(0, -18, 1.8, RED, true);
  });
  thing("computer", { hw: 26, h: 44, face: [0, -42, 4] }, SILVER, function (p, s) {
    p.rect(-22, -44, 44, 30, 2, s.body);
    p.rect(-19, -41, 38, 24, 1, "#1b2a44", true);
    for (var i = 0; i < 3; i++) p.rect(-16, -37 + i * 6, 10 + (i * 9) % 16, 3, 0, LIME, true);
    p.rect(-4, -14, 8, 6, 0, dark(s.body, 0.2));
    p.rect(-26, -8, 52, 6, 2, s.body);
    for (var k = 0; k < 8; k++) p.rect(-22 + k * 6, -6, 4, 2, 0, dark(s.body, 0.3), true);
  });
  wearShape("headset", { hw: 18, h: 22, face: [0, -12, 5] }, "#2b2b2b", function (p, s) {
    p.arc(0, -4, 16, PI, TAU, 4, s.body);
    p.rect(-20, -8, 8, 12, 3, s.body); p.rect(12, -8, 8, 12, 3, s.body);
    p.rect(-18, -6, 4, 8, 2, "#555", true); p.rect(14, -6, 4, 8, 2, "#555", true);
    p.line([12, 0, 8, 6, -2, 8], 2, s.body); p.disc(-3, 8, 2.5, "#555");
  });
  thing("cheat code", { hw: 22, h: 26, face: [0, -20, 4] }, CREAM, function (p, s) {
    p.rect(-22, -26, 44, 26, 2, s.body);
    p.rect(-18, -22, 10, 4, 0, GREY, true); p.rect(-6, -22, 6, 4, 0, GREY, true); p.rect(2, -22, 12, 4, 0, GREY, true);
    p.rect(-18, -15, 6, 4, 0, RED, true); p.rect(-10, -15, 6, 4, 0, BLUE, true); p.rect(-2, -15, 6, 4, 0, GREEN, true); p.rect(6, -15, 6, 4, 0, YELLOW, true);
    p.rect(-18, -8, 30, 4, 0, GREY, true);
  });
  thing("glitch", { hw: 18, h: 30, face: [0, -16, 4] }, "#8e44ad", function (p, s) {
    for (var i = 0; i < 7; i++) {
      var j = Math.floor(s.t * 9 + i * 3.1) % 5, x = -18 + ((i * 13 + j * 7) % 30), y = -30 + ((i * 11 + j * 5) % 26);
      p.rect(x, y, 6 + (j % 3) * 2, 4, 0, [s.body, PIXEL, PINK, LIME][(i + j) % 4], true);
    }
  });

  // ---------- Building and game worlds: creatures without limbs ----------
  thing("creeper", { hw: 14, h: 56, face: [0, -44, 7] }, "#3ca53c", function (p, s) {
    var green = s.body, flash = s.st.fuse && Math.sin(s.t * 24) > 0;
    var col = flash ? WHITE : green;
    var squash = s.st.fuse ? 1 + 0.08 * Math.abs(sin(s.t * 16)) : 1;
    p.rect(-14, -8, 10, 8, 1, dark(col, 0.2)); p.rect(4, -8, 10, 8, 1, dark(col, 0.2));
    p.rect(-11 * squash, -46 * squash, 22 * squash, 38 * squash, 2, col);
    p.rect(-12 * squash, -58 * squash, 24 * squash, 22 * squash, 2, col);
    for (var i = 0; i < 6; i++) p.rect(-10 + (i * 7) % 20, -44 + (i * 11) % 34, 5, 5, 0, (i % 2 ? dark(col, 0.1) : light(col, 0.12)), true);
    // the face: two square eyes and a long sad mouth
    p.rect(-9, -54, 6, 6, 0, BLACK, true); p.rect(3, -54, 6, 6, 0, BLACK, true);
    p.rect(-4, -47, 8, 4, 0, BLACK, true); p.rect(-6, -44, 4, 6, 0, BLACK, true); p.rect(2, -44, 4, 6, 0, BLACK, true);
  });
  thing("slime", { hw: 20, h: 30, face: [0, -18, 6] }, LIME, function (p, s) {
    var wob = 1 + 0.05 * sin(s.t * 5), wobY = 1 - 0.05 * sin(s.t * 5);
    var half = 20 * wob, high = 30 * wobY;
    p.rect(-half, -high, half * 2, high, 4, "rgba(120,200,80,0.75)");
    p.rect(-half * 0.6, -high * 0.75, half * 1.2, high * 0.65, 3, s.body, true);
    p.rect(-half + 3, -high + 3, 6, 4, 1, "rgba(255,255,255,0.6)", true);
    p.rect(-7, -high * 0.6, 4, 4, 0, BLACK, true); p.rect(3, -high * 0.6, 4, 4, 0, BLACK, true);
    p.rect(-2, -high * 0.38, 4, 3, 0, BLACK, true);
  });
  thing("blaze", { hw: 16, h: 46, face: [0, -34, 6] }, ORANGE, function (p, s) {
    var bob = sin(s.t * 3) * 3;
    for (var i = 0; i < 6; i++) {
      var a = s.t * 3 + i * PI / 3, rx = 16, ry = 6;
      p.rect(cos(a) * rx - 3, -18 + bob + sin(a) * ry - 6, 6, 12, 1, i % 2 ? YELLOW : s.body, true);
    }
    p.rect(-9, -42 + bob, 18, 18, 2, YELLOW);
    p.rect(-6, -36 + bob, 4, 4, 0, BLACK, true); p.rect(2, -36 + bob, 4, 4, 0, BLACK, true);
    flames(p, 0, -42 + bob, s.t, 0.5);
    p.disc(0, -30 + bob, 24, "rgba(255,170,60,0.16)", true);
  });
  thing("monster in a box", { hw: 20, h: 40, face: [0, -52, 6] }, "#c9a66b", function (p, s) {
    var box = s.body;
    if (s.st.open) {
      p.rect(-20, -40, 40, 10, 1, dark(box, 0.2));
      var up = -40 + sin(s.t * 6) * 3;
      p.bar(0, up, 0, up - 10, 4, "#555");
      p.rect(-13, up - 34, 26, 26, 4, PURPLE);
      p.rect(-8, up - 27, 5, 5, 0, WHITE, true); p.rect(3, up - 27, 5, 5, 0, WHITE, true);
      p.rect(-7, up - 26, 3, 3, 0, BLACK, true); p.rect(4, up - 26, 3, 3, 0, BLACK, true);
      p.rect(-7, up - 16, 14, 5, 1, BLACK, true);
      p.shape([-7, up - 16, -4, up - 11, -1, up - 16], WHITE, true); p.shape([1, up - 16, 4, up - 11, 7, up - 16], WHITE, true);
    } else {
      p.rect(-20, -40, 40, 10, 1, dark(box, 0.2));
    }
    p.rect(-20, -30, 40, 30, 2, box);
    p.rect(-20, -16, 40, 3, 0, dark(box, 0.3), true);
    p.rect(-3, -22, 6, 6, 1, RED, true);
    p.line([-12, -10, 12, -10], 1.5, dark(box, 0.4));
  });

  // ---------- Building and game worlds: places ----------
  scenery("mine", { hw: 70, h: 70, face: [0, -36, 10] }, STONE, function (p, s) {
    p.shape([-70, 0, -60, -40, -30, -66, 30, -66, 60, -40, 70, 0], s.body);
    p.shape([-30, 0, -28, -34, -14, -48, 14, -48, 28, -34, 30, 0], "#2a2522");
    p.bar(-22, 0, -22, -36, 5, "#7a5230"); p.bar(22, 0, 22, -36, 5, "#7a5230"); p.bar(-26, -36, 26, -36, 5, "#7a5230");
    p.rect(-50, -30, 7, 7, 1, PIXEL, true); p.rect(44, -22, 6, 6, 1, GOLD, true); p.rect(-56, -14, 5, 5, 1, "#333", true);
    p.rect(-44, -60, 10, 30, 1, dark(s.body, 0.15), true); p.rect(36, -52, 8, 22, 1, dark(s.body, 0.15), true);
  });
  scenery("mineshaft", { hw: 50, h: 100, face: [0, -82, 8] }, "#7a5230", function (p, s) {
    p.rect(-40, -100, 80, 100, 2, "#3a322c");
    for (var i = 0; i < 5; i++) { p.bar(-44, -90 + i * 20, 44, -90 + i * 20, 5, s.body); }
    p.bar(-40, 0, -40, -100, 6, s.body); p.bar(40, 0, 40, -100, 6, s.body);
    p.rect(-14, -60, 28, 12, 1, "#5a4636", true);
    p.bar(-50, -100, 50, -100, 6, dark(s.body, 0.2));
    p.rect(-20, -40, 6, 6, 0, GOLD, true); p.rect(12, -24, 6, 6, 0, PIXEL, true);
    p.disc(0, -84, 3, YELLOW, true); p.disc(0, -84, 9, "rgba(255,220,100,0.2)", true);
  });
  scenery("village", { hw: 90, h: 70, face: [0, -30, 8] }, "#c9a66b", function (p, s) {
    var wall = s.body;
    [-60, 0, 58].forEach(function (x, i) {
      var h = 36 + i * 6, w = 40;
      p.rect(x - w / 2, -h, w, h, 1, i === 1 ? light(wall, 0.1) : wall);
      p.rect(x - w / 2 - 4, -h - 14, w + 8, 14, 1, i === 1 ? "#7a5230" : "#6b7683");
      p.rect(x - 6, -16, 12, 16, 1, "#3b2a1e");
      p.rect(x - w / 2 + 6, -h + 8, 8, 8, 0, PIXEL, true);
    });
    p.bar(-90, -2, 90, -2, 4, "#8a7a4a");
    p.rect(26, -30, 4, 30, 0, "#5a4636"); p.rect(24, -34, 10, 6, 1, YELLOW, true);
  });
  scenery("house of blocks", { hw: 56, h: 84, face: [0, -44, 10] }, "#c9a66b", function (p, s) {
    var wall = s.col.wall || s.body, roof = s.col.roof || RED, door = s.col.door || BROWN;
    p.rect(-52, -56, 104, 56, 1, wall);
    for (var i = 0; i < 4; i++) for (var j = 0; j < 7; j++) if ((i + j) % 2 === 0) p.rect(-52 + j * 14.9, -56 + i * 14, 14.9, 14, 0, dark(wall, 0.06), true);
    for (var r = 0; r < 2; r++) p.rect(-56 + r * 14, -84 + r * 14, 112 - r * 28, 14, 0, r ? roof : dark(roof, 0.1));
    doorway(p, 0, 26, 36, door, s.st.open);
    p.rect(-40, -44, 18, 18, 0, PIXEL, true); p.rect(22, -44, 18, 18, 0, PIXEL, true);
    p.line([-31, -44, -31, -26], 1.5, dark(wall, 0.4)); p.line([31, -44, 31, -26], 1.5, dark(wall, 0.4));
  });
  scenery("pixel castle", { hw: 76, h: 110, face: [0, -56, 12] }, STONE, function (p, s) {
    var stone = s.col.wall || s.body, roof = s.col.roof || NAVY, door = s.col.door || BROWN;
    p.rect(-76, -90, 32, 90, 0, stone); p.rect(44, -90, 32, 90, 0, stone);
    p.rect(-46, -66, 92, 66, 0, light(stone, 0.08));
    for (var i = 0; i < 3; i++) { p.rect(-76 + i * 12, -100, 8, 10, 0, stone, true); p.rect(48 + i * 12, -100, 8, 10, 0, stone, true); }
    for (var j = 0; j < 5; j++) p.rect(-44 + j * 20, -74, 10, 8, 0, stone, true);
    p.rect(-66, -110, 12, 20, 0, roof); p.rect(54, -110, 12, 20, 0, roof);
    p.shape([-60, -110, -60, -120, -48, -115], RED, true);
    for (var k = 0; k < 6; k++) for (var m = 0; m < 4; m++) if ((k + m) % 2) p.rect(-46 + k * 15.3, -66 + m * 16.5, 15.3, 16.5, 0, dark(stone, 0.06), true);
    doorway(p, 0, 30, 40, door, s.st.open);
    p.rect(-66, -70, 12, 14, 0, "#2a2a3a", true); p.rect(54, -70, 12, 14, 0, "#2a2a3a", true);
  });
  scenery("fire world", { hw: 90, h: 60, face: [0, -40, 8] }, "#b3301b", function (p, s) {
    p.rect(-90, -40, 180, 40, 0, "#4a1a12");
    for (var i = 0; i < 9; i++) p.rect(-90 + i * 20, -40 + (i % 3) * 4, 20, 10, 0, "#6b2a1e", true);
    p.oval(-30, -6, 50, 7, s.body); p.oval(-30, -6, 40, 4, "#ff7a3a", true);
    p.oval(50, -8, 30, 5, s.body);
    ripples(p, -30, -6, s.t, 2);
    flames(p, -50, -40, s.t, 0.6); flames(p, 60, -42, s.t, 0.5);
    p.rect(-6, -60, 12, 20, 0, "#3a1a12");
    p.disc(0, -20, 70, "rgba(255,90,30,0.08)", true);
  });
  scenery("void", { hw: 90, h: 70, face: [0, -40, 8] }, "#0e0b1a", function (p, s) {
    p.rect(-90, -70, 180, 70, 0, s.body);
    for (var i = 0; i < 12; i++) {
      var tw = 0.5 + 0.5 * sin(s.t * 3 + i * 1.9);
      p.rect(-84 + (i * 29) % 168, -66 + (i * 17) % 60, 2 + tw * 2, 2 + tw * 2, 0, "rgba(255,255,255," + (0.3 + 0.6 * tw).toFixed(2) + ")", true);
    }
    for (var j = 0; j < 5; j++) p.rect(-60 + j * 30, -8 + (j % 2) * 4, 20, 6, 0, "#2a2444", true);
  });
  scenery("snowy biome", { hw: 90, h: 70, face: [0, -30, 8] }, "#eef6fb", function (p, s) {
    p.rect(-90, -30, 180, 30, 0, s.body);
    for (var i = 0; i < 9; i++) p.rect(-90 + i * 20, -30, 20, 8, 0, i % 2 ? light(s.body, 0.1) : "#dbe9f3", true);
    for (var j = 0; j < 3; j++) {
      var x = -56 + j * 50, h = 46 - j * 6;
      p.bar(x, -30, x, -30 - h * 0.3, 4, "#5a4636");
      for (var k = 0; k < 3; k++) p.shape([x - 16 + k * 3, -30 - h * 0.3 - k * 12, x, -30 - h * 0.3 - k * 12 - 16, x + 16 - k * 3, -30 - h * 0.3 - k * 12], k % 2 ? "#2f6b3a" : "#3d8a4a");
      p.shape([x - 6, -30 - h * 0.3 - 40, x, -30 - h * 0.3 - 46, x + 6, -30 - h * 0.3 - 40], WHITE, true);
    }
    p.rect(40, -50, 16, 20, 2, "#9ad3f5", true); p.rect(58, -44, 14, 14, 2, "#bde3f7", true);
  });
  scenery("spawn point", { hw: 30, h: 40, face: [0, -34, 5] }, LIME, function (p, s) {
    var pulse = 0.5 + 0.5 * sin(s.t * 4);
    p.rect(-30, -6, 60, 6, 1, STONE);
    p.rect(-24, -10, 48, 4, 0, s.body, true);
    p.rect(-14, -24 - pulse * 4, 28, 14, 2, "rgba(140,220,80," + (0.25 + 0.3 * pulse).toFixed(2) + ")", true);
    p.disc(0, -26 - pulse * 4, 16 + pulse * 4, "rgba(140,220,80,0.18)", true);
    p.rect(-3, -40, 6, 30, 0, light(s.body, 0.3), true);
    p.rect(-10, -34, 20, 3, 0, light(s.body, 0.5), true);
  });
  scenery("checkpoint", { hw: 24, h: 70, face: [8, -40, 5] }, "#3cb043", function (p, s) {
    p.rect(-10, -4, 20, 4, 1, STONE);
    p.bar(-6, -4, -6, -70, 3, "#555");
    var wave = sin(s.t * 5) * 3;
    p.shape([-5, -70, 24, -62 + wave, 20, -52 + wave * 0.5, -5, -44], s.body);
    for (var i = 0; i < 3; i++) p.rect(0 + i * 7, -66 + i * 2, 5, 5, 0, WHITE, true);
    p.disc(-6, -72, 3, GOLD);
  });
  scenery("level", { hw: 80, h: 70, face: [0, -62, 7] }, "#4a90d9", function (p, s) {
    var ground = dark(s.body, 0.2);
    p.rect(-80, -14, 40, 14, 0, ground); p.rect(-20, -34, 40, 34, 0, ground); p.rect(40, -54, 40, 54, 0, ground);
    p.rect(-80, -14, 40, 4, 0, GRASS, true); p.rect(-20, -34, 40, 4, 0, GRASS, true); p.rect(40, -54, 40, 4, 0, GRASS, true);
    p.rect(-58, -40, 14, 14, 2, GOLD, true); p.rect(-4, -60, 14, 14, 2, GOLD, true);
    p.rect(-50, -32, 5, 7, 0, BLACK, true); p.rect(4, -52, 5, 7, 0, BLACK, true);
    p.bar(60, -54, 60, -70, 2, "#555"); p.shape([61, -70, 76, -66, 61, -62], RED);
  });
  scenery("game world", { hw: 96, h: 90, face: [0, -80, 7] }, GRASS, function (p, s) {
    p.rect(-96, -90, 192, 90, 4, "#1b2a44");
    p.rect(-90, -84, 180, 78, 2, "#8fd3ff", true);
    p.rect(-90, -30, 180, 24, 0, s.body, true);
    for (var i = 0; i < 9; i++) p.rect(-90 + i * 20, -30, 20, 6, 0, i % 2 ? dark(s.body, 0.08) : light(s.body, 0.1), true);
    p.rect(-60, -50, 20, 20, 0, "#c9a66b", true); p.rect(-40, -50, 20, 20, 0, "#c9a66b", true); p.rect(-50, -70, 20, 20, 0, "#c9a66b", true);
    p.rect(30, -48, 14, 18, 0, "#7a5230", true); p.rect(22, -70, 30, 24, 0, "#3d8a4a", true);
    p.rect(60, -78, 14, 10, 0, WHITE, true); p.rect(-20, -74, 18, 10, 0, WHITE, true);
    p.rect(70, -82, 10, 10, 0, YELLOW, true);
  });
  scenery("arena", { hw: 96, h: 60, face: [0, -30, 8] }, "#c9a66b", function (p, s) {
    p.rect(-96, -44, 192, 44, 2, STONE);
    for (var i = 0; i < 4; i++) p.rect(-96, -44 + i * 11, 192, 3, 0, dark(STONE, 0.15), true);
    p.rect(-80, -16, 160, 16, 1, s.body);
    for (var j = 0; j < 12; j++) p.rect(-90 + j * 15, -60, 10, 16, 0, j % 3 ? STONE : RED, true);
    p.bar(-70, -16, -70, -40, 3, "#555"); p.shape([-69, -40, -56, -36, -69, -32], BLUE);
    p.bar(70, -16, 70, -40, 3, "#555"); p.shape([71, -40, 84, -36, 71, -32], RED);
  });
  scenery("maze", { hw: 80, h: 60, face: [0, -30, 7] }, "#3d8a4a", function (p, s) {
    var hedge = s.body;
    p.rect(-80, -60, 160, 60, 2, "#c9b98a");
    p.rect(-80, -60, 160, 8, 0, hedge); p.rect(-80, -8, 160, 8, 0, hedge);
    p.rect(-80, -60, 8, 36, 0, hedge); p.rect(72, -32, 8, 32, 0, hedge);
    p.rect(-56, -44, 8, 36, 0, hedge); p.rect(-56, -44, 40, 8, 0, hedge);
    p.rect(-8, -60, 8, 28, 0, hedge); p.rect(-8, -32, 40, 8, 0, hedge);
    p.rect(24, -52, 40, 8, 0, hedge); p.rect(56, -52, 8, 20, 0, hedge);
    p.rect(-32, -24, 8, 16, 0, hedge); p.rect(8, -20, 40, 8, 0, hedge);
    p.rect(-6, -46, 6, 6, 0, GOLD, true);
  });
  thing("server", { hw: 22, h: 60, face: [0, -52, 5] }, "#2b2b2b", function (p, s) {
    p.rect(-22, -60, 44, 60, 2, s.body);
    for (var i = 0; i < 6; i++) {
      p.rect(-18, -56 + i * 9, 36, 7, 1, "#3d3d3d", true);
      p.rect(12, -54 + i * 9, 3, 3, 0, Math.sin(s.t * 7 + i * 2) > 0 ? LIME : "#1a3a1a", true);
      p.rect(-15, -54 + i * 9, 10, 3, 0, "#555", true);
    }
  });

  // ---------- Friends, family and school (word pack 5, D67): things ----------
  var CRAYON = [RED, ORANGE, YELLOW, GREEN, BLUE, PURPLE];
  function tinyStar(p, x, y, r, colour) { p.shape(starPoints(x, y, r, r * 0.45), colour, true); }

  thing("lunchbox", { hw: 22, h: 30, face: [0, -15, 6] }, RED, function (p, s) {
    p.rect(-22, -26, 44, 26, 4, s.body);
    p.rect(-22, -26, 44, 7, 3, dark(s.body, 0.2));
    p.arc(0, -26, 8, PI, TAU, 3, dark(s.body, 0.35));
    p.rect(-4, -21, 8, 6, 1, SILVER, true);
    if (s.st.open) { p.rect(-20, -40, 40, 16, 3, light(s.body, 0.15)); p.rect(-14, -22, 12, 8, 1, "#f1d9a4", true); p.disc(6, -18, 5, RED, true); }
  });
  thing("juice box", { hw: 11, h: 32, face: [0, -17, 5] }, PURPLE, function (p, s) {
    p.rect(-11, -30, 22, 30, 2, s.body);
    p.rect(-7, -22, 14, 12, 2, light(s.body, 0.35), true);
    p.disc(0, -16, 4.5, RED, true); p.oval(3, -20, 2.5, 1.5, LEAF, true);
    p.bar(6, -30, 10, -40, 2, WHITE); p.disc(10, -40, 1.6, WHITE, true);
  });
  thing("pencil case", { hw: 24, h: 14, face: [0, -7, 5] }, BLUE, function (p, s) {
    p.rect(-24, -14, 48, 14, 5, s.body);
    p.bar(-22, -10, 22, -10, 1.6, dark(s.body, 0.3));
    p.rect(14, -13, 5, 4, 1, SILVER, true);
    if (s.st.open) for (var i = 0; i < 4; i++) p.bar(-14 + i * 8, -14, -12 + i * 8, -30, 3, CRAYON[i]);
  });
  thing("crayons", { hw: 18, h: 30, face: [0, -15, 5] }, YELLOW, function (p, s) {
    p.rect(-18, -20, 36, 20, 2, s.body);
    p.rect(-18, -20, 36, 5, 1, GREEN, true);
    for (var i = 0; i < 6; i++) { var x = -14 + i * 5.6; p.bar(x, -20, x, -29, 3.6, CRAYON[i]); p.shape([x - 1.8, -29, x + 1.8, -29, x, -33], CRAYON[i], true); }
  });
  thing("glue", { hw: 9, h: 30, face: [0, -15, 5] }, WHITE, function (p, s) {
    p.rect(-8, -24, 16, 24, 4, s.body);
    p.rect(-6, -18, 12, 10, 1, ORANGE, true);
    p.shape([-5, -24, 5, -24, 3, -30, -3, -30], ORANGE);
    p.rect(-1.5, -33, 3, 4, 1, ORANGE, true);
    if (s.st.sticky || (s.e && s.e.state && s.e.state.sticky)) p.disc(0, -1, 3, light(WHITE, 0.1), true);
  });
  thing("scissors", { hw: 14, h: 30, face: [0, -16, 5] }, RED, function (p, s) {
    var o = s.st.open ? 0.5 : 0.18;
    p.oval(-6, -6, 6, 4.5, s.body); p.oval(6, -6, 6, 4.5, s.body);
    p.oval(-6, -6, 3, 2, "#f6f6f6", true); p.oval(6, -6, 3, 2, "#f6f6f6", true);
    p.bar(-4, -10, -4 + sin(o) * 12, -30, 3, SILVER); p.bar(4, -10, 4 - sin(o) * 12, -30, 3, SILVER);
    p.disc(0, -13, 1.6, BLACK, true);
  });
  thing("ruler", { hw: 26, h: 8, face: [0, -4, 3] }, YELLOW, function (p, s) {
    p.rect(-26, -8, 52, 8, 1, s.body);
    for (var i = -24; i <= 24; i += 4) p.bar(i, -8, i, i % 12 === 0 ? -3 : -5.5, 1, dark(s.body, 0.5));
  });
  thing("notebook", { hw: 16, h: 24, face: [0, -12, 5] }, BLUE, function (p, s) {
    if (s.st.open) { p.rect(-26, -22, 52, 22, 2, WHITE); p.bar(0, -22, 0, 0, 1.5, dark(s.body, 0.2)); for (var i = 0; i < 4; i++) { p.bar(-22, -17 + i * 5, -4, -17 + i * 5, 1, SKY); p.bar(4, -17 + i * 5, 22, -17 + i * 5, 1, SKY); } return; }
    p.rect(-16, -24, 32, 24, 2, s.body);
    for (var j = 0; j < 5; j++) p.disc(-14, -21 + j * 4.5, 1.5, SILVER, true);
    p.rect(-6, -18, 16, 10, 1, WHITE, true);
  });
  thing("homework", { hw: 15, h: 22, face: [0, -11, 5] }, WHITE, function (p, s) {
    p.rect(-14, -22, 28, 22, 1, s.body);
    for (var i = 0; i < 4; i++) p.bar(-10, -18 + i * 4.5, 10, -18 + i * 4.5, 1, "#9aa5b1");
    p.bar(-10, -18, -4, -18, 1.6, BLUE); p.bar(-10, -13.5, 2, -13.5, 1.6, BLUE);
    p.bar(-20, -6, -14, -2, 3, YELLOW); p.shape([-21, -6, -19, -8, -17, -4, -19, -3], PINK, true);
  });
  thing("report card", { hw: 15, h: 22, face: [0, -11, 5] }, CREAM, function (p, s) {
    p.rect(-14, -22, 28, 22, 2, s.body);
    p.rect(-14, -22, 28, 5, 1, NAVY, true);
    for (var i = 0; i < 3; i++) { p.bar(-10, -13 + i * 4.5, 2, -13 + i * 4.5, 1, "#9aa5b1"); p.rect(5, -15 + i * 4.5, 5, 3, 0, i ? GREEN : GOLD, true); }
    if (s.st.open) tinyStar(p, 16, -20, 5, GOLD);
  });
  thing("gold star", { hw: 14, h: 28, face: [0, -14, 5] }, GOLD, function (p, s) {
    var wob = sin(s.t * 3) * 0.1;
    p.shape(starPoints(0, -14, 14 + wob * 4, 6.5), s.body);
    p.shape(starPoints(0, -14, 8, 3.6), light(s.body, 0.3), true);
    sparkles(p, 0, -14, 20, s.t, WHITE, 3);
  });
  thing("friendship bracelet", { hw: 12, h: 16, face: [0, -8, 4] }, PINK, function (p, s) {
    p.arc(0, -8, 10, 0, TAU, 3.5, s.body);
    for (var i = 0; i < 8; i++) { var a = i / 8 * TAU; p.disc(cos(a) * 10, -8 + sin(a) * 10, 2, CRAYON[i % 6], true); }
  });
  thing("card", { hw: 14, h: 24, face: [0, -12, 5] }, RED, function (p, s) {
    if (s.st.open) { p.rect(-26, -24, 26, 24, 1, light(s.body, 0.3)); p.rect(0, -24, 26, 24, 1, WHITE); for (var i = 0; i < 3; i++) p.bar(4, -17 + i * 5, 22, -17 + i * 5, 1, "#9aa5b1"); p.shape([-13, -12, -10, -16, -6, -12, -13, -5], RED, true); return; }
    p.rect(-14, -24, 28, 24, 2, s.body);
    p.shape([0, -8, -7, -15, -4, -19, 0, -16, 4, -19, 7, -15], light(s.body, 0.4), true);
    p.rect(-14, -24, 2, 24, 0, dark(s.body, 0.25), true);
  });
  thing("board game", { hw: 26, h: 10, face: [0, -5, 4] }, GREEN, function (p, s) {
    if (s.st.open) {
      p.rect(-30, -4, 60, 4, 1, dark(s.body, 0.3));
      for (var r = 0; r < 3; r++) for (var c = 0; c < 8; c++) p.rect(-28 + c * 7, -11 + r * 2.4, 7, 2.4, 0, (r + c) % 2 ? WHITE : s.body, true);
      p.disc(-20, -13, 2.5, RED, true); p.disc(10, -13, 2.5, BLUE, true); p.rect(22, -17, 5, 5, 1, WHITE); return;
    }
    p.rect(-26, -10, 52, 10, 2, s.body);
    p.rect(-24, -9, 48, 3, 1, light(s.body, 0.3), true);
    p.disc(-8, -5, 2, RED, true); p.disc(0, -5, 2, YELLOW, true); p.disc(8, -5, 2, BLUE, true);
  });
  thing("dice", { hw: 9, h: 18, face: [0, -9, 4] }, WHITE, function (p, s) {
    p.rect(-9, -18, 18, 18, 3, s.body);
    [[-4, -14], [4, -14], [0, -9], [-4, -4], [4, -4]].forEach(function (pip) { p.disc(pip[0], pip[1], 1.6, BLACK, true); });
  });
  thing("jump rope", { hw: 22, h: 34, face: [0, -17, 5] }, PINK, function (p, s) {
    var swing = sin(s.t * 6) * 4;
    p.rect(-22, -34, 6, 16, 2, s.body); p.rect(16, -34, 6, 16, 2, s.body);
    p.line([-19, -18, -14, -10 + swing, 0, -4 + swing, 14, -10 + swing, 19, -18], 2.2, "#ffffff");
    p.line([-19, -18, -14, -10 + swing, 0, -4 + swing, 14, -10 + swing, 19, -18], 1, dark(s.body, 0.2));
  });
  thing("chalk", { hw: 10, h: 8, face: [0, -4, 3] }, WHITE, function (p, s) {
    p.rect(-10, -7, 20, 6, 2, s.body);
    p.rect(-10, -7, 20, 2, 1, light(s.body, 0.1), true);
    p.disc(-12, -1, 1.5, "#e6e6e6", true);
  });
  ride("school bus", { hw: 70, h: 70, face: [50, -30, 8], seat: 68 }, YELLOW, function (p, s) {
    p.rect(-70, -66, 140, 56, 10, s.body);
    p.rect(-70, -40, 140, 4, 1, BLACK, true);
    for (var x = -62; x <= 20; x += 19) win(p, x, -60, 15, 18, s.st.lit);
    win(p, 44, -60, 22, 18, s.st.lit);
    if (s.st.open) p.rect(18, -36, 18, 26, 2, "#4a4f57");
    else { p.rect(18, -36, 18, 26, 2, dark(s.body, 0.12)); p.line([27, -35, 27, -11], 1.2, dark(s.body, 0.4)); }
    p.rect(-62, -36, 70, 6, 1, BLACK, true);
    p.rect(-58, -35, 62, 4, 0, dark(s.body, 0.15), true);
    p.rect(-14, -78, 28, 12, 3, RED); p.rect(-11, -75, 22, 6, 1, WHITE, true);
    p.rect(64, -24, 6, 8, 2, "#ffe082"); p.rect(-70, -24, 5, 8, 2, "#e0453a");
    p.disc(-44, -10, 12, BLACK); p.disc(-44, -10, 5, GREY, true);
    p.disc(44, -10, 12, BLACK); p.disc(44, -10, 5, GREY, true);
    p.rect(-66, -70, 10, 5, 1, RED, true); p.rect(56, -70, 10, 5, 1, RED, true);
  });
  thing("desk", { hw: 34, h: 50, face: [0, -30, 7] }, BROWN, function (p, s) {
    p.rect(-34, -50, 68, 7, 2, s.body);
    p.rect(-30, -43, 60, 10, 1, dark(s.body, 0.15));
    p.bar(-30, -33, -30, 0, 4, dark(s.body, 0.35)); p.bar(30, -33, 30, 0, 4, dark(s.body, 0.35));
    p.rect(-14, -54, 20, 5, 1, WHITE, true); p.bar(10, -58, 16, -50, 2.4, YELLOW);
  });
  function board(p, s, boardColour, markColour) {
    p.rect(-44, -80, 88, 60, 3, dark(s.body, 0.3));
    p.rect(-41, -77, 82, 54, 2, boardColour);
    p.bar(-44, -20, 44, -20, 4, dark(s.body, 0.3));
    p.bar(-30, -66, -4, -66, 2, markColour); p.bar(-30, -56, 14, -56, 2, markColour);
    p.bar(-30, -46, 2, -46, 2, markColour);
    p.disc(26, -62, 9, markColour); p.disc(26, -62, 6.5, boardColour, true);
    p.rect(-40, -20, 10, 3, 1, WHITE, true); p.rect(-26, -20, 10, 3, 1, RED, true);
    p.bar(-34, 0, -34, -20, 3, GREY); p.bar(34, 0, 34, -20, 3, GREY);
  }
  thing("whiteboard", { hw: 44, h: 80, face: [0, -40, 7] }, WHITE, function (p, s) { board(p, s, "#fbfbfb", BLUE); });
  thing("blackboard", { hw: 44, h: 80, face: [0, -40, 7] }, "#2f4f3a", function (p, s) { board(p, s, s.body, WHITE); });
  thing("locker", { hw: 16, h: 72, face: [0, -36, 6] }, BLUE, function (p, s) {
    p.rect(-16, -72, 32, 72, 2, s.body);
    if (s.st.open) { p.rect(-13, -69, 26, 66, 1, "#3a3f47"); p.rect(-10, -50, 20, 4, 1, GREY, true); p.rect(-6, -66, 12, 14, 1, RED, true); p.shape([-13, -69, -30, -74, -30, -2, -13, -3], light(s.body, 0.1)); }
    else { for (var i = 0; i < 3; i++) p.bar(-9, -64 + i * 4, 9, -64 + i * 4, 1.5, dark(s.body, 0.3)); p.rect(-9, -44, 18, 20, 1, dark(s.body, 0.08), true); p.disc(9, -36, 2.5, SILVER, true); }
  });
  thing("globe", { hw: 18, h: 44, face: [0, -24, 6] }, BLUE, function (p, s) {
    p.oval(0, -3, 12, 3, GREY); p.bar(0, -3, 0, -8, 4, GREY);
    p.arc(0, -24, 20, 0.3 * PI, 1.2 * PI, 2.5, GOLD);
    p.disc(0, -24, 16, s.body);
    var spin = s.t * 0.8;
    p.oval(sin(spin) * 8, -28, 6 + cos(spin) * 2, 5, GREEN, true);
    p.oval(sin(spin + 2.2) * 8, -18, 5 + cos(spin + 2.2) * 2, 4, GREEN, true);
    p.disc(0, -41, 2, GOLD, true);
  });
  thing("bookshelf", { hw: 34, h: 86, face: [0, -44, 7] }, BROWN, function (p, s) {
    p.rect(-34, -86, 68, 86, 2, s.body);
    for (var row = 0; row < 3; row++) {
      var y = -80 + row * 27;
      p.rect(-30, y, 60, 22, 1, dark(s.body, 0.35));
      for (var i = 0; i < 7; i++) p.rect(-28 + i * 8.2, y + 2 + (i % 3), 7, 20 - (i % 3), 1, CRAYON[(i + row) % 6], true);
    }
  });
  thing("photo", { hw: 14, h: 22, face: [0, -11, 4] }, WHITE, function (p, s) {
    p.rect(-14, -22, 28, 22, 1, s.body);
    p.rect(-11, -20, 22, 14, 0, SKY, true);
    p.disc(-5, -13, 3, "#f1c27d", true); p.disc(3, -12, 3, "#8d5524", true);
    p.rect(-7, -10, 4, 4, 0, RED, true); p.rect(1, -9, 4, 3, 0, BLUE, true);
  });
  thing("note", { hw: 10, h: 12, face: [0, -6, 3] }, CREAM, function (p, s) {
    if (s.st.open) { p.rect(-16, -20, 32, 20, 1, s.body); p.bar(-12, -15, 12, -15, 1, "#9aa5b1"); p.bar(-12, -10, 8, -10, 1, "#9aa5b1"); p.shape([10, -7, 12, -9, 14, -7, 10, -4], RED, true); return; }
    p.rect(-10, -12, 20, 12, 1, s.body);
    p.shape([-10, -12, 0, -4, 10, -12], light(s.body, 0.08), true);
    p.line([-10, -12, 0, -4, 10, -12], 1, "#cfc4a4");
  });
  thing("secret", { hw: 14, h: 26, face: [0, -13, 5] }, PURPLE, function (p, s) {
    var bob = sin(s.t * 2) * 2;
    p.oval(0, -14 + bob, 13, 11, s.body);
    p.rect(-6, -28 + bob, 12, 10, 3, light(s.body, 0.2));
    p.arc(0, -29 + bob, 5, PI, TAU, 2.5, GOLD);
    p.disc(0, -15 + bob, 3, GOLD, true); p.rect(-1.5, -14 + bob, 3, 5, 1, GOLD, true);
    sparkles(p, 0, -14, 16, s.t, light(s.body, 0.5), 3);
  });
  thing("team flag", { hw: 20, h: 70, face: [0, -35, 6] }, RED, function (p, s) {
    p.bar(-16, 0, -16, -70, 3, WOOD);
    var wave = sin(s.t * 5) * 3;
    p.shape([-15, -68, 22, -58 + wave, -15, -44], s.body);
    p.shape([-15, -68, 4, -63 + wave * 0.5, -15, -56], light(s.body, 0.35), true);
    tinyStar(p, -6, -59, 4, WHITE);
  });
  thing("medal", { hw: 10, h: 30, face: [0, -10, 5] }, GOLD, function (p, s) {
    p.shape([-7, -30, 7, -30, 3, -14, -3, -14], RED);
    p.shape([-7, -30, -4, -30, -1, -16, -3, -14], BLUE, true);
    p.disc(0, -10, 9, s.body);
    p.disc(0, -10, 6.5, light(s.body, 0.2), true);
    tinyStar(p, 0, -10, 4, s.body);
  });
  thing("mystery meat", { hw: 16, h: 16, face: [0, -8, 4] }, GREY, function (p, s) {
    p.oval(0, -2, 16, 4, WHITE);
    p.oval(0, -8, 12, 7, s.body);
    p.oval(-3, -11, 5, 3, light(s.body, 0.15), true);
    p.disc(5, -7, 2, "#7a9a5a", true); p.disc(-6, -5, 1.5, "#8a6a4a", true);
    steam(p, 0, -18, s.t);
    p.bar(-20, -1, -24, -14, 2, SILVER); p.oval(-24, -16, 2.5, 3.5, SILVER, true);
  });

  // ---------- Friends, family and school: places ----------
  function room(p, s, wallColour, floorColour, hw, h) {
    p.rect(-hw, -h, hw * 2, h, 2, wallColour);
    p.rect(-hw, -14, hw * 2, 14, 1, floorColour);
    p.bar(-hw, -14, hw, -14, 2, dark(floorColour, 0.3));
  }
  scenery("classroom", { hw: 84, h: 110, face: [0, -60, 9] }, CREAM, function (p, s) {
    var wall = s.col.wall || s.body, roof = s.col.roof || RED, door = s.col.door || BROWN;
    room(p, s, wall, "#c9a66b", 84, 100);
    p.rect(-90, -110, 180, 12, 2, roof);
    p.rect(-70, -88, 56, 30, 2, "#2f4f3a"); p.bar(-64, -78, -40, -78, 1.5, WHITE); p.bar(-64, -70, -30, -70, 1.5, WHITE);
    p.rect(-74, -58, 64, 4, 1, WOOD);
    for (var i = 0; i < 3; i++) { var x = 8 + i * 24; p.rect(x, -40, 18, 4, 1, WOOD); p.bar(x + 2, -36, x + 2, -14, 2, dark(WOOD, 0.3)); p.bar(x + 16, -36, x + 16, -14, 2, dark(WOOD, 0.3)); p.rect(x + 4, -46, 8, 5, 1, CRAYON[i], true); }
    p.disc(60, -88, 7, WHITE); p.arc(60, -88, 7, 0, TAU, 1.5, BLACK); p.bar(60, -88, 60, -93, 1.2, BLACK); p.bar(60, -88, 63, -86, 1.2, BLACK);
    doorway(p, 72, 20, 40, door, s.st.open);
  });
  scenery("gym", { hw: 90, h: 112, face: [0, -56, 9] }, "#d9c7a0", function (p, s) {
    var wall = s.col.wall || s.body, roof = s.col.roof || GREY, door = s.col.door || BLUE;
    room(p, s, wall, "#d8a860", 90, 98);
    p.shape([-96, -98, 0, -112, 96, -98], roof);
    p.bar(-60, -14, 60, -14, 2, RED); p.arc(0, -14, 18, PI, TAU, 2, RED);
    p.bar(-70, -40, -70, -92, 3, SILVER); p.rect(-84, -92, 28, 20, 1, WHITE); p.arc(-70, -70, 7, 0, TAU, 2, ORANGE);
    for (var i = 0; i < 4; i++) p.bar(60, -30 - i * 14, 84, -30 - i * 14, 3, WOOD);
    p.bar(60, -14, 60, -84, 3, WOOD); p.bar(84, -14, 84, -84, 3, WOOD);
    p.disc(20, -22, 7, ORANGE); p.arc(20, -22, 7, 0, TAU, 1, BLACK);
    doorway(p, 0, 22, 40, door, s.st.open);
  });
  scenery("library", { hw: 84, h: 120, face: [0, -62, 9] }, "#b98a5e", function (p, s) {
    var wall = s.col.wall || s.body, roof = s.col.roof || GREEN, door = s.col.door || BROWN;
    room(p, s, wall, "#8a6a4a", 84, 104);
    p.shape([-90, -104, -70, -120, 70, -120, 90, -104], roof);
    [-62, -22].forEach(function (x) {
      for (var row = 0; row < 3; row++) { var y = -94 + row * 26; p.rect(x, y, 34, 22, 1, dark(wall, 0.35)); for (var i = 0; i < 4; i++) p.rect(x + 2 + i * 8, y + 2 + (i % 2) * 2, 7, 20 - (i % 2) * 2, 1, CRAYON[(i + row) % 6], true); }
    });
    p.oval(44, -24, 22, 6, dark(WOOD, 0.1)); p.rect(22, -24, 44, 4, 1, WOOD); p.bar(44, -20, 44, -14, 4, WOOD);
    p.rect(32, -34, 12, 10, 1, RED, true); p.rect(48, -32, 10, 8, 1, BLUE, true);
    p.rect(46, -92, 26, 16, 2, WHITE); p.bar(50, -84, 68, -84, 1.5, RED);
    doorway(p, 74, 20, 40, door, s.st.open);
  });
  scenery("cafeteria", { hw: 90, h: 110, face: [0, -56, 9] }, WHITE, function (p, s) {
    var wall = s.col.wall || s.body, roof = s.col.roof || BLUE, door = s.col.door || GREY;
    room(p, s, wall, "#cfd8dc", 90, 98);
    p.rect(-96, -110, 192, 14, 2, roof);
    p.rect(-84, -50, 60, 36, 2, SILVER); p.rect(-80, -56, 52, 8, 2, dark(SILVER, 0.2));
    p.oval(-66, -58, 9, 4, GREY); p.oval(-46, -58, 9, 4, "#a0522d"); steam(p, -56, -70, s.t);
    [10, 58].forEach(function (x) { p.rect(x - 22, -38, 44, 4, 1, WOOD); p.bar(x - 16, -34, x - 16, -14, 2.5, dark(WOOD, 0.3)); p.bar(x + 16, -34, x + 16, -14, 2.5, dark(WOOD, 0.3)); p.rect(x - 26, -26, 10, 3, 1, RED, true); p.rect(x + 16, -26, 10, 3, 1, BLUE, true); p.rect(x - 6, -43, 12, 5, 1, "#f1d9a4", true); });
    p.rect(30, -92, 36, 20, 2, "#2f4f3a"); p.bar(36, -86, 58, -86, 1.5, WHITE); p.bar(36, -79, 50, -79, 1.5, YELLOW);
    doorway(p, -40, 20, 40, door, s.st.open);
  });
  scenery("hallway", { hw: 90, h: 96, face: [0, -50, 9] }, CREAM, function (p, s) {
    var wall = s.body;
    room(p, s, wall, "#b0bec5", 90, 96);
    p.rect(-90, -60, 180, 3, 0, BLUE, true);
    for (var i = 0; i < 5; i++) { var x = -80 + i * 24; p.rect(x, -90, 18, 60, 1, i % 2 ? RED : BLUE); p.bar(x + 4, -82, x + 14, -82, 1.2, dark(i % 2 ? RED : BLUE, 0.3)); p.disc(x + 14, -60, 1.6, SILVER, true); }
    p.rect(50, -92, 36, 26, 2, "#8d6e63"); p.rect(52, -90, 32, 22, 1, "#d7ccc8", true); p.rect(55, -86, 10, 7, 0, YELLOW, true); p.rect(68, -84, 12, 8, 0, PINK, true);
    p.rect(60, -40, 20, 20, 1, dark(wall, 0.4)); p.rect(62, -38, 16, 16, 1, SKY, true);
  });
  scenery("office", { hw: 72, h: 110, face: [0, -58, 9] }, CREAM, function (p, s) {
    var wall = s.col.wall || s.body, roof = s.col.roof || NAVY, door = s.col.door || BROWN;
    room(p, s, wall, "#a1887f", 72, 98);
    p.rect(-78, -110, 156, 14, 2, roof);
    p.rect(-66, -104, 60, 10, 2, WHITE); p.bar(-60, -99, -14, -99, 2, NAVY);
    p.rect(-52, -50, 70, 8, 2, dark(WOOD, 0.2)); p.bar(-46, -42, -46, -14, 4, dark(WOOD, 0.4)); p.bar(12, -42, 12, -14, 4, dark(WOOD, 0.4));
    p.rect(-40, -58, 14, 8, 1, WHITE, true); p.rect(-10, -60, 16, 10, 2, BLACK); p.rect(-8, -58, 12, 7, 1, SKY, true);
    p.rect(26, -70, 26, 56, 4, NAVY); p.rect(24, -78, 30, 10, 3, NAVY);
    p.rect(-66, -88, 24, 30, 1, "#8d6e63"); p.rect(-64, -86, 20, 26, 1, "#d7ccc8", true); p.disc(-54, -78, 4, "#f1c27d", true); p.rect(-60, -72, 12, 8, 1, NAVY, true);
    doorway(p, 60, 20, 40, door, s.st.open);
  });
  scenery("bus stop", { hw: 40, h: 84, face: [0, -44, 7] }, BLUE, function (p, s) {
    p.rect(-40, -80, 80, 6, 2, dark(s.body, 0.2));
    p.bar(-36, -74, -36, 0, 3, GREY); p.bar(36, -74, 36, 0, 3, GREY);
    p.rect(-34, -74, 68, 40, 1, light(SKY, 0.3), true);
    p.rect(-30, -22, 60, 5, 1, WOOD); p.bar(-24, -17, -24, 0, 3, dark(WOOD, 0.3)); p.bar(24, -17, 24, 0, 3, dark(WOOD, 0.3));
    p.bar(-48, 0, -48, -60, 3, GREY); p.disc(-48, -66, 9, s.body); p.rect(-54, -70, 12, 3, 1, WHITE, true); p.rect(-54, -65, 12, 3, 1, WHITE, true);
  });
  scenery("bedroom", { hw: 80, h: 104, face: [0, -56, 9] }, SKY, function (p, s) {
    var wall = s.col.wall || s.body, roof = s.col.roof || NAVY, door = s.col.door || BROWN;
    room(p, s, wall, "#c9a66b", 80, 92);
    p.shape([-86, -92, 0, -104, 86, -92], roof);
    p.rect(-70, -36, 72, 22, 3, WOOD); p.rect(-66, -46, 64, 14, 3, light(RED, 0.2)); p.rect(-62, -52, 20, 10, 3, WHITE); p.bar(-72, -14, -72, -44, 4, dark(WOOD, 0.3)); p.bar(2, -14, 2, -44, 4, dark(WOOD, 0.3));
    p.rect(20, -42, 30, 28, 1, dark(WOOD, 0.1)); p.rect(22, -40, 26, 10, 1, light(WOOD, 0.1), true); p.rect(22, -28, 26, 10, 1, light(WOOD, 0.1), true);
    p.disc(62, -40, 6, ORANGE); p.bar(62, -34, 62, -14, 2, GREY);
    for (var i = 0; i < 5; i++) tinyStar(p, -60 + i * 30, -78 + (i % 2) * 8, 3, YELLOW);
    doorway(p, 66, 20, 40, door, s.st.open);
  });
  scenery("living room", { hw: 84, h: 104, face: [0, -56, 9] }, CREAM, function (p, s) {
    var wall = s.col.wall || s.body, roof = s.col.roof || BROWN, door = s.col.door || BROWN;
    room(p, s, wall, "#a1887f", 84, 92);
    p.rect(-90, -104, 180, 14, 2, roof);
    p.rect(-74, -44, 70, 30, 6, BLUE); p.rect(-70, -40, 20, 12, 3, light(BLUE, 0.2)); p.rect(-46, -40, 20, 12, 3, light(BLUE, 0.2)); p.rect(-22, -40, 14, 12, 3, light(BLUE, 0.2));
    p.rect(-66, -32, 62, 8, 2, dark(BLUE, 0.1)); p.rect(-60, -28, 12, 7, 2, RED, true); p.rect(-40, -28, 12, 7, 2, YELLOW, true);
    p.rect(10, -52, 40, 28, 2, BLACK); p.rect(13, -49, 34, 22, 1, SKY, true); p.bar(14, -34, 46, -34, 2, GREEN); p.disc(38, -42, 4, YELLOW, true);
    p.rect(0, -24, 60, 10, 2, WOOD);
    p.rect(64, -92, 22, 36, 1, dark(wall, 0.4)); p.rect(66, -90, 18, 32, 1, SKY, true); p.bar(75, -90, 75, -58, 1.5, WHITE);
    p.rect(64, -24, 14, 10, 2, "#8d6e63"); p.rect(66, -22, 10, 6, 1, LEAF, true);
    doorway(p, 60, 20, 40, door, s.st.open);
  });
  scenery("kitchen", { hw: 80, h: 104, face: [0, -56, 9] }, WHITE, function (p, s) {
    var wall = s.col.wall || s.body, roof = s.col.roof || GREY, door = s.col.door || BROWN;
    room(p, s, wall, "#cfd8dc", 80, 92);
    p.rect(-86, -104, 172, 14, 2, roof);
    p.rect(-74, -40, 100, 26, 1, "#90a4ae"); p.rect(-74, -44, 100, 6, 1, GREY);
    p.rect(-64, -74, 80, 20, 1, "#90a4ae"); for (var i = 0; i < 4; i++) p.disc(-54 + i * 20, -64, 1.8, SILVER, true);
    p.rect(-20, -40, 30, 26, 1, dark(SILVER, 0.1)); p.rect(-16, -36, 22, 14, 1, BLACK, true); p.disc(-12, -47, 5, BLACK, true); p.disc(2, -47, 5, BLACK, true);
    p.rect(-66, -42, 24, 4, 1, SILVER); p.bar(-54, -46, -54, -52, 2, SILVER);
    p.rect(40, -84, 32, 70, 3, SILVER); p.bar(42, -56, 70, -56, 2, GREY); p.disc(66, -70, 2, BLACK, true); p.rect(44, -80, 12, 8, 1, PINK, true);
    p.oval(-50, -46, 8, 3, GREY); steam(p, -50, -60, s.t);
    doorway(p, 10, 20, 40, door, s.st.open);
  });
  scenery("treehouse", { hw: 60, h: 150, face: [0, -90, 9] }, BROWN, function (p, s) {
    var wall = s.col.wall || s.body, roof = s.col.roof || GREEN, door = s.col.door || BROWN;
    p.bar(0, 0, 0, -70, 20, WOOD); p.bar(-10, -60, -30, -90, 8, WOOD); p.bar(10, -60, 30, -90, 8, WOOD);
    p.disc(-30, -110, 32, LEAF); p.disc(30, -110, 32, LEAF); p.disc(0, -130, 34, light(LEAF, 0.1));
    p.rect(-40, -108, 80, 40, 3, wall); p.rect(-46, -68, 92, 6, 2, dark(wall, 0.3));
    p.shape([-46, -108, 0, -124, 46, -108], roof);
    win(p, -28, -100, 16, 16, s.st.lit); win(p, 12, -100, 16, 16, s.st.lit);
    doorway(p, 0, 18, 30, door, s.st.open);
    for (var i = 0; i < 4; i++) p.bar(-6, -12 - i * 14, 6, -12 - i * 14, 3, dark(WOOD, 0.3));
    p.line([-30, -64, -30, -10], 1.5, "#d9c7a0"); p.rect(-34, -10, 8, 4, 1, WOOD);
  });
  scenery("front porch", { hw: 70, h: 100, face: [0, -50, 9] }, CREAM, function (p, s) {
    var wall = s.body, door = "#2a9d8f";
    p.rect(-60, -80, 120, 70, 2, wall);
    p.shape([-70, -80, 0, -100, 70, -80], GREY);
    p.rect(-70, -14, 140, 14, 1, WOOD); p.rect(-70, -22, 140, 8, 1, light(WOOD, 0.1));
    p.rect(-76, -8, 152, 8, 1, dark(WOOD, 0.2));
    p.bar(-62, -22, -62, -80, 4, WHITE); p.bar(62, -22, 62, -80, 4, WHITE);
    p.rect(-70, -40, 24, 4, 1, WHITE); for (var i = 0; i < 4; i++) p.bar(-66 + i * 6, -40, -66 + i * 6, -22, 2, WHITE);
    p.rect(46, -40, 24, 4, 1, WHITE); for (var j = 0; j < 4; j++) p.bar(50 + j * 6, -40, 50 + j * 6, -22, 2, WHITE);
    win(p, -42, -66, 20, 22, s.st.lit); win(p, 22, -66, 20, 22, s.st.lit);
    doorway(p, 0, 22, 40, door, s.st.open);
    p.rect(-20, -40, 40, 4, 1, WOOD); p.bar(-16, -36, -16, -22, 3, WOOD); p.bar(16, -36, 16, -22, 3, WOOD); p.rect(-20, -48, 40, 8, 2, dark(WOOD, 0.1));
    p.disc(-6, -30, 3, RED, true); p.disc(4, -30, 3, YELLOW, true);
  });
  scenery("neighbourhood", { hw: 96, h: 80, face: [0, -34, 8] }, "#d9c7a0", function (p, s) {
    p.oval(0, -4, 96, 10, GRASS);
    p.bar(-96, -4, 96, -4, 8, "#6d6d6d"); for (var i = -84; i < 90; i += 24) p.bar(i, -4, i + 10, -4, 1.5, YELLOW);
    [[-70, RED, "#f3e9d2"], [-14, BLUE, "#dfe9f3"], [44, GREEN, "#f8f1e4"]].forEach(function (h, i) {
      var x = h[0], hh = 40 + i * 4;
      p.rect(x - 22, -8 - hh, 44, hh, 1, h[2]); p.shape([x - 26, -8 - hh, x, -22 - hh, x + 26, -8 - hh], h[1]);
      win(p, x - 16, -hh + 2, 10, 10, s.st.lit); p.rect(x + 4, -26, 10, 18, 1, dark(h[1], 0.3));
    });
    p.disc(84, -50, 14, LEAF); p.bar(84, -36, 84, -8, 4, WOOD);
    p.bar(-94, -8, -94, -46, 2.5, GREY); p.disc(-94, -48, 4, YELLOW, true);
    p.rect(16, -22, 8, 14, 1, BLUE); p.rect(17, -26, 6, 4, 1, dark(BLUE, 0.3), true);
  });
  scenery("clubhouse", { hw: 60, h: 100, face: [0, -52, 9] }, "#a0785a", function (p, s) {
    var wall = s.col.wall || s.body, roof = s.col.roof || RED, door = s.col.door || BROWN;
    p.rect(-52, -70, 104, 70, 2, wall);
    for (var i = 0; i < 5; i++) p.bar(-52, -62 + i * 13, 52, -62 + i * 13, 1.2, dark(wall, 0.25));
    p.shape([-60, -70, -40, -96, 40, -96, 60, -70], roof);
    p.rect(-26, -92, 52, 14, 2, WHITE); p.bar(-20, -85, -8, -85, 2.5, RED); p.bar(-4, -85, 8, -85, 2.5, RED); p.bar(12, -85, 20, -85, 2.5, RED);
    p.rect(-44, -58, 22, 14, 1, "#f3d9a4"); p.bar(-40, -52, -26, -52, 1.5, RED); p.bar(-40, -48, -30, -48, 1.5, RED);
    win(p, 20, -58, 18, 18, s.st.lit);
    doorway(p, -8, 22, 42, door, s.st.open);
    p.bar(46, -70, 46, -100, 2.5, GREY); p.shape([47, -100, 62, -96 + sin(s.t * 4) * 2, 47, -90], YELLOW);
  });
  scenery("bake sale", { hw: 60, h: 80, face: [0, -40, 8] }, PINK, function (p, s) {
    p.rect(-60, -44, 120, 8, 2, WOOD); p.bar(-54, -36, -54, 0, 4, dark(WOOD, 0.3)); p.bar(54, -36, 54, 0, 4, dark(WOOD, 0.3));
    p.rect(-56, -36, 112, 30, 1, s.body); for (var i = 0; i < 6; i++) p.bar(-50 + i * 20, -36, -50 + i * 20, -6, 4, WHITE);
    p.rect(-58, -80, 116, 16, 3, WHITE); p.bar(-50, -72, -30, -72, 3, s.body); p.bar(-24, -72, 0, -72, 3, s.body); p.bar(8, -72, 30, -72, 3, s.body); p.bar(36, -72, 50, -72, 3, s.body);
    p.bar(-58, -44, -58, -80, 3, GREY); p.bar(58, -44, 58, -80, 3, GREY);
    p.rect(-46, -56, 28, 12, 3, "#8d5524"); p.rect(-46, -60, 28, 5, 2, PINK, true); for (var j = 0; j < 3; j++) p.disc(-42 + j * 10, -61, 1.5, RED, true);
    for (var k = 0; k < 4; k++) { p.disc(-6 + k * 12, -50, 5, "#c68642"); p.disc(-7 + k * 12, -51, 1.2, "#5a3a1a", true); }
    p.rect(30, -54, 16, 10, 2, "#f1d9a4"); p.disc(38, -56, 6, PINK); p.disc(38, -62, 1.5, RED, true);
    steam(p, -32, -64, s.t);
  });
  scenery("sleepover", { hw: 70, h: 56, face: [-30, -30, 7] }, PURPLE, function (p, s) {
    p.oval(0, -3, 70, 10, "#8d6e63");
    [[-44, s.body], [-6, BLUE], [32, PINK]].forEach(function (bag) {
      p.oval(bag[0], -8, 24, 8, bag[1]); p.rect(bag[0] - 24, -16, 48, 10, 5, bag[1]); p.oval(bag[0] - 28, -14, 8, 5, WHITE);
    });
    p.oval(44, -14, 12, 9, YELLOW); p.rect(44, -24, 2, 10, 0, GREY, true); p.disc(45, -27, 4, light(YELLOW, 0.4), true);
    p.disc(-60, -44, 7, WHITE); p.disc(-60, -44, 4.5, light(SKY, 0.4), true);
    for (var i = 0; i < 4; i++) tinyStar(p, -40 + i * 24, -40 - (i % 2) * 10, 3, YELLOW);
    p.rect(8, -30, 10, 6, 1, "#f1d9a4"); p.disc(13, -32, 3, "#c68642", true);
  });
  scenery("birthday party", { hw: 70, h: 110, face: [0, -40, 8] }, PINK, function (p, s) {
    p.rect(-50, -36, 100, 6, 2, WOOD); p.bar(-44, -30, -44, 0, 4, dark(WOOD, 0.3)); p.bar(44, -30, 44, 0, 4, dark(WOOD, 0.3));
    p.rect(-50, -36, 100, 10, 2, s.body);
    p.rect(-16, -52, 32, 16, 3, "#f1d9a4"); p.rect(-16, -56, 32, 6, 3, light(s.body, 0.2)); p.rect(-12, -64, 24, 10, 3, "#f1d9a4"); p.rect(-12, -67, 24, 5, 2, light(s.body, 0.2));
    for (var i = 0; i < 3; i++) { var x = -8 + i * 8; p.bar(x, -67, x, -76, 2, CRAYON[i]); p.disc(x, -78 + sin(s.t * 8 + i) * 0.6, 2.2, YELLOW, true); }
    [[-64, RED], [-54, BLUE], [58, GREEN], [68, YELLOW]].forEach(function (b, j) { var bob = sin(s.t * 2 + j) * 2; p.line([b[0], -36, b[0] + (j % 2 ? 3 : -3), -70 + bob], 1, GREY); p.oval(b[0] + (j % 2 ? 3 : -3), -84 + bob, 9, 11, b[1]); });
    p.line([-70, -100, -40, -92, -10, -100, 20, -92, 50, -100, 70, -94], 1.2, GREY);
    for (var k = 0; k < 7; k++) p.shape([-66 + k * 22, -98 + (k % 2) * 6, -58 + k * 22, -98 + (k % 2) * 6, -62 + k * 22, -88 + (k % 2) * 6], CRAYON[k % 6], true);
    p.rect(-40, -46, 12, 10, 2, GOLD); p.bar(-34, -46, -34, -36, 2, RED); p.rect(28, -44, 10, 8, 2, BLUE); p.bar(33, -44, 33, -36, 2, YELLOW);
  });

  // ---------- the vampire's things (Fantasy pack, D69) ----------
  // a coffin lying on the ground, lid closed with a silver cross-bar, or
  // open with the lid standing up behind and the dark inside showing
  thing("coffin", { hw: 50, h: 40, face: [0, -22, 8], seat: 14 }, BLACK, function (p, s) {
    var wood = s.body, trim = SILVER;
    if (s.st.open) {
      p.shape([-46, -30, -40, -78, 40, -78, 46, -30], dark(wood, 0.1));
      p.rect(-38, -72, 76, 38, 2, "#3a2a44");
      p.line([-20, -76, 20, -76], 2, trim);
      p.shape([-48, -14, -40, -34, 40, -34, 48, -14, 44, 0, -44, 0], wood);
      p.rect(-40, -30, 80, 12, 2, "#5a3f6b");
    } else {
      p.shape([-48, -14, -40, -40, 40, -40, 48, -14, 44, 0, -44, 0], wood);
      p.line([-30, -27, 30, -27], 3, trim);
      p.line([0, -36, 0, -18], 3, trim);
      p.line([-44, -14, 44, -14], 1.4, dark(wood, 0.4));
    }
    p.rect(-36, -3, 10, 4, 1, trim, true);
    p.rect(26, -3, 10, 4, 1, trim, true);
  });
  // a bulb of garlic: white cloves with a dry stalk
  thing("garlic", { hw: 12, h: 26, face: [0, -11, 5] }, WHITE, function (p, s) {
    p.shape([-11, -6, -12, -14, -6, -22, 0, -24, 6, -22, 12, -14, 11, -6, 6, 0, -6, 0], s.body);
    p.line([-4, -1, -5, -20], 1.2, dark(s.body, 0.15));
    p.line([4, -1, 5, -20], 1.2, dark(s.body, 0.15));
    p.line([0, -24, 1, -34], 2.4, "#b9a66b");
    p.line([0, -24, -3, -31], 1.6, "#b9a66b");
  });
})();
