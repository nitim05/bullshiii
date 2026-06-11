/* ════════════════════════════════════════════════════════
   VERTIGO® — anti-gravity playground
   raw WebGL particle universe + scroll-reactive everything
   0 dependencies. handle with care.
   ════════════════════════════════════════════════════════ */
(() => {
'use strict';

// the intro deserves a clean start — always boot from the top
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
scrollTo(0, 0);

/* ─── tiny toolbox ─────────────────────────────────────── */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smoother = t => t * t * t * (t * (t * 6 - 15) + 10);
// hold a shape at each end of a morph segment, glide through the middle
const holdEase = t => smoother(clamp((t - 0.18) / 0.64, 0, 1));
const easeInOutQuint = t => t < .5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2;
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE_POINTER = matchMedia('(pointer: fine)').matches;
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

// iq cosine palette — same flavour as the shader, for DOM/knot colors
const palette = t => [0, .33, .67].map(o =>
  Math.round(255 * clamp(.55 + .45 * Math.cos(6.28318 * (t + o)), 0, 1)));

/* ─── global motion state ──────────────────────────────── */
const S = {
  scroll: 0, smooth: 0, vel: 0, velSm: 0,      // scroll physics
  mx: 0, my: 0, mxS: 0, myS: 0,                // mouse, raw + smoothed (-1..1)
  mouseTouched: false,
  time: 0, shockT: 99, punch: 0,
  hue: .62, hueT: .62,
  vw: innerWidth, vh: innerHeight,
};

/* ═══ TEXT SPLITTER ═════════════════════════════════════ */
$$('[data-split]').forEach(el => {
  const text = el.textContent;
  el.textContent = '';
  el.style.setProperty('--d', (el.dataset.d || 0) + 'ms');
  let i = 0;
  text.split(' ').forEach((word, w, arr) => {
    if (!word) return;
    const wd = document.createElement('span');
    wd.className = 'wd';
    for (const ch of word) {
      const c = document.createElement('span');
      c.className = 'ch';
      c.textContent = ch;
      c.style.setProperty('--i', i++);
      wd.appendChild(c);
    }
    el.appendChild(wd);
    if (w < arr.length - 1) el.appendChild(document.createTextNode(' '));
  });
});
$$('.reveal-fade[data-d]').forEach(el => el.style.setProperty('--d', el.dataset.d + 'ms'));

/* ═══ SECTION MAP (scroll geography) ════════════════════ */
const ACCENTS = {
  hero:  ['#7b6cff', '#ff5ee6'],
  warp:  ['#ff5ee6', '#ff9d5c'],
  lab:   ['#ff8a3d', '#ffd23d'],
  float: ['#4dffa6', '#3df2ff'],
  spin:  ['#ff4d88', '#b44dff'],
  end:   ['#5c9dff', '#9d5cff'],
};
const sections = $$('main > .sec').map(el => ({ el, id: el.id, top: 0, h: 0, hue: parseFloat(el.dataset.hue) }));
const floaters = $$('.floater').map(el => ({
  el, depth: parseFloat(el.dataset.depth), spin: parseFloat(el.dataset.spin), docTop: 0,
}));
const skewEls = $$('[data-skew]');
const lab = $('#lab'), htrack = $('#htrack');
let labTop = 0, labRange = 1, hMax = 0;

function measure() {
  S.vw = innerWidth; S.vh = innerHeight;
  sections.forEach(s => { s.top = s.el.offsetTop; s.h = s.el.offsetHeight; });
  floaters.forEach(f => { f.docTop = f.el.offsetParent.offsetTop + f.el.offsetTop; });
  labTop = lab.offsetTop;
  labRange = Math.max(1, lab.offsetHeight - S.vh);
  hMax = Math.max(0, htrack.scrollWidth - S.vw);
  marquees.forEach(m => { m.unit = m.inner.scrollWidth / 3; });
}

/* ═══ MARQUEES ══════════════════════════════════════════ */
const marquees = $$('.marquee').map(el => ({
  inner: el.querySelector('.marquee-in'),
  dir: parseFloat(el.dataset.dir), x: 0, unit: 1000,
}));

/* ═══ REVEALS + COUNTERS ════════════════════════════════ */
function startObservers() {
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('inview'); io.unobserve(e.target); }
  }), { threshold: 0.15 });
  $$('.reveal, .reveal-fade').forEach(el => io.observe(el));

  const cio = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    cio.unobserve(e.target);
    const el = e.target, target = +el.dataset.count, t0 = performance.now();
    const dur = 1400;
    (function tick(now) {
      const k = clamp((now - t0) / dur, 0, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - k, 4))).toLocaleString('en-US');
      if (k < 1) requestAnimationFrame(tick);
    })(t0);
  }), { threshold: 0.6 });
  $$('.stat-n[data-count]').forEach(el => cio.observe(el));
}
if (REDUCED) {
  $$('.reveal, .reveal-fade').forEach(el => el.classList.add('inview'));
  $$('.stat-n[data-count]').forEach(el => el.textContent = (+el.dataset.count).toLocaleString('en-US'));
}

