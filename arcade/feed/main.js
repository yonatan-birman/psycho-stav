import { PAL, clamp, lerp, rand, setupCanvas, startLoop, sprite, drawStav, drawYonatan, store, sound, Particles } from '../shared/kit.js';
import { GOOD, BAD, CRUMBS, PAD, isBad, makeItem, drawStink, drawCloud, drawOutside, drawWall, drawTable, kitchenLayout, makeRays, makeGlow } from './art.js';
import { Director, level } from './director.js';

const $ = (id) => document.getElementById(id);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const TITLE = '"Secular One", Rubik, sans-serif', BODY = 'Rubik, sans-serif';

/* ---------- words ---------- */
const PRAISE = ['טעים', 'עוד!', 'וואו', 'בול בפה', 'נו באמת', 'שף!', 'תענוג'];
const FEAST = ['פתחו שולחן!', 'הכול על חשבון הבית', 'מי הזמין את כל זה?', 'כמו שישי אצל סבתא'];
const YUCK = {
  sock: ['גרב. משומש.', 'השני עוד במכונה'], boot: ['נעל. מידה 43.', 'קצת קשה, הסטייק הזה'],
  onion: ['בצל שלם? ברצינות?', 'עכשיו גם בוכים'], chilli: ['חם! חם! חם!', 'אמרו שזה לא חריף'], clock: ['עוד חמש דקות...', 'מי שם שעון ל-06:00?'],
};
const YON = ['שמרתי לך את האחרון', 'קרמבו! תפסי!', 'אל תספרי שאכלתי אחד', 'זה מהמחבוא שלי', 'קינוח לפני האוכל, למה לא'];
const END = {
  sock: ['הגרב ניצח. לא מספרים על זה לאף אחד.', 'גרב זה לא טאפאס, סתיו.'],
  boot: ['נעל היא לא מנה עיקרית. בדקנו.', 'סול זה דג. סוליה זה לא.'],
  onion: ['הבצל לא התכוון. גם הוא בוכה.', 'בצל שלם, ביס אחד. מכובד.'],
  chilli: ['"טיפה חריף", הם אמרו.', 'שמישהו יביא חלב. מהר.'],
  clock: ['אכלת שעון מעורר. לפחות תקומי בזמן.', 'נגמר הזמן. תרתי משמע.'],
};
const RANK = [[20000, 'זה כבר לא ביס, זה קייטרינג.'], [9000, 'המלצר ביקש חתימה.'], [3500, 'יפה. ועוד לא הגענו לקינוח.']];

/* ---------- state ---------- */
const canvas = $('game');
const S = {
  screen: 'start', prev: 'play', clock: 0, score: 0, shown: 0, best: store.get('feed.best', 0), lives: 3, combo: 0, topCombo: 0, eaten: 0,
  feastEnd: 0, items: [], popups: [], toast: null, yon: null, slow: 1, stop: 0, shake: 0, dying: 0, safeT: 0, hint: true, moved: 0,
  scorePop: 0, heartPop: 0, rays: 0, lastBad: 'sock',
};
const stav = { x: 0.5, target: 0.5, open: 0, chew: 0, puff: 0, mood: 'smile', moodT: 0, look: [0, 0], blink: 0, nextBlink: 2, sway: 0, squash: 0, squashV: 0, near: false };
let director = new Director(), parts = new Particles(190), time = 0, bot = false, spawning = true, frozen = false, dpr = 2, ready = false;
let G = null, art = {};
const mult = () => Math.min(8, 1 + Math.floor(S.combo / 5));
const feasting = () => S.clock < S.feastEnd;

/* ---------- layout and pre-rendered art ---------- */
function layout(w, h, safe) {
  const W = Math.round(Math.min(w, Math.max(280, h * 0.66), 480)), left = Math.round((w - W) / 2), r = Math.min(W * 0.162, h * 0.1);
  const sy = h * 0.72 - safe.bottom * 0.3, wide = w > W + 4, m = r * (wide ? 1.24 : 0.92);   // hair may leave a phone screen, but not a framed desktop playfield
  G = { w, h, W, left, cx: left + W / 2, r, sy, mouth: sy + r * 0.46, counter: sy + r * 1.32, x0: left + m, span: W - 2 * m, item: W * 0.158, top: safe.top, safe, wide };
  document.documentElement.style.setProperty('--fx', left + 'px'); document.documentElement.style.setProperty('--fw', W + 'px');
}
function buildArt() {
  const { w, h, W, cx, counter } = G, M = 12;
  G.M = M; G.L = kitchenLayout(w + M * 2, h, cx + M, W, G.top, counter);
  const { win } = G.L;
  art.outside = sprite(win.w + 40, win.h + 40, dpr, (g) => { g.translate(20 - win.x, 20 - win.y); drawOutside(g, G.L); });
  art.cloud = sprite(W * 0.36, W * 0.2, dpr, (g) => drawCloud(g, W * 0.18, W * 0.09, W * 0.17));
  art.wall = sprite(w + M * 2, h, dpr, (g) => drawWall(g, w + M * 2, h, G.L));
  art.table = sprite(w, h - counter + 2, dpr, (g) => drawTable(g, w, h - counter + 2, cx, W));
  art.rays = makeRays(W * 0.85, 1); art.glow = makeGlow(G.item, 1, '255,226,120'); art.pink = makeGlow(G.item, 1, '255,150,170');
  art.item = {}; for (const k of [...GOOD, ...BAD, 'krembo', 'star', 'heart']) art.item[k] = makeItem(k, G.item, dpr);
}
function onResize(w, h, safe) {
  dpr = Math.min(window.devicePixelRatio || 1, 2.5); layout(w, h, safe); if (ready) buildArt();
}
const X = (n) => G.x0 + n * G.span;

