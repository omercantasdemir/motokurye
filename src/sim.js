import { clamp, damp, rng, lerp } from './util.js';
import { LANE } from './route.js';
import { VMAX, BIKES } from './data.js';

const PL = 0.95; // half size of the bike
export const CYCLE = 24;
export const lightState = (l, t) => { const c = (t + l.t) % CYCLE; return c < 13 ? 0 : c < 15 ? 1 : 2; };

// Everything that happens on the road, without any drawing. `ev` collects events for sound and screen.
export class Ride {
  constructor(rt, o, types) {
    this.b = BIKES[o.bike || 'duldul']; this.w = this.b.w; this.rt = rt; this.o = o; this.types = types; this.r = rng(rt.seed + 5);
    this.up = o.up; this.rain = !!o.rain; this.kind = o.kind || 'normal';
    this.bag = Object.entries(types).flatMap(([k, t]) => new Array(Math.round(t.n * 2)).fill(k));
    this.p = { s: rt.start, x: rt.laneX(rt.start, rt.zone(rt.start).z.lanes - 1, 1), v: 0, vx: 0, y: 0, vy: 0, lean: 0, down: 0, inv: 0, hp: o.hp ?? 100, boost: 0, boosting: 0, side: 1 };
    this.t = 0;
    this.limit = Math.round(rt.refTime() * (this.kind === 'acil' ? 0.8 : 0.94) * Math.max(0.86, 1.06 - o.day * 0.02) + 8);
    this.left = this.limit; this.temp = 100; this.whole = 100;
    this.combo = 0; this.comboT = 0; this.best = 0; this.style = 0; this.makas = 0; this.falls = 0; this.fines = 0; this.horn = 0; this.top = 0;
    this.cars = []; this.cross = []; this.ev = []; this.done = null; this.id = 1;
    this.statics = rt.things.filter((t) => t.kind === 'dortlu').map((t) => ({ ...t, type: this.r.pick(['beyaz', 'gri', 'siyah', 'toros']), id: this.id++ })).map((t) => ({ ...t, L: types[t.type].L, W: types[t.type].W, v: 0 }));
    this.loose = rt.things.filter((t) => t.kind !== 'dortlu').map((t) => ({ ...t }));
    this.bumps = rt.bumps.map((b) => ({ ...b }));
    this.lights = rt.lights.map((l) => ({ ...l, ref: l, next: 0 }));
    for (const dir of [1, -1]) for (let l = 0; l < 3; l++) { let s = this.p.s + (dir > 0 ? 26 : 40) + this.r.range(0, 30); while (s < this.p.s + 330) { this.spawn(dir, l, s); s += this.gap(s, dir); } }
    this.clean();
  }
  emit(k, d) { this.ev.push({ k, ...d }); }
  jam(s) { return this.rt.jams.find((j) => s > j.a && s < j.b); }
  gap(s, dir) { const z = this.rt.zone(s), j = dir > 0 && this.jam(s); return (j ? this.r.range(8.5, 13) : z.z.gap * this.r.range(0.65, 1.9) * Math.max(0.72, 1.12 - this.o.day * 0.03)) + 4; }
  spawn(dir, lane, s) {
    const z = this.rt.zone(s);
    if (lane >= z.z.lanes || s > this.rt.length - 15 || s < 5) return null;
    let k; do k = this.r.pick(this.bag); while (this.types[k].wide && (z.type === 'mahalle' || lane !== z.z.lanes - 1));
    const T = this.types[k];
    if (this.cars.some((c) => c.dir === dir && c.lane === lane && Math.abs(c.s - s) < (c.L + T.L) / 2 + 2.5)) return null;
    const j = dir > 0 && this.jam(s), vT = this.r.range(...z.z.v) / 3.6 * (lane === 0 && z.z.lanes > 1 ? 1.12 : 1);
    const c = { id: this.id++, type: k, dir, lane, s, x: this.rt.laneX(s, lane, dir), v: j ? j.v : vT, f: this.r.range(0.88, 1.12), L: T.L, W: T.W, off: 0, brake: false, blink: 0, wait: 0, stopIn: T.stops ? this.r.range(4, 18) : 1e9, think: this.r.range(1, 5), rel: null, honk: 0 };
    this.cars.push(c); return c;
  }
  clean() { const s = this.p.s; this.cars = this.cars.filter((c) => !c.dead && c.s > s - 95 && c.s < s + 390 && c.s > 3 && c.s < this.rt.length - 3); }

