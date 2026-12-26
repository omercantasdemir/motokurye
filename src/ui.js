import { UPGRADES, BIKES, offers, SAATLER, UNVAN, VMAX } from './data.js';
import { RENK } from './models.js';
import { save, reset } from './save.js';

const $ = (q, el = document) => el.querySelector(q);
const tl = (n) => Math.round(n).toLocaleString('tr-TR') + ' ₺';
const stars = (n) => '<i class="on">' + '★'.repeat(n) + '</i><i>' + '★'.repeat(5 - n) + '</i>';
const KIND = { sicak: ['Sıcak', 'Soğumadan yetiştir'], kirilgan: ['Kırılgan', 'Sarsma, düşme'], acil: ['Acil', 'Süre kısa'], normal: ['Normal', 'Özel bir derdi yok'] };
const FALL = { arkadan: 'Arkadan bindirdin', kafa: 'Kafa kafaya!', duvar: 'Duvara sıyırdın', bariyer: 'Bariyere girdin', yan: 'Yandan çarptı' };
const UP = ['Bir şeyim yok abi', 'Paket sağlam mı?', 'Kask iyi ki varmış', 'Kalktım, devam'];

export class UI {
  constructor(g) {
    this.g = g; this.el = $('#ui'); this.h = $('#hud');
    this.el.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; g.sound.start(); g.sound.play('tik'); const [a, v] = b.dataset.a.split(':'); this[a]?.(v); });
    this.el.addEventListener('input', (e) => { const k = e.target.dataset.v; if (!k) return; g.sound.vol[k] = +e.target.value; g.save.vol = { ...g.sound.vol }; g.sound.setVol(); save(g.save); });
    this.h.innerHTML = `
      <div class="nav"><div class="nt"><b id="nm">0</b><span id="nz"></span></div><div class="nb"><i id="nf"></i><em id="nr"></em></div></div>
      <div class="time"><b id="tm">0:00</b><span id="tn"></span></div>
      <div class="pk"><div class="pt" id="pn"></div><div class="bar"><span>Paket</span><i><u id="bw"></u></i></div><div class="bar" id="bth"><span>Sıcaklık</span><i><u id="bt"></u></i></div><div class="bar"><span>Motor</span><i><u id="bh"></u></i></div></div>
      <div class="sp"><div class="lim"><b id="kmh">0</b><span>km/sa</span></div><div class="gz"><i id="gz"></i><span>TAM GAZ <kbd>Shift</kbd></span></div></div>
      <div class="mk" id="mk"></div><div class="toast" id="to"></div><div class="big" id="bg"></div><div class="flash" id="fl"></div><div class="hint" id="hi"></div>`;
    this.menu();
  }
  show(html, cls = '') { this.el.className = 'on ' + cls; this.el.innerHTML = html; }
  hide() { this.el.className = ''; this.el.innerHTML = ''; }
  hud(on) { this.h.className = on ? 'on' : ''; if (on) { const o = this.g.order; $('#pn').textContent = o.item.ad; $('#bth').style.display = o.item.kind === 'sicak' ? '' : 'none'; $('#mk').innerHTML = $('#to').innerHTML = $('#hi').innerHTML = ''; this.countdown(3); this.toastT = 0; if (!this.g.save.gordu) { this.g.save.gordu = 1; save(this.g.save); } $('#hi').innerHTML = this.g.save.toplam < 2 ? '<kbd>W</kbd> gaz <kbd>S</kbd> fren <kbd>A</kbd><kbd>D</kbd> yön <kbd>Boşluk</kbd> korna <kbd>Shift</kbd> tam gaz' : ''; } }
  unvan() { return UNVAN.filter((u) => this.g.save.toplam >= u[0]).pop()[1]; }
  ort() { const p = this.g.save.puan; return p.length ? (p.reduce((a, b) => a + b, 0) / p.length).toFixed(1).replace('.', ',') : '–'; }

  menu() {
    this.at = 'menu'; if (this.g.state !== 'menu') { this.g.menuScene(); }
    const s = this.g.save;
    this.show(`<div class="gantry"><div class="plate main"><h1>MOTOKURYE</h1><p>${s.toplam ? `${s.gun}. gün · ${this.unvan()} · ${tl(s.para)}` : 'İstanbul’da bir kurye, bir de Düldül'}</p></div>
      <button class="plate go" data-a="orders"><b>${s.toplam || s.slot ? 'MESAİYE DEVAM' : 'MESAİYE BAŞLA'}</b><u>↑</u></button>
      <button class="plate" data-a="garage"><b>GARAJ</b><u>↗</u></button>
      <button class="plate" data-a="settings"><b>AYARLAR</b><u>→</u></button>
      ${window.ipc ? '<button class="plate out" data-a="quit"><b>ÇIKIŞ</b><u>↘</u></button>' : ''}</div>`, 'menu');
  }
  quit() { window.ipc?.postMessage('cikis'); }
  back() { if (this.at === 'pause') this.resume(); else if (['garage', 'settings', 'orders'].includes(this.at)) this.from === 'pause' ? this.pause() : this.menu(); }
  enter() { this.el.querySelector('.go')?.click(); }

  orders() {
    const s = this.g.save; this.from = null;
    if (s.slot >= 5) return this.dayEnd();
    this.at = 'orders'; if (this.g.state !== 'menu') this.g.menuScene();
    this.list = offers(s.gun, s.slot, s.seed); const t = SAATLER[s.slot];
    this.show(`<div class="wrap"><header><div><h2>Siparişler</h2><p>${s.gun}. gün, ${t.ad.toLowerCase()} ${t.saat}${this.list[0].rain ? ' · yağmur var, ücretler yüksek' : ''}</p></div><div class="slots">${[0, 1, 2, 3, 4].map((i) => `<i class="${i < s.slot ? 'done' : i === s.slot ? 'now' : ''}"></i>`).join('')}</div><b class="cash">${tl(s.para)}</b></header>
      <div class="slips">${this.list.map((o, i) => `<button class="slip ${i === 0 ? 'go' : ''}" data-a="take:${i}"><span class="tag ${o.item.kind}">${KIND[o.item.kind][0]}</span><h3>${o.item.ad}</h3><small>${o.item.yer} → ${o.musteri}</small><q>${o.not}</q><dl><dt>Rota</dt><dd>${o.rota}</dd><dt>Yol</dt><dd>${(o.m / 1000).toFixed(1).replace('.', ',')} km</dd><dt>Dikkat</dt><dd>${KIND[o.item.kind][1]}</dd></dl><strong>${tl(o.pay)}</strong></button>`).join('')}</div>
      <footer><button data-a="menu">Ana menü</button><button data-a="garage:orders">Garaj${s.hp < 60 ? ' (motor hasarlı)' : ''}</button><span>Motor sağlığı %${Math.round(s.hp)}</span></footer></div>`, 'dim');
  }
  take(i) { this.hide(); this.at = null; this.g.start(this.list[+i]); }

  garage(from) {
    const g = this.g, s = g.save; if (from !== undefined && from !== 'x') this.gFrom = from; else if (from === undefined) this.gFrom = 'menu';
    this.at = 'garage'; if (g.state !== 'garaj') { if (g.state !== 'menu') g.menuScene(); g.state = 'garaj'; g.setSky(1, false); }
    const rep = Math.round((100 - s.hp) * 1.6), B = BIKES[s.bike];
    this.show(`<div class="gar"><header><h2>Garaj</h2><b class="cash">${tl(s.para)}</b></header>
      <div class="bikes">${Object.entries(BIKES).map(([k, b]) => s.motorlar.includes(k) ? `<button class="${k === s.bike ? 'sel' : ''}" data-a="pick:${k}"><b>${b.ad}</b><small>${b.alt}</small></button>` : `<button disabled><b>?</b><small>${k === 'cg' ? 'Bir çay ocağının önünde seni bekliyor. Selam ver.' : 'Gece çıkıyor. Yarışmadan vermez.'}</small></button>`).join('')}</div>
      <div class="cols">${Object.keys(RENK).map((k) => `<button class="${(s.renk[s.bike] || B.renk) === k ? 'sel' : ''}" style="--c:${RENK[k]}" data-a="color:${k}" aria-label="${k}"></button>`).join('')}</div>
      <div class="ups">${Object.entries(UPGRADES).map(([k, u]) => { const l = s.up[k], c = u.fiyat[l]; return `<div><span><b>${u.ad}</b><small>${k === 'motor' ? `Son hız ${Math.round(VMAX[l] * B.v)}${c ? ' → ' + Math.round(VMAX[l + 1] * B.v) : ''} km/sa` : u.ne}</small></span><em>${u.fiyat.map((_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</em>${c ? `<button data-a="buy:${k}" ${s.para < c ? 'disabled' : ''}>${tl(c)}</button>` : '<button disabled>Tamam</button>'}</div>`; }).join('')}
      <div><span><b>Tamir</b><small>Motor sağlığı %${Math.round(s.hp)}</small></span><em></em><button data-a="fix" ${rep < 1 || s.para < 1 ? 'disabled' : ''}>${rep < 1 ? 'Sağlam' : tl(Math.min(rep, s.para))}</button></div></div>
      <footer><button class="go" data-a="${this.gFrom === 'orders' ? 'orders' : 'menu'}">Geri</button></footer></div>`, 'garage');
  }
  pick(k) { const s = this.g.save; s.bike = k; save(s); this.g.setBike(k); this.garage('x'); }
  color(k) { const s = this.g.save; s.renk[s.bike] = k; save(s); this.g.b.setColor(RENK[k]); this.garage('x'); }
  buy(k) { const s = this.g.save, c = UPGRADES[k].fiyat[s.up[k]]; if (!c || s.para < c) return; s.para -= c; s.up[k]++; save(s); this.g.sound.play('para'); this.garage('x'); }
  fix() { const s = this.g.save, rep = Math.round((100 - s.hp) * 1.6), pay = Math.min(rep, s.para); if (pay < 1) return; s.hp = Math.min(100, s.hp + pay / 1.6); if (100 - s.hp < 0.7) s.hp = 100; s.para -= pay; save(s); this.g.sound.play('para'); this.garage('x'); }

  settings(from) {
    this.from = from || null; this.at = 'settings'; const v = this.g.sound.vol, q = this.g.save.kalite;
    this.show(`<div class="box"><h2>Ayarlar</h2><label>Ses<input type="range" min="0" max="1" step="0.05" value="${v.ses}" data-v="ses"></label><label>Müzik<input type="range" min="0" max="1" step="0.05" value="${v.muzik}" data-v="muzik"></label>
      <div class="row"><span>Görüntü</span>${['Düşük', 'Orta', 'Yüksek'].map((n, i) => `<button class="${i === q ? 'sel' : ''}" data-a="quality:${i}">${n}</button>`).join('')}</div>
      <div class="row"><span>Pencere</span><button data-a="full">Tam ekran <kbd>F11</kbd></button></div>
      <table><tr><td><kbd>W</kbd> <kbd>S</kbd></td><td>gaz, fren (durunca geri)</td></tr><tr><td><kbd>A</kbd> <kbd>D</kbd></td><td>yön</td></tr><tr><td><kbd>Boşluk</kbd></td><td>korna, öndeki yol verir</td></tr><tr><td><kbd>Shift</kbd></td><td>tam gaz, makas attıkça dolar</td></tr><tr><td><kbd>Esc</kbd> <kbd>M</kbd></td><td>duraklat, müzik</td></tr></table><p class="sm">Oyun kolu da çalışır: tetikler gaz ve fren.</p>
      <footer><button class="go" data-a="back">Geri</button>${this.from ? '' : `<button data-a="wipe">${this.sure ? 'Emin misin? Her şey silinir' : 'Baştan başla'}</button>`}</footer></div>`, 'dim'); this.sure = false;
  }
  quality(i) { this.g.save.kalite = +i; save(this.g.save); this.g.size(); this.settings(this.from); }
  full() { this.g.full(); }
  wipe() { if (!this.wiping) { this.wiping = true; this.sure = true; this.settings(); setTimeout(() => (this.wiping = false), 4000); return; } this.wiping = false; reset(this.g.save); this.g.setBike('duldul'); this.menu(); }

  pause() { const g = this.g; if (g.state !== 'sur' && g.state !== 'dur') return; g.state = 'dur'; this.at = 'pause'; this.from = null; g.sound.quiet(); this.show(`<div class="box"><h2>Kenara çektin</h2><p>${g.order.item.ad}, ${g.order.musteri} bekliyor.</p><div class="col"><button class="go" data-a="resume">Devam et</button><button data-a="settings:pause">Ayarlar</button><button data-a="giveup">Siparişi bırak</button></div></div>`, 'dim'); }
  resume() { this.hide(); this.at = null; this.g.state = 'sur'; this.g.last = performance.now(); }
  giveup() { const g = this.g; g.ride.done = 'birakti'; g.state = 'sonuc'; this.hud(false); this.result(g.finish()); }

  result(q) {
    this.at = 'result'; const o = this.g.order, rows = [['Teslimat', q.base], ['Bahşiş', q.tip], ['Makas bahşişi', q.style], ['Kırmızı ışık cezası', -q.fines], ['Çekici', -(q.cekici || 0)]].filter((r) => r[1]);
    const why = { teslim: q.left > 0 ? `${Math.round(q.left)} saniye erken` : `${Math.round(-q.left)} saniye geç`, ariza: 'Motor yolda kaldı', gec: 'Müşteri iptal etti, çok geç', ezildi: 'Paketten geriye bir şey kalmadı', birakti: 'Siparişi bıraktın' }[q.why];
    const say = q.ok ? ['Bir daha bu kuryeyi göndermeyin.', 'Eh, geldi en azından.', 'Fena değil.', 'Eline sağlık kardeşim.', 'Uçtun mu geldin?'][q.stars - 1] : 'Aç kaldık.';
    this.show(`<div class="receipt"><h2>${q.ok ? 'TESLİM EDİLDİ' : 'OLMADI'}</h2><div class="st">${stars(q.stars)}</div><q>${say}</q><small>${o.musteri} · ${o.item.ad}</small><p>${why}</p>
      <dl>${rows.map((r) => `<dt>${r[0]}</dt><dd>${tl(r[1])}</dd>`).join('')}<dt class="t">Toplam</dt><dd class="t">${tl(q.total)}</dd></dl>
      <ul><li>Paket %${Math.round(q.whole)}</li>${o.item.kind === 'sicak' ? `<li>Sıcaklık %${Math.round(q.temp)}</li>` : ''}<li>${q.makas} makas</li><li>En yüksek ${Math.round(q.top)} km/sa</li>${q.falls ? `<li>${q.falls} kez düştün</li>` : ''}</ul>
      <button class="go" data-a="orders">${this.g.save.slot >= 5 ? 'Günü kapat' : 'Sıradaki sipariş'}</button></div>`, 'dim res');
  }
  dayEnd() {
    this.at = 'day'; const s = this.g.save, cost = 60 + s.gun * 15; if (this.g.state !== 'menu') this.g.menuScene();
    this.cost = cost;
    this.show(`<div class="receipt"><h2>${s.gun}. GÜN BİTTİ</h2><dl><dt>Kazanç</dt><dd>${tl(s.gunKazanc)}</dd><dt>Benzin, çay, tost</dt><dd>${tl(-cost)}</dd><dt class="t">Kasa</dt><dd class="t">${tl(Math.max(0, s.para - cost))}</dd></dl>
      <ul><li>${this.unvan()}</li><li>${s.toplam} teslimat</li><li>Ortalama ${this.ort()} ★</li><li>En uzun makas serisi ${s.rekor}</li></ul>${s.gun === 1 ? '<p>Yarın E-5 ve köprü de açılıyor.</p>' : ''}
      <button class="go" data-a="nextDay">Yarına</button></div>`, 'dim res');
  }
  nextDay() { const s = this.g.save; s.para = Math.max(0, s.para - this.cost); s.gun++; s.slot = 0; s.gunKazanc = 0; save(s); this.orders(); }

  countdown(n) { const b = $('#bg'); b.textContent = n > 0 ? n : 'BAS GAZA'; b.className = 'big'; void b.offsetWidth; b.className = 'big in'; }
  toast(t, cls = '') { const b = $('#to'); b.textContent = t; b.className = 'toast ' + cls; void b.offsetWidth; b.className = 'toast in ' + cls; }
  event(e) {
    const p = (a) => a[Math.floor(Math.random() * a.length)];
    if (e.k === 'makas') { const m = $('#mk'); m.innerHTML = `<b>${e.on ? 'TERS MAKAS' : e.gap < 0.25 ? 'KIL PAYI' : 'MAKAS'}${e.combo > 1 ? ' ×' + e.combo : ''}</b><span>+${e.pay} ₺</span>`; m.className = 'mk'; void m.offsetWidth; m.className = 'mk in ' + (e.side > 0 ? 'l' : 'r'); }
    if (e.k === 'dustu') this.toast(FALL[e.why] || 'Düştün', 'bad'); if (e.k === 'kalk') this.toast(p(UP));
    if (e.k === 'eds') { this.toast('Kırmızıda geçtin, −60 ₺', 'bad'); const f = $('#fl'); f.className = 'flash'; void f.offsetWidth; f.className = 'flash in'; }
    if (e.k === 'cukur') this.toast('Çukur! Belediyeye selam', 'bad'); if (e.k === 'kasis' && e.kmh > 45) this.toast('Kasisi uçarak geçtin');
    if (e.k === 'cg') this.toast('Beyaz CG garajda: “Al bin, bir şey olmaz ona.”', 'gold');
    if (e.k === 'rival') this.toast('Sarı Pilder: “O motorla mı çıktın buraya?” Önünde kal!', 'gold'); if (e.k === 'rivalwin') this.toast('Pilder’i geçtin. Anahtar senin.', 'gold'); if (e.k === 'rivallose') this.toast('Pilder kaçtı. Başka gece yine çıkar.', 'bad');
  }
  tick(R) {
    const p = R.p, rt = R.rt, d = rt.goal - p.s, set = (q, v) => { const e = (this.cache ||= {})[q] ||= $(q); if (e.textContent !== v) e.textContent = v; }, w = (q, v, c) => { const e = (this.cache ||= {})[q] ||= $(q); e.style.width = Math.max(0, Math.min(100, v)) + '%'; if (c !== undefined) e.className = c; };
    set('#nm', d < -9 ? 'GERİ GEL' : d < 9 ? 'BURADA DUR' : d > 950 ? (d / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(d / 10) * 10 + ' m'); set('#nz', d < 60 && d > 9 ? 'Sağa yanaş' : rt.zone(p.s).z.ad); w('#nf', ((p.s - rt.start) / (rt.goal - rt.start)) * 100);
    const q = $('#nr'); q.style.display = R.rv && !R.rv.over ? '' : 'none'; if (R.rv) q.style.left = Math.max(0, Math.min(100, ((R.rv.s - rt.start) / (rt.goal - rt.start)) * 100)) + '%';
    const t = Math.abs(R.left); set('#tm', (R.left < 0 ? '−' : '') + Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0')); set('#tn', R.left < 0 ? 'geciktin' : 'kalan'); $('.time').classList.toggle('late', R.left < 12);
    set('#kmh', String(Math.abs(Math.round(p.v * 3.6)))); $('.lim').classList.toggle('hot', !!p.boosting); w('#gz', p.boost * 100, p.boost > 0.3 ? 'ok' : '');
    w('#bw', R.whole, R.whole < 45 ? 'low' : ''); w('#bt', R.temp, R.temp < 45 ? 'low' : ''); w('#bh', p.hp, p.hp < 35 ? 'low' : '');
    if (this.g.count <= 0 && R.t > 9 && $('#hi').innerHTML) $('#hi').innerHTML = '';
  }
}
