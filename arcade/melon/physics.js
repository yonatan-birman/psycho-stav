// Circle physics: sequential impulses with warm starting, speculative contacts,
// a separate position pass (so pushing overlaps apart never adds speed), and island sleep.
export const GRAVITY = 1700;
const MU = 0.38, BOUNCE = 0.16, BOUNCE_MIN = 140, SLOP = 0.25, MARGIN = 2, MAX_V = 1500;
const VEL_ITERS = 10, POS_ITERS = 5, SLEEP_V = 7, SLEEP_T = 0.45;

export class World {
  constructor(width, floor) { this.w = width; this.floor = floor; this.balls = []; this.contacts = []; this.cache = new Map(); this.id = 1; this.onHit = null; }

  add(x, y, r, extra) {
    const b = { id: this.id++, x, y, r, vx: 0, vy: 0, a: 0, w: 0, im: 0, ii: 0, rest: 0, asleep: false, ...extra };
    this.setRadius(b, r); this.balls.push(b); return b;
  }
  // Mass grows slower than area: keeps big-on-small stacks stiff.
  setRadius(b, r) { b.r = r; const m = Math.pow(r / 20, 1.4); b.im = 1 / m; b.ii = 1 / (0.5 * m * r * r); }
  remove(b) { const i = this.balls.indexOf(b); if (i >= 0) this.balls.splice(i, 1); }
  wake() { for (const b of this.balls) { b.asleep = false; b.rest = 0; } }
  clear() { this.balls.length = 0; this.contacts.length = 0; this.cache.clear(); }

  collect() {
    const { balls, w, floor } = this, out = [], old = this.cache;
    const push = (a, b, key, nx, ny, sep) => {
      const o = old.get(key);
      out.push({ a, b, key, nx, ny, sep, jn: o ? o.jn : 0, jt: o ? o.jt : 0, fresh: !o, target: 0, y: b ? Math.max(a.y, b.y) : a.y + 1e4 });
    };
    for (let i = 0; i < balls.length; i++) {
      const a = balls[i];
      // walls are contacts with b = null; the normal points from the wall into a
      if (a.y + a.r > floor - MARGIN) push(a, null, -a.id * 4, 0, -1, floor - a.y - a.r);
      if (a.x - a.r < MARGIN) push(a, null, -a.id * 4 - 1, 1, 0, a.x - a.r);
      if (a.x + a.r > w - MARGIN) push(a, null, -a.id * 4 - 2, -1, 0, w - a.x - a.r);
      for (let j = i + 1; j < balls.length; j++) {
        const b = balls[j], dx = a.x - b.x, dy = a.y - b.y, s = a.r + b.r + MARGIN;
        if (dx > s || dx < -s || dy > s || dy < -s) continue;
        const d2 = dx * dx + dy * dy;
        if (d2 >= s * s) continue;
        const d = Math.sqrt(d2);
        const nx = d > 1e-6 ? dx / d : 0, ny = d > 1e-6 ? dy / d : -1;
        push(a, b, a.id * 1048576 + b.id, nx, ny, d - a.r - b.r);
      }
    }
    out.sort((p, q) => q.y - p.y || p.key - q.key);     // bottom up converges faster in piles
    this.contacts = out;
    old.clear();
    for (const c of out) old.set(c.key, c);
    return out;
  }

