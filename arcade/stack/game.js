import { PAL, setupCanvas, startLoop, sprite, drawStav, clamp, lerp, rand, sound, store, Particles } from '../shared/kit.js';
import { FULL, HEIGHT, CRUMBS, kindAt, altAt, layerSprite, drawTopBun, drawPlate } from './layers.js';
import { Backdrop, ZONES } from './backdrop.js';

const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const SWING = 150, HOVER = 34, FALL = 0.085, REWARD = 22;
const easeOut = (t) => 1 - (1 - t) ** 3, easeIO = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const speedAt = (n) => (n <= 10 ? 128 + n * 4.5 : 173 + 165 * (1 - Math.exp(-(n - 10) / 38)));
const toleranceAt = (n, w) => Math.min(n <= 10 ? 8 : Math.max(4.5, 7 - (n - 10) * 0.06), w * 0.35);

const LINES = [
  [4, ['זה לא מגדל, זה כריך שהתלבט.', 'הצלחת מוסרת תודה על הביקור הקצר.', 'חימום. כולם יודעים שזה היה חימום.']],
  [10, ['המבורגר מכובד. מגדל, עוד לא.', 'נגיסה אחת וזה נגמר. נסי שוב.', 'הקציצה האמינה בך עד הסוף.']],
  [20, ['השכנים כבר מצלמים מהחלון.', 'יפה. החתול במרפסת הרים גבה.', 'עוד קצת והיית צריכה היתר בנייה.']],
  [32, ['השחף ביקש ביס. סירבת בנימוס.', 'גובה כזה, ואף מלפפון לא התלונן.', 'מפה רואים את הים. וגם את החסה שנפלה.']],
  [48, ['השקיעה יצאה, אבל את גנבת את ההצגה.', 'בעירייה כבר פתחו עלייך תיק.', 'זה כבר לא אוכל, זה קו רקיע.']],
  [70, ['הירח שאל אם יש גם בלי בצל.', 'אסטרונאוטים מדווחים על ריח של צ׳יפס.', 'ניוטון ראה את זה וביקש הפסקה.']],
  [1e9, ['ביקום הזה יש רק מגדל אחד, והוא שלך.', 'הגעת לגלקסיה עם לחמנייה. מי עוד יכולה?', 'המדע ייאלץ להתמודד עם זה.']],
];
const WIDER = ['חמש פעמים בול. השכבה קיבלה תוספת.', 'שוב חמישייה. המטבח מפרגן באקסטרה.', 'חמש ברצף. הבורגר חזר לגדול.'];
const SHOWOFF = ['חמש פעמים בול. זה כבר סתם להשוויץ.', 'עוד חמישייה. מישהי התאמנה בסתר.', 'חמש ברצף. הסרגל ביקש ממך שיעור.'];
const floors = (n) => (n === 1 ? 'קומה אחת' : `${n} קומות`);
const CHEERS = ['בול!', 'מדויק!', 'כירורגי!', 'איזו יד!', 'מושלם!'];

/* ---------- state ---------- */
let screen = 'title', layers = [], mover = null, debris = [], floats = [], rings = [];
let score = 0, best = store.get('stack.best', 0), streak = 0, side = 1, time = 0, squash = 0, squashV = 0, shake = 0;
let zone = -1, passedBest = false, end = null, seenX = 0, lastLine = '', paused = false, newBest = false, dirty = true;
let stav = { mood: 'smile', until: 0, blink: 0, sway: 0, y: 0, hop: 0, look: [0, 0], x: 150, side: 1, gone: 0 };
const parts = new Particles(180), back = new Backdrop();
let W = 0, H = 0, safe = { top: 0, bottom: 0 }, dpr = 1, s = 1, res = 1, half = 195;   // s: px per unit at zoom 1
const cam = { S: 1, Y0: 0, alt: 0, from: null, t: 1 };                               // screen y = Y0 - alt * S
const words = new Map();

const canvas = $('c');
const view = setupCanvas(canvas, (w, h, sf) => {
  W = w; H = h; safe = sf; dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  s = clamp(Math.min(w / 390, h / 620), 0.3, 1.3); res = s * dpr; half = w / 2 / s; dirty = true;
});
const g = view.ctx;
// Sprites are derived from the records, so a resize only throws pictures away.
function refresh() {
  dirty = false; back.build(half * 2, s, dpr); words.clear(); bits.clear();
  for (const l of [...layers, ...debris, mover]) if (l) l.spr = null;
  if (screen !== 'play') { fitTower(); }
  snapCam();
}
const bits = new Map();
const bit = (key, w, h, ox, oy, k, draw) => {
  let b = bits.get(key);
  if (!b) { b = { c: sprite(w, h, res * k, (q) => { q.translate(ox, oy); draw(q); }), w, h, ox, oy }; bits.set(key, b); }
  return b;
};

