import { clamp } from './util.js';
// All sound is synthesised: engine, horn, knocks, rain and a small looping tune.
export class Audio {
  constructor() { this.vol = { ses: 0.8, muzik: 0.5 }; }
  start() {
    if (this.c) { this.c.resume(); return; }
    const c = (this.c = new AudioContext());
    const comp = c.createDynamicsCompressor(); comp.connect(c.destination);
    this.sfx = c.createGain(); this.sfx.connect(comp); this.mus = c.createGain(); this.mus.connect(comp);
    const nb = (this.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)), d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const loop = (type, f, g) => { const s = c.createBufferSource(); s.buffer = nb; s.loop = true; const q = c.createBiquadFilter(); q.type = type; q.frequency.value = f; const v = c.createGain(); v.gain.value = g; s.connect(q).connect(v).connect(this.sfx); s.start(); return { q, v }; };
    this.wind = loop('bandpass', 500, 0); this.rainN = loop('highpass', 2500, 0);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; lp.Q.value = 2;
    const eg = c.createGain(); eg.gain.value = 0; lp.connect(eg).connect(this.sfx);
    const o1 = c.createOscillator(), o2 = c.createOscillator(), o3 = c.createOscillator(); o1.type = 'sawtooth'; o2.type = 'square'; o3.type = 'sawtooth';
    const g2 = c.createGain(); g2.gain.value = 0.4; o1.connect(lp); o2.connect(g2).connect(lp); o3.connect(lp);
    const am = c.createGain(), lfo = c.createOscillator(); am.gain.value = 0.3; lfo.type = 'square'; lfo.connect(am).connect(eg.gain); // one-cylinder flutter
    this.eng = { o1, o2, o3, lp, eg, am, lfo }; [o1, o2, o3, lfo].forEach((o) => o.start());
    this.setVol(); this.tune();
  }
  setVol() { if (!this.c) return; this.sfx.gain.value = this.vol.ses; this.mus.gain.value = this.vol.muzik * 0.5; }
  engine(v, gas, boost, rain) {
    if (!this.c) return; const t = this.c.currentTime, k = 0.06, e = this.eng, rpm = 46 + Math.min(v, 9) * 8 + v * 2.1 + (gas ? 14 : 0) + (boost ? 26 : 0);
    e.o1.frequency.setTargetAtTime(rpm, t, k); e.o2.frequency.setTargetAtTime(rpm * 0.5, t, k); e.o3.frequency.setTargetAtTime(rpm * 1.51, t, k);
    e.lfo.frequency.setTargetAtTime(rpm / 4, t, k); e.lp.frequency.setTargetAtTime(340 + v * 30 + (gas ? 420 : 0), t, k);
    const g = v < 0 ? 0 : 0.035 + (gas ? 0.045 : 0) + v * 0.0008; e.eg.gain.setTargetAtTime(g, t, k); e.am.gain.setTargetAtTime(g * 0.7, t, k);
    this.wind.v.gain.setTargetAtTime(clamp(v / 40, 0, 1) ** 2 * 0.3, t, 0.1); this.wind.q.frequency.setTargetAtTime(400 + v * 25, t, 0.1);
    this.rainN.v.gain.setTargetAtTime(rain ? 0.05 : 0, t, 0.3);
  }
  quiet() { if (!this.c) return; const t = this.c.currentTime; this.eng.eg.gain.setTargetAtTime(0, t, 0.1); this.eng.am.gain.setTargetAtTime(0, t, 0.1); this.wind.v.gain.setTargetAtTime(0, t, 0.1); this.rainN.v.gain.setTargetAtTime(0, t, 0.2); }
  tone(f, d, type = 'sine', g = 0.2, to, when = 0, out) {
    if (!this.c) return; const c = this.c, t = c.currentTime + when, o = c.createOscillator(), v = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + 0.008); v.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(v).connect(out || this.sfx); o.start(t); o.stop(t + d + 0.05);
  }
  noise(d, f, g = 0.3, type = 'lowpass', when = 0, out) {
    if (!this.c) return; const c = this.c, t = c.currentTime + when, s = c.createBufferSource(), q = c.createBiquadFilter(), v = c.createGain(); s.buffer = this.nb; q.type = type; q.frequency.value = f; v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(q).connect(v).connect(out || this.sfx); s.start(t, Math.random()); s.stop(t + d);
  }
  play(k) {
    const T = (...a) => this.tone(...a), N = (...a) => this.noise(...a);
    ({
      korna: () => { T(520, 0.22, 'square', 0.1); T(655, 0.22, 'square', 0.08); },
      kizgin: () => { T(330, 0.5, 'sawtooth', 0.07); T(415, 0.5, 'sawtooth', 0.06); },
      makas: () => { N(0.22, 1400, 0.22, 'bandpass'); T(880, 0.12, 'triangle', 0.12, 1320); },
      dustu: () => { N(0.5, 700, 0.8); N(1.3, 2600, 0.25, 'bandpass', 0.08); T(110, 0.35, 'square', 0.25, 45); },
      surttu: () => N(0.3, 2200, 0.3, 'bandpass'), surt: () => N(0.05, 3000, 0.05, 'bandpass'), tampon: () => N(0.12, 300, 0.4),
      cukur: () => { N(0.16, 220, 0.8); T(85, 0.16, 'sine', 0.5, 40); }, kasis: () => T(95, 0.18, 'sine', 0.4, 50), konma: () => { N(0.14, 260, 0.6); T(70, 0.16, 'sine', 0.5, 38); },
      koni: () => { N(0.1, 900, 0.4, 'bandpass'); T(240, 0.1, 'triangle', 0.2, 120); }, eds: () => { N(0.08, 5000, 0.35, 'highpass'); T(1900, 0.09, 'square', 0.04, null, 0.05); },
      teslim: () => [587, 740, 880, 1175].forEach((f, i) => T(f, 0.28, 'triangle', 0.2, null, i * 0.09)), olmadi: () => [392, 330, 262].forEach((f, i) => T(f, 0.35, 'triangle', 0.18, null, i * 0.16)),
      tik: () => T(700, 0.05, 'triangle', 0.12), para: () => { T(1318, 0.09, 'square', 0.05); T(1760, 0.2, 'square', 0.05, null, 0.08); }, say: () => T(440, 0.12, 'square', 0.08), basla: () => T(880, 0.35, 'square', 0.09),
    })[k]?.();
  }
  tune() { // D hicaz groove, 104 bpm
    const c = this.c, D = 73.42, sc = [0, 1, 4, 5, 7, 8, 10, 12, 13, 16], hz = (i, o = 0) => D * 2 ** ((sc[((i % 7) + 7) % 7] + 12 * Math.floor(i / 7)) / 12 + o);
    const bass = [0, , , 0, , , 4, , 0, , , 0, 3, , 4, , 0, , , 0, , , 4, , 1, , , 1, 0, , , ,];
    const lead = [[4, 3], [, 1], [3, 1], [2, 2], [, 1], [1, 2], [, 2], [2, 4], [, 2], [4, 2], [5, 1], [4, 1], [3, 2], [2, 2], [1, 2], [0, 4], [, 1]];
    const alt = [[7, 2], [6, 1], [5, 1], [4, 4], [, 2], [5, 2], [4, 1], [3, 1], [2, 4], [, 2], [3, 1], [2, 1], [1, 2], [0, 6], [, 2]];
    const flat = (l) => l.flatMap(([n, d]) => [n, ...new Array(d - 1).fill(undefined)]); const L = [flat(lead), flat(alt)];
    let step = 0, next = c.currentTime + 0.1; const q = 60 / 104 / 4;
    const pluck = (f, t, g, d) => { const o = c.createOscillator(), o2 = c.createOscillator(), v = c.createGain(), lp = c.createBiquadFilter(); o.type = 'sawtooth'; o2.type = 'square'; o2.frequency.value = f * 1.004; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.setValueAtTime(2600, t); lp.frequency.exponentialRampToValueAtTime(500, t + d); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(lp); o2.connect(lp); lp.connect(v).connect(this.mus); o.start(t); o2.start(t); o.stop(t + d); o2.stop(t + d); };
    this.timer = setInterval(() => {
      if (c.state !== 'running') { next = Math.max(next, c.currentTime + 0.05); return; }
      if (next < c.currentTime) next = c.currentTime + 0.05;
      while (next < c.currentTime + 0.2) {
        const w = next - c.currentTime, i = step % 32, bar = (step / 32) | 0, b = bass[i];
        if (this.vol.muzik > 0) {
          if (b !== undefined) pluck(hz(b), next, 0.4, 0.3);
          if ([0, 6, 16, 22].includes(i)) { this.tone(120, 0.16, 'sine', 0.7, 48, w, this.mus); }
          if (i % 8 === 4) this.noise(0.12, 1800, 0.35, 'bandpass', w, this.mus);
          if (i % 2 === 0) this.noise(0.03, 7000, i % 4 ? 0.13 : 0.07, 'highpass', w, this.mus);
          if (bar % 4 > 0) { const l = L[bar % 4 === 3 ? 1 : 0], n = l[i % l.length]; if (n !== undefined) pluck(hz(n, 2), next, 0.13, 0.28); }
        }
        next += q; step++;
      }
    }, 60);
  }
}
