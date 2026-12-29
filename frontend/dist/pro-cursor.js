/* =============================================================================
 * Notis PRO — İMLEÇ STÜDYOSU (opsiyon)
 *
 * Çizim yaparken fare okunun yerine gerçek bir KALEM FİGÜRÜ gösterir.
 * Tamamen opsiyoneldir: kapalıyken uygulama birebir eski davranışını sürdürür.
 *
 * Özellikler
 *   • 9 figür: Tükenmez · Dolma Kalem · Fırça · Kurşun Kalem · Marker ·
 *     İnce Uç · Tebeşir · Stylus · Nişangâh — her biri kart olarak önizlenir
 *   • Boyut kaydırıcısı (18–64 px)
 *   • Kalem rengini izleme: imlecin mürekkebi seçili renge boyanır
 *   • Koyu zemin kontürü: her arka planda net görünür
 *   • Uç halkası: kalemin gerçek kalınlığını ve tam temas noktasını gösterir
 *   • Araca duyarlı: silgi/metin/seçim/cetvel araçlarında kendi imleci
 *
 * Uygulamanın imleç yönetimine karışmaz: kaydırma (Space / El aracı) sırasında
 * kendini devre dışı bırakır, uygulama ne ayarladıysa o görünür.
 * ========================================================================== */
