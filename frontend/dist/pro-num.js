/* ============================================================================
   SAYIYA TIKLA, YAZ — kalınlık ve opaklık rozetleri
   ----------------------------------------------------------------------------
   Kaydırağı sürükleyerek 2.5'e getirmek ince iş: bir piksel kayma değeri
   bozuyor. Üst çubuktaki sayı rozetine tıklayınca rozet bir sayı alanına
   dönüşür, değeri yazıp Enter'a basarsın.

   TASARIM KARARI: Alan, değeri doğrudan motora yazmaz. Kaydırağın kendi
   value'suna yazıp 'input' olayını tetikler. Böylece kalınlığa bağlı her
   şey — seçili nesnelerin güncellenmesi, mini araç çubuğu, kalem profilleri,
   varsayılanlar — bugüne kadar nasıl çalışıyorsa aynen öyle çalışmaya devam
   eder. Tek bir yeni yol açılmaz, var olan yol kullanılır.

   Rozetin genişliği ölçülüp alana verilir: tıklayınca üst çubuk oynamaz.
   ========================================================================= */
(function () {
  'use strict';

  function kaydirak(rozet) {
    const k = rozet.closest('.ctrl') || rozet.parentElement;
    return k ? k.querySelector('input[type=range]') : null;
  }

  /* Kaydırağın adımına göre kaç ondalık gösterileceği: step 0.5 ise 1,
     step 1 ise 0. Böylece 2.5 "2.5" kalır, 100 "100.0" olmaz. */
  function basamak(r) {
    const s = String(r.step || '1');
    const i = s.indexOf('.');
    return i < 0 ? 0 : (s.length - i - 1);
  }

  function ac(rozet) {
    if (rozet.__duzen) return;
    const r = kaydirak(rozet); if (!r) return;
    const b = basamak(r);
    const en = Math.max(34, Math.ceil(rozet.getBoundingClientRect().width));

    rozet.__duzen = 1;
    const eski = rozet.textContent;
    const inp = document.createElement('input');
    inp.type = 'number'; inp.className = 'val-giris';
    inp.min = r.min; inp.max = r.max; inp.step = r.step;
    inp.value = (+r.value).toFixed(b);
    inp.style.width = en + 'px';
    rozet.textContent = '';
    rozet.appendChild(inp);
    rozet.classList.add('duzende');
    inp.focus(); inp.select();

    let bitti = false;
    const kapat = (uygula) => {
      if (bitti) return; bitti = true;
      const ham = parseFloat(inp.value);
      rozet.classList.remove('duzende');
      rozet.__duzen = 0;
      rozet.textContent = eski;                       // önce eski hâline dön
      if (!uygula || !isFinite(ham)) return;
      const v = Math.max(+r.min, Math.min(+r.max, ham));
      r.value = String(v);
      /* Motorun kendi yolu: olay zinciri bozulmasın diye 'input' yollanır. */
      r.dispatchEvent(new Event('input', { bubbles: true }));
      r.dispatchEvent(new Event('change', { bubbles: true }));
    };

    inp.addEventListener('keydown', (e) => {
      e.stopPropagation();                            // kısayollar devreye girmesin
      if (e.key === 'Enter') { e.preventDefault(); kapat(true) }
      else if (e.key === 'Escape') { e.preventDefault(); kapat(false) }
    });
    /* Yukarı/aşağı ok ve tekerlek tarayıcının kendi davranışı: çalışsın,
       ama sayfaya sızmasın. */
    inp.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true });
    inp.addEventListener('blur', () => kapat(true));
    inp.addEventListener('pointerdown', (e) => e.stopPropagation());
  }

  /* Rozete tıklama yakalama aşamasında alınır: üst çubuğun kendi
     sürükleme/odak mantığı araya girmesin. */
  document.addEventListener('pointerdown', (e) => {
    const rozet = e.target.closest && e.target.closest('.ctrl .val');
    if (!rozet || rozet.__duzen) return;
    if (!kaydirak(rozet)) return;
    e.preventDefault(); e.stopPropagation();
    ac(rozet);
  }, true);

  /* Erişilebilirlik ve keşfedilebilirlik: rozet tıklanabilir görünsün. */
  function isaretle() {
    document.querySelectorAll('.ctrl .val').forEach(n => {
      if (n.__isar) return; n.__isar = 1;
      n.tabIndex = 0; n.setAttribute('role', 'button');
      if (!n.title) n.title = 'Tıkla ve değeri yaz';
      n.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ac(n) }
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(isaretle, 700));
  else setTimeout(isaretle, 700);
  setTimeout(isaretle, 2000);

  window.proNum = { open: ac, mark: isaretle };
})();
