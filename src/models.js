import * as THREE from 'three';
import * as K from './kaplama.js';
import { box, cyl, ball, bar, merge, lambert, paint } from './util.js';

const TYRE = '#242427', GLASS = '#24343f', CHROME = '#b9bec2';
const wheel = (x, y, z, r, w) => [cyl(r, r, w, x, y, z, TYRE, 12, [0, 0, Math.PI / 2]), cyl(r * 0.55, r * 0.55, w + 0.02, x, y, z, '#8f959a', 8, [0, 0, Math.PI / 2])];

// Vehicles look along -Z: a textured body plus light patches, all made from the drawings
const SAYI = { taksi: { n: 5 }, sedan: { n: 5 }, hatch: { n: 4 }, kirmizi: { n: 2 }, lacivert: { n: 2 }, siyah: { n: 2 }, toros: { n: 2 }, dolmus: { n: 4, stops: 1 }, kamyonet: { n: 2 }, otobus: { n: 1.4, wide: 1 } };
export function vehicles() {
  const V = {};
  for (const [k, o] of Object.entries(SAYI)) {
    const j = K.ARAC[k], it = (q, d) => q.map((p) => [p[0], p[1], p[2] + d]);
    V[k] = { ...o, body: K.geo(j), lights: K.yama(j.far, '#fff6d8'), brake: K.yama(j.stop, '#ff2a1a'), blink: [0, 1].map((s) => K.yama([it(j.far[s], -0.01), it(j.stop[s], 0.01)], '#ffffff')), L: j.L, W: j.w, H: j.H, lampY: j.far[0][4][1], tailY: j.stop[0][4][1] };
  }
  return V;
}

// ---- The three bikes. Origin on the ground under the middle; they look along -Z.
export const RENK = { siyah: '#2b2d33', gri: '#d6d8da', kirmizi: '#b8231c', mavi: '#1e5fa8', yesil: '#2f7d4f', turuncu: '#e4672e', beyaz: '#f2f0ea', sari: '#f5c211' };

