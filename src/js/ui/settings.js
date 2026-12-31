// The parent and teacher settings, kept in localStorage, and the dialog
// helper the other page pieces use.
(function () {
  var SM = globalThis.SM = globalThis.SM || {};
  SM.ui = SM.ui || {};

  var KEY = "guyanonymous_story_machine_settings";
  var DEFAULTS = {
    strict: false, band: "all", readAloud: false, voiceInput: false, sound: true,
    bigText: false, highContrast: false, cartoonGulp: false, surprises: true, wallHidden: false, packsOff: [], wordsOff: [],
    voiceName: "", voicePitch: "normal", voiceSpeed: "normal", animalSounds: true
  };
  var listeners = [];
  var app = null;

  // the current values; other pieces and the engine read this object
  SM.settings = SM.settings || {};
  Object.keys(DEFAULTS).forEach(function (key) {
    if (SM.settings[key] === undefined) SM.settings[key] = DEFAULTS[key];
  });

  function load() {
    try {
      var data = JSON.parse(localStorage.getItem(KEY) || "{}") || {};
      Object.keys(DEFAULTS).forEach(function (key) {
        if (typeof data[key] === typeof DEFAULTS[key]) SM.settings[key] = data[key];
      });
    } catch (err) { /* no storage or a bad save: keep the defaults */ }
  }

  // the word packs that are on: every registered pack except those turned off
  function packsOn() {
    var off = SM.settings.packsOff || [];
    if (!SM.lexicon || !SM.lexicon.packs) return [];
    return SM.lexicon.packs.available().filter(function (name) { return off.indexOf(name) < 0; });
  }

  function apply() {
    var body = document.body;
    body.classList.toggle("bigText", !!SM.settings.bigText);
    body.classList.toggle("highContrast", !!SM.settings.highContrast);
    if (SM.lexicon && SM.lexicon.packs) SM.lexicon.packs.set(packsOn());
    if (SM.lexicon && SM.lexicon.setOff) SM.lexicon.setOff(SM.settings.wordsOff || []);
    if (app && app.setStrict) app.setStrict(SM.settings.strict && SM.lexicon ? SM.lexicon.allWords() : null);
  }

  function set(key, value) {
    SM.settings[key] = value;
    try { localStorage.setItem(KEY, JSON.stringify(SM.settings)); } catch (err) { /* private mode */ }
    apply();
    listeners.forEach(function (fn) { try { fn(SM.settings, key); } catch (err) { /* keep going */ } });
  }

  // ---------- dialogs ----------

  var FOCUSABLE = "button, input, select, textarea, a[href], [tabindex]";

  // A dialog with a heading. Returns { root, body, open, close }.
  // Focus stays inside, Escape closes, focus goes back to where it was.
  SM.ui.dialog = function (title, options) {
    options = options || {};
    var root = document.createElement("dialog");
    root.className = "uiDialog";
    root.setAttribute("aria-label", title);
    root.setAttribute("aria-modal", "true");
    var heading = document.createElement("h2");
    heading.textContent = title;
    root.appendChild(heading);
    var body = document.createElement("div");
    root.appendChild(body);
    document.body.appendChild(root);
    var opener = null;
    var native = typeof root.showModal === "function";
    var backdrop = null;

    function focusables() {
      return Array.prototype.filter.call(root.querySelectorAll(FOCUSABLE), function (el) {
        return !el.disabled && el.offsetParent !== null;
      });
    }
    function open() {
      opener = document.activeElement;
      if (native) { if (!root.open) root.showModal(); }
      else {
        if (!backdrop) {
          backdrop = document.createElement("div");
          backdrop.className = "uiBackdrop";
          document.body.insertBefore(backdrop, root);
        }
        backdrop.hidden = false;
        root.setAttribute("open", "");
        root.classList.add("fallback");
      }
      var first = focusables()[0];
      if (first) first.focus();
    }
    function close() {
      if (native) { if (root.open) root.close(); }
      else { root.removeAttribute("open"); if (backdrop) backdrop.hidden = true; }
      if (opener && opener.focus) opener.focus();
      if (options.onClose) options.onClose();
    }
    root.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") {
        ev.preventDefault();
        ev.stopPropagation();
        if (!options.noEscape) close(); else if (options.onEscape) options.onEscape();
        return;
      }
      if (ev.key !== "Tab") return;
      var list = focusables();
      if (!list.length) return;
      var first = list[0], last = list[list.length - 1];
      if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
      else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
    });
    // the browser's own Escape handling
    root.addEventListener("cancel", function (ev) { ev.preventDefault(); if (!options.noEscape) close(); });
    return { root: root, body: body, open: open, close: close };
  };

  // ---------- the settings page ----------

  function row(parent, labelText, control) {
    var label = document.createElement("label");
    label.className = "uiRow";
    var span = document.createElement("span");
    span.textContent = labelText;
    if (control.type === "checkbox") { label.appendChild(control); label.appendChild(span); }
    else { label.appendChild(span); label.appendChild(control); }
    parent.appendChild(label);
    return label;
  }

  function check(parent, key, labelText) {
    var box = document.createElement("input");
    box.type = "checkbox";
    box.checked = !!SM.settings[key];
    box.id = "set_" + key;
    box.addEventListener("change", function () { set(key, box.checked); });
    row(parent, labelText, box);
    return box;
  }

  // a select whose options are [value, label] pairs, saved under key
  function choice(parent, key, labelText, pairs) {
    var sel = document.createElement("select");
    sel.id = "set_" + key;
    pairs.forEach(function (pair) {
      var opt = document.createElement("option");
      opt.value = pair[0];
      opt.textContent = pair[1];
      sel.appendChild(opt);
    });
    sel.value = SM.settings[key];
    sel.addEventListener("change", function () { set(key, sel.value); });
    row(parent, labelText, sel);
    return sel;
  }

  // The Voice section: which installed voice reads the story (this is also
  // how the gender changes), its pitch and its speed (D45), and whether
  // animals speak in their own sounds (D55). The characters' voices
  // follow from these; see voices.js.
  function voiceSection() {
    var box = document.createElement("fieldset");
    var legend = document.createElement("legend");
    legend.textContent = "Voice";
    box.appendChild(legend);
    var picker = document.createElement("select");
    picker.id = "set_voiceName";
    function fill() {
      var list = SM.ui.speech && SM.ui.speech.voices ? SM.ui.speech.voices() : [];
      if (SM.ui.voices) list = SM.ui.voices.usable(list);
      picker.innerHTML = "";
      var first = document.createElement("option");
      first.value = "";
      first.textContent = list.length ? "The device's usual voice" : "No voices are installed on this device";
      picker.appendChild(first);
      list.forEach(function (voice) {
        var opt = document.createElement("option");
        opt.value = voice.name;
        opt.textContent = voice.name + (voice.lang ? " (" + voice.lang + ")" : "");
        picker.appendChild(opt);
      });
      picker.disabled = !list.length;
      // a saved voice that is not on this device falls back to the usual one
      picker.value = SM.settings.voiceName;
      if (picker.value !== SM.settings.voiceName) picker.value = "";
    }
    fill();
    if (globalThis.speechSynthesis && globalThis.speechSynthesis.addEventListener) {
      globalThis.speechSynthesis.addEventListener("voiceschanged", fill);
    }
    picker.addEventListener("change", function () { set("voiceName", picker.value); });
    row(box, "Who reads", picker);
    choice(box, "voicePitch", "Pitch", [["low", "Low"], ["normal", "Normal"], ["high", "High"]]);
    choice(box, "voiceSpeed", "Speed", [["slow", "Slow"], ["normal", "Normal"], ["fast", "Fast"]]);
    check(box, "animalSounds", "Animals speak in their own sounds (woof woof, meow) in place of the words");
    return box;
  }

  function build() {
    var dialog = SM.ui.dialog("Settings for parents and teachers");
    var body = dialog.body;
    check(body, "strict", "Strict mode: only the words on the word wall");

    var band = document.createElement("select");
    band.id = "set_band";
    [["all", "All words"], ["K-2", "Kindergarten to grade 2"], ["3-5", "Grades 3 to 5"]].forEach(function (pair) {
      var opt = document.createElement("option");
      opt.value = pair[0];
      opt.textContent = pair[1];
      band.appendChild(opt);
    });
    band.value = SM.settings.band;
    band.addEventListener("change", function () { set("band", band.value); });
    row(body, "Word wall grade band", band);

    if (globalThis.speechSynthesis) {
      check(body, "readAloud", "Read the story aloud");
      body.appendChild(voiceSection());
    }
    if (globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition) {
      check(body, "voiceInput", "Microphone button to speak a sentence (some browsers send the sound to their maker to turn it into words)");
    }
    if (globalThis.AudioContext || globalThis.webkitAudioContext) check(body, "sound", "Sounds");
    check(body, "bigText", "Big text");
    check(body, "highContrast", "High contrast");
    check(body, "cartoonGulp", "Allow the cartoon gulp");
    check(body, "surprises", "Surprises: special results for doing the same thing again and again");

    var packs = document.createElement("fieldset");
    var legend = document.createElement("legend");
    legend.textContent = "Word packs";
    packs.appendChild(legend);
    var core = document.createElement("input");
    core.type = "checkbox";
    core.checked = true;
    core.disabled = true;
    row(packs, "Core words", core);
    // one switch per pack the page loaded; a pack is on unless turned off here
    var packList = SM.lexicon && SM.lexicon.packs ? SM.lexicon.packs.available() : [];
    packList.forEach(function (name) {
      var box = document.createElement("input");
      box.type = "checkbox";
      box.id = "set_pack_" + name;
      box.checked = (SM.settings.packsOff || []).indexOf(name) < 0;
      box.addEventListener("change", function () {
        var off = (SM.settings.packsOff || []).filter(function (other) { return other !== name; });
        if (!box.checked) off.push(name);
        set("packsOff", off);
      });
      row(packs, SM.lexicon.packs.titleOf(name), box);
    });
    body.appendChild(packs);

    // the words in play: a checklist of every word, saved and loaded from a file (D57)
    var wordsRow = document.createElement("div");
    wordsRow.className = "uiRow";
    var wordsNote = document.createElement("span");
    wordsNote.id = "set_wordsNote";
    function wordsCount() {
      if (!SM.ui.words) return;
      var total = SM.ui.words.counts();
      wordsNote.textContent = total.on + " of " + total.total + " words are on";
    }
    var wordsBtn = SM.ui.button("Words in play...", wordsRow, function () { if (SM.ui.words) SM.ui.words.open(); },
      "Choose which words the children may use, and save or load the choices");
    wordsBtn.id = "set_words";
    wordsRow.appendChild(wordsNote);
    body.appendChild(wordsRow);
    wordsCount();
    listeners.push(function (values, key) { if (key === "wordsOff" || key === "packsOff") wordsCount(); });

    var done = document.createElement("div");
    done.className = "uiActions";
    SM.ui.button("Done", done, function () { dialog.close(); });
    body.appendChild(done);
    return dialog;
  }

  function start(theApp) {
    app = theApp;
    load();
    apply();
    var dialog = null;
    var tools = document.querySelector("header .tools");
    var btn = SM.ui.button("\u2699 Settings", null, function () {
      if (!dialog) dialog = build();
      dialog.open();
    }, "Settings for parents and teachers");
    btn.id = "settingsButton";
    if (tools) tools.insertBefore(btn, document.getElementById("version"));
    else document.body.appendChild(btn);
  }

  SM.ui.settings = {
    start: start,
    set: set,
    defaults: DEFAULTS,
    onChange: function (fn) { listeners.push(fn); }
  };
})();
