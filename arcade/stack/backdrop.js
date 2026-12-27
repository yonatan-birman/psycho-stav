// The world behind the tower. One continuous column of altitudes (units, 0 = plate): kitchen, balcony, clouds, sunset, night, moon, galaxy.
import { PAL, sprite, clamp, lerp, drawFeatures, drawStar, drawYonatan } from '../shared/kit.js';
import { ART, HEIGHT, drawTopBun, rng } from './layers.js';

export const ZONES = [
  { at: 520, key: 'balcony', text: 'הגעת למרפסת. תגידי שלום לשכנים.' },
  { at: 740, key: 'clouds', text: 'את בעננים. השחף כבר מבקש ביס.' },
  { at: 1040, key: 'sunset', text: 'שקיעה. גם היא באה לראות אותך.' },
  { at: 1360, key: 'night', text: 'לילה טוב, תל אביב. את ממשיכה.' },
  { at: 1700, key: 'moon', text: 'Stavmoon! משהו בירח הזה מוכר לי.' },
  { at: 2080, key: 'galaxy', text: 'Stavlaxy. לכאן אף שליח לא מגיע.' },
];
const SKY = [[-260, '#d8eff2'], [420, '#bfe6f2'], [640, '#9fd9ef'], [860, '#86cdec'], [980, '#a9d5e6'], [1060, '#ffdda6'], [1160, '#ffb780'], [1270, '#f5806f'],
  [1370, '#a9517c'], [1470, '#5b3a78'], [1610, '#30265c'], [1880, '#201a48'], [2080, '#24123f'], [2320, '#331352'], [2700, '#1e0f3a'], [3300, '#160b30']]
  .map(([a, c]) => [a, [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))]);
function skyAt(alt) {
  let i = 1;
  while (i < SKY.length - 1 && SKY[i][0] < alt) i++;
  const [a0, c0] = SKY[i - 1], [a1, c1] = SKY[i], t = clamp((alt - a0) / (a1 - a0), 0, 1);
  return `rgb(${c0.map((v, k) => Math.round(lerp(v, c1[k], t))).join()})`;
}
const HOUSE_TOP = 660, HOUSE_BOTTOM = -200, CITY_TOP = 900;
const ell = (g, x, y, a, b, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); };
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const paint = (g, fill, line, lw = 2) => { if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = lw; g.lineJoin = g.lineCap = 'round'; g.stroke(); } };

