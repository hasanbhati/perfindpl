/**
 * Hero scene: glass ribbons following the brand "sweep" curve.
 * The cursor leaves a liquid trail that reveals the same ribbons as a
 * blueprint (the build underneath the finished surface).
 *
 * Pipeline per frame:
 *   1. solid scene  -> rtSolid (HDR)
 *   2. wire scene   -> rtWire  (grid lines on the same geometry)
 *   3. trail sim    -> ping-pong mask (decaying, slightly advected)
 *   4. composite    -> screen (liquid edge, refraction, rim light)
 */
import {
  WebGLRenderer, Scene, PerspectiveCamera, OrthographicCamera, Group, Mesh, PlaneGeometry,
  MeshPhysicalMaterial, ShaderMaterial, WebGLRenderTarget, HalfFloatType, Color, DoubleSide,
  PMREMGenerator, DirectionalLight, NeutralToneMapping, Vector2, LinearFilter, type Texture,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

type Options = { reduced: boolean; coarse: boolean; onReady: () => void };

const SEG_U = 220;
const SEG_V = 10;

const RIBBONS = [
  { R: 10.15, width: 0.95, color: '#007D79', z: -0.6, twist: 2.4, speed: 1.0, phase: 0.0, opacity: 1, metal: 0.55, rough: 0.2 },
  { R: 10.85, width: 0.5, color: '#10D2A3', z: 0.2, twist: -1.8, speed: 1.3, phase: 1.7, opacity: 1, metal: 0.35, rough: 0.28 },
  { R: 11.6, width: 1.35, color: '#1EABA5', z: -0.2, twist: 1.2, speed: 0.8, phase: 3.1, opacity: 0.5, metal: 0.1, rough: 0.06 },
  { R: 12.45, width: 0.32, color: '#F0FFFC', z: 0.7, twist: -2.6, speed: 1.15, phase: 4.4, opacity: 0.85, metal: 0.2, rough: 0.12 },
];
const THETA0 = (172 * Math.PI) / 180;
const THETA1 = (92 * Math.PI) / 180;

const quadVert = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const noiseGlsl = /* glsl */ `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }
  float fbm(vec2 p) { return 0.6 * vnoise(p) + 0.3 * vnoise(p * 2.1 + 3.7) + 0.1 * vnoise(p * 4.3 + 1.3); }
`;

export function startHero(canvas: HTMLCanvasElement, { reduced, coarse, onReady }: Options) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  const dpr = Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 1.75);
  renderer.setPixelRatio(dpr);

  const ink = new Color('#072D3B');

  // ---------- scenes ----------
  const solid = new Scene();
  solid.background = ink;
  const pmrem = new PMREMGenerator(renderer);
  solid.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  const key = new DirectionalLight('#f0fffc', 2.2);
  key.position.set(4, 6, 6);
  solid.add(key);

  const wire = new Scene();

  const camera = new PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 12);

  const solidGroup = new Group();
  const wireGroup = new Group();
  solid.add(solidGroup);
  wire.add(wireGroup);

  const wireMat = new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide,
    uniforms: { uColor: { value: new Color('#66F2B7') } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying vec2 vUv;
      float grid(vec2 p) {
        vec2 g = abs(fract(p - 0.5) - 0.5) / fwidth(p);
        return 1.0 - min(min(g.x, g.y), 1.0);
      }
      void main() {
        float lines = grid(vUv * vec2(56.0, 4.0));
        float edge = grid(vUv * vec2(1.0, 1.0));
        float a = max(lines * 0.55, edge);
        if (a < 0.01) discard;
        gl_FragColor = vec4(uColor, a);
      }
    `,
  });

  const ribbons = RIBBONS.map((cfg) => {
    const geo = new PlaneGeometry(1, 1, SEG_U, SEG_V);
    const mat = new MeshPhysicalMaterial({
      color: cfg.color, metalness: cfg.metal, roughness: cfg.rough, clearcoat: 1, clearcoatRoughness: 0.08,
      side: DoubleSide, transparent: cfg.opacity < 1, opacity: cfg.opacity, envMapIntensity: 1.3,
      iridescence: 0.25, iridescenceIOR: 1.4,
    });
    const m = new Mesh(geo, mat);
    solidGroup.add(m);
    wireGroup.add(new Mesh(geo, wireMat));
    return { cfg, geo };
  });

  function updateRibbons(t: number, grow: number) {
    for (const { cfg, geo } of ribbons) {
      const pos = geo.attributes.position.array as Float32Array;
      let k = 0;
      for (let j = 0; j <= SEG_V; j++) {
        const v = 0.5 - j / SEG_V;
        for (let i = 0; i <= SEG_U; i++) {
          const u = i / SEG_U;
          const th = THETA0 + (THETA1 - THETA0) * u * grow;
          const r = cfg.R + Math.sin(u * 4 + t * 0.6 * cfg.speed + cfg.phase) * 0.16;
          const ct = Math.cos(th), st = Math.sin(th);
          const cx = 10 + r * ct, cy = -7 + r * st;
          const cz = cfg.z + Math.sin(u * 3 + t * 0.35 * cfg.speed + cfg.phase) * 0.45;
          const phi = cfg.twist * (u - 0.5) + Math.sin(t * 0.4 * cfg.speed + cfg.phase + u * 2) * 0.35;
          const taper = Math.pow(Math.sin(Math.PI * Math.min(1, u)), 0.35);
          const w = cfg.width * v * taper;
          const cp = Math.cos(phi) * w, sp = Math.sin(phi) * w;
          pos[k++] = cx + ct * cp;
          pos[k++] = cy + st * cp;
          pos[k++] = cz + sp;
        }
      }
      geo.attributes.position.needsUpdate = true;
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
    }
  }

  // ---------- render targets ----------
  const rtOpts = { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: true };
  const rtSolid = new WebGLRenderTarget(1, 1, { ...rtOpts, samples: coarse ? 0 : 4 });
  const rtWire = new WebGLRenderTarget(1, 1, { ...rtOpts, samples: coarse ? 0 : 4 });
  const maskOpts = { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false };
  let maskA = new WebGLRenderTarget(1, 1, maskOpts);
  let maskB = new WebGLRenderTarget(1, 1, maskOpts);

  const quadGeo = new PlaneGeometry(2, 2);
  const ortho = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const trailMat = new ShaderMaterial({
    uniforms: {
      uPrev: { value: null as Texture | null },
      uA: { value: new Vector2(-1, -1) }, uB: { value: new Vector2(-1, -1) },
      uRadius: { value: 0.08 }, uStrength: { value: 0 }, uAspect: { value: 1 },
      uTime: { value: 0 }, uDecay: { value: 0.965 },
    },
    vertexShader: quadVert,
    fragmentShader: /* glsl */ `
      uniform sampler2D uPrev; uniform vec2 uA, uB; uniform float uRadius, uStrength, uAspect, uTime, uDecay;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 3.0;
        vec2 flow = vec2(sin(p.y * 2.1 + uTime * 0.6), cos(p.x * 1.7 - uTime * 0.5)) * 0.0016 + vec2(0.0, 0.0007);
        float prev = texture2D(uPrev, vUv - flow).r * uDecay;
        vec2 s = vec2(uAspect, 1.0);
        vec2 a = uA * s, b = uB * s, q = vUv * s, ba = b - a;
        float h = clamp(dot(q - a, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
        float d = length(q - a - ba * h);
        float splat = exp(-d * d / (uRadius * uRadius)) * uStrength;
        gl_FragColor = vec4(min(prev + splat, 1.2), 0.0, 0.0, 1.0);
      }
    `,
  });
  const trailScene = new Scene();
  trailScene.add(new Mesh(quadGeo, trailMat));

  const compMat = new ShaderMaterial({
    uniforms: {
      tSolid: { value: rtSolid.texture }, tWire: { value: rtWire.texture }, tMask: { value: maskA.texture },
      uRes: { value: new Vector2(1, 1) }, uMaskTexel: { value: new Vector2(1, 1) }, uTime: { value: 0 }, uDpr: { value: dpr },
      uBg: { value: new Color('#04222d') }, uGrid: { value: new Color('#10D2A3') }, uRim: { value: new Color('#66F2B7') },
    },
    vertexShader: quadVert,
    fragmentShader: /* glsl */ `
      uniform sampler2D tSolid, tWire, tMask;
      uniform vec2 uRes, uMaskTexel; uniform float uTime, uDpr;
      uniform vec3 uBg, uGrid, uRim;
      varying vec2 vUv;
      ${noiseGlsl}
      float gridLine(vec2 px, float step) {
        vec2 g = abs(fract(px / step - 0.5) - 0.5) * step;
        return 1.0 - smoothstep(0.0, 1.0, min(g.x, g.y));
      }
      void main() {
        float aspect = uRes.x / uRes.y;
        float m = texture2D(tMask, vUv).r;
        float mx = texture2D(tMask, vUv + vec2(uMaskTexel.x * 2.0, 0.0)).r;
        float my = texture2D(tMask, vUv + vec2(0.0, uMaskTexel.y * 2.0)).r;
        vec2 grad = vec2(mx - m, my - m);

        float n = fbm(vUv * vec2(aspect, 1.0) * 6.0 + vec2(uTime * 0.12, -uTime * 0.08));
        float field = m + (n - 0.5) * 0.8 * smoothstep(0.0, 0.7, m);
        float reveal = smoothstep(0.32, 0.5, field);
        float rim = smoothstep(0.22, 0.36, field) * (1.0 - smoothstep(0.36, 0.52, field));

        vec3 solid = texture2D(tSolid, vUv + grad * 0.35).rgb;

        vec2 px = vUv * uRes / uDpr;
        vec3 bp = uBg + uGrid * (gridLine(px, 24.0) * 0.05 + gridLine(px, 120.0) * 0.09);
        vec4 w = texture2D(tWire, vUv);
        bp = mix(bp, uGrid, w.a * 0.9);

        vec3 col = mix(solid, bp, reveal);
        col += uRim * rim * 0.55;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const compScene = new Scene();
  compScene.add(new Mesh(quadGeo, compMat));

  // ---------- sizing / layout ----------
  let width = 1, height = 1;
  function resize() {
    const r = canvas.getBoundingClientRect();
    width = Math.max(1, Math.round(r.width));
    height = Math.max(1, Math.round(r.height));
    renderer.setSize(width, height, false);
    const pw = Math.round(width * dpr), ph = Math.round(height * dpr);
    rtSolid.setSize(pw, ph);
    rtWire.setSize(pw, ph);
    const mw = Math.max(1, Math.round(width / 4)), mh = Math.max(1, Math.round(height / 4));
    maskA.setSize(mw, mh);
    maskB.setSize(mw, mh);
    compMat.uniforms.uRes.value.set(pw, ph);
    compMat.uniforms.uMaskTexel.value.set(1 / mw, 1 / mh);
    trailMat.uniforms.uAspect.value = width / height;
    trailMat.uniforms.uRadius.value = coarse ? 0.11 : 0.085;

    const aspect = width / height;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    // Wide screens: ribbons sweep through the right half. Portrait: below the text.
    const portrait = aspect < 0.9;
    const s = portrait ? 0.62 : Math.min(0.95, 0.5 + aspect * 0.25);
    const x = portrait ? -0.4 : Math.min(2.8, Math.max(1.4, 1.6 + (aspect - 1.3) * 1.6));
    for (const g of [solidGroup, wireGroup]) {
      g.scale.setScalar(s);
      g.position.set(x, portrait ? -2.6 : -0.2, 0);
    }
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  // ---------- pointer ----------
  const ptr = { x: -1, y: -1, px: -1, py: -1, has: false, user: false, nx: 0, ny: 0 };
  const host = canvas.parentElement!;
  function setPointer(clientX: number, clientY: number) {
    const r = canvas.getBoundingClientRect();
    const x = (clientX - r.left) / r.width, y = 1 - (clientY - r.top) / r.height;
    if (!ptr.has) { ptr.px = x; ptr.py = y; }
    ptr.x = x; ptr.y = y; ptr.has = true;
    ptr.nx = x * 2 - 1; ptr.ny = y * 2 - 1;
  }
  const onMove = (e: PointerEvent) => { ptr.user = true; setPointer(e.clientX, e.clientY); };
  if (!reduced) {
    host.addEventListener('pointermove', onMove, { passive: true });
    host.addEventListener('pointerdown', onMove, { passive: true });
    host.addEventListener('pointerleave', () => { ptr.has = false; });
  }

  // ---------- loop ----------
  let running = true, visible = true, raf = 0, last = performance.now(), t = 0, ready = false;
  const start = performance.now();
  let rotX = 0, rotY = 0;

  function frame(now: number) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const elapsed = (now - start) / 1000;
    if (!reduced) t += dt;

    const grow = reduced ? 1 : 1 - Math.pow(1 - Math.min(1, elapsed / 2.4), 4);
    updateRibbons(t, Math.max(0.001, grow));

    // Gentle parallax toward the pointer
    const tx = ptr.has ? ptr.ny * -0.06 : 0, ty = ptr.has ? ptr.nx * 0.1 : 0;
    rotX += (tx - rotX) * Math.min(1, dt * 3);
    rotY += (ty - rotY) * Math.min(1, dt * 3);
    solidGroup.rotation.set(rotX, rotY, 0);
    wireGroup.rotation.set(rotX, rotY, 0);

    // Teaching sweep once after load; ambient drift on touch screens.
    if (!reduced && !ptr.user) {
      const s = elapsed - 1.2;
      if (s > 0 && s < 1.8) {
        const k = s / 1.8, e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        setPointer(...toClient(0.5 + e * 0.38, 0.22 + e * 0.5));
      } else if (coarse && s >= 1.8) {
        const w = (elapsed - 3) * 0.35;
        const portrait = width < height;
        setPointer(...toClient(0.55 + Math.sin(w) * 0.3, (portrait ? 0.2 : 0.35) + Math.sin(w * 1.7) * (portrait ? 0.1 : 0.18)));
      } else if (s >= 1.8) ptr.has = false;
    }

    // 1-2: scenes
    renderer.setRenderTarget(rtSolid);
    renderer.render(solid, camera);
    renderer.setRenderTarget(rtWire);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(wire, camera);

    // 3: trail
    const tu = trailMat.uniforms;
    tu.uPrev.value = maskA.texture;
    tu.uTime.value = t;
    tu.uDecay.value = Math.pow(0.962, dt * 60);
    if (ptr.has) {
      tu.uA.value.set(ptr.px, ptr.py);
      tu.uB.value.set(ptr.x, ptr.y);
      tu.uStrength.value = Math.min(1, dt * 60) * 0.32;
    } else tu.uStrength.value = 0;
    ptr.px = ptr.x; ptr.py = ptr.y;
    renderer.setRenderTarget(maskB);
    renderer.render(trailScene, ortho);
    [maskA, maskB] = [maskB, maskA];

    // 4: composite
    compMat.uniforms.tMask.value = maskA.texture;
    compMat.uniforms.uTime.value = t;
    renderer.setRenderTarget(null);
    renderer.render(compScene, ortho);

    if (!ready) { ready = true; onReady(); }
    if (running && visible && !reduced) raf = requestAnimationFrame(frame);
  }

  function toClient(u: number, v: number): [number, number] {
    const r = canvas.getBoundingClientRect();
    return [r.left + u * r.width, r.top + (1 - v) * r.height];
  }

  function kick() {
    if (!raf && running && visible) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }

  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); });
  io.observe(canvas);
  document.addEventListener('visibilitychange', () => { running = !document.hidden; kick(); });
  if (reduced) {
    // One still frame; redraw on resize only.
    ro.disconnect();
    new ResizeObserver(() => { resize(); requestAnimationFrame(frame); }).observe(canvas);
  }
  kick();
}
