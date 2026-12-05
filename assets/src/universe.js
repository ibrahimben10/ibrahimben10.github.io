// Hero universe: a breathing wireframe surface z = f(x, y, t), slowly turning polyhedra,
// a Lorenz attractor drawn as one luminous curve, and a field of stars.
// Lines and points only, no lights: cheap to render, crisp at any size.
// Built into assets/universe.min.js (see README). Loaded after the page by assets/js/site.js.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, BufferGeometry, BufferAttribute, Float32BufferAttribute,
  LineSegments, Line, Points, ShaderMaterial, LineBasicMaterial, EdgesGeometry, IcosahedronGeometry,
  DodecahedronGeometry, OctahedronGeometry, TetrahedronGeometry, Color, Vector2, MathUtils, Timer, AdditiveBlending, NormalBlending
} from "three";

const hero = document.querySelector(".hero");
const root = document.documentElement;
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const small = matchMedia("(max-width: 760px)").matches;

let renderer = null;
const canvas = document.createElement("canvas");
canvas.className = "universe";
canvas.setAttribute("aria-hidden", "true");
try { renderer = new WebGLRenderer({ canvas, antialias: !small, alpha: true, powerPreference: small ? "low-power" : "high-performance" }); }
catch (e) { renderer = null; }
if (renderer && hero) build();

