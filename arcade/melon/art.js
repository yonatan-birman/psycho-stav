// The eleven characters and the kitchen. Bodies are drawn in a unit circle (radius 1 = physics radius).
import { PAL, drawFeatures, drawStar } from '../shared/kit.js';
const TAU = Math.PI * 2;

// fx: colours of the merge burst. face: [y, scale] inside the unit circle.
export const TIERS = [
  { name: 'Stavmato', r: 18, face: [0.1, 0.8], fx: ['#ff6b52', '#ffb199', '#6fbf5a'], quip: 'הוויכוח אם את פרי או ירק עדיין פתוח' },
  { name: 'Stavtato', r: 23, face: [0.1, 0.78], fx: ['#e0b070', '#f6dba6', '#a8743a'], quip: 'הספה כבר מכירה אותך בשם' },
  { name: 'Stavcorn', r: 29, face: [-0.14, 0.72], fx: ['#fff3c9', '#ffd45e', '#ef5a4c'], quip: 'נגמרת לפני שהסרט מתחיל' },
  { name: 'Stavfish', r: 34, face: [0.08, 0.76], fx: ['#4fc0bd', '#b9efe2', '#ffe9b8'], quip: 'לא מדברים איתך לפני הקפה' },
  { name: 'Stavgelato', r: 41, face: [-0.06, 0.74], fx: ['#ff9fb5', '#ffd9e0', '#8fd3b6'], quip: 'כדור אחד, אמרת. כדור אחד' },
  { name: 'Stavuccino', r: 49, face: [0.06, 0.6], fx: ['#b87845', '#f6dfbf', '#fff6e6'], quip: 'עכשיו אפשר לדבר איתך' },
  { name: 'Stavflake', r: 58, face: [0.1, 0.68], fx: ['#cdeeff', '#ffffff', '#8ccbf0'], quip: 'מישהו שוב נגע לך במזגן' },
  { name: 'Stavburger', r: 67, face: [-0.24, 0.62], fx: ['#e8a04a', '#7cc05a', '#ffc93c'], quip: 'ביקשת בלי בצל. שמענו' },
  { name: 'Stavberg', r: 77, face: [0.02, 0.62], fx: ['#7fc4ee', '#eafaff', '#2f7fb8'], quip: '90% ממה שאת חושבת נשאר מתחת למים' },
  { name: 'Stavmoon', r: 89, face: [0.08, 0.68], fx: ['#fff0b8', '#ffd76a', '#cfc3ee'], quip: 'צעד קטן לאנושות, יום רגיל בשבילך' },
  { name: 'Stavlaxy', r: 104, face: [0.08, 0.64], fx: ['#ff9be0', '#8f7bff', '#ffe08a'], quip: 'זהו, עכשיו הכול סובב סביבך' },
];

const circ = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };
const ell = (g, x, y, a, b, rot = 0) => { g.beginPath(); g.ellipse(x, y, a, b, rot, 0, TAU); };
const lin = (g, y0, y1, ...cs) => { const l = g.createLinearGradient(0, y0, 0, y1); cs.forEach((c, i) => l.addColorStop(i / (cs.length - 1), c)); return l; };
const rad = (g, ...cs) => { const l = g.createRadialGradient(-0.25, -0.35, 0.1, 0, 0, 1.05); cs.forEach((c, i) => l.addColorStop(i / (cs.length - 1), c)); return l; };
const pen = (g, c, w = 0.06) => { g.strokeStyle = c; g.lineWidth = w; };
const LW = 0.07;
function ball(g, fill, line, r = 1 - LW / 2) { circ(g, 0, 0, r); g.fillStyle = fill; g.fill(); pen(g, line, LW); g.stroke(); }
function inside(g, fn, r = 0.95) { g.save(); circ(g, 0, 0, r); g.clip(); fn(); g.restore(); }

// Stav's centre-parted hair, bent to hug the ball.
function hair(g, c = ['#f7d583', '#e5ac4c', '#a86f2a'], s = 1, y = 0) {
  g.save(); g.translate(0, y); g.scale(s, s); g.lineJoin = 'round'; g.lineCap = 'round';
  for (const d of [-1, 1]) {
    g.beginPath(); g.moveTo(0, -1.03);
    g.bezierCurveTo(d * 0.6, -1.04, d * 1.01, -0.58, d * 1.0, 0.02);
    g.bezierCurveTo(d * 1.0, 0.26, d * 0.94, 0.46, d * 0.8, 0.63);
    g.quadraticCurveTo(d * 0.78, 0.5, d * 0.8, 0.36);
    g.bezierCurveTo(d * 0.84, -0.12, d * 0.6, -0.5, 0, -0.74); g.closePath();
    g.fillStyle = lin(g, -1, 0.6, c[0], c[1]); g.fill(); pen(g, c[2], 0.055); g.stroke();
    pen(g, 'rgba(255,248,216,.75)', 0.055); g.beginPath();
    g.moveTo(d * 0.36, -0.86); g.quadraticCurveTo(d * 0.74, -0.68, d * 0.87, -0.26); g.stroke();
  }
  g.restore();
}