  step(h) {
    const { balls } = this, cs = this.collect();
    // a moving neighbour, or lost support, wakes a sleeper
    for (const c of cs) {
      if (!c.b || c.a.asleep === c.b.asleep) continue;
      const s = c.a.asleep ? c.a : c.b, m = c.a.asleep ? c.b : c.a;
      if (c.sep < 0.5 && (Math.hypot(m.vx, m.vy) > 14 || m.rest === 0)) { s.asleep = false; s.rest = 0; }
    }
    for (const b of balls) {
      if (b.asleep) { b.vx = b.vy = b.w = 0; continue; }
      b.vy += GRAVITY * h;
      const k = 1 - 0.12 * h; b.vx *= k; b.vy *= k;
      const v = Math.hypot(b.vx, b.vy); if (v > MAX_V) { b.vx *= MAX_V / v; b.vy *= MAX_V / v; }
    }
    // prepare
    for (const c of cs) {
      const { a, b, nx, ny } = c;
      c.ia = a.asleep ? 0 : a.im; c.ja = a.asleep ? 0 : a.ii;
      c.ib = !b || b.asleep ? 0 : b.im; c.jb = !b || b.asleep ? 0 : b.ii;
      c.skip = c.ia + c.ib === 0;
      if (c.skip) continue;
      c.mn = 1 / (c.ia + c.ib);
      c.mt = 1 / (c.ia + c.ib + c.ja * a.r * a.r + (b ? c.jb * b.r * b.r : 0));
      const vn = (a.vx - (b ? b.vx : 0)) * nx + (a.vy - (b ? b.vy : 0)) * ny;
      c.target = -Math.max(0, c.sep) / h;
      if (vn < -BOUNCE_MIN && c.sep < 1 - vn * h * 0.5 && !c.hit && c.fresh) c.bounce = -vn * BOUNCE;
      if (c.fresh && vn < -60 && this.onHit) this.onHit(a, b, -vn, nx, ny);
      if (c.sep > 0.5) { c.jn = c.jt = 0; }
      this.apply(c, c.jn, c.jt);
    }
    for (let it = 0; it < VEL_ITERS; it++) for (const c of cs) {
      if (c.skip) continue;
      const { a, b, nx, ny } = c, tx = -ny, ty = nx;
      const bvx = b ? b.vx : 0, bvy = b ? b.vy : 0, bw = b ? b.w * b.r : 0;
      // friction first, then the normal, so non-penetration has the last word
      const vt = (a.vx - bvx) * tx + (a.vy - bvy) * ty - a.w * a.r - bw;
      const lim = MU * c.jn, jt = Math.max(-lim, Math.min(lim, c.jt - vt * c.mt)), dt = jt - c.jt; c.jt = jt;
      this.apply(c, 0, dt);
      const vn = (a.vx - (b ? b.vx : 0)) * nx + (a.vy - (b ? b.vy : 0)) * ny;
      const jn = Math.max(0, c.jn - (vn - (c.sep > 0 ? c.target : 0)) * c.mn), dn = jn - c.jn; c.jn = jn;
      this.apply(c, dn, 0);
    }
    for (const c of cs) {                               // bounce, once, after the pile is solved
      if (!c.bounce || c.jn <= 0) continue;
      const { a, b, nx, ny } = c, vn = (a.vx - (b ? b.vx : 0)) * nx + (a.vy - (b ? b.vy : 0)) * ny;
      if (vn < c.bounce) { const j = (c.bounce - vn) * c.mn; c.jn += j; this.apply(c, j, 0); }
    }
    for (const b of balls) {
      if (b.asleep) continue;
      b.x += b.vx * h; b.y += b.vy * h; b.a += b.w * h;
    }
    for (const c of cs) if (!c.skip && c.jn > 0) {      // rolling resistance
      c.a.w *= 1 - 1.6 * h; if (c.b) c.b.w *= 1 - 1.6 * h;
    }
    this.separate(cs);
    this.sleep(cs, h);
  }

  apply(c, jn, jt) {
    const { a, b, nx, ny } = c, px = nx * jn - ny * jt, py = ny * jn + nx * jt;
    a.vx += px * c.ia; a.vy += py * c.ia; a.w -= jt * a.r * c.ja;
    if (b) { b.vx -= px * c.ib; b.vy -= py * c.ib; b.w -= jt * b.r * c.jb; }
  }

  separate(cs) {
    for (let it = 0; it < POS_ITERS; it++) {
      let worst = 0;
      for (const c of cs) {
        if (c.skip) continue;
        const { a, b } = c; let nx = c.nx, ny = c.ny, sep;
        if (b) {
          const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy);
          if (d > 1e-6) { nx = dx / d; ny = dy / d; }
          sep = d - a.r - b.r;
        } else sep = nx > 0 ? a.x - a.r : nx < 0 ? this.w - a.x - a.r : this.floor - a.y - a.r;
        if (sep > -SLOP) continue;
        worst = Math.min(worst, sep);
        const p = Math.min(3, -(sep + SLOP) * (b ? 0.35 : 0.8)) * c.mn;
        a.x += nx * p * c.ia; a.y += ny * p * c.ia;
        if (b) { b.x -= nx * p * c.ib; b.y -= ny * p * c.ib; }
      }
      if (worst > -SLOP * 2) break;
    }
    for (const b of this.balls) {                       // the glass never gives, whatever is squeezed against it
      if (b.asleep) continue;
      b.x = Math.max(b.r - 0.5, Math.min(this.w - b.r + 0.5, b.x)); b.y = Math.min(b.y, this.floor - b.r + 0.5);
    }
  }

  // Touching balls fall asleep together, so a pile never freezes half way.
  sleep(cs, h) {
    const root = new Map(), find = (b) => { let r = b; while (root.has(r)) r = root.get(r); return r; };
    for (const b of this.balls) {
      if (b.asleep) continue;
      if (Math.hypot(b.vx, b.vy) < SLEEP_V && Math.abs(b.w * b.r) < SLEEP_V) b.rest += h; else b.rest = 0;
    }
    for (const c of cs) if (c.b && c.sep < 0.5) { const p = find(c.a), q = find(c.b); if (p !== q) root.set(p, q); }
    const min = new Map();
    for (const b of this.balls) { const r = find(b); min.set(r, Math.min(min.get(r) ?? 9, b.asleep ? 9 : b.rest)); }
    for (const b of this.balls) if (!b.asleep && min.get(find(b)) > SLEEP_T) { b.asleep = true; b.vx = b.vy = b.w = 0; }
  }

  // Pairs close enough to count as touching.
  touching(gap = 0.6) { return this.contacts.filter((c) => c.b && Math.hypot(c.a.x - c.b.x, c.a.y - c.b.y) < c.a.r + c.b.r + gap); }
}
