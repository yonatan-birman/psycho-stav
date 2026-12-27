// Burger ingredients. Every layer is drawn whole, then cropped where it was sliced and given a cut face.
import { sprite } from '../shared/kit.js';

export const FULL = 200;
export const HEIGHT = { base: 40, bun: 42, patty: 36, cheese: 20, lettuce: 26, tomato: 30, onion: 24, pickles: 26, sauce: 20 };
const CYCLE = ['patty', 'cheese', 'lettuce', 'tomato', 'onion', 'pickles', 'patty', 'cheese', 'sauce'];
export const kindAt = (i) => (i === 0 ? 'base' : i % 10 === 0 ? 'bun' : CYCLE[(i % 10) - 1]);
export const altAt = (n) => { let a = 0; for (let i = 0; i <= n; i++) a += HEIGHT[kindAt(i)]; return a; }; // top of layer n

const INK = { base: '#9a5a1e', bun: '#9a5a1e', patty: '#47231a', cheese: '#c47a10', lettuce: '#3f7a2c', tomato: '#9c2626', onion: '#7d3f7c', pickles: '#46601c', sauce: '#b94a30' };
const FLESH = { base: '#ffedc4', bun: '#ffedc4', patty: '#c07a5c', cheese: '#ffe88f', lettuce: '#dff3ac', tomato: '#ffab93', onion: '#fdf3fb', pickles: '#dfeb96', sauce: '#ffd0b5' };
export const CRUMBS = { base: '#e8a94c', bun: '#e8a94c', patty: '#8a4a30', cheese: '#ffc93c', lettuce: '#8fcf5a', tomato: '#f0523f', onion: '#e3b6e0', pickles: '#a9c24a', sauce: '#ff9b70' };

export const rng = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const box = (g, x, y, w, h, tl, tr = tl, br = tl, bl = tl) => {
  const m = Math.max(0, Math.min(w / 2, h / 2)), q = (r) => Math.min(r, m);
  g.beginPath(); g.roundRect(x, y, Math.max(0.1, w), Math.max(0.1, h), [q(tl), q(tr), q(br), q(bl)]);
};
const vgrad = (g, h, ...c) => { const l = g.createLinearGradient(0, 0, 0, h); c.forEach((k, i) => l.addColorStop(i / (c.length - 1), k)); return l; };
const ink = (g, kind, w = 2.6) => { g.strokeStyle = INK[kind]; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.stroke(); };
const inside = (g, fn) => { g.save(); g.clip(); fn(); g.restore(); };

function bread(g, w, h, kind, radii) {
  box(g, 1.3, 1.3, w - 2.6, h - 1.3, ...radii);
  g.fillStyle = vgrad(g, h, '#f6c56a', '#e7a548', '#cc8030'); g.fill();
  inside(g, () => {
    g.fillStyle = '#ffedc4'; g.fillRect(0, 0, w, 8.5);                          // toasted crumb on top
    g.fillStyle = '#e9bd76'; g.fillRect(0, 8.5, w, 2);
    g.fillStyle = 'rgba(201,133,18,.4)';
    for (let x = 9; x < w - 4; x += 13) g.fillRect(x, 3.5 + (x % 3), 3.5, 1.8);
    if (kind === 'bun') { g.fillStyle = '#ffedc4'; g.fillRect(0, h - 7, w, 8); g.fillStyle = '#b9702a'; g.fillRect(0, h - 8.5, w, 1.8); }
    g.fillStyle = 'rgba(255,240,196,.55)'; box(g, 10, 15, w - 20, 5, 3); g.fill();
    g.fillStyle = 'rgba(140,72,20,.2)'; g.fillRect(0, h * 0.72, w, kind === 'bun' ? h * 0.1 : h);
  });
  box(g, 1.3, 1.3, w - 2.6, h - 1.3, ...radii); ink(g, kind);
}

// closed soft outline through points
function soft(g, p) {
  g.beginPath();
  const n = p.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  g.moveTo(...mid(p[n - 1], p[0]));
  for (let i = 0; i < n; i++) g.quadraticCurveTo(...p[i], ...mid(p[i], p[(i + 1) % n]));
  g.closePath();
}

