// Hero scene: manga panels flying through the cover.
// Every panel is a flat plane whose picture is drawn in code on a canvas: an ink border,
// then speed lines, screentone, a sound effect, a sine wave, a heartbeat, a graph or code.
// Cover flats (red, yellow, blue) fill some panels; the rest are paper. Nothing is copied
// from an existing manga: these are generic panel motifs.
// Built into assets/manga.min.js (see README). Loaded after the page by assets/js/site.js.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, PlaneGeometry, Mesh, MeshBasicMaterial,
  CanvasTexture, SRGBColorSpace, Vector2, MathUtils, Timer
} from "three";

const hero = document.querySelector(".hero");
const root = document.documentElement;
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const small = matchMedia("(max-width: 860px)").matches;

let renderer = null;
const canvas = document.createElement("canvas");
canvas.className = "panels3d";
canvas.setAttribute("aria-hidden", "true");
try { renderer = new WebGLRenderer({ canvas, antialias: !small, alpha: true, powerPreference: small ? "low-power" : "high-performance" }); }
catch (e) { renderer = null; }
if (renderer && hero) start();

async function start() {
  try { await Promise.all([document.fonts.load('400 120px "Dela Gothic One"'), document.fonts.load('400 120px "Dela SFX"')]); } catch (e) { /* draw with fallbacks */ }
  build();
}

// a small seeded random, so the page looks the same on every visit
function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

const MOTIFS = ["burst", "sfx", "wave", "tone", "ecg", "graph", "code", "burst", "sfx", "sum", "tone", "wave", "sfx", "graph", "code", "burst"];
const SFX = ["ドン", "ゴゴゴ", "バーン", "シュッ", "ドドド"];

