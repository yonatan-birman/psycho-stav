// Food, kitchen and other drawings. Every item is drawn in a unit box (about -0.5..0.5) and pre-rendered by makeItem().
import { PAL, sprite, drawStar } from '../shared/kit.js';

const TAU = Math.PI * 2;
const ell = (g, x, y, rx, ry = rx, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); };
const ink = (g, fill, stroke, lw = 0.045) => {
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
};
const line = (g, color, lw, ...pts) => {
  g.strokeStyle = color; g.lineWidth = lw; g.beginPath();
  for (const p of pts) (p.length === 2 ? (p === pts[0] ? g.moveTo(...p) : g.lineTo(...p)) : g.quadraticCurveTo(...p));
  g.stroke();
};
const shine = (g, x, y, rx, ry, rot = 0, a = 0.6) => { g.fillStyle = `rgba(255,255,255,${a})`; ell(g, x, y, rx, ry, rot); g.fill(); };

const DRAW = {
  burger(g) {
    g.beginPath(); g.roundRect(-0.4, 0.2, 0.8, 0.2, [0.05, 0.05, 0.13, 0.13]); ink(g, '#e59a45', '#96551c');
    g.beginPath(); g.moveTo(-0.45, 0.14);
    for (let i = 0; i < 6; i++) g.quadraticCurveTo(-0.45 + 0.15 * i + 0.075, i % 2 ? 0.2 : 0.32, -0.45 + 0.15 * (i + 1), 0.16);
    g.lineTo(0.43, 0.06); g.lineTo(-0.43, 0.06); g.closePath(); ink(g, '#8fcf5a', '#4c8a2c', 0.035);
    g.beginPath(); g.roundRect(-0.43, -0.02, 0.86, 0.15, 0.07); ink(g, '#7d4128', '#4e2415', 0.04);
    g.beginPath(); g.moveTo(-0.42, -0.06); g.lineTo(0.42, -0.06); g.lineTo(0.3, 0.02); g.lineTo(0.18, 0.12); g.lineTo(0.05, 0.01);
    g.lineTo(-0.2, 0.01); g.lineTo(-0.28, 0.08); g.closePath(); ink(g, '#ffc93d', '#c98512', 0.035);
    g.beginPath(); g.moveTo(-0.43, -0.07); g.bezierCurveTo(-0.45, -0.52, 0.45, -0.52, 0.43, -0.07);
    g.quadraticCurveTo(0, -0.02, -0.43, -0.07); g.closePath(); ink(g, '#f0a94f', '#96551c');
    shine(g, -0.18, -0.3, 0.13, 0.05, -0.45, 0.55);
    g.fillStyle = '#fff2cf';
    for (const [x, y, r] of [[0.02, -0.33, 0.5], [0.18, -0.25, 1], [0.28, -0.15, 0.6], [0.06, -0.19, -0.4], [-0.12, -0.15, 0.4], [-0.29, -0.15, 1]]) { ell(g, x, y, 0.034, 0.021, r); g.fill(); }
  },
  gelato(g) {
    g.beginPath(); g.moveTo(-0.2, 0.04); g.lineTo(0.2, 0.04); g.lineTo(0.03, 0.47); g.quadraticCurveTo(0, 0.5, -0.03, 0.47); g.closePath(); ink(g, '#eeb04f', '#9c6420');
    g.save(); g.clip(); g.strokeStyle = '#c4812d'; g.lineWidth = 0.025; g.beginPath();
    for (let i = -4; i < 6; i++) { g.moveTo(-0.3, i * 0.11); g.lineTo(0.3, i * 0.11 + 0.32); g.moveTo(0.3, i * 0.11); g.lineTo(-0.3, i * 0.11 + 0.32); }
    g.stroke(); g.restore();
    ell(g, 0.03, -0.25, 0.2, 0.2); ink(g, '#a9e2c6', '#3f9170');
    g.fillStyle = '#5b3524'; for (const [x, y] of [[0.0, -0.34], [0.1, -0.28], [0.06, -0.38], [-0.07, -0.28]]) { ell(g, x, y, 0.02, 0.013, x * 9); g.fill(); }
    g.beginPath(); g.moveTo(-0.27, 0.05); g.bezierCurveTo(-0.34, -0.28, 0.34, -0.28, 0.27, 0.05);
    g.quadraticCurveTo(0.2, 0.11, 0.14, 0.05); g.quadraticCurveTo(0.12, 0.23, 0.05, 0.18); g.quadraticCurveTo(0.02, 0.06, -0.04, 0.06);
    g.quadraticCurveTo(-0.12, 0.13, -0.17, 0.06); g.quadraticCurveTo(-0.23, 0.1, -0.27, 0.05); g.closePath(); ink(g, '#ff9bab', '#c04a66');
    shine(g, -0.12, -0.08, 0.06, 0.035, -0.6); shine(g, -0.05, -0.34, 0.05, 0.03, -0.6);
  },
  popcorn(g) {
    for (const [x, y, r] of [[-0.24, -0.14, 0.12], [0.24, -0.14, 0.12], [-0.13, -0.27, 0.13], [0.13, -0.27, 0.13], [0, -0.36, 0.12], [0, -0.16, 0.15]]) {
      ell(g, x, y, r); ink(g, '#fff3c9', '#c98f2c', 0.04);
      line(g, '#f0c04e', 0.035, [x - r * 0.4, y + r * 0.1], [x, y + r * 0.7, x + r * 0.45, y - r * 0.05]);
    }
    const box = () => { g.beginPath(); g.moveTo(-0.34, -0.08); g.lineTo(0.34, -0.08); g.lineTo(0.25, 0.46); g.lineTo(-0.25, 0.46); g.closePath(); };
    box(); ink(g, '#fffaf0'); g.save(); g.clip(); g.fillStyle = '#ee5148';
    for (const i of [-2, 0, 2]) { g.beginPath(); g.moveTo(i * 0.136 - 0.068, -0.1); g.lineTo(i * 0.136 + 0.068, -0.1); g.lineTo(i * 0.1 + 0.05, 0.5); g.lineTo(i * 0.1 - 0.05, 0.5); g.fill(); }
    g.restore(); box(); ink(g, null, '#9c2b2b');
  },
  pasta(g) {
    for (let i = 0; i < 7; i++) { const x = -0.3 + i * 0.1; ell(g, x, -0.1 - 0.1 * Math.sin((i / 6) * Math.PI), 0.12, 0.13); ink(g, '#ffd672', '#c78a22', 0.035); }
    g.strokeStyle = '#c78a22'; g.lineWidth = 0.025;
    for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(-0.24 + i * 0.12, -0.03, 0.1, 3.4, 6); g.stroke(); }
    g.beginPath(); g.moveTo(-0.23, -0.15); g.quadraticCurveTo(-0.14, -0.37, 0.03, -0.33); g.quadraticCurveTo(0.22, -0.34, 0.24, -0.14);
    g.quadraticCurveTo(0.16, -0.02, 0.09, -0.12); g.quadraticCurveTo(0, 0.01, -0.09, -0.11); g.quadraticCurveTo(-0.17, -0.03, -0.23, -0.15); ink(g, '#e8462f', '#9c2418', 0.035);
    ell(g, -0.04, -0.28, 0.095); ink(g, '#8a4a2b', '#552815', 0.035); shine(g, -0.07, -0.31, 0.03, 0.02, -0.5, 0.45);
    g.save(); g.translate(0.13, -0.3); g.rotate(-0.6); ell(g, 0, 0, 0.1, 0.05); ink(g, '#62b04a', '#2f6e25', 0.03); g.restore();
    line(g, '#c78a22', 0.085, [0.36, -0.02], [0.4, 0.1, 0.34, 0.17]); line(g, '#ffd672', 0.045, [0.36, -0.02], [0.4, 0.1, 0.34, 0.17]);
    g.beginPath(); g.moveTo(-0.46, 0); g.lineTo(0.46, 0); g.bezierCurveTo(0.44, 0.3, 0.26, 0.41, 0, 0.41); g.bezierCurveTo(-0.26, 0.41, -0.44, 0.3, -0.46, 0); g.closePath(); ink(g, '#5fb3d4', '#235a78');
    g.save(); g.clip(); line(g, '#fff6e6', 0.06, [-0.46, 0.12], [0, 0.22, 0.46, 0.12]); g.restore();
    shine(g, -0.3, 0.2, 0.03, 0.08, -0.5, 0.45);
  },
  tomato(g) {
    g.beginPath(); g.moveTo(0, -0.24); g.bezierCurveTo(0.22, -0.4, 0.46, -0.2, 0.43, 0.08); g.bezierCurveTo(0.4, 0.36, 0.2, 0.43, 0, 0.41);
    g.bezierCurveTo(-0.2, 0.43, -0.4, 0.36, -0.43, 0.08); g.bezierCurveTo(-0.46, -0.2, -0.22, -0.4, 0, -0.24); g.closePath(); ink(g, '#f2503b', '#9c1f1d');
    shine(g, -0.25, -0.02, 0.055, 0.11, 0.4, 0.6); shine(g, -0.19, 0.17, 0.03, 0.035, 0, 0.45);
    g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.075 : 0.24; g.lineTo(Math.cos(a) * r, -0.23 + Math.sin(a) * r * 0.62); }
    g.closePath(); ink(g, '#64b54a', '#2c6b27', 0.035); line(g, '#2c6b27', 0.075, [0, -0.24], [0.01, -0.36, 0.08, -0.44]);
  },
  fries(g) {
    for (const [x, y, a] of [[-0.24, -0.2, -0.2], [-0.12, -0.3, -0.08], [0.02, -0.25, 0.03], [0.14, -0.33, 0.1], [0.25, -0.2, 0.22], [-0.05, -0.17, -0.1], [0.1, -0.15, 0.06]]) {
      g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.roundRect(-0.05, -0.13, 0.1, 0.5, 0.025); ink(g, '#ffd454', '#c58815', 0.035);
      g.fillStyle = '#fff0ad'; g.fillRect(-0.025, -0.1, 0.022, 0.3); g.restore();
    }
    g.beginPath(); g.moveTo(-0.33, -0.03); g.quadraticCurveTo(0, 0.17, 0.33, -0.03); g.lineTo(0.26, 0.45); g.lineTo(-0.26, 0.45); g.closePath(); ink(g, '#e8433f', '#8d1f26');
    drawStar(g, 0, 0.25, 0.1, 0, '#ffd454', '#ffd454');
  },
  cappuccino(g) {
    ell(g, 0, 0.33, 0.44, 0.1); ink(g, '#fff4e2', '#8a5a5a', 0.04);
    ell(g, 0.35, 0.08, 0.12, 0.13); g.strokeStyle = '#8a5a5a'; g.lineWidth = 0.13; g.stroke(); g.strokeStyle = '#ff9c86'; g.lineWidth = 0.06; g.stroke();
    g.beginPath(); g.moveTo(-0.36, -0.1); g.bezierCurveTo(-0.36, 0.24, -0.22, 0.36, 0, 0.36); g.bezierCurveTo(0.22, 0.36, 0.36, 0.24, 0.36, -0.1); g.closePath(); ink(g, '#ff9c86', '#8a3f45');
    shine(g, -0.24, 0.1, 0.035, 0.1, -0.25, 0.5);
    ell(g, 0, -0.1, 0.36, 0.13); ink(g, '#8d5433', '#8a3f45'); ell(g, 0, -0.1, 0.28, 0.092); ink(g, '#d99c62');
    g.fillStyle = '#fff6e6'; g.beginPath(); g.moveTo(0, -0.03); g.bezierCurveTo(-0.26, -0.12, -0.1, -0.21, 0, -0.14); g.bezierCurveTo(0.1, -0.21, 0.26, -0.12, 0, -0.03); g.fill();
    for (const x of [-0.12, 0.1]) { line(g, '#c9a893', 0.05, [x, -0.27], [x - 0.07, -0.34, x, -0.39], [x + 0.06, -0.44, x + 0.01, -0.49]); }
  },
  sushi(g) {
    g.beginPath(); g.roundRect(-0.39, -0.02, 0.78, 0.33, 0.14); ink(g, '#fffdf5', '#8f7f86');
    g.strokeStyle = '#d6cbc8'; g.lineWidth = 0.022;
    for (const [x, y] of [[-0.29, 0.12], [-0.2, 0.22], [0.22, 0.13], [0.29, 0.22], [-0.3, 0.23], [0.2, 0.25]]) { g.beginPath(); g.arc(x, y, 0.035, 0.3, 2.6); g.stroke(); }
    const fish = () => { g.beginPath(); g.moveTo(-0.46, 0.06); g.bezierCurveTo(-0.46, -0.3, -0.15, -0.31, 0.05, -0.29); g.bezierCurveTo(0.35, -0.27, 0.47, -0.12, 0.46, 0.08); g.quadraticCurveTo(0.2, -0.04, -0.05, 0.02); g.quadraticCurveTo(-0.3, 0.04, -0.46, 0.06); g.closePath(); };
    fish(); ink(g, '#ff8f55'); g.save(); g.clip(); for (let i = 0; i < 6; i++) line(g, '#ffd3b0', 0.04, [-0.4 + i * 0.16, 0.12], [-0.34 + i * 0.16, -0.12, -0.24 + i * 0.16, -0.32]); g.restore(); fish(); ink(g, null, '#b34a22');
    g.beginPath(); g.moveTo(-0.09, -0.3); g.lineTo(0.1, -0.3); g.lineTo(0.1, 0.32); g.lineTo(-0.09, 0.32); g.closePath(); ink(g, '#2c4a3c', '#152a21', 0.035);
    shine(g, -0.045, -0.12, 0.014, 0.1, 0, 0.35);
  },
  watermelon(g) {
    const s = (y, w, h) => { g.beginPath(); g.moveTo(-w, y); g.quadraticCurveTo(0, y + h, w, y); g.lineTo(0.03, -0.42); g.quadraticCurveTo(0, -0.45, -0.03, -0.42); g.closePath(); };
    s(0.24, 0.47, 0.36); ink(g, '#3f9d4e', '#1f5c31'); s(0.18, 0.41, 0.32); ink(g, '#e9f7c4'); s(0.13, 0.37, 0.29); ink(g, '#ff5a60');
    g.fillStyle = '#46202b'; for (const [x, y, r] of [[0, -0.2, 0], [-0.1, -0.02, 0.3], [0.1, 0.0, -0.3], [-0.2, 0.13, 0.4], [0.01, 0.15, 0], [0.21, 0.13, -0.4]]) { ell(g, x, y, 0.024, 0.042, r); g.fill(); }
    shine(g, -0.1, -0.2, 0.02, 0.09, 0.42, 0.45);
  },
  krembo(g) {
    g.beginPath(); g.roundRect(-0.36, 0.28, 0.72, 0.15, 0.06); ink(g, '#e0a253', '#8d5520');
    g.beginPath(); g.moveTo(-0.32, 0.29); g.bezierCurveTo(-0.38, -0.12, -0.17, -0.27, -0.02, -0.45); g.quadraticCurveTo(0.03, -0.49, 0.06, -0.42);
    g.bezierCurveTo(0.2, -0.24, 0.38, -0.1, 0.32, 0.29); g.closePath(); ink(g, '#6b3a2a', '#371a13');
    g.beginPath(); g.moveTo(0.06, -0.42); g.quadraticCurveTo(-0.03, -0.31, 0.06, -0.22); g.quadraticCurveTo(0.0, -0.08, 0.13, -0.03); g.quadraticCurveTo(0.15, 0.1, 0.32, 0.06); g.bezierCurveTo(0.3, -0.13, 0.17, -0.27, 0.06, -0.42); g.closePath(); ink(g, '#fffaf0', '#371a13', 0.035);
    line(g, 'rgba(255,255,255,.55)', 0.05, [-0.22, 0.1], [-0.23, -0.08, -0.1, -0.23]); line(g, '#8f5742', 0.03, [-0.26, 0.2], [0, 0.29, 0.24, 0.18]);
  },
  star(g) {
    g.strokeStyle = PAL.goldDeep; g.lineWidth = 0.045; g.beginPath(); g.arc(0, -0.42, 0.065, 2.2, 6.6); g.stroke();
    drawStar(g, 0, 0.05, 0.42, 0, '#ffc93d', '#b8740b'); drawStar(g, 0, 0.05, 0.23, 0, '#ffe28a', '#ffe28a');
    shine(g, -0.12, -0.05, 0.03, 0.08, 0.6, 0.9);
  },
  heart(g) {
    g.beginPath(); g.moveTo(0, 0.4); g.bezierCurveTo(-0.62, 0.02, -0.42, -0.45, -0.17, -0.36); g.quadraticCurveTo(-0.04, -0.32, 0, -0.2);
    g.quadraticCurveTo(0.04, -0.32, 0.17, -0.36); g.bezierCurveTo(0.42, -0.45, 0.62, 0.02, 0, 0.4); g.closePath(); ink(g, '#ff4f72', '#a01d43', 0.05);
    shine(g, -0.22, -0.17, 0.06, 0.09, 0.5, 0.75);
  },
  sock(g) {
    const s = () => { g.beginPath(); g.moveTo(-0.2, -0.42); g.lineTo(0.14, -0.42); g.lineTo(0.13, 0.02); g.bezierCurveTo(0.2, 0.12, 0.42, 0.12, 0.42, 0.27); g.bezierCurveTo(0.42, 0.44, 0.15, 0.42, 0, 0.4); g.bezierCurveTo(-0.3, 0.37, -0.26, 0.1, -0.2, -0.05); g.closePath(); };
    s(); ink(g, '#cfd3c6'); g.save(); g.clip();
    g.fillStyle = '#8a86a8'; g.fillRect(-0.3, -0.27, 0.6, 0.09); g.fillRect(-0.3, -0.1, 0.6, 0.09);
    ell(g, 0.42, 0.3, 0.17, 0.2); ink(g, '#8a86a8'); ell(g, -0.24, 0.32, 0.17, 0.17); ink(g, '#8a86a8'); g.restore(); s(); ink(g, null, '#4d4c5e');
    line(g, '#4d4c5e', 0.03, [-0.19, -0.34], [0.13, -0.34]);
    ell(g, 0.12, 0.25, 0.07, 0.055, 0.3); ink(g, '#ffdcc4', '#4d4c5e', 0.03);
    for (const [x, y] of [[-0.08, 0.1], [0.02, 0.33]]) { ell(g, x, y, 0.04, 0.025); ink(g, '#97a05e'); }
  },
  boot(g) {
    g.beginPath(); g.moveTo(-0.3, -0.42); g.lineTo(0.08, -0.42); g.lineTo(0.09, -0.08); g.bezierCurveTo(0.2, 0.02, 0.45, 0.0, 0.45, 0.24); g.lineTo(-0.32, 0.24); g.quadraticCurveTo(-0.27, 0, -0.3, -0.42); g.closePath(); ink(g, '#8f6548', '#42291f');
    g.beginPath(); g.roundRect(-0.35, 0.27, 0.32, 0.15, 0.04); ink(g, '#51413c', '#2b1c19', 0.035);
    g.beginPath(); g.roundRect(-0.35, 0.22, 0.83, 0.12, 0.05); ink(g, '#51413c', '#2b1c19', 0.035);
    g.beginPath(); g.roundRect(-0.34, -0.46, 0.46, 0.12, 0.05); ink(g, '#b98a62', '#42291f', 0.035);
    for (let i = 0; i < 3; i++) line(g, '#f3e3c3', 0.04, [-0.03, -0.24 + i * 0.1], [0.12 + i * 0.03, -0.21 + i * 0.1]);
    g.save(); g.translate(-0.16, 0.05); g.rotate(-0.15); g.beginPath(); g.roundRect(-0.075, -0.07, 0.15, 0.14, 0.02); ink(g, '#c4a14d', '#42291f', 0.025); g.restore();
    line(g, '#2b1c19', 0.03, [0.26, 0.09], [0.31, 0.15], [0.37, 0.1]);
  },
  onion(g) {
    for (const x of [-0.07, 0, 0.07]) line(g, '#a08a5a', 0.03, [x, 0.36], [x * 1.6, 0.42, x * 2.2, 0.47]);
    line(g, '#3f7a35', 0.1, [-0.02, -0.28], [-0.06, -0.4, -0.14, -0.46]); line(g, '#3f7a35', 0.1, [0.02, -0.28], [0.04, -0.4, 0.13, -0.47]);
    line(g, '#8cc36a', 0.05, [-0.02, -0.28], [-0.06, -0.4, -0.14, -0.46]); line(g, '#8cc36a', 0.05, [0.02, -0.28], [0.04, -0.4, 0.13, -0.47]);
    g.beginPath(); g.moveTo(0, -0.34); g.bezierCurveTo(0.08, -0.16, 0.42, -0.16, 0.42, 0.1); g.bezierCurveTo(0.42, 0.32, 0.18, 0.38, 0, 0.38); g.bezierCurveTo(-0.18, 0.38, -0.42, 0.32, -0.42, 0.1); g.bezierCurveTo(-0.42, -0.16, -0.08, -0.16, 0, -0.34); g.closePath(); ink(g, '#c592c9', '#653668');
    for (const s of [-1, 1]) { line(g, '#95589b', 0.028, [0, -0.26], [s * 0.38, 0.0, s * 0.06, 0.36]); line(g, '#95589b', 0.028, [0, -0.26], [s * 0.72, 0.03, s * 0.16, 0.35]); }
    line(g, '#95589b', 0.028, [0, -0.26], [0, 0.36]); shine(g, -0.27, 0.02, 0.035, 0.08, 0.4, 0.55);
  },
  chilli(g) {
    g.beginPath(); g.moveTo(-0.28, -0.26); g.bezierCurveTo(-0.1, -0.4, 0.12, -0.28, 0.14, -0.05); g.bezierCurveTo(0.16, 0.16, 0.28, 0.27, 0.46, 0.28); g.bezierCurveTo(0.24, 0.48, -0.12, 0.36, -0.22, 0.1); g.bezierCurveTo(-0.27, -0.03, -0.24, -0.14, -0.28, -0.26); g.closePath(); ink(g, '#d3202c', '#6d0d1e');
    line(g, 'rgba(255,255,255,.55)', 0.045, [-0.13, -0.12], [-0.13, 0.12, 0.04, 0.23]);
    g.beginPath(); g.moveTo(-0.34, -0.2); g.quadraticCurveTo(-0.24, -0.4, 0.02, -0.3); g.quadraticCurveTo(-0.08, -0.21, -0.13, -0.23); g.quadraticCurveTo(-0.22, -0.13, -0.34, -0.2); ink(g, '#4b9440', '#22531f', 0.035);
    line(g, '#22531f', 0.08, [-0.2, -0.32], [-0.22, -0.42, -0.32, -0.46]);
    g.beginPath(); g.moveTo(0.28, 0.1); g.bezierCurveTo(0.12, -0.02, 0.27, -0.12, 0.27, -0.29); g.bezierCurveTo(0.36, -0.2, 0.38, -0.14, 0.38, -0.1); g.quadraticCurveTo(0.42, -0.13, 0.42, -0.18); g.bezierCurveTo(0.52, -0.02, 0.44, 0.13, 0.28, 0.1); g.closePath(); ink(g, '#ffa62b', '#b2500f', 0.035);
    ell(g, 0.32, 0.015, 0.045, 0.065); ink(g, '#fff0a0');
  },
  clock(g) {
    for (const s of [-1, 1]) {
      line(g, '#3d2a4a', 0.08, [s * 0.2, 0.3], [s * 0.3, 0.44]);
      g.save(); g.translate(s * 0.25, -0.3); g.rotate(s * 0.7); g.beginPath(); g.arc(0, 0.03, 0.15, Math.PI, 0); g.closePath(); ink(g, '#e9b43c', '#7a4b12', 0.04); g.restore();
    }
    line(g, '#3d2a4a', 0.05, [0, -0.3], [0, -0.42]); g.beginPath(); g.roundRect(-0.07, -0.47, 0.14, 0.07, 0.03); ink(g, '#3d2a4a');
    ell(g, 0, 0.05, 0.36); ink(g, '#7d6aa8', '#3d2a4a', 0.05); ell(g, 0, 0.05, 0.27); ink(g, '#fffaf0', '#3d2a4a', 0.03);
    for (let i = 0; i < 12; i += 3) { const a = i * Math.PI / 6; line(g, '#3d2a4a', 0.035, [Math.cos(a) * 0.2, 0.05 + Math.sin(a) * 0.2], [Math.cos(a) * 0.235, 0.05 + Math.sin(a) * 0.235]); }
    line(g, '#3d2a4a', 0.05, [0, 0.05], [0.12, 0.11]); line(g, '#d83a3a', 0.045, [0, 0.05], [0.0, -0.13]); ell(g, 0, 0.05, 0.035); ink(g, '#3d2a4a');
  },
};

