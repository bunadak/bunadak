/* ============================================================================
   RGB IŞIKLANDIRMA — çalışma alanının çevresinde ambiyans ışığı
   ----------------------------------------------------------------------------
   Oyuncu klavyelerindeki ve stüdyo arkası aydınlatmalardaki fikir: ekranın
   kenarlarından içeri doğru yumuşak bir renk taşması. Video çekiminde ve
   gece çalışmasında tahtayı bir stüdyo gibi gösterir.

   Altı kip:
     · Sabit        — tek renk, sakin bir çerçeve ışığı
     · Nefes        — renk yavaşça parlayıp söner
     · Dalga        — iki renk arasında yatay süpürme
     · Gökkuşağı    — tam renk çemberinde sürekli dönüş
     · Kalemi izle  — ışık o an seçili kalem rengini alır
     · Tepkili      — çizdiğin an ışık canlanır, kalemi kaldırınca yatışır

   Mühendislik notu: ışık tamamen CSS ile çizilir ve animasyonlar GPU'da
   döner; çizim döngüsüne, tuvale ya da yeniden çizime HİÇ dokunmaz. Katman
   gövdeye bağlıdır, pointer-events almaz ve panellerin ALTINDA durur.
   "Tepkili" kipi yalnız çizgi başlayıp bitince bir CSS değişkeni yazar —
   kare başına iş yapmaz. Fabrika ayarı kapalıdır; kapalıyken katman DOM'dan
   tamamen kaldırılır, yani sıfır maliyet.
   ========================================================================= */
