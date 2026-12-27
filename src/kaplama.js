// Models and pictures made from the Gemini drawings (see cizim/).
import * as THREE from 'three';
import arac from './uretilen/arac.json';
import aracTex from './uretilen/arac.webp';
import motor from './uretilen/motor.json';
import motorTex from './uretilen/motor.webp';
import boyaTex from './uretilen/boya.webp';
import binaTex from './uretilen/bina.webp';
import geceTex from './uretilen/gece.webp';
import kesmeTex from './uretilen/kesme.webp';
import kesme from './uretilen/kesme.json';
import isikTex from './uretilen/isik.webp';
import yapi from './uretilen/yapi.json';
import yapiTex from './uretilen/yapi.webp';
import kaldirimTex from './uretilen/kaldirim.webp';
import asfaltTex from './uretilen/asfalt.webp';
import cimTex from './uretilen/cim.webp';
import denizTex from './uretilen/deniz.webp';
import siluetTex from './uretilen/siluet.webp';

const raw = (s) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
export function geo(j) {
  const v = new Int16Array(raw(j.v)), g = new THREE.BufferGeometry(), n = j.n, p = new Float32Array(n * 3), q = new Float32Array(n * 3), u = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) for (let k = 0; k < 8; k++) { const x = v[i * 8 + k]; if (k < 3) p[i * 3 + k] = x / 1000; else if (k < 6) q[i * 3 + k - 3] = x / 127; else u[i * 2 + k - 6] = x / 32767; }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 3)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(raw(j.i)), 1)); return g;
}
export const tex = (img, o = {}) => { const t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; Object.assign(t, o); t.needsUpdate = true; return t; };
export const IMG = {};
const SRC = { arac: aracTex, motor: motorTex, boya: boyaTex, bina: binaTex, gece: geceTex, kesme: kesmeTex, isik: isikTex, yapi: yapiTex, kaldirim: kaldirimTex, asfalt: asfaltTex, cim: cimTex, deniz: denizTex, siluet: siluetTex };
export const yukle = () => Promise.all(Object.entries(SRC).map(([k, u]) => new Promise((ok) => { const i = new Image(); i.onload = () => { IMG[k] = i; ok(); }; i.onerror = ok; i.src = u; })));
export const ARAC = arac;
export const MOTOR = motor;
export const YAPI = yapi;
export const doku = (ad) => tex(IMG[ad], { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
// box panels: side panel twice (never mirrored, so the writing stays readable), rear panel, lid
export function kutuGeo(k) {
  const w = k.w, h = k.y1 - k.y0, d = k.z1 - k.z0, g = new THREE.BoxGeometry(w, h, d), u = g.attributes.uv, U = motor.kutuUv;
  ['kyan', 'kyan', 'kust', 'kust', 'karka', 'karka'].forEach((n, f) => { const [a, b, c, e] = U[n]; for (let i = f * 4; i < f * 4 + 4; i++) u.setXY(i, a + (c - a) * u.getX(i), b + (e - b) * u.getY(i)); });
  return g;
}
// light patches: 3 x 3 points that hug the body
export function yama(list, color) {
  const p = [], c = new THREE.Color(color), col = [];
  for (const q of list) for (let r = 0; r < 2; r++) for (let s = 0; s < 2; s++) {
    const a = q[r * 3 + s], b = q[r * 3 + s + 1], d = q[r * 3 + s + 3], e = q[r * 3 + s + 4];
    p.push(...a, ...d, ...b, ...b, ...d, ...e);
  }
  for (let i = 0; i < p.length / 3; i++) col.push(c.r, c.g, c.b);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
// cut-out pictures: `n` crossed planes, both sides, lit as if they face the sky
export function kesmeGeo(ad, h, n = 1, flip = false) {
  const [u0, v0, u1, v1, o] = kesme[ad], w = (h * o) / 2, p = [], u = [], N = [];
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI, x = Math.cos(a) * w, z = Math.sin(a) * w;
    for (const s of [1, -1]) {
      const A = [-x * s, 0, -z * s], B = [x * s, 0, z * s], C = [x * s, h, z * s], D = [-x * s, h, -z * s], m = flip ? -s : s, l = m > 0 ? u0 : u1, r = m > 0 ? u1 : u0;
      p.push(...A, ...B, ...C, ...A, ...C, ...D); u.push(l, v0, r, v0, r, v1, l, v0, r, v1, l, v1);
      for (let i = 0; i < 6; i++) N.push(0, 0.86, 0.5);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g;
}
// the bike sheet with the paint of one bike changed
export function boyali(hex) {
  if (!hex) return IMG.motor;
  const W = IMG.motor.width, H = IMG.motor.height, mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c.getContext('2d', { willReadFrequently: true }); };
  const a = mk(), b = mk(); a.drawImage(IMG.motor, 0, 0); b.drawImage(IMG.boya, 0, 0, W, H);
  const h = Math.min(H, Math.ceil(H * motor.dolu)), A = a.getImageData(0, 0, W, h), B = b.getImageData(0, 0, W, h).data, d = A.data, c = new THREE.Color(hex), R = c.r ** (1 / 2.2) * 255, G = c.g ** (1 / 2.2) * 255, Z = c.b ** (1 / 2.2) * 255;
  for (let i = 0; i < d.length; i += 4) {
    const m = B[i] / 255; if (m < 0.05) continue;
    const l = (d[i] * 0.35 + d[i + 1] * 0.5 + d[i + 2] * 0.15) / 255, t = l < 0.5 ? 0.55 + l * 1.5 : 0.35 + l * 0.75, w = Math.max(0, l - (l < 0.5 ? 0.42 : 0.92)) * 250;
    d[i] += (Math.min(255, R * t + w) - d[i]) * m; d[i + 1] += (Math.min(255, G * t + w) - d[i + 1]) * m; d[i + 2] += (Math.min(255, Z * t + w) - d[i + 2]) * m;
  }
  a.putImageData(A, 0, 0); return a.canvas;
}
