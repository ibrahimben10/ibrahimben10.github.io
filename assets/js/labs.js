/* Interactive pieces: Fourier lab, ECG scope, Ada terminal, arcade attract screens.
   Each canvas animates only while visible; with reduced motion it draws a single frame. */
(function () {
  "use strict";
  var root = document.documentElement;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function t(fr, en) { return root.lang === "fr" ? fr : en; }
  function css(name) { return getComputedStyle(root).getPropertyValue(name).trim(); }
  var C = {};
  function readColors() { ["--ink", "--soft", "--faint", "--line", "--line2", "--amber", "--cyan", "--bg2", "--paper"].forEach(function (k) { C[k] = css(k); }); }
  readColors();
  new MutationObserver(function () { readColors(); redrawAll(); }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });

  var loops = [];
  /* run(fn) while el is on screen; fn(dt, time) returns nothing */
  function animate(el, step) {
    var on = false, last = 0, raf = 0, time = 0;
    function frame(now) {
      var dt = Math.min((now - last) / 1000, 0.05); last = now; time += dt;
      step(dt, time); if (on) raf = requestAnimationFrame(frame);
    }
    var api = { redraw: function () { step(0, time); } };
    loops.push(api);
    if (reduce) { step(0, 1.3); return api; }
    new IntersectionObserver(function (es) {
      var vis = es[0].isIntersecting;
      if (vis && !on) { on = true; last = performance.now(); raf = requestAnimationFrame(frame); }
      if (!vis && on) { on = false; cancelAnimationFrame(raf); }
    }, { rootMargin: "80px" }).observe(el);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden && on) { on = false; cancelAnimationFrame(raf); }
    });
    return api;
  }
  function redrawAll() { loops.forEach(function (l) { l.redraw(); }); }
  function gauss(x, m, s) { var d = (x - m) / s; return Math.exp(-d * d); }
  function ecgShape(p) { /* one heartbeat over phase p in [0,1) */
    return 0.11 * gauss(p, 0.18, 0.035) - 0.14 * gauss(p, 0.305, 0.010) + 1.0 * gauss(p, 0.325, 0.012)
         - 0.28 * gauss(p, 0.348, 0.012) + 0.24 * gauss(p, 0.56, 0.055);
  }

  /* =============== Fourier lab =============== */
  (function fourier() {
    var cv = document.getElementById("fourier"); if (!cv) return;
    var g = cv.getContext("2d"), W = cv.width, H = cv.height, S = 256;
    var waves = {
      ecg: function (x) { return ecgShape(x); },
      square: function (x) { return x < 0.5 ? 1 : -1; },
      saw: function (x) { return 2 * x - 1; }
    };
    var coefs, a0 = 0, wave = "square", N = 12, phase = 0, trail = [];
    function compute() {
      var f = waves[wave], s = [], i, k, mn = Infinity, mx = -Infinity;
      for (i = 0; i < S; i++) { var v = f(i / S); s.push(v); mn = Math.min(mn, v); mx = Math.max(mx, v); }
      var mid = (mx + mn) / 2, half = (mx - mn) / 2 || 1;
      s = s.map(function (v) { return (v - mid) / half; });
      a0 = s.reduce(function (p, v) { return p + v; }, 0) / S;
      coefs = [];
      for (k = 1; k <= 60; k++) {
        var a = 0, b = 0;
        for (i = 0; i < S; i++) { var th = 2 * Math.PI * k * i / S; a += s[i] * Math.cos(th); b += s[i] * Math.sin(th); }
        a *= 2 / S; b *= 2 / S;
        coefs.push({ k: k, r: Math.hypot(a, b), ph: Math.atan2(a, b) });
      }
      trail = [];
    }
    function draw(dt) {
      phase += dt * 0.32;
      g.clearRect(0, 0, W, H);
      var cx = 235, cy = H / 2, scale = 150, x = cx, y = cy - a0 * scale, i;
      /* axes */
      g.strokeStyle = C["--line"]; g.lineWidth = 1; g.beginPath(); g.moveTo(450, cy); g.lineTo(W - 20, cy); g.moveTo(450, 40); g.lineTo(450, H - 40); g.stroke();
      for (i = 0; i < N; i++) {
        var c = coefs[i], ang = 2 * Math.PI * c.k * phase + c.ph, r = c.r * scale;
        g.strokeStyle = C["--soft"]; g.lineWidth = 1.4; g.globalAlpha = 0.45; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1;
        var nx = x + r * Math.cos(ang), ny = y - r * Math.sin(ang);
        g.strokeStyle = C["--soft"]; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
        x = nx; y = ny;
      }
      trail.unshift(y); if (trail.length > 480) trail.pop();
      g.strokeStyle = C["--amber"]; g.setLineDash([4, 5]); g.beginPath(); g.moveTo(x, y); g.lineTo(460, y); g.stroke(); g.setLineDash([]);
      g.fillStyle = C["--amber"]; g.beginPath(); g.arc(x, y, 4, 0, Math.PI * 2); g.fill();
      /* rebuilt signal */
      g.strokeStyle = C["--cyan"]; g.lineWidth = 2.4; g.beginPath();
      for (i = 0; i < trail.length; i++) { var px = 460 + i; if (i === 0) g.moveTo(px, trail[i]); else g.lineTo(px, trail[i]); }
      g.stroke(); g.lineWidth = 1;
      g.fillStyle = C["--faint"]; g.font = "500 22px IBM Plex Mono, monospace";
      g.fillText("N = " + N, 30, 50);
    }
    compute();
    var loop = animate(cv, draw);
    if (reduce) { for (var w = 0; w < 520; w++) draw(1 / 160); }
    var rng = document.getElementById("nterms"), out = document.getElementById("nterms-out");
    rng.addEventListener("input", function () { N = +rng.value; out.textContent = N; trail = []; if (reduce) { for (var w = 0; w < 520; w++) draw(1 / 160); } });
    Array.prototype.forEach.call(document.querySelectorAll("[data-wave]"), function (b) {
      b.addEventListener("click", function () {
        wave = b.dataset.wave; compute();
        Array.prototype.forEach.call(document.querySelectorAll("[data-wave]"), function (o) { o.setAttribute("aria-pressed", o === b); });
        if (reduce) { for (var w = 0; w < 520; w++) draw(1 / 160); }
      });
    });
    loop.redraw = function () { if (reduce) { trail = []; for (var w = 0; w < 520; w++) draw(1 / 160); } };
  })();

  /* =============== ECG scope =============== */
  (function scope() {
    var cv = document.getElementById("ecg-canvas"); if (!cv) return;
    var g = cv.getContext("2d"), W = cv.width, H = cv.height;
    var rrEl = document.getElementById("rr"), bpmEl = document.getElementById("bpm");
    var buf = new Float32Array(W), head = 0, tBeat = 0, rr = 0.82, sinceR = 0, lastRR = 0.82;
    var pxPerSec = 260;
    function sample(dt) { /* advance the simulated signal by dt seconds */
      tBeat += dt; sinceR += dt;
      if (tBeat >= rr) { tBeat -= rr; lastRR = rr; rr = 0.82 + (Math.random() - 0.5) * 0.10; }
      var v = ecgShape(tBeat / rr) + (Math.random() - 0.5) * 0.018 + 0.02 * Math.sin(performance.now() / 900);
      return v;
    }
    function grid() {
      g.fillStyle = "#050912"; g.fillRect(0, 0, W, H);
      g.strokeStyle = "#0E1A33"; g.lineWidth = 1; g.beginPath();
      for (var x = 0; x < W; x += 30) { g.moveTo(x, 0); g.lineTo(x, H); }
      for (var y = 0; y < H; y += 30) { g.moveTo(0, y); g.lineTo(W, y); }
      g.stroke();
      g.strokeStyle = "#16264A"; g.beginPath();
      for (x = 0; x < W; x += 150) { g.moveTo(x, 0); g.lineTo(x, H); }
      for (y = 0; y < H; y += 150) { g.moveTo(0, y); g.lineTo(W, y); }
      g.stroke();
    }
    var acc = 0;
    function draw(dt) {
      if (dt > 0) {
        acc += dt * pxPerSec;
        while (acc >= 1) { acc -= 1; buf[head] = sample(1 / pxPerSec); head = (head + 1) % W; }
      } else if (!buf[10]) { for (var i = 0; i < W; i++) { buf[i] = sample(1 / pxPerSec); } head = 0; }
      grid();
      var base = H * 0.66, amp = H * 0.5;
      g.lineWidth = 3; g.strokeStyle = "#7CD4E8"; g.shadowColor = "rgba(124,212,232,.6)"; g.shadowBlur = 8; g.beginPath();
      var started = false;
      for (var x = 0; x < W; x++) {
        if (Math.abs(x - head) < 22) { started = false; continue; } /* the sweep gap */
        var y = base - buf[x] * amp;
        if (!started) { g.moveTo(x, y); started = true; } else g.lineTo(x, y);
      }
      g.stroke(); g.shadowBlur = 0;
      g.fillStyle = "#E9B872"; g.fillRect(head, 0, 2, H);
      rrEl.textContent = lastRR.toFixed(2) + " s"; bpmEl.textContent = Math.round(60 / lastRR);
    }
    animate(cv, draw);
  })();

  /* =============== Ada guessing game =============== */
  (function ada() {
    var pre = document.getElementById("ada-out"); if (!pre) return;
    function script() {
      var target = 34, lo = 1, hi = 100, n = 0, lines = [];
      lines.push(["p", "$ gnatmake guess.adb && ./guess"]);
      lines.push(["v", t("Devine un nombre entre 1 et 100.", "Guess a number between 1 and 100.")]);
      while (true) {
        var g = Math.floor((lo + hi) / 2); n++;
        if (g === target) { lines.push(["", "> " + g + "    " + t("Trouvé en " + n + " coups.", "Found in " + n + " guesses.")]); break; }
        if (g > target) { lines.push(["", "> " + g + "    " + t("Trop grand", "Too high")]); hi = g - 1; }
        else { lines.push(["", "> " + g + "    " + t("Trop petit", "Too low")]); lo = g + 1; }
      }
      lines.push(["c", t("-- dichotomie : au plus ⌈log₂ 100⌉ = 7 coups", "-- binary search: at most ⌈log₂ 100⌉ = 7 guesses")]);
      return lines;
    }
    var idx = 0, ch = 0, wait = 0, lines = script();
    function paint(full) {
      pre.textContent = "";
      lines.forEach(function (l, i) {
        if (!full && i > idx) return;
        var s = document.createElement("span"); s.className = l[0];
        s.textContent = (!full && i === idx ? l[1].slice(0, ch) : l[1]) + "\n"; pre.appendChild(s);
      });
      if (!full) { var c = document.createElement("span"); c.className = "cursor"; pre.appendChild(c); }
    }
    if (reduce) { paint(true); new MutationObserver(function () { lines = script(); paint(true); }).observe(root, { attributes: true, attributeFilter: ["lang"] }); return; }
    new MutationObserver(function () { lines = script(); idx = 0; ch = 0; }).observe(root, { attributes: true, attributeFilter: ["lang"] });
    animate(pre, function (dt) {
      if (wait > 0) { wait -= dt; if (wait <= 0 && idx >= lines.length) { idx = 0; ch = 0; } return; }
      ch += dt * 38;
      if (ch >= lines[idx][1].length) { ch = lines[idx][1].length; paint(false); idx++; ch = 0; wait = idx >= lines.length ? 3.2 : 0.45; return; }
      paint(false);
    });
  })();

  /* =============== Arcade: Snake attract mode =============== */
  (function snake() {
    var cv = document.getElementById("snake-screen"); if (!cv) return;
    var g = cv.getContext("2d"), CW = 16, CH = 12, s = 20;
    var body, dir, food, timer = 0;
    function reset() { body = [[4, 6], [3, 6], [2, 6]]; dir = [1, 0]; place(); }
    function place() { do { food = [Math.floor(Math.random() * CW), Math.floor(Math.random() * CH)]; } while (body.some(function (b) { return b[0] === food[0] && b[1] === food[1]; })); }
    function free(x, y) { return x >= 0 && y >= 0 && x < CW && y < CH && !body.some(function (b, i) { return i < body.length - 1 && b[0] === x && b[1] === y; }); }
    function think() {
      var h = body[0], opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(function (d) { return !(d[0] === -dir[0] && d[1] === -dir[1]) && free(h[0] + d[0], h[1] + d[1]); });
      if (!opts.length) { reset(); return; }
      opts.sort(function (a, b) { return (Math.abs(h[0] + a[0] - food[0]) + Math.abs(h[1] + a[1] - food[1])) - (Math.abs(h[0] + b[0] - food[0]) + Math.abs(h[1] + b[1] - food[1])); });
      dir = opts[0];
    }
    function step() {
      think(); var h = [body[0][0] + dir[0], body[0][1] + dir[1]]; body.unshift(h);
      if (h[0] === food[0] && h[1] === food[1]) { place(); if (body.length > 40) reset(); } else body.pop();
    }
    function draw(dt) {
      timer += dt; while (timer > 0.11) { timer -= 0.11; step(); }
      g.fillStyle = "#B9D1A2"; g.fillRect(0, 0, cv.width, cv.height);
      g.fillStyle = "rgba(40,70,54,.08)";
      for (var x = 0; x < CW; x++) for (var y = 0; y < CH; y++) g.fillRect(x * s + 1, y * s + 1, s - 2, s - 2);
      g.fillStyle = "#284636";
      body.forEach(function (b, i) { var p = i === 0 ? 1 : 2; g.fillRect(b[0] * s + p, b[1] * s + p, s - p * 2, s - p * 2); });
      g.fillRect(food[0] * s + 6, food[1] * s + 6, s - 12, s - 12);
    }
    reset(); animate(cv, draw);
  })();

  /* =============== Arcade: maze attract mode (an explorer orb collects pellets) =============== */
  (function maze() {
    var cv = document.getElementById("maze-screen"); if (!cv) return;
    var g = cv.getContext("2d");
    var M = [
      "################",
      "#..............#",
      "#.##.#.##.#.##.#",
      "#.#..#....#..#.#",
      "#...##.##.##...#",
      "#.#....#.....#.#",
      "#.#.##.#.##.#..#",
      "#......#....#.##",
      "#.##.#...#.....#",
      "#....#.#.#.##..#",
      "#..............#",
      "################"];
    var R = M.length, Cn = M[0].length, s = 20, pel, pos, path = [], prog = 0;
    function reset() { pel = {}; for (var y = 0; y < R; y++) for (var x = 0; x < Cn; x++) if (M[y][x] === ".") pel[x + "," + y] = 1; pos = [1, 1]; delete pel["1,1"]; path = []; }
    function bfs() {
      var q = [pos], prev = {}, seen = {}; seen[pos + ""] = 1;
      while (q.length) {
        var c = q.shift(); if (pel[c + ""]) { var p = [c]; while (prev[c + ""]) { c = prev[c + ""]; p.unshift(c); } p.shift(); return p; }
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var n = [c[0] + d[0], c[1] + d[1]]; if (M[n[1]][n[0]] !== "#" && !seen[n + ""]) { seen[n + ""] = 1; prev[n + ""] = c; q.push(n); } });
      }
      return null;
    }
    function draw(dt) {
      prog += dt * 6.5;
      while (prog >= 1) {
        prog -= 1;
        if (!path.length) { var p = bfs(); if (!p) { reset(); p = bfs(); } path = p || []; }
        if (path.length) { pos = path.shift(); delete pel[pos + ""]; }
      }
      g.fillStyle = "#05050E"; g.fillRect(0, 0, cv.width, cv.height);
      g.strokeStyle = "#4F63E0"; g.lineWidth = 3; g.lineCap = "round";
      for (var y = 0; y < R; y++) for (var x = 0; x < Cn; x++) if (M[y][x] === "#") {
        [[1, 0], [0, 1]].forEach(function (d) { var nx = x + d[0], ny = y + d[1]; if (ny < R && nx < Cn && M[ny][nx] === "#") { g.beginPath(); g.moveTo(x * s + 10, y * s + 10); g.lineTo(nx * s + 10, ny * s + 10); g.stroke(); } });
      }
      g.fillStyle = "#FFDDA0";
      Object.keys(pel).forEach(function (k) { var c = k.split(","); g.beginPath(); g.arc(+c[0] * s + 10, +c[1] * s + 10, 2.2, 0, 6.29); g.fill(); });
      var nxt = path[0] || pos, fx = pos[0] + (nxt[0] - pos[0]) * prog, fy = pos[1] + (nxt[1] - pos[1]) * prog;
      var grd = g.createRadialGradient(fx * s + 10, fy * s + 10, 0, fx * s + 10, fy * s + 10, 16);
      grd.addColorStop(0, "rgba(124,212,232,1)"); grd.addColorStop(.35, "rgba(124,212,232,.55)"); grd.addColorStop(1, "rgba(124,212,232,0)");
      g.fillStyle = grd; g.beginPath(); g.arc(fx * s + 10, fy * s + 10, 16, 0, 6.29); g.fill();
    }
    reset(); animate(cv, draw);
  })();
})();
