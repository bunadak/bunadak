/* ============================================================================
   KÂĞIT VE ŞABLON KİTAPLIĞI
   ----------------------------------------------------------------------------
   Bütün şablonlar vektörle çizilir: hazır resim yoktur, her yakınlaştırmada ve
   baskıda keskindir. Ölçüler gerçek milimetredir (5 mm kareli, 5 mm'dir).
   Kâğıt rengi koyuysa çizgiler kendiliğinden açık tona geçer.
   ========================================================================= */
(function () {
  'use strict';
  const eski = window.paperPattern;
  const F = "Manrope,'Segoe UI',sans-serif";
  const T = t => (typeof tr === 'function' ? tr(t) : t);

  function koyuMu() {
    const h = String(typeof kagitRengi === 'function' ? kagitRengi() : '#fff').replace('#', '');
    const n = parseInt(h.length === 3 ? h.replace(/./g, '$&$&') : h, 16);
    return ((n >> 16 & 255) * .299 + (n >> 8 & 255) * .587 + (n & 255) * .114) < 120;
  }
  /* ---------------------------------------------------------------- fırça */
  function firca(c, W, H, mm) {
    const k = koyuMu();
    const R = k
      ? { cizgi: 'rgba(190,205,240,.20)', ince: 'rgba(190,205,240,.12)', guclu: 'rgba(205,218,250,.42)', yazi: 'rgba(220,229,255,.78)', soluk: 'rgba(200,212,245,.50)', vurgu: 'rgba(255,184,92,.85)', kirmizi: 'rgba(255,122,122,.50)', dolgu: 'rgba(190,205,240,.06)' }
      : { cizgi: 'rgba(52,78,140,.22)', ince: 'rgba(52,78,140,.12)', guclu: 'rgba(38,56,104,.46)', yazi: 'rgba(30,42,78,.82)', soluk: 'rgba(60,74,112,.56)', vurgu: 'rgba(206,120,20,.90)', kirmizi: 'rgba(214,69,69,.45)', dolgu: 'rgba(52,78,140,.045)' };
    const o = {
      c, W, H, mm, R,
      cz(x0, y0, x1, y1, r, w) { c.strokeStyle = r || R.cizgi; c.lineWidth = w || 1; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke() },
      yat(x0, x1, y0, y1, ad, r, w) { c.strokeStyle = r || R.cizgi; c.lineWidth = w || 1; c.beginPath(); for (let y = y0; y <= y1 + .01; y += ad) { c.moveTo(x0, y); c.lineTo(x1, y) } c.stroke() },
      dik(y0, y1, x0, x1, ad, r, w) { c.strokeStyle = r || R.cizgi; c.lineWidth = w || 1; c.beginPath(); for (let x = x0; x <= x1 + .01; x += ad) { c.moveTo(x, y0); c.lineTo(x, y1) } c.stroke() },
      kutu(x, y, w, h, r, lw, dolgu) { if (dolgu) { c.fillStyle = dolgu; c.fillRect(x, y, w, h) } c.strokeStyle = r || R.cizgi; c.lineWidth = lw || 1; c.strokeRect(x, y, w, h) },
      yz(t, x, y, b, r, hz, kl) { c.fillStyle = r || R.yazi; c.font = (kl || 700) + ' ' + (b || 15) + 'px ' + F; c.textAlign = hz || 'left'; c.fillText(T(t), x, y) },
      dr(x, y, r, renk, w) { c.strokeStyle = renk || R.cizgi; c.lineWidth = w || 1; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.stroke() },
      nk(x, y, r, renk) { c.fillStyle = renk || R.guclu; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill() },
      baslik(t, sag) { o.yz(t, 60, 84, 30, R.yazi, 'left', 800); o.cz(60, 104, W - 60, 104, R.guclu, 1.6); if (sag) o.alan(sag, W - 300, 84, 240) },
      alan(t, x, y, w) { o.yz(t, x, y, 13, R.soluk); c.font = '700 13px ' + F; const g = c.measureText ? c.measureText(T(t)).width : 40; o.cz(x + g + 10, y + 3, x + w, y + 3, R.cizgi) },
      onay(x, y, s) { o.kutu(x, y, s, s, R.guclu, 1.4) }
    };
    return o;
  }
  const GUN = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
  const PORTE = (o, x0, x1, y, a, w) => o.yat(x0, x1, y, y + 4 * a, a, o.R.guclu, w || 1);

  /* ---- [ad, bölüm, çizim(o), önerilen boy] ---- */
  const S9 = {
    marj: ['Çizgili ve kenar boşluklu', 'temel', o => { o.yat(0, o.W, 150, o.H - 40, o.mm * 7); o.cz(118, 0, 118, o.H, o.R.kirmizi, 1.6) }],
    kare5: ['5 mm kareli', 'temel', o => { const a = o.mm * 5; o.yat(0, o.W, a, o.H, a); o.dik(0, o.H, a, o.W, a) }],
    nokta5: ['5 mm noktalı', 'temel', o => { const a = o.mm * 5, c = o.c; c.fillStyle = o.R.guclu; c.beginPath(); for (let y = a; y < o.H; y += a) for (let x = a; x < o.W; x += a) { c.moveTo(x + 1.15, y); c.arc(x, y, 1.15, 0, 6.2832) } c.fill() }],
    altigen: ['Altıgen', 'temel', o => { const r = o.mm * 5, w = r * Math.sqrt(3), c = o.c; c.strokeStyle = o.R.cizgi; c.lineWidth = 1; c.beginPath(); for (let j = -1, y = 0; y < o.H + r; j++, y = j * r * 1.5) for (let x = (j & 1 ? w / 2 : 0) - w; x < o.W + w; x += w) { c.moveTo(x, y - r); c.lineTo(x + w / 2, y - r / 2); c.lineTo(x + w / 2, y + r / 2); c.moveTo(x, y - r); c.lineTo(x - w / 2, y - r / 2) } c.stroke() }],

    cornellp: ['Cornell notu', 'ders', o => { const s = o.W * .29, a = o.H - o.H * .2; o.yz('Konu', 60, 62, 13, o.R.soluk); o.alan('Tarih', o.W - 280, 62, 220); o.cz(0, 118, o.W, 118, o.R.guclu, 1.6); o.cz(s, 118, s, a, o.R.kirmizi, 1.6); o.cz(0, a, o.W, a, o.R.guclu, 1.6); o.yat(s + 24, o.W - 50, 118 + 36, a - 12, 34); o.yz('İpuçları ve sorular', 40, 146, 13, o.R.soluk); o.yz('Özet', 40, a + 30, 13, o.R.soluk); o.yat(40, o.W - 50, a + 64, o.H - 36, 34) }],
    dersnotu: ['Ders notu', 'ders', o => { o.alan('Ders', 60, 74, 380); o.alan('Konu', 470, 74, 270); o.alan('Tarih', 770, 74, 170); o.cz(60, 100, o.W - 60, 100, o.R.guclu, 1.6); const y = o.H - 250; o.yat(60, o.W - 60, 146, y - 30, 34); o.kutu(60, y, o.W - 120, 190, o.R.vurgu, 1.6, o.R.dolgu); o.yz('Akılda kalacaklar', 80, y + 30, 14, o.R.vurgu, 'left', 800) }],
    soru: ['Soru ve çözüm', 'ders', o => { const h = (o.H - 90) / 3; for (let i = 0; i < 3; i++) { const y = 50 + i * h; o.kutu(50, y, o.W - 100, h - 22, o.R.guclu, 1.3); o.yz(String(i + 1), 74, y + 40, 26, o.R.vurgu, 'left', 800); o.cz(o.W * .44, y + 18, o.W * .44, y + h - 40, o.R.cizgi); o.yz('Çözüm', o.W * .44 + 20, y + 34, 13, o.R.soluk); o.kutu(o.W - 290, y + h - 76, 220, 38, o.R.vurgu, 1.4); o.yz('Cevap', o.W - 278, y + h - 52, 12, o.R.soluk) } }],
    kutup: ['Kutupsal düzlem', 'ders', o => { const cx = o.W / 2, cy = o.H / 2, m = Math.min(o.W, o.H) / 2 - 50; for (let i = 1; i <= 10; i++) o.dr(cx, cy, m * i / 10, i % 5 ? o.R.cizgi : o.R.guclu, i % 5 ? 1 : 1.4); for (let a = 0; a < 360; a += 15) { const r = a * Math.PI / 180, b = a % 90 === 0; o.cz(cx, cy, cx + Math.cos(r) * m, cy - Math.sin(r) * m, b ? o.R.guclu : o.R.ince, b ? 1.5 : 1); if (a % 30 === 0) o.yz(a + '°', cx + Math.cos(r) * (m + 24), cy - Math.sin(r) * (m + 24) + 5, 13, o.R.soluk, 'center') } }],
    grafik4: ['Dörtlü grafik', 'ders', o => { const n = 2, s = Math.min((o.W - 150) / 2, (o.H - 150) / 2), oy = (o.H - 2 * s) / 3; for (let i = 0; i < 4; i++) { const x = 50 + (i % n) * (s + 50), y = oy + (i >> 1) * (s + oy), a = s / 14; o.yat(x, x + s, y, y + s, a, o.R.ince); o.dik(y, y + s, x, x + s, a, o.R.ince); o.cz(x, y + s / 2, x + s, y + s / 2, o.R.guclu, 1.6); o.cz(x + s / 2, y, x + s / 2, y + s, o.R.guclu, 1.6) } }],
    kelime: ['Kelime defteri', 'ders', o => { o.baslik('Kelime defteri', 'Dil'); const k = [60, 330, 600, o.W - 60]; ['Kelime', 'Anlam', 'Örnek cümle'].forEach((t, i) => o.yz(t, k[i] + 8, 136, 13, o.R.vurgu, 'left', 800)); o.yat(60, o.W - 60, 152, o.H - 50, 42); k.forEach(x => o.cz(x, 116, x, o.H - 50, o.R.cizgi)) }],
    guzelyazi: ['Güzel yazı kılavuzu', 'ders', o => { const a = o.mm * 4; for (let y = 90; y + 3 * a < o.H - 30; y += a * 4.6) { o.cz(50, y, o.W - 50, y, o.R.cizgi); o.cz(50, y + a, o.W - 50, y + a, o.R.guclu, 1.2); o.cz(50, y + 2 * a, o.W - 50, y + 2 * a, o.R.kirmizi, 1.5); o.cz(50, y + 3 * a, o.W - 50, y + 3 * a, o.R.cizgi); o.c.fillStyle = o.R.dolgu; o.c.fillRect(50, y + a, o.W - 100, a) } }],

    gunluk: ['Günlük plan', 'plan', o => { o.baslik('Bugün', 'Tarih'); const s = o.W * .54, st = (o.H - 200) / 16; o.yz('Program', 60, 138, 14, o.R.vurgu, 'left', 800); for (let i = 0; i < 16; i++) { const y = 160 + i * st; o.yz(String(7 + i).padStart(2, '0') + ':00', 60, y + 18, 12, o.R.soluk); o.cz(118, y + 14, s, y + 14, o.R.cizgi); o.cz(118, y + 14 + st / 2, s, y + 14 + st / 2, o.R.ince) } const x = s + 40, w = o.W - 60 - x, h = (o.H - 210) / 3; o.yz('Öncelikler', x, 138, 14, o.R.vurgu, 'left', 800); for (let i = 0; i < 3; i++) { const y = 158 + i * 46; o.onay(x, y, 20); o.cz(x + 34, y + 21, x + w, y + 21) } const y2 = 158 + 3 * 46 + 40; o.yz('Yapılacaklar', x, y2, 14, o.R.vurgu, 'left', 800); const n = Math.max(3, Math.floor((h * 1.2) / 40)); for (let i = 0; i < n; i++) { const y = y2 + 20 + i * 40; o.onay(x, y, 17); o.cz(x + 32, y + 18, x + w, y + 18) } const y3 = y2 + 20 + n * 40 + 34; if (y3 < o.H - 120) { o.yz('Notlar', x, y3, 14, o.R.vurgu, 'left', 800); o.kutu(x, y3 + 14, w, o.H - 60 - y3 - 14, o.R.cizgi, 1, o.R.dolgu) } }],
    haftalik: ['Haftalık plan', 'plan', o => { o.baslik('Haftalık plan', 'Hafta'); const y0 = 126, n = 8, sut = o.W > o.H ? 4 : 2, sat = n / sut, w = (o.W - 120 - (sut - 1) * 16) / sut, h = (o.H - y0 - 50 - (sat - 1) * 16) / sat; for (let i = 0; i < n; i++) { const x = 60 + (i % sut) * (w + 16), y = y0 + Math.floor(i / sut) * (h + 16); o.kutu(x, y, w, h, i === 7 ? o.R.vurgu : o.R.guclu, 1.2, i === 7 ? o.R.dolgu : null); o.yz(i < 7 ? GUN[i] : 'Notlar', x + 16, y + 28, 15, i < 7 ? o.R.yazi : o.R.vurgu, 'left', 800); if (i < 7) o.yat(x + 16, x + w - 16, y + 66, y + h - 12, 34, o.R.ince) } }],
    aylik: ['Aylık takvim', 'plan', o => { o.baslik('Aylık takvim', 'Ay'); const w = (o.W - 120) / 7, y0 = 156, nt = o.H > 1000 ? 260 : 60, h = (o.H - y0 - nt) / 6; GUN.forEach((g, i) => { o.c.font = '700 12px ' + F; o.yz(g, 60 + (i + .5) * w, 142, 12, i > 4 ? o.R.vurgu : o.R.soluk, 'center') }); o.yat(60, o.W - 60, y0, y0 + 6 * h, h, o.R.guclu); o.dik(y0, y0 + 6 * h, 60, o.W - 60, w, o.R.guclu); if (nt > 100) { o.yz('Notlar', 60, y0 + 6 * h + 38, 14, o.R.vurgu, 'left', 800); o.yat(60, o.W - 60, y0 + 6 * h + 76, o.H - 40, 34) } }],
    liste: ['Yapılacaklar', 'plan', o => { o.baslik('Yapılacaklar', 'Tarih'); for (let y = 140; y < o.H - 60; y += 46) { o.onay(62, y, 21); o.cz(100, y + 22, o.W - 60, y + 22) } }],
    aliskanlik: ['Alışkanlık takibi', 'plan', o => { o.baslik('Alışkanlık takibi', 'Ay'); const x0 = 270, w = (o.W - 60 - x0) / 31, n = Math.floor((o.H - 230) / 46); for (let g = 0; g < 31; g++) o.yz(String(g + 1), x0 + (g + .5) * w, 146, 9.5, o.R.soluk, 'center'); for (let i = 0; i < n; i++) { const y = 160 + i * 46; o.cz(60, y + 30, x0 - 16, y + 30); for (let g = 0; g < 31; g++) o.dr(x0 + (g + .5) * w, y + 20, w * .36, o.R.guclu) } }],
    pano: ['Kanban panosu', 'plan', o => { o.baslik('Proje', 'Tarih'); const w = (o.W - 120 - 36) / 3; ['Yapılacak', 'Sürüyor', 'Bitti'].forEach((t, i) => { const x = 60 + i * (w + 18); o.kutu(x, 126, w, o.H - 176, o.R.cizgi, 1.2, o.R.dolgu); o.yz(t, x + 16, 156, 15, i === 1 ? o.R.vurgu : o.R.yazi, 'left', 800); o.cz(x + 16, 172, x + w - 16, 172, i === 1 ? o.R.vurgu : o.R.guclu, 2) }) }],
    toplanti: ['Toplantı notu', 'plan', o => { o.baslik('Toplantı notu', 'Tarih'); o.alan('Konu', 60, 146, 430); o.alan('Katılanlar', 520, 146, 420); const y = o.H * .62; o.yz('Notlar', 60, 194, 14, o.R.vurgu, 'left', 800); o.yat(60, o.W - 60, 228, y - 40, 34); o.yz('Kararlar ve görevler', 60, y, 14, o.R.vurgu, 'left', 800); o.yz('Sorumlu', o.W - 340, y, 12, o.R.soluk); o.yz('Bitiş', o.W - 160, y, 12, o.R.soluk); for (let q = y + 20; q < o.H - 60; q += 44) { o.onay(60, q, 19); o.cz(94, q + 20, o.W - 360, q + 20); o.cz(o.W - 340, q + 20, o.W - 180, q + 20); o.cz(o.W - 160, q + 20, o.W - 60, q + 20) } }],

    storyboard: ['Storyboard', 'sanat', o => { const sut = o.W > o.H ? 3 : 2, w = (o.W - 100 - (sut - 1) * 30) / sut, k = w * 9 / 16, h = k + 88, n = Math.max(1, Math.floor((o.H - 60) / h)); for (let i = 0; i < n * sut; i++) { const x = 50 + (i % sut) * (w + 30), y = 50 + Math.floor(i / sut) * h; o.kutu(x, y, w, k, o.R.guclu, 1.8); o.yz(String(i + 1), x + 10, y + 22, 13, o.R.vurgu, 'left', 800); o.yat(x, x + w, y + k + 26, y + k + 54, 26) } }],
    cizgiroman: ['Çizgi roman', 'sanat', o => { const x = 50, y = 50, w = o.W - 100, h = o.H - 100, g = 16, a = h * .3, b = h * .36, k = (r, s, t, u) => o.kutu(r, s, t, u, o.R.guclu, 2.6); k(x, y, w * .6 - g / 2, a); k(x + w * .6 + g / 2, y, w * .4 - g / 2, a); k(x, y + a + g, w, b - g); const y3 = y + a + b + g, w3 = (w - 2 * g) / 3; for (let i = 0; i < 3; i++) k(x + i * (w3 + g), y3, w3, h - a - b - g) }],
    persp1: ['Tek kaçış noktası', 'sanat', o => { const c = o.c, cx = o.W / 2, cy = o.H * .42; c.save(); c.beginPath(); c.rect(0, 0, o.W, o.H); c.clip(); for (let a = 0; a < 360; a += 7.5) { const r = a * Math.PI / 180; o.cz(cx, cy, cx + Math.cos(r) * 2400, cy + Math.sin(r) * 2400, o.R.cizgi) } c.restore(); o.cz(0, cy, o.W, cy, o.R.vurgu, 1.6); o.nk(cx, cy, 5, o.R.vurgu) }],
    persp2: ['İki kaçış noktası', 'sanat', o => { const c = o.c, cy = o.H * .42; c.save(); c.beginPath(); c.rect(0, 0, o.W, o.H); c.clip();[-o.W * .12, o.W * 1.12].forEach((x, i) => { for (let a = -66; a <= 66; a += 6) { const r = a * Math.PI / 180, d = i ? -1 : 1; o.cz(x, cy, x + d * Math.cos(r) * 2600, cy + Math.sin(r) * 2600, o.R.cizgi) } }); o.dik(0, o.H, o.W / 8, o.W, o.W / 8, o.R.ince); c.restore(); o.cz(0, cy, o.W, cy, o.R.vurgu, 1.6) }],
    figur: ['Figür oranı (8 baş)', 'sanat', o => { const a = (o.H - 120) / 8, cx = o.W / 2; for (let i = 0; i <= 8; i++) { o.cz(90, 60 + i * a, o.W - 60, 60 + i * a, i % 4 ? o.R.cizgi : o.R.guclu, i % 4 ? 1 : 1.6); if (i < 8) o.yz(String(i + 1), 54, 60 + (i + .5) * a + 6, 16, o.R.soluk, 'center') } o.cz(cx, 60, cx, o.H - 60, o.R.vurgu, 1.4); [-1, 1].forEach(s => o.cz(cx + s * a, 60, cx + s * a, o.H - 60, o.R.ince)) }],
    altinoran: ['Altın oran', 'sanat', o => { const c = o.c, f = .618034; let x = 60, w = Math.min(o.W - 120, (o.H - 120) / f), h = w * f, y = (o.H - h) / 2; x = (o.W - w) / 2; o.kutu(x, y, w, h, o.R.guclu, 1.6); for (let i = 0; i < 9; i++) { const d = i % 4; let s, ax, ay, a0; if (d === 0) { s = h; ax = x + s; ay = y + s; a0 = Math.PI; o.cz(x + s, y, x + s, y + h); x += s; w -= s } else if (d === 1) { s = w; ax = x; ay = y + s; a0 = -Math.PI / 2; o.cz(x, y + s, x + w, y + s); y += s; h -= s } else if (d === 2) { s = h; ax = x + w - s; ay = y; a0 = 0; o.cz(x + w - s, y, x + w - s, y + h); w -= s } else { s = w; ax = x + w; ay = y + h - s; a0 = Math.PI / 2; o.cz(x, y + h - s, x + w, y + h - s); h -= s } c.strokeStyle = o.R.vurgu; c.lineWidth = 2; c.beginPath(); c.arc(ax, ay, s, a0, a0 + Math.PI / 2); c.stroke() } }],
    kaligrafi: ['Kaligrafi eğimi (55°)', 'sanat', o => { const a = o.mm * 5; for (let y = 80; y + 3 * a < o.H - 30; y += a * 4.2) { o.cz(50, y, o.W - 50, y); o.cz(50, y + a, o.W - 50, y + a, o.R.guclu, 1.2); o.cz(50, y + 2 * a, o.W - 50, y + 2 * a, o.R.kirmizi, 1.4); o.cz(50, y + 3 * a, o.W - 50, y + 3 * a); const d = 3 * a / Math.tan(55 * Math.PI / 180); for (let x = 60; x + d < o.W - 50; x += a * 1.6) o.cz(x + d, y, x, y + 3 * a, o.R.ince) } }],
    telefon: ['Telefon ekranı taslağı', 'sanat', o => { const n = 3, h = Math.min(o.H - 120, ((o.W - 100) / n - 40) * 2.05), w = h / 2.05, g = (o.W - n * w) / (n + 1), sat = Math.max(1, Math.floor((o.H - 60) / (h + 50))); for (let j = 0; j < sat; j++) for (let i = 0; i < n; i++) { const x = g + i * (w + g), y = 50 + j * (h + 50), c = o.c, r = w * .12; c.strokeStyle = o.R.guclu; c.lineWidth = 2; c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.arc(x + w - r, y + r, r, -Math.PI / 2, 0); c.lineTo(x + w, y + h - r); c.arc(x + w - r, y + h - r, r, 0, Math.PI / 2); c.lineTo(x + r, y + h); c.arc(x + r, y + h - r, r, Math.PI / 2, Math.PI); c.lineTo(x, y + r); c.arc(x + r, y + r, r, Math.PI, Math.PI * 1.5); c.stroke(); o.cz(x + w * .36, y + 14, x + w * .64, y + 14, o.R.guclu, 5); o.cz(x, y + h * .1, x + w, y + h * .1, o.R.ince); o.cz(x, y + h * .9, x + w, y + h * .9, o.R.ince) } }],

    porte: ['Nota kâğıdı', 'muzik', o => { const a = 11; for (let y = 90; y + 4 * a < o.H - 50; y += a * 4 + 62) PORTE(o, 60, o.W - 60, y, a) }],
    piyano: ['Piyano portesi', 'muzik', o => { const a = 10; for (let y = 80; y + 13 * a < o.H - 50; y += a * 13 + 60) { PORTE(o, 80, o.W - 60, y, a); PORTE(o, 80, o.W - 60, y + 9 * a, a); o.cz(80, y, 80, y + 13 * a, o.R.guclu, 1.6); o.cz(72, y, 72, y + 13 * a, o.R.guclu, 4); o.cz(o.W - 60, y, o.W - 60, y + 13 * a, o.R.guclu, 1.6) } }],
    gitar: ['Gitar tablaturu', 'muzik', o => { const a = 15; for (let y = 90; y + 5 * a < o.H - 50; y += a * 5 + 60) { o.yat(60, o.W - 60, y, y + 5 * a, a, o.R.guclu); 'TAB'.split('').forEach((h, i) => o.yz(h, 78, y + 21 + i * 23, 19, o.R.yazi, 'center', 800)) } }],
    akor: ['Akor şeması', 'muzik', o => { const n = 4, g = (o.W - 120) / n, w = g * .62, h = w * 1.25; for (let y = 110; y + h < o.H - 40; y += h + 92) for (let i = 0; i < n; i++) { const x = 60 + i * g + (g - w) / 2; o.cz(x + w * .2, y - 34, x + w * .8, y - 34, o.R.cizgi); o.dik(y, y + h, x, x + w, w / 5, o.R.guclu); o.yat(x, x + w, y, y + h, h / 5, o.R.guclu); o.cz(x, y, x + w, y, o.R.yazi, 5) } }]
  };
  const TEMEL = { plain: 'Düz', lined: 'Çizgili', dotted: 'Noktalı', grid: 'Kareli', graph: 'Milimetrik', iso: 'İzometrik', coord: 'Koordinat düzlemi' };
  const KISA = { iso: 'İzometrik', coord: 'Koordinat', graph: 'Milimetrik' };
  const BOLUM = [['hepsi', 'Tümü'], ['temel', 'Temel kâğıtlar'], ['ders', 'Ders ve çalışma'], ['plan', 'Planlama'], ['sanat', 'Çizim ve tasarım'], ['muzik', 'Müzik']];
  const HEPSI = Object.keys(TEMEL).map(k => ({ id: k, ad: TEMEL[k], b: k === 'coord' ? 'ders' : 'temel' }))
    .concat(Object.keys(S9).map(k => ({ id: k, ad: S9[k][0], b: S9[k][1] })));

  /* Motorun kâğıt çizicisi buradan geçer: temel kâğıtlar eski yoldan. */
  window.paperPattern = function (c, pp, x0, y0, x1, y1, pg) {
    const s = S9[pp], tam = x0 === 0 && y0 === 0;
    if (!s) {
      if (pp === 'coord' && !tam) {            // sonsuz tahta: eksen ekranla kaymaz, yerinde durur
        eski(c, 'grid', x0, y0, x1, y1); const o = firca(c, x1, y1, 4.76);
        o.cz(x0, 704, x1, 704, o.R.guclu, 1.8); o.cz(512, y0, 512, y1, o.R.guclu, 1.8); return;
      }
      return eski(c, pp, x0, y0, x1, y1);
    }
    c.save();
    try {
      const W = tam ? x1 : 1000, H = tam ? y1 : 1414, cm = pg ? pageWidthCm(pg) : (W > H * 1.5 ? 33.9 : W > H * 1.2 ? 29.7 : 21);
      s[2](firca(c, W, H, W / (cm * 10)));
    } finally { c.restore() }
  };
  const _pn = window.paperName;
  window.paperName = p => KISA[p] || TEMEL[p] || (S9[p] && S9[p][0]) || (_pn ? _pn(p) : p);

  /* SVG'ye de kâğıt deseni yazılır (eskiden desen dışa aktarımda kayboluyordu) */
  window.kagitSVG = function (p, K) {
    if (!p.paper || p.paper === 'plain') return '';
    const out = [], st = []; let d = '', op = { strokeStyle: '#000', fillStyle: '#000', lineWidth: 1, font: '', textAlign: 'left' };
    const n = v => Math.round(v * 100) / 100, renk = (r, ad) => { const m = /rgba\((\d+),(\d+),(\d+),([\d.]+)\)/.exec(r); return m ? ad + '="rgb(' + m[1] + ',' + m[2] + ',' + m[3] + ')" ' + ad + '-opacity="' + m[4] + '"' : ad + '="' + r + '"' };
    const g = {
      save() { st.push(Object.assign({}, op)) }, restore() { op = st.pop() || op }, clip() { }, beginPath() { d = '' },
      moveTo(x, y) { d += 'M' + n(x) + ' ' + n(y) }, lineTo(x, y) { d += 'L' + n(x) + ' ' + n(y) }, rect() { },
      arc(x, y, r, a, b) { if (b - a > 6.28) { d += 'M' + n(x + r) + ' ' + n(y) + 'A' + n(r) + ' ' + n(r) + ' 0 1 1 ' + n(x - r) + ' ' + n(y) + 'A' + n(r) + ' ' + n(r) + ' 0 1 1 ' + n(x + r) + ' ' + n(y); return } d += (d ? 'L' : 'M') + n(x + r * Math.cos(a)) + ' ' + n(y + r * Math.sin(a)) + 'A' + n(r) + ' ' + n(r) + ' 0 ' + (b - a > Math.PI ? 1 : 0) + ' 1 ' + n(x + r * Math.cos(b)) + ' ' + n(y + r * Math.sin(b)) },
      stroke() { if (d) out.push('<path d="' + d + '" fill="none" ' + renk(op.strokeStyle, 'stroke') + ' stroke-width="' + op.lineWidth + '"/>') },
      fill() { if (d) out.push('<path d="' + d + '" ' + renk(op.fillStyle, 'fill') + '/>') },
      fillRect(x, y, w, h) { out.push('<rect x="' + n(x) + '" y="' + n(y) + '" width="' + n(w) + '" height="' + n(h) + '" ' + renk(op.fillStyle, 'fill') + '/>') },
      strokeRect(x, y, w, h) { out.push('<rect x="' + n(x) + '" y="' + n(y) + '" width="' + n(w) + '" height="' + n(h) + '" fill="none" ' + renk(op.strokeStyle, 'stroke') + ' stroke-width="' + op.lineWidth + '"/>') },
      fillText(t, x, y) { const m = /(\d+) ([\d.]+)px/.exec(op.font) || [0, 700, 14]; out.push('<text x="' + n(x) + '" y="' + n(y) + '" font-family="Manrope, Segoe UI, sans-serif" font-weight="' + m[1] + '" font-size="' + m[2] + '" text-anchor="' + ({ center: 'middle', right: 'end' }[op.textAlign] || 'start') + '" ' + renk(op.fillStyle, 'fill') + '>' + svgEsc(t) + '</text>') },
      measureText(t) { return { width: String(t).length * 7.6 } }
    };
    ['strokeStyle', 'fillStyle', 'lineWidth', 'font', 'textAlign'].forEach(k => Object.defineProperty(g, k, { get: () => op[k], set: v => { op[k] = v } }));
    K = K || { x: 0, y: 0, w: p.w, h: p.h };
    try { window.paperPattern(g, p.paper, K.x, K.y, K.x + K.w, K.y + K.h, p.infinite ? undefined : p) } catch (_) { return '' }
    return '<g clip-path="url(#syf)"><clipPath id="syf"><rect x="' + K.x + '" y="' + K.y + '" width="' + K.w + '" height="' + K.h + '"/></clipPath>' + out.join('') + '</g>';
  };

  /* ============================================================== GALERİ */
  const BOY = [['a4d', 'A4 dikey', 1414, 21], ['a4y', 'A4 yatay', 707, 29.7], ['a5', 'A5', 1414, 14.8], ['kare', 'Kare', 1000, 21], ['g169', '16:9', 563, 33.9]];
  let dlg = null, sec = 'plain', bol = 'hepsi', boy = 'a4d', adet = 1;
  const boyu = () => BOY.find(b => b[0] === boy);
  function yap(ad) {
    const b = boyu(), p = newPage(sec); p.h = b[2]; if (b[3] !== 21) p.paperCm = b[3];
    if (ad) p.name = ad; return p;
  }
  function kucuk(cv, id) {
    const b = boyu(), dp = Math.min(2, window.devicePixelRatio || 1), w = 148;
    cv.width = w * dp; cv.height = Math.round(w * b[2] / 1000 * dp);
    const k = cv.width / 1000, g = cv.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0);
    g.fillStyle = kagitRengi(); g.fillRect(0, 0, 1000, b[2]);
    /* Küçücük önizlemede 1 birimlik çizgi görünmez: desen üç kez üst üste basılır */
    const t = document.createElement('canvas'); t.width = cv.width; t.height = cv.height; const h = t.getContext('2d'); h.setTransform(k, 0, 0, k, 0, 0);
    window.paperPattern(h, id, 0, 0, 1000, b[2], { w: 1000, h: b[2], paperCm: b[3] });
    g.setTransform(1, 0, 0, 1, 0, 0); for (let i = 0; i < 4; i++) g.drawImage(t, 0, 0);
  }
  function ciz() {
    dlg.querySelectorAll('.sb-bol button').forEach(b => b.classList.toggle('on', b.dataset.b === bol));
    dlg.querySelectorAll('.sb-boy button').forEach(b => b.classList.toggle('on', b.dataset.b === boy));
    const g = dlg.querySelector('.sb-izgara'); g.innerHTML = ''; g.dataset.boy = boy;
    HEPSI.filter(x => bol === 'hepsi' || x.b === bol).forEach(x => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'sb-kart' + (x.id === sec ? ' on' : ''); b.dataset.id = x.id;
      const cv = document.createElement('canvas'), s = document.createElement('span'); s.textContent = x.ad; b.append(cv, s); kucuk(cv, x.id);
      b.addEventListener('click', () => { sec = x.id; g.querySelectorAll('.sb-kart').forEach(q => q.classList.toggle('on', q === b)) });
      b.addEventListener('dblclick', ekle); g.appendChild(b);
    });
    dlg.querySelector('.sb-n').textContent = adet;
  }
  function ekle() {
    const t = boardMode(); pgSnapshot(t); if (t) tahtadanSayfaya(doc.pages[0]);
    const bos = t && !doc.pages[0].bg && doc.pages[0].layers.every(l => !l.objects.length);
    const yeni = []; for (let i = 0; i < adet; i++) yeni.push(yap());
    if (bos) { yeni.forEach((p, i) => { p.name = 'Sayfa ' + (i + 1) }); doc.pages.splice(0, 1, ...yeni) }
    else { yeni.forEach((p, i) => { p.name = 'Sayfa ' + (doc.pages.length + 1 + i) }); doc.pages.splice(cur + 1, 0, ...yeni) }
    selection = []; pagesTutarla(); invalidateLayout(); gotoPage(bos ? 0 : cur + 1); curLayerId = page().layers[0].id;
    renderPages(); renderLayers(); updCornerPg(); if (t) fit(); redraw(); dlg.close();
    toast(adet > 1 ? adet + ' sayfa eklendi' : 'Yeni sayfa eklendi');
  }
  function uygula() {
    const p = page(), b = boyu(), bos = p.layers.every(l => !l.objects.length) && !p.bg, sn = p.infinite;
    pgSnapshot(sn); p.paper = sec;
    if (sn && S9[sec]) tahtadanSayfaya(p);               // şablon bir sayfadır; sonsuz tahtada kenarı olmaz
    if (bos) { p.h = b[2]; p.paperCm = b[3] === 21 ? undefined : b[3] }
    invalidateLayout(); renderPages(); fit(); redraw(); dlg.close();
    toast.action('Kâğıt değişti', 'Geri al', () => { pgUndo(); fit() });
  }
  async function defter() {
    dlg.close(); const o = doc; $('#homeBtn').click();
    const t0 = Date.now(); while (doc === o) { if (Date.now() - t0 > 60000) return; await new Promise(r => setTimeout(r, 60)); if (doc === o && !document.querySelector('.ask-dlg[open]') && Date.now() - t0 > 700) return }
    const y = []; for (let i = 0; i < adet; i++) y.push(Object.assign(yap(), { name: 'Sayfa ' + (i + 1) }));
    doc.pages = y; doc.title = 'Defter'; cur = 0; curLayerId = y[0].layers[0].id; pagesTutarla(); invalidateLayout(); renderPages(); renderLayers(); updCornerPg(); fit();
  }
  function ac(o) {
    if (o && o.sec) sec = o.sec; else if (page()) sec = page().paper || 'plain';
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.id = 'sbDlg'; dlg.className = 'pencere genis';
      dlg.innerHTML = '<div class="dlg-head"><div><h3>Kâğıt ve şablonlar</h3></div><button type="button" class="kapat" aria-label="Kapat">✕</button></div>' +
        '<div class="sb-ust"><div class="sb-bol">' + BOLUM.map(b => '<button type="button" data-b="' + b[0] + '">' + b[1] + '</button>').join('') + '</div></div>' +
        '<div class="sb-izgara"></div>' +
        '<div class="dlg-foot sb-alt"><div class="sb-boy secim">' + BOY.map(b => '<button type="button" data-b="' + b[0] + '">' + b[1] + '</button>').join('') + '</div>' +
        '<div class="sb-adet"><button type="button" aria-label="Azalt">−</button><b class="sb-n">1</b><span>sayfa</span><button type="button" aria-label="Artır">+</button></div><i class="bosluk"></i>' +
        '<button type="button" class="ghost sb-yeni">Yeni defter</button><button type="button" class="ghost sb-uy">Bu sayfaya uygula</button><button type="button" class="cta sb-ek">Sayfa ekle</button></div>';
      document.body.appendChild(dlg);
      dlg.querySelector('.kapat').addEventListener('click', () => dlg.close());
      dlg.querySelectorAll('.sb-bol button').forEach(b => b.addEventListener('click', () => { bol = b.dataset.b; ciz(); dlg.querySelector('.sb-izgara').scrollTop = 0 }));
      dlg.querySelectorAll('.sb-boy button').forEach(b => b.addEventListener('click', () => { boy = b.dataset.b; ciz() }));
      const a = dlg.querySelectorAll('.sb-adet button'); a[0].addEventListener('click', () => { adet = Math.max(1, adet - 1); dlg.querySelector('.sb-n').textContent = adet }); a[1].addEventListener('click', () => { adet = Math.min(50, adet + 1); dlg.querySelector('.sb-n').textContent = adet });
      dlg.querySelector('.sb-ek').addEventListener('click', ekle); dlg.querySelector('.sb-uy').addEventListener('click', uygula); dlg.querySelector('.sb-yeni').addEventListener('click', defter);
    }
    ciz(); openDlg(dlg);
    const s = dlg.querySelector('.sb-kart.on'); if (s) s.scrollIntoView({ block: 'nearest' });
  }
  window.proSablon = { ac, HEPSI, S9 };
})();
