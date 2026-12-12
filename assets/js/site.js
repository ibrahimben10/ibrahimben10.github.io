/* Ibrahim Ben Yakhlef · site behaviour: language, theme, navigation, reveals, depth,
   command palette, hidden terminal, cinematic mode, easter eggs, 3D loader. No dependencies.
   Contact details are read from the Contact section of the page, so they live in one place. */
(function () {
  "use strict";
  var root = document.documentElement;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = matchMedia("(pointer: fine)").matches;
  var isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function t(fr, en) { return root.lang === "fr" ? fr : en; }
  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function contact(id) { var el = document.getElementById(id); return el ? el.textContent.trim() : ""; }

  /* ---------- language ---------- */
  function setLang(l) {
    root.lang = l;
    $$(".lang button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.set === l); });
    var img = $(".portrait img"); if (img) img.alt = t("Portrait d’Ibrahim Ben Yakhlef", "Portrait of Ibrahim Ben Yakhlef");
    store("lang", l);
  }
  setLang(root.lang === "en" ? "en" : "fr");
  $$(".lang button").forEach(function (b) { b.addEventListener("click", function () { setLang(b.dataset.set); }); });

  /* ---------- theme (night / dawn) ---------- */
  function setTheme(th, save) {
    var go = function () { root.setAttribute("data-theme", th); };
    if (document.startViewTransition && !reduce) document.startViewTransition(go); else go();
    if (save) store("theme", th);
  }
  function toggleTheme() { setTheme(root.getAttribute("data-theme") === "dark" ? "light" : "dark", true); }
  $("#theme-toggle").addEventListener("click", toggleTheme);
  matchMedia("(prefers-color-scheme: light)").addEventListener("change", function (e) {
    var s = null; try { s = localStorage.getItem("theme"); } catch (err) {}
    if (!s) setTheme(e.matches ? "light" : "dark", false);
  });
  $$(".kbd-k").forEach(function (k) { k.textContent = isMac ? "⌘ K" : "Ctrl K"; });

  /* ---------- toast ---------- */
  var toastEl = $("#toast"), toastTimer;
  function toast(html, ms) {
    toastEl.innerHTML = html; toastEl.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, ms || 2600);
  }
  function copyText(text) {
    var ok = function () { toastEl.textContent = t("Copié : ", "Copied: ") + text; toast(toastEl.innerHTML); };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(ok, function () { toastEl.textContent = text; toast(toastEl.innerHTML); });
    else { toastEl.textContent = text; toast(toastEl.innerHTML); }
  }

  /* ---------- copy buttons ---------- */
  $$(".copy").forEach(function (btn) { btn.addEventListener("click", function () { copyText(contact(btn.dataset.copy)); }); });

  /* ---------- top bar, active section ---------- */
  var bar = $(".bar");
  var links = $$(".nav a");
  var targets = links.map(function (a) { return document.getElementById(a.hash.slice(1)); });
  var ticking = false;
  function onScroll() {
    ticking = false;
    bar.classList.toggle("scrolled", scrollY > 30);
    var cur = null;
    targets.forEach(function (sec, i) { if (sec && sec.getBoundingClientRect().top < innerHeight * 0.35) cur = i; });
    links.forEach(function (a, i) { if (i === cur) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    if (!reduce) journeyParallax();
  }
  addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });

  /* ---------- reveals ---------- */
  var revealObs = "IntersectionObserver" in window && !reduce ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); revealObs.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -8% 0px" }) : null;
  $$(".reveal").forEach(function (el) {
    if (!revealObs) { el.classList.add("in"); return; }
    var sib = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
    el.style.transitionDelay = Math.min(sib, 5) * 70 + "ms";
    revealObs.observe(el);
  });

  /* ---------- journey: big years drift, scene lights up ---------- */
  var scenes = $$(".scene");
  var sceneObs = "IntersectionObserver" in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) e.target.classList.add("in"); });
  }, { threshold: 0.4 }) : null;
  scenes.forEach(function (s) { if (sceneObs) sceneObs.observe(s); else s.classList.add("in"); });
  function journeyParallax() {
    scenes.forEach(function (s) {
      var r = s.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      var p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
      s.querySelector(".year").style.setProperty("--py", (p * -40).toFixed(1) + "px");
    });
  }

  /* ---------- depth: tilt cards and portrait with the pointer ---------- */
  if (finePointer && !reduce) {
    $$(".tilt").forEach(function (el) {
      var raf = 0;
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(function () {
          el.style.transform = "rotateY(" + (x * 9).toFixed(2) + "deg) rotateX(" + (-y * 9).toFixed(2) + "deg) translateZ(6px)";
        });
      });
      el.addEventListener("pointerleave", function () { cancelAnimationFrame(raf); el.style.transform = ""; });
    });
    var frame = $("#portrait-frame");
    if (frame) addEventListener("pointermove", function (e) {
      var x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
      frame.style.setProperty("--ry", (-8 + x * 10).toFixed(2) + "deg");
      frame.style.setProperty("--rx", (3 - y * 8).toFixed(2) + "deg");
    }, { passive: true });
  }

  /* ---------- builder: tool graph ---------- */
  (function net() {
    var svg = $("#net"); if (!svg) return;
    var N = [["Python", 212, 134], ["Ada", 43, 137], ["C", 147, 170], ["JavaScript", 220, 22], ["HTML/CSS", 297, 153], ["React", 326, 47],
      ["Algo", 121, 70], ["Signal", 180, 240], ["Arduino", 288, 213], ["Maths", 86, 182]];
    var E = [[0, 7], [0, 6], [1, 6], [2, 6], [3, 4], [3, 5], [4, 5], [7, 8], [0, 8], [6, 9], [7, 9], [3, 6], [1, 2], [0, 3]];
    var ns = "http://www.w3.org/2000/svg", ge = $("#net-edges"), gn = $("#net-nodes"), nodes = [];
    var lines = E.map(function (e) {
      var l = document.createElementNS(ns, "line");
      l.setAttribute("x1", N[e[0]][1]); l.setAttribute("y1", N[e[0]][2]); l.setAttribute("x2", N[e[1]][1]); l.setAttribute("y2", N[e[1]][2]);
      l.setAttribute("class", "edge"); ge.appendChild(l); return l;
    });
    N.forEach(function (n, i) {
      var g = document.createElementNS(ns, "g"); g.setAttribute("class", "node"); g.setAttribute("tabindex", "0");
      g.setAttribute("role", "img"); g.setAttribute("aria-label", n[0]);
      var w = Math.max(36, n[0].length * 7.2 + 20), h = 28;
      var r = document.createElementNS(ns, "rect");
      r.setAttribute("x", n[1] - w / 2); r.setAttribute("y", n[2] - h / 2); r.setAttribute("width", w); r.setAttribute("height", h); r.setAttribute("rx", h / 2);
      var tx = document.createElementNS(ns, "text"); tx.setAttribute("x", n[1]); tx.setAttribute("y", n[2] + 4); tx.textContent = n[0];
      g.appendChild(r); g.appendChild(tx); gn.appendChild(g); nodes.push(g);
      var on = function (v) {
        E.forEach(function (e, j) {
          var hit = e[0] === i || e[1] === i; lines[j].classList.toggle("hot", v && hit);
          if (hit) nodes[e[0] === i ? e[1] : e[0]] && nodes[e[0] === i ? e[1] : e[0]].classList.toggle("near", v);
        });
        g.classList.toggle("hot", v);
      };
      g.addEventListener("pointerenter", function () { on(true); }); g.addEventListener("pointerleave", function () { on(false); });
      g.addEventListener("focus", function () { on(true); }); g.addEventListener("blur", function () { on(false); });
    });
  })();

  /* ---------- cinematic mode ---------- */
  function cinema(force) {
    var on = typeof force === "boolean" ? force : !root.classList.contains("cinema");
    root.classList.toggle("cinema", on);
    window.dispatchEvent(new CustomEvent("cinema", { detail: on }));
    if (on) toast(t("Mode cinéma. <em>Échap</em> pour sortir.", "Cinematic mode. <em>Esc</em> to leave."));
  }

  /* ---------- command palette ---------- */
  var dlg = $("#palette"), input = $("#palette-input"), list = $("#palette-list"), sel = 0, shown = [];
  function go(id) { var el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); }
  var commands = [
    { fr: "Aller à : Univers", en: "Go to: Universe", run: function () { go("worlds"); } },
    { fr: "Aller à : Le Bâtisseur", en: "Go to: The Builder", run: function () { go("builder"); } },
    { fr: "Aller à : Le Penseur (Fourier)", en: "Go to: The Thinker (Fourier)", run: function () { go("thinker"); } },
    { fr: "Aller à : La bibliothèque", en: "Go to: The library", run: function () { go("reader"); } },
    { fr: "Aller à : Les séries", en: "Go to: The series", run: function () { go("stories"); } },
    { fr: "Aller à : Le Laboratoire", en: "Go to: The Laboratory", run: function () { go("lab"); } },
    { fr: "Aller à : L’Arcade", en: "Go to: The Arcade", run: function () { go("arcade"); } },
    { fr: "Aller à : Le Parcours", en: "Go to: The Journey", run: function () { go("journey"); } },
    { fr: "Aller à : Contact", en: "Go to: Contact", run: function () { go("contact"); } },
    { fr: "Ouvrir COLLE EXPRESS", en: "Open COLLE EXPRESS", hint: "↗", run: function () { open("https://colle-express.ibrahimben930.workers.dev/#colle", "_blank", "noopener"); } },
    { fr: "Jouer à Pocket Snake", en: "Play Pocket Snake", hint: "▶", run: function () { open("https://ibrahimben10.github.io/pocket-snake/", "_blank", "noopener"); } },
    { fr: "Jouer à Pocket Pac-Man", en: "Play Pocket Pac-Man", hint: "▶", run: function () { open("pocket-pacman/?v=2", "_blank", "noopener"); } },
    { fr: "Basculer nuit / jour", en: "Toggle night / day", run: toggleTheme },
    { fr: "Passer en anglais", en: "Switch to French", run: function () { setLang(root.lang === "fr" ? "en" : "fr"); } },
    { fr: "Mode cinéma", en: "Cinematic mode", run: function () { cinema(); } },
    { fr: "Ouvrir le terminal", en: "Open the terminal", hint: "`", run: function () { openTerminal(); } },
    { fr: "Télécharger le CV (FR)", en: "Download résumé (FR)", run: function () { location.href = "assets/cv-ibrahim-ben-yakhlef-fr.pdf"; } },
    { fr: "Télécharger le CV (EN)", en: "Download résumé (EN)", run: function () { location.href = "assets/resume-ibrahim-ben-yakhlef-en.pdf"; } },
    { fr: "Copier l’adresse e-mail", en: "Copy e-mail address", run: function () { copyText(contact("c-mail")); } }
  ];
  function norm(s) { return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  function render() {
    var q = norm(input.value.trim());
    shown = commands.filter(function (c) { return !q || norm(c.fr + " " + c.en).indexOf(q) >= 0; });
    sel = Math.min(sel, Math.max(shown.length - 1, 0));
    list.innerHTML = "";
    if (!shown.length) { var li = document.createElement("li"); li.textContent = t("Aucune commande. Essaie « terminal ».", "No command. Try “terminal”."); list.appendChild(li); return; }
    shown.forEach(function (c, i) {
      var li = document.createElement("li"); li.setAttribute("role", "option"); li.id = "pc-" + i;
      li.setAttribute("aria-selected", i === sel);
      li.innerHTML = "<span></span><small></small>";
      li.firstChild.textContent = t(c.fr, c.en); li.lastChild.textContent = c.hint || "";
      li.addEventListener("click", function () { runCmd(c); });
      li.addEventListener("pointermove", function () { if (sel !== i) { sel = i; mark(); } });
      list.appendChild(li);
    });
    input.setAttribute("aria-activedescendant", "pc-" + sel);
  }
  function mark() { $$("li", list).forEach(function (li, i) { li.setAttribute("aria-selected", i === sel); }); input.setAttribute("aria-activedescendant", "pc-" + sel); var a = $("#pc-" + sel); if (a) a.scrollIntoView({ block: "nearest" }); }
  function runCmd(c) { dlg.close(); setTimeout(c.run, 30); }
  function openPalette() { if (dlg.open) return; input.value = ""; sel = 0; input.placeholder = t("Où veux-tu aller ?", "Where do you want to go?"); render(); dlg.showModal(); input.focus(); }
  input.addEventListener("input", function () { sel = 0; render(); });
  input.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown") { e.preventDefault(); sel = (sel + 1) % Math.max(shown.length, 1); mark(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); sel = (sel - 1 + shown.length) % Math.max(shown.length, 1); mark(); }
    else if (e.key === "Enter" && shown[sel]) { e.preventDefault(); runCmd(shown[sel]); }
  });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });

  /* ---------- hidden terminal ---------- */
  var tdlg = $("#terminal"), tout = $("#t-out"), tin = $("#t-in"), hist = [], hpos = 0;
  function print(s, cls) { var sp = document.createElement("span"); if (cls) sp.className = cls; sp.textContent = s + "\n"; tout.appendChild(sp); tout.scrollTop = tout.scrollHeight; }
  function fib(n) { var a = 0n, b = 1n; for (var i = 0; i < n; i++) { var c = a + b; a = b; b = c; } return a.toString(); }
  function primes(n) { var out = [], k = 2; while (out.length < n) { var p = true; for (var d = 2; d * d <= k; d++) if (k % d === 0) { p = false; break; } if (p) out.push(k); k++; } return out.join(" "); }
  var tc = {
    help: function () { return t(
      "commandes : whoami, ls, cat <fichier>, open <projet>, worlds, fib <n>, primes <n>, euler, theme, lang <fr|en>, cinema, date, clear, exit",
      "commands: whoami, ls, cat <file>, open <project>, worlds, fib <n>, primes <n>, euler, theme, lang <fr|en>, cinema, date, clear, exit"); },
    whoami: function () { return t("Ibrahim Ben Yakhlef · élève-ingénieur, Sciences du Numérique, ENSEEIHT (N7), Toulouse.",
      "Ibrahim Ben Yakhlef · engineering student, Sciences du Numérique, ENSEEIHT (N7), Toulouse."); },
    ls: function () { return "about.txt  projects/  arcade/  journey.log  contact.txt"; },
    cat: function (a) {
      var f = a[0] || "";
      if (f === "about.txt") return t("Je pense en algorithmes, je vois de la beauté dans les équations, et je découvre des mondes à travers les histoires.", "I think in algorithms, see beauty in equations, and discover worlds through stories.");
      if (f === "journey.log") return t("2023 Bac Sciences Maths (Très Bien) · 2024 CPGE, Oujda · 2026 ENSEEIHT, Toulouse", "2023 Bac Mathematical Sciences (Très Bien) · 2024 CPGE, Oujda · 2026 ENSEEIHT, Toulouse");
      if (f === "contact.txt") return contact("c-mail") + " · " + contact("c-tel");
      if (f.indexOf("projects") === 0) return "colle-express  ecg-hrv  ada-guess";
      if (f.indexOf("arcade") === 0) return "pocket-snake  pocket-pacman";
      return t("cat: " + f + ": fichier introuvable", "cat: " + f + ": no such file");
    },
    open: function (a) {
      var map = { "colle-express": "https://colle-express.ibrahimben930.workers.dev/#colle", "pocket-snake": "https://ibrahimben10.github.io/pocket-snake/", "pocket-pacman": "pocket-pacman/?v=2" };
      var sec = { "ecg-hrv": "ecg", "ada-guess": "ada", projects: "lab", arcade: "arcade", journey: "journey" };
      var k = a[0] || "";
      if (map[k]) { open(map[k], "_blank", "noopener"); return t("ouverture de ", "opening ") + k + "…"; }
      if (sec[k]) { tdlg.close(); go(sec[k]); return ""; }
      return t("open : essaie colle-express, pocket-snake, pocket-pacman, ecg-hrv, ada-guess", "open: try colle-express, pocket-snake, pocket-pacman, ecg-hrv, ada-guess");
    },
    worlds: function () { return t("le Bâtisseur · le Penseur · l’Esprit curieux · le Conteur", "the Builder · the Thinker · the Curious Mind · the Storyteller"); },
    fib: function (a) { var n = Math.max(0, Math.min(300, parseInt(a[0], 10) || 10)); return "F(" + n + ") = " + fib(n); },
    primes: function (a) { var n = Math.max(1, Math.min(200, parseInt(a[0], 10) || 10)); return primes(n); },
    euler: function () { window.dispatchEvent(new CustomEvent("euler")); return "e^(iπ) + 1 = 0   " + t("· cinq constantes, une seule ligne.", "· five constants, one line."); },
    theme: function () { toggleTheme(); return t("thème : ", "theme: ") + (root.getAttribute("data-theme") === "dark" ? "light" : "dark"); },
    lang: function (a) { var l = a[0] === "en" ? "en" : "fr"; setLang(l); return l === "fr" ? "langue : français" : "language: English"; },
    cinema: function () { tdlg.close(); cinema(true); return ""; },
    date: function () { return new Date().toLocaleString(root.lang === "fr" ? "fr-FR" : "en-GB"); },
    sudo: function () { return t("Permission refusée. Même root doit fournir une preuve.", "Permission denied. Even root has to provide a proof."); },
    "42": function () { return t("La réponse, oui. Mais quelle était la question ?", "The answer, yes. But what was the question?"); },
    clear: function () { tout.textContent = ""; return ""; },
    exit: function () { tdlg.close(); return ""; }
  };
  function openTerminal() {
    if (tdlg.open) return;
    if (!tout.textContent) print(t("Bienvenue. Tape « help ».", "Welcome. Type “help”."), "c");
    tdlg.showModal(); tin.focus();
  }
  $("#t-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var line = tin.value.trim(); tin.value = ""; if (!line) return;
    hist.push(line); hpos = hist.length;
    print("$ " + line, "p");
    var parts = line.split(/\s+/), cmd = parts[0].toLowerCase(), fn = Object.prototype.hasOwnProperty.call(tc, cmd) ? tc[cmd] : null;
    var out = fn ? fn(parts.slice(1)) : t(cmd + " : commande introuvable. Tape « help ».", cmd + ": command not found. Type “help”.");
    if (out) print(out);
  });
  tin.addEventListener("keydown", function (e) {
    if (e.key === "ArrowUp" && hpos > 0) { hpos--; tin.value = hist[hpos]; e.preventDefault(); }
    if (e.key === "ArrowDown") { hpos = Math.min(hist.length, hpos + 1); tin.value = hist[hpos] || ""; e.preventDefault(); }
  });
  tdlg.addEventListener("click", function (e) { if (e.target === tdlg) tdlg.close(); });

  /* ---------- buttons wired to commands ---------- */
  $$("[data-cmd]").forEach(function (b) {
    b.addEventListener("click", function () { var c = b.dataset.cmd; if (c === "palette") openPalette(); if (c === "cinema") cinema(); if (c === "terminal") openTerminal(); });
  });

  /* ---------- keyboard: palette, terminal, cinema exit, Konami ---------- */
  var konami = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a"], kpos = 0;
  addEventListener("keydown", function (e) {
    var typing = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName || "") || e.target.isContentEditable;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); if (dlg.open) dlg.close(); else openPalette(); return; }
    if (e.key === "Escape" && root.classList.contains("cinema") && !dlg.open && !tdlg.open) { cinema(false); return; }
    if (typing) return;
    if (e.key === "`" || e.key === "²") { e.preventDefault(); openTerminal(); return; }
    var k = e.key.toLowerCase();
    kpos = k === konami[kpos] ? kpos + 1 : (k === konami[0] ? 1 : 0);
    if (kpos === konami.length) {
      kpos = 0;
      window.dispatchEvent(new CustomEvent("euler"));
      toast("<em>e<sup>iπ</sup> + 1 = 0</em> · " + t("tu as trouvé l’identité d’Euler.", "you found Euler’s identity."), 4000);
    }
  });

  /* brand: five quick clicks, a small secret */
  var clicks = 0, ctimer;
  $(".brand").addEventListener("click", function () {
    clicks++; clearTimeout(ctimer); ctimer = setTimeout(function () { clicks = 0; }, 900);
    if (clicks === 5) { clicks = 0; toast(t("Cinq clics. Le cinquième nombre premier est 11. Le prochain secret est dans le terminal : touche `", "Five clicks. The fifth prime is 11. The next secret lives in the terminal: press `"), 4200); }
  });

  /* ---------- 3D hero: lazy, only where it will run well ---------- */
  (function load3d() {
    var hero = $(".hero"); if (!hero) return;
    var conn = navigator.connection || {};
    if (conn.saveData || /2g/.test(conn.effectiveType || "")) return;
    if (navigator.deviceMemory && navigator.deviceMemory < 2) return;
    var c = document.createElement("canvas");
    if (!(c.getContext("webgl2") || c.getContext("webgl"))) return;
    function go3d() { var s = document.createElement("script"); s.type = "module"; s.src = "assets/manga.min.js"; document.body.appendChild(s); }
    if (document.readyState === "complete") setTimeout(go3d, 120); else addEventListener("load", function () { setTimeout(go3d, 120); });
  })();
})();
