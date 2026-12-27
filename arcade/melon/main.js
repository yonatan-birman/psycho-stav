import { PAL, clamp, lerp, rand, setupCanvas, startLoop, sprite, drawStav, sound, store, Particles } from '../shared/kit.js';
import { World } from './physics.js';
import { TIERS, drawBody, drawFace, drawGloss, drawTier, drawScene, drawJarFront } from './art.js';

const $ = (id) => document.getElementById(id);
const W = 400, FLOOR = 500, HELD_Y = -50, LAST = TIERS.length - 1;   // world units; y = 0 is the danger line
const DROP_WEIGHTS = [34, 28, 20, 12, 6], COOLDOWN = 0.42, OVER_TIME = 2, COMBO_TIME = 1.5, BANG = 1000;
const TAU = Math.PI * 2, calm = matchMedia('(prefers-reduced-motion: reduce)');
const world = new World(W, FLOOR);
const parts = new Particles(260);

const S = {
  screen: 'start', score: 0, best: store.get('melon.best', 0), held: 0, next: 0, aim: W / 2, x: W / 2, cool: 0, heldPop: 1, hy: HELD_Y,
  combo: 0, comboT: 0, danger: 0, top: 0, dropped: 0, endT: 0, record: false,
  seen: new Set(store.get('melon.seen', [])), dragging: null, queued: null, resume: false, first: false, dirty: false, saveT: 0,
};
let time = 0, shake = 0, flash = 0, manual = false, ghosts = [], rings = [], texts = [];
let rng = Math.random;

/* ---------- layout and sprites ---------- */
let L = { x: 0, y: 0, s: 1, w: W, floor: FLOOR }, art = null;
const view = setupCanvas($('game'), layout);
function layout(w, h, safe) {
  const col = Math.min(w, 460), top = safe.top + 68, bottom = h - safe.bottom - 57;
  const s = Math.min((col - 34) / W, (bottom - top) / (FLOOR + 112));
  const spare = bottom - top - (FLOOR + 112) * s;
  L = { x: (w - W * s) / 2, y: top + 96 * s + spare * 0.55, s, w: W, floor: FLOOR };
  if (art) build();
}
function build() {
  const { dpr, w, h } = view, k = L.s;
  const body = TIERS.map((t, i) => { const R = t.r * k, c = sprite(R * 2.6, R * 2.6, dpr, (g) => drawBody(g, R * 1.3, R * 1.3, R, i)); c.ext = t.r * 1.3; return c; });
  art = {
    bg: sprite(w, h, dpr, (g) => drawScene(g, w, h, L)),
    jar: sprite(w, h, dpr, (g) => drawJarFront(g, L)),
    gloss: sprite(150, 150, 2, (g) => drawGloss(g, 75, 75, 72)),
    body, faces: new Map(),
  };
  drawHud();
}
// Small faces are cached per mood and look direction; big ones are few enough to draw live.
function face(tier, mood, blink, lx, ly) {
  const qx = Math.round(lx * 1.5) / 1.5, qy = Math.round(ly * 1.5) / 1.5, key = `${tier}|${mood}|${blink ? 1 : 0}|${qx}|${qy}`;
  let c = art.faces.get(key);
  if (!c) {
    const R = TIERS[tier].r * L.s;
    c = sprite(R * 2, R * 2, view.dpr, (g) => drawFace(g, R, R, R, tier, { mood, blink: blink ? 1 : 0, look: [qx, qy] }));
    if (art.faces.size > 240) art.faces.clear();                       // keeps canvas memory bounded on iOS
    art.faces.set(key, c);
  }
  return c;
}

