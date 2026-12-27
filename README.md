# Motokurye

İstanbul'da motokurye oyunu: siparişi al, trafikte makas at, paketi soğutmadan ve kırmadan kapıya bırak. Windows için tek exe (`Motokurye.exe`), kurulum yok.

| Tuş | İş |
|---|---|
| W / S | gaz / fren, durunca geri |
| A / D | yön |
| Boşluk | korna |
| Shift | tam gaz (makas attıkça dolar) |
| Esc, M, F11 | duraklat, müzik, tam ekran |

Oyun kolu da çalışır.

## Kod

- `src/route.js` yol, `src/sim.js` trafik ve kurallar (çizimden bağımsız), `src/city.js` şehir, `src/models.js` motorlar ve araçlar, `src/ui.js` ekranlar, `src/data.js` siparişler, fiyatlar, motorların özellikleri
- `cizim/` Gemini çizimlerinden modelleri üretir: `kaynak/` çizimler, `araclar.py` trafik, `motorlar.py` motorlar, `yapilar.py` cami ve vapur, `sehir.py` binalar, zemin dokuları, ağaçlar, insanlar (`src/uretilen/` içine yazar)
- `npm install && npm run build` → `dist/index.html`, tarayıcıda da açılır
- `npm test` → bot 54 siparişi sürer, sonuçları yazar
- `kabuk/` → html'i WebView2 ile tek exe yapan küçük Rust kabuğu; `kabuk/yap.sh` Linux'ta derler (mingw-w64, rust-src)

Kayıt `%LOCALAPPDATA%\Motokurye` içinde.
