/* ============================================================================
   AÇIK KALAN ÇEKMECELER — tek bir kapatma kuralı
   ----------------------------------------------------------------------------
   Şekil çekmecesini açıp hiçbir şey seçmeden bir kalem seçtiğinde çekmece
   açık kalıyordu; kütüphane paneli ve renk tekerleği için de aynısı
   geçerliydi. Her panelin kendi kapanma koşulu vardı, ortak bir kural yoktu:
   bir panel dışarı tıklamayla, biri yalnız kendi düğmesiyle kapanıyordu.

   Burada iki kural var ve ikisi de bütün panellere aynı biçimde uygulanır:

     1) ESC — ne açıksa kapatır. Sırayla değil, hepsini: şekil çekmecesi,
        renk tekerleği, komut paleti, hareket halkası, mini çubuk, kütüphane
        paneli. Kullanıcının "en azından esc yaptığımda kaybolmalı" dediği şey.

     2) ARAÇ SEÇİMİ — bir kalem ya da başka bir araç seçildiği anda GEÇİCİ
        paneller kapanır. Kütüphane paneli bunun dışındadır: o bir çalışma
        paneli, çizim yaparken açık kalması istenir; onu yalnız Esc ya da
        kendi düğmesi kapatır.

   Hiçbir panelin kendi mantığı değiştirilmedi; bu katman yalnız var olan
   kapatma yollarını (düğmeye tıklama, sınıf kaldırma) çağırır.
   ========================================================================= */
(function () {
  'use strict';
  const $i = (x) => document.getElementById(x);

  /* Geçici paneller: araç seçilince de, Esc ile de kapanır. */
  function geciciKapat() {
    let kapandi = false;
    /* .pop sınıfı taşıyan her açılır kutu — şekil çekmecesi, renk tekerleği
       ve sonradan eklenenler dâhil. */
    document.querySelectorAll('.pop.on').forEach(p => { p.classList.remove('on'); kapandi = true });
    const t = $i('shapePop'); if (t && t.classList.contains('on')) { t.classList.remove('on'); kapandi = true }
    const m = $i('miniBar'); if (m && m.classList.contains('on')) { m.classList.remove('on'); kapandi = true }
    const np = $i('neonPop'); if (np) { np.remove(); kapandi = true }
    try { if (typeof ringOpen !== 'undefined' && ringOpen) { closeRing(false); kapandi = true } } catch (_) { }
    try { if (typeof palWrap !== 'undefined' && palWrap && palWrap.classList.contains('on')) { closePalette(); kapandi = true } } catch (_) { }
    if (kapandi) odakBirak();
    return kapandi;
  }

  /* Kütüphane paneli: yalnız Esc ve kendi düğmesi. */
  function yanKapat() {
    if (!document.body.classList.contains('side-open')) return false;
    const b = $i('sideBtn'); if (b) { b.click(); return true }
    return false;
  }

  /* Kapanan panelin içinde odak kalmasın: yoksa bir sonraki Esc yutulur. */
  function odakBirak() {
    const a = document.activeElement;
    if (!a || a === document.body) return;
    const kap = a.closest('.pop, #shapePop, #palWrap, #side');
    if (!kap) return;
    const acik = kap.classList.contains('on') ||
      (kap.id === 'side' && document.body.classList.contains('side-open'));
    if (!acik) { try { a.blur() } catch (_) { } }
  }

  function hepsiKapat() { const a = geciciKapat(); const b = yanKapat(); odakBirak(); return a || b }

  /* ----------------------------------------------------------------- ESC
     Yakalama aşamasında dinlenir ama hiçbir şey kapatmadıysa olay akmaya
     devam eder: metin kutusu, ayar penceresi ve halkanın kendi Esc
     davranışları bozulmaz. */
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const a = document.activeElement;
    if (a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) {
      /* Odak bir alandaysa iki durum var ve ayırt edilmeleri şart:
         · Alan AÇIK bir panelin içindeyse Esc o panelin işidir (arama
           kutusunu temizler, kutuyu kapatır) — karışmayız.
         · Panel çoktan kapandıysa odak alanda ASILI kalmış demektir. Şekil
           panelinin arama kutusu tam olarak bunu yapıyordu: panel kapandıktan
           sonra da odakta kalıyor, ondan sonraki HER Esc "kullanıcı yazıyor"
           sanılıp yutuluyordu. Odak bırakılır ve kapatmaya devam edilir. */
      const kap = a.closest('.pop, #shapePop, #palWrap, dialog, #side');
      const acik = !kap || kap.classList.contains('on') || kap.open ||
        (kap.id === 'side' && document.body.classList.contains('side-open'));
      if (acik) return;
      try { a.blur() } catch (_) { }
    }
    if (document.querySelector('dialog[open]')) return;
    try { if (typeof textEdit !== 'undefined' && textEdit && textEdit.style.display === 'block') return } catch (_) { }
    if (hepsiKapat()) { e.preventDefault(); e.stopPropagation() }
  }, true);

  /* -------------------------------------------------------- ARAÇ SEÇİMİ
     setTool motorun tek araç değiştirme kapısı: sarmalamak hem ray
     tıklamasını, hem kısayolu, hem komut paletini kapsar. */
  function bagla() {
    if (typeof window.setTool !== 'function' || window.setTool.__kapat) return;
    const orig = window.setTool;
    const w = function () {
      /* Şekiller düğmesi aracı değiştirmez; kendi panelini açar. Bu yüzden
         kapatma setTool'a bağlanır, ray tıklamasına değil. */
      try { geciciKapat() } catch (_) { }
      return orig.apply(this, arguments);
    };
    w.__kapat = true; w.__orig = orig; window.setTool = w;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(bagla, 980));
  else setTimeout(bagla, 980);

  window.proKapat = { all: hepsiKapat, transient: geciciKapat };
})();