// slab with hanging drips; corner = pointed (cheese) or round (sauce)
function drippy(g, w, h, r, step, pointed) {
  const n = Math.max(1, Math.round(w / step)), s = w / n;
  g.beginPath(); g.moveTo(1, h * 0.5); g.quadraticCurveTo(1, 1.3, Math.min(8, w / 2), 1.3);
  g.lineTo(Math.max(w - 8, w / 2), 1.3); g.quadraticCurveTo(w - 1, 1.3, w - 1, h * 0.5);
  for (let i = n - 1; i >= 0; i--) {
    const x = i * s, d = h - 3 + (pointed ? 8 + r() * 6 : 3 + r() * 11);
    if (pointed) {
      g.lineTo(x + s - 1.5, h - 4);
      g.quadraticCurveTo(x + s * 0.62, h - 1, x + s * 0.54, d); g.quadraticCurveTo(x + s * 0.48, d + 3, x + s * 0.42, d - 1);
      g.quadraticCurveTo(x + s * 0.32, h - 1, x + 1.5, h - 4);
    } else {
      const c = x + s * (0.4 + r() * 0.2), q = Math.min(6.5, s * 0.24);
      g.lineTo(x + s - 1, h - 2.5); g.quadraticCurveTo(c + q, h - 3, c + q, h + 1);
      g.lineTo(c + q, d - 2); g.bezierCurveTo(c + q, d + 5, c - q, d + 5, c - q, d - 2);
      g.lineTo(c - q, h + 1); g.quadraticCurveTo(c - q, h - 3, x + 1, h - 2.5);
    }
  }
  g.closePath();
}

