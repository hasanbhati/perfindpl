/**
 * Hero: "Designed in glass".
 *
 * The whole hero is one sheet of thick smoked glass on black, shattered: a nav slab
 * along the top and a dozen shards below, edge to edge (a little past the viewport, so
 * tilting never shows a border). The menu, headline and button are printed on the
 * shards, so the message reads broken. Each shard floats slowly as a solid piece,
 * carrying its slice of the text; the sheet tilts toward the cursor and the shard
 * under the pointer lifts and tips. Scrolling pulls the shards straight back into
 * place, the cracks close, and the message reads whole.
 *
 * Scale: 1 world unit = 1 CSS px at z = 0. The block's local space is centred,
 * x right, y up. "Block coords" are CSS px from the block's top-left, y down.
 */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, Shape, ExtrudeGeometry, ShapeGeometry,
  MeshPhysicalMaterial, MeshBasicMaterial, CanvasTexture, SRGBColorSpace, Color, Vector2, Vector3,
  Plane, PlaneGeometry, Raycaster, DirectionalLight, PMREMGenerator, ACESFilmicToneMapping, Quaternion, Euler,
  type BufferGeometry,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

type Opts = { reduced: boolean; coarse: boolean };
type P = [number, number];

// ---------- the cut pattern ----------
// A Voronoi pattern: one seed per shard on a jittered 6×4 grid (4×6 on tall screens).
// Cells are convex, so they inset and round cleanly. The pattern holds still; the shards
// move as solid pieces, so the text printed on them travels with the glass.
const COLS = 6, ROWS = 4, COUNT = COLS * ROWS;

let seed = 20260419;
const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const between = (a: number, b: number) => a + (b - a) * rand();
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => x * x * (3 - 2 * x);

const SEEDS = Array.from({ length: COUNT }, (_, i) => ({
  c: i % COLS, r: Math.floor(i / COLS), jx: between(-0.34, 0.34), jy: between(-0.34, 0.34),
}));

/** Keep the part of a polygon on the side of the line through a where (p - a)·n <= 0. */
function clip(poly: P[], ax: number, ay: number, nx: number, ny: number): P[] {
  const out: P[] = [];
  const side = (p: P) => (p[0] - ax) * nx + (p[1] - ay) * ny;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], sa = side(a), sb = side(b);
    if (sa <= 0) out.push(a);
    if ((sa < 0 && sb > 0) || (sa > 0 && sb < 0)) {
      const k = sa / (sa - sb);
      out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
    }
  }
  return out;
}

/** Offset a polygon inwards by d (works for the mildly convex cells used here). */
function inset(pts: P[], d: number): P[] {
  const n = pts.length;
  let area = 0;
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const s = area > 0 ? 1 : -1;
  const lines = pts.map((a, i) => {
    const b = pts[(i + 1) % n];
    let dx = b[0] - a[0], dy = b[1] - a[1];
    const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
    return { x: a[0] - dy * s * d, y: a[1] + dx * s * d, dx, dy };
  });
  return pts.map((_, i) => {
    const l1 = lines[(i - 1 + n) % n], l2 = lines[i];
    const den = l1.dx * l2.dy - l1.dy * l2.dx;
    if (Math.abs(den) < 1e-6) return [l2.x, l2.y];
    const k = ((l2.x - l1.x) * l2.dy - (l2.y - l1.y) * l2.dx) / den;
    return [l1.x + l1.dx * k, l1.y + l1.dy * k];
  });
}

/** A rounded-corner Shape of the polygon, relative to (cx, cy). */
function rounded(pts: P[], r: number, cx: number, cy: number) {
  const n = pts.length;
  const cs = pts.map((v, i) => {
    const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
    const la = Math.hypot(a[0] - v[0], a[1] - v[1]) || 1, lb = Math.hypot(b[0] - v[0], b[1] - v[1]) || 1;
    const rr = Math.min(r, la * 0.42, lb * 0.42);
    return {
      p1: [v[0] + ((a[0] - v[0]) / la) * rr - cx, v[1] + ((a[1] - v[1]) / la) * rr - cy],
      v: [v[0] - cx, v[1] - cy],
      p2: [v[0] + ((b[0] - v[0]) / lb) * rr - cx, v[1] + ((b[1] - v[1]) / lb) * rr - cy],
    };
  });
  const sh = new Shape();
  sh.moveTo(cs[0].p2[0], cs[0].p2[1]);
  for (let i = 1; i <= n; i++) {
    const c = cs[i % n];
    sh.lineTo(c.p1[0], c.p1[1]);
    sh.quadraticCurveTo(c.v[0], c.v[1], c.p2[0], c.p2[1]);
  }
  return sh;
}

