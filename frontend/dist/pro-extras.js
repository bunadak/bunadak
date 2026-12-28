/* =============================================================================
 * Notis PRO — Ek Opsiyonlar (Arayüz · Renk & Şema · Kalem)
 *
 * notis.js'ten SONRA yüklenir. Çizim motorunu değiştirmez; var olan ayar
 * panellerine yeni seçenekler ekler ve bunları motorun kendi bayrakları
 * (S.oledUltra) ile CSS değişkenleri üzerinden
 * uygular. Tüm tercihler localStorage'da 'notis_pro_opts' altında saklanır.
 * ========================================================================== */
(function () {
  "use strict";

  var KEY = "notis_pro_opts";
  var DEF = {
    autoNight: false,      // 🌗 saate göre tema
    glass: 18,             // 🫧 cam efekti yoğunluğu (px)
    stream: false,         // 📺 yayın modu
    accent: "",            // 🎨 vurgu rengi (boş = temanın kendi rengi)
    palette: "canli",      // 🌈 kalem paleti şeması — fabrika ayarı CANLI
    warm: 0,               // 🌡️ gece ışığı (0–100)
    oled: false,           // 🖥️ OLED Ultra Görüntü (uygulama geneli 4K his)
    cine: "0",             // ✨ sinematik geçişler: 0=kapalı, 1=zarif, 2=belirgin
    vignette: false        // 🎬 sinema vinyeti (kayıt görünümü)
  };
  var PS = load();

  /* PALET SÜRÜMÜ — yeni fabrika ayarı bir kez uygulanır
     Kalem paleti şemasının fabrika ayarı "Canlı" oldu. Kayıt dosyasında bu
     anahtar zaten yazılı olduğu için (save() bütün alanları yazar) yalnız
     DEF'i değiştirmek mevcut kurulumlarda hiçbir şeyi değiştirmezdi.
     pro-silk'teki aynı desen kullanılıyor: sürüm damgası uyuşmuyorsa yeni
     varsayılan BİR KEZ uygulanır; kullanıcı bundan sonra Klasik'e dönerse
     tercihi kalıcı olur, bir daha üzerine yazılmaz. */
  var PALV = 2;
  function load() {
    var o = {};
    try { o = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (_) {}
    if (o.palv !== PALV) {
      o.palette = DEF.palette; o.palv = PALV;
      try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (_) {}
    }
    var out = { palv: PALV };
    for (var k in DEF) out[k] = (o[k] === undefined ? DEF[k] : o[k]);
    return out;
  }
  function save() { try { (window.notisLsSet || function (k, v) { localStorage.setItem(k, v); })(KEY, JSON.stringify(PS)); } catch (_) {} }
  function root() { return document.documentElement; }
  function has(fn) { return typeof window[fn] === "function"; }
  function redrawSafe() { try { if (typeof redraw === "function") redraw(); } catch (_) {} }
  function note(m) { try { if (typeof toast === "function") toast(m); } catch (_) {} }

  /* ------------------------------------------------------------------ PALET */
  var PALETTES = {
    klasik: ["#243B6B", "#111827", "#C0392B", "#E8590C", "#0B7285", "#2B8A3E", "#845EF7", "#FFE066"],
    canli:  ["#2563EB", "#111827", "#EF4444", "#F97316", "#06B6D4", "#22C55E", "#A855F7", "#FACC15"],
    pastel: ["#7C9CE0", "#4B5563", "#F08A8A", "#F3B07A", "#7FC8D8", "#8FD9A8", "#C4A7E7", "#EFD98A"],
    kontrast:["#0000FF", "#000000", "#E10600", "#FF6A00", "#007C86", "#008A20", "#7A00FF", "#FFC800"]
  };

  /* ------------------------------------------------------------- UYGULAYICI */
  function applyAll() {
    /* Yayın Modu ve Sinema Vinyeti kaldırıldı: anahtarları arayüzden
       çıkarıldığı gibi, daha önce açık bırakılmış kayıtlar da yok sayılır —
       görünmeyen bir ayarın arkada çalışması kabul edilemez. */
    PS.stream = false; PS.vignette = false; save();
    document.body.classList.remove("pro-stream", "pro-vignette");
    applyGlass(); applyAccent(); applyWarm(); applyPalette();
    applyOled(); applyCine();
    applyEngine(); applyAutoNight();
  }
  /* 🖥️ OLED Ultra Görüntü — uygulama geneli premium netlik:
     motor tarafında S.oledUltra tuvali kalıcı süper-örneklemeye alır (applyDPR)
     ve PDF içe aktarımını 4K dokuya yükseltir; CSS tarafında pro-theme.css'teki
     .pro-oled sınıfı gerçek siyah zemin, keskin metin ve zengin kontrast verir. */
  function applyOled() {
    document.body.classList.toggle("pro-oled", !!PS.oled);
  }
  /* ✨ Sinematik Geçişler — panel/diyalog/araç animasyonlarının karakteri */
  function applyCine() {
    document.body.classList.toggle("pro-cine1", PS.cine === "1");
    document.body.classList.toggle("pro-cine2", PS.cine === "2");
  }
  /* 🎬 Sinema Vinyeti — kayıtlara derinlik katan kenar karartması (tuvale çizilmez) */
  function applyGlass() { root().style.setProperty("--glass", (PS.glass | 0) + "px"); }
  function applyWarm() {
    var v = PS.warm | 0;
    /* Çarpma katmanı: beyazın mavisi ve yeşili kısılır, mürekkep renkleri
       birbirine karışmaz. Eskiden sepia kullanılıyordu; beyazı ısıtmıyor,
       yalnız griye döndürüyordu. */
    root().style.setProperty("--pro-warm", "none");
    var g = document.getElementById("geceIsik");
    if (v <= 0) { if (g) g.remove(); return; }
    if (!g) { g = document.createElement("div"); g.id = "geceIsik"; document.body.appendChild(g); }
    g.style.background = "rgb(255," + Math.round(255 - v * .52) + "," + Math.round(255 - v * 1.3) + ")";
  }
  function applyAccent() {
    if (!PS.accent) { root().style.removeProperty("--acc"); root().style.removeProperty("--acc-ink"); vurguKutusu(); return; }
    root().style.setProperty("--acc", PS.accent);
    root().style.setProperty("--acc-ink", luma(PS.accent) > 0.6 ? "#20160A" : "#FFFFFF");
  }
  /* Kendi rengi seçilmemişse kutu, temanın o anki vurgu rengini gösterir */
  function vurguKutusu() {
    var i = document.getElementById("oAccent"); if (!i) return;
    var c = PS.accent || getComputedStyle(root()).getPropertyValue("--acc").trim();
    if (/^#[0-9a-f]{6}$/i.test(c)) i.value = c;
  }
  new MutationObserver(function () { vurguKutusu(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  setTimeout(vurguKutusu, 2500);
  function luma(hex) {
    try {
      var n = parseInt(hex.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    } catch (_) { return 0.5; }
  }
  function applyPalette() {
    var pal = PALETTES[PS.palette] || PALETTES.klasik;
    try {
      if (typeof SWATCH !== "undefined" && Array.isArray(SWATCH)) {
        SWATCH.length = 0; pal.forEach(function (c) { SWATCH.push(c); });
        if (typeof buildSwatches === "function") buildSwatches();
      }
    } catch (_) {}
  }
  function applyEngine() {
    try {
      if (typeof S === "undefined") return;
      /* Kalem motoru ORİJİNAL: buradan kaleme dokunan hiçbir bayrak yazılmaz.
         Yalnız görüntü opsiyonu (OLED) motora bildirilir. */
      S.oledUltra = !!PS.oled;
      if (typeof applyDPR === "function") applyDPR();  // OLED → tuvali yeniden ölçekler
      redrawSafe();
    } catch (_) {}
  }
  var nightTimer = null;
  /* Gece koyu temaya geçer, gündüz KULLANICININ temasını geri getirir. Tema
     zaten koyuysa hiç dokunmaz; gece elle başka tema seçilirse o gece karışmaz. */
  function temaKoy(t) {
    root().dataset.theme = t;
    try { if (typeof renderThemes === "function") renderThemes(); if (typeof saveOpts === "function") saveOpts(); } catch (_) {}
  }
  function acikTema() { return luma(getComputedStyle(root()).getPropertyValue("--p1").trim()) > .5; }
  function applyAutoNight() {
    clearInterval(nightTimer); nightTimer = null;
    var geri = function () { var g = PS.gunTema; PS.gunTema = ""; PS.geceAtla = false; if (g && root().dataset.theme === "ink") temaKoy(g); save(); };
    if (!PS.autoNight) { if (PS.gunTema) geri(); return; }
    var tick = function () {
      /* Karanlık Mod arayüzü devraldıysa otomatik tema ona karışmaz —
         iki opsiyon aynı anda açıkken tema gidip gelmez. */
      try { if (window.proDark && proDark.active() && proDark.opts().ui) return; } catch (_) {}
      var h = new Date().getHours(), gece = h >= 19 || h < 7, su = root().dataset.theme || "ink";
      if (!gece) { if (PS.gunTema || PS.geceAtla) geri(); return; }
      if (PS.gunTema && su !== "ink") { PS.gunTema = ""; PS.geceAtla = true; save(); return; }
      if (PS.gunTema || PS.geceAtla || !acikTema()) return;
      PS.gunTema = su; save(); temaKoy("ink");
    };
    tick(); nightTimer = setInterval(tick, 60000);
  }

  /* --------------------------------------------------------------- UI KURMA */
  function el(html) { var d = document.createElement("div"); d.innerHTML = html.trim(); return d.firstChild; }
  function sec(title) { return el('<div class="set-sec-t" style="margin-top:18px">' + title + "</div>"); }
  function rowToggle(id, t, d, on, fn) {
    var r = el('<div class="set-row"><div><div class="t">' + t + '</div><div class="d">' + d +
      '</div></div><label class="sw-toggle"><input type="checkbox" id="' + id + '"><i></i></label></div>');
    var i = r.querySelector("input"); i.checked = !!on;
    i.addEventListener("change", function () { fn(i.checked); save(); });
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
  function rowSeg(id, t, d, opts, cur, fn) {
    var b = opts.map(function (o) {
      return '<button data-v="' + o[0] + '"' + (o[0] === cur ? ' class="on"' : "") + ">" + o[1] + "</button>";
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
  function rowColor(id, t, d, val, fn) {
    var r = el('<div class="set-row"><div><div class="t">' + t + '</div><div class="d">' + d +
      '</div></div><span style="display:flex;gap:8px;align-items:center">' +
      '<input type="color" id="' + id + '" value="' + (val || "#FFB454") +
      '" style="width:44px;height:30px;border:none;background:none;cursor:pointer">' +
      '<button class="ghost" id="' + id + 'Rst" style="white-space:nowrap">Sıfırla</button></span></div>');
    var i = r.querySelector("input");
    i.addEventListener("input", function () { fn(i.value); save(); });
    r.querySelector("#" + id + "Rst").addEventListener("click", function () { fn(""); save(); });
    return r;
  }

  function build() {
    /* Bölümler artık Uygulama Ayarları panelinde. #appTail, Bildirimler'in
       hemen öncesindeki çapa: katmanların eklediği bölümler oraya girer,
       böylece Bildirimler ve Sürüm her zaman en altta kalır. */
    var ui = document.getElementById("sp-app");
    var draw = document.getElementById("sp-draw");
    if (!ui || !draw || ui.dataset.proExtras) return;
    ui.dataset.proExtras = "1";
    var kuyruk = document.getElementById("appTail");
    function ekle(el) {
      if (kuyruk && kuyruk.parentNode) kuyruk.parentNode.insertBefore(el, kuyruk);
      else ekle(el);
    }

    /* ---------------- ARAYÜZ ---------------- */
    ekle(sec("Görünüm İnceliği"));
    ekle(rowToggle("oAutoNight", "🌗 Otomatik Gece Modu",
      "Akşam 19:00–07:00 arası koyu temaya, gündüz aydınlığa kendiliğinden geçer.",
      PS.autoNight, function (v) { PS.autoNight = v; applyAutoNight(); note(v ? "Otomatik gece modu açık 🌗" : "Otomatik gece modu kapalı"); }));
    ekle(rowSeg("oGlass", "🫧 Cam Efekti Yoğunluğu",
      "Panellerin arkasındaki buzlu cam bulanıklığı.",
      [["0", "Kapalı"], ["8", "Hafif"], ["18", "Normal"], ["30", "Yoğun"]], String(PS.glass),
      function (v) { PS.glass = +v; applyGlass(); }));
    ekle(rowToggle("oOled", "🖥️ OLED Ultra Görüntü",
      "Uygulamanın TAMAMI premium ekran hissine geçer: tuval kalıcı olarak en az 2× süper-örneklenir (4K his — çizimler, tahta ve arayüz yakınlaştırmada asla piksellenmez), koyu temalarda zemin gerçek OLED siyahına iner, metinler keskinleşir, renkler derinleşir. Bu opsiyon AÇIKKEN içe aktarılan PDF'ler 4K dokuya kadar yüksek çözünürlükte işlenir. YouTube kayıtları için birebir.",
      PS.oled, function (v) {
        PS.oled = v; applyOled(); applyEngine();
        note(v ? "OLED Ultra Görüntü açık 🖥️ — 4K his aktif" : "OLED Ultra Görüntü kapalı");
      }));
    ekle(rowSeg("oCine", "✨ Sinematik Geçişler",
      "Panel, diyalog ve araçların açılış-kapanışına yumuşak, yaylı premium animasyonlar katar. 'Zarif' incecik hissettirir; 'Belirgin' video anlatımlarında göze görünür şıklık verir.",
      [["0", "Kapalı"], ["1", "Zarif"], ["2", "Belirgin"]], PS.cine,
      function (v) { PS.cine = v; applyCine(); }));
    
    /* ---------------- RENK & ŞEMA ---------------- */
    ekle(sec("Pro Renk & Şema"));
    ekle(rowColor("oAccent", "🎨 Vurgu Rengi",
      "Arayüzün ana vurgu rengini kendin seç — tüm butonlar ve göstergeler uyum sağlar.",
      PS.accent || "#FFB454", function (v) { PS.accent = v; applyAccent(); }));
    ekle(rowSeg("oPalette", "🌈 Kalem Paleti Şeması",
      "Üst çubuktaki hızlı renklerin karakteri.",
      [["klasik", "Klasik"], ["canli", "Canlı"], ["pastel", "Pastel"], ["kontrast", "Kontrast"]], PS.palette,
      function (v) { PS.palette = v; applyPalette(); }));
    ekle(rowRange("oWarm", "🌡️ Gece Işığı",
      warmLabel(PS.warm), PS.warm, 0, 100, function (v, out) {
        PS.warm = v; applyWarm(); if (out) out.textContent = warmLabel(v); save();
      }));

    /* ---------------- DEPOLAMA: çözüm kaydı ---------------- */
    var st = document.getElementById("sp-storage");
    if (st && !st.dataset.proExtras) {
      st.dataset.proExtras = "1";
      var on = localStorage.getItem("notis_solve_save") !== "0";
      st.appendChild(sec("Çözüm Modu"));
      st.appendChild(rowToggle("oSolveSave", "🧮 Çözümleri kütüphaneye kaydet",
        "Çözüm modundan çıkarken soru ve çözümün kütüphaneye otomatik kaydedilir.",
        on, function (v) { try { localStorage.setItem("notis_solve_save", v ? "1" : "0"); } catch (_) {} }));
    }
  }
  function warmLabel(v) { return v <= 0 ? "Kapalı — doğal renkler" : "%" + v + " sıcaklık · gece için göz dostu"; }

  /* ------------------------------------------------------------------- BOOT */
  function boot() {
    build();
    applyAll();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { setTimeout(boot, 600); });
  } else setTimeout(boot, 600);
})();
