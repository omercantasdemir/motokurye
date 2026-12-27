import * as THREE from 'three';
import { rng } from './util.js';
import { IMG, tex } from './kaplama.js';

// One 2048 texture for every building: 8 facades (4 floors x 4 windows each), 12 shop fronts, a white strip.
export const SIZE = 2048;
export const FACADE = 8, SHOPS = 12;
// pixel rectangles
export const facadeRect = (i) => [(i % 4) * 512, ((i / 4) | 0) * 512, 512, 512];
export const shopRect = (i) => [(i % 4) * 500, 1024 + ((i / 4) | 0) * 341, 500, 341];
const uv = (px, py) => [px / SIZE, 1 - py / SIZE];
export const WHITE = uv(2028, 1700);
export const rectUv = ([x, y, w, h], u0 = 0, v0 = 0, u1 = 1, v1 = 1) => {
  const p = 2; // keep off the neighbours
  const X = (u) => x + p + (w - 2 * p) * u, Y = (v) => y + p + (h - 2 * p) * v;
  return [uv(X(u0), Y(v1)), uv(X(u1), Y(v0))];
};

export const makeAtlas = () => ({ map: tex(IMG.bina), emissive: tex(IMG.gece) });

export function asphalt() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d'), r = rng(5);
  g.fillStyle = '#8d8f94'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) { const v = r.int(110, 175); g.fillStyle = `rgba(${v},${v},${v + 3},.35)`; g.fillRect(r() * 512, r() * 512, r.range(1, 3), r.range(1, 3)); }
  for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(60,60,66,${r.range(0.1, 0.22)})`; g.fillRect(r() * 400, r() * 400, r.range(40, 110), r.range(60, 160)); }
  g.strokeStyle = 'rgba(40,40,44,.35)'; g.lineWidth = 1.5;
  for (let i = 0; i < 7; i++) { let x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) g.lineTo((x += r.range(-14, 14)), (y += r.range(5, 24))); g.stroke(); }
  for (const x of [110, 360]) { const gr = g.createLinearGradient(x - 30, 0, x + 30, 0); gr.addColorStop(0, 'rgba(50,50,55,0)'); gr.addColorStop(0.5, 'rgba(50,50,55,.13)'); gr.addColorStop(1, 'rgba(50,50,55,0)'); g.fillStyle = gr; g.fillRect(x - 30, 0, 60, 512); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}
// far hills with roofs, domes and minarets, drawn white and tinted by the time of day
export function skyline() {
  const W = 4096, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), r = rng(1453);
  g.fillStyle = '#fff';
  const hill = (x) => 58 + 26 * Math.sin((x / W) * Math.PI * 6) + 14 * Math.sin((x / W) * Math.PI * 14 + 1);
  for (let x = 0; x < W; x += 2) g.fillRect(x, H - hill(x), 2, H);
  for (let x = 0; x < W; ) { const w = r.range(10, 34), h = hill(x) + r.range(4, r.chance(0.08) ? 70 : 26); g.fillRect(x, H - h, w, h); x += w * r.range(0.7, 1.3); }
  for (let i = 0; i < 9; i++) {
    const x = (i + r.range(0.2, 0.8)) * (W / 9), b = hill(x) + 22, s = r.range(0.8, 1.5);
    g.beginPath(); g.arc(x, H - b - 8 * s, 24 * s, Math.PI, 0); g.fill();
    g.fillRect(x - 32 * s, H - b - 9 * s, 64 * s, 60); g.fillRect(x - 1, H - b - 44 * s, 2, 14);
    for (const m of i % 3 ? [-42, 42] : [-52, -38, 38, 52]) { g.fillRect(x + m * s - 2, H - b - 62 * s, 4, 90 * s); g.beginPath(); g.moveTo(x + m * s - 3, H - b - 62 * s); g.lineTo(x + m * s, H - b - 82 * s); g.lineTo(x + m * s + 3, H - b - 62 * s); g.fill(); g.fillRect(x + m * s - 4, H - b - 40 * s, 8, 3); }
  }
  // a slim tower on the highest hill
  g.fillRect(2900, H - 215, 9, 150); g.beginPath(); g.ellipse(2904, H - 176, 15, 24, 0, 0, 7); g.fill(); g.fillRect(2903, H - 245, 3, 40);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping;
  return t;
}
export function textPlate(lines, w, h, bg, fg, px = 1) {
  const c = document.createElement('canvas'); c.width = w * px; c.height = h * px;
  const g = c.getContext('2d'); g.scale(px, px);
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = fg; g.lineWidth = 5; g.strokeRect(7, 7, w - 14, h - 14);
  g.fillStyle = fg; g.textBaseline = 'middle'; g.textAlign = 'center';
  lines.forEach((l, i) => { const f = (h - 26) / lines.length; g.font = `700 ${Math.min(f * 0.78, 74)}px "Barlow Condensed", sans-serif`; g.fillText(l, w / 2, 16 + f * (i + 0.5), w - 40); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
export function glowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.3, 'rgba(255,255,255,.45)'); q.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = q; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
