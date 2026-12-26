import { rng } from './util.js';

export const UPGRADES = {
  motor: { ad: 'Motor', ne: 'Son hız ve çekiş', fiyat: [450, 900, 1700, 3000] },
  fren: { ad: 'Fren', ne: 'Daha kısa mesafede durur', fiyat: [300, 650, 1200] },
  lastik: { ad: 'Lastik', ne: 'Çevik dönüş, yağmurda tutunma', fiyat: [350, 750, 1400] },
  amortisor: { ad: 'Amortisör', ne: 'Çukur ve kasis paketi daha az sallar', fiyat: [300, 650, 1200] },
  canta: { ad: 'Termal çanta', ne: 'Yemek daha geç soğur', fiyat: [280, 600, 1100] },
};
export const VMAX = [82, 92, 102, 112, 124];

// how each bike rides; k = share of the damage it takes, sar = how much it rattles the package, w = half width
export const BIKES = {
  duldul: { ad: 'Düldül', alt: 'Siyah AZ50. Çevik, dar aradan geçer.', v: 1, a: 1, agil: 1.08, k: 1, sar: 1, w: 0.34, renk: 'siyah' },
  cg: { ad: 'Beyaz CG', alt: 'Yavaş, titrek, kırılmaz.', v: 0.88, a: 0.95, agil: 0.96, k: 0.18, sar: 1.45, w: 0.37, renk: 'beyaz' },
  pilder: { ad: 'Sarı Pilder', alt: 'En hızlısı. Geniş, ağır döner.', v: 1.17, a: 1.2, agil: 0.86, k: 1, sar: 0.9, w: 0.47, renk: 'sari' },
};

