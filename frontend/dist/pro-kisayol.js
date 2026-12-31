/* ============================================================================
   KLAVYE VE KISAYOLLAR — gruplu, aranabilir, gerçek tuş kapakları
   ----------------------------------------------------------------------------
   Eski panel bütün eylemleri tek bir düz listede sıralıyor, sabit
   kombinasyonları ise bir CÜMLE olarak yazıyordu ("Sabit: Ctrl+Z/Y, Ctrl+G/D/A,
   Del, Boşluk…"). Bir kısayolu bulmak için listeyi baştan sona okumak,
   sabitleri öğrenmek için de bir paragrafı çözmek gerekiyordu.

   Yeni düzen:
     · GRUP — eylemler üç başlığa ayrıldı (Araçlar · Görünüm · Çizim ve Sayfa).
     · ARAMA — kutuya yazdığın an bütün gruplarda ada ve tuşa göre süzülür.
     · TUŞ KAPAĞI — her kısayol gerçek bir tuş gibi görünür; tıklayıp yeni
       tuşa basmak eskisi gibi çalışır.
     · ÇAKIŞMA — aynı tuş iki eyleme atanmışsa ikisi de işaretlenir.
     · SABİTLER — cümle değil, tablo. Her satırda tuş ve ne yaptığı.

   Atama düzeneğine (recStart/recStop/KEYMAP) dokunulmadı: bu katman yalnız
   panelin görünümünü kurar.
   ========================================================================= */
