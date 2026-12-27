import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as K from './kaplama.js';
import { box, cyl, bar, merge } from './util.js';


// Vehicles look along -Z: a textured body plus lamps, all made from the drawings
const SAYI = { taksi: { n: 5 }, sedan: { n: 5 }, hatch: { n: 4 }, kirmizi: { n: 2 }, lacivert: { n: 2 }, siyah: { n: 2 }, toros: { n: 2 }, dolmus: { n: 4, stops: 1 }, kamyonet: { n: 2 }, otobus: { n: 1.4, wide: 1 } };
export function vehicles() {
  const V = {};
  for (const [k, o] of Object.entries(SAYI)) {
    // the lamps are copies of the body faces around them; a mask from the drawing gives the lamp its shape
    const j = K.ARAC[k], f = j.far.map(K.geo), t = j.stop.map(K.geo);
    V[k] = { ...o, body: K.geo(j), lights: mergeGeometries(f), brake: mergeGeometries(t), blink: [0, 1].map((s) => mergeGeometries([f[s], t[s]])), L: j.L, W: j.w, H: j.H, lampY: j.lampY, tailY: j.tailY };
  }
  return V;
}

// ---- The three bikes. Origin on the ground under the middle; they look along -Z.
export const RENK = { siyah: '#2b2d33', gri: '#d6d8da', kirmizi: '#b8231c', mavi: '#1e5fa8', yesil: '#2f7d4f', turuncu: '#e4672e', beyaz: '#f2f0ea', sari: '#f5c211' };

export function bike(kind = 'duldul', color = null) {
  const J = K.MOTOR[kind], root = new THREE.Group(), lean = new THREE.Group(), rider = new THREE.Group(), map = K.tex(K.boyali(color)), m = new THREE.MeshLambertMaterial({ map }), rm = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide });
  root.add(lean); lean.add(new THREE.Mesh(K.geo(J.g), m), rider); rider.add(new THREE.Mesh(K.geo(J.r), rm));
  const hg = K.geo(J.b); hg.translate(0, -J.boy, -J.basz);
  const head = new THREE.Mesh(hg, rm); head.position.set(0, J.boy, J.basz); rider.add(head);
  const k = J.kutu, bag = new THREE.Mesh(K.kutuGeo(k), m); bag.position.set(0, (k.y0 + k.y1) / 2, (k.z0 + k.z1) / 2); lean.add(bag);
  root.traverse((q) => { if (q.isMesh) q.castShadow = true; });
  const lamp = new THREE.Mesh(K.yama([J.far], '#fff3cf'), new THREE.MeshBasicMaterial({ color: '#fff', vertexColors: true, transparent: true, opacity: 0.8 })), tail = new THREE.Mesh(K.yama([J.stop], '#ff2a1a'), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  lean.add(lamp, tail);
  const setColor = (hex) => { map.image = K.boyali(hex); map.needsUpdate = true; };
  return { root, lean, rider, head, bag, lamp, tail, setColor, kind };
}
export const parkedCG = () => K.geo(K.MOTOR.cg.g); // waits by the tea house
export function rakip() { // the yellow Pilder with its own rider
  const m = new THREE.MeshLambertMaterial({ map: K.tex(K.IMG.motor), side: THREE.DoubleSide }), g = new THREE.Group();
  for (const q of [K.MOTOR.pilder.g, K.MOTOR.rakip.r, K.MOTOR.rakip.b]) { const e = new THREE.Mesh(K.geo(q), m); e.castShadow = true; g.add(e); }
  return g;
}

export function props() {
  const G = {};
  G.lamba = merge([cyl(0.06, 0.1, 6.6, 0, 3.3, 0, '#6d7378', 6), bar([0, 6.5, 0], [-1.7, 6.9, 0], 0.045, '#6d7378', 5), box(0.6, 0.1, 0.24, -1.9, 6.9, 0, '#c9ccce')]);
  G.lambaIsik = merge([box(0.5, 0.05, 0.2, -1.9, 6.83, 0, '#ffd9a0')]);
  // bus shelter: the drawing is the back wall, with a real roof and glass ends around it
  G.durak = merge([box(1.8, 0.12, 4.3, 0, 2.52, 0, '#c8202f'), box(1.7, 0.05, 4.2, 0, 2.44, 0, '#8f1a24'), ...[-2.05, 2.05].flatMap((z) => [box(0.08, 2.5, 0.08, -0.75, 1.25, z, '#c8202f'), box(1.3, 1.75, 0.03, 0, 1.35, z, '#a9c6d2'), box(1.4, 0.06, 0.06, 0, 0.46, z, '#c8202f'), box(1.4, 0.06, 0.06, 0, 2.24, z, '#c8202f')])]);
  // mosque and ferry are built from four-sided drawings; the mosque faces the road (-X), the ferry its bow (-Z)
  G.cami = K.geo(K.YAPI.cami); G.cami.rotateY(Math.PI / 2);
  G.vapur = K.geo(K.YAPI.vapur); G.vapur.translate(0, -3, 0);
  // pictures
  const kes = { agac: K.kesmeGeo('cinar', 5.6, 2), cam: K.kesmeGeo('cam', 6.2, 2), palmiye: K.kesmeGeo('palmiye', 6, 2), selvi: K.kesmeGeo('selvi', 8, 2), erguvan: K.kesmeGeo('erguvan', 4.6, 2), kedi: K.kesmeGeo('kedi', 0.52), kopek: K.kesmeGeo('kopek', 0.72), cop: K.kesmeGeo('cop', 1.35), masa: K.kesmeGeo('masa', 0.98), simit: K.kesmeGeo('simit', 2.3), bank: K.kesmeGeo('bank', 0.95), koni: K.kesmeGeo('koni', 0.66, 2), durak: K.kesmeGeo('durak', 2.62), galata: K.kesmeGeo('galata', 72), kizkulesi: K.kesmeGeo('kizkulesi', 34), yali: K.kesmeGeo('yali', 11) };
  const boy = [1.8, 1.72, 1.78, 1.66, 2.12, 1.76, 1.84, 1.78, 1.8, 1.82, 1.95, 1.82];
  kes.insanlar = boy.map((h, i) => K.kesmeGeo('insan' + i, h, 1, i % 2 === 1));
  return { G, kes };
}