// kind: sicak = cools down, kirilgan = hates bumps, acil = short on time, normal
export const ITEMS = [
  { ad: '4 lahmacun, 2 ayran', yer: 'Lahmacuncu Rıza', kind: 'sicak' },
  { ad: 'Adana dürüm, bol soğan', yer: 'Közde Usta', kind: 'sicak' },
  { ad: 'Mercimek çorbası (kapağı gevşek)', yer: 'Şifa Çorbacısı', kind: 'kirilgan' },
  { ad: '3 katlı doğum günü pastası', yer: 'Pembe Pastane', kind: 'kirilgan' },
  { ad: '30 yumurta', yer: 'Köy Pazarı', kind: 'kirilgan' },
  { ad: 'Karışık pide, kesilmeden', yer: 'Karadeniz Pide', kind: 'sicak' },
  { ad: 'Noter evrakı', yer: 'Avukat Selin Hanım', kind: 'acil' },
  { ad: 'Unutulmuş pasaport', yer: 'Sahibinin annesi', kind: 'acil' },
  { ad: 'Damatlık (nikâha 20 dk var)', yer: 'Terzi Kirkor', kind: 'acil' },
  { ad: 'Kedi maması ve 1 kedi oltası', yer: 'Pati Market', kind: 'normal' },
  { ad: 'Gitar teli ve pena', yer: 'Akort Müzik', kind: 'normal' },
  { ad: 'Ince belli bardak, 6\'lı', yer: 'Züccaciye Nuri', kind: 'kirilgan' },
  { ad: 'İskender (tereyağı ayrı)', yer: 'Bursalı Kemal', kind: 'sicak' },
  { ad: 'Kargoda kaybolan modem', yer: 'Teknik servis', kind: 'normal' },
  { ad: '2 kokoreç, çeyrek', yer: 'Gece Kuşu', kind: 'sicak' },
  { ad: 'Çiçek buketi ve özür notu', yer: 'Çiçekçi Leyla', kind: 'kirilgan' },
  { ad: 'Künefe, peynir uzayacak', yer: 'Hataylı Baba', kind: 'sicak' },
  { ad: 'Sınav giriş belgesi', yer: 'Kırtasiye', kind: 'acil' },
];
ITEMS[11].ad = "İnce belli bardak, 6'lı";
const NOTES = [
  'Zile basmayın bebek uyuyor.', 'Bina kapısı bozuk, omuz atın açılır.', 'Kapıcıya sorma, küsüz.', 'Aşağı sepet sallıyorum.', 'Peçete koyun demiştim geçen sefer.',
  'Köpek ısırmaz (ısırdı).', 'Adres doğru, harita yanlış.', '5. kat, asansör yok, kusura bakma.', 'Gelince çaldır kapat.', 'Bozuk para yok, baştan söyleyeyim.', 'Mavi kapı. Aslında yeşil.', 'Komşuya bırakmayın, yiyor.', 'Acele et ama dikkatli gel.', 'Kapıda ayakkabını çıkarmana gerek yok.',
];
const NAMES = ['Nurten T.', 'Barış K.', 'Hacer Teyze', 'Mert Y.', 'Zeynep A.', 'Sabri Amca', 'Elif D.', 'Kaan Ö.', 'Gülizar H.', 'Okan S.', 'Derya M.', 'Rıfat Bey'];
const PLANS = [
  { ad: 'Mahalle içi', min: 1, z: [['mahalle', 700, 950]] },
  { ad: 'Ümraniye → Üsküdar', min: 1, z: [['mahalle', 420, 560], ['cadde', 600, 800]] },
  { ad: 'Üsküdar sahil', min: 1, z: [['cadde', 380, 500], ['sahil', 800, 1100]] },
  { ad: 'Kadıköy, E-5 üzerinden', min: 2, z: [['cadde', 320, 420], ['otoyol', 1100, 1500], ['mahalle', 320, 420]] },
  { ad: 'Karşıya geçiyoruz', min: 2, z: [['otoyol', 600, 800], ['kopru', 900, 1000], ['cadde', 420, 560]] },
  { ad: 'Sahilden köprüye', min: 3, z: [['sahil', 700, 900], ['kopru', 900, 1000], ['mahalle', 420, 560]] },
  { ad: 'Şehri boydan boya', min: 4, z: [['mahalle', 320, 420], ['otoyol', 1000, 1300], ['kopru', 900, 1000], ['sahil', 700, 900], ['cadde', 380, 480]] },
];
export const SAATLER = [
  { ad: 'Öğle', saat: '12:30' }, { ad: 'İkindi', saat: '16:00' }, { ad: 'Gün batımı', saat: '19:10' }, { ad: 'Akşam', saat: '20:30' }, { ad: 'Gece', saat: '23:40' },
];

export function offers(day, slot, seed) {
  const r = rng(seed * 7919 + day * 101 + slot * 13);
  const ok = PLANS.filter((p) => p.min <= day), out = [], used = new Set();
  const rain = day > 1 && r.chance(0.28);
  while (out.length < 3) {
    const p = r.pick(ok);
    if (used.has(p) && ok.length > used.size) continue;
    used.add(p);
    let it; do it = r.pick(ITEMS); while (out.some((o) => o.item === it));
    const plan = p.z.map(([type, a, b]) => ({ type, len: Math.round(r.range(a, b) / 10) * 10 }));
    const m = plan.reduce((a, b) => a + b.len, 0);
    const pay = Math.round((70 + m * 0.085) * (it.kind === 'acil' ? 1.35 : it.kind === 'kirilgan' ? 1.2 : it.kind === 'sicak' ? 1.1 : 1) * (rain ? 1.4 : 1) * r.range(0.92, 1.12) / 5) * 5;
    out.push({ id: seed + '-' + day + '-' + slot + '-' + out.length, rota: p.ad, item: it, plan, m, pay, rain, musteri: r.pick(NAMES), not: r.pick(NOTES), seed: r.int(1, 1e9) });
  }
  return out;
}
export const UNVAN = [[0, 'Çırak'], [10, 'Kurye'], [25, 'Usta kurye'], [50, 'Mahallenin gururu'], [100, 'Efsane']];