/* ═══ PRELOADER ═════════════════════════════════════════ */
const pre = $('#pre'), preNum = $('#preNum');
function bootSite() {
  measure();
  if (!REDUCED) startObservers();
}
if (REDUCED) {
  pre.classList.add('gone');
  bootSite();
} else {
  const t0 = performance.now(), DUR = 1350;
  (function count(now) {
    const k = clamp((now - t0) / DUR, 0, 1);
    preNum.textContent = Math.floor(easeInOutQuint(k) * 100);
    if (k < 1) requestAnimationFrame(count);
    else {
      pre.classList.add('done');
      bootSite();
      setTimeout(() => pre.classList.add('gone'), 950);
    }
  })(t0);
}

/* ═══ CURSOR ════════════════════════════════════════════ */
const dot = $('#cursorDot'), ring = $('#cursorRing'), curLabel = $('#cursorLabel');
let cx = -100, cy = -100, rx = -100, ry = -100;
if (FINE_POINTER) document.body.classList.add('no-cursor');
addEventListener('pointermove', e => {
  S.mouseTouched = true;
  cx = e.clientX; cy = e.clientY;
  S.mx = (e.clientX / S.vw) * 2 - 1;
  S.my = (e.clientY / S.vh) * 2 - 1;
  // fling the knots — mouse speed becomes angular momentum
  const dx = e.movementX || 0, dy = e.movementY || 0;
  knots.forEach(k => {
    k.wy = clamp(k.wy + dx * 6e-5, -.2, .2);
    k.wx = clamp(k.wx + dy * 6e-5, -.2, .2);
  });
}, { passive: true });
addEventListener('pointerover', e => {
  const t = e.target.closest('[data-cursor], a, button');
  if (t) { ring.classList.add('hot'); curLabel.textContent = t.dataset.cursor || '→'; }
  else ring.classList.remove('hot');
});

/* ═══ SHOCKWAVE + WARP-TO-TOP ═══════════════════════════ */
addEventListener('pointerdown', () => {
  if (REDUCED) return;
  S.shockT = 0; S.punch = 1;
  knots.forEach(k => {
    k.wy += (Math.random() - .5) * .25;
    k.wx += (Math.random() - .5) * .25;
  });
});
function warpToTop() {
  const from = scrollY, t0 = performance.now(), DUR = 1300;
  (function step(now) {
    const k = easeInOutQuint(clamp((now - t0) / DUR, 0, 1));
    scrollTo(0, from * (1 - k));
    if (k < 1) requestAnimationFrame(step);
  })(t0);
}
$('#again').addEventListener('click', warpToTop);
$('.logo').addEventListener('click', e => { e.preventDefault(); warpToTop(); });

/* ═══════════════════════════════════════════════════════
   WEBGL UNIVERSE — hand-rolled, no three.js in sight
   ═══════════════════════════════════════════════════════ */
const canvas = $('#gl');
const gl = canvas.getContext('webgl', { alpha: true, antialias: false, depth: false });
const N = (S.vw < 768 ? 5500 : 9000);
const knots = [];

/* ─── mat4 (column-major) ──────────────────────────────── */
const M = {
  persp(fov, asp, n, f) {
    const t = 1 / Math.tan(fov / 2), nf = 1 / (n - f);
    return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0];
  },
  mul(a, b) {
    const o = new Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  },
  rotX(a) { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; },
  rotY(a) { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; },
  trans(x, y, z) { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]; },
};