export const GOOD = ['burger', 'gelato', 'popcorn', 'pasta', 'tomato', 'fries', 'cappuccino', 'sushi', 'watermelon'];
export const BAD = ['sock', 'boot', 'onion', 'chilli', 'clock'];
export const isBad = (k) => BAD.includes(k);
export const CRUMBS = {
  burger: ['#f0a94f', '#7d4128', '#8fcf5a'], gelato: ['#ff9bab', '#a9e2c6', '#eeb04f'], popcorn: ['#fff3c9', '#f0c04e', '#fffaf0'],
  pasta: ['#ffd672', '#e8462f', '#62b04a'], tomato: ['#f2503b', '#ff8d76', '#64b54a'], fries: ['#ffd454', '#fff0ad', '#e8433f'],
  cappuccino: ['#d99c62', '#fff6e6', '#8d5433'], sushi: ['#fffdf5', '#ff8f55', '#2c4a3c'], watermelon: ['#ff5a60', '#e9f7c4', '#46202b'],
  krembo: ['#6b3a2a', '#fffaf0', '#e0a253'], star: [PAL.gold, '#ffe28a', '#fff'], heart: ['#ff4f72', '#ffb3b0', '#fff'],
};

export function drawItem(g, kind, x, y, s, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.lineCap = 'round'; g.lineJoin = 'round'; DRAW[kind](g); g.restore();
}

