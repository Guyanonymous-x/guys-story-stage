// Read-aloud with the browser's voices, and speaking a sentence in where
// the browser can listen.
(function () {
  var SM = globalThis.SM = globalThis.SM || {};
  SM.ui = SM.ui || {};

  var app = null;
  var pending = [];
  var timer = null;

  function voice() { return globalThis.speechSynthesis; }

  function say(text, pitch) {
    if (!voice() || !globalThis.SpeechSynthesisUtterance) return null;
    var utter = new globalThis.SpeechSynthesisUtterance(text);
    utter.rate = 0.9;
    utter.pitch = pitch || 1;
    utter.lang = "en-US";
    voice().speak(utter);
    return utter;
  }

  // Lines and bubbles that arrive in one go are gathered; a burst (a story
  // being rebuilt after an edit) is not read out.
  function later(text, pitch) {
    if (!SM.settings.readAloud || SM.ui.quiet) return;
    pending.push({ text: text, pitch: pitch });
    if (timer) return;
    timer = setTimeout(function () {
      var batch = pending;
      pending = [];
      timer = null;
      if (batch.length > 6) return;
      batch.forEach(function (item) { say(item.text, item.pitch); });
    }, 0);
  }

  function startReadAloud() {
    if (!voice() || !globalThis.SpeechSynthesisUtterance) return;
    app.onLine(function (line) { later(line.text, 1); });
    app.onBubble(function (bubble) { later(bubble.text.toLowerCase(), 1.5); });
    var tools = document.querySelector("header .tools");
    var btn = SM.ui.button("Speak", null, function () {
      if (voice().speaking) { voice().cancel(); return; }
      var lines = app.lines();
      if (!lines.length) { say("There is no story yet."); return; }
      lines.forEach(function (text) { say(text, 1); });
    }, "Read the whole story aloud. Press again to stop.");
    btn.id = "speakButton";
    if (tools) tools.insertBefore(btn, document.getElementById("newStory"));
    var fresh = document.getElementById("newStory");
    if (fresh) fresh.addEventListener("click", function () { voice().cancel(); });
    SM.ui.settings.onChange(function (values, key) {
      if (key === "readAloud" && !values.readAloud) voice().cancel();
    });
  }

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
    startVoiceInput();
  }

  SM.ui.speech = { start: start };
})();
