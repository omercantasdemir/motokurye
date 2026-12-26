import * as THREE from 'three';
import { box, cyl, ball, bar, merge, lambert, paint } from './util.js';

const TYRE = '#242427', GLASS = '#24343f', CHROME = '#b9bec2';
const wheel = (x, y, z, r, w) => [cyl(r, r, w, x, y, z, TYRE, 12, [0, 0, Math.PI / 2]), cyl(r * 0.55, r * 0.55, w + 0.02, x, y, z, '#8f959a', 8, [0, 0, Math.PI / 2])];

// Vehicles look along -Z. Each returns body / always-on lights / brake lights geometry and its size.
function car(col, o = {}) {
  const L = o.L || 4.2, W = o.W || 1.76, p = [];
  p.push(box(W, 0.55, L, 0, 0.62, 0, col, [0.97, 0.97]));
  p.push(box(W * 0.98, 0.18, L * 0.99, 0, 0.36, 0, '#26272a'));
  const cz = o.hatch ? 0.35 : 0.15, cl = o.hatch ? 2.5 : 2.2;
  p.push(box(W * 0.93, 0.56, cl, 0, 1.17, cz, GLASS, [0.82, 0.72, o.hatch ? 0.12 : 0.02]));
  p.push(box(W * 0.76, 0.06, cl * 0.71, 0, 1.47, cz + (o.hatch ? 0.12 : 0.02), col));
  for (const s of [-1, 1]) {
    p.push(box(0.16, 0.12, 0.2, s * (W / 2 + 0.07), 1.0, -0.55, col));
    p.push(...wheel(s * (W / 2 - 0.1), 0.33, -L * 0.31, 0.33, 0.24), ...wheel(s * (W / 2 - 0.1), 0.33, L * 0.31, 0.33, 0.24));
    p.push(bar([s * W * 0.44, 0.92, cz - cl / 2 + 0.05], [s * W * 0.37, 1.45, cz - cl * 0.34], 0.035, col, 4));
    p.push(bar([s * W * 0.44, 0.92, cz + cl / 2 - 0.05], [s * W * 0.37, 1.45, cz + cl * 0.38], 0.045, col, 4));
  }
  p.push(box(0.5, 0.13, 0.03, 0, 0.62, L / 2 + 0.01, '#f4f4f0'));
  if (o.taxi) { p.push(box(0.5, 0.17, 0.22, 0, 1.58, 0.1, '#fff5cf')); p.push(box(W + 0.01, 0.1, L * 0.9, 0, 0.62, 0, '#222')); }
  if (o.rack) p.push(box(W * 0.7, 0.05, 1.2, 0, 1.54, cz, '#333'), box(0.7, 0.35, 0.9, 0.1, 1.74, cz, '#8a5a33'));
  const lights = [], brake = [];
  for (const s of [-1, 1]) {
    lights.push(box(0.34, 0.16, 0.05, s * W * 0.36, 0.72, -L / 2 - 0.005, '#fff6d8'));
    lights.push(box(0.26, 0.13, 0.04, s * W * 0.4, 0.8, L / 2 + 0.005, '#7a0d0d'));
    brake.push(box(0.32, 0.17, 0.05, s * W * 0.4, 0.8, L / 2 + 0.012, '#ff2a1a'));
  }
  return { body: merge(p), lights: merge(lights), brake: merge(brake), L, W };
}
function van(col, o = {}) { // minibus, bus, box truck
  const L = o.L, W = o.W, H = o.H, p = [], b = 0.42;
  if (o.truck) {
    p.push(box(W * 0.96, 1.7, 1.7, 0, b + 0.95, -L / 2 + 0.85, col, [0.96, 0.8, 0.15]));
    p.push(box(W * 0.86, 0.62, 0.05, 0, b + 1.3, -L / 2 + 0.03, GLASS));
    p.push(box(W, H - b, L - 1.9, 0, b + (H - b) / 2 + 0.1, 0.95, '#ece7da'), box(W + 0.02, 0.35, L - 2.1, 0, b + 1.25, 0.95, col));
    p.push(box(W * 0.9, 0.2, L, 0, b, 0, '#2a2a2c'));
  } else {
    p.push(box(W, H - b, L, 0, b + (H - b) / 2, 0, col, [0.95, 0.97, 0.03]));
    p.push(box(W + 0.03, 0.75, L * 0.9, 0, b + (H - b) * 0.66, 0.05, GLASS, [0.97, 1]));
    p.push(box(W * 0.88, 0.95, 0.06, 0, b + (H - b) * 0.6, -L / 2 - 0.01, GLASS), box(W * 0.8, 0.65, 0.06, 0, b + (H - b) * 0.68, L / 2, GLASS));
    for (let z = -L * 0.32; z < L * 0.45; z += o.bus ? 1.5 : 1.15) p.push(box(W + 0.05, 0.78, 0.09, 0, b + (H - b) * 0.66, z, col));
    if (o.stripe) p.push(box(W + 0.04, 0.22, L * 0.99, 0, b + 0.55, 0, o.stripe));
    if (o.bus) p.push(box(W * 0.7, 0.22, 0.05, 0, H - 0.14, -L / 2 - 0.02, '#ffb52e'), box(W * 0.8, 0.28, 2.4, 0, H + 0.1, 0.5, '#d8d8d8'));
    else p.push(box(0.75, 0.2, 0.3, 0, H + 0.08, -L * 0.36, '#ffe9a8'));
    p.push(box(W, 0.2, L * 0.98, 0, b, 0, '#26272a'));
  }
  p.push(box(0.5, 0.13, 0.03, 0, 0.6, L / 2 + 0.02, '#f4f4f0'));
  const r = o.bus ? 0.48 : 0.38;
  for (const s of [-1, 1]) p.push(...wheel(s * (W / 2 - 0.14), r, -L * 0.32, r, 0.28), ...wheel(s * (W / 2 - 0.14), r, L * 0.3, r, 0.28));
  const lights = [], brake = [];
  for (const s of [-1, 1]) {
    lights.push(box(0.36, 0.2, 0.05, s * W * 0.36, 0.78, -L / 2 - 0.03, '#fff6d8'), box(0.2, 0.32, 0.04, s * W * 0.43, 0.95, L / 2 + 0.02, '#7a0d0d'));
    brake.push(box(0.24, 0.36, 0.05, s * W * 0.43, 0.95, L / 2 + 0.035, '#ff2a1a'));
  }
  return { body: merge(p), lights: merge(lights), brake: merge(brake), L, W };
}
export function vehicles() {
  const V = {
    taksi: { ...car('#f7c412', { taxi: 1 }), n: 5 },
    beyaz: { ...car('#eceded'), n: 5 }, gri: { ...car('#7f868c', { hatch: 1, L: 3.9 }), n: 3 },
    kirmizi: { ...car('#b3261e', { hatch: 1, L: 3.8 }), n: 2 }, lacivert: { ...car('#1f3a63'), n: 2 }, siyah: { ...car('#1f2124', { L: 4.6, W: 1.82 }), n: 2 },
    toros: { ...car('#d9d2b0', { rack: 1, L: 4.1, W: 1.65 }), n: 2 },
    dolmus: { ...van('#8fd0e6', { L: 5.8, W: 2.05, H: 2.65, stripe: '#1c4e80' }), n: 4, stops: 1 },
    kamyonet: { ...van('#2d6a4f', { L: 5.6, W: 2.05, H: 2.8, truck: 1 }), n: 2 },
    otobus: { ...van('#c8202f', { L: 11, W: 2.5, H: 3.1, bus: 1, stripe: '#f3f3f0' }), n: 1.4, wide: 1 },
  };
  return V;
}

