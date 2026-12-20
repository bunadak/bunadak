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

  /* premium yüzeyler: metal, ahşap ve gövde parlaması */
  function defs(ink) {
    return "<defs>" +
      '<linearGradient id="mt" x1="0" y1="0" x2="1" y2="0">' +
        '<stop offset="0" stop-color="#7C8496"/><stop offset=".45" stop-color="#E8ECF5"/>' +
        '<stop offset="1" stop-color="#8B93A5"/></linearGradient>' +
      '<linearGradient id="gd" x1="0" y1="0" x2="1" y2="0">' +
        '<stop offset="0" stop-color="#A97C1B"/><stop offset=".45" stop-color="#F7DC8A"/>' +
        '<stop offset="1" stop-color="#B8890F"/></linearGradient>' +
      '<linearGradient id="wd" x1="0" y1="0" x2="1" y2="0">' +
        '<stop offset="0" stop-color="#8A5A32"/><stop offset=".45" stop-color="#C89060"/>' +
        '<stop offset="1" stop-color="#8A5A32"/></linearGradient>' +
      '<linearGradient id="bd" x1="0" y1="0" x2="1" y2="0">' +
        '<stop offset="0" stop-color="' + ink + '" stop-opacity=".72"/>' +
        '<stop offset=".42" stop-color="' + ink + '"/>' +
        '<stop offset="1" stop-color="' + ink + '" stop-opacity=".62"/></linearGradient>' +
      "</defs>";
  }

  function body(fig, ink, edge) {
    /* paint-order="stroke": kontur DOLGUNUN ALTINA çizilir — hale yalnız dışarıda
       kalır, iç sınırlara beyaz taşmaz. Figür temiz ve keskin görünür. */
    var O = 'stroke="' + edge + '" stroke-width="1.8" stroke-linejoin="round" ' +
      'stroke-linecap="round" paint-order="stroke"';
    var d = defs(ink), g;
    switch (fig) {
      case "pen":        // TÜKENMEZ — konik metal uç, kavrama bandı, ince gövde
        g = '<path d="M-2.6 -8 H2.6 V-27 a2.6 2.6 0 0 0 -5.2 0 Z" fill="url(#bd)" ' + O + '/>' +
            '<path d="M-2.6 -8 H2.6 V-11.5 H-2.6 Z" fill="#39415A" ' + O + '/>' +
            '<path d="M-2.2 -8 L2.2 -8 L0.9 -1.6 L-0.9 -1.6 Z" fill="url(#mt)" ' + O + '/>' +
            '<path d="M-0.9 -1.6 L0.9 -1.6 L0 0 Z" fill="' + ink + '" ' + O + '/>' +
            '<circle cx="0" cy="-0.5" r="0.85" fill="' + ink + '" stroke="' + edge + '" stroke-width=".8"/>';
        break;
      case "fountain":   // DOLMA — yarıklı altın uç, nefes deliği, bilezik
        g = '<path d="M-2.8 -10 H2.8 V-28 a2.8 2.8 0 0 0 -5.6 0 Z" fill="url(#bd)" ' + O + '/>' +
            '<path d="M-2.9 -10 H2.9 V-13 H-2.9 Z" fill="url(#gd)" ' + O + '/>' +
            '<path d="M-2.4 -10 Q-2.4 -4 0 0 Q2.4 -4 2.4 -10 Z" fill="url(#gd)" ' + O + '/>' +
            '<path d="M0 -8.6 V-1.4" stroke="' + edge + '" stroke-width="1"/>' +
            '<circle cx="0" cy="-8.4" r="1.05" fill="' + edge + '" opacity=".9"/>';
        break;
      case "brush":      // FIRÇA — ahşap sap, bilezikli halka, yumuşak kıl demeti
        g = '<path d="M-2.9 -13 H2.9 V-29 a2.9 2.9 0 0 0 -5.8 0 Z" fill="url(#wd)" ' + O + '/>' +
            '<path d="M-3.1 -13 H3.1 V-18 H-3.1 Z" fill="url(#mt)" ' + O + '/>' +
            '<path d="M-3.1 -15.6 H3.1" stroke="' + edge + '" stroke-width=".8" opacity=".85"/>' +
            '<path d="M-2.9 -13 Q-3.4 -6 0 0 Q3.4 -6 2.9 -13 Z" fill="url(#bd)" ' + O + '/>' +
            '<path d="M-1.3 -11.4 Q-1.6 -5 0 -1.2 M1.3 -11.4 Q1.6 -5 0 -1.2" stroke="' + edge +
            '" stroke-width=".7" fill="none" opacity=".55"/>';
        break;
      case "pencil":     // KURŞUN — altıgen gövde, ahşap koni, grafit uç, silgili başlık
        g = '<path d="M-3 -9 H3 V-25 H-3 Z" fill="#EFB33C" ' + O + '/>' +
            '<path d="M-1 -9 V-25 M1 -9 V-25" stroke="' + edge + '" stroke-width=".7" opacity=".5"/>' +
            '<path d="M-3 -25 H3 V-27.5 H-3 Z" fill="url(#mt)" ' + O + '/>' +
            '<path d="M-2.8 -27.5 H2.8 a2.8 2.8 0 0 0 -5.6 0 Z" fill="#F19AA0" ' + O + '/>' +
            '<path d="M-3 -9 L3 -9 L1.15 -2.6 L-1.15 -2.6 Z" fill="#F3E2C4" ' + O + '/>' +
            '<path d="M-1.15 -2.6 L1.15 -2.6 L0 0 Z" fill="' + ink + '" ' + O + '/>';
        break;
      case "marker":     // MARKER — dolgun gövde, kapak halkası, keski uç
        g = '<path d="M-4 -9 H4 V-27 a4 4 0 0 0 -8 0 Z" fill="url(#bd)" ' + O + '/>' +
            '<path d="M-4.2 -9 H4.2 V-12.5 H-4.2 Z" fill="#2E3549" ' + O + '/>' +
            '<path d="M-3.2 -9 H3.2 L2.2 -1.2 L-1.1 0 Z" fill="' + ink + '" ' + O + '/>' +
            '<path d="M-1.1 0 L2.2 -1.2" stroke="' + edge + '" stroke-width=".9"/>';
        break;
      case "fine":       // İNCE UÇ — teknik kalem, iğne uç, tırtıklı kavrama
        g = '<path d="M-2.2 -12 H2.2 V-28 a2.2 2.2 0 0 0 -4.4 0 Z" fill="url(#bd)" ' + O + '/>' +
            '<path d="M-2.4 -12 H2.4 V-17 H-2.4 Z" fill="#39415A" ' + O + '/>' +
            '<path d="M-2.4 -15.6 H2.4 M-2.4 -14 H2.4" stroke="' + edge + '" stroke-width=".6" opacity=".7"/>' +
            '<path d="M-2 -12 L2 -12 L0.55 -3.4 L-0.55 -3.4 Z" fill="url(#mt)" ' + O + '/>' +
            '<path d="M-0.55 -3.4 H0.55 V0 H-0.55 Z" fill="' + ink + '" ' + O + '/>';
        break;
      case "chalk":      // TEBEŞİR — kısa, mat, köşeleri aşınmış çubuk
        g = '<path d="M-3.4 -3 H3.4 V-19 a3.4 3.4 0 0 0 -6.8 0 Z" fill="#F6F3EC" ' + O + '/>' +
            '<path d="M-3.4 -3 Q0 -1.4 3.4 -3 Q3 0.4 0 0.4 Q-3 0.4 -3.4 -3 Z" fill="' + ink + '" ' + O + '/>' +
            '<path d="M-1.6 -17 V-6 M1.6 -16 V-7" stroke="' + edge + '" stroke-width=".8" opacity=".45"/>';
        break;
      case "stylus":     // STYLUS — dijital kalem: mat gövde, yumuşak uç
        g = '<path d="M-2.4 -7 H2.4 V-29 a2.4 2.4 0 0 0 -4.8 0 Z" fill="#F2F4FA" ' + O + '/>' +
            '<path d="M-2.4 -20 H2.4 V-22 H-2.4 Z" fill="#C6CCDA" ' + O + '/>' +
            '<path d="M-2.4 -7 L2.4 -7 L0.75 -1.4 L-0.75 -1.4 Z" fill="#5A6478" ' + O + '/>' +
            '<path d="M-0.75 -1.4 L0.75 -1.4 L0 0 Z" fill="' + ink + '" ' + O + '/>';
        break;
      case "eraser":     // SİLGİ — araca duyarlı modda otomatik
        g = '<path d="M-3.6 -8 H3.6 V-24 a3.6 3.6 0 0 0 -7.2 0 Z" fill="#DDE3F0" ' + O + '/>' +
            '<path d="M-3.6 -8 H3.6 V0 a1.6 1.6 0 0 1 -1.6 1.6 H-2 A1.6 1.6 0 0 1 -3.6 0 Z" fill="#F2A0A0" ' + O + '/>' +
            '<path d="M-3.6 -8 H3.6" stroke="' + edge + '" stroke-width=".9"/>';
        break;
      case "calig":      // KALİGRAFİ — 45° keski uç, geniş-dar kontrast
        g = '<path d="M-2.7 -11 H2.7 V-28 a2.7 2.7 0 0 0 -5.4 0 Z" fill="url(#bd)" ' + O + '/>' +
            '<path d="M-2.9 -11 H2.9 V-14.5 H-2.9 Z" fill="url(#gd)" ' + O + '/>' +
            '<path d="M-2.5 -11 L2.5 -11 L3.1 -3.2 L-1.4 0 Z" fill="url(#mt)" ' + O + '/>' +
            '<path d="M-1.4 0 L3.1 -3.2" stroke="' + ink + '" stroke-width="1.8" stroke-linecap="round"/>' +
            '<path d="M0 -10 V-4.2" stroke="' + edge + '" stroke-width=".8" opacity=".6"/>';
        break;
      case "felt":       // KEÇELİ — dolgun gövde, kubbeli keçe uç
        g = '<path d="M-3.6 -10 H3.6 V-27 a3.6 3.6 0 0 0 -7.2 0 Z" fill="url(#bd)" ' + O + '/>' +
            '<path d="M-3.8 -10 H3.8 V-13.4 H-3.8 Z" fill="#2E3549" ' + O + '/>' +
            '<path d="M-2.8 -10 H2.8 Q2.4 -2.6 0 0 Q-2.4 -2.6 -2.8 -10 Z" fill="' + ink + '" ' + O + '/>' +
            '<path d="M-1.2 -8.6 Q-1 -3.4 0 -1.4" stroke="' + edge + '" stroke-width=".7" fill="none" opacity=".45"/>';
        break;
      case "water":      // SULU BOYA — şişkin karınlı yuvarlak fırça, ıslak uç
        g = '<path d="M-2.5 -15 H2.5 V-29 a2.5 2.5 0 0 0 -5 0 Z" fill="url(#wd)" ' + O + '/>' +
            '<path d="M-2.9 -15 H2.9 V-19.5 H-2.9 Z" fill="url(#mt)" ' + O + '/>' +
            '<path d="M-2.7 -15 Q-4.6 -8.5 -1.5 -2.4 Q-0.6 -0.6 0 0 Q0.6 -0.6 1.5 -2.4 Q4.6 -8.5 2.7 -15 Z" fill="url(#bd)" ' + O + '/>' +
            '<path d="M-1.5 -13 Q-2.6 -7.6 -0.5 -2.6 M1.5 -13 Q2.6 -7.6 0.5 -2.6" stroke="' + edge + '" stroke-width=".65" fill="none" opacity=".5"/>';
        break;
      case "charcoal":   // KÖMÜR — düzensiz, mat, köşeli çubuk
        g = '<path d="M-3.2 -2.6 L-2.4 -17.4 L-0.4 -20.2 L2.6 -19 L3.4 -4.6 L1.4 -0.6 L-1.8 0 Z" fill="#2B2B30" ' + O + '/>' +
            '<path d="M-1.9 -16.6 L-1.2 -4.2 M1.1 -17.2 L1.9 -3.4" stroke="#55555E" stroke-width="1" opacity=".75"/>' +
            '<path d="M-1.8 0 L1.4 -0.6 L0.6 -2.6 L-1 -2.4 Z" fill="' + ink + '" ' + O + '/>';
        break;
      case "pastel":     // PASTEL — kâğıt bandajlı yumuşak boya çubuğu
        g = '<path d="M-3.3 -5 H3.3 V-24 a3.3 3.3 0 0 0 -6.6 0 Z" fill="url(#bd)" ' + O + '/>' +
            '<path d="M-3.5 -11 H3.5 V-19 H-3.5 Z" fill="#F0E6D2" ' + O + '/>' +
            '<path d="M-3.5 -16.6 H3.5 M-3.5 -13.6 H3.5" stroke="#B9AC92" stroke-width=".7" opacity=".8"/>' +
            '<path d="M-3.3 -5 Q0 -1 3.3 -5 Q2.6 0.6 0 0.6 Q-2.6 0.6 -3.3 -5 Z" fill="' + ink + '" ' + O + '/>';
        break;
      case "tech":       // TEKNİK — tırtıklı kavrama, ince uç kılıfı, versatil
        g = '<path d="M-2 -14 H2 V-29 a2 2 0 0 0 -4 0 Z" fill="#3A4258" ' + O + '/>' +
            '<path d="M-2.3 -14 H2.3 V-21 H-2.3 Z" fill="url(#mt)" ' + O + '/>' +
            '<path d="M-2.3 -19.6 H2.3 M-2.3 -18 H2.3 M-2.3 -16.4 H2.3" stroke="' + edge + '" stroke-width=".55" opacity=".75"/>' +
            '<path d="M-1.7 -14 L1.7 -14 L0.42 -4.6 L-0.42 -4.6 Z" fill="#596277" ' + O + '/>' +
            '<path d="M-0.3 -4.6 H0.3 V0 H-0.3 Z" fill="' + ink + '" ' + O + '/>';
        break;
      case "airbrush":   // AIRBRUSH — püskürtme ucu ve dağılan zerreler
        g = '<path d="M-2.6 -13 H2.6 V-28 a2.6 2.6 0 0 0 -5.2 0 Z" fill="url(#bd)" ' + O + '/>' +
            '<path d="M-3.4 -13 H3.4 V-16.6 H-3.4 Z" fill="url(#mt)" ' + O + '/>' +
            '<path d="M-1.8 -13 L1.8 -13 L1 -8.4 L-1 -8.4 Z" fill="#39415A" ' + O + '/>' +
            '<circle cx="0" cy="-6.4" r="1.05" fill="' + ink + '" ' + O + '/>' +
            '<circle cx="-2.2" cy="-3.4" r=".75" fill="' + ink + '" opacity=".8"/>' +
            '<circle cx="2.3" cy="-3" r=".65" fill="' + ink + '" opacity=".7"/>' +
            '<circle cx="-0.9" cy="-0.8" r=".55" fill="' + ink + '" opacity=".6"/>' +
            '<circle cx="1.5" cy="-0.4" r=".5" fill="' + ink + '" opacity=".5"/>';
        break;
      case "dot":        // NOKTA — en az dikkat dağıtan hassas imleç
        g = '<circle cx="0" cy="0" r="2.5" fill="none" stroke="' + edge + '" stroke-width="2.6"/>' +
            '<circle cx="0" cy="0" r="2.5" fill="none" stroke="' + ink + '" stroke-width="1.3"/>' +
            '<circle cx="0" cy="0" r=".75" fill="' + ink + '" stroke="' + edge + '" stroke-width=".7"/>';
        break;
      case "cross":      // NİŞANGÂH — hassas hizalama (dönmez, merkezde)
        return d +
          '<path d="M16 3.5 V12 M16 20 V28.5 M3.5 16 H12 M20 16 H28.5" stroke="' + edge +
          '" stroke-width="3" stroke-linecap="round"/>' +
          '<path d="M16 3.5 V12 M16 20 V28.5 M3.5 16 H12 M20 16 H28.5" stroke="' + ink +
          '" stroke-width="1.3" stroke-linecap="round"/>' +
          '<circle cx="16" cy="16" r="4.6" fill="none" stroke="' + edge + '" stroke-width="2.4" opacity=".75"/>' +
          '<circle cx="16" cy="16" r="4.6" fill="none" stroke="' + ink + '" stroke-width="1" opacity=".9"/>' +
          '<circle cx="16" cy="16" r="1.5" fill="' + ink + '" stroke="' + edge + '" stroke-width=".9"/>';
      default:
        return "";
    }
    return d + G(g);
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

  function ringSVG(fig, edge, ink) {
    if (!P.ring) return "";
    var t = (fig === "cross") ? { x: 16, y: 16 } : TIP;
    var r = 2.6;
    try {
      var px = (typeof penSize !== "undefined" ? penSize : 3) *
               (typeof view !== "undefined" && view ? view.s : 1);
      r = Math.max(2, Math.min(11, px / 2 + 1.6));      // 32'lik kutuda uç yarıçapı
    } catch (_) {}
    var g = glowColor(), halo = "";
    if (g) halo = '<circle cx="' + t.x + '" cy="' + t.y + '" r="' + (r + 2.4).toFixed(1) +
      '" fill="none" stroke="' + g + '" stroke-width="3.4" opacity=".34"/>' +
      '<circle cx="' + t.x + '" cy="' + t.y + '" r="' + (r + 1.1).toFixed(1) +
      '" fill="none" stroke="' + g + '" stroke-width="1.6" opacity=".6"/>';
    return halo + '<circle cx="' + t.x + '" cy="' + t.y + '" r="' + r.toFixed(1) + '" fill="none" stroke="' +
      edge + '" stroke-width="2.2" opacity=".9"/>' +
      '<circle cx="' + t.x + '" cy="' + t.y + '" r="' + r.toFixed(1) + '" fill="none" stroke="' +
      ink + '" stroke-width="1.1" opacity=".95"/>';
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
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size +
      '" viewBox="0 0 32 32">' + body(fig, ink, edge) + ringSVG(fig, edge, ink) + "</svg>";
    var t = (fig === "cross") ? { x: 16, y: 16 } : TIP;
    var hx = Math.round(t.x / 32 * size), hy = Math.round(t.y / 32 * size);
    var url = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svg)));
    return 'url("' + url + '") ' + hx + " " + hy + ", crosshair";
  }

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

  /* ===================================================================
     KART GÖRSELLERİ — panelde her figür KENDİ MALZEMESİYLE görünür
     -------------------------------------------------------------------
     Kartlar daha önce gerçek imleç çizimini küçültüp gösteriyordu. İmleç
     bilinçli olarak tek renk ve ince kontürlüdür (tuvali kapatmasın diye),
     bu yüzden panelde on yedi kart neredeyse birbirinin aynısı görünüyordu:
     hangi kalemi seçtiğini ancak altındaki yazıdan anlıyordun.
     Bu bölüm YALNIZ panel içindir. Gerçek imlecin çizimine (body/ringSVG)
     hiç dokunulmaz — davranış ve hotspot birebir aynı kalır.
     Her görsel 32×32 kutuda, hafif eğik duruşla ve gerçek malzeme
     renkleriyle çizilir: ahşap, metal bilezik, kıl demeti, mürekkep.
     =================================================================== */
  function kartSVG(ic) {
    return '<svg width="46" height="46" viewBox="0 0 32 32">' +
      '<defs>' +
      '<linearGradient id="kMt" x1="0" y1="0" x2="1" y2="0">' +
      '<stop offset="0" stop-color="#E8ECF5"/><stop offset=".45" stop-color="#AEB7CC"/>' +
      '<stop offset=".75" stop-color="#F2F5FA"/><stop offset="1" stop-color="#8E98B0"/></linearGradient>' +
      '<linearGradient id="kWd" x1="0" y1="0" x2="1" y2="0">' +
      '<stop offset="0" stop-color="#D9A15E"/><stop offset=".5" stop-color="#B5793C"/>' +
      '<stop offset="1" stop-color="#8C5A2B"/></linearGradient>' +
      '<linearGradient id="kGd" x1="0" y1="0" x2="1" y2="0">' +
      '<stop offset="0" stop-color="#FBE08A"/><stop offset=".5" stop-color="#E0B355"/>' +
      '<stop offset="1" stop-color="#A97C27"/></linearGradient>' +
      '</defs>' +
      '<g transform="translate(16 17) rotate(14) translate(-16 -17)">' + ic + '</g></svg>';
  }
  /* gövde yardımcıları — hepsi aynı eksende (x≈16), uç aşağıda */
  function kGovde(renk, y0, y1, w, r) {
    return '<rect x="' + (16 - w / 2) + '" y="' + y0 + '" width="' + w + '" height="' + (y1 - y0) +
      '" rx="' + (r == null ? w * 0.42 : r) + '" fill="' + renk + '"/>';
  }
  function kBilezik(y, h) { return '<rect x="11.6" y="' + y + '" width="8.8" height="' + h + '" rx="1.1" fill="url(#kMt)"/>' }
  function kUc(renk, tepe, dip, gen) {
    return '<path d="M16 ' + dip + ' L' + (16 - gen) + ' ' + tepe + ' L' + (16 + gen) + ' ' + tepe + ' Z" fill="' + renk + '"/>';
  }
  function kParlak(y0, y1, w) {
    return '<rect x="' + (16 - w / 2 + 0.7) + '" y="' + y0 + '" width="1.5" height="' + (y1 - y0) +
      '" rx=".7" fill="#FFFFFF" opacity=".30"/>';
  }
  var KART_IC = {
    /* --- TEMEL --- */
    pen: kGovde('#2F6FE4', 4, 21, 7) + kParlak(5, 20, 7) + kBilezik(20.4, 2.4) + kUc('#C8D2E6', 22.6, 27.6, 1.9) + kUc('#30405C', 25.6, 27.6, .9),
    fountain: kGovde('#1E2A4A', 4, 19.5, 7.2) + kParlak(5, 18.5, 7.2) + kBilezik(19, 2.2) +
      '<path d="M16 27.8 L13.4 21.4 L18.6 21.4 Z" fill="url(#kGd)"/>' +
      '<path d="M16 21.8 L16 26.4" stroke="#8A6A1E" stroke-width=".7"/>' +
      '<circle cx="21.4" cy="26.4" r="1.7" fill="#3E86F5" opacity=".92"/>',
    pencil: '<path d="M12.6 4 h6.8 v17.2 h-6.8 Z" fill="#F2C94C"/>' + kParlak(4, 21, 6.8) +
      '<path d="M12.6 4 h6.8 v2.6 h-6.8 Z" fill="#E8A33D"/>' +
      '<rect x="12.6" y="2.2" width="6.8" height="2" rx=".7" fill="#F08C8C"/>' +
      '<rect x="12.6" y="4.1" width="6.8" height=".9" fill="#C9CEDB"/>' +
      kUc('#E6CFA3', 21.2, 27.6, 3.4) + kUc('#3A3A42', 25.4, 27.6, 1.15),
    marker: kGovde('#43B35F', 3.6, 20, 8.4, 2.2) + kParlak(4.6, 19, 8.4) + kBilezik(20, 2.6) +
      '<path d="M12.8 22.6 h6.4 l-1.5 5 h-3.4 Z" fill="#2E7D46"/>' +
      '<path d="M13.3 26 h5.4 l-.6 1.7 h-4.2 Z" fill="#1F5B32"/>',
    fine: kGovde('#2B3245', 3.8, 20.6, 7) + kParlak(4.8, 19.6, 7) + kBilezik(20.6, 2.2) +
      kUc('#AEB7CC', 22.8, 27.8, 1.5) +
      '<path d="M16 25.4 L16 27.8" stroke="#E0B355" stroke-width="1.1" stroke-linecap="round"/>',
    stylus: kGovde('#3E6FA8', 3.6, 20.4, 6.6) + kParlak(4.6, 19.4, 6.6) +
      '<rect x="12.7" y="20.4" width="6.6" height="1.8" rx=".6" fill="url(#kMt)"/>' +
      kUc('#D7DEEA', 22.2, 27.6, 2.1) + '<circle cx="16" cy="26.6" r="1.25" fill="#9AA6BC"/>',
    /* --- SANAT KALEMLERİ --- */
    calig: kGovde('#20242E', 3.8, 19.4, 7) + kParlak(4.8, 18.6, 7) + kBilezik(19.4, 2.3) +
      '<path d="M12.4 22 L19.6 22 L18.1 27.6 L13.9 27.6 Z" fill="url(#kGd)"/>' +
      '<path d="M13.9 27.6 L18.1 27.6" stroke="#6E5214" stroke-width=".9"/>',
    brush: '<rect x="13.2" y="3.4" width="5.6" height="13.6" rx="2.6" fill="url(#kWd)"/>' + kParlak(4.2, 16.4, 5.6) +
      kBilezik(17, 3.2) +
      '<path d="M12.7 20.4 C12.7 25.2 14.2 27.8 16 27.8 C17.8 27.8 19.3 25.2 19.3 20.4 Z" fill="#D9453C"/>' +
      '<path d="M14.6 21 C14.6 24.6 15.2 26.6 16 26.6 C16.8 26.6 17.4 24.6 17.4 21 Z" fill="#F07A6E" opacity=".8"/>',
    water: '<rect x="13.2" y="3.4" width="5.6" height="13.6" rx="2.6" fill="url(#kWd)"/>' + kParlak(4.2, 16.4, 5.6) +
      kBilezik(17, 3.2) +
      '<path d="M12.6 20.4 C12.6 25.4 14.2 27.9 16 27.9 C17.8 27.9 19.4 25.4 19.4 20.4 Z" fill="#9FB6CF"/>' +
      '<circle cx="21.6" cy="22.4" r="2" fill="#39BFD6" opacity=".85"/>' +
      '<circle cx="10.6" cy="24.6" r="1.5" fill="#E05A9B" opacity=".85"/>' +
      '<circle cx="21" cy="26.8" r="1.1" fill="#F2C94C" opacity=".85"/>',
    charcoal: '<path d="M13.1 4.4 L18.9 3.4 L19.6 23.4 L16 27.9 L12.4 23.4 Z" fill="#2A2A2E"/>' +
      '<path d="M13.1 4.4 L15.3 4 L15.9 27.1 L12.4 23.4 Z" fill="#45454C"/>' +
      '<circle cx="21" cy="25" r="1" fill="#6B6B74" opacity=".75"/>' +
      '<circle cx="10.8" cy="21.6" r=".8" fill="#6B6B74" opacity=".6"/>',
    pastel: '<rect x="12.5" y="3.6" width="7" height="24.2" rx="3.2" fill="#F08BB4"/>' +
      '<rect x="12.5" y="3.6" width="3" height="24.2" rx="1.5" fill="#F7B7D1" opacity=".75"/>' +
      '<rect x="12.5" y="11.2" width="7" height="4.4" fill="#F4F0E6"/>' +
      '<rect x="12.5" y="11.2" width="7" height="1.1" fill="#D9D3C4"/>' +
      '<path d="M12.5 24.4 h7 v1.2 a3.2 3.2 0 0 1 -3.5 2.2 a3.2 3.2 0 0 1 -3.5 -2.2 Z" fill="#E0699C"/>',
    chalk: '<rect x="12.9" y="3.6" width="6.2" height="24.2" rx="1.6" fill="#F4F2EA"/>' +
      '<rect x="12.9" y="3.6" width="2.4" height="24.2" rx="1.2" fill="#FFFFFF" opacity=".75"/>' +
      '<rect x="12.9" y="24.8" width="6.2" height="3" rx="1.1" fill="#DCD8CC"/>',
    airbrush: kGovde('#8E98B0', 4.2, 18.6, 7.4, 2) + kParlak(5, 18, 7.4) +
      '<rect x="18.6" y="7.4" width="4.4" height="3" rx="1.2" fill="#5E6779"/>' +
      kBilezik(18.6, 2.4) + kUc('#C8D2E6', 21, 25.4, 1.7) +
      '<circle cx="16" cy="27" r=".85" fill="#39BFD6"/>' +
      '<circle cx="12.9" cy="26.2" r=".6" fill="#39BFD6" opacity=".6"/>' +
      '<circle cx="19.1" cy="26.2" r=".6" fill="#39BFD6" opacity=".6"/>',
    /* --- DOKULAR & ARAÇLAR --- */
    tech: kGovde('#2E7F8E', 3.6, 17.6, 6.4) + kParlak(4.4, 17, 6.4) +
      '<path d="M12.8 17.6 h6.4 l-1.3 5.2 h-3.8 Z" fill="#3FB6C9"/>' +
      '<rect x="15.45" y="22.6" width="1.1" height="5.2" rx=".45" fill="#CBD4E2"/>',
    felt: kGovde('#E0529B', 3.6, 19.8, 8) + kParlak(4.6, 19, 8) + kBilezik(19.8, 2.4) +
      '<path d="M13 22.4 h6 l-1.3 5.4 h-3.4 Z" fill="#B23A79"/>' +
      '<path d="M13.6 25.8 h4.8 l-.5 2 h-3.8 Z" fill="#8E2A5E"/>',
    dot: '<circle cx="16" cy="16" r="9.4" fill="none" stroke="#39BFD6" stroke-width="1.5" opacity=".55"/>' +
      '<circle cx="16" cy="16" r="5" fill="none" stroke="#39BFD6" stroke-width="1.6"/>' +
      '<circle cx="16" cy="16" r="2.1" fill="#39BFD6"/>',
    cross: '<circle cx="16" cy="16" r="6.6" fill="none" stroke="#39BFD6" stroke-width="1.5"/>' +
      '<path d="M16 3.6 V10 M16 22 V28.4 M3.6 16 H10 M22 16 H28.4" stroke="#39BFD6" stroke-width="1.7" stroke-linecap="round"/>' +
      '<circle cx="16" cy="16" r="1.7" fill="#E0B355"/>'
  };

  function figThumb(f) {
    if (f === "off") return '<svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M5.5 2.8 5.5 16.4 9.1 13.2 16.6 13.2 Z" opacity=".9"/>' +
      '<path d="M3.2 3.2 20.8 20.8" opacity=".6"/></svg>';
    /* Kartta figürün KENDİ malzeme renkleri kullanılır (bkz. kartSVG).
       Elde görseli olmayan bir figür olursa eski yol yedek olarak çalışır,
       yani panel hiçbir koşulda boş kart göstermez. */
    if (KART_IC[f]) return kartSVG(KART_IC[f]);
    var ink = inkColor(), edge = P.outline ? "#FFFFFF" : "rgba(0,0,0,.55)";
    var inner = body(f, ink, edge);
    var i = inner.indexOf("</defs>");
    var d = i >= 0 ? inner.slice(0, i + 7) : "";
    var gpart = i >= 0 ? inner.slice(i + 7) : inner;
    gpart = gpart.replace('transform="translate(3.5 28.5) rotate(45)"',
                          'transform="translate(13.6 30.2) rotate(14) scale(1.02)"');
    return '<svg width="46" height="46" viewBox="0 0 32 32">' + d + gpart + "</svg>";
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
      return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 32 32" style="filter:drop-shadow(0 2px 6px rgba(0,0,0,.35))">' +
        body(f, ink, edge) + ringSVG(f, edge, ink) + "</svg>";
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