const top = () => layers[layers.length - 1];
const topAlt = () => top().alt + top().h;
function record(i, x, w) {
  const kind = kindAt(i);
  return { i, kind, h: HEIGHT[kind], nat: w, c0: 0, c1: w, x, w, alt: i ? layers[i - 1].alt + layers[i - 1].h : 0, seed: i * 31 + 5, spr: null };
}

/* ---------- flow ---------- */
function setTower(n) { layers = []; for (let i = 0; i <= n; i++) layers.push(record(i, i ? [0, 3, -4, 2, -2, 4][i % 6] : 0, FULL)); }

function toTitle() {
  screen = 'title'; setTower(6); mover = null; $('start').hidden = false; $('score').hidden = true;
  $('startBest').textContent = best ? `השיא שלך: ${floors(best)}` : '';
  end = { t: 9, title: true }; fitTower();
}
function newGame() {
  if (screen === 'title') { const a = topAlt(); parts.burst(0, -a, { n: 26, speed: 330, size: 9, shape: 'star', colors: [PAL.gold, PAL.coral, '#fff'] }); }
  cam.from = { S: cam.S, Y0: cam.Y0 }; cam.t = 0;
  setTower(0); debris = []; floats = []; rings = []; score = 0; streak = 0; zone = -1; side = 1; squash = squashV = shake = 0; end = null; passedBest = newBest = false; paused = false;
  cam.alt = camGoal(); screen = 'play';
  Object.assign(stav, { mood: 'smile', until: 0, y: stavGoal(), x: 150, side: 1, gone: 0, hop: 0 });
  $('start').hidden = true; $('pause').hidden = true; $('score').hidden = false;
  $('sheet').className = 'sheet'; $('sheet').setAttribute('aria-hidden', 'true'); $('toast').className = 'toast';
  document.activeElement?.blur?.(); hud(); spawn();
}
function spawn() {
  const i = layers.length; side = -side;
  mover = { ...record(i, side * SWING, top().w), v: -side * speedAt(i), fall: -1 };
  seenX = mover.x;
}
// Judged on the x that was last painted, i.e. what the player was looking at.
function tap() {
  if (paused) return;
  if (screen === 'play' && mover && mover.fall < 0) { mover.x = seenX; mover.fall = 0; sound.tone(520, 0.07, { to: 260, type: 'sine', vol: 0.16 }); }
  else if (screen === 'ending' && end.t > 0.3) { end.t = Math.max(end.t, 1.75); }
}
function land() {
  const m = mover, p = top(), d = m.x - p.x, ad = Math.abs(d), n = m.i;
  mover = null;
  if (ad >= p.w - 1.5) return lose(m, d);
  const perfect = ad <= toleranceAt(n, p.w);
  let y = -(m.alt);
  squashV = perfect ? 7.5 : 5;
  sound.thud(); sound.noise(0.09, { freq: m.kind === 'lettuce' || m.kind === 'pickles' ? 3200 : 800, vol: 0.22 });
  navigator.vibrate?.(perfect ? 14 : 7);
  if (perfect) {
    m.x = p.x; streak++; sound.note(streak - 1);
    parts.burst(m.x - m.w / 2, y, { n: 7, speed: 200, size: 7, shape: 'star', colors: [PAL.gold, '#fff'] });
    parts.burst(m.x + m.w / 2, y, { n: 7, speed: 200, size: 7, shape: 'star', colors: [PAL.gold, '#fff'] });
    rings.push({ rec: m, t: 0, k: Math.min(streak, 5) });
    float(streak > 1 ? `${CHEERS[Math.min(streak, 5) - 1]} \u2066×${streak}\u2069` : CHEERS[0], m.x, m.alt + m.h + 46);
    if (streak % 5 === 0) {
      const before = m.w; m.nat = m.w = m.c1 = Math.min(FULL, m.w + REWARD); m.grow = { t: 0, from: before };
      const pool = m.w > before ? WIDER : SHOWOFF; toast(pool[(streak / 5 - 1) % pool.length]);
      sound.fanfare(); mood('love', 1.5);
      parts.burst(m.x, y, { n: 14, speed: 300, up: 150, size: 9, shape: 'heart', colors: [PAL.coral, PAL.pink, '#ff4d6d'] });
    } else mood(streak > 1 ? 'wow' : 'happy', 0.9);
  } else {
    streak = 0;
    const keep = p.w - ad, edge = p.x + (Math.sign(d) * p.w) / 2;
    const cut = { ...m, spr: null, w: ad, x: edge + (Math.sign(d) * ad) / 2, vx: Math.sign(d) * rand(55, 110), vy: rand(60, 130), r: 0, vr: Math.sign(d) * rand(2, 4.4) };
    if (d > 0) { cut.c0 = keep; m.c1 = keep; } else { cut.c1 = ad; m.c0 = ad; }
    debris.push(cut); m.w = keep; m.x = p.x + d / 2; m.spr = null;
    sound.noise(0.07, { freq: 5200, vol: 0.18 });
    parts.burst(edge, y - m.h / 2, { n: 9, speed: 150, size: 5, colors: [CRUMBS[m.kind], '#fff0cf'] });
    mood(m.w < 46 ? 'scared' : ad > p.w * 0.4 ? 'sad' : ad < 14 ? 'happy' : 'yum', 1);
  }
  layers.push(m); score = n; hud(true);
  const old = layers[n - 34]; if (old) { old.small = true; old.spr = null; }
  if (best > 0 && !passedBest && score > best) { passedBest = true; toast('שיא חדש! מכאן הכול בונוס.'); sound.fanfare(); parts.burst(m.x, y, { n: 26, speed: 380, up: 180, size: 9, shape: 'star' }); mood('love', 1.6); }
  let z = zone; while (z + 1 < ZONES.length && topAlt() + 190 > ZONES[z + 1].at) z++;
  if (z > zone) { zone = z; toast(ZONES[z].text); sound.tone(660, 0.18, { to: 990, type: 'sine', vol: 0.2 }); }
  else if (score === 100) toast('מאה קומות. אין לזה היתר בנייה.');
  spawn();
}
function lose(m, d) {
  debris.push({ ...m, vx: Math.sign(d) * 70, vy: 60, r: 0, vr: Math.sign(d) * 2.2 });
  streak = 0; screen = 'ending'; shake = calm.matches ? 0 : 1; end = { t: 0, from: null, bun: false, head: false }; mood('dizzy', 9);
  newBest = score > best; if (newBest) { best = score; store.set('stack.best', best); }
  sound.lose(); navigator.vibrate?.(60); $('pips').className = 'pips'; $('toast').className = 'toast';
  $('rNum').textContent = score === 1 ? 'קומה' : score; $('rUnit').textContent = score === 1 ? 'אחת' : 'קומות';
  const pool = LINES.find(([m]) => score <= m)[1].filter((l) => l !== lastLine);
  lastLine = $('rLine').textContent = pool[(Math.random() * pool.length) | 0];
  $('rBest').textContent = newBest ? 'זה השיא שלך עכשיו.' : `השיא שלך: ${floors(best)}`; $('badge').hidden = !newBest;
  fitTower();
}
function showResult() {
  screen = 'over'; $('score').hidden = true; $('sheet').className = 'sheet on'; $('sheet').setAttribute('aria-hidden', 'false');
  clearTimeout(showResult.id); showResult.id = setTimeout(() => { if (screen === 'over') $('sheet').className = 'sheet on live'; }, 260);
  if (newBest) for (const x of [-90, 0, 90]) parts.burst((x * s) / cam.S, -topAlt() - 40, { n: 16, speed: (330 * s) / cam.S, up: (160 * s) / cam.S, size: (9 * s) / cam.S, shape: 'star', life: 1.2, gravity: (500 * s) / cam.S });
}
function setPause(on) {
  if (on === paused || (on && screen !== 'play')) return;
  paused = on; $('pause').hidden = !on;
}

