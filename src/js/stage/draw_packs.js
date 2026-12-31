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
})();
