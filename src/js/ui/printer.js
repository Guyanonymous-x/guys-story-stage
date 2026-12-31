// Printing the story: one letter sheet with the stage picture as it is at
// that moment, the story under it in big letters, and a line for the
// child's name. The sheet is built as hidden HTML, the browser's print
// dialog opens, and the page goes back to normal afterwards.
(function () {
  var SM = globalThis.SM = globalThis.SM || {};
  SM.ui = SM.ui || {};

  var app = null;

  function escapeHtml(text) {
    return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  // the story's letter size on paper, by how many lines there are
  function fontPt(count) {
    if (count <= 6) return 22;
    if (count <= 12) return 18;
    if (count <= 20) return 14;
    return 11;
  }

  // the sheet as HTML: pictureUrl is a data URL of the stage (or "" for no
  // picture), lines are the story's sentences, title is the heading
  function printHtml(pictureUrl, lines, title) {
    lines = lines || [];
    var html = "<div class=\"printStoryPage\">";
    html += "<div class=\"printStoryTitle\"><h1>" + escapeHtml(title || "My story") + "</h1>" +
      "<p>by <span class=\"printStoryName\"></span></p></div>";
    if (pictureUrl) html += "<img class=\"printStoryPicture\" src=\"" + escapeHtml(pictureUrl) + "\" alt=\"The stage\">";
    if (lines.length) {
      html += "<ol class=\"printStoryLines\" style=\"font-size:" + fontPt(lines.length) + "pt\">";
      lines.forEach(function (line) { html += "<li>" + escapeHtml(line) + "</li>"; });
      html += "</ol>";
    } else {
      html += "<p class=\"printStoryEmpty\">No story yet. Write one and print it!</p>";
    }
    html += "<p class=\"printStoryFoot\">Guy's Story Stage</p></div>";
    return html;
  }

  // the picture of the stage right now
  function picture() {
    if (!app || !app.canvas || typeof app.canvas.toDataURL !== "function") return "";
    try { return app.canvas.toDataURL("image/png"); } catch (err) { return ""; }
  }

  function printStory() {
    var holder = document.getElementById("printStory");
    if (!holder) {
      holder = document.createElement("div");
      holder.id = "printStory";
      holder.setAttribute("aria-hidden", "true");
      document.body.appendChild(holder);
    }
    var lines = app && app.lines ? app.lines() : [];
    holder.innerHTML = printHtml(picture(), lines, "My story");
    document.body.classList.add("printingStory");
    var done = false;
    function finish() {
      if (done) return;
      done = true;
      document.body.classList.remove("printingStory");
      globalThis.removeEventListener("afterprint", finish);
    }
    globalThis.addEventListener("afterprint", finish);
    globalThis.setTimeout(function () { if (typeof globalThis.print === "function") globalThis.print(); }, 50);
    // browsers without afterprint: back to normal after a while
    globalThis.setTimeout(finish, 60000);
    if (SM.ui.announce) SM.ui.announce("Printing your story.");
  }

  function start(theApp) {
    app = theApp;
    var tools = document.querySelector("header .tools");
    if (!tools) return;
    var before = document.getElementById("version");
    var btn = SM.ui.button("Print", null, printStory, "Print your story and the stage picture");
    btn.id = "printStory_button";
    if (before) tools.insertBefore(btn, before); else tools.appendChild(btn);
  }

  SM.ui.printer = { start: start, printHtml: printHtml, fontPt: fontPt, printStory: printStory };
})();
