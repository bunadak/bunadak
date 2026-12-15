/* ============================================================================
   PDF — İSTEK ÜZERİNE ORİJİNAL KALİTE
   ----------------------------------------------------------------------------
   SORUN (ölçüldü, v4.9.2): içe aktarma bütün sayfaları ÖNDEN tarayıp bitmap
   olarak saklıyor. Bellek sınırlı olduğundan çözünürlük kısılmak zorunda:
   A4 sayfa 1600 px = 193 DPI; 60+ sayfada 2000 px, 120+ sayfada 1600 px,
   250+ sayfada 1400 px = 169 DPI. Üstüne webp (kayıplı, q .86-.93).
   Kullanıcı yakınlaştırınca bu bitmap BÜYÜTÜLÜYOR, metin bulanıklaşıyor —
   "orijinal kalitesinde yüklenmiyor" şikâyetinin kaynağı buydu.
   Çözünürlüğü topluca yükseltmek işe yaramaz: 300 sayfalık bir kitapta bellek
   ve süre katlanır, bu sefer "çok yavaş" olur. İki şikâyet birbirini yiyordu.

   ÇÖZÜM: vektör kaynağını yanımızda tutuyoruz. Önden tarama olduğu gibi kalır
   (hızlı açılış, küçük bellek), ama GÖRÜNEN sayfa, ekranda kapladığı piksel
   sayısında, PDF'in kendisinden ve KAYIPSIZ olarak yeniden taranır. Yüksek
   çözünürlüklü kopya yalnız bellekte durur — kayda girmez, kayıt boyutu
   değişmez — ve üç sayfalık bir önbellekte tutulur, yani maliyet sabittir.

   Belge kütüphaneden yeniden açıldığında PDF de geri yüklenir. PDF yoksa
   (eski kayıtlar) hiçbir şey bozulmaz: eldeki bitmap kullanılmaya devam eder.
   ========================================================================= */