/* ---------- small DOM canvases ---------- */
function fitCanvas(c, w, h) {
  const d = view.dpr || 2; c.width = Math.round(w * d); c.height = Math.round(h * d);
  const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); return g;
}
function drawNext() { const r = [12, 14, 17, 17, 19][S.next]; drawTier(fitCanvas($('next'), 44, 44), 22, 23, r, S.next, {}); }
function drawStrip() {
  const c = $('evo'), w = c.clientWidth, h = c.clientHeight, g = fitCanvas(c, w, h), cell = (w - 16) / TIERS.length, d = view.dpr;
  TIERS.forEach((t, i) => {
    const x = w - 8 - cell * (i + 0.5), y = h / 2 + 1, r = Math.min(cell * 0.41, 9.5 + i * 0.65);
    if (S.seen.has(i)) { drawTier(g, x, y, r, i, {}); return; }
    const sil = sprite(r * 3, r * 3, d, (q) => { drawBody(q, r * 1.5, r * 1.5, r, i); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#d9c0a8'; q.fillRect(0, 0, r * 3, r * 3); });
    g.drawImage(sil, x - r * 1.5, y - r * 1.5, r * 3, r * 3);
    g.fillStyle = PAL.cream; g.font = `800 ${r * 1.15}px Rubik`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', x, y + 1);
  });
}
function drawHero() {
  const g = fitCanvas($('hero'), 326, 226);
  for (const [t, x, y, r, mood, look] of [[5, 42, 84, 28, 'smile', [1, 0.5]], [6, 284, 80, 32, 'happy', [-1, 0.5]], [9, 280, 166, 38, 'smile', [-0.6, -0.8]], [3, 45, 164, 35, 'happy', [0.6, -0.8]]]) drawTier(g, x, y, r, t, { mood, look });
  drawStav(g, 163, 92, 67, { mood: 'happy', sway: 0.1 });
  drawTier(g, 116, 198, 22, 0, { mood: 'happy', look: [0.5, -1] }); drawTier(g, 208, 200, 20, 1, { mood: 'yum' });
}
function drawHud() { drawNext(); drawStrip(); drawHero(); $('score').textContent = S.score; $('best').textContent = Math.max(S.best, S.score); }

/* ---------- toast ---------- */
const queue = []; let toastOn = false, toastTimer = 0;
function toast(tier) { queue.push(tier); if (!toastOn) nextToast(); }
function nextToast() {
  const el = $('toast'), t = queue.shift();
  if (t === undefined) { toastOn = false; return; }
  toastOn = true;
  drawTier(fitCanvas(el.querySelector('canvas'), 48, 48), 24, 26, 19, t, { mood: 'happy' });
  el.querySelector('b').textContent = TIERS[t].name; el.querySelector('span').textContent = TIERS[t].quip;
  el.hidden = false; el.className = 'in';
  toastTimer = setTimeout(() => { el.className = 'out'; toastTimer = setTimeout(() => { el.hidden = true; nextToast(); }, 240); }, queue.length ? 1500 : 2300);
}
function clearToasts() { queue.length = 0; clearTimeout(toastTimer); toastOn = false; $('toast').hidden = true; }

/* ---------- rules ---------- */
function pick() {
  if (S.dropped < 2) return rng() < 0.65 ? 0 : 1;
  let r = rng() * DROP_WEIGHTS.reduce((a, b) => a + b);
  for (let i = 0; i < DROP_WEIGHTS.length; i++) if ((r -= DROP_WEIGHTS[i]) < 0) return i;
  return 0;
}
function meet(tier) {
  S.top = Math.max(S.top, tier);
  if (S.seen.has(tier)) return false;
  S.seen.add(tier); store.set('melon.seen', [...S.seen]); drawStrip(); toast(tier); return true;
}
function addBall(tier, x, y, extra) {
  const r = TIERS[tier].r;
  return world.add(clamp(x, r, W - r), Math.min(y, FLOOR - r), r, {
    tier, full: r, age: 0, landed: false, wait: 0, over: 0, pop: 0, sq: 0, sv: 0, sa: 0, happy: 0, blink: rand(1, 5), lx: 0, ly: 0, ...extra,
  });
}
// Never start inside the pile, even when it towers over the rim.
const heldY = (x, r) => Math.min(HELD_Y, landing(x, r) - 3);
function drop(x) {
  if (S.screen !== 'play' || S.cool > 0) return false;
  const t = S.held, r = TIERS[t].r;
  const b = addBall(t, clamp(x, r, W - r), heldY(clamp(x, r, W - r), r), { vy: 220, w: rng() * 1.2 - 0.6 });
  b.sq = 0.12; b.sa = 0;
  S.dropped++; S.held = S.next; S.next = pick(); S.cool = COOLDOWN; S.heldPop = 0;
  sound.tone(520, 0.1, { to: 260, type: 'sine', vol: 0.22 });
  meet(t); drawNext();
  const nb = $('nextbox'); nb.classList.remove('pop'); void nb.offsetWidth; nb.classList.add('pop');
  S.dirty = true; return true;
}
const PRAISE = { 3: 'יפה!', 4: 'איזו שרשרת!', 5: 'תשאירי משהו לאחרות', 7: 'מה הולך פה?!', 9: 'סתיו, די!' };
function addScore(n) { S.score += n; const el = $('score'); el.textContent = S.score; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); if (S.score > S.best) $('best').textContent = S.score; }
function merge(a, b) {
  const t = a.tier, x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
  for (const q of [a, b]) { ghosts.push({ tier: t, x: q.x, y: q.y, a: q.a, tx: x, ty: y, t: 0 }); world.remove(q); }
  world.wake();
  S.combo = S.comboT > 0 ? S.combo + 1 : 1; S.comboT = COMBO_TIME;
  const mult = 1 + (S.combo - 1) * 0.5;
  sound.note(S.combo - 1 + Math.floor(t / 4), { vol: 0.34 }); sound.tone(180 - t * 9, 0.14, { to: 90 - t * 4, type: 'sine', vol: 0.3 });
  S.dirty = true;
  if (t === LAST) return bigBang(x, y);
  const pts = Math.round(((t + 1) * (t + 2)) / 2 * mult), n = t + 1, tr = TIERS[n], r0 = TIERS[t].r;
  addScore(pts);
  const nb = addBall(n, x, y, { vx: (a.vx + b.vx) / 4, vy: (a.vy + b.vy) / 4, a: a.a * 0.5, w: (a.w + b.w) / 4, landed: true, age: 1, wait: 0.17, pop: 1, happy: 1.1 });
  world.setRadius(nb, r0 * 0.8);             // starts small and grows, so a ball caught between the two is eased out
  for (const q of world.balls) if (q !== nb) {                       // neighbours feel it
    const d = Math.hypot(q.x - x, q.y - y); if (d < tr.r + q.r + 24) { q.sv += 3.2; q.sa = Math.atan2(q.y - y, q.x - x); q.happy = Math.max(q.happy, 0.5); }
  }
  parts.burst(x, y, { n: 8 + n * 2, speed: 150 + n * 22, size: 5 + n * 0.55, colors: tr.fx, up: 80 });
  if (n >= 4) parts.burst(x, y, { n: 3 + n, speed: 190 + n * 20, size: 8 + n * 0.5, shape: n % 3 ? 'star' : 'heart', colors: [PAL.gold, tr.fx[0]], life: 0.95 });
  rings.push({ x, y, r: r0 * 0.7, to: tr.r * 1.75, t: 0, life: 0.38, c: tr.fx[0] });
  for (const o of texts) if (o.ltr && Math.hypot(o.x - x, o.y - y) < 60) o.life = Math.min(o.life, o.t + 0.12);   // one number per spot
  texts.push({ x, y: y - tr.r * 0.4, s: `+${pts}`, size: 21 + n * 1.6 + Math.min(S.combo, 6) * 2, t: 0, life: 0.95, c: '#fff6e6', ltr: true });
  if (PRAISE[S.combo]) texts.push({ x: W / 2, y: 120, s: PRAISE[S.combo], size: 36, t: 0, life: 1.25, c: '#ffd775' });
  if (n >= 6) shake = Math.max(shake, (n - 4) * 1.1);
  if (navigator.vibrate) navigator.vibrate(8 + n * 2);
  if (meet(n) && n >= 5) sound.fanfare();
}
function bigBang(x, y) {
  addScore(BANG); flash = 1; shake = 14; S.top = LAST;
  for (let i = 0; i < 3; i++) rings.push({ x, y, r: 60, to: 420 + i * 120, t: -i * 0.13, life: 0.9, c: ['#ffe08a', '#ff9be0', '#8f7bff'][i] });
  parts.burst(x, y, { n: 120, speed: 720, size: 13, shape: 'star', colors: ['#ffe08a', '#ff9be0', '#8f7bff', '#fff'], life: 1.9, gravity: 260 });
  parts.burst(x, y, { n: 60, speed: 460, size: 11, shape: 'heart', colors: ['#ff4d6d', '#ffb3b0'], life: 1.7, gravity: 200 });
  texts.push({ x: W / 2, y: 170, s: 'המפץ הגדול!', size: 54, t: 0, life: 2.4, c: '#ffd775' }, { x: W / 2, y: 228, s: `+${BANG}`, size: 40, t: 0, life: 2.4, c: '#fff6e6', ltr: true });
  for (const b of world.balls) { b.happy = 2.4; b.sv += 5; }
  sound.fanfare(); for (let i = 0; i < 9; i++) sound.note(i, { delay: 0.35 + i * 0.07 }); sound.noise(0.7, { freq: 500, vol: 0.5 });
}
world.onHit = (a, b, v, nx, ny) => {
  if (S.screen === 'over') return;
  for (const q of [a, b]) if (q) { if (!q.landed) q.landed = true; if (v > 120) { q.sv += Math.min(v / 90, 6) * (q === a ? 1 : 0.6); q.sa = Math.atan2(ny, nx); } }
  if (v > 260 && S.screen === 'play') sound.tone(clamp(230 - a.r, 90, 215), 0.08, { to: 70, type: 'sine', vol: clamp(v / 4500, 0.05, 0.26) });
};

/* ---------- simulation ---------- */
function tick(dt) {
  time += dt;
  if (S.screen === 'end') { S.endT += dt; if (S.endT > 0.95) showOver(); effects(dt); return; }
  if (S.screen === 'over') { effects(dt); return; }
  if (S.screen === 'start' && S.resume) { effects(dt); return; }       // a saved run waits, frozen, behind the menu
  for (const b of world.balls) {
    b.age += dt; b.wait = Math.max(0, b.wait - dt);
    if (b.r < b.full) { world.setRadius(b, Math.min(b.full, b.r + (b.full * 1.6) * dt)); b.asleep = false; b.rest = 0; }
  }
  world.step(dt);
  const used = new Set(), pairs = [];
  for (const c of world.contacts) {
    const { a, b } = c; if (!b || a.tier !== b.tier) continue;
    if (Math.hypot(a.x - b.x, a.y - b.y) > a.r + b.r + 0.7) continue;
    a.landed = b.landed = true;
    if (a.wait || b.wait || used.has(a) || used.has(b)) continue;
    used.add(a).add(b); pairs.push([a, b]);
  }
  for (const [a, b] of pairs) merge(a, b);
  effects(dt);
  if (S.screen !== 'play') return;
  S.cool = Math.max(0, S.cool - dt);
  if (!S.cool && S.queued !== null) { const x = S.queued; S.queued = null; drop(x); }
  if ((S.comboT -= dt) <= 0) S.combo = 0;
  let worst = 0;
  for (const b of world.balls) {
    const high = b.y - b.full < -1 && b.landed && b.age > 1 && Math.hypot(b.vx, b.vy) < 45;
    b.over = high ? b.over + dt : Math.max(0, b.over - dt * 4);
    worst = Math.max(worst, b.over);
  }
  if (S.danger < 0.5 && worst >= 0.5 || (worst > 0.5 && Math.floor(worst * 3) !== Math.floor(S.danger * 3))) sound.tone(330 + worst * 90, 0.09, { type: 'square', vol: 0.08 });
  S.danger = worst;
  if (worst >= OVER_TIME) return lose();
  if (S.dirty && (S.saveT += dt) > 0.7) save();
}
function effects(dt) {
  parts.update(dt);
  S.heldPop = Math.min(1, S.heldPop + dt * 4.5);
  S.x = lerp(S.x, clampAim(S.aim), 1 - Math.exp(-dt * 38));
  S.hy = lerp(S.hy, heldY(S.x, TIERS[S.held].r), 1 - Math.exp(-dt * 20));
  shake *= Math.exp(-dt * 7); flash = Math.max(0, flash - dt * 1.6);
  for (const b of world.balls) {
    b.sv += (-420 * b.sq - 17 * b.sv) * dt; b.sq = clamp(b.sq + b.sv * dt, -0.2, 0.2);
    b.pop = Math.max(0, b.pop - dt * 3.2); b.happy = Math.max(0, b.happy - dt);
    if ((b.blink -= dt) < -0.12) b.blink = rand(1.6, 6);
  }
  for (const a of [ghosts, rings, texts]) { for (const o of a) o.t += dt; }
  ghosts = ghosts.filter((o) => o.t < 0.11); rings = rings.filter((o) => o.t < o.life); texts = texts.filter((o) => o.t < o.life);
}
const clampAim = (x) => clamp(x, TIERS[S.held].r, W - TIERS[S.held].r);

/* ---------- flow ---------- */
function reset() {
  world.clear(); parts.list = []; ghosts = []; rings = []; texts = []; clearToasts();
  Object.assign(S, { score: 0, combo: 0, comboT: 0, danger: 0, top: 0, dropped: 0, cool: 0.15, heldPop: 0, endT: 0, aim: W / 2, x: W / 2, dragging: null, record: false, saveT: 0, queued: null, resume: false });
  S.held = pick(); S.next = pick(); shake = flash = 0;
}
// An abandoned run can still hold the record.
function keepBest() { if (S.score <= S.best) return false; S.best = S.score; store.set('melon.best', S.best); return true; }
function start() {
  keepBest(); reset(); store.set('melon.run', null); play(); sound.pop();
}
function play() { S.screen = 'play'; $('start').hidden = $('over').hidden = true; document.body.dataset.screen = 'play'; drawHud(); }
function lose() {
  S.screen = 'end'; S.endT = 0; S.dragging = null; store.set('melon.run', null); S.dirty = false; clearToasts();
  S.queued = null; S.first = !S.best; S.record = keepBest();
  shake = 8; sound.lose();
}
const LINES = [
  'הצנצנת ביקשה למסור שהיא מלאה.', 'יותר מדי סתיו במקום אחד. לא ידענו שזה אפשרי.', 'טכנית, הכבידה אשמה.',
  'זה לא הפסד, זה עומס.', 'כולן רצו להיות לידך. קורה.', 'הצנצנת מבקשת הפסקה. את לא חייבת להסכים.', 'היה צפוף, היה כיף.',
];
let lastLine = -1;
function showOver() {
  S.screen = 'over'; document.body.dataset.screen = 'over';
  let i; do i = Math.floor(Math.random() * LINES.length); while (i === lastLine); lastLine = i;
  $('ovTitle').textContent = S.record ? 'וואו, סתיו!' : 'נגמר המקום';
  $('ovScore').textContent = S.score; $('ovBest').textContent = S.record ? 'שיא חדש!' : `השיא שלך: ${S.best}`; $('ovBest').classList.toggle('new', S.record);
  $('ovLine').textContent = S.record && S.first ? 'משחק ראשון וכבר שיא. יפה לך.' : S.record && S.top < 8 ? 'השיא הקודם מוסר ד״ש.' : LINES[i];
  drawTier(fitCanvas($('trophy'), 128, 128), 64, 68, 50, S.top, { mood: S.record ? 'love' : 'happy' });
  $('over').hidden = false; if (S.record) sound.fanfare();
}
const rnd1 = (v) => Math.round(v * 100) / 100;
function save() {
  S.dirty = false; S.saveT = 0;
  if (S.screen !== 'play' || !S.dropped) return;
  store.set('melon.run', { v: 1, score: S.score, held: S.held, next: S.next, top: S.top, dropped: S.dropped, combo: S.combo, comboT: rnd1(Math.max(0, S.comboT)),
    balls: world.balls.map((b) => [b.tier, rnd1(b.x), rnd1(b.y), rnd1(b.vx), rnd1(b.vy), rnd1(b.a % TAU), rnd1(b.w), b.landed ? 1 : 0]) });
}
function restore() {
  const d = store.get('melon.run', null);
  const okT = (t) => Number.isInteger(t) && t >= 0 && t <= LAST;
  if (!d || d.v !== 1 || !Array.isArray(d.balls) || !okT(d.held) || !okT(d.next) || !Number.isFinite(d.score) || !d.balls.every((b) => Array.isArray(b) && okT(b[0]) && b.slice(1).every(Number.isFinite))) return false;
  reset();
  Object.assign(S, { score: d.score, held: d.held, next: d.next, top: d.top || 0, dropped: d.dropped || 0, combo: d.combo || 0, comboT: d.comboT || 0 });
  for (const [t, x, y, vx, vy, a, w, l] of d.balls) addBall(t, x, y, { vx, vy, a, w, landed: !!l, age: l ? 1 : 0 });
  return true;
}
function showStart() {
  S.screen = 'start'; document.body.dataset.screen = 'start';
  if ((S.resume = restore())) { $('play').textContent = 'להמשיך מאיפה שעצרת'; $('fresh').hidden = false; }
  else { reset(); for (const [t, x] of [[8, 80], [7, 325], [5, 205], [6, 210], [4, 60], [2, 300], [3, 350], [0, 130]]) addBall(t, x, 380 - Math.random() * 6 - t); }
}

/* ---------- input ---------- */
// Lifting a moment too early still counts: the drop waits for the next ball.
function release() { if (S.cool > 0) S.queued = S.aim; else drop(S.aim); }
const cv = $('game'), toWorld = (e) => (e.clientX - L.x) / L.s;
cv.addEventListener('pointerdown', (e) => {
  if (S.screen !== 'play' || S.dragging !== null || (e.pointerType === 'mouse' && e.button)) return;
  S.dragging = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch { /* synthetic */ }
  S.aim = toWorld(e);
});
cv.addEventListener('pointermove', (e) => { if (S.dragging === e.pointerId || (S.dragging === null && e.pointerType === 'mouse')) S.aim = toWorld(e); });
cv.addEventListener('pointerup', (e) => { if (S.dragging !== e.pointerId) return; S.dragging = null; S.aim = toWorld(e); release(); });
const cancel = (e) => { if (S.dragging === e.pointerId) S.dragging = null; };
cv.addEventListener('pointercancel', cancel); cv.addEventListener('lostpointercapture', cancel);
for (const e of ['touchstart', 'touchmove']) cv.addEventListener(e, (ev) => ev.preventDefault(), { passive: false });   // no scroll or double-tap zoom
for (const e of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(e, (ev) => ev.preventDefault());
addEventListener('keydown', (e) => {
  if (S.screen !== 'play') return;
  if (e.key === 'ArrowLeft') S.aim = clampAim(S.aim) - 16; else if (e.key === 'ArrowRight') S.aim = clampAim(S.aim) + 16;
  else if ((e.key === ' ' || e.key === 'ArrowDown') && !e.repeat && e.target === document.body) { e.preventDefault(); release(); }
});
$('play').onclick = () => { if ($('fresh').hidden) start(); else { play(); sound.pop(); } };
$('fresh').onclick = start; $('again').onclick = start;
const muteBtn = $('mute'), showMute = () => { muteBtn.classList.toggle('muted', sound.muted); muteBtn.setAttribute('aria-label', sound.muted ? 'הפעלת צליל' : 'השתקה'); };
muteBtn.onclick = () => { sound.toggle(); showMute(); muteBtn.blur(); }; showMute();
document.addEventListener('visibilitychange', () => { if (document.hidden) { S.dragging = S.queued = null; save(); } });
addEventListener('pagehide', save);

/* ---------- drawing ---------- */
function paintBall(g, b, tx, ty, mood) {
  const c = art.body[b.tier], k = b.r / b.full, pop = b.pop > 0 ? 1 + Math.sin(b.pop * Math.PI) * 0.12 : 1, e = c.ext;
  g.save(); g.translate(b.x, b.y);
  if (Math.abs(b.sq) > 0.004) { g.rotate(b.sa); g.scale(1 - b.sq, 1 + b.sq * 0.8); g.rotate(-b.sa); }
  g.scale(k * pop, k * pop); g.rotate(b.a);
  g.drawImage(c, -e, -e, e * 2, e * 2);
  g.rotate(-b.a); const q = b.full * 75 / 72; g.drawImage(art.gloss, -q, -q, q * 2, q * 2); g.rotate(b.a);
  const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy) || 1, ca = Math.cos(b.a), sa = Math.sin(b.a), m = Math.min(1, d / 60);
  b.lx = lerp(b.lx, (dx * ca + dy * sa) / d * m, 0.15); b.ly = lerp(b.ly, (-dx * sa + dy * ca) / d * m, 0.15);
  const blink = b.blink < 0;
  if (b.tier < 6) g.drawImage(face(b.tier, mood, blink, b.lx, b.ly), -b.full, -b.full, b.full * 2, b.full * 2);
  else drawFace(g, 0, 0, b.full, b.tier, { mood, blink: blink ? 1 : 0, look: [b.lx, b.ly] });
  g.restore();
}
function moodOf(b) {
  if (S.screen === 'end' || S.screen === 'over') return S.endT * 900 > (b.y + 120) || S.screen === 'over' ? 'dizzy' : 'scared';
  if (b.over > 0.25) return 'scared';
  if (b.happy > 0) return b.tier >= 9 && b.happy > 0.4 ? 'love' : 'happy';
  if (S.danger > 0.5 && b.y < 220) return 'scared';
  if (b.landed && b.age > 1 && b.y - b.full < 34) return 'scared';
  if (!b.landed) return 'wow';
  return 'smile';
}
// first thing a dropped ball would touch
function landing(x, r) {
  let y = FLOOR - r;
  for (const b of world.balls) { const dx = Math.abs(b.x - x), s = r + b.r; if (dx < s) y = Math.min(y, b.y - Math.sqrt(s * s - dx * dx)); }
  return y;
}
function label(g, o) {
  const inn = Math.min(1, o.t / 0.16), out = clamp((o.life - o.t) / 0.3, 0, 1), k = inn < 1 ? 0.4 + 0.75 * inn : 1 + 0.15 * Math.max(0, 1 - (o.t - 0.16) / 0.12);
  if (!o.img) {                                                      // text is drawn once, then scaled and faded as a picture
    const q = view.ctx; q.save(); q.font = `800 ${o.size}px Rubik, sans-serif`; o.w = q.measureText(o.s).width + o.size * 0.6; q.restore(); o.h = o.size * 1.7;
    o.img = sprite(o.w, o.h, view.dpr * L.s * 1.1, (q) => {
      q.font = `800 ${o.size}px Rubik, sans-serif`; q.direction = o.ltr ? 'ltr' : 'rtl'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round';
      q.strokeStyle = PAL.plum; q.lineWidth = o.size * 0.26; q.strokeText(o.s, o.w / 2, o.h / 2); q.fillStyle = o.c; q.fillText(o.s, o.w / 2, o.h / 2);
    });
  }
  const half = Math.min(o.w / 2, W / 2);
  g.save(); g.globalAlpha = out; g.translate(clamp(o.x, half, W - half), o.y - 34 * (1 - (1 - Math.min(1, o.t / o.life)) ** 2)); g.scale(k, k);
  g.drawImage(o.img, -o.w / 2, -o.h / 2, o.w, o.h); g.restore();
}
function render() {
  if (!art) return;
  const g = view.ctx, { w, h, dpr } = view, k = L.s;
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.drawImage(art.bg, 0, 0, w, h);
  g.save();
  const q = calm.matches ? 0 : shake; if (q > 0.2) g.translate(Math.sin(time * 91) * q * 0.6, Math.cos(time * 77) * q * 0.6);
  g.save(); g.translate(L.x, L.y); g.scale(k, k);
  const playing = S.screen === 'play', r = TIERS[S.held].r, bob = playing ? Math.sin(time * 3) * 1.5 : 0;
  if (playing) {
    const y = landing(S.x, r);
    if (y - r > HELD_Y) {
      g.strokeStyle = S.dragging !== null ? 'rgba(74,37,69,.6)' : 'rgba(74,37,69,.32)'; g.lineWidth = 3; g.lineCap = 'round'; g.setLineDash([1, 11]); g.lineDashOffset = -time * 26;
      g.beginPath(); g.moveTo(S.x, HELD_Y + r + 10); g.lineTo(S.x, y); g.stroke();
      g.setLineDash([7, 7]); g.lineDashOffset = 0; g.lineWidth = 2.5; g.beginPath(); g.arc(S.x, y, r - 1, 0, TAU); g.stroke(); g.setLineDash([]);
    }
  }
  for (const o of ghosts) { const t = o.t / 0.11, c = art.body[o.tier], e = c.ext; g.save(); g.globalAlpha = 1 - t * 0.7; g.translate(lerp(o.x, o.tx, t), lerp(o.y, o.ty, t)); g.rotate(o.a); g.drawImage(c, -e, -e, e * 2, e * 2); g.restore(); }
  let tx = S.x, ty = HELD_Y; if (!playing) { tx = W / 2; ty = -200; }
  for (const b of world.balls) paintBall(g, b, tx, ty, moodOf(b));
  // danger line
  const near = world.balls.some((b) => b.landed && b.age > 1 && b.y - b.full < 60), hot = S.danger > 0.25 && playing;
  if (playing || S.screen === 'end') {
    const p = 0.5 + 0.5 * Math.sin(time * 14); g.lineCap = 'round';
    if (hot) { const gr = g.createLinearGradient(0, 0, 0, 130); gr.addColorStop(0, `rgba(255,70,60,${0.3 + p * 0.2})`); gr.addColorStop(1, 'rgba(255,70,60,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, 130); }
    g.strokeStyle = hot ? '#e8322d' : near ? 'rgba(232,80,60,.85)' : 'rgba(123,75,117,.38)'; g.lineWidth = hot ? 5 : near ? 4 : 3; g.setLineDash([12, 11]);
    g.beginPath(); g.moveTo(8, 0); g.lineTo(W - 8, 0); g.stroke(); g.setLineDash([]);
  }
  g.restore(); g.drawImage(art.jar, 0, 0, w, h);
  g.save(); g.translate(L.x, L.y); g.scale(k, k);
  if (playing) {
    const c = art.body[S.held], e = c.ext, z = S.heldPop, sc = z < 1 ? 1 + 2.2 * (z - 1) ** 3 + 1.2 * (z - 1) ** 2 : 1, lean = clamp((clampAim(S.aim) - S.x) / 60, -0.5, 0.5);
    g.save(); g.translate(S.x, S.hy + bob); g.scale(Math.max(0.01, sc), Math.max(0.01, sc)); g.rotate(-lean);
    g.globalAlpha = S.cool > 0 ? 0.75 : 1; g.drawImage(c, -e, -e, e * 2, e * 2); const o = r * 75 / 72; g.drawImage(art.gloss, -o, -o, o * 2, o * 2);
    g.drawImage(face(S.held, S.danger > 0.5 ? 'scared' : S.dragging !== null ? 'happy' : 'smile', time % 3.7 < 0.12, 0, 0.7), -r, -r, r * 2, r * 2); g.restore();
    if (hot) {                                                       // time left before it spills
      const f = clamp(1 - S.danger / OVER_TIME, 0, 1), y = 34;
      g.fillStyle = PAL.plum; g.beginPath(); g.roundRect(W / 2 - 92, y - 17, 184, 44, 18); g.fill();
      g.fillStyle = '#ffd7cd'; g.font = '700 18px Rubik, sans-serif'; g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('עוד רגע גולש!', W / 2, y - 1);
      g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.roundRect(W / 2 - 72, y + 12, 144, 6, 3); g.fill();
      if (f > 0.02) { g.fillStyle = PAL.coral; g.beginPath(); g.roundRect(W / 2 - 72 * f, y + 12, 144 * f, 6, 3); g.fill(); }
    }
  }
  for (const o of rings) { if (o.t < 0) continue; const t = o.t / o.life; g.globalAlpha = (1 - t) * 0.9; g.strokeStyle = o.c; g.lineWidth = 2 + 12 * (1 - t); g.beginPath(); g.arc(o.x, o.y, lerp(o.r, o.to, 1 - (1 - t) ** 3), 0, TAU); g.stroke(); }
  g.globalAlpha = 1; parts.draw(g);
  for (const o of texts) label(g, o);
  g.restore(); g.restore();
  if (flash > 0 && !calm.matches) { g.fillStyle = `rgba(255,244,214,${flash * 0.8})`; g.fillRect(0, 0, w, h); }
}

/* ---------- test hook ---------- */
window.__game = {
  get state() {
    return { screen: S.screen, score: S.score, best: S.best, held: S.held, next: S.next, combo: S.combo, danger: S.danger, cool: S.cool, x: S.x, aim: S.aim, queued: S.queued, top: S.top, paused: S.resume && S.screen === 'start', dropped: S.dropped, seen: [...S.seen], toast: toastOn,
      layout: { ...L }, balls: world.balls.map((b) => ({ id: b.id, tier: b.tier, x: b.x, y: b.y, r: b.r, full: b.full, vx: b.vx, vy: b.vy, asleep: b.asleep, over: b.over, landed: b.landed })) };
  },
  start, drop, save, lose,
  spawn(tier, x, y, o) { return addBall(tier, x, y, o).id; },
  step(sec) { for (let i = Math.round(sec * 120); i > 0; i--) tick(1 / 120); },
  clear() { world.clear(); },
  hold(tier, next = S.next) { S.held = tier; S.next = next; drawNext(); },
  manual(on = true) { manual = on; },                     // stop the clock, drive with step()
  seed(n) { let s = n % 2147483646 + 1; rng = () => (s = (s * 16807) % 2147483647) / 2147483647; },
};

await Promise.all([document.fonts.load('800 30px Rubik', 'אבA1'), document.fonts.load('400 30px "Secular One"', 'אבA')]).catch(() => {});
await document.fonts.ready;
showStart(); build();
startLoop((dt) => { if (!manual) tick(dt); }, render);