/** CSS matrix3d mapping a w×h box onto the screen quad tl, tr, br, bl. */
function quadMatrix(w: number, h: number, q: P[]) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1 || 1e-9;
  const g = (dx3 * dy2 - dx2 * dy3) / den, hh = (dx1 * dy3 - dx3 * dy1) / den;
  const a = x1 - x0 + g * x1, b = x3 - x0 + hh * x3, d = y1 - y0 + g * y1, e = y3 - y0 + hh * y3;
  const m = [a / w, d / w, 0, g / w, b / h, e / h, 0, hh / h, 0, 0, 1, 0, x0, y0, 0, 1];
  return `matrix3d(${m.map((v) => +v.toFixed(8)).join(',')})`;
}

type Piece = {
  mesh: Mesh; print: Mesh; mat: MeshPhysicalMaterial; pmat: MeshBasicMaterial; nav: boolean; order: number;
  delay: number; // when this shard arrives in the intro, seconds after the glass is ready
  cx: number; cy: number; radius: number;
  lift: number; liftV: number; rx: number; rxV: number; ry: number; ryV: number; hover: number;
  sx: number; sy: number; sz: number; axis: Vector3; rest: number;
  bob: { tz: number; tx: number; ty: number; fz: number; fx: number; fy: number };
};

export async function startHero(hero: HTMLElement, canvas: HTMLCanvasElement, { reduced, coarse }: Opts) {
  const stage = canvas.parentElement!;
  const slabEl = hero.querySelector<HTMLElement>('[data-slab]')!;
  const panelEl = hero.querySelector<HTMLElement>('[data-panel]')!;
  const root = document.documentElement;

  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = ACESFilmicToneMapping;
  const dpr = Math.min(window.devicePixelRatio || 1, coarse ? 1.75 : 2);
  renderer.setPixelRatio(dpr);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.42;
  // Turn the studio so its ceiling light is not mirrored straight at the viewer: the
  // sheet faces the camera, and a head-on reflection washes out what is printed on it.
  scene.environmentRotation.set(0.9, 0, 0);
  pmrem.dispose();
  const key = new DirectionalLight('#eef9ff', 1.5); // soft white-blue key from the top-left
  key.position.set(-1000, 1300, 1500);
  scene.add(key);

  const camera = new PerspectiveCamera(30, 1, 10, 20000);
  const block = new Group();
  scene.add(block);

  // ---------- materials ----------
  const shared = {
    uPtr: { value: new Vector3(0, 0, -1e5) }, uGlow: { value: 0 }, uRad: { value: 300 },
    uGlowCol: { value: new Color(0.4, 0.95, 0.74) }, // brand mint
  };
  const glass = () => {
    const m = new MeshPhysicalMaterial({
      color: '#15313a', metalness: 0, roughness: 0.36,
      clearcoat: 0.7, clearcoatRoughness: 0.12, specularIntensity: 0.7, specularColor: new Color('#d2fff2'),
      iridescence: 0.4, iridescenceIOR: 1.3, iridescenceThicknessRange: [250, 650],
      sheen: 0.35, sheenRoughness: 0.45, sheenColor: new Color('#10d2a3'), envMapIntensity: 1,
      transparent: true, // opacity 1 once in place; transparent from the start so the intro fade needs no recompile
    });
    // Mint glow around the pointer, injected into the glass shader.
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, shared);
      sh.vertexShader = 'varying vec3 vWPos;\n' + sh.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\n  vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      );
      sh.fragmentShader = 'uniform vec3 uPtr, uGlowCol; uniform float uGlow, uRad; varying vec3 vWPos;\n' + sh.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n  float gd = length(vWPos - uPtr) / uRad;\n  totalEmissiveRadiance += uGlowCol * 0.16 * uGlow * exp(-1.6 * gd * gd);',
      );
    };
    m.customProgramCacheKey = () => 'facet-glass';
    return m;
  };

  // The page image: everything printed on the glass, one canvas for the whole block.
  const pageCanvas = document.createElement('canvas');
  const pageTex = new CanvasTexture(pageCanvas);
  pageTex.colorSpace = SRGBColorSpace;
  pageTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const printMat = new MeshBasicMaterial({ map: pageTex, transparent: true, depthWrite: false, toneMapped: false });

  // The glued seams: drawn once per layout along the exact lines where the shards meet.
  const crackCanvas = document.createElement('canvas');
  const crackTex = new CanvasTexture(crackCanvas);
  crackTex.colorSpace = SRGBColorSpace;
  crackTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const crackMat = new MeshBasicMaterial({ map: crackTex, transparent: true, depthWrite: false, toneMapped: false });

  // ---------- layout ----------
  const L = { W: 1, H: 1, wide: true, portrait: false, bw: 1, bh: 1, ox: 0, oy: 0, navH: 0, panelTop: 0, ph: 1, S: 1, depth: 13, bevel: 2.6, top: 15.6 };

  // How much of the stage the mobile toolbars can cover (see --fold in Hero.astro).
  const foldProbe = document.createElement('div');
  foldProbe.setAttribute('aria-hidden', 'true');
  Object.assign(foldProbe.style, { position: 'absolute', visibility: 'hidden', width: '0', height: 'var(--fold)' });
  hero.append(foldProbe);

  function layout() {
    const r = stage.getBoundingClientRect();
    L.W = Math.max(1, Math.round(r.width));
    L.H = Math.max(1, Math.round(r.height));
    const fold = Math.min(foldProbe.offsetHeight, L.H * 0.25);
    L.wide = L.W > 960;
    L.portrait = L.H > L.W;
    const headerH = parseFloat(getComputedStyle(root).getPropertyValue('--header-h')) || 72;
    // Edge to edge, plus overscan so the tilt never uncovers the black behind.
    L.ox = Math.round(L.W * 0.05); L.oy = Math.round(L.H * 0.045);
    L.bw = L.W + 2 * L.ox; L.bh = L.H + 2 * L.oy;
    L.navH = L.wide ? L.oy + Math.max(76, L.H * 0.1) : 0;
    L.S = Math.max(L.W / 1730, 0.42);
    L.panelTop = L.wide ? L.navH : 0; // the menu slab and the pane meet at one glued seam
    L.ph = L.bh - L.panelTop;
    L.depth = 13 * L.S; L.bevel = 2.6 * L.S; L.top = L.depth + L.bevel;

    renderer.setSize(L.W, L.H, false);
    camera.aspect = L.W / L.H;
    camera.position.set(0, 0, L.H / 2 / Math.tan((15 * Math.PI) / 180));
    camera.updateProjectionMatrix();
    block.position.set(0, 0, 0);
    shared.uRad.value = 300 * L.S;

    hero.classList.add('glass');
    hero.classList.toggle('wide', L.wide);
    slabEl.style.width = `${L.bw}px`; slabEl.style.height = `${L.navH}px`;
    slabEl.style.padding = `${L.oy}px ${L.ox + Math.round(L.W * 0.03)}px 0`;
    panelEl.style.width = `${L.bw}px`; panelEl.style.height = `${L.ph}px`;
    // Keep the content centred in what is visible, not in the overscan.
    panelEl.style.paddingTop = `${L.wide ? 0 : L.oy + headerH}px`;
    panelEl.style.paddingBottom = `${L.oy + fold}px`;
    const fs = L.wide ? Math.min(L.W * 0.062, L.ph * 0.17, 104) : Math.min(L.W * 0.115, 46);
    panelEl.style.setProperty('--fs', `${fs.toFixed(1)}px`);

    buildNav();
    buildSeams();
    rebuildCells();
  }

  // block coords (px, y down) -> local (centred, y up)
  const lx = (bx: number) => bx - L.bw / 2;
  const ly = (by: number) => L.bh / 2 - by;

  // ---------- pieces ----------
  const pieces: Piece[] = [];
  function makePiece(nav: boolean, order: number): Piece {
    const mat = glass();
    const mesh = new Mesh(undefined, mat);
    const pmat = printMat.clone(); // own copy, so each shard's text arrives with its shard
    const print = new Mesh(undefined, pmat);
    print.renderOrder = 1;
    mesh.add(print);
    block.add(mesh);
    const axis = new Vector3(between(-1, 1), between(-1, 1), between(-0.3, 0.3)).normalize();
    const p: Piece = {
      mesh, print, mat, pmat, nav, order, delay: 0, cx: 0, cy: 0, radius: 100,
      lift: 0, liftV: 0, rx: 0, rxV: 0, ry: 0, ryV: 0, hover: 0,
      sx: 0, sy: 0, sz: 0, axis, rest: between(0.03, 0.075) * (rand() < 0.5 ? -1 : 1),
      // A slow float: periods of 9–16 s, each shard out of step with the others.
      bob: { tz: between(9, 16), tx: between(11, 16), ty: between(10, 15), fz: between(0, 6.28), fx: between(0, 6.28), fy: between(0, 6.28) },
    };
    pieces.push(p);
    return p;
  }
  const navPiece = makePiece(true, 0);
  navPiece.rest *= 0.15;
  const order = Array.from({ length: COUNT }, (_, i) => i).sort(() => rand() - 0.5);
  const cells = order.map((o) => makePiece(false, o + 1));
  // The repaired pane is the shards themselves; the glued seams fade in over them as they
  // settle, so there is never a swap from one object to another.
  const crackMesh = new Mesh(undefined, crackMat);
  crackMesh.renderOrder = 2; // over the printed text: the seams run through it
  block.add(crackMesh);
  // Shattered: each shard sits at its own depth, slightly turned, never out of place sideways.
  const scatterSeeds = pieces.map(() => ({ jx: between(-6, 6), jy: between(-6, 6), z: between(25, 95) }));

  function setGeometry(p: Piece, outline: P[], cx: number, cy: number) {
    // Small corner radius: once glued, junctions leave only a small chip, as real glass does.
    const shape = rounded(outline, 5 * L.S, cx, cy);
    const geo = new ExtrudeGeometry(shape, {
      depth: L.depth, bevelEnabled: true, bevelThickness: L.bevel, bevelSize: L.bevel, bevelSegments: 3, curveSegments: 4,
    });
    const flat = new ShapeGeometry(shape, 4);
    // UVs map each shard's face to its own slice of the page image.
    const pos = flat.attributes.position, uv = flat.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) + cx + L.bw / 2) / L.bw, (pos.getY(i) + cy + L.bh / 2) / L.bh);
    }
    (p.mesh.geometry as BufferGeometry | undefined)?.dispose();
    (p.print.geometry as BufferGeometry | undefined)?.dispose();
    p.mesh.geometry = geo;
    p.print.geometry = flat;
    p.print.position.z = L.top + 0.4;
    p.cx = cx; p.cy = cy;
    p.radius = Math.max(40, ...outline.map(([x, y]) => Math.hypot(x - cx, y - cy))) * 0.8;
  }

  function buildSeams() {
    (crackMesh.geometry as BufferGeometry | undefined)?.dispose();
    crackMesh.geometry = new PlaneGeometry(L.bw, L.bh); // the block is centred on the origin
    crackMesh.position.z = L.top + 0.8;
  }

  function buildNav() {
    navPiece.mesh.visible = L.wide;
    if (!L.wide) return;
    const half = L.bevel;
    const outline: P[] = [[lx(0) + half, ly(0) - half], [lx(L.bw) - half, ly(0) - half], [lx(L.bw) - half, ly(L.navH) + half], [lx(0) + half, ly(L.navH) + half]];
    setGeometry(navPiece, outline, 0, ly(L.navH / 2));
  }

  // Cut once per layout, with the glued edge. The open gaps of the shattered state come
  // from scaling each shard about its centre, which is smooth from frame to frame.
  const seeds: P[] = SEEDS.map(() => [0, 0]);
  const outlines: P[][] = SEEDS.map(() => []); // each shard's outline before insetting, block px
  function rebuildCells() {
    const cols = L.portrait ? ROWS : COLS, rows = L.portrait ? COLS : ROWS;
    const cw = L.bw / cols, ch = L.ph / rows;
    SEEDS.forEach((sd, i) => {
      const c = L.portrait ? sd.r : sd.c, r = L.portrait ? sd.c : sd.r;
      seeds[i][0] = (c + 0.5 + sd.jx) * cw;
      seeds[i][1] = (r + 0.5 + sd.jy) * ch;
    });
    const gap = 1.2 * L.S; // the width of a glued seam
    const rect: P[] = [[0, 0], [L.bw, 0], [L.bw, L.ph], [0, L.ph]];
    seeds.forEach((si, i) => {
      let poly = rect;
      for (let j = 0; j < seeds.length && poly.length > 2; j++) {
        if (j === i) continue;
        const sj = seeds[j];
        poly = clip(poly, (si[0] + sj[0]) / 2, (si[1] + sj[1]) / 2, sj[0] - si[0], sj[1] - si[1]);
      }
      if (poly.length < 3) { cells[i].mesh.visible = false; outlines[i] = []; return; }
      outlines[i] = poly.map(([x, y]) => [x, L.panelTop + y]);
      const loc: P[] = poly.map(([x, y]) => [lx(x), ly(L.panelTop + y)]);
      const cx = loc.reduce((s, p) => s + p[0], 0) / loc.length;
      const cy = loc.reduce((s, p) => s + p[1], 0) / loc.length;
      setGeometry(cells[i], inset(loc, gap / 2 + L.bevel), cx, cy);
      cells[i].mesh.visible = true;
    });
    pieces.forEach((p, i) => {
      const s = scatterSeeds[i], k = p.nav ? 0.15 : 1; // the menu slab stays nearly flat and readable
      p.sx = s.jx * L.S * k; p.sy = s.jy * L.S * k; p.sz = s.z * L.S * k;
    });
  }

  // ---------- the seams of the repaired glass ----------
  // A real glued crack: a thin dark fracture line that wanders slightly, a bright edge
  // where the light (top-left) catches the break, a faint sheen of cured glue, and a few
  // hairline branches where three pieces meet.
  function drawSeams(k: number) {
    crackCanvas.width = pageCanvas.width;
    crackCanvas.height = pageCanvas.height;
    const g = crackCanvas.getContext('2d')!;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, L.bw, L.bh);

    // Jitter depends only on position, so an edge shared by two shards draws once, identically.
    const hash = (x: number, y: number) => {
      const v = Math.sin(Math.round(x * 2) * 12.9898 + Math.round(y * 2) * 78.233) * 43758.5453;
      return (v - Math.floor(v)) * 2 - 1;
    };
    const seam = new Path2D();
    const verts = new Map<string, P>();
    const near = (a: number, b: number) => Math.abs(a - b) < 0.5;
    const addEdge = (a: P, b: P) => {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = Math.max(2, Math.round(len / 9));
      for (let i = 0; i <= n; i++) {
        let x = a[0] + ((b[0] - a[0]) * i) / n, y = a[1] + ((b[1] - a[1]) * i) / n;
        if (i > 0 && i < n) { x += hash(x, y) * 0.9; y += hash(y, x) * 0.9; }
        if (i === 0) seam.moveTo(x, y); else seam.lineTo(x, y);
      }
    };
    for (const poly of outlines) {
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length];
        // The outer border of the sheet is not a crack.
        if ((near(a[0], 0) && near(b[0], 0)) || (near(a[0], L.bw) && near(b[0], L.bw)) ||
            (near(a[1], L.panelTop) && near(b[1], L.panelTop)) || (near(a[1], L.bh) && near(b[1], L.bh))) continue;
        addEdge(a, b);
        for (const v of [a, b]) {
          const inside = v[0] > 1 && v[0] < L.bw - 1 && v[1] > L.panelTop + 1 && v[1] < L.bh - 1;
          if (inside) verts.set(`${Math.round(v[0])},${Math.round(v[1])}`, v);
        }
      }
    }
    // Where the menu slab met the pane.
    if (L.wide) addEdge([0, L.panelTop], [L.bw, L.panelTop]);

    // Hairline branches at the junctions.
    const branches = new Path2D();
    for (const [x, y] of verts.values()) {
      const count = 2 + Math.round(Math.abs(hash(x, y)) * 2);
      for (let i = 0; i < count; i++) {
        const ang = (hash(x + i * 7, y - i * 3) + 1) * Math.PI;
        const len = 5 + Math.abs(hash(y + i, x - i)) * 14;
        branches.moveTo(x, y);
        const mx = x + Math.cos(ang) * len * 0.5 + hash(x, i) * 1.5, my = y + Math.sin(ang) * len * 0.5 + hash(i, y) * 1.5;
        branches.quadraticCurveTo(mx, my, x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      }
    }

    g.lineJoin = 'round'; g.lineCap = 'round';
    // Cured glue: a faint mint sheen along the seam.
    g.save();
    g.shadowColor = 'rgba(102, 242, 183, 0.45)'; g.shadowBlur = 5 * k;
    g.strokeStyle = 'rgba(102, 242, 183, 0.08)'; g.lineWidth = 3.2;
    g.stroke(seam);
    g.restore();
    // The fracture itself.
    g.strokeStyle = 'rgba(2, 8, 10, 0.62)'; g.lineWidth = 1.3;
    g.stroke(seam);
    g.strokeStyle = 'rgba(2, 8, 10, 0.4)'; g.lineWidth = 0.7;
    g.stroke(branches);
    // Its lit edge.
    g.save();
    g.translate(-0.7, -0.7);
    g.strokeStyle = 'rgba(225, 255, 245, 0.5)'; g.lineWidth = 0.6;
    g.stroke(seam);
    g.strokeStyle = 'rgba(225, 255, 245, 0.28)'; g.lineWidth = 0.4;
    g.stroke(branches);
    g.restore();
    crackTex.needsUpdate = true;
  }

  // ---------- printing the content onto the glass ----------
  async function print() {
    try { await document.fonts.ready; } catch { /* print with fallbacks */ }
    const k = Math.max(1.5, Math.min(2, window.devicePixelRatio || 1));
    pageCanvas.width = Math.round(L.bw * k);
    pageCanvas.height = Math.round(L.bh * k);
    const g = pageCanvas.getContext('2d')!;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, L.bw, L.bh);

    hero.classList.add('measuring');
    hero.classList.remove('printed'); // real colours, for measuring
    const layers: [HTMLElement, number][] = [[panelEl, L.panelTop]];
    if (L.wide) layers.push([slabEl, 0]);
    for (const [el, offY] of layers) {
      const saved = el.style.transform;
      el.style.transform = 'none';
      const o = el.getBoundingClientRect();
      const at = (r: DOMRect) => ({ x: r.left - o.left, y: r.top - o.top + offY, w: r.width, h: r.height });

      el.querySelectorAll<HTMLElement>('.pill, .cta').forEach((b) => {
        const cs = getComputedStyle(b), r = at(b.getBoundingClientRect());
        g.fillStyle = cs.backgroundColor;
        g.beginPath(); g.roundRect(r.x, r.y, r.w, r.h, parseFloat(cs.borderTopLeftRadius) || 0); g.fill();
      });
      el.querySelectorAll('svg').forEach((svg) => {
        const vb = svg.viewBox.baseVal, r = at(svg.getBoundingClientRect());
        if (!vb || !vb.width) return;
        g.save();
        g.translate(r.x, r.y);
        g.scale(r.w / vb.width, r.h / vb.height);
        svg.querySelectorAll('path').forEach((path) => {
          const cs = getComputedStyle(path), d = new Path2D(path.getAttribute('d') || '');
          if (cs.fill && cs.fill !== 'none') { g.fillStyle = cs.fill; g.fill(d); }
          if (cs.stroke && cs.stroke !== 'none') {
            g.strokeStyle = cs.stroke; g.lineWidth = parseFloat(cs.strokeWidth) || 1;
            g.lineCap = cs.strokeLinecap as CanvasLineCap; g.lineJoin = cs.strokeLinejoin as CanvasLineJoin;
            g.stroke(d);
          }
        });
        g.restore();
      });
      // Text, word by word at its laid-out position, so wrapping matches the DOM.
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      for (let n = walk.nextNode() as Text | null; n; n = walk.nextNode() as Text | null) {
        const parent = n.parentElement!;
        if (parent.closest('svg')) continue;
        const cs = getComputedStyle(parent);
        g.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        g.fillStyle = cs.color;
        g.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
        g.textBaseline = 'alphabetic';
        for (const m of n.data.matchAll(/\S+/g)) {
          range.setStart(n, m.index!); range.setEnd(n, m.index! + m[0].length);
          const rect = range.getClientRects()[0];
          if (!rect) continue;
          const r = at(rect), mt = g.measureText(m[0]);
          const asc = mt.fontBoundingBoxAscent, desc = mt.fontBoundingBoxDescent;
          g.fillText(m[0], r.x, r.y + (r.h - (asc + desc)) / 2 + asc);
        }
      }
      el.style.transform = saved;
    }
    hero.classList.add('printed');
    hero.classList.remove('measuring');
    pageTex.needsUpdate = true;
    drawSeams(k);
  }

  // ---------- pointer ----------
  const ptr = { nx: 0, ny: 0, in: false, user: false };
  stage.addEventListener('pointermove', (e) => {
    const r = stage.getBoundingClientRect();
    ptr.nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    ptr.ny = -(((e.clientY - r.top) / r.height) * 2 - 1);
    ptr.in = true; ptr.user = true;
    kick();
  }, { passive: true });
  stage.addEventListener('pointerleave', () => { ptr.in = false; });
  const ray = new Raycaster();
  const plane = new Plane();
  const hit = new Vector3(), local = new Vector3(), tmp = new Vector3();

  // ---------- state ----------
  let tiltX = 0.8, tiltY = -1.2; // degrees
  let glue = reduced ? 1 : 0, glow = 0;
  const q = new Quaternion(), qTip = new Quaternion(), e3 = new Euler();
  const DEG = Math.PI / 180;

  function scrollGlue() {
    if (reduced) return 1;
    const r = hero.getBoundingClientRect();
    const room = r.height - stage.offsetHeight;
    return room > 0 ? clamp01(-r.top / (room * 0.8)) : 0;
  }

  // While the slab (with the menu) is on screen, the site header steps aside.
  function headerHandoff() {
    const on = hero.classList.contains('ready') && L.wide;
    if (!on) { root.classList.remove('hero-nav'); return; }
    const r = hero.getBoundingClientRect(), sh = stage.offsetHeight;
    const stageTop = r.top > 0 ? r.top : Math.min(0, r.bottom - sh);
    const slabBottom = stageTop + (L.H - L.bh) / 2 + L.navH;
    root.classList.toggle('hero-nav', slabBottom > 24);
  }
  let scrolledOnce = window.scrollY > 40;
  addEventListener('scroll', () => { if (window.scrollY > 40) scrolledOnce = true; headerHandoff(); kick(); }, { passive: true });

  // Soft and well damped, so the hand-off from one shard to the next glides.
  function spring(x: number, v: number, target: number, dt: number): [number, number] {
    const a = 55 * (target - x) - 14 * v;
    v += a * dt;
    return [x + v * dt, v];
  }

  function placeLayer(el: HTMLElement, by: number, h: number) {
    const corners: P[] = [[0, by], [L.bw, by], [L.bw, by + h], [0, by + h]].map(([bx, yy]) => {
      tmp.set(lx(bx), ly(yy), L.top).applyMatrix4(block.matrixWorld).project(camera);
      return [((tmp.x + 1) / 2) * L.W, ((1 - tmp.y) / 2) * L.H] as P;
    });
    el.style.transform = quadMatrix(L.bw, h, corners);
  }

  // ---------- loop ----------
  let raf = 0, last = performance.now(), visible = true, running = true, ready = false, drawn = 0, introAt = -1;
  const INTRO_DUR = 0.85;
  // Nudge: if nobody has scrolled a few seconds after the glass assembles, the shards pull
  // towards each other once, as if they want to join, then settle back. It hints that
  // scrolling puts the glass together. Once per page load, never with reduced motion.
  let nudgeAt = -1;
  const NUDGE_AFTER = 7, NUDGE_DUR = 1.6, NUDGE_PULL = 0.24;
  const easeOut = (x: number) => 1 - (1 - x) ** 3;
  const t0 = performance.now();

  function frame(now: number) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = (now - t0) / 1000;

    // Whole-slab tilt, as if pressed at the pointer.
    let px = 0, py = 0;
    if (ptr.in) { px = ptr.nx; py = ptr.ny; }
    else if (coarse && !reduced) { px = 0.35 * Math.sin(t * 0.35); py = 0.25 * Math.sin(t * 0.27); }
    const kT = reduced ? 1 : 1 - Math.exp(-dt / 0.45);
    tiltY += (px * 5 - 1 - tiltY) * kT;
    tiltX += (-py * 4 + 0.6 - tiltX) * kT;
    block.rotation.set(tiltX * DEG, tiltY * DEG, 0);
    block.updateMatrixWorld();

    // Pointer on the slab plane: glow and tipping.
    let ptrLocal: Vector3 | null = null;
    if (ptr.in && !reduced) {
      ray.setFromCamera(new Vector2(ptr.nx, ptr.ny), camera);
      plane.setFromNormalAndCoplanarPoint(tmp.set(0, 0, 1).transformDirection(block.matrixWorld), local.set(0, 0, L.top).applyMatrix4(block.matrixWorld));
      if (ray.ray.intersectPlane(plane, hit)) {
        shared.uPtr.value.copy(hit);
        ptrLocal = block.worldToLocal(local.copy(hit));
      }
    }
    glow += ((ptrLocal ? 1 : 0) - glow) * (1 - Math.exp(-dt * 5));
    shared.uGlow.value = glow;


    // Scroll glues the glass back.
    glue += (scrollGlue() - glue) * (reduced ? 1 : 1 - Math.exp(-dt * 9));


    // The glued seams appear as the last shards settle.
    crackMat.opacity = smooth(clamp01((glue - 0.72) / 0.26));

    if (nudgeAt < 0 && ready && !reduced && !scrolledOnce && t - introAt > NUDGE_AFTER) nudgeAt = t;
    const nu = nudgeAt < 0 ? 1 : (t - nudgeAt) / NUDGE_DUR;
    const pull = nu < 1 ? NUDGE_PULL * Math.sin(Math.PI * nu) ** 2 : 0; // in and back out, smoothly
    const gluing = Math.min(1, glue + pull * (1 - glue));

    // Hover: the piece under the pointer.
    let hovered: Piece | null = null;
    if (ptr.in && !reduced) {
      const hits = ray.intersectObjects(pieces.filter((p) => p.mesh.visible).map((p) => p.mesh), false);
      hovered = pieces.find((p) => p.mesh === hits[0]?.object) ?? null;
    }

    const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
    const stagger = 0.4 / COUNT;
    for (const p of pieces) {
      // Gluing: every shard starts moving with the first scroll, straight back into
      // place (ease-out), with a slight stagger so they settle one after another.
      const gi = clamp01((gluing - p.order * stagger) / (1 - stagger * COUNT));
      const keep = (1 - gi) ** 2.2;
      const free = 1 - smooth(gi); // how loose the shard still is: hover fades out as it settles
      const isH = p === hovered;
      let tx = 0, ty = 0;
      if (isH && ptrLocal) {
        tx = Math.max(-1, Math.min(1, (ptrLocal.x - p.cx) / p.radius));
        ty = Math.max(-1, Math.min(1, (ptrLocal.y - p.cy) / p.radius));
      }
      const liftT = isH ? (p.nav ? 18 : 34) * L.S * free : 0;
      const tipMax = (p.nav ? 0.03 : 0.12) * free;
      for (let s = 0; s < steps; s++) {
        const h = dt / steps;
        [p.lift, p.liftV] = spring(p.lift, p.liftV, liftT, h);
        [p.ry, p.ryV] = spring(p.ry, p.ryV, tx * tipMax, h);  // near edge dips away
        [p.rx, p.rxV] = spring(p.rx, p.rxV, -ty * tipMax, h);
      }
      p.hover += ((isH ? free : 0) - p.hover) * (1 - Math.exp(-dt * 3.5));
      p.mat.iridescence = 0.4 + 0.6 * p.hover;
      p.mat.envMapIntensity = 1 + 0.9 * p.hover;
      p.mat.sheen = 0.35 + 0.45 * p.hover;

      // Floating: the shard, and the text on it, drift together; it stops once glued.
      const b = p.bob, fl = reduced ? 0 : keep * (p.nav ? 0.25 : 1), w = 6.283;
      const fz = Math.sin((t * w) / b.tz + b.fz), fx = Math.sin((t * w) / b.tx + b.fx), fy = Math.sin((t * w) / b.ty + b.fy);
      p.mesh.position.set(
        p.cx + (p.sx + fx * 3 * L.S) * keep,
        p.cy + (p.sy + fy * 3 * L.S) * keep,
        (p.sz + fz * 14 * L.S * fl) * keep + p.lift,
      );
      q.setFromAxisAngle(p.axis, (p.rest + 0.018 * fx * fl) * keep);
      qTip.setFromEuler(e3.set(p.rx, p.ry, 0));
      p.mesh.quaternion.copy(q).multiply(qTip);
      // Open gaps: about 14 px between neighbours when shattered, closing with the shard.
      let sc = 1 - Math.min(0.12, (7 * L.S * keep) / p.radius);

      // Intro: each shard rises out of the dark, turning into place, carrying its slice of text.
      const a = introAt < 0 ? (reduced ? 1 : 0) : easeOut(clamp01((t - introAt - p.delay) / INTRO_DUR));
      if (a < 1) {
        const r = 1 - a;
        p.mesh.position.z -= r * 260 * L.S;
        p.mesh.position.y -= r * 24 * L.S;
        qTip.setFromAxisAngle(p.axis, r * 0.45);
        p.mesh.quaternion.multiply(qTip);
        sc *= 0.92 + 0.08 * a;
      }
      p.mat.opacity = a;
      p.pmat.opacity = clamp01((a - 0.35) / 0.65); // the print settles in just after the glass
      p.mesh.scale.set(sc, sc, 1);
    }

    // The DOM copy follows the slab, so text selection and links line up.
    if (L.wide) placeLayer(slabEl, 0, L.navH);
    placeLayer(panelEl, L.panelTop, L.ph);

    renderer.render(scene, camera);
    // Start the intro once the glass is drawing steadily (the very first frames can stall).
    if (!ready && (++drawn >= 3 || reduced)) {
      ready = true;
      introAt = t;
      // Shards arrive in a ripple from the centre of the screen outwards; the menu slab early.
      const far = Math.hypot(L.bw, L.bh) / 2;
      for (const p of pieces) {
        p.delay = p.nav ? 0.35 : (Math.hypot(p.cx, p.cy) / far) * 0.85 + between(0, 0.12);
      }
      hero.classList.add('ready');
      headerHandoff();
      window.setTimeout(() => ghost.remove(), 1000);
    }
    if (running && visible && !reduced) raf = requestAnimationFrame(frame);
  }

  function kick() {
    if (!raf && running && visible) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }

  // If the plain hero had to be shown (slow load, see Hero.astro), a frozen copy holds it
  // in place while the real layer moves onto the glass, and fades once the glass arrives.
  const ghost = panelEl.cloneNode(true) as HTMLElement;
  ghost.classList.remove('layer');
  ghost.classList.add('ghost');
  ghost.removeAttribute('data-panel');
  ghost.setAttribute('aria-hidden', 'true');
  ghost.inert = true;
  ghost.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
  panelEl.after(ghost);

  if (!reduced) hero.classList.add('on'); // scroll room to glue it back (also marks the stage as pinned)
  hero.classList.remove('printed');
  layout();
  await print();
  renderer.compile(scene, camera); // compile the glass shaders now, not on the first visible frame
  headerHandoff();

  let printTimer = 0;
  new ResizeObserver(() => {
    // Fires once on observe: skip it only if the stage is still the size it was laid out at.
    const r = stage.getBoundingClientRect();
    if (Math.round(r.width) === L.W && Math.round(r.height) === L.H) return;
    layout();
    headerHandoff();
    clearTimeout(printTimer);
    printTimer = window.setTimeout(() => { print().then(kick); }, 120);
    if (reduced) requestAnimationFrame(frame);
  }).observe(stage);
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; kick(); }).observe(stage);
  document.addEventListener('visibilitychange', () => { running = !document.hidden; kick(); });
  kick();
  if (reduced) requestAnimationFrame(frame);
}
