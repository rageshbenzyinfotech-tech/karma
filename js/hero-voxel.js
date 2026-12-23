/* =========================================================
   Karma Design Lab — homepage hero: animated voxel field
   A grid of dark blocks whose heights ripple over time,
   lit by orange lights. One light follows the pointer and
   blocks near the pointer lift up.
   ========================================================= */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js";

const host = document.querySelector(".hero__voxel");
if (host) init(host);

function init(host) {
  const hero = host.closest(".hero");
  const seed = parseFloat(host.dataset.seed) || 0; // shifts the pattern so each page looks different
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isSmall = () => window.innerWidth < 810;

  /* ---------- renderer ---------- */
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
  } catch (e) {
    return; // no WebGL: the CSS fallback background stays visible
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setClearColor(0x000000, 1);
  host.appendChild(renderer.domElement);

  /* ---------- scene + camera ---------- */
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x000000, 26, 62);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 120);

  /* ---------- grid of blocks ---------- */
  const CELL = 1;
  const COLS = isSmall() ? 44 : 84;
  const ROWS = isSmall() ? 44 : 58;
  const COUNT = COLS * ROWS;
  const BLOCK_H = 6; // tall columns, so only the tops and upper sides show

  const geo = new THREE.BoxGeometry(CELL * 0.92, BLOCK_H, CELL * 0.92);
  const mat = new THREE.MeshStandardMaterial({ color: 0x3a3a3f, roughness: 0.7, metalness: 0.1 });
  const mesh = new THREE.InstancedMesh(geo, mat, COUNT);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(mesh);

  const xs = new Float32Array(COUNT);
  const zs = new Float32Array(COUNT);
  const heights = new Float32Array(COUNT);
  const Z_NEAR = 10; // front edge of the grid (towards the camera)
  for (let r = 0, i = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++, i++) {
      // offset by half a cell so a block (not a gap) sits on the camera's centre line
      xs[i] = (c - COLS / 2) * CELL;
      zs[i] = Z_NEAR - r * CELL;
    }
  }

  /* ---------- lights ---------- */
  scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  const key = new THREE.DirectionalLight(0xffffff, 1.4);
  key.position.set(-8, 18, 10); // from above-left: lit tops, darker sides
  scene.add(key);

  const ORANGE = 0xf57b21;
  const glowA = new THREE.PointLight(ORANGE, 160, 20, 1.5); // wanders on its own
  const glowB = new THREE.PointLight(ORANGE, 110, 15, 1.5); // follows the pointer
  scene.add(glowA, glowB);

  /* ---------- pointer → point on the grid ---------- */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hit = new THREE.Vector3();
  const pointer = { x: 4, z: 2, active: false, tx: 4, tz: 2 };

  hero.addEventListener("pointermove", (e) => {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (ray.ray.intersectPlane(ground, hit)) {
      pointer.tx = hit.x;
      pointer.tz = Math.max(hit.z, Z_NEAR - ROWS * CELL);
      pointer.active = true;
    }
  });
  hero.addEventListener("pointerleave", () => (pointer.active = false));

  /* ---------- noise ---------- */
  function hash(x, y) {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }
  function vnoise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  const fbm = (x, y) => vnoise(x, y) * 0.65 + vnoise(x * 2.1 + 17, y * 2.1 - 9) * 0.35;

  /* ---------- sizing ---------- */
  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // pull back on narrow screens so the field still fills the width
    const narrow = camera.aspect < 1;
    camera.fov = narrow ? 44 : 30;
    camera.position.set(0, narrow ? 15 : 13, narrow ? 30 : 27);
    camera.lookAt(0, 0, narrow ? -2 : -4);
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);

  /* ---------- animation ---------- */
  const m = new THREE.Matrix4();
  const STEP = 0.3; // terrace height, gives the stepped "voxel" look
  let t = 0;
  let last = performance.now();
  let running = false;

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    t += dt;

    // pointer light eases towards the pointer, or drifts when idle
    if (!pointer.active) {
      pointer.tx = Math.sin(t * 0.23) * COLS * 0.32;
      pointer.tz = Z_NEAR - ROWS * 0.35 + Math.cos(t * 0.17) * ROWS * 0.18;
    }
    pointer.x += (pointer.tx - pointer.x) * 0.06;
    pointer.z += (pointer.tz - pointer.z) * 0.06;
    glowB.position.set(pointer.x, 2.6, pointer.z);
    glowA.position.set(Math.cos(t * 0.11) * COLS * 0.38, 2.8, Z_NEAR - ROWS * 0.45 + Math.sin(t * 0.09) * ROWS * 0.25);

    for (let i = 0; i < COUNT; i++) {
      const x = xs[i], z = zs[i];
      let h = (fbm(x * 0.08 + t * 0.12 + seed, z * 0.08 - t * 0.07 - seed) - 0.45) * 3.4;
      const dx = x - pointer.x, dz = z - pointer.z;
      h += Math.exp(-(dx * dx + dz * dz) / 9) * 1.2;
      const target = Math.round(h / STEP) * STEP;
      heights[i] += (target - heights[i]) * 0.1;
      m.makeTranslation(x, heights[i] - BLOCK_H / 2, z);
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera);

    if (running) requestAnimationFrame(frame);
  }

  function start() {
    if (running || reduceMotion) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  }
  const stop = () => (running = false);

  // settle heights, then draw one frame (all that reduced-motion users get)
  for (let k = 0; k < 40; k++) frame(performance.now());
  hero.classList.add("has-voxel");

  // only animate while the hero is on screen and the tab is visible
  let onScreen = true;
  new IntersectionObserver(([e]) => {
    onScreen = e.isIntersecting;
    onScreen && !document.hidden ? start() : stop();
  }).observe(hero);
  document.addEventListener("visibilitychange", () => (document.hidden || !onScreen ? stop() : start()));
  start();
}
