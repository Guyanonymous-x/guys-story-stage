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
        if (L.isOff && L.isOff(word)) return false;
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

  // ---------- printing the word bank ----------
  // Landscape posters in the style of Guy's Atelier: tinted panels, one
  // per group, with the words in columns. Two letter sheets (Things on the
  // first, the other groups on the second) or one tabloid sheet with both
  // halves side by side (Dave, 2026-12-30).
  var PAPER = {
    letter: { size: "11in 8.5in", wide: 11, tall: 8.5, name: "two letter sheets" },
    tabloid: { size: "17in 11in", wide: 17, tall: 11, name: "one tabloid sheet" }
  };
  var MARGIN_IN = 0.35;
  var BAND_NAMES = { all: "All words", "K-2": "Kindergarten to grade 2", "3-5": "Grades 3 to 5" };
  // paper tint and heading ink for each group
  var TINTS = { Things: ["#dceefb", "#1c4f7a"], Doing: ["#ffe7c8", "#8a4a00"], Looks: ["#e4f4cf", "#2f6b14"],
                Feelings: ["#fde0e8", "#9b2a4e"], How: ["#efe2fb", "#5a2d8a"], Where: ["#fff4c2", "#7a5d00"], Small: ["#e9e9e9", "#444444"] };

  function escapeHtml(text) {
    return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  // The long lists are sorted into areas on the print-out: animals together,
  // people together, moving words apart from talking words, and so on
  // (Dave, 2026-12-30).
  var PLANTS = { tree: 1, bush: 1, flower: 1, garden: 1, grass: 1, log: 1, seed: 1 };
  var TALKING = { say: 1, shout: 1, whisper: 1, sing: 1, talk: 1, call: 1, roar: 1, bark: 1, meow: 1, moo: 1, read: 1 };
  var CHANGING = { grow: 1, shrink: 1, appear: 1, disappear: 1, "turn into": 1, change: 1, melt: 1, freeze: 1, glow: 1, explode: 1, zot: 1 };
  var AREA_ORDER = {
    Things: ["People", "Animals", "Monsters and magic", "Food and drink", "Toys and things", "Clothes", "Vehicles", "Places and buildings", "Plants", "Sky and weather"],
    Doing: ["Doing things", "Moving", "With others", "Talking and sounds", "Faces", "Changing", "Weather"],
    Looks: ["Sizes", "Colours", "Light and dark", "Patterns", "States"],
    Small: ["Little words", "Numbers and amounts"]
  };
  function areaOf(groupName, word) {
    var L = SM.lexicon, data = L.data || {};
    if (groupName === "Things") {
      // a group word (animals, children, toys) sits with the things it stands for (D72)
      if (data.groups && data.groups[word]) return data.groups[word].area;
      var d = L.nouns[word] || {};
      if (d.monster) return "Monsters and magic";
      if (d.person) return "People";
      if (d.animal) return "Animals";
      if (d.edible || d.drinkable) return "Food and drink";
      if (d.wearable) return "Clothes";
      if (d.family === "vehicle") return "Vehicles";
      if (d.family === "sky" || d.weather) return "Sky and weather";
      if (PLANTS[word]) return "Plants";
      if (d.family === "scenery") return "Places and buildings";
      return "Toys and things";
    }
    if (groupName === "Doing") {
      var v = L.verbs[word] || {};
      if (v.kind === "move") return "Moving";
      if (v.kind === "scene") return "Weather";
      if (TALKING[word] || v.sound) return "Talking and sounds";
      if (CHANGING[word]) return "Changing";
      if (v.face && !v.social) return "Faces";
      if (v.social || v.recipient) return "With others";
      return "Doing things";
    }
    if (groupName === "Looks") {
      if (data.sizes && data.sizes[word] !== undefined) return "Sizes";
      if (data.shades && data.shades[word]) return "Light and dark";
      if (data.patterns && data.patterns[word] !== undefined) return "Patterns";
      if (data.states && data.states[word] !== undefined) return "States";
      if ((data.colourWords || []).indexOf(word) >= 0) return "Colours";
      return "Sizes";
    }
    if (groupName === "Small") {
      if ((data.numbers && data.numbers[word] !== undefined) || (data.amounts && data.amounts[word] !== undefined)) return "Numbers and amounts";
      return "Little words";
    }
    return null;
  }
  // [{ name, words }] in the area order; a group with no areas is one block without a name
  function areasOf(group) {
    var order = AREA_ORDER[group.name];
    if (!order) return [{ name: null, words: group.words }];
    var byArea = {};
    group.words.forEach(function (word) {
      var area = areaOf(group.name, word) || order[0];
      (byArea[area] = byArea[area] || []).push(word);
    });
    return order.filter(function (name) { return byArea[name]; }).map(function (name) { return { name: name, words: byArea[name] }; });
  }

  function panel(group, columns, extra) {
    var tint = TINTS[group.name] || ["#eeeeee", "#333333"];
    var html = "<section class=\"printPanel" + (extra ? " " + extra : "") + "\" data-columns=\"" + columns + "\" style=\"background:" + tint[0] + ";color:#111111\">" +
      "<h2 style=\"color:" + tint[1] + ";border-color:" + tint[1] + "\">" + escapeHtml(group.name) +
      "<span>" + group.words.length + " words</span></h2><ul style=\"column-count:" + columns + "\">";
    var areas = areasOf(group);
    areas.forEach(function (area) {
      if (area.name && areas.length > 1) html += "<li class=\"area\" style=\"color:" + tint[1] + ";border-color:" + tint[1] + "\">" + escapeHtml(area.name) + "</li>";
      area.words.forEach(function (word) { html += "<li>" + escapeHtml(word) + "</li>"; });
    });
    return html + "</ul></section>";
  }

  // What Words in play has changed (D58): the word packs that are on, and
  // how many wall words are ticked off. Empty when nothing is changed.
  function inPlayNote() {
    var L = SM.lexicon;
    var parts = [];
    if (L.packs && L.packs.enabled) {
      var titles = L.packs.enabled().map(function (name) { return L.packs.titleOf(name); });
      if (titles.length) parts.push("Word packs on: " + titles.join(", ") + ".");
    }
    var offCount = 0;
    if (L.isOff) {
      var wallData = (L.data && L.data.wall) || L.wall, seen = {};
      Object.keys(wallData).forEach(function (groupName) {
        wallData[groupName].forEach(function (word) {
          if (!seen[word] && L.isOff(word)) { seen[word] = true; offCount++; }
        });
      });
    }
    if (offCount) parts.push(offCount + (offCount === 1 ? " word is" : " words are") + " turned off in Words in play.");
    return parts.join(" ");
  }

  function titleBar(band, total, note) {
    var text = ((note || "") + " " + inPlayNote()).trim();
    return "<div class=\"printTitle\"><h1>Guy's Story Stage</h1><p>The word bank: " + escapeHtml(BAND_NAMES[band] || band) + ", " + total +
      " words. Type a sentence with them and watch it happen. " + escapeHtml(text) + "</p></div>";
  }

  // the six smaller groups as a block of tall panels, Feelings under How
  function restBlock(byName) {
    function get(name) { return byName[name] || { name: name, words: [] }; }
    return "<div class=\"printRest\">" + panel(get("Doing"), 4, "tall") + panel(get("Looks"), 2, "tall") +
      "<div class=\"printStack\">" + panel(get("How"), 2, "half") + panel(get("Feelings"), 1, "half short") + "</div>" +
      panel(get("Where"), 1, "tall") + panel(get("Small"), 2, "tall") + "</div>";
  }

  function page(paper, inner) {
    var sheet = PAPER[paper] || PAPER.letter;
    return "<div class=\"printPage\" style=\"width:" + sheet.wide + "in;height:" + sheet.tall + "in;padding:" + MARGIN_IN + "in\">" + inner + "</div>";
  }

  // the sheets as HTML
  function printHtml(band, paper) {
    var found = groups(band, "");
    var byName = {};
    found.forEach(function (group) { byName[group.name] = group; });
    var things = byName.Things || { name: "Things", words: [] };
    var total = found.reduce(function (sum, group) { return sum + group.words.length; }, 0);
    if (paper === "tabloid") {
      return page("tabloid", titleBar(band, total, "") +
        "<div class=\"printBody tabloid\">" + panel(things, 5, "things") + restBlock(byName) + "</div>");
    }
    return page("letter", titleBar(band, total, "Sheet 1 of 2: things.") + "<div class=\"printBody\">" + panel(things, 7, "things") + "</div>") +
      page("letter", titleBar(band, total, "Sheet 2 of 2: doing words, looks, feelings, how, where and the small words.") +
        "<div class=\"printBody\">" + restBlock(byName) + "</div>");
  }

  // Shrink each panel's words until they fit their box. Runs on screen,
  // in a hidden copy at the paper's real size, before the print dialog.
  function fitPanels(holder) {
    var panels = holder.querySelectorAll(".printPanel");
    Array.prototype.forEach.call(panels, function (box) {
      var list = box.querySelector("ul");
      var size = 11;
      list.style.fontSize = size + "pt";
      var guard = 0;
      while (guard++ < 14 && size > 5.5 && (list.scrollHeight > list.clientHeight + 1 || list.scrollWidth > list.clientWidth + 1)) {
        size -= 0.5;
        list.style.fontSize = size + "pt";
      }
    });
  }

  function pageStyle(paper) {
    var sheet = PAPER[paper] || PAPER.letter;
    return "@page { size: " + sheet.size + "; margin: 0; }";
  }

  function printWall(paper) {
    var band = SM.settings ? SM.settings.band : "all";
    var holder = document.getElementById("printWall");
    if (!holder) {
      holder = document.createElement("div");
      holder.id = "printWall";
      holder.setAttribute("aria-hidden", "true");
      document.body.appendChild(holder);
    }
    holder.innerHTML = printHtml(band, paper);
    holder.classList.add("measuring");
    fitPanels(holder);
    holder.classList.remove("measuring");
    var style = document.getElementById("printWallPage");
    if (!style) {
      style = document.createElement("style");
      style.id = "printWallPage";
      document.head.appendChild(style);
    }
    style.textContent = pageStyle(paper);
    document.body.classList.add("printingWall");
    var done = false;
    function finish() {
      if (done) return;
      done = true;
      document.body.classList.remove("printingWall");
      globalThis.removeEventListener("afterprint", finish);
    }
    globalThis.addEventListener("afterprint", finish);
    globalThis.setTimeout(function () { if (typeof globalThis.print === "function") globalThis.print(); }, 50);
    // browsers without afterprint: back to normal after a while
    globalThis.setTimeout(finish, 60000);
  }

  var printDialog = null;
  function askPrint() {
    if (!printDialog) {
      printDialog = SM.ui.dialog("Print the word bank");
      var body = printDialog.body;
      var note = document.createElement("p");
      note.id = "printWallNote";
      body.appendChild(note);
      var actions = document.createElement("div");
      actions.className = "uiActions";
      SM.ui.button("Two letter sheets (8.5 x 11)", actions, function () { printDialog.close(); printWall("letter"); });
      SM.ui.button("One tabloid sheet (11 x 17)", actions, function () { printDialog.close(); printWall("tabloid"); });
      SM.ui.button("Cancel", actions, function () { printDialog.close(); });
      body.appendChild(actions);
    }
    var band = SM.settings ? SM.settings.band : "all";
    var total = groups(band, "").reduce(function (sum, group) { return sum + group.words.length; }, 0);
    document.getElementById("printWallNote").textContent = "Prints the " + total + " words of the wall (" + (BAND_NAMES[band] || band) +
      ") in columns, in black and white. Change the grade band in Settings to print fewer words." +
      (inPlayNote() ? " " + inPlayNote() : "");
    printDialog.open();
  }

  // On a wide screen the wall can fold away so the stage and the story
  // take the whole width (Dave, 2026-12-30). The choice is remembered.
  function setHidden(hidden) {
    document.body.classList.toggle("wallHidden", hidden);
    if (SM.ui.settings && SM.settings && SM.settings.wallHidden !== hidden) SM.ui.settings.set("wallHidden", hidden);
    if (toggle) toggle.setAttribute("aria-expanded", hidden ? "false" : "true");
    if (app && app.renderer && app.renderer.resize) app.renderer.resize();
    globalThis.dispatchEvent(new Event("resize"));
  }

  function setOpen(open) {
    if (!drawerMode()) { setHidden(!open); if (open) search.focus(); return; }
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
    var printBtn = SM.ui.button("Print", top, askPrint, "Print the word bank on two letter sheets or one tabloid sheet");
    printBtn.className = "wallPrint";
    var shut = SM.ui.button("Close", top, function () { setOpen(false); toggle.focus(); }, "Close the words");
    shut.className = "wallClose";
    var hide = SM.ui.button("Hide", top, function () { setHidden(true); toggle.focus(); }, "Hide the words so the stage and the story fill the window");
    hide.className = "wallHide";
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
    if (SM.ui.settings) SM.ui.settings.onChange(function (values, key) { if (key === "band" || key === "packsOff" || key === "wordsOff") render(); });
    if (SM.settings && SM.settings.wallHidden) setHidden(true);
    render();
  }

  SM.ui.wall = { start: start, groups: groups, gradeOf: gradeOf, printHtml: printHtml, pageStyle: pageStyle, printWall: printWall, askPrint: askPrint, inPlayNote: inPlayNote, PAPER: PAPER, setHidden: setHidden, fitPanels: fitPanels, areasOf: areasOf };
})();
