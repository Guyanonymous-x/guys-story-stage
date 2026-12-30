// Colour palettes and the shade rules.
// Natural colours stay natural: hair and skin words pick from natural
// palettes unless the word is not a natural colour for that part.
(function () {
  var SM = globalThis.SM = globalThis.SM || {};

  var cartoon = {
    red: "#e0453a", orange: "#f28c28", yellow: "#f5d033", green: "#4caf50",
    blue: "#2f80ed", purple: "#8e4bb8", pink: "#ef6fa0", brown: "#8d6748",
    black: "#3a3a3a", white: "#f7f6f1", grey: "#9b9b9b", gold: "#d4a93a",
    tan: "#d6b48a", navy: "#2e3f73", cream: "#f3ead3", skyblue: "#bfe3f7",
    teal: "#2a9d8f", lime: "#9ccc3c", silver: "#c0c4cc"
  };

  var naturalHair = {
    blonde: "#d8b36b", blond: "#d8b36b", brown: "#6b4a2b", black: "#2b2420",
    red: "#a3542f", auburn: "#8a4a2a", ginger: "#c26a3a", grey: "#a8a39a",
    gray: "#a8a39a", white: "#e9e5dd"
  };

  var naturalSkin = {
    pale: "#f4dcc8", light: "#f0cfae", tan: "#d9a877", brown: "#a4683d",
    dark: "#6d4124", black: "#4b2d1a", white: "#f2d7c2",
    skin1: "#f4dcc8", skin2: "#e8b996", skin3: "#c98a5b", skin4: "#8d5a35"
  };

  var naturalFur = {
    brown: "#8d6748", black: "#3a3a3a", white: "#f3f1ea", grey: "#9b9b9b",
    gray: "#9b9b9b", orange: "#d98b45", ginger: "#d98b45", tan: "#d6b48a",
    golden: "#d4a93a", gold: "#d4a93a"
  };

  function hexToRgb(hex) {
    var h = hex.replace("#", "");
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function rgbToHex(rgb) {
    return "#" + rgb.map(function (v) {
      var n = Math.max(0, Math.min(255, Math.round(v)));
      return (n < 16 ? "0" : "") + n.toString(16);
    }).join("");
  }
  function rgbToHsl(rgb) {
    var r = rgb[0] / 255, g = rgb[1] / 255, b = rgb[2] / 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b);
    var h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) {
      var d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h /= 6;
    }
    return [h, s, l];
  }
  function hslToRgb(hsl) {
    var h = hsl[0], s = hsl[1], l = hsl[2];
    if (s === 0) return [l * 255, l * 255, l * 255];
    function hue(p, q, t) {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    }
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    var p = 2 * l - q;
    return [hue(p, q, h + 1 / 3) * 255, hue(p, q, h) * 255, hue(p, q, h - 1 / 3) * 255];
  }

  // shade: light, dark, pale, bright, deep, dull
  function applyShade(hex, shadeWord) {
    if (!shadeWord) return hex;
    var hsl = rgbToHsl(hexToRgb(hex));
    switch (shadeWord) {
      case "light": hsl[2] = Math.min(0.92, hsl[2] + 0.18); break;
      case "pale": hsl[2] = Math.min(0.94, hsl[2] + 0.26); hsl[1] *= 0.6; break;
      case "bright": hsl[1] = Math.min(1, hsl[1] + 0.3); hsl[2] = Math.min(0.7, hsl[2] + 0.06); break;
      case "dark": hsl[2] = Math.max(0.1, hsl[2] - 0.18); break;
      case "deep": hsl[2] = Math.max(0.08, hsl[2] - 0.26); hsl[1] = Math.min(1, hsl[1] + 0.1); break;
      case "dull": hsl[1] *= 0.45; break;
    }
    return rgbToHex(hslToRgb(hsl));
  }

  function darker(hex, amount) {
    var hsl = rgbToHsl(hexToRgb(hex));
    hsl[2] = Math.max(0, hsl[2] - (amount || 0.12));
    return rgbToHex(hslToRgb(hsl));
  }
  function lighter(hex, amount) {
    var hsl = rgbToHsl(hexToRgb(hex));
    hsl[2] = Math.min(1, hsl[2] + (amount || 0.12));
    return rgbToHex(hslToRgb(hsl));
  }

  // Resolve a colour word for a part. part is one of skin, hair, fur,
  // or anything else (clothes, props).
  function resolve(name, shadeWord, part) {
    var base = null;
    var natural = false;
    if (part === "hair" && naturalHair[name]) { base = naturalHair[name]; natural = true; }
    else if (part === "skin" && naturalSkin[name]) { base = naturalSkin[name]; natural = true; }
    else if (part === "fur" && naturalFur[name]) { base = naturalFur[name]; natural = true; }
    else if (cartoon[name]) base = cartoon[name];
    else if (naturalSkin[name] && part === "skin") base = naturalSkin[name];
    if (!base) return null;
    // On a natural part, light and dark pick the next natural tone rather
    // than a painted tint, so "dark brown hair" is still hair.
    if (natural && shadeWord) {
      return applyShade(base, shadeWord === "bright" ? "light" : shadeWord);
    }
    return applyShade(base, shadeWord);
  }

  SM.colours = {
    cartoon: cartoon,
    naturalHair: naturalHair,
    naturalSkin: naturalSkin,
    naturalFur: naturalFur,
    resolve: resolve,
    applyShade: applyShade,
    darker: darker,
    lighter: lighter,
    isColourWord: function (w) {
      return !!(cartoon[w] || naturalHair[w] || naturalSkin[w] || naturalFur[w]);
    }
  };
})();
