/* ============================================================================
   PDF TEK SAYFA TARAYICI (İSTEK ÜZERİNE YÜKSEK ÇÖZÜNÜRLÜK)
   ----------------------------------------------------------------------------
   İçe aktarma worker'ından farkı: belgeyi bir kez açar ve AÇIK TUTAR, sonra
   "şu sayfayı şu piksel genişliğinde tara" isteklerine tek tek cevap verir.

   Neden gerekti: içe aktarma, bütün sayfaları ÖNDEN tarayıp bitmap olarak
   saklıyor. Bellek sınırlı olduğu için çözünürlük kısılmak zorunda kalıyordu
   (ölçüldü: A4 sayfa 1600 px = 193 DPI, uzun belgelerde 1400 px = 169 DPI).
   Yakınlaştırınca bu bitmap büyütülüyor, yani metin bulanıklaşıyordu —
   "orijinal kalitesinde yüklenmiyor" şikâyetinin kaynağı buydu.

   Çözüm: vektör kaynağı yanımızda duruyor. Kullanıcı yakınlaştırdığında sayfa
   EKRANDA GÖRÜNDÜĞÜ çözünürlükte yeniden taranır. Bellekte yalnız görünen
   sayfanın yüksek çözünürlüklü kopyası tutulur, o yüzden maliyeti sabittir.
   ========================================================================= */
let _pdf = null, _hazir = false, _base = '';

const _to = (p, ms, ad) => Promise.race([
  p, new Promise((_, rj) => setTimeout(() => rj(new Error(ad + ' zaman aşımı')), ms)),
]);

onmessage = async e => {
  const d = e.data || {};
  try {
    /* --- belgeyi aç (bir kez) --- */
    if (d.t === 'open') {
      _base = d.base;
      importScripts(_base + '/pdf.js/3.11.174/pdf.min.js');
      importScripts(_base + '/pdf.js/3.11.174/pdf.worker.min.js');
      _pdf = await _to(pdfjsLib.getDocument({
        data: d.buf,
        standardFontDataUrl: _base + '/pdf.js/3.11.174/standard_fonts/',
        cMapUrl: _base + '/pdf.js/3.11.174/cmaps/', cMapPacked: true,
        useWorkerFetch: true, disableFontFace: true,
      }).promise, 60000, 'belge açma');
      _hazir = true;
      postMessage({ t: 'ready', N: _pdf.numPages });
      return;
    }

    /* --- tek sayfayı istenen piksel genişliğinde tara --- */
    if (d.t === 'page') {
      if (!_hazir || !_pdf) { postMessage({ t: 'err', i: d.i, m: 'belge açık değil' }); return }
      const pg = await _to(_pdf.getPage(d.i), 20000, 'sayfa açma');
      const vp1 = pg.getViewport({ scale: 1 });
      /* Ölçek doğrudan istenen piksel genişliğinden gelir; alt sınır 1 ki
         küçültme yapıp kaliteyi düşürmeyelim. */
      const sc = Math.max(1, d.w / vp1.width);
      const vp = pg.getViewport({ scale: sc });
      const c = new OffscreenCanvas(Math.round(vp.width), Math.round(vp.height));
      const tk = pg.render({ canvasContext: c.getContext('2d'), viewport: vp });
      await Promise.race([tk.promise, new Promise((_, rj) => setTimeout(() => {
        try { tk.cancel() } catch (_) { } rj(new Error('tarama zaman aşımı'));
      }, 30000))]);
      /* KAYIPSIZ PNG: bu kopya belleğe alınıp ekrana çiziliyor, kayda
         girmiyor. Kayıpsız olması metni yumuşatan sıkıştırma artığını
         tamamen ortadan kaldırır. */
      const bl = await _to(c.convertToBlob({ type: 'image/png' }), 20000, 'png kodlama');
      pg.cleanup && pg.cleanup();
      /* Blob döndürülür, ImageBitmap değil: ana taraf bundan normal bir
         Image kurar. Uygulamanın her yeri sayfa görselini .complete ve
         .naturalWidth ile sınıyor; ImageBitmap'te bu alanlar yok, yani
         yüksek çözünürlüklü kopya hiç çizilmezdi. */
      postMessage({ t: 'img', i: d.i, blob: bl, w: c.width, h: c.height, id: d.id });
      return;
    }

    if (d.t === 'close') { try { _pdf && _pdf.destroy() } catch (_) { } _pdf = null; _hazir = false; return }
  } catch (err) {
    postMessage({ t: 'err', i: d.i, m: String(err && err.message || err) });
  }
};
