// Makes the word bank poster PDFs for a release, the same way the Print
// button does: a headless, muted Chrome loads the page, the app lays out
// the posters, and Chrome prints them to PDF. Run from the repo root:
//   node tools/make_word_posters.js Releases/v1 1.0.0
// Writes Word_Posters_<band>_<paper>_v<version>.pdf for every grade band
// (All, K-2, 3-5) on letter (two landscape sheets) and tabloid (one).
var fs = require("fs");
var path = require("path");
var http = require("http");
var childProcess = require("child_process");

var outDir = path.resolve(process.argv[2] || "Releases/v1");
var version = process.argv[3] || "1.0.0";
var srcDir = path.resolve(__dirname, "..", "src");
var port = 8766, debugPort = 9334;
var chromePaths = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe"
];
var chrome = chromePaths.filter(function (candidate) { return fs.existsSync(candidate); })[0];
if (!chrome) { console.error("No Chrome or Edge found"); process.exit(1); }

var TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".png": "image/png", ".json": "application/json" };
var server = http.createServer(function (req, res) {
  var clean = decodeURIComponent(req.url.split("?")[0]);
  if (clean === "/") clean = "/index.html";
  var file = path.join(srcDir, clean);
  if (file.indexOf(srcDir) !== 0 || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});

function getJson(url) {
  return new Promise(function (resolve, reject) {
    http.get(url, function (res) {
      var body = "";
      res.on("data", function (chunk) { body += chunk; });
      res.on("end", function () { try { resolve(JSON.parse(body)); } catch (err) { reject(err); } });
    }).on("error", reject);
  });
}
function pause(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); }

async function main() {
  await new Promise(function (resolve) { server.listen(port, "127.0.0.1", resolve); });
  var profile = fs.mkdtempSync(path.join(require("os").tmpdir(), "posters-"));
  var browser = childProcess.spawn(chrome, ["--headless=new", "--mute-audio", "--no-first-run", "--disable-gpu",
    "--remote-debugging-port=" + debugPort, "--user-data-dir=" + profile, "about:blank"], { stdio: "ignore" });
  var targets = null;
  for (var attempt = 0; attempt < 60 && !targets; attempt++) {
    try { targets = await getJson("http://127.0.0.1:" + debugPort + "/json"); } catch (err) { await pause(250); }
  }
  if (!targets) throw new Error("Chrome did not answer");
  var page = targets.filter(function (item) { return item.type === "page"; })[0];
  var socket = new WebSocket(page.webSocketDebuggerUrl);
  var nextId = 1, waiting = {};
  function send(method, params) {
    return new Promise(function (resolve, reject) {
      var id = nextId++;
      waiting[id] = { resolve: resolve, reject: reject };
      socket.send(JSON.stringify({ id: id, method: method, params: params || {} }));
    });
  }
  socket.onmessage = function (event) {
    var msg = JSON.parse(event.data);
    if (msg.id && waiting[msg.id]) {
      if (msg.error) waiting[msg.id].reject(new Error(msg.error.message)); else waiting[msg.id].resolve(msg.result);
      delete waiting[msg.id];
    }
  };
  await new Promise(function (resolve) { socket.onopen = resolve; });
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Page.navigate", { url: "http://127.0.0.1:" + port + "/?posters=1" });
  await pause(2500);
  await send("Runtime.evaluate", { expression: "SM.ui.settings.set('sound', false); window.print = function () {};", returnByValue: true });
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
  var bands = [["all", "All"], ["K-2", "K-2"], ["3-5", "3-5"]];
  var papers = ["letter", "tabloid"];
  var made = [];
  for (var b = 0; b < bands.length; b++) {
    for (var p = 0; p < papers.length; p++) {
      var band = bands[b][0], paper = papers[p];
      var state = await send("Runtime.evaluate", { expression:
        "SM.settings.band = " + JSON.stringify(band) + "; SM.ui.wall.printWall(" + JSON.stringify(paper) + ");" +
        "new Promise(function (r) { setTimeout(function () { r(document.querySelectorAll('#printWall .printPage').length); }, 300); });",
        awaitPromise: true, returnByValue: true });
      var pdf = await send("Page.printToPDF", { preferCSSPageSize: true, printBackground: true, marginTop: 0, marginBottom: 0, marginLeft: 0, marginRight: 0 });
      await send("Runtime.evaluate", { expression: "window.dispatchEvent(new Event('afterprint'))" });
      var name = "Word_Posters_" + bands[b][1] + "_" + (paper === "letter" ? "Letter" : "Tabloid") + "_v" + version + ".pdf";
      fs.writeFileSync(path.join(outDir, name), Buffer.from(pdf.data, "base64"));
      made.push(name + " (" + state.result.value + " page" + (state.result.value === 1 ? "" : "s") + ")");
    }
  }
  socket.close();
  browser.kill();
  server.close();
  made.forEach(function (line) { console.log(line); });
}
main().catch(function (err) { console.error("failed: " + err.message); process.exit(1); });