(function () {
  'use strict';
  const KEY = 'notis_rgb1';
  const $i = (x) => document.getElementById(x);

  const KIPLER = [
    ['kapali', 'Kapalı', 'ışık yok'],
    ['sabit', 'Sabit', 'tek renk, sakin'],
    ['nefes', 'Nefes', 'parlayıp söner'],
    ['dalga', 'Dalga', 'iki renk süpürme'],
    ['gokkusagi', 'Gökkuşağı', 'renk çemberi'],
    ['kalem', 'Kalemi İzle', 'seçili kalem rengi'],
    ['tepkili', 'Tepkili', 'çizerken canlanır'],
  ];

  const DEF = {
    kip: 'kapali', renk: '#FFB454', renk2: '#4ADE80',
    yogunluk: 55,     // %
    kalinlik: 90,     // px — ışığın içeri taşma mesafesi
    hiz: 50,          // %  → süre
    kapsam: 'cerceve',// cerceve · paneller · ikisi
  };

  let P = yukle(), el = null, sonKalem = '';

  function yukle() {
    let o = {}; try { o = JSON.parse(localStorage.getItem(KEY) || '{}') || {} } catch (_) { }
    const out = {}; for (const k in DEF) out[k] = (o[k] === undefined ? DEF[k] : o[k]);
    return out;
  }
  function kaydet() { try { localStorage.setItem(KEY, JSON.stringify(P)) } catch (_) { } }

  function kok() {
    if (el && el.isConnected) return el;
    el = document.createElement('div');
    el.id = 'rgbWrap';
    el.innerHTML = '<div class="rgb-glow"></div>';
    document.body.appendChild(el);
    return el;
  }
  function sil() { if (el && el.isConnected) el.remove(); el = null; document.body.classList.remove('rgb-on') }

  /* Hız yüzdesini süreye çevirir: %0 çok yavaş (18 sn), %100 hızlı (1.6 sn) */
  const sure = () => (18 - (Math.max(0, Math.min(100, P.hiz)) / 100) * 16.4).toFixed(2) + 's';

  function uygula() {
    if (P.kip === 'kapali') { sil(); return }
    const n = kok();
    const r = (P.kip === 'kalem' && sonKalem) ? sonKalem : P.renk;
    n.style.setProperty('--rgb-1', r);
    n.style.setProperty('--rgb-2', P.kip === 'dalga' ? P.renk2 : r);
    n.style.setProperty('--rgb-a', (P.yogunluk / 100).toFixed(3));
    n.style.setProperty('--rgb-w', Math.max(10, P.kalinlik | 0) + 'px');
    n.style.setProperty('--rgb-t', sure());
    n.className = 'kip-' + P.kip + ' kapsam-' + P.kapsam;
    document.body.classList.add('rgb-on');
    document.body.classList.toggle('rgb-paneller', P.kapsam !== 'cerceve');
  }

  /* --- Kalemi izle: renk değişince ışık da değişsin --- */
  function kalemIzle() {
    if (kalemIzle.__on) return; kalemIzle.__on = true;
    setInterval(() => {
      if (P.kip !== 'kalem') return;
      let c = '';
      try { c = String(typeof penColor !== 'undefined' ? penColor : '') } catch (_) { }
      if (c && c !== sonKalem) { sonKalem = c; uygula() }
    }, 400);
  }

  /* --- Tepkili: yalnız çizgi başında ve sonunda bir sınıf değişir --- */
  function tepkiBagla() {
    if (tepkiBagla.__on) return; tepkiBagla.__on = true;
    const ac = () => { if (P.kip === 'tepkili' && el) el.classList.add('vur') };
    const kapa = () => { if (el) el.classList.remove('vur') };
    try {
      stage.addEventListener('pointerdown', ac, { passive: true });
      window.addEventListener('pointerup', kapa, { passive: true });
      window.addEventListener('pointercancel', kapa, { passive: true });
    } catch (_) { }
  }

  /* ----------------------------------------------------------- AYARLAR */
  function E(h) { const d = document.createElement('div'); d.innerHTML = h; return d.firstElementChild }

  function kur() {
    const host = $i('sp-app'); if (!host || $i('rgbGrid')) return;

    /* Bu bölüm ÇEVRE ışığıdır: ekranın kenarını boyar, çizgiye dokunmaz.
       Çizginin kendisinin ışıması ayrı bir şeydir ve Kalem Ayarları ›
       Işıklı Mürekkep bölümündedir. İkisi karıştırılmasın diye başlık
       açıkça "çevre" der ve diğerine yol gösterir. */
    const sec = E('<div class="pkx-sec">Çevre Işığı (RGB)<span class="pkx-sub">ekranın kenarında ambiyans — çizgiye dokunmaz</span></div>');
    const ack = E('<div class="d" style="margin:0 0 10px">' +
      'Ekranın kenarlarından içeri doğru yumuşak bir renk taşması. Gece çalışmasında ve video ' +
      'çekiminde tahtayı stüdyo gibi gösterir. Tamamen görsel bir katmandır: tuvale çizilmez, ' +
      'dışa aktarmaya karışmaz ve animasyonlar ekran kartında döndüğü için çizim hızına ' +
      'dokunmaz. Kapalıyken katman tamamen kaldırılır — sıfır maliyet.</div>');
    /* Yönlendirme ayrı bir paragraf: içinde vurgu etiketi YOK. Sebebi teknik —
       metin düğümü sözlüğü bir paragrafı tek parça olarak eşler, araya giren
       her <b> ve <br> onu parçalara böler ve çeviri tutmaz. */
    const yon = E('<div class="d" style="margin:0 0 10px">' +
      'Çizgilerin kendisi ışısın istiyorsan aradığın yer burası değil: Kalem Ayarları › ' +
      'Işıklı Mürekkep. Oradaki efektler mürekkebe işler ve PNG/PDF çıktılarına da ' +
      'yansır; bu bölüm yalnız ekran kenarını boyar.</div>');

    const grid = E('<div class="cap-grid" id="rgbGrid"></div>');
    for (const [id, ad, alt] of KIPLER)
      grid.appendChild(E('<button type="button" class="cap-card" data-k="' + id + '">' +
        '<span class="cap-n">' + ad + '</span><span class="cap-s">' + alt + '</span></button>'));

    const renk = E('<div class="set-row" id="rgbRenkRow"><div><div class="t">🎨 Işık Rengi</div>' +
      '<div class="d">Dalga kipinde iki renk arasında süpürme yapılır; diğer kiplerde yalnız ' +
      'birincisi kullanılır. “Kalemi İzle” kipinde renk seçili kalemden gelir.</div></div>' +
      '<div style="display:flex;gap:8px;flex:0 0 auto">' +
      '<input type="color" id="rgbRenk" style="width:44px;height:30px;border:none;background:none;cursor:pointer">' +
      '<input type="color" id="rgbRenk2" style="width:44px;height:30px;border:none;background:none;cursor:pointer">' +
      '</div></div>');

    const yog = E('<div class="set-row"><div><div class="t">💡 Yoğunluk</div>' +
      '<div class="d" id="rgbYogOut"></div></div>' +
      '<input type="range" id="rgbYog" min="5" max="100" step="5"></div>');
    const kal = E('<div class="set-row"><div><div class="t">📐 Yayılma</div>' +
      '<div class="d" id="rgbKalOut"></div></div>' +
      '<input type="range" id="rgbKal" min="20" max="260" step="10"></div>');
    const hiz = E('<div class="set-row" id="rgbHizRow"><div><div class="t">⏱️ Hız</div>' +
      '<div class="d" id="rgbHizOut"></div></div>' +
      '<input type="range" id="rgbHiz" min="0" max="100" step="5"></div>');
    const kap = E('<div class="set-row"><div><div class="t">🗺️ Kapsam</div>' +
      '<div class="d">Yalnız çalışma alanının çevresi mi, yoksa üst panel ve araç rayının ' +
      'kenarları da mı ışısın.</div></div>' +
      '<div class="pk-seg" id="rgbKapsam" style="flex:0 0 auto">' +
      '<button type="button" data-v="cerceve">Çerçeve</button>' +
      '<button type="button" data-v="paneller">Paneller</button>' +
      '<button type="button" data-v="ikisi">İkisi</button></div></div>');

    const capa = $i('appTail');
    const koy = (x) => { if (capa && capa.parentNode) capa.parentNode.insertBefore(x, capa); else host.appendChild(x) };
    [sec, ack, yon, grid, renk, yog, kal, hiz, kap].forEach(koy);

    grid.addEventListener('click', e => {
      const b = e.target.closest('.cap-card'); if (!b) return;
      P.kip = b.dataset.k; kaydet(); senk(); uygula();
      try { toast(P.kip === 'kapali' ? 'RGB ışıklandırma kapalı' : 'RGB ışıklandırma: ' + (KIPLER.find(k => k[0] === P.kip) || [])[1]) } catch (_) { }
    });
    $i('rgbRenk').addEventListener('input', e => { P.renk = e.target.value; kaydet(); uygula() });
    $i('rgbRenk2').addEventListener('input', e => { P.renk2 = e.target.value; kaydet(); uygula() });
    $i('rgbYog').addEventListener('input', e => { P.yogunluk = +e.target.value; kaydet(); senk(); uygula() });
    $i('rgbKal').addEventListener('input', e => { P.kalinlik = +e.target.value; kaydet(); senk(); uygula() });
    $i('rgbHiz').addEventListener('input', e => { P.hiz = +e.target.value; kaydet(); senk(); uygula() });
    $i('rgbKapsam').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      P.kapsam = b.dataset.v; kaydet(); senk(); uygula();
    });
    senk();
  }

  function senk() {
    const g = $i('rgbGrid'); if (!g) return;
    g.querySelectorAll('.cap-card').forEach(b => b.classList.toggle('on', b.dataset.k === P.kip));
    const kapali = P.kip === 'kapali';
    for (const id of ['rgbRenkRow', 'rgbHizRow']) { const n = $i(id); if (n) n.style.display = kapali ? 'none' : '' }
    const r1 = $i('rgbRenk'); if (r1) r1.value = P.renk;
    const r2 = $i('rgbRenk2'); if (r2) { r2.value = P.renk2; r2.style.display = (P.kip === 'dalga') ? '' : 'none' }
    const hr = $i('rgbHizRow'); if (hr) hr.style.display = ['nefes', 'dalga', 'gokkusagi'].includes(P.kip) ? '' : 'none';
    const y = $i('rgbYog'); if (y) y.value = P.yogunluk;
    const k = $i('rgbKal'); if (k) k.value = P.kalinlik;
    const h = $i('rgbHiz'); if (h) h.value = P.hiz;
    const yo = $i('rgbYogOut'); if (yo) yo.textContent = '%' + P.yogunluk + ' — ışığın parlaklığı';
    const ko = $i('rgbKalOut'); if (ko) ko.textContent = P.kalinlik + ' px — kenardan içeri taşma mesafesi';
    const ho = $i('rgbHizOut'); if (ho) ho.textContent = 'tam tur ' + sure().replace('s', ' sn');
    $i('rgbKapsam') && $i('rgbKapsam').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === P.kapsam));
    for (const n of [$i('rgbYog'), $i('rgbKal')]) if (n) n.closest('.set-row').style.display = kapali ? 'none' : '';
    const kp = $i('rgbKapsam'); if (kp) kp.closest('.set-row').style.display = kapali ? 'none' : '';
  }

  function boot() { kur(); uygula(); kalemIzle(); tepkiBagla() }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 860));
  else setTimeout(boot, 860);

  window.proRgb = { opts: () => P, modes: KIPLER, apply: uygula,
    set: (k) => { P.kip = k; kaydet(); senk(); uygula() } };
})();
