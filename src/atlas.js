import * as THREE from 'three';
import { rng } from './util.js';

// One 2048 texture for every building: 8 facades (4 floors x 4 windows each), 16 shop fronts, a white corner.
export const SIZE = 2048;
export const FACADE = 8, SHOPS = 16;
const PAL = ['#e9dcc3', '#e6c9a8', '#d9d4c7', '#e8b9a0', '#cfd8d3', '#e4d79b', '#c9b7a4', '#dfe3e6'];
const SHOP = [
  ['BAKKAL CEMAL', '#c0392b', '#fff'], ['DÖNERCİ HAMDİ', '#e67e22', '#fff8e0'], ['ECZANE', '#fff', '#d11f1f'], ['FIRIN', '#7a4a21', '#ffe3a8'],
  ['BERBER ERCAN', '#1f4e8c', '#fff'], ['TEKEL 7/24', '#ffd21f', '#1d1d1d'], ['ÇAY OCAĞI', '#8c1c13', '#ffe9c9'], ['NALBUR', '#20603d', '#fff'],
  ['KUAFÖR SEVAL', '#b13a7a', '#fff'], ['PİDE LAHMACUN', '#d35400', '#fff'], ['TELEFON TAMİRİ', '#16a5b8', '#fff'], ['EMLAK', '#263a5e', '#ffd21f'],
  ['MANAV', '#3d8b37', '#fff'], ['KIRTASİYE', '#f1c40f', '#16324f'], ['TURŞUCU', '#5f7d1d', '#fff6d0'], ['KURU TEMİZLEME', '#4a6fa5', '#fff'],
];
// pixel rectangles
export const facadeRect = (i) => [(i % 4) * 512, ((i / 4) | 0) * 512, 512, 512];
export const shopRect = (i) => [(i % 4) * 512, 1024 + ((i / 4) | 0) * 192, 512, 192];
const uv = (px, py) => [px / SIZE, 1 - py / SIZE];
export const WHITE = uv(2000, 1900);
export const rectUv = ([x, y, w, h], u0 = 0, v0 = 0, u1 = 1, v1 = 1) => {
  const p = 2; // keep off the neighbours
  const X = (u) => x + p + (w - 2 * p) * u, Y = (v) => y + p + (h - 2 * p) * v;
  return [uv(X(u0), Y(v1)), uv(X(u1), Y(v0))];
};