/* ---------- items ---------- */
// from/to are 0..1; the item reaches the mouth line exactly at t0 + fall
function spawn(e, now = S.clock) {
  const it = { ...e, t0: e.spawn ?? now, state: 'fall', st: 0, rot0: e.spin ? rand(-0.4, 0.4) : 0, id: ++spawn.n, bad: isBad(e.kind) };
  if (e.yon) S.yon = { side: e.yon, t: 0, line: pick(YON), it, thrown: false };
  S.items.push(it); return it;
}
spawn.n = 0;
function place(it) {
  const p = Math.max(0, (S.clock - it.t0) / it.fall); it.p = p;
  if (it.yon) {
    const x0 = G.cx + it.yon * (G.W / 2 - G.W * 0.16), y0 = G.h * 0.34, q = clamp((p - 0.36) / 0.64, 0, 9);
    it.x = lerp(x0, X(it.x01), q); it.y = lerp(y0, G.mouth, q) - G.h * 0.13 * 4 * q * (1 - q); it.size = 0.8 + 0.35 * Math.min(1, q); it.held = q === 0;
    if (q > 0 && S.yon && S.yon.it === it) S.yon.thrown = true;
    return;
  }
  const y0 = -G.item, e = p * (0.74 + 0.26 * p);
  it.x = lerp(X(it.from), X(it.x01), p); it.y = lerp(y0, G.mouth, e); it.size = 1;
}
function addItem(e) { const it = spawn({ ...e, x01: e.x }); place(it); return it; }

function updateItems(dt) {
  const mx = X(stav.x), my = G.mouth, r = G.r; let near = null, nd = 1e9;
  for (const it of S.items) {
    it.st += dt;
    if (it.state === 'eat') {
      const q = Math.min(1, it.st / 0.11); it.x = lerp(it.ex, mx, q); it.y = lerp(it.ey, my, q); it.size = lerp(it.es, 0.3, q * q); if (q >= 1) it.dead = true; continue;
    }
    if (it.state === 'land') { if (it.st > 0.75) it.dead = true; continue; }
    place(it);
    if (it.held) continue;
    const dx = it.x - mx, dy = it.y - my;
    if (S.screen !== 'dying') {
      if (!it.bad && Math.abs(dx) < r * 1.02 && dy > -r * 0.5 && dy < r * 0.72) { eat(it); continue; }
      if (it.bad && S.safeT <= 0 && Math.abs(dx) < r * 0.5 && dy > -r * 0.2 && dy < r * 0.34) { yuck(it); continue; }
    }
    if (dy < r * 0.5 && dy > -r * 5) { const d = Math.hypot(dx, dy * 0.8) + (it.bad ? r : 0); if (d < nd) { nd = d; near = it; } }
    if (dy > r * 0.75 && !it.passed) { it.passed = true; if (it.required && !it.feast && S.screen === 'play') miss(it); }
    if (it.y > G.counter + G.r * 0.1) {
      it.state = 'land'; it.st = 0; it.y = G.counter + G.r * 0.1;
      if (S.screen === 'play') { sound.noise(0.06, { freq: 500, vol: 0.12 }); parts.burst(it.x, it.y, { n: 5, speed: 120, up: 90, size: 4, life: 0.45, colors: CRUMBS[it.kind] || ['#8db33a', '#5f7d2e'] }); }
    }
  }
  if (S.items.some((i) => i.dead)) S.items = S.items.filter((i) => !i.dead);
  return near;
}

/* ---------- things that happen ---------- */
function popup(text, x, y, o = {}) { S.popups.push({ text, x: clamp(x, G.left + 50, G.left + G.W - 50), y, t: 0, big: (o.size || 24) >= 24, life: o.life || 0.85, size: o.size || 24, color: o.color || PAL.plum }); if (S.popups.length > 7) S.popups.shift(); }
function toast(text, o = {}) { S.toast = { text, t: 0, life: o.life || 1.9, gold: !!o.gold }; }
function setMood(mood, t) { stav.mood = mood; stav.moodT = t; }