const BODY = [
  function tomato(g) {
    ball(g, rad(g, '#ff8a6b', '#f4503f', '#d8362f'), '#9e2320');
    hair(g);
    g.fillStyle = '#5fb04c'; pen(g, '#33702c', 0.05); g.lineJoin = 'round';
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + ((i + 0.5) * TAU) / 6, m = a + TAU / 12;
      const px = Math.cos(a) * 0.5, py = -0.86 + Math.sin(a) * 0.24;
      if (!i) g.moveTo(px, py); else g.lineTo(px, py);
      g.lineTo(Math.cos(m) * 0.16, -0.86 + Math.sin(m) * 0.09);
    }
    g.closePath(); g.fill(); g.stroke();
    pen(g, '#33702c', 0.17); g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -0.88); g.quadraticCurveTo(0.02, -1.06, 0.12, -1.14); g.stroke();
    pen(g, '#79c763', 0.08); g.stroke();
  },
  function potato(g) {
    g.beginPath();
    for (let i = 0; i <= 60; i++) {
      const a = (i / 60) * TAU, r = 0.955 + 0.028 * Math.sin(a * 3 + 0.6) + 0.02 * Math.sin(a * 5 + 2);
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.closePath(); g.fillStyle = rad(g, '#eccb8f', '#d6a25f', '#b97f42'); g.fill(); pen(g, '#7d4f24', LW); g.stroke();
    hair(g);
    g.fillStyle = '#9a6632';
    for (const [x, y, r] of [[-0.3, 0.78, 0.05], [0.2, 0.84, 0.04], [0.52, 0.66, 0.05], [-0.62, 0.62, 0.035], [0.0, 0.7, 0.03]]) { ell(g, x, y, r * 1.5, r, 0.3); g.fill(); }
    g.lineJoin = 'round';                                // a hopeful sprout
    pen(g, '#33702c', 0.1); g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -0.95); g.lineTo(0, -1.08); g.stroke();
    for (const d of [-1, 1]) { ell(g, d * 0.16, -1.1, 0.17, 0.085, d * -0.5); g.fillStyle = '#86cc62'; g.fill(); pen(g, '#33702c', 0.045); g.stroke(); }
  },
  function popcorn(g) {
    const puffs = [[-0.66, 0.02, 0.33], [0.66, 0.02, 0.33], [-0.62, -0.42, 0.33], [0.62, -0.42, 0.33], [-0.3, -0.7, 0.33], [0.3, -0.7, 0.33], [0, -0.62, 0.36]];
    pen(g, '#b9812c', 0.14); for (const [x, y, r] of puffs) { circ(g, x, y, r); g.stroke(); }
    for (const [x, y, r] of puffs) { circ(g, x, y, r); const l = g.createRadialGradient(x - r * 0.3, y - r * 0.4, 0, x, y, r); l.addColorStop(0, '#fffdf2'); l.addColorStop(0.65, '#fff0bf'); l.addColorStop(1, '#ffd76e'); g.fillStyle = l; g.fill(); }
    ell(g, 0, -0.12, 0.72, 0.62); g.fillStyle = '#fff6da'; g.fill();
    pen(g, 'rgba(214,150,48,.75)', 0.045); g.lineCap = 'round';
    for (const [x, y, a] of [[-0.66, -0.5, 3.6], [0.66, -0.5, 5], [-0.2, -0.84, 3.8], [0.26, -0.84, 4.6]]) { g.beginPath(); g.arc(x, y, 0.13, a, a + 2); g.stroke(); }
    inside(g, () => {                                     // striped cinema box
      const top = (x) => 0.37 + 0.05 * Math.cos(x * Math.PI / 0.19);
      const box = () => { g.beginPath(); g.moveTo(-1, 1.2); for (let x = -1; x <= 1.001; x += 0.04) g.lineTo(x, top(x)); g.lineTo(1, 1.2); g.closePath(); };
      box();
      g.fillStyle = '#fffaf0'; g.fill(); g.save(); g.clip(); g.fillStyle = '#ef5a4c';
      for (let i = -3; i <= 2; i++) { const x = i * 0.38 + 0.095; g.beginPath(); g.moveTo(x, 0.2); g.lineTo(x + 0.19, 0.2); g.lineTo((x + 0.19) * 0.8, 1); g.lineTo(x * 0.8, 1); g.fill(); }
      g.restore(); box(); pen(g, '#9e2320', 0.06); g.stroke();
    }, 0.965);
    pen(g, '#9e2320', LW); g.beginPath(); g.arc(0, 0, 0.965, 0.37, Math.PI - 0.37); g.stroke();
  },
  function fish(g) {
    g.lineJoin = 'round'; pen(g, '#1d6a70', 0.05); g.fillStyle = '#ffd98a';
    for (let i = 0; i < 18; i++) {                        // spikes
      const a = ((i + 0.5) / 18) * TAU; g.save(); g.rotate(a); g.beginPath(); g.moveTo(0.9, -0.1); g.lineTo(1.12, 0); g.lineTo(0.9, 0.1); g.closePath(); g.fill(); g.stroke(); g.restore();
    }
    ball(g, lin(g, -1, 1, '#3fb3b5', '#6fd2cb', '#fff1cf', '#ffe3ab'), '#1d6a70', 0.93);
    g.fillStyle = 'rgba(20,110,118,.35)';
    for (const [x, y, r] of [[-0.6, 0.55, 0.05], [0.6, 0.55, 0.05], [-0.42, 0.72, 0.04], [0.42, 0.72, 0.04], [0, 0.82, 0.04]]) { circ(g, x, y, r); g.fill(); }
    hair(g, undefined, 0.94);
    for (const d of [-1, 1]) {                            // fins
      g.save(); g.translate(d * 0.84, 0.5); g.rotate(d * 0.45); g.beginPath(); g.moveTo(0, -0.13);
      g.quadraticCurveTo(d * 0.34, -0.26, d * 0.3, 0); g.quadraticCurveTo(d * 0.36, 0.16, d * 0.02, 0.15); g.closePath();
      g.fillStyle = '#ff9f6b'; g.fill(); pen(g, '#a8502c', 0.05); g.stroke(); g.restore();
    }
  },
  function gelato(g) {
    ball(g, '#e9ad60', '#96602a');
    inside(g, () => {
      pen(g, '#c07f38', 0.045); g.beginPath();
      for (let i = -8; i < 9; i++) { g.moveTo(i * 0.24 - 0.8, 0.2); g.lineTo(i * 0.24 + 0.2, 1.1); g.moveTo(i * 0.24 + 0.8, 0.2); g.lineTo(i * 0.24 - 0.2, 1.1); } g.stroke();
      const drip = () => { g.beginPath(); g.moveTo(-1.1, -1.1); g.lineTo(-1.1, 0.42);
        g.bezierCurveTo(-0.95, 0.62, -0.78, 0.6, -0.68, 0.48); g.bezierCurveTo(-0.62, 0.86, -0.4, 0.86, -0.36, 0.56);
        g.bezierCurveTo(-0.24, 0.7, -0.06, 0.7, 0.02, 0.56); g.bezierCurveTo(0.08, 0.96, 0.34, 0.94, 0.38, 0.56);
        g.bezierCurveTo(0.5, 0.72, 0.68, 0.68, 0.72, 0.48); g.bezierCurveTo(0.86, 0.62, 1, 0.56, 1.1, 0.4); g.lineTo(1.1, -1.1); g.closePath(); };
      g.save(); g.translate(0, 0.07); drip(); g.fillStyle = 'rgba(120,62,20,.35)'; g.fill(); g.restore();
      drip(); g.fillStyle = rad(g, '#ffd3dc', '#ff9db4', '#ee7796'); g.fill(); pen(g, '#b8446a', 0.05); g.stroke();
    });
    pen(g, '#b8446a', LW); g.beginPath(); g.arc(0, 0, 0.965, Math.PI - 0.42, 0.42); g.stroke();
    hair(g, ['#f0b765', '#c97f34', '#8a4d1c'], 0.99);     // caramel, obviously
    const cs = ['#8fd3b6', '#fff6e6', '#f2b134', '#7b4b75'];
    [[-0.5, -0.78, 0.5], [-0.2, -0.9, -0.6], [0.24, -0.86, 0.8], [0.55, -0.72, -0.4], [-0.88, -0.34, 1.2], [0.92, -0.2, 1.7], [-0.72, -0.54, -0.2], [0.8, -0.46, 0.3]]
      .forEach(([x, y, a], i) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.roundRect(-0.075, -0.026, 0.15, 0.052, 0.026); g.fillStyle = cs[i % 4]; g.fill(); g.restore(); });
    circ(g, 0.06, -1.0, 0.16); g.fillStyle = '#e8394a'; g.fill(); pen(g, '#8f1c2c', 0.05); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.8)'; circ(g, 0.01, -1.05, 0.04); g.fill();
  },
  function cappuccino(g) {
    ball(g, rad(g, '#ffa68a', '#f07a5e', '#d95b45'), '#8f3427');                    // saucer
    pen(g, 'rgba(255,236,203,.8)', 0.04); circ(g, 0, 0, 0.87); g.stroke();
    g.save(); g.rotate(-0.6); g.beginPath(); g.roundRect(0.7, -0.15, 0.34, 0.3, 0.1); g.fillStyle = '#fffaf0'; g.fill(); pen(g, '#a08873', 0.05); g.stroke(); g.restore();
    circ(g, 0.02, 0.05, 0.82); g.fillStyle = 'rgba(90,30,20,.28)'; g.fill();
    circ(g, 0, 0, 0.79); g.fillStyle = lin(g, -0.8, 0.8, '#ffffff', '#f1e3d0'); g.fill(); pen(g, '#a08873', 0.05); g.stroke();
    circ(g, 0, 0, 0.69); g.fillStyle = lin(g, -0.7, 0.7, '#8f5227', '#b87340'); g.fill(); pen(g, '#6f3d1a', 0.035); g.stroke();
    g.save(); circ(g, 0, 0, 0.67); g.clip();
    ell(g, 0, 0.08, 0.56, 0.56); g.fillStyle = '#fbe8cc'; g.fill();
    g.save(); g.translate(0, 0.05); hair(g, ['#d99b56', '#c27f3e', '#8f5227'], 0.62); g.restore();     // latte art
    g.fillStyle = 'rgba(111,61,26,.5)';
    for (let i = 0; i < 16; i++) { circ(g, Math.cos(i * 2.4) * (0.5 + (i % 3) * 0.06), Math.sin(i * 2.4) * (0.5 + (i % 3) * 0.06), 0.012 + (i % 2) * 0.006); g.fill(); }
    g.restore();
  },
  function snowflake(g) {
    ball(g, rad(g, '#ffffff', '#d3effd', '#93cdee'), '#4d8db8');
    g.lineCap = 'round'; pen(g, 'rgba(92,164,212,.6)', 0.05);
    for (let i = 0; i < 6; i++) {
      g.save(); g.rotate(i * TAU / 6 + TAU / 12); g.beginPath(); g.moveTo(0.3, 0); g.lineTo(0.9, 0);
      for (const x of [0.62, 0.76]) { g.moveTo(x, 0); g.lineTo(x + 0.11, 0.11); g.moveTo(x, 0); g.lineTo(x + 0.11, -0.11); } g.stroke(); g.restore();
    }
    ell(g, 0, 0.14, 0.7, 0.56); g.fillStyle = 'rgba(240,250,255,.85)'; g.fill();
    hair(g);
    g.save(); g.translate(0, -0.84);                      // snowflake tiara
    for (const [c, w] of [['#3f7ea8', 0.13], ['#ffffff', 0.06]]) { pen(g, c, w); for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * TAU / 6 + TAU / 12); g.beginPath(); g.moveTo(0, 0); g.lineTo(0.28, 0); g.moveTo(0.16, 0); g.lineTo(0.23, 0.08); g.moveTo(0.16, 0); g.lineTo(0.23, -0.08); g.stroke(); g.restore(); } }
    g.restore();
    g.fillStyle = '#fff'; for (const [x, y, r] of [[-0.4, 0.82, 0.05], [0.1, 0.88, 0.04], [0.5, 0.74, 0.05]]) { circ(g, x, y, r); g.fill(); }
  },
  function burger(g) {
    ball(g, '#e39a44', '#8a4f1c');
    inside(g, () => {
      const wave = (y, h, n, amp, fill, line, ph = 0) => { g.beginPath(); g.moveTo(-1.1, y);
        for (let x = -1.1; x <= 1.1; x += 0.03) g.lineTo(x, y + h + amp * Math.sin(x * n + ph)); g.lineTo(1.1, y); g.closePath(); g.fillStyle = fill; g.fill(); pen(g, line, 0.045); g.stroke(); };
      g.fillStyle = lin(g, 0.6, 1, '#f0b263', '#c97a30'); g.fillRect(-1, 0.6, 2, 0.5);
      g.beginPath(); g.roundRect(-1.1, 0.46, 2.2, 0.25, 0.1); g.fillStyle = '#7a4024'; g.fill(); pen(g, '#4d2413', 0.045); g.stroke();
      g.fillStyle = '#9a5836'; for (let i = -4; i < 5; i++) { ell(g, i * 0.21, 0.6 + (i % 2) * 0.03, 0.05, 0.025); g.fill(); }
      g.beginPath(); g.moveTo(-1.1, 0.42); g.lineTo(-0.62, 0.48); g.lineTo(-0.42, 0.68); g.lineTo(-0.2, 0.48); g.lineTo(0.28, 0.48); g.lineTo(0.48, 0.7); g.lineTo(0.68, 0.48); g.lineTo(1.1, 0.42); g.closePath();
      g.lineJoin = 'round'; g.fillStyle = '#ffc93c'; g.fill(); pen(g, '#c98512', 0.045); g.stroke();
      g.beginPath(); g.roundRect(-0.94, 0.34, 1.88, 0.13, 0.06); g.fillStyle = '#ee5a48'; g.fill(); pen(g, '#9e2320', 0.045); g.stroke();
      wave(0.1, 0.24, 17, 0.045, '#86cc5c', '#437f33');
      g.beginPath(); g.moveTo(-1.1, -1.1); g.lineTo(-1.1, 0.2); g.quadraticCurveTo(0, 0.36, 1.1, 0.2); g.lineTo(1.1, -1.1); g.closePath();
      g.fillStyle = rad(g, '#ffd592', '#f0ab54', '#d98c38'); g.fill(); pen(g, '#8a4f1c', 0.055); g.stroke();
      for (const [x, y, a] of [[-0.42, -0.78, 0.5], [0, -0.84, 0], [0.42, -0.78, -0.5], [-0.72, -0.5, 0.9], [0.72, -0.5, -0.9], [-0.2, -0.68, 0.2], [0.22, -0.68, -0.3], [-0.86, -0.18, 1.2], [0.86, -0.18, -1.2]]) {
        ell(g, x, y, 0.036, 0.062, a); g.fillStyle = '#fff3d4'; g.fill(); pen(g, '#c07f38', 0.02); g.stroke(); }
    });
    circ(g, 0, 0, 0.965); pen(g, '#7d4517', LW); g.stroke();
  },
  function iceberg(g) {
    ball(g, lin(g, -1, 1, '#ffd9c2', '#ffeccb', '#bfe6f5'), '#1f5c8a');
    inside(g, () => {
      g.fillStyle = lin(g, 0.2, 1, '#2f8fc9', '#164a7c'); g.fillRect(-1, 0.3, 2, 0.8);
      g.lineJoin = 'round';
      g.beginPath(); g.moveTo(-0.98, 0.34); g.lineTo(-0.7, 0.72); g.lineTo(-0.3, 0.9); g.lineTo(0.1, 1.05); g.lineTo(0.5, 0.86); g.lineTo(0.84, 0.62); g.lineTo(0.98, 0.34); g.closePath(); g.fillStyle = '#63b7e2'; g.fill();
      g.beginPath(); g.moveTo(-0.3, 0.9); g.lineTo(-0.1, 0.5); g.lineTo(0.1, 1.05); g.closePath(); g.fillStyle = 'rgba(255,255,255,.18)'; g.fill();
      const berg = () => { g.beginPath(); g.moveTo(-1.05, 0.5); g.lineTo(-0.9, -0.2); g.lineTo(-0.66, -0.36); g.lineTo(-0.5, -0.72); g.lineTo(-0.2, -0.62); g.lineTo(0.12, -0.96); g.lineTo(0.42, -0.6); g.lineTo(0.62, -0.58); g.lineTo(0.84, -0.16); g.lineTo(1.05, 0.5); g.closePath(); };
      berg(); g.fillStyle = lin(g, -0.9, 0.5, '#ffffff', '#e3f6ff', '#b5e0f6'); g.fill(); g.save(); g.clip();
      g.fillStyle = 'rgba(120,190,228,.45)';
      for (const t of [[0.12, -0.96, 0.42, -0.6, 0.2, -0.56], [0.62, -0.58, 1.1, 0.6, 0.72, 0.2], [-0.5, -0.72, -0.66, -0.36, -0.42, -0.4], [-0.9, -0.2, -1.1, 0.6, -0.72, 0.3]]) { g.beginPath(); g.moveTo(t[0], t[1]); g.lineTo(t[2], t[3]); g.lineTo(t[4], t[5]); g.fill(); }
      g.restore(); berg(); pen(g, '#4d96c2', 0.045); g.stroke();
      for (const [y, c, p] of [[0.5, '#3c9fd6', 0], [0.66, '#2577b3', 1.6]]) {                       // waves in front
        g.beginPath(); g.moveTo(-1, 1.1); for (let x = -1; x <= 1.01; x += 0.04) g.lineTo(x, y + 0.045 * Math.sin(x * 11 + p)); g.lineTo(1, 1.1); g.closePath(); g.globalAlpha = 0.82; g.fillStyle = c; g.fill(); g.globalAlpha = 1;
        pen(g, 'rgba(255,255,255,.8)', 0.035); g.beginPath(); for (let x = -1; x <= 1.01; x += 0.04) g.lineTo(x, y + 0.045 * Math.sin(x * 11 + p)); g.stroke();
      }
    });
    circ(g, 0, 0, 0.965); pen(g, '#1f5c8a', LW); g.stroke();
    // little flag: somebody has claimed her already
    pen(g, PAL.plum, 0.035); g.lineCap = 'round'; g.beginPath(); g.moveTo(-0.5, -0.7); g.lineTo(-0.5, -1.02); g.stroke();
    g.beginPath(); g.moveTo(-0.5, -1.02); g.lineTo(-0.24, -0.94); g.lineTo(-0.5, -0.85); g.closePath(); g.fillStyle = PAL.coral; g.fill(); pen(g, '#a8402c', 0.03); g.stroke();
  },
  function moon(g) {
    ball(g, rad(g, '#fffbe6', '#f3e4b4', '#cdb98c'), '#8d7650');
    for (const [x, y, r] of [[-0.66, 0.56, 0.13], [0.56, 0.68, 0.16], [0.02, 0.84, 0.08], [-0.34, 0.8, 0.07], [0.8, 0.3, 0.07], [-0.86, 0.22, 0.06], [0.28, 0.74, 0.04]]) {
      circ(g, x, y, r); g.fillStyle = '#d9c591'; g.fill(); pen(g, '#b39c67', 0.03); g.beginPath(); g.arc(x, y, r, 2.6, 5.4); g.stroke();
      pen(g, 'rgba(255,255,240,.8)', 0.025); g.beginPath(); g.arc(x, y, r, 0, 2); g.stroke();
    }
    hair(g, ['#f2c35c', '#d9973a', '#96601f']);
    g.save(); g.lineJoin = 'round';                       // night cap
    g.beginPath(); g.moveTo(-0.66, -0.68); g.bezierCurveTo(-0.5, -1.2, 0.2, -1.32, 0.62, -1.02); g.bezierCurveTo(0.9, -0.92, 1.02, -0.66, 1.02, -0.44);
    g.bezierCurveTo(0.9, -0.66, 0.76, -0.74, 0.6, -0.72); g.bezierCurveTo(0.2, -1.0, -0.3, -0.92, -0.66, -0.68); g.closePath();
    g.fillStyle = lin(g, -1.2, -0.5, '#8a5a9e', '#5d3568'); g.fill(); pen(g, '#3a1d42', 0.045); g.stroke();
    drawStar(g, -0.1, -1.04, 0.09, 0.2); drawStar(g, 0.34, -1.02, 0.07, -0.2);
    pen(g, '#3a1d42', 0.2); g.lineCap = 'round'; g.beginPath(); g.moveTo(-0.66, -0.66); g.bezierCurveTo(-0.3, -0.92, 0.2, -0.98, 0.62, -0.7); g.stroke(); pen(g, '#fff6e6', 0.12); g.stroke();
    circ(g, 1.0, -0.4, 0.11); g.fillStyle = '#fff6e6'; g.fill(); pen(g, '#3a1d42', 0.04); g.stroke();
    g.restore();
  },
  function galaxy(g) {
    ball(g, rad(g, '#8a55c9', '#4b2a8c', '#1d1145'), '#120a2e');
    inside(g, () => {
      g.lineCap = 'round';
      for (const [k, c, w] of [[0, '255,140,215', 0.2], [Math.PI, '120,170,255', 0.2], [0.5, '255,214,140', 0.07], [Math.PI + 0.5, '255,255,255', 0.05]])
        for (let i = 0; i < 46; i++) { const t = i / 46, a = k + t * 4.4, r = 0.3 + t * 0.68; g.fillStyle = `rgba(${c},${0.2 * (1 - t * 0.4)})`; circ(g, Math.cos(a) * r, Math.sin(a) * r, w * (1 - t * 0.35)); g.fill(); }
      const l = g.createRadialGradient(0, 0.1, 0.1, 0, 0.1, 0.72); l.addColorStop(0, '#ffe3f4'); l.addColorStop(0.6, 'rgba(255,190,232,.9)'); l.addColorStop(1, 'rgba(190,120,230,0)'); g.fillStyle = l; g.fillRect(-1, -1, 2, 2);
      for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 0.62 + ((i * 37) % 32) / 100; g.fillStyle = i % 4 ? '#fff' : '#ffe08a'; circ(g, Math.cos(a) * r, Math.sin(a) * r, 0.007 + (i % 5) * 0.004); g.fill(); }
    });
    hair(g, ['#ffe69a', '#f0a64e', '#7a3f7d'], 0.98);
    for (const [x, y, r, a] of [[0, -0.9, 0.17, 0], [-0.34, -0.84, 0.09, -0.3], [0.34, -0.84, 0.09, 0.3], [-0.93, 0.62, 0.11, 0.2], [0.93, 0.62, 0.11, -0.2]]) drawStar(g, x, y, r, a, '#ffe08a', '#a8661c');
  },
];

