// Shared kit for the Stav mini games: canvas setup, cartoon faces, sound, storage, particles.
// Plain ES module, no dependencies.

export const PAL = {
  cream: '#fff6e6', paper: '#ffeccb', gold: '#f2b134', goldDeep: '#c98512',
  plum: '#4a2545', plumSoft: '#7b4b75', coral: '#ff7a5c', pink: '#ffb3b0',
  leaf: '#e2762f', mint: '#8fd3b6', sky: '#a9dcf0',
};
const TAU = Math.PI * 2;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));

/* ---------- canvas ---------- */
// Fullscreen canvas in CSS pixels. onResize(w, h, safe) also runs once immediately.
// safe = {top,right,bottom,left}: notch / Dynamic Island / home bar insets.
export function setupCanvas(canvas, onResize) {
  const ctx = canvas.getContext('2d');
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;' +
    'padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
  document.body.appendChild(probe);
  const view = { ctx, w: 0, h: 0, dpr: 1, safe: { top: 0, right: 0, bottom: 0, left: 0 } };
  const fit = () => {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const cs = getComputedStyle(probe);
    view.safe = {
      top: parseFloat(cs.paddingTop) || 0, right: parseFloat(cs.paddingRight) || 0,
      bottom: parseFloat(cs.paddingBottom) || 0, left: parseFloat(cs.paddingLeft) || 0,
    };
    Object.assign(view, { w, h, dpr });
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    onResize && onResize(w, h, view.safe);
  };
  addEventListener('resize', fit);
  addEventListener('orientationchange', () => setTimeout(fit, 250));
  fit();
  return view;
}

// Fixed-step loop. update(dt) always gets 1/120 s; render(alpha) once per frame.
// Works the same at 60 and 120 Hz and never spirals after the tab was hidden.
export function startLoop(update, render) {
  const STEP = 1 / 120;
  let last = performance.now(), acc = 0;
  const frame = (now) => {
    acc += Math.min(0.1, (now - last) / 1000);
    last = now;
    while (acc >= STEP) { update(STEP); acc -= STEP; }
    render(acc / STEP);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// Pre-render a drawing to an offscreen canvas. draw(ctx, w, h) works in CSS pixels.
export function sprite(w, h, dpr, draw) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr);
  const g = c.getContext('2d');
  g.scale(dpr, dpr);
  draw(g, w, h);
  return c;
}

/* ---------- faces ---------- */
const ell = (g, x, y, rx, ry, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); };

