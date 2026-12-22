/* ============================================================================
   PDF İÇE AKTARMA WORKER'I
   ----------------------------------------------------------------------------
   Ana iş parçacığıyla sıkı bir soru-cevap (ping-pong) yürütür: bir sayfa
   gönderir, onay (ack) gelene kadar bekler, sonra sıradakine geçer. Böylece
   bellek şişmez. Ama bu düzenin iki ölümcül kusuru vardı:

     1) KAYIP ONAY = KALICI KİLİT. _wa() beklemeyi, sayfa gönderildikten
        SONRA kuruyordu. Onay o aralıkta gelirse _ar henüz null olduğu için
        onay sessizce atılıyor, worker sonsuza kadar bekliyordu. Artık onay
        bir mandal (_ackBekleyen) ile tutulur: erken gelen onay kaybolmaz.

     2) ZAMAN AŞIMI YALNIZ RENDER'DAYDI. getDocument, getPage, convertToBlob
        ve dataURL okuması sınırsız bekleyebiliyordu. pdf.js standart font ve
        cMap dosyalarını worker içinden ağ üzerinden ister; bu istek yanıt
        vermezse getPage sonsuza kadar askıda kalır ve içe aktarma o sayfada
        donar. Artık her aşamanın kendi üst sınırı var; aşan sayfa atlanır ve
        akış devam eder.

   Ayrıca her sayfaya başlarken yaşam belirtisi (hb) gönderilir: ana taraf
   worker'ın çalıştığını bilir, uzun bir sayfayı donma sanıp kesmez.
   ========================================================================= */
/* AKIŞ DENETİMİ — KREDİLİ BORU HATTI
   Eskiden sayfa başına TEK onay bekleniyordu: worker bir sayfa gönderiyor,
   ana taraf onu işleyip (küçük resim, parça biriktirme, diske yazma) onay
   dönene kadar worker BOŞ duruyordu. Yani tarama ile işleme sırayla
   çalışıyor, süreleri toplanıyordu. Ölçüldü: 60 sayfa 18.0 s.
   Artık kredi var: worker ana taraftan KREDI kadar önde gidebilir, böylece
   tarama ile işleme üst üste biner. Kredi küçük tutulur (2), çünkü asıl amaç
   belleği sınırlamak; sınırsız önden tarama 300 sayfalık bir belgede yüzlerce
   megabaytlık bitmap biriktirirdi — bu düzenin en başta var olma sebebi. */
const KREDI = 2;
let _kredi = KREDI, _bekleyenler = [], _cancel = false;

/* Kredi varsa beklemeden geçilir; yoksa onay gelene dek beklenir. */
const _wa = () => {
  if (_kredi > 0) { _kredi--; return Promise.resolve() }
  return new Promise(r => { _bekleyenler.push(r) });
};
const _ackGeldi = () => {
  if (_bekleyenler.length) { _bekleyenler.shift()() }   // bekleyen varsa doğrudan salınır
  else if (_kredi < KREDI) _kredi++;                    // erken onay: kredi olarak saklanır
};

/* Her aşama için üst sınır: askıda kalan bir iş bütün içe aktarmayı
   öldürmesin. Aşan sayfa 'skip' olarak bildirilir, akış sürer. */
/* TEK SAYFA ÜST SINIRI — 45 s çok uzundu
   Takılan bir sayfa 45 saniye boyunca bütün içe aktarmayı durduruyordu;
   kullanıcı açısından uygulama donmuş görünüyor ("bir türlü bitmiyor").
   Ölçüldü: sağlıklı bir sayfanın taraması 28 ms, taranmış kitap sayfasında
   bile 110 ms'nin altında. 12 saniye, en ağır sayfa için bile 100 kat pay
   bırakır; aşan sayfa atlanır ve zaten var olan ikinci geçişte yeniden
   denenir, yani sayfa kaybolmaz, akış durmaz. */
const RENDER_SINIR = 12000;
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
const _to = (p, ms, ad) => Promise.race([
  p, new Promise((_, rj) => setTimeout(() => rj(new Error(ad + ' zaman aşımı (' + ms + ' ms)')), ms)),
]);

