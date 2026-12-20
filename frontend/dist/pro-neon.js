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
    const taban = Math.max(1.2, (o.size || 2) * 0.9);
    return taban * (0.35 + (P.parlak / 100) * 1.75) * q;
  }
  function bbox(o) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const p of o.points) { if (p.x < x0) x0 = p.x; if (p.y < y0) y0 = p.y; if (p.x > x1) x1 = p.x; if (p.y > y1) y1 = p.y }
    return { x0, y0, x1, y1 };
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
        if (kip === 'neon') {
          /* Gerçek bir ışık kaynağının parlaması tek bir bulanıklık değildir:
             geniş ve sönük bir ayla başlar, merkeze doğru hızla toplanır. */
          const g = isikli(renk);
          c.save(); c.shadowColor = g;
          c.shadowBlur = R * 2.2; c.globalAlpha *= 0.55 * par; orig.call(this, c, { ...o, color: g, rgb: 0 });
          c.restore();
          c.save(); c.shadowColor = g; c.shadowBlur = R * 1.1;
          orig.call(this, c, { ...o, rgb: 0 }); orig.call(this, c, { ...o, rgb: 0 });
          c.restore();
          c.save(); c.shadowColor = g; c.shadowBlur = R * 0.45;
          orig.call(this, c, { ...o, rgb: 0 });
          c.restore();
          orig.call(this, c, { ...o, rgb: 0 });
          return;
        }
        if (kip === 'tup') {
          const g = isikli(renk);
          c.save(); c.shadowColor = g; c.shadowBlur = R * 1.7; c.globalAlpha *= par;
          orig.call(this, c, { ...o, color: g, rgb: 0 }); orig.call(this, c, { ...o, color: g, rgb: 0 });
          c.restore();
          orig.call(this, c, { ...o, rgb: 0 });
          const k = 0.30 + (1 - P.cekirdek / 100) * 0.30;
          orig.call(this, c, { ...o, rgb: 0, color: acik(renk, 0.25 + (P.cekirdek / 100) * 0.7), size: Math.max(0.4, (o.size || 2) * k) });
          return;
        }
        if (kip === 'akis' || kip === 'canli') {
          const b = bbox(o);
          const gr = c.createLinearGradient(b.x0, b.y0, b.x1, b.y1);
          const t0 = (kip === 'canli') ? ton : rgb2hsl(hex2rgb(renk)).h;
          const n = 6;
          for (let i = 0; i <= n; i++) gr.addColorStop(i / n, hsl(t0 + i * (360 / n), 92, 58));
          c.save(); c.shadowColor = hsl(t0 + 60, 95, 60); c.shadowBlur = R * 0.9; c.globalAlpha *= par;
          orig.call(this, c, { ...o, rgb: 0, color: gr });
          c.restore();
          orig.call(this, c, { ...o, rgb: 0, color: gr });
          return;
        }
        /* ÇEKİRDEK RENGİ — RGB KALEM HER ZAMAN RGB ÇİZER
           Bu iki kip çekirdeği kalemin HAM rengiyle çiziyordu. Kullanıcı bir
           alanı bir renge boyayıp aynı renkle RGB kalem kullandığında çizginin
           GÖVDESİ kayboluyor, yalnız kenar saçakları kalıyordu: ekranda içi
           boş bir hayalet iz (ölçüldü: yeşil zeminde merkez farkı 0 kademe,
           kenarda 109-127). "RGB kalem çizmiyor" şikâyeti buydu.
           Artık çekirdek de RGB sisteminden geçer: isikli() rengi doygunluk
           ve parlaklık tabanına çeker, yani kullanıcının seçtiği TON korunur
           ama çizgi her zeminde ayırt edilir. Diğer kipler (canlı · akış)
           zaten gökkuşağı degradesi kullandığı için bu sorunu yaşamıyordu. */
        if (kip === 'kromatik') {
          const taban = Math.max(2, o.size || 2);
          const d = Math.max(1.4, taban * 0.5 * (0.45 + P.parlak / 100));
          const kal = taban * 1.1;
          const cekirdek = isikli(renk);
          c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= 0.85 * par;
          c.translate(-d, 0); orig.call(this, c, { ...o, rgb: 0, color: '#00D5FF', size: kal }); c.restore();
          c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= 0.85 * par;
          c.translate(d, 0); orig.call(this, c, { ...o, rgb: 0, color: '#FF1E8E', size: kal }); c.restore();
          c.save(); c.shadowColor = cekirdek; c.shadowBlur = R * 0.5;
          orig.call(this, c, { ...o, rgb: 0, color: cekirdek });
          c.restore();
          return;
        }
        if (kip === 'cift') {
          const cekirdek = isikli(renk);
          const dis = acik(cekirdek, 0.35 + (P.cekirdek / 100) * 0.45);
          orig.call(this, c, { ...o, rgb: 0, color: dis, size: (o.size || 2) * (1.25 + par * 0.5) });
          orig.call(this, c, { ...o, rgb: 0, color: cekirdek, size: Math.max(0.4, (o.size || 2) * 0.55) });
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
  function canliVar() {
    if (typeof tool !== 'undefined' && tool === 'rgb' && P.kip === 'canli') return true;
    try {
      const p = page(); if (!p) return false;
      for (const l of p.layers) { if (!l.visible) continue; for (const o of l.objects) if (o.rgb === 'canli') return true }
    } catch (_) { }
    return false;
  }
  function donguBasla() {
    if (dongu) return;
    let son = 0, kontrol = 0;
    const adim = (t) => {
      dongu = requestAnimationFrame(adim);
      if (t - son < 66) return;                       // ~15 fps
      son = t;
      if (++kontrol % 15 === 0 && !canliVar()) { cancelAnimationFrame(dongu); dongu = 0; return }
      /* Canlı RGB bütün tuvali saniyede 15 kez yeniden çizer. Bu, aynı anda
         çalışan GERÇEK ZAMANLI katmanlarla yarışır: kalem kâğıttayken,
         lazer izi ekrandayken ve spot ışığı imleci takip ederken ekranda
         sürekli yeniden boyama olur, hareket takılır. Bu üç durumda ton
         ilerletilmez ve yeniden çizim yapılmaz; hepsi bittiği an kaldığı
         yerden devam eder. Sekme arkaplandayken de boşuna çalışmaz. */
      if (document.hidden) return;
      try { if (typeof live !== 'undefined' && live) return } catch (_) { }
      try { if (typeof laserTrail !== 'undefined' && laserTrail && laserTrail.length) return } catch (_) { }
      /* İz sönene kadar değil, sönmesinden kısa bir süre sonrasına kadar:
         iz 550 ms yaşar, 700 ms güvenli paydır. */
      if ((t - (window.__laserT || 0)) < 700) return;
      try { if (typeof spotOn !== 'undefined' && spotOn && (t - (window.__spotT || 0)) < 400) return } catch (_) { }
      ton = (ton + 4 + (P.hiz / 100) * 10) % 360;
      try { redraw() } catch (_) { }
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
  /* Sarmalama ERKEN yapılır: diğer katmanlar drawStroke'u sarmalamadan önce
     en içte olalım ki onların eklediği davranış da haleyle birlikte çizilsin. */
  bagla();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 900));
  else setTimeout(boot, 900);

  window.proNeon = {
    opts: () => P, modes: KIPLER, apply: uygula,
    /* Motor çizgiye yazacağı kipi buradan okur. */
    mode: () => P.kip,
    hue: () => ton,          /* testler ve tanılama: dönen tonun o anki değeri */
    set: (k) => { if (!GECERLI.has(k)) return false; P.kip = k; kaydet(); uygula();
      const s = $i('rgbSerit'); if (s) s.querySelectorAll('.rgb-k').forEach(x => x.classList.toggle('on', x.dataset.k === k));
      return true },
  };
})();