/* ---------- house: kitchen section with a balcony on top ---------- */
function plant(g, x, y, k, pot = '#e58a63') {
  g.save(); g.translate(x, y); g.scale(k, k);
  for (const [a, l] of [[-0.9, 30], [-0.45, 40], [0, 44], [0.45, 38], [0.9, 28]]) {
    g.save(); g.rotate(a); g.beginPath(); g.moveTo(0, -12); g.quadraticCurveTo(-10, -12 - l * 0.6, 0, -12 - l); g.quadraticCurveTo(10, -12 - l * 0.6, 0, -12);
    paint(g, '#7fbf8c', '#4e8a63', 2); g.restore();
  }
  g.beginPath(); g.moveTo(-15, -20); g.lineTo(15, -20); g.lineTo(11, 0); g.lineTo(-11, 0); g.closePath(); paint(g, pot, '#a9543c', 2.2);
  rr(g, -17, -23, 34, 7, 3); paint(g, pot, '#a9543c', 2.2); g.restore();
}
function jar(g, x, y, w, h, fill, lid) {
  rr(g, x, y - h, w, h, 6); paint(g, 'rgba(255,255,255,.75)', '#b08c72', 2);
  rr(g, x + 3, y - h * 0.62, w - 6, h * 0.62 - 3, 4); paint(g, fill);
  rr(g, x + 2, y - h - 5, w - 4, 7, 3); paint(g, lid, '#a06a4c', 2);
}
function kitchenBay(g, Y, odd) {                 // 390 units wide, centred on 0
  const line = '#c59a76';
  // window
  g.save(); g.translate(odd ? 96 : -106, 0);
  rr(g, -66, Y(466), 132, 178, 14); paint(g, '#fffaf0', line, 3);
  g.save(); rr(g, -56, Y(456), 112, 158, 8); g.clip();
  const l = g.createLinearGradient(0, Y(456), 0, Y(298)); l.addColorStop(0, '#a9dcf0'); l.addColorStop(1, '#e9f6ee'); g.fillStyle = l; g.fillRect(-60, Y(460), 120, 170);
  g.fillStyle = '#fff'; ell(g, -18, Y(420), 24, 9); g.fill(); ell(g, 2, Y(425), 16, 11); g.fill();
  for (const [x, w, h, c] of [[-60, 34, 52, '#f3dcc0'], [-28, 30, 76, '#fbeedb'], [4, 26, 44, '#efc9ac'], [28, 40, 62, '#fbeedb']]) {
    g.fillStyle = c; g.fillRect(x, Y(298 + h), w, h); g.fillStyle = 'rgba(123,75,117,.28)';
    for (let yy = 12; yy < h - 6; yy += 14) for (let xx = 6; xx < w - 7; xx += 11) g.fillRect(x + xx, Y(298 + h) + yy, 6, 7);
  }
  g.restore(); rr(g, -56, Y(456), 112, 158, 8); paint(g, null, line, 2.5);
  g.beginPath(); g.moveTo(0, Y(456)); g.lineTo(0, Y(298)); paint(g, null, '#fffaf0', 6);
  // curtains
  for (const s of [-1, 1]) {
    g.beginPath(); g.moveTo(s * 74, Y(472)); g.lineTo(s * 18, Y(472)); g.quadraticCurveTo(s * 32, Y(410), s * 66, Y(368)); g.lineTo(s * 76, Y(368)); g.closePath(); paint(g, '#ffc4b2', '#e08d78', 2.4);
    g.strokeStyle = 'rgba(224,141,120,.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(s * 38, Y(470)); g.quadraticCurveTo(s * 50, Y(420), s * 70, Y(384)); g.moveTo(s * 56, Y(470)); g.quadraticCurveTo(s * 62, Y(430), s * 73, Y(400)); g.stroke();
  }
  rr(g, -82, Y(478), 164, 8, 4); paint(g, '#c98a5c', '#9a5f3c', 2);
  rr(g, -74, Y(292), 148, 9, 4); paint(g, '#fffaf0', line, 2.5); plant(g, 34, Y(292), 0.62);
  g.restore();
  // shelf with jars
  const sx = odd ? -174 : 34;
  jar(g, sx + 8, Y(372), 28, 40, '#c1543f', '#e8b06a'); jar(g, sx + 42, Y(372), 24, 30, '#7fae5a', '#e8b06a'); jar(g, sx + 72, Y(372), 28, 46, '#f0c04a', '#e8b06a'); plant(g, sx + 122, Y(372), 0.6, '#b58bb0');
  rr(g, sx, Y(372), 146, 9, 4); paint(g, '#d99b69', '#a06a43', 2.4);
  rr(g, sx + 20, Y(363), 7, 15, 3); paint(g, '#c18453'); rr(g, sx + 118, Y(363), 7, 15, 3); paint(g, '#c18453');
  // rail with utensils
  rr(g, sx + 2, Y(296), 140, 5, 2.5); paint(g, '#b58d9e', '#8d6679', 1.6);
  g.save(); g.translate(sx + 34, Y(292)); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 34); paint(g, null, '#8d6679', 5); ell(g, 0, 52, 21, 20); paint(g, '#8b7a86', '#6b5563', 2.6); ell(g, 0, 52, 14, 13); paint(g, '#a292a0'); g.restore();
  g.save(); g.translate(sx + 78, Y(292)); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 38); paint(g, null, '#d99b69', 5); rr(g, -10, 36, 20, 28, 5); paint(g, '#cdb9c6', '#8d6679', 2.2); g.beginPath(); for (const x of [-4, 0, 4]) { g.moveTo(x, 42); g.lineTo(x, 57); } paint(g, null, '#8d6679', 1.8); g.restore();
  g.save(); g.translate(sx + 114, Y(292)); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 42); paint(g, null, '#d99b69', 5); g.beginPath(); g.arc(0, 44, 13, 0, Math.PI); g.closePath(); paint(g, '#cdb9c6', '#8d6679', 2.2); g.restore();
}
function drawHouse(g, W, H) {
  const Y = (a) => HOUSE_TOP - a, x0 = 0;
  // wall
  const l = g.createLinearGradient(0, Y(510), 0, Y(0)); l.addColorStop(0, '#ffe3bd'); l.addColorStop(1, '#fff0d8');
  g.fillStyle = l; g.fillRect(x0, Y(510), W, 510);
  g.fillStyle = 'rgba(242,177,52,.17)';
  for (let y = 190, i = 0; y < 505; y += 26, i++) for (let x = (W / 2) % 36 - 36 + (i % 2) * 18; x < W; x += 36) { ell(g, x, Y(y), 3.6, 3.6); g.fill(); }
  // tiles
  g.fillStyle = '#f7d9c4'; g.fillRect(0, Y(176), W, 200);
  for (let y = 0, i = 0; y < 176; y += 25, i++) for (let x = (W / 2) % 46 - 46 + (i % 2) * 23; x < W + 46; x += 46) {
    rr(g, x + 1.5, Y(y + 25) + 1.5, 43, 22, 4); g.fillStyle = (x * 7 + i * 13 | 0) % 5 === 0 ? '#ffd9c2' : '#fff4e6'; g.fill();
    g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(x + 6, Y(y + 25) + 5, 14, 2.5);
  }
  rr(g, -6, Y(182), W + 12, 9, 3); paint(g, '#e9ab7c', '#bd7d54', 2);
  const n = Math.ceil((W / 390 - 1) / 2);
  for (let i = -n; i <= n; i++) { g.save(); g.translate(W / 2 + i * 390, 0); kitchenBay(g, Y, i % 2 !== 0); g.restore(); }
  // counter and cupboards
  g.fillStyle = '#c97f5e'; g.fillRect(0, Y(-14), W, 190);
  g.fillStyle = 'rgba(74,37,69,.2)'; g.fillRect(0, Y(-14) + 18, W, 9);
  for (let x = (W / 2) % 130 - 130; x < W; x += 130) {
    rr(g, x + 7, Y(-48), 116, 102, 9); paint(g, '#d99270', '#a35f44', 2.6); rr(g, x + 18, Y(-59), 94, 80, 6); paint(g, '#e2a07e', 'rgba(163,95,68,.6)', 2);
    ell(g, x + 104, Y(-98), 5, 5); paint(g, PAL.gold, '#a86f2a', 2);
  }
  rr(g, -8, Y(-13), W + 16, 20, 5); const cg = g.createLinearGradient(0, Y(-13), 0, Y(-33)); cg.addColorStop(0, '#fff3e2'); cg.addColorStop(1, '#e6c3aa'); paint(g, cg, '#a9745a', 2.6);
  g.fillStyle = '#8f5a4a'; g.fillRect(0, Y(-156), W, 50); g.fillStyle = '#b57d62'; g.fillRect(0, Y(-170), W, 40);
  // balcony slab, railing, laundry
  g.strokeStyle = '#fffaf0'; g.lineWidth = 5; g.beginPath(); for (let x = (W / 2) % 24 - 12; x < W; x += 24) { g.moveTo(x, Y(530)); g.lineTo(x, Y(586)); } g.strokeStyle = '#a6869f'; g.lineWidth = 6.5; g.stroke(); g.strokeStyle = '#fffaf0'; g.lineWidth = 3; g.stroke();
  rr(g, -8, Y(592), W + 16, 10, 5); paint(g, '#fffaf0', '#a6869f', 2.6);
  g.fillStyle = '#fbe6cb'; g.fillRect(0, Y(532), W, 25); g.fillStyle = '#e4bd9b'; g.fillRect(0, Y(512), W, 7);
  g.strokeStyle = '#a9745a'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(0, Y(532)); g.lineTo(W, Y(532)); g.moveTo(0, Y(505)); g.lineTo(W, Y(505)); g.stroke();
  for (let i = -n; i <= n; i++) {
    const c = W / 2 + i * 390;
    plant(g, c - 150, Y(532), 0.95, '#f2b134'); plant(g, c + 168, Y(532), 0.85);
    // laundry on a line above the rail
    g.beginPath(); g.moveTo(c - 195, Y(648)); g.quadraticCurveTo(c, Y(622), c + 195, Y(648)); paint(g, null, '#a6869f', 2.4);
    const at = (x) => Y(648) + 13 * (1 - (x / 195) ** 2);
    for (const [x, kind, col] of [[-128, 'shirt', '#ff9d84'], [-72, 'sock', '#8fd3b6'], [-52, 'sock', '#8fd3b6'], [66, 'towel', '#ffd98a'], [128, 'shirt', '#c9a7d6']]) {
      const y = at(x), X = c + x; g.beginPath();
      if (kind === 'shirt') { g.moveTo(X - 13, y); g.lineTo(X - 25, y + 12); g.lineTo(X - 18, y + 20); g.lineTo(X - 13, y + 15); g.lineTo(X - 13, y + 40); g.lineTo(X + 13, y + 40); g.lineTo(X + 13, y + 15); g.lineTo(X + 18, y + 20); g.lineTo(X + 25, y + 12); g.lineTo(X + 13, y); g.quadraticCurveTo(X, y + 9, X - 13, y); }
      else if (kind === 'sock') { g.moveTo(X - 5, y); g.lineTo(X + 5, y); g.lineTo(X + 5, y + 18); g.quadraticCurveTo(X + 14, y + 20, X + 12, y + 27); g.lineTo(X - 2, y + 27); g.quadraticCurveTo(X - 6, y + 24, X - 5, y); }
      else g.roundRect(X - 19, y, 38, 40, 3);
      g.closePath(); paint(g, col, 'rgba(74,37,69,.6)', 2.2);
      if (kind === 'towel') { g.fillStyle = '#ff9d84'; g.fillRect(X - 18, y + 28, 36, 5); }
    }
    if (i) continue;                             // one cat is plenty
    const kx = c - 92, ky = Y(592);
    g.beginPath(); g.moveTo(kx + 17, ky - 8); g.quadraticCurveTo(kx + 32, ky + 6, kx + 24, ky + 24); paint(g, null, '#4a2545', 7); g.beginPath(); g.moveTo(kx + 17, ky - 8); g.quadraticCurveTo(kx + 32, ky + 6, kx + 24, ky + 24); paint(g, null, '#8d7f95', 3.4);
    ell(g, kx + 4, ky - 11, 18, 13); paint(g, '#8d7f95', '#4a2545', 2.2);
    g.beginPath(); g.moveTo(kx - 23, ky - 21); g.lineTo(kx - 22, ky - 38); g.lineTo(kx - 13, ky - 31); g.lineTo(kx - 5, ky - 31); g.lineTo(kx + 3, ky - 38); g.lineTo(kx + 4, ky - 21); g.quadraticCurveTo(kx - 9, ky - 7, kx - 23, ky - 21); paint(g, '#8d7f95', '#4a2545', 2.2);
    g.beginPath(); g.moveTo(kx - 18, ky - 22); g.quadraticCurveTo(kx - 15, ky - 25, kx - 13, ky - 22); g.moveTo(kx - 6, ky - 22); g.quadraticCurveTo(kx - 3, ky - 25, kx - 1, ky - 22); paint(g, null, '#4a2545', 1.8); ell(g, kx - 9.5, ky - 19, 1.8, 1.4); paint(g, '#ff9d84');
  }
  // section edges, seen only when the camera pulls back
  g.fillStyle = '#e4bd9b'; g.fillRect(0, Y(532), 5, 760); g.fillRect(W - 5, Y(532), 5, 760);
}

