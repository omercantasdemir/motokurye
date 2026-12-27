import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { STEP, LANE } from './route.js';
import { makeAtlas, facadeRect, duvarRect, shopRect, rectUv, WHITE, FACADE, SHOPS, textPlate, glowTex } from './atlas.js';
import { props } from './models.js';
import { IMG, tex, doku } from './kaplama.js';
import { rng, lerp, lambert, box, merge, bar } from './util.js';

const BLOCK = 160;
const P = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler();

function hale() { // the delivery beam: strong at the ground, gone at the top
  const c = document.createElement('canvas'); c.width = 4; c.height = 128; const g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 128);
  q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.55, 'rgba(255,255,255,.22)'); q.addColorStop(1, 'rgba(255,255,255,.95)'); g.fillStyle = q; g.fillRect(0, 0, 4, 128); return new THREE.CanvasTexture(c);
}
function quad(a, b, c, d, uvA, uvB, col = 1) { // a b lower, c d upper (counter-clockwise from outside)
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
  const [u0, v0] = uvA, [u1, v1] = uvB;
  g.setAttribute('uv', new THREE.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(18).fill(col), 3));
  g.userData.keepUv = true;
  return g;
}
// a wall a-b (bottom, left to right seen from outside), c-d (top), covered with one of the wall drawings
function wall(a, b, c, d, i, nu = 1, nv = 1, col = 1) {
  const R = duvarRect(i), out = [], at = (u, v) => a.map((_, k) => lerp(lerp(a[k], b[k], u), lerp(d[k], c[k], u), v)), [A, B] = rectUv(R);
  for (let x = 0; x < nu; x++) for (let y = 0; y < nv; y++) out.push(quad(at(x / nu, y / nv), at((x + 1) / nu, y / nv), at((x + 1) / nu, (y + 1) / nv), at(x / nu, (y + 1) / nv), A, B, col));
  return out;
}
// front face on x = 0 looking at -X (the road), body behind it
function building(i, floors, W, D, shop, r) {
  const parts = [], fh = 3.05, base = shop >= 0 ? 4 : 0.8, H = base + floors * fh, hw = W / 2;
  const f = facadeRect(i % FACADE);
  if (shop >= 0) {
    const n = Math.round(W / 5);
    for (let k = 0; k < n; k++) {
      const z0 = hw - (k * W) / n, z1 = hw - ((k + 1) * W) / n;
      const [a, b] = rectUv(shopRect((shop + k * 5) % SHOPS));
      parts.push(quad([0, 0, z1], [0, 0, z0], [0, base, z0], [0, base, z1], a, b));
    }
  } else parts.push(...wall([0, 0, -hw], [0, 0, hw], [0, base, hw], [0, base, -hw], 2, Math.round(W / 3)));
  const wn = shop >= 0 ? 3 : 2, wd = Math.round(D / (shop >= 0 ? 5.5 : 3));
  parts.push(...wall([0, 0, hw], [D, 0, hw], [D, base, hw], [0, base, hw], wn, wd), ...wall([D, 0, -hw], [0, 0, -hw], [0, base, -hw], [D, base, -hw], wn, wd), ...wall([D, 0, hw], [D, 0, -hw], [D, base, -hw], [D, base, hw], wn, 2));
  const jut = shop >= 0 && i % 2 === 0 ? 0.8 : 0; // the upper floors lean over the street
  if (jut) parts.push(box(jut, 0.12, W, -jut / 2, base, 0, '#cbbfae'));
  for (let k = 0; k < floors; k++) {
    const y0 = base + k * fh, y1 = y0 + fh, q = k % 4;
    const [a, b] = rectUv(f, 0, 1 - (q + 1) / 4, 1, 1 - q / 4), nw = Math.max(1, Math.round(W / 10.5)), nd = Math.max(1, Math.round(D / 10.5)), L = D + jut;
    for (let c = 0; c < nw; c++) { // four windows per ten metres of wall
      const z0 = hw - (c * W) / nw, z1 = hw - ((c + 1) * W) / nw;
      parts.push(quad([-jut, y0, z1], [-jut, y0, z0], [-jut, y1, z0], [-jut, y1, z1], a, b), quad([D, y0, z0], [D, y0, z1], [D, y1, z1], [D, y1, z0], a, b));
    }
    for (let c = 0; c < nd; c++) {
      const x0 = -jut + (c * L) / nd, x1 = -jut + ((c + 1) * L) / nd;
      parts.push(quad([x0, y0, hw], [x1, y0, hw], [x1, y1, hw], [x0, y1, hw], a, b, 0.93), quad([x1, y0, -hw], [x0, y0, -hw], [x0, y1, -hw], [x1, y1, -hw], a, b, 0.93));
    }
  }
  const D2 = D + jut, cx = (D - jut) / 2;
  if (r.chance(0.6) && floors < 9) { // hipped tile roof with a little eave
    const x0 = -jut - 0.5, x1 = D + 0.5, z0 = -hw - 0.5, z1 = hw + 0.5, y = H, t = H + 2.1, xa = lerp(x0, x1, 0.36), xb = lerp(x0, x1, 0.64), za = lerp(z0, z1, 0.3), zb = lerp(z0, z1, 0.7);
    parts.push(...wall([x0, y, z0], [x0, y, z1], [xa, t, zb], [xa, t, za], 0, 3), ...wall([x1, y, z1], [x1, y, z0], [xb, t, za], [xb, t, zb], 0, 3), ...wall([x0, y, z1], [x1, y, z1], [xb, t, zb], [xa, t, zb], 0, 3), ...wall([x1, y, z0], [x0, y, z0], [xa, t, za], [xb, t, za], 0, 3), ...wall([xa, t, zb], [xb, t, zb], [xb, t, za], [xa, t, za], 0, 1));
    parts.push(box(x1 - x0, 0.14, z1 - z0, (x0 + x1) / 2, y - 0.05, 0, '#e2d8c6'), box(0.7, 1.7, 0.7, lerp(x0, x1, 0.3), H + 1.6, hw * 0.4, '#b9a48c'));
  }
  else {
    parts.push(box(D2, 0.12, W, cx, H + 0.05, 0, '#8f8a82'), box(0.18, 0.6, W, -jut + 0.09, H + 0.3, 0, '#d8d0c2'), box(3, 2.2, 3, D * 0.55, H + 1.1, W * 0.15, '#cfc6b6'));
    for (let k = 0; k < 3; k++) { const z = r.range(-hw + 1, hw - 1), x = r.range(1, D - 2); parts.push(bar([x, H, z], [x, H + 1.1, z], 0.05, '#777', 4), box(0.12, 0.75, 0.75, x - 0.15, H + 1.2, z, '#dcdcd8', [1, 0.6])); }
    parts.push(box(1.4, 0.1, 2, 3, H + 0.9, -W * 0.25, '#2b3f55'), box(0.7, 0.7, 2, 3.9, H + 1.1, -W * 0.25, '#e9e9e4'));
  }
  return merge(parts, WHITE);
}