function eat(it) {
  Object.assign(it, { state: 'eat', st: 0, ex: it.x, ey: it.y, es: it.size });
  const mx = X(stav.x), my = G.mouth, live = S.screen === 'play';
  stav.chew = 0.62; stav.squashV = 5.2;
  parts.burst(mx, my, { n: live ? 9 : 5, speed: 210, up: 110, size: 4.6, life: 0.55, colors: CRUMBS[it.kind] });
  if (!live) return;
  S.eaten++; S.scorePop = 1;
  let pts = 10 * mult();
  if (it.kind === 'heart') {
    if (S.lives < 3) { S.lives++; S.heartPop = 1; popup('+1 לב', mx, my - G.r * 1.9, { color: '#d92f5a', size: 26 }); }
    parts.burst(mx, my, { n: 14, shape: 'heart', size: 8, colors: ['#ff4f72', '#ffb3b0'], up: 180 }); sound.fanfare(); setMood('love', 0.9);
  } else if (it.kind === 'star' || it.kind === 'krembo') {
    pts *= 5; parts.burst(mx, my, { n: 18, shape: 'star', size: 9, speed: 320, up: 180 }); sound.fanfare(); setMood(it.kind === 'star' ? 'love' : 'yum', 0.9);
    toast(it.kind === 'star' ? pick(['העגיל חזר הביתה', 'עגיל זהב. לא לבלוע!']) : pick(['קרמבו זה לא עונתי', 'הקצפת קודם. תמיד.']), { gold: true });
  } else if (it.feast) { S.feastN = (S.feastN || 0) + 1; sound.note(S.feastN % 12, { vol: 0.2 }); }
  else {
    S.combo++; S.topCombo = Math.max(S.topCombo, S.combo);
    sound.note((S.combo - 1) % 10 + Math.min(4, Math.floor(S.combo / 10)));
    if (S.combo % 10 === 0) startFeast();
    else if (S.combo % 5 === 0) popup(`פי ${mult()}!`, mx, my - G.r * 2.1, { color: PAL.coral, size: 32, life: 1.1 });
    else if (S.combo > 3 && Math.random() < 0.3 && !S.popups.some((p) => p.big)) popup(pick(PRAISE), mx + rand(-20, 20), my - G.r * 2.1, { size: 24, color: '#c04a66' });
  }
  sound.noise(0.05, { freq: 2600, vol: 0.16 });
  S.side = -(S.side || 1);
  S.score += pts; if (!it.feast || S.feastN % 2) popup('+' + pts, mx + S.side * G.r * rand(1.3, 1.6), my - G.r * rand(0.5, 1), { size: pts >= 50 ? 28 : 22, color: '#a5570c' });
}
function yuck(it) {
  it.dead = true; S.lastBad = it.kind; const mx = X(stav.x), my = G.mouth;
  parts.burst(mx, my, { n: 16, speed: 260, up: 120, size: 7, colors: ['#8db33a', '#5f7d2e', '#c7dc74'] });
  if (S.screen !== 'play') return;
  S.lives--; S.heartPop = 1; S.combo = 0; S.safeT = 1.1; S.stop = 0.07; S.shake = 1; stav.chew = 0; stav.squashV = -5;
  setMood('yuck', 0.95); sound.thud(); sound.tone(220, 0.3, { to: 95, type: 'sawtooth', vol: 0.16 }); navigator.vibrate?.(60);
  toast(pick(YUCK[it.kind]));
  if (S.lives <= 0) { S.screen = 'dying'; S.dying = 1.0; setMood(it.kind === 'chilli' ? 'scared' : 'dizzy', 9); sound.lose(); store.set('feed.best', Math.max(S.best, S.score)); }
}
function miss(it) {
  if (S.combo >= 4) popup(pick(['אוי', 'זה היה שלך', 'נפל. חבל.']), it.x, G.mouth - G.r * 0.3, { size: 21, color: PAL.plumSoft });
  S.combo = 0;
}
function startFeast() {
  for (const it of S.items) {
    if (it.state !== 'fall') continue;
    if (it.bad) { parts.burst(it.x, it.y, { n: 6, shape: 'star', size: 7 }); it.bad = false; it.kind = 'popcorn'; }
    if (!it.yon) it.feast = it.kind !== 'star' && it.kind !== 'heart';
  }
  S.feastN = 0; S.feastEnd = director.feast(S.clock, stav.x) + 0.15; toast(pick(FEAST), { gold: true, life: 2.2 }); setMood('love', 1.1); sound.fanfare();
  parts.burst(X(stav.x), G.sy - G.r, { n: 26, shape: 'star', size: 11, speed: 460, up: 260, life: 1.1 });
}