/* ---------- hud ---------- */
function hud(bump) {
  const n = $('num'); n.textContent = score; if (bump) { n.classList.remove('bump'); void n.offsetWidth; n.classList.add('bump'); }
  $('best').textContent = best ? (score > best ? 'שיא חדש' : `שיא ${best}`) : '';
  const full = streak ? ((streak - 1) % 5) + 1 : 0; $('pips').className = 'pips' + (full ? ' on' : '');
  [...$('pips').children].forEach((u, i) => { u.className = i < full ? 'full' : ''; });
}
function toast(text) { const e = $('toast'); e.textContent = text; e.className = 'toast on'; clearTimeout(toast.id); toast.id = setTimeout(() => { e.className = 'toast'; }, 2300); }
function mood(m, d) { stav.mood = m; stav.until = time + d; stav.hop = m === 'dizzy' ? 0 : 1; }
function float(text, x, alt) { floats.push({ text, x: clamp(x, -half + 90, half - 90), alt, t: 0 }); if (floats.length > 1) floats.shift(); }
const muteIcon = () => {
  $('mute').innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/>' +
    (sound.muted ? '<path d="m16 9.5 5 5m0-5-5 5"/>' : '<path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.3 6.5a8 8 0 0 1 0 11"/>') + '</svg>';
  $('mute').setAttribute('aria-label', sound.muted ? 'הפעלת צליל' : 'השתקה');
};