/* ─── particle shape targets (the morph zoo) ───────────── */
function makeShapes(n) {
  const G = Math.PI * (3 - Math.sqrt(5)); // golden angle
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
  const shape = fill => { const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) fill(i, a, i * 3); return a; };

  const galaxy = shape((i, a, j) => {
    const r = Math.pow(Math.random(), .65) * 7;
    const th = (i % 3) / 3 * 6.28318 + r * .55 + Math.random() * .35;
    a[j] = Math.cos(th) * r;
    a[j + 1] = gauss() * (.25 + (7 - r) * .09);
    a[j + 2] = Math.sin(th) * r;
  });
  const tunnel = shape((i, a, j) => {
    const z = lerp(-22, 10, Math.random());
    const th = Math.random() * 6.28318 + z * .14;
    const rad = 4 + Math.sin(z * .6) * .5 + Math.random() * .7;
    a[j] = Math.cos(th) * rad; a[j + 1] = Math.sin(th) * rad; a[j + 2] = z;
  });
  const cube = shape((i, a, j) => {
    const g = 12, side = 9;
    for (let k = 0; k < 3; k++)
      a[j + k] = (Math.floor(Math.random() * g) / (g - 1) - .5) * side + (Math.random() - .5) * .06;
  });
  const sphere = shape((i, a, j) => {
    if (i % 10 < 7) { // fibonacci shell
      const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(Math.max(0, 1 - y * y)), th = i * G;
      a[j] = Math.cos(th) * r * 5.5; a[j + 1] = y * 5.5; a[j + 2] = Math.sin(th) * r * 5.5;
    } else { // inner dust
      const u = Math.random() * 6.28318, v = Math.acos(2 * Math.random() - 1), r = Math.random() * 4.5;
      a[j] = Math.sin(v) * Math.cos(u) * r; a[j + 1] = Math.cos(v) * r; a[j + 2] = Math.sin(v) * Math.sin(u) * r;
    }
  });
  const torus = shape((i, a, j) => {
    const u = Math.random() * 6.28318, v = Math.random() * 6.28318;
    const R = 4.6, r = 1.6;
    const x = (R + r * Math.cos(v)) * Math.cos(u), y = r * Math.sin(v), z = (R + r * Math.cos(v)) * Math.sin(u);
    const tilt = .55, c = Math.cos(tilt), s = Math.sin(tilt); // bake a stylish tilt
    a[j] = x; a[j + 1] = y * c - z * s; a[j + 2] = y * s + z * c;
  });
  const nova = shape((i, a, j) => {
    const u = Math.random() * 6.28318, v = Math.acos(2 * Math.random() - 1);
    const r = i % 8 === 0 ? Math.random() * 1.2 : Math.pow(Math.random(), .4) * 10;
    a[j] = Math.sin(v) * Math.cos(u) * r; a[j + 1] = Math.cos(v) * r; a[j + 2] = Math.sin(v) * Math.sin(u) * r;
  });
  return [galaxy, tunnel, cube, sphere, torus, nova];
}

/* ─── torus-knot wireframes ────────────────────────────── */
function knotGeometry(p, q, scale, segs = 220) {
  const pts = new Float32Array((segs + 1) * 3);
  for (let i = 0; i <= segs; i++) {
    const t = i / segs * 6.28318;
    const r = 2 + Math.cos(q * t);
    pts[i * 3] = r * Math.cos(p * t) * scale;
    pts[i * 3 + 1] = Math.sin(q * t) * 1.4 * scale;
    pts[i * 3 + 2] = r * Math.sin(p * t) * scale;
  }
  return pts;
}

/* ─── GL boilerplate ───────────────────────────────────── */
function makeProgram(vsSrc, fsSrc) {
  const compile = (type, src) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(sh);
    return sh;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsSrc));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsSrc));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw gl.getProgramInfoLog(prog);
  return prog;
}