/* ---------- screens ---------- */
function show(id) { for (const s of ['start', 'pause', 'over']) $(s).hidden = s !== id; }
function start() {
  Object.assign(S, { screen: 'play', clock: 0, score: 0, shown: 0, lives: 3, combo: 0, topCombo: 0, eaten: 0, feastEnd: 0, items: [], popups: [], toast: null, yon: null, slow: 1, stop: 0, shake: 0, safeT: 0, hint: true, moved: 0 });
  Object.assign(stav, { chew: 0, mood: 'smile', moodT: 0, target: 0.5 }); director = new Director(); show(null); sound.pop();
}
function finish() {
  const record = S.score > S.best && S.score > 0; S.record = record; if (record) { S.best = S.score; store.set('feed.best', S.best); }
  stav.moodT = Math.min(stav.moodT, 0.9); S.screen = 'over'; S.overAt = performance.now(); S.items = S.items.filter((i) => i.state === 'land'); S.yon = null;
  const rank = RANK.find((k) => S.score >= k[0]);
  $('score').textContent = S.score; $('record').hidden = !record; $('line').textContent = rank && Math.random() < 0.6 ? rank[1] : pick(END[S.lastBad]);
  $('stats').textContent = `${S.eaten} ביסים · רצף ${S.topCombo} · שיא ${S.best}`; show('over');
  if (record) { sound.fanfare(); parts.burst(G.cx, G.h * 0.3, { n: 40, shape: 'star', size: 11, speed: 480, up: 200, life: 1.3 }); }
}
function pause() { drag.id = null; if (S.screen === 'play' || S.screen === 'dying') { S.prev = S.screen; S.screen = 'paused'; show('pause'); } }
function resume() { if (S.screen !== 'paused') return; S.screen = S.prev; S.slow = 0.12; show(null); sound.pop(); }
$('play').onclick = start; $('again').onclick = () => { if (performance.now() - S.overAt > 280) start(); }; $('resume').onclick = resume;
const paintMute = () => $('mute').setAttribute('aria-pressed', String(sound.muted));
$('mute').onclick = () => { sound.toggle(); paintMute(); sound.pop(); }; paintMute();
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
addEventListener('pagehide', pause);

