# MATHERA — avatar konseptleri

Kanalın **kendi** marka dilinden türetildi (madalyondan değil): krem kareli
zemin, geometrik siyah MATHERA, mavi aksan.

## Harf formları ölçüldü, uydurulmadı

Konseptlerdeki `M`, `Λ` ve `≡` banner'daki wordmark'tan piksel seviyesinde
ölçülüp temiz vektöre çevrildi. Cap yüksekliği 100 birime normalize:

| | değer |
|---|---|
| Gövde kalınlığı | 17.1 |
| `M` genişliği | 103.7 |
| `M` diyagonal eğimi | 0.90 (dx/dy) |
| `M` iç çentik ucu | %52.2 |
| `M` kama ucu | %79.3 |
| `Λ` iç çentik | %33.8 |
| `≡` çubuk kalınlığı / aralık / genişlik | 15.9 / 26.1 / 89.0 |

Renkler ekran görüntüsünden örneklendi:
`mavi #0058BE` · `siyah #26292E` · `krem #FAF5EA`

## Markanın iki imza işareti

Wordmark'taki en sahiplenilebilir iki öğe:

- **`E` = `≡`** — üç mavi çubuk, özdeşlik işareti
- **`A` = `Λ`** — tepeliksiz caret; son `A` mavi

Avatar konseptleri bunları taşır.

## Konseptler

| Dosya | Açıklama |
|---|---|
| `1-m-krem` | Sade M, siyah/krem |
| `2-m-mavi` | Sade M, krem/mavi — **önerilen** |
| `3-m-bolunmus` | Bölünmüş M, sol siyah / sağ mavi |
| `4-m-kama` | M, orta kaması mavi |
| `5-ma` | `MΛ` bağı |
| `6-m-cubuk` | M + mavi `≡` çubukları |

Her biri `.svg` (gerçek vektör) ve `.png` (800×800).

## Kontrol görselleri

- `00-kontakt-sayfasi.png` — altı konsept + 176/48/24 px okunabilirlik şeridi
- `00-tema-testi.png` — açık ve koyu YouTube temasında 48/24 px

## Neden `2-m-mavi`

Tema testi net: krem zeminli konseptler **açık temada daire kenarını
kaybediyor**, harf boşlukta yüzüyor. `2-m-mavi` her iki temada da tanımlı,
masif bir daire olarak duruyor ve 24 px'te (yorum satırı) hâlâ keskin.

`6-m-cubuk` 24 px'te çubuklar birbirine girip lekeye dönüşüyor — avatar
olarak en zayıfı, ama watermark veya video introsu için iyi çalışır.

`3-m-bolunmus` ikinci sıra: mevcut avatarının bölünmüş M fikrini koruyor,
48 ve 24 px'te mavi yarı hâlâ okunuyor.

## Mevcut avatarın sorunu

Eski avatarda **yedi ayrı eleman** var: M, yay, `√x`, `π`, `=`, `÷` ve alt
yazı. 48 px'te bunlar birbirine giriyor, alt yazı 24 px'te tamamen
kayboluyor; M ise karenin ancak %40'ını kaplıyor. Avatar tek bir güçlü
şekle indirgenmeli.

## Yeniden üretme

```bash
cd brand/tools && python3 avatar.py
```

Gereksinimler: `pillow`, `playwright` (Chromium `/opt/pw-browsers/chromium`).

Koordinatlar Python'da ölçeklenip konumlandırılır, SVG `transform`
kullanılmaz: SVG'de `clip-path` elemanın kendi `transform`'undan etkilenir,
bu da bölünmüş ve kamalı varyantları bozuyordu.