(function () {
  'use strict';
  const $i = (x) => document.getElementById(x);

  const GRUPLAR = [
    ['Araçlar', ['select', 'pan', 'smart', 'ball', 'fountain', 'pencil', 'hl', 'rgb', 'eraser',
      'text', 'line', 'compass', 'prot', 'shapes', 'kova', 'damla', 'kenar', 'simetri', 'bant', 'oynat', 'laser', 'spot', 'solve']],
    ['Görünüm', ['present', 'fit', 'zoom100', 'darkMode', 'panelCycle', 'sidePanel', 'boardSwap']],
    ['Çizim ve Sayfa', ['randColor', 'blackPen', 'rgbCycle', 'wipe']],
  ];

  /* Değiştirilemeyen kombinasyonlar. Tek tuşla atanabilen kısayollar yalnız
     harf, rakam ve F tuşları olabildiği için bunlar motorda sabittir. */
  const SABIT = [
    ['Ctrl + Z', 'Geri al'],
    ['Ctrl + Shift + Z', 'Yinele'],
    ['Ctrl + Y', 'Yinele'],
    ['Ctrl + A', 'Tümünü seç'],
    ['Ctrl + D', 'Seçimi çoğalt'],
    ['Ctrl + G', 'Grupla'],
    ['Ctrl + Shift + G', 'Grubu çöz'],
    ['Ctrl + C', 'Kopyala'],
    ['Ctrl + X', 'Kes'],
    ['Ctrl + V', 'Yapıştır'],
    ['Ctrl + S', 'Kaydet'],
    ['Ctrl + N', 'Yeni sayfa'],
    ['Ctrl + P', 'Dışa aktar / yazdır'],
    ['Ctrl + 0', 'Çalışma alanına sığdır'],
    ['Ctrl + 1', 'Gerçek boyut (%100)'],
    ['Ctrl + K', 'Komut paleti'],
    ['Ctrl + F', 'Belgede ara'],
    ['Ctrl + O', 'Kütüphane'],
    ['Ctrl + Shift + N', 'Kâğıt ve şablonlar'],
    ['Ctrl + B', 'Yer imi ekle / kaldır'],
    ['Ctrl + ]', 'Bir öne getir'],
    ['Ctrl + [', 'Bir arkaya gönder'],
    ['[', 'Kalemi incelt'],
    [']', 'Kalemi kalınlaştır'],
    ['+ / −', 'Yakınlaştır / uzaklaştır'],
    ['1 – 6', 'Kayıtlı kaleme geç'],
    ['X', 'Son iki kalem arasında geç'],
    ['Enter', 'Yazmaya başla (imlecin olduğu yerde)'],
    ['Esc', 'Vazgeç · kutuyu kapat'],
    ['Boşluk (basılı)', 'Tuvali kaydır'],
    ['Del', 'Seçimi sil'],
    ['PgUp / PgDn', 'Önceki / sonraki sayfa'],
    ['Alt + ↑ / ↓', 'Önceki / sonraki yer imi'],
    ['F11', 'Tam ekran'],
    ['Sağ tuş (basılı)', 'Hareket halkası'],
  ];


  function tusAdi(k) {
    if (!k) return '—';
    if (k.length === 1) return k.toUpperCase();
    return k;                       // F5, F8 …
  }

  /* Aynı tuşa birden çok eylem bağlıysa ikisi de işaretlenir. */
  function cakisanlar() {
    const say = {}, out = new Set();
    for (const a in KEYMAP) { const k = KEYMAP[a]; if (!k) continue; (say[k] = say[k] || []).push(a) }
    for (const k in say) if (say[k].length > 1) say[k].forEach(a => out.add(a));
    return out;
  }

  function kur() {
    const el = $i('keyList'); if (!el) return;
    el.innerHTML = '';
    el.classList.add('ks-liste');

    const ara = document.createElement('div');
    ara.className = 'ks-ara';
    ara.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>' +
      '<input type="search" id="ksAra" placeholder="Kısayol ara — kalem, sayfa, geri al" spellcheck="false" autocomplete="off">';
    el.appendChild(ara);

    const cak = cakisanlar();
    const yerlesen = new Set();

    for (const [ad, eylemler] of GRUPLAR) {
      const g = document.createElement('div'); g.className = 'ks-grup';
      const h = document.createElement('div'); h.className = 'ks-bas'; h.textContent = ad;
      g.appendChild(h);
      const tbl = document.createElement('div'); tbl.className = 'ks-tbl';
      for (const act of eylemler) {
        const lbl = KEYLABELS[act]; if (!lbl) continue;
        yerlesen.add(act);
        tbl.appendChild(satir(act, lbl, cak.has(act)));
      }
      g.appendChild(tbl); el.appendChild(g);
    }

    /* Gruba yazılmamış bir eylem varsa kaybolmasın. */
    const kalan = Object.keys(KEYLABELS).filter(a => !yerlesen.has(a));
    if (kalan.length) {
      const g = document.createElement('div'); g.className = 'ks-grup';
      g.innerHTML = '<div class="ks-bas">Diğer</div>';
      const tbl = document.createElement('div'); tbl.className = 'ks-tbl';
      for (const a of kalan) tbl.appendChild(satir(a, KEYLABELS[a], cak.has(a)));
      g.appendChild(tbl); el.appendChild(g);
    }

    const GZ = window.GIZLI ? Object.entries(GIZLI.AD).map(([k, a]) => ['Alt + ' + k.toUpperCase(), a]) : []; if (GZ.length) GZ.splice(7, 0, ['Alt + Shift + M', 'Açılan yeri geri topla']);
    for (const [bas, L] of [['Gizli Kısayollar', GZ], ['Sabit Kombinasyonlar', SABIT]]) { if (!L.length) continue;
    const sg = document.createElement('div'); sg.className = 'ks-grup';
    sg.innerHTML = '<div class="ks-bas">' + bas + '<span>değiştirilemez</span></div>';
    const stbl = document.createElement('div'); stbl.className = 'ks-tbl';
    for (const [tus, ne] of L) {
      const r = document.createElement('div');
      r.className = 'ks-sat ks-sabit';
      r.dataset.ara = ne; r.dataset.tus = tus;
      r.innerHTML = '<span class="ks-ad">' + ne + '</span><kbd class="ks-kap sabit">' + tus + '</kbd>';
      stbl.appendChild(r);
    }
    sg.appendChild(stbl); el.appendChild(sg); }

    const bos = document.createElement('div');
    bos.className = 'ks-bos'; bos.id = 'ksBos'; bos.hidden = true;
    bos.textContent = 'Eşleşen kısayol yok.';
    el.appendChild(bos);

    const inp = $i('ksAra');
    inp.addEventListener('input', suz);
    inp.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Escape' && inp.value) { e.preventDefault(); inp.value = ''; suz() }
    });
  }

  function satir(act, lbl, cakisma) {
    const r = document.createElement('div');
    r.className = 'ks-sat' + (cakisma ? ' cak' : '');
    r.dataset.ara = lbl; r.dataset.tus = KEYMAP[act] || '';
    const ad = document.createElement('span'); ad.className = 'ks-ad'; ad.textContent = lbl;
    const kb = document.createElement('kbd');
    kb.className = 'ks-kap'; kb.tabIndex = 0;
    kb.textContent = tusAdi(KEYMAP[act]);
    kb.title = 'Tıkla, yeni tuşa bas';
    const bas = (e) => {
      e.stopPropagation();
      const tekrar = (typeof recAction !== 'undefined' && recAction === act);
      try { if (typeof recAction !== 'undefined' && recAction) renderKeys() } catch (_) { }
      if (tekrar) return;
      try { recStart(act) } catch (_) { return }
      const yeni = [...document.querySelectorAll('#keyList .ks-kap')]
        .find(x => x.__act === act);
      if (yeni) { yeni.classList.add('rec'); yeni.textContent = 'tuşa bas…' }
    };
    kb.__act = act;
    r.addEventListener('click', bas);                // bütün satır tıklanır
    kb.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); bas(e) } });
    r.append(ad, kb);
    return r;
  }

  function suz() {
    const inp = $i('ksAra'); if (!inp) return;
    const q = sade(inp.value.trim());
    let bulunan = 0;
    for (const g of document.querySelectorAll('#keyList .ks-grup')) {
      let n = 0;
      for (const r of g.querySelectorAll('.ks-sat')) {
        const uy = !q || (sadeAra(r.dataset.ara) + ' ' + sade(r.dataset.tus)).includes(q);
        r.hidden = !uy; if (uy) n++;
      }
      g.hidden = n === 0; bulunan += n;
    }
    const b = $i('ksBos'); if (b) b.hidden = bulunan > 0;
  }

  /* renderKeys motorun kendi düz listesini kuruyor; her çağrısında yerine
     bizimki geçer. Atama akışı renderKeys'i yeniden çağırdığı için panel
     kendiliğinden tazelenir. */
  function bagla() {
    if (typeof window.renderKeys !== 'function' || window.renderKeys.__ks) return;
    const w = function () { try { kur(); suz() } catch (_) { } };
    w.__ks = true; w.__orig = window.renderKeys; window.renderKeys = w;
    try { w() } catch (_) { }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(bagla, 960));
  else setTimeout(bagla, 960);

  window.proKisayol = { build: kur, groups: GRUPLAR, fixed: SABIT };
})();