function eyes(g, o, iris) {
  const { mood, look = [0, 0], blink = 0 } = o;
  for (const s of [-1, 1]) {
    const x = s * 0.34, y = 0.02;
    g.lineCap = 'round';
    if (mood === 'dizzy') {
      g.strokeStyle = PAL.plum; g.lineWidth = 0.06; g.beginPath();
      g.moveTo(x - 0.1, y - 0.1); g.lineTo(x + 0.1, y + 0.1);
      g.moveTo(x + 0.1, y - 0.1); g.lineTo(x - 0.1, y + 0.1); g.stroke();
      continue;
    }
    if (mood === 'love') {
      g.fillStyle = '#ff4d6d'; g.beginPath(); g.moveTo(x, y + 0.17);
      g.bezierCurveTo(x - 0.3, y - 0.04, x - 0.13, y - 0.23, x, y - 0.08);
      g.bezierCurveTo(x + 0.13, y - 0.23, x + 0.3, y - 0.04, x, y + 0.17); g.fill();
      continue;
    }
    if (mood === 'yum' || mood === 'yuck' || blink > 0.6) {
      const up = mood === 'yum' ? -1 : 1;
      g.strokeStyle = PAL.plum; g.lineWidth = 0.055; g.beginPath();
      if (mood === 'yuck') {
        g.moveTo(x + s * 0.13, y - 0.09); g.lineTo(x - s * 0.09, y); g.lineTo(x + s * 0.13, y + 0.09);
      } else {
        g.moveTo(x - 0.14, y - up * 0.03);
        g.quadraticCurveTo(x, y + up * 0.14, x + 0.14, y - up * 0.03);
      }
      g.stroke();
      continue;
    }
    const big = mood === 'wow' || mood === 'scared' ? 1.18 : 1;
    g.fillStyle = '#fff'; ell(g, x, y, 0.155 * big, 0.175 * big); g.fill();
    const px = x + clamp(look[0], -1, 1) * 0.05, py = y + clamp(look[1], -1, 1) * 0.06;
    g.fillStyle = iris; ell(g, px, py, 0.105, 0.12); g.fill();
    g.fillStyle = '#2b1622'; ell(g, px, py, 0.06, 0.07); g.fill();
    g.fillStyle = '#fff'; ell(g, px - 0.035, py - 0.045, 0.032, 0.036); g.fill();
    g.strokeStyle = PAL.plum; g.lineWidth = 0.045; g.beginPath();
    g.ellipse(x, y, 0.16 * big, 0.18 * big, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
    if (o.lashes) {
      g.lineWidth = 0.035; g.beginPath();
      g.moveTo(x + s * 0.14, y - 0.09); g.lineTo(x + s * 0.21, y - 0.15); g.stroke();
    }
  }
}

function mouth(g, o) {
  const { mood, open = 0, y = 0.4 } = o;
  g.strokeStyle = '#a8364a'; g.fillStyle = '#8c2438'; g.lineWidth = 0.05;
  g.lineCap = 'round'; g.lineJoin = 'round';
  if (open > 0.05) {                       // open mouth, 0..1, for catching food
    const ry = 0.06 + 0.24 * open;
    ell(g, 0, y + 0.06, 0.13 + 0.13 * open, ry); g.fill(); g.stroke();
    g.save(); g.clip(); g.fillStyle = '#ff8a94';
    ell(g, 0, y + 0.06 + ry * 0.75, 0.17, ry * 0.5); g.fill(); g.restore();
    return;
  }
  g.beginPath();
  if (mood === 'happy' || mood === 'love') {
    g.moveTo(-0.23, y - 0.04); g.quadraticCurveTo(0, y + 0.02, 0.23, y - 0.04);
    g.quadraticCurveTo(0.17, y + 0.25, 0, y + 0.25); g.quadraticCurveTo(-0.17, y + 0.25, -0.23, y - 0.04);
    g.closePath(); g.fill(); g.stroke(); g.save(); g.clip();
    g.fillStyle = '#fff'; g.fillRect(-0.3, y - 0.08, 0.6, 0.13);
    g.fillStyle = '#ff8a94'; ell(g, 0, y + 0.26, 0.13, 0.09); g.fill();
    g.restore();
  } else if (mood === 'wow') { ell(g, 0, y + 0.05, 0.09, 0.12); g.fill(); g.stroke(); }
  else if (mood === 'scared' || mood === 'dizzy') {
    g.moveTo(-0.2, y + 0.06);
    for (let i = 1; i <= 6; i++) g.lineTo(-0.2 + i * 0.066, y + (i % 2 ? 0 : 0.08));
    g.stroke();
  } else if (mood === 'sad') { g.moveTo(-0.15, y + 0.1); g.quadraticCurveTo(0, y - 0.05, 0.15, y + 0.1); g.stroke(); }
  else if (mood === 'yuck') {
    g.moveTo(-0.2, y); g.quadraticCurveTo(0, y - 0.09, 0.2, y + 0.02); g.stroke();
    g.fillStyle = '#ff8a94'; g.beginPath(); g.moveTo(-0.07, y - 0.03);
    g.quadraticCurveTo(-0.08, y + 0.2, 0.02, y + 0.2); g.quadraticCurveTo(0.12, y + 0.2, 0.1, y - 0.02); g.fill(); g.stroke();
  } else { g.moveTo(-0.18, y); g.quadraticCurveTo(0, y + 0.15, 0.18, y); g.stroke(); }
}

/**
 * Only the facial features (eyes, blush, nose + gold stud, mouth). Use it to put Stav's face on anything.
 * r = face radius. o: mood ('smile'|'happy'|'wow'|'scared'|'sad'|'yum'|'yuck'|'love'|'dizzy'),
 * look [-1..1,-1..1], blink 0..1, open 0..1, puff 0..1 (full cheeks)
 */
export function drawFeatures(g, x, y, r, o = {}) {
  const m = { mood: 'smile', lashes: true, puff: 0, ...o };
  g.save(); g.translate(x, y); g.scale(r, r);
  g.fillStyle = `rgba(255,110,110,${0.34 + m.puff * 0.25})`;
  for (const s of [-1, 1]) { ell(g, s * (0.56 + m.puff * 0.06), 0.28, 0.17 + m.puff * 0.08, 0.12 + m.puff * 0.09); g.fill(); }
  if (m.mood === 'sad' || m.mood === 'scared') {
    g.strokeStyle = '#b98134'; g.lineWidth = 0.05; g.lineCap = 'round'; g.beginPath();
    for (const s of [-1, 1]) { g.moveTo(s * 0.46, -0.24); g.lineTo(s * 0.24, -0.33); } g.stroke();
  }
  eyes(g, m, '#9a6b32');
  g.strokeStyle = 'rgba(176,92,74,.75)'; g.lineWidth = 0.04; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-0.05, 0.23); g.quadraticCurveTo(0, 0.28, 0.06, 0.23); g.stroke();
  g.fillStyle = PAL.gold; ell(g, 0.095, 0.215, 0.026, 0.026); g.fill();
  mouth(g, m);
  g.restore();
}

