import * as THREE from 'three';
import * as K from '../../src/kaplama.js';
window.go = async (set, views, sp, dist, bg = '#9fb6c4') => {
  await K.yukle();
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); document.body.appendChild(r.domElement); document.body.style.margin = 0;
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.12;
  const s = new THREE.Scene(); s.background = new THREE.Color(bg); const L = new THREE.DirectionalLight('#fff3dc', 3); L.position.set(.5, 1, .35); s.add(L, new THREE.HemisphereLight('#cfe4f5', '#9a8f7c', 1.75));
  const J = K[set.toUpperCase()], m = new THREE.MeshLambertMaterial({ map: K.tex(K.IMG[set]) }), ks = Object.keys(J), hr = views.length;
  const c = new THREE.PerspectiveCamera(30, innerWidth / (innerHeight / hr), .1, 200); r.autoClear = false; r.setScissorTest(true);
  ks.filter((k) => k !== 'kutuUv').forEach((k, i) => { const q = new THREE.Mesh(K.geo(J[k].g || J[k]), m); if (J[k].b) q.add(new THREE.Mesh(K.geo(J[k].b), m)); if (J[k].kutu) { const t = J[k].kutu, w = new THREE.Mesh(K.kutuGeo(t), m); w.position.set(0, (t.y0 + t.y1) / 2, (t.z0 + t.z1) / 2); q.add(w); } q.position.x = (i - (ks.length - 1) / 2) * sp; q.userData.k = k; s.add(q); });
  views.forEach((v, i) => { s.children.forEach((q) => { if (q.isMesh) q.rotation.y = v[0]; }); const h = innerHeight / hr; r.setViewport(0, (hr - 1 - i) * h, innerWidth, h); r.setScissor(0, (hr - 1 - i) * h, innerWidth, h); c.position.set(0, v[1] * dist, dist); c.lookAt(0, .8, 0); r.clear(); r.render(s, c); });
  document.title = 'ok';
};
