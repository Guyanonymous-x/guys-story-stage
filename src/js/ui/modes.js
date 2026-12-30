// Write your own, take turns with the computer, watch a story, and name
// your characters. The computer's sentences come from the lexicon.
(function () {
  var SM = globalThis.SM = globalThis.SM || {};
  SM.ui = SM.ui || {};

  // ---------- the sentence maker ----------

  // Verbs the computer leaves alone: they hurt, remove or change things,
  // or need words this simple grammar does not make.
  var LEFT_ALONE = { bite: 1, lick: 1, cut: 1, "break": 1, zot: 1, explode: 1, kick: 1, fight: 1, push: 1,
                     tease: 1, scare: 1, melt: 1, freeze: 1, disappear: 1, appear: 1, "turn into": 1, change: 1,
                     "put down": 1, drop: 1, give: 1, "throw": 1, "catch": 1, show: 1, feed: 1, say: 1, shout: 1,
                     whisper: 1, call: 1, share: 1, build: 1, fix: 1, paint: 1, wash: 1, leave: 1, exit: 1,
                     stop: 1, wait: 1, stay: 1, wake: 1 };
  // never aimed at a creature, whatever the list above says
  var HURTS = { eat: 1, drink: 1, bite: 1, lick: 1, cut: 1, "break": 1, zot: 1, explode: 1, kick: 1,
                push: 1, cook: 1 };
  // the small word some verbs need before their object
  var PREPOSITION = { wave: "at", point: "at", look: "at", smile: "at", laugh: "at", talk: "to", sing: "to",
                      bow: "to", play: "with", dance: "with", sit: "on", jump: "over", sleep: "next to" };
  // verbs done to someone rather than something
  var SOCIAL = { hug: 1, wave: 1, point: 1, tickle: 1, help: 1, chase: 1, follow: 1, talk: 1, sing: 1,
                 look: 1, smile: 1, laugh: 1, play: 1, visit: 1, meet: 1, greet: 1, thank: 1, copy: 1,
                 tag: 1, "high five": 1, "fist bump": 1, "shake hands": 1, bow: 1 };

  function lex() { return SM.lexicon; }
  function creature(def) { return !!(def && (def.person || def.animal || def.monster)); }
  function actorDef(kind) { return lex().nouns[kind] || {}; }

  function pickFrom(list, random) { return list.length ? list[Math.floor(random() * list.length)] : null; }

  function nounList(test) {
    var nouns = lex().nouns;
    return Object.keys(nouns).filter(function (kind) {
      var def = nouns[kind];
      return def.family !== "sky" && test(def, kind);
    });
  }

  function article(words) { return (/^[aeiou]/i.test(words) ? "an " : "a ") + words; }

  // maybe a size or a colour in front of a new thing
  function describe(kind, random) {
    var L = lex();
    var words = [];
    var r = random();
    if (r < 0.2) {
      var sizes = Object.keys(L.sizes).filter(function (w) { return !L.nouns[w] && w !== "short" && w !== "tall"; });
      words.push(pickFrom(sizes, random));
    } else if (r < 0.4) {
      var colours = L.colourWords.filter(function (w) { return !L.nouns[w] && w !== "gray" && w !== "blond"; });
      words.push(pickFrom(colours, random));
    }
    words.push(kind);
    return words.join(" ");
  }

  function thirdPerson(verb) {
    var parts = verb.split(" ");
    // "high fives" and "fist bumps", but "picks up"
    var at = /^(five|bump)$/.test(parts[parts.length - 1]) ? parts.length - 1 : 0;
    var word = parts[at];
    var def = lex().verbs[verb] || {};
    if (def.forms && def.forms.s) return def.forms.s;
    if (/(s|x|ch|sh|o)$/.test(word)) word += "es";
    else if (/[^aeiou]y$/.test(word)) word = word.slice(0, -1) + "ies";
    else word += "s";
    parts[at] = word;
    return parts.join(" ");
  }

  function verbList() {
    var verbs = lex().verbs;
    return Object.keys(verbs).filter(function (v) {
      var def = verbs[v];
      return (def.kind === "move" || def.kind === "act") && !LEFT_ALONE[v] && v !== "go" && v !== "come";
    });
  }

  function mannerWords() {
    var adverbs = lex().adverbs;
    return Object.keys(adverbs).filter(function (w) {
      return /ly$/.test(w) && (adverbs[w].speed || adverbs[w].face);
    });
  }

  // things already on the stage, without the sky
  function stageThings(ctx) {
    return (ctx.entities || []).filter(function (e) {
      var def = lex().nouns[e.kind];
      return def && def.family !== "sky";
    });
  }

  // something to aim the verb at: on the stage, or new
  function chooseObject(verb, ctx, subjectKind, random, social) {
    var def = lex().verbs[verb];
    function fits(kind) {
      var thing = actorDef(kind);
      if (kind === subjectKind) return false;
      if (HURTS[verb] && creature(thing)) return false;
      if (verb === "eat") return !!thing.edible;
      if (verb === "drink") return !!thing.drinkable;
      if (social) return creature(thing);
      if (verb === "ride") return !!thing.rideable;
      if (verb === "drive") return thing.family === "vehicle";
      if (verb === "climb") return !!thing.climbable || kind === "tree";
      if (verb === "sit") return !!thing.sittable || kind === "box" || kind === "rock";
      if (verb === "enter") return !!thing.container && thing.family === "scenery";
      if (verb === "open" || verb === "close") return !!thing.container || (thing.states || []).indexOf("open") >= 0;
      if (def.effect === "pickup" || verb === "hold" || verb === "carry" || verb === "lift" || verb === "pull") {
        return thing.family === "prop";
      }
      return thing.family === "prop" || thing.family === "scenery" || thing.family === "vehicle";
    }
    var here = stageThings(ctx).filter(function (e) { return fits(e.kind); });
    if (here.length && random() < 0.5) return "the " + pickFrom(here, random).kind;
    var fresh = pickFrom(nounList(function (thing, kind) { return fits(kind); }), random);
    if (!fresh) return here.length ? "the " + pickFrom(here, random).kind : null;
    var onStage = stageThings(ctx).some(function (e) { return e.kind === fresh; });
    return onStage ? "the " + fresh : article(fresh);
  }

  // who does it: { words, id, kind }
  function chooseSubject(ctx, random) {
    var here = stageThings(ctx).filter(function (e) { return creature(actorDef(e.kind)); });
    // a crowded stage gets no new actors
    var crowded = stageThings(ctx).length >= 7;
    if (here.length && (crowded || random() < 0.5)) {
      var e = pickFrom(here, random);
      return { words: "the " + e.kind, kind: e.kind, id: e.id };
    }
    var kind = pickFrom(nounList(function (def) { return creature(def); }), random);
    var there = here.filter(function (x) { return x.kind === kind; })[0];
    if (there) return { words: "the " + kind, kind: kind, id: there.id };
    return { words: article(describe(kind, random)), kind: kind, id: null };
  }

  function sentenceFor(subject, ctx, random) {
    var verbs = verbList();
    var verb = pickFrom(verbs, random);
    if (!verb) return null;
    var def = lex().verbs[verb];
    var words = [subject.words, thirdPerson(verb)];
    if (def.needsObject) {
      var social = !!SOCIAL[verb] && !(verb === "laugh" && random() < 0.5);
      var object = chooseObject(verb, ctx, subject.kind, random, social);
      if (!object) return null;
      if (def.prep || PREPOSITION[verb]) words.push(def.prep || PREPOSITION[verb]);
      words.push(object);
    } else if (def.kind === "move" && verb !== "fall" && verb !== "float" && verb !== "swing") {
      var place = pickFrom(nounList(function (d) { return d.family === "scenery" || d.family === "prop"; }), random);
      if (place) words.push("to", "the", place);
    }
    var manners = mannerWords();
    if (manners.length && random() < 0.2) words.push(pickFrom(manners, random));
    var text = words.join(" ");
    return { text: text.charAt(0).toUpperCase() + text.slice(1) + ".", verb: verb };
  }

  // Check that the parser reads the sentence the way it was meant.
  function accept(text, subject, ctx) {
    var n = 0;
    var res = SM.parser.parse(text, {
      entities: ctx.entities || [], provisional: {}, names: ctx.names || {},
      nextId: function (kind) { return kind + "_try" + (++n); }
    }, {});
    if (!res.actions.length || res.unknown.length || res.corrections.length || res.notes.length) return null;
    var kinds = {};
    (ctx.entities || []).forEach(function (e) { kinds[e.id] = e.kind; });
    res.spawns.forEach(function (cmd) { if (cmd.kind) kinds[cmd.id] = cmd.kind; });
    var items = [];
    res.actions.forEach(function (a) { items = items.concat(a.type === "parallel" ? a.items : [a]); });
    var first = items.filter(function (a) { return a.id; })[0];
    if (!first) return null;
    if (kinds[first.id] !== subject.kind) return null;
    if (subject.id && first.id !== subject.id) return null;
    var harmful = items.some(function (a) {
      return HURTS[a.verb] && a.target && creature(actorDef(kinds[a.target]));
    });
    return harmful ? null : { id: first.id };
  }

  // One sentence for the stage as it is. ctx: { entities, names, random,
  // subject }. subject, when given, is who must do it.
  function generate(ctx) {
    ctx = ctx || {};
    var random = ctx.random || Math.random;
    for (var tries = 0; tries < 30; tries++) {
      var subject = ctx.subject || chooseSubject(ctx, random);
      if (!subject || !subject.kind) continue;
      var made = sentenceFor(subject, ctx, random);
      if (made && accept(made.text, subject, ctx)) return made.text;
    }
    if (ctx.subject) {
      var s = ctx.subject.words;
      return s.charAt(0).toUpperCase() + s.slice(1) + " walks to the tree.";
    }
    return "The boy walks to the tree.";
  }

  // ---------- characters for a whole story ----------

  function makeCast(random) {
    var kinds = nounList(function (def) { return creature(def); });
    var cast = [];
    var size = 2 + (random() < 0.4 ? 1 : 0);
    var tries = 0;
    while (cast.length < size && tries++ < 50) {
      var kind = pickFrom(kinds, random);
      if (cast.some(function (c) { return c.kind === kind; })) continue;
      cast.push({ kind: kind, words: article(describe(kind, random)), introduced: false });
    }
    return cast;
  }

  // how this member is referred to now: a, the, or he / she
  function subjectFor(member, entities, random) {
    var here = entities.filter(function (e) { return e.kind === member.kind; })[0];
    if (!here) return { words: member.words, kind: member.kind, id: null };
    var words = "the " + member.kind;
    var gender = actorDef(member.kind).gender;
    if ((gender === "m" || gender === "f") && random() < 0.5) {
      // "he" means the last boy or man the story touched
      var last = entities.filter(function (e) { return e.gender === gender; })[0];
      if (last && last.id === here.id) words = gender === "m" ? "he" : "she";
    }
    return { words: words, kind: member.kind, id: here.id };
  }

  // ---------- in the page ----------

  var NAMES_KEY = "guyanonymous_story_machine_names";
  var app = null;
  var mode = "write";
  var buttons = {};
  var stopButton = null;
  var nameRow = null;
  var writing = false;   // true while the computer is committing a line
  var timer = null;
  var run = null;        // the story being watched

  function note(text) {
    var hint = document.getElementById("hint");
    if (hint) hint.textContent = text;
    SM.ui.announce(text);
  }

  function clearTimer() {
    if (timer) clearInterval(timer);
    timer = null;
  }

  function setMode(next) {
    mode = next;
    Object.keys(buttons).forEach(function (key) {
      buttons[key].setAttribute("aria-pressed", key === next ? "true" : "false");
    });
    stopButton.hidden = next !== "watch";
  }

  function stopWatching() {
    clearTimer();
    run = null;
    if (mode === "watch") setMode("write");
  }

  function editing() { return !!document.querySelector("#storyList li.editing"); }

  // commit a line of the computer's without losing what the child has typed
  function commitMine(text) {
    var input = app.input;
    var typed = input.value;
    if (typed) { input.value = ""; input.dispatchEvent(new Event("input", { bubbles: true })); }
    writing = true;
    try { app.commit(text); } finally { writing = false; }
    if (typed) { input.value = typed; input.dispatchEvent(new Event("input", { bubbles: true })); }
  }

  // wait until the stage is still and nobody is speaking, then go on
  function whenStill(pause, then) {
    clearTimer();
    var since = null;
    timer = setInterval(function () {
      var talking = SM.settings.readAloud && globalThis.speechSynthesis && globalThis.speechSynthesis.speaking;
      if (app.world.busy() || talking || editing() || SM.ui.quiet) { since = null; return; }
      if (since === null) since = Date.now();
      if (Date.now() - since < pause) return;
      clearTimer();
      then();
    }, 100);
  }

  function computerTurn() {
    if (mode !== "turns") return;
    commitMine(generate({ entities: app.world.alive(), names: app.names }));
    SM.ui.announce("The computer wrote a line. Your turn.");
  }

  function watchStep() {
    if (mode !== "watch" || !run) return;
    if (run.done >= run.length) {
      stopWatching();
      note("The end. Now you write one.");
      return;
    }
    var entities = app.world.alive();
    var missing = run.cast.filter(function (c) {
      return !entities.some(function (e) { return e.kind === c.kind; });
    })[0];
    // bring everyone on first, then pick who goes next
    var member = run.done < run.cast.length && missing ? missing : pickFrom(run.cast, Math.random);
    var text = generate({ entities: entities, names: app.names, subject: subjectFor(member, entities, Math.random) });
    run.done++;
    commitMine(text);
    whenStill(900, watchStep);
  }

  function beginWatching() {
    clearTimer();
    app.newStory();
    setMode("watch");
    run = { cast: makeCast(Math.random), length: 6 + Math.floor(Math.random() * 5), done: 0 };
    SM.ui.announce("Watch a story.");
    watchStep();
  }

  function chooseWatch() {
    if (!app.lines().length) { beginWatching(); return; }
    var dialog = SM.ui.dialog("Watch a story", { onClose: function () { dialog.root.remove(); } });
    var p = document.createElement("p");
    p.textContent = "Your story will be cleared so the computer can tell one.";
    dialog.body.appendChild(p);
    var actions = document.createElement("div");
    actions.className = "uiActions";
    SM.ui.button("Keep my story", actions, function () { dialog.close(); });
    SM.ui.button("Watch a story", actions, function () { dialog.close(); beginWatching(); });
    dialog.body.appendChild(actions);
    dialog.open();
  }

  function chooseWrite() {
    stopWatching();
    clearTimer();
    setMode("write");
    note("Write your own story.");
    app.input.focus();
  }

  function chooseTurns() {
    stopWatching();
    clearTimer();
    setMode("turns");
    note("Take turns: you write a line, then the computer writes one.");
    app.input.focus();
  }

  // ---------- names ----------

  function saveNames() {
    try { localStorage.setItem(NAMES_KEY, JSON.stringify(app.names)); } catch (err) { /* private mode */ }
  }

  // the name to show for each thing: the one with capitals, if there is one
  function shownNames() {
    var byId = {};
    Object.keys(app.names).forEach(function (name) {
      var id = app.names[name];
      if (!byId[id] || byId[id] === byId[id].toLowerCase()) byId[id] = name;
    });
    return byId;
  }

  function renderNames() {
    var byId = shownNames();
    nameRow.innerHTML = "";
    Object.keys(byId).forEach(function (id) {
      var label = document.createElement("span");
      label.className = "nameTag";
      label.textContent = byId[id] + " the " + id.replace(/_[^_]*$/, "");
      nameRow.appendChild(label);
    });
    nameRow.hidden = !nameRow.firstChild;
  }

  // forget the old name of a thing and give it a new one (or none)
  function setName(id, name) {
    Object.keys(app.names).forEach(function (key) { if (app.names[key] === id) delete app.names[key]; });
    name = (name || "").trim();
    if (name) {
      app.names[name] = id;
      app.names[name.toLowerCase()] = id;
    }
  }

  // why a name cannot be used, or null
  function badName(name) {
    if (!/^[A-Za-z][A-Za-z'\-]{0,19}$/.test(name)) return "A name is one word made of letters.";
    var lower = name.toLowerCase();
    if (lex().index[lower] || lex().synonyms[lower]) return "'" + name + "' is already a word. Try another name.";
    return null;
  }

  function nameDialog() {
    var things = app.world.alive().filter(function (e) {
      var def = lex().nouns[e.kind];
      return def && def.family !== "sky";
    }).reverse();
    var dialog = SM.ui.dialog("Name your characters", { onClose: function () { dialog.root.remove(); } });
    var body = dialog.body;
    var boxes = [];
    var byId = shownNames();
    var counts = {};
    if (!things.length) {
      var none = document.createElement("p");
      none.textContent = "Nothing is on the stage yet. Write a sentence first.";
      body.appendChild(none);
    }
    things.forEach(function (e) {
      counts[e.kind] = (counts[e.kind] || 0) + 1;
      var label = document.createElement("label");
      label.className = "uiRow";
      var span = document.createElement("span");
      span.textContent = "The " + e.kind + (counts[e.kind] > 1 ? " (" + counts[e.kind] + ")" : "");
      var box = document.createElement("input");
      box.type = "text";
      box.maxLength = 20;
      box.autocomplete = "off";
      box.value = byId[e.id] || "";
      label.appendChild(span);
      label.appendChild(box);
      body.appendChild(label);
      boxes.push({ id: e.id, box: box });
    });
    var warning = document.createElement("p");
    warning.className = "uiWarning";
    warning.setAttribute("role", "alert");
    body.appendChild(warning);
    function save() {
      var used = {};
      for (var i = 0; i < boxes.length; i++) {
        var name = boxes[i].box.value.trim();
        if (!name) continue;
        var why = badName(name) || (used[name.toLowerCase()] ? "Two characters cannot share a name." : null);
        if (why) { warning.textContent = why; boxes[i].box.focus(); return; }
        used[name.toLowerCase()] = true;
      }
      boxes.forEach(function (row) { setName(row.id, row.box.value); });
      saveNames();
      renderNames();
      dialog.close();
    }
    body.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" && ev.target.tagName === "INPUT") { ev.preventDefault(); save(); }
    });
    var actions = document.createElement("div");
    actions.className = "uiActions";
    SM.ui.button("Cancel", actions, function () { dialog.close(); });
    if (things.length) SM.ui.button("Save names", actions, save);
    body.appendChild(actions);
    dialog.open();
  }

  function loadNames() {
    try {
      if (!app.lines().length) return;
      var data = JSON.parse(localStorage.getItem(NAMES_KEY) || "{}") || {};
      Object.keys(data).forEach(function (name) { app.names[name] = data[name]; });
    } catch (err) { /* ignore a bad save */ }
  }

  function start(theApp) {
    app = theApp;
    var bar = document.getElementById("modeBar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "modeBar";
      bar.className = "uiBar";
      app.canvas.parentNode.insertBefore(bar, app.canvas);
    }
    var group = document.createElement("div");
    group.className = "modeGroup";
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", "Mode");
    bar.appendChild(group);
    buttons.write = SM.ui.button("Write your own", group, chooseWrite);
    buttons.turns = SM.ui.button("Take turns", group, chooseTurns);
    buttons.watch = SM.ui.button("Watch a story", group, chooseWatch);
    Object.keys(buttons).forEach(function (key) { buttons[key].className = "modeButton"; buttons[key].id = "mode_" + key; });
    stopButton = SM.ui.button("Stop", bar, function () { chooseWrite(); note("Stopped."); });
    stopButton.id = "stopWatching";
    var namer = SM.ui.button("Name your characters", bar, nameDialog);
    namer.id = "nameButton";
    setMode("write");

    nameRow = document.createElement("div");
    nameRow.id = "nameRow";
    nameRow.setAttribute("aria-label", "Names of your characters");
    app.canvas.parentNode.insertBefore(nameRow, app.canvas.nextSibling);
    loadNames();
    renderNames();

    app.onLine(function () {
      if (writing) return;
      if (mode === "watch") { stopWatching(); return; }
      if (mode === "turns") whenStill(900, computerTurn);
    });
    app.onStoryChange(function (change) {
      if (change.lines.length) return;
      // a new story: the old names belong to nobody
      Object.keys(app.names).forEach(function (key) { delete app.names[key]; });
      saveNames();
      renderNames();
    });
    var fresh = document.getElementById("newStory");
    if (fresh) fresh.addEventListener("click", function () {
      if (mode === "watch") stopWatching();
      else clearTimer();
    });
  }

  SM.ui.modes = { start: start, generate: generate, setName: setName, badName: badName };
})();
