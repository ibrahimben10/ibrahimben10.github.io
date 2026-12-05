// Hero 3D: a field of points, crossed by heartbeats (the TIPE's ECG signal), seen at a low angle.
// Progressive enhancement: the page works without it, and the 2D ECG line stays as the fallback.
// Skipped when WebGL is missing or the user asks to save data. With reduced motion: one still frame.
import { BufferAttribute, BufferGeometry, Color, MathUtils, PerspectiveCamera, Points, Scene, ShaderMaterial, Timer, Vector2, Vector3, WebGLRenderer } from "three";

const hero = document.querySelector(".hero");
const canvas = document.createElement("canvas");
canvas.className = "signal3d";
canvas.setAttribute("aria-hidden", "true");

let renderer;
try {
  renderer = new WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "low-power" });
} catch (e) {
  renderer = null;
}

if (renderer && hero) start();

function start() {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = matchMedia("(max-width: 760px)").matches;
  hero.prepend(canvas);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : 1.75));
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const camera = new PerspectiveCamera(38, 1, 0.1, 80);
  const lookAt = new Vector3(1.5, 2.6, -4);

  // Grid of points on the x/z plane; the vertex shader lifts them.
  const COLS = small ? 110 : 190, ROWS = small ? 34 : 50;
  const W = 46, D = 22;
  const pos = new Float32Array(COLS * ROWS * 3);
  const seed = new Float32Array(COLS * ROWS);
  let i = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      pos[i * 3] = (c / (COLS - 1) - 0.5) * W;
      pos[i * 3 + 1] = 0;
      pos[i * 3 + 2] = (r / (ROWS - 1) - 0.5) * D;
      seed[i] = Math.random();
      i++;
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(pos, 3));
  geometry.setAttribute("aSeed", new BufferAttribute(seed, 1));

  const uniforms = {
    uTime: { value: still ? 2.1 : 0 },
    uSize: { value: (small ? 2.6 : 2.4) * renderer.getPixelRatio() },
    uScale: { value: 1 },
    uBase: { value: new Color() },
    uPeak: { value: new Color() },
    uAlpha: { value: 1 },
  };

  const material = new ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      uniform float uTime, uSize, uScale;
      attribute float aSeed;
      varying float vLift, vFade, vSeed, vRibbon;

      // One heartbeat over a phase in [0,1): P wave, QRS complex, T wave.
      float gauss(float x, float m, float s){ float d = (x - m) / s; return exp(-d * d); }
      float ecg(float p){
        return 0.10 * gauss(p, 0.16, 0.035)
             - 0.16 * gauss(p, 0.295, 0.010)
             + 1.00 * gauss(p, 0.315, 0.012)
             - 0.30 * gauss(p, 0.338, 0.012)
             + 0.22 * gauss(p, 0.52, 0.055);
      }

      void main(){
        vec3 p = position;
        // beats travel along x; the trace is strongest on a ribbon near z = 0
        float phase = fract(p.x * 0.045 - uTime * 0.22);
        float ribbon = exp(-pow(p.z / 2.6, 2.0));
        float swell = 0.18 * sin(p.x * 0.22 + uTime * 0.55) * cos(p.z * 0.35 + uTime * 0.35);
        float lift = ecg(phase) * 3.4 * ribbon;
        p.y += lift + swell * (1.0 - 0.6 * ribbon);

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = min(uSize * uScale * (0.55 + 0.9 * ribbon + 1.4 * clamp(lift, 0.0, 1.0)) / -mv.z * 20.0, uSize * 2.2);

        vLift = clamp(lift / 1.4, 0.0, 1.0);
        vRibbon = ribbon;
        vec2 ndc = gl_Position.xy / gl_Position.w;
        // quieter under the text column (left), full strength toward the portrait side
        vFade = smoothstep(42.0, 9.0, -mv.z) * smoothstep(0.0, 0.18, 1.0 - abs(position.x) / 23.0)
              * mix(0.35, 1.0, smoothstep(-0.55, 0.35, ndc.x));
        vSeed = aSeed;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uBase, uPeak;
      uniform float uAlpha;
      varying float vLift, vFade, vSeed, vRibbon;
      void main(){
        vec2 d = gl_PointCoord - 0.5;
        float r = dot(d, d);
        if (r > 0.25) discard;
        float soft = smoothstep(0.25, 0.08, r);
        vec3 col = mix(uBase, uPeak, vLift);
        float a = (0.16 + 0.10 * vSeed + 0.22 * vRibbon + 0.62 * vLift) * vFade * soft * uAlpha;
        gl_FragColor = vec4(col, a);
        #include <colorspace_fragment>
      }
    `,
  });

  const field = new Points(geometry, material);
  field.frustumCulled = false; // the shader moves points; the CPU bounds do not know it
  scene.add(field);

  // Colours follow the page theme (CSS custom properties), light or dark.
  function readTheme() {
    const css = getComputedStyle(document.documentElement);
    const dark = css.getPropertyValue("--bg").trim().toLowerCase().startsWith("#0");
    uniforms.uBase.value.set(css.getPropertyValue("--accent").trim() || "#5B4A9B");
    uniforms.uPeak.value.set(css.getPropertyValue("--trace").trim() || "#5B4A9B");
    uniforms.uAlpha.value = dark ? 1.0 : 0.85;
    if (still) renderer.render(scene, camera);
  }
  readTheme();
  new MutationObserver(readTheme).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", readTheme);

  // Camera: low over the field; a gentle parallax follows the pointer on desktop.
  const base = small ? new Vector3(0, 2.6, 13) : new Vector3(-1, 2.4, 12);
  const target = new Vector2(0, 0), current = new Vector2(0, 0);
  if (!still && matchMedia("(pointer: fine)").matches) {
    window.addEventListener("pointermove", (e) => {
      target.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5);
    }, { passive: true });
  }
  function placeCamera() {
    camera.position.set(base.x + current.x * 2.2, base.y - current.y * 0.9, base.z);
    camera.lookAt(lookAt);
  }

  function resize() {
    const w = hero.clientWidth, h = hero.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    uniforms.uScale.value = Math.min(1.25, Math.max(0.75, h / 760));
    placeCamera();
    if (still) renderer.render(scene, camera);
  }
  new ResizeObserver(resize).observe(hero);
  resize();
  hero.classList.add("has-3d");

  if (still) {
    renderer.render(scene, camera);
    return;
  }

  const timer = new Timer();
  timer.connect(document); // a hidden tab does not produce a jump on return
  function frame() {
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.05);
    uniforms.uTime.value += dt;
    current.x = MathUtils.damp(current.x, target.x, 3, dt);
    current.y = MathUtils.damp(current.y, target.y, 3, dt);
    placeCamera();
    renderer.render(scene, camera);
  }

  // Render only while the hero is on screen.
  let running = false;
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !running) { running = true; renderer.setAnimationLoop(frame); }
    else if (!entry.isIntersecting && running) { running = false; renderer.setAnimationLoop(null); }
  }).observe(hero);

  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    renderer.setAnimationLoop(null);
    hero.classList.remove("has-3d");
    canvas.remove();
  });
}
