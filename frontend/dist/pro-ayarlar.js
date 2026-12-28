/* ============================================================================
   AYARLAR — TEK ŞEMA
   ----------------------------------------------------------------------------
   Ayarlar yıllar içinde on beş ayrı dosyadan, her biri kendi üslubuyla
   eklenmişti. Bu dosya tek otoritedir: hangi ayar nerede durur, adı ne, ne
   yapar — hepsi aşağıdaki listede. Denetimler YENİDEN YAZILMAZ, taşınır; yani
   çalışma mantıkları ve kayıtlı değerler aynen korunur.
   Şemada olmayan bir satır kaybolmaz: "Diğer" bölümüne düşer ve sınama yakalar.
   ========================================================================= */
(function () {
  'use strict';
  const $i = x => document.getElementById(x);
  const IK = {
    look: '<path stroke="currentColor" stroke-width="2.1" d="M16 3.5a12.5 12.5 0 1 0 0 25c2.200 0 3-1.300 3-2.700 0-2.200-1.600-2.300-1.600-4 0-1.300 1-2.300 2.600-2.300h3.200c3 0 5.300-2.100 5.300-5.300C28.500 8 22.900 3.500 16 3.500z"/><path stroke="var(--ic-acc)" stroke-width="3.400" stroke-linecap="round" d="M10 14.500h.02M14.500 9.500h.02M21 10.500h.02"/>',
    point: '<path stroke="currentColor" stroke-width="2.1" stroke-linejoin="round" d="M6 4.500 25.500 13l-8 3-3.200 8z"/><path stroke="var(--ic-acc)" stroke-width="2.350" stroke-linecap="round" d="m20 20 6.500 6.500"/>'
  };
  /* [kimlik, başlık, açıklama, bağlı olduğu anahtar] */
  const SEMA = {
    draw: [
      ['Çizgi', [
        ['sInkQSeg', 'Çizgi netliği', 'Kenarların ne kadar ince tarandığı. Net çoğu ekranda en iyisidir.'],
        ['sStabSeg', 'Titreme azaltma', 'Seçili kalem için. Her kalem kendi değerini hatırlar.'],
        ['sPredict', 'Mürekkebi uca yapıştır', 'Son birkaç pikseli ekran kartı çizer, mürekkep kalemin hemen altında görünür. Uçta titreşim görürsen kapat.']]],
      ['Otomatik düzeltme', [
        ['sTutSekil', 'Basılı tutunca şekle çevir', 'Çizgiyi bitirince kalemi kaldırmadan yarım saniye bekle: daire, kare ya da çizgi düzgün hâline gelir.'],
        ['sShape', 'Şekilleri düzelt', 'Elle çizdiğin kare, daire ve ok düzgün şekle dönüşür.'],
        ['sSnapHl', 'Fosforluyu düzleştir', 'Düze yakın çizilen vurgu tam düz olur.']]],
      ['Hizalama ve ölçü', [
        ['sSnapGrid', 'Izgaraya yapış', 'Taşıdığın nesneler ızgara adımlarına oturur.'],
        ['sGrid', 'Izgara adımı', '', 'sSnapGrid'],
        ['sGuides', 'Akıllı kılavuzlar', 'Ortaya hizalanınca kılavuz çizgisi görünür.'],
        ['sAngle', 'Cetvelde açı kilidi', 'Cetvel 15° adımlarla döner.'],
        ['sUnit', 'Ölçü birimi', 'Cetvel ve pergelde görünen birim.']]],
      ['Gelişmiş çizgi motoru', [
        ['oSilk', 'Pürüzsüz çizgi', 'El titremesini ayıklar, harflerin köşesini korur.'],
        ['oSilkLv', 'Pürüzsüzlük düzeyi', 'Dengeli el yazısı içindir. Yüksek düzeyler büyük çizimler içindir.', 'oSilk'],
        ['oPerfect', 'En yüksek incelik', 'En ince tarama ve en yumuşak eğri. Eski bilgisayarları yorabilir.']]]
    ],
    look: [
      ['Tema', [['#themeGrid'], ['oAccent', 'Vurgu rengi', 'Düğmelerin ve seçimlerin rengi.'], ['oAutoNight', 'Gece kendiliğinden koyulaş', '19.00 ile 07.00 arasında koyu tema. Gündüz kendi teman geri gelir.']]],
      ['Tahta zemini', [['#boardGrid']]],
      ['Karanlık mod', [
        ['oDark', 'Karanlık mod', 'Tahta, PDF ve arayüz birlikte koyulaşır. Dışa aktarılan dosya değişmez.'],
        ['oDarkLv', 'Koyuluk', '', 'oDark'], ['oDarkTone', 'Kâğıt tonu', '', 'oDark'],
        ['oDarkInk', 'Koyu mürekkebi aydınlat', 'Siyah yazı koyu zeminde kaybolmaz.', 'oDark'],
        ['oDarkColor', 'Fotoğraf renklerini koru', 'Görsellerin rengi ters dönmez.', 'oDark'],
        ['oDarkBoard', 'Boş tahtayı da koyult', '', 'oDark'], ['oDarkUI', 'Arayüzü de koyult', '', 'oDark'],
        ['oDarkEng', 'Belge çizimi', 'Keskin, metinli PDF içindir. Fotoğraf ağırlıklı belgede ötekini dene.', 'oDark'],
        ['oWarm', 'Gece ışığı', 'Ekranı ısıtır, mavi ışığı azaltır.']]],
      ['Düzen', [
        ['oScale', 'Arayüz ölçeği', 'Araç çubuklarındaki düğme ve yazıların boyutu. Çizimin ölçüsü değişmez.'],
        ['oPanels', 'Görünen paneller', 'F9 ile de değişir.'],
        ['sCompact', 'Sıkışık düzen', 'Paneller incelir, çizim alanı büyür.'],
        ['sLeft', 'Solak düzeni', 'Araç çubuğu sağa geçer.'],
        ['sMini', 'Yüzen mini araç çubuğu', 'Tuvale kısa sağ tıklayınca imlecin yanında renk ve kalınlık çubuğu açılır.'],
        ['sRing', 'Sağ tık halkası', 'Sağ tuşa basılı tutunca araçlar imlecin çevresinde açılır.'],
        ['oPalette', 'Hızlı renkler', 'Üst çubuktaki sekiz rengin karakteri.'],
        ['oCine', 'Geçiş animasyonları', '']]],
      ['Kendi temanı kur', [
        ['stOn', 'Özel tema', 'Hazır temaların yerine kendi renklerin.'],
        ['#stRenkRow', 'Renkler', '', 'stOn'], ['#stHarmRow', 'Renk uyumu', '', 'stOn'], ['#stDerRow', 'Derinlik', '', 'stOn'],
        ['#stYumRow', 'İkincil yazıların yumuşaklığı', '', 'stOn'], ['#stRaporRow', 'Okunabilirlik', null, 'stOn'],
        ['#stKayitRow', 'Kayıtlı temalarım', '', 'stOn'], ['#stKodRow', 'Tema kodu', 'Temanı bir kodla paylaş.', 'stOn']]]
    ],
    point: [
      ['İmleç', [['@oCurFig', 'İmleç figürü', null], ['@proCurPrev', 'Önizleme', ''], ['oCurSize', 'İmleç boyutu', ''],
        ['oCurFollow', 'Kalem rengini göster', 'İmleç seçili renge boyanır.'], ['oCurRing', 'Uç halkası', 'Çizgi kalınlığını imlecin ucunda gösterir.'],
        ['oCurOutline', 'Koyu zeminde kontur', 'İmleç koyu sayfada da seçilir.'], ['oCurSmart', 'Araca göre değiş', 'Silgi ve cetvelde uygun imleç görünür.']]],
      ['Sunum', [['sLaser', 'Lazer rengi', ''], ['sSpot', 'Spot ışığı boyutu', ''], ['sSpotDim', 'Spot karartması', ''], ['sWheelPage', 'Tekerlekle sayfa geçişi', 'Sunumda kaydırmak sayfayı çevirir.']]]
    ],
    storage: [
      ['Kayıt', [
        ['oAutosave', 'Otomatik kayıt', 'PDF ve görsel çalışmaların sen çizerken kaydedilir.'],
        ['oBoardSave', 'Tahtaları da kaydet', 'Boş tahtaya çizdiklerin kütüphanede saklanır.'],
        ['oSolveSave', 'Çözümleri de kaydet', 'Çözüm alanından çıkınca soru ve çözüm saklanır.'],
        ['oResume', 'Kaldığın yerden aç', 'Son çalışman, sayfan ve kalemin geri gelir.']]],
      ['Yedek', [['#yedekRow']]],
      ['Depolama', [['@stUsageBar', null, null], ['stOpenLib', null, 'Bütün çalışmaların tek yerde.'], ['stWipe', 'Bütün kayıtları sil', 'Geri alınamaz. Önce yedek al.']]]
    ],
    app: [
      ['Dil', [['#langGrid']]],
      ['Bildirimler', [['oNotify', 'Ekran bildirimleri', 'Kapalıyken yalnız önemli hatalar gösterilir.'], ['@healLog', 'Son bildirimler', null]]],
      ['Yardım ve onarım', [['healBtn', 'Takılmayı gider', 'Bir düğme yanıt vermezse buna bas. Çizimlerine dokunmaz.'], ['#sifirRow']]],
      ['Hakkında', [['#appVer'], ['@thirdParty', 'Açık kaynak bileşenler', null]]]
    ]
  };
  /* Kaldırılanlar: aynı işi yapan ikinci anahtarlar ve yalnız motoru ölçenler */
  const KALDIR = ['oGlass', 'sSmoothSeg', 'silkMeter', 'sGrain', 'oOled', 'oDarkWarm'];
  const BASLIK = {
    pens: ['Kalemler', 'Her kalemin ucu, kalınlığı ve basıncı.'], draw: ['Çizim', 'Çizgi, düzeltme ve hizalama.'],
    look: ['Görünüm', 'Tema, tahta zemini, karanlık mod ve düzen.'], point: ['İmleç ve sunum', 'İmleç, lazer ve spot ışığı.'],
    keys: ['Kısayollar', 'Değiştirmek için bir satıra tıkla, yeni tuşa bas.'], storage: ['Kayıt ve yedek', 'Otomatik kayıt, yedek ve depolama.'],
    app: ['Genel', 'Dil, bildirimler ve onarım.']
  };
  const SIRA = ['pens', 'draw', 'look', 'point', 'keys', 'storage', 'app'];

  function E(h) { const d = document.createElement('div'); d.innerHTML = h; return d.firstElementChild }
  let BUL = null;                    // taşıma sırasında ağaçtan kopan satırlar da bulunabilsin
  const al = k => (BUL && BUL.get(k)) || $i(k);
  function satir(k) {
    if (k[0] === '#') return al(k.slice(1));
    const e = al(k[0] === '@' ? k.slice(1) : k); return e && (e.closest('.set-row') || e);
  }
  /* Satırın adını ve açıklamasını yaz; açıklamadaki canlı değerleri koru. */
  function ad(r, t, d) {
    const T = r.querySelector('.t'); if (!T) return;
    if (t && T.textContent !== t) T.textContent = t;
    if (d === null || d === undefined) return;
    const ds = [...r.querySelectorAll('.d')].filter(x => !x.closest('.pcur-head'));
    const canli = [], D = ds[0];
    ds.forEach(x => { if (x.id) canli.push(x); x.querySelectorAll('[id]').forEach(y => canli.push(y)) });
    canli.forEach(x => { x.classList.remove('d'); x.classList.add('deger'); x.removeAttribute('style') });
    const kap = T.parentNode;
    ds.forEach(x => { if (!canli.includes(x)) x.remove() });
    if (d) { const n = document.createElement('div'); n.className = 'd'; n.textContent = d; kap.appendChild(n) }
    if (canli.length) { const v = E('<div class="degerler"></div>'); canli.forEach(x => v.appendChild(x)); const c = kap.nextElementSibling; r.insertBefore(v, c || null) }
  }
  function bagla(r, k) {
    const a = al(k); if (!a) return; r.classList.add('bagli');
    const g = () => { r.hidden = !a.checked }; g(); a.addEventListener('change', g); (a.__bag = a.__bag || []).push(g);
  }
  const esle = () => document.querySelectorAll('#setDlg input').forEach(a => a.__bag && a.__bag.forEach(g => g()));

  let kuruldu = false;
  function kur() {
    const dlg = $i('setDlg'), nav = dlg && dlg.querySelector('.set-tabs'), pl = dlg && dlg.querySelector('.set-panels');
    if (kuruldu || !nav || !$i('oCurSmart') || !$i('oDark') || !$i('stKodRow') || !$i('oScale') || !$i('oNotify') || !$i('oSilkLv')) return kuruldu;
    kuruldu = true;
    if (!$i('sTutSekil')) {
      const r = E('<div class="set-row"><div><div class="t"></div><div class="d"></div></div><label class="sw-toggle"><input type="checkbox" id="sTutSekil"><i></i></label></div>');
      $i('sShape').closest('.set-row').after(r); const i = $i('sTutSekil'); i.checked = !!S.tutSekil; i.addEventListener('change', () => { S.tutSekil = i.checked; saveOpts() });
    }
    /* --- yeni sekmeler --- */
    for (const s of ['look', 'point']) {
      const b = E('<button class="set-tab" data-s="' + s + '"><svg viewBox="0 0 32 32" fill="none">' + IK[s] + '</svg><span class="tw"><span class="tt"></span></span></button>');
      const p = E('<div class="set-pane" id="sp-' + s + '"></div>'); nav.appendChild(b); pl.appendChild(p);
      b.addEventListener('click', () => openSettings(s));
    }
    const cik = $i('exitApp'), bos = nav.querySelector('div[style*="flex:1"]');
    SIRA.forEach(s => {
      const b = nav.querySelector('.set-tab[data-s="' + s + '"]'); nav.insertBefore(b, bos);
      b.querySelector('.tt').textContent = BASLIK[s][0]; const ts = b.querySelector('.ts'); if (ts) ts.remove();
      PANE_META[s] = BASLIK[s];
    });
    if (cik) { cik.querySelector('.tt').textContent = 'Kaydet ve çık'; const t = cik.querySelector('.ts'); if (t) t.remove() }
    nav.querySelector('.set-brand').innerHTML = '<h3>Ayarlar</h3><label class="ay-ara"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.600-3.600"/></svg><input id="ayAra" placeholder="Ayar ara" autocomplete="off" spellcheck="false"></label>';

    /* --- yeni satırlar --- */
    const st = $i('sp-storage'), ap = $i('sp-app');
    st.appendChild(E('<div class="set-row" id="yedekRow"><div><div class="t">Kütüphane yedeği</div><div class="d">Bütün çalışmaların, PDF\'lerin ve ayarların tek dosyada. Başka bilgisayara böyle taşırsın.</div></div><div class="dugmeler"><button type="button" class="ghost" id="yedekYukle">Yedekten yükle</button><button type="button" class="cta" id="yedekAl">Yedek al</button></div></div>'));
    ap.appendChild(E('<div class="set-row" id="sifirRow"><div><div class="t">Ayarları sıfırla</div><div class="d">Kalemler ve ayarlar ilk hâline döner. Çalışmaların silinmez.</div></div><button type="button" class="ghost" id="sifirBtn">Sıfırla</button></div>'));
    $i('yedekAl').addEventListener('click', () => window.proYedek && proYedek.al());
    $i('yedekYukle').addEventListener('click', () => window.proYedek && proYedek.sec());
    $i('sifirBtn').addEventListener('click', async () => {
      if (await askConfirm({ title: 'Ayarlar sıfırlansın mı?', body: 'Kalem ayarların ve tercihlerin ilk hâline döner. Çalışmaların silinmez.', okText: 'Sıfırla', danger: true })) {
        /* İlk kurulumdaki hâl: kütüphane, dil ve klasörler dışında saklanan her tercih silinir */
        try { await LIB.saveNow() } catch (_) { }
        window.__sifirlaniyor = true; const tut = /^notis_lib_ek$|lang|_dil$/;
        for (const k of Object.keys(localStorage)) if (/^notis/.test(k) && !tut.test(k)) localStorage.removeItem(k);
        localStorage.setItem('notis_sess1', JSON.stringify({ id: LIB.currentId(), page: cur }));   // aynı çalışmayla geri dön
        Storage.prototype.setItem = function () { }; location.reload();
      }
    });
    /* --- bir kez: görünmez anahtar açık kalmasın --- */
    try {
      if (localStorage.getItem('notis_ay5') !== '1') {
        ['sGrain', 'oOled'].forEach(k => { const e = $i(k); if (e && e.checked) e.click() });
        const w = $i('oDarkWarm'); if (w && +w.value) { w.value = 0; w.dispatchEvent(new Event('input')) }
        localStorage.setItem('notis_ay5', '1');
      }
    } catch (_) { }

    /* --- taşıma --- */
    BUL = new Map([...dlg.querySelectorAll('[id]')].map(e => [e.id, e]));
    const depo = E('<div id="ayDepo" hidden></div>'); dlg.appendChild(depo);
    KALDIR.forEach(k => { const r = satir('@' + k); if (r) depo.appendChild(r) });
    const yeni = {};
    for (const s in SEMA) {
      const kap = document.createDocumentFragment(); yeni[s] = kap;
      for (const [b, satirlar] of SEMA[s]) {
        const g = E('<section class="ay-grup"><h4></h4><div class="ay-kart"></div></section>'), k = g.lastElementChild; g.firstElementChild.textContent = b;
        for (const [id, t, d, bag] of satirlar) {
          const r = satir(id); if (!r) { console.warn('[ayarlar] yok:', id); continue }
          k.appendChild(r); if (t || d) ad(r, t, d); if (bag) bagla(r, bag);
        }
        kap.appendChild(g);
      }
    }
    for (const s in SEMA) {
      const p = $i('sp-' + s);
      const kalan = [...p.querySelectorAll('.set-row')].filter(r => !yeni[s].contains(r));
      [...p.children].forEach(c => { if (!c.matches('.set-row')) depo.appendChild(c) });
      if (kalan.length) { const g = E('<section class="ay-grup ay-diger"><h4>Diğer</h4><div class="ay-kart"></div></section>'); kalan.forEach(r => g.lastElementChild.appendChild(r)); yeni[s].appendChild(g) }
      p.innerHTML = ''; p.appendChild(yeni[s]);
    }
    /* Kapsayıcısı taşınmış çapalar (geç eklenen katmanlar için) yerinde kalsın */
    /* --- üst başlık: ayarlar anında uygulanır, "kaydet" gereksizdi --- */
    const kay = $i('setSave'); kay.textContent = 'Bitti'; $i('setReset').hidden = true;
    dlg.querySelector('.set-actions .tbtn').hidden = true;
    /* Pencerenin dışına tıklamak onu kapatır (içeride başlayıp dışarıda biten sürükleme değil) */
    document.addEventListener('pointerdown', e => {
      const d = e.target; if (!(d instanceof HTMLDialogElement) || !/^(setDlg|kutDlg|expDlg|sbDlg)$/.test(d.id)) return;
      const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) { window._menuKapandi = performance.now(); d.close() }
    });
    BUL = null; kalemPanosu(); ara();
    dlg.classList.add('yeni');
    const on = nav.querySelector('.set-tab.on'); if (on) updPaneHead(on.dataset.s);
    new MutationObserver(() => { if (dlg.open) esle() }).observe(dlg, { attributes: true, attributeFilter: ['open'] });
    dlg.addEventListener('click', () => setTimeout(esle, 0));
    return true;
  }

  function kalemPanosu() {
    if (!$i('neonParRow')) return;
    ad($i('neonParRow'), 'Parlaklık', ''); ad($i('neonCekRow'), 'Çekirdek', ''); ad($i('neonHizRow'), 'Dönüş hızı', '');
    const q = $i('neonGrid').previousElementSibling; if (q && q.classList.contains('d')) q.remove();
    const k = E('<div class="ay-kart"></div>'); $i('neonParRow').before(k);['neonParRow', 'neonCekRow', 'neonHizRow'].forEach(x => $i(x) && k.appendChild($i(x)));
  }

  /* ------------------------------------------------------------- arama */
  function ara() {
    const inp = $i('ayAra'), dlg = $i('setDlg'); let son = null;
    const cik = () => { dlg.classList.remove('araniyor'); dlg.querySelectorAll('.ay-yok').forEach(e => e.classList.remove('ay-yok')); const b = $i('ayBos'); if (b) b.hidden = true; const o = $i('ayOneri'); if (o) o.innerHTML = '' };
    inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape' && inp.value) { e.preventDefault(); inp.value = ''; bak() } });
    function bak() {
      const q = sade(inp.value.trim()); if (!q) { cik(); const t = dlg.querySelector('.set-tab.on'); if (t) updPaneHead(t.dataset.s); return }
      dlg.classList.add('araniyor'); let n = 0;
      dlg.querySelectorAll('.ay-grup').forEach(g => {
        const bt = sade(g.firstElementChild.textContent).includes(q); let v = 0;
        [...g.querySelector('.ay-kart').children].forEach(r => { const u = !r.hidden && (bt || sade(r.textContent).includes(q)); r.classList.toggle('ay-yok', !u); if (u) v++ });
        g.classList.toggle('ay-yok', !v); n += v;
      });
      /* Kalemler ve Kısayollar kendi sayfasında durur: eşleşme varsa oraya götüren düğme */
      let on = $i('ayOneri'); if (!on) { on = E('<div id="ayOneri"></div>'); dlg.querySelector('.set-panels').prepend(on) } on.innerHTML = '';
      const ks = [...dlg.querySelectorAll('#keyList .ks-sat')].filter(r => (sadeAra(r.dataset.ara) + ' ' + sade(r.dataset.tus)).includes(q)).length, ad = s => sadeAra(BASLIK[s][0]);
      const ekle = (s, alt, fn) => { const b = E('<button type="button"><b></b><span></span></button>'); b.firstChild.textContent = tr(BASLIK[s][0]); b.lastChild.textContent = alt; b.addEventListener('click', () => { const v = inp.value; inp.value = ''; cik(); openSettings(s); fn && fn(v) }); on.appendChild(b); n++ };
      if (ks || ad('keys').includes(q)) ekle('keys', ks ? ks + ' ' + tr('kısayol') : '', v => { const a = $i('ksAra'); if (a && ks) { a.value = v; a.dispatchEvent(new Event('input')) } });
      if (ad('pens').includes(q) || sade($i('sp-pens').textContent).includes(q)) ekle('pens', '');
      $i('paneT').textContent = 'Arama sonuçları'; $i('paneD').textContent = '“' + inp.value.trim() + '” · ' + n;
      let b = $i('ayBos'); if (!b) { b = E('<div id="ayBos" class="bos-durum"><b>Eşleşen ayar yok</b><span>Başka bir sözcük dene.</span></div>'); dlg.querySelector('.set-panels').appendChild(b) }
      b.hidden = n > 0;
    }
    inp.addEventListener('input', bak);
    dlg.querySelectorAll('.set-tab[data-s]').forEach(t => t.addEventListener('click', () => { if (inp.value) { inp.value = ''; cik() } }, true));
    dlg.addEventListener('close', () => { inp.value = ''; cik() });
  }

  let dene = 0; (function bekle() { if (kur()) return; if (++dene < 80) setTimeout(bekle, 150); else console.warn('[ayarlar] kurulamadı') })();
  window.proAyarlar = { SEMA, KALDIR, kuruldu: () => kuruldu };
})();
