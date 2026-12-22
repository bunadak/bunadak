/* ============================================================================
   PDF SAYFA SERVİSİ — belgeyi bir kez açar, AÇIK TUTAR, istenen sayfayı
   istenen piksel genişliğinde (ya da yalnız görünen dilimini) vektörden tarar.
   Çıktı ImageBitmap olarak DEVREDİLİR: sıkıştırma, açma ve kopya yoktur.
   ========================================================================= */
let _pdf = null, _yuk = false;
/* İŞÇİDE RESİMLİ SAYFA — pdf.js ara tuvalleri document.createElement ile kurar;
   işçide document yoktur ve içinde resim/maske/desen olan her sayfa hata verip
   atlanıyordu (taranmış belgelerin tamamı). Ara tuvaller OffscreenCanvas olur. */
class IsciTuval {
  create(w, h) { const canvas = new OffscreenCanvas(Math.max(1, w | 0), Math.max(1, h | 0)); return { canvas, context: canvas.getContext('2d') } }
  reset(o, w, h) { o.canvas.width = Math.max(1, w | 0); o.canvas.height = Math.max(1, h | 0) }
  destroy(o) { o.canvas.width = o.canvas.height = 0; o.canvas = null; o.context = null }
}
class IsciSuzgec { addFilter() { return 'none' } addHCMFilter() { return 'none' } addAlphaFilter() { return 'none' } addLuminosityFilter() { return 'none' } destroy() { } }
const _sahteBelge = { fonts: null, createElement: ad => ad === 'canvas' ? new OffscreenCanvas(1, 1) : { style: {}, remove() { }, append() { } }, createElementNS: () => ({ style: {}, setAttribute() { }, append() { }, remove() { } }), documentElement: { append() { } }, body: { append() { } }, head: { append() { } } };
const _to = (p, ms, ad) => { let t; return Promise.race([p,
  new Promise((_, rj) => { t = setTimeout(() => rj(new Error(ad + ' zaman aşımı')), ms) })]).finally(() => clearTimeout(t)) };

onmessage = async e => {
  const d = e.data || {};
  try {
    if (d.t === 'open') {
      if (!_yuk) {
        importScripts(d.base + '/pdf.js/3.11.174/pdf.min.js');
        importScripts(d.base + '/pdf.js/3.11.174/pdf.worker.min.js');
        _yuk = true;
      }
      const data = d.blob ? await d.blob.arrayBuffer() : d.buf;
      try {
        _pdf = await _to(pdfjsLib.getDocument({
          data, password: d.sifre || undefined,
          standardFontDataUrl: d.base + '/pdf.js/3.11.174/standard_fonts/',
          cMapUrl: d.base + '/pdf.js/3.11.174/cmaps/', cMapPacked: true,
          useWorkerFetch: true, disableFontFace: true,
          canvasFactory: new IsciTuval(), filterFactory: new IsciSuzgec(), ownerDocument: _sahteBelge,
        }).promise, 90000, 'belge açma');
      } catch (er) {
        if (er && er.name === 'PasswordException') { postMessage({ t: 'sifre', yanlis: er.code === 2 }); return }
        throw er;
      }
      const N = _pdf.numPages;
      if (!d.olculer) { postMessage({ t: 'ready', N }); return }
      /* Sayfa ölçüleri: yalnız sayfa sözlüğü okunur, tarama yapılmaz. */
      const w = new Float32Array(N), h = new Float32Array(N);
      let sw = 595, sh = 842;
      for (let i = 1; i <= N; i += 16) {
        const g = [];
        for (let k = i; k < i + 16 && k <= N; k++) g.push(_to(_pdf.getPage(k), 15000, 'sayfa').then(pg => {
          const v = pg.getViewport({ scale: 1 }); w[k - 1] = v.width; h[k - 1] = v.height;
        }).catch(() => { }));
        await Promise.all(g);
        if (N > 60) postMessage({ t: 'olcu', i: Math.min(N, i + 15), N });
      }
      for (let k = 0; k < N; k++) { if (w[k] > 0 && h[k] > 0) { sw = w[k]; sh = h[k] } else { w[k] = sw; h[k] = sh } }
      postMessage({ t: 'ready', N, w, h });
      return;
    }
    if (d.t === 'page') {
      if (!_pdf) throw new Error('belge açık değil');
      const pg = await _to(_pdf.getPage(d.i), 20000, 'sayfa açma');
      const v1 = pg.getViewport({ scale: 1 }), sc = d.w / v1.width;
      let vp, W, H;
      if (d.dilim) {                 // {x,y,w,h} — sayfa genişliğine oranla (0..1)
        const k = d.dilim;
        W = Math.max(1, Math.round(k.w * d.w)); H = Math.max(1, Math.round(k.h * d.w));
        vp = pg.getViewport({ scale: sc, offsetX: -Math.round(k.x * d.w), offsetY: -Math.round(k.y * d.w) });
      } else { vp = pg.getViewport({ scale: sc }); W = Math.max(1, Math.round(vp.width)); H = Math.max(1, Math.round(vp.height)) }
      const c = new OffscreenCanvas(W, H);
      const g = c.getContext('2d', { alpha: false });
      g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
      const tk = pg.render({ canvasContext: g, viewport: vp });
      let zm; const sinir = new Promise((_, rj) => { zm = setTimeout(() => { try { tk.cancel() } catch (_) { } rj(new Error('tarama zaman aşımı')) }, 40000) });
      try { await Promise.race([tk.promise, sinir]) } finally { clearTimeout(zm) }
      const bm = c.transferToImageBitmap();
      try { pg.cleanup && pg.cleanup() } catch (_) { }
      postMessage({ t: 'img', id: d.id, bm, w: W, h: H }, [bm]);
      return;
    }
    if (d.t === 'metin') {
      if (!_pdf) throw new Error('belge açık değil');
      const pg = await _to(_pdf.getPage(d.i), 20000, 'sayfa açma');
      const v = pg.getViewport({ scale: 1 }), tc = await _to(pg.getTextContent(), 20000, 'metin');
      const ps = [];
      for (const it of tc.items) {
        if (!it.str) { if (it.hasEOL) ps.push({ s: '\n' }); continue }
        const m = pdfjsLib.Util.transform(v.transform, it.transform), fh = Math.hypot(m[2], m[3]) || 10;
        ps.push({ s: it.str, x: m[4] / v.width, y: (m[5] - fh) / v.width, w: it.width / v.width, h: fh * 1.2 / v.width, e: it.hasEOL ? 1 : 0 });
      }
      postMessage({ t: 'metin', id: d.id, ps });
    }
  } catch (err) {
    postMessage({ t: 'err', id: d.id, acilis: d.t === 'open', m: String(err && err.message || err) });
  }
};
