// Cut-paper sprites for every noun that has no rig.
// SM.sprites[kind] = function (ctx, e, k, time)
// SM.spriteDims[kind] = { hw, h, face: [x, y, r], seat (only where one sits) }
// The origin is the middle of the base on the ground, up is -y, facing +x.
// Sky things are centred on the origin (their sky line).
(function () {
  var SM = globalThis.SM = globalThis.SM || {};
  SM.sprites = SM.sprites || {};
  SM.spriteDims = SM.spriteDims || {};

  var PI = Math.PI;
  var TAU = Math.PI * 2;

  // ---------- colour helpers ----------

  function mix(a, b, amount) {
    if (!/^#[0-9a-fA-F]{6}$/.test(a) || !/^#[0-9a-fA-F]{6}$/.test(b)) return a;
    var out = "#";
    for (var i = 1; i < 7; i += 2) {
      var v = Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - amount) + parseInt(b.slice(i, i + 2), 16) * amount);
      out += (v < 16 ? "0" : "") + v.toString(16);
    }
    return out;
  }
  function dark(c, amount) { return mix(c, "#000000", amount === undefined ? 0.2 : amount); }
  function light(c, amount) { return mix(c, "#ffffff", amount === undefined ? 0.3 : amount); }

  var RED = "#e0453a", ORANGE = "#f28c28", YELLOW = "#f5d033", GREEN = "#4caf50",
      BLUE = "#2f80ed", PURPLE = "#8e4bb8", PINK = "#ef6fa0", BROWN = "#8d6748",
      BLACK = "#3a3a3a", WHITE = "#f7f6f1", GREY = "#9b9b9b", GOLD = "#d4a93a",
      TAN = "#d6b48a", NAVY = "#2e3f73", CREAM = "#f3ead3", SKY = "#bfe3f7",
      SILVER = "#c0c4cc", LEAF = "#66bb6a", WOOD = "#b98a5a", DOUGH = "#e8b96a",
      WATER = "#64b5f6", SOIL = "#7a5236";

  // ---------- the pen: every shape goes through SM.draw ----------

  function Pen(ctx, k, frozen) {
    this.ctx = ctx;
    this.k = k;
    this.frozen = frozen;
  }
  Pen.prototype.col = function (c) { return this.frozen ? mix(c, "#bfe6ff", 0.72) : c; };
  Pen.prototype.rect = function (x, y, w, h, r, c, noEdge) {
    var k = this.k;
    var rad = Math.max(0, Math.min(r, w / 2, h / 2));
    SM.draw.rrect(this.ctx, x * k, y * k, w * k, h * k, rad * k, this.col(c), noEdge);
  };
  Pen.prototype.disc = function (x, y, r, c, noEdge) {
    var k = this.k;
    SM.draw.disc(this.ctx, x * k, y * k, r * k, this.col(c), noEdge);
  };
  Pen.prototype.oval = function (x, y, rx, ry, c, noEdge) {
    var k = this.k;
    SM.draw.ellipse(this.ctx, x * k, y * k, rx * k, ry * k, this.col(c), !noEdge);
  };
  // points is a flat list: x1, y1, x2, y2, ...
  Pen.prototype.shape = function (points, c, noEdge) {
    var k = this.k, list = [];
    for (var i = 0; i < points.length; i += 2) list.push({ x: points[i] * k, y: points[i + 1] * k });
    SM.draw.poly(this.ctx, list, this.col(c), noEdge);
  };
  // a rounded bar with an outline
  Pen.prototype.bar = function (x1, y1, x2, y2, w, c) {
    var k = this.k;
    SM.draw.limb(this.ctx, { x: x1 * k, y: y1 * k }, { x: x2 * k, y: y2 * k }, w * k, this.col(c));
  };
  // a thin detail line, no outline
  Pen.prototype.line = function (points, w, c) {
    var ctx = this.ctx, k = this.k;
    ctx.strokeStyle = this.col(c); ctx.lineWidth = Math.max(0.6, w * k); ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(points[0] * k, points[1] * k);
    for (var i = 2; i < points.length; i += 2) ctx.lineTo(points[i] * k, points[i + 1] * k);
    ctx.stroke();
  };
  Pen.prototype.arc = function (x, y, r, a0, a1, w, c) {
    var ctx = this.ctx, k = this.k;
    ctx.strokeStyle = this.col(c); ctx.lineWidth = Math.max(0.6, w * k); ctx.lineCap = "round";
    ctx.beginPath(); ctx.arc(x * k, y * k, r * k, a0, a1); ctx.stroke();
  };

  // points along part of an ellipse, as a flat list
  function curve(x, y, rx, ry, a0, a1, n) {
    var out = [];
    n = n || 14;
    for (var i = 0; i <= n; i++) {
      var a = a0 + (a1 - a0) * i / n;
      out.push(x + Math.cos(a) * rx, y + Math.sin(a) * ry);
    }
    return out;
  }
  // the top half of an ellipse with a flat bottom
  function dome(p, x, y, rx, ry, c, noEdge) { p.shape(curve(x, y, rx, ry, PI, TAU, 18), c, noEdge); }
  // the bottom half of an ellipse with a flat top
  function cupShape(p, x, y, rx, ry, c, noEdge) { p.shape(curve(x, y, rx, ry, 0, PI, 18), c, noEdge); }
  // several discs merged into one puff: list of x, y, r
  function blob(p, list, c) {
    var i;
    for (i = 0; i < list.length; i += 3) p.disc(list[i], list[i + 1], list[i + 2], c);
    for (i = 0; i < list.length; i += 3) p.disc(list[i], list[i + 1], list[i + 2], c, true);
  }
  function leaf(p, x, y, rx, ry, c) { p.oval(x, y, rx, ry, c || LEAF); }

  function starPoints(x, y, outer, inner, spin) {
    var out = [];
    for (var i = 0; i < 10; i++) {
      var a = -PI / 2 + i * PI / 5 + (spin || 0);
      var r = i % 2 ? inner : outer;
      out.push(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    return out;
  }

  // ---------- state overlays ----------

  function puddle(p, hw, c) {
    p.oval(0, -3, hw * 1.25, 5, c);
    p.oval(hw * 0.7, -2, hw * 0.45, 3, c, true);
    p.oval(-hw * 0.3, -4, hw * 0.35, 1.5, light(c, 0.5), true);
  }
  function icicles(p, hw, top, h) {
    var y = top + h * 0.55;
    var long = Math.max(5, Math.min(14, h * 0.22));
    var at = [-0.85, -0.6, 0.82];
    for (var i = 0; i < 3; i++) {
      var x = at[i] * hw;
      p.shape([x - 2.5, y, x + 2.5, y, x, y + long * (i === 1 ? 0.65 : 1)], "#dff3ff");
    }
    function glint(x, gy) {
      p.line([x, gy - 4, x, gy + 4], 1.5, "#ffffff");
      p.line([x - 4, gy, x + 4, gy], 1.5, "#ffffff");
    }
    glint(hw * 0.5, top + h * 0.2);
    glint(-hw * 0.4, top + h * 0.75);
  }
  function mud(p, hw, top, h) {
    var spots = [-0.45, 0.25, 4, 0.35, 0.4, 5, -0.1, 0.7, 3.5, 0.5, 0.75, 3, -0.55, 0.62, 2.5];
    var grow = Math.max(0.6, Math.min(2, h / 50));
    for (var i = 0; i < spots.length; i += 3) p.disc(spots[i] * hw, top + spots[i + 1] * h, spots[i + 2] * grow * 0.8, "#6d4c33", true);
  }
  function drips(p, hw, top, h, time) {
    var at = [-0.7, 0.3, 0.75];
    for (var i = 0; i < 3; i++) {
      var fall = (time * 0.7 + i * 0.37) % 1;
      var x = at[i] * hw, y = top + h * 0.4 + fall * h * 0.5;
      p.shape([x, y - 7, x + 3, y - 1, x, y + 2, x - 3, y - 1], "#5aa9f0");
    }
    p.oval(0, -1, hw * 0.9, 2.5, "#90caf9", true);
  }
  function crack(p, hw, top, h, c) {
    var x = hw * 0.08;
    p.line([x, top + h * 0.05, x - 6, top + h * 0.3, x + 4, top + h * 0.5, x - 5, top + h * 0.72, x + 2, top + h * 0.9], 2.5, "#2a2622");
    p.shape([hw + 2, 0, hw + 7, -9, hw + 13, -4, hw + 14, 0], c);
  }

  function frame(ctx, p, dims, sky) {
    // where the overlays sit: top of the thing and its height
    var h = dims.h;
    return { top: sky ? -h / 2 : -h, h: h, hw: dims.hw };
  }

  // Wrap a drawing function with the looks that every thing can have.
  // opts: body (default colour), bite [x, y, r] for food, cut (false to skip
  // the halves), ownCut, ownMelt, ownBroken, sky.
  function register(kind, dims, draw, opts) {
    opts = opts || {};
    SM.spriteDims[kind] = dims;
    SM.sprites[kind] = function (ctx, e, k, time) {
      var st = e.state || {};
      var col = e.colours || {};
      var t = time || 0;
      var p = new Pen(ctx, k, !!st.frozen);
      var body = col.body || opts.body || GREY;
      var box = frame(ctx, p, dims, opts.sky);
      var bite = opts.bite && e.eatK > 0 && !st.melted;
      function paint() { draw(p, { col: col, st: st, body: body, t: t, e: e }); }
      function bitten() {
        if (!bite) { paint(); return; }
        var b = opts.bite;
        var spots = [b[0], b[1], b[2], b[0] + b[2] * 0.1, b[1] - b[2] * 0.85, b[2] * 0.6, b[0] + b[2] * 0.1, b[1] + b[2] * 0.85, b[2] * 0.6];
        var i;
        ctx.save();
        for (i = 0; i < spots.length; i += 3) {
          ctx.beginPath();
          ctx.rect(-400 * k, -400 * k, 800 * k, 800 * k);
          ctx.moveTo((spots[i] + spots[i + 2]) * k, spots[i + 1] * k);
          ctx.arc(spots[i] * k, spots[i + 1] * k, spots[i + 2] * k, 0, TAU);
          ctx.clip("evenodd");
        }
        paint();
        ctx.restore();
        // the edge of the bite, on the side that faces into the food
        var left = b[0] > 0;
        p.arc(b[0], b[1], b[2], left ? PI * 0.68 : -PI * 0.32, left ? PI * 1.32 : PI * 0.32, 1.4, "#2a2622");
        p.disc(b[0] + (left ? 4 : -4), -2, 1.6, body);
        p.disc(b[0] + (left ? 9 : -9), -1.5, 1.2, body);
      }
      if (st.melted && !opts.ownMelt && !opts.sky) {
        puddle(p, dims.hw, body);
        ctx.save();
        ctx.scale(1.12, 0.45);
        bitten();
        ctx.restore();
      } else if (st.cut && !opts.ownCut && !opts.sky) {
        for (var side = -1; side <= 1; side += 2) {
          ctx.save();
          // each half tips outward about its outer bottom corner
          ctx.translate(side * (4 + dims.hw) * k, 0);
          ctx.rotate(side * 0.2);
          ctx.translate(-side * dims.hw * k, 0);
          ctx.beginPath();
          ctx.rect(side < 0 ? -400 * k : 0, -400 * k, 400 * k, 800 * k);
          ctx.clip();
          bitten();
          p.line([side * 0.5, box.top + box.h * 0.4, side * 0.5, -3], 1.2, "#2a2622");
          ctx.restore();
        }
      } else {
        bitten();
      }
      if (opts.sky) return;
      if (st.frozen) icicles(p, box.hw, box.top, box.h);
      if (st.dirty) mud(p, box.hw, box.top, box.h);
      if (st.wet) drips(p, box.hw, box.top, box.h, t);
      if (st.broken && !opts.ownBroken) crack(p, box.hw, box.top, box.h, p.col(body));
    };
  }
  function food(kind, hw, h, face, body, bite, draw, extra) {
    var opts = { body: body, bite: bite };
    for (var key in extra) opts[key] = extra[key];
    register(kind, { hw: hw, h: h, face: face }, draw, opts);
  }
  function thing(kind, dims, body, draw, extra) {
    var opts = { body: body };
    for (var key in extra) opts[key] = extra[key];
    register(kind, dims, draw, opts);
  }

  // ---------- food ----------

  food("apple", 14, 32, [0, -13, 9], RED, [13, -18, 8], function (p, s) {
    p.disc(0, -13, 13, s.body);
    p.bar(0, -24, 2, -31, 3, "#6d4c41");
    p.oval(6, -29, 6, 3, LEAF, true);
  });

  food("pear", 13, 36, [0, -12, 9], "#c5d94a", [12, -14, 7], function (p, s) {
    p.disc(0, -12, 12.5, s.body);
    p.disc(0, -24, 8, s.body);
    p.disc(0, -12, 12.5, s.body, true);
    p.oval(0, -20, 8.5, 7, s.body, true);
    p.bar(0, -31, 2, -37, 2.5, "#6d4c41");
    leaf(p, 7, -34, 5, 2.5);
  });

  food("banana", 24, 22, [-1, -8, 7], YELLOW, [19, -12, 8], function (p, s) {
    var pts = curve(0, -26, 26, 25, PI * 0.14, PI * 0.86, 14);
    var back = curve(0, -30, 23, 16, PI * 0.86, PI * 0.14, 14);
    p.shape(pts.concat(back), s.body);
    p.bar(23, -16, 26, -20, 3.5, "#7a5a2a");
    p.disc(-23, -15, 2.2, "#7a5a2a", true);
    p.line([-18, -9, -8, -3, 8, -3, 18, -9], 1.2, dark(s.body, 0.12));
  });

  food("orange", 14, 30, [0, -13, 9], ORANGE, [13, -17, 8], function (p, s) {
    p.disc(0, -14, 14, s.body);
    p.disc(-6, -20, 1, dark(s.body, 0.15), true);
    p.disc(7, -8, 1, dark(s.body, 0.15), true);
    p.disc(-8, -10, 1, dark(s.body, 0.15), true);
    p.disc(0, -27, 2, "#5d7a2e", true);
    leaf(p, 6, -29, 6, 3);
  });

  food("grapes", 17, 40, [0, -20, 8], PURPLE, [14, -22, 7], function (p, s) {
    var at = [-11, -28, 0, -30, 11, -28, -6, -20, 6, -20, -11, -18, 11, -18, 0, -13, -5, -8, 6, -9, 0, -5];
    p.bar(0, -30, 2, -40, 3, "#6d4c41");
    leaf(p, 8, -37, 7, 4);
    for (var i = 0; i < at.length; i += 2) p.disc(at[i], at[i + 1], 6, s.body);
    p.disc(0, -22, 8, s.body);
    for (var j = 0; j < at.length; j += 2) p.disc(at[j] - 2, at[j + 1] - 2, 1.4, light(s.body, 0.45), true);
  });

  food("strawberry", 14, 32, [0, -17, 8], RED, [13, -19, 7], function (p, s) {
    p.shape([0, 0, -9, -8, -14, -18, -12, -25, -5, -27, 0, -25, 5, -27, 12, -25, 14, -18, 9, -8], s.body);
    var seeds = [-9, -20, 10, -19, -6, -9, 6, -9, 0, -5, -10, -13, 10, -13];
    for (var i = 0; i < seeds.length; i += 2) p.disc(seeds[i], seeds[i + 1], 1, "#ffe9a8", true);
    p.shape([-11, -28, -3, -27, 0, -33, 3, -27, 11, -28, 6, -23, 0, -25, -6, -23], GREEN);
  });

  food("watermelon", 30, 28, [0, -16, 8], "#ef5350", [27, -22, 9], function (p, s) {
    cupShape(p, 0, -27, 30, 27, "#2e7d32");
    cupShape(p, 0, -27, 25, 22, "#e8f5c8", true);
    cupShape(p, 0, -27, 22, 19, s.body, true);
    var seeds = [-13, -22, 13, -22, -9, -15, 9, -15, 0, -11, -16, -18, 16, -18];
    for (var i = 0; i < seeds.length; i += 2) p.oval(seeds[i], seeds[i + 1], 1.3, 2.2, "#2b2b2b", true);
  });

  food("carrot", 24, 26, [-6, -11, 7], ORANGE, [24, -5, 8], function (p, s) {
    if (s.st.planted) {
      p.oval(0, -3, 18, 5, SOIL);
      p.disc(0, -6, 7, s.body);
      p.oval(0, -3, 12, 3.5, SOIL, true);
      p.bar(0, -10, -8, -26, 3, GREEN);
      p.bar(0, -10, 0, -30, 3, GREEN);
      p.bar(0, -10, 8, -26, 3, GREEN);
      return;
    }
    p.bar(-17, -14, -27, -24, 4, GREEN);
    p.bar(-17, -13, -30, -15, 4, GREEN);
    p.bar(-16, -15, -19, -28, 4, GREEN);
    p.shape([-20, -15, -14, -20, -4, -20, 28, -2, -4, -3, -16, -6], s.body);
    p.line([4, -15, 7, -10], 1.3, dark(s.body, 0.2));
    p.line([13, -5, 16, -8], 1.3, dark(s.body, 0.2));
  }, { ownCut: false });

  food("corn", 14, 40, [0, -22, 8], YELLOW, [10, -28, 7], function (p, s) {
    p.oval(0, -22, 10.5, 19, s.body);
    for (var y = -34; y <= -10; y += 6) p.line([-8, y, 8, y], 1, dark(s.body, 0.15));
    p.line([-4, -38, -4, -30], 1, dark(s.body, 0.15));
    p.line([4, -38, 4, -30], 1, dark(s.body, 0.15));
    p.shape([0, 0, -14, -10, -15, -28, -8, -16, -3, -8], LEAF);
    p.shape([0, 0, 14, -10, 15, -26, 8, -15, 3, -8], LEAF);
  });

  food("bread", 24, 28, [0, -13, 9], "#d99a4e", [23, -16, 8], function (p, s) {
    p.rect(-22, -20, 44, 20, 4, s.body);
    dome(p, 0, -18, 24, 11, s.body);
    p.rect(-21, -20, 42, 6, 1, s.body, true);
    p.line([-12, -25, -7, -20], 2.5, light(s.body, 0.4));
    p.line([0, -27, 5, -22], 2.5, light(s.body, 0.4));
    p.line([12, -25, 16, -21], 2.5, light(s.body, 0.4));
  });

  food("sandwich", 24, 30, [0, -22, 6], DOUGH, [22, -14, 9], function (p, s) {
    p.rect(-22, -9, 44, 9, 3, s.body);
    p.rect(-23, -13, 46, 5, 2, "#e57368");
    p.shape([-24, -13, -18, -16, -10, -12, -2, -17, 6, -12, 14, -16, 24, -13, 20, -12, -20, -11], LEAF);
    p.rect(-22, -30, 44, 15, 6, s.body);
    p.line([-18, -2, 18, -2], 2, dark(s.body, 0.18));
  });

  food("pizza", 24, 36, [0, -19, 8], "#f7c948", [15, -12, 8], function (p, s) {
    p.shape([0, 0, -22, -30, 22, -30], s.body);
    p.bar(-21, -31, 21, -31, 8, "#d99a4e");
    p.disc(-11, -26, 3.8, "#d0453a", true);
    p.disc(11, -26, 3.8, "#d0453a", true);
    p.disc(0, -8, 3.2, "#d0453a", true);
    p.disc(-2, -28, 1.5, GREEN, true);
  });

  food("hot dog", 30, 22, [0, -6, 6], "#d9a05b", [30, -13, 9], function (p, s) {
    p.bar(-22, -15, 22, -15, 9, "#c0503a");
    p.line([-20, -16, -13, -13, -6, -17, 1, -13, 8, -17, 15, -13, 21, -16], 2.2, YELLOW);
    p.rect(-26, -13, 52, 13, 7, s.body);
    p.line([-20, -9, 20, -9], 1.2, light(s.body, 0.4));
  });

  food("hamburger", 25, 36, [0, -28, 6.5], "#dda056", [23, -18, 9], function (p, s) {
    p.rect(-22, -9, 44, 9, 4, s.body);
    p.rect(-24, -16, 48, 8, 4, "#7a4a2a");
    p.shape([-22, -19, 22, -19, 18, -15, 13, -13, 8, -16, -22, -16], YELLOW);
    p.shape([-25, -20, -18, -23, -10, -19, -2, -23, 8, -19, 16, -23, 25, -20, 20, -18, -20, -18], LEAF);
    dome(p, 0, -21, 23, 16, s.body);
    var seeds = [-13, -31, -4, -35, 7, -34, 14, -29];
    for (var i = 0; i < seeds.length; i += 2) p.oval(seeds[i], seeds[i + 1], 2, 1.2, "#fff3d0", true);
  });

  food("cheese", 24, 28, [-2, -10, 7.5], "#f7c73a", [22, -10, 8], function (p, s) {
    p.shape([-24, 0, -24, -16, 20, -28, 24, -22, 24, 0], s.body);
    p.shape([-24, -16, 20, -28, 24, -22], light(s.body, 0.3), true);
    p.line([-24, -16, 24, -20], 1.2, dark(s.body, 0.2));
    p.disc(-16, -6, 3.5, dark(s.body, 0.18), true);
    p.disc(14, -6, 4, dark(s.body, 0.18), true);
    p.disc(17, -16, 2.5, dark(s.body, 0.18), true);
  });

  food("egg", 13, 32, [0, -13, 8], "#fbf3e2", [11, -19, 7], function (p, s) {
    if (s.st.broken || s.st.cut) {
      p.oval(0, -4, 22, 6, "#ffffff");
      p.oval(2, -5, 8, 4.5, ORANGE);
      p.shape([-24, 0, -26, -14, -21, -10, -17, -16, -13, -9, -11, -2, -17, 0], s.body);
      p.shape([24, 0, 27, -12, 22, -9, 18, -15, 13, -8, 11, -2, 17, 0], s.body);
      return;
    }
    p.oval(0, -15, 12, 16, s.body);
    p.oval(-4, -21, 3, 5, "#ffffff", true);
  }, { ownCut: true, ownBroken: true });

  food("cookie", 17, 32, [0, -15, 8], "#d9a05b", [15, -23, 8], function (p, s) {
    p.disc(0, -16, 16, s.body);
    var chips = [-8, -24, 4, -27, 11, -17, -11, -12, -3, -4, 8, -6, -9, -19];
    for (var i = 0; i < chips.length; i += 2) p.disc(chips[i], chips[i + 1], 2.3, "#5d3a22", true);
  });

  food("cake", 26, 46, [0, -12, 9], PINK, [25, -23, 9], function (p, s) {
    p.oval(0, -2, 30, 4, WHITE);
    p.rect(-25, -26, 50, 25, 4, s.body);
    p.shape([-25, -26, 25, -26, 25, -22, 20, -18, 15, -23, 8, -19, 2, -23, -5, -18, -12, -23, -18, -19, -25, -23], WHITE);
    p.rect(-24, -30, 48, 6, 3, WHITE);
    var xs = [-12, 0, 12];
    for (var i = 0; i < 3; i++) {
      p.rect(xs[i] - 2, -41, 4, 11, 1, [BLUE, YELLOW, GREEN][i]);
      if (s.st.lit) {
        var flick = Math.sin(s.t * 12 + i * 2) * 1.2;
        p.shape([xs[i] - 3, -43, xs[i] + flick, -51, xs[i] + 3, -43, xs[i], -41], ORANGE);
        p.disc(xs[i], -43.5, 1.6, "#fff176", true);
      }
    }
  });

  food("pie", 26, 24, [0, -7, 6.5], DOUGH, [23, -15, 8], function (p, s) {
    dome(p, 0, -11, 23, 13, s.body);
    p.line([-14, -18, -4, -13], 2, "#a83a5a");
    p.line([3, -22, 14, -14], 2, "#a83a5a");
    p.line([-6, -22, 2, -18], 2, "#a83a5a");
    p.shape([-27, -13, 27, -13, 20, 0, -20, 0], SILVER);
    for (var x = -22; x <= 22; x += 11) p.disc(x, -13, 5.5, s.body);
  });

  food("ice cream", 13, 48, [0, -32, 8], PINK, [12, -37, 7], function (p, s) {
    if (s.st.melted) {
      puddle(p, 17, p.col(s.body));
      p.shape([-20, -5, 6, -16, 12, -4], "#d99a4e");
      p.line([-8, -5, 2, -13], 1, "#a86f2e");
      p.oval(8, -7, 8, 5, s.body);
      return;
    }
    p.shape([0, 0, -10, -24, 10, -24], "#d99a4e");
    p.line([-7, -18, 4, -8], 1, "#a86f2e");
    p.line([7, -18, -4, -8], 1, "#a86f2e");
    p.disc(0, -33, 12.5, s.body);
    blob(p, [-9, -25, 4, 0, -24, 4.5, 9, -25, 4], s.body);
    p.disc(2, -46, 3.5, "#d32f2f");
  }, { ownMelt: true });

  food("candy", 22, 22, [0, -10, 7], RED, [12, -15, 6], function (p, s) {
    p.shape([-11, -10, -23, -19, -21, -10, -23, -1], light(s.body, 0.35));
    p.shape([11, -10, 23, -19, 21, -10, 23, -1], light(s.body, 0.35));
    p.disc(0, -10, 11, s.body);
    p.line([-6, -18, -9, -12, -8, -5], 2.5, WHITE);
    p.line([6, -18, 9, -12, 8, -5], 2.5, WHITE);
  });

  // steam that drifts up from hot things
  function steam(p, x, y, t) {
    for (var i = 0; i < 2; i++) {
      var sx = x + i * 10 - 5, w = Math.sin(t * 2 + i * 2) * 3;
      p.line([sx, y, sx + w, y - 6, sx - w, y - 12, sx + w, y - 18], 2.2, "#b8c4cc");
    }
  }

  food("soup", 24, 40, [0, -9, 8], "#e8593a", [26, -24, 4], function (p, s) {
    p.oval(0, -20, 23, 5.5, WHITE);
    if (!s.st.empty) {
      p.oval(0, -20, s.st.full ? 22 : 19, s.st.full ? 5 : 3.8, "#f08a3c", true);
      p.disc(-7, -20, 2, GREEN, true);
      p.disc(6, -19, 2.2, YELLOW, true);
    }
    cupShape(p, 0, -19, 23, 19, s.body);
    p.rect(-10, -3, 20, 3, 1, s.body);
    if (!s.st.empty && !s.st.frozen) steam(p, 0, -28, s.t);
  });

  // a see-through glass with a drink in it
  function glass(p, s, liquid, hwTop, hwBase, h) {
    p.shape([-hwTop, -h, hwTop, -h, hwBase, 0, -hwBase, 0], "#e3f4fc");
    var level = s.st.empty ? 0 : (s.st.full ? 0.96 : 0.74);
    if (level) {
      var w = hwBase + (hwTop - hwBase) * level - 2;
      p.shape([-w, -h * level, w, -h * level, hwBase - 2, -2, -hwBase + 2, -2], liquid, true);
      p.line([-w, -h * level, w, -h * level], 1.5, dark(liquid, 0.12));
    }
    p.line([-hwTop + 3.5, -h + 5, -hwBase + 3, -7], 2, "#ffffff");
  }

  food("milk", 13, 40, [0, -13, 8], "#ffffff", [13, -30, 4], function (p, s) {
    p.shape([-12, -30, 0, -40, 12, -30], BLUE);
    p.rect(-3, -42, 6, 4, 1, BLUE);
    p.rect(-12, -31, 24, 31, 2, s.body);
    p.rect(-12, -31, 24, 7, 1, BLUE, true);
    p.disc(0, -27.5, 2.2, "#ffffff", true);
    p.line([-9, -3, 9, -3], 2, SKY);
  });

  food("juice", 13, 46, [0, -13, 7.5], ORANGE, [12, -24, 4], function (p, s) {
    p.bar(2, -12, 7, -44, 3, RED);
    p.bar(7, -44, 13, -46, 3, RED);
    glass(p, s, s.body, 12, 9, 33);
    p.line([3, -18, 6, -36], 1.5, RED);
  });

  food("water", 12, 32, [0, -12, 7.5], "#90caf9", [12, -22, 4], function (p, s) {
    glass(p, s, s.body, 12, 9, 32);
    if (!s.st.empty) {
      p.disc(4, -10, 1.3, "#ffffff", true);
      p.disc(5.5, -16, 1, "#ffffff", true);
    }
  });

  // ---------- things to carry ----------

  thing("ball", { hw: 16, h: 30, face: [0, -15, 10] }, RED, function (p, s) {
    p.disc(0, -15, 15, s.body);
    p.arc(0, -15, 10, 0.2 * PI, 0.8 * PI, 4, "#ffffff");
  });

  thing("box", { hw: 24, h: 36, face: [0, -18, 11] }, TAN, function (p, s) {
    if (s.st.open) {
      p.shape([-22, -30, -34, -44, -26, -50, -14, -36], dark(s.body, 0.1));
      p.shape([22, -30, 34, -44, 26, -50, 14, -36], dark(s.body, 0.1));
      p.rect(-20, -38, 40, 8, 1, dark(s.body, 0.45));
      p.rect(-22, -32, 44, 32, 3, s.body);
    } else {
      p.rect(-22, -36, 44, 36, 3, s.body);
      p.rect(-22, -36, 44, 5, 1, dark(s.body, 0.1), true);
      p.rect(-1, -31, 2, 31, 0, dark(s.body, 0.18), true);
    }
  });

  thing("rock", { hw: 24, h: 28, face: [0, -14, 10] }, GREY, function (p, s) {
    p.shape([-22, 0, -18, -18, -4, -28, 12, -24, 22, -10, 20, 0], s.body);
    p.oval(-4, -21, 6, 3, light(s.body, 0.15), true);
  });

  thing("bag", { hw: 18, h: 40, face: [0, -15, 9] }, "#b9814a", function (p, s) {
    p.arc(0, -28, 9, PI, TAU, 4, dark(s.body, 0.35));
    if (s.st.open) {
      p.oval(0, -28, 17, 6, dark(s.body, 0.45));
      p.shape([-17, -28, -12, -24, 0, -22, 12, -24, 17, -28, 19, -2, 15, 0, -15, 0, -19, -2], s.body);
    } else {
      p.shape([-15, -30, 15, -30, 19, -2, 15, 0, -15, 0, -19, -2], s.body);
      p.rect(-16, -31, 32, 5, 2, dark(s.body, 0.15));
    }
  });

  thing("book", { hw: 15, h: 24, face: [2, -12, 8] }, BLUE, function (p, s) {
    if (s.st.open) {
      p.shape([0, -4, -28, -12, -28, -30, 0, -22, 28, -30, 28, -12], s.body);
      p.shape([0, -7, -24, -14, -24, -29, 0, -21], WHITE);
      p.shape([0, -7, 24, -14, 24, -29, 0, -21], WHITE);
      for (var i = 0; i < 3; i++) {
        p.line([-20, -24 + i * 4, -5, -19.5 + i * 4], 1.2, GREY);
        p.line([5, -19.5 + i * 4, 20, -24 + i * 4], 1.2, GREY);
      }
      return;
    }
    p.rect(-15, -24, 30, 24, 2, s.body);
    p.rect(-12, -4, 27, 3, 0, WHITE, true);
    p.rect(-12, -24, 3, 20, 0, dark(s.body, 0.2), true);
    p.rect(-6, -22, 18, 3, 1, light(s.body, 0.5), true);
  });

  function wearShape(kind, dims, body, draw, extra) { thing(kind, dims, body, draw, extra); }

  wearShape("hat", { hw: 24, h: 26, face: [0, -16, 7] }, RED, function (p, s) {
    p.oval(0, -4, 24, 5, s.body);
    p.rect(-13, -26, 26, 22, 6, s.body);
    p.rect(-13, -10, 26, 5, 0, dark(s.body, 0.3), true);
  });

  wearShape("cap", { hw: 22, h: 20, face: [-3, -10, 7] }, BLUE, function (p, s) {
    dome(p, -3, -3, 16, 17, s.body);
    p.shape([8, -7, 28, -5, 27, -1, 8, -1], dark(s.body, 0.15));
    p.disc(-3, -20, 2.5, dark(s.body, 0.15));
    p.line([-3, -18, -3, -15], 1.2, dark(s.body, 0.25));
  });

  thing("crown", { hw: 20, h: 28, face: [0, -10, 7] }, GOLD, function (p, s) {
    p.shape([-20, 0, -20, -24, -10, -14, 0, -28, 10, -14, 20, -24, 20, 0], s.body);
    p.disc(-20, -25, 3, s.body);
    p.disc(0, -29, 3, s.body);
    p.disc(20, -25, 3, s.body);
    p.rect(-20, -6, 40, 6, 1, dark(s.body, 0.15));
    p.disc(-12, -3, 2.2, RED, true);
    p.disc(0, -3, 2.2, BLUE, true);
    p.disc(12, -3, 2.2, GREEN, true);
  });

  // one shoe or boot, toe to +x, heel at x
  function oneShoe(p, x, body) {
    p.shape([x, -3, x, -15, x + 9, -16, x + 13, -10, x + 23, -8, x + 27, -3], body);
    p.rect(x - 1, -4, 30, 4, 2, WHITE);
    p.line([x + 9, -13, x + 14, -9], 1.4, WHITE);
    p.line([x + 12, -14, x + 16, -10], 1.4, WHITE);
  }
  function oneBoot(p, x, body) {
    p.shape([x, -3, x, -30, x + 13, -30, x + 13, -13, x + 23, -10, x + 26, -3], body);
    p.rect(x - 1, -33, 16, 5, 2, dark(body, 0.18));
    p.rect(x - 1, -4, 29, 4, 2, BLACK);
  }
  wearShape("shoe", { hw: 15, h: 17, face: [-5, -8, 5] }, RED, function (p, s) { oneShoe(p, -14, s.body); });
  wearShape("shoes", { hw: 26, h: 22, face: [-12, -8, 5] }, RED, function (p, s) {
    p.shape([-6, -9, -6, -21, 3, -22, 7, -16, 18, -14, 22, -9], dark(s.body, 0.2));
    oneShoe(p, -22, s.body);
  });
  wearShape("boot", { hw: 15, h: 33, face: [-7, -20, 5.5] }, BROWN, function (p, s) { oneBoot(p, -13, s.body); });
  wearShape("boots", { hw: 24, h: 36, face: [-12, -19, 5.5] }, BROWN, function (p, s) {
    oneBoot(p, -5, dark(s.body, 0.2));
    oneBoot(p, -21, s.body);
  });

  function coatShape(p, body, hood) {
    p.shape([-12, -46, -26, -36, -30, -14, -21, -12, -16, -30, -18, 0, 18, 0, 16, -30, 21, -12, 30, -14, 26, -36, 12, -46], body);
    if (hood) {
      p.shape([-11, -46, 0, -34, 11, -46, 5, -50, -5, -50], dark(body, 0.2));
    } else {
      p.shape([-12, -46, 0, -36, -10, -32], light(body, 0.25));
      p.shape([12, -46, 0, -36, 10, -32], light(body, 0.25));
    }
    p.line([0, -34, 0, -2], 1.6, dark(body, 0.35));
  }
  wearShape("coat", { hw: 30, h: 48, face: [-8, -19, 7] }, "#2a9d8f", function (p, s) {
    coatShape(p, s.body, false);
    p.disc(4, -27, 2, YELLOW, true);
    p.disc(4, -18, 2, YELLOW, true);
    p.disc(4, -9, 2, YELLOW, true);
  });
  wearShape("jacket", { hw: 30, h: 49, face: [-8, -20, 7] }, "#e0453a", function (p, s) {
    coatShape(p, s.body, true);
    p.rect(-16, -5, 32, 5, 1, dark(s.body, 0.2), true);
    p.rect(-14, -15, 9, 2.5, 1, dark(s.body, 0.3), true);
    p.rect(5, -15, 9, 2.5, 1, dark(s.body, 0.3), true);
    p.disc(0, -32, 2, SILVER, true);
  });

  wearShape("scarf", { hw: 22, h: 30, face: [0, -23, 6] }, RED, function (p, s) {
    p.shape([4, -22, 16, -22, 18, -2, 7, -2], s.body);
    p.shape([-6, -22, 4, -22, -4, -4, -15, -6], dark(s.body, 0.1));
    p.rect(-20, -30, 40, 13, 6, s.body);
    p.line([9, -12, 16, -12], 3, light(s.body, 0.5));
    p.line([-11, -11, -5, -10], 3, light(s.body, 0.5));
    for (var x = 8; x <= 17; x += 4) p.line([x, -2, x, 0], 1.5, dark(s.body, 0.2));
    p.line([-13, -5, -14, -1], 1.5, dark(s.body, 0.2));
    p.line([-7, -4, -8, 0], 1.5, dark(s.body, 0.2));
  });

  thing("umbrella", { hw: 30, h: 56, face: [0, -44, 7] }, PURPLE, function (p, s) {
    p.bar(0, -40, 0, -6, 3, BROWN);
    p.arc(-5, -6, 5, 0, PI, 3.5, BROWN);
    p.bar(0, -52, 0, -57, 2.5, BROWN);
    p.shape(curve(0, -34, 30, 21, PI, TAU, 16).concat([20, -38, 10, -33, 0, -38, -10, -33, -20, -38]), s.body);
    p.line([0, -54, -10, -34], 1.2, light(s.body, 0.35));
    p.line([0, -54, 10, -34], 1.2, light(s.body, 0.35));
  });

  thing("kite", { hw: 26, h: 76, face: [0, -52, 8] }, RED, function (p, s) {
    var w = Math.sin(s.t * 3) * 4;
    p.line([0, -34, -8 + w, -24, 6 - w, -14, -4, -4, 4, 0], 1.3, "#555555");
    p.shape([-13 + w, -28, -8 + w, -24, -3 + w, -28, -3 + w, -20, -8 + w, -24, -13 + w, -20], YELLOW);
    p.shape([1 - w, -18, 6 - w, -14, 11 - w, -18, 11 - w, -10, 6 - w, -14, 1 - w, -10], BLUE);
    p.shape([0, -78, 22, -54, 0, -32, -22, -54], s.body);
    p.line([0, -76, 0, -34], 1.2, light(s.body, 0.45));
    p.line([-20, -54, 20, -54], 1.2, light(s.body, 0.45));
  });

  thing("balloon", { hw: 18, h: 76, face: [0, -54, 10] }, RED, function (p, s) {
    var sway = Math.sin(s.t * 1.6) * 3;
    var bob = Math.sin(s.t * 2.2) * 2;
    p.line([sway, -34 + bob, sway * 0.4 - 4, -22, 3, -11, 0, 0], 1.3, "#555555");
    p.shape([sway, -36 + bob, sway - 5, -30 + bob, sway + 5, -30 + bob], s.body);
    p.oval(sway, -55 + bob, 18, 21, s.body);
    p.oval(sway - 8, -65 + bob, 3.5, 6, light(s.body, 0.55), true);
  });

  thing("drum", { hw: 24, h: 40, face: [0, -13, 8] }, RED, function (p, s) {
    p.rect(-22, -28, 44, 28, 4, s.body);
    p.line([-21, -26, -13, -4, -6, -26], 1.5, CREAM);
    p.line([6, -26, 13, -4, 21, -26], 1.5, CREAM);
    p.rect(-23, -6, 46, 6, 2, GOLD);
    p.rect(-23, -30, 46, 5, 2, GOLD);
    p.oval(0, -30, 21, 4.5, CREAM);
    p.bar(-20, -44, -5, -33, 2.5, WOOD);
    p.bar(20, -44, 5, -33, 2.5, WOOD);
    p.disc(-5, -33, 3, CREAM);
    p.disc(5, -33, 3, CREAM);
  });

  thing("guitar", { hw: 18, h: 66, face: [0, -12, 8] }, "#c9793a", function (p, s) {
    p.rect(-3.5, -60, 7, 36, 1, "#6d4c33");
    p.rect(-6, -68, 12, 11, 3, s.body);
    p.disc(0, -13, 16, s.body);
    p.disc(0, -30, 12, s.body);
    p.disc(0, -13, 16, s.body, true);
    p.disc(0, -28, 4.5, "#4a3020", true);
    p.rect(-7, -6, 14, 3.5, 1, "#4a3020", true);
    p.line([-1.5, -5, -1.5, -60], 0.7, CREAM);
    p.line([1.5, -5, 1.5, -60], 0.7, CREAM);
  });

  thing("horn", { hw: 28, h: 30, face: [-6, -15, 6] }, GOLD, function (p, s) {
    p.bar(-24, -17, 14, -17, 6, s.body);
    p.arc(-4, -9, 8, 0, PI, 4, dark(s.body, 0.15));
    p.line([-12, -15, -12, -9], 4, s.body);
    p.line([4, -15, 4, -9], 4, s.body);
    p.shape([6, -20, 26, -30, 26, -2, 6, -14], s.body);
    p.oval(26, -16, 4, 14, dark(s.body, 0.25));
    p.rect(-29, -21, 5, 9, 2, s.body);
    for (var x = -12; x <= 0; x += 6) p.bar(x, -21, x, -26, 3, light(s.body, 0.3));
  });

  thing("bell", { hw: 18, h: 36, face: [0, -17, 8] }, GOLD, function (p, s) {
    p.disc(0, -34, 4, dark(s.body, 0.15));
    p.disc(0, -4, 4, dark(s.body, 0.3));
    p.shape(curve(0, -20, 12, 13, PI, TAU, 10).concat([14, -10, 18, -5, -18, -5, -14, -10]), s.body);
    p.rect(-19, -9, 38, 5, 2.5, s.body);
    p.line([-7, -27, -9, -15], 2.5, light(s.body, 0.5));
  });

  thing("whistle", { hw: 20, h: 26, face: [-6, -11, 7] }, SILVER, function (p, s) {
    p.arc(-10, -23, 4, 0, TAU, 2.2, BLACK);
    p.rect(-4, -21, 24, 9, 2, s.body);
    p.disc(-6, -11, 11, s.body);
    p.rect(2, -21, 6, 4, 1, BLACK, true);
  });

  thing("flag", { hw: 22, h: 66, face: [12, -52, 7] }, RED, function (p, s) {
    var w = Math.sin(s.t * 4) * 3;
    p.bar(-12, 0, -12, -64, 3.5, WOOD);
    p.shape([-11, -63, 4, -60 + w, 24, -63 - w, 24, -41 - w, 4, -38 + w, -11, -41], s.body);
    p.disc(-12, -66, 3, GOLD);
  });

  thing("key", { hw: 22, h: 22, face: [-12, -11, 6] }, GOLD, function (p, s) {
    p.rect(-4, -14, 25, 6, 2, s.body);
    p.rect(10, -10, 4, 8, 1, s.body);
    p.rect(17, -10, 4, 10, 1, s.body);
    p.disc(-12, -11, 10.5, s.body);
    p.disc(-17, -11, 3, dark(s.body, 0.45), true);
  });

  thing("coin", { hw: 13, h: 26, face: [0, -13, 8] }, GOLD, function (p, s) {
    p.disc(0, -13, 12.5, s.body);
    p.arc(0, -13, 9.5, 0, TAU, 1.5, dark(s.body, 0.2));
    p.line([-7, -19, -4, -22], 2, light(s.body, 0.6));
  });

  thing("treasure", { hw: 28, h: 40, face: [-12, -12, 7] }, "#9c6b3f", function (p, s) {
    if (s.st.open) {
      p.shape([-26, -24, -30, -46, -16, -52, 16, -52, 30, -46, 26, -24], dark(s.body, 0.35));
      blob(p, [-14, -25, 7, -2, -28, 9, 12, -26, 8, 20, -23, 5, -21, -23, 5], GOLD);
      p.disc(4, -33, 4, RED);
      p.disc(-12, -30, 3.5, BLUE);
    } else {
      p.shape(curve(0, -24, 26, 16, PI, TAU, 14), s.body);
    }
    p.rect(-27, -24, 54, 24, 3, s.body);
    p.rect(-19, -24, 5, 24, 0, GOLD, true);
    p.rect(14, -24, 5, 24, 0, GOLD, true);
    p.rect(-27, -25, 54, 4, 1, GOLD);
    p.rect(-5, -23, 10, 11, 2, GOLD);
    p.disc(0, -18, 2, BLACK, true);
    p.rect(-1, -18, 2, 4, 0, BLACK, true);
  });

  thing("present", { hw: 22, h: 44, face: [-10, -15, 8] }, GREEN, function (p, s) {
    var rib = YELLOW;
    if (s.st.open) {
      p.rect(-18, -35, 36, 7, 1, dark(s.body, 0.45));
      p.shape([14, -34, 36, -50, 42, -42, 24, -28], s.body);
      p.rect(-20, -30, 40, 30, 2, s.body);
      p.rect(4, -30, 7, 30, 0, rib, true);
      p.disc(-6, -42, 2.5, PINK, true);
      p.disc(4, -48, 2, BLUE, true);
      p.shape(starPoints(-14, -52, 6, 2.5), YELLOW);
      return;
    }
    p.rect(-20, -30, 40, 30, 2, s.body);
    p.rect(-22, -34, 44, 9, 2, light(s.body, 0.12));
    p.rect(4, -34, 7, 34, 0, rib, true);
    p.oval(1, -39, 7, 5, rib);
    p.oval(14, -39, 7, 5, rib);
    p.disc(7.5, -36, 3.5, rib);
  });

  // a jack in the box; open lets the clown spring up
  thing("toy", { hw: 20, h: 52, face: [0, -13, 8] }, BLUE, function (p, s) {
    if (s.st.open) {
      var bob = Math.sin(s.t * 6) * 2;
      p.shape([-18, -26, -34, -36, -28, -44, -14, -30], light(s.body, 0.2));
      p.line([0, -26, -6, -30, 6, -34, -6, -38, 4, -42 + bob], 2.5, "#8a8f99");
      p.disc(3, -52 + bob, 11, "#f4dcc8");
      p.shape([-8, -58 + bob, 4, -76 + bob, 13, -59 + bob], RED);
      p.disc(4, -77 + bob, 3, YELLOW);
      p.disc(0, -54 + bob, 1.5, BLACK, true);
      p.disc(8, -54 + bob, 1.5, BLACK, true);
      p.disc(4, -50 + bob, 2.5, RED, true);
      p.arc(4, -49 + bob, 5, 0.15 * PI, 0.85 * PI, 1.2, BLACK);
    } else {
      p.bar(18, -15, 26, -15, 3, SILVER);
      p.bar(26, -15, 26, -23, 3, SILVER);
      p.disc(26, -24, 3, RED);
      p.rect(-19, -33, 38, 6, 2, light(s.body, 0.2));
    }
    p.rect(-18, -27, 36, 27, 2, s.body);
    p.shape(starPoints(-11, -20, 5, 2.2), YELLOW, true);
    p.shape(starPoints(11, -7, 5, 2.2), YELLOW, true);
  });

  thing("doll", { hw: 16, h: 52, face: [0, -38, 8] }, PINK, function (p, s) {
    var skin = "#f0cfae", hair = "#c26a3a";
    p.disc(-10, -37, 5, hair);
    p.disc(10, -37, 5, hair);
    p.bar(-6, -13, -7, -3, 4.5, skin);
    p.bar(6, -13, 7, -3, 4.5, skin);
    p.oval(-8, -2.5, 4.5, 2.5, BLACK);
    p.oval(8, -2.5, 4.5, 2.5, BLACK);
    p.bar(-6, -26, -15, -17, 4, skin);
    p.bar(6, -26, 15, -17, 4, skin);
    p.shape([-6, -30, 6, -30, 14, -11, -14, -11], s.body);
    p.disc(0, -40, 11.5, skin);
    dome(p, 0, -44, 11.5, 8, hair);
    p.disc(0, -52, 2.5, s.body);
    p.disc(0, -22, 1.5, WHITE, true);
    p.disc(0, -16, 1.5, WHITE, true);
  });

  thing("teddy bear", { hw: 20, h: 50, face: [0, -36, 8.5] }, "#b9854f", function (p, s) {
    var pale = light(s.body, 0.4);
    p.disc(-10, -46, 5.5, s.body);
    p.disc(10, -46, 5.5, s.body);
    p.disc(-10, -46, 2.5, pale, true);
    p.disc(10, -46, 2.5, pale, true);
    p.bar(-9, -23, -17, -13, 8, s.body);
    p.bar(9, -23, 17, -13, 8, s.body);
    p.disc(0, -17, 13, s.body);
    p.oval(0, -15, 7, 8, pale, true);
    p.disc(-11, -6, 6.5, s.body);
    p.disc(11, -6, 6.5, s.body);
    p.disc(-11, -6, 3, pale, true);
    p.disc(11, -6, 3, pale, true);
    p.disc(0, -36, 13, s.body);
  });

  thing("blocks", { hw: 24, h: 42, face: [10, -10, 7] }, RED, function (p, s) {
    function block(x, y, c) {
      p.rect(x, y, 21, 20, 2, c);
      p.rect(x + 3, y + 3, 15, 14, 2, light(c, 0.45), true);
    }
    block(-23, -20, s.body);
    block(0, -20, BLUE);
    block(-12, -41, YELLOW);
    p.shape([-7, -28, -2, -36, 3, -28], GREEN, true);
    p.disc(-12.5, -10, 4.5, GREEN, true);
  });

  thing("puzzle", { hw: 24, h: 44, face: [-9, -12, 7] }, BLUE, function (p, s) {
    p.rect(-22, -20, 22, 20, 1, s.body);
    p.disc(2, -10, 5, s.body);
    p.rect(1, -20, 21, 20, 1, RED);
    p.disc(2, -10, 4.2, s.body, true);
    p.rect(-22, -40, 22, 20, 1, YELLOW);
    p.disc(-11, -19, 4.5, YELLOW);
    p.rect(5, -44, 19, 18, 1, GREEN);
    p.disc(5, -35, 4, GREEN);
  });

  thing("pencil", { hw: 28, h: 14, face: [-4, -7, 6] }, YELLOW, function (p, s) {
    p.rect(-27, -13, 8, 12, 3, PINK);
    p.rect(-21, -13, 5, 12, 0, SILVER);
    p.rect(-16, -13, 32, 12, 1, s.body);
    p.shape([16, -13, 29, -7, 16, -1], "#e8c29a");
    p.shape([24, -9.3, 29, -7, 24, -4.7], BLACK, true);
  });

  thing("paper", { hw: 17, h: 40, face: [0, -17, 9] }, WHITE, function (p, s) {
    p.shape([-16, 0, -16, -40, 8, -40, 16, -32, 16, 0], s.body);
    p.shape([8, -40, 8, -32, 16, -32], dark(s.body, 0.12));
    p.line([-11, -34, 2, -34], 1.2, SKY);
    p.line([-11, -29, 11, -29], 1.2, SKY);
    p.line([-11, -5, 11, -5], 1.2, SKY);
  });

  thing("letter", { hw: 22, h: 28, face: [0, -9, 6.5] }, CREAM, function (p, s) {
    if (s.st.open) {
      p.shape([-22, -24, 0, -44, 22, -24], dark(s.body, 0.1));
      p.rect(-17, -36, 34, 24, 1, WHITE);
      p.line([-11, -31, 11, -31], 1.2, GREY);
      p.line([-11, -26, 8, -26], 1.2, GREY);
      p.shape([-22, -24, 0, -12, 22, -24, 22, 0, -22, 0], s.body);
      return;
    }
    p.rect(-22, -28, 44, 28, 2, s.body);
    p.line([-21, -26, 0, -14, 21, -26], 1.4, dark(s.body, 0.3));
    p.disc(0, -16, 3, RED, true);
    p.rect(12, -9, 7, 6, 1, BLUE, true);
  });

  thing("map", { hw: 26, h: 32, face: [-9, -16, 7] }, "#ecd9a8", function (p, s) {
    p.shape([-26, -28, -9, -32, 9, -26, 26, -30, 26, -3, 9, 1, -9, -5, -26, -1], s.body);
    p.line([-9, -31, -9, -5], 1, dark(s.body, 0.18));
    p.line([9, -26, 9, 0], 1, dark(s.body, 0.18));
    p.oval(16, -21, 6, 4, SKY, true);
    p.line([-20, -7, -15, -11], 1.8, BROWN);
    p.line([-7, -9, -1, -10, 4, -13], 1.8, BROWN);
    p.line([12, -7, 19, -12], 2.2, RED);
    p.line([12, -12, 19, -7], 2.2, RED);
  });

  thing("phone", { hw: 11, h: 36, face: [0, -18, 6.5] }, BLACK, function (p, s) {
    p.rect(-11, -36, 22, 36, 4, s.body);
    p.rect(-8.5, -31, 17, 25, 1, s.st.lit ? "#fff8c4" : SKY, true);
    p.disc(0, -3.3, 1.8, SILVER, true);
    p.line([-3, -33.5, 3, -33.5], 1.4, SILVER);
  });

  thing("camera", { hw: 22, h: 30, face: [-12, -10, 6] }, "#5a6270", function (p, s) {
    p.rect(-13, -30, 14, 7, 2, s.body);
    p.rect(12, -28, 7, 4, 1, RED);
    p.rect(-22, -25, 44, 25, 4, s.body);
    p.disc(5, -12, 10, SILVER);
    p.disc(5, -12, 6.5, "#35507a", true);
    p.disc(3, -14, 2, "#ffffff", true);
    p.rect(-18, -22, 8, 5, 1, s.st.lit ? "#fff59d" : SKY, true);
  });

  thing("flashlight", { hw: 24, h: 22, face: [-8, -10, 6] }, RED, function (p, s) {
    if (s.st.lit) {
      var ctx = p.ctx;
      ctx.save();
      ctx.globalAlpha = ctx.globalAlpha * 0.55;
      p.shape([22, -16, 62, -34, 62, 0, 22, -5], "#fff59d", true);
      ctx.restore();
    }
    p.rect(-24, -17, 34, 13, 3, s.body);
    p.shape([9, -17, 22, -22, 22, 0, 9, -4], s.body);
    p.oval(22, -11, 3, 11, s.st.lit ? "#fff59d" : SILVER);
    p.rect(-8, -20, 8, 4, 1, BLACK);
  });

  thing("cup", { hw: 17, h: 28, face: [-2, -12, 8] }, BLUE, function (p, s) {
    p.arc(12, -13, 7, -0.5 * PI, 0.5 * PI, 5, "#2a2622");
    p.arc(12, -13, 7, -0.5 * PI, 0.5 * PI, 2.8, s.body);
    p.oval(-2, -25, 14, 3.5, light(s.body, 0.35));
    if (s.st.full) {
      p.oval(-2, -25.5, 13, 3, "#c97f3d", true);
      steam(p, -2, -31, s.t);
    }
    p.shape([-16, -25, -9, -23, -2, -22, 5, -23, 12, -25, 12, -4, 8, 0, -12, 0, -16, -4], s.body);
  });

  thing("bowl", { hw: 24, h: 24, face: [0, -9, 7.5] }, "#2a9d8f", function (p, s) {
    p.oval(0, -19, 23, 5, light(s.body, 0.35));
    if (s.st.full) {
      blob(p, [-10, -21, 5, 0, -23, 6, 10, -21, 5], DOUGH);
      p.disc(-4, -24, 2.5, RED, true);
      p.disc(8, -22, 2.5, GREEN, true);
    }
    cupShape(p, 0, -18, 23, 17, s.body);
    p.rect(-10, -3, 20, 3, 1, s.body);
  });

  thing("spoon", { hw: 26, h: 14, face: [16, -7, 5] }, SILVER, function (p, s) {
    p.bar(-24, -6, 6, -7, 4.5, s.body);
    p.oval(16, -7, 11, 7, s.body);
    p.oval(14, -8.5, 5, 2.5, light(s.body, 0.6), true);
    if (s.st.full) dome(p, 16, -9, 8, 6, DOUGH);
  });

  thing("pot", { hw: 27, h: 36, face: [0, -12, 8.5] }, "#6b7683", function (p, s) {
    p.bar(-24, -19, -28, -19, 4, BLACK);
    p.bar(24, -19, 28, -19, 4, BLACK);
    p.rect(-22, -25, 44, 25, 6, s.body);
    if (s.st.full || s.st.open) {
      p.oval(0, -25, 22, 4.5, light(s.body, 0.25));
      if (s.st.full) {
        p.oval(0, -25.5, 19, 3.5, ORANGE, true);
        steam(p, 0, -30, s.t);
      }
    } else {
      dome(p, 0, -25, 23, 8, light(s.body, 0.2));
      p.rect(-5, -37, 10, 5, 2, BLACK);
    }
  });

  thing("bucket", { hw: 20, h: 40, face: [0, -13, 8] }, YELLOW, function (p, s) {
    p.arc(0, -27, 17, PI, TAU, 2.2, "#777d85");
    p.oval(0, -28, 19, 4.5, dark(s.body, 0.35));
    if (s.st.full) p.oval(0, -28.5, 17, 4, WATER, true);
    p.shape([-19, -28, -14, -25, 0, -23.5, 14, -25, 19, -28, 14, 0, -14, 0], s.body);
    p.line([-16, -19, 16, -19], 1.6, dark(s.body, 0.18));
    p.disc(-17, -27, 2, "#777d85");
    p.disc(17, -27, 2, "#777d85");
  });

  thing("broom", { hw: 16, h: 68, face: [0, -15, 7] }, RED, function (p, s) {
    p.bar(0, -24, 0, -66, 4.5, s.body);
    p.shape([-8, -26, 8, -26, 16, 0, 9, -3, 4, 0, -2, -3, -8, 0, -16, 0], "#e8c15a");
    p.line([-5, -22, -10, -4], 1.2, "#b8902e");
    p.line([5, -22, 10, -4], 1.2, "#b8902e");
    p.rect(-9, -29, 18, 6, 2, BROWN);
  });

  thing("shovel", { hw: 14, h: 66, face: [0, -15, 7] }, SILVER, function (p, s) {
    p.bar(0, -26, 0, -58, 4.5, WOOD);
    p.arc(0, -61, 6, 0, TAU, 5.5, "#2a2622");
    p.arc(0, -61, 6, 0, TAU, 3, RED);
    p.shape([-12, -28, 12, -28, 13, -10, 7, -2, 0, 0, -7, -2, -13, -10], s.body);
    p.rect(-4, -33, 8, 8, 2, dark(s.body, 0.2));
  });

  thing("rope", { hw: 24, h: 26, face: [0, -13, 6] }, "#d8ae6a", function (p, s) {
    if (s.st.cut) {
      p.bar(-26, -6, -14, -16, 5, s.body);
      p.bar(-14, -16, -5, -5, 5, s.body);
      p.bar(5, -7, 16, -17, 5, s.body);
      p.bar(16, -17, 26, -5, 5, s.body);
      p.line([-5, -5, -1, -2, -6, -1], 1.5, s.body);
      p.line([5, -7, 2, -3, 7, -2], 1.5, s.body);
      return;
    }
    p.oval(0, -12, 22, 12, s.body);
    p.oval(0, -12, 16, 8, dark(s.body, 0.25), true);
    p.oval(0, -12, 12, 6, s.body, true);
    p.oval(0, -12, 7, 3.2, dark(s.body, 0.4), true);
    p.bar(14, -4, 27, -3, 4.5, s.body);
    for (var x = -15; x <= 15; x += 10) p.line([x, -3, x + 4, -6], 1, dark(s.body, 0.3));
  }, { ownCut: true });

  thing("ladder", { hw: 20, h: 96, face: [0, -52, 7] }, WOOD, function (p, s) {
    for (var y = -14; y > -90; y -= 16) p.bar(-13, y, 13, y, 4.5, s.body);
    p.bar(-17, -2, -12, -94, 5, s.body);
    p.bar(17, -2, 12, -94, 5, s.body);
  });

  thing("stick", { hw: 28, h: 18, face: [-2, -7, 5] }, "#8d6748", function (p, s) {
    p.bar(8, -7, 17, -17, 4, s.body);
    p.bar(-27, -4, 26, -9, 7, s.body);
    p.line([-18, -5, -8, -5], 1.2, light(s.body, 0.3));
    leaf(p, 19, -18, 4, 2.5);
  });

  thing("feather", { hw: 12, h: 56, face: [0, -29, 6] }, "#4fc3f7", function (p, s) {
    p.shape([0, -8, -7, -14, -10, -24, -5, -23, -10, -31, -8, -40, -1, -49, 8, -55, 11, -45, 10, -34, 5, -33, 10, -28, 7, -17], s.body);
    p.line([-2, 0, 0, -14, 1, -34, 6, -50], 1.8, "#2a2622");
    p.line([1, -20, -6, -26], 1.2, dark(s.body, 0.3));
    p.line([1, -37, 7, -43], 1.2, dark(s.body, 0.3));
  });

  thing("wand", { hw: 16, h: 58, face: [6, -44, 6] }, "#f5d033", function (p, s) {
    p.bar(-9, -1, 4, -38, 4, BLACK);
    p.bar(-9, -1, -5.5, -11, 4, WHITE);
    p.shape(starPoints(6, -44, 15, 7), s.body);
    var tw = Math.sin(s.t * 5) > 0 ? 1 : 0.5;
    p.shape(starPoints(-12, -46, 5 * tw, 2 * tw), WHITE);
    p.shape(starPoints(20, -26, 4 * (1.5 - tw), 1.6 * (1.5 - tw)), WHITE);
  });

  thing("seed", { hw: 10, h: 16, face: [0, -7, 5] }, "#a97b48", function (p, s) {
    if (s.st.grown) {
      p.oval(0, -3, 16, 4, SOIL);
      p.bar(0, -4, 0, -26, 3.5, GREEN);
      leaf(p, -8, -25, 9, 5);
      leaf(p, 8, -29, 9, 5);
      p.disc(0, -30, 4, PINK);
      return;
    }
    if (s.st.planted) {
      dome(p, 0, 0, 18, 9, SOIL);
      p.oval(0, -8, 3, 2, s.body, true);
      return;
    }
    p.shape([0, -17, 6, -12, 9, -6, 6, -1, 0, 0, -6, -1, -9, -6, -6, -12], s.body);
    p.line([3, -12, 6, -6], 1.4, light(s.body, 0.4));
  });

  // ---------- things to ride ----------

  // wheels spin with the gait phase, so they turn when the thing moves
  function wheel(p, s, x, r) {
    var tyre = s.col.wheels || BLACK;
    var phase = (s.e && s.e.phase) || 0;
    p.disc(x, -r, r, tyre);
    p.disc(x, -r, r * 0.62, light(tyre, 0.75), true);
    for (var i = 0; i < 3; i++) {
      var a = phase + i * PI / 3;
      var dx = Math.cos(a) * r * 0.6, dy = Math.sin(a) * r * 0.6;
      p.line([x - dx, -r - dy, x + dx, -r + dy], 1.4, dark(tyre, 0.1));
    }
    p.disc(x, -r, r * 0.22, "#777d85", true);
  }
  function pane(p, x, y, w, h, lit) { p.rect(x, y, w, h, 3, lit ? "#fff59d" : SKY); }

  function ride(kind, dims, body, draw) { thing(kind, dims, body, draw); }

  ride("bike", { hw: 36, h: 46, face: [2, -24, 5.5], seat: 34 }, RED, function (p, s) {
    wheel(p, s, -22, 14);
    wheel(p, s, 22, 14);
    p.bar(-22, -14, -4, -16, 3.5, s.body);
    p.bar(-22, -14, -9, -32, 3.5, s.body);
    p.bar(-4, -16, -11, -35, 3.5, s.body);
    p.bar(-9, -31, 14, -32, 3.5, s.body);
    p.bar(-4, -16, 14, -32, 3.5, s.body);
    p.bar(22, -14, 12, -40, 3.5, s.body);
    p.bar(12, -41, 20, -44, 3, BLACK);
    p.rect(-18, -38, 13, 4.5, 2, BLACK);
    p.disc(-4, -16, 4, SILVER);
    p.disc(2, -24, 5.5, s.body);
  });

  ride("scooter", { hw: 28, h: 50, face: [14, -26, 6], seat: 9 }, "#2a9d8f", function (p, s) {
    p.bar(17, -9, 12, -46, 4, SILVER);
    p.bar(6, -47, 18, -49, 4, BLACK);
    p.rect(-24, -12, 38, 6, 3, s.body);
    p.shape([10, -6, 14, -36, 20, -35, 21, -12], s.body);
    wheel(p, s, -20, 7);
    wheel(p, s, 20, 7);
  });

  ride("wagon", { hw: 34, h: 34, face: [2, -21, 8], seat: 26 }, RED, function (p, s) {
    p.bar(26, -15, 40, -30, 3.5, BLACK);
    p.bar(37, -32, 44, -28, 3.5, BLACK);
    p.shape([-30, -30, 30, -30, 26, -10, -26, -10], s.body);
    p.rect(-32, -33, 64, 5, 2, dark(s.body, 0.15));
    wheel(p, s, -18, 8);
    wheel(p, s, 18, 8);
  });

  ride("car", { hw: 45, h: 46, face: [7, -19, 7], seat: 40 }, RED, function (p, s) {
    p.shape([-28, -24, -18, -44, 14, -44, 26, -24], s.body);
    pane(p, -18, -39, 15, 14, s.st.lit);
    pane(p, 1, -39, 14, 14, s.st.lit);
    if (s.st.open) p.shape([-2, -26, -20, -30, -22, -8, -2, -9], dark(s.body, 0.15));
    p.rect(-45, -27, 90, 20, 8, s.body);
    p.rect(40, -23, 6, 6, 2, s.st.lit ? "#fff59d" : "#ffe082");
    p.rect(-46, -23, 5, 6, 2, "#ff8a65");
    p.line([-1, -25, -1, -9], 1.2, dark(s.body, 0.25));
    p.rect(3, -22, 8, 2.5, 1, dark(s.body, 0.35), true);
    wheel(p, s, -26, 10);
    wheel(p, s, 25, 10);
  });

  ride("truck", { hw: 54, h: 56, face: [33, -23, 8], seat: 42 }, BLUE, function (p, s) {
    p.rect(-52, -42, 64, 32, 3, light(s.body, 0.25));
    p.line([-50, -37, 10, -37], 2, dark(light(s.body, 0.25), 0.15));
    p.shape([14, -10, 14, -54, 38, -54, 46, -34, 54, -30, 54, -10], s.body);
    pane(p, 20, -49, 18, 17, s.st.lit);
    p.rect(50, -26, 5, 6, 2, s.st.lit ? "#fff59d" : "#ffe082");
    p.rect(-54, -13, 108, 5, 2, "#5a6270");
    wheel(p, s, -36, 11);
    wheel(p, s, -10, 11);
    wheel(p, s, 34, 11);
  });

  ride("bus", { hw: 65, h: 66, face: [46, -29, 8], seat: 66 }, YELLOW, function (p, s) {
    p.rect(-65, -64, 130, 54, 10, s.body);
    for (var x = -58; x <= 18; x += 19) pane(p, x, -56, 15, 18, s.st.lit);
    pane(p, 40, -56, 20, 18, s.st.lit);
    if (s.st.open) p.rect(16, -34, 17, 24, 2, "#4a4f57");
    else {
      p.rect(16, -34, 17, 24, 2, dark(s.body, 0.12));
      p.line([24.5, -33, 24.5, -11], 1.2, dark(s.body, 0.4));
    }
    p.rect(-65, -36, 78, 4, 1, BLACK, true);
    p.rect(60, -22, 6, 7, 2, "#ffe082");
    p.rect(-66, -22, 5, 7, 2, "#e0453a");
    wheel(p, s, -40, 12);
    wheel(p, s, 40, 12);
  });

  ride("train", { hw: 75, h: 70, face: [30, -30, 11], seat: 62 }, RED, function (p, s) {
    var puff = (s.t * 0.5) % 1;
    p.disc(48 - puff * 10, -68 - puff * 16, 5 + puff * 5, "#eceff1");
    p.disc(40 - puff * 16, -78 - puff * 10, 4 + puff * 3, "#eceff1");
    p.rect(-74, -46, 40, 34, 4, BLUE);
    pane(p, -68, -40, 12, 13, s.st.lit);
    pane(p, -52, -40, 12, 13, s.st.lit);
    p.bar(-36, -18, -28, -18, 3, BLACK);
    p.rect(-28, -58, 36, 46, 3, s.body);
    p.rect(-32, -63, 44, 8, 3, BLACK);
    pane(p, -20, -50, 20, 18, s.st.lit);
    p.rect(4, -44, 58, 32, 14, s.body);
    p.rect(42, -58, 12, 16, 2, BLACK);
    p.rect(39, -62, 18, 6, 2, BLACK);
    p.disc(62, -36, 4.5, "#ffe082");
    p.rect(-28, -18, 96, 7, 2, "#5a6270");
    p.shape([64, -18, 76, -4, 62, -4], GOLD);
    wheel(p, s, -66, 8);
    wheel(p, s, -44, 8);
    wheel(p, s, -12, 12);
    wheel(p, s, 20, 9);
    wheel(p, s, 46, 9);
  });

  ride("tractor", { hw: 48, h: 66, face: [24, -30, 9], seat: 48 }, GREEN, function (p, s) {
    p.bar(-22, -38, -20, -62, 3.5, BLACK);
    p.bar(4, -38, 2, -62, 3.5, BLACK);
    p.rect(-28, -67, 38, 7, 3, s.body);
    p.bar(16, -40, 16, -54, 5, BLACK);
    p.bar(-6, -38, 0, -47, 3, BLACK);
    p.rect(-8, -42, 48, 26, 6, s.body);
    p.rect(-30, -34, 30, 18, 4, s.body);
    p.line([33, -36, 33, -22], 1.6, dark(s.body, 0.3));
    p.line([37, -36, 37, -22], 1.6, dark(s.body, 0.3));
    wheel(p, s, -26, 22);
    wheel(p, s, 34, 12);
  });

  function water(p, hw, t) {
    var pts = [];
    for (var i = 0; i <= 12; i++) {
      var x = -hw + i * hw / 6;
      pts.push(x, -5 + Math.sin(t * 3 + i * 1.4) * 2);
    }
    pts.push(hw, 1, -hw, 1);
    p.shape(pts, "#90caf9");
  }

  ride("boat", { hw: 45, h: 80, face: [2, -14, 9], seat: 24 }, "#c9793a", function (p, s) {
    var sail = s.col.sail || WHITE;
    p.bar(-6, -24, -6, -78, 4, WOOD);
    p.shape([-2, -74, 30, -34, -2, -32], sail);
    p.shape([-10, -68, -32, -34, -10, -34], dark(sail, 0.08));
    p.shape([-6, -79, 10, -76, -6, -72], RED);
    p.shape([-46, -26, 46, -26, 32, -2, -30, -2], s.body);
    p.rect(-46, -28, 92, 5, 2, dark(s.body, 0.18));
  });

  ride("ship", { hw: 70, h: 104, face: [6, -22, 11], seat: 38 }, "#8a5a3a", function (p, s) {
    var sail = s.col.sail || WHITE;
    p.bar(-26, -36, -26, -90, 4.5, "#6d4c33");
    p.bar(18, -36, 18, -102, 4.5, "#6d4c33");
    p.shape([-44, -84, -8, -84, -5, -48, -46, -48], sail);
    p.shape([-4, -94, 40, -94, 46, -48, -2, -48], sail);
    p.shape([18, -104, 34, -100, 18, -95], RED);
    p.shape([-26, -92, -40, -88, -26, -85], RED);
    p.shape([-70, -46, -44, -46, -42, -36, 48, -36, 74, -46, 56, -2, -58, -2], s.body);
    p.line([-60, -30, 62, -30], 2.5, GOLD);
    for (var x = -44; x <= 44; x += 22) {
      if (x === 0) continue;
      p.disc(x, -18, 4.5, s.st.lit ? "#fff59d" : SKY);
    }
  });

  ride("plane", { hw: 62, h: 46, face: [38, -20, 8], seat: 34 }, "#e8edf2", function (p, s) {
    var trim = s.col.wings || "#e0453a";
    p.shape([-58, -20, -62, -46, -48, -46, -34, -24], trim);
    p.shape([-4, -26, -22, -44, -10, -44, 14, -26], dark(trim, 0.15));
    p.rect(-60, -32, 116, 22, 11, s.body);
    for (var x = -34; x <= 4; x += 13) p.disc(x, -23, 3.8, s.st.lit ? "#fff59d" : SKY);
    pane(p, 40, -30, 12, 6, s.st.lit);
    p.shape([-2, -18, -28, 0, -12, 0, 22, -18], trim);
    p.rect(56, -23, 4, 6, 1, BLACK);
    var spin = Math.abs(Math.cos(((s.e && s.e.phase) || 0) * 3));
    p.oval(61, -20, 2.5, 4 + 12 * spin, "#777d85");
    wheel(p, s, 26, 6);
  });

  ride("rocket", { hw: 28, h: 104, face: [0, -38, 11], seat: 56 }, "#e8edf2", function (p, s) {
    var trim = s.col.wings || RED;
    var moving = (s.e && (s.e.y < 0 || s.e.pose === "fly")) || s.st.lit;
    if (moving) {
      var f = Math.sin(s.t * 20) * 4;
      p.shape([-11, -13, 11, -13, 4 , 4 + f, 0, -1, -4, 8 - f], ORANGE);
      p.shape([-6, -13, 6, -13, 0, 0 + f], YELLOW, true);
    }
    p.shape([-14, -42, -30, -14, -30, 0, -13, -18], trim);
    p.shape([14, -42, 30, -14, 30, 0, 13, -18], trim);
    p.shape([0, -104, 10, -92, 17, -74, 19, -52, 16, -14, -16, -14, -19, -52, -17, -74, -10, -92], s.body);
    p.shape([0, -104, 10, -92, 14, -83, -14, -83, -10, -92], trim);
    p.disc(0, -66, 10, SILVER);
    p.disc(0, -66, 7, SKY, true);
    p.rect(-11, -17, 22, 7, 2, "#5a6270");
    p.rect(-2, -26, 4, 20, 2, trim);
  });

  // ---------- furniture and house things ----------

  thing("chair", { hw: 18, h: 56, face: [-10, -42, 7], seat: 26 }, WOOD, function (p, s) {
    p.bar(-14, -3, -14, -23, 4.5, dark(s.body, 0.15));
    p.bar(14, -3, 14, -23, 4.5, s.body);
    p.bar(-15, -24, -15, -52, 5, s.body);
    p.rect(-18, -56, 16, 28, 5, s.body);
    p.rect(-18, -27, 36, 7, 2, s.body);
    p.bar(-9, -3, -9, -21, 4, dark(s.body, 0.15));
    p.bar(8, -3, 8, -21, 4, dark(s.body, 0.15));
  });

  thing("table", { hw: 40, h: 44, face: [0, -38, 5.5], seat: 44 }, WOOD, function (p, s) {
    p.bar(-32, -3, -32, -36, 6, dark(s.body, 0.12));
    p.bar(32, -3, 32, -36, 6, dark(s.body, 0.12));
    p.rect(-34, -38, 68, 8, 1, dark(s.body, 0.1));
    p.rect(-40, -44, 80, 9, 3, s.body);
  });

  thing("bed", { hw: 45, h: 46, face: [-4, -18, 8], seat: 27 }, BLUE, function (p, s) {
    p.rect(-45, -46, 9, 46, 3, WOOD);
    p.rect(38, -32, 7, 32, 3, WOOD);
    p.rect(-37, -16, 76, 10, 2, WOOD);
    p.rect(-37, -26, 76, 12, 4, WHITE);
    p.rect(-35, -34, 22, 11, 5, "#ffffff");
    p.rect(-14, -29, 53, 18, 5, s.body);
    p.rect(-15, -29, 8, 18, 2, light(s.body, 0.5));
  });

  thing("couch", { hw: 48, h: 46, face: [0, -30, 8], seat: 22 }, PURPLE, function (p, s) {
    p.bar(-38, -2, -38, -6, 5, BROWN);
    p.bar(38, -2, 38, -6, 5, BROWN);
    p.rect(-40, -46, 80, 34, 10, s.body);
    p.rect(-40, -22, 80, 17, 4, dark(s.body, 0.1));
    p.rect(-38, -23, 37, 9, 4, light(s.body, 0.15));
    p.rect(1, -23, 37, 9, 4, light(s.body, 0.15));
    p.rect(-49, -30, 14, 26, 7, s.body);
    p.rect(35, -30, 14, 26, 7, s.body);
  });

  // a door in a wall or gate, open shows the dark inside
  function doorway(p, x, w, h, colour, open) {
    if (open) {
      p.rect(x - w / 2, -h, w, h, 3, "#4a3b33");
      p.shape([x - w / 2, -h, x - w / 2 - w * 0.45, -h + 5, x - w / 2 - w * 0.45, 3, x - w / 2, 0], colour);
      p.disc(x - w / 2 - w * 0.32, -h * 0.45, 2, GOLD);
    } else {
      p.rect(x - w / 2, -h, w, h, 3, colour);
      p.disc(x + w * 0.28, -h * 0.45, 2, GOLD);
    }
  }

  thing("door", { hw: 24, h: 80, face: [0, -56, 9] }, BROWN, function (p, s) {
    var wood = s.col.door || s.body;
    p.rect(-24, -80, 48, 80, 3, light(wood, 0.5));
    doorway(p, 0, 36, 72, wood, s.st.open);
    if (!s.st.open) p.rect(-12, -36, 24, 26, 2, dark(wood, 0.12), true);
  });

  thing("window", { hw: 26, h: 64, face: [-9, -44, 7] }, WHITE, function (p, s) {
    var glassCol = s.st.lit ? "#fff59d" : SKY;
    p.rect(-24, -62, 48, 52, 3, s.body);
    p.rect(-20, -58, 40, 44, 1, s.st.open ? "#86c5ee" : glassCol, true);
    if (s.st.open) {
      p.shape([-20, -58, -34, -52, -34, -8, -20, -14], glassCol);
      p.shape([20, -58, 34, -52, 34, -8, 20, -14], glassCol);
    } else {
      p.rect(-1.5, -58, 3, 44, 0, s.body, true);
      p.rect(-20, -37.5, 40, 3, 0, s.body, true);
      p.line([7, -53, 14, -46], 2, "#ffffff");
    }
    p.rect(-28, -12, 56, 7, 2, s.body);
  });

  thing("lamp", { hw: 18, h: 56, face: [0, -44, 8] }, "#f2b84b", function (p, s) {
    if (s.st.lit) {
      var ctx = p.ctx;
      ctx.save();
      ctx.globalAlpha = ctx.globalAlpha * 0.4;
      p.disc(0, -42, 34, "#fff59d", true);
      p.disc(0, -42, 24, "#fff9c4", true);
      ctx.restore();
    }
    p.oval(0, -4, 13, 5, "#5a6270");
    p.bar(0, -6, 0, -32, 4, "#5a6270");
    p.shape([-10, -56, 10, -56, 18, -30, -18, -30], s.st.lit ? light(s.body, 0.55) : s.body);
    p.line([14, -30, 14, -20], 1, BLACK);
    p.disc(14, -19, 1.8, GOLD, true);
  });

  thing("clock", { hw: 22, h: 52, face: [0, -28, 10] }, RED, function (p, s) {
    p.bar(-12, -9, -17, -2, 4, dark(s.body, 0.25));
    p.bar(12, -9, 17, -2, 4, dark(s.body, 0.25));
    p.disc(-13, -48, 7, GOLD);
    p.disc(13, -48, 7, GOLD);
    p.disc(0, -28, 22, s.body);
    p.disc(0, -28, 17, WHITE, true);
    for (var i = 0; i < 12; i++) {
      var a = i * PI / 6;
      p.disc(Math.cos(a) * 13.5, -28 + Math.sin(a) * 13.5, 1.1, BLACK, true);
    }
    var minute = s.t * 0.6 - PI / 2, hour = s.t * 0.05 - PI / 6;
    p.line([0, -28, Math.cos(minute) * 12, -28 + Math.sin(minute) * 12], 2, BLACK);
    p.line([0, -28, Math.cos(hour) * 8, -28 + Math.sin(hour) * 8], 3, BLACK);
    p.disc(0, -28, 2, RED, true);
  });

  thing("mirror", { hw: 22, h: 80, face: [0, -48, 10] }, GOLD, function (p, s) {
    p.bar(-4, -10, -15, -2, 5, s.body);
    p.bar(4, -10, 15, -2, 5, s.body);
    p.oval(0, -45, 21, 35, s.body);
    p.oval(0, -45, 16, 30, "#d6eef8", true);
    p.line([-10, -60, -4, -70], 2.5, "#ffffff");
    p.line([6, -20, 11, -30], 2.5, "#ffffff");
  });

  thing("bathtub", { hw: 44, h: 44, face: [0, -15, 9], seat: 24 }, WHITE, function (p, s) {
    p.bar(-28, -7, -32, -2, 5, GOLD);
    p.bar(28, -7, 32, -2, 5, GOLD);
    p.bar(34, -30, 34, -42, 4, SILVER);
    p.bar(34, -42, 26, -40, 4, SILVER);
    if (s.st.full) {
      blob(p, [-28, -32, 7, -18, -35, 8, -8, -31, 6, 14, -32, 6, 22, -34, 7], "#ffffff");
      p.disc(-24, -46 + Math.sin(s.t * 2) * 3, 3, "#e1f5fe");
      p.disc(4, -44 + Math.sin(s.t * 2 + 2) * 3, 2.2, "#e1f5fe");
    }
    p.shape([-40, -28, 40, -28, 36, -12, 28, -5, -28, -5, -36, -12], s.body);
    p.rect(-44, -33, 88, 7, 3, s.body);
    if (s.st.full) p.rect(-38, -33, 76, 2, 1, WATER, true);
  });

  thing("tent", { hw: 45, h: 62, face: [-21, -18, 9] }, ORANGE, function (p, s) {
    p.line([-30, -22, -52, 0], 1.2, BROWN);
    p.line([30, -22, 52, 0], 1.2, BROWN);
    p.shape([-45, 0, 0, -60, 45, 0], s.body);
    if (s.st.open) {
      p.shape([-16, 0, 0, -38, 16, 0], "#3d2f2a");
      p.shape([-16, 0, 0, -38, -22, -5], light(s.body, 0.3));
      p.shape([16, 0, 0, -38, 22, -5], light(s.body, 0.3));
    } else {
      p.shape([-14, 0, 0, -38, 14, 0], dark(s.body, 0.15));
      p.line([0, -38, 0, -2], 1.4, dark(s.body, 0.4));
    }
    p.bar(0, -60, 0, -66, 2.5, BROWN);
    p.shape([0, -68, 12, -64, 0, -60], RED);
  });

  thing("blanket", { hw: 40, h: 22, face: [0, -10, 7], seat: 14 }, "#2a9d8f", function (p, s) {
    p.shape([-40, 0, -38, -14, -20, -22, 0, -18, 20, -22, 38, -14, 40, 0, 20, -3, 0, 0, -20, -3], s.body);
    p.line([-28, -17, -30, -3], 2.5, light(s.body, 0.45));
    p.line([28, -17, 30, -3], 2.5, light(s.body, 0.45));
    p.line([-37, -12, -18, -17], 2, YELLOW);
    p.line([18, -17, 37, -12], 2, YELLOW);
  });

  thing("pillow", { hw: 28, h: 28, face: [0, -13, 9], seat: 18 }, "#a8d5f2", function (p, s) {
    p.shape([-28, -28, -14, -24, 0, -23, 14, -24, 28, -28, 24, -14, 28, 0, 14, -4, 0, -5, -14, -4, -28, 0, -24, -14], s.body);
    p.line([-20, -20, -14, -18], 1.5, dark(s.body, 0.15));
    p.line([14, -8, 20, -7], 1.5, dark(s.body, 0.15));
  });

  thing("nest", { hw: 30, h: 28, face: [0, -9, 7], seat: 14 }, "#a9793f", function (p, s) {
    p.oval(0, -16, 27, 7, dark(s.body, 0.3));
    p.oval(-10, -18, 6, 8, "#cdeefb");
    p.oval(3, -20, 6, 8, "#cdeefb");
    p.oval(14, -17, 6, 8, "#cdeefb");
    cupShape(p, 0, -16, 30, 16, s.body);
    p.line([-26, -13, -6, -6, 14, -13], 1.6, light(s.body, 0.35));
    p.line([-18, -4, 4, -12, 26, -10], 1.6, dark(s.body, 0.25));
    p.line([-30, -18, -12, -12], 1.6, s.body);
    p.line([30, -19, 14, -12], 1.6, s.body);
  });

  // ---------- places and scenery ----------

  function scenery(kind, dims, body, draw, extra) { thing(kind, dims, body, draw, extra); }

  function win(p, x, y, w, h, lit) {
    p.rect(x, y, w, h, 2, lit ? "#fff59d" : SKY);
    p.rect(x + w / 2 - 1, y, 2, h, 0, WHITE, true);
    p.rect(x, y + h / 2 - 1, w, 2, 0, WHITE, true);
  }

  scenery("house", { hw: 72, h: 136, face: [0, -66, 11] }, WHITE, function (p, s) {
    var wall = s.col.wall || "#f7f6f1", roof = s.col.roof || GREY, door = s.col.door || BROWN;
    p.rect(-62, -88, 124, 88, 3, wall);
    p.shape([-72, -86, 0, -136, 72, -86], roof);
    doorway(p, 0, 28, 46, door, s.st.open);
    win(p, 22, -70, 26, 26, s.st.lit);
    win(p, -48, -70, 26, 26, s.st.lit);
  });

  scenery("tree", { hw: 60, h: 160, face: [0, -44, 8] }, GREEN, function (p, s) {
    var trunk = s.col.trunk || BROWN, leaves = s.col.leaves || GREEN;
    if (s.st.cut) {
      p.rect(-12, -22, 24, 22, 3, trunk);
      p.oval(0, -22, 12, 4, TAN);
      p.oval(0, -22, 6, 2, WOOD, true);
      return;
    }
    if (s.st.planted && !s.st.grown) {
      dome(p, 0, 0, 18, 8, SOIL);
      p.bar(0, -6, 0, -30, 4, trunk);
      leaf(p, -7, -30, 8, 5, leaves);
      leaf(p, 7, -36, 8, 5, leaves);
      return;
    }
    p.rect(-9, -78, 18, 78, 4, trunk);
    p.disc(-28, -92, 32, leaves);
    p.disc(28, -96, 32, leaves);
    p.disc(0, -120, 40, light(leaves, 0.06));
  }, { ownCut: true });

  scenery("flower", { hw: 16, h: 62, face: [0, -50, 6.5] }, PINK, function (p, s) {
    var stem = s.col.stem || GREEN;
    var tip = s.st.cut ? -8 : 0;
    p.bar(tip, 0, 0, -46, 4, stem);
    leaf(p, -8, -22, 8, 4, stem);
    leaf(p, 8, -30, 8, 4, stem);
    for (var i = 0; i < 6; i++) {
      var a = i / 6 * TAU;
      p.disc(Math.cos(a) * 9, -50 + Math.sin(a) * 9, 6, s.body);
    }
    p.disc(0, -50, 6, dark(s.body, 0.25));
    if (s.st.planted) dome(p, 0, 0, 16, 7, SOIL);
  }, { ownCut: true });

  scenery("school", { hw: 80, h: 134, face: [0, -66, 9] }, "#c96a52", function (p, s) {
    var wall = s.col.wall || "#d8735a", roof = s.col.roof || "#6b7683", door = s.col.door || NAVY;
    p.rect(-76, -76, 152, 76, 2, wall);
    p.shape([-82, -74, -64, -92, 64, -92, 82, -74], roof);
    p.rect(-18, -114, 36, 40, 2, wall);
    p.shape([-24, -112, 0, -134, 24, -112], roof);
    p.shape([-7, -96, -4, -108, 4, -108, 7, -96], GOLD);
    p.disc(0, -95, 2.5, GOLD);
    p.bar(58, -92, 58, -126, 2.5, SILVER);
    p.shape([59, -126, 80, -123 + Math.sin(s.t * 4) * 2, 59, -114], RED);
    for (var x = -68; x <= 48; x += 28) {
      if (x > -30 && x < 10) continue;
      win(p, x, -58, 20, 24, s.st.lit);
    }
    win(p, 46, -58, 20, 24, s.st.lit);
    doorway(p, 0, 30, 46, door, s.st.open);
  });

  scenery("store", { hw: 66, h: 110, face: [0, -88, 9] }, "#f3d9a4", function (p, s) {
    var wall = s.col.wall || "#f3d9a4", roof = s.col.roof || RED, door = s.col.door || "#2a9d8f";
    p.rect(-62, -102, 124, 102, 3, wall);
    p.rect(-66, -110, 132, 10, 3, dark(wall, 0.25));
    p.rect(-24, -98, 48, 22, 4, WHITE);
    p.disc(-14, -87, 5, RED, true);
    p.disc(14, -87, 5, GREEN, true);
    for (var i = 0; i < 8; i++) {
      var x = -64 + i * 16;
      var stripe = i % 2 ? WHITE : roof;
      p.disc(x + 8, -58, 8, stripe);
      p.rect(x, -72, 16, 14, 0, stripe);
    }
    win(p, -54, -44, 56, 34, s.st.lit);
    p.disc(-40, -17, 6, ORANGE, true);
    p.disc(-24, -16, 6, RED, true);
    p.disc(-12, -17, 6, GREEN, true);
    doorway(p, 32, 30, 46, door, s.st.open);
  });

  // a barn front with its big doors
  function barnShape(p, s, x, scale) {
    var wall = s.col.wall || "#c0392b", roof = s.col.roof || "#6d4c41", door = s.col.door || "#a5322a";
    function at(list) {
      var out = [];
      for (var i = 0; i < list.length; i += 2) out.push(x + list[i] * scale, list[i + 1] * scale);
      return out;
    }
    p.shape(at([-72, 0, -72, -66, -52, -94, 0, -114, 52, -94, 72, -66, 72, 0]), wall);
    p.line(at([-80, -62, -55, -97, 0, -119, 55, -97, 80, -62]), 8 * scale, roof);
    p.rect(x - 11 * scale, -92 * scale, 22 * scale, 20 * scale, 2, s.st.lit ? "#fff59d" : "#f7e7b0");
    if (s.st.open) {
      p.rect(x - 34 * scale, -58 * scale, 68 * scale, 58 * scale, 1, "#4a3b33");
      p.shape(at([-34, -58, -52, -52, -52, 3, -34, 0]), door);
      p.shape(at([34, -58, 52, -52, 52, 3, 34, 0]), door);
      p.line(at([-28, -6, -14, -12, 0, -5, 16, -12, 28, -6]), 4 * scale, "#e8c15a");
    } else {
      p.rect(x - 34 * scale, -58 * scale, 68 * scale, 58 * scale, 1, door);
      p.line(at([-32, -56, -2, -2]), 3 * scale, WHITE);
      p.line(at([-2, -56, -32, -2]), 3 * scale, WHITE);
      p.line(at([2, -56, 32, -2]), 3 * scale, WHITE);
      p.line(at([32, -56, 2, -2]), 3 * scale, WHITE);
      p.line(at([0, -58, 0, 0]), 3 * scale, WHITE);
    }
  }

  scenery("barn", { hw: 80, h: 122, face: [-52, -38, 10] }, "#c0392b", function (p, s) { barnShape(p, s, 0, 1); });

  // square battlements on a wall top
  function teeth(p, x, y, w, n, c) {
    var step = w / (n * 2 - 1);
    for (var i = 0; i < n; i++) p.rect(x + i * step * 2, y - 9, step, 11, 1, c);
  }

  scenery("castle", { hw: 90, h: 165, face: [0, -76, 12] }, "#b9bec9", function (p, s) {
    var wall = s.col.wall || "#c3c8d2", roof = s.col.roof || PURPLE, door = s.col.door || "#8d6748";
    teeth(p, -54, -88, 108, 6, wall);
    p.rect(-54, -92, 108, 92, 2, wall);
    for (var side = -1; side <= 1; side += 2) {
      var x = side * 68;
      p.rect(x - 20, -116, 40, 116, 3, light(wall, 0.12));
      p.shape([x - 26, -114, x, -150, x + 26, -114], roof);
      p.bar(x, -150, x, -164, 2.5, SILVER);
      p.shape([x, -165, x + 18, -161 + Math.sin(s.t * 4 + side) * 2, x, -154], RED);
      p.rect(x - 6, -96, 12, 20, 6, s.st.lit ? "#fff59d" : NAVY);
      p.rect(x - 6, -60, 12, 20, 6, s.st.lit ? "#fff59d" : NAVY);
    }
    if (s.st.open) {
      p.rect(-20, -52, 40, 52, 18, "#3d332e");
      p.shape([-18, 0, 18, 0, 24, 10, -24, 10], door);
    } else {
      p.rect(-20, -52, 40, 52, 18, door);
      p.line([0, -50, 0, -1], 1.5, dark(door, 0.35));
      p.disc(-6, -24, 2, GOLD, true);
      p.disc(6, -24, 2, GOLD, true);
    }
    var stones = [-40, -66, 28, -40, 34, -76, -36, -22];
    for (var i = 0; i < stones.length; i += 2) p.rect(stones[i], stones[i + 1], 14, 7, 2, dark(wall, 0.1), true);
  });

  scenery("tower", { hw: 36, h: 172, face: [0, -84, 12] }, "#b9bec9", function (p, s) {
    var wall = s.col.wall || "#c3c8d2", roof = s.col.roof || BLUE, door = s.col.door || BROWN;
    p.shape([-30, 0, -24, -124, 24, -124, 30, 0], wall);
    p.rect(-32, -134, 64, 14, 2, light(wall, 0.12));
    p.shape([-36, -132, 0, -172, 36, -132], roof);
    p.rect(-8, -118, 16, 22, 8, s.st.lit ? "#fff59d" : NAVY);
    doorway(p, 0, 24, 38, door, s.st.open);
    var stones = [-20, -54, 6, -66, -14, -108, 8, -100];
    for (var i = 0; i < stones.length; i += 2) p.rect(stones[i], stones[i + 1], 12, 6, 2, dark(wall, 0.1), true);
  });

  scenery("cave", { hw: 75, h: 90, face: [-44, -44, 11] }, "#8d857c", function (p, s) {
    p.shape([-75, 0, -70, -40, -50, -68, -22, -88, 14, -90, 44, -74, 66, -48, 75, 0], s.body);
    p.shape(curve(10, 0, 34, 54, PI, TAU, 16), "#2e2723");
    p.line([-56, -56, -40, -66, -30, -62], 2, dark(s.body, 0.18));
    p.line([40, -62, 52, -48, 62, -46], 2, dark(s.body, 0.18));
    p.oval(-58, -3, 12, 6, dark(s.body, 0.12));
    p.oval(62, -3, 10, 5, dark(s.body, 0.12));
  });

  scenery("bridge", { hw: 80, h: 50, face: [-48, -24, 8], seat: 28 }, WOOD, function (p, s) {
    p.oval(0, -3, 62, 7, "#90caf9", true);
    var top = curve(0, 0, 80, 34, PI, TAU, 18);
    var under = curve(0, 0, 40, 18, TAU, PI, 12);
    p.shape(top.concat(under), s.body);
    var rail = curve(0, -18, 78, 30, PI * 1.04, PI * 1.96, 16);
    for (var i = 2; i < rail.length - 2; i += 4) p.bar(rail[i], rail[i + 1], rail[i], rail[i + 1] + 17, 3.5, dark(s.body, 0.18));
    for (var j = 0; j < rail.length - 2; j += 2) p.bar(rail[j], rail[j + 1], rail[j + 2], rail[j + 3], 3.5, dark(s.body, 0.18));
  });

  scenery("gate", { hw: 40, h: 64, face: [-33, -44, 5.5] }, WHITE, function (p, s) {
    function panel(x0, w) {
      for (var i = 0; i < 3; i++) p.bar(x0 + i * w / 2, -4, x0 + i * w / 2, -46, 4, s.body);
      p.bar(x0, -38, x0 + w, -38, 4, s.body);
      p.bar(x0, -12, x0 + w, -12, 4, s.body);
    }
    if (s.st.open) {
      panel(-30, 12);
      panel(18, 12);
    } else {
      panel(-28, 25);
      panel(3, 25);
    }
    p.rect(-40, -56, 12, 56, 2, s.body);
    p.rect(28, -56, 12, 56, 2, s.body);
    p.disc(-34, -59, 6, s.body);
    p.disc(34, -59, 6, s.body);
  });

  scenery("wall", { hw: 65, h: 56, face: [0, -30, 10], seat: 56 }, "#c96a52", function (p, s) {
    var body = s.col.wall || s.body;
    var mortar = light(body, 0.45);
    p.rect(-65, -52, 130, 52, 2, body);
    for (var y = -39; y < 0; y += 13) p.line([-64, y, 64, y], 1.5, mortar);
    for (var row = 0; row < 4; row++) {
      var y0 = -52 + row * 13;
      for (var x = -49 + (row % 2) * 13; x < 64; x += 26) p.line([x, y0, x, y0 + 13], 1.5, mortar);
    }
    p.rect(-68, -58, 136, 8, 2, dark(body, 0.15));
  });

  scenery("road", { hw: 110, h: 16, face: [0, -8, 6] }, "#7b828c", function (p, s) {
    p.shape([-104, -16, 104, -16, 118, 0, -118, 0], s.body);
    for (var x = -100; x <= 76; x += 34) p.rect(x, -9.5, 20, 3.5, 1, YELLOW, true);
  });

  scenery("path", { hw: 90, h: 14, face: [0, -7, 5.5] }, "#dcc08f", function (p, s) {
    p.shape([-92, -2, -60, -12, -20, -9, 20, -15, 64, -10, 94, -12, 88, -1, 50, 0, 10, -3, -30, 1, -70, -1], s.body);
    var stones = [-64, -6, -34, -4, 16, -9, 48, -5, 74, -7];
    for (var i = 0; i < stones.length; i += 2) p.oval(stones[i], stones[i + 1], 6, 2.2, light(s.body, 0.35), true);
  });

  scenery("hill", { hw: 100, h: 60, face: [0, -30, 14], seat: 58 }, "#7cb342", function (p, s) {
    dome(p, 0, 0, 100, 60, s.body);
    p.line([-60, -28, -56, -35, -53, -28, -49, -34], 2, dark(s.body, 0.2));
    p.line([42, -38, 46, -45, 49, -38, 53, -44], 2, dark(s.body, 0.2));
    p.disc(-30, -44, 3.5, WHITE, true);
    p.disc(-30, -44, 1.5, YELLOW, true);
    p.disc(62, -18, 3.5, PINK, true);
    p.disc(62, -18, 1.5, YELLOW, true);
  });

  scenery("mountain", { hw: 120, h: 170, face: [0, -66, 18], seat: 168 }, "#8b96a8", function (p, s) {
    p.shape([-120, 0, -74, -82, -56, -76, -8, -170, 8, -170, 52, -92, 70, -102, 120, 0], s.body);
    p.shape([-8, -170, 8, -170, 36, -122, 22, -130, 14, -116, 2, -132, -12, -114, -24, -128, -32, -124], "#ffffff");
    p.shape([52, -92, 70, -102, 84, -76, 70, -82, 62, -74], "#ffffff", true);
    p.line([30, -60, 48, -28], 2.5, dark(s.body, 0.15));
    p.line([-60, -40, -76, -16], 2.5, dark(s.body, 0.15));
  });

  scenery("volcano", { hw: 100, h: 120, face: [0, -48, 16] }, "#8a6a5a", function (p, s) {
    if (s.st.lit) {
      for (var i = 0; i < 4; i++) {
        var up = (s.t * 0.3 + i * 0.25) % 1;
        p.disc(-8 + i * 6 + Math.sin(s.t + i) * 8, -132 - up * 50, 9 + up * 12, "#b0aaa6");
      }
    }
    p.shape([-100, 0, -30, -112, 30, -112, 100, 0], s.body);
    p.oval(0, -112, 30, 7, "#4a2f26");
    if (s.st.lit) {
      p.oval(0, -112, 25, 5, ORANGE, true);
      p.shape([-20, -112, 20, -112, 22, -86, 15, -80, 10, -96, 2, -92, -4, -70, -12, -76, -13, -96, -24, -92], "#ff7043");
      p.disc(-5, -71, 5, "#ff7043", true);
      for (var j = 0; j < 4; j++) {
        var jump = (s.t * 0.9 + j * 0.27) % 1;
        var dir = j % 2 ? 1 : -1;
        p.disc(dir * (8 + jump * (26 + j * 5)), -116 - Math.sin(jump * PI) * 34, 4, YELLOW);
      }
    }
  });

  scenery("bush", { hw: 36, h: 42, face: [0, -17, 10] }, "#43a047", function (p, s) {
    var leaves = s.col.leaves || s.body;
    if (s.st.cut) {
      p.rect(-30, -24, 60, 24, 8, leaves);
      return;
    }
    blob(p, [-22, -14, 14, -10, -26, 16, 12, -26, 15, 24, -14, 13, 0, -12, 18], leaves);
    p.disc(-24, -18, 3, RED, true);
    p.disc(18, -32, 3, RED, true);
    p.disc(26, -10, 3, RED, true);
  }, { ownCut: true });

  scenery("garden", { hw: 66, h: 40, face: [0, -9, 7] }, PINK, function (p, s) {
    var heads = [s.body, YELLOW, PURPLE, s.body, RED];
    var tall = s.st.grown ? 8 : 0;
    var sprouts = s.st.planted && !s.st.grown;
    for (var i = 0; i < 5; i++) {
      var x = -44 + i * 22;
      var y = -30 - (i % 2) * 6 - tall;
      if (sprouts) {
        p.bar(x, -14, x, -24, 2.5, GREEN);
        leaf(p, x + 4, -23, 4, 2.5);
        continue;
      }
      p.bar(x, -14, x, y, 2.5, GREEN);
      leaf(p, x + 5, y + 10, 5, 2.5);
      for (var j = 0; j < 5; j++) {
        var a = j / 5 * TAU - PI / 2;
        p.disc(x + Math.cos(a) * 5, y + Math.sin(a) * 5, 4, heads[i]);
      }
      p.disc(x, y, 3, CREAM, true);
    }
    p.rect(-60, -17, 120, 17, 6, SOIL);
    for (var bx = -60; bx <= 50; bx += 22) p.oval(bx + 5, -1, 8, 3, "#b7b1a8");
  });

  scenery("grass", { hw: 24, h: 30, face: [0, -9, 6.5] }, "#66bb45", function (p, s) {
    var h = s.st.cut ? 0.4 : (s.st.grown ? 1.35 : 1);
    var w = Math.sin(s.t * 1.5) * 2;
    p.shape([-24, 0, -22 + w, -20 * h, -13, -10 * h, -10 + w, -28 * h, -3, -12 * h, 3 + w, -30 * h, 7, -12 * h,
             16 + w, -25 * h, 15, -9 * h, 25 + w, -17 * h, 24, 0], s.body);
    p.oval(0, -4, 20, 4, s.body, true);
  }, { ownCut: true });

  scenery("log", { hw: 44, h: 30, face: [-8, -14, 9], seat: 28 }, "#8d6748", function (p, s) {
    if (s.st.cut) {
      p.rect(-48, -28, 40, 28, 8, s.body);
      p.oval(-10, -14, 7, 14, TAN);
      p.rect(8, -28, 40, 28, 8, s.body);
      p.oval(44, -14, 7, 14, TAN);
      p.oval(44, -14, 3.5, 7, WOOD, true);
      return;
    }
    p.bar(-24, -26, -30, -36, 7, s.body);
    p.rect(-44, -28, 84, 28, 10, s.body);
    p.line([-34, -21, -20, -21], 2, dark(s.body, 0.25));
    p.line([6, -7, 24, -7], 2, dark(s.body, 0.25));
    p.line([10, -20, 18, -20], 2, dark(s.body, 0.25));
    p.oval(38, -14, 8, 14, TAN);
    p.oval(38, -14, 4.5, 8, WOOD, true);
    p.oval(38, -14, 2, 3.5, TAN, true);
  }, { ownCut: true });

  // water lies flat on the ground, with little waves that move
  function ripples(p, hw, y, t, n) {
    for (var i = 0; i < n; i++) {
      var x = -hw * 0.75 + i * (hw * 1.5 / Math.max(1, n - 1));
      var shift = Math.sin(t * 2 + i * 1.7) * 4;
      var row = y + (i % 2) * 5 - 2.5;
      p.line([x - 7 + shift, row, x - 3 + shift, row - 2, x + 1 + shift, row, x + 5 + shift, row - 2, x + 9 + shift, row], 1.6, "#e3f2fd");
    }
  }

  scenery("pond", { hw: 70, h: 20, face: [0, -10, 7] }, "#64b5f6", function (p, s) {
    p.oval(0, -10, 70, 11, "#c9b48a");
    p.oval(0, -10, 62, 8, s.body, true);
    ripples(p, 62, -10, s.t, 4);
    p.oval(36, -8, 10, 3.5, LEAF);
    p.disc(38, -10, 2.5, PINK, true);
    p.bar(-62, -10, -64, -30, 2, GREEN);
    p.bar(-56, -10, -55, -25, 2, GREEN);
    p.oval(-64, -32, 2.5, 6, BROWN);
  });

  // a swimming pool: a tiled rim, blue water with lane ripples, a ladder at one end
  scenery("pool", { hw: 78, h: 22, face: [0, -11, 7] }, "#5ec8f2", function (p, s) {
    p.rect(-78, -22, 156, 22, 4, "#e8e4d8");
    p.rect(-70, -17, 140, 13, 3, s.body, true);
    ripples(p, 68, -11, s.t, 5);
    p.bar(-66, -17, -66, -6, 1.5, WHITE);
    p.bar(60, -17, 60, -6, 1.5, WHITE);
    p.bar(66, -4, 66, -30, 2, GREY);
    p.bar(72, -4, 72, -30, 2, GREY);
    p.bar(66, -26, 72, -26, 2, GREY);
    p.bar(66, -19, 72, -19, 2, GREY);
    p.bar(66, -12, 72, -12, 2, GREY);
  });

  scenery("lake", { hw: 115, h: 26, face: [0, -13, 8] }, "#42a5f5", function (p, s) {
    p.oval(0, -13, 115, 14, "#8bc34a");
    p.oval(-6, -13, 104, 10.5, s.body, true);
    p.oval(40, -12, 60, 7.5, s.body, true);
    ripples(p, 104, -13, s.t, 6);
    p.disc(-100, -18, 6, "#43a047");
    p.disc(103, -17, 7, "#43a047");
    p.disc(94, -16, 5, "#43a047");
  });

  scenery("river", { hw: 130, h: 26, face: [0, -13, 8] }, "#4fa8ee", function (p, s) {
    var top = [], bottom = [];
    for (var i = 0; i <= 12; i++) {
      var x = -130 + i * 260 / 12;
      var bend = Math.sin(i * 0.9) * 4;
      top.push(x, -21 + bend);
      bottom.unshift(x, -5 + bend);
    }
    p.shape(top.concat(bottom), s.body);
    var flow = (s.t * 18) % 40;
    for (var fx = -115; fx <= 80; fx += 40) {
      p.line([fx + flow, -15, fx + flow + 12, -15], 1.8, "#e3f2fd");
      p.line([fx + flow + 14, -9, fx + flow + 24, -9], 1.8, "#e3f2fd");
    }
  });

  scenery("sea", { hw: 150, h: 24, face: [0, -10, 8] }, "#1e88e5", function (p, s) {
    function wave(y, amp, shift, c) {
      var pts = [];
      for (var i = 0; i <= 30; i++) pts.push(-150 + i * 10, y + Math.sin(i * 0.9 + s.t * 2 + shift) * amp);
      pts.push(150, 0, -150, 0);
      p.shape(pts, c);
    }
    wave(-20, 3.5, 0, light(s.body, 0.25));
    wave(-13, 3, 2, s.body);
    wave(-6, 2, 4, dark(s.body, 0.15));
    for (var x = -125; x <= 125; x += 50) p.line([x, -10, x + 10, -10], 1.6, "#e3f2fd");
  });

  scenery("beach", { hw: 100, h: 26, face: [-10, -10, 8] }, "#f1d89a", function (p, s) {
    p.shape([-100, 0, -80, -14, -44, -20, 0, -18, 40, -22, 76, -13, 100, 0], s.body);
    p.shape([46, 0, 62, -8, 80, -11, 108, -3, 112, 0], WATER);
    p.line([62, -6, 74, -8, 88, -6], 1.6, "#ffffff");
    dome(p, -50, -5, 10, 11, "#f8b6a0");
    p.line([-50, -5, -57, -12], 1, "#c97a62");
    p.line([-50, -5, -50, -15], 1, "#c97a62");
    p.line([-50, -5, -43, -12], 1, "#c97a62");
    p.shape(starPoints(28, -10, 8, 3.5, 0.2), ORANGE);
    p.disc(-72, -6, 1.5, dark(s.body, 0.2), true);
    p.disc(2, -5, 1.5, dark(s.body, 0.2), true);
  });

  scenery("island", { hw: 90, h: 112, face: [-30, -12, 9], seat: 24 }, "#f1d89a", function (p, s) {
    p.oval(0, -4, 100, 8, WATER);
    dome(p, 0, -3, 76, 24, s.body);
    p.bar(14, -24, 20, -52, 9, "#a9764a");
    p.bar(20, -52, 18, -78, 8, "#a9764a");
    p.bar(18, -78, 10, -96, 7, "#a9764a");
    p.shape([10, -98, -16, -108, -36, -86, -12, -96], "#43a047");
    p.shape([10, -98, 34, -110, 58, -90, 30, -98], "#43a047");
    p.shape([10, -98, -8, -88, -18, -66, 2, -86], "#66bb6a");
    p.shape([10, -98, 30, -88, 40, -66, 20, -86], "#66bb6a");
    p.shape([10, -98, 2, -114, 14, -112, 26, -116], "#66bb6a");
    p.disc(5, -92, 5, BROWN);
    p.disc(15, -90, 5, BROWN);
    ripples(p, 90, -2, s.t, 3);
  });

  scenery("fence", { hw: 62, h: 46, face: [0, -34, 7] }, WHITE, function (p, s) {
    var rails = s.st.open ? [-2, -1.6, 1.6, 2] : [-2, -1, 0, 1, 2];
    for (var i = 0; i < rails.length; i++) {
      var x = rails[i] * 26;
      p.shape([x - 5, 0, x - 5, -38, x, -46, x + 5, -38, x + 5, 0], s.body);
    }
    if (s.st.open) return;
    p.rect(-58, -32, 116, 6, 2, s.body);
    p.rect(-58, -16, 116, 6, 2, s.body);
  });

  scenery("farm", { hw: 100, h: 82, face: [-47, -26, 8] }, "#c0392b", function (p, s) {
    barnShape(p, s, -38, 0.66);
    p.rect(24, -56, 20, 56, 2, SILVER);
    dome(p, 34, -55, 11, 11, "#6b7683");
    p.line([25, -38, 43, -38], 1.5, GREY);
    p.line([25, -20, 43, -20], 1.5, GREY);
    for (var x = 52; x <= 96; x += 15) p.bar(x, -2, x, -28, 4.5, TAN);
    p.bar(46, -22, 100, -22, 4, TAN);
    p.bar(46, -10, 100, -10, 4, TAN);
  });

  scenery("park", { hw: 90, h: 116, face: [50, -78, 12], seat: 18 }, "#43a047", function (p, s) {
    var leaves = s.col.leaves || s.body, trunk = s.col.trunk || BROWN;
    p.oval(0, -4, 95, 7, "#aed581", true);
    p.rect(43, -62, 14, 60, 3, trunk);
    blob(p, [30, -72, 22, 70, -76, 20, 50, -90, 26], leaves);
    p.bar(-68, -4, -68, -34, 4, BLACK);
    p.bar(-12, -4, -12, -34, 4, BLACK);
    p.rect(-74, -38, 68, 8, 2, WOOD);
    p.rect(-74, -28, 68, 6, 2, WOOD);
    p.rect(-76, -19, 72, 7, 2, WOOD);
  });

  scenery("swing", { hw: 40, h: 86, face: [0, -82, 6], seat: 22 }, RED, function (p, s) {
    var sway = Math.sin(s.t * 2) * ((s.e && s.e.pose === "swing") || s.st.full ? 12 : 1.5);
    p.bar(-40, -2, -30, -82, 5, s.body);
    p.bar(-22, -2, -30, -82, 5, s.body);
    p.bar(22, -2, 30, -82, 5, s.body);
    p.bar(40, -2, 30, -82, 5, s.body);
    p.line([-10, -82, -10 + sway, -24], 2, "#6b7683");
    p.line([10, -82, 10 + sway, -24], 2, "#6b7683");
    p.rect(-13 + sway, -26, 26, 6, 2, BLUE);
    p.rect(-35, -87, 70, 10, 4, s.body);
  });

  scenery("slide", { hw: 46, h: 76, face: [-2, -30, 8], seat: 58 }, BLUE, function (p, s) {
    p.bar(-44, -2, -28, -60, 4.5, SILVER);
    p.bar(-24, -2, -14, -60, 4.5, SILVER);
    for (var i = 1; i < 5; i++) p.bar(-44 + i * 3.4, -2 - i * 12, -24 + i * 2.2, -2 - i * 12, 3, SILVER);
    p.shape([-20, -62, -8, -62, 6, -40, 24, -16, 46, -12, 46, -3, 18, -5, -2, -28, -22, -54], s.body);
    p.line([-10, -55, 8, -30, 24, -13, 43, -9], 2.5, light(s.body, 0.45));
    p.rect(-31, -62, 24, 6, 2, RED);
    p.bar(-30, -60, -30, -74, 3.5, RED);
    p.bar(-8, -60, -8, -74, 3.5, RED);
    p.bar(-30, -74, -8, -74, 3.5, RED);
  });

  scenery("playground", { hw: 90, h: 80, face: [-48, -66, 8], seat: 30 }, RED, function (p, s) {
    var slideCol = s.col.slide || BLUE;
    var sway = Math.sin(s.t * 2) * 5;
    p.bar(-84, -2, -74, -66, 4.5, s.body);
    p.bar(-20, -2, -30, -66, 4.5, s.body);
    p.line([-62, -66, -62 + sway, -20], 1.8, "#6b7683");
    p.line([-42, -66, -42 + sway, -20], 1.8, "#6b7683");
    p.rect(-66 + sway, -22, 28, 5, 2, BLACK);
    p.rect(-80, -72, 56, 12, 4, s.body);
    p.bar(14, -2, 24, -44, 4, SILVER);
    p.bar(30, -2, 36, -44, 4, SILVER);
    for (var i = 1; i < 4; i++) p.bar(14 + i * 2.6, -2 - i * 11, 30 + i * 1.6, -2 - i * 11, 3, SILVER);
    p.shape([28, -48, 40, -48, 62, -20, 90, -10, 90, -2, 56, -8, 30, -40], slideCol);
    p.bar(26, -48, 26, -60, 3, YELLOW);
    p.bar(40, -48, 40, -60, 3, YELLOW);
    p.shape([20, -60, 33, -78, 46, -60], YELLOW);
    p.rect(22, -49, 22, 6, 2, YELLOW);
  });

  scenery("sandbox", { hw: 56, h: 34, face: [0, -7, 6], seat: 14 }, WOOD, function (p, s) {
    p.shape([-50, -12, -34, -20, -18, -17, 0, -24, 18, -16, 34, -19, 50, -12], "#f1d89a");
    p.shape([18, -18, 20, -30, 32, -30, 34, -18], RED);
    p.line([19, -30, 26, -35, 33, -30], 1.6, "#6b7683");
    p.bar(-30, -18, -38, -34, 3.5, BLUE);
    p.oval(-28, -17, 5, 4, BLUE);
    p.rect(-56, -14, 112, 14, 3, s.body);
    p.rect(-58, -16, 18, 6, 2, light(s.body, 0.2));
    p.rect(40, -16, 18, 6, 2, light(s.body, 0.2));
  });

  scenery("puddle", { hw: 34, h: 10, face: [0, -5, 4.5] }, "#81c4f5", function (p, s) {
    p.oval(-4, -5, 30, 5.5, s.body);
    p.oval(18, -4, 16, 4, s.body);
    p.oval(-4, -5, 28, 4, s.body, true);
    var grow = (s.t * 0.6) % 1;
    p.line([-16, -6, -6, -7], 1.6, "#ffffff");
    p.line([8 - 8 * grow, -4, 8 + 8 * grow, -4], 1.2, "#e3f2fd");
  });

  scenery("hole", { hw: 34, h: 14, face: [0, -7, 5.5] }, "#3b2b20", function (p, s) {
    p.oval(0, -7, 34, 8, "#a57a52");
    p.oval(0, -7, 27, 5.5, s.body, true);
    p.oval(0, -5.5, 20, 3.5, dark(s.body, 0.4), true);
    dome(p, 34, 0, 16, 11, "#a57a52");
    p.disc(-36, -3, 3, "#a57a52");
    p.disc(-42, -1.5, 2, "#a57a52");
  });

  // ---------- sky: centred on the sky line ----------

  function sky(kind, dims, body, draw) { thing(kind, dims, body, draw, { sky: true }); }

  sky("moon", { hw: 28, h: 56, face: [-15, 2, 9] }, "#fbe9a0", function (p, s) {
    var outer = curve(0, 0, 28, 28, PI * 0.42, PI * 1.58, 20);
    var inner = curve(4.5, 0, 5, 27, PI * 1.5, PI * 0.5, 16);
    p.shape(outer.concat(inner), s.body);
    p.disc(-12, -16, 3, dark(s.body, 0.1), true);
    p.disc(-13, 17, 2.2, dark(s.body, 0.1), true);
  });

  sky("star", { hw: 30, h: 58, face: [0, 2, 10] }, "#ffd740", function (p, s) {
    var beat = 1 + Math.sin(s.t * 4) * 0.08;
    p.shape(starPoints(0, 0, 30 * beat, 15 * beat), s.body);
    var tw = 0.5 + 0.5 * Math.abs(Math.sin(s.t * 3));
    p.shape(starPoints(30, -22, 7 * tw, 2.5 * tw), "#fff59d");
    p.shape(starPoints(-28, 18, 5 * (1.5 - tw), 2 * (1.5 - tw)), "#fff59d");
  });

  sky("rainbow", { hw: 140, h: 92, face: [-112, 20, 9] }, RED, function (p) {
    var bands = ["#e0453a", "#f28c28", "#f5d033", "#4caf50", "#2f80ed", "#4b4bb0", "#8e4bb8"];
    function ring(outX, outY, inX, inY, c, noEdge) {
      p.shape(curve(0, 46, outX, outY, PI, TAU, 28).concat(curve(0, 46, inX, inY, TAU, PI, 28)), c, noEdge);
    }
    ring(140, 92, 91, 43, bands[6], false);
    for (var i = 0; i < 7; i++) ring(140 - i * 7, 92 - i * 7, 133 - i * 7, 85 - i * 7, bands[i], true);
  });

  function cloudShape(p, c, extra) {
    blob(p, [-24, -6, 16, -4, -16, 22, 18, -10, 18, 32, -3, 13, -8, 0, 15, 14, 0, 15].concat(extra || []), c);
  }

  sky("cloud", { hw: 42, h: 46, face: [0, -6, 12] }, "#ffffff", function (p, s) { cloudShape(p, s.body); });

  sky("rain", { hw: 45, h: 76, face: [0, -10, 12] }, "#b0bec5", function (p, s) {
    for (var i = 0; i < 7; i++) {
      var fall = (s.t * 1.1 + i * 0.29) % 1;
      var x = -30 + i * 10, y = 14 + fall * 24;
      p.shape([x + 1, y - 6, x + 3, y + 1, x, y + 3.5, x - 2.5, y + 1], "#42a5f5");
    }
    cloudShape(p, s.body);
  });

  function flake(p, x, y, r, spin) {
    for (var i = 0; i < 3; i++) {
      var a = spin + i * PI / 3;
      p.line([x - Math.cos(a) * r, y - Math.sin(a) * r, x + Math.cos(a) * r, y + Math.sin(a) * r], 2.2, "#7fc4f0");
    }
  }

  sky("snow", { hw: 45, h: 76, face: [0, -10, 12] }, "#e8eef4", function (p, s) {
    for (var i = 0; i < 6; i++) {
      var fall = (s.t * 0.4 + i * 0.37) % 1;
      flake(p, -30 + i * 12 + Math.sin(s.t * 2 + i) * 3, 16 + fall * 22, 5, s.t + i);
    }
    cloudShape(p, s.body);
  });

  sky("wind", { hw: 48, h: 44, face: [-34, 4, 8] }, "#90a4ae", function (p, s) {
    var w = Math.sin(s.t * 3) * 5;
    function gust(x0, x1, y, curl, up) {
      var pts = [x0, y, (x0 + x1) / 2, y + up * 3, x1, y];
      pts = pts.concat(curve(x1, y - up * curl, curl, curl, up * PI / 2, -up * PI * 0.9, 12));
      p.line(pts, 7, "#2a2622");
      p.line(pts, 4.2, s.body);
    }
    gust(-44 + w, 24 + w, -6, 9, 1);
    gust(-30 - w, 34 - w, 7, 8, -1);
    gust(-46 + w, 4 + w, 20, 5, -1);
    p.oval(24 - w, -18, 6, 3.5, LEAF);
    blob(p, [-40, 5, 7, -33, 1, 9, -27, 6, 7], "#eceff1");
  });

  function bolt(p, x, y, size, c) {
    p.shape([x - 2 * size, y, x + 12 * size, y, x + 3 * size, y + 16 * size, x + 12 * size, y + 16 * size,
             x - 9 * size, y + 46 * size, x - 1 * size, y + 23 * size, x - 11 * size, y + 23 * size], c);
  }

  sky("storm", { hw: 48, h: 84, face: [0, -10, 12] }, "#78838f", function (p, s) {
    var flash = Math.sin(s.t * 7) > -0.4;
    if (flash) bolt(p, 8, 8, 0.8, "#ffeb3b");
    for (var i = 0; i < 4; i++) {
      var fall = (s.t * 1.4 + i * 0.31) % 1;
      var x = -34 + i * 9;
      p.line([x, 14 + fall * 22, x - 3, 22 + fall * 22], 2.4, "#42a5f5");
    }
    cloudShape(p, s.body, [-32, -8, 13, 14, -18, 16]);
  });

  sky("lightning", { hw: 24, h: 92, face: [1, -30, 6.5] }, "#ffeb3b", function (p, s) {
    var glow = 1 + Math.sin(s.t * 14) * 0.04;
    p.shape([-6 * glow, -46, 22 * glow, -46, 6, -10, 22 * glow, -10, -18, 46, -5, 3, -22 * glow, 3], s.body);
    p.line([-2, -38, -9, -8], 3, "#fffde7");
  });

  sky("fog", { hw: 70, h: 56, face: [0, -2, 10] }, "#c7d0d6", function (p, s) {
    var ctx = p.ctx;
    ctx.save();
    ctx.globalAlpha = ctx.globalAlpha * 0.8;
    var rows = [-28, -14, 0, 14];
    for (var i = 0; i < 4; i++) {
      var drift = Math.sin(s.t * 0.8 + i * 1.8) * 9;
      var w = i % 2 ? 122 : 100;
      p.rect(-w / 2 + drift, rows[i], w, 13, 6.5, i % 2 ? light(s.body, 0.25) : s.body);
    }
    ctx.restore();
  });

  sky("night", { hw: 42, h: 84, face: [-4, 6, 13] }, "#283165", function (p, s) {
    p.disc(0, 0, 41, s.body);
    var stars = [-24, -14, 5, -6, -27, 3.5, 20, -22, 4.5, 28, 8, 3, -28, 14, 3.5, 12, 28, 4];
    for (var i = 0; i < stars.length; i += 3) {
      var r = stars[i + 2] * (0.8 + 0.25 * Math.sin(s.t * 3 + i));
      p.shape(starPoints(stars[i], stars[i + 1], r, r * 0.45), "#fff59d", true);
    }
  });

  // the sun, and the times of day that are drawn as it (D64)
  function sunLike(kind, body, rays) {
    sky(kind, { hw: 46, h: 92, face: [0, 0, 16] }, body, function (p, s) {
      for (var i = 0; i < 10; i++) {
        var a = i / 10 * TAU + s.t * 0.2;
        p.line([Math.cos(a) * 34, Math.sin(a) * 34, Math.cos(a) * 46, Math.sin(a) * 46], 4, rays);
      }
      p.disc(0, 0, 28, s.body);
    });
  }
  sunLike("sun", YELLOW, "#ffe082");
  sunLike("day", YELLOW, "#ffe082");
  sunLike("sunset", "#ff8a50", "#ffb74d");
  sunLike("sunrise", "#ffd54f", "#ffe0b2");

  // ---------- clothes lying about ----------

  function shirtShape(p, body, sleeve) {
    // sleeve: how far down the arms the sleeves go, 0 short to 1 long
    var y = -34 + 24 * sleeve;
    var x = 24 + 7 * sleeve;
    p.shape([-11, -44, -24, -38, -x - 3, y - 2, -x + 7, y + 3, -15, -28, -16, 0, 16, 0, 15, -28, x - 7, y + 3, x + 3, y - 2, 24, -38, 11, -44, 0, -39], body);
  }

  wearShape("shirt", { hw: 34, h: 45, face: [-6, -19, 8] }, GREEN, function (p, s) {
    shirtShape(p, s.body, 1);
    p.shape([-11, -45, 0, -39, -8, -33], light(s.body, 0.35));
    p.shape([11, -45, 0, -39, 8, -33], light(s.body, 0.35));
    p.line([3, -34, 3, -2], 1.2, dark(s.body, 0.25));
    p.disc(5, -28, 1.6, WHITE, true);
    p.disc(5, -19, 1.6, WHITE, true);
    p.disc(5, -10, 1.6, WHITE, true);
  });

  wearShape("t-shirt", { hw: 27, h: 45, face: [0, -20, 9] }, BLUE, function (p, s) {
    shirtShape(p, s.body, 0);
    p.arc(0, -45, 8.5, PI * 0.2, PI * 0.8, 3, light(s.body, 0.45));
    p.line([-24, -35, -18, -31], 2, light(s.body, 0.45));
    p.line([24, -35, 18, -31], 2, light(s.body, 0.45));
  });

  wearShape("pants", { hw: 20, h: 48, face: [0, -34, 7] }, NAVY, function (p, s) {
    p.shape([-17, -48, 17, -48, 20, 0, 5, 0, 0, -27, -5, 0, -20, 0], s.body);
    p.rect(-17, -48, 34, 6, 1, dark(s.body, 0.2));
    p.disc(0, -45, 2, GOLD, true);
    p.line([-19, -4, -6, -4], 1.4, light(s.body, 0.3));
    p.line([6, -4, 19, -4], 1.4, light(s.body, 0.3));
  });

  wearShape("shorts", { hw: 22, h: 32, face: [0, -20, 7] }, RED, function (p, s) {
    p.shape([-18, -32, 18, -32, 23, -2, 5, 0, 0, -13, -5, 0, -23, -2], s.body);
    p.rect(-18, -32, 36, 6, 1, dark(s.body, 0.2));
    p.line([-3, -28, -5, -20], 1.4, WHITE);
    p.line([3, -28, 5, -20], 1.4, WHITE);
  });

  wearShape("dress", { hw: 25, h: 52, face: [0, -18, 9] }, PINK, function (p, s) {
    p.shape([-9, -52, -20, -45, -16, -36, -10, -39, -9, -32, -26, 0, 26, 0, 9, -32, 10, -39, 16, -36, 20, -45, 9, -52, 0, -46], s.body);
    p.rect(-10, -35, 20, 5, 2, dark(s.body, 0.25));
    p.disc(-16, -6, 2, WHITE, true);
    p.disc(0, -5, 2, WHITE, true);
    p.disc(16, -6, 2, WHITE, true);
  });

  wearShape("skirt", { hw: 27, h: 32, face: [0, -14, 8] }, PURPLE, function (p, s) {
    p.shape([-13, -30, 13, -30, 27, -2, 18, 0, 9, -3, 0, 0, -9, -3, -18, 0, -27, -2], s.body);
    p.rect(-14, -33, 28, 7, 2, dark(s.body, 0.22));
    p.line([-10, -24, -18, -4], 1.3, dark(s.body, 0.25));
    p.line([10, -24, 18, -4], 1.3, dark(s.body, 0.25));
  });

  wearShape("socks", { hw: 24, h: 36, face: [-9, -24, 5.5] }, RED, function (p, s) {
    function sock(x, c) {
      p.shape([x, -36, x + 13, -36, x + 13, -13, x + 23, -9, x + 25, -3, x + 20, 0, x + 6, 0, x, -7], c);
      p.rect(x, -36, 13, 5, 1, WHITE);
      p.line([x + 2, -16, x + 11, -16], 2.5, WHITE);
    }
    sock(-6, dark(s.body, 0.18));
    sock(-20, s.body);
  });

  wearShape("gloves", { hw: 26, h: 36, face: [-12, -14, 6.5] }, "#2a9d8f", function (p, s) {
    function glove(x, flip, c) {
      for (var i = 0; i < 4; i++) p.bar(x - 6.6 + i * 4.4, -20, x - 6.6 + i * 4.4, -30 - (i === 1 || i === 2 ? 3 : 0), 4, c);
      p.bar(x + flip * 6, -14, x + flip * 14, -22, 5, c);
      p.rect(x - 9, -23, 18, 19, 6, c);
      p.rect(x - 9, -7, 18, 7, 2, dark(c, 0.25));
    }
    glove(-12, -1, s.body);
    glove(12, 1, s.body);
  });

  wearShape("glasses", { hw: 26, h: 18, face: [0, -5, 4.5] }, BLACK, function (p, s) {
    p.bar(-22, -11, -28, -17, 2.5, s.body);
    p.bar(22, -11, 28, -17, 2.5, s.body);
    p.bar(-4, -11, 4, -11, 2.5, s.body);
    p.disc(-12, -9, 9, s.body);
    p.disc(12, -9, 9, s.body);
    p.disc(-12, -9, 6, "#d6eef8", true);
    p.disc(12, -9, 6, "#d6eef8", true);
    p.line([-15, -10, -12, -13], 1.6, "#ffffff");
    p.line([9, -10, 12, -13], 1.6, "#ffffff");
  });

  wearShape("backpack", { hw: 21, h: 48, face: [0, -30, 8] }, ORANGE, function (p, s) {
    p.arc(0, -40, 7, PI, TAU, 4, dark(s.body, 0.35));
    p.bar(-17, -30, -20, -6, 5, dark(s.body, 0.3));
    p.bar(17, -30, 20, -6, 5, dark(s.body, 0.3));
    p.rect(-18, -42, 36, 42, 13, s.body);
    if (s.st.open) {
      p.oval(0, -40, 13, 5, dark(s.body, 0.45));
      p.rect(-7, -52, 6, 13, 1, BLUE);
      p.rect(2, -49, 6, 10, 1, YELLOW);
    }
    p.rect(-13, -18, 26, 15, 5, light(s.body, 0.2));
    p.line([-8, -13, 8, -13], 1.6, dark(s.body, 0.35));
  });

  wearShape("cape", { hw: 30, h: 50, face: [0, -25, 9] }, RED, function (p, s) {
    var w = Math.sin(s.t * 3) * 3;
    p.shape([-12, -48, 12, -48, 30 + w, 0, 16, -5, 2 + w, 0, -12, -5, -30 + w, 0], s.body);
    p.shape([-15, -50, -4, -46, -13, -40], dark(s.body, 0.2));
    p.shape([15, -50, 4, -46, 13, -40], dark(s.body, 0.2));
    p.line([-9, -42, 9, -42], 2, GOLD);
    p.disc(0, -42, 3.5, GOLD);
  });

  // the kit a word pack's drawing file builds its own things with (draw_packs.js)
  SM.spriteKit = {
    Pen: Pen, register: register, thing: thing, food: food, scenery: scenery, wearShape: wearShape, ride: ride, sky: sky,
    mix: mix, dark: dark, light: light, dome: dome, blob: blob, leaf: leaf, curve: curve, starPoints: starPoints,
    steam: steam, water: water, ripples: ripples, doorway: doorway, win: win, teeth: teeth, bolt: bolt, flake: flake,
    colours: { RED: RED, ORANGE: ORANGE, YELLOW: YELLOW, GREEN: GREEN, BLUE: BLUE, PURPLE: PURPLE, PINK: PINK, BROWN: BROWN,
               BLACK: BLACK, WHITE: WHITE, GREY: GREY, GOLD: GOLD, TAN: TAN, NAVY: NAVY, CREAM: CREAM, SKY: SKY,
               SILVER: SILVER, LEAF: LEAF, WOOD: WOOD, DOUGH: DOUGH, WATER: WATER, SOIL: SOIL }
  };
})();
