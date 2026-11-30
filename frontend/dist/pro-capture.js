/* ============================================================================
   ÇEKİM MODLARI — TikTok · Reels · Shorts · YouTube · kare · dikey · özel
   ----------------------------------------------------------------------------
   Ekran kaydı alan biri için en büyük sorun, kaydın HANGİ ALANI kapsadığını
   çizerken bilememektir: dikey bir video için yazarsın, sonra kenarlar kırpılır.
   Bu katman çalışma alanının üstüne, seçilen platformun gerçek en-boy oranında
   bir ÇEKİM ÇERÇEVESİ koyar:

     · çerçevenin dışı ayarlanabilir oranda karartılır — kadraj bir bakışta belli,
     · üçte bir kuralı ızgarası, merkez haçı ve platformun ARAYÜZ GÜVENLİ ALANI
       (beğeni/açıklama/parmak bölgeleri) kılavuz olarak çizilebilir,
     · "Görünümü çerçeveye sığdır" tuvali tam kadraja oturtur,
     · "Çerçeveyi PNG indir" kadrajı HEDEF ÇÖZÜNÜRLÜKTE (1080×1920 gibi) dışa
       aktarır — ekran çözünürlüğüne değil, seçilen piksel ölçüsüne göre taranır.

   Çerçeve yalnız bir KILAVUZDUR: tuvale çizilmez, belgeye kaydedilmez ve
   PDF/PNG dışa aktarmalarını etkilemez. Sunum moduna girince kendiliğinden
   gizlenir. Fabrika ayarı kapalıdır.

   Güvenli alan payları platformların yerleşimlerinden ölçülmüş YAKLAŞIK
   değerlerdir; uygulamalar arayüzlerini değiştirebilir, bu yüzden kılavuz
   olarak sunulur, garanti olarak değil.
   ========================================================================= */