// ---- The three bikes and the rider. Origin on the ground under the middle; they look along -Z.
const boxTexture = () => {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#e4572e'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#fff4dc'; g.fillRect(0, 74, 256, 88);
  g.fillStyle = '#20242b'; g.font = '800 74px "Barlow Condensed", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('MOTO', 128, 122, 236);
  g.fillStyle = '#fff4dc'; g.font = '700 38px "Barlow Condensed", sans-serif';
  g.fillText('KURYE', 128, 198, 230);
  g.fillStyle = '#ffd21f'; for (let i = 0; i < 8; i++) { g.fillRect(i * 32, 232, 16, 12); g.fillRect(i * 32 + 16, 244, 16, 12); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
const D = '#33363b', S = '#202226', J = '#2b3f5c', REF = '#ffd21f', K = '#3a3d42', SK = '#c98f6b';
const hoop = (r, tube, x, y, z, color, seg = 14) => { const g = new THREE.TorusGeometry(r, tube, 5, seg); g.rotateY(Math.PI / 2); g.translate(x, y, z); return paint(g, color); };

const ring = (r, tube, x, y, z) => { const g = new THREE.TorusGeometry(r, tube, 6, 16); g.translate(x, y, z); return paint(g, CHROME); };

// Düldül: a small retro scooter (AZ50) - round rear cowls, headlight up in the handlebar, tall flat apron, chrome mirrors
const DULDUL = {
  paint: (c) => [
    ball(0.33, -0.12, 0.6, 0.5, c, 0.62, 0.82, 1.5, 2), ball(0.33, 0.12, 0.6, 0.5, c, 0.62, 0.82, 1.5, 2), box(0.3, 0.34, 0.9, 0, 0.62, 0.45, c, [0.9, 0.95]),
    box(0.52, 0.72, 0.07, 0, 0.72, -0.47, c, [0.62, 1, 0.12]), box(0.3, 0.5, 0.09, 0, 0.62, -0.5, c, [0.7, 1, 0.1]),
    ball(0.2, 0, 0.44, -0.76, c, 0.62, 0.72, 1.45, 2), ball(0.19, 0, 1.13, -0.38, c, 1.15, 0.78, 0.95, 2), box(0.46, 0.09, 0.62, 0, 0.33, -0.14, c),
  ],
  dark: () => [
    box(0.38, 0.03, 0.56, 0, 0.385, -0.14, S), ball(0.2, 0, 0.9, 0.22, '#b3261e', 0.95, 0.42, 1.5, 2), ball(0.2, 0, 0.93, 0.62, '#b3261e', 0.9, 0.42, 1.3, 2),
    box(0.1, 0.42, 0.03, 0, 0.7, -0.575, S, [0.8, 1, 0.09]), ...[0, 1, 2, 3].map((i) => box(0.12, 0.018, 0.02, 0, 0.58 + i * 0.08, -0.59 + i * 0.018, CHROME)),
    ring(0.108, 0.018, 0, 1.13, -0.555), bar([0, 1.0, -0.42], [0, 0.32, -0.78], 0.045, CHROME),
    bar([-0.35, 1.12, -0.28], [0.35, 1.12, -0.28], 0.024, S), bar([-0.37, 1.12, -0.27], [-0.25, 1.12, -0.28], 0.038, S), bar([0.37, 1.12, -0.27], [0.25, 1.12, -0.28], 0.038, S),
    bar([-0.22, 1.18, -0.34], [-0.36, 1.45, -0.32], 0.011, CHROME, 4), bar([0.22, 1.18, -0.34], [0.36, 1.45, -0.32], 0.011, CHROME, 4),
    cyl(0.085, 0.085, 0.035, -0.38, 1.48, -0.32, CHROME, 10, [Math.PI / 2, 0, 0]), cyl(0.085, 0.085, 0.035, 0.38, 1.48, -0.32, CHROME, 10, [Math.PI / 2, 0, 0]),
    box(0.17, 0.2, 0.42, -0.05, 0.33, 0.45, '#5b6065'), bar([0.17, 0.33, 0.35], [0.21, 0.42, 1.0], 0.062, S), bar([0.215, 0.36, 0.5], [0.24, 0.43, 0.95], 0.045, CHROME),
    bar([-0.13, 0.86, 0.9], [-0.13, 0.98, 1.02], 0.018, CHROME, 4), bar([0.13, 0.86, 0.9], [0.13, 0.98, 1.02], 0.018, CHROME, 4), box(0.32, 0.03, 0.4, 0, 0.98, 0.95, D),
    box(0.2, 0.14, 0.02, 0, 0.5, 1.07, '#f4f4f0'), box(0.18, 0.22, 0.05, 0, 0.56, 1.03, D),
  ],
  lamp: [0, 1.13, -0.555], tail: [0, 0.72, 1.02], wheels: [[-0.8, 0.27, 0.12], [0.68, 0.27, 0.13]], rim: '#2b2d31', bag: [0, 1.24, 0.88], seat: 0, hands: 0,
};
// CG: the plain white commuter everybody's uncle had - long flat seat, square tank, round lamp, spoked wheels, chrome everywhere
const CG = {
  paint: (c) => [
    ball(0.24, 0, 0.93, -0.12, c, 0.72, 0.62, 1.55, 2), box(0.27, 0.17, 0.56, 0, 0.93, -0.1, c, [0.8, 0.95]), box(0.24, 0.2, 0.32, 0, 0.7, 0.28, c), box(0.14, 0.07, 0.72, 0, 0.62, -0.72, c, [0.8, 0.8]), box(0.16, 0.07, 0.6, 0, 0.68, 0.86, c, [0.8, 0.85]),
  ],
  dark: () => [
    box(0.285, 0.05, 0.5, 0, 0.92, -0.1, '#c0261d'), box(0.27, 0.12, 0.86, 0, 0.94, 0.58, S, [0.9, 0.97]), box(0.28, 0.02, 0.86, 0, 0.885, 0.58, CHROME),
    box(0.22, 0.34, 0.4, 0, 0.45, -0.05, '#7b8085'), ...[0, 1, 2, 3].map((i) => box(0.27, 0.022, 0.24, 0, 0.56 + i * 0.05, -0.14, '#a9aeb2')), cyl(0.13, 0.13, 0.3, 0, 0.38, 0.02, '#9ba0a4', 10, [0, 0, Math.PI / 2]),
    bar([0.1, 0.55, -0.26], [0.13, 0.33, -0.2], 0.03, CHROME), bar([0.13, 0.33, -0.2], [0.17, 0.36, 0.3], 0.03, CHROME), bar([0.17, 0.36, 0.3], [0.19, 0.42, 1.05], 0.055, CHROME),
    bar([-0.09, 1.08, -0.42], [-0.09, 0.32, -0.78], 0.032, CHROME), bar([0.09, 1.08, -0.42], [0.09, 0.32, -0.78], 0.032, CHROME), bar([-0.12, 0.8, 0.62], [-0.1, 0.34, 0.7], 0.035, CHROME), bar([0.12, 0.8, 0.62], [0.1, 0.34, 0.7], 0.035, CHROME),
    bar([-0.3, 1.2, -0.3], [-0.1, 1.12, -0.42], 0.022, CHROME), bar([0.3, 1.2, -0.3], [0.1, 1.12, -0.42], 0.022, CHROME), bar([-0.4, 1.17, -0.2], [-0.28, 1.2, -0.31], 0.032, S), bar([0.4, 1.17, -0.2], [0.28, 1.2, -0.31], 0.032, S),
    bar([-0.27, 1.2, -0.31], [-0.4, 1.46, -0.33], 0.01, CHROME, 4), bar([0.27, 1.2, -0.31], [0.4, 1.46, -0.33], 0.01, CHROME, 4), box(0.17, 0.11, 0.03, -0.41, 1.49, -0.33, S), box(0.17, 0.11, 0.03, 0.41, 1.49, -0.33, S),
    cyl(0.12, 0.09, 0.16, 0, 1.06, -0.5, S, 12, [Math.PI / 2, 0, 0]), ring(0.108, 0.018, 0, 1.06, -0.59), cyl(0.05, 0.05, 0.05, -0.07, 1.2, -0.43, CHROME, 8), cyl(0.05, 0.05, 0.05, 0.07, 1.2, -0.43, CHROME, 8),
    box(0.3, 0.025, 0.42, 0, 1.01, 1.02, CHROME), box(0.2, 0.14, 0.02, 0, 0.62, 1.16, '#f4f4f0'),
  ],
  lamp: [0, 1.06, -0.595], tail: [0, 0.78, 1.13], wheels: [[-0.82, 0.31, 0.08], [0.72, 0.31, 0.09]], rim: '#c9cdd0', spokes: 1, bag: [0, 1.27, 1.0], seat: 0.07, hands: 0.06,
};
// Pilder: low yellow power cruiser - long fork, fat rear tyre, teardrop tank, twin pipes
const PILDER = {
  paint: (c) => [
    ball(0.27, 0, 0.88, -0.12, c, 0.78, 0.66, 1.75, 2), ball(0.23, 0, 0.66, 0.92, c, 0.9, 0.55, 1.5, 2), box(0.17, 0.07, 0.62, 0, 0.66, -0.98, c, [0.8, 0.8]), ball(0.14, -0.13, 0.58, 0.3, c, 0.5, 0.9, 1.2), ball(0.14, 0.13, 0.58, 0.3, c, 0.5, 0.9, 1.2), cyl(0.15, 0.1, 0.17, 0, 0.98, -0.66, c, 12, [Math.PI / 2, 0, 0]),
  ],
  dark: () => [
    box(0.04, 0.06, 0.8, 0, 1.03, -0.12, S), ball(0.22, 0, 0.72, 0.42, S, 0.9, 0.4, 1.3, 2), ball(0.17, 0, 0.8, 0.82, S, 0.8, 0.35, 1.3, 2),
    ...[-1, 1].flatMap((q) => [cyl(0.1, 0.12, 0.3, 0, 0.56, -0.08 + q * 0.13, '#8d9296', 10, [q * 0.42, 0, 0]), cyl(0.13, 0.13, 0.07, 0, 0.7, -0.08 + q * 0.2, CHROME, 10, [q * 0.42, 0, 0])]), cyl(0.17, 0.17, 0.34, 0, 0.36, 0.02, '#6d7277', 12, [0, 0, Math.PI / 2]),
    bar([0.12, 0.52, 0.06], [0.2, 0.3, 0.2], 0.035, CHROME), bar([0.2, 0.3, 0.2], [0.24, 0.32, 1.1], 0.055, CHROME), bar([0.22, 0.43, 0.3], [0.25, 0.45, 1.1], 0.055, CHROME), bar([0.24, 0.32, 1.1], [0.25, 0.33, 1.16], 0.04, S),
    bar([-0.1, 1.05, -0.5], [-0.1, 0.33, -1.02], 0.04, CHROME), bar([0.1, 1.05, -0.5], [0.1, 0.33, -1.02], 0.04, CHROME), ring(0.11, 0.02, 0, 0.98, -0.755),
    bar([-0.44, 1.12, -0.34], [0.44, 1.12, -0.34], 0.022, S), bar([-0.46, 1.12, -0.33], [-0.32, 1.12, -0.34], 0.036, S), bar([0.46, 1.12, -0.33], [0.32, 1.12, -0.34], 0.036, S), bar([0, 1.02, -0.5], [0, 1.12, -0.35], 0.05, S),
    bar([-0.38, 1.12, -0.34], [-0.47, 1.28, -0.36], 0.01, S, 4), bar([0.38, 1.12, -0.34], [0.47, 1.28, -0.36], 0.01, S, 4), box(0.17, 0.08, 0.03, -0.48, 1.31, -0.36, S), box(0.17, 0.08, 0.03, 0.48, 1.31, -0.36, S),
    bar([-0.32, 0.34, -0.42], [0.32, 0.34, -0.42], 0.025, S), box(0.3, 0.025, 0.4, 0, 0.94, 1.0, D), box(0.2, 0.14, 0.02, 0, 0.5, 1.2, '#f4f4f0'),
  ],
  lamp: [0, 0.98, -0.76], tail: [0, 0.72, 1.2], wheels: [[-1.04, 0.33, 0.14], [0.86, 0.33, 0.26]], rim: '#24262a', bag: [0, 1.21, 1.0], seat: -0.13, hands: 0.02, feet: -0.42, low: 1,
};
export const BIKE = { duldul: DULDUL, cg: CG, pilder: PILDER };
export const RENK = { siyah: '#2b2d33', gri: '#d6d8da', kirmizi: '#b8231c', mavi: '#1e5fa8', yesil: '#2f7d4f', turuncu: '#e4672e', beyaz: '#f2f0ea', sari: '#f5c211' };

export function bikeBody(kind, color) { // body without rider, one geometry: parked and rival bikes
  const B = BIKE[kind], w = B.wheels.flatMap(([z, r, t]) => [cyl(r, r, t, 0, r, z, TYRE, 14, [0, 0, Math.PI / 2]), cyl(r * 0.64, r * 0.64, t + 0.012, 0, r, z, B.rim, 8, [0, 0, Math.PI / 2])]);
  return merge([...B.paint(color), ...B.dark(), ...w, box(0.2, 0.09, 0.04, ...B.tail, '#c4161c'), cyl(0.1, 0.1, 0.03, ...B.lamp, '#fff3cf', 12, [Math.PI / 2, 0, 0])]);
}
export function riderBody(B, jacket = J, helmet = '#f2efe6', stripe = '#e4572e') {
  const s = B.seat, h = B.hands, f = B.feet || 0, ly = B.low ? -0.12 : 0;
  const kn = [0.2, 0.92 + s * 0.6 + ly * 0.4, -0.24 + f * 0.5], ft = [0.17, 0.48 + ly, -0.2 + f], hd = [B.low ? 0.4 : 0.31, 1.15 + h, -0.29];
  const p = [box(0.4, 0.5, 0.26, 0, 1.2 + s, 0.22, jacket, [1.12, 0.92, -0.08]), box(0.47, 0.07, 0.27, 0, 1.28 + s, 0.185, REF), box(0.4, 0.14, 0.3, 0, 0.98 + s, 0.26, '#24303f'), cyl(0.07, 0.08, 0.1, 0, 1.48 + s, 0.12, SK)];
  for (const q of [-1, 1]) {
    p.push(bar([q * 0.12, 0.96 + s, 0.2], [q * kn[0], kn[1], kn[2]], 0.085, K), bar([q * kn[0], kn[1], kn[2]], [q * ft[0], ft[1], ft[2]], 0.07, K), box(0.11, 0.1, 0.27, q * ft[0], ft[1] - 0.05, ft[2] - 0.06, '#e8e4da'));
    p.push(bar([q * 0.24, 1.38 + s, 0.12], [q * (hd[0] + 0.03), 1.16 + s * 0.6, -0.06], 0.066, jacket), bar([q * (hd[0] + 0.03), 1.16 + s * 0.6, -0.06], [q * hd[0], hd[1], hd[2]], 0.055, jacket), box(0.09, 0.09, 0.1, q * hd[0], hd[1], hd[2] - 0.02, S));
  }
  const head = merge([ball(0.175, 0, 0, 0, helmet, 0.95, 1.05, 1.1, 2), box(0.25, 0.11, 0.1, 0, 0.0, -0.15, '#20262b', [0.9, 1]), box(0.05, 0.02, 0.34, 0, 0.175, 0.0, stripe), box(0.31, 0.05, 0.3, 0, -0.06, 0.03, stripe)]);
  return { body: merge(p), head, headY: 1.63 + s };
}
let bagTex;
export function bike(kind = 'duldul', color = RENK.siyah, o = {}) {
  const B = BIKE[kind], root = new THREE.Group(), lean = new THREE.Group(), m = new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: 60, specular: '#5b5f66' });
  root.add(lean);
  const paintMesh = new THREE.Mesh(merge(B.paint(color)), m); lean.add(paintMesh);
  lean.add(new THREE.Mesh(merge(B.dark()), m));
  const lampM = new THREE.MeshBasicMaterial({ color: '#fff3cf' });
  const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.1, 14), lampM); lamp.rotation.y = Math.PI; lamp.position.set(B.lamp[0], B.lamp[1], B.lamp[2] - 0.012); lean.add(lamp);
  const tailM = new THREE.MeshBasicMaterial({ color: '#7a0d0d' });
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.09, 0.05), tailM); tail.position.set(...B.tail); lean.add(tail);
  const [wf, wr] = B.wheels.map(([z, r, t]) => {
    const parts = [cyl(r, r, t, 0, 0, 0, TYRE, 16, [0, 0, Math.PI / 2]), cyl(r * 0.68, r * 0.68, t + 0.01, 0, 0, 0, B.spokes ? '#3b3e42' : '#0f1012', 12, [0, 0, Math.PI / 2]), cyl(0.05, 0.05, t + 0.05, 0, 0, 0, CHROME, 8, [0, 0, Math.PI / 2])];
    const n = B.spokes ? 6 : 5; for (let i = 0; i < n; i++) { const g = box(t + 0.022, r * 0.66, B.spokes ? 0.014 : 0.05, 0, r * 0.33, 0, B.spokes ? CHROME : '#8b9094'); g.rotateX((i / n) * Math.PI * 2); parts.push(g); }
    parts.push(hoop(r * 0.68, 0.014, t / 2, 0, 0, CHROME), hoop(r * 0.68, 0.014, -t / 2, 0, 0, CHROME));
    const w = new THREE.Mesh(merge(parts), m); w.position.set(0, r, z); lean.add(w); return w;
  });
  const R = riderBody(B, o.jacket, o.helmet, o.stripe), rider = new THREE.Group(); lean.add(rider);
  rider.add(new THREE.Mesh(R.body, m));
  const head = new THREE.Mesh(R.head, m); head.position.set(0, R.headY, 0.07); rider.add(head);
  let bag = null;
  if (!o.noBag) {
    bagTex ||= boxTexture();
    const bt = new THREE.MeshLambertMaterial({ map: bagTex }), side = new THREE.MeshLambertMaterial({ color: '#e4572e' }), topM = new THREE.MeshLambertMaterial({ color: '#c9441f' });
    bag = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.48, 0.46), [bt, bt, topM, side, bt, side]); bag.position.set(...B.bag); lean.add(bag);
  }
  root.traverse((q) => { if (q.isMesh) q.castShadow = true; });
  const setColor = (hex) => {
    const c = new THREE.Color(hex), a = paintMesh.geometry.attributes.color;
    for (let i = 0; i < a.count; i++) a.setXYZ(i, c.r, c.g, c.b);
    a.needsUpdate = true;
  };
  return { root, lean, wf, wr, rider, head, headY: R.headY, bag, lamp, tailM, setColor, kind, r: B.wheels[1][1] };
}