  step(dt, inp) {
    if (this.done) return;
    this.t += dt; this.left -= dt; this.horn = Math.max(0, this.horn - dt);
    this.player(dt, inp);
    this.traffic(dt);
    this.crossing(dt);
    this.hits(dt);
    this.guests(dt);
    const p = this.p;
    if (this.kind === 'sicak') this.temp = Math.max(0, this.temp - dt * (100 / (this.limit * 1.75)) * (1 - this.up.canta * 0.17) * (this.rain ? 1.2 : 1));
    if (this.comboT > 0 && (this.comboT -= dt) <= 0) this.combo = 0;
    const h = this.rt.at(this.rt.half, p.s);
    this.toGo = this.rt.goal - p.s;
    this.atDoor = Math.abs(this.toGo) < 7 && p.x > h - 3.6;
    if (this.atDoor && Math.abs(p.v) < 1.2 && !p.down) this.finish('teslim');
    else if (p.hp <= 0 && !p.down) this.finish('ariza');
    else if (this.left < -45 || this.whole <= 0) this.finish(this.whole <= 0 ? 'ezildi' : 'gec');
  }
  room() { // stand up behind, not under, whatever is stopped here
    const p = this.p;
    for (let i = 0; i < 6; i++) {
      const c = [...this.cars, ...this.statics].find((o) => Math.abs(o.x - p.x) < o.W / 2 + 0.6 && o.s - p.s > -o.L / 2 - 1.2 && o.s - p.s < o.L / 2 + 5);
      if (!c) return;
      p.s = Math.max(14, c.s - c.L / 2 - 6);
    }
  }
  finish(k) { this.done = k; this.emit('bitti', { why: k }); }