(function () {
  'use strict';

  var ANAH = '::__pdf';     // LIB blob anahtarı eki (delPageBgs kaydı silerken bunu da siler)
  var ONBELLEK_N = 3;       // bellekte tutulacak yüksek çözünürlüklü sayfa sayısı
  var TAVAN = 6000;         // tek kenar üst sınırı (px)
  var ESIK = 1.25;          // eldeki pikselin bu katından fazlası isteniyorsa yeniden tara
  var BEKLE = 220;          // yakınlaştırma dururken beklenecek süre (ms)

  var buf = null;                       // açık belgenin PDF baytları
  var worker = null, hazir = false, aciliyor = false;
  var sirada = null, calisiyor = false; // kuyrukta en fazla TEK iş durur
  var onbellek = [];                    // [{pid, w, img, url}]
  var istekSeq = 0, istekler = {};      // istek kimliği → sayfa kimliği

  function log() { try { console.info.apply(console, ['[pdfhd]'].concat([].slice.call(arguments))) } catch (_) { } }
  function sayfaBul(pid) {
    try { for (var i = 0; i < doc.pages.length; i++) if (doc.pages[i].id === pid) return doc.pages[i] } catch (_) { }
    return null;
  }

  /* ------------------------------------------------------------- önbellek */
  function onbellekBul(pid, w) {
    for (var i = 0; i < onbellek.length; i++)
      if (onbellek[i].pid === pid && onbellek[i].w >= w) return onbellek[i];
    return null;
  }
  function birak(o) { try { URL.revokeObjectURL(o.url) } catch (_) { } }
  function dusur(o) {
    /* Önbellekten düşen sayfa, kayda giren DÜŞÜK çözünürlüklü görseline geri
       döner: bellek sınırlı kalır ama sayfa asla boş görünmez. */
    var p = sayfaBul(o.pid);
    if (p && p._hdW) { p._hdW = 0; if (p._bgDus) p.bgImg = p._bgDus; }
    birak(o);
  }
  function onbellekKoy(pid, w, img, url) {
    for (var i = onbellek.length - 1; i >= 0; i--)
      if (onbellek[i].pid === pid) { birak(onbellek[i]); onbellek.splice(i, 1) }
    onbellek.push({ pid: pid, w: w, img: img, url: url });
    while (onbellek.length > ONBELLEK_N) dusur(onbellek.shift());
  }
  function onbellegiBosalt() { onbellek.forEach(dusur); onbellek = [] }

  /* --------------------------------------------------------- worker kurulum */
  function workerKur() {
    if (worker || aciliyor || !buf) return;
    aciliyor = true;
    try { worker = new Worker('libs/notis/pdf-page-worker.js') }
    catch (e) { aciliyor = false; log('worker kurulamadı', e); return }

    worker.onmessage = function (e) {
      var m = e.data || {};
      if (m.t === 'ready') { hazir = true; aciliyor = false; log('hazır —', m.N, 'sayfa'); pompala(); return }
      if (m.t === 'err') { log('tarama hatası', m.i, m.m); delete istekler[m.id]; calisiyor = false; pompala(); return }
      if (m.t === 'img') {
        var pid = istekler[m.id]; delete istekler[m.id];
        calisiyor = false;
        var p = pid && sayfaBul(pid);
        if (!p) { pompala(); return }
        var url = URL.createObjectURL(m.blob);
        var im = new Image(); im.decoding = 'async';
        im.onload = function () {
          /* Sayfa bu arada değiştiyse (kullanıcı uzaklaştı) yine de önbelleğe
             koyuyoruz: geri dönünce anında hazır olur. */
          if (!p._bgDus) p._bgDus = p.bgImg;
          p.bgImg = im; p._hdW = m.w;
          onbellekKoy(p.id, m.w, im, url);
          try { redraw() } catch (_) { }
          pompala();
        };
        im.onerror = function () { try { URL.revokeObjectURL(url) } catch (_) { } pompala() };
        im.src = url;
        return;
      }
    };
    worker.onerror = function (er) { log('worker hatası', er && er.message); kapat() };
    /* Baytların KOPYASI gönderilir: aslı bizde kalmalı, worker çökerse ya da
       belge yeniden açılırsa tekrar kurabilmek için. */
    try { worker.postMessage({ t: 'open', buf: buf.slice(0), base: location.origin }) }
    catch (e) { aciliyor = false; log('open gönderilemedi', e) }
  }

  function kapat() {
    try { worker && worker.postMessage({ t: 'close' }) } catch (_) { }
    try { worker && worker.terminate() } catch (_) { }
    worker = null; hazir = false; aciliyor = false; calisiyor = false;
    sirada = null; istekler = {};
    onbellegiBosalt();
  }

  /* ------------------------------------------------------------------ kuyruk */
  function pompala() {
    if (!hazir || calisiyor || !sirada) return;
    var is = sirada; sirada = null; calisiyor = true;
    var id = ++istekSeq; istekler[id] = is.pid;
    try { worker.postMessage({ t: 'page', i: is.pdfI, w: is.w, id: id }) }
    catch (e) { calisiyor = false; delete istekler[id]; log('istek gönderilemedi', e) }
  }

  /* ------------------------------------------------- gereken piksel genişliği */
  function gereken(p) {
    try {
      var dpr = window.DPR || window.devicePixelRatio || 1;
      return Math.min(TAVAN, Math.round(p.w * view.s * dpr));
    } catch (_) { return 0 }
  }

  function kontrol() {
    if (!buf) return;
    var p; try { p = doc.pages[cur] } catch (_) { return }
    if (!p || !p.pdfI) return;

    var ister = gereken(p);
    var elde = p._hdW || p.bgW || 0;
    if (!ister || ister <= elde * ESIK) return;     // eldeki piksel yetiyor

    var vr = onbellekBul(p.id, ister);
    if (vr) {
      if (p.bgImg !== vr.img) {
        if (!p._bgDus) p._bgDus = p.bgImg;
        p.bgImg = vr.img; p._hdW = vr.w;
        try { redraw() } catch (_) { }
      }
      return;
    }
    workerKur();
    /* Kuyrukta tek iş tutulur: yakınlaştırma sırasında arka arkaya gelen
       istekler birikmemeli, yalnız EN SON istenen çözünürlük anlamlıdır. */
    sirada = { pid: p.id, pdfI: p.pdfI, w: ister };
    pompala();
  }

  var zmn = null;
  function tetikle() {
    if (zmn) clearTimeout(zmn);
    zmn = setTimeout(function () { zmn = null; try { kontrol() } catch (e) { log(e) } }, BEKLE);
  }

  /* ---------------------------------------------------------- PDF kaynağı */
  function kaynakKur(ab, kayitId) {
    kapat();
    buf = ab || null; sonKaynakId = buf ? (kayitId || null) : null;
    if (!buf) return;
    workerKur(); tetikle();
    if (kayitId && window.LIB && LIB.putBlob) {
      try { LIB.putBlob(kayitId + ANAH, buf.slice(0)) } catch (_) { }
    }
  }
  var sonKaynakId = null;
  function kayittanYukle(id) {
    /* İçe aktarmanın hemen ardından belge kütüphaneden açılıyor; kaynak zaten
       elimizdeyse worker'ı boşuna yeniden kurmayalım. */
    if (id && id === sonKaynakId && buf) { tetikle(); return Promise.resolve(true) }
    if (!id || !window.LIB || !LIB.getBlob) { kapat(); buf = null; sonKaynakId = null; return Promise.resolve(false) }
    return Promise.resolve(LIB.getBlob(id + ANAH)).then(function (d) {
      kapat();
      buf = d || null; sonKaynakId = buf ? id : null;
      if (buf) { workerKur(); tetikle(); log('PDF kayıttan geri yüklendi') }
      return !!buf;
    }).catch(function () { kapat(); buf = null; sonKaynakId = null; return false });
  }

  /* DIŞA AKTARMA İÇİN HAZIRLA — belirli bir sayfayı istenen piksel
     genişliğinde, VEKTÖR kaynağından tarayıp bgImg'e yerleştirir ve bitince
     döner. PDF'e aktarırken kullanılır: aksi hâlde dışa aktarma, elindeki
     küçük bitmap'i büyütmek zorunda kalıyordu (ölçüldü: 1600 px kaynaktan
     1500 px / 181 DPI çıktı). Kaynak yoksa false döner, çağıran eldekiyle
     devam eder. */
  function hazirla(pid, px) {
    return new Promise(function (coz) {
      if (!buf) return coz(false);
      var p = sayfaBul(pid);
      if (!p || !p.pdfI) return coz(false);
      px = Math.min(TAVAN, Math.max(1, Math.round(px)));
      if ((p._hdW || 0) >= px) return coz(true);          // elde zaten yeterli
      var vr = onbellekBul(p.id, px);
      if (vr) { if (!p._bgDus) p._bgDus = p.bgImg; p.bgImg = vr.img; p._hdW = vr.w; return coz(true) }
      workerKur();
      var bitti = false;
      var zamanAsimi = setTimeout(function () { if (!bitti) { bitti = true; coz(false) } }, 45000);
      var sayac = 0;
      (function bekle() {
        if (bitti) return;
        if ((p._hdW || 0) >= px) { bitti = true; clearTimeout(zamanAsimi); return coz(true) }
        if (!calisiyor && !sirada) {
          if (sayac++ > 2) { bitti = true; clearTimeout(zamanAsimi); return coz(false) }
          sirada = { pid: p.id, pdfI: p.pdfI, w: px }; pompala();
        }
        setTimeout(bekle, 120);
      })();
    });
  }

  window.proPdfHD = {
    kaynakKur: kaynakKur, kayittanYukle: kayittanYukle, tetikle: tetikle,
    hazirla: hazirla, kapat: kapat,
    durum: function () {
      var p = null; try { p = doc.pages[cur] } catch (_) { }
      return {
        pdfVar: !!buf, hazir: hazir, calisiyor: calisiyor, onbellek: onbellek.length,
        sayfaPdfI: p && p.pdfI || null, bgW: p && p.bgW || null, hdW: p && p._hdW || 0,
        gereken: p ? gereken(p) : 0
      };
    }
  };

  /* --------------------------------------------------------------- kancalar */
  function kancala() {
    ['setZoom', 'gotoPage', 'fit', 'ortalaYatay'].forEach(function (ad) {
      var f = window[ad];
      if (typeof f !== 'function' || f.__pdfhd) return;
      var w = function () { var r = f.apply(this, arguments); tetikle(); return r };
      w.__pdfhd = 1; w.__orig = f; window[ad] = w;
    });
  }
  /* Tekerlek ve dokunmatik yakınlaştırma bu işlevlerden geçmeyebilir; ölçeği
     doğrudan izleyen hafif bir nöbetçi her iki yolu da yakalar. */
  var sonOlcek = 0, sonSayfa = -1;
  setInterval(function () {
    try {
      if (!buf) return;
      if (view.s !== sonOlcek || cur !== sonSayfa) { sonOlcek = view.s; sonSayfa = cur; tetikle() }
    } catch (_) { }
  }, 400);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kancala);
  else kancala();
  setTimeout(kancala, 1500);
})();
