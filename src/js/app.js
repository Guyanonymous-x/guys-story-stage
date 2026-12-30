// The page controller: typing in, commands to the world, story list,
// word wall, replay and saving.
(function () {
  var SM = globalThis.SM;
  var L = SM.lexicon;
  var VERSION = "0.1.0";
  var STORAGE_KEY = "guyanonymous_story_machine_story";

  var canvas = document.getElementById("stage");
  var input = document.getElementById("sentence");
  var storyList = document.getElementById("storyList");
  var hint = document.getElementById("hint");
  var wall = document.getElementById("wall");

  var world = new SM.World();
  var renderer = new SM.Renderer(canvas);
  var story = [];
  var provisional = {};
  var idCounter = 0;
  var currentSentence = -1;

  function parserContext() {
    return {
      entities: world.alive(),
      provisional: provisional,
      nextId: function (kind) { return kind + "_" + (++idCounter); }
    };
  }

  function showHint(res) {
    var lines = [];
    (res.corrections || []).forEach(function (c) { lines.push("I read '" + c.from + "' as '" + c.to + "'."); });
    (res.unknown || []).forEach(function (w) { lines.push("I don't know the word '" + w + "' yet."); });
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

  function onInput() {
    var text = input.value;
    if (/[.!?]\s*$/.test(text) && text.trim().length > 1) { commit(text); return; }
    var res = SM.parser.parse(text, parserContext(), { partial: true });
    applySpawns(res);
    showHint(res);
  }

  function commit(text) {
    text = text.trim();
    if (!text) return;
    // two or more sentences typed or pasted at once become separate lines
    var pieces = text.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [text];
    if (pieces.length > 1) { pieces.forEach(function (p) { commitOne(p.trim()); }); return; }
    commitOne(text);
  }

  function commitOne(text) {
    if (!text) return;
    if (!/[.!?]$/.test(text)) text += ".";
    var res = SM.parser.parse(text, parserContext(), {});
    applySpawns(res);
    var index = story.length;
    world.enqueue([{ type: "mark", sentence: index }].concat(res.actions));
    story.push({ text: text, spawns: res.spawns, actions: res.actions, notes: res.notes, corrections: res.corrections, unknown: res.unknown });
    provisional = {};
    input.value = "";
    showHint(res);
    renderStory();
    save();
  }

  function renderStory() {
    storyList.innerHTML = "";
    story.forEach(function (s, i) {
      var li = document.createElement("li");
      li.textContent = s.text;
      if (i === currentSentence) li.className = "current";
      storyList.appendChild(li);
    });
    storyList.scrollTop = storyList.scrollHeight;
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
    currentSentence = -1;
    world.reset();
    world.onSentence = function (i) { currentSentence = i; renderStory(); };
    provisional = {};
    input.value = "";
    hint.textContent = "";
    renderStory();
    save();
    input.focus();
  }

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: VERSION, story: story })); } catch (err) { /* private mode */ }
  }
  function load() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      var data = JSON.parse(raw);
      if (data && data.story && data.story.length) {
        story = data.story;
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
  });
  document.getElementById("go").addEventListener("click", function () { commit(input.value); input.focus(); });
  document.getElementById("replay").addEventListener("click", function () { replay(); input.focus(); });
  document.getElementById("newStory").addEventListener("click", function () {
    if (!story.length || confirm("Start a new story? This one will be cleared.")) newStory();
  });
  document.getElementById("version").textContent = "v" + VERSION;

  buildWall();
  load();
  input.focus();
  requestAnimationFrame(frame);

  // for checking the stage from the console: step the world by hand
  SM.app = {
    world: world, renderer: renderer, commit: commit, newStory: newStory,
    step: function (seconds) {
      var steps = Math.ceil(seconds * 60);
      for (var i = 0; i < steps; i++) world.update(1 / 60);
      renderer.draw(world);
    }
  };
})();