onmessage = async e => {
  const d = e.data;
  if (d && d.t === 'ack') { _ackGeldi(); return }
  if (d && d.t === 'cancel') { _cancel = true; _ackGeldi(); return }
  if (!d || !d.buf) return;
  const { buf, targetW, cap, maxN, base, startAt: s0 } = d;
  try {
    importScripts(base + '/pdf.js/3.11.174/pdf.min.js');
    importScripts(base + '/pdf.js/3.11.174/pdf.worker.min.js');
    const pdf = await _to(pdfjsLib.getDocument({
      data: buf,
      standardFontDataUrl: base + '/pdf.js/3.11.174/standard_fonts/',
      cMapUrl: base + '/pdf.js/3.11.174/cmaps/', cMapPacked: true,
      useWorkerFetch: true, disableFontFace: true,
          canvasFactory: new IsciTuval(), filterFactory: new IsciSuzgec(), ownerDocument: _sahteBelge,
    }).promise, 90000, 'belge açma');
    const N = Math.min(pdf.numPages, maxN);
    let tw = targetW;
    tw = N > 250 ? Math.min(tw, 1400) : N > 120 ? Math.min(tw, 1600) : N > 60 ? Math.min(tw, 2000) : tw;
    /* KODLAMA BİÇİMİ — İÇE AKTARMA SÜRESİNİN %91'i BURADAYDI
       Ölçüldü (60 sayfalık A4 belge, sayfa başına ortalama):
         pdf.js tarama ......  28 ms
         webp sıkıştırma .... 242 ms   →  272 KB
         jpeg sıkıştırma ....  23 ms   →  459 KB
       Yani webp, 1.7 kat küçük dosya için 10.5 kat süre alıyordu; "PDF çok
       yavaş yükleniyor" şikâyetinin tamamı buydu, tarama değil.
       Artık jpeg kullanılıyor. Boyut farkını kaliteyle dengeliyoruz: ekranda
       görünen sayfa zaten vektör kaynağından KAYIPSIZ yeniden taranıyor
       (pro-pdfhd.js), yani bu bitmap artık "bakılan görüntü" değil, yedek
       ve küçük resim katmanı. */
    const q = N > 120 ? .82 : .88;
    const c = new OffscreenCanvas(4, 4);
    postMessage({ t: 'n', N, tw });
    for (let i = Math.max(1, s0 | 0); i <= N; i++) {
      if (_cancel) { postMessage({ t: 'done', cancelled: true }); return }
      postMessage({ t: 'hb', i });                 // yaşam belirtisi
      try {
        const pg = await _to(pdf.getPage(i), 25000, 'sayfa açma');
        const vp1 = pg.getViewport({ scale: 1 });
        const vp = pg.getViewport({ scale: Math.min(cap, Math.max(1.15, tw / vp1.width)) });
        c.width = Math.round(vp.width); c.height = Math.round(vp.height);
        const tk = pg.render({ canvasContext: c.getContext('2d'), viewport: vp });
        await Promise.race([tk.promise, new Promise((_, rj) => setTimeout(() => {
          try { tk.cancel() } catch (_) { } rj(new Error('render zaman aşımı'));
        }, RENDER_SINIR))]);
        let bl;
        try { bl = await _to(c.convertToBlob({ type: 'image/jpeg', quality: q }), 20000, 'jpeg kodlama') }
        catch (_) { bl = await _to(c.convertToBlob({ type: 'image/webp', quality: q }), 20000, 'webp kodlama') }
        const u = await _to(new Promise((r, rj) => {
          const fr = new FileReader();
          fr.onload = () => r(fr.result); fr.onerror = () => rj(new Error('dataURL okunamadı'));
          fr.readAsDataURL(bl);
        }), 20000, 'dataURL');
        postMessage({ t: 'p', i, bg: u, pw: Math.round(vp.width), ph: Math.round(vp.height) });
        pg.cleanup && pg.cleanup();
        await _wa();
      } catch (pe) {
        postMessage({ t: 'skip', i, m: String(pe && pe.message || pe) });
        await _wa();
      }
    }
    postMessage({ t: 'done' });
  } catch (err) { postMessage({ t: 'err', m: String(err && err.message || err) }) }
};
