import { clamp, lerp, rng } from './util.js';

export const STEP = 2;
export const LANE = 3.4;
// half = half width of the asphalt, med = half width of the central reservation (0 = you can cross)
export const ZONES = {
  mahalle: { ad: 'Mahalle', lanes: 1, med: 0, park: 2.3, y: 13, hill: 5, curve: 0.0085, v: [22, 33], ref: 9, gap: 46, left: 'apt', right: 'apt' },
  cadde: { ad: 'Cadde', lanes: 2, med: 0, park: 0.5, y: 10, hill: 3, curve: 0.005, v: [28, 42], ref: 10.2, gap: 30, left: 'apt', right: 'apt' },
  sahil: { ad: 'Sahil yolu', lanes: 2, med: 0, park: 0.6, y: 2.4, hill: 0, curve: 0.0045, v: [34, 47], ref: 12.5, gap: 38, left: 'apt', right: 'deniz' },
  otoyol: { ad: 'E-5', lanes: 3, med: 1.3, park: 1.2, y: 15, hill: 3, curve: 0.0022, v: [40, 56], ref: 14, gap: 34, left: 'yol', right: 'yol' },
  kopru: { ad: 'Köprü', lanes: 3, med: 0.6, park: 0.5, y: 27, hill: 0, curve: 0, v: [38, 52], ref: 13.5, gap: 30, left: 'bos', right: 'bos' },
};
const smooth = (arr, win) => {
  const n = arr.length, out = new Float32Array(n), pre = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) pre[i + 1] = pre[i] + arr[i];
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - win), b = Math.min(n, i + win + 1);
    out[i] = (pre[b] - pre[a]) / (b - a);
  }
  return out;
};

export class Route {
  constructor(plan, seed) {
    const r = rng(seed);
    this.seed = seed;
    this.zones = [];
    let s = 0;
    // 60 m of run-up behind the start and 260 m of road after the door
    plan.forEach((p, i) => {
      const len = p.len + (i === 0 ? 60 : 0) + (i === plan.length - 1 ? 260 : 0);
      this.zones.push({ type: p.type, z: ZONES[p.type], a: s, b: s + len });
      s += len;
    });
    this.length = s;
    this.start = 60;
    this.goal = s - 260;
    const n = Math.ceil(s / STEP) + 2;
    const raw = { half: [], med: [], y: [], l: [], r: [], k: [] };
    this.zi = new Uint8Array(n);
    let k = 0, kT = 0, left = 0, hp = r() * 9;
    for (let i = 0, zi = 0; i < n; i++) {
      const sv = i * STEP;
      while (zi < this.zones.length - 1 && sv >= this.zones[zi].b) zi++;
      this.zi[i] = zi;
      const { z, type } = this.zones[zi];
      const half = z.med + z.lanes * LANE + z.park;
      raw.half.push(half);
      raw.med.push(z.med);
      raw.y.push(z.y + z.hill * (Math.sin(sv / 71 + hp) + 0.5 * Math.sin(sv / 33 + hp * 2)));
      raw.r.push(type === 'kopru' ? half + 1.4 : type === 'sahil' ? half + 8 : 120);
      raw.l.push(type === 'kopru' ? half + 1.4 : 120);
      if (left <= 0) {
        left = r.range(50, 150);
        kT = r.chance(0.3) ? 0 : r.range(-1, 1) * z.curve;
        if (sv < 120) kT = 0;
      }
      if (type === 'kopru') kT = 0;
      left -= STEP;
      k = lerp(k, kT, 0.05);
      raw.k.push(k);
    }
    this.half = smooth(raw.half, 12);
    this.med = smooth(raw.med, 8);
    this.y = smooth(smooth(raw.y, 45), 14);
    this.edgeL = smooth(raw.l, 5);
    this.edgeR = smooth(raw.r, 5);
    this.k = smooth(raw.k, 4);
    this.x = new Float32Array(n); this.zc = new Float32Array(n); this.h = new Float32Array(n);
    for (let i = 1; i < n; i++) {
      const h = (this.h[i] = this.h[i - 1] + this.k[i] * STEP);
      this.x[i] = this.x[i - 1] - Math.sin(h) * STEP;
      this.zc[i] = this.zc[i - 1] - Math.cos(h) * STEP;
    }
    this.n = n;
    this.place(r);
  }
  // crossings, bumps, holes, road works, jams
  place(r) {
    this.lights = []; this.bumps = []; this.things = []; this.jams = [];
    for (const z of this.zones) {
      const a = Math.max(z.a + 40, this.start + 90), b = Math.min(z.b - 40, this.goal - 60);
      if (z.type === 'mahalle' || z.type === 'cadde') {
        for (let s = a + r.range(60, 160); s < b - 40; s += r.range(260, 420)) this.lights.push({ s, t: r.range(0, 16) });
      }
      if (z.type === 'mahalle') for (let s = a + r.range(10, 80); s < b; s += r.range(110, 220)) if (this.freeOfLights(s, 24)) this.bumps.push({ s });
      if (z.type !== 'mahalle') for (let s = a + r.range(40, 200); s < b - 120; s += r.range(380, 640)) this.jams.push({ a: s, b: s + r.range(80, 170), v: r.range(4, 14) * (1 / 3.6) });
      const per = { mahalle: 48, cadde: 62, sahil: 80, otoyol: 110, kopru: 200 }[z.type];
      for (let s = a; s < b; s += per * r.range(0.6, 1.5)) {
        if (!this.freeOfLights(s, 22)) continue;
        const lane = r.int(0, z.z.lanes - 1);
        const x = z.z.med + (lane + 0.5) * LANE;
        const t = r();
        if (t < 0.55) this.things.push({ kind: 'cukur', s, x: x + r.range(-1.3, 1.3), r: r.range(0.45, 0.8) });
        else if (t < 0.75 && z.z.lanes > 1) for (let i = 0; i < 5; i++) this.things.push({ kind: 'koni', s: s + i * 4, x: z.z.med + z.z.lanes * LANE - 0.4 - Math.min(i, 3) * 0.75, r: 0.25 });
        else if (z.type !== 'kopru' && z.type !== 'otoyol') this.things.push({ kind: 'dortlu', s, x: z.z.med + (z.z.lanes - 0.5) * LANE + (z.type === 'mahalle' ? 0.7 : 0.5), r: 0 });
      }
    }
  }
  freeOfLights(s, d) { return this.lights.every((l) => Math.abs(l.s - s) > d); }
  at(arr, s) {
    const f = clamp(s / STEP, 0, this.n - 1.001), i = f | 0;
    return arr[i] + (arr[i + 1] - arr[i]) * (f - i);
  }
  zone(s) { return this.zones[this.zi[clamp((s / STEP) | 0, 0, this.n - 1)]]; }
  laneX(s, lane, dir) { return dir * (this.at(this.med, s) + (lane + 0.5) * LANE); }
  // world position of (distance along road, metres right of centre)
  pos(s, x, out) {
    const h = this.at(this.h, s);
    out.x = this.at(this.x, s) + Math.cos(h) * x;
    out.y = this.at(this.y, s);
    out.z = this.at(this.zc, s) - Math.sin(h) * x;
    return h;
  }
  slope(s) { return Math.atan2(this.at(this.y, s + 2) - this.at(this.y, s - 2), 4); }
  refTime() {
    let t = 0;
    for (const z of this.zones) t += Math.max(0, Math.min(z.b, this.goal) - Math.max(z.a, this.start)) / z.z.ref;
    return t + this.lights.length * 2.5;
  }
}