/* ---------- city: 780 wide, repeats sideways ---------- */
function drawCity(g, W) {
  const Y = (a) => CITY_TOP - a, B = Y(-200);
  const wins = (x, y, w, h, c, sx = 13, sy = 17) => { g.fillStyle = c; for (let yy = y + 10; yy < y + h - 9; yy += sy) for (let xx = x + 7; xx < x + w - 8; xx += sx) g.fillRect(xx, yy, 6.5, 8.5); };
  // far towers, Azrieli trio included
  const far = '#a5cbdc', farLine = 'rgba(94,140,166,.55)';
  for (const [x, w, a] of [[20, 44, 748], [250, 38, 770], [300, 52, 725], [640, 46, 760], [700, 40, 735]]) { g.fillStyle = far; g.fillRect(x, Y(a), w, B - Y(a)); wins(x, Y(a), w, 190, farLine, 11, 13); }
  g.fillStyle = '#98c1d6'; rr(g, 430, Y(862), 48, 900, [22, 22, 0, 0]); g.fill(); wins(430, Y(850), 48, 280, farLine, 9, 11);
  g.fillStyle = '#a5cbdc'; g.beginPath(); g.moveTo(490, Y(826)); g.lineTo(540, Y(838)); g.lineTo(540, B); g.lineTo(490, B); g.fill(); wins(490, Y(822), 48, 260, farLine, 9, 11);
  g.fillStyle = '#9ec6d8'; g.fillRect(552, Y(796), 46, 1000); wins(552, Y(796), 46, 230, farLine, 9, 11);
  // near white-city blocks
  const near = [[-10, 128, 668, '#fbead2'], [112, 96, 700, '#f7d9bd'], [204, 140, 650, '#fff3e2'], [340, 104, 690, '#f9dcc6'], [440, 132, 662, '#fdeed9'], [568, 110, 706, '#f6d4b6'], [674, 120, 676, '#fff0dc']];
  for (const [x, w, a, c] of near) {
    const y = Y(a); g.fillStyle = c; g.fillRect(x, y, w, B - y); g.fillStyle = 'rgba(123,75,117,.09)'; g.fillRect(x + w - 16, y, 16, B - y);
    g.strokeStyle = '#c39d85'; g.lineWidth = 2.4; g.strokeRect(x, y, w, B - y + 9); rr(g, x - 4, y - 6, w + 8, 9, 3); paint(g, '#fffaf0', '#c39d85', 2.2);
    for (let yy = y + 22, f = 0; yy < B - 40; yy += 46, f++) for (let xx = x + 14, k = 0; xx < x + w - 24; xx += 34, k++) {
      rr(g, xx, yy, 18, 22, 3); paint(g, (f * 3 + k + x) % 4 === 0 ? '#ffd98a' : '#a9cfdc', '#a98a94', 1.8);
      if ((f + k) % 3 === 0) { rr(g, xx - 5, yy + 19, 28, 9, 4); paint(g, '#fffaf0', '#c39d85', 1.8); }
    }
    // solar boiler
    const bx = x + w * 0.3; rr(g, bx, y - 27, 30, 13, 6); paint(g, '#fffaf0', '#8d7f95', 2); g.beginPath(); g.moveTo(bx + 4, y - 6); g.lineTo(bx + 34, y - 6); g.lineTo(bx + 28, y - 17); g.lineTo(bx + 1, y - 17); g.closePath(); paint(g, '#6f8fb8', '#51618a', 2);
    const ax = x + w * 0.78; g.beginPath(); g.moveTo(ax, y - 5); g.lineTo(ax, y - 42); g.moveTo(ax - 11, y - 37); g.lineTo(ax + 11, y - 37); g.moveTo(ax - 7, y - 29); g.lineTo(ax + 7, y - 29); paint(g, null, '#8d7f95', 2);
  }
}