export function drawBody(g, x, y, r, tier) { g.save(); g.translate(x, y); g.scale(r, r); BODY[tier](g); g.restore(); }
export function drawFace(g, x, y, r, tier, o) { const [fy, fs] = TIERS[tier].face; drawFeatures(g, x, y + fy * r, r * fs, o); }
// Fixed light from above, drawn unrotated so it stays put while the ball rolls.
export function drawGloss(g, x, y, r) {
  g.save(); g.translate(x, y); g.scale(r, r);
  let l = g.createRadialGradient(-0.12, -0.25, 0.62, 0, 0, 0.97); l.addColorStop(0, 'rgba(74,30,60,0)'); l.addColorStop(1, 'rgba(74,30,60,.26)');
  circ(g, 0, 0, 0.95); g.fillStyle = l; g.fill();
  g.lineCap = 'round'; pen(g, 'rgba(255,255,255,.62)', 0.085); g.beginPath(); g.arc(0, 0, 0.79, Math.PI * 1.12, Math.PI * 1.34); g.stroke();
  g.beginPath(); g.arc(0, 0, 0.79, Math.PI * 1.41, Math.PI * 1.425); g.stroke(); g.restore();
}
export function drawTier(g, x, y, r, tier, o) { drawBody(g, x, y, r, tier); drawGloss(g, x, y, r); drawFace(g, x, y, r, tier, o); }