function starPath(g, x, y, r, rot = 0) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot - Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.45 : r;
    g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  g.closePath();
}
export function drawStar(g, x, y, r, rot = 0, fill = PAL.gold, stroke = PAL.goldDeep) {
  starPath(g, x, y, r, rot); g.lineJoin = 'round';
  g.fillStyle = fill; g.fill(); g.strokeStyle = stroke; g.lineWidth = r * 0.14; g.stroke();
}

/**
 * Stav's whole head: long honey-blond hair, centre part, star earrings, gold nose stud.
 * (x, y) = face centre, r = face radius. Drawing spans about x±1.35r, y-1.2r .. y+1.75r.
 * o: everything in drawFeatures, plus sway -1..1 (hair and earrings swing).
 */
export function drawStav(g, x, y, r, o = {}) {
  const sway = clamp(o.sway || 0, -1, 1) * 0.16, puff = o.puff || 0;
  g.save(); g.translate(x, y); g.scale(r, r); g.lineJoin = 'round';
  // back hair
  g.beginPath(); g.moveTo(0, -1.16);
  g.bezierCurveTo(0.95, -1.2, 1.2, -0.5, 1.16, 0.2);
  g.bezierCurveTo(1.14, 0.8, 1.36 + sway, 1.2, 1.1 + sway, 1.68);
  g.quadraticCurveTo(0.8 + sway, 1.78, 0.52 + sway, 1.5);
  g.lineTo(-0.52 + sway, 1.5);
  g.quadraticCurveTo(-0.8 + sway, 1.78, -1.1 + sway, 1.68);
  g.bezierCurveTo(-1.36 + sway, 1.2, -1.14, 0.8, -1.16, 0.2);
  g.bezierCurveTo(-1.2, -0.5, -0.95, -1.2, 0, -1.16); g.closePath();
  const hair = g.createLinearGradient(0, -1.2, 0, 1.7);
  hair.addColorStop(0, '#f3cd79'); hair.addColorStop(0.55, '#e4b159'); hair.addColorStop(1, '#cf9340');
  g.fillStyle = hair; g.fill(); g.strokeStyle = '#a86f2a'; g.lineWidth = 0.055; g.stroke();
  g.strokeStyle = 'rgba(168,111,42,.45)'; g.lineWidth = 0.035; g.lineCap = 'round'; g.beginPath();
  for (const s of [-1, 1]) {
    g.moveTo(s * 1.0, 0.45); g.quadraticCurveTo(s * 0.98, 1.0, s * 1.0 + sway, 1.5);
    g.moveTo(s * 0.8, 0.75); g.quadraticCurveTo(s * 0.8, 1.1, s * 0.76 + sway, 1.5);
  }
  g.stroke();
  // neck and face
  g.fillStyle = '#f3c0a2'; g.beginPath(); g.roundRect(-0.25, 0.7, 0.5, 0.6, 0.18); g.fill();
  g.beginPath(); g.moveTo(-0.84, -0.12);
  g.bezierCurveTo(-0.86 - puff * 0.22, 0.5, -0.5 - puff * 0.2, 0.92, 0, 0.94);
  g.bezierCurveTo(0.5 + puff * 0.2, 0.92, 0.86 + puff * 0.22, 0.5, 0.84, -0.12);
  g.bezierCurveTo(0.8, -0.95, -0.8, -0.95, -0.84, -0.12); g.closePath();
  g.fillStyle = '#ffdcc4'; g.fill(); g.strokeStyle = '#d99a78'; g.lineWidth = 0.04; g.stroke();
  // front hair, parted in the centre
  for (const s of [-1, 1]) {
    g.beginPath(); g.moveTo(0, -1.12);
    g.bezierCurveTo(s * 0.9, -1.16, s * 1.14, -0.5, s * 1.1, 0.25);
    g.quadraticCurveTo(s * 1.06, 0.5, s * 0.93, 0.62);
    g.bezierCurveTo(s * 0.98, 0.05, s * 0.72, -0.45, 0, -0.84); g.closePath();
    g.fillStyle = '#f0c56d'; g.fill(); g.strokeStyle = '#a86f2a'; g.lineWidth = 0.04; g.stroke();
    g.strokeStyle = 'rgba(255,240,196,.8)'; g.lineWidth = 0.06; g.beginPath();
    g.moveTo(s * 0.42, -0.9); g.quadraticCurveTo(s * 0.82, -0.68, s * 0.94, -0.22); g.stroke();
  }
  // earrings: gold ball and wire stars
  for (const s of [-1, 1]) {
    const ex = s * 0.94;
    g.fillStyle = PAL.gold; ell(g, ex, 0.62, 0.05, 0.05); g.fill();
    g.strokeStyle = PAL.goldDeep; g.lineWidth = 0.025; g.beginPath(); g.moveTo(ex, 0.65); g.lineTo(ex + sway, 1.1); g.stroke();
    drawStar(g, ex + sway * 0.4, 0.78, 0.08); drawStar(g, ex + sway * 0.9, 1.0, 0.13);
  }
  g.restore();
  drawFeatures(g, x, y, r * 0.98, o);
}

