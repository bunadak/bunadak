/* ============================================================================
   TEMA STÜDYOSU — uygulamanın rengini baştan kur
   ----------------------------------------------------------------------------
   Hazır temalar güzeldi ama kapalıydı: beğenmediğin bir tonu değiştiremiyordun.
   Bu katman uygulamanın bütün renk belirteçlerini (vurgu, ikinci vurgu,
   yüzeyler, çizgiler, metin) tek bir yerden sürülebilir hâle getirir.

   Tasarım kararı — AZ AMA DOĞRU DENETİM:
   On üç değişkeni tek tek elle ayarlamak kimseyi mutlu etmez; uyumsuz bir
   palet çıkar. Bunun yerine DÖRT anlamlı renk sorulur —
     · Vurgu          (düğmeler, etkin durumlar)
     · İkinci vurgu   (onay, ölçüm, ikincil göstergeler)
     · Zemin          (uygulamanın temel yüzeyi)
     · Metin
   gerisi bunlardan TÜRETİLİR: yüzey basamakları (p1·p2·p3·çizgi) zeminden
   eşit aydınlık adımlarıyla, ikincil metin rengi metinle zeminin
   karışımından, vurgu üstü mürekkep ise vurgunun parlaklığından.
   "Derinlik" basamak büyüklüğünü, "Yumuşaklık" ikincil metnin solukluğunu
   ayarlar. Böylece hangi rengi seçersen seç palet tutarlı kalır.

   RENK TEORİSİ: Harmoni düğmeleri ikinci vurguyu vurgunun renk çemberindeki
   konumundan üretir — tamamlayıcı (180°), analog (+30°), üçlü (120°),
   bölünmüş tamamlayıcı (150°).

   OKUNABİLİRLİK DENETİMİ: Her değişiklikte WCAG 2.1 bağıntı oranı hesaplanır
   ve üç kritik çift (gövde metni, ikincil metin, vurgu üstü yazı) için AA/AAA
   rozetiyle gösterilir. Güzel ama okunmayan bir tema, tema değildir.

   KARANLIK MODLA İLİŞKİ: Stüdyo değişkenleri :root'a yazar; karanlık modun
   arayüz katmanı body'ye yazar ve DOM'da daha derinde olduğu için açıkken o
   kazanır. Karanlık modu kapattığın an senin temana geri dönülür. İkisi
   birbirini bozmaz.

   Hazır temalar hiçbir koşulda kaybolmaz: stüdyo kapatıldığında tüm
   geçersiz kılmalar kaldırılır ve seçili hazır tema aynen geri gelir.
   ========================================================================= */
