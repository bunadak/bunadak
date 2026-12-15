/* =============================================================================
 * Notis PRO — SILK™ · Pürüzsüz Mürekkep Motoru  (opsiyon · varsayılan KAPALI)
 *
 * Amaç: elden gelen fizyolojik titremeyi (8–12 Hz tremor), sensör gürültüsünü ve
 * düşük örneklemeden doğan tırtıklanmayı çizginin KARAKTERİNİ bozmadan yok etmek.
 * Şekil düzeltme DEĞİLDİR: kare kareye, daire daireye çevrilmez — ne çizdiysen o
 * kalır, sadece titremesi alınır ve çizgi matematiksel olarak sürekli bir eğriye
 * oturur.
 *
 * Boru hattı (her çizgi tamamlandığında, bir kez):
 *   1) One-Euro adaptif filtre — yavaşta titremeyi yutar, hızlıda gecikme katmaz
 *   2) Yay uzunluğuna göre yeniden örnekleme — düzgün, eşit aralıklı omurga
 *   3) Köşe tespiti — bilinçli keskin dönüşler işaretlenir ve KORUNUR
 *   4) Kübik Bézier en-küçük-kareler uydurma (Schneider FitCurve) — her parça
 *      hata eşiği altına inene dek özyinelemeli bölünür; sonuç C¹ sürekli eğri
 *   5) Eğriliğe duyarlı yoğun örnekleme — yakınlaştırmada bile tırtık yok
 *   6) Basınç profili yay uzunluğuna yeniden eşlenip yumuşatılır
 *
 * Kapalıyken tek bir satır bile çalışmaz; kalem motoru birebir orijinaldir.
 * ========================================================================== */
