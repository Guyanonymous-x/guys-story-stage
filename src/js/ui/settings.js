// The parent and teacher settings, kept in localStorage, and the dialog
// helper the other page pieces use.
(function () {
  var SM = globalThis.SM = globalThis.SM || {};
  SM.ui = SM.ui || {};

  var KEY = "guyanonymous_story_machine_settings";
  var DEFAULTS = {
    strict: false, band: "all", readAloud: false, voiceInput: false, sound: true,
    bigText: false, highContrast: false, cartoonGulp: false, wallHidden: false, packsOff: []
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

    if (globalThis.speechSynthesis) check(body, "readAloud", "Read the story aloud");
    if (globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition) {
      check(body, "voiceInput", "Microphone button to speak a sentence (some browsers send the sound to their maker to turn it into words)");
    }
    if (globalThis.AudioContext || globalThis.webkitAudioContext) check(body, "sound", "Sounds");
    check(body, "bigText", "Big text");
    check(body, "highContrast", "High contrast");
    check(body, "cartoonGulp", "Allow the cartoon gulp");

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
