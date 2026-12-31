/* ============================================================================
   RGB KALEM — ışık çizginin kendisine ait, KALEME ait
   ----------------------------------------------------------------------------
   Önceki sürümde efekt genel bir anahtardı: açınca sayfadaki bütün çizgiler
   ışıyordu, kapatınca hepsi sönüyordu. Yanlıştı. Işık bir ARAÇ özelliğidir:
   kırmızı kalemle yazdığın kırmızı kalır, RGB kalemle yazdığın RGB kalır.

   Artık kip, çizildiği anda nesnenin üzerine yazılır (o.rgb). Sonuçları:
     · Normal kalemlerle yazdıkların RGB açıldı diye değişmez.
     · RGB ile yazdıkların, sonradan kip değiştirsen de çizildikleri gibi
       kalır — her çizgi kendi kipini taşır.
     · Kip belgeye kaydedilir; dosyayı açınca çizgiler aynen geri gelir.
     · PNG/PDF dışa aktarmada da aynen çıkar: efekt motorun çizim hattında.

   Arayüz: kipler üst panelde, yalnız RGB kalem seçiliyken görünür. Başka bir
   kalemdeyken ortada hiçbir RGB kontrolü olmaz. Eski açılır menü kaldırıldı.

   ÖLÇEK DOĞRULUĞU: hale yarıçapı belge biriminde verilir ve INK.q ile aygıt
   pikseline çevrilir; ekranda, yakınlaştırmada ve 1080×1920 çıktıda aynı.
   ========================================================================= */