  player(dt, inp) {
    const p = this.p, rt = this.rt, z = rt.zone(p.s);
    p.inv = Math.max(0, p.inv - dt);
    if (p.down > 0) {
      p.v = damp(p.v, 0, 2.2, dt); p.s += p.v * dt; p.down -= dt;
      if (p.down <= 0) { p.down = 0; p.v = 0; p.vx = 0; p.inv = 2.4; const h = rt.at(rt.half, p.s); p.x = h - 0.9; p.side = 1; this.room(); this.emit('kalk'); }
      return;
    }
    const wet = this.rain ? 0.62 + this.up.lastik * 0.1 : 1;
    if (inp.boost && p.boost > 0.05 && p.v > 4) { p.boosting = 1; p.boost = Math.max(0, p.boost - dt / 3.2); } else p.boosting = 0;
    const vm = (VMAX[this.up.motor] / 3.6) * this.b.v * (p.boosting ? 1.24 : 1) * (p.hp < 30 ? 0.86 : 1);
    let a = -1.1 - 0.02 * p.v;
    if (inp.gas) a = this.b.a * (5.4 + this.up.motor * 0.9 + (p.boosting ? 4.5 : 0)) * Math.max(-1, 1 - (p.v / vm) ** 1.7) * Math.min(1, inp.gas);
    if (inp.brake) a = p.v > 0.15 ? -(8.4 + this.up.fren * 1.7) * (this.rain ? 0.72 + this.up.lastik * 0.07 : 1) * inp.brake : -1.6;
    a -= 9.8 * Math.sin(rt.slope(p.s)) * 0.3;
    if (!inp.gas && !inp.brake && Math.abs(p.v) < 0.4) { a = 0; p.v = 0; }
    p.v = clamp(p.v + a * dt, inp.brake ? -2.4 : Math.min(0, p.v), 60);
    p.braking = !!inp.brake && p.v > 0.2;
    const air = p.y > 0.02;
    const agil = (2.6 + Math.min(Math.abs(p.v), 17) * 0.34 + this.up.lastik * 0.35) * this.b.agil;
    const want = inp.steer * agil * clamp(Math.abs(p.v) / 3, 0.3, 1);
    if (!air) p.vx = damp(p.vx, want, (6.5 + this.up.lastik * 0.8) * wet, dt);
    const k = rt.at(rt.k, p.s);
    p.x += (p.vx + k * p.v * p.v * 0.11 / wet) * dt;
    p.s = clamp(p.s + p.v * dt, 12, rt.length - 12);
    this.top = Math.max(this.top, p.v * 3.6);
    p.lean = damp(p.lean, clamp(p.vx * 0.075 - k * p.v * p.v * 0.1, -0.75, 0.75), 9, dt);
    // up and down
    p.vy -= 9.8 * dt; p.y += p.vy * dt;
    if (p.y <= 0) { if (p.vy < -2.2) { this.shake(-p.vy * 1.6); this.emit('konma', { g: -p.vy }); } p.y = 0; p.vy = 0; }
    // kerbs and the central barrier
    const h = rt.at(rt.half, p.s) - 0.45;
    p.kerb = false;
    if (Math.abs(p.x) > h) {
      p.kerb = true;
      if (p.v > 9) p.v = damp(p.v, 9, 2.2, dt);
      if (p.v > 2) this.shake(dt * 3.2, true);
      const m = h + (z.type === 'kopru' ? 0.2 : 1.7);
      if (Math.abs(p.x) > m) { p.x = Math.sign(p.x) * m; if (Math.abs(p.vx) > 4 && !p.inv) this.fall('duvar', 9); p.vx = 0; }
    }
    if (z.z.med > 0.3 && p.s > z.a + 14 && p.s < z.b - 14) {
      const m = 0.38 + this.w;
      if (p.x * p.side < m) { p.x = p.side * m; if (p.vx * p.side < -3.4 && p.v > 8 && !p.inv) this.fall('bariyer', 9); else if (p.v > 6) this.emit('surt'); p.vx = 0; p.v *= 1 - dt * 0.6; }
    } else if (p.x) p.side = Math.sign(p.x);
    if (inp.horn && this.horn <= 0) {
      this.horn = 1.3; this.emit('korna');
      for (const c of this.cars) if (c.dir > 0 && c.s > p.s && c.s < p.s + 32 && Math.abs(c.x - p.x) < 2) { c.think = 0; c.move = 1; c.f = Math.min(1.35, c.f + 0.12); c.wait = Math.min(c.wait, 0.4); }
    }
    this.surface(dt);
  }
  shake(n, soft) {
    const f = { kirilgan: 2.1, sicak: 0.9, acil: 0.35, normal: 0.6 }[this.kind] * (1 - this.up.amortisor * 0.2) * this.b.sar;
    this.whole = Math.max(0, this.whole - n * f);
    if (!soft) this.emit('sarsinti', { n });
  }
  surface() {
    const p = this.p; if (p.y > 0.12 || p.down) return;
    for (const b of this.bumps) if (!b.hit && Math.abs(b.s - p.s) < 0.6) {
      b.hit = 1; const kmh = p.v * 3.6;
      if (kmh > 27) { p.vy = Math.min(4.6, p.v * 0.21); this.shake((kmh - 27) * 0.16); this.emit('kasis', { kmh }); }
    } else if (b.hit && Math.abs(b.s - p.s) > 4) b.hit = 0;
    for (const o of this.loose) {
      if (o.hit) continue;
      const ds = Math.abs(o.s - p.s); if (ds > 2) continue;
      const dx = Math.abs(o.x - p.x);
      if (o.kind === 'cukur' && ds < o.r + 0.25 && dx < o.r + 0.12) { o.hit = 1; if (p.v > 3) { this.shake(2 + p.v * 0.24); p.vy = 1.1; p.hp -= 1.5 * this.b.k; this.emit('cukur'); } }
      if (o.kind === 'koni' && ds < 0.9 && dx < 0.55) { o.hit = 1; p.v *= 0.82; this.shake(1.5); this.emit('koni', { o }); }
    }
  }
  fall(why, dmg) {
    const p = this.p; if (p.inv > 0 || p.down > 0) return;
    p.down = 2.1; p.vx = 0; p.y = 0; p.vy = 0; p.hp = Math.max(0, p.hp - (dmg + p.v * 0.6) * this.b.k); p.v *= 0.55; p.boosting = 0;
    this.whole = Math.max(0, this.whole - { kirilgan: 30, sicak: 16, acil: 4, normal: 9 }[this.kind] * (1 - this.up.amortisor * 0.12));
    this.combo = 0; this.comboT = 0; this.falls++; this.emit('dustu', { why });
  }