/* ---------- camera ---------- */
const ANCHOR = 0.57;
const camGoal = () => Math.max(((0.8 - ANCHOR) * H) / s, topAlt());
const stavGoal = () => topAlt() - 112;
// Zoom that shows the whole tower plus the crown between the title/home row and the card.
function fitTower() {
  const title = screen === 'title';
  const y0 = title ? $('startHead').getBoundingClientRect().bottom + 10 : safe.top + 58;
  const y1 = title ? $('startFoot').getBoundingClientRect().top - 26 : H - $('sheet').offsetHeight - 34;
  let S = s, r = 34, bw = 0;
  for (let i = 0; i < 4; i++) {
    r = Math.max(36, (27 * s) / S); bw = Math.max(top().w + 8, r * 3.3);
    S = Math.min(title ? s * 1.05 : s, Math.max(40, y1 - y0) / (topAlt() + bw * 0.34 + r * 2.5 + 8));
  }
  Object.assign(end, { S, Y0: y1, r, bw, bh: bw * 0.34 });
}
function snapCam() {
  if (end && (end.title || screen === 'over')) { cam.S = end.S; cam.Y0 = end.Y0; } else if (screen === 'play') { cam.alt = camGoal(); cam.S = s; cam.Y0 = H * ANCHOR + cam.alt * s; cam.t = 1; }
}
function moveCam(dt) {
  cam.alt += (camGoal() - cam.alt) * (1 - Math.exp(-6 * dt));
  const Y0 = H * ANCHOR + cam.alt * s;
  if (screen === 'play') {
    if (cam.t < 1) { cam.t = Math.min(1, cam.t + dt / 0.34); const k = easeOut(cam.t); cam.S = cam.from.S * (s / cam.from.S) ** k; cam.Y0 = lerp(cam.from.Y0, Y0, k); } else { cam.S = s; cam.Y0 = Y0; }
  } else if (end.title) { cam.S = end.S; cam.Y0 = end.Y0; } else {
    end.from ||= { S: cam.S, T: cam.Y0 - topAlt() * cam.S };
    const k = easeIO(clamp((end.t - 0.4) / 0.95, 0, 1)), T = lerp(end.from.T, end.Y0 - topAlt() * end.S, k);
    cam.S = end.from.S * (end.S / end.from.S) ** k; cam.Y0 = T + topAlt() * cam.S;
  }
}