let GL = null; // everything the render loop needs
function initGL() {
  if (!gl) return;
  const pointProg = makeProgram(`
    attribute vec3 aPosA; attribute vec3 aPosB; attribute float aSeed;
    uniform mat4 uProj; uniform mat4 uMV;
    uniform float uMix; uniform float uTime; uniform float uShock; uniform float uSize;
    varying float vSeed; varying float vDist;
    void main(){
      vec3 p = mix(aPosA, aPosB, uMix);
      p += 0.07*vec3(sin(uTime*0.7+aSeed*31.0), cos(uTime*0.8+aSeed*47.0), sin(uTime*0.6+aSeed*61.0));
      float d = length(p) + 0.0001;
      if(uShock < 3.0){
        float w = sin(d*2.2 - uShock*9.0)*exp(-d*0.30)*exp(-uShock*1.8);
        p += (p/d)*w*2.2;
      }
      vec4 mv = uMV*vec4(p,1.0);
      gl_Position = uProj*mv;
      float dist = max(-mv.z, 0.1);
      float tw = 0.75 + 0.45*sin(uTime*2.4 + aSeed*80.0);
      gl_PointSize = clamp(uSize*tw*140.0/dist, 1.0, 15.0);
      vSeed = aSeed; vDist = dist;
    }`, `
    precision mediump float;
    varying float vSeed; varying float vDist;
    uniform float uHue;
    void main(){
      vec2 uv = gl_PointCoord*2.0 - 1.0;
      float r2 = dot(uv,uv);
      if(r2 > 1.0) discard;
      float a = exp(-r2*3.5);
      float t = uHue + vSeed*0.22 + vDist*0.008;
      vec3 col = 0.55 + 0.45*cos(6.28318*(t + vec3(0.0,0.33,0.67)));
      col += vec3(0.9)*exp(-r2*9.0)*0.55;
      a *= smoothstep(40.0, 10.0, vDist);
      gl_FragColor = vec4(col*a, a);
    }`);
  const lineProg = makeProgram(`
    attribute vec3 aPos;
    uniform mat4 uProj; uniform mat4 uMV;
    void main(){ gl_Position = uProj*uMV*vec4(aPos,1.0); }`, `
    precision mediump float;
    uniform vec3 uColor; uniform float uAlpha;
    void main(){ gl_FragColor = vec4(uColor*uAlpha, uAlpha); }`);

  const shapes = makeShapes(N).map(data => {
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return buf;
  });
  const seeds = new Float32Array(N);
  for (let i = 0; i < N; i++) seeds[i] = Math.random();
  const seedBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf);
  gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);

  [[2, 3, .55, [-6.5, 2.2, -5], 1.4, .07], [3, 2, .7, [6.5, -1.5, -9], .9, .55], [2, 5, .42, [0, 3.4, -13], .6, .82]]
    .forEach(([p, q, sc, pos, par, hueOff]) => {
      const geo = knotGeometry(p, q, sc);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, geo, gl.STATIC_DRAW);
      knots.push({ buf, count: geo.length / 3, pos, par, hueOff, rx: Math.random() * 3, ry: Math.random() * 3, wx: 0, wy: 0 });
    });

  gl.disable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE); // premultiplied additive — neon for free
  gl.clearColor(0, 0, 0, 0);

  GL = {
    pointProg, lineProg, shapes, seedBuf,
    pu: Object.fromEntries(['uProj', 'uMV', 'uMix', 'uTime', 'uShock', 'uSize', 'uHue']
      .map(n => [n, gl.getUniformLocation(pointProg, n)])),
    pa: { aPosA: gl.getAttribLocation(pointProg, 'aPosA'), aPosB: gl.getAttribLocation(pointProg, 'aPosB'), aSeed: gl.getAttribLocation(pointProg, 'aSeed') },
    lu: Object.fromEntries(['uProj', 'uMV', 'uColor', 'uAlpha'].map(n => [n, gl.getUniformLocation(lineProg, n)])),
    la: gl.getAttribLocation(lineProg, 'aPos'),
    dpr: 1, proj: null, ry: 0,
  };
  resizeGL();
}
function resizeGL() {
  if (!GL) return;
  GL.dpr = Math.min(devicePixelRatio || 1, 1.75);
  canvas.width = Math.floor(S.vw * GL.dpr);
  canvas.height = Math.floor(S.vh * GL.dpr);
  gl.viewport(0, 0, canvas.width, canvas.height);
  GL.proj = M.persp(1.0, canvas.width / canvas.height, .1, 100);
}
try { initGL(); } catch (e) { console.warn('WebGL unavailable — running flat.', e); GL = null; }

/* morph driver: scroll position → fractional shape index 0..5 */
function morphF() {
  const mid = S.smooth + S.vh * .5;
  const centers = sections.map(s => s.top + s.h / 2);
  if (mid <= centers[0]) return 0;
  for (let i = 0; i < centers.length - 1; i++)
    if (mid < centers[i + 1])
      return i + holdEase((mid - centers[i]) / (centers[i + 1] - centers[i]));
  return centers.length - 1;
}

