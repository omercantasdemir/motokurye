const KEY = 'motokurye-1';
const fresh = () => ({ para: 150, gun: 1, slot: 0, gunKazanc: 0, hp: 100, toplam: 0, makas: 0, rekor: 0, puan: [], up: { motor: 0, fren: 0, lastik: 0, amortisor: 0, canta: 0 }, motorlar: ['duldul'], bike: 'duldul', renk: {}, vol: { ses: 0.8, muzik: 0.45 }, kalite: 2, seed: (Math.random() * 1e6) | 0, gordu: 0 });
export function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) { const f = fresh(); return { ...f, ...s, up: { ...f.up, ...s.up }, vol: { ...f.vol, ...s.vol } }; } } catch {} return fresh(); }
export function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} }
export function reset(s) { const keep = { vol: s.vol, kalite: s.kalite, gordu: s.gordu }; for (const k in s) delete s[k]; Object.assign(s, fresh(), keep); save(s); }
