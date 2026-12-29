/* =============================================================================
 * Notis PRO — İZ MOTORU  ·  "SON SÖZ"
 *
 * Tek kural: EKRANA DÜŞEN MÜREKKEP SON HÂLİDİR. Gösterilen hiçbir nokta sonradan
 * yer değiştirmez, incelmez, silinmez; kalem kalkınca da düzeltme yapılmaz.
 *
 * Eski motor çizgiyi kalemin tam ucuna kadar gösteriyor, ama son 16-30 pikseli
 * her karede yeniden hesaplıyordu: uç titriyor, yazı göz önünde toparlanıyordu.
 * Artık düzeltme GÖSTERMEDEN önce biter. Bir örnek ancak ilerisinde yeterince
 * yol görününce (hızlı elde `sr` px, yavaş elde `tr` ms ve en az `sm` px, duran
 * elde DUR ms) kesinleşir ve yalnız kesinleşen kısım çizilir. Aradaki birkaç
 * piksel görünmez: imleç figürü mürekkebin ucunda, aynı karede yürür
 * (bkz. pro-cursor.js · ucaTak).
 *
 * Her nokta, iki yanındaki yolla yerel bir ikinci derece eğriye oturtulur:
 * faz kayması yok, kavis küçülmesi yok. Eğri elin yolundan `tol` kadar saparsa
 * (harf köşesi, küçük halka) pencere küçülür; köşe köşe kalır.
 * ========================================================================== */
