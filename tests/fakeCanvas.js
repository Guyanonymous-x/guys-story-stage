// A fake 2d drawing context for tests in Node: accepts every call the
// renderer makes, records the calls, and checks that numbers are finite.
(function () {
  var SM = globalThis.SM = globalThis.SM || {};

  function FakeContext() {
    this.calls = [];
    this.bad = [];
    this.fillStyle = "#000";
    this.strokeStyle = "#000";
    this.lineWidth = 1;
    this.font = "";
    this.globalAlpha = 1;
    this.shadowBlur = 0;
    this.shadowColor = "";
    this.shadowOffsetX = 0;
    this.shadowOffsetY = 0;
    this.lineCap = "butt";
    this.lineJoin = "miter";
    this.textAlign = "left";
    this.textBaseline = "alphabetic";
  }
  var methods = ["save", "restore", "translate", "rotate", "scale", "setTransform", "beginPath", "closePath",
                 "moveTo", "lineTo", "arc", "ellipse", "quadraticCurveTo", "bezierCurveTo", "fill", "stroke",
                 "fillRect", "strokeRect", "clearRect", "fillText", "strokeText", "clip", "rect", "arcTo",
                 "drawImage", "setLineDash"];
  methods.forEach(function (name) {
    FakeContext.prototype[name] = function () {
      var args = Array.prototype.slice.call(arguments);
      for (var i = 0; i < args.length; i++) {
        if (typeof args[i] === "number" && !isFinite(args[i])) this.bad.push(name + " arg " + i + " is " + args[i]);
      }
      this.calls.push(name);
    };
  });
  FakeContext.prototype.measureText = function (text) { return { width: String(text).length * 8 }; };
  FakeContext.prototype.createLinearGradient = function () { return { addColorStop: function () {} }; };
  FakeContext.prototype.createRadialGradient = function () { return { addColorStop: function () {} }; };
  FakeContext.prototype.getImageData = function (x, y, w, h) { return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h }; };
  FakeContext.prototype.putImageData = function () {};

  function FakeCanvas(w, h) {
    this.width = w || 960;
    this.height = h || 420;
    this.ctx = new FakeContext();
  }
  FakeCanvas.prototype.getContext = function () { return this.ctx; };
  FakeCanvas.prototype.toDataURL = function () { return "data:image/png;base64,"; };

  SM.FakeCanvas = FakeCanvas;
  SM.FakeContext = FakeContext;
})();
