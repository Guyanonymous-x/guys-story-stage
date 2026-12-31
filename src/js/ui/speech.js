// Read-aloud with the browser's voices, word reading on a click or a long
// press, the characters' own voices, and speaking a sentence in where the
// browser can listen. The voice table is in voices.js.
(function () {
  var SM = globalThis.SM = globalThis.SM || {};
  SM.ui = SM.ui || {};

  var app = null;
  var pending = [];
  var timer = null;
  var installed = [];

  function synth() { return globalThis.speechSynthesis; }

  // the voices the device has, kept fresh (some browsers list them late)
  function refreshVoices() {
    if (!synth() || !synth().getVoices) return installed;
    try { installed = synth().getVoices() || []; } catch (err) { installed = []; }
    return installed;
  }

  // the noun definition of a kind, for its gender and size
  function defOf(kind) {
    return (SM.lexicon && SM.lexicon.nouns && SM.lexicon.nouns[kind]) || null;
  }

  // Say text in the narrator's voice, or in the voice of a character kind.
  // What a character says is spoken by its kind (D55): an animal's words
  // become its own sound, and every kind's manner sets the loudness and
  // shapes the words. The narrator reads text as it is.
  // style (D75) is how a character says it: ask, shout, whisper, sing, cry...
  function say(text, kind, style) {
    if (!synth() || !globalThis.SpeechSynthesisUtterance || !text) return null;
    text = clean(text);
    var voices = SM.ui.voices;
    var def = kind ? defOf(kind) : null;
    var who = kind ? voices.character(kind, def, refreshVoices(), SM.settings)
                   : voices.narrator(refreshVoices(), SM.settings);
    var line = kind ? voices.spokenLine(kind, def, text, SM.settings) : text;
    if (kind && style) { who = voices.styled(who, style); line = voices.styleLine(style, line); }
    var utter = new globalThis.SpeechSynthesisUtterance(line);
    utter.rate = who.rate;
    utter.pitch = who.pitch;
    if (who.volume !== undefined) utter.volume = who.volume;
    utter.lang = who.voice && who.voice.lang ? who.voice.lang : "en-US";
    if (who.voice) utter.voice = who.voice;
    synth().speak(utter);
    return utter;
  }

  // ---------- swear words (D61) ----------

  // Words the stage never says out loud. A child who types one hears
  // "bleep" in its place, from the narrator, a character or a word click;
  // the typed text on screen is left as it is. Whole words only, with the
  // usual endings (shits, fucking, bitches, asshole), so grass, class,
  // hello, assess and Dickens are read as they are. One list, kept here.
  var SWEAR_STEMS = [
    "fuck", "fuk", "fck", "motherfuck", "shit", "shite", "bullshit", "bitch",
    "ass", "arse", "jackass", "dumbass", "badass", "smartass", "damn", "dammit",
    "damnit", "goddamn", "goddam", "hell", "crap", "piss", "dick", "cock", "pussy",
    "cunt", "bastard", "whore", "slut", "fag", "faggot", "nigger", "nigga",
    "retard", "twat", "wanker", "bollocks", "bugger", "douche", "prick", "tit",
    "titty", "boob", "wtf", "stfu"
  ];
  var SWEAR_ENDINGS = "(?:s|es|ed|er|ers|ing|in|y|ty|ier|iest|head|heads|hole|holes|face|faces|bag|bags|wad|wads)?";
  var SWEAR_RE = new RegExp("\\b(?:" + SWEAR_STEMS.join("|") + ")" + SWEAR_ENDINGS + "\\b", "gi");

  // The text with every swear word replaced by "bleep".
  function clean(text) {
    SWEAR_RE.lastIndex = 0;
    return String(text).replace(SWEAR_RE, "bleep");
  }

  // Shouted bubbles are written in capitals; read them as words, not letters.
  function spoken(text) {
    return String(text).replace(/\b[A-Z]{2,}\b/g, function (w) { return w.toLowerCase(); });
  }

  // ---------- pure helpers (tested in Node) ----------

  var WORD_CHAR = /[A-Za-z0-9']/;

  // The word around a character index in text: { word, start, end }, or
  // null when the index is on a space or punctuation. An index at the end
  // of a word (where a caret sits after it) counts as that word.
  function wordAt(text, index) {
    text = String(text || "");
    if (index < 0 || index > text.length) return null;
    var at = index;
    if (!WORD_CHAR.test(text.charAt(at))) {
      if (at > 0 && WORD_CHAR.test(text.charAt(at - 1))) at -= 1;
      else return null;
    }
    var start = at, end = at + 1;
    while (start > 0 && WORD_CHAR.test(text.charAt(start - 1))) start--;
    while (end < text.length && WORD_CHAR.test(text.charAt(end))) end++;
    // apostrophes only count inside a word (don't, Sam's), not at its ends
    while (start < end && text.charAt(start) === "'") start++;
    while (end > start && text.charAt(end - 1) === "'") end--;
    if (start >= end) return null;
    return { word: text.slice(start, end), start: start, end: end };
  }

  // The character index under a horizontal position x in a line of text,
  // given a function that measures the width of a string. Past the end of
  // the text it is the text length.
  function indexAtX(text, x, measure) {
    text = String(text || "");
    if (x < 0) return 0;
    for (var i = 0; i < text.length; i++) {
      if (measure(text.slice(0, i + 1)) > x) return i;
    }
    return text.length;
  }

  // The kind of a story entity from its id (ids are kind_number).
  function kindOf(id) { return String(id || "").replace(/_\d+$/, ""); }

  // Split a story line into what the narrator reads and what a character
  // says, from the line's actions: [{ text, kind }], kind null for the
  // narrator. "The girl says to the boy, "That was not nice."" becomes the
  // narrator's "The girl says to the boy," and the girl's "That was not nice."
  function splitSpoken(text, actions) {
    text = String(text || "");
    var talk = null;
    (actions || []).forEach(function (a) {
      (a && a.type === "parallel" ? a.items || [] : [a]).forEach(function (item) {
        if (!talk && item && item.text && item.id) talk = item;
      });
    });
    if (!talk) return [{ text: text, kind: null }];
    var at = text.indexOf(talk.text);
    if (at < 0) return [{ text: text, kind: null }];
    var before = text.slice(0, at).replace(/["\u201C]\s*$/, "").trim();
    var after = text.slice(at + talk.text.length).replace(/^["\u201D]/, "").trim();
    if (/^[.!?]$/.test(after)) after = "";
    var parts = [];
    if (before) parts.push({ text: before, kind: null });
    parts.push({ text: talk.text, kind: kindOf(talk.id) });
    if (after) parts.push({ text: after, kind: null });
    return parts;
  }

  // ---------- read-aloud ----------

  // Lines and bubbles that arrive in one go are gathered; a burst (a story
  // being rebuilt after an edit) is not read out.
  function later(text, kind, style) {
    if (!SM.settings.readAloud || SM.ui.quiet) return;
    pending.push({ text: text, kind: kind || null, style: style || null });
    if (timer) return;
    timer = setTimeout(function () {
      var batch = pending;
      pending = [];
      timer = null;
      if (batch.length > 6) return;
      batch.forEach(function (item) { say(item.text, item.kind, item.style); });
    }, 0);
  }

  // Read a whole story line: the narrator's words, and a quote in the
  // speaker's own voice.
  function sayLine(text, actions) {
    splitSpoken(text, actions).forEach(function (part) { say(part.text, part.kind); });
  }

  function startReadAloud() {
    if (!synth() || !globalThis.SpeechSynthesisUtterance) return;
    refreshVoices();
    if (synth().addEventListener) synth().addEventListener("voiceschanged", refreshVoices);
    app.onLine(function (line) {
      // the narrator reads the line; the quote in it is read by the speaker
      // when the speech bubble shows (see onBubble)
      var parts = splitSpoken(line.text, line.result && line.result.actions);
      parts.forEach(function (part) { if (!part.kind) later(part.text, null); });
    });
    app.onBubble(function (bubble) {
      later(spoken(bubble.text), bubble.entity && bubble.entity.kind, bubble.style);
    });
    var tools = document.querySelector("header .tools");
    var btn = SM.ui.button("Speak", null, function () {
      if (synth().speaking) { synth().cancel(); return; }
      var story = app.story();
      if (!story.length) { say("There is no story yet."); return; }
      story.forEach(function (s) { sayLine(s.text, s.actions); });
    }, "Read the whole story aloud. Press again to stop.");
    btn.id = "speakButton";
    if (tools) tools.insertBefore(btn, document.getElementById("newStory"));
    var fresh = document.getElementById("newStory");
    if (fresh) fresh.addEventListener("click", function () { synth().cancel(); });
    SM.ui.settings.onChange(function (values, key) {
      if (key === "readAloud" && !values.readAloud) synth().cancel();
      // hear the narrator's new voice as soon as it is picked
      if (key === "voiceName" || key === "voicePitch" || key === "voiceSpeed") {
        synth().cancel();
        say("Hello! I read the story.");
      }
    });
  }

  // ---------- word reading (D45) ----------

  // the character offset in a text node under a point, where the browser can tell
  function offsetAtPoint(x, y) {
    var doc = document;
    if (doc.caretPositionFromPoint) {
      var pos = doc.caretPositionFromPoint(x, y);
      return pos ? { node: pos.offsetNode, offset: pos.offset } : null;
    }
    if (doc.caretRangeFromPoint) {
      var range = doc.caretRangeFromPoint(x, y);
      return range ? { node: range.startContainer, offset: range.startOffset } : null;
    }
    return null;
  }

  // A click on a word in a finished line reads that word.
  function startWordClicks() {
    var list = document.getElementById("storyList");
    if (!list) return;
    list.addEventListener("click", function (ev) {
      var span = ev.target && ev.target.closest ? ev.target.closest("span.text") : null;
      if (!span || SM.ui.quiet) return;
      var hit = offsetAtPoint(ev.clientX, ev.clientY);
      var word = null;
      if (hit && hit.node && hit.node.nodeType === 3 && span.contains(hit.node)) {
        var found = wordAt(hit.node.nodeValue, hit.offset);
        if (found) word = found.word;
      }
      synth().cancel();
      // with no word under the finger (or no way to tell), read the line
      say(word || span.textContent);
    });
  }

  // A press of one second on a word in the sentence being typed reads it;
  // a plain click still places the caret.
  var HOLD_MS = 1000;
  var MOVE_PX = 8;
  function startLongPress() {
    var input = app.input;
    if (!input || !globalThis.PointerEvent) return;
    var hold = null, startX = 0, startY = 0, fired = 0;
    var canvas = document.createElement("canvas");
    var ctx = canvas.getContext && canvas.getContext("2d");

    function indexUnder(clientX) {
      var style = getComputedStyle(input);
      var rect = input.getBoundingClientRect();
      var x = clientX - rect.left - parseFloat(style.paddingLeft || "0") - parseFloat(style.borderLeftWidth || "0") + input.scrollLeft;
      if (!ctx) return null;
      ctx.font = style.font || (style.fontSize + " " + style.fontFamily);
      return indexAtX(input.value, x, function (s) { return ctx.measureText(s).width; });
    }
    function cancel() { if (hold) { clearTimeout(hold); hold = null; } }

    input.addEventListener("pointerdown", function (ev) {
      cancel();
      if (SM.ui.quiet || !input.value) return;
      startX = ev.clientX; startY = ev.clientY;
      hold = setTimeout(function () {
        hold = null;
        var index = indexUnder(startX);
        var found = index === null ? null : wordAt(input.value, index);
        if (!found) return;
        fired = Date.now();
        synth().cancel();
        say(found.word);
      }, HOLD_MS);
    });
    input.addEventListener("pointermove", function (ev) {
      if (hold && (Math.abs(ev.clientX - startX) > MOVE_PX || Math.abs(ev.clientY - startY) > MOVE_PX)) cancel();
    });
    input.addEventListener("pointerup", cancel);
    input.addEventListener("pointercancel", cancel);
    input.addEventListener("pointerleave", cancel);
    // a long press on a touch screen also asks for the context menu; not after a read
    input.addEventListener("contextmenu", function (ev) {
      if (Date.now() - fired < 1500) ev.preventDefault();
    });
  }

  // ---------- voice input ----------

  function startVoiceInput() {
    var Recognition = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
    var go = document.getElementById("go");
    if (!Recognition || !go) return;
    var listener = null;
    var btn = SM.ui.button("\uD83C\uDFA4", null, function () {
      if (listener) { listener.stop(); return; }
      var heard = "";
      try {
        listener = new Recognition();
        listener.lang = "en-US";
        listener.interimResults = false;
        listener.maxAlternatives = 1;
        listener.continuous = false;
        listener.onresult = function (ev) { heard = ev.results[0][0].transcript; };
        listener.onerror = function () { SM.ui.announce("I could not hear that. Try again."); };
        listener.onend = function () {
          listener = null;
          btn.classList.remove("listening");
          btn.setAttribute("aria-pressed", "false");
          if (!heard) return;
          // one sentence, with a capital letter
          var text = heard.charAt(0).toUpperCase() + heard.slice(1);
          app.input.value = text;
          app.commit(text);
          app.input.focus();
        };
        listener.start();
        btn.classList.add("listening");
        btn.setAttribute("aria-pressed", "true");
        SM.ui.announce("Listening. Say one sentence.");
      } catch (err) {
        listener = null;
        SM.ui.announce("The microphone did not start.");
      }
    }, "Speak a sentence");
    btn.id = "micButton";
    btn.setAttribute("aria-pressed", "false");
    btn.hidden = !SM.settings.voiceInput;
    go.parentNode.insertBefore(btn, go.nextSibling);
    SM.ui.settings.onChange(function (values) {
      btn.hidden = !values.voiceInput;
      if (!values.voiceInput && listener) listener.abort();
    });
  }

  function start(theApp) {
    app = theApp;
    startReadAloud();
    if (synth() && globalThis.SpeechSynthesisUtterance) {
      startWordClicks();
      startLongPress();
    }
    startVoiceInput();
  }

  SM.ui.speech = {
    start: start,
    say: say,
    wordAt: wordAt,
    indexAtX: indexAtX,
    splitSpoken: splitSpoken,
    spoken: spoken,
    clean: clean,
    kindOf: kindOf,
    voices: function () { return refreshVoices(); }
  };
})();