(function () {
  'use strict';
  const KEY = 'notis_rgbpen1';
  const $i = (x) => document.getElementById(x);

  /* "Kapalı" artık yok: düz mürekkep isteyen başka bir kalem seçer.
     Fabrika kipi Canlı RGB. */
  /* Üçüncü alan üst paneldeki KISA etiket. Altı uzun ad üst çubuğa sığmıyor
     ve sağdaki düğmelerin altında kalıyordu; tam adlar ipucu olarak duruyor. */
  const KIPLER = [
    ['canli', 'Canlı RGB', 'renk zamanla döner', 'Canlı'],
    ['akis', 'RGB Akış', 'çizgi boyunca renk', 'Akış'],
    ['neon', 'Neon', 'kendi renginde hale', 'Neon'],
    ['tup', 'Tüp', 'hale + parlak çekirdek', 'Tüp'],
    ['kromatik', 'Kromatik', 'RGB ayrışması', 'Kromatik'],
    ['cift', 'Çift Hat', 'koyu çekirdek, parlak dış', 'Çift'],
  ];
  const GECERLI = new Set(KIPLER.map(k => k[0]));

  const DEF = { kip: 'canli', parlak: 60, cekirdek: 55, hiz: 40 };
  let P = yukle(), ton = 0, dongu = 0;

  function yukle() {
    let o = {}; try { o = JSON.parse(localStorage.getItem(KEY) || '{}') || {} } catch (_) { }
    const out = {}; for (const k in DEF) out[k] = (o[k] === undefined ? DEF[k] : o[k]);
    if (!GECERLI.has(out.kip)) out.kip = DEF.kip;
    return out;
  }
  function kaydet() { try { localStorage.setItem(KEY, JSON.stringify(P)) } catch (_) { } }

  /* ------------------------------------------------------ RENK ARAÇLARI */
  function hex2rgb(h) {
    h = String(h || '#000').trim().replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h, 16) || 0;
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  const iki = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  const hex = (c) => '#' + iki(c.r) + iki(c.g) + iki(c.b);
  function acik(h, t) { const c = hex2rgb(h); return hex({ r: c.r + (255 - c.r) * t, g: c.g + (255 - c.g) * t, b: c.b + (255 - c.b) * t }) }
  function rgb2hsl({ r, g, b }) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0;
    if (d) { h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360 }
    const l = (mx + mn) / 2, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
    return { h, s: s * 100, l: l * 100 };
  }
  function hsl(h, s, l) {
    h = ((h % 360) + 360) % 360; s = Math.max(0, Math.min(100, s)) / 100; l = Math.max(0, Math.min(100, l)) / 100;
    const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
    let p = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
    return hex({ r: (p[0] + m) * 255, g: (p[1] + m) * 255, b: (p[2] + m) * 255 });
  }
  function isikli(h) { const q = rgb2hsl(hex2rgb(h)); return hsl(q.h, Math.max(72, q.s), Math.max(52, Math.min(66, q.l))) }

  function yaricap(o) {
    const q = (typeof INK !== 'undefined' && INK.q) ? INK.q : 1;
    const taban = Math.max(1.2 / (o.zk || 1), (o.size || 2) * 0.9);
    return taban * (0.35 + (P.parlak / 100) * 1.75) * q;
  }
  function bbox(o) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    /* simetri kopyası: geçiş, asıl çizginin geçişiyle birlikte döner ve aynalanır (sy: dönüşümün yönü) */
    const m = Array.isArray(o.sy) && o.sy.length === 4 && o.sy.every(Number.isFinite) ? o.sy : null;
    if (m) {
      for (const p of o.points) { const x = m[0] * p.x + m[1] * p.y, y = m[2] * p.x + m[3] * p.y; if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y }
      return { x0: m[0] * x0 + m[2] * y0, y0: m[1] * x0 + m[3] * y0, x1: m[0] * x1 + m[2] * y1, y1: m[1] * x1 + m[3] * y1 };
    }
    for (const p of o.points) { if (p.x < x0) x0 = p.x; if (p.y < y0) y0 = p.y; if (p.x > x1) x1 = p.x; if (p.y > y1) y1 = p.y }
    return { x0, y0, x1, y1 };
  }

  /* ------------------------------------------------------ HAZIR IŞIK
     Bulanıklık karenin en pahalı işidir ve duran çizgide hiç değişmez. Sayfaya ikinci kez basılan
     çizginin ışığı bir resimde saklanır: aynı büyütmede aynı piksele basılır, görüntü değişmez.
       neon · tüp · akış : çizginin tamamı
       canlı             : yalnız ışığın lekesi; rengi her basışta verilir (rengi döner, şekli dönmez) */
  const HZ = new Map(); let hzPx = 0; const HZ_TOP = 26e6, HZ_TEK = 6e6;      // piksel: hepsi ~100 MB, tek çizgi ~24 MB
  let isitma = false, hzZ = 0;                                                  // ısıtma: çizmeden yalnız hazırla
  function hzSil(k) { const e = HZ.get(k); if (!e) return; if (e.c) { hzPx -= e.c.width * e.c.height; e.c.width = e.c.height = 0 } HZ.delete(k) }
  function hzAl(c, o, R, kur, ek) {
    if (typeof ctx === 'undefined' || c !== ctx || o._canli || o._mk || (typeof live !== 'undefined' && live === o) || c.globalAlpha !== 1 || c.globalCompositeOperation !== 'source-over') return null;
    const m = c.getTransform(); if (m.b || m.c || m.a !== m.d) return null;
    const P0 = o.points, a = P0[0], z = P0[P0.length - 1], y = P0[P0.length >> 1];
    const im2 = [o.rgb, o.color, o.size, o.opacity, P0.length, a.x, a.y, y.x, y.y, z.x, z.y, P.parlak, P.cekirdek, o.pk, o.tp, o.straight, o.sy, o.fx && JSON.stringify(o.fx), S.proPens].join(), im = im2 + '|' + [m.a, INK.q, m.e - Math.floor(m.e), m.f - Math.floor(m.f)].join();
    let e = HZ.get(o); if (e) { HZ.delete(o); HZ.set(o, e) }                    // en son kullanılan sona
    if (e && e.im !== im && e.c && e.im2 === im2 && !isitma && performance.now() < zumT) {   // yakınlaştırma sürerken eldeki ışık esnetilir, el durunca keskini basılır
      clearTimeout(hzZ); hzZ = setTimeout(() => { try { if (!live && !drag) redraw() } catch (_) { } }, 200); return e;
    }
    if (!e || e.im !== im) { hzSil(o); e = { im, im2, c: null, n: 1 }; HZ.set(o, e); if (HZ.size > 1500) hzSil(HZ.keys().next().value); if (!isitma) return null }
    const px = Math.floor(m.e), py = Math.floor(m.f);
    if (!e.c) {
      if (e.n < 0) return null; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of P0) { if (p.x < x0) x0 = p.x; if (p.y < y0) y0 = p.y; if (p.x > x1) x1 = p.x; if (p.y > y1) y1 = p.y }
      const pay = Math.ceil(R * 2.2 * 2 + (o.size || 2) * 2.2 * m.a) + 6, X = Math.floor(x0 * m.a) - pay, Y = Math.floor(y0 * m.a) - pay, W = Math.ceil(x1 * m.a) + pay + 1 - X, H = Math.ceil(y1 * m.a) + pay + 1 - Y;
      if (W * H > HZ_TEK) { e.n = -1; return null }                             // dev çizgi eski yoldan
      while (hzPx + W * H > HZ_TOP) { let k = null; for (const [q, v] of HZ) if (v.c && q !== o) { k = q; break } if (!k) break; hzSil(k) }
      const t = document.createElement('canvas'); t.width = W; t.height = H; const g = t.getContext('2d');
      g.setTransform(m.a, 0, 0, m.a, m.e - px - X, m.f - py - Y); const is = isitma; isitma = false;   /* resim ısıtmada da gerçekten çizilir: yoksa boş kalır, çizgi kaybolur */ try { kur(g, W) } finally { isitma = is } e.c = t; e.m = m.a; e.x = X; e.y = Y; hzPx += W * H;
    }
    e.px = px; e.py = py; return isitma ? null : e;
  }
  function hzBas(c, e, renk) {
    const t = e.c, W = t.width, H = t.height, X = e.x + e.px, Y = e.y + e.py, M = c.getTransform(), es = M.a / e.m;
    /* yalnız ekranda kalan parça */
    const esnek = Math.abs(es - 1) > 1e-9, a = esnek ? 0 : Math.max(0, -X), b = esnek ? 0 : Math.max(0, -Y), w = esnek ? W : Math.min(W, c.canvas.width - X) - a, h = esnek ? H : Math.min(H, c.canvas.height - Y) - b; if (w <= 0 || h <= 0) return true;
    /* renk: leke tuvalin dışına basılır, içeri bulanıksız gölgesi düşer; gölge istenen renktedir */
    const k = t, sx = a, sy = b, UZ = renk ? 2 * c.canvas.width + W : 0;
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = esnek;
    if (renk) { c.beginPath(); if (esnek) c.rect(Math.floor(e.x * es + M.e) - 1, Math.floor(e.y * es + M.f) - 1, Math.ceil(w * es) + 3, Math.ceil(h * es) + 3); else c.rect(X + a, Y + b, w, h); c.clip() }   // gölge katmanı ekran kadar değil leke kadar açılsın
    c.shadowBlur = 0; c.shadowColor = renk || 'rgba(0,0,0,0)'; c.shadowOffsetX = UZ;
    if (esnek) c.drawImage(k, sx, sy, w, h, e.x * es + M.e - UZ, e.y * es + M.f, w * es, h * es); else c.drawImage(k, sx, sy, w, h, X + a - UZ, Y + b, w, h); c.restore(); return true;
  }

  /* ------------------------------------------------------------ SARMAL */
  function bagla() {
    if (typeof window.drawStroke !== 'function' || window.drawStroke.__neon) return;
    const orig = window.drawStroke;

    const wrap = function (c, o) {
      /* Kip NESNENİN üzerindedir. RGB kalemle çizilmemiş hiçbir şeye
         dokunulmaz — tek bir fazladan işlem bile yapılmaz. */
      const kip = o && o.rgb;
      if (!kip || !GECERLI.has(kip) || !o.points || o.points.length < 2) return orig.apply(this, arguments);
      if (o.fx && o.fx.s) return orig.apply(this, arguments);        // Air Brush kendi dalında
      const renk = String(o.color || '#000');
      const R = yaricap(o);
      const par = 0.25 + (P.parlak / 100) * 0.75;

      try {
        if (kip === 'neon' || kip === 'tup' || kip === 'akis') { const e = hzAl(c, o, R, g => wrap.call(this, g, o)); if (isitma || e && hzBas(c, e)) return }
        if (kip === 'neon') {
          /* Gerçek bir ışık kaynağının parlaması tek bir bulanıklık değildir:
             geniş ve sönük bir ayla başlar, merkeze doğru hızla toplanır. */
          const g = isikli(renk);
          c.save(); c.shadowColor = g;
          c.shadowBlur = R * 2.2; c.globalAlpha *= 0.55 * par; orig.call(this, c, { ...o, color: g, rgb: 0, _kok: o });
          c.restore();
          c.save(); c.shadowColor = g; c.shadowBlur = R * 1.1;
          orig.call(this, c, { ...o, rgb: 0, _kok: o }); orig.call(this, c, { ...o, rgb: 0, _kok: o });
          c.restore();
          c.save(); c.shadowColor = g; c.shadowBlur = R * 0.45;
          orig.call(this, c, { ...o, rgb: 0, _kok: o });
          c.restore();
          orig.call(this, c, { ...o, rgb: 0, _kok: o });
          return;
        }
        if (kip === 'tup') {
          const g = isikli(renk);
          c.save(); c.shadowColor = g; c.shadowBlur = R * 1.7; c.globalAlpha *= par;
          orig.call(this, c, { ...o, color: g, rgb: 0, _kok: o }); orig.call(this, c, { ...o, color: g, rgb: 0, _kok: o });
          c.restore();
          orig.call(this, c, { ...o, rgb: 0, _kok: o });
          const k = 0.30 + (1 - P.cekirdek / 100) * 0.30;
          orig.call(this, c, { ...o, rgb: 0, _kok: o, _ces: 't', color: acik(renk, 0.25 + (P.cekirdek / 100) * 0.7), size: Math.max(0.4 / (o.zk || 1), (o.size || 2) * k) });
          return;
        }
        if (kip === 'akis' || kip === 'canli') {
          const b = bbox(o);
          const gr = c.createLinearGradient(b.x0, b.y0, b.x1, b.y1);
          const t0 = (kip === 'canli') ? ton : rgb2hsl(hex2rgb(renk)).h;
          const n = 6;
          for (let i = 0; i <= n; i++) gr.addColorStop(i / n, hsl(t0 + i * (360 / n), 92, 58));
          /* canlı: leke bir kez hesaplanır, dönen renk üstüne verilir */
          const e = kip === 'canli' ? hzAl(c, o, R, (g, W) => { g.shadowColor = '#000'; g.shadowBlur = R * 0.9; g.shadowOffsetX = 3 * W; g.globalAlpha *= par; const m = g.getTransform(); g.setTransform(m.a, 0, 0, m.d, m.e - 3 * W, m.f); orig.call(this, g, { ...o, rgb: 0, color: '#000', _kok: o }) }) : null;
          if (isitma) return;
          if (e) { hzBas(c, e, hsl(t0 + 60, 95, 60)); c.save(); c.globalAlpha *= par; orig.call(this, c, { ...o, rgb: 0, color: gr, _kok: o }); c.restore() }
          else {
            c.save(); c.shadowColor = hsl(t0 + 60, 95, 60); c.shadowBlur = R * 0.9; c.globalAlpha *= par;
            orig.call(this, c, { ...o, rgb: 0, color: gr, _kok: o });
            c.restore();
          }
          orig.call(this, c, { ...o, rgb: 0, color: gr, _kok: o });
          return;
        }
        if (kip === 'kromatik') {
          const taban = Math.max(2 / (o.zk || 1), o.size || 2);
          const d = Math.max(1.4 / (o.zk || 1), taban * 0.5 * (0.45 + P.parlak / 100));
          const kal = taban * 1.1;
          c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= 0.85 * par;
          c.translate(-d, 0); orig.call(this, c, { ...o, rgb: 0, _kok: o, _ces: 'k', color: '#00D5FF', size: kal }); c.restore();
          c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= 0.85 * par;
          c.translate(d, 0); orig.call(this, c, { ...o, rgb: 0, _kok: o, _ces: 'k', color: '#FF1E8E', size: kal }); c.restore();
          c.save(); c.shadowColor = isikli(renk); c.shadowBlur = R * 0.5;
          orig.call(this, c, { ...o, rgb: 0, _kok: o });
          c.restore();
          return;
        }
        if (kip === 'cift') {
          const dis = acik(isikli(renk), 0.35 + (P.cekirdek / 100) * 0.45);
          orig.call(this, c, { ...o, rgb: 0, _kok: o, _ces: 'd', color: dis, size: (o.size || 2) * (1.25 + par * 0.5) });
          orig.call(this, c, { ...o, rgb: 0, _kok: o, _ces: 'i', color: renk, size: Math.max(0.4 / (o.zk || 1), (o.size || 2) * 0.55) });
          return;
        }
      } catch (_) { /* efekt hiçbir koşulda çizimi engellemez */ }
      return orig.apply(this, arguments);
    };
    wrap.__neon = true;
    wrap.__orig = orig;
    window.drawStroke = wrap;
  }

  /* --------------------------------------------- CANLI RGB — dönen ton
     Döngü yalnız ekranda canlı kipte bir çizgi VARSA ya da RGB kalem canlı
     kipte seçiliyken çalışır. 15 kare/sn ile sınırlıdır ve çizim sırasında
     kendiliğinden duraklar: kalem kâğıttayken yeniden çizim gecikme yaratır. */
  const canliIci = o => o.rgb === 'canli' || (o.type === 'group' && Array.isArray(o.children) && o.children.some(canliIci));
  function canliVar() {
    if (typeof tool !== 'undefined' && tool === 'rgb' && P.kip === 'canli') return true;
    try {
      for (const p of doc.pages) for (const l of p.layers) { if (!l.visible) continue; for (const o of l.objects) if (canliIci(o)) return true }
    } catch (_) { }
    return false;
  }
  /* Ekranda görünen canlı çizgilerin aygıt pikselindeki yeri: yalnız buraları yeniden boyanır */
  function canliYer() {
    const R = [], L = layout(), k = DPR * view.s, W = cv.width, H = cv.height, X0 = Math.round(DPR * view.x), Y0 = Math.round(DPR * view.y);
    doc.pages.forEach((p, i) => {
      const f = boardMode() ? { x: 0, y: 0 } : L[i]; if (!f) return;
      for (const l of p.layers) if (l.visible) for (const o of l.objects) if (canliIci(o)) {
        const b = objBB(o), g = (o.type === 'group' ? 60 : (o.size || 2) * 5 + 8) * k + 6, a = Math.max(0, Math.floor((b.x0 + f.x) * k + X0 - g)), c = Math.max(0, Math.floor((b.y0 + f.y) * k + Y0 - g)), d = Math.min(W, Math.ceil((b.x1 + f.x) * k + X0 + g)), e = Math.min(H, Math.ceil((b.y1 + f.y) * k + Y0 + g));
        if (d > a && e > c) R.push([a, c, d, e]);
      }
    });
    /* üst üste binenleri birleştir */
    for (let v = true; v && R.length < 400;) { v = false; for (let i = 0; i < R.length; i++) for (let j = R.length - 1; j > i; j--) { const a = R[i], b = R[j]; if (a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3]) { R[i] = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]; R.splice(j, 1); v = true } } }
    if (R.length > 24) { const h = [1e9, 1e9, 0, 0]; for (const q of R) { h[0] = Math.min(h[0], q[0]); h[1] = Math.min(h[1], q[1]); h[2] = Math.max(h[2], q[2]); h[3] = Math.max(h[3], q[3]) } R.length = 0; R.push(h) }
    return R.map(q => [q[0], q[1], q[2] - q[0], q[3] - q[1]]);
  }
  /* Kaydırırken, yakınlaştırırken, bir şey sürüklerken renk bekler: kare tümüyle o işe kalır */
  let mesgul = 0, zumT = 0;
  for (const ad of ['wheel', 'pointerdown', 'keydown']) window.addEventListener(ad, () => { mesgul = performance.now() + (ad === 'wheel' ? 260 : 120); if (ad !== 'pointerdown') zumT = performance.now() + 180 }, { capture: true, passive: true });
  /* Kalem havadayken görünen ışıklı çizgilerin ışığı önceden, azar azar hazırlanır: ilk kaydırmada bekletmez */
  let isiT = 0;
  function isit() {
    isiT = 0; try {
      if (document.hidden || typeof ctx === 'undefined') return; if (live || drag || performance.now() < mesgul) { isitKur(120); return }
      const L = layout(), k = DPR * view.s, w = cv.width, h = cv.height, X0 = Math.round(DPR * view.x), Y0 = Math.round(DPR * view.y); let hak = 9e5, kaldi = false;
      isitma = true; ctx.save(); INK.z = S.livingInk ? view.s : 1; INK.q = k;
      const bak = o => {
        if (o.type === 'group') { (o.children || []).forEach(bak); return } if (!o.rgb || o.rgb === 'cift' || o.rgb === 'kromatik' || !o.points || o.points.length < 2) return;
        const b = objBB(o), m = ctx.getTransform(); if (b.x1 * k + m.e < 0 || b.y1 * k + m.f < 0 || b.x0 * k + m.e > w || b.y0 * k + m.f > h) return;
        const e = HZ.get(o); if (e && (e.c && e.m === k || e.n < 0)) return; if (hak <= 0 || hzPx > HZ_TOP * .9) { kaldi = hzPx <= HZ_TOP * .9; return }
        drawStroke(ctx, o); const y = HZ.get(o); hak -= y && y.c ? y.c.width * y.c.height : 2e5;
      };
      doc.pages.forEach((p, i) => { const f = boardMode() ? { x: 0, y: 0 } : L[i]; if (!f || (boardMode() && p !== page())) return; if (f.y * k + Y0 > h || (f.y + (p.h || 1e9)) * k + Y0 < 0 && !boardMode()) return;
        ctx.setTransform(k, 0, 0, k, X0, Y0); ctx.translate(f.x, f.y); for (const l of p.layers) if (l.visible && l.opacity === 1) l.objects.forEach(bak) });
      if (kaldi) isitKur(40);
    } catch (_) { } finally { if (isitma) { isitma = false; ctx.restore() } }
  }
  /* ışığı daha hazırlanmamış canlı çizgi var mı: varsa renk döngüsü onu bekler, hepsini tek karede hesaplatmaz */
  const eksik = () => { if (hzPx > HZ_TOP * .9) return false; const k = DPR * view.s, p = page(); return p.layers.some(l => l.visible && l.opacity === 1 && l.objects.some(o => { if (o.rgb !== 'canli' || !o.points || o.points.length < 2) return false; const e = HZ.get(o); if (e && (e.c && e.m === k || e.n < 0)) return false; const b = objBB(o), f = curOff(), X = DPR * view.x + f.x * k, Y = DPR * view.y + f.y * k; return !(b.x1 * k + X < 0 || b.y1 * k + Y < 0 || b.x0 * k + X > cv.width || b.y0 * k + Y > cv.height) })) };
  const isitKur = ms => { if (!isiT) isiT = setTimeout(isit, ms) };
  (window.cizimSonu = window.cizimSonu || []).push(() => isitKur(220));
  function donguBasla() {
    if (dongu) return;
    /* Ara, makineye göre açılır: renk yenilemesi zamanın en çok altıda birini alır, gerisi kalemindir. */
    let son = 0, kontrol = 0, ara = 66, olc = 0, once = 0, agir = 0;
    const adim = (t) => {
      dongu = requestAnimationFrame(adim);
      if (olc) { const y = Math.max(0, t - once - 17) + olc; agir = y; ara = Math.max(66, Math.min(600, ara * .6 + Math.max(66, y * 6) * .4)); olc = 0 }
      /* harfler arasında da beklenir: kalem kalkınca hemen araya girip bir sonraki çizgiyi geciktirmez */
      try { if ((typeof live !== 'undefined' && live) || (typeof drag !== 'undefined' && drag) || (typeof panning !== 'undefined' && panning)) { mesgul = Math.max(mesgul, t + 450); once = t; return } } catch (_) { }
      const gec = t - son; once = t; if (gec < ara - 4) return;
      son = t;
      if (++kontrol % 15 === 0 && !canliVar()) { cancelAnimationFrame(dongu); dongu = 0; return }
      /* Canlı RGB, aynı anda çalışan GERÇEK ZAMANLI işlerle yarışmaz: kalem kâğıttayken,
         kaydırırken, lazer izi ekrandayken ve spot ışığı imleci takip ederken ton ilerletilmez;
         hepsi bittiği an kaldığı yerden devam eder. Sekme arkaplandayken de boşuna çalışmaz. */
      if (document.hidden || t < mesgul || (agir > 40 && t - (window.__sonHar || 0) < 350)) return;   // ağır sayfada kalem yaklaşırken de bekler: değdiği an çizer
      try { if (typeof laserTrail !== 'undefined' && laserTrail && laserTrail.length) return } catch (_) { }
      /* İz sönene kadar değil, sönmesinden kısa bir süre sonrasına kadar:
         iz 550 ms yaşar, 700 ms güvenli paydır. */
      if ((t - (window.__laserT || 0)) < 700) return;
      try { if (typeof spotOn !== 'undefined' && spotOn && (t - (window.__spotT || 0)) < 400) return } catch (_) { }
      try { if (eksik()) { isitKur(30); return } } catch (_) { }
      ton = (ton + (4 + (P.hiz / 100) * 10) * Math.min(3, Math.max(1, gec / 66))) % 360;
      try { const n0 = performance.now(), R = canliYer(); if (R.length) { redraw(R); olc = Math.max(.1, performance.now() - n0) } } catch (_) { }
    };
    dongu = requestAnimationFrame(adim);
  }
  function donguDur() { if (dongu) { cancelAnimationFrame(dongu); dongu = 0 } }

  function uygula() {
    bagla();
    if (canliVar()) donguBasla(); else donguDur();
    try { redraw() } catch (_) { }
  }

  /* ------------------------------------------- ÜST PANEL: KİP SEÇİCİSİ
     renderOpts her araç değişiminde #toolOpts'u sıfırdan kurar; bu yüzden
     onu sarmalayıp yalnız RGB kalemde kendi şeridimizi ekliyoruz. Başka
     araçlarda hiçbir RGB kontrolü görünmez. */
  function E(h) { const d = document.createElement('div'); d.innerHTML = h; return d.firstElementChild }

  /* Küçük önizleme: gerçek drawStroke ile, gerçek kiple. */
  function onizlemeTuval(kip) {
    const W = 28, H = 19, q = Math.min(3, window.devicePixelRatio || 1) * 2;
    const c = document.createElement('canvas');
    c.width = Math.round(W * q); c.height = Math.round(H * q);
    c.style.width = W + 'px'; c.style.height = H + 'px';
    const g = c.getContext('2d');
    g.setTransform(q, 0, 0, q, 0, 0);
    const pts = [];
    for (let i = 0; i <= 16; i++) pts.push({ x: 4 + i * 1.65, y: H / 2 + Math.sin(i / 2.3) * 4.2, p: .7 });
    let renk = '#FFB454';
    try { renk = String(window.penColor || '#FFB454') } catch (_) { }
    const eskiQ = (typeof INK !== 'undefined') ? INK.q : null, eskiZ = (typeof INK !== 'undefined') ? INK.z : null;
    try {
      if (typeof INK !== 'undefined') { INK.q = q; INK.z = 1 }
      window.drawStroke(g, { type: 'stroke', points: pts, color: renk, size: 2.3, opacity: 1, rgb: kip });
    } catch (_) { }
    if (eskiQ != null) { INK.q = eskiQ; INK.z = eskiZ }
    return c;
  }

  function serit() {
    const box = $i('toolOpts'); if (!box) return;
    /* Üst çubuk dar: ölçüm sonucu 802 px yer için 888 px isteniyordu ve
       şeridin sonu kırpılıyordu. RGB kalemdeyken kalınlık/opaklık
       kaydıraçları daraltılır; değerleri hâlâ okunur ve tıklayıp sayı
       yazılabilir. Gövdeye sınıf eklenir, biçim CSS'te durur. */
    document.body.classList.toggle('rgb-araci', typeof tool !== 'undefined' && tool === 'rgb');
    if (typeof tool === 'undefined' || tool !== 'rgb') return;
    if (box.querySelector('#rgbSerit')) return;
    const s = E('<span id="rgbSerit" class="rgb-serit"></span>');
    /* Kipler yazıyla değil, KENDİ ÖNİZLEMELERİYLE gösterilir. İki sebep:
       altı uzun ad üst çubuğa sığmıyordu ve kırpılıyordu; ikincisi de bir
       efekti anlatmanın en doğru yolu onu göstermektir. Her kutucuk, gerçek
       çizim işleviyle o kipte çizilmiş küçük bir çizgidir — yani önizleme
       ile sonuç tanım gereği aynı. */
    for (const [id, ad, alt] of KIPLER) {
      const b = E('<button type="button" class="rgb-k' + (id === P.kip ? ' on' : '') +
        '" data-k="' + id + '" title="' + ad + ' — ' + alt + '"></button>');
      b.appendChild(onizlemeTuval(id));
      s.appendChild(b);
    }
    s.addEventListener('click', e => {
      const b = e.target.closest('.rgb-k'); if (!b) return;
      P.kip = b.dataset.k; kaydet();
      s.querySelectorAll('.rgb-k').forEach(x => x.classList.toggle('on', x.dataset.k === P.kip));
      uygula();
      try { toast('RGB kalem: ' + (KIPLER.find(k => k[0] === P.kip) || [])[1]) } catch (_) { }
    });
    box.appendChild(s);
    try { if (window.proI18n && window.proI18n.lang() !== 'tr') window.proI18n.apply() } catch (_) { }
  }

  function seritBagla() {
    if (typeof window.renderOpts !== 'function' || window.renderOpts.__rgb) return;
    const ro = window.renderOpts;
    const w = function () { const r = ro.apply(this, arguments); try { serit() } catch (_) { } return r };
    w.__rgb = true; w.__orig = ro; window.renderOpts = w;
    serit();
  }

  /* ---------------------------------------- AYARLAR: İNCE AYAR BÖLÜMÜ */
  function kur() {
    const host = $i('sp-pens'); if (!host || $i('neonGrid')) return;

    const sec = E('<div class="pkx-sec">RGB Kalem<span class="pkx-sub">ışık kaleme aittir — kipler üst panelde</span></div>');
    const ack = E('<div class="d" style="margin:0 0 10px">' +
      'Sol raydaki RGB Kalem ile çizdiğin her çizgi, çizildiği andaki kipi kendi ' +
      'üzerinde taşır. Normal kalemlerle yazdıkların bundan etkilenmez; RGB ile ' +
      'yazdıkların sonradan kip değiştirsen de çizildikleri gibi kalır. Kip ' +
      'belgeye kaydedilir ve PNG/PDF çıktılarına da aynen gider — ekran kaydı ' +
      'alırken gördüğünle dosyaya giden birebir aynıdır. Aşağıdaki üç değer ' +
      'bütün kipler için ortak ince ayardır.</div>');

    const par = E('<div class="set-row" id="neonParRow"><div><div class="t">✨ Parlaklık</div>' +
      '<div class="d" id="neonParOut"></div></div>' +
      '<input type="range" id="neonPar" min="10" max="100" step="5"></div>');
    const cek = E('<div class="set-row" id="neonCekRow"><div><div class="t">🤍 Çekirdek</div>' +
      '<div class="d" id="neonCekOut"></div></div>' +
      '<input type="range" id="neonCek" min="0" max="100" step="5"></div>');
    const hiz = E('<div class="set-row" id="neonHizRow"><div><div class="t">⏱️ Dönüş Hızı</div>' +
      '<div class="d" id="neonHizOut"></div></div>' +
      '<input type="range" id="neonHiz" min="0" max="100" step="5"></div>');
    /* neonGrid kimliği korunur: başka katmanlar ve testler bu bölümü onunla
       buluyor. Artık kip ızgarası değil, bölümün çapası. */
    const capa = E('<div id="neonGrid" hidden></div>');

    host.appendChild(sec); host.appendChild(ack); host.appendChild(capa);
    host.appendChild(par); host.appendChild(cek); host.appendChild(hiz);

    $i('neonPar').addEventListener('input', e => { P.parlak = +e.target.value; kaydet(); senk(); uygula() });
    $i('neonCek').addEventListener('input', e => { P.cekirdek = +e.target.value; kaydet(); senk(); uygula() });
    $i('neonHiz').addEventListener('input', e => { P.hiz = +e.target.value; kaydet(); senk() });
    senk();
  }

  function senk() {
    const p = $i('neonPar'); if (p) p.value = P.parlak;
    const c = $i('neonCek'); if (c) c.value = P.cekirdek;
    const h = $i('neonHiz'); if (h) h.value = P.hiz;
    const po = $i('neonParOut'); if (po) po.textContent = '%' + P.parlak + ' — halenin yarıçapı ve gücü';
    const co = $i('neonCekOut'); if (co) co.textContent = '%' + P.cekirdek + ' — çekirdeğin açıklığı ve inceliği';
    const ho = $i('neonHizOut'); if (ho) ho.textContent = '%' + P.hiz + ' — renk çemberindeki dönüş hızı';
  }

  function boot() { kur(); seritBagla(); uygula() }
  setInterval(() => { try { if (!dongu && !document.hidden && canliVar()) donguBasla() } catch (_) { } }, 1500);   // başka çalışma açılınca ya da geri alınca da canlı çizgi canlı kalır
  /* Sarmalama ERKEN yapılır: diğer katmanlar drawStroke'u sarmalamadan önce
     en içte olalım ki onların eklediği davranış da haleyle birlikte çizilsin. */
  bagla();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 900));
  else setTimeout(boot, 900);

  window.proNeon = {
    opts: () => P, modes: KIPLER, apply: uygula,
    /* Motor çizgiye yazacağı kipi buradan okur. */
    mode: () => P.kip,
    uyan: () => { if (!dongu && canliVar()) donguBasla() },   // belge değişti: canlı çizgi varsa renk dönsün
    hazir: () => ({ n: [...HZ.values()].filter(e => e.c).length, px: hzPx }),
    hue: () => ton,          /* testler ve tanılama: dönen tonun o anki değeri */
    set: (k) => { if (!GECERLI.has(k)) return false; P.kip = k; kaydet(); uygula();
      const s = $i('rgbSerit'); if (s) s.querySelectorAll('.rgb-k').forEach(x => x.classList.toggle('on', x.dataset.k === k));
      return true },
  };
})();
