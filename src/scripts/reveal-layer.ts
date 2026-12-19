/**
 * Page-wide cursor reveal. One fixed canvas sits between the section
 * backgrounds and the content. The pointer leaves a liquid trail that
 * uncovers a blueprint grid — the same idea as the hero, continued down the
 * page. Dark sections get mint lines, light sections teal ones.
 *
 * Plain WebGL2 (no three.js) so it costs a few KB. It only draws while a
 * trail is alive and stops when the trail has faded.
 */

const MAX_BANDS = 12;

const vert = `#version 300 es
in vec2 aPos; out vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

const trailFrag = `#version 300 es
precision highp float;
uniform sampler2D uPrev; uniform vec2 uA, uB; uniform float uRadius, uStrength, uAspect, uTime, uDecay, uShift;
in vec2 vUv; out vec4 o;
void main() {
  vec2 p = vUv * 3.0;
  vec2 flow = vec2(sin(p.y * 2.1 + uTime * 0.6), cos(p.x * 1.7 - uTime * 0.5)) * 0.0016 + vec2(0.0, 0.0006);
  // uShift keeps the trail attached to the content while the page scrolls.
  float prev = texture(uPrev, vUv - flow - vec2(0.0, uShift)).r * uDecay - 0.004;
  vec2 s = vec2(uAspect, 1.0);
  vec2 a = uA * s, b = uB * s, q = vUv * s, ba = b - a;
  float h = clamp(dot(q - a, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  float d = length(q - a - ba * h);
  float splat = exp(-d * d / (uRadius * uRadius)) * uStrength;
  o = vec4(clamp(prev + splat, 0.0, 1.0), 0.0, 0.0, 1.0);
}`;

const compFrag = `#version 300 es
precision highp float;
uniform sampler2D uMask; uniform vec2 uRes, uTexel; uniform float uTime, uDpr, uScroll;
uniform vec3 uBands[${MAX_BANDS}]; uniform int uCount;
in vec2 vUv; out vec4 o;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) { return 0.6 * vnoise(p) + 0.3 * vnoise(p * 2.1 + 3.7) + 0.1 * vnoise(p * 4.3 + 1.3); }
float gridLine(vec2 px, float step) {
  vec2 g = abs(fract(px / step - 0.5) - 0.5) * step;
  return 1.0 - smoothstep(0.0, 1.0, min(g.x, g.y));
}
void main() {
  vec2 css = vec2(vUv.x, 1.0 - vUv.y) * uRes / uDpr;     // CSS px from the top-left
  // Which section is this pixel in? x = top, y = bottom, z = theme (0 none, 1 light, 2 dark)
  float theme = 0.0;
  for (int i = 0; i < ${MAX_BANDS}; i++) {
    if (i >= uCount) break;
    if (css.y >= uBands[i].x && css.y < uBands[i].y) theme = uBands[i].z;
  }
  if (theme < 0.5) { o = vec4(0.0); return; }

  float m = texture(uMask, vUv).r;
  if (m < 0.01) { o = vec4(0.0); return; }
  float aspect = uRes.x / uRes.y;
  float n = fbm(vUv * vec2(aspect, 1.0) * 6.0 + vec2(uTime * 0.12, -uTime * 0.08));
  float field = m + (n - 0.5) * 0.8 * smoothstep(0.0, 0.7, m);
  float reveal = smoothstep(0.32, 0.5, field);
  float rim = smoothstep(0.22, 0.36, field) * (1.0 - smoothstep(0.36, 0.52, field));

  vec2 doc = vec2(css.x, css.y + uScroll);                // grid is fixed to the page, not the screen
  float lines = gridLine(doc, 24.0) * 0.45 + gridLine(doc, 120.0) * 0.8;

  bool dark = theme > 1.5;
  vec3 fill = dark ? vec3(0.016, 0.133, 0.176) : vec3(0.902, 0.957, 0.949);
  vec3 ink  = dark ? vec3(0.063, 0.824, 0.639) : vec3(0.0, 0.49, 0.475);
  vec3 rimC = dark ? vec3(0.4, 0.949, 0.718) : vec3(0.063, 0.824, 0.639);
  float lineA = dark ? 0.22 : 0.3;

  vec3 col = mix(fill, ink, lines * lineA);
  float a = reveal;
  col = mix(col, rimC, rim * 0.6);
  a = max(a, rim * 0.55);
  o = vec4(col * a, a);                                   // premultiplied
}`;

export function startRevealLayer(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('webgl2', { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!ctx) { canvas.remove(); return; }
  const gl: WebGL2RenderingContext = ctx;

  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
    return s;
  };
  const program = (frag: string) => {
    const p = gl.createProgram()!;
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vert));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, frag));
    gl.bindAttribLocation(p, 0, 'aPos');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link');
    const u: Record<string, WebGLUniformLocation | null> = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(p, i)!.name.replace('[0]', ''); u[name] = gl.getUniformLocation(p, name); }
    return { p, u };
  };
  const trail = program(trailFrag);
  const comp = program(compFrag);

  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const makeTarget = () => {
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer()!;
    return { tex, fb, w: 0, h: 0 };
  };
  let A = makeTarget(), B = makeTarget();
  const sizeTarget = (t: ReturnType<typeof makeTarget>, w: number, h: number) => {
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    t.w = w; t.h = h;
  };

  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  let W = 1, H = 1;
  function resize() {
    W = innerWidth; H = innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const mw = Math.max(1, Math.round(W / 4)), mh = Math.max(1, Math.round(H / 4));
    sizeTarget(A, mw, mh); sizeTarget(B, mw, mh);
    kick();
  }

  // ---------- sections: where each one is on screen, and whether it is dark ----------
  const sections = [...document.querySelectorAll<HTMLElement>('[data-band]')].slice(0, MAX_BANDS);
  const bands = new Float32Array(MAX_BANDS * 3);
  function readBands() {
    sections.forEach((el, i) => {
      const r = el.getBoundingClientRect();
      bands[i * 3] = r.top; bands[i * 3 + 1] = r.bottom;
      bands[i * 3 + 2] = el.dataset.band === 'none' ? 0 : el.classList.contains('dark') ? 2 : 1;
    });
  }

  // ---------- pointer ----------
  const ptr = { x: 0, y: 0, px: 0, py: 0, has: false, moved: false };
  let lastCX = -1, lastCY = -1;
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    // Chrome fires a pointermove after each scroll step even when the mouse is still.
    // Only real movement paints, otherwise scrolling stamps blobs under a resting cursor.
    if (e.clientX === lastCX && e.clientY === lastCY) return;
    lastCX = e.clientX; lastCY = e.clientY;
    const x = e.clientX / W, y = 1 - e.clientY / H;
    if (!ptr.has) { ptr.px = x; ptr.py = y; }
    ptr.x = x; ptr.y = y; ptr.has = true; ptr.moved = true;
    kick();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { ptr.has = false; });
  // The hero's one-off teaching sweep moves this trail too.
  addEventListener('reveal-point', (e) => {
    const [cx, cy] = (e as CustomEvent<[number, number]>).detail;
    const x = cx / W, y = 1 - cy / H;
    if (!ptr.has) { ptr.px = x; ptr.py = y; }
    ptr.x = x; ptr.y = y; ptr.has = true; ptr.moved = true;
    kick();
  });

  let lastScroll = scrollY;
  // Pinned (sticky) stages, e.g. the services deck: while one fills the screen the
  // content does not move, so neither may the trail or the grid.
  const pins = [...document.querySelectorAll<HTMLElement>('[data-pin]')];
  const pinned = () => pins.some((el) => {
    if (!el.closest('.on')) return false;
    const r = el.getBoundingClientRect();
    return r.top <= 0 && r.bottom >= H;
  });
  let visualScroll = scrollY; // how far the content has actually moved on screen
  addEventListener('scroll', () => { if (alive) kick(); }, { passive: true });

  // ---------- loop ----------
  let raf = 0, last = 0, t = 0, alive = false, idleSince = 0;
  function frame(now: number) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now; t = now / 1000; // wall clock, shared with the hero so the liquid edges line up

    let dy = scrollY - lastScroll; lastScroll = scrollY;
    if (dy !== 0 && pinned()) dy = 0;
    visualScroll += dy;
    readBands();

    // trail
    gl.bindFramebuffer(gl.FRAMEBUFFER, B.fb);
    gl.viewport(0, 0, B.w, B.h);
    gl.useProgram(trail.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.tex);
    gl.uniform1i(trail.u.uPrev, 0);
    gl.uniform2f(trail.u.uA, ptr.px, ptr.py);
    gl.uniform2f(trail.u.uB, ptr.x, ptr.y);
    gl.uniform1f(trail.u.uRadius, 0.085);
    gl.uniform1f(trail.u.uStrength, ptr.has && ptr.moved ? Math.min(1, dt * 60) * 0.32 : 0);
    gl.uniform1f(trail.u.uAspect, W / H);
    gl.uniform1f(trail.u.uTime, t);
    gl.uniform1f(trail.u.uDecay, Math.pow(0.962, dt * 60));
    gl.uniform1f(trail.u.uShift, dy / H);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    [A, B] = [B, A];
    ptr.px = ptr.x; ptr.py = ptr.y;
    if (ptr.moved) idleSince = now;
    ptr.moved = false;

    // composite
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(comp.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.tex);
    gl.uniform1i(comp.u.uMask, 0);
    gl.uniform2f(comp.u.uRes, canvas.width, canvas.height);
    gl.uniform1f(comp.u.uTime, t);
    gl.uniform1f(comp.u.uDpr, dpr);
    gl.uniform1f(comp.u.uScroll, visualScroll);
    gl.uniform3fv(comp.u.uBands, bands);
    gl.uniform1i(comp.u.uCount, sections.length);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // The trail is gone ~3 s after the pointer stops: stop drawing until it moves again.
    alive = now - idleSince < 3200;
    if (alive && !document.hidden) raf = requestAnimationFrame(frame);
    else { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
  }
  function kick() {
    alive = true;
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }

  addEventListener('resize', resize);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); canvas.remove(); delete document.documentElement.dataset.reveal; });
  resize();
  document.documentElement.dataset.reveal = 'on';
}
