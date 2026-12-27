// Decides what falls, where and when. Pure logic, no drawing, so it can be tested in Node.
// It first plans a walkable path for the player (waypoints that never need more than `speed`), hangs the good food on it,
// then adds bad items only where they stay clear of that path. x is 0..1 across Stav's range, t is seconds.
import { GOOD, BAD } from './art.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
export const WINDOW = 0.2;                  // bad items keep level().safe away from the path, for this long around landing

export function level(t) {
  const q = clamp((t - 10) / 72, 0, 1), d = q * q * (3 - 2 * q);
  return { d, gap: lerp(1.0, 0.47, d), fall: lerp(2.25, 1.08, d), speed: lerp(0.6, 1.3, d), bad: t < 10 ? 0 : lerp(0.3, 1, d), safe: lerp(0.3, 0.25, d) };
}

export class Director {
  constructor(rng = Math.random) {
    this.rng = rng; this.queue = []; this.path = [{ t: 0, x: 0.5 }]; this.last = { t: 0.35, x: 0.5 };
    this.nextStar = 17; this.nextHeart = 0; this.nextYon = 13; this.lastBad = -9; this.kind = ''; this.count = 0;
  }
  r(a, b) { return a + (b - a) * this.rng(); }
  pick(list) { let k; do k = list[Math.floor(this.rng() * list.length)]; while (list.length > 1 && k === this.kind); return (this.kind = k); }
  at(t) {                                    // planned player position
    const p = this.path; if (t <= p[0].t) return p[0].x;
    for (let i = 1; i < p.length; i++) if (t <= p[i].t) return lerp(p[i - 1].x, p[i].x, (t - p[i - 1].t) / (p[i].t - p[i - 1].t || 1));
    return p[p.length - 1].x;
  }
  go(dt, x) {
    const reach = level(this.last.t).speed * dt;
    this.last = { t: this.last.t + dt, x: clamp(x, Math.max(0, this.last.x - reach), Math.min(1, this.last.x + reach)) };
    this.path.push(this.last); return this.last;
  }
  put(kind, o = {}) {
    const { t, x } = o.at || this.last, n = this.count++, fall = o.fall || Math.min(level(t).fall, t + 0.2, n ? 9 : 1.35);
    this.queue.push({ kind, t, x, fall, spawn: t - fall, from: clamp(x + this.r(-0.16, 0.16), 0, 1), spin: this.r(-1, 1), required: true, ...o });
  }
  step(max, min = 0.12) {                    // a sideways hop, turning back at the edges
    const x = this.last.x; let s = this.rng() < 0.5 ? -1 : 1; const m = this.r(min, max);
    if (x + s * m > 1 || x + s * m < 0) s = -s; return clamp(x + s * m, 0, 1);
  }
  phrase(lives) {
    const L = level(this.last.t), t0 = this.last.t, r = this.rng();
    if (t0 > this.nextYon) {
      this.nextYon = t0 + this.r(21, 28); this.go(L.gap * 1.5 + 0.3, this.r(0.25, 0.75));
      const side = this.last.x > 0.5 ? -1 : 1; this.put('krembo', { yon: side, fall: 1.45, required: false, spin: side }); this.go(L.gap * 0.6, this.last.x); return;
    }
    if (lives < 3 && t0 > this.nextHeart) { this.nextHeart = t0 + this.r(20, 27) + 18 * L.d; this.go(L.gap * 1.1, this.step(0.4)); this.put('heart', { required: false, spin: 0 }); }
    else if (t0 > this.nextStar) { this.nextStar = t0 + this.r(16, 24); this.go(L.gap * 1.1, this.step(0.45, 0.25)); this.put('star', { required: false, spin: 0.3, fall: L.fall * 0.82 }); }
    if (t0 < 5 || r < 0.34) {
      for (let i = 0, n = 3 + (this.rng() * 3 | 0); i < n; i++) { this.go(L.gap * this.r(0.9, 1.12), this.step(t0 < 6 ? 0.3 : 0.75)); this.put(this.pick(GOOD)); }
    } else if (r < 0.5) {                    // column of one food, sometimes with bad stuff raining next to it
      const k = this.pick(GOOD), dt = lerp(0.34, 0.24, L.d); this.go(L.gap, this.step(0.6)); this.put(k, { spin: 0, from: this.last.x });
      for (let i = 0; i < 4; i++) { this.go(dt, this.last.x); this.put(k, { spin: 0, from: this.last.x }); }
    } else if (r < 0.66) {                   // zigzag
      const k = this.pick(GOOD), dt = L.gap * 0.66, m = Math.min(0.42, L.speed * dt * 0.92); let s = this.last.x > 0.5 ? -1 : 1;
      for (let i = 0; i < 6; i++) { this.go(i ? dt : L.gap, this.last.x + s * m); s = -s; this.put(k, { spin: 0.2, from: this.last.x }); }
    } else if (r < 0.82 - 0.14 * L.d || L.bad === 0) {    // diagonal line
      const k = this.pick(GOOD), dt = L.gap * 0.55, s = this.last.x > 0.5 ? -1 : 1, m = Math.min(0.17, L.speed * dt * 0.9);
      for (let i = 0; i < 5; i++) { this.go(i ? dt : L.gap, this.last.x + s * m); this.put(k, { spin: 0.2, from: this.last.x }); }
    } else {                                 // dodge: something nasty lands right where she stands
      const x = this.last.x, s = x > 0.5 ? -1 : 1, need = (L.safe + 0.05) / L.speed;
      this.go(Math.max(L.gap * 0.7, need), x + s * (L.safe + 0.05)); const tb = this.last.t + WINDOW + 0.01;
      this.put(this.pick(BAD), { at: { t: tb, x }, required: false }); this.lastBad = tb; this.go(WINDOW * 2 + 0.02, this.last.x);
      this.go(L.gap * 0.6, this.step(0.3)); this.put(this.pick(GOOD));
    }
    this.decorate(t0, this.last.t, L); this.go(L.gap * 0.45, this.last.x);
  }
  decorate(a, b, L) {                        // bad items beside the path
    for (let t = a + this.r(0.2, 0.5); t < b - WINDOW; t += lerp(0.75, 0.31, L.d) * this.r(0.8, 1.3)) {
      if (t - this.lastBad < 0.28 || this.rng() > L.bad) continue;
      let best = -1, bd = 9;                 // of a few safe spots take the one nearest to her, so it matters
      for (let k = 0; k < 5; k++) {
        const x = this.rng(); let near = 9;
        for (let q = -WINDOW; q <= WINDOW + 0.001; q += WINDOW / 8) near = Math.min(near, Math.abs(this.at(t + q) - x));
        if (near >= L.safe && near < bd) { best = x; bd = near; }
      }
      if (best >= 0) { this.put(this.pick(BAD), { at: { t, x: best }, required: false, from: best }); this.lastBad = t; }
    }
  }
  feast(now, x) {                            // about four seconds of food only, falling along a wide wave
    for (const e of this.queue) {            // treats that were planned but not out yet come right after the feast
      if (e.yon) this.nextYon = now; else if (e.kind === 'heart') this.nextHeart = now; else if (e.kind === 'star') this.nextStar = now + 6;
    }
    this.queue = []; this.path = [{ t: now, x }]; this.last = { t: now + 1.05, x }; this.path.push(this.last);
    let ph = Math.asin(clamp((x - 0.5) / 0.42, -1, 1));
    for (let i = 0; i < 23; i++) {
      ph += 0.45; this.last = { t: this.last.t + 0.18, x: 0.5 + 0.42 * Math.sin(ph) }; this.path.push(this.last);
      this.put(this.pick(GOOD), { fall: 1.05 + (i % 3) * 0.06, required: false, feast: true });
    }
    const end = this.last.t; this.last = { t: end + 0.5, x: this.last.x }; this.path.push(this.last); return end;
  }
  // everything that has to appear by `now`
  take(now, lives) {
    while (this.last.t < now + 4.5) this.phrase(lives);
    while (this.path.length > 2 && this.path[1].t < now - 1) this.path.shift();
    const due = this.queue.filter((e) => e.spawn <= now); if (due.length) this.queue = this.queue.filter((e) => e.spawn > now); return due;
  }
}