export function props() {
  const G = {};
  G.agac = merge([cyl(0.13, 0.2, 2.2, 0, 1.1, 0, '#6b4a2f', 6), ball(1.35, 0, 3.2, 0, '#5b8c3a', 1, 0.95, 1), ball(0.95, 0.75, 2.75, 0.3, '#4c7a31'), ball(0.9, -0.6, 3.7, -0.3, '#6a9c43')]);
  G.cam = merge([cyl(0.14, 0.2, 1.6, 0, 0.8, 0, '#5f4330', 6), cyl(0.05, 1.5, 2.4, 0, 2.4, 0, '#2f5d3a', 7), cyl(0.02, 1.15, 2.1, 0, 3.7, 0, '#376b43', 7)]);
  G.palmiye = merge([cyl(0.12, 0.2, 5, 0, 2.5, 0, '#8a6b48', 7), ...[0, 1, 2, 3, 4, 5, 6].map((i) => { const a = (i / 7) * 6.283; return bar([0, 5, 0], [Math.cos(a) * 1.9, 4.5, Math.sin(a) * 1.9], 0.13, i % 2 ? '#4e8a3c' : '#5f9b46', 4); }), ball(0.3, 0, 4.95, 0, '#5f9b46')]);
  G.selvi = merge([cyl(0.12, 0.16, 0.8, 0, 0.4, 0, '#5f4330', 6), ball(1, 0, 3.6, 0, '#2c5236', 0.75, 3.2, 0.75)]);
  G.lamba = merge([cyl(0.06, 0.1, 6.6, 0, 3.3, 0, '#6d7378', 6), bar([0, 6.5, 0], [-1.7, 6.9, 0], 0.045, '#6d7378', 5), box(0.6, 0.1, 0.24, -1.9, 6.9, 0, '#c9ccce')]);
  G.lambaIsik = merge([box(0.5, 0.05, 0.2, -1.9, 6.83, 0, '#ffd9a0')]);
  G.durak = merge([box(0.08, 2.5, 0.08, -0.6, 1.25, -1.8, '#4b5257'), box(0.08, 2.5, 0.08, -0.6, 1.25, 1.8, '#4b5257'), box(1.7, 0.1, 4, 0, 2.5, 0, '#c8202f'), box(0.05, 1.7, 3.6, 0.6, 1.4, 0, '#9fc2cc'), box(0.4, 0.07, 2.6, 0.35, 0.55, 0, '#8a5a33')]);
  G.cop = merge([box(1.1, 0.95, 1.5, 0, 0.6, 0, '#3f6f4a', [1.1, 1.05]), box(1.25, 0.1, 1.65, 0, 1.1, 0, '#2f5638')]);
  G.masa = merge([cyl(0.35, 0.35, 0.05, 0, 0.7, 0, '#c0392b', 8), cyl(0.04, 0.04, 0.7, 0, 0.35, 0, '#555', 5), box(0.35, 0.45, 0.35, 0.65, 0.23, 0, '#7a4a21'), box(0.35, 0.45, 0.35, -0.65, 0.23, 0.1, '#7a4a21')]);
  G.insan = merge([box(0.34, 0.6, 0.22, 0, 1.08, 0, '#ffffff', [1.1, 1]), box(0.13, 0.78, 0.16, -0.09, 0.39, 0, '#33363c'), box(0.13, 0.78, 0.16, 0.09, 0.39, 0, '#33363c'), ball(0.13, 0, 1.55, 0, '#c98f6b'), ball(0.14, 0, 1.6, 0.02, '#3a2a20', 1, 0.8, 1)]);
  G.kedi = merge([ball(0.17, 0, 0.17, 0.05, '#fff', 0.85, 1, 1.35), ball(0.11, 0, 0.38, -0.12, '#fff'), cyl(0, 0.045, 0.09, -0.06, 0.49, -0.12, '#fff', 4), cyl(0, 0.045, 0.09, 0.06, 0.49, -0.12, '#fff', 4), bar([0, 0.1, 0.25], [0.16, 0.2, 0.42], 0.03, '#fff', 5)]);
  G.koni = merge([cyl(0.04, 0.19, 0.62, 0, 0.34, 0, '#ff5a1f', 8), cyl(0.1, 0.13, 0.14, 0, 0.38, 0, '#fff', 8), box(0.42, 0.05, 0.42, 0, 0.03, 0, '#ff5a1f')]);
  G.minare = merge([cyl(0.9, 1.1, 18, 0, 9, 0, '#e8e1cf', 10), cyl(1.35, 1.0, 0.9, 0, 15, 0, '#ddd4be', 10), cyl(0.05, 0.95, 4.2, 0, 20, 0, '#5a6b73', 10), ball(0.18, 0, 22.3, 0, '#d9b24a')]);
  const dome = (r, x, y, z) => { const g = new THREE.SphereGeometry(r, 14, 6, 0, 6.2832, 0, Math.PI / 2); g.translate(x, y, z); return paint(g, '#6f8189'); };
  G.cami = merge([box(17, 8, 17, 0, 4, 0, '#e8e1cf'), box(12, 3, 12, 0, 9.2, 0, '#e3dbc6'), dome(6.6, 0, 10.6, 0), dome(2.6, 7, 8, 7), dome(2.6, -7, 8, 7), dome(2.6, 7, 8, -7), dome(2.6, -7, 8, -7), cyl(0.05, 0.12, 2, 0, 18, 0, '#d9b24a', 5), ...[-5, -1.7, 1.7, 5].flatMap((x) => [box(1.3, 3, 0.2, x, 3.2, 8.55, '#4a6a7c'), box(1.3, 3, 0.2, x, 3.2, -8.55, '#4a6a7c'), box(0.2, 3, 1.3, 8.55, 3.2, x, '#4a6a7c'), box(0.2, 3, 1.3, -8.55, 3.2, x, '#4a6a7c')])]);
  G.kule = merge([cyl(4.4, 4.9, 24, 0, 12, 0, '#cdb793', 14), cyl(5.3, 4.8, 2.2, 0, 24.6, 0, '#b9a27d', 14), cyl(4.3, 4.3, 3.2, 0, 27, 0, '#cdb793', 14), cyl(0.15, 5.1, 7.5, 0, 32.2, 0, '#56666e', 14), cyl(0.05, 0.1, 2, 0, 36.5, 0, '#d9b24a', 5)]);
  G.vapur = merge([box(7, 2.4, 34, 0, 1, 0, '#f2f0e8', [1, 1.08]), box(7.1, 0.7, 34.5, 0, 0.6, 0, '#1d3557'), box(6, 2.2, 24, 0, 3.3, 0.5, '#f7f5ee'), box(6.05, 0.9, 22, 0, 3.4, 0.5, GLASS), box(4.6, 1.8, 12, 0, 5.2, -2, '#f7f5ee'), box(4.65, 0.7, 11, 0, 5.4, -2, GLASS), cyl(1, 1.2, 3.6, 0, 7.2, 3, '#f0b90b', 10), cyl(1.05, 1.05, 0.8, 0, 8.7, 3, '#222', 10)]);
  G.kizkulesi = merge([cyl(15, 17, 3, 0, 0.6, 0, '#8d8574', 12), box(12, 6, 9, -1, 5, 0, '#e9e0cb'), box(12.6, 1.6, 9.6, -1, 8.6, 0, '#a5482f', [0.5, 0.3]), box(6, 13, 6, 4, 8, 0, '#ece4d0'), cyl(2.6, 3, 3, 4, 16, 0, '#ddd3bb', 8), cyl(0.1, 2.9, 4.4, 4, 19.6, 0, '#56666e', 8)]);
  G.yali = merge([box(11, 7, 12, 0, 3.5, 0, '#a63d2f'), box(12, 2.4, 13, 0, 8.2, 0, '#7e3a26', [0.45, 0.45]), ...[-3.6, 0, 3.6].flatMap((z) => [box(0.1, 1.5, 1.1, 5.53, 2, z, '#f3ead6'), box(0.1, 1.5, 1.1, 5.53, 5, z, '#f3ead6')])]);
  return G;
}