/* ---------- things in the sky ---------- */
function cloud(g, w, h, blobs, top, bottom, line) {
  const p = () => { g.beginPath(); for (const [x, y, r] of blobs) { g.moveTo(x * w + r * h, y * h); g.arc(x * w, y * h, r * h, 0, 7); } g.roundRect(w * 0.08, h * 0.6, w * 0.84, h * 0.28, h * 0.14); };
  p(); g.strokeStyle = line; g.lineWidth = 6; g.lineJoin = 'round'; g.stroke();
  const l = g.createLinearGradient(0, h * 0.1, 0, h * 0.9); l.addColorStop(0, top); l.addColorStop(0.55, top); l.addColorStop(1, bottom); g.fillStyle = l; p(); g.fill('nonzero');
}
const BLOBS = [[[0.2, 0.62, 0.22], [0.38, 0.44, 0.32], [0.6, 0.42, 0.36], [0.8, 0.62, 0.22]], [[0.24, 0.56, 0.28], [0.5, 0.38, 0.3], [0.74, 0.58, 0.26]]];
function ringPlanet(g, w, h) {
  const x = w / 2, y = h / 2, R = h * 0.34;
  const ring = (a, b) => { for (const [k, c, lw] of [[1.72, '#7d3f7c', 17], [1.72, '#e9bfe6', 12], [1.72, '#fff7fd', 4]]) { g.beginPath(); g.ellipse(x, y, R * k, R * 0.46, -0.3, a, b); g.strokeStyle = c; g.lineWidth = lw; g.stroke(); } };
  ring(Math.PI, Math.PI * 2); ell(g, x, y, R, R); paint(g, '#c987c6', '#6a3069', 4);
  g.save(); ell(g, x, y, R, R); g.clip(); g.lineWidth = 7; g.strokeStyle = 'rgba(255,247,253,.55)'; for (const k of [0.3, 0.6, 0.9]) { ell(g, x, y + R * 0.9, R * k * 1.4, R * k * 1.7); g.stroke(); } g.fillStyle = 'rgba(40,10,60,.22)'; ell(g, x + R * 0.5, y + R * 0.4, R, R); g.fill(); g.restore();
  ring(0, Math.PI);
}
const DEFS = {
  park: [390, 420, (g, w, h) => drawPark(g, w, h)],
  cloudA: [170, 92, (g, w, h) => cloud(g, w, h, BLOBS[0], '#ffffff', '#d3e9f3', '#8fbdd4')],
  cloudB: [130, 80, (g, w, h) => cloud(g, w, h, BLOBS[1], '#ffffff', '#d3e9f3', '#8fbdd4')],
  duskA: [200, 80, (g, w, h) => cloud(g, w, h, BLOBS[0], '#ffd9a8', '#f58b7a', '#c4577a')],
  duskB: [150, 70, (g, w, h) => cloud(g, w, h, BLOBS[1], '#ffb79a', '#c4608c', '#8f3f78')],
  sun: [320, 320, (g, w, h) => {
    const l = g.createRadialGradient(160, 160, 60, 160, 160, 160); l.addColorStop(0, 'rgba(255,244,190,.85)'); l.addColorStop(1, 'rgba(255,220,140,0)'); g.fillStyle = l; g.fillRect(0, 0, w, h);
    ell(g, 160, 160, 76, 76); const m = g.createLinearGradient(0, 84, 0, 236); m.addColorStop(0, '#fff3b8'); m.addColorStop(1, '#ffa04f'); paint(g, m, '#f58a44', 4);
  }],
  balloon: [120, 170, (g) => {
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(60 + s * 40, 84); g.lineTo(60 + s * 14, 132); paint(g, null, '#8d5a3a', 2.4); }
    g.save(); g.translate(16, 78); g.scale(0.44, 0.44); ART.lettuce(g, 200, HEIGHT.lettuce, 4); g.translate(4, 22); ART.patty(g, 192, HEIGHT.patty, 5); g.restore();
    g.save(); g.translate(60, 82); drawTopBun(g, 100, 72); g.restore();
    rr(g, 44, 130, 32, 26, [3, 3, 9, 9]); paint(g, '#d99b69', '#8d5a3a', 2.6); g.beginPath(); g.moveTo(45, 140); g.lineTo(75, 140); g.moveTo(47, 148); g.lineTo(73, 148); paint(g, null, 'rgba(141,90,58,.6)', 2);
  }],
  plane: [330, 62, (g) => {
    g.save(); g.translate(46, 34);
    g.beginPath(); g.moveTo(30, 0); g.lineTo(76, 0); paint(g, null, '#7b4b75', 2);
    g.beginPath(); g.moveTo(-34, 2); g.quadraticCurveTo(-30, -13, -8, -13); g.lineTo(10, -12); g.lineTo(26, -22); g.lineTo(33, -20); g.lineTo(31, 3); g.quadraticCurveTo(0, 15, -24, 11); g.quadraticCurveTo(-34, 9, -34, 2); g.closePath(); paint(g, '#ff7a5c', '#9c3b33', 2.6);
    rr(g, -14, -10, 15, 9, 4); paint(g, '#cfeef8', '#9c3b33', 2); rr(g, -14, 1, 24, 7, 3.5); paint(g, '#ffd98a', '#9c3b33', 2.2); ell(g, -36, 2, 3, 14); paint(g, 'rgba(74,37,69,.4)'); g.restore();
    g.beginPath(); g.moveTo(122, 14); g.quadraticCurveTo(180, 8, 220, 14); g.quadraticCurveTo(270, 20, 322, 14); g.lineTo(316, 32); g.lineTo(322, 50); g.quadraticCurveTo(270, 56, 220, 50); g.quadraticCurveTo(180, 44, 122, 50); g.closePath(); paint(g, '#fff6e6', '#7b4b75', 2.6);
    g.fillStyle = PAL.plum; g.font = "700 20px Rubik, sans-serif"; g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('סתיו, עוד קומה אחת', 219, 33);
  }],
  moon: [330, 330, (g, w, h) => {
    const l = g.createRadialGradient(165, 165, 90, 165, 165, 165); l.addColorStop(0, 'rgba(255,240,190,.6)'); l.addColorStop(1, 'rgba(255,240,190,0)'); g.fillStyle = l; g.fillRect(0, 0, w, h);
    ell(g, 165, 165, 108, 108); const m = g.createLinearGradient(80, 60, 240, 280); m.addColorStop(0, '#fff8dc'); m.addColorStop(1, '#f0cf83'); paint(g, m, '#b98a3a', 4);
    g.save(); ell(g, 165, 165, 106, 106); g.clip();
    for (const [x, y, r] of [[96, 108, 17], [226, 104, 12], [166, 78, 9], [82, 172, 10], [246, 178, 15], [120, 242, 15], [206, 246, 10]]) { ell(g, x, y, r, r * 0.85); paint(g, 'rgba(200,150,70,.42)'); g.beginPath(); g.ellipse(x, y, r, r * 0.85, 0, 3.4, 6.1); paint(g, null, 'rgba(160,110,40,.5)', 2.2); }
    g.restore(); drawFeatures(g, 165, 162, 88, { mood: 'smile', look: [0, 0.4] });
    for (const s of [-1, 1]) drawStar(g, 165 + s * 116, 226, 13, s * 0.2);
  }],
  stavlaxy: [440, 360, (g, w, h) => {
    const cx = 220, cy = 180, l = g.createRadialGradient(cx, cy, 20, cx, cy, 180); l.addColorStop(0, 'rgba(255,190,220,.65)'); l.addColorStop(0.5, 'rgba(190,110,220,.3)'); l.addColorStop(1, 'rgba(120,60,200,0)'); g.fillStyle = l; g.fillRect(0, 0, w, h);
    g.save(); g.translate(cx, cy); g.rotate(-0.22); g.scale(1, 0.74); g.lineCap = 'round';
    for (const [c, lw, al] of [['#8d4fc4', 30, 0.5], ['#ef8fc0', 17, 0.75], ['#ffe3a8', 6, 0.95]]) for (let a = 0; a < 3; a++) {
      g.strokeStyle = c; g.globalAlpha = al; g.lineWidth = lw; g.beginPath(); for (let t = 0; t < 1; t += 0.03) { const th = a * 2.094 + t * 3.5, r = 62 + t * 118; g.lineTo(Math.cos(th) * r, Math.sin(th) * r); } g.stroke();
    }
    const r = rng(7); g.globalAlpha = 1;
    for (let i = 0; i < 90; i++) { const t = r(), th = (i % 3) * 2.094 + t * 3.5 + (r() - 0.5) * 0.4, q = 62 + t * 122; g.fillStyle = ['#fff', '#ffe3a8', '#ffc4e0'][i % 3]; ell(g, Math.cos(th) * q, Math.sin(th) * q, 1 + r() * 2.2, 1 + r() * 2.2); g.fill(); }
    g.restore();
    const c = g.createRadialGradient(cx, cy, 5, cx, cy, 74); c.addColorStop(0, '#fff8e0'); c.addColorStop(0.7, '#ffe0ae'); c.addColorStop(1, 'rgba(255,190,190,.9)'); ell(g, cx, cy, 70, 66); paint(g, c, 'rgba(239,143,192,.8)', 4);
    drawFeatures(g, cx, cy - 6, 60, { mood: 'happy' });
  }],
  glow: [520, 420, (g, w, h) => { const l = g.createRadialGradient(260, 210, 10, 260, 210, 210); l.addColorStop(0, 'rgba(206,100,190,.42)'); l.addColorStop(0.6, 'rgba(120,70,200,.18)'); l.addColorStop(1, 'rgba(90,40,160,0)'); g.fillStyle = l; g.fillRect(0, 0, w, h); }],
  onionPlanet: [190, 130, ringPlanet],
  tomatoPlanet: [120, 120, (g) => { ell(g, 60, 60, 46, 46); paint(g, '#f0523f', '#7d1f2a', 4); ell(g, 60, 60, 34, 34); paint(g, '#ff9f85'); for (let i = 0; i < 6; i++) { const a = i * 1.047; ell(g, 60 + Math.cos(a) * 21, 60 + Math.sin(a) * 21, 8, 5, a); paint(g, '#e23c34'); ell(g, 60 + Math.cos(a) * 21, 60 + Math.sin(a) * 21, 3, 2, a); paint(g, '#ffe08a'); } }],
  picklePlanet: [130, 110, (g) => { g.save(); g.translate(65, 55); g.rotate(-0.4); ell(g, 0, 8, 46, 32); paint(g, '#5f8226', '#2f4412', 4); ell(g, 0, 0, 46, 30); paint(g, '#d5e47c', '#46601c', 3.4); for (let i = 0; i < 7; i++) { const a = i * 0.9; ell(g, Math.cos(a) * 24, Math.sin(a) * 15, 5, 3, a); paint(g, '#9cb544'); } g.restore(); }],
  satellite: [190, 100, (g) => {
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(95, 54); g.lineTo(95 + s * 44, 54); paint(g, null, '#cdb9c6', 5); rr(g, s > 0 ? 134 : 8, 36, 48, 36, 5); paint(g, '#6f8fd8', '#2d2a66', 3); g.beginPath(); for (const q of [16, 32]) { g.moveTo((s > 0 ? 134 : 8) + q, 37); g.lineTo((s > 0 ? 134 : 8) + q, 71); } paint(g, null, '#cfe0ff', 2); }
    g.save(); g.translate(65, 54); g.scale(0.3, 0.42); ART.lettuce(g, 200, 26, 3); g.translate(0, 24); ART.bun(g, 200, 42, 2); g.restore(); g.save(); g.translate(95, 57); drawTopBun(g, 62, 36); g.restore();
    g.beginPath(); g.moveTo(95, 22); g.lineTo(104, 7); paint(g, null, '#cdb9c6', 3); ell(g, 104, 6, 4, 4); paint(g, PAL.coral);
  }],
  yonatan: [150, 170, (g) => {
    rr(g, 45, 112, 60, 50, 20); paint(g, '#fffaf0', '#8d7f95', 4); rr(g, 62, 126, 26, 16, 4); paint(g, '#ff7a5c', '#8d7f95', 2.4); g.beginPath(); g.moveTo(47, 126); g.quadraticCurveTo(22, 118, 20, 96); paint(g, null, '#8d7f95', 19); g.beginPath(); g.moveTo(47, 126); g.quadraticCurveTo(22, 118, 20, 96); paint(g, null, '#fffaf0', 12);
    ell(g, 75, 66, 58, 57); paint(g, 'rgba(190,225,245,.3)', '#fffaf0', 7); drawYonatan(g, 75, 72, 33, { mood: 'happy' }); g.beginPath(); g.arc(75, 66, 47, 3.5, 4.3); paint(g, null, 'rgba(255,255,255,.85)', 6);
  }],
};

