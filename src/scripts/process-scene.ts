/**
 * Process section: a website that builds itself, one stage per step.
 *
 *   p = 0  Discovery   loose sketch points
 *   p = 1  Demo        points snap into a wireframe of a page
 *   p = 2  Design      glass and colour panels slide in
 *   p = 3  Review      comment pins pop on
 *   p = 4  Build       panels thicken into layered glass, pins resolved
 *   p = 5  QA          a scan line sweeps down and leaves ticks
 *   p = 6  Launch      the page lifts and tilts toward you, mint glow
 *   p = 7  Hypercare   a ring orbits it
 *
 * p comes from the reading position in the step list (Process.astro), or from a
 * timeline on phones, where the stage sits above the list.
 */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, BoxGeometry, SphereGeometry, TorusGeometry, PlaneGeometry,
  CylinderGeometry, BufferGeometry, Float32BufferAttribute, LineSegments, LineBasicMaterial, MeshPhysicalMaterial,
  MeshBasicMaterial, MeshStandardMaterial, InstancedMesh, Object3D, PMREMGenerator, DirectionalLight, HemisphereLight,
  CanvasTexture, SRGBColorSpace,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

type Options = { reduced: boolean; auto: () => boolean };

const LAST = 7;
const RING = 1.8; // orbit radius; kept inside the canvas so it never meets the faded edge
const INK = '#072d3b', TEAL = '#007d79', MINT = '#10d2a3', FOAM = '#66f2b7', ICE = '#f0fffc';

