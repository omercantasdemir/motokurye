import * as THREE from 'three';
import { City } from './city.js';
import { Route, ZONES } from './route.js';
import { Ride, lightState } from './sim.js';
import { vehicles, bike, parkedCG, rakip, RENK } from './models.js';
import { IMG, tex, doku, yukle } from './kaplama.js';
import { glowTex } from './atlas.js';
import { clamp, damp, lerp, lambert, merge, box } from './util.js';
import { Audio } from './audio.js';
import { UI } from './ui.js';
import { BIKES, offers, SAATLER } from './data.js';
import { load, save } from './save.js';

// noon, afternoon, sunset, dusk, night
const SKY = [
  { top: '#3d8fd6', bot: '#cfe6f2', fog: '#c9dfe9', sun: '#fff3dc', si: 3.0, sunV: [0.5, 1, 0.35], hs: '#cfe4f5', hg: '#9a8f7c', hi: 1.75, night: 0, ring: '#ffffff' },
  { top: '#4a93cf', bot: '#f3e3c0', fog: '#e8dcc0', sun: '#ffe2ab', si: 3.0, sunV: [-0.8, 0.62, 0.3], hs: '#cfdcea', hg: '#a08c70', hi: 1.55, night: 0, ring: '#fff0d6' },
  { top: '#3c4f8f', bot: '#ff9e5e', fog: '#e9a477', sun: '#ff9b52', si: 3.0, sunV: [-0.75, 0.24, -0.62], hs: '#b9a4c4', hg: '#8a6450', hi: 1.35, night: 0.35, ring: '#e79f86' },
  { top: '#131c40', bot: '#6d5a86', fog: '#54507a', sun: '#8f9be0', si: 0.9, sunV: [0.4, 0.7, 0.5], hs: '#6d78b8', hg: '#4b4458', hi: 1.15, night: 0.8, ring: '#4d4b7c' },
  { top: '#070b1c', bot: '#23304f', fog: '#1c2741', sun: '#9fb4ff', si: 0.65, sunV: [-0.4, 0.9, 0.3], hs: '#6474a6', hg: '#45434e', hi: 1.05, night: 1, ring: '#1c2646' },
];
const C = (h) => new THREE.Color(h);

