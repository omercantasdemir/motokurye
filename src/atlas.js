import * as THREE from 'three';
import { IMG, tex } from './kaplama.js';

// One sheet for every building: 8 facades (4 floors x 4 windows each), 12 shop fronts, a white strip, and
// roof tiles, lead sheets, limestone, plaster. Rectangles are in units of 2048 across; the sheet is 3072 x 3584.
export const SIZE = 2048, SIZEY = (2048 * 3584) / 3072;
export const FACADE = 8, SHOPS = 12;
// pixel rectangles
export const facadeRect = (i) => [(i % 4) * 512, ((i / 4) | 0) * 512, 512, 512];
export const shopRect = (i) => [(i % 4) * 500, 1024 + ((i / 4) | 0) * 341, 500, 341];
export const duvarRect = (i) => [i * 500, 2048, 500, 341]; // 0 tiles, 1 lead, 2 limestone, 3 plaster
const uv = (px, py) => [px / SIZE, 1 - py / SIZEY];
export const WHITE = uv(2028, 1700);
export const rectUv = ([x, y, w, h], u0 = 0, v0 = 0, u1 = 1, v1 = 1) => {
  const p = 2; // keep off the neighbours
  const X = (u) => x + p + (w - 2 * p) * u, Y = (v) => y + p + (h - 2 * p) * v;
  return [uv(X(u0), Y(v1)), uv(X(u1), Y(v0))];
};

export const makeAtlas = () => ({ map: tex(IMG.bina), emissive: tex(IMG.gece) });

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
