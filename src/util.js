import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const KMH = 1 / 3.6;

// Small seeded generator, so a route always looks the same while you ride it.
export function rng(seed) {
  let a = seed >>> 0;
  const f = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.range = (lo, hi) => lo + (hi - lo) * f();
  f.int = (lo, hi) => Math.floor(f.range(lo, hi + 1));
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  f.chance = (p) => f() < p;
  return f;
}

// --- low-poly building blocks: every part becomes vertex-coloured, non-indexed geometry
const tmpC = new THREE.Color();
export function paint(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const n = g.attributes.position.count;
  const c = new Float32Array(n * 3);
  tmpC.set(color);
  for (let i = 0; i < n; i++) c.set([tmpC.r, tmpC.g, tmpC.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
// box; `top` = [scaleX, scaleZ, shiftZ] tapers the upper face
export function box(w, h, d, x, y, z, color, top) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (top) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) {
      p.setX(i, p.getX(i) * top[0]);
      p.setZ(i, p.getZ(i) * top[1] + (top[2] || 0));
    }
  }
  g.translate(x, y, z);
  return paint(g, color);
}
export function cyl(r1, r2, h, x, y, z, color, seg = 8, rot) {
  const g = new THREE.CylinderGeometry(r1, r2, h, seg);
  if (rot) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)));
  g.translate(x, y, z);
  return paint(g, color);
}
export function ball(r, x, y, z, color, sx = 1, sy = 1, sz = 1, det = 1) {
  const g = new THREE.IcosahedronGeometry(r, det);
  g.scale(sx, sy, sz);
  g.translate(x, y, z);
  return paint(g, color);
}
export function bar(a, b, r, color, seg = 6) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
  const g = new THREE.CylinderGeometry(r, r, d.length(), seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return paint(g, color);
}
// uv = a point (texel to use for flat coloured parts) or null to keep existing uvs
export function merge(parts, uv) {
  for (const g of parts) {
    if (uv && !g.userData.keepUv) {
      const n = g.attributes.position.count, a = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) a.set(uv, i * 2);
      g.setAttribute('uv', new THREE.BufferAttribute(a, 2));
    }
    g.computeVertexNormals();
  }
  return mergeGeometries(parts, false);
}
export const lambert = (o = {}) => new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, ...o });