/* ---------- input: relative drag, one finger ---------- */
const drag = { id: null, x: 0 };
function nudge(px) { const a = stav.target; stav.target = clamp(a + px / G.span, 0, 1); S.moved += Math.abs(px); if (S.moved > 70) S.hint = false; }
canvas.addEventListener('pointerdown', (e) => {
  if (!e.isPrimary || (e.pointerType === 'mouse' && e.button)) return;
  drag.id = e.pointerId; drag.x = e.clientX; try { canvas.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerId !== drag.id) return; const dx = e.clientX - drag.x; drag.x = e.clientX; if (S.screen === 'play') nudge(dx * 1.3);
});
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(t, (e) => { if (e.pointerId === drag.id) drag.id = null; });
for (const t of ['touchmove', 'gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(t, (e) => e.preventDefault(), { passive: false });
const keys = {};
addEventListener('keydown', (e) => { keys[e.key] = true; if (e.key === 'Escape') (S.screen === 'paused' ? resume : pause)(); });
addEventListener('keyup', (e) => { keys[e.key] = false; }); addEventListener('blur', () => { keys.ArrowLeft = keys.ArrowRight = false; });

/* ---------- update ---------- */
// Plays by itself on the start screen, and in tests: next good item within reach, never through a bad one.
function autopilot(dt) {
  let go = null, bt = 1e9; const eta = (i) => i.t0 + i.fall - S.clock;
  for (const i of S.items) if (i.state === 'fall' && !i.bad && !i.passed && eta(i) > -0.1 && eta(i) < bt) { bt = eta(i); go = i; }
  let want = go ? go.x01 : 0.5;
  for (const b of S.items) if (b.bad && b.state === 'fall' && eta(b) > -0.25 && eta(b) < 0.5) {
    const lo = Math.min(stav.target, want), hi = Math.max(stav.target, want);
    if (b.x01 > lo - 0.2 && b.x01 < hi + 0.2) want = stav.target < b.x01 ? Math.min(want, b.x01 - 0.24) : Math.max(want, b.x01 + 0.24);
    if (want < 0) want = b.x01 + 0.26; if (want > 1) want = b.x01 - 0.26;
  }
  stav.target += clamp(want - stav.target, -1.7 * dt, 1.7 * dt);
}

function update(real) {
  if (frozen || S.screen === 'paused' || !ready) return;
  step(real);
}
function step(real) {
  time += real; let dt = real;
  if (S.stop > 0) { S.stop -= real; dt = 0; }
  S.slow = Math.min(1, S.slow + real * 1.1);
  if (S.screen === 'dying') { dt *= 0.3; S.dying -= real; if (S.dying <= 0) finish(); }
  dt *= S.slow; S.clock += dt; const playing = S.screen === 'play';
  if (S.safeT > 0) S.safeT -= dt;
  if (spawning && playing) for (const e of director.take(S.clock, S.lives)) addItem(e);
  if (S.screen === 'start' && S.clock > (S.nextDemo || 0)) { S.nextDemo = S.clock + 0.95; addItem({ kind: pick(GOOD), x: rand(0.1, 0.9), from: rand(0.1, 0.9), fall: 2, spin: rand(-1, 1) }); }
  if (S.screen === 'start' || (bot && playing)) autopilot(dt);
  if (playing) { const k = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0); if (k) nudge(k * dt * G.span * 1.5); }
  const before = stav.x; stav.x += (stav.target - stav.x) * (1 - Math.exp(-real * 32));
  stav.sway += (clamp(-(stav.x - before) / real * 0.7, -1, 1) - stav.sway) * (1 - Math.exp(-real * 9));
  const near = updateItems(dt);
  // face
  if (stav.chew > 0) stav.chew -= real; if (stav.moodT > 0 && (stav.moodT -= real) <= 0) stav.mood = 'smile';
  let open = 0, lx = 0, ly = 0;
  if (near) {
    const dx = near.x - X(stav.x), dy = G.mouth - near.y; lx = clamp(dx / (G.r * 1.6), -1, 1); ly = clamp(-dy / (G.r * 2), -1, 0.6);
    if (!near.bad && Math.abs(dx) < G.r * 1.7) open = clamp(1.25 - dy / (G.r * 3.1), 0, 1);
    stav.near = near.bad && Math.abs(dx) < G.r * 1.25 && dy < G.r * 2.6;
  } else stav.near = false;
  if (stav.moodT > 0 && stav.mood !== 'love') open = 0;
  if (stav.chew > (near && !near.bad && G.mouth - near.y < G.r * 1.5 ? 0.5 : 0.28)) open = 0;
  const kf = (s) => 1 - Math.exp(-real * s);
  stav.open += (open - stav.open) * kf(open > stav.open ? 20 : 30);
  stav.puff += ((stav.chew > 0 ? 0.6 + 0.4 * Math.sin(time * 26) : 0) - stav.puff) * kf(22);
  stav.look[0] += (lx - stav.look[0]) * kf(16); stav.look[1] += (ly - stav.look[1]) * kf(16);
  stav.nextBlink -= real; if (stav.nextBlink < 0) stav.nextBlink = rand(1.8, 4.5); stav.blink = stav.nextBlink < 0.11 ? 1 : 0;
  stav.squashV += (-stav.squash * 420 - stav.squashV * 17) * real; stav.squash += stav.squashV * real;
  // the rest
  const y = S.yon; if (y) { y.t += dt; if (y.thrown && !y.out) y.out = y.t; if (y.out && y.t > y.out + 0.95) S.yon = null; }
  for (const p of S.popups) p.t += real; if (S.popups.length && S.popups[0].t > S.popups[0].life) S.popups.shift();
  if (S.toast && (S.toast.t += real) > S.toast.life) S.toast = null;
  S.shown = S.shown < S.score ? Math.min(S.score, S.shown + Math.max(real * 90, (S.score - S.shown) * real * 14)) : S.score;
  S.scorePop *= Math.exp(-real * 9); S.heartPop *= Math.exp(-real * 5); S.shake *= Math.exp(-real * 8);
  S.rays += ((feasting() ? 1 : 0) - S.rays) * kf(5);
  if (feasting() && Math.random() < real * 14) parts.burst(G.left + rand(G.W), -10, { n: 1, speed: 60, up: -80, life: 2, size: 7, gravity: 240, shape: 'star', colors: [pick([PAL.coral, PAL.gold, PAL.mint, PAL.pink])] });
  parts.update(real);
}

/* ---------- render ---------- */
const backOut = (t) => { const q = clamp(t, 0, 1) - 1; return 1 + 2.7 * q * q * q + 1.7 * q * q; };
function label(g, text, x, y, size, fill, o = {}) {
  g.font = `${o.weight || 400} ${size}px ${o.face || TITLE}`; g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; g.direction = o.ltr ? 'ltr' : 'rtl'; g.lineJoin = 'round';
  g.strokeStyle = o.rim || '#fffaf0'; g.lineWidth = o.lw || size * 0.26; g.strokeText(text, x, y); g.fillStyle = fill; g.fillText(text, x, y);
}
function drawBit(g, it) {
  const s = G.item * it.size, S2 = s * PAD; let rot = it.rot0 + (it.spin || 0) * 1.5 * (it.p - 1) * it.fall, sx = 1, sy = 1, y = it.y;
  if (it.state === 'land') { const q = it.st / 0.75, b = Math.exp(-it.st * 9) * Math.cos(it.st * 26); sx = 1 + 0.3 * b; sy = 1 - 0.3 * b; g.globalAlpha = clamp(2.4 - q * 2.4, 0, 1); y += s * 0.05; }
  else if (it.state === 'fall') {
    if (!it.bad && Math.abs(it.x - X(stav.x)) < G.r * 1.1) { const q = clamp((it.y - G.mouth + G.r * 1.5) / G.r, 0, 1); sx = sy = 1 - 0.3 * q; }   // shrink a little in front of her face
    if (!it.held && (it.kind === 'star' || it.kind === 'heart' || it.kind === 'krembo')) { const k = 1.5 + 0.15 * Math.sin(time * 8), q = G.item * 2 * k; g.drawImage(it.kind === 'heart' ? art.pink : art.glow, it.x - q / 2, y - q / 2, q, q); }
    if (it.kind === 'heart' || it.kind === 'star') { sx = sy = 1 + 0.08 * Math.sin(time * 10); }
    if (it.bad) { rot = it.rot0 * 0.5 + Math.sin(time * 15 + it.id) * 0.13; drawStink(g, it.x, y, s, time + it.id); }
  }
  g.save(); g.translate(it.x, y); if (it.state === 'land') g.translate(0, s * 0.42); g.rotate(rot * (it.state === 'land' ? 0.3 : 1)); g.scale(sx, sy); if (it.state === 'land') g.translate(0, -s * 0.42);
  g.drawImage(art.item[it.kind], -S2 / 2, -S2 / 2, S2, S2); g.restore(); g.globalAlpha = 1;
}
function drawHer(g) {
  const r = G.r, x = X(stav.x) + (stav.mood === 'yuck' && !calm.matches ? Math.sin(time * 34) * r * 0.07 * clamp(stav.moodT, 0, 1) : 0), base = G.counter;
  const bob = Math.sin(time * 2.4) * 0.012 + (feasting() ? Math.sin(time * 13) * 0.025 : 0), k = clamp(stav.squash, -0.22, 0.22) + bob;
  const mood = stav.moodT > 0 ? stav.mood : S.screen === 'over' ? (S.record ? 'happy' : S.score >= 3500 ? 'yum' : 'sad') : stav.near && stav.open < 0.2 ? 'scared' : stav.chew > 0 && stav.open < 0.1 && feasting() ? 'yum' : 'smile';
  g.save(); g.translate(x, base); g.scale(1 + k, 1 - k);
  g.fillStyle = 'rgba(120,60,50,.1)'; g.beginPath(); g.ellipse(r * 0.1, -r * 0.8, r * 1.32, r * 1.5, 0, 0, 7); g.fill();
  drawStav(g, 0, G.sy - base, r, { mood, look: stav.look, blink: stav.blink, open: stav.open > 0.06 ? stav.open : 0, puff: clamp(stav.puff, 0, 1), sway: stav.sway });
  g.restore();
}
function drawHands(g) {
  const r = G.r, x = X(stav.x), y = G.counter + r * 0.1, up = clamp(stav.squash * 2.4, 0, 0.3) * r;
  for (const s of [-1, 1]) {
    g.save(); g.translate(x + s * r * 1.02 + stav.sway * r * 0.08, y - up); g.lineJoin = 'round'; g.fillStyle = '#ffdcc4'; g.strokeStyle = '#d99a78'; g.lineWidth = r * 0.04;
    g.beginPath(); g.roundRect(-r * 0.24, -r * 0.17, r * 0.48, r * 0.33, r * 0.16); g.fill(); g.stroke();
    g.beginPath(); for (const q of [-0.09, 0.05]) { g.moveTo(r * q, -r * 0.02); g.lineTo(r * q, r * 0.12); } g.stroke(); g.restore();
  }
}
function heartShape(g, x, y, s) { g.beginPath(); g.moveTo(x, y + s * 0.85); g.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.8, y - s * 1.2, x, y - s * 0.4); g.bezierCurveTo(x + s * 0.8, y - s * 1.2, x + s * 1.5, y - s * 0.1, x, y + s * 0.85); }
function drawHud(g) {
  const y = G.top + 30, L = G.left, small = S.combo % 10;
  for (let i = 0; i < 3; i++) {
    const on = i < S.lives, pop = (i === S.lives || i === S.lives - 1) ? 1 + S.heartPop * 0.55 : 1; heartShape(g, L + 26 + i * 29, y + 1, 12 * pop); g.lineJoin = 'round';
    g.strokeStyle = '#fffaf0'; g.lineWidth = 7; g.stroke(); g.fillStyle = on ? '#ff4f72' : '#e6cdb4'; g.fill(); g.strokeStyle = on ? '#a01d43' : '#bd9c80'; g.lineWidth = 2; g.stroke();
  }
  label(g, String(Math.floor(S.shown)), G.cx, y + 2, (S.shown < 1e5 ? 42 : 33) * (1 + S.scorePop * 0.16), PAL.plum, { ltr: true, lw: 9 });
  // feast meter: ten pips, or a draining bar while the feast lasts
  const bw = Math.min(190, G.W * 0.48), bx = G.cx - bw / 2, by = y + 31, bh = 16;
  g.fillStyle = '#fffaf0'; g.beginPath(); g.roundRect(bx - 3, by - 3, bw + 6, bh + 6, 12); g.fill();
  g.fillStyle = '#ecd2ae'; g.beginPath(); g.roundRect(bx, by, bw, bh, 8); g.fill();
  const f = feasting() ? clamp((S.feastEnd - S.clock) / 5.3, 0, 1) : small / 10;
  if (f > 0.01) { g.fillStyle = feasting() ? PAL.coral : PAL.gold; g.beginPath(); g.roundRect(bx + bw * (1 - f), by, bw * f, bh, 8); g.fill(); g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.roundRect(bx + bw * (1 - f) + 5, by + 3, Math.max(0, bw * f - 10), 4, 2); g.fill(); }
  g.fillStyle = 'rgba(74,37,69,.16)'; if (!feasting()) for (let i = 1; i < 10; i++) g.fillRect(bx + bw * i / 10 - 0.75, by + 3, 1.5, bh - 6);
  g.drawImage(art.item.burger, bx - 27, by - 11, 38, 38);
  if (mult() > 1) label(g, '×' + mult(), bx + bw + 5, by + bh / 2 + 1, 25 * (1 + S.scorePop * 0.12), PAL.coral, { ltr: true, align: 'left', lw: 7 });
}
function drawYon(g) {
  const v = S.yon; if (!v) return; const r = G.W * 0.115, side = v.side;
  const q = v.out ? 1 - clamp((v.t - v.out - 0.6) / 0.3, 0, 1) : backOut(v.t / 0.28), edge = G.cx + side * G.W / 2, x = edge + side * lerp(r * 1.6, -r * 0.72, q), y = G.h * 0.34;
  g.save(); g.beginPath(); g.rect(G.left, 0, G.W, G.h); g.clip();
  g.save(); g.translate(x, y); g.rotate(-side * 0.2 * q); g.fillStyle = '#7fa7c9'; g.strokeStyle = '#41627f'; g.lineWidth = 3; g.beginPath(); g.ellipse(side * r * 0.5, r * 1.75, r * 1.2, r * 0.95, 0, 0, 7); g.fill(); g.stroke();
  drawYonatan(g, 0, 0, r, { mood: v.thrown ? 'happy' : 'wow', look: [-side, 0.5] }); g.restore();
  if (v.t > 0.16 && q > 0.05) {
    const b = backOut((v.t - 0.16) / 0.22) * Math.min(1, q); g.font = `600 17px ${BODY}`; g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const w = g.measureText(v.line).width + 28, tip = edge - side * r * 1.5, bx = clamp(tip - side * w * 0.42, G.left + w / 2 + 8, G.left + G.W - w / 2 - 8), by = y - r * 2.05;
    g.translate(tip, by + 22); g.scale(b, b); g.translate(-tip, -by - 22);
    const tail = () => { g.beginPath(); g.moveTo(tip - side * 18, by + 12); g.lineTo(tip + side * 3, by + 37); g.lineTo(tip, by + 10); g.closePath(); }, body = () => { g.beginPath(); g.roundRect(bx - w / 2, by - 20, w, 40, 20); };
    g.strokeStyle = PAL.plum; g.lineWidth = 5; g.lineJoin = 'round'; g.fillStyle = '#fffaf0'; tail(); g.stroke(); body(); g.stroke(); tail(); g.fill(); body(); g.fill();
    g.fillStyle = PAL.plum; g.fillText(v.line, bx, by + 1);
  }
  g.restore();
}
function drawHint(g) {
  if (S.screen !== 'play' || !S.hint) return;
  const y = lerp(G.counter + G.r * 0.7, G.h - G.safe.bottom, 0.45), q = Math.sin(time * 2.6), x = G.cx + q * G.W * 0.2; g.globalAlpha = 0.95;
  g.strokeStyle = PAL.plum; g.lineWidth = 5; g.lineCap = g.lineJoin = 'round'; g.beginPath();
  for (const s of [-1, 1]) { const a = G.cx + s * G.W * 0.41; g.moveTo(a - s * 11, y - 11); g.lineTo(a, y); g.lineTo(a - s * 11, y + 11); } g.stroke();
  g.fillStyle = 'rgba(255,250,240,.95)'; g.beginPath(); g.arc(x, y, 23, 0, 7); g.fill(); g.lineWidth = 3.5; g.stroke(); g.fillStyle = PAL.coral; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); g.globalAlpha = 1;
}
function render() {
  const g = view.ctx; if (!ready) { g.fillStyle = '#ffdfae'; g.fillRect(0, 0, G.w, G.h); return; }
  const { w, h, W, left, cx, L, M } = G, par = (0.5 - stav.x) * 2;
  g.save(); if (S.shake > 0.02 && !calm.matches) g.translate(Math.sin(time * 90) * 7 * S.shake, Math.cos(time * 73) * 5 * S.shake);
  const wx = -M + par * 5, win = L.win;
  g.drawImage(art.outside, win.x - 20 - M + par * 11, win.y - 20, win.w + 40, win.h + 40);
  for (const [o, v, s] of [[0.1, 7, 1], [0.62, 4.5, 0.7]]) { const span = win.w + W * 0.4, c = ((o * span + time * v) % span) - W * 0.38; g.drawImage(art.cloud, win.x + c, win.y + win.h * (0.1 + o * 0.42), W * 0.36 * s, W * 0.2 * s); }
  g.drawImage(art.wall, wx, 0, w + M * 2, h);
  if (S.rays > 0.01) { g.save(); g.globalAlpha = S.rays * 0.75; g.translate(cx, G.sy - G.r * 1.4); g.rotate(calm.matches ? 0 : time * 0.35); const R = Math.max(h, W) * 0.85; g.drawImage(art.rays, -R, -R, R * 2, R * 2); g.restore(); }
  drawYon(g); drawHer(g);
  g.drawImage(art.table, 0, G.counter, w, h - G.counter + 2); drawHands(g);
  for (const it of S.items) if (it.bad) drawBit(g, it);
  for (const it of S.items) if (!it.bad) drawBit(g, it);
  parts.draw(g);
  for (const p of S.popups) { const q = p.t / p.life, s = backOut(p.t / 0.16); g.globalAlpha = clamp((1 - q) * 3, 0, 1); label(g, p.text, p.x, p.y - 34 * (1 - (1 - q) ** 2), p.size * s, p.color, { ltr: p.text[0] === '+' && p.text.length < 6 }); } g.globalAlpha = 1;
  drawHint(g); g.restore();
  if (G.wide) { g.fillStyle = 'rgba(74,37,69,.42)'; g.beginPath(); g.rect(0, 0, w, h); g.roundRect(left - 2, -30, W + 4, h + 60, 30); g.fill('evenodd'); }
  if (S.screen === 'play' || S.screen === 'dying' || S.screen === 'paused') drawHud(g);
  if (S.toast && S.screen !== 'over') {
    const t = S.toast, q = backOut(t.t / 0.22) * clamp((t.life - t.t) / 0.2, 0, 1), y = G.top + 113; g.save(); g.translate(cx, y); g.scale(q, q);
    g.font = `700 20px ${BODY}`; g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle'; const tw = g.measureText(t.text).width + 40;
    g.fillStyle = t.gold ? '#fffaf0' : 'rgba(0,0,0,0)'; g.beginPath(); g.roundRect(-tw / 2 - 3, -24, tw + 6, 48, 24); g.fill();
    g.fillStyle = t.gold ? PAL.coral : PAL.plum; g.beginPath(); g.roundRect(-tw / 2, -21, tw, 42, 21); g.fill(); g.fillStyle = t.gold ? '#43163a' : '#fffaf0'; g.fillText(t.text, 0, 1.5); g.restore();
  }
}

