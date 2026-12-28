/* ============================================================================
   PDF SAYFA SERVİSİ — anında açılış, her ölçekte vektör keskinliği
   ----------------------------------------------------------------------------
   Eskiden bir PDF açılırken bütün sayfalar ÖNDEN taranıp JPEG'e çevriliyor ve
   kütüphaneye yazılıyordu. 60 sayfada saniyeler, 300 sayfada dakikalar; üstüne
   saklanan bitmap yakınlaştırınca bulanıklaşıyordu. Hız ve kalite aynı yerden
   çıktığı için biri düzelince öbürü bozuluyordu.

   Şimdi PDF'in KENDİSİ saklanıyor. Sayfanın "arka planı" yalnız bir işaret
   ('pdf:12') ve gerçek görüntü, sayfa GÖRÜNDÜĞÜNDE, ekrandaki piksel sayısında
   taranıyor:
     · görünen boş sayfa   → hemen, ekran çözünürlüğünde
     · görüntü durunca     → tuvalin tam çözünürlüğünde (2 kat örnekleme)
     · derin yakınlaştırma → yalnız görünen dilim, sınırsız keskinlikte
     · komşu sayfalar      → boş zamanda önden
   Bellek bir bütçeyle sınırlı; bütçe aşılınca en eski, görünmeyen sayfa düşer.
   Eski kayıtlar (saklı JPEG'li) aynen çalışır; PDF'i yanındaysa keskinleşir.
   ========================================================================= */