// Page layout in scene units (the page is 3.2 × 2.2, centred on the origin).
type Rect = { x: number; y: number; w: number; h: number; kind: 'frame' | 'bar' | 'hero' | 'img' | 'card' };
const RECTS: Rect[] = [
  { x: 0, y: 0, w: 3.2, h: 2.2, kind: 'frame' },
  { x: 0, y: 0.96, w: 3.2, h: 0.28, kind: 'bar' },
  { x: -0.55, y: 0.36, w: 1.9, h: 0.72, kind: 'hero' },
  { x: 0.98, y: 0.36, w: 0.98, h: 0.72, kind: 'img' },
  { x: -1.04, y: -0.56, w: 0.92, h: 0.74, kind: 'card' },
  { x: 0, y: -0.56, w: 0.92, h: 0.74, kind: 'card' },
  { x: 1.04, y: -0.56, w: 0.92, h: 0.74, kind: 'card' },
];
// Headline and text lines inside the hero block: [x0, x1, y]
const LINES: [number, number, number][] = [[-1.35, -0.05, 0.56], [-1.35, -0.4, 0.42], [-1.35, -0.8, 0.2]];
const PINS: [number, number][] = [[1.3, 0.58], [0.2, -0.36], [-1.32, 0.96]];

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => { x = clamp01(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const back = (x: number) => { x = clamp01(x); const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
/** Staggered sub-progress of item i of n inside a 0..1 phase. */
const stag = (a: number, i: number, n: number, spread = 0.5) => clamp01((a - (i / Math.max(1, n - 1)) * spread) / (1 - spread));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function rng(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function radialTexture(inner: string, outer: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, inner); grd.addColorStop(1, outer);
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

export function startProcessScene(canvas: HTMLCanvasElement, { reduced, auto }: Options) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
  renderer.setPixelRatio(dpr);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  scene.add(new HemisphereLight(ICE, '#486570', 1.1));
  const key = new DirectionalLight('#ffffff', 1.6);
  key.position.set(3, 5, 6);
  scene.add(key);

  const camera = new PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0.35, 9);
  camera.lookAt(0, 0, 0);

  // Everything that moves as one page sits in `page`; `rig` adds float and pointer tilt.
  const rig = new Group();
  const page = new Group();
  rig.add(page);
  scene.add(rig);

  // ---------- 0 → 1: sketch points snap to the layout ----------
  const rand = rng(7);
  const targets: [number, number][] = [];
  for (const r of RECTS) {
    targets.push([r.x - r.w / 2, r.y - r.h / 2], [r.x + r.w / 2, r.y - r.h / 2], [r.x + r.w / 2, r.y + r.h / 2], [r.x - r.w / 2, r.y + r.h / 2]);
  }
  for (const [x0, x1, y] of LINES) targets.push([x0, y], [x1, y]);
  const starts = targets.map(() => {
    const a = rand() * Math.PI * 2, r = 1.1 + rand() * 1.4;
    return [Math.cos(a) * r * 1.25, Math.sin(a) * r * 0.8, (rand() - 0.5) * 1.6] as [number, number, number];
  });
  const dots = new InstancedMesh(new SphereGeometry(0.045, 12, 8), new MeshStandardMaterial({ color: TEAL, roughness: 0.4 }), targets.length);
  page.add(dots);
  const tmp = new Object3D();

  // ---------- 1: wireframe, drawn edge by edge ----------
  const wirePos: number[] = [];
  const seg = (x0: number, y0: number, x1: number, y1: number) => wirePos.push(x0, y0, 0.01, x1, y1, 0.01);
  for (const r of RECTS) {
    const l = r.x - r.w / 2, rr = r.x + r.w / 2, b = r.y - r.h / 2, t = r.y + r.h / 2;
    seg(l, t, rr, t); seg(rr, t, rr, b); seg(rr, b, l, b); seg(l, b, l, t);
  }
  for (const [x0, x1, y] of LINES) seg(x0, y, x1, y);
  const wireGeo = new BufferGeometry();
  wireGeo.setAttribute('position', new Float32BufferAttribute(wirePos, 3));
  const wireMat = new LineBasicMaterial({ color: TEAL, transparent: true });
  const wire = new LineSegments(wireGeo, wireMat);
  page.add(wire);
  const wireVerts = wirePos.length / 3;

  // ---------- 2: panels (glass frame, colour blocks, text bars) ----------
  const box = new BoxGeometry(1, 1, 1);
  const glass = (color: string, opacity: number) => new MeshPhysicalMaterial({
    color, roughness: 0.18, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.1,
    transparent: true, opacity, iridescence: 0.2, iridescenceIOR: 1.3, envMapIntensity: 1.1,
  });
  type Panel = { mesh: Mesh; mat: MeshPhysicalMaterial; r: { x: number; y: number; w: number; h: number }; base: number; layer: number; opacity: number };
  const panels: Panel[] = [];
  const addPanel = (r: { x: number; y: number; w: number; h: number }, color: string, opacity: number, layer: number) => {
    const mat = glass(color, opacity);
    const mesh = new Mesh(box, mat);
    page.add(mesh);
    panels.push({ mesh, mat, r, base: 0, layer, opacity });
  };
  const colourOf: Record<Rect['kind'], [string, number]> = {
    frame: [ICE, 0.55], bar: [INK, 0.95], hero: [TEAL, 0.92], img: [MINT, 0.9], card: ['#ffffff', 0.9],
  };
  for (const r of RECTS) addPanel(r, ...colourOf[r.kind], r.kind === 'frame' ? 0 : 1);
  for (const [x0, x1, y] of LINES) addPanel({ x: (x0 + x1) / 2, y, w: x1 - x0, h: y > 0.5 ? 0.09 : 0.05 }, ICE, 0.95, 2);
  // small "button" in the hero
  addPanel({ x: -1.05, y: 0.02, w: 0.55, h: 0.12 }, FOAM, 0.95, 2);

  // ---------- 3: review pins ----------
  const pins = PINS.map(([x, y]) => {
    const g = new Group();
    const stem = new Mesh(new CylinderGeometry(0.018, 0.018, 0.42, 8), new MeshStandardMaterial({ color: INK }));
    stem.rotation.x = Math.PI / 2; stem.position.z = 0.21;
    const head = new Mesh(new SphereGeometry(0.15, 24, 16), new MeshPhysicalMaterial({ color: FOAM, roughness: 0.2, clearcoat: 1 }));
    head.position.z = 0.46;
    g.add(stem, head);
    g.position.set(x, y, 0);
    page.add(g);
    return g;
  });

  // ---------- 5: QA scan line and ticks ----------
  const scan = new Group();
  const scanBar = new Mesh(new BoxGeometry(3.5, 0.022, 0.02), new MeshBasicMaterial({ color: MINT, transparent: true }));
  const bandTex = (() => {
    const c = document.createElement('canvas'); c.width = 4; c.height = 64;
    const g = c.getContext('2d')!; const grd = g.createLinearGradient(0, 0, 0, 64);
    grd.addColorStop(0, 'rgba(16,210,163,0)'); grd.addColorStop(1, 'rgba(16,210,163,0.55)');
    g.fillStyle = grd; g.fillRect(0, 0, 4, 64);
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t;
  })();
  const band = new Mesh(new PlaneGeometry(3.4, 0.5), new MeshBasicMaterial({ map: bandTex, transparent: true, depthWrite: false }));
  band.position.y = 0.25;
  scan.add(scanBar, band);
  page.add(scan);
  const tickTargets = RECTS.filter((r) => r.kind === 'card' || r.kind === 'hero' || r.kind === 'img');
  const ticks = tickTargets.map((r) => {
    const g = new Group();
    const m = new MeshBasicMaterial({ color: r.kind === 'card' ? TEAL : ICE });
    const a = new Mesh(new BoxGeometry(0.09, 0.028, 0.02), m); a.rotation.z = -Math.PI / 4; a.position.set(-0.035, -0.012, 0);
    const b = new Mesh(new BoxGeometry(0.19, 0.028, 0.02), m); b.rotation.z = Math.PI / 3.6; b.position.set(0.04, 0.025, 0);
    g.add(a, b);
    g.position.set(r.x + r.w / 2 - 0.16, r.y + r.h / 2 - 0.15, 0);
    page.add(g);
    return { g, y: r.y };
  });

  // ---------- 6: launch glow, and a soft shadow under the page ----------
  const glow = new Mesh(new PlaneGeometry(4.6, 3.6), new MeshBasicMaterial({ map: radialTexture('rgba(16,210,163,0.75)', 'rgba(16,210,163,0)'), transparent: true, depthWrite: false }));
  glow.position.z = -0.6;
  rig.add(glow);
  const shadow = new Mesh(new PlaneGeometry(3.8, 1.1), new MeshBasicMaterial({ map: radialTexture('rgba(7,45,59,0.45)', 'rgba(7,45,59,0)'), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, -1.5, 0.2);
  scene.add(shadow);

  // ---------- 7: hypercare ring ----------
  const ring = new Group();
  const torus = new Mesh(new TorusGeometry(RING, 0.014, 8, 160), new MeshBasicMaterial({ color: TEAL, transparent: true }));
  const moon = new Mesh(new SphereGeometry(0.075, 20, 14), new MeshPhysicalMaterial({ color: MINT, roughness: 0.2, clearcoat: 1, transparent: true }));
  ring.add(torus, moon);
  ring.rotation.set(1.18, 0.18, 0);
  rig.add(ring);

  // ---------- layout ----------
  function resize() {
    const r = canvas.getBoundingClientRect();
    const box = canvas.parentElement!.getBoundingClientRect(); // the stage box the page should fill
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Fit the page (3.2 × 2.2, with room for lift and tilt) to the stage box; the canvas
    // overhangs that box so the ring and glow can spill past it.
    const kw = r.width / Math.max(1, box.width), kh = r.height / Math.max(1, box.height);
    const t = Math.tan((camera.fov * Math.PI) / 360);
    // Also fit the ring (radius RING, foreshortened by its tilt) inside the canvas's clear middle.
    camera.position.z = Math.max((1.55 * kh) / t, (2.05 * kw) / (t * camera.aspect), (RING + 0.15) / (t * camera.aspect * 0.86));
    camera.updateProjectionMatrix();
    draw();
  }

  // ---------- state ----------
  let target = 0, p = reduced ? LAST : 0;
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  let clock = 0;

  function apply(time: number) {
    const a2 = ease(p - 1), a3 = clamp01(p - 2), a4 = ease(p - 3), a5 = clamp01(p - 4), a6 = ease(p - 5), a7 = ease(p - 6);

    // 0-1 points converge, then fade once panels arrive
    const dotScale = 1 - a2;
    targets.forEach(([tx, ty], i) => {
      const k = ease(stag(p, i, targets.length, 0.45));
      const [sx, sy, sz] = starts[i];
      const drift = (1 - k) * 0.08;
      tmp.position.set(lerp(sx, tx, k) + Math.sin(time * 0.9 + i) * drift, lerp(sy, ty, k) + Math.cos(time * 0.7 + i * 1.3) * drift, lerp(sz, 0.02, k));
      tmp.scale.setScalar(Math.max(0.0001, dotScale));
      tmp.updateMatrix();
      dots.setMatrixAt(i, tmp.matrix);
    });
    dots.instanceMatrix.needsUpdate = true;
    dots.visible = dotScale > 0.001;

    // 1 wireframe draws on, then recedes behind the panels
    const drawn = ease(p - 0.35);
    wireGeo.setDrawRange(0, Math.floor((wireVerts / 2) * drawn) * 2);
    wireMat.opacity = lerp(1, 0.18, a2) * (1 - a4 * 0.6);
    wire.visible = drawn > 0;

    // 2 panels slide in; 4 they thicken and separate into layers
    panels.forEach((pl, i) => {
      const k = ease(stag(a2, i, panels.length, 0.55));
      const thick = pl.layer === 0 ? lerp(0.03, 0.12, a4) : lerp(0.02, 0.07, a4);
      const z = pl.layer === 0 ? -thick / 2 : pl.layer * lerp(0.02, 0.2, a4) + thick / 2;
      const side = (i % 2 ? 1 : -1) * 0.35;
      pl.mesh.scale.set(pl.r.w, pl.r.h, thick);
      pl.mesh.position.set(pl.r.x + side * (1 - k), pl.r.y - 0.15 * (1 - k), z + (1 - k) * 1.6);
      pl.mat.opacity = pl.opacity * k;
      pl.mesh.visible = k > 0.001;
    });

    // 3 pins pop on, 4 they are resolved
    pins.forEach((g, i) => {
      const s = back(stag(a3, i, pins.length, 0.5)) * (1 - a4);
      g.scale.setScalar(Math.max(0.0001, s));
      g.position.z = lerp(0.02, 0.2, a4) + 0.07;
      g.visible = s > 0.001;
    });

    // 5 scan sweeps top to bottom, ticks land as it passes
    const scanY = lerp(1.25, -1.25, a5);
    const scanVis = Math.sin(Math.PI * a5);
    scan.position.set(0, scanY, 0.45);
    (scanBar.material as MeshBasicMaterial).opacity = scanVis;
    (band.material as MeshBasicMaterial).opacity = scanVis;
    scan.visible = scanVis > 0.01;
    ticks.forEach(({ g, y }) => {
      const s = back(clamp01((y - scanY) * 4)) * (a5 > 0 ? 1 : 0);
      g.scale.setScalar(Math.max(0.0001, s));
      g.position.z = 0.2 + 0.2 * a4;
      g.visible = s > 0.001;
    });

    // 6 launch: lift, tilt toward the viewer, glow
    page.position.y = 0.22 * a6;
    page.rotation.x = -0.1 * a6;
    page.scale.setScalar(1 + 0.05 * a6);
    (glow.material as MeshBasicMaterial).opacity = 0.65 * a6;
    (shadow.material as MeshBasicMaterial).opacity = lerp(1, 0.45, a6) * clamp01(a2 * 1.5);
    shadow.scale.setScalar(lerp(1, 0.8, a6));

    // 7 hypercare ring
    const rs = lerp(0.85, 1, a7);
    ring.scale.setScalar(rs);
    ring.position.y = page.position.y;
    (torus.material as MeshBasicMaterial).opacity = 0.75 * a7;
    (moon.material as MeshPhysicalMaterial).opacity = a7;
    ring.visible = a7 > 0.001;
    const orbit = time * 0.6;
    moon.position.set(Math.cos(orbit) * RING, Math.sin(orbit) * RING, 0);
    torus.rotation.z = orbit * 0.2;

    // Base three-quarter view, a slow float, and a little pointer tilt.
    rig.rotation.set(0.16 + ptr.y * 0.12, -0.38 + ptr.x * 0.22, 0);
    rig.position.y = reduced ? 0 : Math.sin(time * 0.8) * 0.04;

  }

  function draw() { apply(clock); renderer.render(scene, camera); }

  // ---------- loop ----------
  let raf = 0, last = 0, visible = false, autoStart = 0;
  function frame(now: number) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    clock += dt;
    if (auto()) {
      // 0 → 7 over ~13 s, hold, then rewind quickly and play again.
      const t = (now - autoStart) / 1000 % 17;
      target = t < 13 ? (t / 13) * LAST : t < 15.5 ? LAST : LAST * (1 - (t - 15.5) / 1.5);
    }
    p += (target - p) * (1 - Math.exp(-dt * 5));
    ptr.x += (ptr.tx - ptr.x) * (1 - Math.exp(-dt * 4));
    ptr.y += (ptr.ty - ptr.y) * (1 - Math.exp(-dt * 4));
    draw();
    if (visible && !document.hidden) raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf && visible && !reduced) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  new IntersectionObserver(([e]) => {
    const was = visible;
    visible = e.isIntersecting;
    if (visible && !was) autoStart = performance.now();
    kick();
  }).observe(canvas);
  document.addEventListener('visibilitychange', kick);

  if (!reduced && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const host = canvas.closest('section')!;
    host.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      ptr.tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      ptr.ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
    }, { passive: true });
    host.addEventListener('pointerleave', () => { ptr.tx = 0; ptr.ty = 0; });
  }

  resize();

  return {
    /** Reading position in the step list, 0 … 7. Ignored on phones (timeline) and with reduced motion (finished page). */
    setTarget(v: number) {
      if (reduced || auto()) return;
      target = Math.max(0, Math.min(LAST, v));
      kick();
    },
  };
}