(function () {
  "use strict";

  var KEY = "notis_silk_opts";
  var VER = 3;
  var DEF = { on: true, level: "balanced", v: VER };
  var P = load();

  function load() {
    var o = {};
    try { o = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (_) {}
    if (!(o.v >= 2)) { o.on = true; o.level = o.level || "balanced"; }
    o.v = VER;
    var out = {}; for (var k in DEF) out[k] = (o[k] === undefined ? DEF[k] : o[k]);
    return out;
  }
  function save() { try { (window.notisLsSet || function (k, v) { localStorage.setItem(k, v); })(KEY, JSON.stringify(P)); } catch (_) {} }
  function $id(x) { return document.getElementById(x); }

  /* T, S: geriye bakılan en az süre (ms) ve yol (ekran px) · tol: izin verilen sapma
     sr, tr, sm: ileriye bakış; sr hızlı elde yol, tr+sm yavaş elde süre ve en az yol */
  var LV = {
    kapali:   { T: 7,  S: 2.4, tol: .45, sr: 1.6, tr: 6,  sm: 1.1 },
    light:    { T: 18, S: 10, tol: .55, sr: 5,  tr: 14, sm: 3 },
    balanced: { T: 32, S: 18, tol: .75, sr: 8,  tr: 24, sm: 6 },
    max:      { T: 44, S: 26, tol: .95, sr: 14, tr: 34, sm: 10 },
    ultra:    { T: 58, S: 34, tol: 1.2, sr: 22, tr: 46, sm: 15 }
  };
  var SUZ = [20, 15, 6, 1];               // son süzgeç: yedi noktalı, simetrik
  var ADIM = 1.1, ENCOK = 36, DUR = 90;  // örnek aralığı, geriye pencerenin üst sınırı (ekran px), duran el (ms)

  function yeni(o) {
    var z = 1; try { z = o.__zz || Math.max(.05, view.s || 1); } catch (_) {}
    var L = P.on ? (LV[P.level] || LV.balanced) : LV.kapali;
    var k = o.cp ? .8 + .9 * (o.cp.stab || 0) : .85 + .8 * (o.__sb != null ? o.__sb : S.stab || 0);   // kalemin kendi sabitleyicisi pencereyi genişletir
    if (!P.on) k = 1;
    var M = PEN_MODEL[o.tool];
    return { z: z, adim: ADIM / z, T: L.T * k, S: L.S * k / z, tol: L.tol / z, mx: ENCOK * Math.max(1, k) / z,
             sr: L.sr * k / z, tr: L.tr * k, sm: L.sm * k / z, uc: M && !o.cp ? Math.min(M.cap, o.size * 2.4) : 0,
             kw: 1 - Math.exp(-ADIM / z / Math.max(1.6 / z, o.size * .45)), e1: null, e2: 0,
             ri: 0, cur: null, acc: 0, h: [], g: [], out: [], don: 0, gos: 0, gs: 0, bitti: false };
  }

  /* 1) ham noktaları eşit aralıklı örneklere çevir — artımlı */
  function besle(st, R) {
    var h = st.h, i;
    if (!st.ri) { var r = R[0]; h.push({ x: r.x, y: r.y, t: r.t || 0, p: r.p == null ? .5 : r.p, s: 0 }); st.cur = h[0]; st.ri = 1; }
    for (i = st.ri; i < R.length; i++) {
      var a = st.cur, q = R[i], c = { x: q.x, y: q.y, t: q.t == null ? a.t + 4 : q.t, p: q.p == null ? .5 : q.p };
      var d = Math.hypot(c.x - a.x, c.y - a.y);
      if (d < 1e-6) { continue; }
      var gid = st.adim - st.acc, son = h[h.length - 1];
      while (gid <= d) {
        var u = gid / d;
        son = { x: a.x + (c.x - a.x) * u, y: a.y + (c.y - a.y) * u, t: a.t + (c.t - a.t) * u, p: a.p + (c.p - a.p) * u, s: son.s + st.adim };
        h.push(son); gid += st.adim;
      }
      st.acc = d - (gid - st.adim); st.cur = c;
    }
    st.ri = R.length;
  }
  /* kalemin tam yeri: yalnız el durunca ya da kalkınca örnek olur */
  function ucuEkle(st) {
    if (st.acc < st.adim * .08) return; var h = st.h, L = h[h.length - 1], e = st.cur;
    h.push({ x: e.x, y: e.y, t: e.t, p: e.p, s: L.s + st.acc }); st.acc = 0;
  }

  /* 2) i. örneğin ileri sınırı: kesinleşmesine yeten ilk örnek; yoksa -1 */
  function ileri(st, i) {
    var h = st.h, n = h.length, c = h[i], b = i;
    while (++b < n) {
      var q = h[b], s = q.s - c.s, t = q.t - c.t;
      if (s >= st.sr || (t >= st.tr && s >= st.sm) || t >= DUR) return b;
    }
    return -1;
  }
  /* i. örneği [geri, b] aralığıyla yerel eğriye oturt */
  var _x = 0, _y = 0;
  function oturt(st, i, b) {
    var h = st.h, c = h[i], a = i, S0 = st.S, T = st.T, mx = st.mx;
    while (a > 0 && (c.s - h[a - 1].s <= mx) && (c.s - h[a].s < S0 || c.t - h[a].t < T)) a--;
    for (var tur = 0; ; tur++) {
      var hl = c.s - h[a].s + st.adim, hr = h[b].s - c.s + st.adim;
      var s0 = 0, s1 = 0, s2 = 0, s3 = 0, s4 = 0, x0 = 0, x1 = 0, x2 = 0, y0 = 0, y1 = 0, y2 = 0, j, u, w, q;
      for (j = a; j <= b; j++) {
        q = h[j]; u = q.s - c.s; w = Math.abs(u) / (u < 0 ? hl : hr); w = 1 - w * w * w; w = w * w * w; u /= S0;
        var wu = w * u, wuu = wu * u, dx = q.x - c.x, dy = q.y - c.y;
        s0 += w; s1 += wu; s2 += wuu; s3 += wuu * u; s4 += wuu * u * u;
        x0 += w * dx; x1 += wu * dx; x2 += wuu * dx; y0 += w * dy; y1 += wu * dy; y2 += wuu * dy;
      }
      var A = s2 * s4 - s3 * s3, B = s2 * s3 - s1 * s4, C = s1 * s3 - s2 * s2, det = s0 * A + s1 * B + s2 * C;
      if (b - a < 3 || Math.abs(det) < 1e-9 * s0 * s0 * s0) { _x = c.x; _y = c.y; if (b - a >= 1 && s0 > 0 && a < i && b > i) { _x += x0 / s0; _y += y0 / s0; } break; }
      var ax = (x0 * A + x1 * B + x2 * C) / det, ay = (y0 * A + y1 * B + y2 * C) / det;
      /* sapma denetimi: birinci ve ikinci katsayılar yalnız burada gerekir */
      var DD = s0 * s4 - s2 * s2, E = s1 * s2 - s0 * s3, F = s0 * s2 - s1 * s1;
      var bx = (x0 * B + x1 * DD + x2 * E) / det, by = (y0 * B + y1 * DD + y2 * E) / det, cx = (x0 * C + x1 * E + x2 * F) / det, cy = (y0 * C + y1 * E + y2 * F) / det;
      var e = 0;
      for (j = a; j <= b; j++) { q = h[j]; u = (q.s - c.s) / S0; dx = c.x + ax + u * (bx + u * cx) - q.x; dy = c.y + ay + u * (by + u * cy) - q.y; e += dx * dx + dy * dy; }
      e = Math.sqrt(e / (b - a + 1));
      if (e <= st.tol || tur > 5 || b - a < 6) { _x = c.x + ax; _y = c.y + ay; break; }
      var kl = (c.s - h[a].s) * .74, kr = (h[b].s - c.s) * .74;
      while (a < i && c.s - h[a].s > kl) a++;
      while (b > i && h[b].s - c.s > kr) b--;
    }
  }

  /* 3) KALINLIK — hız ekran biriminde ve MUTLAK ölçülür, ileriye yalnız
     kesinleşme sınırına kadar bakılır; ardından yol boyunca süzülür. */
  function baski(st, o, i, enb) {
    var h = st.h, c = h[i], a = i, b = i, W = o.gb ? 14 : 42, Y = 3 / st.z;
    while (a > 0 && (c.t - h[a - 1].t < W || c.s - h[a].s < Y)) a--;
    while (b < enb && (h[b + 1].t - c.t < W || h[b].s - c.s < Y)) b++;
    if (o.gb) { var t = 0; for (var j = a; j <= b; j++) t += h[j].p; return t / (b - a + 1); }
    var dt = h[b].t - h[a].t, v = dt > 0 ? (h[b].s - h[a].s) * st.z / dt : 0, M = PEN_MODEL[o.tool];
    if (!M || o.cp) return .5;
    if (o.tool === "smart" || o.tool === "rgb") return Math.max(.36, .98 - .62 * v / (v + .55) * 1.35);
    return M.base + (1 - M.base) / (1 + Math.pow(v / .62, M.exp));
  }

  /* i. örneği kesinleştir: konum, kalınlık, baştaki incelme */
  function kesinle(st, o, i, b) {
    oturt(st, i, b); st.g[i] = { x: _x, y: _y };
    var r = baski(st, o, i, b); if (st.e1 == null) st.e1 = st.e2 = st.p0 != null ? st.p0 : r;
    st.e1 += (r - st.e1) * st.kw; st.e2 += (st.e1 - st.e2) * st.kw;
    var p = st.e2, u = st.uc && st.p0 == null ? st.h[i].s / st.uc : 1, M = PEN_MODEL[o.tool];
    if (u < 1) { var tm = ucKat(M, st.uc, o.size); p *= tm + (1 - tm) * u * (2 - u); }
    st.g[i].p = p;
  }
  /* Yuvarlama kayıttakinin aynısı ve BURADA yapılır: püskürtme gibi noktadan
     noktaya sayan dokular, kalem kalkınca yeniden dağılmaz. */
  function y3(v) { return Math.round(v * 1e3) / 1e3; }
  function y1(v) { return Math.round(v * 10) / 10; }
  /* 4) kesinleşen örnekleri çıktıya ekle: kısa simetrik süzgeç + aralara dört noktalı bölme */
  function ekle(st, son) {
    var g = st.g, h = st.h, out = st.out, n = g.length, i;
    for (i = st.gs; i < n - (son ? 0 : SUZ.length - 1); i++) {
      var q = g[i], m = { x: 0, y: 0 }, K = Math.min(i, n - 1 - i, SUZ.length - 1), tw = 0;
      for (var k = -K; k <= K; k++) { var w = SUZ[Math.abs(k)] * (K < SUZ.length - 1 ? 1 - Math.abs(k) / (K + 1) : 1); m.x += w * g[i + k].x; m.y += w * g[i + k].y; tw += w; }
      m.x /= tw; m.y /= tw;
      out[2 * i] = { x: y3(m.x), y: y3(m.y), t: y1(h[i].t), p: y3(q.p) };
    }
    var y0 = Math.max(0, st.gs - 2), ys = i; st.gs = i;
    for (i = y0; i < ys - 1; i++) if (!out[2 * i + 1]) {
      if (i + 2 >= ys && !son) break;
      var A = out[i ? 2 * i - 2 : 0], B = out[2 * i], C = out[2 * i + 2], E = out[i + 2 < ys ? 2 * i + 4 : 2 * i + 2];
      out[2 * i + 1] = { x: y3((-A.x + 9 * B.x + 9 * C.x - E.x) / 16), y: y3((-A.y + 9 * B.y + 9 * C.y - E.y) / 16), t: y1((B.t + C.t) / 2), p: y3((B.p + C.p) / 2) };
    }
    return son ? 2 * ys - 1 : Math.max(0, 2 * (ys - 2) + 1);      // gösterilebilir nokta sayısı
  }

  /* ÇİZERKEN — yalnız kesinleşmiş mürekkep. simdi: karenin saati (ms).
     Dönen: { pts, bekle } · bekle: kalem dursa da gelecek karede gösterilecek var. */
  function canli(o, simdi) {
    var R = o.points; if (!R || !R.length) return { pts: [], bekle: false };
    var st = o.__iz || (o.__iz = yeni(o)); if (st.bitti) return { pts: st.out, bekle: false };
    besle(st, R);
    var h = st.h, n, i, b, durgun = simdi != null && simdi - st.cur.t >= DUR;
    if (durgun) ucuEkle(st); n = h.length;
    for (i = st.don; i < n; i++) {
      b = ileri(st, i); if (b < 0) { if (simdi == null || simdi - h[i].t < DUR) break; b = n - 1; }
      kesinle(st, o, i, b);
    }
    st.don = i;
    var N = ekle(st, false), bitik = durgun && st.don >= n;
    if (bitik) N = Math.max(N, ekle(st, true));
    if (N > st.gos) st.gos = N;
    st.goss = st.gos ? h[Math.min(n - 1, st.gos >> 1)].s : 0;
    if (bitik) st.dg = st.gos;                          // el durdu: çizgi kalemin tam yerine kadar kapandı
    /* Bekleyince beliren nokta, ilk mürekkep kesinleşene kadar ekranda kalır. */
    if (!st.gos && st.p0 != null) return { pts: [{ x: R[0].x, y: R[0].y, p: st.p0, t: R[0].t }], bekle: !bitik };
    return { pts: st.out.slice(0, st.gos), bekle: !bitik, acik: !bitik && st.gos - (st.dg || 0) > 8 };
  }

  /* Kalem kâğıda değdi, henüz kıpırdamadı: el durunca nokta belirir. Çizgi
     buradan sürerse başı o noktadan ince olmaz (baştaki incelme kapanır). */
  function nokta(o, simdi) {
    var R = o.points, e = R[R.length - 1]; if (simdi - e.t < DUR) return { pts: [], bekle: true };
    var st = o.__iz || (o.__iz = yeni(o)), M = PEN_MODEL[o.tool];
    if (st.p0 == null) st.p0 = o.gb ? e.p : !M || o.cp ? .5 : o.tool === "smart" || o.tool === "rgb" ? .98 : 1;
    return { pts: [{ x: R[0].x, y: R[0].y, p: st.p0, t: R[0].t }], bekle: false };
  }

  /* KAYIT ve ÖNİZLEME — tamamı. Gösterilmiş kısım aynen kalır; kalemin kalktığı yere
     kadarki son birkaç piksel eklenir ve incelme YALNIZ orada olur. */
  function iz(o, son) {
    var R = o.points; if (!R || !R.length) return R;
    var st = o.__iz || (o.__iz = yeni(o)); if (st.bitti) return st.out;
    if (!son) return canli(o, null).pts;
    besle(st, R); ucuEkle(st);
    var h = st.h, n = h.length, i, b, out = st.out;
    if (n < 2) return R.length > 1 ? R.slice(0, 2) : R;
    for (i = st.don; i < n; i++) { b = ileri(st, i); kesinle(st, o, i, b < 0 ? n - 1 : b); }
    st.don = n; ekle(st, true); out.length = 2 * n - 1;
    var T = h[n - 1].s, g0 = st.goss || 0, kal = T - g0, uc = Math.min(st.uc, kal, T * .5), M = PEN_MODEL[o.tool];
    o.__kal = kal;
    if (uc > 0) { var tm = ucKat(M, uc, o.size);
      for (i = out.length - 1; i >= 0; i--) { var s = i & 1 ? (h[i >> 1].s + h[(i >> 1) + 1].s) / 2 : h[i >> 1].s, u = (T - s) / uc; if (u >= 1) break; out[i].p *= tm + (1 - tm) * u * (2 - u); } }
    st.bitti = true;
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
  function build() {
    var draw = $id("sp-draw");
    if (!draw || draw.dataset.silk) return;
    draw.dataset.silk = "1";
    draw.appendChild(sec("Pürüzsüz çizgi"));
    draw.appendChild(rowToggle("oSilk", "Pürüzsüz çizgi", "", P.on, function (v) { P.on = v; }));
    draw.appendChild(rowSeg("oSilkLv", "Pürüzsüzlük düzeyi", "",
      [["light", "Hafif"], ["balanced", "Dengeli"], ["max", "Maksimum"], ["ultra", "Ultra"]],
      P.level, function (v) { P.level = v; }));
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { setTimeout(build, 950); });
  } else setTimeout(build, 950);

  /* Kusursuz Çizgi katmanı seviyeyi dışarıdan kurabilsin */
  function setLevel(lv) { if (!LV[lv]) return; P.level = lv; save(); }
  function setOn(v) { P.on = !!v; save(); var i = $id("oSilk"); if (i) i.checked = P.on; }
  window.proSilk = { iz: iz, canli: canli, nokta: nokta, jitter: jitter, opts: function () { return P; }, setLevel: setLevel, setOn: setOn, LV: LV };
})();