export const ART = {
  base(g, w, h) { bread(g, w, h, 'base', [7, 7, 19, 19]); },
  bun(g, w, h) { bread(g, w, h, 'bun', [12, 12, 12, 12]); },

  patty(g, w, h, seed) {
    const r = rng(seed), pts = [], e = Math.min(13, w / 2), n = Math.max(1, Math.round((w - 2 * e) / 13));
    const j = () => (r() - 0.5) * 3.4;
    for (let i = 0; i <= n; i++) pts.push([e + ((w - 2 * e) * i) / n, -2 + j()]);
    pts.push([w - 2, h * 0.24], [w + 1, h * 0.52], [w - 2, h * 0.82]);
    for (let i = n; i >= 0; i--) pts.push([e + ((w - 2 * e) * i) / n, h + 1 + j()]);
    pts.push([2, h * 0.82], [-1, h * 0.52], [2, h * 0.24]);
    soft(g, pts); g.fillStyle = vgrad(g, h, '#9d5a38', '#7c4128', '#5b2c1d'); g.fill();
    inside(g, () => {
      g.lineCap = 'round'; g.strokeStyle = 'rgba(56,24,16,.62)'; g.lineWidth = 5.5;
      for (let x = 16; x < w + 20; x += 30) { g.beginPath(); g.moveTo(x, 9); g.lineTo(x - 11, h - 8); g.stroke(); }
      for (let i = 0; i < w / 5; i++) {
        g.fillStyle = i % 2 ? 'rgba(255,190,140,.34)' : 'rgba(50,20,14,.34)';
        g.beginPath(); g.ellipse(r() * w, 5 + r() * (h - 8), 1.2 + r() * 1.8, 1 + r(), 0, 0, 7); g.fill();
      }
      g.fillStyle = 'rgba(255,205,160,.42)'; box(g, 9, 4.6, w - 18, 3.6, 2); g.fill();
    });
    soft(g, pts); ink(g, 'patty');
  },

  cheese(g, w, h, seed) {
    const path = () => drippy(g, w, h, rng(seed), 48, true);
    path(); g.fillStyle = vgrad(g, h + 10, '#ffd954', '#ffbe2e'); g.fill();
    inside(g, () => {
      g.fillStyle = 'rgba(255,248,200,.85)'; box(g, 7, 4, w - 14, 3.4, 2); g.fill();
      const r = rng(seed + 9); g.fillStyle = 'rgba(214,138,14,.55)';
      for (let x = 18 + r() * 14; x < w - 8; x += 34 + r() * 16) { g.beginPath(); g.ellipse(x, 12 + r() * 2, 4.6, 2.8, 0, 0, 7); g.fill(); }
    });
    path(); ink(g, 'cheese');
  },

  lettuce(g, w, h, seed) {
    const frill = (dy, step, amp, phase) => {
      const n = Math.max(1, Math.round(w / step)), s = w / n, r = rng(seed + phase);
      g.beginPath(); g.moveTo(-2, h * 0.45); g.quadraticCurveTo(-1, 3, Math.min(6, w / 2), 3);
      for (let i = 0; i < n; i++) g.quadraticCurveTo((i + 0.5) * s, -1.5 + (i % 2) * 4, (i + 1) * s - (i === n - 1 ? Math.min(6, w / 2) : 0), 3);
      g.quadraticCurveTo(w + 1, 3, w + 2, h * 0.45);
      for (let i = n - 1; i >= 0; i--) {
        const d = h + dy + r() * amp, a = i * s - (i ? 0 : 2), b = (i + 1) * s + (i === n - 1 ? 2 : 0);
        g.bezierCurveTo(b + 3, d + 3, a - 3, d + 3, a, h - 5 + dy * 0.6);
      }
      g.closePath();
    };
    frill(5, 27, 5, 1); g.fillStyle = '#5a9f3c'; g.fill(); ink(g, 'lettuce', 2.2);
    frill(-2, 21, 5, 4); g.fillStyle = vgrad(g, h, '#c4ea80', '#86cb52'); g.fill();
    inside(g, () => {
      g.strokeStyle = 'rgba(240,255,205,.9)'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath();
      for (let x = 10; x < w; x += 21) { g.moveTo(x, 7); g.quadraticCurveTo(x + 3, h * 0.5, x - 1, h - 6); } g.stroke();
      g.strokeStyle = 'rgba(63,122,44,.42)'; g.lineWidth = 1.6; g.beginPath();
      for (let x = 20; x < w; x += 21) { g.moveTo(x, h * 0.42); g.lineTo(x, h - 3); } g.stroke();
    });
    frill(-2, 21, 5, 4); ink(g, 'lettuce', 2.4);
  },

  tomato(g, w, h, seed) {
    const r = rng(seed), n = Math.max(1, Math.round(w / 92)), s = w / n;
    for (let i = 0; i < n; i++) {
      const x = i * s + 1, dy = i % 2 ? 1.5 : 0, ww = s - 1.5;
      box(g, x, 1.5 + dy, ww, h - 1.5 - dy, 11); g.fillStyle = vgrad(g, h, '#ff6d55', '#e23c34'); g.fill();
      box(g, x + 7, 9 + dy, ww - 14, h - 17 - dy, 6); g.fillStyle = '#ff9f85'; g.fill();
      g.fillStyle = '#ffe08a';
      for (let q = x + 15; q < x + ww - 11; q += 12) { g.beginPath(); g.ellipse(q, h * 0.52 + (r() - 0.5) * 5, 3, 1.9, r() - 0.5, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(255,235,220,.75)'; box(g, x + 10, 4 + dy, ww * 0.42, 2.8, 2); g.fill();
      box(g, x, 1.5 + dy, ww, h - 1.5 - dy, 11); ink(g, 'tomato');
    }
  },

  onion(g, w, h) {
    const n = Math.max(1, Math.round(w / 66)), s = w / n;
    for (let i = 0; i < n; i++) {
      const x = i * s + 1, dy = i % 2 ? 0 : 2, ww = s - 1.5, hh = h - 1.5 - dy;
      box(g, x, 1.5 + dy, ww, hh, 10); g.fillStyle = '#c987c6'; g.fill();
      box(g, x + 3.4, 4.6 + dy, ww - 6.8, hh - 6.2, 8); g.fillStyle = '#fff7fd'; g.fill();
      box(g, x + 9, 8 + dy, ww - 18, hh - 13, 5); g.fillStyle = '#e6bfe4'; g.fill();
      box(g, x + 12.5, 10.3 + dy, ww - 25, hh - 17.6, 3); g.fillStyle = '#fff7fd'; g.fill();
      box(g, x, 1.5 + dy, ww, hh, 10); ink(g, 'onion', 2.4);
    }
  },

  pickles(g, w, h) {
    const n = Math.max(1, Math.round(w / 50)), s = w / n;
    for (let i = 0; i < n; i++) {
      const x = i * s + 0.8, dy = i % 2 ? 0 : 2, ww = s - 1.2, m = x + ww / 2, ry = 6.2;
      box(g, x, 3 + dy, ww, h - 3 - dy, 9); g.fillStyle = vgrad(g, h, '#8fae38', '#5f8226'); g.fill();
      g.strokeStyle = 'rgba(60,85,20,.6)'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath();
      for (let q = x + 8; q < x + ww - 4; q += 8) { g.moveTo(q, 15 + dy); g.lineTo(q, h - 4); } g.stroke();
      box(g, x, 3 + dy, ww, h - 3 - dy, 9); ink(g, 'pickles', 2.4);
      g.beginPath(); g.ellipse(m, 3 + dy + ry * 0.75, Math.max(1, ww / 2 - 0.6), ry, 0, 0, 7); g.fillStyle = '#d5e47c'; g.fill(); ink(g, 'pickles', 2);
      g.fillStyle = '#9cb544';
      for (const q of [-0.5, -0.17, 0.17, 0.5]) { g.beginPath(); g.ellipse(m + (q * ww) / 2, 3.5 + dy + ry * 0.72, Math.min(2.6, ww * 0.06), 1.5, 0, 0, 7); g.fill(); }
    }
  },

  sauce(g, w, h, seed) {
    const path = () => drippy(g, w, h, rng(seed), 40, false);
    path(); g.fillStyle = vgrad(g, h + 10, '#ffb489', '#ff8a60'); g.fill();
    inside(g, () => {
      const r = rng(seed + 5);
      for (let i = 0; i < w / 7; i++) {
        g.fillStyle = ['#d9442f', '#7fae3a', '#fff0dc'][i % 3];
        g.beginPath(); g.ellipse(r() * w, 8 + r() * 9, 1.9, 1.4, r() * 3, 0, 7); g.fill();
      }
      g.fillStyle = 'rgba(255,250,240,.85)'; box(g, 8, 4, w - 16, 3.6, 2); g.fill();
    });
    path(); ink(g, 'sauce');
  },
};

// Domed top bun, w x h, origin at its bottom centre.
export function drawTopBun(g, w, h) {
  const path = () => {
    g.beginPath(); g.moveTo(-w / 2, -h * 0.16); g.bezierCurveTo(-w * 0.5, -h * 0.8, -w * 0.27, -h, 0, -h);
    g.bezierCurveTo(w * 0.27, -h, w * 0.5, -h * 0.8, w / 2, -h * 0.16); g.quadraticCurveTo(w / 2, 0, w / 2 - h * 0.14, 0);
    g.lineTo(-w / 2 + h * 0.14, 0); g.quadraticCurveTo(-w / 2, 0, -w / 2, -h * 0.16); g.closePath();
  };
  g.save(); path();
  const l = g.createLinearGradient(0, -h, 0, 0); l.addColorStop(0, '#f8c96e'); l.addColorStop(0.6, '#e6a044'); l.addColorStop(1, '#c4782b');
  g.fillStyle = l; g.fill(); g.save(); g.clip();
  g.fillStyle = '#ffedc4'; g.fillRect(-w / 2, -h * 0.13, w, h * 0.13);
  g.fillStyle = 'rgba(255,240,196,.5)'; g.beginPath(); g.ellipse(-w * 0.17, -h * 0.76, w * 0.17, h * 0.09, -0.28, 0, 7); g.fill();
  for (const [x, y, a] of [[-0.36, 0.5, 0.6], [-0.27, 0.7, -0.4], [-0.2, 0.44, 0.2], [-0.06, 0.6, 0.9], [0.07, 0.4, -0.5], [0.12, 0.72, 0.4], [0.25, 0.54, -0.7], [0.35, 0.42, 0.5], [0.3, 0.74, 0.1], [-0.1, 0.84, 0]]) {
    g.fillStyle = '#fff3d2'; g.strokeStyle = 'rgba(154,90,30,.7)'; g.lineWidth = h * 0.018;
    g.beginPath(); g.ellipse(x * w, -y * h, h * 0.062, h * 0.036, a, 0, 7); g.fill(); g.stroke();
  }
  g.restore(); path(); g.strokeStyle = INK.bun; g.lineWidth = Math.max(2.6, h * 0.045); g.lineJoin = 'round'; g.stroke();
  g.restore();
}

// Plate: origin where the bun touches it.
export function drawPlate(g) {
  g.save(); g.lineJoin = g.lineCap = 'round';
  g.fillStyle = 'rgba(74,37,69,.22)'; g.beginPath(); g.ellipse(0, 16, 116, 6, 0, 0, 7); g.fill();
  const path = () => {
    g.beginPath(); g.moveTo(-132, -9); g.quadraticCurveTo(-137, -4, -130, -1); g.quadraticCurveTo(-98, 5, -78, 15); g.lineTo(78, 15);
    g.quadraticCurveTo(98, 5, 130, -1); g.quadraticCurveTo(137, -4, 132, -9); g.quadraticCurveTo(108, -3, 96, -1); g.lineTo(-96, -1); g.quadraticCurveTo(-108, -3, -132, -9); g.closePath();
  };
  path(); const l = g.createLinearGradient(0, -9, 0, 15); l.addColorStop(0, '#ffffff'); l.addColorStop(1, '#ecd5d6'); g.fillStyle = l; g.fill();
  g.save(); g.clip(); g.strokeStyle = '#ff7a5c'; g.lineWidth = 3; g.beginPath(); g.moveTo(-132, -2); g.quadraticCurveTo(-96, 4, -80, 9); g.lineTo(80, 9); g.quadraticCurveTo(96, 4, 132, -2); g.stroke(); g.restore();
  path(); g.strokeStyle = '#7b4b75'; g.lineWidth = 2.6; g.stroke();
  g.restore();
}

/* A layer record: {kind, h, nat, c0, c1, x, w, alt, seed}. nat = width before slicing, c0..c1 = the part kept. */
const PX = 8, PT = 6, PB = 18;
export function layerSprite(rec, res) {
  const { kind, h, nat, c0, c1, seed } = rec, H = h + PT + PB;
  const whole = sprite(nat + PX * 2, H, res, (g) => { g.translate(PX, PT); ART[kind](g, nat, h, seed); });
  const cutL = c0 > 0.01, cutR = c1 < nat - 0.01;
  if (!cutL && !cutR) return { c: whole, ox: -PX, oy: -PT, w: whole.width / res, h: whole.height / res };
  const a = cutL ? c0 : -PX, b = cutR ? c1 : nat + PX, W = b - a;
  const face = Math.min(6, W / 3), ww = whole.width / res, wh = whole.height / res;
  const strip = (g, x, dir) => {
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x + dir * face, 0);
    for (let y = 0, i = 0; y <= H; y += 5, i++) g.lineTo(x + dir * (face + (i % 2 ? 1.4 : -0.6)), y);
    g.lineTo(x, H); g.closePath();
  };
  // flesh = the silhouette minus its outline, so the ink still runs all the way round the cut
  const flesh = sprite(W, H, res, (g) => {
    g.drawImage(whole, -PX - a, -2.3, ww, wh); g.globalCompositeOperation = 'destination-in'; g.drawImage(whole, -PX - a, 2.3, ww, wh);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = FLESH[kind]; g.fillRect(0, 0, W, H);
  });
  const c = sprite(W, H, res, (g) => {
    g.drawImage(whole, -PX - a, 0, ww, wh);
    for (const [on, x, dir] of [[cutL, 0, 1], [cutR, W, -1]]) {
      if (!on) continue;
      g.globalCompositeOperation = 'source-atop'; g.fillStyle = INK[kind]; strip(g, x, dir); g.fill();
      g.save(); strip(g, x, dir); g.clip(); g.beginPath(); g.rect(dir > 0 ? 2.3 : 0, 0, W - 2.3, H); g.clip(); g.drawImage(flesh, 0, 0, flesh.width / res, flesh.height / res); g.restore();
    }
  });
  return { c, ox: cutL ? 0 : -PX, oy: -PT, w: c.width / res, h: c.height / res };
}
