/* ============================================================================
   ŞEKİL KÜTÜPHANESİ — kategorili, aranabilir, adlandırılmış
   ----------------------------------------------------------------------------
   Eski panel 51 şekli ve 24 sembolü tek bir uzun sütunda, adsız, kaydırmalı
   bir ızgarada gösteriyordu. İstediğin şekli bulmanın tek yolu 51 küçük
   çizimi gözle taramaktı; "yamuk" ile "paralelkenar" ya da "yay" ile "kiriş"
   30 pikselde birbirinden ayrılmıyordu.

   Yeni düzen üç şeye dayanıyor:
     1) KATEGORİ — şekiller altı başlığa ayrıldı. Aradığın şey bir çokgense
        yalnız çokgenlere bakarsın; 51 yerine 11 kart.
     2) ARAMA — kutuya yazdığın an başlıklar atlanır ve bütün kütüphanede
        ada göre süzülür. Türkçe arama için harfler sadeleştirilir, yani
        "ucgen" yazmak da "üçgen"i bulur.
     3) AD — her kartın altında adı yazar. Bir şekli adıyla tanımak,
        çizimini tanımaktan hızlıdır.

   Şekillerin kendisine ve ekleme işlevlerine (insertShape/insertSymbol)
   dokunulmadı: bu katman yalnız panelin içini yeniden kurar.
   ========================================================================= */