/* ---------- boot ---------- */
const view = setupCanvas(canvas, onResize);
function legend(id, kinds) {
  const c = $(id), w = 118, h = 66; c.width = w * 2.5; c.height = h * 2.5; const g = c.getContext('2d'); g.scale(2.5, 2.5);
  kinds.forEach((k, i) => { const s = 42, x = 32 + i * 54, y = id === 'lbad' ? 41 : 36; if (isBad(k)) drawStink(g, x, y, s * 0.9, i + 0.4, false); g.drawImage(makeItem(k, s, 2.5), x - s * PAD / 2, y - s * PAD / 2, s * PAD, s * PAD); });
}
if (S.best) { $('startBest').hidden = false; $('startBest').textContent = `השיא שלך: ${S.best}`; }
startLoop(update, render);
Promise.all([document.fonts.load(`40px "Secular One"`, 'רק 1'), document.fonts.load(`700 20px Rubik`, 'רק 1')]).catch(() => {}).then(() => document.fonts.ready).then(() => {
  buildArt(); legend('lgood', ['burger', 'gelato']); legend('lbad', ['sock', 'chilli']); ready = true;
});

/* ---------- test hook (x is 0..1 across Stav's range) ---------- */
window.__game = {
  get state() {
    return { ready, screen: S.screen, score: S.score, best: S.best, lives: S.lives, combo: S.combo, mult: mult(), feast: feasting(), clock: S.clock, eaten: S.eaten, topCombo: S.topCombo, x: stav.x, target: stav.target, open: stav.open, puff: stav.puff, mood: stav.mood, toast: S.toast && S.toast.text, yonatan: !!S.yon,
      items: S.items.map((i) => ({ kind: i.kind, bad: i.bad, x: i.x01, px: i.x, py: i.y, state: i.state, eta: i.t0 + i.fall - S.clock })), layout: { ...G, L: undefined } };
  },
  start, pause, resume, step(sec) { for (let i = 0, n = Math.round(sec * 120); i < n; i++) if (S.screen !== 'paused') step(1 / 120); },
  spawn(kind, x = 0.5, o = {}) { return addItem({ kind, x, from: x, fall: 1.2, spin: 0, required: !isBad(kind) && GOOD.includes(kind), ...o }).id; },
  moveTo(x) { stav.target = stav.x = clamp(x, 0, 1); }, freeze(v = true) { frozen = v; }, auto(v = true) { bot = v; }, spawning(v = true) { spawning = v; }, setClock(t) { S.clock = t; director.last = { t: t + 0.5, x: stav.x }; director.path = [{ t, x: stav.x }, director.last]; director.queue = []; S.items = []; }, set(o) { Object.assign(S, o); }, level,
};