// Item with a die-cut sticker rim: cream for food, thick bumpy swamp green for the bad stuff. PAD = sprite size / item size.
export const PAD = 1.42;
export function makeItem(kind, size, dpr) {
  const S = size * PAD, bad = isBad(kind);
  const raw = sprite(S, S, dpr, (g) => drawItem(g, kind, S / 2, S / 2, size));
  const tint = sprite(S, S, dpr, (g) => { g.drawImage(raw, 0, 0, S, S); g.globalCompositeOperation = 'source-in'; g.fillStyle = bad ? '#5f7d2e' : '#fffaf0'; g.fillRect(0, 0, S, S); });
  return sprite(S, S, dpr, (g) => {
    const n = bad ? 13 : 20, d = size * (bad ? 0.085 : 0.05);
    for (let i = 0; i < n; i++) { const a = i / n * TAU; g.drawImage(tint, Math.cos(a) * d, Math.sin(a) * d, S, S); }
    g.drawImage(raw, 0, 0, S, S);
  });
}

// Wobbling stink lines above a bad item, plus two flies. Not colour dependent.
export function drawStink(g, x, y, s, t, flies = true) {
  g.lineCap = 'round';
  for (const pass of [0, 1]) {
    g.strokeStyle = pass ? '#8db33a' : '#3d5218'; g.lineWidth = s * (pass ? 0.055 : 0.115); g.beginPath();
    for (let i = -1; i <= 1; i++) {
      const bx = x + i * s * 0.27, by = y - s * (0.62 + (i ? 0 : 0.07));
      for (let k = 0; k <= 8; k++) { const q = k / 8, px = bx + Math.sin(q * 6.5 - t * 9 + i) * s * 0.055, py = by - q * s * 0.36; k ? g.lineTo(px, py) : g.moveTo(px, py); }
    }
    g.stroke();
  }
  if (!flies) return;
  g.fillStyle = '#2b1622';
  for (const k of [0, 1]) { const a = t * (3.4 + k) + k * 2.6; ell(g, x + Math.cos(a) * s * 0.68, y + Math.sin(a * 1.7) * s * 0.4, s * 0.04); g.fill(); }
}