function renderGL(dt) {
  if (!GL) return;
  const f = clamp(morphF(), 0, GL.shapes.length - 1);
  const seg = Math.min(Math.floor(f), GL.shapes.length - 2);
  const mix = f - seg;

  S.punch *= Math.exp(-dt * 3);
  const camZ = 16 - clamp(Math.abs(S.velSm) * .0012, 0, 4.5) - S.punch * 2;

  GL.ry += dt * (REDUCED ? .02 : .12 + Math.abs(S.velSm) * 4e-4);
  const rx = .12 + S.myS * .3;
  const mv = M.mul(M.trans(S.mxS * .8, -S.myS * .5, -camZ), M.mul(M.rotX(rx), M.rotY(GL.ry)));

  gl.clear(gl.COLOR_BUFFER_BIT);

  /* points */
  gl.useProgram(GL.pointProg);
  gl.uniformMatrix4fv(GL.pu.uProj, false, GL.proj);
  gl.uniformMatrix4fv(GL.pu.uMV, false, mv);
  gl.uniform1f(GL.pu.uMix, smoother(mix));
  gl.uniform1f(GL.pu.uTime, S.time);
  gl.uniform1f(GL.pu.uShock, S.shockT);
  gl.uniform1f(GL.pu.uSize, .5 * GL.dpr);
  gl.uniform1f(GL.pu.uHue, S.hue);
  // attribute pointers are global GL state and the knot pass below repoints
  // them — rebind all three streams every frame
  gl.bindBuffer(gl.ARRAY_BUFFER, GL.shapes[seg]);
  gl.enableVertexAttribArray(GL.pa.aPosA);
  gl.vertexAttribPointer(GL.pa.aPosA, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, GL.shapes[seg + 1]);
  gl.enableVertexAttribArray(GL.pa.aPosB);
  gl.vertexAttribPointer(GL.pa.aPosB, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, GL.seedBuf);
  gl.enableVertexAttribArray(GL.pa.aSeed);
  gl.vertexAttribPointer(GL.pa.aSeed, 1, gl.FLOAT, false, 0, 0);
  gl.drawArrays(gl.POINTS, 0, N);

  /* wireframe knots, tumbling + flingable */
  gl.useProgram(GL.lineProg);
  gl.uniformMatrix4fv(GL.lu.uProj, false, GL.proj);
  gl.disableVertexAttribArray(GL.pa.aPosA);
  gl.disableVertexAttribArray(GL.pa.aPosB);
  gl.disableVertexAttribArray(GL.pa.aSeed);
  gl.enableVertexAttribArray(GL.la);
  knots.forEach((k, i) => {
    k.wx *= Math.exp(-dt * .8); k.wy *= Math.exp(-dt * .8);
    k.rx += dt * .25 + k.wx; k.ry += dt * (.3 + i * .1) + k.wy;
    const bob = Math.sin(S.time * .7 + i * 2.1) * .4;
    const kmv = M.mul(
      M.trans(k.pos[0] + S.mxS * k.par, k.pos[1] - S.myS * k.par + bob, k.pos[2] - camZ + 10),
      M.mul(M.rotX(k.rx), M.rotY(k.ry)));
    gl.uniformMatrix4fv(GL.lu.uMV, false, kmv);
    const [r, g, b] = palette(S.hue + k.hueOff);
    gl.uniform3f(GL.lu.uColor, r / 255, g / 255, b / 255);
    gl.uniform1f(GL.lu.uAlpha, .4);
    gl.bindBuffer(gl.ARRAY_BUFFER, k.buf);
    gl.vertexAttribPointer(GL.la, 3, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.LINE_STRIP, 0, k.count);
  });
}

/* ═══ MAIN LOOP ═════════════════════════════════════════ */
const fpsEl = $('#fpsVal'), veloEl = $('#veloVal'), ringEl = $('#ring');
let last = performance.now(), prevScroll = 0, ringAngle = 0;
let fpsFrames = 0, fpsTime = 0, curSection = '';