(function () {
  'use strict';
  const KEY = 'notis_studio1';
  const $i = (x) => document.getElementById(x);
  const kok = () => document.documentElement;

  /* --------------------------------------------------------- RENK MATEMATİĞİ */
  function hex2rgb(h) {
    h = String(h || '').trim().replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h, 16);
    if (!isFinite(n)) return { r: 0, g: 0, b: 0 };
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  const iki = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  const rgb2hex = (c) => '#' + iki(c.r) + iki(c.g) + iki(c.b);

  function rgb2hsl({ r, g, b }) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0;
    if (d) {
      if (mx === r) h = ((g - b) / d) % 6;
      else if (mx === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60; if (h < 0) h += 360;
    }
    const l = (mx + mn) / 2;
    const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
    return { h, s: s * 100, l: l * 100 };
  }
  function hsl2rgb({ h, s, l }) {
    h = ((h % 360) + 360) % 360; s = Math.max(0, Math.min(100, s)) / 100; l = Math.max(0, Math.min(100, l)) / 100;
    const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
    let p = [0, 0, 0];
    if (h < 60) p = [c, x, 0]; else if (h < 120) p = [x, c, 0]; else if (h < 180) p = [0, c, x];
    else if (h < 240) p = [0, x, c]; else if (h < 300) p = [x, 0, c]; else p = [c, 0, x];
    return { r: (p[0] + m) * 255, g: (p[1] + m) * 255, b: (p[2] + m) * 255 };
  }
  const hslHex = (h) => rgb2hex(hsl2rgb(h));

  /* WCAG 2.1 bağıl parlaklık ve bağıntı oranı */
  function parlak(hex) {
    const { r, g, b } = hex2rgb(hex);
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4) };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  }
  function oran(a, b) {
    const l1 = parlak(a), l2 = parlak(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }
  function karis(a, b, t) {
    const A = hex2rgb(a), B = hex2rgb(b);
    return rgb2hex({ r: A.r + (B.r - A.r) * t, g: A.g + (B.g - A.g) * t, b: A.b + (B.b - A.b) * t });
  }

  /* ------------------------------------------------------------- DURUM */
  const DEF = {
    on: false,
    acc: '#FFB454', acc2: '#4FE3C1', zemin: '#131A36', metin: '#EAEDFF',
    derinlik: 7,      // yüzey basamağı (aydınlık puanı)
    yumusak: 42,      // ikincil metnin zemine karışma oranı %
    kayitli: [],      // [{ad, t:{...}}]
  };
  let P = yukle();

  function yukle() {
    let o = {}; try { o = JSON.parse(localStorage.getItem(KEY) || '{}') || {} } catch (_) { }
    const out = {}; for (const k in DEF) out[k] = (o[k] === undefined ? (Array.isArray(DEF[k]) ? [] : DEF[k]) : o[k]);
    if (!Array.isArray(out.kayitli)) out.kayitli = [];
    return out;
  }
  function kaydet() { try { localStorage.setItem(KEY, JSON.stringify(P)) } catch (_) { } }

  /* Dört renkten tam paleti türet */
  function palet(t) {
    const z = rgb2hsl(hex2rgb(t.zemin));
    const koyu = z.l < 50;                       // yön: koyu temada aydınlanarak yüksel
    const d = Math.max(2, Math.min(16, t.derinlik));
    const bas = (i) => {
      const l = koyu ? z.l + d * i : z.l - d * i;
      return hslHex({ h: z.h, s: z.s * (1 - 0.035 * i), l: Math.max(2, Math.min(98, l)) });
    };
    const bg = hslHex({ h: z.h, s: z.s, l: Math.max(2, Math.min(98, koyu ? z.l - d * 0.9 : z.l + d * 0.9)) });
    const p1 = bas(0), p2 = bas(1), p3 = bas(2), line = bas(2.6);
    const tx = t.metin;
    const mut = karis(tx, p1, Math.max(.1, Math.min(.85, t.yumusak / 100)));
    /* Vurgu üstü mürekkep PARLAKLIK EŞİĞİYLE değil, GERÇEK KONTRASTLA seçilir.
       Eşik yöntemi orta tonlu vurgularda yanlış tarafı seçiyordu: mor bir
       vurguda beyaz 4.35:1 verirken koyu mürekkep 4.60:1 veriyor ve AA
       sınırını ancak koyu geçiyor. Hangisi daha okunur çıkıyorsa o kullanılır. */
    const KOYU_INK = '#1A1204';
    const accInk = oran('#FFFFFF', t.acc) >= oran(KOYU_INK, t.acc) ? '#FFFFFF' : KOYU_INK;
    return { bg, p1, p2, p3, line, tx, mut, acc: t.acc, accInk, acc2: t.acc2 };
  }

  function uygula() {
    const k = kok();
    const DEGS = ['--bg', '--p1', '--p2', '--p3', '--line', '--tx', '--mut', '--acc', '--acc-ink', '--acc2'];
    if (!P.on) { DEGS.forEach(d => k.style.removeProperty(d)); rapor(); return }
    const q = palet(P);
    k.style.setProperty('--bg', q.bg); k.style.setProperty('--p1', q.p1);
    k.style.setProperty('--p2', q.p2); k.style.setProperty('--p3', q.p3);
    k.style.setProperty('--line', q.line); k.style.setProperty('--tx', q.tx);
    k.style.setProperty('--mut', q.mut); k.style.setProperty('--acc', q.acc);
    k.style.setProperty('--acc-ink', q.accInk); k.style.setProperty('--acc2', q.acc2);
    rapor();
  }

  /* --------------------------------------------------- DIŞA / İÇE AKTARMA */
  function disa() {
    const t = { a: P.acc, b: P.acc2, z: P.zemin, m: P.metin, d: P.derinlik, y: P.yumusak };
    try { return 'NOTIS1-' + btoa(unescape(encodeURIComponent(JSON.stringify(t)))).replace(/=+$/, '') }
    catch (_) { return '' }
  }
  function ice(kod) {
    try {
      const s = String(kod || '').trim().replace(/^NOTIS1-/, '');
      const t = JSON.parse(decodeURIComponent(escape(atob(s))));
      if (!t || !/^#[0-9a-f]{3,8}$/i.test(t.a || '')) return false;
      P.acc = t.a; P.acc2 = t.b || P.acc2; P.zemin = t.z || P.zemin; P.metin = t.m || P.metin;
      P.derinlik = +t.d || P.derinlik; P.yumusak = +t.y || P.yumusak; P.on = true;
      kaydet(); senk(); uygula(); return true;
    } catch (_) { return false }
  }

  /* ------------------------------------------------- OKUNUR YAP (onarım)
     Raporlamak yetmez; düzeltmeyi de önermek gerekir. Zayıf çıkan her çift
     için EN KÜÇÜK düzeltme aranır: rengin tonu ve doygunluğu korunur,
     yalnız AYDINLIĞI en yakın geçerli değere kaydırılır. Böylece seçtiğin
     renk kimliğini kaybetmeden okunur hâle gelir. */
  const HEDEF = 4.6;                 // AA sınırının (4.5) hemen üstü
  function enYakinAydinlik(hex, olc) {
    const h = rgb2hsl(hex2rgb(hex));
    if (olc(hslHex(h)) >= HEDEF) return null;
    for (let d = 1; d <= 70; d++) {
      for (const l of [h.l - d, h.l + d]) {
        if (l < 3 || l > 97) continue;
        const c = hslHex({ h: h.h, s: h.s, l });
        if (olc(c) >= HEDEF) return c;
      }
    }
    return null;
  }
  function okunurYap() {
    const q = palet(P);
    let degisti = [];
    /* 1) vurgu üstü yazı */
    const yeniAcc = enYakinAydinlik(P.acc, (c) => Math.max(oran('#FFFFFF', c), oran('#1A1204', c)));
    if (yeniAcc) { P.acc = yeniAcc; degisti.push('vurgu') }
    /* 2) gövde metni — önce METNİ kaydır */
    const p1 = palet(P).p1;
    const yeniTx = enYakinAydinlik(P.metin, (c) => oran(c, p1));
    if (yeniTx) { P.metin = yeniTx; degisti.push('metin') }
    /* 2b) Orta tonlu bir zeminde (gri gibi) HİÇBİR metin rengi AA'yı geçemez:
       ne siyah ne beyaz yeter. Böyle bir durumda metni değil ZEMİNİ kaydırmak
       gerekir — rengin tonu ve doygunluğu korunur, yalnız aydınlığı en yakın
       geçerli değere taşınır. */
    if (oran(palet(P).tx, palet(P).p1) < 4.5) {
      const tx = P.metin;
      const yeniZ = enYakinAydinlik(P.zemin, (c) => {
        const gec = { ...P, zemin: c };
        return oran(tx, palet(gec).p1);
      });
      if (yeniZ) { P.zemin = yeniZ; degisti.push('zemin') }
    }
    /* 3) ikincil metin — karışma oranını 3:1 sınırına kadar azalt */
    let guard = 0;
    while (oran(palet(P).mut, palet(P).p1) < 3 && P.yumusak > 15 && guard++ < 20) P.yumusak -= 5;
    if (guard) degisti.push('ikincil metin');
    kaydet(); senk(); uygula();
    return degisti;
  }

  /* ----------------------------------------------------- OKUNABİLİRLİK */
  function rozet(o, esik) {
    const v = o.toFixed(2) + ':1';
    if (o >= 7) return ['AAA', 'iyi', v];
    if (o >= 4.5) return ['AA', 'iyi', v];
    if (o >= esik) return ['AA·büyük', 'orta', v];
    return ['Zayıf', 'kotu', v];
  }
  function rapor() {
    const el = $i('stRapor'); if (!el) return;
    const q = P.on ? palet(P) : null;
    const oku = (d) => (getComputedStyle(kok()).getPropertyValue(d) || '').trim();
    const p1 = q ? q.p1 : oku('--p1'), tx = q ? q.tx : oku('--tx'),
          mut = q ? q.mut : oku('--mut'), acc = q ? q.acc : oku('--acc'),
          ink = q ? q.accInk : oku('--acc-ink');
    const sat = [
      ['Gövde metni', oran(tx, p1), 4.5],
      ['İkincil metin', oran(mut, p1), 3],
      ['Vurgu üstü yazı', oran(ink, acc), 4.5],
    ];
    const zayif = sat.some(([, o, e]) => o < e);
    el.innerHTML = sat.map(([ad, o, e]) => {
      const [r, s, v] = rozet(o, e);
      return '<span class="st-chip ' + s + '"><b>' + ad + '</b> ' + v + ' <i>' + r + '</i></span>';
    }).join('') + (zayif && P.on
      ? '<button type="button" class="st-fix" id="stFix">⚡ Okunur yap</button>' : '');
    const f = $i('stFix');
    if (f) f.addEventListener('click', () => {
      const d = okunurYap();
      try { toast(d.length ? ('Düzeltildi: ' + d.join(', ')) : 'Bu palet için daha iyisi bulunamadı') } catch (_) { }
    });
  }

  /* ----------------------------------------------------------- ARAYÜZ */
  function E(h) { const d = document.createElement('div'); d.innerHTML = h; return d.firstElementChild }

  function kur() {
    const host = $i('sp-app'); if (!host || $i('stAcc')) return;

    const sec = E('<div class="pkx-sec">Tema Stüdyosu<span class="pkx-sub">kendi paletini kur — hazır temalar korunur</span></div>');
    const ack = E('<div class="d" style="margin:0 0 10px">' +
      'Dört renk seçersin; yüzey basamakları, çizgi tonu ve ikincil metin bunlardan ' +
      'tutarlı biçimde türetilir — böylece hangi rengi seçersen seç palet dağılmaz. ' +
      'Her değişiklikte okunabilirlik WCAG bağıntı oranıyla denetlenir. Kapattığın an ' +
      'seçili hazır tema aynen geri gelir; karanlık mod açıkken o öncelikli olur.</div>');

    const ac = E('<div class="set-row"><div><div class="t">🎛️ Özel Tema</div>' +
      '<div class="d" id="stDurum"></div></div>' +
      '<label class="sw-toggle"><input type="checkbox" id="stOn"><i></i></label></div>');

    const renkler = E('<div class="set-row" id="stRenkRow"><div><div class="t">🎨 Dört Renk</div>' +
      '<div class="d">Vurgu · İkinci vurgu · Zemin · Metin. Gerisi bu dörtlüden türetilir.</div></div>' +
      '<div class="st-cols">' +
      '<label><span>Vurgu</span><input type="color" id="stAcc"></label>' +
      '<label><span>İkinci</span><input type="color" id="stAcc2"></label>' +
      '<label><span>Zemin</span><input type="color" id="stZemin"></label>' +
      '<label><span>Metin</span><input type="color" id="stMetin"></label>' +
      '</div></div>');

    const harmoni = E('<div class="set-row" id="stHarmRow"><div><div class="t">🧭 Renk Harmonisi</div>' +
      '<div class="d">İkinci vurguyu, vurgunun renk çemberindeki konumundan üretir. ' +
      'Tamamlayıcı en yüksek kontrastı, analog en sakin uyumu verir.</div></div>' +
      '<div class="pk-seg" id="stHarm" style="flex:0 0 auto">' +
      '<button type="button" data-h="180">Tamamlayıcı</button>' +
      '<button type="button" data-h="30">Analog</button>' +
      '<button type="button" data-h="120">Üçlü</button>' +
      '<button type="button" data-h="150">Bölünmüş</button></div></div>');

    const der = E('<div class="set-row" id="stDerRow"><div><div class="t">📶 Derinlik</div>' +
      '<div class="d" id="stDerOut"></div></div>' +
      '<input type="range" id="stDer" min="3" max="14" step="1"></div>');
    const yum = E('<div class="set-row" id="stYumRow"><div><div class="t">🫧 Yumuşaklık</div>' +
      '<div class="d" id="stYumOut"></div></div>' +
      '<input type="range" id="stYum" min="15" max="70" step="5"></div>');

    const rap = E('<div class="set-row" id="stRaporRow" style="display:block"><div class="t">✅ Okunabilirlik</div>' +
      '<div class="d">WCAG 2.1 bağıntı oranı. <b>AA</b> gövde metni için alt sınır (4.5:1), ' +
      '<b>AAA</b> en iyi okunurluk (7:1). Zayıf çıkan bir çift varsa metni ya da zemini ' +
      'biraz daha ayırmak gerekir.</div><div class="st-rapor" id="stRapor"></div></div>');

    const kaydetRow = E('<div class="set-row" id="stKayitRow"><div><div class="t">💾 Temalarım</div>' +
      '<div class="d">Beğendiğin paleti adlandırıp sakla; tek dokunuşla geri dön. ' +
      'Kayıtlı temalar bu bilgisayarda tutulur.</div>' +
      '<div class="st-list" id="stList"></div></div>' +
      '<div style="display:flex;gap:8px;flex:0 0 auto">' +
      '<input type="text" id="stAd" placeholder="Tema adı" maxlength="24" style="width:130px">' +
      '<button type="button" class="cta" id="stSave">Kaydet</button></div></div>');

    const paylas = E('<div class="set-row" id="stKodRow"><div><div class="t">🔗 Tema Kodu</div>' +
      '<div class="d">Paletini tek bir kod olarak kopyala, başka bir makinede yapıştır. ' +
      'Kod yalnız renkleri taşır — hiçbir çizim ya da kişisel veri içermez.</div></div>' +
      '<div style="display:flex;gap:8px;flex:0 0 auto">' +
      '<input type="text" id="stKod" placeholder="NOTIS1-…" style="width:150px">' +
      '<button type="button" class="ghost" id="stCopy">Kopyala</button>' +
      '<button type="button" class="ghost" id="stPaste">Uygula</button>' +
      '<button type="button" class="ghost" id="stReset">Sıfırla</button></div></div>');

    /* Tema ızgarasının hemen altına, "Düzen" başlığının önüne */
    const duzen = Array.from(host.querySelectorAll('.set-sec-t, .pkx-sec'))
      .find(x => /^\s*Düzen/.test(x.textContent));
    const koy = (x) => { if (duzen && duzen.parentNode) duzen.parentNode.insertBefore(x, duzen); else host.appendChild(x) };
    [sec, ack, ac, renkler, harmoni, der, yum, rap, kaydetRow, paylas].forEach(koy);

    /* --- bağlama --- */
    $i('stOn').addEventListener('change', e => {
      P.on = e.target.checked;
      if (P.on) {   // ilk açılışta mevcut temadan başla: sıçrama olmasın
        const g = getComputedStyle(kok());
        const al = (d, y) => { const v = (g.getPropertyValue(d) || '').trim(); return /^#/.test(v) ? v : y };
        if (!P.__kuruldu) {
          P.acc = al('--acc', P.acc); P.acc2 = al('--acc2', P.acc2);
          P.zemin = al('--p1', P.zemin); P.metin = al('--tx', P.metin);
          P.__kuruldu = 1;
        }
      }
      kaydet(); senk(); uygula();
      try { toast(P.on ? 'Özel tema açık 🎛️' : 'Hazır temaya dönüldü') } catch (_) { }
    });
    for (const [id, k] of [['stAcc', 'acc'], ['stAcc2', 'acc2'], ['stZemin', 'zemin'], ['stMetin', 'metin']])
      $i(id).addEventListener('input', e => { P[k] = e.target.value; P.on = true; kaydet(); senk(); uygula() });
    $i('stHarm').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const h = rgb2hsl(hex2rgb(P.acc));
      P.acc2 = hslHex({ h: h.h + (+b.dataset.h), s: Math.max(35, h.s), l: Math.max(38, Math.min(70, h.l)) });
      P.on = true; kaydet(); senk(); uygula();
    });
    $i('stDer').addEventListener('input', e => { P.derinlik = +e.target.value; kaydet(); senk(); uygula() });
    $i('stYum').addEventListener('input', e => { P.yumusak = +e.target.value; kaydet(); senk(); uygula() });

    $i('stSave').addEventListener('click', () => {
      const ad = ($i('stAd').value || '').trim() || ('Tema ' + (P.kayitli.length + 1));
      P.kayitli = P.kayitli.filter(x => x.ad !== ad);
      P.kayitli.unshift({ ad, t: { acc: P.acc, acc2: P.acc2, zemin: P.zemin, metin: P.metin, derinlik: P.derinlik, yumusak: P.yumusak } });
      if (P.kayitli.length > 12) P.kayitli.length = 12;
      $i('stAd').value = ''; kaydet(); senk();
      try { toast('“' + ad + '” kaydedildi 💾') } catch (_) { }
    });
    $i('stList').addEventListener('click', e => {
      const sil = e.target.closest('.st-x'), kart = e.target.closest('.st-item');
      if (!kart) return;
      const ad = kart.dataset.ad;
      if (sil) {
        P.kayitli = P.kayitli.filter(x => x.ad !== ad); kaydet(); senk();
        try { toast('“' + ad + '” silindi') } catch (_) { }
        return;
      }
      const t = (P.kayitli.find(x => x.ad === ad) || {}).t; if (!t) return;
      Object.assign(P, t); P.on = true; kaydet(); senk(); uygula();
      try { toast('“' + ad + '” uygulandı 🎨') } catch (_) { }
    });
    $i('stCopy').addEventListener('click', async () => {
      const k = disa(); $i('stKod').value = k;
      try { await navigator.clipboard.writeText(k); toast('Tema kodu kopyalandı 🔗') }
      catch (_) { try { $i('stKod').select() } catch (__) { } }
    });
    $i('stPaste').addEventListener('click', () => {
      const ok = ice($i('stKod').value);
      try { toast(ok ? 'Tema kodu uygulandı 🎨' : 'Kod okunamadı — NOTIS1- ile başlamalı') } catch (_) { }
    });
    $i('stReset').addEventListener('click', () => {
      P.on = false; P.__kuruldu = 0; kaydet(); senk(); uygula();
      try { toast('Hazır temaya dönüldü') } catch (_) { }
    });
    senk();
  }

  function senk() {
    if (!$i('stOn')) return;
    $i('stOn').checked = !!P.on;
    const d = $i('stDurum');
    if (d) d.textContent = P.on
      ? 'Açık — renkler senin paletinden geliyor'
      : 'Kapalı — yukarıdaki hazır temalar geçerli';
    for (const id of ['stRenkRow', 'stHarmRow', 'stDerRow', 'stYumRow', 'stKodRow'])
      { const n = $i(id); if (n) n.style.display = P.on ? '' : 'none' }
    /* TEK DOĞRULUK KAYNAĞI: stüdyo açıkken eski tekil "Vurgu Rengi" satırı
       gizlenir — iki ayrı yerden aynı değişkeni sürmek, açıklanamayan
       davranışın bir başka adıdır. Stüdyo kapalıyken o satır geri gelir ve
       hazır temalar üstünde tek başına çalışmayı sürdürür. */
    try {
      const eski = $i('oAccent'); const sat = eski && eski.closest('.set-row');
      if (sat) sat.style.display = P.on ? 'none' : '';
    } catch (_) { }
    for (const [id, k] of [['stAcc', 'acc'], ['stAcc2', 'acc2'], ['stZemin', 'zemin'], ['stMetin', 'metin']])
      { const n = $i(id); if (n) n.value = P[k] }
    const dr = $i('stDer'); if (dr) dr.value = P.derinlik;
    const ym = $i('stYum'); if (ym) ym.value = P.yumusak;
    const dro = $i('stDerOut');
    if (dro) dro.textContent = P.derinlik + ' puan — yüzeyler arasındaki aydınlık farkı; ' +
      (P.derinlik <= 5 ? 'düz ve sakin' : P.derinlik >= 11 ? 'belirgin katmanlı' : 'dengeli');
    const ymo = $i('stYumOut');
    if (ymo) ymo.textContent = '%' + P.yumusak + ' — ikincil metnin zemine karışma oranı';
    const l = $i('stList');
    if (l) l.innerHTML = P.kayitli.length
      ? P.kayitli.map(x => '<button type="button" class="st-item" data-ad="' + x.ad.replace(/"/g, '') + '">' +
          '<i style="background:' + x.t.acc + '"></i><i style="background:' + x.t.acc2 + '"></i>' +
          '<i style="background:' + x.t.zemin + '"></i><span>' + x.ad + '</span>' +
          '<em class="st-x" title="Sil">✕</em></button>').join('')
      : '<span class="st-bos">Henüz kayıtlı tema yok.</span>';
    rapor();
  }

  /* Açılışta renkleri HEMEN uygula (arayüz çizilmeden) — tema sıçraması olmasın */
  try { if (P.on) uygula() } catch (_) { }

  function boot() { kur(); uygula() }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 880));
  else setTimeout(boot, 880);

  window.proStudio = {
    opts: () => P, apply: uygula, palette: () => palet(P),
    contrast: oran, export: disa, import: ice, fix: okunurYap,
    set: (t) => { Object.assign(P, t); P.on = true; kaydet(); senk(); uygula() },
    off: () => { P.on = false; kaydet(); senk(); uygula() },
  };
})();