/* ---------- the kitchen ---------- */
// L: {x, y (danger line), s (px per unit), w, floor} in world units.
export function drawScene(g, w, h, L) {
  const floor = L.y + L.floor * L.s, table = floor + 6 * L.s, s = L.s, cx = w / 2;
  g.fillStyle = lin(g, 0, table, '#ffe3b8', '#ffeccb', '#ffd9b0'); g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(242,177,52,.13)';                    // wallpaper
  for (let y = 0, k = 0; y < table; y += 34, k++) for (let x = (k % 2) * 24; x < w + 24; x += 48) { circ(g, x, y, 4); g.fill(); }
  // window with an evening sea
  const ww = Math.min(w * 0.78, 420 * s), wx = cx - ww / 2, wy = Math.max(20, L.y - 128 * s), wh = table - 62 * s - wy;
  const pane = () => { g.beginPath(); g.roundRect(wx, wy, ww, wh, [ww / 2, ww / 2, 14, 14]); };
  g.save(); pane(); g.save(); g.clip();
  g.fillStyle = lin(g, wy, wy + wh, '#ffb48f', '#ffd3a1', '#ffeec4'); g.fillRect(wx, wy, ww, wh);
  const sx = cx + ww * 0.2, sy = wy + wh * 0.5, sg = g.createRadialGradient(sx, sy, 10 * s, sx, sy, 150 * s);
  sg.addColorStop(0, 'rgba(255,250,220,.95)'); sg.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = sg; g.fillRect(wx, wy, ww, wh);
  g.fillStyle = '#fff3c4'; circ(g, sx, sy, 34 * s); g.fill();
  g.fillStyle = '#ffe6cf';
  for (const [x, y, k] of [[0.2, 0.3, 1], [0.7, 0.22, 0.8]]) { const X = wx + ww * x, Y = wy + wh * y; for (const [a, b, r] of [[-22, 0, 13], [0, -7, 18], [22, 0, 13]]) { circ(g, X + a * s * k, Y + b * s * k, r * s * k); g.fill(); } g.fillRect(X - 22 * s * k, Y, 44 * s * k, 13 * s * k); }
  g.fillStyle = lin(g, wy + wh * 0.6, wy + wh, '#f29f85', '#c77b8e'); g.fillRect(wx, wy + wh * 0.6, ww, wh);
  g.fillStyle = 'rgba(255,243,196,.6)'; for (let i = 0; i < 7; i++) { g.beginPath(); g.roundRect(sx - (30 - i * 2.5) * s, wy + wh * (0.62 + i * 0.045), (60 - i * 5) * s, 3 * s, 2); g.fill(); }
  g.fillStyle = 'rgba(123,75,117,.5)'; const by = wy + wh * 0.605;    // skyline
  [[0.02, 46, 26], [0.1, 74, 20], [0.17, 38, 30], [0.26, 58, 18], [0.32, 28, 34]].forEach(([x, hh, b]) => g.fillRect(wx + ww * x, by - hh * s, b * s, hh * s));
  g.restore(); pane();
  g.strokeStyle = '#b9784a'; g.lineWidth = 15 * s; g.stroke(); g.strokeStyle = '#fff6e6'; g.lineWidth = 9 * s; g.stroke();
  g.beginPath(); for (const d of [-1, 1]) { g.moveTo(cx + d * ww * 0.21, wy + ww * 0.05); g.lineTo(cx + d * ww * 0.21, wy + wh); } g.moveTo(wx, wy + wh * 0.44); g.lineTo(wx + ww, wy + wh * 0.44);
  g.strokeStyle = '#b9784a'; g.lineWidth = 9 * s; g.stroke(); g.strokeStyle = '#fff6e6'; g.lineWidth = 5 * s; g.stroke(); g.restore();
  // hanging plants in the top corners
  for (const d of [-1, 1]) {
    const px = cx + d * Math.min(w * 0.43, 250 * s), py = Math.max(66, L.y - 88 * s), z = s * (w < 600 ? 0.78 : 1); g.save(); g.translate(px, py); g.scale(z, z);
    pen(g, '#a86f2a', 2.5); g.beginPath(); g.moveTo(-14, 0); g.lineTo(0, -py / z - 4); g.lineTo(14, 0); g.stroke();
    g.lineCap = 'round';
    for (let i = 0; i < 5; i++) { const x = -16 + i * 8, len = 34 + ((i * 29) % 40); pen(g, '#5d9a58', 3); g.beginPath(); g.moveTo(x, 6); g.quadraticCurveTo(x * 1.6, 10 + len * 0.5, x * 1.35, len + 12); g.stroke();
      for (let j = 0; j < 4; j++) { const t = (j + 1) / 4; ell(g, x * (1 + 0.45 * t) + (j % 2 ? 5 : -5), 10 + len * t, 6.5, 4, j % 2 ? 0.6 : -0.6); g.fillStyle = j % 2 ? '#7fbf76' : '#67ab62'; g.fill(); } }
    g.beginPath(); g.moveTo(-22, -4); g.lineTo(22, -4); g.lineTo(16, 24); g.quadraticCurveTo(0, 30, -16, 24); g.closePath(); g.fillStyle = lin(g, -4, 26, '#ff8f72', '#dd6247'); g.fill(); pen(g, '#96402c', 3); g.lineJoin = 'round'; g.stroke();
    g.restore();
  }
  // counter
  g.fillStyle = lin(g, table - 26 * s, table + 20 * s, '#f3bd7a', '#e3a35c'); g.fillRect(0, table - 26 * s, w, 46 * s);
  g.strokeStyle = 'rgba(150,96,42,.35)'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 5; i++) { const y = table + (-20 + i * 9) * s; g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + 5 * s, w * 0.6, y - 4 * s, w, y + 2 * s); } g.stroke();
  g.fillStyle = lin(g, table + 18 * s, h, '#b9743c', '#8f5230'); g.fillRect(0, table + 18 * s, w, h);
  g.fillStyle = 'rgba(255,226,176,.7)'; g.fillRect(0, table + 17 * s, w, 3 * s);
  g.strokeStyle = 'rgba(90,44,24,.35)'; g.lineWidth = 3; g.beginPath(); for (let x = cx % 110 - 55; x < w; x += 110) { g.moveTo(x, table + 22 * s); g.lineTo(x, h); } g.stroke();
  drawJarBack(g, L);
}