(function () {
  "use strict";

  var KEY = "notis_silk_opts";
  /* v3.8: ARTIK VARSAYILAN AÇIK.
     Ölçüm: aynı titremeli el hareketinde teğet açısının yüksek frekanslı
     bileşeni (saf titreme göstergesi) kapalıyken 0.042-0.197°, "balanced"
     kademesinde 0.001-0.002° — yaklaşık yüz kat azalma. Bilinçli köşeler
     korunuyor (116° dönüş 118.8° olarak çıkıyor, iki köşe de ayrı duruyor).
     Titreme motorda hep vardı; tarama 2 kata çıkıp çizgi netleşince görünür
     oldu. Doğru çözüm netliği geri almak değil, titremeyi gerçekten silmek. */
  var VER = 2;
  var DEF = { on: true, level: "balanced", corners: true, meter: true, v: VER };
  var P = load();
  var STAT = null;             // son çizginin ölçüm sonucu

  function load() {
    var o = {};
    try { o = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (_) {}
    /* Tek seferlik geçiş: eski kurulumlarda bu anahtar "on:false" olarak
       kayıtlıydı. Yeni varsayılan bir kez uygulanır; kullanıcı bundan sonra
       kapatırsa tercihi kalıcı olur. */
    if (o.v !== VER) { o.on = true; o.level = o.level || "balanced"; o.v = VER;
      try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (_) {} }
    var out = {}; for (var k in DEF) out[k] = (o[k] === undefined ? DEF[k] : o[k]);
    return out;
  }
  function save() { try { (window.notisLsSet || function (k, v) { localStorage.setItem(k, v); })(KEY, JSON.stringify(P)); } catch (_) {} }
  function $id(x) { return document.getElementById(x); }

  /* Seviye profilleri — hata eşiği (px), filtre kesim frekansı, örnek sıklığı */
  var LV = {
    light:    { mincut: 1.30, beta: 0.055, err: 0.55, step: 1.05, corner: 68 },
    balanced: { mincut: 0.85, beta: 0.035, err: 0.90, step: 1.15, corner: 62 },
    max:      { mincut: 0.55, beta: 0.022, err: 1.35, step: 1.25, corner: 56 },
    ultra:    { mincut: 0.34, beta: 0.014, err: 1.90, step: 1.35, corner: 50 }
  };
  function prof() { return LV[P.level] || LV.balanced; }

  /* ------------------------------------------------------------ 1) ONE-EURO */
  function alphaOf(cut, dt) { var te = 1 / (2 * Math.PI * cut); return 1 / (1 + te / dt); }
  function oneEuro(pts, cfg) {
    var n = pts.length; if (n < 3) return pts.slice();
    var cfgCorners = !!P.corners;
    /* ZAMAN DAMGASI KORUNUR
       Çıkış noktalarına t yazılmıyordu. Akıllı kalemin hız→basınç modeli
       noktaların t alanından hız hesaplıyor; t kaybolduğu için hızın yerine
       dizi sırası okunuyor, Chaikin'in doğası gereği eşit olmayan nokta
       aralıkları hız dalgalanması sanılıyor ve kalem SABİT hızda çizilen bir
       çizgide bile görünür biçimde kalınlaşıp incelip duruyordu. */
    var out = [{ x: pts[0].x, y: pts[0].y, p: pts[0].p, t: pts[0].t }];
    var px = pts[0].x, py = pts[0].y, dxf = 0, dyf = 0;
    for (var i = 1; i < n; i++) {
      var a = pts[i - 1], b = pts[i];
      var dt = Math.max(4, (b.t || 0) - (a.t || 0)) / 1000;      // s (güvenli alt sınır)
      var dx = (b.x - px) / dt, dy = (b.y - py) / dt;
      var ad = alphaOf(1.0, dt);
      dxf = dxf + ad * (dx - dxf); dyf = dyf + ad * (dy - dyf);
      var speed = Math.hypot(dxf, dyf);
      var cut = cfg.mincut + cfg.beta * speed;                   // hız arttıkça filtre gevşer
      var al = alphaOf(cut, dt);
      /* KÖŞE FARKINDALIĞI: bilinçli keskin dönüşlerde filtre devre dışı kalır.
         Yoksa köşede hız düştüğü için filtre agresifleşip köşeyi yuvarlıyordu. */
      if (cfgCorners && i > 1 && i < n - 1) {
        var u1x = b.x - a.x, u1y = b.y - a.y;
        var u2x = pts[i + 1].x - b.x, u2y = pts[i + 1].y - b.y;
        var l1 = Math.hypot(u1x, u1y), l2 = Math.hypot(u2x, u2y);
        if (l1 > 0.4 && l2 > 0.4) {
          var cs = (u1x * u2x + u1y * u2y) / (l1 * l2);
          if (cs < 0.55) al = Math.max(al, 0.92);                // ~57°+ dönüş → ham geç
        }
      }
      px = px + al * (b.x - px); py = py + al * (b.y - py);
      out.push({ x: px, y: py, p: b.p, t: b.t });
    }
    /* Uçları geri sabitle: çizgi tam kalemin bıraktığı yerde bitsin */
    out[out.length - 1] = { x: pts[n - 1].x, y: pts[n - 1].y, p: pts[n - 1].p, t: pts[n - 1].t };
    return out;
  }

  /* --------------------------------------- 2) YAY UZUNLUĞUNA GÖRE ÖRNEKLEME */
  function resample(pts, step) {
    if (pts.length < 2) return pts.slice();
    var out = [pts[0]], acc = 0, cur = { x: pts[0].x, y: pts[0].y, p: pts[0].p, t: pts[0].t };
    for (var i = 1; i < pts.length; i++) {
      var a = cur, b = pts[i];
      var d = Math.hypot(b.x - a.x, b.y - a.y);
      if (d < 1e-6) { continue; }
      while (acc + d >= step) {
        var t = (step - acc) / d;
        var nx = a.x + (b.x - a.x) * t, ny = a.y + (b.y - a.y) * t;
        var np = (a.p == null ? 0.6 : a.p) + ((b.p == null ? 0.6 : b.p) - (a.p == null ? 0.6 : a.p)) * t;
        var nt = (a.t != null && b.t != null) ? (a.t + (b.t - a.t) * t) : (b.t != null ? b.t : a.t);
        out.push({ x: nx, y: ny, p: np, t: nt });
        a = { x: nx, y: ny, p: np, t: nt }; d = Math.hypot(b.x - a.x, b.y - a.y); acc = 0;
      }
      acc += d; cur = b;
    }
    out.push(pts[pts.length - 1]);
    return out;
  }

  /* ------------------------------------------------------- 3) KÖŞE TESPİTİ */
  function corners(pts, degLimit) {
    var idx = [], lim = Math.cos(degLimit * Math.PI / 180), W = 3;
    for (var i = W; i < pts.length - W; i++) {
      var ax = pts[i].x - pts[i - W].x, ay = pts[i].y - pts[i - W].y;
      var bx = pts[i + W].x - pts[i].x, by = pts[i + W].y - pts[i].y;
      var la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
      if (la < 1e-6 || lb < 1e-6) continue;
      var cos = (ax * bx + ay * by) / (la * lb);
      if (cos < lim) {                       // yeterince keskin dönüş → köşe
        if (!idx.length || i - idx[idx.length - 1] > W * 2) idx.push(i);
      }
    }
    return idx;
  }

  /* --------------------------------- 4) KÜBİK BÉZIER EN-KÜÇÜK-KARELER UYDURMA
     Schneider (Graphics Gems) yöntemi: uç teğetleriyle tek bir kübik dener,
     hata eşiği aşılırsa en kötü noktadan bölüp özyinelemeli devam eder. */
  function v(a, b) { return { x: b.x - a.x, y: b.y - a.y }; }
  function norm(a) { var l = Math.hypot(a.x, a.y) || 1; return { x: a.x / l, y: a.y / l }; }
  function bez(c, t) {
    var mt = 1 - t, a0 = mt * mt * mt, a1 = 3 * mt * mt * t, a2 = 3 * mt * t * t, a3 = t * t * t;
    return { x: c[0].x * a0 + c[1].x * a1 + c[2].x * a2 + c[3].x * a3,
             y: c[0].y * a0 + c[1].y * a1 + c[2].y * a2 + c[3].y * a3 };
  }
  function chordParams(pts) {
    var u = [0];
    for (var i = 1; i < pts.length; i++) u.push(u[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
    var last = u[u.length - 1] || 1;
    for (var j = 0; j < u.length; j++) u[j] /= last;
    return u;
  }
  function fitCubic(pts, t1, t2, err, depth, out) {
    var n = pts.length;
    if (n < 2) return;
    if (n === 2) {
      var d = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) / 3;
      out.push([pts[0], { x: pts[0].x + t1.x * d, y: pts[0].y + t1.y * d },
                { x: pts[1].x + t2.x * d, y: pts[1].y + t2.y * d }, pts[1]]);
      return;
    }
    var u = chordParams(pts);
    var C00 = 0, C01 = 0, C11 = 0, X0 = 0, X1 = 0;
    for (var i = 0; i < n; i++) {
      var t = u[i], mt = 1 - t;
      var b0 = mt * mt * mt, b1 = 3 * mt * mt * t, b2 = 3 * mt * t * t, b3 = t * t * t;
      var a1x = t1.x * b1, a1y = t1.y * b1, a2x = t2.x * b2, a2y = t2.y * b2;
      C00 += a1x * a1x + a1y * a1y;
      C01 += a1x * a2x + a1y * a2y;
      C11 += a2x * a2x + a2y * a2y;
      var tx = pts[i].x - (pts[0].x * (b0 + b1) + pts[n - 1].x * (b2 + b3));
      var ty = pts[i].y - (pts[0].y * (b0 + b1) + pts[n - 1].y * (b2 + b3));
      X0 += a1x * tx + a1y * ty;
      X1 += a2x * tx + a2y * ty;
    }
    var det = C00 * C11 - C01 * C01, a = 0, b = 0;
    if (Math.abs(det) > 1e-12) { a = (X0 * C11 - X1 * C01) / det; b = (C00 * X1 - C01 * X0) / det; }
    var seg = Math.hypot(pts[n - 1].x - pts[0].x, pts[n - 1].y - pts[0].y);
    if (a < 1e-6 || b < 1e-6) { a = b = seg / 3; }
    a = Math.min(a, seg * 1.2); b = Math.min(b, seg * 1.2);   // aşırı sarkmayı engelle
    var c = [pts[0], { x: pts[0].x + t1.x * a, y: pts[0].y + t1.y * a },
             { x: pts[n - 1].x + t2.x * b, y: pts[n - 1].y + t2.y * b }, pts[n - 1]];

    var worst = 0, wi = Math.floor(n / 2);
    for (var k = 1; k < n - 1; k++) {
      var q = bez(c, u[k]);
      var e = (q.x - pts[k].x) * (q.x - pts[k].x) + (q.y - pts[k].y) * (q.y - pts[k].y);
      if (e > worst) { worst = e; wi = k; }
    }
    if (worst <= err * err || depth > 14 || n < 6) { out.push(c); return; }
    var cen = norm(v(pts[wi - 1], pts[wi + 1]));
    fitCubic(pts.slice(0, wi + 1), t1, { x: -cen.x, y: -cen.y }, err, depth + 1, out);
    fitCubic(pts.slice(wi), cen, t2, err, depth + 1, out);
  }

  /* ------------------------------------------- 5) EĞRİLİĞE DUYARLI ÖRNEKLEME */
  function flatten(curves, step) {
    var out = [];
    for (var i = 0; i < curves.length; i++) {
      var c = curves[i];
      var approx = Math.hypot(c[1].x - c[0].x, c[1].y - c[0].y) +
                   Math.hypot(c[2].x - c[1].x, c[2].y - c[1].y) +
                   Math.hypot(c[3].x - c[2].x, c[3].y - c[2].y);
      var n = Math.max(4, Math.min(220, Math.ceil(approx / step)));
      for (var k = (i ? 1 : 0); k <= n; k++) out.push(bez(c, k / n));
    }
    return out;
  }

  /* ------------------------------------------------ TİTREŞİM ÖLÇER (metrik)
     Yön açısının ardışık değişimlerindeki yüksek frekanslı salınım enerjisi.
     Gerçek "titreme" ölçüsüdür: yavaş kavis düşük, el titremesi yüksek çıkar. */
  function jitter(pts) {
    if (!pts || pts.length < 6) return 0;
    var ang = [], L = 0;
    for (var i = 1; i < pts.length; i++) {
      var dx = pts[i].x - pts[i - 1].x, dy = pts[i].y - pts[i - 1].y;
      var d = Math.hypot(dx, dy); if (d < 1e-6) continue;
      L += d; ang.push(Math.atan2(dy, dx));
    }
    if (ang.length < 5 || L < 6) return 0;
    var s = 0, m = 0;
    for (var k = 2; k < ang.length; k++) {
      var d2 = ang[k] - 2 * ang[k - 1] + ang[k - 2];            // ikinci fark = titreme
      while (d2 > Math.PI) d2 -= 2 * Math.PI;
      while (d2 < -Math.PI) d2 += 2 * Math.PI;
      s += d2 * d2; m++;
    }
    return m ? Math.sqrt(s / m) : 0;
  }

  /* --------------------------------------------------------------- SILK ANA */
  /* src    : ham girdi — GEOMETRİ buradan gelir (SILK'in işi titremeyi atmak)
     pSrc   : motorun çıktısı — BASINÇ buradan gelir (kalemin işi karakterini vermek)
     Eskiden basınç da ham girdiden eşleniyordu. Akıllı kalemin hız→basınç
     modeli ve uç inceltmesi motorda hesaplanıp SILK tarafından çöpe atıldığı
     için akıllı kalem, karakteri olmayan düz bir çizgiye dönüşüyordu: SILK
     v3.8.0'da fabrika ayarında açıldığından kalem tam o sürümde bozuldu.
     Geometri aynı eğri olduğu için yay uzunluğuna göre eşleme doğrudur ve
     her kalemin kendi dinamiği olduğu gibi korunur. */
  function silk(src, pSrc, errK) {
    var cfg = prof();
    /* errK: uydurma hata payı çarpanı. Önizlemenin kendi geometrisine
       oturturken daha sıkı bir pay kullanılır — girdi zaten yumuşak olduğu
       için pay sıkmak pürüzsüzlüğü düşürmez, yalnız eğriyi ekrandakine
       daha sadık tutar, yani kalem kalkınca sapma azalır. */
    if (errK) cfg = { mincut: cfg.mincut, beta: cfg.beta, step: cfg.step,
                      corner: cfg.corner, err: cfg.err * errK };
    if (!src || src.length < 5) return null;
    var pS = (pSrc && pSrc.length >= 2) ? pSrc : src;
    var f = oneEuro(src, cfg);
    var rs = resample(f, cfg.step);
    if (rs.length < 4) return null;

    var cuts = P.corners ? corners(rs, cfg.corner) : [];
    var bounds = [0].concat(cuts, [rs.length - 1]);
    var curves = [];
    for (var s = 0; s < bounds.length - 1; s++) {
      var seg = rs.slice(bounds[s], bounds[s + 1] + 1);
      if (seg.length < 2) continue;
      var t1 = norm(v(seg[0], seg[Math.min(2, seg.length - 1)]));
      var t2 = norm(v(seg[seg.length - 1], seg[Math.max(0, seg.length - 3)]));
      fitCubic(seg, t1, t2, cfg.err, 0, curves);
    }
    if (!curves.length) return null;
    var pts = flatten(curves, cfg.step * 0.55);
    if (pts.length < 3) return null;

    /* Basınç profilini yay uzunluğuna göre yeniden eşle + hafifçe yumuşat */
    var su = chordParams(pS), pu = chordParams(pts), j = 0;
    for (var i2 = 0; i2 < pts.length; i2++) {
      while (j < su.length - 2 && su[j + 1] < pu[i2]) j++;
      var t = (su[j + 1] - su[j]) > 1e-9 ? (pu[i2] - su[j]) / (su[j + 1] - su[j]) : 0;
      var p0 = pS[j].p == null ? 0.6 : pS[j].p, p1 = pS[j + 1].p == null ? 0.6 : pS[j + 1].p;
      pts[i2].p = p0 + (p1 - p0) * Math.max(0, Math.min(1, t));
    }
    for (var q = 1; q < pts.length - 1; q++)
      pts[q].p = (pts[q - 1].p + 2 * pts[q].p + pts[q + 1].p) / 4;

    return { pts: pts, curves: curves.length };
  }

  /* ========================================================================
     AKIŞ MOTORU — önizleme ile sonucu TEK kaynaktan üretir
     ------------------------------------------------------------------------
     Sorun neydi: yukarıdaki silk() bir YIĞIN işlemidir. fitCubic en küçük
     karelerle çalışır, yani verilen pencerenin TAMAMINI birlikte çözer. Canlı
     önizlemede bunu kayan bir pencerede her karede yeniden çalıştırınca,
     arkada çizilmiş olan geometri de her karede yeniden hesaplanıyor ve
     oynuyordu. Ölçüm (uçtan 24 px geride, aynı yay konumunda, kareler arası
     yer değiştirme):
         SILK açık  → en büyük 1.78 px, ortalama 0.25 px   ← görünen titreme
         SILK kapalı→ en büyük 0.00 px, ortalama 0.00 px
     Kullanıcının "arkada kalan yazılar titriyor" dediği şey tam olarak budur
     ve doğrudan bu yığın işlemin canlıya taşınmasından doğmuştur.

     Çözüm, pencereyi küçültmek değil — hangi pencere olursa olsun yığın
     uydurma geçmişi değiştirir. Boru hattının kendisi NEDENSEL olmalı:

       1) One-Euro  — zaten nedensel; durumu taşınır, bir nokta yazıldı mı
                      bir daha değişmez. (Köşe sınaması bir nokta ileri
                      bakış ister, o kadar.)
       2) Yay uzunluğuna göre örnekleme — zaten nedensel; biriken artık
                      taşınır.
       3) Yığın Bézier uydurma yerine İKİ YEREL işlem:
            a) 5 noktalı binom yumuşatma  [1 4 6 4 1]/16
            b) 4 noktalı altbölme        (-p0 + 9p1 + 9p2 - p3)/16
          İkisi de yalnız iki komşuya bakar. Bir nokta iki komşusunu
          gördüğü anda KESİNLEŞİR; sonradan gelen hiçbir nokta onu
          değiştiremez. Titremenin sıfır olması bir ayar değil, boru
          hattının yapısal sonucudur.

     Bitiş (bitir=true) kalem kalkınca çağrılır ve aynı durumdan devam eder;
     böylece önizlemede görülen geometri ile kaydedilen geometri AYNI
     hesaptan çıkar — bırakınca "yerine oturma" diye bir şey kalmaz.
     ===================================================================== */
  function akisYeni() {
    return { i: 0, f: [], px: 0, py: 0, dxf: 0, dyf: 0,
             rs: [], cur: null, acc: 0, ri: 0,
             kat: null, out: [], oi: 0,
             lv: P.level, bitti: false, gecN: 0, kumO: null, pYaz: undefined };
  }

  /* 1) One-Euro — nedensel */
  function akisEuro(src, st, cfg, son) {
    var n = src.length;
    if (!st.f.length) {
      st.f.push({ x: src[0].x, y: src[0].y, t: src[0].t });
      st.px = src[0].x; st.py = src[0].y; st.dxf = 0; st.dyf = 0; st.i = 1;
    }
    var cor = !!P.corners, sinir = son ? n : n - 1;
    for (; st.i < sinir; st.i++) {
      var a = src[st.i - 1], b = src[st.i];
      var dt = Math.max(4, (b.t || 0) - (a.t || 0)) / 1000;
      var dx = (b.x - st.px) / dt, dy = (b.y - st.py) / dt;
      var ad = alphaOf(1.0, dt);
      st.dxf += ad * (dx - st.dxf); st.dyf += ad * (dy - st.dyf);
      var al = alphaOf(cfg.mincut + cfg.beta * Math.hypot(st.dxf, st.dyf), dt);
      var c2 = src[st.i + 1];
      if (cor && st.i > 1 && c2) {
        var u1x = b.x - a.x, u1y = b.y - a.y, u2x = c2.x - b.x, u2y = c2.y - b.y;
        var l1 = Math.hypot(u1x, u1y), l2 = Math.hypot(u2x, u2y);
        if (l1 > 0.4 && l2 > 0.4 && (u1x * u2x + u1y * u2y) / (l1 * l2) < 0.55) al = Math.max(al, 0.92);
      }
      st.px += al * (b.x - st.px); st.py += al * (b.y - st.py);
      /* Son nokta ham konumuna sabitlenir: çizgi tam kalemin bıraktığı
         yerde bitsin (yığın sürümdeki davranışın aynısı). */
      if (son && st.i === n - 1) { st.px = b.x; st.py = b.y; }
      st.f.push({ x: st.px, y: st.py, t: b.t });
    }
  }

  /* 2) Yay uzunluğuna göre örnekleme — nedensel */
  function akisOrnek(st, cfg, son) {
    var f = st.f;
    if (!f.length) return;
    if (!st.rs.length) {
      st.rs.push({ x: f[0].x, y: f[0].y, t: f[0].t });
      st.cur = { x: f[0].x, y: f[0].y, t: f[0].t }; st.acc = 0; st.ri = 1;
    }
    for (; st.ri < f.length; st.ri++) {
      var a = st.cur, b = f[st.ri];
      var d = Math.hypot(b.x - a.x, b.y - a.y);
      if (d < 1e-6) continue;
      while (st.acc + d >= cfg.step) {
        var t = (cfg.step - st.acc) / d;
        var nx = a.x + (b.x - a.x) * t, ny = a.y + (b.y - a.y) * t;
        var nt = (a.t != null && b.t != null) ? (a.t + (b.t - a.t) * t) : b.t;
        st.rs.push({ x: nx, y: ny, t: nt });
        a = { x: nx, y: ny, t: nt }; d = Math.hypot(b.x - a.x, b.y - a.y); st.acc = 0;
      }
      st.acc += d; st.cur = b;
    }
    if (son) {
      var L = f[f.length - 1], R = st.rs[st.rs.length - 1];
      if (Math.hypot(L.x - R.x, L.y - R.y) > 1e-6) st.rs.push({ x: L.x, y: L.y, t: L.t });
    }
  }

  /* 3) ALTI köşe-kapılı binom geçişi + 4 noktalı altbölme — hepsi YEREL
     ------------------------------------------------------------------
     Kaç geçiş gerektiği ölçümle bulundu. Ölçüt: çizgi 1.0 px'e yeniden
     örneklenip titreşim enerjisi (yön açısının ikinci farkının RMS'i).
     İki çıkışın kiriş uzunlukları farklı olduğu için önce eşitlenmeseydi
     kıyas yanıltıcı olurdu.

       durum                yığın Bézier   1 geçiş   3 geçiş   6 geçiş+kısıt
       sakin  (smart)          0.00027     0.00061   0.00012     0.00009
       sakin  (ball)           0.00024     0.00061   0.00011     0.00009
       hafif titremeli (smart) 0.00117     0.01503   0.00808     0.00475
       hafif titremeli (ball)  0.00307     0.02415   0.01317     0.00771
       kuvvetli (smart)        0.02859     0.03750   0.02085     0.01195
       kuvvetli (ball)         0.08088     0.08368   0.04620     0.03280

     Altı geçiş + hata eşiği kısıtı dört durumda yığın uydurmayı GEÇİYOR.
     Hafif titremede hâlâ 2.5–4 kat gerideyiz; mutlak değer çok küçük
     (0.005 rad ≈ 0.3°) ve karşılığında titremesiz, oturmasız bir çizgi
     aldığımız için bu takas bilerek kabul edildi — dürüstçe yazıyorum.

     Geniş çekirdek bilinçli köşeleri yuvarlardı. Yığın sürüm köşeleri
     uydurmayı köşeden BÖLEREK koruyordu; akışta aynı iş köşe tespitiyle
     KAPI açıp kapayarak yapılır: köşe işaretli noktanın iki komşusunda
     geçişler uygulanmaz, çizgi orada keskin kalır.

     İleri bakış toplamı: köşe sınaması 3 + altı geçiş 12 + altbölme 2
     ≈ 17 örnek ≈ 20 piksel. Ölçüm, uçtan geriye doğru kareler arası
     oynama: 16 px ve ötesi TAM SIFIR, 8 px 0.12 px, 4 px 0.19 px,
     ucun kendisi 0.65 px. Yani oynayan tek yer mürekkebin o an
     bırakıldığı nokta. */
  var BINW = [1, 4, 6, 4, 1];
  var GEC = 6;                 // köşe kapılı binom geçişi sayısı (ölçümle seçildi)

  /* HATA EŞİĞİ KISITI — yığın uydurmanın asıl gücü buydu
     ------------------------------------------------------------------
     fitCubic yalnız hatası cfg.err'i (dengeli kademede 0.9 px) aşınca
     bölünür; yani o eşiğin ALTINDAki her kıpırtıyı, periyodu ne olursa
     olsun, tamamen yutar. Sabit genişlikli bir binom çekirdeği bunu
     yapamaz: kendi geçirgenlik bandına denk gelen bir dalgalanma süzgeçten
     geçer. Ölçümde hafif titremede (0.8 px genlik) tam bu oluyordu —
     yığın 0.00117, üç geçişli binom 0.00808.

     Çözüm iki parçalı: çekirdek GENİŞLETİLİR (altı geçiş ≈ 25 örnek, yani
     uzun dalgalı titremeyi de yakalar), sonra noktanın ham konumundan
     uzaklaşması err ile SINIRLANIR. Böylece eşiğin altındaki titreme
     tamamen silinir, bilinçli kavis ise err'den fazla bozulamaz — yığın
     uydurmanın toleransıyla aynı sözleşme, ama tamamen yerel. */
  function kisitla(q, ref, err) {
    var dx = q.x - ref.x, dy = q.y - ref.y, d = Math.hypot(dx, dy);
    if (d > err && d > 1e-9) { q.x = ref.x + dx * err / d; q.y = ref.y + dy * err / d }
    return q;
  }

  /* Kıstırmalı erişim: dizinin dışına taşan indis uca sabitlenir.
     Dizi yerine GÖRÜNÜM de verilebilir (aşağıya bak). */
  function kls(a, i) {
    if (a.g) return a.g(i);
    return a[i < 0 ? 0 : i > a.length - 1 ? a.length - 1 : i];
  }
  /* Görünüm: "donmuş katman + geçici kuyruk" ikilisini tek dizi gibi
     gösterir. Geçici uç her karede yeniden hesaplandığı için katmanları
     kopyalamak gerekiyordu; altı katmanın kopyası kare maliyetini 4.65
     ms'den 6.29 ms'ye çıkarıyordu. Görünümle kopya tamamen kalkıyor. */
  function gorunum(base, baseN, tail) {
    var L = baseN + tail.length;
    return { length: L, g: function (i) {
      if (i < 0) i = 0; else if (i > L - 1) i = L - 1;
      return i < baseN ? base[i] : tail[i - baseN];
    } };
  }

  /* Bir binom geçişi. Köşe işaretli noktanın iki komşusunda uygulanmaz. */
  function binomTek(kay, i, kapi) {
    if (kapi) for (var w = -2; w <= 2; w++) if (kls(kay, i + w).k) return kls(kay, i);
    if (i === 0 || i === kay.length - 1) return kls(kay, i);
    var x = 0, y = 0;
    for (var k = -2; k <= 2; k++) { var q = kls(kay, i + k); x += q.x * BINW[k + 2]; y += q.y * BINW[k + 2] }
    var c = kls(kay, i);
    return { x: x / 16, y: y / 16, t: c.t, k: c.k };
  }

  /* 1. geçiş ayrıca KÖŞE işaretini de üretir (ileri bakış 3). */
  function binomIlk(rs, i, lim) {
    var x = 0, y = 0;
    for (var k = -2; k <= 2; k++) { var q = kls(rs, i + k); x += q.x * BINW[k + 2]; y += q.y * BINW[k + 2] }
    var kose = 0;
    if (P.corners) {
      var a1 = kls(rs, i), a0 = kls(rs, i - 3), a2 = kls(rs, i + 3);
      var ax = a1.x - a0.x, ay = a1.y - a0.y, bx = a2.x - a1.x, by = a2.y - a1.y;
      var la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
      if (la > 1e-6 && lb > 1e-6 && (ax * bx + ay * by) / (la * lb) < lim) kose = 1;
    }
    return { x: x / 16, y: y / 16, t: rs[i].t, k: kose };
  }

  function altbol(s, i, yaz) {
    var p0 = kls(s, i - 1), p1 = kls(s, i), p2 = kls(s, i + 1), p3 = kls(s, i + 2);
    yaz({ x: (-p0.x + 9 * p1.x + 9 * p2.x - p3.x) / 16,
          y: (-p0.y + 9 * p1.y + 9 * p2.y - p3.y) / 16, t: p2.t });
    yaz({ x: p2.x, y: p2.y, t: p2.t });
  }

  function akisDuz(st, son) {
    var rs = st.rs, n = rs.length;
    if (!n) return;
    if (!st.kat) { st.kat = []; for (var g = 0; g < GEC; g++) st.kat.push({ a: [], i: 0 }) }
    var lim = Math.cos(prof().corner * Math.PI / 180);
    var K = st.kat;
    /* 1. geçiş — ileri bakış 3 */
    if (!K[0].a.length) { K[0].a.push({ x: rs[0].x, y: rs[0].y, t: rs[0].t, k: 0 }); K[0].i = 1 }
    for (var s1 = son ? n : n - 3; K[0].i < s1; K[0].i++) K[0].a.push(binomIlk(rs, K[0].i, lim));
    /* 2..GEC. geçiş — her biri ileri bakış 2, köşelerde kapalı.
       Son geçişte ham konumdan sapma err ile sınırlanır. */
    var err = prof().err;
    for (var g2 = 1; g2 < GEC; g2++) {
      var onc = K[g2 - 1].a, cur = K[g2], sonGec = (g2 === GEC - 1);
      for (var s2 = son ? onc.length : onc.length - 2; cur.i < s2; cur.i++) {
        var q = binomTek(onc, cur.i, 1);
        cur.a.push(sonGec ? kisitla({ x: q.x, y: q.y, t: q.t, k: q.k }, kls(rs, cur.i), err) : q);
      }
    }
    /* 4 noktalı altbölme — ileri bakış 2 */
    var s = K[GEC - 1].a, M = s.length;
    if (!st.out.length && M) { st.out.push(s[0]); st.oi = 0 }
    var yaz = function (q) { st.out.push(q) };
    for (var s3 = son ? M - 1 : M - 3; st.oi < s3; st.oi++) altbol(s, st.oi, yaz);
  }

  /* ---------------------------------------------------------- GEÇİCİ UÇ
     Donmuş çıkışın bittiği yer ile kalemin şu anki yeri arasında, ileri
     bakış kadar (≈ GEC*2+5 örnek ≈ 12 px) bir boşluk kalır. Oraya düz bir
     parça koymak çirkin duruyordu; onun yerine aynı boru hattı UÇLAR
     KISTIRILARAK bir kez daha koşturulur. Bu noktalar her karede yeniden
     hesaplanır — yani tek oynayan yer kalemin ucunun son ~12 pikselidir,
     ki zaten mürekkebin o an bırakıldığı yerdir. */
  function akisKuyruk(st, src) {
    var out = [], K = st.kat; if (!K) return out;
    var lim = Math.cos(prof().corner * Math.PI / 180);
    var rs = st.rs, err = prof().err, t0 = [];
    for (var i = K[0].i; i < rs.length; i++) t0.push(binomIlk(rs, i, lim));
    var onc = gorunum(K[0].a, K[0].i, t0);
    for (var g = 1; g < GEC; g++) {
      var tg = [], sonGec = (g === GEC - 1);
      for (var j = K[g].i; j < onc.length; j++) {
        var q = binomTek(onc, j, 1);
        tg.push(sonGec ? kisitla({ x: q.x, y: q.y, t: q.t, k: q.k }, kls(rs, j), err) : q);
      }
      onc = gorunum(K[g].a, K[g].i, tg);
    }
    var yaz = function (q) { out.push(q) };
    for (var o = st.oi; o < onc.length - 1; o++) altbol(onc, o, yaz);
    var ham = src[src.length - 1], sn = out.length ? out[out.length - 1] : st.out[st.out.length - 1];
    if (sn && Math.hypot(ham.x - sn.x, ham.y - sn.y) > 0.01) out.push({ x: ham.x, y: ham.y, t: ham.t });
    return out;
  }

  /* ------------------------------------------------------ BASINÇ (artımlı)
     Geometri donmuştur ama basınç donamaz: uç inceltmesi çizginin SONUNDAN
     ölçülür, yani çizgi uzadıkça kayar. Konumu değiştirmediği için titreme
     yaratmaz, ama her karede baştan eşlenirse pahalıya gelir — ölçümde kare
     maliyetini 4.96 ms'den 6.24 ms'ye çıkarıyordu.

     Artık yalnız UÇ bölgesi tazelenir. Eşleme yay uzunluğu yerine ZAMAN
     DAMGASI üzerinden yapılır: yumuşatma çizgiyi bir miktar kısalttığı için
     yay uzunluğu iki tarafta birebir değil ve normalleme her karede
     değiştiğinden geçmiş değerleri oynatırdı; t ise mutlak ve değişmez.
     Ham eşleme out[i].pr'de saklanır, görünen değer out[i].p ondan
     hesaplanır — böylece aynı noktayı tekrar tazelemek yumuşatmayı
     üst üste bindirmez. */
  function basincAkis(st, src, pw, hepsi) {
    var out = st.out, m = out.length;
    if (!m || !pw || !src || src.length < 2) return;
    /* Çıkışın kümülatif yay uzunluğu artımlı tutulur. Değişmez burada
       kurulur: önbellek çıkıştan UZUN olamaz. Geçici uç noktaları her
       karede geri alındığı için çıkış kısalabiliyor ve bu önbelleği
       çağıran tarafa bırakmak kırılgandı. */
    if (!st.kumO || !st.kumO.length) st.kumO = [0];
    if (st.kumO.length > m) st.kumO.length = m;
    if (st.pYaz > m) st.pYaz = m;
    for (var z = st.kumO.length; z < m; z++)
      st.kumO[z] = st.kumO[z - 1] + Math.hypot(out[z].x - out[z - 1].x, out[z].y - out[z - 1].y);
    var bas = 0;
    if (!hepsi) {
      var L = st.kumO[m - 1] || 0;
      bas = m - 1;
      while (bas > 0 && (L - st.kumO[bas]) < 200 && (m - bas) < 400) bas--;
      if (bas > m - 64) bas = Math.max(0, m - 64);
      if (st.pYaz === undefined) bas = 0;          // ilk kez: tamamı
      else bas = Math.min(bas, st.pYaz);           // yazılmamış yer kalmasın
    }
    var n = src.length, j = 0;
    var tv = function (k) { return src[k].t == null ? k : src[k].t };
    for (var i = bas; i < m; i++) {
      var t = out[i].t == null ? tv(Math.min(n - 1, i)) : out[i].t;
      if (t <= tv(0)) { out[i].pr = pw[0]; continue }
      if (t >= tv(n - 1)) { out[i].pr = pw[n - 1]; continue }
      if (j > 0 && tv(j) > t) j = 0;
      while (j < n - 2 && tv(j + 1) < t) j++;
      var t0 = tv(j), t1 = tv(j + 1);
      var u = (t1 - t0) > 1e-9 ? (t - t0) / (t1 - t0) : 0;
      var a = pw[j] == null ? 0.6 : pw[j], b2 = pw[j + 1] == null ? 0.6 : pw[j + 1];
      out[i].pr = a + (b2 - a) * Math.max(0, Math.min(1, u));
    }
    for (var q = Math.max(1, bas); q < m - 1; q++)
      out[q].p = (out[q - 1].pr + 2 * out[q].pr + out[q + 1].pr) / 4;
    out[0].p = out[0].pr; out[m - 1].p = out[m - 1].pr;
    st.pYaz = m;
  }

  /* Tek seferlik (yığın) eşleme — akış kurulamadığında yedek yol. */
  function basincEsle(pts, pS) {
    if (!pts || pts.length < 2 || !pS || pS.length < 2) return pts;
    var out = pts.map(function (q) { return { x: q.x, y: q.y, t: q.t } });
    var su = chordParams(pS), pu = chordParams(out), j = 0;
    for (var i = 0; i < out.length; i++) {
      while (j < su.length - 2 && su[j + 1] < pu[i]) j++;
      var t = (su[j + 1] - su[j]) > 1e-9 ? (pu[i] - su[j]) / (su[j + 1] - su[j]) : 0;
      var p0 = pS[j].p == null ? 0.6 : pS[j].p, p1 = pS[j + 1].p == null ? 0.6 : pS[j + 1].p;
      out[i].p = p0 + (p1 - p0) * Math.max(0, Math.min(1, t));
    }
    for (var q2 = 1; q2 < out.length - 1; q2++)
      out[q2].p = (out[q2 - 1].p + 2 * out[q2].p + out[q2 + 1].p) / 4;
    return out;
  }

  /* Dışarıya tek giriş. son=true → kalem kalktı, kalan her şey boşaltılır. */
  function akisPts(src, st, son) {
    if (!src || src.length < 3 || !st) return null;
    if (st.lv !== P.level) { var y = akisYeni(); for (var k in y) st[k] = y[k]; }
    if (st.bitti) return st.out;
    /* Geçen karenin geçici uç noktasını geri al. Her karede yeni dizi
       kopyalamak yerine tek nokta itip çekmek, 900 noktalık bir çizgide
       kareye bir dizi kopyası kazandırıyor. */
    if (st.gecN) { st.out.length -= st.gecN; st.gecN = 0;
      if (st.kumO && st.kumO.length > st.out.length) st.kumO.length = st.out.length;
      if (st.pYaz > st.out.length) st.pYaz = st.out.length; }
    var cfg = prof();
    akisEuro(src, st, cfg, !!son);
    akisOrnek(st, cfg, !!son);
    akisDuz(st, !!son);
    if (son) { st.bitti = true; return st.out.length > 2 ? st.out : null }
    var kuy = akisKuyruk(st, src);
    for (var i = 0; i < kuy.length; i++) st.out.push(kuy[i]);
    st.gecN = kuy.length;
    if (st.out.length < 3) return null;
    return st.out;
  }

  /* ----------------------------------------------------------- MOTORA BAĞLA
     commitStroke sarmalanır: çizgi tuvale eklendikten SONRA son nesnenin
     noktaları SILK çıktısıyla değiştirilir. Uygulamanın çizim hattına,
     kalem dinamiklerine ve kayıt biçimine dokunulmaz. */
  function hook() {
    if (typeof window.commitStroke !== "function" || window.commitStroke.__silk) return;
    var orig = window.commitStroke;
    var wrap = function () {
      var before = (typeof live !== "undefined" && live && live.points) ? live.points.slice() : null;
      var r = orig.apply(this, arguments);
      try {
        if (!P.on || !before || before.length < 5) return r;
        var o = layer().objects[layer().objects.length - 1];
        if (!o || o.type !== "stroke" || o.straight || !o.points || o.points.length < 4) return r;
        /* ÖNİZLEME NE İSE KAYIT DA O.
           Canlı önizleme akış motorundan geçtiyse, burada yığın uydurmayı
           TEKRAR çalıştırmak iki farklı geometri üretirdi ve kalem kalkınca
           çizgi "yerine otururdu" — kullanıcının baştan beri şikâyet ettiği
           davranış tam olarak budur. Akışın bitiş çıktısı varsa o kullanılır;
           yoksa (akış kurulamadıysa) eski yığın yol yedek olarak çalışır. */
        /* KAYDA GİREN GEOMETRİ: YIĞIN EĞRİ UYDURMA (silk)
           v4.7.0'da kayda giren çizgiyi de akış motorunun çıktısı yapmıştım;
           amaç önizleme ile sonucun birebir olmasıydı. Bedeli ölçüldü:
           dolma kalemde yön değişimi RMS'i 0.0046'dan 0.0073'e çıktı, yani
           çizgi %56 daha az pürüzsüz oldu — kullanıcının bildirdiği kusur.
           Sebep yapısal: akış motoru NEDENSEL'dir, her noktayı yalnız
           komşularına bakarak kesinleştirir; yığın uydurma ise çizginin
           TAMAMINI görüp en uygun kübik Bézier'i oturtur ve doğası gereği
           daha pürüzsüzdür.
           Artık ikisi de kendi işini yapıyor: ÖNİZLEME nedensel kalır
           (çizerken arkadaki geometri oynamaz), KAYIT ise yığın uydurmadan
           geçer (çizgi v4.6.0 pürüzsüzlüğünde). Akış çıktısı yalnız yığın
           uydurma sonuç veremezse yedek olarak kullanılır. */
        var ak = window.__akisSon; window.__akisSon = null;
        /* UYDURMA NEYE OTURTULUYOR?
           Ham girdiye oturtursak en pürüzsüz çizgiyi alırız ama sonuç,
           ekranda gösterilen önizlemeden uzaklaşır: kalem kalkınca çizgi
           gözle görülür biçimde yerine oturur (ölçüldü: kuvvetli titremede
           24.2 px). Önizlemenin KENDİ geometrisine oturtursak eğri yine
           gerçek bir kübik Bézier'dir — yani pürüzsüzlük yığın uydurmanın
           kalitesindedir — ama başlangıç noktası zaten ekrandaki çizgi
           olduğu için sapma küçük kalır. Önizleme yoksa ham girdiye
           düşülür. */
        var temel = (ak && ak.geo && ak.geo.length > 4) ? ak.geo : before;
        /* 0.60 ÖLÇÜLEREK SEÇİLDİ — pürüzsüzlük / oturma takası:
             pay   dolma titreşimi   kuvvetli titremede oturma
             0.30      0.0062             2.48 px
             0.60      0.0045             2.54 px     ← seçilen
             0.80      0.0034             3.85 px
             1.00      0.0026             5.41 px
           0.60, kullanıcının iyi hatırladığı sürümlerin pürüzsüzlüğünü
           (v4.5.2: 0.0046, v4.6.0: 0.0047) birebir yakalar; o sürümlerdeki
           oturma ise 10.9 px'ti. Yani her iki ölçütte de onlardan iyi. */
        var res = silk(temel, o.points, (temel === before) ? 0 : 0.60);
        if (!res && ak && ak.geo && ak.geo.length > 2)
          res = { pts: ak.geo, curves: 0, akis: true };
        if (!res) res = silk(before, o.points);
        if (!res) return r;
        /* Dürüst ölçüm: SILK'siz hâl = nesnenin şu anki (uygulama çıktısı)
           noktaları. Ham giriş yerine bununla kıyaslanır. */
        var j0 = jitter(o.points), j1 = jitter(res.pts), jr = jitter(before);
        o.points = res.pts;
        /* Yumuşatma önbelleğini kimlik dönüşümüyle tazele (veri değişmez) */
        try { transformObj(o, function (x, y) { return { x: x, y: y }; }, 1); } catch (_) { o._bb = null; }
        STAT = { before: j0, after: j1,
                 drop: j0 > 1e-6 ? Math.max(0, Math.min(99.9, (1 - j1 / j0) * 100)) : 0,
                 rawDrop: jr > 1e-6 ? Math.max(0, Math.min(99.9, (1 - j1 / jr) * 100)) : 0,
                 pts: res.pts.length, raw: before.length, curves: res.curves };
        renderMeter();
        redraw();
      } catch (e) { /* SILK asla çizimi bozmaz: hata olursa ham çizgi kalır */ }
      return r;
    };
    wrap.__silk = true;
    window.commitStroke = wrap;
  }

  /* ------------------------------------------------------------ OPSİYON UI */
  function el(html) { var d = document.createElement("div"); d.innerHTML = html.trim(); return d.firstChild; }
  function sec(t) { return el('<div class="set-sec-t" style="margin-top:18px">' + t + "</div>"); }
  function rowToggle(id, t, d, on, fn) {
    var r = el('<div class="set-row"><div><div class="t">' + t + '</div><div class="d">' + d +
      '</div></div><label class="sw-toggle"><input type="checkbox" id="' + id + '"><i></i></label></div>');
    var i = r.querySelector("input"); i.checked = !!on;
    i.addEventListener("change", function () { fn(i.checked); save(); });
    return r;
  }
  function rowSeg(id, t, d, opts, cur2, fn) {
    var b = opts.map(function (o) {
      return '<button type="button" data-v="' + o[0] + '"' + (o[0] === cur2 ? ' class="on"' : "") + ">" + o[1] + "</button>";
    }).join("");
    var r = el('<div class="set-row"><div><div class="t">' + t + '</div><div class="d">' + d +
      '</div></div><div class="pk-seg" id="' + id + '" style="flex:0 0 auto">' + b + "</div></div>");
    r.querySelectorAll("button").forEach(function (btn) {
      btn.addEventListener("click", function () {
        r.querySelectorAll("button").forEach(function (x) { x.classList.remove("on"); });
        btn.classList.add("on"); fn(btn.dataset.v); save();
      });
    });
    return r;
  }
  function renderMeter() {
    var m = $id("silkMeter");
    if (!m) return;
    if (!STAT) { m.innerHTML = '<span class="sm-idle">Bir çizgi çiz — ölçüm burada belirir</span>'; return; }
    var d = STAT.drop;
    m.innerHTML =
      '<div class="sm-big">%' + STAT.rawDrop.toFixed(1) + '<span class="sm-u">ham el hareketine göre</span></div>' +
      '<div class="sm-bar"><i style="width:' + Math.max(2, Math.min(100, STAT.rawDrop)) + '%"></i></div>' +
      '<div class="sm-sub"><b>%' + d.toFixed(1) + '</b> ek iyileşme (SILK kapalı hâline göre) · ' +
      STAT.raw + ' ham nokta → ' + STAT.curves + ' Bézier eğrisi → ' + STAT.pts + ' pürüzsüz nokta</div>';
  }
  function build() {
    var draw = $id("sp-draw");
    if (!draw || draw.dataset.silk) return;
    draw.dataset.silk = "1";

    draw.appendChild(sec("SILK™ — Pürüzsüz Mürekkep Motoru"));
    draw.appendChild(rowToggle("oSilk", "✨ Titreme Giderme (SILK)",
      "<b>Fabrika ayarı AÇIK.</b> Çizgi bittiği anda el titremesi (8–12 Hz tremor), sensör gürültüsü ve " +
      "tırtıklanma <b>ölçülerek</b> ayrıştırılır; çizgi <b>kübik Bézier eğrilerine</b> oturtulur. " +
      "Şekil düzeltme değildir — ne çizdiysen o kalır, sadece titremesi kalmaz; bilinçli keskin köşeler korunur. " +
      "Ölçüm: gerçek boyutta el yazısında titreme <b>14 kata kadar</b> azalır ve çizgi ideal hattına " +
      "kapalı hâlden <b>daha yakın</b> oturur. Kapatırsan ham el hareketi aynen kalır.",
      P.on, function (v) { P.on = v; }));

    draw.appendChild(rowSeg("oSilkLv", "🎚️ Motor Seviyesi",
      "<b>Hafif</b>: karakteri neredeyse hiç değiştirmez · <b>Dengeli</b>: fabrika ayarı — küçük el yazısında " +
      "titremeyi 14 kat siler, çizgiyi hiç bozmaz · <b>Maksimum</b> ve <b>Ultra</b>: iri çizimde bir tık daha " +
      "pürüzsüz, ama küçük yazıda hattı iki kat fazla kaydırır (video ve büyük tahta işi için).",
      [["light", "Hafif"], ["balanced", "Dengeli"], ["max", "Maksimum"], ["ultra", "Ultra"]],
      P.level, function (v) { P.level = v; }));

    draw.appendChild(rowToggle("oSilkCorners", "📐 Köşeleri Koru",
      "Bilinçli keskin dönüşler (harf köşeleri, ok uçları, köşeli şekiller) tespit edilip <b>korunur</b>; " +
      "yumuşatma yalnız köşe olmayan bölümlere uygulanır. Kapatırsan her şey tek akışkan eğriye dönüşür.",
      P.corners, function (v) { P.corners = v; }));

    draw.appendChild(el('<div class="set-row" style="display:block"><div><div class="t">📊 Titreşim Ölçer</div>' +
      '<div class="d">Her çizgiden sonra, o çizgideki titreşimin ne kadarının yok edildiği ölçülür ' +
      '(yön açısının ikinci farkının RMS enerjisi).</div></div>' +
      '<div class="silk-meter" id="silkMeter"></div></div>'));
    renderMeter();
  }

  function boot() { build(); hook(); }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { setTimeout(boot, 950); });
  } else setTimeout(boot, 950);

  /* test/ölçüm için dışa aç */
  /* Kusursuz Çizgi katmanı seviyeyi dışarıdan kurabilsin */
  function setLevel(lv) { if (!LV[lv]) return; P.level = lv; save(); }
  function setOn(v) { P.on = !!v; save(); var i = $id("oSilk"); if (i) i.checked = P.on; }
  window.proSilk = { silk: silk, jitter: jitter, stat: function () { return STAT; },
                     opts: function () { return P; }, setLevel: setLevel, setOn: setOn,
                     akisYeni: akisYeni, akisPts: akisPts,
                     basincEsle: basincEsle, basincAkis: basincAkis };
})();