class Game {
  constructor() {
    this.save = load();
    const cv = document.getElementById('c');
    this.r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap;
    this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.12;
    this.scene = new THREE.Scene(); this.scene.fog = new THREE.Fog('#fff', 60, 380);
    this.cam = new THREE.PerspectiveCamera(62, 1, 0.1, 1600);
    this.sun = new THREE.DirectionalLight('#fff', 3); this.sun.castShadow = true;
    const sc = this.sun.shadow; sc.mapSize.set(2048, 2048); Object.assign(sc.camera, { left: -48, right: 48, top: 60, bottom: -40, near: 1, far: 260 }); sc.bias = -0.0006; sc.normalBias = 0.05;
    this.hemi = new THREE.HemisphereLight('#fff', '#999', 1.5);
    this.head = new THREE.SpotLight('#ffe9bd', 0, 46, 0.5, 0.65, 1.1);
    this.scene.add(this.sun, this.sun.target, this.hemi, this.head, this.head.target);
    this.backdrop();
    this.city = new City(); this.scene.add(this.city.group);
    this.V = vehicles();
    this.carMat = new THREE.MeshLambertMaterial({ map: tex(IMG.arac) }); const isik = tex(IMG.isik, { colorSpace: THREE.NoColorSpace }), lamba = (color, z) => new THREE.MeshBasicMaterial({ color, alphaMap: isik, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -z, polygonOffsetUnits: -z });
    this.liteMat = lamba('#fff4d2', 2); this.brakeMat = lamba('#ff2413', 2); this.blinkMat = lamba('#ffa21a', 4); this.blinkMat.opacity = 0.85;
    this.glowMat = new THREE.SpriteMaterial({ map: glowTex(), color: '#ffe6b0', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.8 });
    this.redGlow = new THREE.SpriteMaterial({ map: this.glowMat.map, color: '#ff3420', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.6 });
    this.pool = {}; this.shown = new Map();
    this.bits(); this.weather();
    this.setBike(this.save.bike);
    this.sound = new Audio(); Object.assign(this.sound.vol, this.save.vol);
    this.inp = { gas: 0, brake: 0, steer: 0, horn: false, boost: false }; this.keys = {};
    this.controls();
    this.ui = new UI(this);
    this.shake = 0; this.time = 0; this.state = 'menu';
    addEventListener('resize', () => this.size()); this.size();
    this.menuScene();
    this.last = performance.now();
    if (!window.TEST) { const loop = (t) => { requestAnimationFrame(loop); const dt = Math.min(0.05, (t - this.last) / 1000); this.last = t; this.frame(dt); }; requestAnimationFrame(loop); }
  }
  size() {
    const w = innerWidth, h = innerHeight, q = this.save.kalite;
    this.r.setPixelRatio(Math.min(devicePixelRatio, q === 2 ? 2 : q === 1 ? 1.25 : 0.8)); this.r.setSize(w, h, false);
    this.r.shadowMap.enabled = q > 0; this.sun.castShadow = q > 0;
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
  }
  backdrop() {
    this.skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: C('#fff') }, b: { value: C('#fff') }, s: { value: new THREE.Vector3(0, 1, 0) }, sc: { value: C('#fff') }, st: { value: 0 } },
      vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `varying vec3 d; uniform vec3 a,b,s,sc; uniform float st;
        float h(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); }
        void main(){ vec3 n=normalize(d); float y=max(n.y,0.); vec3 c=mix(b,a,pow(y,.55)); float k=max(dot(n,normalize(s)),0.);
        c+=sc*(pow(k,700.)*1.6+pow(k,18.)*.28); vec2 g=floor(vec2(atan(n.x,n.z)*160.,n.y*190.)); c+=st*step(.9965,h(g))*y*1.5; gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        }` });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1400, 32, 16), this.skyMat); this.scene.add(this.sky);
    this.ringMat = new THREE.MeshBasicMaterial({ map: doku('siluet'), transparent: true, fog: false, depthWrite: false, side: THREE.BackSide }); this.ringMat.map.repeat.x = 6; this.ringMat.map.wrapT = THREE.ClampToEdgeWrapping;
    this.ring = new THREE.Mesh(new THREE.CylinderGeometry(900, 900, 240, 64, 1, true), this.ringMat); this.ring.renderOrder = -1; this.scene.add(this.ring);
    const dz = doku('deniz'); dz.repeat.set(65, 65 / 1.5); // one tile is 40 x 60 m; the plane moves in those steps
    this.sea = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2600), new THREE.MeshLambertMaterial({ map: dz })); this.sea.geometry.rotateX(-Math.PI / 2); this.scene.add(this.sea);
    this.clouds = new THREE.Group(); this.cloudMat = new THREE.SpriteMaterial({ map: glowTex(), color: '#fff', transparent: true, opacity: 0.55, depthWrite: false, fog: false });
    for (let i = 0; i < 11; i++) { const g = new THREE.Group(); for (let k = 0; k < 9; k++) { const m = new THREE.Sprite(this.cloudMat), w = 70 + ((i * 17 + k * 23) % 60); m.position.set(k * 24 - 96, ((k * 11 + i * 5) % 17) * (k > 1 && k < 7 ? 1.5 : 0.4), 0); m.scale.set(w * 1.5, w * 0.72, 1); g.add(m); } const a = i * 0.57; g.position.set(Math.cos(a) * 800, 215 + (i % 4) * 55, Math.sin(a) * 800); g.rotation.y = -a + Math.PI / 2; this.clouds.add(g); }
    this.scene.add(this.clouds);
  }
  setSky(i, rain) {
    const p = SKY[i], g = C('#7f8a92').multiplyScalar(lerp(1, 0.28, p.night)), k = rain ? 0.72 : 0, mix = (h) => C(h).lerp(g, k);
    this.skyMat.uniforms.a.value = mix(p.top); this.skyMat.uniforms.b.value = mix(p.bot); this.skyMat.uniforms.s.value.set(...p.sunV); this.skyMat.uniforms.sc.value = C(p.sun).multiplyScalar(rain ? 0.05 : p.night > 0.7 ? 0.35 : 1); this.skyMat.uniforms.st.value = rain ? 0 : p.night > 0.7 ? p.night : 0;
    this.scene.fog.color = mix(p.fog); this.scene.fog.near = rain ? 25 : 60; this.scene.fog.far = rain ? 250 : 390;
    this.sun.color = C(p.sun); this.sun.intensity = p.si * (rain ? 0.35 : 1); this.sunV = new THREE.Vector3(...p.sunV).normalize();
    this.hemi.color = mix(p.hs); this.hemi.groundColor = C(p.hg); this.hemi.intensity = p.hi * (rain ? 1.35 : 1) * (1 + p.night * 1.15);
    this.ringMat.color = mix(p.ring); this.cloudMat.color = mix(p.night > 0.6 ? '#39405f' : i === 2 ? '#ffc7a0' : '#ffffff'); this.cloudMat.opacity = p.night > 0.6 ? 0.3 : 0.5;
    this.sea.material.color = mix(['#ffffff', '#fff1da', '#e8a79a', '#6a6fa8', '#39466f'][i]);
    this.night = p.night; const n = Math.max(p.night, rain ? 0.35 : 0);
    this.city.bMat.emissiveIntensity = n * 1.15; this.city.poolMat.opacity = p.night * 0.85; this.city.lampMat.color.setScalar(p.night > 0.3 ? 1.5 : 0.75);
    const yer = 1 + p.night * 0.7; this.city.road.color = C(rain ? '#a3a8b2' : '#ffffff').multiplyScalar(yer * 1.12); this.city.tas.color.setScalar(yer); this.city.cim.color.setScalar(yer); this.head.intensity = n > 0.3 ? 48 * Math.max(0.5, p.night) : 0;
  }
  weather() {
    const n = 1100, p = new Float32Array(n * 6); this.drops = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { this.drops[i * 3] = (Math.random() - 0.5) * 44; this.drops[i * 3 + 1] = Math.random() * 18; this.drops[i * 3 + 2] = (Math.random() - 0.5) * 44; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#cfdbe6', transparent: true, opacity: 0.42, fog: false })); this.rain.frustumCulled = false; this.rain.visible = false; this.scene.add(this.rain);
  }
  bits() { // smoke, sparks, dust
    this.puffs = []; const t = this.glowMat.map;
    for (let i = 0; i < 70; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.visible = false; s.userData = { l: 0, v: new THREE.Vector3() }; this.scene.add(s); this.puffs.push(s); }
  }
  puff(x, y, z, o = {}) {
    const s = this.puffs.find((q) => !q.visible); if (!s) return;
    s.visible = true; s.position.set(x, y, z); s.scale.setScalar(o.size || 0.3); s.material.color.set(o.color || '#dfe3e6'); s.material.opacity = o.op || 0.5; s.material.blending = o.add ? THREE.AdditiveBlending : THREE.NormalBlending;
    Object.assign(s.userData, { l: o.life || 1, m: o.life || 1, g: o.g || 0, grow: o.grow ?? 1.2, op: o.op || 0.5 }); s.userData.v.set(...(o.v || [0, 0.5, 0]));
  }
  setBike(kind) {
    if (this.b) this.scene.remove(this.b.root);
    const st = this.save.renk[kind] || BIKES[kind].renk;
    this.b = bike(kind, st === BIKES[kind].renk ? null : RENK[st]); this.scene.add(this.b.root);
  }
  controls() {
    const map = { KeyW: 'gas', ArrowUp: 'gas', KeyS: 'brake', ArrowDown: 'brake', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'horn', ShiftLeft: 'boost', ShiftRight: 'boost' };
    addEventListener('keydown', (e) => {
      if (e.code === 'F11' || (e.altKey && e.code === 'Enter')) { e.preventDefault(); this.full(); return; }
      if (map[e.code]) { this.keys[map[e.code]] = 1; if (this.state === 'sur') e.preventDefault(); }
      if (e.code === 'Escape' || e.code === 'KeyP') { if (this.state === 'sur') this.ui.pause(); else this.ui.back(); }
      if (e.code === 'KeyM') { this.sound.vol.muzik = this.sound.vol.muzik > 0 ? 0 : 0.5; this.sound.setVol(); this.save.vol = { ...this.sound.vol }; save(this.save); }
      if (e.code === 'Enter' && this.state !== 'sur' && document.activeElement === document.body) this.ui.enter();
    });
    addEventListener('keyup', (e) => { if (map[e.code]) this.keys[map[e.code]] = 0; });
    addEventListener('blur', () => { this.keys = {}; if (this.state === 'sur') this.ui.pause(); });
    addEventListener('pointerdown', () => this.sound.start(), { capture: true }); addEventListener('keydown', () => this.sound.start(), { capture: true, once: true });
  }
  full() { if (window.ipc) window.ipc.postMessage('tamekran'); else if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.(); }
  read() {
    const k = this.keys, i = this.inp; i.gas = k.gas ? 1 : 0; i.brake = k.brake ? 1 : 0; let st = (k.right ? 1 : 0) - (k.left ? 1 : 0); i.horn = !!k.horn; i.boost = !!k.boost;
    const g = navigator.getGamepads?.().find?.((q) => q);
    if (g) { const b = (n) => g.buttons[n]?.value || 0; i.gas = Math.max(i.gas, b(7), b(0)); i.brake = Math.max(i.brake, b(6), b(1)); if (Math.abs(g.axes[0]) > 0.14) st = g.axes[0]; if (b(14)) st = -1; if (b(15)) st = 1; i.horn ||= !!b(2) || !!b(3); i.boost ||= !!b(5) || !!b(4); if (b(9) && !this.padStart && this.state === 'sur') this.ui.pause(); this.padStart = b(9); }
    i.steer = clamp(st, -1, 1);
  }

  menuScene() { // the bike parked by the sea at sunset
    this.state = 'menu'; this.ride = null; this.clearCars();
    if (!this.menuRt) { this.menuRt = new Route([{ type: 'sahil', len: 700 }], 4); this.menuRt.bos = 330; }
    this.city.build(this.menuRt); this.rt = this.menuRt; this.setSky(2, false); this.rain.visible = false; this.sound.quiet();
    this.b.root.visible = true;
  }
  start(order) {
    const s = this.save;
    this.order = order; this.rt = new Route(order.plan, order.seed);
    const hasFast = order.plan.some((p) => p.type === 'otoyol' || p.type === 'kopru'), city = order.plan.some((p) => p.type === 'mahalle' || p.type === 'cadde');
    const rival = !s.motorlar.includes('pilder') && s.gun >= 2 && s.slot >= 3 && hasFast;
    const cg = !s.motorlar.includes('cg') && city && (order.seed % 100 < 45 || s.toplam >= 6);
    this.ride = new Ride(this.rt, { up: s.up, rain: order.rain, kind: order.item.kind, day: s.gun, hp: s.hp, bike: s.bike, rival, cg }, this.V);
    this.ride.guests(0);
    this.city.build(this.rt); this.clearCars();
    if (this.ride.cg) this.parkCG();
    const p = this.ride.p; this.cs = p.s; this.cx = p.x; this.roll = 0; this.fov = 62;
    this.setSky(Math.min(4, s.slot), order.rain); this.rain.visible = !!order.rain;
    this.count = 3.2; this.state = 'sur'; this.shake = 0; this.endT = 0; this.acc = 0;
    this.draw(0); this.ui.hud(true);
  }
  parkCG() {
    const c = this.ride.cg, h = this.rt.at(this.rt.half, c.s), g = new THREE.Group(), P = new THREE.Vector3(), hd = this.rt.pos(c.s, h + 1.7, P);
    this.cgGeo ||= parkedCG();
    const m = new THREE.Mesh(this.cgGeo, (this.cgMat ||= new THREE.MeshLambertMaterial({ map: tex(IMG.motor) }))); m.rotation.y = 0.5; m.rotation.z = 0.07; m.castShadow = true; g.add(m);
    const T = new THREE.Mesh(this.city.kes.masa, this.city.kMat); T.position.set(0.9, 0, 2.2); g.add(T);
    const G = new THREE.Mesh(this.city.kes.insanlar[2], this.city.kMat); G.position.set(0.9, 0, 1.2); G.castShadow = true; g.add(G);
    g.position.copy(P); g.position.y += 0.17; g.rotation.y = hd; this.city.group.add(g); this.city.shared.add(this.cgGeo); this.cgMesh = m;
  }
  clearCars() { for (const m of this.shown.values()) { m.visible = false; (this.pool[m.userData.type] ||= []).push(m); } this.shown.clear(); if (this.rvMesh) this.rvMesh.visible = false; }
  carMesh(type) {
    const f = this.pool[type]?.pop(); if (f) { f.visible = true; return f; }
    const T = this.V[type], g = new THREE.Group(), b = new THREE.Mesh(T.body, this.carMat); b.castShadow = b.receiveShadow = true;
    const br = new THREE.Mesh(T.brake, this.brakeMat); const li = new THREE.Mesh(T.lights, this.liteMat); g.add(b, li, br);
    const bl = T.blink.map((q) => { const m = new THREE.Mesh(q, this.blinkMat); m.visible = false; g.add(m); return m; });
    const gl = [-1, 1].map((q) => { const s = new THREE.Sprite(this.glowMat); s.position.set(q * T.W * 0.36, T.lampY, -T.L / 2 - 0.15); s.scale.setScalar(1.5); g.add(s); return s; });
    const rg = new THREE.Sprite(this.redGlow); rg.position.set(0, T.tailY, T.L / 2 + 0.2); rg.scale.set(2.6, 1, 1); g.add(rg);
    g.userData = { type, br, bl, gl, rg, li }; this.scene.add(g); return g;
  }
  syncCars() {
    const R = this.ride, rt = this.rt, seen = new Set(), P = new THREE.Vector3(), n = this.night > 0.3 || R.rain;
    const put = (c, s, x, yaw, fixed) => {
      seen.add(c.id); let m = this.shown.get(c.id); if (!m) this.shown.set(c.id, (m = this.carMesh(c.type)));
      const h = rt.pos(s, x, P); m.position.copy(P); m.position.y += 0.02; m.rotation.set(0, 0, 0); m.rotation.order = 'YXZ'; m.rotation.y = h + yaw; m.rotation.x = fixed ? 0 : rt.slope(s) * (Math.abs(yaw) > 2 ? -1 : 1);
      // nothing may stand between the camera and the bike
      const bk0 = 5.6 + Math.max(0, R.p.v) * 0.035; m.visible = !(s + c.L / 2 > R.p.s - bk0 - 0.6 && s - c.L / 2 < R.p.s - 1.2 && Math.abs(x - this.cx * 0.93) < c.W / 2 + 0.5);
      const u = m.userData, bk = c.brake || fixed === 'park'; u.br.visible = !!c.brake; const bl = Math.floor(this.time * 2.6) % 2 === 0;
      u.bl[0].visible = bl && (c.blink < 0 || fixed === 'park'); u.bl[1].visible = bl && (c.blink > 0 || fixed === 'park');
      const far = Math.abs(s - R.p.s) < 170; u.li.visible = n; u.gl.forEach((q) => (q.visible = n && far)); u.rg.visible = n && far; if (n) u.rg.scale.set(bk ? 3.4 : 2.1, bk ? 1.5 : 0.8, 1);
    };
    for (const c of R.cars) put(c, c.s, c.x, (c.dir > 0 ? 0 : Math.PI) - (c.yaw || 0), false);
    for (const c of R.statics) if (Math.abs(c.s - R.p.s) < 350) put(c, c.s, c.x, 0, 'park');
    for (const c of R.cross) put(c, c.s, c.x, c.dir > 0 ? -Math.PI / 2 : Math.PI / 2, 'x');
    for (const [id, m] of this.shown) if (!seen.has(id)) { m.visible = false; this.shown.delete(id); (this.pool[m.userData.type] ||= []).push(m); }
    const q = R.rv;
    if (q) {
      if (!this.rvMesh) { const g = rakip(), s = new THREE.Sprite(this.redGlow); s.position.set(0, 0.65, 1.15); s.scale.set(1.2, 0.8, 1); g.add(s); this.scene.add(g); this.rvMesh = g; }
      const h = rt.pos(q.s, q.x, P); this.rvMesh.visible = true; this.rvMesh.position.copy(P); this.rvMesh.rotation.order = 'YXZ'; this.rvMesh.rotation.set(rt.slope(q.s), h, -(q.lean || 0));
    } else if (this.rvMesh) this.rvMesh.visible = false;
  }
  events() {
    const R = this.ride, p = R.p;
    for (const e of R.ev) {
      this.sound.play(e.k === 'cg' || e.k === 'rivalwin' ? 'teslim' : e.k === 'rivallose' ? 'olmadi' : e.k);
      this.ui.event(e);
      const w = this.b.root.position;
      if (e.k === 'dustu') { this.shake = 1; this.fallDir = p.x > 0 ? 1 : -1; for (let i = 0; i < 14; i++) this.puff(w.x, w.y + 0.3, w.z, { v: [(Math.random() - 0.5) * 5, Math.random() * 2.6, (Math.random() - 0.5) * 5], size: 0.6, life: 0.9, color: '#b9b2a6', op: 0.6 }); for (let i = 0; i < 12; i++) this.puff(w.x, w.y + 0.2, w.z, { v: [(Math.random() - 0.5) * 9, Math.random() * 4, (Math.random() - 0.5) * 9], size: 0.14, life: 0.5, color: '#ffc861', op: 1, add: 1, g: 9, grow: 0 }); }
      if (e.k === 'surttu' || e.k === 'surt') { this.shake = Math.max(this.shake, 0.3); for (let i = 0; i < 6; i++) this.puff(w.x, w.y + 0.5, w.z, { v: [(Math.random() - 0.5) * 5, Math.random() * 3, (Math.random() - 0.5) * 5], size: 0.12, life: 0.4, color: '#ffd27a', op: 1, add: 1, g: 9, grow: 0 }); }
      if (e.k === 'cukur' || e.k === 'konma') this.shake = Math.max(this.shake, 0.4);
      if (e.k === 'cg' && !this.save.motorlar.includes('cg')) { this.save.motorlar.push('cg'); save(this.save); if (this.cgMesh) this.cgMesh.visible = false; }
      if (e.k === 'rivalwin' && !this.save.motorlar.includes('pilder')) { this.save.motorlar.push('pilder'); save(this.save); }
    }
    R.ev.length = 0;
  }
  frame(dt) {
    this.time += dt; this.read();
    if (this.state === 'sur') {
      const R = this.ride;
      if (this.count > 0) { const a = Math.ceil(this.count - 0.2); this.count -= dt; const b = Math.ceil(this.count - 0.2); if (a !== b) { this.ui.countdown(b); this.sound.play(b > 0 ? 'say' : 'basla'); } }
      else if (!R.done) { this.acc += dt; while (this.acc >= 1 / 120) { this.acc -= 1 / 120; R.step(1 / 120, this.inp); if (R.done) break; } this.events(); }
      else { this.endT += dt; if (this.endT > 1.5) { this.state = 'sonuc'; this.sound.quiet(); this.ui.hud(false); this.ui.result(this.finish()); } }
      this.sound.engine(R.p.down ? 0 : Math.max(0, R.p.v), this.inp.gas && !R.p.down && !R.done, R.p.boosting, R.rain);
      this.ui.tick(R);
    }
    if (this.state !== 'dur') this.draw(dt);
  }
  finish() { // pay and progress
    const s = this.save, q = this.ride.result(this.order.pay);
    s.hp = Math.max(0, q.hp); if (q.why === 'ariza') { q.cekici = 90; q.total -= 90; s.hp = 35; }
    s.para = Math.max(0, s.para + q.total); s.gunKazanc += q.total; s.slot++; if (q.ok) { s.toplam++; s.puan.push(q.stars); if (s.puan.length > 30) s.puan.shift(); s.makas += q.makas; s.rekor = Math.max(s.rekor, q.best); }
    save(s); this.sound.play(q.ok ? 'teslim' : 'olmadi'); return q;
  }
  draw(dt) {
    const P = new THREE.Vector3(), b = this.b, rt = this.rt, cam = this.cam;
    if (this.state === 'menu' || this.state === 'garaj') {
      const g = this.state === 'garaj', s = 330, h = rt.pos(s, rt.at(rt.half, s) - 1.3, P);
      b.root.position.copy(P); b.root.position.y += 0.01; b.root.rotation.set(0, h, 0); b.lean.rotation.z = -0.1; b.lean.position.y = 0; b.head.rotation.y = Math.sin(this.time * 0.5) * 0.35; b.lamp.visible = b.tail.visible = false; b.rider.visible = !g;
      const a = h + (g ? this.time * 0.35 : 2.55 + Math.sin(this.time * 0.13) * 0.22), d = g ? 3.3 : 4.3, off = innerWidth / innerHeight > 1.1 ? (g ? 0.95 : 1.25) : 0;
      cam.position.set(P.x + Math.sin(a) * d, P.y + (g ? 1.35 : 1.0), P.z + Math.cos(a) * d); cam.fov = 48; cam.updateProjectionMatrix();
      const rx = Math.cos(a), rz = -Math.sin(a); cam.lookAt(P.x + rx * off * (g ? 1 : -1), P.y + 0.85, P.z + rz * off * (g ? 1 : -1)); this.cs = s;
      this.light(P, dt); return;
    }
    const R = this.ride, p = R.p, h = rt.pos(p.s, p.x, P), sl = rt.slope(p.s); b.rider.visible = true;
    // the bike
    b.root.position.copy(P); b.root.position.y += p.y + (p.kerb ? 0.13 : 0); b.root.rotation.order = 'YXZ'; b.root.rotation.set(sl + clamp(p.vy * 0.05, -0.2, 0.25), h - clamp(p.vx * 0.03, -0.22, 0.22), 0);
    if (p.down > 0) { const k = clamp((2.1 - p.down) * 4, 0, 1), up = clamp(p.down * 2.4, 0, 1); b.lean.rotation.z = -(this.fallDir || 1) * 1.35 * k * up; b.lean.position.y = 0.18 * k * up; b.root.rotation.y += (this.fallDir || 1) * 0.8 * k * up; }
    else { b.lean.rotation.z = -p.lean; b.lean.position.y = 0; }
    b.root.visible = !(p.inv > 0 && Math.floor(this.time * 12) % 3 === 0);
    b.rider.position.y = Math.sin(this.time * 34) * 0.004 * (p.kerb ? 6 : 1) * (b.kind === 'cg' ? 3 : 1); b.head.rotation.z = p.lean * 0.5; b.head.rotation.y = -clamp(p.vx * 0.05, -0.4, 0.4); b.bag.rotation.z = Math.sin(this.time * 17) * 0.01 * Math.min(1, p.v / 10);
    b.tail.visible = p.braking || this.head.intensity > 0; b.tail.material.color.setScalar(p.braking ? 1 : 0.55); b.lamp.visible = this.head.intensity > 0;
    // exhaust: the lower the health, the whiter the smoke
    if (dt && !p.down && (this.smokeT = (this.smokeT || 0) - dt) < 0) { const bad = 1 - p.hp / 100; this.smokeT = bad > 0.3 ? 0.06 : 0.22; const c = Math.cos(h), q = Math.sin(h); this.puff(P.x + 0.22 * c + 1.1 * q, P.y + 0.42, P.z - 0.22 * q + 1.1 * c, { v: [q * 0.8, 0.5, c * 0.8], size: 0.16 + bad * 0.3, life: 0.5 + bad * 0.9, op: 0.12 + bad * 0.42, color: '#f0f2f4', grow: 1.6 + bad * 2 }); if (p.boosting) this.puff(P.x + 0.22 * c + 1.1 * q, P.y + 0.42, P.z - 0.22 * q + 1.1 * c, { v: [q * 2, 0.2, c * 2], size: 0.35, life: 0.22, op: 0.9, color: '#ff9a3c', add: 1, grow: 0 }); }
    this.syncCars();
    // cones that were hit fly off by themselves: only the sound tells, the row stays readable
    for (const g of this.city.signals) { const st = lightState(g.l, R.t); if (g.st !== st) { g.st = st; this.city.setSignal(g, st); } }
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 4); this.city.beamMat.opacity = 0.5 + pulse * 0.3; this.city.padMat.opacity = 0.35 + pulse * 0.3;
    // camera
    const k = dt ? 1 : 0, v = Math.max(0, p.v); this.cs = p.s; this.cx = k ? damp(this.cx, p.x, 7, dt) : p.x;
    const back = 5.4 + v * 0.035 - (p.boosting ? 0.4 : 0), A = new THREE.Vector3(), L = new THREE.Vector3();
    rt.pos(p.s - back, this.cx * 0.93, A); rt.pos(p.s + 13, this.cx * 0.86, L);
    A.y = Math.max(A.y, P.y - 0.4) + 2.55 + p.y * 0.4; L.y += 1.15;
    this.shake = Math.max(0, this.shake - dt * 1.8); const sh = this.shake * this.shake * 0.5 + (p.kerb && v > 3 ? 0.02 : 0) + (p.boosting ? 0.012 : 0); A.x += (Math.random() - 0.5) * sh; A.y += (Math.random() - 0.5) * sh; A.z += (Math.random() - 0.5) * sh;
    cam.position.copy(A); cam.lookAt(L); this.roll = damp(this.roll || 0, p.lean * 0.13, 6, dt); cam.rotateZ(-this.roll);
    this.fov = damp(this.fov || 62, 58 + v * 0.62 + (p.boosting ? 9 : 0), 4, dt); if (Math.abs(cam.fov - this.fov) > 0.05) { cam.fov = this.fov; cam.updateProjectionMatrix(); }
    if (this.head.intensity > 0) { rt.pos(p.s + 0.8, p.x, L); this.head.position.set(L.x, L.y + 1.2, L.z); rt.pos(p.s + 16, p.x, L); this.head.target.position.copy(L); }
    this.light(P, dt);
  }
  light(P, dt) {
    const cam = this.cam;
    this.sun.target.position.copy(P); this.sun.position.copy(P).addScaledVector(this.sunV, 120);
    this.sky.position.copy(cam.position); this.ring.position.set(cam.position.x, 104, cam.position.z); this.clouds.position.set(cam.position.x, 0, cam.position.z);
    this.sea.position.set(Math.round(cam.position.x / 40) * 40, 0, Math.round(cam.position.z / 60) * 60);
    this.sea.material.map.offset.set(Math.sin(this.time * 0.13) * 0.05, this.time * 0.008 % 1);
    for (const m of this.city.yuz) m.rotation.y = Math.atan2(cam.position.x - m.position.x, cam.position.z - m.position.z);
    if (dt) { for (const m of this.city.boats) { this.city.sail(m, dt * 4); m.position.y = 0.2 + Math.sin(this.time + m.position.x) * 0.12; } }
    for (const s of this.puffs) if (s.visible) { const u = s.userData; u.l -= dt; if (u.l <= 0) { s.visible = false; continue; } u.v.y -= u.g * dt; s.position.addScaledVector(u.v, dt); s.scale.addScalar(u.grow * dt); s.material.opacity = u.op * (u.l / u.m); }
    if (this.rain.visible) {
      const a = this.rain.geometry.attributes.position.array, d = this.drops, v = this.ride ? this.ride.p.v : 0, f = new THREE.Vector3(); cam.getWorldDirection(f);
      for (let i = 0; i < d.length; i += 3) { d[i + 1] -= dt * 19; d[i] -= f.x * v * dt; d[i + 2] -= f.z * v * dt; for (const q of [0, 2]) if (d[i + q] < -22) d[i + q] += 44; else if (d[i + q] > 22) d[i + q] -= 44; if (d[i + 1] < 0) d[i + 1] += 18; const o = i * 2; a[o] = cam.position.x + d[i]; a[o + 1] = cam.position.y - 8 + d[i + 1]; a[o + 2] = cam.position.z + d[i + 2]; a[o + 3] = a[o] + f.x * v * 0.018; a[o + 4] = a[o + 1] + 0.42; a[o + 5] = a[o + 2] + f.z * v * 0.018; }
      this.rain.geometry.attributes.position.needsUpdate = true;
    }
    if (!window.NODRAW) this.r.render(this.scene, cam);
  }
}
const go = () => yukle().then(() => { window.game = new Game(); });
Promise.all(['800 46px "Barlow Condensed"', '700 46px "Barlow Condensed"', '600 20px "Barlow Condensed"'].map((f) => document.fonts.load(f, 'ĞÜŞİÖÇğı'))).then(go, go);
export { offers, SAATLER, ZONES };