/* ---------- kitchen ---------- */
export function drawCloud(g, x, y, s) {
  g.fillStyle = '#fffaf0'; for (const [a, b, r] of [[0, 0, 0.5], [-0.55, 0.13, 0.36], [0.55, 0.12, 0.38], [0.1, 0.2, 0.42]]) { ell(g, x + a * s, y + b * s, r * s, r * s * 0.8); g.fill(); }
}

export function kitchenLayout(w, h, cx, W, top, counterY) {
  const ww = W * 0.6, wy = top + Math.max(92, h * 0.15), wh = Math.min(W * 0.72, counterY - wy - W * 0.36);
  return { win: { x: cx - ww / 2, y: wy, w: ww, h: wh }, W, cx, counterY };
}

export function drawOutside(g, L) {
  const { x, y, w, h } = L.win, sky = g.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, '#9ed8ee'); sky.addColorStop(1, '#fdeccb'); g.fillStyle = sky; g.fillRect(x - 20, y - 20, w + 40, h + 40);
  ell(g, x + w * 0.76, y + h * 0.27, w * 0.1); ink(g, '#ffe08a');
  g.fillStyle = '#b8dcb4'; g.beginPath(); g.ellipse(x + w * 0.2, y + h * 1.05, w * 0.62, h * 0.38, 0, 0, TAU); g.fill();
  g.fillStyle = '#98cba0'; g.beginPath(); g.ellipse(x + w * 0.88, y + h * 1.1, w * 0.6, h * 0.37, 0, 0, TAU); g.fill();
  for (const [a, b, s] of [[0.16, 0.76, 1], [0.27, 0.79, 0.75], [0.86, 0.8, 0.9]]) { ell(g, x + w * a, y + h * b, w * 0.035 * s, h * 0.15 * s); ink(g, '#6fae84'); }
}