// strip of park below the street, seen when the camera pulls back
function drawPark(g, w, h) {
  const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#9cc274'); l.addColorStop(1, '#6f9f58'); g.fillStyle = l; g.fillRect(0, 26, w, h);
  for (const [dy, c, line] of [[0, '#6da457', '#467a3d'], [13, '#86bd66', '#4f8a45']]) {
    g.beginPath(); g.moveTo(-10, 60 + dy); for (let x = -13 + dy; x < w + 26; x += 26) g.arc(x + 13, 24 + dy, 13, Math.PI, 0); g.lineTo(w + 30, 60 + dy); g.closePath(); paint(g, c, line, 2.4);
  }
  g.fillStyle = '#91c56f'; g.fillRect(0, 52, w, h);
  const r = rng(21);
  for (let i = 0; i < 46; i++) {
    const x = 8 + r() * (w - 16), y = 62 + r() * (h - 72);
    if (i % 3) { g.beginPath(); g.moveTo(x - 5, y - 5); g.lineTo(x - 1, y); g.lineTo(x, y - 8); g.lineTo(x + 1, y); g.lineTo(x + 6, y - 5); paint(g, null, '#5f9a4e', 2); } else {
      g.fillStyle = ['#fff6e6', '#ffb3b0', '#ffd766'][(i / 3 | 0) % 3]; for (let k = 0; k < 5; k++) { ell(g, x + Math.cos(k * 1.257) * 4, y + Math.sin(k * 1.257) * 4, 2.8, 2.8); g.fill(); } ell(g, x, y, 2.3, 2.3); paint(g, '#c98512');
    }
  }
}
const OBJECTS = [];
const put = (key, alt, fx, p = 1, k = 1, sway = 0) => OBJECTS.push({ key, alt, fx, p, k, sway });
put('glow', 2020, -0.3, 0.9, 1.3); put('glow', 2240, 0.3, 0.9, 1.3);
put('sun', 1140, 0.22, 0.85);
{ const r = rng(12);
  for (let i = 0; i < 10; i++) put(i % 3 ? 'cloudA' : 'cloudB', 735 + i * 32, (i % 2 ? 1 : -1) * (0.14 + r() * 0.42), 0.85 + r() * 0.35, 0.65 + r() * 0.6, 8 + r() * 8);
  for (let i = 0; i < 8; i++) put(i % 2 ? 'duskA' : 'duskB', 1060 + i * 38, (i % 2 ? 1 : -1) * (0.1 + r() * 0.44), 0.88 + r() * 0.3, 0.75 + r() * 0.6, 7 + r() * 6); }