function build() {
  hero.prepend(canvas);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.25 : 2));
  renderer.setClearColor(0x000000, 0);
  const scene = new Scene();
  const camera = new PerspectiveCamera(40, 1, 0.1, 100);
  const group = new Group();
  scene.add(group);

  const css = (n) => getComputedStyle(root).getPropertyValue(n).trim();
  let pal = {};
  function readPalette() {
    pal = { paper: css("--surface") || "#FFFDF8", ink: css("--stroke") || "#141218", red: css("--red") || "#D52D22", yellow: css("--yellow") || "#F5C518", blue: css("--blue") || "#1F5FD1", flatInk: css("--flat-ink") || "#141218" };
  }

  // ---------- draw one panel picture ----------
  function draw(ctx, W, H, motif, fill, r) {
    const ink = fill === "paper" ? pal.ink : pal.flatInk;
    ctx.fillStyle = fill === "paper" ? pal.paper : pal[fill];
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineCap = "round";
    const cx = W * (0.35 + r() * 0.3), cy = H * (0.35 + r() * 0.3);
    if (motif === "burst" || motif === "sfx") {
      // speed lines converging on a focus point
      const n = 90;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + r() * 0.04;
        const inner = Math.min(W, H) * (0.16 + r() * 0.12), outer = Math.hypot(W, H);
        const w = 1.5 + r() * 5;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a - 0.012) * outer, cy + Math.sin(a - 0.012) * outer);
        ctx.lineTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
        ctx.lineTo(cx + Math.cos(a + 0.012) * outer, cy + Math.sin(a + 0.012) * outer);
        ctx.globalAlpha = 0.85; ctx.lineWidth = w * 0.2; ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    if (motif === "sfx") {
      const word = SFX[Math.floor(r() * SFX.length)];
      ctx.translate(W / 2, H / 2); ctx.rotate(-0.18 + r() * 0.36);
      let size = Math.min(W / (word.length * 0.95), H * 0.62);
      ctx.font = `400 ${size}px "Dela SFX", "Dela Gothic One", sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.lineJoin = "round"; ctx.lineWidth = size * 0.16;
      ctx.strokeStyle = fill === "paper" ? pal.paper : pal[fill];
      ctx.strokeText(word, 0, 0);
      ctx.fillStyle = fill === "paper" ? pal.red : ink;
      ctx.fillText(word, 0, 0);
      ctx.lineWidth = size * 0.035; ctx.strokeStyle = ink; ctx.strokeText(word, 0, 0);
    }
    if (motif === "tone") {
      // screentone: dots growing toward one corner
      const s = 16;
      for (let y = s / 2; y < H; y += s) for (let x = s / 2 + ((y / s) % 2) * s / 2; x < W; x += s) {
        const k = Math.max(0, 1 - Math.hypot(x - W, y - H * 0.2) / (Math.hypot(W, H) * 0.95));
        const rad = s * 0.48 * k;
        if (rad > 0.6) { ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill(); }
      }
      ctx.font = `400 ${H * 0.2}px "Dela Gothic One", sans-serif`;
      ctx.textBaseline = "alphabetic";
      ctx.fillText("f(x)", W * 0.1, H * 0.86);
    }
    if (motif === "wave" || motif === "sum") {
      ctx.lineWidth = 7; ctx.beginPath();
      for (let x = 0; x <= W; x += 4) {
        const t = x / W * Math.PI * 4;
        const y = H * 0.55 + (Math.sin(t) + Math.sin(3 * t) / 3 + Math.sin(5 * t) / 5) * H * 0.16;
        x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
      ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, H * 0.55); ctx.lineTo(W, H * 0.55); ctx.stroke();
      if (motif === "sum") {
        ctx.font = `400 ${H * 0.34}px "Dela Gothic One", sans-serif`;
        ctx.fillText("Σ", W * 0.08, H * 0.38);
      }
    }
    if (motif === "ecg") {
      ctx.lineWidth = 8; ctx.lineJoin = "round"; ctx.beginPath();
      const base = H * 0.6, beat = W / 2.2;
      for (let x = 0; x <= W; x += 3) {
        const p = (x % beat) / beat;
        let y = base;
        if (p > 0.32 && p < 0.36) y = base + (p - 0.32) / 0.04 * H * 0.08;
        else if (p >= 0.36 && p < 0.41) y = base + H * 0.08 - (p - 0.36) / 0.05 * H * 0.5;
        else if (p >= 0.41 && p < 0.46) y = base - H * 0.42 + (p - 0.41) / 0.05 * H * 0.5;
        else if (p > 0.6 && p < 0.74) y = base - Math.sin((p - 0.6) / 0.14 * Math.PI) * H * 0.09;
        x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
    if (motif === "graph") {
      const pts = [];
      for (let i = 0; i < 7; i++) pts.push([W * (0.15 + r() * 0.7), H * (0.15 + r() * 0.7)]);
      ctx.lineWidth = 4;
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) if (r() < 0.38) {
        ctx.beginPath(); ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[j][0], pts[j][1]); ctx.stroke();
      }
      pts.forEach(([x, y], i) => {
        ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2);
        ctx.fillStyle = i === 0 ? pal.yellow : (fill === "paper" ? pal.paper : pal[fill]); ctx.fill();
        ctx.lineWidth = 5; ctx.stroke();
      });
      ctx.fillStyle = ink;
    }
    if (motif === "code") {
      ctx.font = `400 ${H * 0.42}px "Dela Gothic One", sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(r() < 0.5 ? "{ }" : "</>", W / 2, H * 0.5);
    }
    ctx.restore();
    // the ink border of the panel
    const b = Math.round(Math.min(W, H) * 0.035) + 6;
    ctx.lineWidth = b; ctx.strokeStyle = pal.ink;
    ctx.strokeRect(b / 2, b / 2, W - b, H - b);
  }

  // ---------- build the panels ----------
  const r = rng(77);
  const count = small ? 7 : 16;
  const panels = [];
  const fills = ["paper", "red", "paper", "yellow", "paper", "blue"];
  for (let i = 0; i < count; i++) {
    const aspect = [0.7, 1, 1.35, 1.6, 0.8][Math.floor(r() * 5)];
    const h = 1.2 + r() * 1.3, w = h * aspect;
    const W = small ? 384 : 512, H = Math.round(W / aspect);
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const tex = new CanvasTexture(cv);
    tex.colorSpace = SRGBColorSpace;
    tex.anisotropy = 4;
    const mat = new MeshBasicMaterial({ map: tex, transparent: true });
    const mesh = new Mesh(new PlaneGeometry(w, h), mat);
    const u = mesh.userData;
    u.cv = cv; u.tex = tex; u.motif = MOTIFS[i % MOTIFS.length]; u.fill = fills[Math.floor(r() * fills.length)];
    u.seed = Math.floor(r() * 1e6);
    // depth layers: x spread wider the further a panel is
    u.z = -2 - r() * 9;
    const hw = Math.tan(MathUtils.degToRad(small ? 29 : 20)) * (10 - u.z) * (small ? 0.5 : 1.6);
    u.x = small ? (r() - 0.5) * 2 * hw : hw * (0.02 + r() * 0.98);
    u.y = (r() - 0.5) * 12;
    u.speed = 0.25 + r() * 0.35;
    u.rx = (r() - 0.5) * 0.7; u.ry = (r() - 0.5) * 0.9; u.rz = (r() - 0.5) * 0.5;
    u.wob = 0.3 + r() * 0.5; u.phase = r() * 10;
    u.delay = i * 0.06;
    group.add(mesh);
    panels.push(mesh);
  }
  function paint() {
    readPalette();
    panels.forEach((m) => {
      const u = m.userData, ctx = u.cv.getContext("2d");
      ctx.clearRect(0, 0, u.cv.width, u.cv.height);
      draw(ctx, u.cv.width, u.cv.height, u.motif, u.fill, rng(u.seed));
      u.tex.needsUpdate = true;
    });
    if (still) render();
  }
  paint();
  new MutationObserver(paint).observe(root, { attributes: true, attributeFilter: ["data-theme"] });

  // ---------- camera, pointer, scroll ----------
  const pointer = new Vector2(), eased = new Vector2();
  let scrollP = 0, easedScroll = 0, cinema = false, pulse = 0;
  if (!still) {
    addEventListener("pointermove", (e) => pointer.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5), { passive: true });
    addEventListener("scroll", () => { scrollP = Math.min(1, scrollY / Math.max(1, hero.offsetHeight)); }, { passive: true });
    addEventListener("cinema", (e) => { cinema = e.detail; });
  }
  addEventListener("euler", () => { pulse = 1; });

  function resize() {
    const w = canvas.clientWidth || hero.clientWidth, h = canvas.clientHeight || hero.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 0.8 ? 58 : 40;
    camera.updateProjectionMatrix();
    if (still) render();
  }
  function render() { renderer.render(scene, camera); }
  new ResizeObserver(resize).observe(hero);
  resize();
  hero.classList.add("is-3d");

  let time = still ? 6 : 0;
  const span = 12; // vertical loop height
  function update(dt) {
    time += dt * (cinema ? 0.5 : 1);
    eased.x = MathUtils.damp(eased.x, pointer.x, 2.4, dt); eased.y = MathUtils.damp(eased.y, pointer.y, 2.4, dt);
    easedScroll = MathUtils.damp(easedScroll, scrollP, 5, dt);
    pulse = Math.max(0, pulse - dt * 0.4);
    panels.forEach((m) => {
      const u = m.userData;
      // entrance: each panel flies in from deep behind, once
      const e = still ? 1 : MathUtils.clamp((time - u.delay) / 1.1, 0, 1);
      const k = 1 - Math.pow(1 - e, 4);
      let y = u.y + time * u.speed * (1 + pulse * 8);
      y = ((y + span / 2) % span + span) % span - span / 2;
      const depth = -u.z / 11;
      m.position.set(u.x - eased.x * depth * 1.6, y + eased.y * depth * 0.8, u.z - (1 - k) * 18);
      m.rotation.set(u.rx + Math.sin(time * u.wob + u.phase) * 0.12, u.ry + Math.cos(time * u.wob * 0.8 + u.phase) * 0.16, u.rz + Math.sin(time * 0.3 + u.phase) * 0.05);
      m.material.opacity = k;
    });
    group.rotation.y = eased.x * 0.1;
    camera.position.set(0, -easedScroll * 2, 10 + easedScroll * 3);
    camera.lookAt(0, -easedScroll * 2.4, 0);
  }

  if (still) { update(0); render(); return; }

  const timer = new Timer();
  timer.connect(document);
  function frame() { timer.update(); update(Math.min(timer.getDelta(), 0.05)); render(); }
  let running = false;
  new IntersectionObserver(([en]) => {
    if (en.isIntersecting && !running) { running = true; renderer.setAnimationLoop(frame); }
    else if (!en.isIntersecting && running) { running = false; renderer.setAnimationLoop(null); }
  }).observe(hero);

  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault(); renderer.setAnimationLoop(null); hero.classList.remove("is-3d"); canvas.remove();
  });
}