export function drawWall(g, w, h, L) {
  const { win, W, cx, counterY } = L, u = W / 100;
  const wall = g.createLinearGradient(0, 0, 0, counterY); wall.addColorStop(0, '#ffdfae'); wall.addColorStop(0.6, '#ffe9c6'); wall.addColorStop(1, '#f9cfa0');
  g.fillStyle = wall; g.fillRect(0, 0, w, h);
  // wallpaper: faint stripes and dots
  for (let i = Math.floor(-cx / (u * 14)) - 1; cx + i * u * 14 < w; i++) {
    const x = cx + i * u * 14; g.fillStyle = 'rgba(255,250,235,.32)'; g.fillRect(x, 0, u * 7, counterY);
    g.fillStyle = 'rgba(214,140,84,.2)'; for (let y = u * 6; y < counterY; y += u * 14) { ell(g, x + u * 10.5, y, u * 0.8); g.fill(); }
  }
  // tiled splashback behind Stav
  const ty = win.y + win.h + W * 0.13, ts = W * 0.115;
  g.fillStyle = '#f3c39a'; g.fillRect(0, ty, w, counterY - ty + 40);
  for (let r = 0; ty + r * ts < counterY; r++) for (let i = Math.floor(-cx / ts) - 1; cx + i * ts < w; i++) {
    const x = cx + i * ts + (r % 2 ? ts / 2 : 0), n = Math.abs((i * 7 + r * 13) % 5);
    g.fillStyle = ['#fbdcb8', '#f9d5ad', '#fde4c6', '#fbdcb8', '#f7cdaa'][n]; g.beginPath(); g.roundRect(x + 1.5, ty + r * ts + 1.5, ts - 3, ts - 3, 5); g.fill();
    g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(x + 6, ty + r * ts + 5, ts * 0.4, 2);
  }
  g.fillStyle = '#d99058'; g.fillRect(0, ty - u * 2.4, w, u * 2.6); g.fillStyle = '#efb27a'; g.fillRect(0, ty - u * 2.4, w, u);
  // window: frame, hole, bars, sill
  const f = u * 3;
  g.fillStyle = 'rgba(120,60,50,.14)'; g.beginPath(); g.roundRect(win.x - f, win.y - f + u * 2, win.w + f * 2, win.h + f * 2 + u, u * 7); g.fill();
  g.beginPath(); g.roundRect(win.x - f, win.y - f, win.w + f * 2, win.h + f * 2, u * 7); g.lineJoin = 'round'; ink(g, '#fff6e6', '#cf9a6c', u * 0.9);
  g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.roundRect(win.x, win.y, win.w, win.h, u * 4.5); g.fillStyle = '#000'; g.fill(); g.globalCompositeOperation = 'source-over';
  g.beginPath(); g.roundRect(win.x, win.y, win.w, win.h, u * 4.5); g.strokeStyle = '#cf9a6c'; g.lineWidth = u * 0.8; g.stroke();
  g.fillStyle = '#fff6e6'; g.fillRect(cx - u * 1.1, win.y, u * 2.2, win.h); g.fillRect(win.x, win.y + win.h * 0.46, win.w, u * 2.2);
  g.beginPath(); g.roundRect(win.x - u * 6, win.y + win.h + u * 1.5, win.w + u * 12, u * 5, u * 2); ink(g, '#fff6e6', '#cf9a6c', u * 0.8);
  // curtains
  for (const s of [-1, 1]) {
    const ex = s < 0 ? win.x - u * 4 : win.x + win.w + u * 4;
    g.beginPath(); g.moveTo(ex, win.y - u * 4); g.lineTo(ex - s * u * 19, win.y - u * 4); g.quadraticCurveTo(ex - s * u * 13, win.y + win.h * 0.42, ex - s * u * 1.5, win.y + win.h * 0.62);
    g.lineTo(ex, win.y + win.h * 0.98); g.lineTo(ex + s * u * 5, win.y + win.h * 0.98); g.lineTo(ex + s * u * 2, win.y + win.h * 0.6); g.closePath(); ink(g, '#ffa58c', '#d0705a', u * 0.8);
    g.strokeStyle = 'rgba(208,112,90,.45)'; g.lineWidth = u * 0.7; g.beginPath(); g.moveTo(ex - s * u * 6, win.y - u * 2); g.quadraticCurveTo(ex - s * u * 5, win.y + win.h * 0.35, ex, win.y + win.h * 0.55); g.moveTo(ex - s * u * 12, win.y - u * 2); g.quadraticCurveTo(ex - s * u * 9, win.y + win.h * 0.35, ex - s * u, win.y + win.h * 0.57); g.stroke();
  }
  g.beginPath(); g.roundRect(win.x - u * 10, win.y - u * 7, win.w + u * 20, u * 3, u * 1.5); ink(g, '#d99058', '#a5643a', u * 0.6);
  // pot plants on the sill and jars on side shelves
  const pot = (x, y, s, c) => {
    for (let i = -2; i <= 2; i++) { g.save(); g.translate(x, y - s * 0.8); g.rotate(i * 0.42); ell(g, 0, -s * 0.6, s * 0.2, s * 0.58); ink(g, i % 2 ? '#8cc08a' : '#79b17e', '#5b9468', s * 0.06); g.restore(); }
    g.beginPath(); g.moveTo(x - s * 0.55, y - s * 0.9); g.lineTo(x + s * 0.55, y - s * 0.9); g.lineTo(x + s * 0.4, y); g.lineTo(x - s * 0.4, y); g.closePath(); ink(g, c, '#b8694a', s * 0.09);
  };
  pot(win.x + u * 10, win.y + win.h + u * 1.8, u * 8, '#f59a78'); pot(win.x + win.w - u * 8, win.y + win.h + u * 1.8, u * 6.5, '#f3c069');
  const shelf = (x0, x1, y, seed) => {
    if (x1 - x0 < u * 10) return;
    g.fillStyle = 'rgba(120,60,50,.12)'; g.fillRect(x0, y + u * 2, x1 - x0, u * 3);
    g.beginPath(); g.roundRect(x0, y, x1 - x0, u * 2.6, u); ink(g, '#dc9a62', '#a5643a', u * 0.6);
    for (let x = x0 + u * 6, i = seed; x < x1 - u * 4; x += u * 10.5, i++) {
      const jh = u * (9 + (i * 5 % 4) * 1.6), c = ['#f7c86a', '#ff9f86', '#a7d3b1', '#c9a0c0'][i % 4];
      g.beginPath(); g.roundRect(x - u * 4, y - jh, u * 8, jh - u * 0.4, u * 2); ink(g, '#fff4dd', '#c08d68', u * 0.7);
      g.beginPath(); g.roundRect(x - u * 3, y - jh * 0.62, u * 6, jh * 0.52, u * 1.3); ink(g, c); g.beginPath(); g.roundRect(x - u * 3.4, y - jh - u * 1.6, u * 6.8, u * 2.4, u); ink(g, '#d98a5c', '#a5643a', u * 0.5);
    }
  };
  const left = cx - W / 2, right = cx + W / 2;
  for (let n = 0; n < 6; n++) {                       // extra shelves fill wide desktop windows
    shelf(Math.max(-20, left - n * W * 0.62), left - n * W * 0.62 + W * 0.135, win.y + win.h * (n % 2 ? 0.95 : 0.6), n); 
    shelf(right - W * 0.135 + n * W * 0.62, Math.min(w + 20, right + n * W * 0.62 + (n ? W * 0.2 : 40)), win.y + win.h * (n % 2 ? 0.35 : 0.78), n + 2);
  }
  // light falling from the window
  g.save(); g.globalAlpha = 0.16; g.fillStyle = '#fff6d8'; g.beginPath(); g.moveTo(win.x, win.y + win.h); g.lineTo(win.x + win.w, win.y + win.h); g.lineTo(win.x + win.w + W * 0.2, counterY); g.lineTo(win.x - W * 0.2, counterY); g.fill(); g.restore();
}