export class City {
  constructor() {
    const r = rng(34);
    const at = makeAtlas();
    this.bMat = lambert({ map: at.map, emissiveMap: at.emissive, emissive: '#ffffff', emissiveIntensity: 0, flatShading: false });
    this.road = lambert({ map: doku('asfalt'), flatShading: false });
    this.ground = lambert({ side: THREE.DoubleSide });
    this.tas = lambert({ map: doku('kaldirim'), side: THREE.DoubleSide, flatShading: false });
    this.cim = lambert({ map: doku('cim'), side: THREE.DoubleSide, flatShading: false });
    this.yMat = new THREE.MeshLambertMaterial({ map: tex(IMG.yapi), side: THREE.DoubleSide });
    this.pMat = lambert();
    this.mark = new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.lampMat = new THREE.MeshBasicMaterial({ vertexColors: true });
    this.glow = glowTex();
    this.poolMat = new THREE.MeshBasicMaterial({ map: this.glow, color: new THREE.Color('#ffc27a').multiplyScalar(0.62), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: true });
    this.protos = [];
    for (let i = 0; i < 16; i++) { const W = r.pick([11, 12, 13.5, 15]), D = r.range(11, 14); this.protos.push({ W, D, g: building(i, r.int(3, 6), W, D, i, r) }); }
    this.towers = [];
    for (let i = 0; i < 5; i++) { const W = r.range(16, 22), D = r.range(14, 18); this.towers.push({ W, D, g: building(i * 2 + 1, r.int(10, 17), W, D, -1, r) }); }
    const pr = props(); this.pr = pr.G; this.kes = pr.kes; this.kMat = new THREE.MeshLambertMaterial({ map: tex(IMG.kesme), alphaTest: 0.5 });
    this.group = new THREE.Group();
    this.shared = new Set([...this.protos.map((p) => p.g), ...this.towers.map((p) => p.g), ...Object.values(this.pr), ...Object.values(this.kes).flat()]);
    this.lampOn = 0;
  }
  clear() {
    this.group.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
      if (o.geometry && !this.shared.has(o.geometry)) o.geometry.dispose();
      if (o.userData.own) { o.material.map?.dispose(); o.material.dispose(); }
    });
    this.group.clear();
  }
  // queue one instance; they are turned into InstancedMeshes per block at the end
  put(geo, s, x, o = {}) {
    const rt = this.rt, h = rt.pos(s, x, P);
    const b = Math.floor(s / BLOCK), mat = o.mat || this.pMat, key = b + '|' + geo.uuid + '|' + mat.uuid;
    let q = this.queue.get(key);
    if (!q) this.queue.set(key, (q = { geo, mat, m: [], c: [], cast: o.cast !== false }));
    const k = o.scale || 1;
    M.compose(P.setY(P.y + (o.y || 0)), Q.setFromEuler(E.set(0, h + (o.rot || 0), 0)), S.set(k, k * (o.sy || 1), k));
    q.m.push(M.clone());
    q.c.push(new THREE.Color(o.color || '#ffffff'));
  }
  build(rt) {
    this.clear();
    this.rt = rt; this.queue = new Map();
    this.boats = []; this.signals = []; this.yuz = [];
    const r = rng(rt.seed + 9);
    this.surfaces(rt);
    this.crossings(rt, r);
    this.sides(rt, r);
    this.furniture(rt, r);
    for (const z of rt.zones) if (z.type === 'kopru') this.bridge(rt, z);
    this.door(rt);
    for (const q of this.queue.values()) {
      const im = new THREE.InstancedMesh(q.geo, q.mat, q.m.length);
      q.m.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, q.c[i]); });
      im.castShadow = q.cast; im.receiveShadow = q.mat !== this.lampMat && q.mat !== this.poolMat;
      im.computeBoundingSphere();
      this.group.add(im);
    }
    this.queue = null;
  }
  strip(rt, i0, i1, cols, mat, uvs) { // cols(i) -> [[x, y, colour], ...] same count for every i; uvs = [metres across, metres along] of one tile
    const pos = [], col = [], uv = [], idx = [], c = new THREE.Color(); let n = 0;
    for (let i = i0; i <= i1; i++) {
      const pts = cols(i), h = rt.h[i]; n = pts.length;
      for (const [x, y, cc] of pts) {
        pos.push(rt.x[i] + Math.cos(h) * x, rt.y[i] + y, rt.zc[i] - Math.sin(h) * x);
        c.set(cc); col.push(c.r, c.g, c.b);
        if (uvs) uv.push(x / uvs[0], (i * STEP) / uvs[1]);
      }
      if (i > i0) for (let k = 0; k < n - 1; k++) { const a = (i - i0 - 1) * n + k, b = a + n; idx.push(a, a + 1, b + 1, a, b + 1, b); }
    }
    let g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    if (uvs) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; this.group.add(m);
    return m;
  }
  surfaces(rt) {
    const N = 50;
    const T = (i) => rt.zones[rt.zi[i]].type;
    const yan = { mahalle: ['tas', '#cfc4b0', '#a89f8c'], cadde: ['tas', '#d6d0c4', '#aaa498'], sahil: ['tas', '#e6d6b8', '#ffffff'], otoyol: ['cim', '#e6e6c8', '#e6e8cc'], kopru: ['ground', '#9aa0a4', '#8b9094'] };
    for (let i = 0; i < rt.n - 1; ) {
      let e = Math.min(rt.n - 1, i + N); const t = T(i); for (let j = i + 1; j < e; j++) if (T(j) !== t) { e = j; break; } // one kind of pavement per piece
      const [ym, yw, yv] = yan[t], green = t === 'sahil' || t === 'otoyol';
      this.strip(rt, i, e, (j) => { const h = rt.half[j]; return [[-h, 0, '#ffffff'], [0, 0.03, '#ffffff'], [h, 0, '#ffffff']]; }, this.road, [6.4, 9.6]);
      for (const sd of [-1, 1]) {
        const E = (j) => (sd > 0 ? rt.edgeR[j] : rt.edgeL[j]), K = (j) => Math.min(E(j) - 0.2, rt.half[j] + 3.2), yon = (a) => { const o = a.map(([x, y, c]) => [x * sd, y, c]); return sd > 0 ? o : o.reverse(); }, last = t === 'sahil' && sd > 0;
        this.strip(rt, i, e, (j) => { const h = rt.half[j]; return yon([[h, 0, '#b9b4a8'], [h, 0.16, '#d9d4c8'], [h + 0.28, 0.17, '#e4dfd3']]); }, this.ground);
        this.strip(rt, i, e, (j) => yon([[rt.half[j] + 0.28, 0.17, yw], [K(j), 0.18, yw]]), this[ym], ym === 'tas' ? [1.9, 2.85] : ym === 'cim' ? [5, 7.5] : null);
        const vm = green && !last ? 'cim' : ym; // the sea side of the coast road is paved up to the water
        this.strip(rt, i, e, (j) => { const k = K(j), w = Math.max(k + 0.05, Math.min(E(j), k + 40)); return yon([[k, 0.18, '#8d887c'], [k + 0.02, 0.1, '#8d887c'], [k + 0.03, 0.1, last ? yw : yv], [w, 0.1, last ? yw : yv], [Math.max(w, E(j)), 0.1, last ? yw : yv]]); }, this[vm], vm === 'tas' ? [1.9, 2.85] : vm === 'cim' ? [5, 7.5] : null);
        this.strip(rt, i, e, (j) => yon([[E(j), 0.1, '#a79f8e'], [E(j), t === 'kopru' ? -2.2 : -rt.y[j] - 1.5, '#6f6a5e']]), this.ground);
      }
      i = e;
    }
    // painted lines
    const parts = [];
    const line = (s0, s1, x0, x1, w, col) => {
      const n = Math.max(1, Math.round((s1 - s0) / 4)), pos = [], idx = [], c = [], C = new THREE.Color(col);
      for (let k = 0; k <= n; k++) {
        const s = lerp(s0, s1, k / n), x = lerp(x0, x1, k / n);
        for (const q of [-w / 2, w / 2]) { rt.pos(s, x + q, P); pos.push(P.x, P.y + 0.045, P.z); c.push(C.r, C.g, C.b); }
        if (k) { const a = (k - 1) * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
      g.setIndex(idx); g.computeVertexNormals(); parts.push(g);
    };
    this.line = line; this.lineParts = parts;
    for (const z of rt.zones) for (let s = z.a; s < z.b - 4; s += 8) {
      if (!rt.freeOfLights(s + 2, 11)) continue;
      const med = rt.at(rt.med, s), n = z.z.lanes;
      if (z.z.med === 0) { line(s, s + (n > 1 ? 8 : 4), n > 1 ? -0.12 : 0, n > 1 ? -0.12 : 0, 0.12, '#f4f1e6'); if (n > 1) line(s, s + 8, 0.12, 0.12, 0.12, '#f4f1e6'); }
      else for (const q of [-1, 1]) line(s, s + 8, q * (med + 0.15), q * (med + 0.15), 0.13, '#f4d35e');
      for (let l = 1; l < n; l++) for (const q of [-1, 1]) line(s, s + 3.6, q * (med + l * LANE), q * (med + l * LANE), 0.13, '#f4f1e6');
      if (z.type !== 'mahalle') for (const q of [-1, 1]) line(s, s + 8, q * (med + n * LANE), q * (med + n * LANE), 0.13, '#f4f1e6');
    }
    // central barrier
    for (const z of rt.zones) if (z.z.med > 0.3) {
      const a = Math.ceil((z.a + 14) / STEP), b = Math.floor((z.b - 14) / STEP);
      for (let i = a; i < b; i += N) this.strip(rt, i, Math.min(b, i + N), () => [[-0.32, 0, '#b7b9b6'], [-0.12, 0.35, '#c6c8c5'], [-0.08, 0.95, '#d5d7d3'], [0.08, 0.95, '#d5d7d3'], [0.12, 0.35, '#c6c8c5'], [0.32, 0, '#b7b9b6']], this.ground);
    }
  }
  crossings(rt, r) {
    for (const l of rt.lights) {
      const h = rt.at(rt.half, l.s);
      for (const sd of [-1, 1]) {
        this.line(l.s - 8.4 * sd, l.s - 8 * sd, sd * h * 0.5, sd * h * 0.5, h * 0.96, '#f4f1e6');
        for (let x = 0.5; x < h - 0.3; x += 1.1) this.line(l.s - 6.8 * sd, l.s - 4 * sd, sd * x, sd * x, 0.55, '#f4f1e6');
      }
      // side street
      const g = new THREE.PlaneGeometry(120, 7.4); g.rotateX(-Math.PI / 2);
      g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(12).fill(1), 3));
      const a = g.attributes.uv; for (let i = 0; i < 4; i++) a.setXY(i, a.getY(i) * 1.15, a.getX(i) * 12.5);
      for (const sd of [-1, 1]) {
        const m = new THREE.Mesh(g, this.road); const hd = rt.pos(l.s, sd * (h + 59.5), P);
        m.position.copy(P); m.position.y += 0.22; m.rotation.y = hd; m.receiveShadow = true; this.group.add(m);
      }
      const sig = { l, red: [], yellow: [], green: [] };
      for (const sd of [-1, 1]) {
        const G = new THREE.Group(), hd = rt.pos(l.s - sd * 8, sd * (h + 0.7), P);
        G.position.copy(P); G.rotation.y = hd + (sd > 0 ? 0 : Math.PI);
        G.add(new THREE.Mesh(merge([bar([0, 0, 0], [0, 5.4, 0], 0.08, '#3d4246'), bar([0, 5.4, 0], [-3.6, 5.6, 0], 0.06, '#3d4246'), box(0.42, 1.2, 0.3, -3.6, 5.2, 0, '#202326'), box(0.36, 1.05, 0.26, 0, 3.1, 0, '#202326')]), this.pMat));
        const dot = (y, c, list) => { for (const [x, yy, k] of [[-3.6, 5.2 + y * 0.36, 0.14], [0, 3.1 + y * 0.32, 0.12]]) { const m = new THREE.Mesh(new THREE.CircleGeometry(k, 10), new THREE.MeshBasicMaterial({ color: c })); m.position.set(x, yy, 0.16); m.userData = { own: true, on: new THREE.Color(c) }; G.add(m); list.push(m); } };
        dot(1, '#ff2d1f', sig.red); dot(0, '#ffc21a', sig.yellow); dot(-1, '#2be36b', sig.green);
        this.group.add(G);
      }
      this.signals.push(sig);
    }
    const g = mergeGeometries(this.lineParts, false);
    const m = new THREE.Mesh(g, this.mark); m.receiveShadow = true; this.group.add(m);
    this.lineParts.forEach((q) => q.dispose()); this.lineParts = null;
  }
  setSignal(sig, st) { // 0 green 1 yellow 2 red
    [['green', 0], ['yellow', 1], ['red', 2]].forEach(([k, v]) => sig[k].forEach((m) => m.material.color.copy(m.userData.on).multiplyScalar(st === v ? 1 : 0.12)));
  }
  sides(rt, r) {
    const tint = ['#ffffff', '#fff3e2', '#f3f6ff', '#ffe9dc', '#eef7ea', '#fff8d8', '#f0e6e0'];
    let cami = 1;
    for (const sd of [-1, 1]) {
      let last = -1;
      for (let s = 6; s < rt.length - 8; ) {
        const z = rt.zone(s), kind = sd < 0 ? z.z.left : z.z.right, h = rt.at(rt.half, s), ed = rt.at(sd > 0 ? rt.edgeR : rt.edgeL, s);
        const rot = sd > 0 ? 0 : Math.PI;
        if (kind === 'apt' && ed > 60) {
          let k; do k = r.int(0, this.protos.length - 1); while (k === last); last = k;
          const p = this.protos[k], c = s + p.W / 2;
          if (!rt.freeOfLights(c, p.W / 2 + 4.6)) { s += 2.5; continue; }
          if (Math.min(rt.at(sd > 0 ? rt.edgeR : rt.edgeL, s + p.W + 6), rt.at(rt.half, s) + 60) < 40) { s += 6; continue; }
          this.put(p.g, c, sd * (Math.max(h, rt.at(rt.half, s + p.W)) + 3.3 + (k % 2 ? 0 : 0.9)), { mat: this.bMat, rot, color: r.pick(tint), sy: r.range(0.94, 1.08), y: -0.1 });
          if (r.chance(0.55)) {
            const x = sd * (h + r.range(24, 34));
            const t = r();
            if (t < 0.62) this.put(r.pick(this.protos).g, c, x, { mat: this.bMat, rot, color: r.pick(tint), sy: r.range(1.05, 1.5), y: -0.1 });
            else if (t < 0.8) this.put(r.pick(this.towers).g, c, x + sd * 10, { mat: this.bMat, rot, color: r.pick(tint), y: -0.1 });
          }
          s += p.W + (r.chance(0.2) ? r.range(2, 7) : 0.3);
          if (cami-- === 0 && z.type !== 'otoyol') { // a small square with a mosque
            const cs = s + 15;
            if (rt.freeOfLights(cs, 26) && z.b - cs > 30) {
              this.put(this.pr.cami, cs, sd * (h + 16.5), { rot, mat: this.yMat, scale: 1.08 });
              for (const q of [-14.5, -12, 12, 14.5]) this.put(this.kes.selvi, cs + q, sd * (h + 5), { mat: this.kMat, scale: r.range(0.7, 0.95) });
              s += 32;
            }
            cami = r.int(14, 24);
          }
        } else if (kind === 'yol' && ed > 60) {
          this.put(this.kes[r.pick(['agac', 'cam', 'agac', 'selvi', 'erguvan'])], s, sd * (h + r.range(4.5, 9)), { mat: this.kMat, scale: r.range(0.8, 1.35), rot: r() * 6 });
          if (r.chance(0.4)) this.put(r.pick(r.chance(0.5) ? this.towers : this.protos).g, s, sd * (h + r.range(20, 48)), { mat: this.bMat, rot, color: r.pick(tint), sy: r.range(1, 1.3), y: -0.1 });
          s += r.range(7, 15);
        } else if (kind === 'deniz') {
          if (r.chance(0.75)) this.put(this.kes[r.pick(['palmiye', 'cam', 'palmiye', 'erguvan'])], s, sd * (h + 5.4), { mat: this.kMat, scale: r.range(0.8, 1.1), rot: r() * 6 });
          s += r.range(9, 16);
        } else s += 8;
      }
    }
    // the Galata tower looks over the roofs of the old streets
    for (const z of rt.zones) if (z.type === 'mahalle' || z.type === 'cadde') for (let s = z.a + 330; s < z.b - 60; s += 900) this.dik('galata', s, r.chance(0.5) ? 46 : -46, rt.at(rt.y, s) - 3);
    // sea life
    for (const z of rt.zones) if (z.type === 'sahil' || z.type === 'kopru') {
      for (let s = z.a; s < z.b; s += 170) {
        // along the shore, or straight under the middle of the bridge: never towards the road
        const m = new THREE.Mesh(this.pr.vapur, this.yMat), alt = z.type === 'kopru', dir = r.chance(0.5) ? 1 : -1;
        if (alt && (s < z.a + (z.b - z.a) * 0.3 || s > z.a + (z.b - z.a) * 0.6)) continue;
        m.userData = { rt, alt, dir, s: s + r.range(0, 90), x: alt ? r.range(-220, 220) : r.range(110, 230), a: z.a, b: z.b }; this.group.add(m); this.boats.push(m); this.sail(m, 0);
      }
      if (z.type === 'sahil') this.dik('kizkulesi', (z.a + z.b) / 2, 125, -1);
    }
  }
  dik(ad, s, x, y) { // a landmark picture that always turns to the camera
    const m = new THREE.Mesh(this.kes[ad], this.kMat); this.rt.pos(s, x, P); m.position.set(P.x, y, P.z); this.group.add(m); this.yuz.push(m);
  }
  sail(m, d) {
    const u = m.userData, q = u.dir * d;
    if (u.alt) { u.x += q; if (Math.abs(u.x) > 260) u.x = -260 * Math.sign(u.x); } else { u.s += q; if (u.s < u.a) u.s = u.b; else if (u.s > u.b) u.s = u.a; }
    const h = u.rt.pos(u.s, u.x, P); m.position.x = P.x; m.position.z = P.z; m.rotation.y = h + (u.alt ? -Math.PI / 2 : 0) + (u.dir < 0 ? Math.PI : 0);
  }
  furniture(rt, r) {
    const G = this.pr, pool = new THREE.PlaneGeometry(22, 26); pool.rotateX(-Math.PI / 2);
    pool.setAttribute('color', new THREE.Float32BufferAttribute(new Array(12).fill(1), 3));
    let q = 0;
    for (let s = 18; s < rt.length - 20; s += 34, q++) {
      const h = rt.at(rt.half, s), z = rt.zone(s);
      for (const sd of z.z.lanes > 1 ? [-1, 1] : [q % 2 ? 1 : -1]) {
        if (!rt.freeOfLights(s, 6)) continue;
        const rot = sd > 0 ? 0 : Math.PI, x = sd * (h + 0.45);
        this.put(G.lamba, s, x, { rot }); this.put(G.lambaIsik, s, x, { rot, mat: this.lampMat, cast: false });
        this.put(pool, s, sd * (h - 1.5), { mat: this.poolMat, y: 0.07, cast: false });
      }
    }
    for (let s = 70; s < rt.length - 40; s += r.range(6, 15)) {
      const z = rt.zone(s), t = r(), sd = r.chance(0.55) ? 1 : -1, h = rt.at(rt.half, s), rot = sd > 0 ? 0 : Math.PI;
      if (z.type === 'otoyol' || z.type === 'kopru' || !rt.freeOfLights(s, 9)) continue;
      if (rt.bos && Math.abs(s - rt.bos) < 14) continue; // the menu camera stands here
      const sea = z.type === 'sahil' && sd > 0;
      if (t < 0.45) { const n = r.int(1, 3); for (let k = 0; k < n; k++) this.put(r.pick(this.kes.insanlar), s + k * 0.9, sd * (h + r.range(1.2, 2.8)), { mat: this.kMat, rot: r.range(-0.45, 0.45), scale: r.range(0.94, 1.05) }); }
      else if (t < 0.52) this.put(this.kes.cop, s, sd * (h + 1.2), { mat: this.kMat, rot: r.range(-0.4, 0.4) });
      else if (t < 0.58) for (const q of [0, 2.2]) this.put(this.kes.masa, s + q, sd * (h + 2.2), { mat: this.kMat, rot: r.range(-0.5, 0.5) });
      else if (t < 0.61) this.put(this.kes.simit, s, sd * (h + 1.7), { mat: this.kMat, rot: r.range(-0.35, 0.35) });
      else if (t < 0.64) this.put(this.kes.bank, s, sd * (h + 2), { mat: this.kMat, rot: sd * 0.6 });
      else if (t < 0.7) { const kd = r.chance(0.65); this.put(kd ? this.kes.kedi : this.kes.kopek, s, sd * (h + r.range(0.6, 2.6)), { mat: this.kMat, rot: r.range(-0.4, 0.4), color: kd ? r.pick(['#ffffff', '#ffffff', '#c9c9cf', '#8b8b92']) : '#ffffff' }); }
      else if (t < 0.75 && z.type !== 'mahalle') { this.put(G.durak, s, sd * (h + 1.7), { rot }); this.put(this.kes.durak, s, sd * (h + 2.3), { mat: this.kMat, rot: Math.PI / 2 }); }
      else if (t < 0.9 && !sea) this.put(r.chance(0.8) ? this.kes.agac : this.kes.erguvan, s, sd * (h + 1.1), { mat: this.kMat, scale: r.range(0.6, 0.85), rot: r() * 6 });
    }
    // speed bumps
    for (const b of rt.bumps) { const h = rt.at(rt.half, b.s); for (let k = -Math.floor(h); k < h; k++) this.line2 ||= 0, this.put(this.bumpGeo ||= this.share(merge([box(1, 0.1, 0.55, 0.5, 0.05, 0, '#ffffff', [1, 0.5])])), b.s, k, { color: (k & 1) ? '#f2c21a' : '#2a2a2c', cast: false }); }
    // holes and cones
    const hole = this.holeGeo ||= this.share(merge([(() => { const g = new THREE.CircleGeometry(1, 9); g.rotateX(-Math.PI / 2); g.translate(0, 0.055, 0); const n = g.attributes.position; for (let i = 1; i < n.count; i++) { const f = 0.8 + 0.35 * Math.abs(Math.sin(i * 2.3)); n.setX(i, n.getX(i) * f); n.setZ(i, n.getZ(i) * f); } n.setXYZ(n.count - 1, n.getX(1), n.getY(1), n.getZ(1)); const c = new Float32Array(n.count * 3); for (let i = 0; i < n.count; i++) c.set(i ? [0.2, 0.19, 0.18] : [0.03, 0.03, 0.035], i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g.toNonIndexed(); })()]));
    for (const t of rt.things) {
      if (t.kind === 'cukur') this.put(hole, t.s, t.x, { scale: t.r, cast: false, rot: t.s });
      if (t.kind === 'koni') this.put(this.kes.koni, t.s, t.x, { mat: this.kMat });
    }
    // E-5 gantries and footbridges
    const signs = [['KADIKÖY', 'ÜSKÜDAR ↑'], ['ÜMRANİYE ↗', 'ATAŞEHİR ↑'], ['KÖPRÜ ↑', 'BEŞİKTAŞ'], ['HAVALİMANI ↑', 'PENDİK ↗']];
    for (const z of rt.zones) if (z.type === 'otoyol') for (let s = z.a + 90, k = r.int(0, 3); s < z.b - 60; s += 230, k++) {
      const h = rt.at(rt.half, s), g = new THREE.Group(), hd = rt.pos(s, 0, P); g.position.copy(P); g.rotation.y = hd;
      if (k % 2) g.add(new THREE.Mesh(merge([box(h * 2 + 9, 0.5, 2.6, 0, 6, 0, '#9da3a6'), box(h * 2 + 9, 1.1, 0.08, 0, 6.8, 1.3, '#d9793a'), box(h * 2 + 9, 1.1, 0.08, 0, 6.8, -1.3, '#d9793a'), box(0.8, 6, 1.6, h + 3, 3, 0, '#8d9396'), box(0.8, 6, 1.6, -h - 3, 3, 0, '#8d9396'), box(0.7, 6, 0.7, 0, 3, 0, '#8d9396')]), this.pMat));
      else {
        g.add(new THREE.Mesh(merge([bar([h + 1, 0, 0], [h + 1, 7.6, 0], 0.16, '#7b8287'), bar([0, 0, 0], [0, 7.6, 0], 0.16, '#7b8287'), bar([0, 7, 0], [h + 1, 7, 0], 0.12, '#7b8287'), bar([0, 7.6, 0], [h + 1, 7.6, 0], 0.12, '#7b8287')]), this.pMat));
        const sg = signs[(k >> 1) % signs.length];
        sg.forEach((tx, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.9), new THREE.MeshLambertMaterial({ map: textPlate([tx], 460, 190, '#0b6b3a', '#ffffff'), emissive: '#1a3a28', side: THREE.DoubleSide })); m.userData.own = true; m.position.set(h * (0.3 + i * 0.44), 7.3, 0.16); g.add(m); });
      }
      g.traverse((o) => { o.castShadow = o.receiveShadow = true; });
      this.group.add(g);
    }
  }
  share(g) { this.shared.add(g); return g; }
  bridge(rt, z) {
    const L = z.b - z.a, t1 = z.a + L * 0.2, t2 = z.b - L * 0.2, W = rt.at(rt.half, (z.a + z.b) / 2) + 0.9, parts = [], top = 46;
    const add = (s, fn) => { const h = rt.pos(s, 0, P); const m = new THREE.Matrix4().makeRotationY(h).setPosition(P); for (const g of fn()) { g.applyMatrix4(m); parts.push(g); } };
    const C = '#aeb6ba';
    for (const s of [t1, t2]) add(s, () => [-1, 1].flatMap((q) => [box(1.9, top + 27, 2.4, q * W, top / 2 - 13, 0, C, [0.8, 0.8])]).concat([box(W * 2, 2, 1.8, 0, top - 3, 0, C), box(W * 2, 2, 1.8, 0, top * 0.55, 0, C), box(W * 2, 1.6, 2, 0, -2.6, 0, C)]));
    const cable = (s) => { // height above the deck
      const mid = (t1 + t2) / 2, hw = (t2 - t1) / 2;
      if (s >= t1 && s <= t2) return 3 + (top - 3) * ((s - mid) / hw) ** 2;
      const e = s < t1 ? (s - z.a) / (t1 - z.a) : (z.b - s) / (z.b - t2);
      return 1 + (top - 1) * e ** 1.35;
    };
    const p = (s, q, y) => { rt.pos(s, q * W, P); return [P.x, P.y + y, P.z]; };
    for (const q of [-1, 1]) for (let s = z.a; s < z.b - 7; s += 8) {
      parts.push(bar(p(s, q, cable(s)), p(s + 8, q, cable(s + 8)), 0.27, '#c8ced1', 5));
      if (cable(s) > 2) parts.push(bar(p(s, q, 0), p(s, q, cable(s)), 0.05, '#d5dadd', 4));
      parts.push(bar(p(s, q, 1.15), p(s + 8, q, 1.15), 0.06, '#d9dee0', 4), bar(p(s, q, 0), p(s, q, 1.15), 0.05, '#c8ced1', 4));
    }
    const m = new THREE.Mesh(mergeGeometries(parts), this.pMat); m.castShadow = true; m.receiveShadow = true; this.group.add(m);
  }
  door(rt) { // where the package goes
    const h = rt.at(rt.half, rt.goal), g = new THREE.Group(), hd = rt.pos(rt.goal, h - 1.6, P);
    g.position.copy(P); g.rotation.y = hd;
    this.beamMat ||= new THREE.MeshBasicMaterial({ color: '#ffd21f', map: hale(), transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, fog: false });
    this.padMat ||= new THREE.MeshBasicMaterial({ color: '#ffd21f', transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
    const b = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 30, 20, 1, true), this.beamMat); b.position.y = 15;
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 14), this.padMat); pad.rotation.x = -Math.PI / 2; pad.position.y = 0.08;
    const who = new THREE.Mesh(this.kes.insanlar[rt.seed % 12], this.kMat); who.position.set(2.7, 0.16, 0);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1), new THREE.MeshBasicMaterial({ map: textPlate(['TESLİMAT'], 260, 100, '#ffd21f', '#1c1c1c'), side: THREE.DoubleSide })); sg.userData.own = true; sg.position.set(2.7, 3, 0);
    g.add(b, pad, who, sg); this.group.add(g); this.who = who;
  }
}
