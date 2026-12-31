// Short sounds made with WebAudio, no sound files. Every kind of thing has
// its own little tune, made from its name, as in 1982.
(function () {
  var SM = globalThis.SM = globalThis.SM || {};
  SM.ui = SM.ui || {};

  var app = null;
  var audio = null;
  var master = null;
  var rain = null;
  var seen = {};
  var poses = {};
  var lastStep = 0;
  var lastPoll = 0;
  var waiting = null;   // kind whose tune is due when the line has finished
  var lastHurt = 0;
  // a major pentatonic scale, so any order of notes sounds friendly
  var SCALE = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880];

  // 3 to 5 note frequencies for a kind, always the same for the same name
  function phrase(kind) {
    var hash = 2166136261;
    for (var i = 0; i < kind.length; i++) {
      hash ^= kind.charCodeAt(i);
      hash = Math.imul(hash, 16777619) >>> 0;
    }
    var count = 3 + (hash % 3);
    var notes = [];
    var at = (hash >>> 3) % SCALE.length;
    for (var n = 0; n < count; n++) {
      hash = Math.imul(hash ^ (hash >>> 13), 1540483477) >>> 0;
      at = (at + SCALE.length + (hash % 7) - 3) % SCALE.length;
      notes.push(SCALE[at]);
    }
    return notes;
  }

  function on() { return !!(audio && audio.state === "running" && SM.settings.sound && !SM.ui.quiet); }

  // browsers allow sound only after the child has touched the page
  function wake() {
    var Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!audio) {
      try {
        audio = new Ctx();
        master = audio.createGain();
        master.gain.value = 0.25;
        master.connect(audio.destination);
      } catch (err) { audio = null; return; }
    }
    if (audio.state === "suspended") audio.resume();
  }

  function tone(freq, when, length, type, volume, slideTo) {
    var osc = audio.createOscillator();
    var gain = audio.createGain();
    var t = audio.currentTime + when;
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + length);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume || 0.5, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t);
    osc.stop(t + length + 0.05);
  }

  var stings = {
    pop: function () { tone(300, 0, 0.12, "sine", 0.5, 900); },
    step: function () { tone(120, 0, 0.06, "triangle", 0.25, 70); },
    crunch: function () {
      tone(180, 0, 0.07, "square", 0.25, 90);
      tone(150, 0.12, 0.07, "square", 0.25, 70);
      tone(200, 0.26, 0.08, "square", 0.2, 80);
    },
    boing: function () { tone(180, 0, 0.18, "sawtooth", 0.3, 520); tone(520, 0.18, 0.25, "sawtooth", 0.2, 200); },
    chime: function () { tone(523, 0, 0.4, "sine", 0.35); tone(659, 0.1, 0.4, "sine", 0.35); tone(784, 0.2, 0.55, "sine", 0.35); },
    thud: function () { tone(140, 0, 0.22, "sine", 0.8, 40); },
    // a quick "nom nom nom": three mouthy syllables
    nom: function () {
      for (var i = 0; i < 3; i++) {
        tone(240 - i * 15, i * 0.17, 0.11, "sine", 0.5, 130);
        tone(120, i * 0.17 + 0.03, 0.08, "triangle", 0.25, 80);
      }
    },
    // a balloon let go without being tied: a sputtering buzz that runs down
    raspberry: function () {
      for (var i = 0; i < 14; i++) tone(175 - i * 7, i * 0.12, 0.1, "sawtooth", 0.3, 125 - i * 5);
    },
    // a sleeping dragon: a long low snore, then the whistle on the way out
    snore: function () { tone(80, 0, 0.55, "sawtooth", 0.18, 60); tone(900, 0.65, 0.3, "sine", 0.12, 1100); },
    // the frog swallows the fly
    gulp: function () { tone(420, 0, 0.14, "sine", 0.4, 140); },
    // a meal far too big comes back up
    burp: function () { tone(110, 0, 0.28, "sawtooth", 0.45, 70); tone(160, 0.05, 0.2, "square", 0.2, 90); },
    // the tenth shout: a blast that blows every hat off
    blast: function () { tone(90, 0, 0.5, "sawtooth", 0.6, 30); tone(700, 0, 0.3, "square", 0.25, 100); tone(300, 0.1, 0.4, "sawtooth", 0.3, 60); },
    // a volcano erupts (word pack 3): a long low rumble
    rumble: function () { tone(55, 0, 0.9, "sawtooth", 0.5, 40); tone(70, 0.2, 0.7, "square", 0.2, 45); },
    // a treasure chest opens: a quick run of high glitter notes
    glitter: function () { for (var i = 0; i < 5; i++) tone(1046 + i * 120, i * 0.07, 0.18, "sine", 0.22); },
    // Building and game worlds (word pack 4): a creeper's hiss, the BOOM, a respawn DING, a button BLIP
    hiss: function () { tone(2400, 0, 0.7, "sawtooth", 0.08, 3200); tone(1800, 0.05, 0.6, "square", 0.05, 2600); },
    boom: function () { tone(70, 0, 0.7, "sawtooth", 0.7, 25); tone(220, 0, 0.25, "square", 0.3, 40); tone(900, 0, 0.12, "square", 0.2, 200); },
    ding: function () { tone(880, 0, 0.12, "square", 0.3); tone(1760, 0.12, 0.3, "square", 0.3); },
    blip: function () { tone(600, 0, 0.06, "square", 0.3); tone(900, 0.07, 0.08, "square", 0.3); },
    // Friends, family and school (word pack 5): the school bell, two bright clangs
    // a coffin lid closing, and a genie's wish (D69)
    creak: function () { tone(160, 0, 0.5, "sawtooth", 0.18, 120); tone(130, 0.3, 0.3, "square", 0.1, 100); },
    poof: function () { tone(500, 0, 0.1, "sine", 0.3, 900); tone(900, 0.08, 0.3, "triangle", 0.25, 1400); },
    bell: function () { tone(1320, 0, 0.35, "triangle", 0.35); tone(1980, 0, 0.2, "sine", 0.15); tone(1320, 0.3, 0.45, "triangle", 0.3); tone(1980, 0.3, 0.25, "sine", 0.12); },
    // Places as whole scenes (D72): a short sting as each place fades in
    place_beach: function () { tone(220, 0, 0.6, "sine", 0.2, 160); tone(260, 0.4, 0.6, "sine", 0.15, 180); tone(1600, 0.2, 0.12, "sine", 0.1, 1900); },
    place_jungle: function () { tone(1800, 0, 0.08, "sine", 0.2, 2400); tone(1500, 0.12, 0.08, "sine", 0.2, 2100); tone(110, 0, 0.3, "triangle", 0.25, 90); },
    place_forest: function () { tone(1400, 0, 0.1, "sine", 0.2, 1700); tone(1700, 0.15, 0.1, "sine", 0.2, 1400); tone(1400, 0.3, 0.15, "sine", 0.18, 1800); },
    place_space: function () { tone(330, 0, 0.9, "sine", 0.2, 660); tone(495, 0.2, 0.8, "triangle", 0.12, 990); },
    place_undersea: function () { for (var i = 0; i < 4; i++) tone(500 + i * 120, i * 0.12, 0.1, "sine", 0.2, 900 + i * 150); },
    place_castle: function () { tone(392, 0, 0.18, "square", 0.18); tone(523, 0.18, 0.18, "square", 0.18); tone(659, 0.36, 0.4, "square", 0.18); },
    place_farm: function () { tone(180, 0, 0.5, "sawtooth", 0.2, 150); tone(900, 0.5, 0.1, "square", 0.12, 1200); },
    place_city: function () { tone(440, 0, 0.12, "square", 0.15); tone(440, 0.18, 0.12, "square", 0.15); tone(110, 0, 0.5, "sawtooth", 0.1, 100); },
    place_desert: function () { tone(294, 0, 0.3, "triangle", 0.2, 311); tone(392, 0.3, 0.5, "triangle", 0.18, 370); },
    place_snow: function () { for (var i = 0; i < 5; i++) tone(2093 - i * 140, i * 0.09, 0.25, "sine", 0.12); },
    place_moon: function () { tone(262, 0, 1.0, "sine", 0.18, 196); tone(392, 0.25, 0.9, "sine", 0.12, 294); },
    place_playground: function () { tone(784, 0, 0.12, "triangle", 0.2); tone(988, 0.12, 0.12, "triangle", 0.2); tone(784, 0.24, 0.12, "triangle", 0.2); tone(1175, 0.36, 0.25, "triangle", 0.2); },
    place_cave: function () { tone(150, 0, 0.6, "sine", 0.3, 120); tone(1200, 0.4, 0.06, "sine", 0.15); tone(1200, 0.7, 0.06, "sine", 0.08); },
    place_mountain: function () { tone(196, 0, 0.5, "triangle", 0.2, 392); tone(294, 0.35, 0.6, "triangle", 0.15, 588); }
  };

  function play(name) { if (on()) stings[name](); }

  function playPhrase(kind) {
    if (!on()) return;
    phrase(kind).forEach(function (freq, i) { tone(freq, i * 0.13, 0.16, "triangle", 0.3); });
  }

  // a soft looping hiss while it rains
  function setRain(wanted) {
    if (wanted && !rain) {
      var buffer = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
      var data = buffer.getChannelData(0);
      for (var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      var source = audio.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      var filter = audio.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.value = 2500;
      var gain = audio.createGain();
      gain.gain.value = 0.08;
      source.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      source.start();
      rain = source;
    } else if (!wanted && rain) {
      rain.stop();
      rain = null;
    }
  }

  function raining(world) {
    var weather = world.weather;
    if (!weather) return false;
    return weather === "rain" || weather === "storm" || !!weather.rain || !!weather.storm;
  }

  // look at the stage about twelve times a second
  function poll(now) {
    requestAnimationFrame(poll);
    if (now - lastPoll < 80) return;
    lastPoll = now;
    var world = app.world;
    var walking = false;
    var present = {};
    var cues = {};
    world.entities.forEach(function (e) {
      if (!e.alive) return;
      present[e.id] = true;
      if (!seen[e.id]) cues.pop = true;
      if (poses[e.id] !== e.pose) {
        if (e.pose === "eat") cues.nom = true;
        if (e.pose === "hug") cues.chime = true;
        if (e.pose === "fall") cues.thud = true;
      }
      poses[e.id] = e.pose;
      if (e.pose === "walk" || e.pose === "run" || e.pose === "march") walking = true;
    });
    seen = present;
    if (!on()) { if (rain) setRain(false); waiting = null; return; }
    Object.keys(cues).forEach(function (name) { play(name); });
    // stings the world asked for itself (the balloon's raspberry and landing)
    (world.sounds || []).splice(0).forEach(function (name) { if (stings[name]) play(name); });
    if (walking && now - lastStep > 320) { lastStep = now; play("step"); }
    setRain(raining(world));
    if (waiting && !world.busy()) { playPhrase(waiting); waiting = null; }
  }

  // the first thing in a line that does something, else the first named
  function actorOf(result) {
    var ids = [];
    (result.actions || []).forEach(function (action) {
      (action.type === "parallel" ? action.items : [action]).forEach(function (item) { if (item.id) ids.push(item.id); });
    });
    (result.spawns || []).forEach(function (cmd) { if (cmd.id) ids.push(cmd.id); });
    for (var i = 0; i < ids.length; i++) {
      var thing = app.world.get(ids[i]);
      if (thing) return thing.kind;
      var spawned = (result.spawns || []).filter(function (cmd) { return cmd.id === ids[i] && cmd.kind; })[0];
      if (spawned) return spawned.kind;
    }
    return null;
  }

  function start(theApp) {
    app = theApp;
    if (!(globalThis.AudioContext || globalThis.webkitAudioContext)) return;
    document.addEventListener("pointerdown", wake, true);
    document.addEventListener("keydown", wake, true);
    app.onLine(function (line) { waiting = actorOf(line.result); });
    app.onBubble(function (bubble) {
      if (!SM.HURT_LINES || SM.HURT_LINES.indexOf(bubble.text) < 0) return;
      // rebuilding a story says many lines at once: one boing is enough
      var now = Date.now();
      if (now - lastHurt < 500) return;
      lastHurt = now;
      play("boing");
    });
    // things already on the stage do not pop
    app.world.entities.forEach(function (e) { seen[e.id] = true; });
    requestAnimationFrame(poll);
  }

  SM.ui.sound = { start: start, phrase: phrase, hasSting: function (name) { return typeof stings[name] === "function"; } };
})();