function build() {
  hero.prepend(canvas);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.3 : 1.75));
  renderer.setClearColor(0x000000, 0);
  const scene = new Scene();
  const camera = new PerspectiveCamera(42, 1, 0.1, 120);
  const world = new Group();
  scene.add(world);

  // ---------- palette from CSS ----------
  const col = { line: new Color(), cyan: new Color(), amber: new Color(), star: new Color() };
  let light = false;
  const mats = [];
  function css(n) { return getComputedStyle(root).getPropertyValue(n).trim(); }
  function readTheme() {
    light = root.getAttribute("data-theme") === "light";
    col.line.set(css("--line2") || "#2C3760");
    col.cyan.set(css("--cyan") || "#7CD4E8");
    col.amber.set(css("--amber") || "#E9B872");
    col.star.set(light ? css("--soft") : css("--paper"));
    mats.forEach((m) => m.userData.apply && m.userData.apply());
    if (still) render();
  }

  // ---------- 1. mathematical surface ----------
  const NX = small ? 34 : 56, NZ = small ? 22 : 34, SX = 26, SZ = 16;
  const verts = [];
  const seg = (a, b) => verts.push(a[0], 0, a[1], b[0], 0, b[1]);
  for (let j = 0; j <= NZ; j++) for (let i = 0; i < NX; i++) {
    const x0 = (i / NX - 0.5) * SX, x1 = ((i + 1) / NX - 0.5) * SX, z = (j / NZ - 0.5) * SZ;
    seg([x0, z], [x1, z]);
  }
  for (let i = 0; i <= NX; i++) for (let j = 0; j < NZ; j++) {
    const x = (i / NX - 0.5) * SX, z0 = (j / NZ - 0.5) * SZ, z1 = ((j + 1) / NZ - 0.5) * SZ;
    seg([x, z0], [x, z1]);
  }
  const surfGeo = new BufferGeometry();
  surfGeo.setAttribute("position", new Float32BufferAttribute(verts, 3));
  const surfUni = { uTime: { value: 0 }, uLine: { value: col.line }, uHot: { value: col.cyan }, uAlpha: { value: 0.7 }, uPulse: { value: 0 } };
  const surfMat = new ShaderMaterial({
    uniforms: surfUni, transparent: true, depthWrite: false,
    vertexShader: /* glsl */`
      uniform float uTime, uPulse;
      varying float vH, vD;
      float f(vec2 p, float t){
        return 0.55 * sin(0.55 * p.x + t * 0.45) * cos(0.6 * p.y - t * 0.3)
             + 0.28 * sin(0.9 * length(p) - t * 0.9)
             + uPulse * 1.2 * exp(-dot(p, p) * 0.05) * sin(2.2 * length(p) - t * 6.0);
      }
      void main(){
        vec3 p = position;
        p.y = f(p.xz, uTime);
        vH = p.y;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vD = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uLine, uHot; uniform float uAlpha;
      varying float vH, vD;
      void main(){
        float hot = smoothstep(0.25, 0.85, vH);
        float fade = smoothstep(30.0, 9.0, vD) * smoothstep(2.0, 5.0, vD);
        gl_FragColor = vec4(mix(uLine, uHot, hot), uAlpha * fade * (0.45 + 0.55 * hot));
        #include <colorspace_fragment>
      }`
  });
  surfMat.userData.apply = () => { surfUni.uLine.value = col.line; surfUni.uHot.value = col.cyan; surfUni.uAlpha.value = light ? 0.55 : 0.75; surfMat.blending = light ? NormalBlending : AdditiveBlending; };
  mats.push(surfMat);
  const surface = new LineSegments(surfGeo, surfMat);
  surface.position.set(0, small ? -7.5 : -3.5, -4);
  surface.frustumCulled = false;
  world.add(surface);

  // ---------- 2. polyhedra ----------
  const solids = [];
  const solidDefs = small
    ? [[new IcosahedronGeometry(0.7), [2.7, 5.6, -4], "amber"], [new OctahedronGeometry(0.42), [3.1, 2.4, -3], "cyan"]]
    : [[new IcosahedronGeometry(1.1), [6.6, 3.0, -3.5], "amber"], [new DodecahedronGeometry(0.85), [-10.6, -3.0, -6], "cyan"],
       [new OctahedronGeometry(0.62), [1.4, 4.3, -8], "cyan"], [new TetrahedronGeometry(0.6), [7.4, -1.6, -2.8], "amber"]];
  solidDefs.forEach(([geo, p, c], i) => {
    const m = new LineBasicMaterial({ transparent: true, depthWrite: false });
    m.userData.apply = () => { m.color = col[c]; m.opacity = light ? 0.75 : 0.9; m.blending = light ? NormalBlending : AdditiveBlending; };
    mats.push(m);
    const mesh = new LineSegments(new EdgesGeometry(geo), m);
    mesh.position.set(...p);
    mesh.userData = { base: new Vector2(p[0], p[1]), spin: 0.12 + i * 0.05, phase: i * 1.7, depth: -p[2] };
    world.add(mesh); solids.push(mesh);
  });

  // ---------- 3. Lorenz attractor ----------
  const LN = small ? 2600 : 6000;
  const lp = new Float32Array(LN * 3), lc = new Float32Array(LN * 3);
  let x = 0.1, y = 0, z = 0;
  const s = 10, r = 28, b = 8 / 3, dt = 0.0075;
  for (let i = 0; i < 400; i++) { const dx = s * (y - x), dy = x * (r - z) - y, dz = x * y - b * z; x += dx * dt; y += dy * dt; z += dz * dt; }
  for (let i = 0; i < LN; i++) {
    const dx = s * (y - x), dy = x * (r - z) - y, dz = x * y - b * z;
    x += dx * dt; y += dy * dt; z += dz * dt;
    lp[i * 3] = x * 0.075; lp[i * 3 + 1] = (z - 25) * 0.075; lp[i * 3 + 2] = y * 0.075;
  }
  const lgeo = new BufferGeometry();
  lgeo.setAttribute("position", new BufferAttribute(lp, 3));
  lgeo.setAttribute("color", new BufferAttribute(lc, 3));
  const lmat = new LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false });
  lmat.userData.apply = () => {
    const a = col.cyan, bb = col.amber;
    for (let i = 0; i < LN; i++) { const k = i / LN; lc[i * 3] = a.r + (bb.r - a.r) * k; lc[i * 3 + 1] = a.g + (bb.g - a.g) * k; lc[i * 3 + 2] = a.b + (bb.b - a.b) * k; }
    lgeo.attributes.color.needsUpdate = true;
    lmat.opacity = light ? 0.5 : 0.6; lmat.blending = light ? NormalBlending : AdditiveBlending;
  };
  mats.push(lmat);
  const lorenz = new Line(lgeo, lmat);
  lorenz.position.set(small ? 3.4 : 6.3, small ? 4.6 : 0.4, small ? -8 : -9.5);
  lorenz.scale.setScalar(small ? 1.1 : 3.0);
  lorenz.rotation.set(small ? 0.2 : 0.05, small ? -0.5 : 0, small ? 0.1 : 0);
  lgeo.setDrawRange(0, still ? LN : 0);
  world.add(lorenz);

  // ---------- 4. stars ----------
  const SN = small ? 500 : 1300, sp = new Float32Array(SN * 3), ss = new Float32Array(SN);
  for (let i = 0; i < SN; i++) {
    const R = 18 + Math.random() * 30, th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
    sp[i * 3] = R * Math.sin(ph) * Math.cos(th); sp[i * 3 + 1] = R * Math.cos(ph) * 0.6 + 4; sp[i * 3 + 2] = -Math.abs(R * Math.sin(ph) * Math.sin(th)) - 4;
    ss[i] = Math.random();
  }
  const sgeo = new BufferGeometry();
  sgeo.setAttribute("position", new BufferAttribute(sp, 3));
  sgeo.setAttribute("aSeed", new BufferAttribute(ss, 1));
  const starUni = { uTime: { value: 0 }, uColor: { value: col.star }, uPx: { value: renderer.getPixelRatio() }, uAlpha: { value: 1 } };
  const smat = new ShaderMaterial({
    uniforms: starUni, transparent: true, depthWrite: false,
    vertexShader: /* glsl */`
      uniform float uTime, uPx; attribute float aSeed; varying float vA;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uPx * (0.9 + 1.6 * aSeed);
        vA = 0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * (0.6 + aSeed * 1.4) + aSeed * 40.0));
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uColor; uniform float uAlpha; varying float vA;
      void main(){
        vec2 d = gl_PointCoord - 0.5; if (dot(d, d) > 0.25) discard;
        gl_FragColor = vec4(uColor, vA * uAlpha);
        #include <colorspace_fragment>
      }`
  });
  smat.userData.apply = () => { starUni.uColor.value = col.star; starUni.uAlpha.value = light ? 0.35 : 0.9; smat.blending = light ? NormalBlending : AdditiveBlending; };
  mats.push(smat);
  const stars = new Points(sgeo, smat);
  stars.frustumCulled = false;
  scene.add(stars);

  readTheme();
  new MutationObserver(readTheme).observe(root, { attributes: true, attributeFilter: ["data-theme"] });

  // ---------- camera, pointer, scroll ----------
  const pointer = new Vector2(), eased = new Vector2();
  let scrollP = 0, easedScroll = 0, cinema = false;
  if (!still) {
    addEventListener("pointermove", (e) => pointer.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5), { passive: true });
    addEventListener("scroll", () => { scrollP = Math.min(1, scrollY / Math.max(1, hero.offsetHeight)); }, { passive: true });
    addEventListener("cinema", (e) => { cinema = e.detail; });
  }
  let pulse = 0;
  addEventListener("euler", () => { pulse = 1; });

  function place() {
    camera.position.set(eased.x * 1.6, 1.2 - eased.y * 0.8 + easedScroll * 1.4, (small ? 13 : 11) + easedScroll * 4);
    camera.lookAt(0, 0.2 - easedScroll * 1.2, -5);
    world.rotation.y = eased.x * 0.12;
  }
  function resize() {
    const w = hero.clientWidth, h = hero.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 0.8 ? 55 : 42;
    camera.updateProjectionMatrix();
    place();
    if (still) render();
  }
  function render() { renderer.render(scene, camera); }
  new ResizeObserver(resize).observe(hero);
  resize();
  hero.classList.add("is-3d");

  let time = 2.0;
  function update(dt) {
    time += dt * (cinema ? 0.6 : 1);
    eased.x = MathUtils.damp(eased.x, pointer.x, 2.2, dt); eased.y = MathUtils.damp(eased.y, pointer.y, 2.2, dt);
    easedScroll = MathUtils.damp(easedScroll, scrollP, 4, dt);
    pulse = Math.max(0, pulse - dt * 0.35);
    surfUni.uTime.value = time; surfUni.uPulse.value = pulse; starUni.uTime.value = time;
    solids.forEach((m) => {
      const u = m.userData, k = 1 + pulse * 6;
      m.rotation.x += dt * u.spin * 0.7 * k; m.rotation.y += dt * u.spin * k;
      m.position.x = u.base.x - eased.x * u.depth * 0.18;
      m.position.y = u.base.y + Math.sin(time * 0.5 + u.phase) * 0.22 + eased.y * u.depth * 0.1;
    });
    lorenz.rotation.y = Math.sin(time * 0.12) * 0.5 + pulse * 3;
    const drawn = lgeo.drawRange.count;
    if (drawn < LN) lgeo.setDrawRange(0, Math.min(LN, drawn + Math.ceil(dt * LN / 5)));
    stars.rotation.y += dt * 0.004;
    place();
  }

  if (still) { update(0); lgeo.setDrawRange(0, LN); render(); return; }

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