function frame(now) {
  const dt = clamp((now - last) / 1000, .001, .05);
  last = now;
  S.time += dt;

  /* scroll physics */
  S.scroll = scrollY;
  const k = REDUCED ? 1 : 1 - Math.pow(.0015, dt);
  S.smooth += (S.scroll - S.smooth) * k;
  S.vel = (S.scroll - prevScroll) / dt;
  prevScroll = S.scroll;
  S.velSm = lerp(S.velSm, S.vel, .1);
  S.shockT += dt;

  /* idle drift so mobile still floats */
  if (!S.mouseTouched) {
    S.mx = Math.sin(S.time * .25) * .35;
    S.my = Math.cos(S.time * .2) * .25;
  }
  S.mxS = lerp(S.mxS, S.mx, .045);
  S.myS = lerp(S.myS, S.my, .045);

  /* current section → hue + accent */
  const mid = S.smooth + S.vh * .5;
  for (const s of sections) {
    if (mid >= s.top && mid < s.top + s.h && curSection !== s.id) {
      curSection = s.id;
      S.hueT = s.hue;
      const [a, b] = ACCENTS[s.id];
      document.documentElement.style.setProperty('--acc', a);
      document.documentElement.style.setProperty('--acc2', b);
      break;
    }
  }
  S.hue = lerp(S.hue, S.hueT, 1 - Math.pow(.05, dt));

  /* DOM choreography */
  const skew = REDUCED ? 0 : clamp(S.velSm * .0045, -9, 9);
  for (const el of skewEls) el.style.transform = `skewY(${skew.toFixed(3)}deg)`;

  const p = clamp((S.smooth - labTop) / labRange, 0, 1);
  htrack.style.transform = `translate3d(${(-p * hMax).toFixed(1)}px,0,0)`;

  for (const f of floaters) {
    const par = (S.smooth + S.vh * .5 - f.docTop) * f.depth * .07;
    const x = S.mxS * f.depth * 26, y = S.myS * f.depth * 26 + par;
    f.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${(S.time * f.spin).toFixed(1)}deg)`;
  }

  for (const m of marquees) {
    m.x -= m.dir * (84 + Math.abs(S.velSm) * .25) * dt;
    if (m.x <= -m.unit) m.x += m.unit;
    if (m.x > 0) m.x -= m.unit;
    m.inner.style.transform = `translate3d(${m.x.toFixed(1)}px,0,0)`;
  }

  ringAngle += dt * (30 + Math.abs(S.velSm) * .12);
  ringEl.style.transform = `rotate(${(ringAngle % 360).toFixed(2)}deg)`;
  veloEl.textContent = (Math.round(Math.abs(S.velSm) / 10) * 10).toLocaleString('en-US');

  /* cursor */
  if (FINE_POINTER) {
    rx = lerp(rx, cx, .2); ry = lerp(ry, cy, .2);
    dot.style.transform = `translate(${cx - 4}px,${cy - 4}px)`;
    const r = ring.classList.contains('hot') ? 42 : 22;
    ring.style.transform = `translate(${rx - r}px,${ry - r}px)`;
  }

  /* fps meter */
  fpsFrames++; fpsTime += dt;
  if (fpsTime >= .5) {
    fpsEl.textContent = Math.min(999, Math.round(fpsFrames / fpsTime));
    fpsFrames = 0; fpsTime = 0;
  }

  renderGL(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/* ═══ HOUSEKEEPING ══════════════════════════════════════ */
addEventListener('resize', () => { measure(); resizeGL(); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
addEventListener('load', measure);
measure();

canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); GL = null; });

/* tilt the lab cards toward the cursor (mouse only — fingers just scroll) */
if (FINE_POINTER) $$('.card').forEach(card => {
  card.addEventListener('pointermove', e => {
    const r = card.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - .5;
    const py = (e.clientY - r.top) / r.height - .5;
    card.style.transform = `perspective(900px) rotateY(${px * 14}deg) rotateX(${-py * 14}deg) translateZ(8px)`;
  });
  card.addEventListener('pointerleave', () => {
    card.style.transform = 'perspective(900px) rotateY(0deg) rotateX(0deg)';
    card.style.transition = 'transform .6s cubic-bezier(.16,1,.3,1)';
    setTimeout(() => card.style.transition = '', 600);
  });
});

console.log('%cVERTIGO® %c gravity is a suggestion — 0 libraries, 1 canvas, ∞ vibes',
  'font-weight:900;font-size:16px;color:#7b6cff', 'color:#999');
})();