export function makeAtlas() {
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = SIZE; return c; };
  const day = mk(), night = mk();
  const g = day.getContext('2d'), n = night.getContext('2d');
  const r = rng(77);
  g.fillStyle = '#fff'; g.fillRect(0, 0, SIZE, SIZE);
  n.fillStyle = '#000'; n.fillRect(0, 0, SIZE, SIZE);
  for (let i = 0; i < FACADE; i++) {
    const [X, Y, W, H] = facadeRect(i);
    g.fillStyle = PAL[i]; g.fillRect(X, Y, W, H);
    // stains and floor lines
    for (let k = 0; k < 26; k++) { g.fillStyle = `rgba(60,45,30,${r.range(0.015, 0.05)})`; g.fillRect(X + r.range(0, W - 30), Y + r.range(0, H), r.range(8, 60), r.range(30, 180)); }
    for (let f = 0; f < 4; f++) {
      const fy = Y + f * 128;
      g.fillStyle = 'rgba(0,0,0,.13)'; g.fillRect(X, fy + 122, W, 6);
      for (let c = 0; c < 4; c++) {
        const wide = i % 3 === 1 && c % 2 === 0;
        const ww = wide ? 92 : i === 6 ? 54 : 68, wh = i === 2 ? 84 : 70;
        const wx = X + c * 128 + (128 - ww) / 2, wy = fy + 24;
        g.fillStyle = i % 2 ? '#f6f3ea' : '#7b6a58'; g.fillRect(wx - 5, wy - 5, ww + 10, wh + 10);
        const gl = g.createLinearGradient(0, wy, 0, wy + wh);
        gl.addColorStop(0, '#55707f'); gl.addColorStop(1, '#2d3f4b');
        g.fillStyle = gl; g.fillRect(wx, wy, ww, wh);
        if (r.chance(0.6)) { g.fillStyle = r.pick(['rgba(255,250,235,.75)', 'rgba(230,200,190,.7)', 'rgba(215,225,230,.7)']); const cw = ww * r.range(0.2, 0.45); g.fillRect(wx, wy, cw, wh); if (r.chance(0.6)) g.fillRect(wx + ww - cw, wy, cw, wh); }
        g.fillStyle = i % 2 ? '#f6f3ea' : '#7b6a58'; g.fillRect(wx + ww / 2 - 2, wy, 4, wh);
        g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(wx - 7, wy + wh + 5, ww + 14, 5);
        if (r.chance(0.3)) { g.fillStyle = '#e8e8e4'; g.fillRect(wx + ww - 6, wy + wh + 6, 34, 20); g.fillStyle = '#8b8f90'; g.beginPath(); g.arc(wx + ww + 11, wy + wh + 16, 7, 0, 7); g.fill(); }
        if (r.chance(0.12)) { const cols = ['#c0392b', '#2e86c1', '#f4d03f', '#ecf0f1', '#229954']; g.fillStyle = '#444'; g.fillRect(wx - 6, wy + wh + 12, ww + 12, 2); for (let q = 0; q < 5; q++) { g.fillStyle = r.pick(cols); g.fillRect(wx - 4 + q * 15, wy + wh + 13, 12, r.range(10, 20)); } }
        if (r.chance(0.42)) {
          const col = r.pick(['#ffcf7a', '#ffe0a3', '#fff0c8', '#ffb95e', '#bcd9ff']);
          n.globalAlpha = r.range(0.55, 1); n.fillStyle = col; n.fillRect(wx, wy, ww, wh); n.globalAlpha = 1;
          n.fillStyle = '#000'; n.fillRect(wx + ww / 2 - 2, wy, 4, wh);
        }
      }
    }
  }
  for (let i = 0; i < SHOPS; i++) {
    const [X, Y, W, H] = shopRect(i), [name, bg, fg] = SHOP[i];
    g.fillStyle = '#5a534b'; g.fillRect(X, Y, W, H);
    g.fillStyle = bg; g.fillRect(X + 6, Y + 6, W - 12, 60);
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(X + 6, Y + 60, W - 12, 6);
    n.fillStyle = bg; n.globalAlpha = 0.75; n.fillRect(X + 6, Y + 6, W - 12, 60); n.globalAlpha = 1;
    for (const q of [g, n]) {
      q.fillStyle = fg; q.textAlign = 'center'; q.textBaseline = 'middle';
      q.font = '800 46px "Barlow Condensed", sans-serif';
      q.fillText(name, X + W / 2, Y + 38, W - 40);
    }
    // windows with goods, a door
    const dx = r.chance(0.5) ? 20 : W - 116;
    for (const [wx, ww] of dx === 20 ? [[132, 170], [318, 174]] : [[20, 176], [212, 170]]) {
      g.fillStyle = '#31444c'; g.fillRect(X + wx, Y + 78, ww, 92);
      n.fillStyle = '#ffdf9e'; n.globalAlpha = 0.8; n.fillRect(X + wx, Y + 78, ww, 92); n.globalAlpha = 1;
      for (let k = 0; k < 9; k++) { const c = r.pick(['#d35400', '#c0392b', '#f1c40f', '#27ae60', '#8e44ad', '#ecf0f1']); const bw = r.range(10, 22), bh = r.range(12, 34); const bx = X + wx + 8 + k * (ww - 30) / 9, by = Y + 168 - bh; g.fillStyle = c; g.fillRect(bx, by, bw, bh); n.fillStyle = 'rgba(0,0,0,.55)'; n.fillRect(bx, by, bw, bh); }
    }
    g.fillStyle = '#23303a'; g.fillRect(X + dx, Y + 78, 96, 114); g.fillStyle = '#d8d2c4'; g.fillRect(X + dx + 78, Y + 130, 6, 22);
    n.fillStyle = '#ffe7b5'; n.globalAlpha = 0.6; n.fillRect(X + dx + 6, Y + 84, 84, 100); n.globalAlpha = 1;
  }
  const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  return { map: tex(day), emissive: tex(night) };
}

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
