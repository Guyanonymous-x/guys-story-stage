// The words in play: a checklist of every word the page knows right now
// (the core list by word wall group, then each word pack that is on), a
// Print button that prints the words that are on as the word bank posters (D58),
// tick box per word, and Save and Load to a file the teacher names (D57).
// A word ticked off is not understood by the parser and leaves the wall;
// the choices live in SM.settings.wordsOff and so stay between visits.
(function () {
  var SM = globalThis.SM = globalThis.SM || {};
  SM.ui = SM.ui || {};

  var FILE_KIND = "guys-story-stage-words";
  var dialog = null;
  var listBox = null;
  var countLine = null;
  var warning = null;
  var findBox = null;

  function lexicon() { return SM.lexicon || null; }
  function offList() { return (SM.settings && SM.settings.wordsOff) || []; }
  function isOff(word) { return offList().indexOf(word) >= 0; }

  // the words a pack on the page has added, as a set
  function packWords() {
    var L = lexicon();
    var set = {};
    if (!L || !L.packs) return set;
    L.packs.enabled().forEach(function (name) {
      L.packs.wordsOf(name).forEach(function (word) { set[word] = name; });
    });
    return set;
  }

  // The checklist, organized: [{ title, name, groups: [{ name, words }] }].
  // The core section follows the word wall's groups and adds the few words
  // the wall does not show (body parts and such) at the end; each pack that
  // is on comes after it, its things then its doing words.
  function listing() {
    var L = lexicon();
    if (!L) return [];
    var fromPack = packWords();
    var wallData = (L.data && L.data.wall) || L.wall || {};
    var seen = {};
    var coreGroups = Object.keys(wallData).map(function (groupName) {
      var words = wallData[groupName].filter(function (word) {
        if (seen[word] || fromPack[word] || !L.index[word]) return false;
        seen[word] = true;
        return true;
      });
      return { name: groupName, words: words };
    }).filter(function (group) { return group.words.length > 0; });
    var more = Object.keys(L.index).filter(function (word) { return !seen[word] && !fromPack[word]; }).sort();
    if (more.length) coreGroups.push({ name: "More", words: more });
    var sections = [{ title: "Core words", name: "core", groups: coreGroups }];
    if (L.packs) {
      L.packs.enabled().forEach(function (name) {
        var words = L.packs.wordsOf(name);
        var things = words.filter(function (word) { return L.index[word] && L.index[word].classes.indexOf("noun") >= 0; });
        var doing = words.filter(function (word) { return things.indexOf(word) < 0; });
        var groups = [];
        if (things.length) groups.push({ name: "Things", words: things });
        if (doing.length) groups.push({ name: "Doing", words: doing });
        sections.push({ title: L.packs.titleOf(name), name: name, groups: groups });
      });
    }
    return sections;
  }

  function allWords() {
    var words = [];
    listing().forEach(function (section) {
      section.groups.forEach(function (group) { words = words.concat(group.words); });
    });
    return words;
  }

  // how many of the words in play are on: { on, total }
  function counts() {
    var words = allWords();
    var off = offList();
    var on = words.filter(function (word) { return off.indexOf(word) < 0; }).length;
    return { on: on, total: words.length };
  }

  // ---------- the file ----------

  // yyyy-mm-dd in the teacher's own time zone, not UTC
  function localDate(when) {
    function two(number) { return (number < 10 ? "0" : "") + number; }
    return when.getFullYear() + "-" + two(when.getMonth() + 1) + "-" + two(when.getDate());
  }

  function fileText() {
    var body = {
      kind: FILE_KIND,
      version: 1,
      saved: localDate(new Date()),
      packsOff: (SM.settings && SM.settings.packsOff) || [],
      wordsOff: offList().slice().sort()
    };
    return JSON.stringify(body, null, 2) + "\n";
  }

  function wordList(value, what) {
    if (value === undefined) return [];
    if (!Array.isArray(value)) throw new Error("The file's " + what + " list is not a list.");
    var out = [];
    value.forEach(function (item) {
      if (typeof item !== "string") throw new Error("The file's " + what + " list holds something that is not a word.");
      var word = item.trim().toLowerCase();
      if (word && out.indexOf(word) < 0) out.push(word);
    });
    return out;
  }

  // reads a saved file back: { wordsOff, packsOff }, or throws with a plain message
  function parseFile(text) {
    var body;
    try { body = JSON.parse(text); } catch (err) { throw new Error("That is not a words file from Guy's Story Stage."); }
    if (!body || typeof body !== "object" || body.kind !== FILE_KIND) throw new Error("That is not a words file from Guy's Story Stage.");
    return { wordsOff: wordList(body.wordsOff, "words"), packsOff: wordList(body.packsOff, "packs") };
  }

  function fileName(typed) {
    var name = String(typed || "").trim().replace(/[\\/:*?"<>|]/g, "-");
    if (!name) name = "my-words";
    if (!/\.json$/i.test(name)) name += ".json";
    return name;
  }

  function download(text, name) {
    var blob = new Blob([text], { type: "application/json" });
    var link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () { URL.revokeObjectURL(link.href); }, 30000);
    SM.ui.words.last = { name: name, size: blob.size };
  }

  // ---------- changing the choices ----------

  function setOff(list) {
    if (SM.ui.settings) SM.ui.settings.set("wordsOff", list);
    else if (SM.settings) SM.settings.wordsOff = list;
    if (!SM.ui.settings && lexicon() && lexicon().setOff) lexicon().setOff(list);
  }

  function turn(words, on) {
    var off = offList().slice();
    words.forEach(function (word) {
      var at = off.indexOf(word);
      if (on && at >= 0) off.splice(at, 1);
      if (!on && at < 0) off.push(word);
    });
    setOff(off);
  }

  function applyFile(choice) {
    if (SM.ui.settings && SM.lexicon && SM.lexicon.packs) SM.ui.settings.set("packsOff", choice.packsOff);
    setOff(choice.wordsOff);
  }

  // ---------- the dialog ----------

  function small(label, parent, onClick) {
    var btn = SM.ui.button(label, parent, onClick);
    btn.className = "wordsSmall";
    return btn;
  }

  function groupBox(section, group) {
    var box = document.createElement("div");
    box.className = "wordsGroup";
    var head = document.createElement("div");
    head.className = "wordsGroupHead";
    var title = document.createElement("h4");
    title.textContent = group.name;
    head.appendChild(title);
    var count = document.createElement("span");
    count.className = "wordsGroupCount";
    head.appendChild(count);
    small("All", head, function () { turn(group.words, true); refresh(); });
    small("None", head, function () { turn(group.words, false); refresh(); });
    box.appendChild(head);
    var flow = document.createElement("div");
    flow.className = "wordsFlow";
    group.words.forEach(function (word) {
      var label = document.createElement("label");
      label.className = "wordsItem";
      var tick = document.createElement("input");
      tick.type = "checkbox";
      tick.checked = !isOff(word);
      tick.setAttribute("data-word", word);
      tick.addEventListener("change", function () { turn([word], tick.checked); refresh(); });
      label.appendChild(tick);
      var text = document.createElement("span");
      text.textContent = word;
      label.appendChild(text);
      flow.appendChild(label);
    });
    box.appendChild(flow);
    box.wordsCount = function () {
      var on = group.words.filter(function (word) { return !isOff(word); }).length;
      count.textContent = on + " of " + group.words.length + " on";
    };
    return box;
  }

  function fill() {
    listBox.innerHTML = "";
    listing().forEach(function (section) {
      var block = document.createElement("fieldset");
      block.className = "wordsSection";
      var legend = document.createElement("legend");
      legend.textContent = section.title;
      block.appendChild(legend);
      section.groups.forEach(function (group) { block.appendChild(groupBox(section, group)); });
      listBox.appendChild(block);
    });
    refresh();
  }

  // ticks, counts and the find filter follow the settings
  function refresh() {
    if (!listBox) return;
    var off = offList();
    var want = (findBox && findBox.value || "").trim().toLowerCase();
    Array.prototype.forEach.call(listBox.querySelectorAll("input[data-word]"), function (tick) {
      var word = tick.getAttribute("data-word");
      tick.checked = off.indexOf(word) < 0;
      tick.parentNode.hidden = !!want && word.indexOf(want) < 0;
    });
    Array.prototype.forEach.call(listBox.querySelectorAll(".wordsGroup"), function (box) {
      if (box.wordsCount) box.wordsCount();
      var shown = Array.prototype.some.call(box.querySelectorAll(".wordsItem"), function (item) { return !item.hidden; });
      box.hidden = !shown;
    });
    var total = counts();
    countLine.textContent = total.on + " of " + total.total + " words are on.";
    if (SM.ui.announce && !want) SM.ui.announce(countLine.textContent);
  }

  function build() {
    dialog = SM.ui.dialog("Words in play");
    dialog.root.classList.add("wordsDialog");
    var body = dialog.body;

    var intro = document.createElement("p");
    intro.className = "wordsIntro";
    intro.textContent = "Tick the words the children may use. A word ticked off is not understood and leaves the word wall. " +
      "Turn a whole word pack on or off in Settings.";
    body.appendChild(intro);

    var top = document.createElement("div");
    top.className = "wordsTop";
    countLine = document.createElement("div");
    countLine.className = "wordsCount";
    countLine.setAttribute("aria-live", "polite");
    top.appendChild(countLine);
    small("All on", top, function () { turn(allWords(), true); refresh(); });
    small("All off", top, function () { turn(allWords(), false); refresh(); });
    findBox = document.createElement("input");
    findBox.type = "search";
    findBox.placeholder = "Find a word";
    findBox.setAttribute("aria-label", "Find a word");
    findBox.className = "wordsFind";
    findBox.addEventListener("input", refresh);
    top.appendChild(findBox);
    body.appendChild(top);

    listBox = document.createElement("div");
    listBox.className = "wordsList";
    body.appendChild(listBox);

    // save and load
    var file = document.createElement("fieldset");
    var legend = document.createElement("legend");
    legend.textContent = "Save and load these choices";
    file.appendChild(legend);
    var saveRow = document.createElement("div");
    saveRow.className = "wordsFileRow";
    var nameBox = document.createElement("input");
    nameBox.type = "text";
    nameBox.value = "my-words";
    nameBox.id = "wordsFileName";
    nameBox.setAttribute("aria-label", "File name");
    saveRow.appendChild(nameBox);
    var suffix = document.createElement("span");
    suffix.textContent = ".json";
    saveRow.appendChild(suffix);
    SM.ui.button("Save to file", saveRow, function () {
      download(fileText(), fileName(nameBox.value));
      warning.textContent = "Saved " + fileName(nameBox.value) + " to your downloads.";
    }, "Save which words are on to a file you can load again");
    var picker = document.createElement("input");
    picker.type = "file";
    picker.accept = ".json,application/json";
    picker.hidden = true;
    picker.addEventListener("change", function () {
      var chosen = picker.files && picker.files[0];
      if (!chosen) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          applyFile(parseFile(String(reader.result)));
          fill();
          warning.textContent = "Loaded " + chosen.name + ".";
        } catch (err) { warning.textContent = err.message; }
        picker.value = "";
      };
      reader.onerror = function () { warning.textContent = "That file could not be read."; };
      reader.readAsText(chosen);
    });
    saveRow.appendChild(picker);
    SM.ui.button("Load from file", saveRow, function () { picker.click(); }, "Load saved word choices from a file");
    file.appendChild(saveRow);
    warning = document.createElement("div");
    warning.className = "uiWarning";
    warning.setAttribute("aria-live", "polite");
    file.appendChild(warning);
    body.appendChild(file);

    var done = document.createElement("div");
    done.className = "uiActions";
    // the words that are on, as the word bank posters of wall.js (D58)
    if (SM.ui.wall && SM.ui.wall.askPrint) {
      SM.ui.button("Print these words", done, function () { SM.ui.wall.askPrint(); },
        "Print the words that are on as posters: two letter sheets or one tabloid sheet");
    }
    SM.ui.button("Done", done, function () { dialog.close(); });
    body.appendChild(done);
    return dialog;
  }

  function open() {
    if (!dialog) build();
    fill();
    if (findBox) findBox.value = "";
    dialog.open();
  }

  SM.ui.words = {
    open: open, listing: listing, counts: counts, allWords: allWords,
    fileText: fileText, parseFile: parseFile, fileName: fileName, applyFile: applyFile, turn: turn,
    last: null
  };
})();