// Table: wooden edge, then a gingham cloth that fills the thumb zone. y=0 is the back edge of the table top.
export function drawTable(g, w, h, cx, W) {
  const u = W / 100, top = u * 6.5;
  g.fillStyle = 'rgba(94,44,52,.2)'; g.fillRect(0, 0, w, u * 1.2);
  const wood = g.createLinearGradient(0, 0, 0, top); wood.addColorStop(0, '#f6c684'); wood.addColorStop(1, '#e5a55e');
  g.fillStyle = wood; g.fillRect(0, u * 0.8, w, top + u * 4); g.fillStyle = '#a5643a'; g.fillRect(0, u * 0.3, w, u * 0.8);
  g.save(); g.beginPath(); g.rect(0, top, w, h); g.clip();
  g.fillStyle = '#fff3df'; g.fillRect(0, top, w, h); const c = W / 12;
  for (let i = Math.floor(-cx / c) - 1; cx + i * c < w; i++) if (i % 2) { g.fillStyle = 'rgba(255,122,92,.42)'; g.fillRect(cx + i * c, top, c, h); }
  for (let y = top, r = 0; y < h; y += c, r++) if (r % 2) { g.fillStyle = 'rgba(255,122,92,.42)'; g.fillRect(0, y, w, c); }
  const sh = g.createLinearGradient(0, top, 0, h); sh.addColorStop(0, 'rgba(74,37,69,.0)'); sh.addColorStop(1, 'rgba(74,37,69,.2)'); g.fillStyle = sh; g.fillRect(0, top, w, h); g.restore();
  g.beginPath(); g.moveTo(0, top - u); const n = Math.ceil(w / (u * 8)), sw = w / n;                 // scalloped lace edge
  for (let i = 0; i < n; i++) g.arc(sw * (i + 0.5), top - u, sw / 2, Math.PI, 0, true);
  g.closePath(); ink(g, '#fffaf0', '#dc8a6e', u * 0.6);
  g.fillStyle = '#ffb09a'; for (let i = 0; i < n; i++) { ell(g, sw * (i + 0.5), top + u * 0.9, u * 0.85); g.fill(); }
}

export const makeRays = (R, dpr) => sprite(R * 2, R * 2, dpr, (g) => {
  g.translate(R, R); const gr = g.createRadialGradient(0, 0, R * 0.08, 0, 0, R); gr.addColorStop(0, 'rgba(255,214,90,.75)'); gr.addColorStop(1, 'rgba(255,214,90,0)'); g.fillStyle = gr;
  for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, i * TAU / 12, (i + 0.5) * TAU / 12); g.fill(); }
});
export const makeGlow = (R, dpr, rgb) => sprite(R * 2, R * 2, dpr, (g) => {
  const gr = g.createRadialGradient(R, R, 0, R, R, R); gr.addColorStop(0, `rgba(${rgb},.95)`); gr.addColorStop(0.45, `rgba(${rgb},.45)`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(0, 0, R * 2, R * 2);
});