export function bike(kind = 'duldul', color = null) {
  const J = K.MOTOR[kind], root = new THREE.Group(), lean = new THREE.Group(), rider = new THREE.Group(), map = K.tex(K.boyali(color)), m = new THREE.MeshLambertMaterial({ map });
  root.add(lean); lean.add(rider); rider.add(new THREE.Mesh(K.geo(J.g), m));
  const hg = K.geo(J.b); hg.translate(0, -J.boy, -J.basz);
  const head = new THREE.Mesh(hg, m); head.position.set(0, J.boy, J.basz); rider.add(head);
  const k = J.kutu, bag = new THREE.Mesh(K.kutuGeo(k), m); bag.position.set(0, (k.y0 + k.y1) / 2, (k.z0 + k.z1) / 2); lean.add(bag);
  const bos = new THREE.Mesh(K.geo(K.MOTOR[kind + '_bos'].g), m); bos.visible = false; lean.add(bos); // without the rider, for the garage
  root.traverse((q) => { if (q.isMesh) q.castShadow = true; });
  const lamp = new THREE.Mesh(K.yama([J.far], '#fff3cf'), new THREE.MeshBasicMaterial({ color: '#fff', vertexColors: true, transparent: true, opacity: 0.8 })), tail = new THREE.Mesh(K.yama([J.stop], '#ff2a1a'), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  lean.add(lamp, tail);
  const setColor = (hex) => { map.image = K.boyali(hex); map.needsUpdate = true; };
  return { root, lean, rider, bos, head, bag, lamp, tail, setColor, kind, stop: J.stop[4], egzoz: J.L / 2 };
}
export const parkedCG = () => K.geo(K.MOTOR.cg_bos.g); // waits by the tea house
export function rakip() {
  const J = K.MOTOR.rakip, m = new THREE.MeshLambertMaterial({ map: K.tex(K.IMG.motor) }), g = new THREE.Group();
  for (const q of [J.g, J.b]) { const e = new THREE.Mesh(K.geo(q), m); e.castShadow = true; g.add(e); }
  return g;
}

export function props() {
  const G = {};
  G.lamba = merge([cyl(0.06, 0.1, 6.6, 0, 3.3, 0, '#6d7378', 6), bar([0, 6.5, 0], [-1.7, 6.9, 0], 0.045, '#6d7378', 5), box(0.6, 0.1, 0.24, -1.9, 6.9, 0, '#c9ccce')]);
  G.lambaIsik = merge([box(0.5, 0.05, 0.2, -1.9, 6.83, 0, '#ffd9a0')]);
  G.durak = merge([box(0.08, 2.5, 0.08, -0.6, 1.25, -1.8, '#4b5257'), box(0.08, 2.5, 0.08, -0.6, 1.25, 1.8, '#4b5257'), box(1.7, 0.1, 4, 0, 2.5, 0, '#c8202f'), box(0.05, 1.7, 3.6, 0.6, 1.4, 0, '#9fc2cc'), box(0.4, 0.07, 2.6, 0.35, 0.55, 0, '#8a5a33')]);
  G.cop = merge([box(1.1, 0.95, 1.5, 0, 0.6, 0, '#3f6f4a', [1.1, 1.05]), box(1.25, 0.1, 1.65, 0, 1.1, 0, '#2f5638')]);
  G.masa = merge([cyl(0.35, 0.35, 0.05, 0, 0.7, 0, '#c0392b', 8), cyl(0.04, 0.04, 0.7, 0, 0.35, 0, '#555', 5), box(0.35, 0.45, 0.35, 0.65, 0.23, 0, '#7a4a21'), box(0.35, 0.45, 0.35, -0.65, 0.23, 0.1, '#7a4a21')]);
  G.koni = merge([cyl(0.04, 0.19, 0.62, 0, 0.34, 0, '#ff5a1f', 8), cyl(0.1, 0.13, 0.14, 0, 0.38, 0, '#fff', 8), box(0.42, 0.05, 0.42, 0, 0.03, 0, '#ff5a1f')]);
  G.minare = merge([cyl(0.9, 1.1, 18, 0, 9, 0, '#e8e1cf', 10), cyl(1.35, 1.0, 0.9, 0, 15, 0, '#ddd4be', 10), cyl(0.05, 0.95, 4.2, 0, 20, 0, '#5a6b73', 10), ball(0.18, 0, 22.3, 0, '#d9b24a')]);
  const dome = (r, x, y, z) => { const g = new THREE.SphereGeometry(r, 14, 6, 0, 6.2832, 0, Math.PI / 2); g.translate(x, y, z); return paint(g, '#6f8189'); };
  G.cami = merge([box(17, 8, 17, 0, 4, 0, '#e8e1cf'), box(12, 3, 12, 0, 9.2, 0, '#e3dbc6'), dome(6.6, 0, 10.6, 0), dome(2.6, 7, 8, 7), dome(2.6, -7, 8, 7), dome(2.6, 7, 8, -7), dome(2.6, -7, 8, -7), cyl(0.05, 0.12, 2, 0, 18, 0, '#d9b24a', 5), ...[-5, -1.7, 1.7, 5].flatMap((x) => [box(1.3, 3, 0.2, x, 3.2, 8.55, '#4a6a7c'), box(1.3, 3, 0.2, x, 3.2, -8.55, '#4a6a7c'), box(0.2, 3, 1.3, 8.55, 3.2, x, '#4a6a7c'), box(0.2, 3, 1.3, -8.55, 3.2, x, '#4a6a7c')])]);
  G.kule = merge([cyl(4.4, 4.9, 24, 0, 12, 0, '#cdb793', 14), cyl(5.3, 4.8, 2.2, 0, 24.6, 0, '#b9a27d', 14), cyl(4.3, 4.3, 3.2, 0, 27, 0, '#cdb793', 14), cyl(0.15, 5.1, 7.5, 0, 32.2, 0, '#56666e', 14), cyl(0.05, 0.1, 2, 0, 36.5, 0, '#d9b24a', 5)]);
  G.vapur = merge([box(7, 2.4, 34, 0, 1, 0, '#f2f0e8', [1, 1.08]), box(7.1, 0.7, 34.5, 0, 0.6, 0, '#1d3557'), box(6, 2.2, 24, 0, 3.3, 0.5, '#f7f5ee'), box(6.05, 0.9, 22, 0, 3.4, 0.5, GLASS), box(4.6, 1.8, 12, 0, 5.2, -2, '#f7f5ee'), box(4.65, 0.7, 11, 0, 5.4, -2, GLASS), cyl(1, 1.2, 3.6, 0, 7.2, 3, '#f0b90b', 10), cyl(1.05, 1.05, 0.8, 0, 8.7, 3, '#222', 10)]);
  G.kizkulesi = merge([cyl(15, 17, 3, 0, 0.6, 0, '#8d8574', 12), box(12, 6, 9, -1, 5, 0, '#e9e0cb'), box(12.6, 1.6, 9.6, -1, 8.6, 0, '#a5482f', [0.5, 0.3]), box(6, 13, 6, 4, 8, 0, '#ece4d0'), cyl(2.6, 3, 3, 4, 16, 0, '#ddd3bb', 8), cyl(0.1, 2.9, 4.4, 4, 19.6, 0, '#56666e', 8)]);
  G.yali = merge([box(11, 7, 12, 0, 3.5, 0, '#a63d2f'), box(12, 2.4, 13, 0, 8.2, 0, '#7e3a26', [0.45, 0.45]), ...[-3.6, 0, 3.6].flatMap((z) => [box(0.1, 1.5, 1.1, 5.53, 2, z, '#f3ead6'), box(0.1, 1.5, 1.1, 5.53, 5, z, '#f3ead6')])]);
  // pictures
  const kes = { agac: K.kesmeGeo('cinar', 5.6, 2), cam: K.kesmeGeo('cam', 6.2, 2), palmiye: K.kesmeGeo('palmiye', 6, 2), selvi: K.kesmeGeo('selvi', 8, 2), erguvan: K.kesmeGeo('erguvan', 4.6, 2), kedi: K.kesmeGeo('kedi', 0.52), kopek: K.kesmeGeo('kopek', 0.72) };
  const boy = [1.8, 1.72, 1.78, 1.66, 2.12, 1.76, 1.84, 1.78, 1.8, 1.82, 1.95, 1.82];
  kes.insanlar = boy.map((h, i) => K.kesmeGeo('insan' + i, h, 1, i % 2 === 1));
  return { G, kes };
}