/** Yonatan's head: dark curls, short beard. Cameo only. Same options as drawStav. */
export function drawYonatan(g, x, y, r, o = {}) {
  g.save(); g.translate(x, y); g.scale(r, r);
  g.fillStyle = '#d79f78'; for (const s of [-1, 1]) { ell(g, s * 0.86, 0.12, 0.14, 0.2); g.fill(); }
  const face = () => { g.beginPath(); g.moveTo(-0.8, -0.2); g.bezierCurveTo(-0.84, 0.6, -0.5, 1.02, 0, 1.04);
    g.bezierCurveTo(0.5, 1.02, 0.84, 0.6, 0.8, -0.2); g.bezierCurveTo(0.76, -0.95, -0.76, -0.95, -0.8, -0.2); g.closePath(); };
  face(); g.fillStyle = '#e8b48d'; g.fill();
  g.save(); face(); g.clip(); g.fillStyle = '#3a251c'; g.beginPath();
  g.moveTo(-0.95, 0.1); g.quadraticCurveTo(-0.66, 0.2, -0.5, 0.36); g.quadraticCurveTo(0, 0.18, 0.5, 0.36);
  g.quadraticCurveTo(0.66, 0.2, 0.95, 0.1); g.lineTo(0.95, 1.2); g.lineTo(-0.95, 1.2); g.fill(); g.restore();
  g.fillStyle = '#33211a';
  for (const [cx, cy, cr] of [[-0.78, -0.42, 0.24], [-0.68, -0.74, 0.29], [-0.36, -0.98, 0.31], [0, -1.06, 0.33],
    [0.36, -0.98, 0.31], [0.68, -0.74, 0.29], [0.78, -0.42, 0.24], [-0.42, -0.64, 0.27], [0, -0.68, 0.3], [0.42, -0.64, 0.27]]) { ell(g, cx, cy, cr, cr); g.fill(); }
  g.strokeStyle = 'rgba(130,88,62,.8)'; g.lineWidth = 0.04; g.lineCap = 'round';
  for (const [cx, cy] of [[-0.62, -0.78], [-0.3, -1.02], [0.08, -1.1], [0.42, -0.98], [0.7, -0.68], [-0.1, -0.72], [0.34, -0.66]]) {
    g.beginPath(); g.arc(cx, cy, 0.13, 3.3, 5.8); g.stroke();
  }
  g.strokeStyle = '#33211a'; g.lineWidth = 0.09; g.beginPath();
  for (const s of [-1, 1]) { g.moveTo(s * 0.18, -0.25); g.quadraticCurveTo(s * 0.36, -0.34, s * 0.52, -0.24); } g.stroke();
  const m = { mood: 'happy', ...o };
  eyes(g, m, '#5a3520');
  g.strokeStyle = '#a8694a'; g.lineWidth = 0.05; g.beginPath(); g.moveTo(-0.08, 0.25); g.quadraticCurveTo(0, 0.32, 0.08, 0.25); g.stroke();
  mouth(g, { ...m, y: 0.48 });
  g.restore();
}