put('balloon', 880, -0.32, 1, 0.9, 10);
put('moon', 1740, -0.02, 0.9);
put('satellite', 1930, 0.3, 1.05, 0.85, 8);
put('stavlaxy', 2160, -0.02, 0.9);
put('onionPlanet', 2370, -0.27, 1, 1, 5);
put('yonatan', 2500, 0.27, 1.05, 0.85, 12);
const LOOP = ['picklePlanet', 'tomatoPlanet', 'glow', 'onionPlanet', 'satellite', 'moon', 'glow', 'tomatoPlanet', 'yonatan', 'stavlaxy'];
const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

export class Backdrop {
  constructor() { this.cache = new Map(); }
  // viewW = visible width in units at zoom 1, s = px per unit at zoom 1
  build(viewW, s, dpr) { this.viewW = Math.ceil(viewW) + 14; this.res = s * Math.min(dpr, viewW > 700 ? 1.25 : 2); this.cache.clear(); this.todo = null; }
  get(key) {
    let e = this.cache.get(key);
    if (!e) {
      const [w, h, draw] = key === 'house' ? [this.viewW, HOUSE_TOP - HOUSE_BOTTOM, drawHouse] : key === 'city' ? [780, CITY_TOP - HOUSE_BOTTOM, drawCity] : DEFS[key];
      e = { c: sprite(w, h, this.res, draw), w, h }; this.cache.set(key, e);
    }
    return e;
  }
  // build one sprite per call so nothing hitches mid-game
  warm() { this.todo ||= ['city', ...Object.keys(DEFS)]; const k = this.todo.shift(); if (k) this.get(k); }