(function () {
  'use strict';
  const KEY = 'notis_capture1';
  const $i = (x) => document.getElementById(x);
  const belge = () => document.documentElement;   // kılavuz gizleme bayrağı burada

  /* en: en-boy · w/h: hedef piksel · safe: [üst, sağ, alt, sol] hedef piksel */
  const SUNUM = [
    { id: 'tiktok', ad: 'TikTok', w: 1080, h: 1920, safe: [108, 140, 320, 24], ic: '🎵' },
    { id: 'reels', ad: 'Instagram Reels', w: 1080, h: 1920, safe: [120, 150, 420, 24], ic: '📸' },
    { id: 'shorts', ad: 'YouTube Shorts', w: 1080, h: 1920, safe: [100, 130, 300, 24], ic: '▶️' },
    { id: 'igpost', ad: 'Instagram Gönderi', w: 1080, h: 1080, safe: [24, 24, 24, 24], ic: '⬛' },
    { id: 'igportre', ad: 'Instagram Dikey', w: 1080, h: 1350, safe: [40, 40, 120, 40], ic: '🖼️' },
    { id: 'youtube', ad: 'YouTube', w: 1920, h: 1080, safe: [54, 96, 54, 96], ic: '🎬' },
    { id: 'sinema', ad: 'Sinema 21:9', w: 2560, h: 1080, safe: [40, 80, 40, 80], ic: '🎞️' },
    { id: 'ozel', ad: 'Özel', w: 1440, h: 1080, safe: [0, 0, 0, 0], ic: '⚙️' },
  ];

  /* KAYIT İÇİN TEMİZ — FABRİKA AYARI
     İlk sürümde üçte bir ızgarası, güvenli alan ve etiket açık geliyordu.
     Ama bu kadraj EKRAN KAYDI için kullanılıyor: ekranda duran her çizgi
     kaydın içine giriyor. Artık kutudan çıktığı gibi SADECE kadraj dışının
     karartması var — kayda giren tek şey bu ve zaten kadrajı anlatan,
     istenen görüntü. Kılavuzlar yalnız kurarken açılır ve "çizerken gizle"
     fabrika ayarıyla kalem kâğıda değdiği an kaybolur. */
  const DEF = {
    on: false, sunum: 'tiktok', w: 1080, h: 1920,
    karart: 55,            // çerçeve dışı karartma %
    cizgi: false,          // kadraj kenar çizgisi + köşe işaretleri
    ucteBir: false, merkez: false, guvenli: false, etiket: false,
    cizerkenGizle: true,   // kalem kâğıdayken bütün kılavuzlar kaybolur
    kilit: true,           // özel ölçüde oranı koru
  };

  let P = yukle();
  let kutu = null;         // {x,y,w,h} — ekran koordinatı
  let el = null;           // kök katman

  function yukle() {
    let o = {};
    try { o = JSON.parse(localStorage.getItem(KEY) || '{}') || {} } catch (_) { }
    const out = {};
    for (const k in DEF) out[k] = (o[k] === undefined ? DEF[k] : o[k]);
    return out;
  }
  function kaydet() { try { localStorage.setItem(KEY, JSON.stringify(P)) } catch (_) { } }
  const sunumBul = (id) => SUNUM.find(s => s.id === id) || SUNUM[0];

  /* Seçili hedef piksel ölçüsü ve güvenli alan payları */
  function hedef() {
    const s = sunumBul(P.sunum);
    if (P.sunum === 'ozel') return { w: Math.max(64, P.w | 0), h: Math.max(64, P.h | 0), safe: [0, 0, 0, 0], ad: 'Özel' };
    return { w: s.w, h: s.h, safe: s.safe, ad: s.ad };
  }
  const obeb = (a, b) => b ? obeb(b, a % b) : a;
  function oranYazi(w, h) {
    const g = obeb(w, h) || 1;
    let a = w / g, b = h / g;
    if (a > 40 || b > 40) { const k = (w / h); return (Math.round(k * 100) / 100) + ':1' }
    return a + ':' + b;
  }

  /* --------------------------------------------------------- KATMAN */
  function kok() {
    if (el && el.isConnected) return el;
    el = document.createElement('div');
    el.id = 'capWrap';
    el.innerHTML =
      '<div class="cap-dim"></div>' +
      '<div class="cap-frame">' +
        '<div class="cap-c tl"></div><div class="cap-c tr"></div>' +
        '<div class="cap-c bl"></div><div class="cap-c br"></div>' +
        '<div class="cap-thirds"></div><div class="cap-cross"></div><div class="cap-safe"></div>' +
      '</div>' +
      '<div class="cap-tag"></div>';
    document.body.appendChild(el);
    return el;
  }

  /* Çerçevenin ekrandaki yeri: çalışma alanına (panellerin arası) oturur. */
  function olc() {
    const h = hedef();
    let alan;
    try {
      const fr = fitRect(), r = stage.getBoundingClientRect();
      alan = { x: r.x + fr.left, y: r.y + fr.top, w: fr.width, h: fr.height };
    } catch (_) {
      alan = { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight };
    }
    const pay = Math.round(Math.min(alan.w, alan.h) * 0.045);
    const kw = Math.max(40, alan.w - pay * 2), kh = Math.max(40, alan.h - pay * 2);
    const k = Math.min(kw / h.w, kh / h.h);
    const w = Math.round(h.w * k), hh = Math.round(h.h * k);
    return { x: Math.round(alan.x + (alan.w - w) / 2), y: Math.round(alan.y + (alan.h - hh) / 2), w, h: hh, k };
  }

  function ciz() {
    const kapali = !P.on || (typeof presenting !== 'undefined' && presenting);
    if (kapali) { if (el) el.classList.remove('on'); return }
    const n = kok();
    kutu = olc();
    const h = hedef();
    n.classList.add('on');
    n.style.setProperty('--cap-dim', (P.karart / 100).toFixed(3));
    const f = n.querySelector('.cap-frame');
    f.style.left = kutu.x + 'px'; f.style.top = kutu.y + 'px';
    f.style.width = kutu.w + 'px'; f.style.height = kutu.h + 'px';
    const d = n.querySelector('.cap-dim');
    d.style.left = kutu.x + 'px'; d.style.top = kutu.y + 'px';
    d.style.width = kutu.w + 'px'; d.style.height = kutu.h + 'px';

    /* Kalem kâğıttayken bütün kılavuzlar kaybolur: kayda yalnız karartma girer. */
    const ciziyor = P.cizerkenGizle && belge().classList.contains('ciziliyor');
    n.classList.toggle('temiz', ciziyor);
    f.style.borderColor = (P.cizgi && !ciziyor) ? '' : 'transparent';
    f.style.boxShadow = (P.cizgi && !ciziyor) ? '' : 'none';
    f.querySelectorAll('.cap-c').forEach(x => { x.style.display = (P.cizgi && !ciziyor) ? '' : 'none' });
    f.querySelector('.cap-thirds').style.display = (P.ucteBir && !ciziyor) ? 'block' : 'none';
    f.querySelector('.cap-cross').style.display = (P.merkez && !ciziyor) ? 'block' : 'none';
    const sv = f.querySelector('.cap-safe');
    if (P.guvenli && !ciziyor && h.safe.some(v => v > 0)) {
      const k = kutu.w / h.w;
      sv.style.display = 'block';
      sv.style.top = Math.round(h.safe[0] * k) + 'px';
      sv.style.right = Math.round(h.safe[1] * k) + 'px';
      sv.style.bottom = Math.round(h.safe[2] * k) + 'px';
      sv.style.left = Math.round(h.safe[3] * k) + 'px';
    } else sv.style.display = 'none';

    const t = n.querySelector('.cap-tag');
    if (P.etiket && !ciziyor) {
      t.style.display = 'block';
      t.textContent = h.ad + ' · ' + h.w + '×' + h.h + ' · ' + oranYazi(h.w, h.h);
      t.style.left = kutu.x + 'px';
      t.style.top = Math.max(2, kutu.y - 26) + 'px';
    } else t.style.display = 'none';
  }

  /* Düzen değişimlerini izle (panel, pencere, arayüz ölçeği, sunum modu) */
  function izle() {
    if (izle.__on) return; izle.__on = true;
    /* Kalem kâğıda değdiğinde kılavuzları gizle, kaldırınca kısa bir
       gecikmeyle geri getir — kayıtta çizgi titremesi olmasın. */
    let geri = null;
    const bas = () => {
      if (!P.on || !P.cizerkenGizle) return;
      clearTimeout(geri); belge().classList.add('ciziliyor'); ciz();
    };
    const birak = () => {
      if (!P.on || !P.cizerkenGizle) return;
      clearTimeout(geri);
      geri = setTimeout(() => { belge().classList.remove('ciziliyor'); ciz() }, 900);
    };
    try {
      stage.addEventListener('pointerdown', bas, { passive: true });
      window.addEventListener('pointerup', birak, { passive: true });
      window.addEventListener('pointercancel', birak, { passive: true });
    } catch (_) { }
    const yenile = () => { try { ciz() } catch (_) { } };
    try { window.addEventListener('resize', yenile, { passive: true }) } catch (_) { }
    try {
      if (window.ResizeObserver) {
        const ro = new ResizeObserver(yenile);
        ['stage', 'topbar', 'side', 'rail'].forEach(id => { const e = $i(id); if (e) ro.observe(e) });
      }
    } catch (_) { }
    try { new MutationObserver(yenile).observe(document.body, { attributes: true, attributeFilter: ['class'] }) } catch (_) { }
  }

  /* ------------------------------------------- GÖRÜNÜMÜ ÇERÇEVEYE SIĞDIR */
  function sigdir() {
    if (!P.on) return;
    ciz();
    try {
      const p = page(); if (!p) return;
      const h = hedef(), r = stage.getBoundingClientRect();
      /* Sayfanın genişliği çerçeveye tam otursun; dikey kadrajda sayfa
         yüksekliği taşabilir — kullanıcı zaten o kadrajda yazacak. */
      const s = Math.max(.1, Math.min(8, kutu.w / p.w));
      view.s = s;
      view.x = (kutu.x - r.x) + (kutu.w - p.w * s) / 2;
      view.y = (kutu.y - r.y) + (kutu.h - p.h * s) / 2;
      if (typeof viewFitted !== 'undefined') viewFitted = false;
      const z = $i('zoomLbl'); if (z) z.textContent = Math.round(s * 100) + '%';
      redraw();
      ciz();
    } catch (_) { }
  }

  /* ------------------------------------ ÇERÇEVEYİ HEDEF ÇÖZÜNÜRLÜKTE ÇİZ
     Ekran görüntüsü DEĞİLDİR: belge, seçilen piksel ölçüsüne göre yeniden
     taranır (INK.q hedefe kurulur), yani 1080×1920 çıktıda çizgiler o
     çözünürlükte keskin olur. */
  function cerceveCanvas() {
    const h = hedef(), r = stage.getBoundingClientRect();
    /* ekran çerçevesi → doküman koordinatı */
    const dx = (kutu.x - r.x - view.x) / view.s;
    const dy = (kutu.y - r.y - view.y) / view.s;
    const dw = kutu.w / view.s, dh = kutu.h / view.s;
    const c = document.createElement('canvas');
    c.width = h.w; c.height = h.h;
    const g = c.getContext('2d');
    const k = h.w / dw;
    const eskiZ = INK.z, eskiQ = INK.q;
    INK.z = 1; INK.q = k;
    g.imageSmoothingQuality = 'high';
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = (typeof boardBg === 'function') ? boardBg() : '#FBF8F0';
    g.fillRect(0, 0, h.w, h.h);
    g.setTransform(k, 0, 0, k, -dx * k, -dy * k);
    const p = page();
    try {
      if (typeof boardMode === 'function' && boardMode()) {
        if (typeof drawBoardStyle === 'function') drawBoardStyle(g, dx, dy, dx + dw, dy + dh);
      } else {
        g.save(); g.beginPath(); g.rect(0, 0, p.w, p.h); g.clip();
        g.fillStyle = '#FBF8F0'; g.fillRect(0, 0, p.w, p.h);
        if (p.bgImg && p.bgImg.complete && typeof drawPageBg === 'function') drawPageBg(g, p, p.w, p.h);
        if (typeof paperPattern === 'function') paperPattern(g, p.paper, 0, 0, p.w, p.h);
        g.restore();
      }
      for (const l of p.layers) {
        if (!l.visible) continue;
        g.save(); g.globalAlpha = l.opacity;
        for (const o of l.objects) drawObj(g, o);
        g.restore();
      }
    } catch (_) { }
    INK.z = eskiZ; INK.q = eskiQ;
    return c;
  }

  async function indir() {
    if (!P.on) { try { toast('Önce bir çekim modu seç') } catch (_) { } return }
    ciz();
    try {
      const h = hedef();
      const c = cerceveCanvas();
      const url = c.toDataURL('image/png');
      const ad = 'notis-' + hedef().ad.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + h.w + 'x' + h.h + '.png';
      if (typeof dl === 'function') await dl(url, ad);
      else { const a = document.createElement('a'); a.href = url; a.download = ad; a.click() }
      try { toast('Kadraj indirildi — ' + h.w + '×' + h.h + ' 🎬') } catch (_) { }
    } catch (e) {
      try { toast.kritik ? toast.kritik('Kadraj dışa aktarılamadı: ' + (e && e.message || e))
                        : toast('Kadraj dışa aktarılamadı') } catch (_) { }
    }
  }

  /* ----------------------------------------------------------- AYARLAR */
  function E(h) { const d = document.createElement('div'); d.innerHTML = h; return d.firstElementChild }

  function kur() {
    const host = $i('sp-app');
    if (!host || $i('capGrid')) return;

    const sec = E('<div class="pkx-sec">Çekim Modları<span class="pkx-sub">kadrajı çizerken gör — tuvale çizilmez</span></div>');
    const aciklama = E('<div class="d" style="margin:0 0 10px">' +
      'Seçtiğin platformun gerçek en-boy oranında bir kadraj çerçevesi çizilir; dışı karartılır. ' +
      'Böylece dikey video için yazarken kenarların kırpılıp kırpılmayacağını çizim anında görürsün. ' +
      'Çerçeve yalnız kılavuzdur: tuvale çizilmez, kayda ve PDF/PNG dışa aktarmaya karışmaz, ' +
      'sunum moduna girince kendiliğinden gizlenir.</div>');

    const grid = E('<div class="cap-grid" id="capGrid"></div>');
    const kapaliKart = E('<button type="button" class="cap-card" data-id="">' +
      '<span class="cap-ic">🚫</span><span class="cap-n">Kapalı</span><span class="cap-s">kadraj yok</span></button>');
    grid.appendChild(kapaliKart);
    for (const s of SUNUM) {
      grid.appendChild(E('<button type="button" class="cap-card" data-id="' + s.id + '">' +
        '<span class="cap-ic">' + s.ic + '</span><span class="cap-n">' + s.ad + '</span>' +
        '<span class="cap-s">' + (s.id === 'ozel' ? 'kendi ölçün' : s.w + '×' + s.h + ' · ' + oranYazi(s.w, s.h)) + '</span></button>'));
    }

    const ozel = E('<div class="set-row" id="capOzel"><div><div class="t">📐 Özel Ölçü</div>' +
      '<div class="d">Hedef piksel ölçüsü. Oran kilidi açıkken bir kenarı değiştirince diğeri ' +
      'oranı koruyacak şekilde kendiliğinden güncellenir.</div></div>' +
      '<div style="display:flex;gap:8px;align-items:center;flex:0 0 auto">' +
      '<input type="number" id="capW" min="64" max="8192" step="1" style="width:84px">' +
      '<span style="opacity:.6">×</span>' +
      '<input type="number" id="capH" min="64" max="8192" step="1" style="width:84px">' +
      '<label class="sw-toggle" title="Oranı kilitle"><input type="checkbox" id="capKilit"><i></i></label>' +
      '</div></div>');

    const karart = E('<div class="set-row"><div><div class="t">🌓 Çerçeve Dışını Karart</div>' +
      '<div class="d" id="capKarartOut"></div></div>' +
      '<input type="range" id="capKarart" min="0" max="90" step="5"></div>');

    const temiz = E('<div class="set-row"><div><div class="t">🎥 Çizerken Kılavuzları Gizle</div>' +
      '<div class="d">Bu kadraj ekran kaydı için kullanılır ve ekranda duran her çizgi kaydın ' +
      'içine girer. Bu yüzden kalem kâğıda değdiği an bütün kılavuzlar kaybolur; geriye yalnız ' +
      'kadraj dışının karartması kalır — kayda giren tek şey odur ve zaten kadrajı anlatan, ' +
      'istenen görüntüdür. Kalemi kaldırınca kılavuzlar geri gelir.</div></div>' +
      '<label class="sw-toggle"><input type="checkbox" id="capTemiz"><i></i></label></div>');

    const kil = E('<div class="set-row"><div><div class="t">📏 Kılavuzlar</div>' +
      '<div class="d">Üçte bir kuralı kompozisyonu dengeler. Güvenli alan, platformun kendi ' +
      'arayüzünün (beğeni, açıklama, paylaş) üstüne geleceği bölgeyi gösterir — ölçülmüş ' +
      'yaklaşık değerlerdir, platformlar arayüzünü değiştirebilir. Hepsi fabrika ayarında ' +
      'KAPALIDIR: kadraj kutudan çıktığı gibi kayıt için temizdir.</div></div>' +
      '<div style="display:flex;gap:10px;align-items:center;flex:0 0 auto">' +
      '<label class="cap-chk"><input type="checkbox" id="capCizgi"><span>Kenar çizgisi</span></label>' +
      '<label class="cap-chk"><input type="checkbox" id="capThirds"><span>Üçte bir</span></label>' +
      '<label class="cap-chk"><input type="checkbox" id="capCross"><span>Merkez</span></label>' +
      '<label class="cap-chk"><input type="checkbox" id="capSafe"><span>Güvenli alan</span></label>' +
      '<label class="cap-chk"><input type="checkbox" id="capTag"><span>Etiket</span></label>' +
      '</div></div>');

    const eylem = E('<div class="set-row"><div><div class="t">🎯 Kadraj Eylemleri</div>' +
      '<div class="d">“Sığdır” tuvali tam kadraja oturtur. “PNG indir” kadrajı HEDEF ' +
      'çözünürlükte dışa aktarır — ekran görüntüsü değildir, belge o piksel ölçüsüne göre ' +
      'yeniden taranır, yani çizgiler 1080×1920’de de keskin kalır.</div></div>' +
      '<div style="display:flex;gap:8px;flex:0 0 auto">' +
      '<button type="button" class="ghost" id="capFit">Sığdır</button>' +
      '<button type="button" class="cta" id="capPng">PNG indir</button></div></div>');

    const capa = $i('appTail');
    const koy = (x) => { if (capa && capa.parentNode) capa.parentNode.insertBefore(x, capa); else host.appendChild(x) };
    [sec, aciklama, grid, ozel, karart, temiz, kil, eylem].forEach(koy);

    /* --- bağlama --- */
    grid.addEventListener('click', e => {
      const b = e.target.closest('.cap-card'); if (!b) return;
      const id = b.dataset.id;
      if (!id) { P.on = false } else { P.on = true; P.sunum = id; const s = sunumBul(id); if (id !== 'ozel') { P.w = s.w; P.h = s.h } }
      kaydet(); senk(); ciz();
      try { toast(P.on ? (hedef().ad + ' kadrajı açık 🎬') : 'Çekim modu kapalı') } catch (_) { }
    });
    const nw = $i('capW'), nh = $i('capH'), nk = $i('capKilit');
    const ozelOran = () => (P.w || 1) / (P.h || 1);
    nw.addEventListener('input', () => {
      const o = ozelOran(); P.w = Math.max(64, +nw.value || 64);
      if (nk.checked) { P.h = Math.max(64, Math.round(P.w / o)); nh.value = P.h }
      P.sunum = 'ozel'; P.on = true; kaydet(); senk(); ciz();
    });
    nh.addEventListener('input', () => {
      const o = ozelOran(); P.h = Math.max(64, +nh.value || 64);
      if (nk.checked) { P.w = Math.max(64, Math.round(P.h * o)); nw.value = P.w }
      P.sunum = 'ozel'; P.on = true; kaydet(); senk(); ciz();
    });
    nk.addEventListener('change', () => { P.kilit = nk.checked; kaydet() });
    $i('capKarart').addEventListener('input', e => { P.karart = +e.target.value; kaydet(); senk(); ciz() });
    for (const [id, k] of [['capCizgi', 'cizgi'], ['capThirds', 'ucteBir'], ['capCross', 'merkez'],
                           ['capSafe', 'guvenli'], ['capTag', 'etiket'], ['capTemiz', 'cizerkenGizle']])
      $i(id).addEventListener('change', e => { P[k] = e.target.checked; kaydet(); ciz() });
    $i('capFit').addEventListener('click', sigdir);
    $i('capPng').addEventListener('click', indir);
    senk();
  }

  function senk() {
    const g = $i('capGrid'); if (!g) return;
    g.querySelectorAll('.cap-card').forEach(b =>
      b.classList.toggle('on', P.on ? b.dataset.id === P.sunum : b.dataset.id === ''));
    const oz = $i('capOzel'); if (oz) oz.style.display = (P.on && P.sunum === 'ozel') ? '' : 'none';
    const nw = $i('capW'), nh = $i('capH'), nk = $i('capKilit');
    if (nw) nw.value = P.w; if (nh) nh.value = P.h; if (nk) nk.checked = !!P.kilit;
    const kr = $i('capKarart'); if (kr) kr.value = P.karart;
    const ko = $i('capKarartOut');
    if (ko) ko.textContent = P.karart === 0
      ? 'Kapalı — çerçeve dışı karartılmaz'
      : '%' + P.karart + ' — kadraj dışı bu oranda koyulaşır';
    for (const [id, k] of [['capCizgi', 'cizgi'], ['capThirds', 'ucteBir'], ['capCross', 'merkez'],
                           ['capSafe', 'guvenli'], ['capTag', 'etiket'], ['capTemiz', 'cizerkenGizle']]) {
      const n = $i(id); if (n) n.checked = !!P[k];
    }
  }

  function boot() { kur(); izle(); ciz(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 840));
  else setTimeout(boot, 840);

  window.proCapture = {
    opts: () => P, presets: SUNUM, target: hedef, rect: () => kutu,
    set: (id) => { if (!id) P.on = false; else { P.on = true; P.sunum = id; const s = sunumBul(id); if (id !== 'ozel') { P.w = s.w; P.h = s.h } } kaydet(); senk(); ciz() },
    fit: sigdir, canvas: cerceveCanvas, download: indir, refresh: ciz,
    /* Tek bir seçeneği dışarıdan değiştirmek için (testler ve kısayollar) */
    set2: (k, v) => { if (!(k in DEF)) return false; P[k] = v; kaydet(); senk(); ciz(); return true },
  };
})();
