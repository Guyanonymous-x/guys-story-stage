// The page controller: typing in, commands to the world, story list,
// word wall, replay and saving.
(function () {
  var SM = globalThis.SM;
  var L = SM.lexicon;
  var VERSION = "1.3.0";
  var STORAGE_KEY = "guyanonymous_story_machine_story";

  var canvas = document.getElementById("stage");
  var input = document.getElementById("sentence");
  var storyList = document.getElementById("storyList");
  var hint = document.getElementById("hint");
  var wall = document.getElementById("wall");

  var world = new SM.World();
  var renderer = new SM.Renderer(canvas);
  var story = [];
  var listeners = { line: [], bubble: [], story: [] };
  var names = {};
  function fire(kind, payload) { listeners[kind].forEach(function (fn) { try { fn(payload); } catch (err) { /* a listener must not stop the story */ } }); }
  var provisional = {};
  var strictWords = null;
  var idCounter = 0;
  var currentSentence = -1;
  var editing = -1; // index of the story line being edited, or -1

  // who the last sentence was about, for "everyone else" and "the others" (D72)
  var recentIds = [];
  var deeds = [];   // the last 20 deeds, for "the dog that barked" (D78)
  function noteDeeds(res) { deeds = deeds.concat(res.deeds || []).slice(-20); }
  function idsIn(list, out) {
    (list || []).forEach(function (cmd) {
      if (!cmd || typeof cmd !== "object") return;
      ["id", "target", "other"].forEach(function (key) { if (cmd[key] && out.indexOf(cmd[key]) < 0) out.push(cmd[key]); });
      (cmd.with || []).forEach(function (id) { if (out.indexOf(id) < 0) out.push(id); });
      idsIn(cmd.items, out);
      idsIn(cmd.then, out);
    });
    return out;
  }

  function parserContext() {
    return {
      entities: world.alive(),
      provisional: provisional,
      names: names,
      strict: strictWords,
      recent: recentIds,
      deeds: deeds,
      nextId: function (kind) { return kind + "_" + (++idCounter); }
    };
  }

  function showHint(res) {
    var lines = [];
    var mask = SM.lexicon.maskRude || function (w) { return w; };
    (res.corrections || []).forEach(function (c) { lines.push("I read '" + mask(c.from) + "' as '" + mask(c.to) + "'."); });
    (res.unknown || []).forEach(function (w) { lines.push("I don't know the word '" + mask(w) + "' yet."); });
    (res.turnedOff || []).forEach(function (w) { lines.push("The word '" + mask(w) + "' is turned off in Settings."); });
    (res.notes || []).forEach(function (n) { lines.push(n); });
    hint.textContent = lines.join("  ");
  }

  function applySpawns(res) {
    var seen = {};
    res.spawns.forEach(function (cmd) {
      world.apply(cmd);
      if (cmd.type === "spawn") seen[cmd.id] = true;
    });
    // things typed and then deleted go away again
    Object.keys(provisional).forEach(function (key) {
      var id = provisional[key];
      if (!seen[id] && !keepsId(res.provisional, id)) world.remove(id);
    });
    provisional = res.provisional || {};
  }
  function keepsId(map, id) {
    return Object.keys(map || {}).some(function (k) { return map[k] === id; });
  }

  function insideQuote(text) { return (text.match(/"/g) || []).length % 2 === 1; }

  function onInput() {
    var text = input.value;
    // while editing a line, the period does not send it: Enter or Go does
    // a mark inside an open quote does not send it either: the child is still
    // typing what the character says
    if (editing < 0 && /[.!?]"?\s*$/.test(text) && text.trim().length > 1 && !insideQuote(text)) { commit(text); return; }
    if (editing >= 0) return;
    var res = SM.parser.parse(text, parserContext(), { partial: true });
    applySpawns(res);
    showHint(res);
  }

  function commit(text) {
    text = text.trim();
    if (!text) { if (editing >= 0) cancelEdit(); return; }
    if (editing >= 0) {
      // replace the line being edited, then play the story again from the start
      if (!/[.!?]"?$/.test(text)) text += ".";
      var texts = story.map(function (s) { return s.text; });
      texts[editing] = text;
      editing = -1;
      input.value = "";
      rebuild(texts);
      return;
    }
    // two or more sentences typed or pasted at once become separate lines
    var pieces = SM.parser.splitSentences(text);
    if (pieces.length > 1) { pieces.forEach(function (p) { commitOne(p); }); return; }
    commitOne(text);
  }

  // Parse every line again in order (later lines depend on earlier ones),
  // then replay the whole story on the stage.
  function rebuild(texts) {
    world.reset();
    world.onSentence = function (i) { currentSentence = i; renderStory(); };
    provisional = {};
    idCounter = 0;
    deeds = [];
    story = [];
    var lastRes = null;
    texts.forEach(function (t) {
      var res = SM.parser.parse(t, parserContext(), {});
      noteDeeds(res);
      res.spawns.forEach(function (c) { world.apply(c); });
      world.enqueue(res.actions);
      for (var i = 0; i < 60 * 40 && world.busy(); i++) world.update(1 / 60);
      story.push({ text: t, spawns: res.spawns, actions: res.actions, notes: res.notes, corrections: res.corrections, unknown: res.unknown });
      lastRes = res;
    });
    currentSentence = -1;
    if (lastRes) showHint(lastRes); else hint.textContent = "";
    replay();
    renderStory();
    save();
  }

  function startEdit(i) {
    editing = i;
    input.value = story[i].text;
    renderStory();
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  }

  function cancelEdit() {
    editing = -1;
    input.value = "";
    renderStory();
  }

  function deleteLine(i) {
    var texts = story.map(function (s) { return s.text; });
    texts.splice(i, 1);
    if (editing === i) editing = -1;
    else if (editing > i) editing -= 1;
    input.value = editing >= 0 ? input.value : "";
    rebuild(texts);
    input.focus();
  }

  function commitOne(text) {
    if (!text) return;
    if (!/[.!?]"?$/.test(text)) text += ".";
    var res = SM.parser.parse(text, parserContext(), {});
    applySpawns(res);
    recentIds = idsIn(res.actions, idsIn(res.spawns, []));
    noteDeeds(res);
    var index = story.length;
    world.enqueue([{ type: "mark", sentence: index }].concat(res.actions));
    (res.names || []).forEach(function (n) { names[n.name] = n.id; names[n.name.toLowerCase()] = n.id; });
    story.push({ text: text, spawns: res.spawns, actions: res.actions, notes: res.notes, corrections: res.corrections, unknown: res.unknown });
    provisional = {};
    input.value = "";
    showHint(res);
    renderStory();
    save();
    fire("line", { text: text, index: index, result: res, world: world });
  }

  function renderStory() {
    fire("story", { lines: story.map(function (s) { return s.text; }), current: currentSentence });
    storyList.innerHTML = "";
    story.forEach(function (s, i) {
      var li = document.createElement("li");
      var span = document.createElement("span");
      span.className = "text";
      span.textContent = s.text;
      li.appendChild(span);
      var edit = document.createElement("button");
      edit.type = "button"; edit.className = "small"; edit.textContent = "edit"; edit.title = "Change this line";
      edit.addEventListener("click", function () { startEdit(i); });
      li.appendChild(edit);
      var del = document.createElement("button");
      del.type = "button"; del.className = "small"; del.textContent = "x"; del.title = "Take this line out";
      del.setAttribute("aria-label", "Take out line " + (i + 1));
      del.addEventListener("click", function () { deleteLine(i); });
      li.appendChild(del);
      if (i === currentSentence) li.className = "current";
      if (i === editing) li.className += " editing";
      storyList.appendChild(li);
    });
    if (editing < 0) storyList.scrollTop = storyList.scrollHeight;
  }

  world.onSentence = function (i) { currentSentence = i; renderStory(); };

  function replay() {
    world.reset();
    world.onSentence = function (i) { currentSentence = i; renderStory(); };
    provisional = {};
    story.forEach(function (s, i) {
      world.enqueue([{ type: "mark", sentence: i }].concat(s.spawns).concat(s.actions));
    });
  }

  function newStory() {
    story = [];
    deeds = [];
    currentSentence = -1;
    editing = -1;
    world.reset(true);
    world.onSentence = function (i) { currentSentence = i; renderStory(); };
    provisional = {};
    input.value = "";
    hint.textContent = "";
    renderStory();
    save();
    input.focus();
  }

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: VERSION, story: story, tones: world.tones })); } catch (err) { /* private mode */ }
  }
  function load() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      var data = JSON.parse(raw);
      if (data && data.story && data.story.length) {
        story = data.story;
        if (data.tones) world.tones = data.tones;
        // keep new ids clear of the saved ones
        story.forEach(function (s) {
          s.spawns.forEach(function (c) {
            var m = /_(\d+)$/.exec(c.id || "");
            if (m) idCounter = Math.max(idCounter, parseInt(m[1], 10));
          });
        });
        renderStory();
        replay();
      }
    } catch (err) { /* ignore a bad save */ }
  }

  function buildWall() {
    Object.keys(L.wall).forEach(function (group) {
      var box = document.createElement("div");
      box.className = "wallGroup";
      var h = document.createElement("h3");
      h.textContent = group;
      box.appendChild(h);
      L.wall[group].forEach(function (word) {
        var b = document.createElement("button");
        b.type = "button";
        b.textContent = word;
        b.addEventListener("click", function () {
          var v = input.value;
          if (v && !/\s$/.test(v)) v += " ";
          input.value = v + word + " ";
          input.focus();
          onInput();
        });
        box.appendChild(b);
      });
      wall.appendChild(box);
    });
  }

  function frame() {
    var now = performance.now() / 1000;
    var dt = Math.min(0.05, now - (frame.last || now));
    frame.last = now;
    world.update(dt);
    renderer.draw(world);
    requestAnimationFrame(frame);
  }

  input.addEventListener("input", onInput);
  input.addEventListener("keydown", function (ev) {
    if (ev.key === "Enter") { ev.preventDefault(); commit(input.value); }
    if (ev.key === "Escape" && editing >= 0) { ev.preventDefault(); cancelEdit(); }
  });
  document.getElementById("go").addEventListener("click", function () { commit(input.value); input.focus(); });
  document.getElementById("replay").addEventListener("click", function () { replay(); input.focus(); });
  document.getElementById("newStory").addEventListener("click", function () {
    if (!story.length || confirm("Start a new story? This one will be cleared.")) newStory();
  });
  document.getElementById("version").textContent = "v" + VERSION;

  if (!(SM.ui && SM.ui.wall)) buildWall();
  load();
  input.focus();
  requestAnimationFrame(frame);

  // The app's public surface: the page pieces in js/ui use it, and the
  // console can step the stage by hand.
  world.onBubble = function (e, bubbleText, style) { fire("bubble", { entity: e, text: bubbleText, world: world, style: style || null }); };
  SM.app = {
    world: world, renderer: renderer, canvas: canvas, input: input, version: VERSION,
    commit: commit, newStory: newStory, replay: replay, rebuild: rebuild,
    startEdit: startEdit, deleteLine: deleteLine, lines: function () { return story.map(function (s) { return s.text; }); },
    story: function () { return story.slice(); },
    names: names,
    onLine: function (fn) { listeners.line.push(fn); },
    onBubble: function (fn) { listeners.bubble.push(fn); },
    onStoryChange: function (fn) { listeners.story.push(fn); },
    // strict mode: only these words are accepted (null turns it off)
    setStrict: function (words) { strictWords = words ? words.slice() : null; },
    strict: function () { return strictWords; },
    step: function (seconds) {
      var steps = Math.ceil(seconds * 60);
      for (var i = 0; i < steps; i++) world.update(1 / 60);
      renderer.draw(world);
    }
  };
  if (SM.ui && SM.ui.start) SM.ui.start(SM.app);
})();
