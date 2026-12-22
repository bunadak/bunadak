/* =============================================================================
 * Notis PRO — İZ MOTORU  (kalemin çizdiği yol → ekrandaki mürekkep)
 *
 * Üç söz verir ve üçü de yapıdan gelir, ayardan değil:
 *
 *   1) GECİKME YOK — mürekkep kalemin tam altında biter. Eski motor titremeyi
 *      One-Euro süzgeciyle siliyordu; süzgeç geçmişe ağırlık verdiği için
 *      gövde kalemin 12-24 px GERİSİNDE kalıyor, arası düz bir parçayla
 *      kapatılıyordu. Harfler de o ölçüde küçülüyordu (2,2 px'e kadar).
 *      Burada her nokta, iki yanındaki noktalarla birlikte yerel bir eğriye
 *      (ikinci derece, en küçük kareler) oturtulur: simetrik olduğu için faz
 *      kayması, eğriliği taşıdığı için kavis küçülmesi yoktur.
 *
 *   2) GERİDE OYNAMA YOK — bir noktanın penceresi dolduğu an (en çok ~30 ms)
 *      konumu ve kalınlığı DONAR; sonra hiçbir şey onu değiştiremez.
 *
 *   3) KALKIŞTA DÜZELTME YOK — kaydedilen çizgi, son karede görünen çizginin
 *      kendisidir. Kalem kalkınca ayrıca bir işlem çalışmaz.
 *
 * Pencere kendini daraltır: yerel eğri elin yolundan `tol` kadar saparsa (harf
 * köşesi, küçük halka) pencere küçülür; köşe köşe kalır, kavis yerinde durur.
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

  /* T: iki yana bakılan süre (ms) · S: iki yana en az yol (ekran px)
     tol: yerel eğrinin elden izin verilen ortalama sapması (ekran px) */
  var LV = {
    kapali:   { T: 7,  S: 2.4, tol: .45 },
    light:    { T: 18, S: 8,  tol: .55 },
    balanced: { T: 32, S: 16, tol: .75 },
    max:      { T: 44, S: 22, tol: .95 },
    ultra:    { T: 58, S: 28, tol: 1.2 }
  };
  var ADIM = 1.1, ENCOK = 34;            // örnek aralığı ve pencerenin üst sınırı (ekran px)

  function yeni(o) {
    var z = 1; try { z = o.__zz || Math.max(.05, view.s || 1); } catch (_) {}
    var L = P.on ? (LV[P.level] || LV.balanced) : LV.kapali;
    var k = o.cp ? .8 + .9 * (o.cp.stab || 0) : .85 + .8 * (o.__sb != null ? o.__sb : S.stab || 0);   // kalemin kendi sabitleyicisi pencereyi genişletir
    if (!P.on) k = 1;
    return { z: z, adim: ADIM / z, T: L.T * k, S: L.S * k / z, tol: L.tol / z, mx: ENCOK * Math.max(1, k) / z,
             ri: 0, cur: null, acc: 0, h: [], g: [], b: [], out: [], don: 0, pdon: 0, uc: 0, gec: 0, bitti: false };
  }

  /* 1) ham noktaları eşit aralıklı örneklere çevir — artımlı */
  function besle(st, R) {
    var h = st.h, i;
    if (st.gec) { h.length -= st.gec; st.gec = 0; }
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
    /* kalemin şu anki yeri: her karede yenilenen tek örnek */
    if (st.acc > st.adim * .08) { var L = h[h.length - 1], e = st.cur; h.push({ x: e.x, y: e.y, t: e.t, p: e.p, s: L.s + st.acc }); st.gec = 1; }
  }

  /* 2) i. örneği komşularıyla yerel eğriye oturt. Dönen: pencere doldu mu */
  var _x = 0, _y = 0;
  function oturt(st, i) {
    var h = st.h, n = h.length, c = h[i], a = i, b = i, S0 = st.S, T = st.T, mx = st.mx;
    while (a > 0 && (c.s - h[a - 1].s <= mx) && (c.s - h[a].s < S0 || c.t - h[a].t < T)) a--;
    while (b < n - 1 && (h[b + 1].s - c.s <= mx) && (h[b].s - c.s < S0 || h[b].t - c.t < T)) b++;
    var dolu = b < n - 1 - st.gec;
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
      var D = s0 * s4 - s2 * s2, E = s1 * s2 - s0 * s3, F = s0 * s2 - s1 * s1;
      var bx = (x0 * B + x1 * D + x2 * E) / det, by = (y0 * B + y1 * D + y2 * E) / det, cx = (x0 * C + x1 * E + x2 * F) / det, cy = (y0 * C + y1 * E + y2 * F) / det;
      var e = 0;
      for (j = a; j <= b; j++) { q = h[j]; u = (q.s - c.s) / S0; dx = c.x + ax + u * (bx + u * cx) - q.x; dy = c.y + ay + u * (by + u * cy) - q.y; e += dx * dx + dy * dy; }
      e = Math.sqrt(e / (b - a + 1));
      if (e <= st.tol || tur > 5 || b - a < 6) { _x = c.x + ax; _y = c.y + ay; break; }
      var kl = (c.s - h[a].s) * .74, kr = (h[b].s - c.s) * .74;
      while (a < i && c.s - h[a].s > kl) a++;
      while (b > i && h[b].s - c.s > kr) b--;
    }
    return dolu;
  }

  /* 3) KALINLIK — hız ekran biriminde ve MUTLAK ölçülür. Eskiden çizginin
     kendi ortanca hızına bölünüyordu: çizgi uzadıkça ortanca, onunla da
     geride kalan kalınlık değişiyordu. */
  function baski(st, o, i) {
    var h = st.h, n = h.length, c = h[i], a = i, b = i, W = o.gb ? 14 : 42, Y = 3 / st.z;
    while (a > 0 && (c.t - h[a - 1].t < W || c.s - h[a].s < Y)) a--;
    while (b < n - 1 && (h[b + 1].t - c.t < W || h[b].s - c.s < Y)) b++;
    c.k = b < n - 1 - st.gec;
    if (o.gb) { var t = 0; for (var j = a; j <= b; j++) t += h[j].p; return t / (b - a + 1); }
    var dt = h[b].t - h[a].t, v = dt > 0 ? (h[b].s - h[a].s) * st.z / dt : 0, M = PEN_MODEL[o.tool];
    if (!M || o.cp) return .5;
    if (o.tool === "smart" || o.tool === "rgb") return Math.max(.36, .98 - .62 * v / (v + .55) * 1.35);
    return M.base + (1 - M.base) / (1 + Math.pow(v / .62, M.exp));
  }

  /* DIŞA TEK GİRİŞ — o.points: ham el yolu. Dönen dizi motorun kendi dizisidir. */
  function iz(o, son) {
    var R = o.points; if (!R || !R.length) return R;
    var st = o.__iz || (o.__iz = yeni(o)); if (st.bitti) return st.out;
    besle(st, R);
    var h = st.h, g = st.g, b = st.b, out = st.out, n = h.length, i;
    if (n < 2) return R.length > 1 ? R.slice(0, 2) : R;
    var ilk = st.don, art = true;
    g.length = n;
    for (i = ilk; i < n; i++) { var d = oturt(st, i); g[i] = { x: _x, y: _y, t: h[i].t }; if (art && d) st.don = i + 1; else art = false; }
    /* tek geçişlik üç noktalı süzgeç: pencere değişimlerinin dikişini alır */
    var b0 = Math.max(0, ilk - 1); b.length = n;
    for (i = b0; i < n; i++) {
      var q = g[i];
      if (i && i < n - 1) { var q0 = g[i - 1], q2 = g[i + 1]; b[i] = { x: (q0.x + 2 * q.x + q2.x) / 4, y: (q0.y + 2 * q.y + q2.y) / 4, t: q.t }; }
      else b[i] = { x: q.x, y: q.y, t: q.t };
    }
    var pi = st.pdon, pa = true;
    for (i = pi; i < n; i++) { h[i].pr = baski(st, o, i); if (pa && h[i].k) st.pdon = i + 1; else pa = false; }
    /* ara noktalar: dört noktalı, eğriyi olduğu gibi sürdüren bölme */
    var k0 = Math.max(0, b0 - 2); out.length = 2 * n - 1;
    for (i = k0; i < n; i++) {
      out[2 * i] = b[i];
      if (i < n - 1) { var A = b[i ? i - 1 : 0], B = b[i], C = b[i + 1], E = b[i + 2 < n ? i + 2 : n - 1];
        out[2 * i + 1] = { x: (-A.x + 9 * B.x + 9 * C.x - E.x) / 16, y: (-A.y + 9 * B.y + 9 * C.y - E.y) / 16, t: (B.t + C.t) / 2 }; }
    }
    /* uçlar: kalemin ucu gibi kısa ve sabit boylu; gövdeye dokunmaz */
    var M = PEN_MODEL[o.tool], T = h[n - 1].s, uc = 0, tm = 1;
    if (M && !o.cp) { uc = Math.min(M.cap, o.size * 2.4, T * .3); tm = ucKat(M, uc, o.size); }
    var bas = uc !== st.uc ? 0 : Math.max(0, Math.min(pi, k0, st.ucBas == null ? 0 : st.ucBas) - 2);
    st.uc = uc; st.ucBas = n;
    for (i = bas; i < n; i++) {
      var s = h[i].s, e = Math.min(s, T - s), pr = i && i < n - 1 ? (h[i - 1].pr + 2 * h[i].pr + h[i + 1].pr) / 4 : h[i].pr;
      if (T - s < uc * 1.2 + st.adim * 2 && i < st.ucBas) st.ucBas = i;
      out[2 * i].p = uc && e < uc ? pr * (tm + (1 - tm) * e / uc) : pr;
      if (i > bas || i) out[2 * i - 1].p = ((out[2 * i - 2].p == null ? pr : out[2 * i - 2].p) + out[2 * i].p) / 2;
    }
    if (son) st.bitti = true;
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
  window.proSilk = { iz: iz, jitter: jitter, opts: function () { return P; }, setLevel: setLevel, setOn: setOn, LV: LV };
})();