/* ---------- storage ---------- */
// Safari can throw on localStorage in private mode, so failures fall back to the default.
export const store = {
  get(k, d) { try { const v = localStorage.getItem('stav.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('stav.' + k, JSON.stringify(v)); } catch { /* not saved */ } },
};

/* ---------- sound ---------- */
// Synthesised, no files. iOS only starts audio inside a touch end / click, so it unlocks itself on every gesture.
let ac = null, master = null, muted = store.get('muted', false);
function unlock() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC(); master = ac.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ac.destination);
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});   // also recovers from a phone call
}
for (const e of ['touchend', 'pointerup', 'click', 'keydown']) addEventListener(e, unlock, { passive: true, capture: true });
document.addEventListener('visibilitychange', () => { if (ac && document.hidden) ac.suspend().catch(() => {}); });

export const sound = {
  get muted() { return muted; },
  toggle() { muted = !muted; store.set('muted', muted); if (master) master.gain.value = muted ? 0 : 0.5; return muted; },
  // freq Hz, dur s, o: {type, to (slide to Hz), vol, delay}
  tone(freq, dur = 0.12, o = {}) {
    if (!ac || ac.state !== 'running' || muted) return;
    const t = ac.currentTime + (o.delay || 0), osc = ac.createOscillator(), amp = ac.createGain();
    osc.type = o.type || 'triangle'; osc.frequency.setValueAtTime(freq, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    amp.gain.setValueAtTime(0.0001, t); amp.gain.exponentialRampToValueAtTime(o.vol || 0.3, t + 0.008);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(master); osc.start(t); osc.stop(t + dur + 0.02);
  },
  noise(dur = 0.1, o = {}) {
    if (!ac || ac.state !== 'running' || muted) return;
    const n = Math.ceil(ac.sampleRate * dur), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), a = ac.createGain();
    s.buffer = buf; f.type = 'lowpass'; f.frequency.value = o.freq || 1200; a.gain.value = o.vol || 0.3;
    s.connect(f).connect(a).connect(master); s.start(ac.currentTime + (o.delay || 0));
  },
  // rising pentatonic note for combos: n = 0, 1, 2...
  note(n, o = {}) { const p = [0, 2, 4, 7, 9]; const k = Math.min(n, 14); this.tone(392 * 2 ** ((p[k % 5] + 12 * Math.floor(k / 5)) / 12), 0.22, o); },
  pop() { this.tone(300, 0.09, { to: 720, type: 'sine', vol: 0.4 }); },
  thud() { this.tone(150, 0.13, { to: 60, type: 'sine', vol: 0.5 }); },
  fanfare() { [0, 2, 4, 5].forEach((n, i) => this.note(n, { delay: i * 0.09 })); },
  lose() { [440, 392, 330, 262].forEach((f, i) => this.tone(f, 0.25, { delay: i * 0.14 })); },
};

/* ---------- particles ---------- */
export class Particles {
  constructor(max = 160) { this.max = max; this.list = []; }
  // o: {n, speed, up, life, size, colors, shape: 'dot'|'star'|'heart', gravity}
  burst(x, y, o = {}) {
    const { n = 12, speed = 220, up = 60, life = 0.7, size = 6, colors = [PAL.gold, PAL.coral, PAL.cream], shape = 'dot', gravity = 600 } = o;
    for (let i = 0; i < n; i++) {
      if (this.list.length >= this.max) this.list.shift();
      const a = rand(TAU), v = rand(speed * 0.35, speed);
      this.list.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, t: 0, life: rand(life * 0.6, life), s: rand(size * 0.6, size), c: colors[i % colors.length], shape, g: gravity, r: rand(TAU) });
    }
  }
  update(dt) {
    for (const p of this.list) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += dt * 4; }
    this.list = this.list.filter((p) => p.t < p.life);
  }
  draw(g) {
    for (const p of this.list) {
      const k = 1 - p.t / p.life, s = p.s * (0.4 + 0.6 * k);
      g.globalAlpha = Math.min(1, k * 2); g.fillStyle = p.c;
      if (p.shape === 'star') { starPath(g, p.x, p.y, s, p.r); g.fill(); }
      else if (p.shape === 'heart') {
        g.beginPath(); g.moveTo(p.x, p.y + s); g.bezierCurveTo(p.x - s * 1.7, p.y - s * 0.3, p.x - s * 0.7, p.y - s * 1.4, p.x, p.y - s * 0.4);
        g.bezierCurveTo(p.x + s * 0.7, p.y - s * 1.4, p.x + s * 1.7, p.y - s * 0.3, p.x, p.y + s); g.fill();
      } else { ell(g, p.x, p.y, s, s); g.fill(); }
    }
    g.globalAlpha = 1;
  }
}

