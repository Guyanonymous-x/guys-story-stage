// Saving: a picture, a GIF or video of the whole story, and a picture book
// PDF. The GIF and PDF are written by hand; no libraries.
(function () {
  var SM = globalThis.SM = globalThis.SM || {};
  SM.ui = SM.ui || {};

  // ---------- GIF89a ----------

  // LZW as GIF wants it: variable code width, least significant bit first,
  // cut into blocks of up to 255 bytes.
  function lzw(indexes, out) {
    var minSize = 8;
    var clear = 256, end = 257;
    var codeSize = minSize + 1;
    var next = end + 1;
    var table = new Map();
    var bits = 0, held = 0;
    var block = [];
    function flush() {
      if (!block.length) return;
      out.push(block.length);
      for (var i = 0; i < block.length; i++) out.push(block[i]);
      block = [];
    }
    function emit(code) {
      held |= code << bits;
      bits += codeSize;
      while (bits >= 8) {
        block.push(held & 255);
        held >>>= 8;
        bits -= 8;
        if (block.length === 255) flush();
      }
    }
    out.push(minSize);
    emit(clear);
    var prefix = indexes[0];
    for (var i = 1; i < indexes.length; i++) {
      var pixel = indexes[i];
      var key = prefix * 256 + pixel;
      var found = table.get(key);
      if (found !== undefined) { prefix = found; continue; }
      emit(prefix);
      if (next < 4096) {
        table.set(key, next);
        if (next === (1 << codeSize) && codeSize < 12) codeSize++;
        next++;
      } else {
        emit(clear);
        table.clear();
        codeSize = minSize + 1;
        next = end + 1;
      }
      prefix = pixel;
    }
    emit(prefix);
    emit(end);
    if (bits > 0) block.push(held & 255);
    flush();
    out.push(0);
  }

  // palette: up to 256 entries of [r, g, b]. Frames are added one by one;
  // delayMs is how long each one shows.
  function GifWriter(width, height, palette) {
    var out = [];
    var i;
    function word(value) { out.push(value & 255, (value >> 8) & 255); }
    function text(value) { for (var c = 0; c < value.length; c++) out.push(value.charCodeAt(c)); }
    text("GIF89a");
    word(width);
    word(height);
    out.push(0xf7, 0, 0);   // a global table of 256 colours
    for (i = 0; i < 256; i++) {
      var colour = palette[i] || [0, 0, 0];
      out.push(colour[0], colour[1], colour[2]);
    }
    out.push(0x21, 0xff, 11);
    text("NETSCAPE2.0");
    out.push(3, 1, 0, 0, 0);   // loop for ever

    this.addFrame = function (indexes, delayMs) {
      var delay = Math.max(2, Math.min(65535, Math.round(delayMs / 10)));
      out.push(0x21, 0xf9, 4, 0x04);
      word(delay);
      out.push(0, 0);
      out.push(0x2c);
      word(0); word(0); word(width); word(height);
      out.push(0);
      lzw(indexes, out);
    };
    this.finish = function () {
      out.push(0x3b);
      return new Uint8Array(out);
    };
  }

  // frames: arrays of palette indexes, width * height long. delayMs may be
  // one number or one for each frame.
  function encodeGif(frames, width, height, delayMs, palette) {
    var writer = new GifWriter(width, height, palette || buildPalette([], null));
    frames.forEach(function (frame, i) {
      writer.addFrame(frame, typeof delayMs === "number" ? delayMs : delayMs[i]);
    });
    return writer.finish();
  }

  function hexColour(hex) {
    var m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
    return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : null;
  }

  // 256 colours: the commonest colours of the first picture, the stage's
  // own colours, and an even 6 x 6 x 6 cube for everything else.
  function buildPalette(hexes, rgba) {
    var palette = [];
    var have = {};
    function add(colour) {
      var key = colour.join(",");
      if (palette.length >= 256 || have[key]) return;
      have[key] = true;
      palette.push(colour);
    }
    var levels = [0, 51, 102, 153, 204, 255];
    levels.forEach(function (r) { levels.forEach(function (g) { levels.forEach(function (b) { add([r, g, b]); }); }); });
    if (rgba) {
      var bins = {};
      for (var i = 0; i < rgba.length; i += 4) {
        var key = ((rgba[i] >> 3) << 10) | ((rgba[i + 1] >> 3) << 5) | (rgba[i + 2] >> 3);
        if (!bins[key]) bins[key] = { count: 0, colour: [rgba[i], rgba[i + 1], rgba[i + 2]] };
        bins[key].count++;
      }
      Object.keys(bins).map(function (k) { return bins[k]; })
        .sort(function (a, b) { return b.count - a.count; })
        .slice(0, 24).forEach(function (bin) { add(bin.colour); });
    }
    (hexes || []).forEach(function (hex) { var colour = hexColour(hex); if (colour) add(colour); });
    while (palette.length < 256) palette.push([0, 0, 0]);
    return palette;
  }

  // every "#rrggbb" in the colour tables
  function stageColours(node, out) {
    out = out || [];
    if (typeof node === "string") { if (/^#[0-9a-f]{6}$/i.test(node)) out.push(node); }
    else if (node && typeof node === "object") Object.keys(node).forEach(function (k) { stageColours(node[k], out); });
    return out;
  }

  function makeMapper(palette) {
    var cache = new Int16Array(32768).fill(-1);
    return function (rgba) {
      var out = new Uint8Array(rgba.length / 4);
      for (var i = 0, p = 0; i < rgba.length; i += 4, p++) {
        var key = ((rgba[i] >> 3) << 10) | ((rgba[i + 1] >> 3) << 5) | (rgba[i + 2] >> 3);
        var best = cache[key];
        if (best < 0) {
          var bestD = Infinity;
          for (var c = 0; c < palette.length; c++) {
            var dr = rgba[i] - palette[c][0], dg = rgba[i + 1] - palette[c][1], db = rgba[i + 2] - palette[c][2];
            var d = 2 * dr * dr + 4 * dg * dg + db * db;
            if (d < bestD) { bestD = d; best = c; }
          }
          cache[key] = best;
        }
        out[p] = best;
      }
      return out;
    };
  }

  // ---------- PDF ----------

  // width and height from a JPEG's frame header
  function jpegSize(bytes) {
    var i = 2;
    while (i + 9 < bytes.length) {
      if (bytes[i] !== 0xff) { i++; continue; }
      var marker = bytes[i + 1];
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { height: bytes[i + 5] * 256 + bytes[i + 6], width: bytes[i + 7] * 256 + bytes[i + 8] };
      }
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { i += 2; continue; }
      i += 2 + bytes[i + 2] * 256 + bytes[i + 3];
    }
    return null;
  }

  // the text in characters the built-in Helvetica can show
  function pdfText(text) {
    return String(text)
      .replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014]/g, "-")
      .replace(/[^\x20-\x7e\xa0-\xff]/g, "?");
  }

  function wrap(text, size, width) {
    var most = Math.max(8, Math.floor(width / (size * 0.52)));
    var lines = [], line = "";
    pdfText(text).split(/\s+/).forEach(function (word) {
      while (word.length > most) { if (line) { lines.push(line); line = ""; } lines.push(word.slice(0, most)); word = word.slice(most); }
      if (line && (line + " " + word).length > most) { lines.push(line); line = word; }
      else line = line ? line + " " + word : word;
    });
    if (line) lines.push(line);
    return lines;
  }

  // pages: [{ jpegBytes, text }]. Letter paper, landscape.
  function buildPdf(pages) {
    var chunks = [];
    var length = 0;
    var offsets = [];
    function put(data) {
      var bytes = data;
      if (typeof data === "string") {
        bytes = new Uint8Array(data.length);
        for (var i = 0; i < data.length; i++) bytes[i] = data.charCodeAt(i) & 255;
      }
      chunks.push(bytes);
      length += bytes.length;
    }
    function obj(number, body, stream) {
      offsets[number] = length;
      put(number + " 0 obj\n" + body + "\n");
      if (stream) { put("stream\n"); put(stream); put("\nendstream\n"); }
      put("endobj\n");
    }
    put("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n");
    // 1 catalog, 2 page tree, 3 font, then three objects for every page
    var kids = pages.map(function (page, i) { return (4 + i * 3) + " 0 R"; });
    obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
    obj(2, "<< /Type /Pages /Count " + pages.length + " /Kids [" + kids.join(" ") + "] >>");
    obj(3, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
    pages.forEach(function (page, i) {
      var pageNo = 4 + i * 3, contentNo = pageNo + 1, imageNo = pageNo + 2;
      var size = jpegSize(page.jpegBytes) || { width: 960, height: 420 };
      var wide = 720, high = Math.min(460, wide * size.height / size.width);
      wide = high * size.width / size.height;
      var left = (792 - wide) / 2, bottom = 612 - 40 - high;
      var content = "q " + wide.toFixed(2) + " 0 0 " + high.toFixed(2) + " " + left.toFixed(2) + " " +
                    bottom.toFixed(2) + " cm /Im Do Q\n";
      var fontSize = 30;
      var lines = wrap(page.text, fontSize, 700);
      while (lines.length * fontSize * 1.3 > bottom - 40 && fontSize > 9) { fontSize -= 3; lines = wrap(page.text, fontSize, 700); }
      lines.forEach(function (line, n) {
        var y = bottom - 30 - fontSize - n * fontSize * 1.3;
        content += "BT /F1 " + fontSize + " Tf 46 " + y.toFixed(2) + " Td (" +
                   line.replace(/([\\()])/g, "\\$1") + ") Tj ET\n";
      });
      content += "BT /F1 12 Tf 740 24 Td (" + (i + 1) + ") Tj ET\n";
      obj(pageNo, "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 792 612] /Contents " + contentNo + " 0 R " +
                  "/Resources << /Font << /F1 3 0 R >> /XObject << /Im " + imageNo + " 0 R >> >> >>");
      obj(contentNo, "<< /Length " + content.length + " >>", content);
      obj(imageNo, "<< /Type /XObject /Subtype /Image /Width " + size.width + " /Height " + size.height +
                   " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " +
                   page.jpegBytes.length + " >>", page.jpegBytes);
    });
    var xref = length;
    var count = 4 + pages.length * 3;
    put("xref\n0 " + count + "\n0000000000 65535 f \n");
    for (var n = 1; n < count; n++) put(("0000000000" + offsets[n]).slice(-10) + " 00000 n \n");
    put("trailer\n<< /Size " + count + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF");
    var out = new Uint8Array(length);
    var at = 0;
    chunks.forEach(function (c) { out.set(c, at); at += c.length; });
    return out;
  }

  // ---------- in the page ----------

  var app = null;
  var busy = false;
  var progress = null;
  var cancelled = false;

  function download(blob, name) {
    var link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () { URL.revokeObjectURL(link.href); }, 30000);
    // kept for checking from the console
    SM.ui.exporter.last = { name: name, size: blob.size, type: blob.type };
  }

  function dataBytes(url) {
    var raw = atob(url.slice(url.indexOf(",") + 1));
    var out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  function status(text) {
    if (progress) progress.message.textContent = text;
  }

  // a box with a progress line and a Cancel button while something is made
  function begin(title) {
    busy = true;
    cancelled = false;
    SM.ui.quiet = true;
    if (globalThis.speechSynthesis) globalThis.speechSynthesis.cancel();
    if (!progress) {
      var dialog = SM.ui.dialog("Saving", { noEscape: true, onEscape: function () { cancelled = true; } });
      var message = document.createElement("p");
      message.setAttribute("role", "status");
      dialog.body.appendChild(message);
      var actions = document.createElement("div");
      actions.className = "uiActions";
      SM.ui.button("Cancel", actions, function () { cancelled = true; });
      dialog.body.appendChild(actions);
      progress = { dialog: dialog, message: message };
    }
    status(title);
    progress.dialog.open();
  }

  function end(announce) {
    busy = false;
    SM.ui.quiet = false;
    progress.dialog.close();
    // bring back the preview of anything half typed
    if (app.input.value) app.input.dispatchEvent(new Event("input", { bubbles: true }));
    SM.ui.announce(announce);
  }

  function savePicture() {
    app.renderer.draw(app.world);
    download(new Blob([dataBytes(app.canvas.toDataURL("image/png"))], { type: "image/png" }), "my-story.png");
    SM.ui.announce("Picture saved.");
  }

  // Play the story again with the clock in our hands, a tenth of a second
  // at a time. onStep runs after each step; onLine(i) when line i is done.
  function playByHand(onStep, onLine, finished) {
    var world = app.world;
    var hadOwn = Object.prototype.hasOwnProperty.call(world, "update");
    var realUpdate = world.update;
    var count = app.lines().length;
    var current = -1;
    var tail = 15;
    var steps = 0;
    app.replay();
    // the page's own clock must not move the world while we step it
    world.update = function () {};
    var handler = world.onSentence;
    world.onSentence = function (i) {
      if (current >= 0 && onLine) onLine(current);
      current = i;
      if (handler) handler(i);
    };
    function stop(ok, error) {
      if (hadOwn) world.update = realUpdate;
      else delete world.update;
      // if we stopped early, the page's own clock plays the rest
      world.onSentence = handler;
      finished(ok, error);
    }
    function chunk() {
      try {
        var until = Date.now() + 60;
        while (Date.now() < until) {
          if (cancelled) { stop(false); return; }
          world.update = realUpdate;
          app.step(0.1);
          world.update = function () {};
          steps++;
          if (onStep) onStep();
          if (!world.busy()) tail--;
          if (tail <= 0 || steps > 400 * Math.max(1, count)) {
            if (current >= 0 && onLine) onLine(current);
            stop(true);
            return;
          }
        }
        status("Working: line " + (Math.max(0, current) + 1) + " of " + count);
        setTimeout(chunk, 0);
      } catch (err) {
        stop(false, err);
      }
    }
    chunk();
  }

  function needStory() {
    if (busy) return false;
    if (app.lines().length) return true;
    SM.ui.announce("Write a story first.");
    var hint = document.getElementById("hint");
    if (hint) hint.textContent = "Write a story first.";
    return false;
  }

  function saveGif() {
    if (!needStory()) return;
    begin("Making the GIF");
    var width = Math.round(app.canvas.width / 2), height = Math.round(app.canvas.height / 2);
    var small = document.createElement("canvas");
    small.width = width;
    small.height = height;
    var ctx = small.getContext("2d", { willReadFrequently: true });
    var writer = null, mapper = null;
    var held = null, heldMs = 0, frames = 0;
    function same(a, b) {
      for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
      return true;
    }
    function flush() { if (held) { writer.addFrame(held, heldMs); frames++; } }
    function capture() {
      // a very long story stops at about two minutes of pictures
      if (frames >= 1200) return;
      ctx.drawImage(app.canvas, 0, 0, width, height);
      var rgba = ctx.getImageData(0, 0, width, height).data;
      if (!writer) {
        var palette = buildPalette(stageColours(SM.colours), rgba);
        writer = new GifWriter(width, height, palette);
        mapper = makeMapper(palette);
      }
      var next = mapper(rgba);
      // pictures that do not change are shown longer, not stored twice
      if (held && same(held, next)) { heldMs += 100; return; }
      flush();
      held = next;
      heldMs = 100;
    }
    playByHand(capture, null, function (ok) {
      if (ok && writer) {
        heldMs += 1500;
        flush();
        download(new Blob([writer.finish()], { type: "image/gif" }), "my-story.gif");
        end("GIF saved.");
      } else end("The GIF was not saved.");
    });
  }

  function savePdf() {
    if (!needStory()) return;
    begin("Making the picture book");
    var lines = app.lines();
    var pages = [];
    playByHand(null, function (i) {
      var world = app.world;
      // show things that have only just appeared at their full size
      // and skip the short ease from the last pose into standing
      var eased = world.entities.filter(function (e) { return e.blend; });
      eased.forEach(function (e) { e.blend = false; });
      world.time += 0.6;
      app.renderer.draw(world);
      world.time -= 0.6;
      eased.forEach(function (e) { e.blend = true; });
      pages[i] = { jpegBytes: dataBytes(app.canvas.toDataURL("image/jpeg", 0.85)), text: lines[i] };
    }, function (ok) {
      var made = pages.filter(function (p) { return !!p; });
      if (ok && made.length) {
        download(new Blob([buildPdf(made)], { type: "application/pdf" }), "my-story-book.pdf");
        end("Picture book saved.");
      } else end("The picture book was not saved.");
    });
  }

  function videoType() {
    var Recorder = globalThis.MediaRecorder;
    if (!Recorder || !globalThis.HTMLCanvasElement || !globalThis.HTMLCanvasElement.prototype.captureStream) return null;
    return ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].filter(function (type) {
      return Recorder.isTypeSupported(type);
    })[0] || null;
  }

  // the video is recorded as the story plays at its usual speed
  function saveVideo() {
    if (!needStory()) return;
    begin("Recording the video. Keep this page in front.");
    var parts = [];
    var recorder;
    try {
      recorder = new globalThis.MediaRecorder(app.canvas.captureStream(30), { mimeType: videoType() });
    } catch (err) { end("This browser cannot record the stage."); return; }
    recorder.ondataavailable = function (ev) { if (ev.data && ev.data.size) parts.push(ev.data); };
    recorder.onstop = function () {
      if (cancelled || !parts.length) { end("The video was not saved."); return; }
      download(new Blob(parts, { type: "video/webm" }), "my-story.webm");
      end("Video saved.");
    };
    app.replay();
    recorder.start(500);
    var quiet = 0, began = Date.now();
    var timer = setInterval(function () {
      quiet = app.world.busy() ? 0 : quiet + 1;
      if (cancelled || quiet >= 8 || Date.now() - began > 300000) {
        clearInterval(timer);
        recorder.stop();
      }
    }, 200);
  }

  function start(theApp) {
    app = theApp;
    var bar = document.getElementById("modeBar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "modeBar";
      bar.className = "uiBar";
      app.canvas.parentNode.insertBefore(bar, app.canvas);
    }
    var wrapBox = document.createElement("div");
    wrapBox.className = "saveMenu";
    var menu = document.createElement("div");
    menu.className = "saveList";
    menu.id = "saveList";
    menu.hidden = true;
    var opener = SM.ui.button("Save", wrapBox, function () { show(menu.hidden); });
    opener.id = "saveButton";
    opener.setAttribute("aria-expanded", "false");
    opener.setAttribute("aria-controls", "saveList");
    function show(open) {
      menu.hidden = !open;
      opener.setAttribute("aria-expanded", open ? "true" : "false");
    }
    function item(label, action) {
      SM.ui.button(label, menu, function () { show(false); opener.focus(); action(); });
    }
    item("Picture (PNG)", savePicture);
    item("Moving picture (GIF)", saveGif);
    if (videoType()) item("Video (WebM, no sound)", saveVideo);
    item("Picture book (PDF)", savePdf);
    wrapBox.appendChild(menu);
    wrapBox.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && !menu.hidden) { ev.preventDefault(); show(false); opener.focus(); }
    });
    document.addEventListener("click", function (ev) { if (!wrapBox.contains(ev.target)) show(false); });
    bar.appendChild(wrapBox);
  }

  SM.ui.exporter = {
    start: start, encodeGif: encodeGif, buildPdf: buildPdf, buildPalette: buildPalette,
    savePicture: savePicture, saveGif: saveGif, saveVideo: saveVideo, savePdf: savePdf, last: null
  };
})();