(function () {
  "use strict";

  var KEY = "notis_cursor_opts";
  var DEF = {
    fig: "fine",       // off·pen·fountain·brush·pencil·marker·fine·chalk·stylus·cross
                       /* Fabrika ayarı artık "İnce Uç": çizim aracındayken
                          fare oku görmek bir çizim uygulamasında yanlıştı.
                          İnce uç, tuvali kapatmayan en küçük figürdür ve
                          uç halkasıyla birlikte gerçek kalınlığı gösterir. */
    size: 20,          // 18–64 px — fabrika 20: tuvali kapatmayan,
                       //   uç noktasını net gösteren ölçü
    follow: true,      // kalem rengini izle
    outline: true,     // koyu zeminde görünürlük kontürü
    ring: true,        // uç halkası (gerçek kalınlık)
    smart: true        // araca duyarlı (silgi/metin/seçim kendi imleci)
  };
  var P = load();
  var lastKey = "";

  function load() {
    var o = {};
    try { o = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (_) {}
    var out = {};
    for (var k in DEF) out[k] = (o[k] === undefined ? DEF[k] : o[k]);
    return out;
  }
  function save() { try { (window.notisLsSet || function (k, v) { localStorage.setItem(k, v); })(KEY, JSON.stringify(P)); } catch (_) {} }
  function $id(x) { return document.getElementById(x); }

  /* ------------------------------------------------------------- FİGÜRLER
   * Her figür DİK çizilir (uç orijinde, gövde yukarı) ve tek bir döndürme ile
   * 45°'ye oturtulur. Böylece simetri matematiksel olarak garanti altındadır —
   * elle çizilmiş eğrilik/yamukluk olamaz. Uç, hotspot ile birebir çakışır.
   * ------------------------------------------------------------------------ */
  var TIP = { x: 3.5, y: 28.5 };
  function G(inner) { return '<g transform="translate(3.5 28.5) rotate(45)">' + inner + "</g>"; }

  /* TEK TASARIM AİLESİ. Her figür parçalardan kurulur; dış çizgi parçaların
     TOPLAM silüetine bir kez çizilir. Eskiden her parçanın kendi beyaz
     konturu vardı ve küçük boyda figür beyaz çizgilere bölünüyordu.
     Gövdeler silindir gibi ışıklanır: solda parlama, sağda gölge. */
  var MAT = { grafit: "#2C323E", inci: "#EEF0F5", altin: "#D8B26A", celik: "#B4BCCB", ceviz: "#8B5E3C", gece: "#171B24" };
  var _no = 0;
  function karis(a, b, t) {
    function k(h) { h = h.replace("#", ""); if (h.length === 3) h = h.replace(/./g, "$&$&"); return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16) || 0; }); }
    var x = k(a), y = k(b);
    return "#" + x.map(function (v, i) { return Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0"); }).join("");
  }
  function sg(y0, w0, y1, w1) { return "M" + -w0 + " " + y0 + "H" + w0 + "L" + w1 + " " + y1 + "H" + -w1 + "Z"; }
  function bas(y0, w, y1, r) {                         // üstü yuvarlak gövde
    r = r == null ? w : r;
    return "M" + -w + " " + y0 + "H" + w + "V" + (y1 + r) + "Q" + w + " " + y1 + " " + (w - r) + " " + y1 + "H" + (r - w) + "Q" + -w + " " + y1 + " " + -w + " " + (y1 + r) + "Z";
  }
  /* her figür: { p: [[yol, malzeme, düz mü]], u: üstüne çizilen ince ayrıntılar } */
  function parcalar(fig, ink) {
    var M = MAT, K = "#0D1017";
    function cz(d, c, w, o) { return '<path d="' + d + '" stroke="' + c + '" stroke-width="' + w + '" fill="none" stroke-linecap="round" opacity="' + (o || 1) + '"/>'; }
    switch (fig) {
      case "pen": return { p: [[bas(-29, 1.3, -32.4, .8), M.celik], [bas(-12.5, 2.7, -30, 1.6), M.grafit], [sg(-12.5, 2.7, -10.6, 2.7), ink], [sg(-10.6, 2.6, -2, .85), M.celik], [sg(-2, .8, 0, .25), ink, 1]], u: cz("M2.7 -27.5V-20", M.altin, 1.1) };
      case "fountain": return { p: [[bas(-13.4, 3, -32, 2.4), M.gece], [sg(-13.4, 3, -11.8, 2.8), M.altin], ["M-2.5 -11.800H2.500Q2.700 -5.600 0 0Q-2.700 -5.600 -2.500 -11.800Z", M.altin]], u: cz("M0 -8V-1.6", K, .7, .75) + '<circle cx="0" cy="-8.4" r=".85" fill="' + K + '" opacity=".75"/>' + cz("M-3 -24.500H3", M.altin, .9) + '<path d="M-.9 -2.300Q0 -1.700 .9 -2.300L0 0Z" fill="' + ink + '"/>' };
      case "calig": return { p: [[bas(-13.6, 2.7, -32, 1.2), M.grafit], [sg(-13.6, 2.9, -11.9, 2.9), M.altin], ["M-2.300 -11.900H2.300L3.300 -3.300L-1.500 0Z", M.celik]], u: cz("M.3 -10V-4.500", K, .7, .55) + cz("M-1.4 -.3L3.100 -3.400", ink, 1.7) };
      case "brush": return { p: [["M-2.400 -17.500H2.400Q2.700 -25 .9 -33.200Q0 -34 -.9 -33.200Q-2.700 -25 -2.400 -17.500Z", M.ceviz], [sg(-17.5, 2.4, -11.8, 2.9), M.altin], ["M-2.900 -11.800H2.900Q3.700 -5.500 0 0Q-3.700 -5.500 -2.900 -11.800Z", ink]], u: cz("M-2.700 -15.600H2.700M-2.800 -13.700H2.800", K, .5, .4) };
      case "water": return { p: [[bas(-15.6, 2.9, -32, 2.2), "#BFE3F2"], [sg(-15.6, 2.9, -12.6, 2.4), M.grafit], ["M-2.200 -12.600H2.200Q3.600 -7 1.100 -2.200Q.5 -.8 0 0Q-.5 -.8 -1.100 -2.200Q-3.600 -7 -2.200 -12.600Z", ink]], u: '<rect x="-1.900" y="-26" width="3.800" height="9.400" rx="1.500" fill="' + ink + '" opacity=".45"/>' };
      case "pencil": return { p: [[bas(-28.4, 2.5, -31.6, 1.2), ink], [sg(-28.4, 2.7, -26, 2.7), M.altin], [sg(-26, 2.7, -9, 2.7), M.grafit], [sg(-9, 2.7, -3, .95), "#E9CFA4"], [sg(-3, .95, 0, .15), ink, 1]], u: cz("M-.95 -25.500V-9.600M.95 -25.500V-9.600", K, .5, .55) };
      case "tech": return { p: [[bas(-30, 1.2, -32.8, .6), M.celik], [bas(-19.5, 2.3, -30.4, .8), M.grafit], [sg(-19.5, 2.6, -11.6, 2.6), M.celik], [sg(-11.6, 2.3, -5.4, .7), M.altin], [sg(-5.4, .5, 0, .4), ink, 1]], u: cz("M-2.500 -17.900H2.500M-2.500 -16.300H2.500M-2.500 -14.700H2.500M-2.500 -13.100H2.500", K, .6, .5) };
      case "marker": return { p: [[bas(-14, 3.9, -31, 1.6), M.inci], [sg(-14, 3.9, -10.4, 3.9), ink], [sg(-10.4, 3.4, -7.4, 2.5), M.grafit], ["M-2 -7.400H2.300V-1.900L-1.200 0H-2Z", ink]], u: cz("M-3.900 -25.500H3.900", ink, 1.3) };
      case "felt": return { p: [[bas(-13, 3.5, -31.4, 3.2), ink], [sg(-13, 3.5, -10, 3), M.gece], ["M-2.400 -10H2.400Q2.500 -3 0 0Q-2.500 -3 -2.400 -10Z", ink]], u: cz("M-3.500 -23H3.500", M.inci, 1.2, .9) };
      case "fine": return { p: [[bas(-18.5, 2.3, -32, 1.8), M.grafit], [sg(-18.5, 2.3, -17, 2.3), ink], [sg(-17, 2.3, -11, 2.3), M.grafit], [sg(-11, 2.2, -4, .75), M.celik], [sg(-4, .5, 0, .4), ink, 1]], u: cz("M-2.200 -15.400H2.200M-2.200 -13.900H2.200M-2.200 -12.400H2.200", K, .55, .6) };
      case "stylus": return { p: [[bas(-8.6, 2.5, -32.6, 2.3), "#F6F7FA"], [sg(-8.6, 2.5, -1.9, .9), "#E4E7EE"], [sg(-1.9, .9, 0, .3), ink, 1]], u: cz("M-2.500 -26.600H2.500", M.celik, .8) + cz("M-2.400 -8.600H2.400", "#9AA3B5", .5) };
      case "chalk": return { p: [["M-3.200 -2.600L-2.900 -23.400Q0 -25.200 2.900 -23.400L3.200 -3.200Q1.500 .3 0 0Q-2 .2 -3.200 -2.600Z", "#F4F1E8"]], u: '<path d="M-3.200 -2.600Q0 -4.400 3.200 -3.200Q1.500 .3 0 0Q-2 .2 -3.200 -2.600Z" fill="' + ink + '"/>' + cz("M-1 -20V-14M1 -11V-7.500", "#B9B3A2", .6, .7) };
      case "pastel": return { p: [["M-3 -4.200V-26.500Q0 -28.200 3 -26.500V-4.200Q1.600 0 0 0Q-1.600 0 -3 -4.200Z", ink], [sg(-22.5, 3.2, -9.5, 3.2), "#EFE7D6"]], u: cz("M-3.100 -20.400H3.100M-3.100 -11.600H3.100", M.altin, .8) };
      case "charcoal": return { p: [["M-2.700 -2.800L-3 -24.800L-.6 -27.600L2.500 -26L2.900 -4.200L1.100 -.7L0 0Z", "#26272C"]], u: cz("M-1.500 -23L-1.300 -7M1.100 -22L1.400 -13", "#6C6E78", .7, .8) + '<path d="M-2.700 -2.800L2.900 -4.200L1.100 -.7L0 0Z" fill="' + ink + '"/>' };
      case "airbrush": return { p: [[bas(-26, 1.7, -33, 1.2), M.celik], [sg(-26, 2.6, -13.6, 2.6), M.grafit], ["M2.600 -21.500H4.200L6.400 -24.800H7.200V-18.300H6.400L4.200 -19.200H2.600Z", M.altin], [sg(-13.6, 2.4, -7.4, .8), M.celik]], u: [[0, -4.8, .75, 1], [-1.6, -2.7, .65, .8], [1.5, -2.5, .6, .8], [0, 0, .7, 1], [-2.6, -.3, .5, .55], [2.5, 0, .5, .55]].map(function (q) { return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="' + q[2] + '" fill="' + ink + '" opacity="' + q[3] + '"/>'; }).join("") };
      case "eraser": return { p: [[bas(-9.5, 3.7, -27, 1.5), M.inci], [sg(-15, 3.7, -9.5, 3.7), M.grafit], ["M-3.700 -9.500H3.700V-1.200Q3.700 .4 2.200 .4H-2.200Q-3.700 .4 -3.700 -1.200Z", "#FF9C94"]], u: "" };
    }
    return null;
  }
  function body(fig, ink, edge, kart) {
    var n = "i" + (++_no) + "_", W = "#FFFFFF", B = "#05070C";
    if (fig === "dot") return '<g transform="translate(' + (kart ? "16 16) scale(2.6)" : TIP.x + " " + TIP.y + ")") + '">' +
      '<circle r="2.500" fill="none" stroke="' + edge + '" stroke-width="2.600"/><circle r="2.500" fill="none" stroke="' + ink + '" stroke-width="1.200"/>' +
      '<circle r=".9" fill="' + ink + '" stroke="' + edge + '" stroke-width=".5"/></g>';
    if (fig === "cross") {
      var y = "M16 4V11.500M16 20.500V28M4 16H11.500M20.500 16H28";
      return '<path d="' + y + '" stroke="' + edge + '" stroke-width="3.200" stroke-linecap="round"/><circle cx="16" cy="16" r="7.200" fill="none" stroke="' + edge + '" stroke-width="2.600"/>' +
        '<path d="' + y + '" stroke="' + ink + '" stroke-width="1.500" stroke-linecap="round"/><circle cx="16" cy="16" r="7.200" fill="none" stroke="' + ink + '" stroke-width="1"/>' +
        '<circle cx="16" cy="16" r="1.500" fill="' + ink + '" stroke="' + edge + '" stroke-width=".9"/>';
    }
    var F = parcalar(fig, ink); if (!F) return "";
    var d = "", ic = "", hep = "";
    F.p.forEach(function (q, i) {
      hep += q[0];
      if (q[2]) { ic += '<path d="' + q[0] + '" fill="' + q[1] + '"/>'; return; }
      var c = q[1];
      d += '<linearGradient id="' + n + i + '"><stop offset="0" stop-color="' + karis(c, B, .22) + '"/><stop offset=".2" stop-color="' + karis(c, W, .16) + '"/><stop offset=".33" stop-color="' + karis(c, W, .52) +
        '"/><stop offset=".46" stop-color="' + karis(c, W, .08) + '"/><stop offset=".72" stop-color="' + c + '"/><stop offset="1" stop-color="' + karis(c, B, .42) + '"/></linearGradient>';
      ic += '<path d="' + q[0] + '" fill="url(#' + n + i + ')"/>';
    });
    var g = kart ? "" : '<path d="' + hep + '" fill="none" stroke="' + B + '" stroke-width="3" stroke-linejoin="round" opacity=".20"/>';
    return "<defs>" + d + "</defs>" + G(g + '<path d="' + hep + '" fill="' + edge + '" stroke="' + edge + '" stroke-width="' + (kart ? 1.1 : 1.9) + '" stroke-linejoin="round"/>' + ic + F.u);
  }

  /* Uç halkası: kalemin gerçek kalınlığı — temas noktası şüpheye yer bırakmaz */
  /* Işıklı Mürekkep kipinin rengi. Kip kapalıysa boş döner ve imleç
     bugüne kadar nasıl görünüyorsa aynen öyle görünür. */
  function glowColor() {
    try {
      var o = window.proNeon && window.proNeon.opts();
      /* Hale YALNIZ RGB kalem seçiliyken: efekt artık genel bir anahtar
         değil, o kaleme ait bir özellik. */
      if (!o || typeof tool === "undefined" || tool !== "rgb") return "";
      if (o.kip === "akis" || o.kip === "canli") return "#58E6FF";
      if (o.kip === "kromatik") return "#FF1E8E";
      return inkColor();
    } catch (_) { return ""; }
  }

  /* Halka çizginin GERÇEK çapını gösterir. İnce kalemde uç zaten yeterince
     belirgindir; oraya halka koymak yalnız ucu kapatıyordu. */
  function halka(fig) {
    if (!P.ring || fig === "cross" || fig === "dot") return 0;
    try { var r = (penSize || 3) * .6 * (view && view.s || 1); return r < 3.2 ? 0 : Math.min(26, r); } catch (_) { return 0; }
  }
  function ringSVG(fig, edge, ink) {
    var g = glowColor(), k = 32 / Math.max(18, Math.min(64, P.size | 0)), r = halka(fig) * k;
    var c = function (y, renk, w, o) { return '<circle cx="' + TIP.x + '" cy="' + TIP.y + '" r="' + y.toFixed(2) + '" fill="none" stroke="' + renk + '" stroke-width="' + (w * k).toFixed(2) + '" opacity="' + o + '"/>'; };
    var h = g && P.ring && fig !== "cross" ? c(Math.max(r, 1.6 * k) + 1.6 * k, g, 1.6, .5) : "";
    return r ? h + c(r, edge, 2.2, .9) + c(r, ink, 1, .95) : h;
  }

  function inkColor() {
    if (!P.follow) return "#111827";
    try {
      if (typeof tool !== "undefined" && tool === "hl") return "#FFE066";
      return (typeof penColor !== "undefined" && penColor) ? penColor : "#111827";
    } catch (_) { return "#111827"; }
  }

  function cursorCSS(fig) {
    var size = Math.max(18, Math.min(64, P.size | 0));
    var ink = inkColor();
    var edge = P.outline ? "#FFFFFF" : "rgba(0,0,0,.55)";
    var t = (fig === "cross") ? { x: 16, y: 16 } : TIP, k = size / 32;
    /* kalın kalemin halkası kesilmesin: kutu, halka kadar genişler */
    var pay = Math.ceil(Math.max(0, halka(fig) + 2 - TIP.x * k)), T = size + pay * 2;
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + T + '" height="' + T + '" viewBox="' + (-pay / k) + " " + (-pay / k) + " " + T / k + " " + T / k + '">' +
      ringSVG(fig, edge, ink) + body(fig, ink, edge) + "</svg>";
    var hx = Math.round(t.x * k + pay), hy = Math.round(t.y * k + pay);
    var url = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svg)));
    resim = { url: url, T: T, hx: hx, hy: hy };
    return 'url("' + url + '") ' + hx + " " + hy + ", crosshair";
  }

  /* ------------------------------------------------ ÇİZERKEN UCA TAKILI FİGÜR
     Çizgi sürerken sistem imleci gizlenir; aynı figür mürekkebin bittiği yere,
     mürekkeple aynı karede konur. Kalem kalkınca sistem imleci geri gelene
     kadar figür yerinde bekler: arada boş kare kalmaz. */
  var resim = null, uc = null, takili = false, ucT = 0;
  function tak(x, y) {
    if (!resim || !document.body.classList.contains("pro-cur")) return birak();
    if (!uc) { uc = document.createElement("img"); uc.id = "ucFigur"; uc.alt = ""; uc.setAttribute("aria-hidden", "true"); uc.draggable = false; document.body.appendChild(uc); }
    if (uc.dataset.u !== resim.url) { uc.src = resim.url; uc.dataset.u = resim.url; uc.style.width = uc.style.height = resim.T + "px"; }
    var d = window.devicePixelRatio || 1, yer = function (v) { return Math.round(v * d) / d; };
    uc.style.transform = "translate3d(" + yer(x - resim.hx) + "px," + yer(y - resim.hy) + "px,0)";
    if (!takili) { takili = true; clearTimeout(ucT); uc.style.display = "block"; document.body.classList.add("uc-takili"); }
  }
  function birak() {
    if (!takili) return; takili = false; document.body.classList.remove("uc-takili");
    clearTimeout(ucT); ucT = setTimeout(function () { if (uc && !takili) uc.style.display = "none"; }, 60);
  }
  window.proImlec = { tak: tak, birak: birak };

  /* --------------------------------------------------------------- UYGULA */
  var PENS = { smart: 1, ball: 1, fountain: 1, pencil: 1, hl: 1, rgb: 1, sticker: 1 };
  var PRECISE = { line: 1, compass: 1, solve: 1, shapes: 1, laser: 1, spot: 1 };
  /* Uygulamanın kendi imlecine bırakılan araçlar: metin (I işareti), seçim (ok),
     el/kaydırma (grab). Bunlar dışında her araçta kalem figürü görünür. */
  var NATIVE = { text: 1, select: 1, pan: 1 };

  function figureForTool() {
    if (P.fig === "off") return null;
    var t = "";
    try { t = (typeof tool !== "undefined") ? tool : ""; } catch (_) {}
    /* Araca duyarlı KAPALI: seçilen figür, yerel imleç isteyen araçlar hariç
       her yerde görünür (PDF, slayt, web katmanı dahil — hepsi aynı tuval). */
    if (!P.smart) return NATIVE[t] ? null : P.fig;
    if (PENS[t]) return P.fig;
    if (t === "eraser") return "eraser";
    if (PRECISE[t]) return "cross";
    return null;                       // seçim · metin · el: uygulama bilir
  }

  function sync() {
    try {
      if (takili && !(typeof live !== "undefined" && live && live.type === "stroke")) birak();   // güvenlik ağı
      /* Kaydırma sırasında karışma: uygulamanın kendi imleci (grab) görünsün */
      var panning = false;
      try { panning = (typeof spaceHeld !== "undefined" && spaceHeld) ||
                      (typeof tool !== "undefined" && tool === "pan"); } catch (_) {}
      var fig = panning ? null : figureForTool();
      if (!fig) {
        /* Kapalı / kapsam dışı araç: uygulamanın kendi imleci geri döner.
           Koşulsuz temizlenir — "Kapalı" seçimi anında etkili olsun. */
        lastKey = "";
        document.body.classList.remove("pro-cur");
        document.documentElement.style.removeProperty("--pro-cur");
        return;
      }
      var k = [fig, P.size, P.follow ? inkColor() : "", P.outline, P.ring, glowColor(),
        (P.ring && typeof penSize !== "undefined") ? penSize : 0,
        (P.ring && typeof view !== "undefined" && view) ? Math.round(view.s * 20) : 0].join("|");
      if (k === lastKey) return;
      lastKey = k;
      document.documentElement.style.setProperty("--pro-cur", cursorCSS(fig));
      document.body.classList.add("pro-cur");
    } catch (_) {}
  }
  window.proCursorSync = sync;

  /* Uygulama imleci her değiştirdiğinde (setTool, Space, yeni tahta) yeniden
     değerlendir — inline stil değişimini izlemek en güvenli kanca. */
  function watch() {
    var st = $id("stage");
    if (!st) { setTimeout(watch, 300); return; }
    try {
      new MutationObserver(function () { sync(); })
        .observe(st, { attributes: true, attributeFilter: ["style"] });
    } catch (_) {}
    /* renk / kalınlık / zoom değişimleri de imleci tazeler (uç halkası) */
    st.addEventListener("pointerdown", sync, true);
    /* Tuval üzerinde gezinirken sürekli doğrulama — PDF/slayt/web katmanına
       geçişte imleç asla fare okuna düşmez. (lastKey sayesinde bedava.) */
    st.addEventListener("pointermove", function () {
      if (P.fig !== "off" && !document.body.classList.contains("pro-cur")) { lastKey = ""; }
      sync();
    }, true);
    st.addEventListener("pointerenter", function () { lastKey = ""; sync(); }, true);
    st.addEventListener("wheel", function () { setTimeout(sync, 60); }, { passive: true });
    document.addEventListener("click", function () { setTimeout(sync, 40); }, true);
    document.addEventListener("keyup", function () { setTimeout(sync, 40); }, true);
    setInterval(sync, 900);            // güvenlik ağı: kaçan hiçbir değişiklik kalmasın
  }

  /* ------------------------------------------------------------ OPSİYONLAR */
  function el(html) { var d = document.createElement("div"); d.innerHTML = html.trim(); return d.firstChild; }
  function sec(t) { return el('<div class="set-sec-t" style="margin-top:18px">' + t + "</div>"); }
  function rowToggle(id, t, d, on, fn) {
    var r = el('<div class="set-row"><div><div class="t">' + t + '</div><div class="d">' + d +
      '</div></div><label class="sw-toggle"><input type="checkbox" id="' + id + '"><i></i></label></div>');
    var i = r.querySelector("input"); i.checked = !!on;
    i.addEventListener("change", function () { fn(i.checked); save(); lastKey = ""; sync(); renderFigGrid(); });
    return r;
  }
  function rowRange(id, t, d, val, min, max, fn) {
    var r = el('<div class="set-row"><div><div class="t">' + t + '</div><div class="d" id="' + id +
      'Out">' + d + '</div></div><input type="range" id="' + id + '" min="' + min + '" max="' + max +
      '" value="' + val + '"></div>');
    var i = r.querySelector("input");
    i.addEventListener("input", function () { fn(+i.value, r.querySelector("#" + id + "Out")); });
    return r;
  }
  function rowSeg(id, t, d, opts, cur2, fn) {
    var b = opts.map(function (o) {
      return '<button type="button" data-v="' + o[0] + '"' + (o[0] === cur2 ? ' class="on"' : "") + ">" + o[1] + "</button>";
    }).join("");
    var r = el('<div class="set-row"><div><div class="t">' + t + '</div><div class="d">' + d +
      '</div></div><div class="pk-seg" id="' + id + '" style="flex:0 0 auto;flex-wrap:wrap;justify-content:flex-end;max-width:58%">' + b + "</div></div>");
    r.querySelectorAll("button").forEach(function (btn) {
      btn.addEventListener("click", function () {
        r.querySelectorAll("button").forEach(function (x) { x.classList.remove("on"); });
        btn.classList.add("on"); fn(btn.dataset.v); save(); lastKey = ""; sync(); preview();
      });
    });
    return r;
  }
  /* Figür kartları: her seçenek kendi çizimiyle görünür — hepsi göz önünde */
  var FIGS = [
    ["off", "Kapalı"], ["pen", "Tükenmez"], ["fountain", "Dolma Kalem"], ["calig", "Kaligrafi"],
    ["brush", "Fırça"], ["water", "Sulu Boya"], ["pencil", "Kurşun Kalem"], ["tech", "Teknik Kalem"],
    ["marker", "Marker"], ["felt", "Keçeli"], ["fine", "İnce Uç"], ["charcoal", "Kömür"],
    ["pastel", "Pastel"], ["chalk", "Tebeşir"], ["airbrush", "Airbrush"], ["stylus", "Stylus"],
    ["dot", "Nokta"], ["cross", "Nişangâh"]
  ];

  /* Kartta görünen, tuvalde göreceğin imlecin KENDİSİDİR: aynı çizim, büyük boy. */
  function figThumb(f) {
    if (f === "off") return '<svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M5.5 2.8 5.5 16.4 9.1 13.2 16.6 13.2 Z" opacity=".9"/><path d="M3.2 3.2 20.8 20.8" opacity=".6"/></svg>';
    var r = getComputedStyle(document.documentElement).getPropertyValue("--acc").trim();
    return '<svg width="54" height="54" viewBox="0 0 32 32">' + body(f, /^#[0-9a-f]{6}$/i.test(r) ? r : "#FFB34D", "rgba(255,255,255,.55)", 1) + "</svg>";
  }
  /* KATEGORİLER — on yedi kart tek yığın hâlinde göz yoruyordu.
     Üç grup, kalemlerin gerçek kullanım alanına göre ayrılır. "Tümü" her
     zaman vardır; seçili figür hangi gruptaysa panel açılırken o grup
     gösterilir, yani kullanıcı kendi seçimini aramak zorunda kalmaz. */
  var GRUP = [
    ["hepsi", "Tümü", null],
    ["temel", "Temel", ["off", "pen", "fountain", "pencil", "marker", "fine", "stylus"]],
    ["sanat", "Sanat Kalemleri", ["calig", "brush", "water", "charcoal", "pastel", "chalk", "airbrush"]],
    ["doku", "Dokular & Araçlar", ["tech", "felt", "dot", "cross"]]
  ];
  var aktifGrup = "hepsi";
  function grupBul(f) {
    for (var i = 1; i < GRUP.length; i++) if (GRUP[i][2].indexOf(f) >= 0) return GRUP[i][0];
    return "hepsi";
  }
  function renderGrupSekme() {
    var w = $id("oCurGrup"); if (!w) return;
    w.innerHTML = GRUP.map(function (g) {
      return '<button type="button" class="pcur-chip' + (g[0] === aktifGrup ? " on" : "") +
        '" data-g="' + g[0] + '">' + g[1] + "</button>";
    }).join("");
    w.querySelectorAll(".pcur-chip").forEach(function (b) {
      b.addEventListener("click", function () {
        aktifGrup = b.dataset.g;
        w.querySelectorAll(".pcur-chip").forEach(function (x) { x.classList.remove("on"); });
        b.classList.add("on");
        renderFigGrid();
      });
    });
  }
  function renderFigGrid() {
    var wrap = $id("oCurFig");
    if (!wrap) return;
    var g = GRUP.filter(function (x) { return x[0] === aktifGrup })[0];
    var izin = g && g[2];
    var liste = FIGS.filter(function (o) { return !izin || izin.indexOf(o[0]) >= 0 });
    wrap.innerHTML = liste.map(function (o) {
      var secili = o[0] === P.fig;
      /* "Kapalı" kartında kırmızı gösterge: bu kart bir figür değil, özelliği
         KAPATAN seçenek. Rozet alanını AKTİF ile paylaşmaz. */
      var rozet = secili ? '<span class="pc-badge">✓ AKTİF</span>'
                : (o[0] === "off" ? '<span class="pc-off"></span>' : "");
      return '<button type="button" class="pcur-card' + (secili ? " on" : "") + '" data-v="' + o[0] + '">' +
        rozet + '<span class="pc-ico">' + figThumb(o[0]) + "</span><span class=\"pc-n\">" + o[1] + "</span></button>";
    }).join("");
    wrap.querySelectorAll(".pcur-card").forEach(function (b) {
      b.addEventListener("click", function () {
        P.fig = b.dataset.v; save(); lastKey = "";
        renderFigGrid();
        sync(); preview();
      });
    });
  }
  /* Canlı önizleme: seçilen figür ayar panelinde gerçek boyutuyla görünür */
  function preview() {
    var box = $id("proCurPrev");
    if (!box) return;
    if (P.fig === "off") { box.innerHTML = '<span style="color:var(--mut);font-size:12px">İmleç figürü kapalı — sistem imleci kullanılır</span>'; return; }
    var size = Math.max(18, Math.min(64, P.size | 0));
    var ink = inkColor(), edge = P.outline ? "#FFFFFF" : "rgba(0,0,0,.55)";
    var mk = function (f) {
      return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 32 32" style="overflow:visible;filter:drop-shadow(0 2px 6px rgba(0,0,0,.35))">' +
        ringSVG(f, edge, ink) + body(f, ink, edge) + "</svg>";
    };
    /* Önizleme artık yalnız figürü değil, o figürle ATILMIŞ BİR ÇİZGİYİ de
       gösterir: imleç çizginin ucunda durur. Kullanıcı seçtiği kalemin
       tuvalde nasıl duracağını panelden çıkmadan görür. */
    var iz = '<span class="pcur-iz" style="--iz:' + ink + '">' +
      '<svg width="96" height="' + Math.max(34, size + 10) + '" viewBox="0 0 96 44" preserveAspectRatio="none">' +
      '<path d="M4 34 C20 6, 36 40, 52 20 C62 8, 74 14, 88 11" fill="none" stroke="' + ink +
      '" stroke-width="3.2" stroke-linecap="round" opacity=".95"/></svg></span>';
    box.innerHTML = (P.fig === "off" ? "" : iz) + mk(P.fig) + (P.smart ? mk("eraser") + mk("cross") : "");
  }

  function build() {
    var ui = $id("sp-app");
    var kuyruk = $id("appTail");
    function ekle(el) {
      if (kuyruk && kuyruk.parentNode) kuyruk.parentNode.insertBefore(el, kuyruk);
      else ekle(el);
    }
    if (!ui || ui.dataset.proCursor) return;
    ui.dataset.proCursor = "1";

    /* Başlık "Pro İmleç — Kalem Figürü" idi; panelin hiçbir başka bölümü
       kendini "Pro" diye adlandırmıyor. Sade ad hem dürüst hem tutarlı. */
    ekle(sec("İmleç"));
    ekle(el('<div class="set-row" style="display:block">' +
      '<div class="pcur-head"><div><div class="t">🖊️ İmleç Figürü</div>' +
      '<div class="d">Çizerken fare okunun yerine gerçek bir kalem görünür ve mürekkep tam ucundan çıkar. ' +
      'Kapalıyken uygulamanın kendi imleci kullanılır.</div></div>' +
      '<div class="pcur-chips" id="oCurGrup"></div></div>' +
      '<div class="pcur-grid" id="oCurFig"></div></div>'));
    aktifGrup = grupBul(P.fig);
    renderGrupSekme();
    renderFigGrid();

    var prev = el('<div class="set-row"><div><div class="t">👁 Canlı Önizleme</div><div class="d">Seçtiğin figür + araca duyarlı imleçler, gerçek boyutta</div></div>' +
      '<span id="proCurPrev" style="display:flex;gap:12px;align-items:center"></span></div>');
    ekle(prev);

    ekle(rowRange("oCurSize", "📏 İmleç Boyutu", sizeLabel(P.size), P.size, 18, 64,
      function (v, out) { P.size = v; if (out) out.innerHTML = sizeLabel(v); save(); lastKey = ""; sync(); preview(); }));

    ekle(rowToggle("oCurFollow", "🎨 Kalem Rengini İzle",
      "İmlecin mürekkebi seçili kalem rengine boyanır — hangi renkle çizdiğini imlece bakarak görürsün (fosforluda sarı).",
      P.follow, function (v) { P.follow = v; preview(); }));

    ekle(rowToggle("oCurRing", "🎯 Uç Halkası",
      "Kalemin ucunda, <b>gerçek çizgi kalınlığı</b> kadar bir halka gösterilir; yakınlaştırdıkça büyür. Temas noktası milimetrik belli olur.",
      P.ring, function (v) { P.ring = v; preview(); }));

    ekle(rowToggle("oCurOutline", "🌓 Koyu Zemin Kontürü",
      "Figürün etrafına ince beyaz kontur eklenir — koyu tahtada, PDF'te ve videoda imleç her zaman net görünür.",
      P.outline, function (v) { P.outline = v; preview(); }));

    ekle(rowToggle("oCurSmart", "🧠 Araca Duyarlı İmleç",
      "Silgide silgi figürü, cetvel/pergel/çözüm modunda hassas nişangâh belirir; seçim ve metin araçlarında uygulamanın kendi imleci korunur.",
      P.smart, function (v) { P.smart = v; preview(); }));

    preview();
  }
  /* Boyut etiketi: fabrika değeri ÖNERİLEN rozetiyle işaretlenir, diğerleri
     ne işe yaradığını söyler. Kullanıcı kaydırağı çevirirken ne seçtiğini
     sayıdan değil cümleden anlar. */
  /* Etiket JS'te birleştiği için çeviri katmanı onu metin olarak eşleyemez
     (dil taramasında tek çevrilmemiş görünür metin buydu). Parçaları
     sözlükten tek tek çevirip birleştiriyoruz: hem beş dilde doğru çıkıyor
     hem de sayı/noktalama biçimi tek yerde kalıyor. */
  /* Etiket JS'te birleşiyordu, bu yüzden çeviri katmanı onu eşleyemiyordu
     (dil taramasında tek çevrilmemiş görünür metin buydu) ve dil değişince
     de yenilenmiyordu. Çözüm: sayıyı ve AÇIKLAMAYI ayrı metin düğümlerine
     koymak. Açıklama tek başına bir sözlük anahtarıdır; katmanın kendi
     metin tarayıcısı onu her dil değişiminde kendiliğinden çevirir. */
  function sizeLabel(v) {
    var ad = v <= 22 ? "küçük ve net" : v <= 34 ? "normal" : v <= 48 ? "büyük" : "devasa (video/sunum için)";
    var html = v + " px — <span>" + ad + "</span>";
    if (v === DEF.size) html += '  ·  <span class="pcur-oner">ÖNERİLEN</span>';
    return html;
  }

  /* Araç değişimini doğrudan yakala — imleç aynı karede güncellensin */
  function hookTool() {
    if (typeof window.setTool !== "function" || window.setTool.__proCur) return;
    var orig = window.setTool;
    var wrap = function () { var r = orig.apply(this, arguments); sync(); return r; };
    wrap.__proCur = true;
    window.setTool = wrap;
  }

  function boot() { build(); watch(); hookTool(); sync(); }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { setTimeout(boot, 900); });
  } else setTimeout(boot, 900);
})();