/* ---------- update ---------- */
function update(dt) {
  if (paused) return;
  time += dt;
  if (mover) {
    if (mover.fall < 0) {
      mover.x += mover.v * dt;
      if (Math.abs(mover.x) > SWING) { mover.x = Math.sign(mover.x) * (2 * SWING - Math.abs(mover.x)); mover.v = -Math.sign(mover.x) * Math.abs(mover.v); }
    } else { mover.fall += dt; if (mover.fall >= FALL) land(); }
  }
  squashV += (-squash * 620 - squashV * 17) * dt; squash += squashV * dt;
  shake = Math.max(0, shake - dt * 2.6);
  parts.update(dt);
  for (const d of debris) { d.vy -= 1150 * dt; d.x += d.vx * dt; d.alt += d.vy * dt; d.r += d.vr * dt; }
  debris = debris.filter((d) => cam.Y0 - d.alt * cam.S < H + 160);
  for (const f of floats) f.t += dt; floats = floats.filter((f) => f.t < 0.95);
  for (const r of rings) r.t += dt; rings = rings.filter((r) => r.t < 0.5);
  if (top().grow && (top().grow.t += dt * 3.2) >= 1) top().grow = null;
  if (end && !end.title) {
    end.t += dt;
    if (!end.bun && end.t > 1.12) { end.bun = true; squashV = 6; sound.thud(); parts.burst(0 + top().x, -topAlt(), { n: 10, speed: (170 * s) / end.S, size: (6 * s) / end.S, colors: ['#ffedc4', '#e8a94c'] }); }
    if (!end.head && end.t > 1.42) { end.head = true; squashV = 5; sound.pop(); sound.note(4, { delay: 0.05 }); navigator.vibrate?.(12); }
    if (screen === 'ending' && end.t > 1.75) showResult();
  }
  // Stav
  if (time > stav.until) stav.mood = top().w < 46 ? 'scared' : 'smile';
  const b = time % 3.7; stav.blink = b < 0.12 ? 1 : 0;
  stav.y += (stavGoal() - stav.y) * (1 - Math.exp(-5 * dt)); stav.hop = Math.max(0, stav.hop - dt * 2.8);
  if (screen !== 'play') stav.gone = Math.min(1, stav.gone + dt * (end.t > 0.55 ? 2.4 : 0));
  // She keeps to the roomier side of the layers next to her, so the tower never hides her face.
  if (screen === 'play') {
    let L = 0, R = 0;
    for (let i = layers.length - 1; i >= 0 && layers[i].alt + layers[i].h > topAlt() - 150; i--) { L = Math.min(L, layers[i].x - layers[i].w / 2); R = Math.max(R, layers[i].x + layers[i].w / 2); }
    if ((stav.side > 0 ? R + L : -(R + L)) > 14) stav.side = -stav.side;
    stav.goal = stav.side * Math.min(half - 47, Math.max(156, (stav.side > 0 ? R : -L) + 50));
  }
  stav.x += ((stav.goal ?? 150) - stav.x) * (1 - Math.exp(-6 * dt));
  stav.sway = Math.sin(time * 2.1) * 0.35 + (mover ? -mover.v / 900 : 0);
  if (mover) stav.look = [clamp((mover.x - stav.x) / 130, -1, 1), -0.7];
  moveCam(dt);
}