  traffic(dt) {
    const p = this.p, rt = this.rt;
    // keep the road populated
    if ((this.spawnT = (this.spawnT || 0) - dt) <= 0) {
      this.spawnT = 0.35; this.clean();
      for (const dir of [1, -1]) for (let l = 0; l < 3; l++) {
        let far = -1, near = 1e9;
        for (const c of this.cars) if (c.dir === dir && c.lane === l) { far = Math.max(far, c.s); near = Math.min(near, c.s); }
        if (far < p.s + 300) this.spawn(dir, l, Math.max(far + this.gap(p.s + 280, dir), p.s + 250));
        if (dir > 0 && near > p.s - 25 && p.v < 9 && this.r.chance(0.12)) this.spawn(1, l, p.s - 80);
      }
    }
    for (const c of this.cars) {
      const z = rt.zone(c.s), n = z.z.lanes;
      if (c.lane >= n) { c.lane = n - 1; }
      const j = c.dir > 0 && this.jam(c.s);
      let vT = lerp(z.z.v[0], z.z.v[1], 0.5) / 3.6 * c.f * (c.lane === 0 && n > 1 ? 1.1 : 1);
      if (j) vT = Math.min(vT, j.v * c.f);
      if (this.rain) vT *= 0.9;
      // closest thing in front
      let gap = 1e9, lv = 0, stat = false;
      const see = (s, L, v, x, W) => { const g = (s - c.s) * c.dir - (L + c.L) / 2; if ((s - c.s) * c.dir > 0 && g < gap && Math.abs(x - c.x) < (W + c.W) / 2 + 0.1) { gap = g; lv = v; return true; } return false; };
      for (const o of this.cars) if (o !== c && o.dir === c.dir && Math.abs(o.s - c.s) < 60) see(o.s, o.L, o.v, o.x, o.W);
      if (c.dir > 0 && !(p.inv > 0 && p.s - c.s < 4)) see(p.s, 1.9, p.down ? 0 : p.v, p.x, 0.5);
      const goalX = rt.laneX(c.s, c.lane, c.dir);
      for (const o of this.statics) if (Math.abs(o.s - c.s) < 60 && c.dir > 0) {
        const going = n > 1 && Math.abs(o.x - goalX) > (o.W + c.W) / 2 + 0.1; // already steering clear of it
        if (!(going && (o.s - c.s) > (o.L + c.L) / 2 + 0.8) && see(o.s, o.L, 0, o.x, o.W)) stat = true;
      }
      for (const l of this.lights) {
        const st = lightState(l, this.t); if (st === 0) continue;
        const g = (l.s - c.dir * 9.6 - c.s) * c.dir - c.L / 2;
        if (g > -1 && g < gap && !(st === 1 && g < c.v * 0.9)) { gap = Math.max(0, g); lv = 0; }
      }
      // lane changes, minibuses pulling over
      c.think -= dt;
      const swerve = stat && gap < 45;
      if (c.dir > 0 && (c.think <= 0 || (swerve && !c.blinkT)) && n > 1) {
        c.think = this.r.range(2.5, 7);
        if (swerve || c.move || (gap < 16 && lv < vT * 0.8) || this.r.chance(0.12)) {
          const to = c.move && c.lane < n - 1 ? c.lane + 1 : c.lane === 0 ? 1 : c.lane === n - 1 ? n - 2 : c.lane + (this.r.chance(0.5) ? 1 : -1);
          const tx = rt.laneX(c.s, to, 1);
          const free = this.cars.every((o) => o === c || o.dir < 0 || Math.abs(o.s - c.s) > (o.L + c.L) / 2 + 3.5 || Math.abs(o.x - tx) > 2.2) && !(Math.abs(p.s - c.s) < c.L / 2 + 4 && Math.abs(p.x - tx) < 2);
          if (free) { c.blink = Math.sign(to - c.lane); c.blinkT = 0.8; c.to = to; }
        }
        c.move = 0;
      }
      if (c.blinkT > 0 && (c.blinkT -= dt) <= 0 && c.to != null) { c.lane = Math.min(c.to, n - 1); c.to = null; }
      if (c.stopIn < 1e8 && c.dir > 0 && z.type !== 'kopru' && z.type !== 'otoyol') {
        if ((c.stopIn -= dt) <= 0 && c.wait <= 0 && c.lane === n - 1 && rt.freeOfLights(c.s + 14, 12)) { c.wait = this.r.range(2.5, 4.5); c.stopIn = this.r.range(12, 26); c.blink = 1; c.pull = 1; }
      }
      if (c.pull) { vT = 0; if (c.v < 0.3 && (c.wait -= dt) <= 0) { c.pull = 0; c.blink = 0; } }
      let a = (vT - c.v) * 0.9;
      const safe = 2.2 + c.v * 0.9;
      if (gap < safe + Math.max(0, c.v - lv) * 1.6) a = Math.min(a, ((lv - c.v) * 1.5) + (gap - safe) * 0.7);
      if (gap < 1.2 && !(stat && n === 1)) a = -12;
      a = clamp(a, -9, 2.6);
      c.v = Math.max(0, c.v + a * dt); c.brake = a < -1.2 || c.v < 0.4;
      c.s += c.v * c.dir * dt;
      let tx = rt.laneX(c.s, c.lane, c.dir) + (c.pull ? z.z.park * 0.55 * c.dir : 0);
      if (swerve && n === 1 && gap < 26) tx -= 2.0;
      const dx = clamp(tx - c.x, -2.2 * dt, 2.2 * dt) * clamp(c.v / 2.5, 0.3, 1);
      c.x += dx; c.yaw = damp(c.yaw || 0, dt ? clamp(dx / dt / Math.max(5, c.v), -0.2, 0.2) : 0, 6, dt);
      if (!c.blinkT && !c.pull && Math.abs(tx - c.x) < 0.2) c.blink = 0;
      if (c.dir > 0 && gap < 3 && lv < 1 && Math.abs(p.s - c.s) < 12 && p.s > c.s && Math.abs(p.x - c.x) < 1.5 && (c.honk -= dt) <= 0) { c.honk = 4; this.emit('kizgin', { s: c.s }); }
    }
  }
  // the parked CG and the yellow Pilder that wants to race
  guests(dt) {
    const p = this.p, rt = this.rt;
    if (this.o.cg && this.cg === undefined) {
      const z = rt.zones.find((q) => (q.type === 'mahalle' || q.type === 'cadde') && Math.min(q.b, rt.goal) - Math.max(q.a, rt.start) > 260);
      this.cg = null;
      if (z) for (let s = Math.max(z.a, rt.start) + 170; s < Math.min(z.b, rt.goal) - 40; s += 9) if (rt.freeOfLights(s, 16)) { this.cg = { s, found: false }; break; }
    }
    if (this.cg && !this.cg.found && this.horn > 1.2 && Math.abs(this.cg.s - p.s) < 16) { this.cg.found = true; this.emit('cg'); }
    if (this.o.rival && !this.rivalDone) {
      if (!this.rv) {
        const z = rt.zones.find((q) => (q.type === 'otoyol' || q.type === 'kopru') && p.s > q.a + 40 && p.s < q.a + 140);
        if (z && p.v > 6 && !p.down) { this.rv = { s: p.s - 14, v: p.v + 3, x: z.z.med + LANE * 2, z, end: Math.min(z.b - 40, rt.goal - 80), t: 0, lane: 2 }; this.emit('rival'); }
      } else {
        const q = this.rv; q.t += dt;
        const vm = (VMAX[this.up.motor] / 3.6) * this.b.v, d = q.s - p.s;
        const want = vm * (d > 45 ? 0.66 : d > 12 ? 0.86 : d < -40 ? 1.08 : 0.97) + Math.sin(q.t * 0.7) * 1.2;
        q.v = damp(q.v, q.over ? vm * (q.won ? 0.6 : 1.5) : want, 1.1, dt); q.s += q.v * dt;
        if ((q.sw = (q.sw ?? 3) - dt) < 0) { q.sw = this.r.range(2, 5); q.lane = q.lane === 1 ? 2 : 1; }
        const tx = rt.at(rt.med, q.s) + LANE * q.lane, dx = clamp(tx - q.x, -3 * dt, 3 * dt); q.x += dx; q.lean = damp(q.lean || 0, (dx / dt) * 0.09, 6, dt);
        if (!q.over && Math.max(p.s, q.s) > q.end) { q.over = true; q.won = p.s > q.s; this.emit(q.won ? 'rivalwin' : 'rivallose'); q.t = 0; }
        if (q.over && q.t > 9) { this.rivalDone = true; this.rv = null; }
      }
    }
  }
  crossing(dt) {
    const p = this.p;
    for (const l of this.lights) {
      const st = lightState(l, this.t);
      if (Math.abs(l.s - p.s) < 260 && st === 2 && (l.next -= dt) <= 0) {
        l.next = this.r.range(1.4, 3.4);
        const c = (this.t + l.t) % CYCLE; if (c > 16 && c < CYCLE - 3.2) { const dir = this.r.chance(0.5) ? 1 : -1, k = this.r.pick(['beyaz', 'gri', 'taksi', 'kirmizi', 'lacivert', 'toros']); this.cross.push({ id: this.id++, type: k, l, dir, x: -dir * 52, s: l.s + dir * 1.7, v: this.r.range(8, 11), L: this.types[k].W, W: this.types[k].L }); }
      }
      // ran a red light
      if (!l.done && p.s > l.s - 8 && p.s < l.s + 6) { l.done = 1; if (st === 2 && p.v > 1) { this.fines += 60; this.emit('eds'); } }
      if (l.done && p.s < l.s - 12) l.done = 0;
    }
    for (const c of this.cross) c.x += c.v * c.dir * dt;
    this.cross = this.cross.filter((c) => Math.abs(c.x) < 56);
  }
  hits() {
    const p = this.p; if (p.down) return;
    for (const list of [this.cars, this.statics, this.cross]) for (const c of list) {
      const ds = c.s - p.s; if (Math.abs(ds) > 14) { c.rel = null; continue; }
      const dx = c.x - p.x, ox = c.W / 2 + this.w - Math.abs(dx), os = c.L / 2 + PL - Math.abs(ds);
      const cv = list === this.cross ? 0 : c.v * (c.dir || 1), rv = p.v - cv;
      if (ox > 0 && os > 0 && p.y < 1.1) {
        if (p.inv > 0) continue;
        if (list === this.cross) { this.fall('yan', 16); return; }
        if (ox < 0.3 && os > 0.35) { // brushed along the side
          p.x -= Math.sign(dx) * ox; p.vx = -Math.sign(dx) * 2.2; if (this.t - (this.rub || -9) > 0.7) { this.rub = this.t; p.hp -= 2.5 * this.b.k; this.shake(2.5); this.emit('surttu'); } p.v *= 0.98; this.combo = 0; c.grazed = 1; continue;
        }
        if (Math.abs(rv) > 5) { this.fall(c.dir < 0 ? 'kafa' : 'arkadan', 9 + Math.abs(rv) * 0.7); c.v = 0; return; }
        p.s -= Math.sign(ds) * os; if (ds > 0) p.v = Math.min(p.v, Math.max(0, cv - 0.5)); if (this.t - (this.bump || -9) > 0.6) this.emit('tampon'); this.bump = this.t;
      } else if (c.rel != null && Math.sign(ds) !== Math.sign(c.rel) && list !== this.cross) {
        const gap = -ox;
        if (gap > 0 && gap < 0.95 && Math.abs(rv) > 3.5 && !c.grazed && p.v > 5) {
          const on = c.dir < 0; this.combo++; this.comboT = 4.2; this.makas++; this.best = Math.max(this.best, this.combo);
          const pay = Math.round((0.6 + (0.95 - gap) + (on ? 1.2 : 0)) * Math.min(2.5, 1 + this.combo * 0.06));
          this.style += pay; p.boost = Math.min(1, p.boost + 0.09 + (on ? 0.07 : 0) + (0.95 - gap) * 0.08);
          this.emit('makas', { on, gap, pay, combo: this.combo, side: Math.sign(dx) });
        }
        c.grazed = 0;
      }
      c.rel = ds;
    }
  }
  result(pay) {
    const ok = this.done === 'teslim', late = Math.max(0, -this.left);
    const tScore = clamp(1 - late / 30, 0, 1), q = Math.min(this.kind === 'sicak' ? clamp((this.temp - 5) / 45, 0, 1) : 1, clamp(this.whole / 75, 0, 1));
    const stars = ok ? clamp(Math.round(1 + tScore * 2 + q * 2), 1, 5) : 0;
    const base = ok ? Math.round(pay * (late > 0 ? 0.75 : 1)) : 0;
    const tip = ok ? Math.round(pay * [0, 0, 0.03, 0.08, 0.17, 0.3][stars] + Math.max(0, this.left) * 0.5) : 0;
    const style = ok ? this.style : 0;
    return { ok, why: this.done, stars, base, tip, style, fines: this.fines, total: base + tip + style - this.fines, left: this.left, temp: this.temp, whole: this.whole, makas: this.makas, best: this.best, falls: this.falls, top: this.top, hp: this.p.hp };
  }
}
