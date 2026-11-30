/* ============================================================================
   IŞIKLI MÜREKKEP — çizimin KENDİSİ ışır
   ----------------------------------------------------------------------------
   Önceki denemem ekranın kenarlarını boyuyordu; istenen bu değildi. Işık
   çizgiye ait olmalı: kalemi çektiğin yer parlamalı.

   Bu katman motorun çizgi çizme işlevini (drawStroke) sarmalar. Bu yüzden
   efekt YALNIZ ekranda değil, PNG ve PDF dışa aktarmalarında da aynen çıkar —
   ekran kaydı alırken gördüğün şeyin birebir aynısı dosyaya da gider.

   Altı kip:
     · Neon       — çizginin kendi renginde hale; karanlık tahtada tüp lamba
     · Tüp        — geniş renkli hale + açık renkli çekirdek: gerçek neon tüp
     · RGB Akış   — renk çizgi boyunca renk çemberinde akar (tek geçişte,
                    kiriş başına değil: maliyet sıfıra yakın)
     · Canlı RGB  — rengin tamamı zamanla döner (animasyon)
     · Kromatik   — hafif RGB ayrışması, siberpunk hattı
     · Çift Hat   — koyu çekirdek + parlak dış hat, çizgi roman mürekkebi

   ÖLÇEK DOĞRULUĞU: Hale yarıçapı belge birimiyle verilir ve çizim anındaki
   çözünürlüğe (INK.q) göre aygıt pikseline çevrilir. Böylece hale ekranda,
   yakınlaştırmada ve 1080×1920 dışa aktarmada AYNI kalınlıkta görünür.

   GÜVENLİK: Kip kapalıyken sarmalayıcı ilk satırda orijinale döner — tek bir
   fazladan işlem bile yapılmaz. Hiçbir efekt belgeye yazılmaz; kaydedilen
   veri her zaman ham çizgidir, kipi kapattığın an çizimlerin olduğu gibi
   geri gelir.
   ========================================================================= */