/* ---------- render ---------- */
function word(text) {
  let e = words.get(text);
  if (!e) {
    const m = document.createElement('canvas').getContext('2d'), font = "400 34px 'Secular One', Rubik, sans-serif"; m.font = font;
    const w = m.measureText(text).width + 26, h = 54;
    e = { w, h, c: sprite(w, h, res, (q) => { q.font = font; q.direction = 'rtl'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round'; q.strokeStyle = PAL.plum; q.lineWidth = 9; q.strokeText(text, w / 2, h / 2 + 2); q.fillStyle = '#ffd766'; q.fillText(text, w / 2, h / 2); }) };
    words.set(text, e);
  }
  return e;
}
function paintLayer(l, x, y, sx = 1, sy = 1, rot = 0) {      // x = centre, y = world y of its bottom
  l.spr ||= layerSprite(l, l.small ? Math.max(0.8, res * 0.4) : res);
  const p = l.spr;
  g.save(); g.translate(x, y - (rot ? l.h / 2 : 0)); if (rot) g.rotate(rot); g.scale(sx, sy);
  g.drawImage(p.c, -l.w / 2 + p.ox, -l.h + p.oy + (rot ? l.h / 2 : 0), p.w, p.h); g.restore();
}
function paintPot(x, y, r) {                                  // y = bottom of the pot
  const hop = Math.sin(stav.hop * Math.PI) * 13, bob = Math.sin(time * 2.6) * 3.5, tilt = Math.sin(time * 1.7) * 0.035 + (stav.mood === 'dizzy' ? Math.sin(time * 22) * 0.09 : 0);
  const shiver = stav.mood === 'scared' ? Math.sin(time * 55) * 0.9 : 0;
  g.save(); g.translate(x + shiver, y - hop - bob); g.rotate(tilt);
  const wing = bit('wing', 44, 40, 41, 32, 1, (q) => { q.beginPath(); q.moveTo(0, 2); q.bezierCurveTo(-8, -30, -34, -34, -38, -24); q.quadraticCurveTo(-38, -16, -31, -14); q.quadraticCurveTo(-32, -6, -23, -5); q.quadraticCurveTo(-20, 3, 0, 2); q.closePath(); q.fillStyle = '#fffaf0'; q.fill(); q.strokeStyle = '#a6869f'; q.lineWidth = 2.4; q.lineJoin = 'round'; q.stroke(); q.beginPath(); q.moveTo(-31, -14); q.quadraticCurveTo(-20, -14, -12, -8); q.moveTo(-23, -5); q.lineTo(-13, -4); q.lineWidth = 1.7; q.stroke(); });
  const flap = Math.sin(time * 15) * 0.42;
  for (const d of [1, -1]) { g.save(); g.scale(d, 1); g.translate(-r * 1.02, -r * 0.55); g.rotate(flap); g.drawImage(wing.c, -wing.ox, -wing.oy, wing.w, wing.h); g.restore(); }
  const cy = -r * 1.72, space = clamp((topAlt() - 1500) / 120, 0, 1);
  g.save(); g.beginPath(); g.rect(-r * 2, -r * 4, r * 4, r * 3.6); g.clip(); drawStav(g, 0, cy + (stav.mood === 'wow' || stav.mood === 'love' ? -2 : 0), r, { mood: stav.mood, look: stav.look, blink: stav.blink, sway: stav.sway }); g.restore();
  if (space > 0) { g.globalAlpha = space; const b = bit('helmet', 110, 110, 55, 55, 1, (q) => { q.beginPath(); q.arc(0, 0, 50, 0, 7); const l = q.createRadialGradient(0, 0, 30, 0, 0, 50); l.addColorStop(0, 'rgba(200,230,255,0)'); l.addColorStop(1, 'rgba(200,230,255,.4)'); q.fillStyle = l; q.fill(); q.strokeStyle = '#fffaf0'; q.lineWidth = 4; q.stroke(); q.beginPath(); q.arc(0, 0, 41, 3.5, 4.4); q.strokeStyle = 'rgba(255,255,255,.8)'; q.lineWidth = 5; q.lineCap = 'round'; q.stroke(); }); const k = (r * 1.52) / 50; g.drawImage(b.c, -55 * k, cy - 55 * k, 110 * k, 110 * k); g.globalAlpha = 1; }
  const pot = bit('pot', 110, 44, 55, 38, 1, (q) => {
    q.lineJoin = 'round'; q.strokeStyle = '#7d3327'; q.lineWidth = 6.5; q.lineCap = 'round'; for (const d of [-1, 1]) { q.beginPath(); q.moveTo(d * 38, -23); q.quadraticCurveTo(d * 53, -24, d * 48, -13); q.quadraticCurveTo(d * 45, -10, d * 37, -11); q.stroke(); }
    q.beginPath(); q.moveTo(-41, -30); q.lineTo(-37, -8); q.quadraticCurveTo(-35, 1, -26, 1); q.lineTo(26, 1); q.quadraticCurveTo(35, 1, 37, -8); q.lineTo(41, -30); q.closePath(); const l = q.createLinearGradient(-41, 0, 41, 0); l.addColorStop(0, '#ff9a7c'); l.addColorStop(0.5, '#ff7a5c'); l.addColorStop(1, '#dd573d'); q.fillStyle = l; q.fill(); q.strokeStyle = '#7d3327'; q.lineWidth = 2.8; q.stroke();
    q.beginPath(); q.roundRect(-45, -36, 90, 9, 4.5); q.fillStyle = '#ffb49c'; q.fill(); q.stroke(); q.beginPath(); q.moveTo(-29, -21); q.lineTo(-27, -10); q.strokeStyle = 'rgba(255,255,255,.6)'; q.lineWidth = 4.5; q.stroke();
    q.fillStyle = '#ffd98a'; q.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? 3.8 : 8; q.lineTo(Math.cos(a) * k, -12 + Math.sin(a) * k); } q.closePath(); q.fill();
  });
  const k = r / 32; g.drawImage(pot.c, -55 * k, -38 * k, 110 * k, 44 * k);
  g.restore();
}
let frame = 0;
function render() {
  if (dirty) refresh();
  if (screen !== 'play' || ++frame % 12 === 0) back.warm();
  const cx = W / 2, S = cam.S;
  g.save();
  if (shake > 0) g.translate(Math.sin(time * 70) * 9 * shake * shake, Math.cos(time * 57) * 6 * shake * shake);
  back.draw(g, { w: W, h: H, cx, Y0: cam.Y0, S, s }, time);
  g.translate(cx, cam.Y0); g.scale(S, S);
  const lo = (cam.Y0 - H) / S - 60, hi = cam.Y0 / S + 60;

  if (best > 0 && screen === 'play') {                        // best height
    const a = altAt(best);
    if (a > lo && a < hi) {
      g.strokeStyle = PAL.plum; g.lineWidth = 6; g.lineCap = 'round'; g.setLineDash([12, 13]); g.beginPath(); g.moveTo(-half, -a); g.lineTo(half, -a); g.stroke(); g.strokeStyle = PAL.gold; g.lineWidth = 3; g.stroke(); g.setLineDash([]);
      const t = bit('best', 74, 30, 0, 0, 1, (q) => { q.beginPath(); q.roundRect(1.5, 1.5, 71, 27, 13); q.fillStyle = PAL.gold; q.fill(); q.strokeStyle = PAL.plum; q.lineWidth = 2.6; q.stroke(); q.fillStyle = PAL.plum; q.font = '800 15px Rubik, sans-serif'; q.direction = 'rtl'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('השיא', 37, 16); });
      g.drawImage(t.c, -Math.min(half, 230) + 8, -a - 15, 74, 30);
    }
  }
  if (lo < 60) { const p = bit('plate', 290, 50, 145, 20, 1, drawPlate); g.drawImage(p.c, -145, -20, 290, 50); }
  if (screen === 'play' || (screen === 'ending' && stav.gone < 1)) {
    paintPot(stav.x + stav.side * stav.gone * 60, -stav.y + stav.gone ** 2 * 420, 32);
  }
  // tower, squashed from the top down
  let drop = 0;
  const n = layers.length;
  for (let i = 0; i < n; i++) {
    const l = layers[i], c = clamp(squash * 0.62 ** (n - 1 - i), -0.3, 0.42);
    if (l.alt + l.h > lo && l.alt < hi) {
      const gr = l.grow ? lerp(l.grow.from / l.w, 1, 1 + 2.7 * (l.grow.t - 1) ** 3 + 1.7 * (l.grow.t - 1) ** 2) : 1;
      paintLayer(l, l.x, -(l.alt - drop), gr * (1 + c * 0.35), 1 - c);
    }
    drop += l.h * c;
  }
  for (const r of rings) {
    const k = easeOut(r.t / 0.5), m = r.rec; g.globalAlpha = 1 - k; g.strokeStyle = '#fff6cf'; g.lineWidth = 7 * (1 - k) + 1;
    for (let q = 0; q < (r.k > 2 ? 2 : 1); q++) { const e = k * (16 + r.k * 5) * (1 - q * 0.45); g.beginPath(); g.roundRect(m.x - m.w / 2 - e, -m.alt - m.h - e, m.w + 2 * e, m.h + 2 * e, 12 + e); g.stroke(); }
    g.globalAlpha = 1;
  }
  if (end) {                                                  // crown: top bun, then Stav
    const k0 = end.title ? 1 : clamp((end.t - 0.78) / 0.34, 0, 1), k1 = end.title ? 1 : clamp((end.t - 1.08) / 0.34, 0, 1), far = H / S;
    const a = topAlt() - drop;
    if (k0 > 0) {
      const by = -(a + (1 - k0 * k0) * far), b = bit(`bun${end.bw.toFixed()}`, end.bw + 12, end.bh + 12, end.bw / 2 + 6, end.bh + 6, clamp((S / s) * 1.05, 0.12, 1.2), (q) => drawTopBun(q, end.bw, end.bh));
      g.save(); g.translate(top().x, by); const c = clamp(squash, -0.2, 0.3); g.scale(1 + c * 0.4, 1 - c); g.drawImage(b.c, -b.ox, -b.oy, b.w, b.h); g.restore();
      if (k1 > 0) {
        const c2 = clamp(squash, -0.2, 0.3), idle = end.title || end.t > 1.9 ? Math.sin(time * 3) : 0;
        g.save(); g.translate(top().x, -(a + end.bh * (1 - c2) - end.r * 0.5 + (1 - k1 * k1) * far)); g.rotate(idle * 0.035); g.scale(1 + c2 * 0.5 - idle * 0.012, 1 - c2 * 0.8 + idle * 0.018);
        drawStav(g, 0, -end.r * 1.6, end.r, { mood: newBest && !end.title ? 'love' : 'happy', sway: Math.sin(time * 2) * 0.45, blink: stav.blink }); g.restore();
      }
    }
  }
  for (const d of debris) paintLayer(d, d.x, -d.alt, 1, 1, d.r || 0.0001);
  if (mover) {
    const f = mover.fall < 0 ? 0 : (mover.fall / FALL) ** 2, y = -(mover.alt + HOVER * (1 - f));
    if (mover.fall < 0) {                                     // soft landing shadow on the tower
      const p = top(), x0 = Math.max(p.x - p.w / 2, mover.x - mover.w / 2), x1 = Math.min(p.x + p.w / 2, mover.x + mover.w / 2);
      if (x1 > x0) { g.fillStyle = 'rgba(74,37,69,.24)'; g.beginPath(); g.roundRect(x0, -mover.alt + 1.5, x1 - x0, 5, 2.5); g.fill(); }
    }
    paintLayer(mover, mover.x, y, 1 - f * 0.03, 1 + f * 0.12); seenX = mover.x;
  }
  parts.draw(g);
  for (const f of floats) { const e = word(f.text), k = f.t < 0.16 ? 0.5 + (f.t / 0.16) * 0.62 : 1.12 - Math.min(0.12, (f.t - 0.16)); g.globalAlpha = clamp((0.95 - f.t) * 4, 0, 1); g.drawImage(e.c, f.x - (e.w * k) / 2, -f.alt - 34 * easeOut(f.t / 0.95) - (e.h * k) / 2, e.w * k, e.h * k); g.globalAlpha = 1; }
  g.restore();
}

/* ---------- input ---------- */
let finger = null;
canvas.addEventListener('pointerdown', (e) => {
  if (!e.isPrimary || finger !== null || (e.pointerType === 'mouse' && e.button)) return;
  finger = e.pointerId; try { canvas.setPointerCapture(e.pointerId); } catch { /* already gone */ }
  tap();
});
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(t, (e) => { if (e.pointerId === finger) finger = null; });
canvas.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
for (const t of ['gesturestart', 'dblclick', 'contextmenu', 'touchmove']) document.addEventListener(t, (e) => e.preventDefault(), { passive: false });
addEventListener('keydown', (e) => { if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && !e.target.closest('button, a')) { e.preventDefault(); tap(); } });
const press = (id, fn) => $(id).addEventListener('click', () => { sound.pop(); fn(); });
press('play', newGame); press('again', newGame); press('resume', () => setPause(false));
$('mute').addEventListener('click', () => { sound.toggle(); muteIcon(); sound.pop(); $('mute').blur(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { finger = null; setPause(true); } });
addEventListener('pagehide', () => setPause(true));

/* ---------- test hook ---------- */
window.__game = {
  get state() {
    return { screen, paused, score, best, streak, width: top().w, topX: top().x, topAlt: topAlt(), layers: layers.length, mood: stav.mood, zone: zone < 0 ? 'kitchen' : ZONES[zone].key, moverX: mover && mover.x, moverW: mover && mover.w,
      falling: !!mover && mover.fall >= 0, seenX, camS: cam.S, scale: s, debris: debris.length, tower: layers.map((l) => ({ kind: l.kind, x: l.x, w: l.w })) };
  },
  start: newGame, tap, pause: setPause,
  tolerance: () => toleranceAt(layers.length, top().w),
  // Drop the current layer `offset` units from perfect and settle it at once.
  drop(offset = 0) { if (screen !== 'play' || !mover) return null; mover.x = seenX = top().x + offset; mover.fall = 0; land(); return this.state; },
  // Run n seconds of game time synchronously.
  step(sec) { for (let i = Math.round(sec * 120); i > 0; i--) update(1 / 120); return this.state; },
};

/* ---------- boot ---------- */
muteIcon(); toTitle();
const fonts = Promise.all([document.fonts.load("34px 'Secular One'", 'בול'), document.fonts.load('700 20px Rubik', 'סתיו')]).then(() => document.fonts.ready).catch(() => {});
Promise.race([fonts, new Promise((r) => setTimeout(r, 2500))]).then(() => { dirty = true; startLoop(update, render); });
