/* ============================================================================
   METİN ARACI — tuvale doğrudan yazmak
   ----------------------------------------------------------------------------
   Metin aracı çalışıyordu ama tek bir yüzü, tek bir boyu ve tek bir hizası
   vardı: tahtaya not düşmek için fazla resmî, el çizimi bir tahtaya da
   yabancı duruyordu.

   Üç seçenek üst panele, yalnız metin aracı seçiliyken gelir:
     · Yüz   — El Yazısı · Düz · Daktilo
     · Boy   — S · M · L · XL
     · Hiza  — sola · ortaya · sağa

   Yazı tipleri Windows'ta kurulu gelen ailelerden seçildi (bkz. TEXTFONTS):
   uygulama çevrimdışıdır, ağdan yazı tipi çekemez.

   Ayrıca Enter: başka bir şey yazmıyorken Enter'a basmak imlecin durduğu
   yerde metin kutusunu açar. Araç seçili değilse metin aracına geçer.
   ========================================================================= */
(function () {
  'use strict';
  const $i = (x) => document.getElementById(x);
  const KEY = 'notis_metin1';

  const YUZLER = [['el', 'El Yazısı', 'Aa'], ['duz', 'Düz', 'Aa'], ['kod', 'Daktilo', 'Aa']];
  const BOYLAR = [['S', 18], ['M', 24], ['L', 34], ['XL', 48]];
  const HIZALAR = [
    ['left', 'Sola hizala', 'M3 5h14M3 9.5h9M3 14h12'],
    ['center', 'Ortala', 'M3 5h14M5.5 9.5h9M4 14h12'],
    ['right', 'Sağa hizala', 'M3 5h14M8 9.5h9M5 14h12'],
  ];

  function yukle() {
    let o = {}; try { o = JSON.parse(localStorage.getItem(KEY) || '{}') || {} } catch (_) { }
    return { yuz: o.yuz || 'el', boy: +o.boy || 24, hiza: o.hiza || 'left' };
  }
  let P = yukle();
  function kaydet() { try { localStorage.setItem(KEY, JSON.stringify(P)) } catch (_) { } }

  /* Seçimi motora yaz. textFont/textAlign klasik betikte üst düzey let
     bildirimleridir: global sözcüksel kapsamda dururlar ve adla atanabilirler. */
  function uygula() {
    try { textFont = P.yuz } catch (_) { }
    try { textAlign = P.hiza } catch (_) { }
    try { DEF.text = P.boy } catch (_) { }
    try { if (typeof syncTextEditPos === 'function') syncTextEditPos() } catch (_) { }
  }

  function E(h) { const d = document.createElement('div'); d.innerHTML = h; return d.firstElementChild }

  function serit() {
    const box = $i('toolOpts'); if (!box) return;
    if (typeof tool === 'undefined' || tool !== 'text') return;
    if (box.querySelector('#mtSerit')) return;

    const s = E('<span id="mtSerit" class="mt-serit"></span>');

    const gYuz = E('<span class="mt-grp" id="mtYuz"></span>');
    for (const [id, ad, ornek] of YUZLER)
      gYuz.appendChild(E('<button type="button" class="mt-y' + (id === P.yuz ? ' on' : '') +
        '" data-y="' + id + '" title="' + ad + '">' + ornek + '</button>'));

    const gBoy = E('<span class="mt-grp" id="mtBoy"></span>');
    for (const [ad, px] of BOYLAR)
      gBoy.appendChild(E('<button type="button" class="mt-b' + (px === P.boy ? ' on' : '') +
        '" data-b="' + px + '" title="' + px + ' px">' + ad + '</button>'));

    const gHiz = E('<span class="mt-grp" id="mtHiz"></span>');
    for (const [id, ad, d] of HIZALAR)
      gHiz.appendChild(E('<button type="button" class="mt-h' + (id === P.hiza ? ' on' : '') +
        '" data-h="' + id + '" title="' + ad + '"><svg width="17" height="17" viewBox="0 0 20 20" ' +
        'fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="' + d + '"/></svg></button>'));

    s.append(gYuz, gBoy, gHiz);
    box.appendChild(s);

    const sec = (grup, sinif, oku, yaz) => grup.addEventListener('click', e => {
      const b = e.target.closest('.' + sinif); if (!b) return;
      yaz(oku(b)); kaydet(); uygula();
      grup.querySelectorAll('.' + sinif).forEach(x => x.classList.toggle('on', x === b));
      /* Bir metin düzenleniyorsa değişiklik anında görünsün. */
      try { if (typeof syncTextEditPos === 'function') syncTextEditPos() } catch (_) { }
      try { if (typeof textEdit !== 'undefined' && textEdit) textEdit.style.textAlign = P.hiza } catch (_) { }
    });
    sec(gYuz, 'mt-y', b => b.dataset.y, v => P.yuz = v);
    sec(gBoy, 'mt-b', b => +b.dataset.b, v => P.boy = v);
    sec(gHiz, 'mt-h', b => b.dataset.h, v => P.hiza = v);

    try { if (window.proI18n && window.proI18n.lang() !== 'tr') window.proI18n.apply() } catch (_) { }
  }

  function seritBagla() {
    if (typeof window.renderOpts !== 'function' || window.renderOpts.__mt) return;
    const ro = window.renderOpts;
    const w = function () { const r = ro.apply(this, arguments); try { serit() } catch (_) { } return r };
    w.__mt = true; w.__orig = ro; window.renderOpts = w;
    serit();
  }

  /* --------------------------------------------------- ENTER İLE YAZMAYA BAŞLA
     Excalidraw'daki gibi: tuvalde Enter'a basınca imlecin durduğu yerde yazı
     kutusu açılır. Zaten bir alanda yazarken, bir iletişim kutusu açıkken ya
     da bir metni düzenlerken devreye girmez. */
  let sonNokta = null;
  function nokta(e) {
    try {
      const r = stage.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
      sonNokta = { clientX: e.clientX, clientY: e.clientY };
    } catch (_) { }
  }

  function enterIle() {
    try {
      if (typeof openTextEditor !== 'function') return false;
      if (typeof textEdit !== 'undefined' && textEdit && textEdit.style.display === 'block') return false;
      const r = stage.getBoundingClientRect();
      const ev = sonNokta || { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
      if (typeof tool === 'undefined' || tool !== 'text') setTool('text');
      openTextEditor(localPt(ev));
      return true;
    } catch (_) { return false }
  }

  function bagla() {
    document.addEventListener('pointermove', nokta, { passive: true, capture: true });
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      const a = document.activeElement;
      if (a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(a.tagName))) return;
      if (document.querySelector('dialog[open]')) return;
      if (enterIle()) { e.preventDefault(); e.stopPropagation() }
    }, true);
  }

  function boot() { uygula(); seritBagla(); bagla() }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 920));
  else setTimeout(boot, 920);

  window.proMetin = { opts: () => P, fonts: YUZLER, apply: uygula,
    set: (k, v) => { if (!(k in P)) return false; P[k] = v; kaydet(); uygula(); return true } };
})();
