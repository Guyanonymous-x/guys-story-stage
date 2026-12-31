// Starts the page pieces once app.js has made SM.app, and holds the few
// things they share: the spoken announcements and the header buttons.
(function () {
  var SM = globalThis.SM = globalThis.SM || {};
  SM.ui = SM.ui || {};

  var ORDER = ["settings", "wall", "speech", "sound", "modes", "exporter", "printer"];
  var live = null;
  var started = false;

  // say something to screen readers (mode changes, hints)
  SM.ui.announce = function (text) {
    if (!live) return;
    live.textContent = "";
    setTimeout(function () { live.textContent = text; }, 30);
  };

  // make a button; put it where the caller says
  SM.ui.button = function (label, parent, onClick, title) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = label;
    if (title) { btn.title = title; btn.setAttribute("aria-label", title); }
    if (onClick) btn.addEventListener("click", onClick);
    if (parent) parent.appendChild(btn);
    return btn;
  };

  SM.ui.start = function (app) {
    if (started || typeof document === "undefined" || !app) return;
    started = true;
    SM.ui.errors = [];
    live = document.createElement("div");
    live.className = "visuallyHidden";
    live.setAttribute("role", "status");
    live.setAttribute("aria-live", "polite");
    live.id = "uiAnnounce";
    document.body.appendChild(live);
    ORDER.forEach(function (name) {
      var piece = SM.ui[name];
      if (!piece || !piece.start) return;
      // one piece failing must not stop the others
      try { piece.start(app); } catch (err) { SM.ui.errors.push({ piece: name, error: err }); }
    });
  };
})();
