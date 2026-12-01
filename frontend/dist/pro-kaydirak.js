/* ============================================================================
   KAYDIRAKLAR — dolu ray, net tutamak
   ----------------------------------------------------------------------------
   Üst çubuktaki kalınlık ve opaklık denetimleri tarayıcının çıplak
   kaydırağını kullanıyordu: ince bir çizgi ve üstünde kare çerçeveli iri bir
   tutamak. İki kusuru vardı. Birincisi görünüm: panelin yuvarlak, yumuşak
   diline hiç uymuyordu. İkincisi okunurluk: rayın hiçbir yeri değerin nerede
   olduğunu göstermiyordu, bunu ancak tutamağın konumundan çıkarabiliyordun.

   Artık ray DOLUYOR: tutamağın solu vurgu rengiyle, sağı sönük kalıyor.
   Değeri bir bakışta okuyabiliyorsun. Dolguyu CSS'in kendisi hesaplayamaz
   (bir girdinin değerine bağlı degrade yoktur), bu yüzden burada her
   kaydırağa --doluluk değişkeni yazılıyor; biçimin geri kalanı CSS'te.

   Dinleme tek bir yetki devriyle yapılır: kaç kaydırak olursa olsun tek
   olay dinleyicisi. Sonradan eklenen kaydıraklar (kalem kartları, eklenti
   katmanları) da kendiliğinden kapsanır.
   ========================================================================= */
(function () {
  'use strict';

  function yaz(r) {
    if (!r || r.type !== 'range') return;
    const mn = parseFloat(r.min || '0'), mx = parseFloat(r.max || '100');
    const v = parseFloat(r.value);
    const t = (mx > mn && isFinite(v)) ? (v - mn) / (mx - mn) : 0;
    r.style.setProperty('--doluluk', (Math.max(0, Math.min(1, t)) * 100).toFixed(2) + '%');
  }

  function hepsi(kok) {
    (kok || document).querySelectorAll('input[type=range]').forEach(yaz);
  }

  document.addEventListener('input', (e) => { if (e.target && e.target.type === 'range') yaz(e.target) }, true);
  document.addEventListener('change', (e) => { if (e.target && e.target.type === 'range') yaz(e.target) }, true);

  function boot() {
    hepsi();
    /* Değeri koddan değiştirilen kaydıraklar (araç değişimi, profil yükleme)
       olay üretmez; DOM değişimlerinde ve kısa aralıklarla tazelenir. */
    try {
      new MutationObserver((m) => {
        for (const x of m) {
          if (x.type === 'childList') x.addedNodes.forEach(n => { if (n.nodeType === 1) hepsi(n) });
          else if (x.target && x.target.type === 'range') yaz(x.target);
        }
      }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['value'] });
    } catch (_) { }
    setInterval(hepsi, 600);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 500));
  else setTimeout(boot, 500);

  window.proKaydirak = { sync: hepsi };
})();