(function () {
  'use strict';
  const $i = (x) => document.getElementById(x);

  /* Kategoriler ADLARA göre tanımlanır: SHAPES dizisinin sırası değişse de
     bozulmaz, listeye yeni şekil eklenirse "Diğer"e düşer ve kaybolmaz. */
  const KATEGORI = [
    ['cokgen', 'Çokgenler', ['Kare', 'Dikdörtgen', 'Üçgen', 'Dik Üçgen', 'Beşgen', 'Altıgen',
      'Yedigen', 'Sekizgen', 'Ongen', 'Eşkenar Dörtgen', 'Yamuk', 'Paralelkenar']],
    ['daire', 'Daire ve Yay', ['Daire', 'Elips', 'Yarım Daire', 'Daire Dilimi', 'Çember + r',
      'Yay', 'Kiriş', 'Teğet', 'Merkez Açı', 'Venn']],
    ['geo', 'Geometri', ['Açı', 'Dik Açı', 'Doğru Parçası', 'Işın', 'Ok', 'Çift Ok',
      'Kesişen Doğrular', 'Sayı Doğrusu', 'Yıldız', 'Altı Köşeli Yıldız', 'Kalp']],
    ['uc', 'Üç Boyut', ['Küp', 'Dikdörtgen Prizma', 'Silindir', 'Koni', 'Piramit', 'Küre']],
    ['egri', 'Eğriler', ['Koordinat', 'Parabol', 'Hiperbol', 'Sinüs', 'Kosinüs',
      'Mutlak Değer', 'Üstel Eğri', 'Logaritma']],
    ['grafik', 'Grafik ve Tablo', ['Tablo', 'Pasta Grafiği', 'Sütun Grafiği', 'Çizgi Grafiği']],
  ];

  /* Türkçe harfleri sadeleştir: "ucgen" de "Üçgen"i bulsun. */
  const sade = (t) => String(t).toLocaleLowerCase('tr')
    .replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g')
    .replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c');

  function svgFor(polys, n) {
    return '<svg width="' + n + '" height="' + n + '" viewBox="0 0 100 100" aria-hidden="true">' +
      '<path d="' + polysToPath(polys) + '" fill="none" stroke="currentColor" stroke-width="5" ' +
      'stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }

  function kart(ad, polys) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'sk-kart'; b.title = ad;
    b.dataset.ara = sade(ad);
    b.innerHTML = svgFor(polys, 34) + '<span class="sk-ad">' + ad + '</span>';
    b.addEventListener('click', () => { insertShape(polys); kapat() });
    return b;
  }
  function sembolKart(ch) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'sk-sem'; b.title = ch; b.dataset.ara = sade(ch);
    b.textContent = ch;
    b.addEventListener('click', () => { insertSymbol(ch); kapat() });
    return b;
  }
  function kapat() { const p = $i('shapePop'); if (p) p.classList.remove('on') }

  let kuruldu = false, aktif = 'cokgen';

  function kur() {
    if (kuruldu) return; kuruldu = true;
    const pop = $i('shapePop'); if (!pop || typeof SHAPES === 'undefined') return;

    const harita = new Map(SHAPES.map(([ad, polys]) => [ad, polys]));
    const yerlesen = new Set();
    for (const [, , adlar] of KATEGORI) for (const a of adlar) if (harita.has(a)) yerlesen.add(a);
    const kalan = SHAPES.filter(([ad]) => !yerlesen.has(ad)).map(([ad]) => ad);

    pop.innerHTML = '';
    pop.classList.add('sk-pop');

    /* --- başlık: arama --- */
    const bas = document.createElement('div');
    bas.className = 'sk-bas';
    bas.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>' +
      '<input type="search" id="skAra" placeholder="Şekil ara — üçgen, küp, π" spellcheck="false" autocomplete="off">' +
      '<button type="button" class="sk-kapat" id="skKapat" title="Kapat (Esc)" aria-label="Kapat">' +
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="2.3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
    pop.appendChild(bas);
    /* Her zaman görünür bir çıkış: kullanıcı çekmeceyi kapatmanın tek yolunun
       kısayol olmasıyla karşılaşmasın. */
    bas.querySelector('#skKapat').addEventListener('click', (e) => { e.stopPropagation(); kapat() });

    /* --- kategori sekmeleri --- */
    const sek = document.createElement('div'); sek.className = 'sk-sek'; sek.id = 'skSek';
    const tumKat = KATEGORI.concat(kalan.length ? [['diger', 'Diğer', kalan]] : [])
      .concat([['sembol', 'Semboller', null]]);
    for (const [id, ad] of tumKat) {
      const t = document.createElement('button');
      t.type = 'button'; t.className = 'sk-t' + (id === aktif ? ' on' : '');
      t.dataset.k = id; t.textContent = ad;
      sek.appendChild(t);
    }
    pop.appendChild(sek);

    /* --- gövde --- */
    const gov = document.createElement('div'); gov.className = 'sk-gov'; gov.id = 'skGov';
    for (const [id, ad, adlar] of tumKat) {
      const g = document.createElement('div');
      g.className = 'sk-grup' + (id === 'sembol' ? ' sk-grup-sem' : '');
      g.dataset.k = id;
      if (id === 'sembol') { for (const ch of SYMBOLS) g.appendChild(sembolKart(ch)) }
      else for (const a of adlar) { const polys = harita.get(a); if (polys) g.appendChild(kart(a, polys)) }
      gov.appendChild(g);
    }
    pop.appendChild(gov);

    const bos = document.createElement('div');
    bos.className = 'sk-bos'; bos.id = 'skBos'; bos.hidden = true;
    bos.textContent = 'Eşleşen şekil yok.';
    pop.appendChild(bos);

    sek.addEventListener('click', e => {
      const t = e.target.closest('.sk-t'); if (!t) return;
      aktif = t.dataset.k;
      const a = $i('skAra'); if (a) a.value = '';
      goster();
    });

    const ara = $i('skAra');
    ara.addEventListener('input', goster);
    /* Panel içindeki tuş vuruşları araç kısayollarını tetiklemesin. */
    ara.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Escape') { if (ara.value) { ara.value = ''; goster() } else kapat() }
    });

    goster();
  }

  function goster() {
    const ara = $i('skAra'), gov = $i('skGov'), sek = $i('skSek'), bos = $i('skBos');
    if (!gov) return;
    const q = sade(ara ? ara.value.trim() : '');
    const arama = q.length > 0;
    sek.classList.toggle('sonuk', arama);
    let bulunan = 0;
    for (const g of gov.querySelectorAll('.sk-grup')) {
      let gorunen = 0;
      for (const k of g.children) {
        const uy = !arama || k.dataset.ara.includes(q);
        k.hidden = !uy; if (uy) gorunen++;
      }
      /* Arama sırasında bütün kategoriler taranır; aramasızken yalnız
         seçili sekme görünür. */
      g.hidden = arama ? gorunen === 0 : g.dataset.k !== aktif;
      if (!g.hidden) bulunan += gorunen;
    }
    for (const t of sek.querySelectorAll('.sk-t')) t.classList.toggle('on', !arama && t.dataset.k === aktif);
    if (bos) bos.hidden = bulunan > 0;
  }

  /* toggleShapePop panelin içini motorun kendi buildShapePop'u ile kuruyor;
     açılmadan hemen önce bizimkini kurup onunkini etkisiz bırakıyoruz. */
  function bagla() {
    if (typeof window.toggleShapePop !== 'function' || window.toggleShapePop.__sk) return;
    const orig = window.toggleShapePop;
    const w = function () {
      try { if (typeof shapeBuilt !== 'undefined') shapeBuilt = true } catch (_) { }
      try { kur() } catch (_) { }
      const r = orig.apply(this, arguments);
      try { const a = $i('skAra'); if (a && $i('shapePop').classList.contains('on')) setTimeout(() => a.focus(), 30) } catch (_) { }
      return r;
    };
    w.__sk = true; w.__orig = orig; window.toggleShapePop = w;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(bagla, 940));
  else setTimeout(bagla, 940);

  window.proSekil = { build: kur, show: goster, cats: KATEGORI };
})();
