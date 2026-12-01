/* ============================================================================
   PRO ARAYÜZ — GERÇEK YETENEKLER
   ----------------------------------------------------------------------------
   "Pro Arayüz" bölümündeki altı anahtarın hepsi gövdeye bir sınıf ekleyip
   kenar, yazı ağırlığı ya da bulanıklık değiştiriyordu. Hepsi çalışıyordu
   ama hiçbiri bir YETENEK değildi: görünüm inceliğiydi. "Pro" başlığı altında
   bir kullanıcının beklediği şey, uygulamanın onsuz yapamadığı bir şeyi
   yapabilmesidir.

   Bu katman üç gerçek yetenek ekler ve kozmetik olanları dürüst bir başlık
   altına ayırır:

     1) ARAYÜZ ÖLÇEĞİ (%85–%130) — araç rayı, üst panel, simgeler ve yazılar
        birlikte ölçeklenir. 4K ekranda arayüz minicik kalıyordu, küçük
        dizüstünde ise tuvali yiyordu. Çalışma alanı ölçekten etkilenmez:
        ızgara değiştiği için motor tuvali yeniden ölçer.

     2) PENCERE HER ZAMAN ÜSTTE — tahta başka bir uygulamanın üstünde durur;
        tarayıcıya, sunuma ya da bir videoya üstünden çizebilirsin. Masaüstü
        yeteneğidir, Go tarafına eklenen SetAlwaysOnTop ile yapılır.

     3) PENCERE ÇERÇEVESİ HATIRLANIR — uygulamayı hangi konum ve boyutta
        kapattıysan bir sonraki açılışta aynı çerçevede açılır.

   2 ve 3 yalnız masaüstü gövdesinde çalışır; tarayıcıda satır görünür ama
   "yalnız uygulamada" olarak işaretlenir — var olmayan bir şeyi varmış gibi
   göstermek bu bölümün asıl sorunuydu.
   ========================================================================= */
(function () {
  'use strict';
  const KS = 'notis_uiscale', KT = 'notis_ontop', KB = 'notis_winbox', KBON = 'notis_winbox_on';
  const $i = (x) => document.getElementById(x);
  const api = () => { try { return window.go && window.go.main && window.go.main.App } catch (_) { return null } };
  const masaustu = () => !!(api() && api().SetAlwaysOnTop);

  /* ------------------------------------------------- 1) ARAYÜZ ÖLÇEĞİ */
  let st = null;
  /* Fabrika ölçeği %85. Varsayılan %100'de araç rayı ve üst panel çalışma
   alanından fazla yer alıyordu; %85 tuvale belirgin biçimde daha çok yer
   bırakıyor ve yazılar hâlâ rahat okunuyor. */
const OLCEK_FAB = 85;
function oku() { const v = +(localStorage.getItem(KS) || OLCEK_FAB); return (v >= 85 && v <= 130) ? v : OLCEK_FAB }
  function olcek(yuzde) {
    const k = Math.max(85, Math.min(130, yuzde | 0)) / 100;
    if (!st) { st = document.createElement('style'); st.id = 'proUiScale'; document.head.appendChild(st) }
    if (k === 1) { st.textContent = ''; }
    else {
      const R = (n) => Math.round(n * k);
      /* Izgara ölçüleri notis.css'teki kabuk bloğuyla aynı tabandan türetilir;
         html öneki, body.compact ile eşit özgüllükte çakışmayı önler. */
      st.textContent =
        'html body{grid-template-columns:' + R(69) + 'px 1fr auto;grid-template-rows:' + R(76) + 'px 1fr;' +
        '--fl-gap:' + R(11) + 'px;--fl-r:' + R(16) + 'px}' +
        'html body.compact{grid-template-columns:' + R(55) + 'px 1fr auto;grid-template-rows:' + R(60) + 'px 1fr;' +
        '--fl-gap:' + R(9) + 'px;--fl-r:' + R(14) + 'px}' +
        /* body.compact .rtool notis.css'te 34/32 veriyor; eşit özgüllükte
           kalmamak için hem genel hem compact biçim ayrı ayrı yazılır. */
        'html body .rtool{width:' + R(42) + 'px;height:' + R(39) + 'px;border-radius:' + R(11) + 'px}' +
        'html body.compact .rtool{width:' + R(34) + 'px;height:' + R(32) + 'px;border-radius:' + R(9) + 'px}' +
        'html body .rtool svg{width:' + R(22) + 'px;height:' + R(22) + 'px}' +
        'html body .tbtn{width:' + R(32) + 'px;height:' + R(31) + 'px;border-radius:' + R(9) + 'px}' +
        'html body .tbtn svg{width:' + R(18) + 'px;height:' + R(18) + 'px}' +
        '#topbar{font-size:' + (13 * k).toFixed(2) + 'px}' +
        '#toolName{font-size:' + (12.5 * k).toFixed(2) + 'px}' +
        '.cta{font-size:' + (12 * k).toFixed(2) + 'px;padding:' + R(7) + 'px ' + R(13) + 'px}';
    }
    /* Izgara değişimi window resize olayı doğurmaz: tuval elle yenilenir. */
    try { resize() } catch (_) { }
    try { if (typeof fitSmart === 'function') fitSmart(); else if (typeof fit === 'function') fit() } catch (_) { }
    const o = $i('oScaleOut');
    if (o) o.textContent = '%' + Math.round(k * 100) + (Math.round(k * 100) === OLCEK_FAB ? ' — fabrika ayarı' : '');
  }

  /* ------------------------------------------------------------- ARAYÜZ */
  function el(h) { const d = document.createElement('div'); d.innerHTML = h; return d.firstElementChild }

  function kur() {
    /* Arayüz Ölçeği artık Uygulama Ayarları › Düzen grubunda, solak düzeni ve
       kompakt arayüzün yanında duruyor: üçü de aynı konuya ait.
       #appDuzenSon o grubun sonundaki çapadır. */
    const ui = $i('sp-app');
    if (!ui || $i('oScale')) return;
    const capa = $i('appDuzenSon');

    const rowScale = el('<div class="set-row"><div><div class="t">🔎 Arayüz Ölçeği</div>' +
      '<div class="d">Araç rayı, üst panel, simgeler ve yazılar birlikte ölçeklenir. 4K ekranda arayüz ' +
      'fazla küçük, küçük dizüstünde fazla iri kalıyordu; burada kendine göre ayarlarsın. ' +
      'Çalışma alanı daralıp genişler ama çizimlerin ölçeği değişmez — tuval yeniden ölçülür.</div>' +
      '<div class="d" id="oScaleOut" style="margin-top:6px;opacity:.85"></div></div>' +
      '<input type="range" id="oScale" min="85" max="130" step="5"></div>');

    if (capa && capa.parentNode) capa.parentNode.insertBefore(rowScale, capa);
    else ui.appendChild(rowScale);

    const sc = $i('oScale');
    sc.value = oku();
    sc.addEventListener('input', () => olcek(+sc.value));
    sc.addEventListener('change', () => {
      try { localStorage.setItem(KS, String(+sc.value)) } catch (_) { }
      try { if (typeof toast === 'function') toast('Arayüz ölçeği %' + sc.value) } catch (_) { }
    });
  }

  function boot() {
    kur();
    olcek(oku());
    /* "Her zaman üstte" ve "pencere çerçevesi hafızası" kaldırıldı:
       kullanıcı bu iki yeteneği istemedi. Geriye yalnız Arayüz Ölçeği kaldı. */
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 820));
  else setTimeout(boot, 820);

  window.proDesk = { scale: olcek, scaleValue: oku, desktop: masaustu };
})();
