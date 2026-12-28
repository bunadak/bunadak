/* ============================================================================
   ÇİZİMLİ PDF DIŞA AKTARMA + SAYFA ARALIĞI
   ============================================================================
   Eksik olan neydi: PDF dışa aktarma HER ZAMAN tüm sayfaları basıyordu.
   24 sayfalık bir belgenin yalnız 3 sayfasını vermek mümkün değildi, ve
   bu seçenek yalnız üst çubuktaki Dışa Aktar penceresinde vardı — "PDF ve
   Kayıt" panelinde hiç görünmüyordu.

   Eklenenler:
     · Sayfa aralığı: "7" · "1-10" · "1-3, 7, 12-15" · boş = tümü
     · Hazır seçimler: Tümü · Geçerli sayfa · Yer imleri
     · Canlı sayaç: "24 sayfadan 5 tanesi seçildi"
     · Aynı denetim hem Dışa Aktar penceresinde hem PDF ve Kayıt panelinde
     · BOŞ TAHTA: sabit sayfa dikdörtgeni yerine İÇERİĞİN TAMAMI basılır —
       çizim nereye taşarsa taşsın kırpılmaz
     · ÇÖZÜM ALANI: soru + çözüm tek PDF sayfasında

   Çalışma HİÇBİR koşulda silinmez ya da değiştirilmez: dışa aktarma yalnız
   okur, sayfa nesnelerine tek bir yazma yapmaz.
============================================================================ */
(function () {
  if (window.__proExport) return; window.__proExport = true;

  /* ------------------------------------------------- ARALIK AYRIŞTIRICI */
  /* "1-3, 7, 12-15" → [0,1,2,6,11,12,13,14] (0 tabanlı, sıralı, tekrarsız) */
  /* 'cur' = o an ekrandaki sayfa: sayıya çevrilmez, dışa aktarırken çözülür */
  const coz = r => String(r || '').trim() === 'cur' ? String(cur + 1) : String(r || '');
  function parseRange(str, max) {
    const all = Array.from({ length: max }, (_, i) => i);
    if (!coz(str).trim()) return all;
    const set = new Set();
    for (let part of coz(str).replace(/[–—−]/g, '-').replace(/\s*-\s*/g, '-').split(/[,;\s]+/)) {
      if (!part) continue;
      let m = /^(\d+)-(\d+)$/.exec(part);
      if (m) {
        let a = +m[1], b = +m[2];
        if (a > b) { const t = a; a = b; b = t }
        for (let i = a; i <= b; i++) if (i >= 1 && i <= max) set.add(i - 1);
        continue;
      }
      m = /^(\d+)-$/.exec(part);                    // "5-" → 5'ten sona
      if (m) { for (let i = +m[1]; i <= max; i++) if (i >= 1) set.add(i - 1); continue }
      m = /^-(\d+)$/.exec(part);                    // "-5" → baştan 5'e
      if (m) { for (let i = 1; i <= Math.min(max, +m[1]); i++) set.add(i - 1); continue }
      m = /^(\d+)$/.exec(part);
      if (m && +m[1] >= 1 && +m[1] <= max) set.add(+m[1] - 1);
    }
    return Array.from(set).sort((a, b) => a - b);
  }
  /* indis listesi → okunur metin: [0,1,2,6] → "1-3, 7" */
  function fmtRange(idx) {
    if (!idx.length) return '';
    const out = []; let a = idx[0], prev = idx[0];
    for (let i = 1; i <= idx.length; i++) {
      const v = idx[i];
      if (v !== prev + 1) { out.push(a === prev ? String(a + 1) : (a + 1) + '-' + (prev + 1)); a = v }
      prev = v;
    }
    return out.join(', ');
  }
  let RANGE = '';                                   // boş = tümü

  function pagesForExport() {
    const n = doc.pages.length;
    const idx = parseRange(RANGE, n);
    return idx.map(i => doc.pages[i]);
  }

  /* --------------------------------------------------- İÇERİK SINIRLARI */
  function contentBox(p, pad) {
    let b = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }, any = false;
    for (const l of p.layers) {
      if (!l.visible) continue;
      for (const o of l.objects) {
        const ob = bboxOf(o); any = true;
        b.x0 = Math.min(b.x0, ob.x0); b.y0 = Math.min(b.y0, ob.y0);
        b.x1 = Math.max(b.x1, ob.x1); b.y1 = Math.max(b.y1, ob.y1);
      }
    }
    if (!any) return null;
    const P = pad == null ? 48 : pad;
    return { x0: b.x0 - P, y0: b.y0 - P, x1: b.x1 + P, y1: b.y1 + P };
  }
  /* sınırsız bir alanı tuvale bas (tahta / çözüm) */
  function renderBoxTo(c, p, box, k, boardStyle) {
    const W = box.x1 - box.x0, H = box.y1 - box.y0;
    c.width = Math.round(W * k); c.height = Math.round(H * k);
    const g = c.getContext('2d');
    const oz = INK.z; INK.z = 1;
    g.scale(k, k); g.translate(-box.x0, -box.y0);
    if (boardStyle) {
      g.fillStyle = boardBg(); g.fillRect(box.x0, box.y0, W, H);
      try { paperPattern(g, p.paper, box.x0, box.y0, box.x1, box.y1) } catch (_) { }
      try { drawBoardStyle(g, box.x0, box.y0, box.x1, box.y1) } catch (_) { }
    } else { g.fillStyle = (typeof kagitRengi==='function'?kagitRengi():boardBg()); g.fillRect(box.x0, box.y0, W, H) }
    for (const l of p.layers) {
      if (!l.visible) continue;
      g.save(); g.globalAlpha = l.opacity;
      for (const o of (typeof cizimSirasi==='function'?cizimSirasi(l):l.objects)) drawObj(g, o);
      g.restore();
    }
    INK.z = oz;
    return { W, H };
  }

  /* ------------------------------------------------------------ buildPDF
     PDF'ten gelen sayfa RESME ÇEVRİLMEZ: özgün sayfa vektör olarak gömülür
     (yazı seçilebilir kalır, her yakınlaştırmada keskindir), kalem çizimleri
     300 DPI'da saydam bir katman olarak üstüne konur. Diğer sayfalar kayıpsız
     sıkıştırılır; yalnız fotoğraflı sayfada JPEG daha küçükse o kullanılır. */
  const PDF_JPEG_Q = .94, MM = 72 / 25.4;
  const ver = () => new Promise(r => setTimeout(r, 0));
  async function sikistir(u8) {                       // zlib = PDF'in FlateDecode'u; tarayıcının kendi hızlı sıkıştırıcısı
    const y = new Blob([u8]).stream().pipeThrough(new CompressionStream('deflate'));
    return new Uint8Array(await new Response(y).arrayBuffer());
  }
  /* tuval → PDF resmi. saydam: alfa ayrı maske olur */
  async function resimGom(out, c, saydam) {
    const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data, n = w * h;
    const rgb = new Uint8Array(n * 3), al = saydam ? new Uint8Array(n) : null; let r = 255, g = 255, b = 255;
    for (let i = 0, j = 0, k = 0; i < n; i++, j += 4, k += 3) {
      if (!saydam || d[j + 3]) { r = d[j]; g = d[j + 1]; b = d[j + 2] }   // görünmeyen piksel öncekini yineler: sıkışır
      rgb[k] = r; rgb[k + 1] = g; rgb[k + 2] = b; if (al) al[i] = d[j + 3];
    }
    const x = out.context, ortak = { Type: 'XObject', Subtype: 'Image', Width: w, Height: h, BitsPerComponent: 8, Filter: 'FlateDecode' };
    const veri = await sikistir(rgb);
    if (!saydam && veri.length > 5e5) {
      const jb = await new Promise(rs => c.toBlob(rs, 'image/jpeg', PDF_JPEG_Q));
      if (jb && jb.size < veri.length * .8) { const e = await out.embedJpg(await jb.arrayBuffer()); return e.ref }
    }
    const ek = al ? { SMask: x.register(x.stream(await sikistir(al), Object.assign({ ColorSpace: 'DeviceGray' }, ortak))) } : {};
    return x.register(x.stream(veri, Object.assign({ ColorSpace: 'DeviceRGB' }, ortak, ek)));
  }
  function resimCiz(L, sf, ref, x, y, w, h, carp) {
    const ad = sf.node.newXObject('Cizim', ref), o = [L.pushGraphicsState()];
    if (carp) o.push(L.setGraphicsState(sf.node.newExtGState('Carp', sf.doc.context.obj({ Type: 'ExtGState', BM: 'Multiply' }))));
    o.push(L.concatTransformationMatrix(w, 0, 0, h, x, y), L.drawObject(ad), L.popGraphicsState()); sf.pushOperators(...o);
  }
  /* özgün PDF'i aç; gömülebilen sayfaları hazırla: sayfa → {e, don} */
  async function ozgun(L, out, pages) {
    const m = new Map(), b = window.proPdfHD && proPdfHD.kaynak && proPdfHD.kaynak();
    const pg = b ? pages.filter(p => proPdfHD.no(p) && !p.infinite) : []; if (!pg.length || b.size > 3e8) return m;
    try {
      const src = await L.PDFDocument.load(await b.arrayBuffer(), { updateMetadata: false, parseSpeed: L.ParseSpeeds.Fast });   // şifreliyse hata verir → resim yolu
      const al = [], kut = [], say = src.getPageCount();
      for (const p of pg) {
        const i = proPdfHD.no(p) - 1; if (i >= say) continue; const q = src.getPage(i), an = q.node.Annots();
        let ozel = false; if (an) for (let k = 0; k < an.size(); k++) { const t = an.lookup(k), y = t && t.get && t.get(L.PDFName.of('Subtype')); if (y && !/^\/(Link|Popup)$/.test(String(y))) ozel = true }
        if (ozel) continue;                            // form ya da damga içeren sayfa: görünen hâli resimle korunur
        const don = ((q.getRotation().angle % 360) + 360) % 360, k = q.getCropBox(), md = q.getMediaBox();
        const x0 = Math.max(k.x, md.x), y0 = Math.max(k.y, md.y), x1 = Math.min(k.x + k.width, md.x + md.width), y1 = Math.min(k.y + k.height, md.y + md.height);
        if (!q.node.Contents()) { m.set(p, { bos: 1 }); continue }
        m.set(p, { don: (don + (p.bgRot || 0) + 360) % 360, w: x1 - x0, h: y1 - y0, n: al.length }); al.push(q); kut.push({ left: x0, bottom: y0, right: x1, top: y1 });
      }
      if (al.length) { const e = await out.embedPages(al, kut); m.forEach(v => { if (!v.bos) v.e = e[v.n] }) }
      return m;
    } catch (e) { console.warn('[pdf] özgün sayfa gömülemedi, resimle devam:', e && e.message); return new Map() }
  }
  /* çizimleri saydam tuvale bas; iki kat: normal mürekkep ve çarpılan fosforlu */
  function cizimKati(p, k, sec, desen) {
    const b = icerikKutusu(p, true); let q = desen ? { x0: 0, y0: 0, x1: p.w, y1: p.h } : b; if (!q) return null;
    const x0 = Math.max(0, Math.floor(q.x0 - 6)), y0 = Math.max(0, Math.floor(q.y0 - 6)), x1 = Math.min(p.w, Math.ceil(q.x1 + 6)), y1 = Math.min(p.h, Math.ceil(q.y1 + 6)); if (x1 <= x0 || y1 <= y0) return null;
    const c = document.createElement('canvas'); c.width = Math.round((x1 - x0) * k); c.height = Math.round((y1 - y0) * k);
    const g = c.getContext('2d'), oz = INK.z, oq = INK.q; INK.z = 1; INK.q = k; g.imageSmoothingQuality = 'high'; g.setTransform(k, 0, 0, k, -x0 * k, -y0 * k); let var_ = !!desen;
    try {
      if (desen) paperPattern(g, p.paper, 0, 0, p.w, p.h, p);
      for (const l of p.layers) { if (!l.visible) continue; g.save(); g.globalAlpha = l.opacity; for (const o of cizimSirasi(l)) { const s = sec(o); if (!s) continue; if (s !== true) o._yal = s; try { drawObj(g, o) } finally { delete o._yal } var_ = true } g.restore() }
    } finally { INK.z = oz; INK.q = oq }
    return var_ ? { c, x0, y0, w: x1 - x0, h: y1 - y0 } : null;
  }
/* Vurgu kâğıtta çarpılır, koyu fotoğrafın üstünde aydınlatır: iki kata paylaştırılır. */
  const kat01 = c => o => { if (o.type !== 'stroke' || o.tool !== 'hl') return !c; const z = hlBolge(o); if (z.r.length) return c ? 'multiply' : 'diger'; return (z.t === 'multiply') === c };

  let suruyor = false;
  window.buildPDF = async function (list) {
    if (suruyor) { toast.uyar('Bir PDF zaten hazırlanıyor — bitmesini bekle.'); throw Object.assign(new Error('meşgul'), { vazgec: 1 }) }
    suruyor = true; const D = { iptal: 0 }; let kart = null;
    /* Kısa işte kart yanıp sönmesin: ancak 700 ms'yi aşarsa görünür */
    D.adim = (i, n) => { if (D.iptal) throw Object.assign(new Error('iptal'), { vazgec: 1 }); D.i = i; D.n = n; if (kart) impStep(i, n) };
    const z = setTimeout(() => { impStart('PDF hazırlanıyor', () => { D.iptal = 1 }); kart = impEl; if (D.n) impStep(D.i, D.n) }, 700);
    try { return await pdfYap(list, D) } finally { clearTimeout(z); if (kart && impEl === kart) impDone(); suruyor = false }
  };
  async function pdfYap(list, D) {
    if (!window.PDFLib) await loadScript('libs/pdf-lib.min.js');
    const L = window.PDFLib, out = await L.PDFDocument.create();
    out.setTitle(doc.title || 'Notis'); out.setProducer('Notis Pro'); out.setCreator('Notis Pro');
    const add = async (c, wMm, hMm) => { const sf = out.addPage([wMm * MM, hMm * MM]); resimCiz(L, sf, await resimGom(out, c), 0, 0, wMm * MM, hMm * MM) };
    const bitir = async () => 'data:application/pdf;base64,' + await blobB64(new Blob([await out.save()]));

    /* ÇÖZÜM ALANI: soru + çözüm tek sayfada */
    if (typeof scratch !== 'undefined' && scratch) {
      const sp = scratch.page, box = contentBox(sp, 48);
      if (!box) throw new Error('Çözüm alanında dışa aktarılacak içerik yok');
      const c = document.createElement('canvas');
      const k = Math.min(3, Math.max(1, 2400 / (box.x1 - box.x0)));
      const { W, H } = renderBoxTo(c, sp, box, k, false);
      const cm = W / (typeof pxPerCm === 'function' ? pxPerCm(sp) : 37.8);
      await add(c, cm * 10, cm * 10 * H / W);
      return bitir();
    }

    const pages = list && list.length ? list : pagesForExport();
    if (!pages.length) throw new Error('Seçili aralıkta sayfa yok');
    /* Çizim çözünürlüğü: baskı kalitesi 300 DPI; çok uzun belgede bellek için düşer. */
    const dpi = pages.length <= 50 ? 300 : pages.length <= 150 ? 240 : 190;
    const oz = await ozgun(L, out, pages);

    let sira = 0;
    for (const p of pages) {
      D.adim(sira++, pages.length);
      if (p.infinite) {                                // sonsuz tahta: içeriğin tamamı
        const box = contentBox(p, 60);
        if (!box) continue;                            // boş tahta → atla
        const c = document.createElement('canvas');
        const k = Math.min(3, Math.max(1, 2600 / Math.max(box.x1 - box.x0, box.y1 - box.y0)));
        const { W, H } = renderBoxTo(c, p, box, k, true);
        const cm = W / (typeof pxPerCm === 'function' ? pxPerCm(p) : 37.8);
        await add(c, cm * 10, cm * 10 * H / W);
      } else {
        const wCm = pageWidthCm(p), hCm = wCm * p.h / p.w, hedefPx = Math.round(wCm / 2.54 * dpi), v = oz.get(p);
        if (v) {
          const W = wCm * 10 * MM, H = hCm * 10 * MM, sf = out.addPage([W, H]), k = Math.min(4, Math.max(1.5, hedefPx / p.w)), bir = W / p.w;
          if (v.e) {
            const yan = v.don % 180 !== 0;
            sf.drawPage(v.e, { x: v.don === 180 || v.don === 270 ? W : 0, y: v.don === 90 || v.don === 180 ? H : 0, xScale: (yan ? H : W) / v.w, yScale: (yan ? W : H) / v.h, rotate: L.degrees(-v.don) });
          }
          const kat = [cizimKati(p, k, kat01(false), p.paper && p.paper !== 'plain'), cizimKati(p, k, kat01(true))];
          for (let i = 0; i < 2; i++) if (kat[i]) resimCiz(L, sf, await resimGom(out, kat[i].c, true), kat[i].x0 * bir, H - (kat[i].y0 + kat[i].h) * bir, kat[i].w * bir, kat[i].h * bir, i === 1);
        } else {
          if (p.pdfI || pdfSanal(p)) { try { await proPdfHD.hazirla(p.id, hedefPx) } catch (_) { } }
          if (pdfSanal(p) && !p.bgImg) throw new Error((p.name || 'Sayfa') + ' '+tr('hazırlanamadı. PDF hazırlanırken başka bir çalışma açma.'));   // boş sayfa basmaktansa söyle
          /* Elde ne varsa ondan aşağı inme: HD kopya, yoksa saklanan görsel. */
          const k = Math.min(4, Math.max(1.5, hedefPx / p.w, (p._hdW || p.bgW || 0) / p.w)), c = document.createElement('canvas');
          c.width = Math.round(p.w * k); c.height = Math.round(p.h * k);
          renderPageTo(c, p, k);
          await add(c, wCm * 10, hCm * 10);
        }
      }
      await ver();                                     // arayüz akıcı kalsın
    }
    if (!out.getPageCount()) throw new Error('Dışa aktarılacak içerik yok');
    return bitir();
  }

  /* =================================================== ARALIK DENETİMİ UI */
  function mkRangeUI(idPrefix, compact) {
    const n = doc.pages.length;
    return '<div class="rng-wrap" id="' + idPrefix + 'Wrap">' +
      '<div class="rng-chips">' +
        '<button type="button" class="rng-chip on" data-r="">Tümü</button>' +
        '<button type="button" class="rng-chip" data-r="cur">Geçerli sayfa</button>' +
        '<button type="button" class="rng-chip" data-r="bm">Yer imleri</button>' +
      '</div>' +
      '<input class="rng-inp" id="' + idPrefix + 'Inp" placeholder="örn. 1-3, 7, 12-15 — boş bırakırsan tümü" spellcheck="false">' +
      '<div class="rng-out" id="' + idPrefix + 'Out"></div>' +
    '</div>';
  }
  function bindRangeUI(idPrefix, onChange) {
    const wrap = document.getElementById(idPrefix + 'Wrap'); if (!wrap || wrap.dataset.b) return;
    wrap.dataset.b = '1';
    const inp = document.getElementById(idPrefix + 'Inp');
    const out = document.getElementById(idPrefix + 'Out');
    const upd = () => {
      const n = doc.pages.length;
      const idx = parseRange(RANGE, n);
      if (out) {
        out.textContent = (typeof scratch !== 'undefined' && scratch)
          ? 'Çözüm alanı — soru ve çözüm tek sayfada'
          : (idx.length === n
              ? n + ' sayfanın tamamı'
              : idx.length + ' / ' + n + ' sayfa  ·  ' + (fmtRange(idx) || 'seçim yok'));
        out.classList.toggle('empty', idx.length === 0);
      }
      wrap.querySelectorAll('.rng-chip').forEach(b => b.classList.toggle('on',
        (b.dataset.r === '' && !RANGE) ||
        (b.dataset.r === 'cur' && coz(RANGE) === String(cur + 1)) ||
        (b.dataset.r === 'bm' && !!bmRange() && RANGE === bmRange())));
      if (onChange) onChange(idx);
    };
    const bmRange = () => fmtRange(doc.pages.map((p, i) => p.bookmark ? i : -1).filter(i => i >= 0));
    wrap.querySelectorAll('.rng-chip').forEach(b => b.addEventListener('click', () => {
      if (b.dataset.r === 'cur') RANGE = 'cur';
      else if (b.dataset.r === 'bm') { const r = bmRange(); if (!r) { toast.uyar('Bu belgede yer imi yok — Ctrl+B ile ekle'); return } RANGE = r }
      else RANGE = '';
      if (inp) inp.value = coz(RANGE);
      upd();
    }));
    if (inp) inp.addEventListener('input', () => { RANGE = inp.value; upd() });
    wrap.__upd = upd;
    upd();
  }
  function refreshRangeUI() {
    RANGE = ''; ['expRng', 'stRng'].forEach(k => { const i = document.getElementById(k + 'Inp'); if (i) i.value = '' });   // önceki belgenin aralığı taşınmaz
    ['expRng', 'stRng'].forEach(k => { const w = document.getElementById(k + 'Wrap'); if (w && w.__upd) w.__upd() });
  }

  /* --------------------------------- 1) Dışa Aktar penceresine aralık ekle */
  function injectExportDlg() {
    const body = document.querySelector('#expDlg .dlg-body');
    if (!body || document.getElementById('expRngWrap')) return;
    const f = document.createElement('div');
    f.className = 'fld'; f.id = 'expRngFld';
    f.innerHTML = '<label>Sayfa aralığı</label>' + mkRangeUI('expRng');
    body.appendChild(f);
    bindRangeUI('expRng');
    const sel = document.getElementById('expFmt');
    const vis = () => { f.style.display = (sel.value === 'pdf' || sel.value === 'print') ? '' : 'none' };
    sel.addEventListener('change', vis); vis();
  }
  const _eb = document.getElementById('exportBtn');
  if (_eb) _eb.addEventListener('click', () => setTimeout(() => { injectExportDlg(); refreshRangeUI() }, 0));

  /* ------------------------- 2) "PDF ve Kayıt" paneline indirme kartı ekle */
  function injectStoragePane() {
    const sp = document.getElementById('sp-storage');
    if (!sp || document.getElementById('stRngWrap')) return;
    const box = document.createElement('div');
    box.className = 'exp-card';
    box.innerHTML =
      '<div class="set-sec-t" style="margin-top:0">Çalışmayı PDF Olarak İndir</div>' +
      '<div class="d" style="margin:0 0 10px">Üzerine çizdiğin PDF\'i <b>çizimlerinle birlikte</b> tek dosya olarak indirir. ' +
      'Kütüphanedeki çalışman <b>silinmez, değişmez</b> — bu işlem yalnızca okur. ' +
      'Boş tahtada içeriğin tamamı, çözüm alanında soru ve çözüm tek sayfada basılır.</div>' +
      mkRangeUI('stRng') +
      '<div class="exp-actions"><button class="cta" id="stExpPdf">PDF indir</button>' +
      '<button class="ghost" id="stExpPng">Geçerli sayfayı PNG indir</button></div>';
    /* "Alan Kullanımı" başlığından önce */
    const anchor = Array.from(sp.querySelectorAll('.set-sec-t')).find(x => /Alan Kullanımı/i.test(x.textContent));
    if (anchor) sp.insertBefore(box, anchor); else sp.appendChild(box);
    bindRangeUI('stRng');
    document.getElementById('stExpPdf').addEventListener('click', doExportPdf);
    document.getElementById('stExpPng').addEventListener('click', () => {
      try {
        const p = (typeof scratch !== 'undefined' && scratch) ? scratch.page : doc.pages[cur];
        const title = dosyaAdi(doc.title);
        if (p.infinite || (typeof scratch !== 'undefined' && scratch)) {
          const box2 = contentBox(p, 48);
          if (!box2) return toast.uyar('Dışa aktarılacak içerik yok');
          const c = document.createElement('canvas');
          renderBoxTo(c, p, box2, Math.min(3, Math.max(1, 2600 / Math.max(box2.x1 - box2.x0, box2.y1 - box2.y0))), !scratch);
          dl(c.toDataURL('image/png'), title + '.png');
        } else {
          const k = 2, c = document.createElement('canvas');
          c.width = p.w * k; c.height = p.h * k; renderPageTo(c, p, k);
          dl(c.toDataURL('image/png'), title + '.png');
        }
      } catch (e) { toast.kritik('PNG oluşturulamadı: ' + (e && e.message || e)) }
    });
  }
  async function doExportPdf() {
    const btn = document.getElementById('stExpPdf');
    const old = btn ? btn.textContent : '';
    try {
      if (btn) { btn.disabled = true; btn.textContent = 'Hazırlanıyor…' }
      const title = dosyaAdi(doc.title);
      const idx = parseRange(RANGE, doc.pages.length);
      const suffix = (!RANGE || idx.length === doc.pages.length) ? '' : '-s' + fmtRange(idx).replace(/[,\s]+/g, '_');
      const url = await buildPDFDataURL();
      await dl(url, title + suffix + '.pdf');
      toast('PDF indirildi ✓  ' + (suffix ? idx.length + ' sayfa' : 'tüm sayfalar'));
    } catch (e) {
      if (!(e && e.vazgec)) toast.kritik('PDF oluşturulamadı: ' + (e && e.message || e));
    } finally { if (btn) { btn.disabled = false; btn.textContent = old } }
  }
  const _sb = document.getElementById('setBtn');
  if (_sb) _sb.addEventListener('click', () => setTimeout(() => { injectStoragePane(); refreshRangeUI() }, 0));
  document.querySelectorAll('.set-tab[data-s="storage"]').forEach(t =>
    t.addEventListener('click', () => setTimeout(() => { injectStoragePane(); refreshRangeUI() }, 0)));

  if (document.readyState === 'complete') setTimeout(injectStoragePane, 120);
  else window.addEventListener('load', () => setTimeout(injectStoragePane, 120));

  window.proExport = { parseRange, fmtRange, setRange: (r) => { refreshRangeUI(); RANGE = r; ['expRng', 'stRng'].forEach(k => { const w = document.getElementById(k + 'Wrap'); if (w && w.__upd) w.__upd() }) }, getRange: () => RANGE, pagesForExport };
})();