  // v: {w, h, cx, Y0 (screen y of altitude 0), S (px per unit now), s (px per unit at zoom 1)}
  draw(g, v, t) {
    const { w, h, cx, Y0, S, s } = v, z = S / s, zs = s * z ** 0.62, mid = (Y0 - h / 2) / S;
    const lo = (Y0 - h) / S, hi = Y0 / S;
    const l = g.createLinearGradient(0, 0, 0, h);
    for (let i = 0; i <= 14; i++) l.addColorStop(i / 14, skyAt(lerp(hi, lo, i / 14)));
    g.fillStyle = l; g.fillRect(0, 0, w, h);
    const sy = (alt, p = 1) => h / 2 - (alt - mid) * S * p;

    if (hi > 1300) this.stars(g, v, t, lo, hi);
    const show = (o) => {
      const e = this.get(o.key), k = zs * o.k, y = sy(o.alt, o.p), hh = (e.h * k) / 2;
      if (y + hh < 0 || y - hh > h) return;
      const aside = o.key === 'moon' ? -0.3 : o.key === 'stavlaxy' ? 0.27 : 0;            // step out from behind the tower when zoomed out
      const x = cx + (o.fx + aside * (1 - z)) * Math.min(w, 620 * s) + Math.sin(t * 0.35 + o.alt) * (o.sway || 0) * zs;
      g.drawImage(e.c, x - (e.w * k) / 2, y - hh, e.w * k, e.h * k);
    };
    for (const o of OBJECTS) show(o);
    if (hi > 2600) for (let i = Math.max(0, Math.floor((lo - 2900) / 210)); 2700 + i * 210 < hi + 300; i++) {
      const key = LOOP[i % LOOP.length], big = key === 'stavlaxy' || key === 'moon';
      show({ key, alt: 2700 + i * 210, fx: big ? 0 : (i % 2 ? 1 : -1) * (0.2 + hash(i) * 0.16), p: 1, k: big ? 0.85 : 0.8 + hash(i + 50) * 0.4, sway: big ? 0 : 9 });
    }
    // moving visitors
    const sx = (speed, span, off = 0) => ((t * speed + off) % span) / span;
    this.gull(g, lerp(-60, w + 60, sx(38, 560)), sy(800) + Math.sin(t * 1.3) * 9 * zs, zs, t);
    this.gull(g, lerp(w + 60, -60, sx(30, 620, 300)), sy(930) + Math.sin(t) * 9 * zs, zs * 0.75, t + 1.7, -1);
    const py = sy(985); if (py > -60 && py < h + 60) { const e = this.get('plane'); g.drawImage(e.c, lerp(w + 30, -e.w * zs - 30, sx(48, 900, 420)), py + Math.sin(t * 0.9) * 5 * zs, e.w * zs, e.h * zs); }
    for (let i = 0; i < 5; i++) this.bird(g, lerp(w + 80, -80, sx(26, 640, 180)) + (i - 2) * 24 * zs, sy(1245) + Math.abs(i - 2) * 11 * zs, 8 * zs, t * 7 + i);
    const cyc = t % 7; if (hi > 1420 && cyc < 0.8) {
      const a = lo > 1420 ? lerp(lo, hi, 0.72) : Math.max(1500, lerp(lo, hi, 0.8)), x = w * (0.95 - cyc * 0.9), y = sy(a) + cyc * 130;
      g.save(); g.globalAlpha = Math.sin((cyc / 0.8) * Math.PI); g.strokeStyle = '#fff3c4'; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 62, y - 26); g.stroke(); drawStar(g, x, y, 7, t * 4); g.restore();
    }
    // sea, city, house
    const sea = sy(720); if (sea < h) {
      const m = g.createLinearGradient(0, sea, 0, sea + 200 * S); m.addColorStop(0, '#5fb3cf'); m.addColorStop(1, '#a5dbe2'); g.fillStyle = m; g.fillRect(0, sea, w, Math.max(0, h - sea));
      const e = this.get('city'), cw = e.w * S; for (let x = cx - cw * (Math.ceil((cx / cw)) + 0.38); x < w; x += cw) g.drawImage(e.c, x, Y0 - CITY_TOP * S, cw + 1, e.h * S);
      const gy = Y0 - HOUSE_BOTTOM * S; if (gy < h) { g.fillStyle = '#8fae6a'; g.fillRect(0, gy, w, h - gy); g.fillStyle = '#d9c3a8'; g.fillRect(0, gy, w, 14 * S); g.fillStyle = '#77707f'; g.fillRect(0, gy + 14 * S, w, 60 * S);
        if (S > 0.12) { g.fillStyle = '#ffe9c4'; for (let x = cx % (52 * S) - 52 * S; x < w; x += 52 * S) g.fillRect(x, gy + 42 * S, 26 * S, 4 * S); }
        const py = gy + 74 * S - 12 * s; if (py < h) { const e = this.get('park'); for (let x = cx - e.w * s * Math.ceil(cx / (e.w * s)); x < w; x += e.w * s) g.drawImage(e.c, x, py, e.w * s + 0.5, e.h * s); }
      }
      if (Y0 - HOUSE_TOP * S < h) { const q = this.get('house'); g.drawImage(q.c, cx - (q.w * S) / 2, Y0 - HOUSE_TOP * S, q.w * S, q.h * S); }
    }
  }
  stars(g, { w, S, s, Y0 }, t, lo, hi) {
    const step = 9 * (s / S) ** 0.6;
    for (let b = 0; b < 3; b++) {
      g.fillStyle = b === 1 ? '#ffe6ad' : '#fff'; g.globalAlpha = 0.55 + 0.4 * Math.sin(t * (1.2 + b * 0.5) + b * 2); g.beginPath();
      for (let i = Math.floor(Math.max(1330, lo) / step); i * step < hi; i++) {
        if (i % 3 !== b) continue;
        const a = i * step, r = (0.7 + hash(i + 9) * 1.5) * clamp((a - 1330) / 300, 0, 1), x = hash(i) * w, y = Y0 - a * S;
        g.moveTo(x + r, y); g.arc(x, y, r, 0, 7);
        if (i % 13 === 0) { g.moveTo(x, y - r * 4); g.lineTo(x + r, y); g.lineTo(x, y + r * 4); g.lineTo(x - r, y); g.moveTo(x - r * 4, y); g.lineTo(x, y + r); g.lineTo(x + r * 4, y); g.lineTo(x, y - r); }
      }
      g.fill();
    }
    g.globalAlpha = 1;
  }
  gull(g, x, y, k, t, dir = 1) {
    if (y < -50 || y > 3000) return;
    const f = Math.sin(t * 5.5) * 13;
    g.save(); g.translate(x, y); g.scale(k * dir, k); g.lineJoin = g.lineCap = 'round';
    const wing = (c) => { g.beginPath(); g.moveTo(-7, -3); g.quadraticCurveTo(-13, -13 - f * 0.6, -28, -10 - f); g.quadraticCurveTo(-12, -4 - f * 0.4, 7, -1); g.closePath(); paint(g, c, '#5d6b86', 2.2); };
    g.save(); g.translate(7, -1); wing('#c3cede'); g.restore();
    g.beginPath(); g.moveTo(-24, 1); g.quadraticCurveTo(-6, -8, 12, -6); g.quadraticCurveTo(23, -11, 25, -2); g.quadraticCurveTo(20, 9, -2, 8); g.closePath(); paint(g, '#fff', '#5d6b86', 2.2);
    g.beginPath(); g.moveTo(25, -4); g.lineTo(34, 0); g.lineTo(24, 2); g.closePath(); paint(g, PAL.gold, '#a86f2a', 1.6); ell(g, 19, -4, 1.7, 1.9); paint(g, PAL.plum); wing('#e6edf5'); g.restore();
  }
  bird(g, x, y, k, t) { const f = Math.sin(t) * 0.4; g.strokeStyle = '#7a2f5e'; g.lineWidth = Math.max(1.4, k * 0.27); g.lineCap = 'round'; g.beginPath(); g.moveTo(x - k, y - k * f); g.quadraticCurveTo(x - k * 0.4, y - k * 0.6, x, y); g.quadraticCurveTo(x + k * 0.4, y - k * 0.6, x + k, y - k * f); g.stroke(); }
}