(function () {
  'use strict';
  var ANAH = '::__pdf', BUTCE = 420e6, TAVAN_W = 4400, ALAN = 34e6;
  var kaynak = null, kaynakId = null, sifre = '';
  var isci = [], seq = 0, bekleyen = {};
  var canli = [];                         // {p, bm, w, t, b}
  var durdu = 0, zmn = 0, acikSoz = null, acRj = null, nobet = 0, metinler = {};

  function log() { try { console.info.apply(console, ['[pdf]'].concat([].slice.call(arguments))) } catch (_) { } }
  function sanal(p) { return !!(p && typeof p.bg === 'string' && p.bg.slice(0, 4) === 'pdf:') }
  function no(p) { return p ? (sanal(p) ? +p.bg.slice(4) : (p.pdfI | 0)) : 0 }

  /* ---------------------------------------------------------------- işçiler */
  function isciKur(opts) {
    var w = new Worker('libs/notis/pdf-page-worker.js'), k = { w: w, hazir: false, is: null };
    w.onmessage = function (e) {
      var m = e.data || {};
      if (m.t === 'ready') { k.hazir = true; if (opts && opts.hazir) opts.hazir(m); pompala(); return }
      if (m.t === 'olcu') { if (opts && opts.olcu) opts.olcu(m); return }
      if (m.t === 'sifre') { if (opts && opts.sifre) opts.sifre(m, k); return }
      if (m.t === 'err' && m.acilis) { if (opts && opts.hata) opts.hata(new Error(m.m)); return }
      var b = bekleyen[m.id]; delete bekleyen[m.id]; k.is = null;
      if (b) { if (m.t === 'err') { log('tarama', m.m); b.rj(new Error(m.m)) } else b.rs(m) }
      else if (m.bm) m.bm.close();
      pompala();
    };
    w.onerror = function (er) {
      log('işçi', er && er.message); if (er && er.preventDefault) er.preventDefault();
      if (k.is) { var b = bekleyen[k.is]; delete bekleyen[k.is]; if (b) b.rj(new Error('işçi hatası')) }
      isci = isci.filter(function (x) { return x !== k }); try { w.terminate() } catch (_) { }
      if (opts && opts.hata) opts.hata(new Error(er && er.message || 'PDF okuyucu başlatılamadı'));
    };
    isci.push(k);
    k.ac = function (olculer) { w.postMessage({ t: 'open', blob: kaynak, sifre: sifre, base: location.origin, olculer: olculer }) };
    return k;
  }
  function kapat() {
    /* Açılışı bekleyen söz askıda kalmaz: yoksa yükleme kartı sonsuza dek sayardı. */
    nobet++; var y = acRj; acRj = null; if (y) { var h = new Error('kapandı'); h.vazgec = h.baska = 1; y(h) }
    isci.forEach(function (k) { try { k.w.terminate() } catch (_) { } }); isci = [];
    Object.keys(bekleyen).forEach(function (k) { try { bekleyen[k].rj(new Error('kapandı')) } catch (_) { } }); bekleyen = {};
    /* Kuyruktakiler de sonuçlanmalı: yoksa sayfa sonsuza dek "taranıyor" sayılır */
    var kq = kuyruk; kuyruk = []; kq.forEach(function (j) { try { j.rj(new Error('kapandı')) } catch (_) { } });
    canli.slice().forEach(dusur); canli = []; metinler = {}; kaynak = null; kaynakId = null; sifre = ''; acikSoz = null;
  }
  /* Belgeyi açar; ilk işçi ölçüleri de getirir. Şifreliyse kullanıcıya sorar. */
  function ac(blob, olculer, ilerle) {
    kaynak = blob instanceof Blob ? blob : new Blob([blob], { type: 'application/pdf' });
    acikSoz = new Promise(function (rs, rj) {
      acRj = rj;
      var k = isciKur({
        hazir: rs, hata: rj, olcu: ilerle,
        sifre: function (m) {
          askText(m.yanlis ? 'Şifre yanlış — tekrar dene' : 'Bu PDF şifreli', 'Belgeyi açmak için PDF şifresini yaz.', '').then(function (s) {
            if (s == null) { var h = new Error('şifre girilmedi'); h.vazgec = 1; rj(h); return }
            sifre = String(s); k.ac(olculer);
          });
        }
      });
      k.ac(olculer);
    });
    acikSoz.then(function (m) {
      acRj = null;
      if (m.N > 1 && (navigator.hardwareConcurrency || 4) >= 4 && isci.length === 1) isciKur().ac(false);
    }, function () { });
    return acikSoz;
  }

  /* ----------------------------------------------------------------- kuyruk */
  var kuyruk = [];                       // {i,w,dilim,onc,ad,rs,rj}
  function iste(i, w, onc, ad, dilim) {
    return new Promise(function (rs, rj) {
      kuyruk.push({ i: i, w: w, onc: onc, ad: ad, dilim: dilim, rs: rs, rj: rj }); pompala();
    });
  }
  function pompala() {
    for (var a = 0; a < isci.length && kuyruk.length; a++) {
      var k = isci[a]; if (!k.hazir || k.is) continue;
      var en = 0; for (var q = 1; q < kuyruk.length; q++) if (kuyruk[q].onc < kuyruk[en].onc) en = q;
      var j = kuyruk.splice(en, 1)[0], id = ++seq;
      bekleyen[id] = j; k.is = id;
      k.w.postMessage(j.metin ? { t: 'metin', id: id, i: j.i } : { t: 'page', id: id, i: j.i, w: Math.round(j.w), dilim: j.dilim });
    }
  }
  /* Görünüm değişince artık anlamsız kalan bekleyen işler atılır. */
  function ele(tut) {
    kuyruk = kuyruk.filter(function (j) { if (!j.ad || tut[j.ad]) return true; j.rj(new Error('gereksiz')); return false });
  }

  /* ----------------------------------------------------------------- bellek */
  function dusur(o) {
    var p = o.p;
    if (p.bgImg === o.bm) { p.bgImg = p._bgDus || null; p._hdW = 0 }
    if (p._dilim) { try { p._dilim.bm.close() } catch (_) { } p._dilim = null }
    try { o.bm.close() } catch (_) { }
  }
  function yerles(p, m) {
    var bm = m.bm; bm.complete = true; bm.naturalWidth = m.w; bm.naturalHeight = m.h;
    for (var i = canli.length - 1; i >= 0; i--) if (canli[i].p === p) {
      if (canli[i].w > m.w * 1.02 && p.bgImg === canli[i].bm) { bm.close(); return }   // elde daha iyisi var
      var es = canli.splice(i, 1)[0]; if (p.bgImg === es.bm) p.bgImg = null; es.bm.close();
    }
    if (p.bgImg && !p._bgDus && !sanal(p)) p._bgDus = p.bgImg;
    p.bgImg = bm; p._hdW = m.w; p._edge = p._edge || null; p._pdfHata = 0;
    canli.push({ p: p, bm: bm, w: m.w, b: m.w * m.h * 4, t: performance.now() });
    var top = 0; canli.forEach(function (o) { top += o.b });
    if (top > BUTCE) {
      var g = gorunen(), sira = canli.slice().sort(function (a, b) { return a.t - b.t });
      for (var s = 0; s < sira.length && top > BUTCE; s++) {
        if (g.some(function (q) { return q.p === sira[s].p }) || sira[s].p === p || sira[s].p._pdfTut) continue;
        top -= sira[s].b; canli.splice(canli.indexOf(sira[s]), 1); dusur(sira[s]);
      }
    }
  }

  /* --------------------------------------------------------- ne gerekiyor? */
  function gorunen() {
    var out = []; try {
      if (typeof scratch !== 'undefined' && scratch) return out;
      var L = layout(), r = stageRect || stage.getBoundingClientRect(), n = doc.pages.length;
      for (var i = 0; i < n; i++) {
        var p = doc.pages[i], y0 = L[i].y * view.s + view.y, y1 = y0 + p.h * view.s;
        if (y1 < 0) continue; if (y0 > r.height) break;
        out.push({ p: p, i: i, x0: L[i].x * view.s + view.x, y0: y0, r: r });
      }
    } catch (_) { } return out;
  }
  function kontrol() {
    zmn = 0; if (!kaynak || !isci.length) return;
    var G = gorunen(), fz = window.devicePixelRatio || 1, tut = {}, sakin = performance.now() - durdu > 170;
    var orta = (stageRect || { height: 800 }).height / 2;
    G.sort(function (a, b) { return Math.abs(a.y0 + a.p.h * view.s / 2 - orta) - Math.abs(b.y0 + b.p.h * view.s / 2 - orta) });
    var isler = [];
    G.forEach(function (g, s) {
      var p = g.p, i = no(p); if (!i || p._pdfHata > 2) return;
      canli.forEach(function (o) { if (o.p === p) o.t = performance.now() });
      var don = ((p.bgRot || 0) % 180) !== 0, gen = don ? p.h : p.w, oran = don ? p.w / p.h : p.h / p.w;
      var ekran = gen * view.s * fz, tam = gen * view.s * DPR;
      var tavan = Math.min(TAVAN_W, Math.sqrt(ALAN / oran));
      var var_ = p.bgImg ? (p._hdW || p.bgW || 1600) : 0;
      if (!var_) isler.push({ p: p, i: i, w: Math.min(tavan, Math.max(700, Math.min(ekran, 1900))), onc: s, ad: 'a' + p.id });
      else if (sakin) {
        var hedef = Math.min(tavan, tam);
        if (var_ < hedef * .97) isler.push({ p: p, i: i, w: hedef, onc: 10 + s, ad: 'h' + p.id });
        /* Derin yakınlaştırma: tavanın üstünde yalnız GÖRÜNEN dilim taranır. */
        else if (ekran > tavan * 1.05 && !p.bgRot) {
          var pay = .12, vw = g.r.width / view.s, vh = g.r.height / view.s;
          var x = Math.max(0, (-g.x0) / view.s - vw * pay), y = Math.max(0, (-g.y0) / view.s - vh * pay);
          var x1 = Math.min(p.w, (-g.x0) / view.s + vw * (1 + pay)), y1 = Math.min(p.h, (-g.y0) / view.s + vh * (1 + pay));
          var dz = p._dilim, gx0 = Math.max(0, -g.x0 / view.s), gy0 = Math.max(0, -g.y0 / view.s), gx1 = Math.min(p.w, gx0 + vw), gy1 = Math.min(p.h, -g.y0 / view.s + vh);
          var tamam = dz && Math.abs(dz.s / view.s - 1) < .06 && dz.x <= gx0 + .5 && dz.y <= gy0 + .5 && dz.x + dz.w >= gx1 - .5 && dz.y + dz.h >= gy1 - .5;
          if (!tamam && x1 > x && y1 > y) isler.push({ p: p, i: i, w: tam, onc: 5 + s, ad: 'd' + p.id, dilim: { x: x / p.w, y: y / p.w, w: (x1 - x) / p.w, h: (y1 - y) / p.w }, kutu: { x: x, y: y, w: x1 - x, h: y1 - y, s: view.s } });
        }
      }
    });
    if (sakin && G.length) {
      var ix = G.map(function (g) { return g.i }), lo = Math.min.apply(0, ix), hi = Math.max.apply(0, ix);
      for (var d = 1; d <= 3; d++) [hi + d, lo - d].forEach(function (q) {
        var p = doc.pages[q]; if (p && no(p) && !p.bgImg && !(p._pdfHata > 2))
          isler.push({ p: p, i: no(p), w: Math.min(TAVAN_W, Math.max(700, Math.min(p.w * view.s * fz, 1900))), onc: 30 + d, ad: 'a' + p.id });
      });
    }
    isler.forEach(function (j) { tut[j.ad] = 1 });
    ele(tut);
    isler.forEach(function (j) {
      if (j.p._pdfIs && j.p._pdfIs[j.ad]) return;
      (j.p._pdfIs = j.p._pdfIs || {})[j.ad] = 1;
      iste(j.i, j.w, j.onc, j.ad, j.dilim).then(function (m) {
        delete j.p._pdfIs[j.ad];
        if (j.dilim) { if (j.p._dilim) j.p._dilim.bm.close(); j.p._dilim = Object.assign({ bm: m.bm, taban: j.p.bgImg }, j.kutu) }
        else yerles(j.p, m);
        requestRedraw(); tetikle();
      }, function (er) {
        delete j.p._pdfIs[j.ad];
        if (!/gereksiz|kapandı/.test(er.message)) { j.p._pdfHata = (j.p._pdfHata || 0) + 1; requestRedraw() }
      });
    });
    if (!sakin) tetikle(180);
  }
  function tetikle(ms) { if (!kaynak || zmn) return; zmn = setTimeout(kontrol, ms == null ? 0 : ms) }

  /* Görünüm izleyici: redraw her çizimde çağırır; ucuzdur. */
  var iz = '';
  function cizildi() {
    if (!kaynak) return;
    var a = view.s + '|' + (view.x | 0) + '|' + (view.y | 0) + '|' + DPR;
    if (a !== iz) { iz = a; durdu = performance.now(); if (zmn) { clearTimeout(zmn); zmn = 0 } tetikle(0) }
  }

  /* ------------------------------------------------------- dışa açılanlar */
  function kaynakKur(b, id) { kapat(); if (!b) return; kaynakId = id || null; return ac(b, false) }
  async function kayittanYukle(id) {
    if (id && id === kaynakId && kaynak) { tetikle(); return true }
    kapat(); if (!id || !window.LIB || !LIB.getBlob) return false;
    var n = nobet, b = await LIB.getBlob(id + ANAH), s = ''; if (!b || n !== nobet) return false;
    try { s = (await LIB.getBlob(id + ANAH + 'pw')) || '' } catch (_) { }
    if (n !== nobet) return false;                 // bu arada başka bir çalışma açıldı
    kaynakId = id; sifre = s;
    try { await ac(b, false) } catch (e) { log('açılamadı', e); return false }
    tetikle(); return true;
  }
  /* Belirli bir sayfayı en az px genişliğinde hazır et (dışa aktarma) */
  async function hazirla(pid, px) {
    var p = doc.pages.find(function (q) { return q.id === pid }); if (!p || !no(p) || !kaynak) return false;
    try { await acikSoz } catch (_) { return false }
    px = Math.min(6000, Math.max(1, Math.round(px)));
    if (p.bgImg && (p._hdW || 0) >= px) return true;
    try { p._pdfTut = 1; yerles(p, await iste(no(p), px, 1)); return true } catch (e) { log(e); return false } finally { p._pdfTut = 0 }
  }
  async function kucuk(p, w) { await acikSoz; return (await iste(no(p), w, 20)).bm }
  function metin(i) {
    if (metinler[i]) return metinler[i];
    return metinler[i] = Promise.resolve(acikSoz).then(function () {
      return new Promise(function (rs, rj) { kuyruk.push({ i: i, metin: 1, onc: 25, rs: function (m) { rs(m.ps) }, rj: rj }); pompala() })
    }).catch(function (e) { delete metinler[i]; throw e });
  }

  window.proPdfHD = {
    sanal: sanal, no: no, ac: ac, kapat: kapat, kaynakKur: kaynakKur, kayittanYukle: kayittanYukle,
    kimlik: function (id) { kaynakId = id }, sifre: function () { return sifre }, kaynak: function () { return kaynak },
    tetikle: tetikle, cizildi: cizildi, hazirla: hazirla, kucuk: kucuk, metin: metin, var: function () { return !!kaynak },
    durum: function () {
      var p = null; try { p = doc.pages[cur] } catch (_) { }
      return { pdfVar: !!kaynak, isci: isci.length, kuyruk: kuyruk.length, canli: canli.length, hdW: p && p._hdW || 0, bgW: p && p.bgW || 0, dilim: !!(p && p._dilim),
        gereken: p ? Math.round(p.w * view.s * DPR) : 0, bellek: Math.round(canli.reduce(function (a, o) { return a + o.b }, 0) / 1e6) };
    }
  };
})();