function jarPath(g, L, pad) {
  const { x, y, s } = L, w = L.w * s, f = L.floor * s, p = pad * s, top = y - 22 * s, r = (14 + pad) * s;
  g.beginPath(); g.moveTo(x - p, top); g.lineTo(x - p, y + f + p - r); g.quadraticCurveTo(x - p, y + f + p, x - p + r, y + f + p);
  g.lineTo(x + w + p - r, y + f + p); g.quadraticCurveTo(x + w + p, y + f + p, x + w + p, y + f + p - r); g.lineTo(x + w + p, top);
}
function drawJarBack(g, L) {
  const { x, y, s } = L, w = L.w * s, f = y + L.floor * s;
  ell(g, x + w / 2, f + 12 * s, w * 0.56, 13 * s); g.fillStyle = 'rgba(84,36,24,.32)'; g.fill();
  jarPath(g, L, 0); g.fillStyle = lin(g, y, f, 'rgba(255,250,238,.72)', 'rgba(255,246,228,.84)', 'rgba(255,226,196,.94)'); g.fill();
  g.fillStyle = lin(g, f - 46 * s, f, 'rgba(160,84,60,0)', 'rgba(160,84,60,.2)'); g.fillRect(x, f - 46 * s, w, 46 * s - 5 * s);
}
export function drawJarFront(g, L) {
  const { x, y, s } = L, w = L.w * s, top = y - 22 * s, f = y + L.floor * s;
  g.lineJoin = 'round'; g.lineCap = 'round';
  jarPath(g, L, 4.2); pen(g, '#4a2545', 9 * s); g.stroke();
  jarPath(g, L, 4.2); pen(g, '#c9e6e4', 4.4 * s); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.34)';
  g.beginPath(); g.roundRect(x + 7 * s, y + 26 * s, 7 * s, (L.floor - 150) * s, 4 * s); g.fill();
  g.beginPath(); g.roundRect(x + 7 * s, f - 108 * s, 7 * s, 34 * s, 4 * s); g.fill();
  g.beginPath(); g.roundRect(x + w - 12 * s, y + 60 * s, 4 * s, 170 * s, 2 * s); g.fill();
  for (const X of [x - 4.2 * s, x + w + 4.2 * s]) { g.beginPath(); g.roundRect(X - 11 * s, top - 8 * s, 22 * s, 15 * s, 7 * s); g.fillStyle = lin(g, top - 8 * s, top + 7 * s, '#ffd775', '#e09a24'); g.fill(); pen(g, '#4a2545', 2.8 * s); g.stroke(); }
}
