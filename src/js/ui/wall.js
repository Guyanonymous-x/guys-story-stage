// The word wall: groups from the lexicon, a grade band, a search box,
// and a drawer on narrow screens.
(function () {
  var SM = globalThis.SM = globalThis.SM || {};
  SM.ui = SM.ui || {};

  var app = null;
  var wall = null;
  var list = null;
  var search = null;
  var toggle = null;
  var closed = {};
  // words build up: grades 3 to 5 keep the earlier ones, with theirs first
  var EARLY = { K: 1, "1": 1, "2": 1, "K-2": 1 };

  // the grade a word first appears, or null when the data does not say
  function gradeOf(word) {
    var L = SM.lexicon;
    var grades = L.data && L.data.grades;
    if (grades) {
      if (typeof grades[word] === "string" || typeof grades[word] === "number") return String(grades[word]);
      var found = Object.keys(grades).filter(function (key) {
        return Array.isArray(grades[key]) && grades[key].indexOf(word) >= 0;
      })[0];
      if (found) return found;
    }
    var entry = L.nouns[word] || L.verbs[word];
    return entry && entry.grade ? String(entry.grade) : null;
  }

  function inBand(word, band) {
    if (band !== "K-2") return true;
    var grade = gradeOf(word);
    return grade === null || !!EARLY[grade];
  }

  // the groups to show for a band and a search: [{ name, words }]
  function groups(band, query) {
    var L = SM.lexicon;
    var wallData = (L.data && L.data.wall) || L.wall;
    var want = (query || "").trim().toLowerCase();
    return Object.keys(wallData).map(function (name) {
      var seen = {};
      var words = wallData[name].filter(function (word) {
        if (seen[word]) return false;
        seen[word] = true;
        return inBand(word, band) && (!want || word.toLowerCase().indexOf(want) >= 0);
      });
      if (band === "3-5") {
        var later = function (word) { var grade = gradeOf(word); return grade !== null && !EARLY[grade]; };
        words = words.filter(later).concat(words.filter(function (word) { return !later(word); }));
      }
      return { name: name, words: words };
    }).filter(function (group) { return group.words.length > 0; });
  }

  function drawerMode() {
    return !!(globalThis.matchMedia && globalThis.matchMedia("(max-width: 899px)").matches);
  }

  function addWord(word, keepFocus) {
    var input = app.input;
    var value = input.value;
    if (value && !/\s$/.test(value)) value += " ";
    input.value = value + word + " ";
    // a keyboard user stays on the wall; a tap goes back to the sentence
    if (!keepFocus && !drawerMode()) input.focus();
    input.dispatchEvent(new Event("input", { bubbles: true }));
    if (drawerMode()) SM.ui.announce("Added " + word);
  }

  function render() {
    var query = search.value;
    list.innerHTML = "";
    var found = groups(SM.settings ? SM.settings.band : "all", query);
    found.forEach(function (group) {
      var box = document.createElement("div");
      box.className = "wallGroup";
      var head = document.createElement("h3");
      var folder = document.createElement("button");
      folder.type = "button";
      folder.className = "wallHead";
      folder.textContent = group.name;
      var words = document.createElement("div");
      var shut = !query && !!closed[group.name];
      words.hidden = shut;
      folder.setAttribute("aria-expanded", shut ? "false" : "true");
      folder.addEventListener("click", function () {
        closed[group.name] = !words.hidden;
        words.hidden = closed[group.name];
        folder.setAttribute("aria-expanded", words.hidden ? "false" : "true");
      });
      head.appendChild(folder);
      box.appendChild(head);
      group.words.forEach(function (word) {
        var btn = SM.ui.button(word, words);
        btn.className = "wallWord";
        btn.addEventListener("click", function (ev) { addWord(word, ev.detail === 0); });
      });
      box.appendChild(words);
      list.appendChild(box);
    });
    if (!found.length) {
      var none = document.createElement("p");
      none.textContent = "No words found.";
      list.appendChild(none);
    }
  }

  function setOpen(open) {
    document.body.classList.toggle("wallOpen", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) search.focus();
  }

  function start(theApp) {
    app = theApp;
    wall = document.getElementById("wall");
    if (!wall) return;
    wall.innerHTML = "";

    var top = document.createElement("div");
    top.className = "wallTop";
    search = document.createElement("input");
    search.type = "search";
    search.id = "wallSearch";
    search.placeholder = "Find a word";
    search.setAttribute("aria-label", "Find a word");
    search.autocomplete = "off";
    search.addEventListener("input", render);
    top.appendChild(search);
    var shut = SM.ui.button("Close", top, function () { setOpen(false); toggle.focus(); }, "Close the words");
    shut.className = "wallClose";
    wall.appendChild(top);
    list = document.createElement("div");
    wall.appendChild(list);

    var tools = document.querySelector("header .tools");
    toggle = SM.ui.button("Words", null, function () { setOpen(!document.body.classList.contains("wallOpen")); });
    toggle.className = "wallToggle";
    toggle.id = "wordsButton";
    toggle.setAttribute("aria-controls", "wall");
    toggle.setAttribute("aria-expanded", "false");
    if (tools) tools.insertBefore(toggle, tools.firstChild);
    else document.body.appendChild(toggle);

    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && document.body.classList.contains("wallOpen")) {
        ev.preventDefault();
        setOpen(false);
        toggle.focus();
      }
    });
    if (SM.ui.settings) SM.ui.settings.onChange(function (values, key) { if (key === "band") render(); });
    render();
  }

  SM.ui.wall = { start: start, groups: groups, gradeOf: gradeOf };
})();