(function () {
  'use strict';
  const KEY = 'notis_neon1';
  const $i = (x) => document.getElementById(x);

  const KIPLER = [
    ['kapali', 'Kapalı', 'düz mürekkep'],
    ['neon', 'Neon', 'kendi renginde hale'],
    ['tup', 'Tüp', 'hale + parlak çekirdek'],
    ['akis', 'RGB Akış', 'çizgi boyunca renk'],
    ['canli', 'Canlı RGB', 'renk zamanla döner'],
    ['kromatik', 'Kromatik', 'RGB ayrışması'],
    ['cift', 'Çift Hat', 'koyu çekirdek, parlak dış'],
  ];

  const DEF = { kip: 'kapali', parlak: 60, cekirdek: 55, hiz: 40, hl: false };
  let P = yukle(), ton = 0, dongu = 0;

  function yukle() {
    let o = {}; try { o = JSON.parse(localStorage.getItem(KEY) || '{}') || {} } catch (_) { }
    const out = {}; for (const k in DEF) out[k] = (o[k] === undefined ? DEF[k] : o[k]);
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
  /* Soluk/koyu renkleri ışıldatmak için doygunluk ve aydınlık tabanı */
  function isikli(h) { const q = rgb2hsl(hex2rgb(h)); return hsl(q.h, Math.max(72, q.s), Math.max(52, Math.min(66, q.l))) }

  /* Hale yarıçapı: belge birimi → aygıt pikseli (ölçek doğru kalsın) */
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
      /* Kapalıyken tek bir fazladan işlem bile yapılmaz */
      if (P.kip === 'kapali' || !o || !o.points || o.points.length < 2) return orig.apply(this, arguments);
      if (o.tool === 'hl' && !P.hl) return orig.apply(this, arguments);
      if (o.fx && o.fx.s) return orig.apply(this, arguments);         // Air Brush kendi dalında
      const renk = String(o.color || '#000');
      const R = yaricap(o);
      const par = 0.25 + (P.parlak / 100) * 0.75;

      try {
        if (P.kip === 'neon') {
          /* Gerçek bir ışık kaynağının parlaması tek bir bulanıklık değildir:
             geniş ve sönük bir ayla başlar, merkeze doğru hızla toplanır.
             Tek geçişlik gölge bunu veremiyordu — çizgi "biraz puslu" kalıyordu.
             Üç katman, yarıçapı yarıya inerek ve gücü artarak üst üste binince
             düşüş eğrisi gerçeğine yaklaşıyor. */
          const g = isikli(renk);
          c.save(); c.shadowColor = g;
          c.shadowBlur = R * 2.2; c.globalAlpha *= 0.55 * par; orig.call(this, c, { ...o, color: g });
          c.restore();
          c.save(); c.shadowColor = g;
          c.shadowBlur = R * 1.1; orig.call(this, c, o); orig.call(this, c, o);
          c.restore();
          c.save(); c.shadowColor = g; c.shadowBlur = R * 0.45;
          orig.call(this, c, o);
          c.restore();
          orig.call(this, c, o);
          return;
        }
        if (P.kip === 'tup') {
          const g = isikli(renk);
          c.save(); c.shadowColor = g; c.shadowBlur = R * 1.7; c.globalAlpha *= par;
          orig.call(this, c, { ...o, color: g }); orig.call(this, c, { ...o, color: g });
          c.restore();
          orig.call(this, c, o);
          /* çekirdek: aynı yol, daha ince ve çok daha açık */
          const k = 0.30 + (1 - P.cekirdek / 100) * 0.30;
          orig.call(this, c, { ...o, color: acik(renk, 0.25 + (P.cekirdek / 100) * 0.7), size: Math.max(0.4, (o.size || 2) * k) });
          return;
        }
        if (P.kip === 'akis' || P.kip === 'canli') {
          const b = bbox(o);
          const uz = Math.max(1, Math.hypot(b.x1 - b.x0, b.y1 - b.y0));
          const gr = c.createLinearGradient(b.x0, b.y0, b.x1, b.y1);
          const t0 = (P.kip === 'canli') ? ton : rgb2hsl(hex2rgb(renk)).h;
          const n = 6;
          for (let i = 0; i <= n; i++) gr.addColorStop(i / n, hsl(t0 + i * (360 / n), 92, 58));
          c.save(); c.shadowColor = hsl(t0 + 60, 95, 60); c.shadowBlur = R * 0.9; c.globalAlpha *= par;
          orig.call(this, c, { ...o, color: gr });
          c.restore();
          orig.call(this, c, { ...o, color: gr });
          return;
        }
        if (P.kip === 'kromatik') {
          /* Kayma çizgi kalınlığının yarısı kadar olmalı: daha azı çekirdeğin
             altında kalıyor ve efekt hiç görünmüyordu (ilk ölçümde saçak
             genişliği 0.9 px idi). Saçaklar çekirdekten biraz KALIN çizilir ki
             iki yandan da dışarı taşsınlar. */
          const taban = Math.max(2, o.size || 2);
          const d = Math.max(1.4, taban * 0.5 * (0.45 + P.parlak / 100));
          const kal = taban * 1.1;
          c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= 0.85 * par;
          c.translate(-d, 0); orig.call(this, c, { ...o, color: '#00D5FF', size: kal }); c.restore();
          c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= 0.85 * par;
          c.translate(d, 0); orig.call(this, c, { ...o, color: '#FF1E8E', size: kal }); c.restore();
          c.save(); c.shadowColor = isikli(renk); c.shadowBlur = R * 0.5;
          orig.call(this, c, o);
          c.restore();
          return;
        }
        if (P.kip === 'cift') {
          const dis = acik(isikli(renk), 0.35 + (P.cekirdek / 100) * 0.45);
          orig.call(this, c, { ...o, color: dis, size: (o.size || 2) * (1.25 + par * 0.5) });
          orig.call(this, c, { ...o, color: renk, size: Math.max(0.4, (o.size || 2) * 0.55) });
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
     Yalnız "Canlı RGB" kipinde çalışır ve 15 kare/sn ile sınırlıdır; kip
     kapandığı an döngü durur. Çizim sırasında kendiliğinden duraklar:
     kalem kâğıttayken yeniden çizim yapmak gecikme yaratır. */
  function donguBasla() {
    if (dongu) return;
    let son = 0;
    const adim = (t) => {
      if (P.kip !== 'canli') { dongu = 0; return }
      dongu = requestAnimationFrame(adim);
      if (t - son < 66) return;                       // ~15 fps
      son = t;
      try { if (typeof live !== 'undefined' && live) return } catch (_) { }
      ton = (ton + 4 + (P.hiz / 100) * 10) % 360;
      try { redraw() } catch (_) { }
      try { dugmeSenk() } catch (_) { }   // düğme de rengi takip etsin
    };
    dongu = requestAnimationFrame(adim);
  }
  function donguDur() { if (dongu) { cancelAnimationFrame(dongu); dongu = 0 } }

  function uygula() {
    bagla();
    if (P.kip === 'canli') donguBasla(); else donguDur();
    try { redraw() } catch (_) { }
  }

  /* ----------------------------------------------------------- AYARLAR */
  function E(h) { const d = document.createElement('div'); d.innerHTML = h; return d.firstElementChild }

  function kur() {
    const host = $i('sp-pens'); if (!host || $i('neonGrid')) return;

    const sec = E('<div class="pkx-sec">Işıklı Mürekkep<span class="pkx-sub">çizginin kendisi ışır — dışa aktarmaya da yansır</span></div>');
    const ack = E('<div class="d" style="margin:0 0 10px">' +
      'Işık çizgiye aittir: kalemi çektiğin yer parlar. Efekt motorun çizgi çizme ' +
      'hattına girdiği için ekranda ne görüyorsan PNG ve PDF çıktılarında da aynısı ' +
      'olur — ekran kaydı alırken gördüğünle dosyaya giden birebir aynıdır. ' +
      'Belgeye hiçbir şey yazılmaz: kaydedilen veri her zaman ham çizgidir, kipi ' +
      'kapattığın an çizimlerin olduğu gibi geri gelir.</div>');

    const grid = E('<div class="cap-grid" id="neonGrid"></div>');
    for (const [id, ad, alt] of KIPLER)
      grid.appendChild(E('<button type="button" class="cap-card" data-k="' + id + '">' +
        '<span class="cap-n">' + ad + '</span><span class="cap-s">' + alt + '</span></button>'));

    const par = E('<div class="set-row" id="neonParRow"><div><div class="t">✨ Parlaklık</div>' +
      '<div class="d" id="neonParOut"></div></div>' +
      '<input type="range" id="neonPar" min="10" max="100" step="5"></div>');
    const cek = E('<div class="set-row" id="neonCekRow"><div><div class="t">🤍 Çekirdek</div>' +
      '<div class="d" id="neonCekOut"></div></div>' +
      '<input type="range" id="neonCek" min="0" max="100" step="5"></div>');
    const hiz = E('<div class="set-row" id="neonHizRow"><div><div class="t">⏱️ Dönüş Hızı</div>' +
      '<div class="d" id="neonHizOut"></div></div>' +
      '<input type="range" id="neonHiz" min="0" max="100" step="5"></div>');
    const hl = E('<div class="set-row"><div><div class="t">🖍️ Fosforluya da uygula</div>' +
      '<div class="d">Fosforlu kalem kâğıdı çarparak boyar; üstüne hale eklemek ' +
      'metni okunmaz hâle getirebilir. Bu yüzden fabrika ayarında efektin dışında ' +
      'tutulur.</div></div>' +
      '<label class="sw-toggle"><input type="checkbox" id="neonHl"><i></i></label></div>');

    host.appendChild(sec); host.appendChild(ack); host.appendChild(grid);
    host.appendChild(par); host.appendChild(cek); host.appendChild(hiz); host.appendChild(hl);

    grid.addEventListener('click', e => {
      const b = e.target.closest('.cap-card'); if (!b) return;
      P.kip = b.dataset.k; kaydet(); senk(); uygula();
      try { toast(P.kip === 'kapali' ? 'Işıklı mürekkep kapalı' : 'Işıklı mürekkep: ' + (KIPLER.find(k => k[0] === P.kip) || [])[1]) } catch (_) { }
    });
    $i('neonPar').addEventListener('input', e => { P.parlak = +e.target.value; kaydet(); senk(); uygula() });
    $i('neonCek').addEventListener('input', e => { P.cekirdek = +e.target.value; kaydet(); senk(); uygula() });
    $i('neonHiz').addEventListener('input', e => { P.hiz = +e.target.value; kaydet(); senk() });
    $i('neonHl').addEventListener('change', e => { P.hl = e.target.checked; kaydet(); uygula() });
    senk();
  }

  function senk() {
    const g = $i('neonGrid'); if (!g) return;
    g.querySelectorAll('.cap-card').forEach(b => b.classList.toggle('on', b.dataset.k === P.kip));
    const kapali = P.kip === 'kapali';
    const goster = (id, v) => { const n = $i(id); if (n) n.style.display = v ? '' : 'none' };
    goster('neonParRow', !kapali);
    goster('neonCekRow', !kapali && ['tup', 'cift'].includes(P.kip));
    goster('neonHizRow', P.kip === 'canli');
    const p = $i('neonPar'); if (p) p.value = P.parlak;
    const c = $i('neonCek'); if (c) c.value = P.cekirdek;
    const h = $i('neonHiz'); if (h) h.value = P.hiz;
    const po = $i('neonParOut'); if (po) po.textContent = '%' + P.parlak + ' — halenin yarıçapı ve gücü';
    const co = $i('neonCekOut'); if (co) co.textContent = '%' + P.cekirdek + ' — çekirdeğin açıklığı ve inceliği';
    const ho = $i('neonHizOut'); if (ho) ho.textContent = '%' + P.hiz + ' — renk çemberindeki dönüş hızı';
    const n = $i('neonHl'); if (n) n.checked = !!P.hl;
  }

  /* ===================================================== ÜST ÇUBUK ERİŞİMİ
     Efekti yalnız Ayarlar'ın dibine koymak yanlıştı: çekim yaparken kip
     değiştirmek için ayar penceresini açıp aşağı kaydırmak gerekiyordu.
     Düğme renk tekerleğinin yanına girer, çünkü mürekkep efekti renge
     aittir — kalınlık ve opaklıkla aynı aileden. Kısayol: Ctrl+L. */
  /* Simge: ışıyan bir uçtan çıkan çizgi. İlk denemem tek bir yay üstüne
     kalın yarı saydam bir kopyasıydı; 17 px'te iki yay birbirine yapışıp
     kalın bir "^" gibi görünüyordu. Şimdi hale ile çizgi ayrı ayrı okunuyor:
     yumuşak hale altta, ince çizgi üstte, uçta parlak bir çekirdek ve üç
     kısa ışın. Çekirdek vurgu rengini alır — düğme yandığında kip rengiyle
     birlikte değişir. */
  const SIM = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" ' +
    'stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M3.2 18.4c2.6 0 3.1-5.1 5.6-7.6" stroke-width="5" opacity=".2"/>' +
    '<path d="M3.2 18.4c2.6 0 3.1-5.1 5.6-7.6" stroke-width="2"/>' +
    '<circle cx="15" cy="9" r="3.3" stroke-width="2" stroke="var(--ic-acc, currentColor)"/>' +
    '<path d="M15 2.6v1.8M15 13.6v1.8M21.4 9h-1.8M10.4 9H8.6" stroke-width="1.9" ' +
    'stroke="var(--ic-acc, currentColor)" opacity=".85"/></svg>';

  let pop = null;

  function kipRengi() {
    if (P.kip === 'kapali') return '';
    if (P.kip === 'akis' || P.kip === 'canli') return hsl(ton + 40, 92, 60);
    if (P.kip === 'kromatik') return '#00D5FF';
    try { return isikli(window.penColor || '#FFB454') } catch (_) { return '#FFB454' }
  }

  function dugmeSenk() {
    const b = $i('neonBtn'); if (!b) return;
    const acik = P.kip !== 'kapali';
    b.classList.toggle('on', acik);
    b.style.color = acik ? kipRengi() : '';
    const ad = (KIPLER.find(k => k[0] === P.kip) || [])[1] || 'Kapalı';
    b.title = 'Işıklı Mürekkep — ' + ad + ' (Ctrl+L)';
  }

  function popKapat() { if (pop) { pop.remove(); pop = null; document.removeEventListener('pointerdown', disTik, true) } }
  function disTik(e) { if (pop && !pop.contains(e.target) && !e.target.closest('#neonBtn')) popKapat() }

  function popAc() {
    if (pop) { popKapat(); return }
    const b = $i('neonBtn'); if (!b) return;
    pop = E('<div id="neonPop" role="dialog" aria-label="Işıklı Mürekkep"></div>');
    pop.appendChild(E('<div class="np-bas">Işıklı Mürekkep<span>çizginin kendisi ışır</span></div>'));
    const g = E('<div class="np-grid"></div>');
    for (const [id, ad, alt] of KIPLER)
      g.appendChild(E('<button type="button" class="np-k' + (id === P.kip ? ' on' : '') +
        '" data-k="' + id + '"><b>' + ad + '</b><i>' + alt + '</i></button>'));
    pop.appendChild(g);
    const sl = E('<div class="np-sl"><label>Parlaklık</label>' +
      '<input type="range" min="10" max="100" step="5" value="' + P.parlak + '">' +
      '<span class="np-v">%' + P.parlak + '</span></div>');
    pop.appendChild(sl);
    pop.appendChild(E('<button type="button" class="np-tum">Tüm ayarlar →</button>'));
    document.body.appendChild(pop);

    /* Konum: düğmenin altına, ekrandan taşmayacak biçimde. Gövde çocuğu
       olduğu için #stage'in yığma bağlamına hapsolmaz. */
    const r = b.getBoundingClientRect(), w = pop.offsetWidth;
    pop.style.top = Math.round(r.bottom + 8) + 'px';
    pop.style.left = Math.round(Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2))) + 'px';

    g.addEventListener('click', e => {
      const k = e.target.closest('.np-k'); if (!k) return;
      P.kip = k.dataset.k; kaydet(); senk(); dugmeSenk(); uygula();
      g.querySelectorAll('.np-k').forEach(x => x.classList.toggle('on', x.dataset.k === P.kip));
      try { toast(P.kip === 'kapali' ? 'Işıklı mürekkep kapalı' : 'Işıklı mürekkep: ' + (KIPLER.find(q => q[0] === P.kip) || [])[1]) } catch (_) { }
    });
    const rng = sl.querySelector('input'), out = sl.querySelector('.np-v');
    rng.addEventListener('input', () => { P.parlak = +rng.value; out.textContent = '%' + P.parlak; kaydet(); senk(); uygula(); dugmeSenk() });
    pop.querySelector('.np-tum').addEventListener('click', () => {
      popKapat();
      try { $i('setBtn').click(); } catch (_) { }
      setTimeout(() => { try { $i('neonGrid').scrollIntoView({ block: 'center', behavior: 'smooth' }) } catch (_) { } }, 360);
    });
    /* Panel anında kurulduğu için çeviri katmanı onu açılışta görmedi:
       seçili dil Türkçe değilse hemen çevrilsin. */
    try { if (window.proI18n && window.proI18n.lang() !== 'tr') window.proI18n.apply() } catch (_) { }
    setTimeout(() => document.addEventListener('pointerdown', disTik, true), 0);
  }

  function dugme() {
    if ($i('neonBtn')) return;
    const ref = $i('wheelBtn'); if (!ref || !ref.parentNode) return;
    const b = E('<button class="tbtn" id="neonBtn">' + SIM + '</button>');
    ref.parentNode.insertBefore(b, ref.nextSibling);
    b.addEventListener('click', (e) => { e.stopPropagation(); popAc() });
    dugmeSenk();
  }

  /* Ctrl+L: açık panel varsa kapatır, yoksa açar. Yazı yazarken ve açık bir
     iletişim kutusu varken devre dışı — motorun kendi kuralıyla aynı. */
  window.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
    if ((e.key || '').toLowerCase() !== 'l') return;
    const a = document.activeElement;
    if (a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) return;
    if (document.querySelector('dialog[open]')) return;
    e.preventDefault(); e.stopPropagation(); popAc();
  }, true);

  addEventListener('resize', popKapat);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') popKapat() });

  function boot() { kur(); dugme(); dugmeSenk(); uygula() }
  /* Sarmalama ERKEN yapılır: diğer katmanlar drawStroke'u sarmalamadan önce
     en içte olalım ki onların eklediği davranış da haleyle birlikte çizilsin. */
  bagla();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 900));
  else setTimeout(boot, 900);

  window.proNeon = { opts: () => P, modes: KIPLER, apply: uygula, panel: popAc,
    set: (k) => { P.kip = k; kaydet(); senk(); dugmeSenk(); uygula() } };
})();
