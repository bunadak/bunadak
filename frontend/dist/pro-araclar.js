/* ============================================================================
   STÜDYO ARAÇLARI
     Boya kovası · Renk damlalığı · Yaslanan cetvel · Simetri · Çalışma bandı ·
     Çizimi oynat (ve videoya kaydet) · Basılı tutunca şekle çevir
   Motor yalnız window.OZEL üzerindeki kancaları çağırır (notis.js).
   ========================================================================= */
(function () {
  'use strict';
  const $i = x => document.getElementById(x), T = t => tr(t);
  const E = h => { const d = document.createElement('div'); d.innerHTML = h.trim(); return d.firstElementChild };
  const PX = v => v / view.s;                                    // ekran pikseli → belge birimi
  let tut = null;                                                // sürüklenen şey: {bir: fn(pt,e), son: fn()}
  let imlec = null, onceki = 'smart', oncekiCP = null;
  const renkVer = c => { if (onceki === 'hl') { S.hlColor = c; saveOpts() } else { penColor = c; buildSwatches() } };

  /* ================================================= BOYA KOVASI
     Tıklanan yerin çevresini EKRANDAKİ gibi taramak yerine çizimler ayrı bir
     yüzeye basılır: yakınlaştırma sonucu değiştirmez, ekran dışında kalan
     çizgi de sınır sayılır. Çizgide küçük boşluk varsa sızmaz: duvarlar
     boşluğu kapatacak kadar kalınlaştırılıp öyle taranır, sonra geri açılır. */
  function doldur(pt) {
    const pg = page(), l = layer(); let x0, y0, x1, y1;
    if (pg.infinite || boardMode()) {
      x0 = y0 = 1e9; x1 = y1 = -1e9;
      for (const k of pg.layers) if (k.visible) for (const o of k.objects) { const b = bboxOf(o); x0 = Math.min(x0, b.x0); y0 = Math.min(y0, b.y0); x1 = Math.max(x1, b.x1); y1 = Math.max(y1, b.y1) }
      if (x1 < x0 || pt.x < x0 || pt.x > x1 || pt.y < y0 || pt.y > y1) return toast('Burada kapalı bir alan yok. Önce çevresini çiz.');
      x0 -= 12; y0 -= 12; x1 += 12; y1 += 12;
      /* dev tahtada yalnız çevre taranır: en çok 3 ekran */
      const R = stage.getBoundingClientRect(), gx = PX(R.width) * 1.5, gy = PX(R.height) * 1.5;
      x0 = Math.max(x0, pt.x - gx); x1 = Math.min(x1, pt.x + gx); y0 = Math.max(y0, pt.y - gy); y1 = Math.min(y1, pt.y + gy);
    } else { x0 = 0; y0 = 0; x1 = pg.w; y1 = pg.h }
    const k = Math.min(4, Math.max(1.5, view.s * 1.5), 1900 / Math.max(x1 - x0, y1 - y0)), W = Math.ceil((x1 - x0) * k), H = Math.ceil((y1 - y0) * k);
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true });
    const eski = l.objects.filter(o => o.dol && icindeMi(o.points, pt)).pop();   // altındaki eski boya duvar sayılmaz
    const oz = INK.z, oq = INK.q; INK.z = 1; INK.q = k;
    try {
      g.fillStyle = kagitRengi(); g.fillRect(0, 0, W, H); g.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
      if (pg.bgImg && pg.bgImg.complete) drawPageBg(g, pg, pg.w, pg.h);
      for (const q of pg.layers) { if (!q.visible) continue; for (const o of cizimSirasi(q)) if (o.tool !== 'hl' && o !== eski) drawObj(g, o) }
    } finally { INK.z = oz; INK.q = oq }
    const d = g.getImageData(0, 0, W, H).data, N = W * H, sx = Math.round((pt.x - x0) * k), sy = Math.round((pt.y - y0) * k), s0 = sy * W + sx;
    const r = d[s0 * 4], gg = d[s0 * 4 + 1], b = d[s0 * 4 + 2], duvar = new Uint8Array(N);
    for (let i = 0, j = 0; i < N; i++, j += 4) duvar[i] = Math.abs(d[j] - r) + Math.abs(d[j + 1] - gg) + Math.abs(d[j + 2] - b) > 72 ? 1 : 0;
    /* duvara uzaklık (3-4 pahı) */
    const D = new Uint16Array(N).fill(60000);
    for (let i = 0; i < N; i++) if (duvar[i]) D[i] = 0;
    for (let y = 1; y < H; y++) for (let x = 1, i = y * W + 1; x < W - 1; x++, i++) { let v = D[i]; if (v) { v = Math.min(v, D[i - 1] + 3, D[i - W] + 3, D[i - W - 1] + 4, D[i - W + 1] + 4); D[i] = v } }
    for (let y = H - 2; y >= 0; y--) for (let x = W - 2, i = y * W + x; x > 0; x--, i--) { let v = D[i]; if (v) { v = Math.min(v, D[i + 1] + 3, D[i + W] + 3, D[i + W + 1] + 4, D[i + W - 1] + 4); D[i] = v } }
    const M = new Uint8Array(N), Y = new Int32Array(N); let bulundu = false;
    for (const bosluk of [0, 2, 4, 7, 11, 16]) {
      const e = bosluk * 3 * Math.min(2, k / 1.5); let bas = s0;
      if (D[bas] <= e) {                                          // dar yere basıldı: yakındaki en geniş noktadan başla
        const R = Math.ceil(e / 3) + 3; let en = 0;
        for (let y = Math.max(0, sy - R); y <= Math.min(H - 1, sy + R); y++) for (let x = Math.max(0, sx - R); x <= Math.min(W - 1, sx + R); x++) { const v = D[y * W + x]; if (v > en && v < 60000) { en = v; bas = y * W + x } }
        if (en <= e) break;
      }
      M.fill(0); let n = 0, w = 0, tasti = false; Y[w++] = bas; M[bas] = 1;
      while (n < w) {
        const i = Y[n++], x = i % W; if (x < 1 || x > W - 2 || i < W || i >= N - W) { tasti = true; break }
        for (const q of [i - 1, i + 1, i - W, i + W]) if (!M[q] && D[q] > e) { M[q] = 1; Y[w++] = q }
      }
      if (tasti) continue;
      if (w < 24) break;
      /* geri aç, sonra çizginin altına bir buçuk piksel gir: arada beyaz kalmaz */
      let u = 0; const ac = Math.ceil(e / 3) + 1, gir = Math.max(2, Math.round(1.1 * k));
      for (let t = 0; t < ac + gir; t++) { const son = w; if (t === ac) u = 0; for (; u < son; u++) { const i = Y[u], x = i % W; if (x < 1 || x > W - 2 || i < W || i >= N - W) continue; for (const q of [i - 1, i + 1, i - W, i + W]) if (!M[q] && (t >= ac) === !!duvar[q]) { M[q] = 1; Y[w++] = q } } }
      bulundu = true; break;
    }
    if (!bulundu) return toast('Kapalı bir alan bulunamadı. Çizgideki boşluğu kapatıp yeniden dene.');
    const P = cevre(M, W, H).map(q => ({ x: Math.round((q[0] / k + x0) * 100) / 100, y: Math.round((q[1] / k + y0) * 100) / 100, p: .5 }));
    if (P.length < 3) return;
    const alan = Q => { let a = 0; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++)a += Q[j].x * Q[i].y - Q[i].x * Q[j].y; return Math.abs(a / 2) };
    snapshot();
    /* aynı yer yeniden boyanıyorsa üstüne yığma, rengini değiştir */
    const A = alan(P), es = eski;
    const o = { type: 'stroke', tool: 'smart', dol: S.kovaD || 'duz', ar: Math.max(5, 9 / Math.max(.5, view.s)), hu: 1, straight: true, color: penColor, size: .5, opacity: penOp, points: P };
    if (es && Math.abs(alan(es.points) - A) < A * .12) l.objects[l.objects.indexOf(es)] = o; else l.objects.push(o);
    /* simetri açıksa eş alanlar da dolar; aynada gerçekten kapalı bir alan yoksa oraya boya konmaz */
    const yeni = [o], M0 = esler(pt).slice(1), KK = kopyala(o);
    KK.forEach((q, i) => {
      if (yeni.some(z => icindeMi(z.points, M0[i]))) return; let n = 0, v = 0; const ad = Math.max(1, q.points.length >> 7);
      for (let j = 0; j < q.points.length; j += ad) { const x = Math.round((q.points[j].x - x0) * k), y = Math.round((q.points[j].y - y0) * k); n++; if (x >= 0 && y >= 0 && x < W && y < H && D[y * W + x] <= 9 * k) v++ }
      if (v < n * .8) return; const e = l.objects.filter(z => z.dol && !yeni.includes(z) && icindeMi(z.points, M0[i])).pop(); yeni.push(q);
      if (e && Math.abs(alan(e.points) - A) < A * .12) l.objects[l.objects.indexOf(e)] = q; else l.objects.push(q);
    });
    redraw();
  }
  /* maskeden çevre: köşe izleme → yumuşat → sadeleştir → delikleri köprüle */
  function cevre(M, W, H) {
    const v = (x, y) => x >= 0 && y >= 0 && x < W && y < H && M[y * W + x], gor = new Uint8Array((W + 1) * (H + 1) * 4), hal = [];
    const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];                 // yön: sağ, aşağı, sol, yukarı — dolu taraf hep sağda
    const dolu = (x, y, d) => d === 0 ? v(x, y) && !v(x, y - 1) : d === 1 ? v(x - 1, y) && !v(x, y) : d === 2 ? v(x - 1, y - 1) && !v(x - 1, y) : v(x, y - 1) && !v(x - 1, y - 1);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (dolu(x, y, 0) && !gor[(y * (W + 1) + x) * 4]) {
      const P = []; let a = x, b = y, e = 0;
      do { gor[(b * (W + 1) + a) * 4 + e] = 1; P.push([a, b]); a += DX[e]; b += DY[e]; for (const t of [3, 0, 1]) { const f = (e + t) % 4; if (dolu(a, b, f)) { e = f; break } } } while (!(a === x && b === y && e === 0) && P.length < 4e5);
      if (P.length > 12) hal.push(P);
    }
    const sade = P => {
      for (let t = 0; t < 4; t++) { const n = P.length; P = P.map((q, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n]; return [(a[0] + 2 * q[0] + b[0]) / 4, (a[1] + 2 * q[1] + b[1]) / 4] }) }
      const O = [P[0]]; let s = 0;                                // komşuluk hatası .3 pikseli geçene dek ilerle
      for (let i = 2; i < P.length; i++) { const A = P[s], B = P[i], L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; let k = 0; for (let j = s + 1; j < i; j++) k = Math.max(k, Math.abs((B[0] - A[0]) * (A[1] - P[j][1]) - (A[0] - P[j][0]) * (B[1] - A[1])) / L); if (k > .3 || i - s > 60) { O.push(P[i - 1]); s = i - 1 } }
      return O;
    };
    const L = hal.map(sade).filter(p => p.length > 2); if (!L.length) return [];
    const al = P => { let a = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++)a += P[j][0] * P[i][1] - P[i][0] * P[j][1]; return Math.abs(a) };
    L.sort((a, b) => al(b) - al(a)); let D = L[0];
    for (const d of L.slice(1, 200)) {                            // delik: en yakın iki nokta arasında sıfır genişlikli köprü
      let en = 1e18, a = 0, b = 0; const q = Math.max(1, D.length >> 9);
      for (let i = 0; i < D.length; i += q) for (let j = 0; j < d.length; j += 3) { const e = (D[i][0] - d[j][0]) ** 2 + (D[i][1] - d[j][1]) ** 2; if (e < en) { en = e; a = i; b = j } }
      D = D.slice(0, a + 1).concat(d.slice(b), d.slice(0, b + 1), D.slice(a));
    }
    return D;
  }

  /* ================================================= RENK DAMLALIĞI */
  function pikselRengi(e) {
    /* Karanlık modda ekrandaki renk çevrilmiştir: nesnenin kendi rengi alınır. */
    if (window.proDark && proDark.active()) { const o = topHit(localPt(e)), c = o && (o.type === 'stroke' || o.type === 'text') && /^#[0-9a-f]{6}$/i.test(o.color) && o.color; if (c) return { x: Math.round((e.clientX - cv.getBoundingClientRect().left) * DPR), y: Math.round((e.clientY - cv.getBoundingClientRect().top) * DPR), c: c.toUpperCase() } }
    const r = cv.getBoundingClientRect(), x = Math.round((e.clientX - r.left) * cv.width / r.width), y = Math.round((e.clientY - r.top) * cv.height / r.height);
    try { const d = tuvalOku(x, y, 1, 1); return { x, y, c: '#' + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase() } } catch (_) { return null }
  }
  function buyutec(g) {
    if (!imlec || !imlec.r) return; const R = 58, n = 11, q = imlec.r; g.save(); g.setTransform(DPR, 0, 0, DPR, 0, 0);
    const s = stage.getBoundingClientRect(); let x = imlec.e.clientX - s.left, y = imlec.e.clientY - s.top - R - 26; if (y < R + 8) y += 2 * R + 52;
    g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 18; g.fillStyle = q.c; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.shadowBlur = 0;
    g.save(); g.beginPath(); g.arc(x, y, R - 11, 0, 7); g.clip(); g.imageSmoothingEnabled = false; const w = (R - 11) * 2, h = w / n;
    g.drawImage(cv, q.x - (n >> 1), q.y - (n >> 1), n, n, x - w / 2, y - w / 2, w, w);
    g.strokeStyle = 'rgba(128,128,128,.28)'; g.lineWidth = 1; g.beginPath(); for (let i = 1; i < n; i++) { g.moveTo(x - w / 2 + i * h, y - w / 2); g.lineTo(x - w / 2 + i * h, y + w / 2); g.moveTo(x - w / 2, y - w / 2 + i * h); g.lineTo(x + w / 2, y - w / 2 + i * h) } g.stroke();
    g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(x - h / 2, y - h / 2, h, h); g.strokeStyle = '#111827'; g.lineWidth = 1.2; g.strokeRect(x - h / 2 - 1, y - h / 2 - 1, h + 2, h + 2); g.restore();
    g.lineWidth = 2.5; g.strokeStyle = '#fff'; g.beginPath(); g.arc(x, y, R, 0, 7); g.stroke(); g.beginPath(); g.arc(x, y, R - 11, 0, 7); g.stroke();
    g.font = '700 12px Manrope,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const m = g.measureText(q.c).width + 18; g.fillStyle = '#111827'; g.beginPath(); g.roundRect(x - m / 2, y + R - 12, m, 23, 11); g.fill(); g.fillStyle = '#fff'; g.fillText(q.c, x, y + R);
    g.restore();
  }

  /* damlalık bitince önceki kaleme — özel kalemse ona — dönülür */
  function onceKalem() { const p = oncekiCP, i = p ? CPENS.indexOf(p) : -1, c = penColor; setTool(onceki); if (i >= 0) { applyCPen(i); penColor = c; buildSwatches() } }

  /* ================================================= YASLANAN CETVEL
     Kâğıdın üstünde duran saydam cetvel. Ortasından taşınır, ucundan döner;
     kenarına yakın başlayan her kalem çizgisi kenarı izler. */
  let C = null;
  const CG = () => ({ L: C.L / 2, h: C.h / 2 });
  const ic = p => { const dx = p.x - C.x, dy = p.y - C.y, c = Math.cos(C.a), s = Math.sin(C.a); return { u: dx * c + dy * s, v: -dx * s + dy * c } };
  function cetvel(v) {
    if (C) tasinma(); if (v === false || (C && v !== true)) C = null;
    else { const m = toDocCenterLocal(), r = stage.getBoundingClientRect(); C = { x: m.x, y: m.y, a: 0, L: PX(Math.min(620, r.width * .6)), h: PX(74), pg: page().id } }
    isaretle(); drawOverlay();
  }
  function cetvelNerede(p) {
    if (!C || C.pg !== page().id) return null; const q = ic(p), g = CG(); if (Math.abs(q.u) > g.L + PX(4)) return null;
    const a = Math.abs(q.v); if (a > g.h - PX(9) && a < g.h + PX(24)) return 'kenar'; if (a >= g.h) return null;
    return Math.abs(q.u) > g.L - PX(44) ? 'don' : 'tasi';
  }
  function kenarla(o, p) { const q = ic(p), g = CG(), v = o._kn * (g.h + o.size * .62 + PX(1)), c = Math.cos(C.a), s = Math.sin(C.a); return { x: C.x + q.u * c - v * s, y: C.y + q.u * s + v * c } }
  function cetvelCiz(g) {
    if (!C || C.pg !== page().id) return; const { L, h } = CG(), p = PX(1), cm = pxPerCm();
    g.save(); g.translate(C.x, C.y); g.rotate(C.a);
    g.shadowColor = 'rgba(10,16,40,.28)'; g.shadowBlur = 16 * DPR; g.shadowOffsetY = 4 * DPR; g.fillStyle = 'rgba(236,241,250,.80)'; g.beginPath(); g.roundRect(-L, -h, 2 * L, 2 * h, 9 * p); g.fill(); g.shadowColor = 'transparent';
    g.save(); g.clip(); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(-L, -h, 2 * L, h * .34); g.restore();
    g.strokeStyle = 'rgba(30,41,82,.55)'; g.lineWidth = p; g.stroke();
    const ad = cm / 10 * view.s < 3.2 ? 5 : 1; g.beginPath(); g.fillStyle = '#1E2952'; g.font = '600 ' + 10.5 * p + 'px Manrope,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const s0 = -L + 16 * p, n = Math.floor((2 * L - 32 * p) / (cm / 10)), sk = cm * view.s < 26 ? 5 : 1;
    for (let i = 0; i <= n; i += ad) { const x = s0 + i * cm / 10, b = (i % 10 === 0 ? 13 : i % 5 === 0 ? 9 : 5.5) * p; g.moveTo(x, -h); g.lineTo(x, -h + b); g.moveTo(x, h); g.lineTo(x, h - b); if (i % (10 * sk) === 0) g.fillText(i / 10, x, -h + 20 * p) }
    g.stroke();
    for (const y of [-1, 1]) { g.save(); g.translate(y * (L - 24 * p), 6 * p); g.beginPath(); g.arc(0, 0, 11 * p, 0, 7); g.fillStyle = 'rgba(30,41,82,.12)'; g.fill(); g.beginPath(); g.lineWidth = 1.7 * p; g.arc(0, 0, 5.4 * p, .5, 5.2); g.stroke(); g.beginPath(); g.moveTo(5.8 * p, -5.6 * p); g.lineTo(3.2 * p, -4.5 * p); g.lineTo(5.6 * p, -1.6 * p); g.stroke(); g.restore() }
    let a = Math.round(-C.a * 1800 / Math.PI) / 10; a = ((a % 180) + 180) % 180; const y = a.toFixed(a % 1 ? 1 : 0) + '°'; g.font = '700 ' + 12.5 * p + 'px Manrope,sans-serif'; const w = g.measureText(y).width + 20 * p;
    g.fillStyle = '#1E2952'; g.beginPath(); g.roundRect(-w / 2, -4 * p, w, 22 * p, 11 * p); g.fill(); g.fillStyle = '#fff'; g.fillText(y, 0, 7.4 * p);
    g.restore();
  }
  const aciOtur = a => { const k = Math.PI / 12, y = Math.round(a / k) * k; return Math.abs(a - y) < .022 ? y : a };   // 15°'nin katına 1,3° kala oturur

  /* ================================================= SİMETRİ */
  const merkez = new Map();                                      // her sayfanın kendi simetri merkezi: başka sayfaya gidip dönünce yerinde bulunur
  let sim = null;                                                // {k:'dikey'|'dort'|sayı, x, y, pg, sec}
  const SIM = [['dikey', 'Ayna'], ['dort', 'Dörtlü'], ['6', '6 dilim'], ['8', '8 dilim'], ['12', '12 dilim']];
  function simetri(k) {
    if (k === false || (sim && k === undefined)) { if (sim) merkez.set(sim.pg, [sim.x, sim.y]); sim = null }
    else { const m = toDocCenterLocal(), e = merkez.get(page().id), r = stage.getBoundingClientRect(); if (e && Math.abs(e[0] - m.x) * view.s < r.width / 2 && Math.abs(e[1] - m.y) * view.s < r.height / 2) { m.x = e[0]; m.y = e[1] } if (!sim) sim = { k: S.simK || 'dikey', x: m.x, y: m.y, pg: page().id }; if (k) { sim.k = S.simK = k; saveOpts() } }
    isaretle(); cubuk(); drawOverlay();
  }
  const cev = (a, b, c, d) => [a, b, c, d, sim.x - a * sim.x - c * sim.y, sim.y - b * sim.x - d * sim.y];
  function eslesme() {
    if (!sim || sim.pg !== page().id) return [];
    if (sim.k === 'dikey') return [cev(-1, 0, 0, 1)]; if (sim.k === 'dort') return [cev(-1, 0, 0, 1), cev(1, 0, 0, -1), cev(-1, 0, 0, -1)];
    const n = +sim.k, R = []; for (let i = 0; i < n; i++) { const a = i * 2 * Math.PI / n, c = Math.cos(a), s = Math.sin(a); if (i) R.push(cev(c, s, -s, c)); R.push(cev(-c, -s, -s, c)) } return R;
  }
  function kopyala(o) {
    return eslesme().map(m => { const c = { ...o, points: o.points.map(p => ({ ...p, x: Math.round((m[0] * p.x + m[2] * p.y + m[4]) * 1e3) / 1e3, y: Math.round((m[1] * p.x + m[3] * p.y + m[5]) * 1e3) / 1e3 })) }; delete c._alt; delete c._bb; delete c.__iz; if (o.rgb === 'canli' || o.rgb === 'akis') c.sy = m.slice(0, 4).map(v => Math.round(v * 1e6) / 1e6); return c });
  }
  /* silgi de aynada çalışır: bir noktanın bütün eşleri */
  const esler = p => [p, ...eslesme().map(m => ({ x: m[0] * p.x + m[2] * p.y + m[4], y: m[1] * p.x + m[3] * p.y + m[5] }))];
  function eksenler(g) {
    if (!sim || sim.pg !== page().id) return; const p = PX(1), n = sim.k === 'dikey' ? 1 : sim.k === 'dort' ? 2 : +sim.k; g.save(); g.translate(sim.x, sim.y); g.strokeStyle = 'rgba(79,140,255,.55)'; g.lineWidth = 1.2 * p; g.setLineDash([7 * p, 6 * p]); g.beginPath();
    for (let i = 0; i < n; i++) { const a = Math.PI / 2 + i * Math.PI / n, c = Math.cos(a) * 5e3 * p, s = Math.sin(a) * 5e3 * p; g.moveTo(-c, -s); g.lineTo(c, s) } g.stroke(); g.setLineDash([]);
    g.fillStyle = '#4F8CFF'; g.strokeStyle = '#fff'; g.lineWidth = 2 * p; g.beginPath(); g.arc(0, 0, 5 * p, 0, 7); g.fill(); g.stroke(); g.restore();
  }

  /* Alet, ekranda durduğu yerde kalır: kaydırınca ve yakınlaştırınca yeniden
     çizilir, sayfa değişince o sayfaya geçer. Görünür alanın dışında kaldıysa ortaya gelir. */
  let gx = NaN, gy = 0, gs = 0, gc = -1;
  function tasinma() {
    const L = scratch ? [] : layout(), yer = o => { if (o.pg === page().id) return; const i = scratch ? -1 : doc.pages.findIndex(p => p.id === o.pg), m = toDocCenterLocal();
      if (i >= 0 && L[i]) { const dx = L[i].x - L[cur].x, dy = L[i].y - L[cur].y, x = o.x + dx, y = o.y + dy, r = stage.getBoundingClientRect(); if (Math.abs(x - m.x) < r.width / view.s / 2 && Math.abs(y - m.y) < r.height / view.s / 2) { o.x = x; o.y = y; o.pg = page().id; return } }
      o.x = m.x; o.y = m.y; o.pg = page().id };
    if (C) yer(C);
    if (sim && sim.pg !== page().id) { merkez.set(sim.pg, [sim.x, sim.y]); const k = merkez.get(page().id); if (k) { sim.x = k[0]; sim.y = k[1]; sim.pg = page().id } else yer(sim) }
  }
  (window.cizimSonu = window.cizimSonu || []).push(() => {
    if (view.x === gx && view.y === gy && view.s === gs && cur === gc) return; const sf = cur !== gc; gx = view.x; gy = view.y; gs = view.s; gc = cur;
    if (!C && !sim && !(typeof protractor !== 'undefined' && protractor)) return; if (sf || (C && C.pg !== page().id) || (sim && sim.pg !== page().id)) tasinma(); if (!live) drawOverlay();
  });

  /* Cetvel ve eksenler çizginin tuvalinde değil KENDİ tuvalinde durur: çizerken yeniden boyanmazlar,
     süren çizgi de onlar açıkken hızlı yoldan gider. Yalnız yeri ya da görünüm değişince çizilir. */
  let ak = null, akg = null, akS = '';
  function alet() {
    const v = !!((sim && sim.pg === page().id) || (C && C.pg === page().id)); if (!v) { if (akS) { akS = ''; ak.hidden = true } return }
    const off = curOff(), i = [ovl.width, ovl.height, DPR, view.x, view.y, view.s, off.x, off.y, page().id, sim && [sim.k, sim.x, sim.y, sim.pg], C && [C.x, C.y, C.a, C.L, C.h, C.pg]].join(); if (i === akS) return; akS = i;
    if (!ak) { ak = document.createElement('canvas'); ak.id = 'aletK'; akg = ak.getContext('2d') } if (!ak.isConnected) stage.insertBefore(ak, [...stage.children].filter(e => e === ovl || e.classList.contains('karo')).pop().nextSibling);
    ak.hidden = false; if (ak.width !== ovl.width || ak.height !== ovl.height) { ak.width = ovl.width; ak.height = ovl.height }
    akg.setTransform(1, 0, 0, 1, 0, 0); akg.clearRect(0, 0, ak.width, ak.height); akg.setTransform(DPR * view.s, 0, 0, DPR * view.s, Math.round(DPR * (view.x + off.x * view.s)), Math.round(DPR * (view.y + off.y * view.s)));
    eksenler(akg); cetvelCiz(akg);
  }

  /* ================================================= DURUM ÇUBUĞU (simetri) */
  let cub = null;
  function cubuk() {
    if (cub) { cub.remove(); cub = null } if (!sim) return;
    cub = E('<div class="oz-cubuk"><b>Simetri</b><div class="pk-seg secim"></div><button type="button" class="ghost" data-m>Merkezi seç</button><button type="button" class="kapat" title="Simetriyi kapat">✕</button></div>');
    const sg = cub.querySelector('.secim'); for (const [k, a] of SIM) { const b = E('<button type="button"' + (sim.k === k ? ' class="on"' : '') + '>' + a + '</button>'); b.onclick = () => simetri(k); sg.appendChild(b) }
    cub.querySelector('[data-m]').onclick = () => { sim.sec = 1; toast('Simetri merkezinin olacağı yere tıkla') }; cub.querySelector('.kapat').onclick = () => simetri(false);
    cub.addEventListener('pointerdown', e => e.stopPropagation()); stage.appendChild(cub);
  }

  /* ================================================= ÇALIŞMA BANDI */
  let bantT = null; const bantlar = () => page().layers.flatMap(l => l.visible && !l.locked ? l.objects.filter(o => o.bant) : []);
  const bantHedef = pt => { const a = bantT.a; let b = pt; const k = Math.atan2(pt.y - a.y, pt.x - a.x), y = Math.round(k / (Math.PI / 2)) * Math.PI / 2; if (Math.abs(k - y) < .13) { const L = dist(a, pt); b = { x: a.x + Math.cos(y) * L, y: a.y + Math.sin(y) * L } } return b };
  const bantNesne = b => ({ type: 'stroke', tool: 'smart', straight: true, bant: 1, acik: 0, color: S.bantR, size: S.bantW, opacity: 1, points: [{ ...bantT.a, p: .5 }, { x: b.x, y: b.y, p: .5 }] });
  function bantCevir(o) { snapshotDeep(); o.acik = o.acik ? 0 : 1; redraw() }

  /* ================================================= BASILI TUTUNCA ŞEKLE ÇEVİR */
  let son = null;
  setInterval(() => {
    if (!S.tutSekil || !live || live.type !== 'stroke' || live._tut || !son || live.tool === 'hl' || live.points.length < 8 || performance.now() - son.t < 520) return;
    const src = { ...live, points: livePts(live).map(q => ({ ...q })) }; for (const k of ['__iz', '_egri', '_kn', 'cp', 'yut']) delete src[k];
    const f = recognizeShape(src); if (f) { live._tut = f; requestLiveDraw(liveEv) } else son.t = performance.now() + 400;
  }, 90);

  /* ================================================= ÇİZİMİ OYNAT */
  function oynat() {
    const pg = page(), T0 = [], H = pg.layers.filter(l => l.visible).flatMap(l => l.objects.map(o => ({ o, a: l.opacity })));
    if (!H.length) return toast('Oynatılacak çizim yok. Önce bir şey çiz.');
    let x0 = 0, y0 = 0, x1 = pg.w, y1 = pg.h; const son = pg.infinite || boardMode();
    if (son) { x0 = y0 = 1e9; x1 = y1 = -1e9; for (const { o } of H) { const b = bboxOf(o); x0 = Math.min(x0, b.x0 - 50); y0 = Math.min(y0, b.y0 - 50); x1 = Math.max(x1, b.x1 + 50); y1 = Math.max(y1, b.y1 + 50) } }
    const k = Math.min(1920 / (x1 - x0), 1080 / (y1 - y0), 4), W = Math.round((x1 - x0) * k / 2) * 2, Hh = Math.round((y1 - y0) * k / 2) * 2;
    const zem = document.createElement('canvas'), kat = document.createElement('canvas'), d = E('<dialog class="pencere oz-oynat"><div class="dlg-head"><h3>Çizimi oynat</h3><span class="bosluk"></span><button type="button" class="kapat" title="Kapat">✕</button></div><div class="oz-sahne"><canvas></canvas></div><div class="oz-kum"><button type="button" class="cta" data-o></button><input type="range" min="0" max="1000" value="0"><div class="pk-seg secim" data-h></div><button type="button" class="ghost" data-v>Video olarak kaydet</button></div></dialog>');
    const c = d.querySelector('canvas'), g = c.getContext('2d'); c.width = zem.width = kat.width = W; c.height = zem.height = kat.height = Hh; document.body.appendChild(d);
    const kur = f => { const oz = INK.z, oq = INK.q; INK.z = 1; INK.q = k; try { f() } finally { INK.z = oz; INK.q = oq } }, don = x => x.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
    const zg = zem.getContext('2d'), kg = kat.getContext('2d'); don(zg); zg.fillStyle = son ? boardBg() : kagitRengi(); zg.fillRect(x0, y0, x1 - x0, y1 - y0); if (pg.bgImg && pg.bgImg.complete) drawPageBg(zg, pg, pg.w, pg.h);
    try { paperPattern(zg, pg.paper, x0, y0, x1, y1, pg); if (son) drawBoardStyle(zg, x0, y0, x1, y1) } catch (_) { }
    /* zaman çizelgesi: elin gerçek hızı, yalnız duraklamalar kısaltılır */
    let t = 250, son1 = null; const Z = H.map(({ o, a }) => { const P = o.points, n = P && P.length; let s = 160; if (o.type === 'stroke' && n > 1 && !o.dol) { const g = P[n - 1].t - P[0].t; s = g > 0 ? Math.min(2600, Math.max(90, g)) : Math.min(1200, n * 5) } const ayna = son1 && n > 1 && P[0].t && P[0].t === son1.o.points[0].t && son1.n === n; if (ayna) return { o, a, b: son1.b, s: son1.s, n }; const z = { o, a, b: t, s, n }; t += s + 130; son1 = n ? z : null; return z }), TOP = t + 900;
    let an = 0, bas = 0, hiz = TOP > 6e4 ? 4 : TOP > 2e4 ? 2 : 1, yur = false, raf = 0, kay = null; const du = d.querySelector('[data-o]'), ks = d.querySelector('input'), hz = d.querySelector('[data-h]'), vd = d.querySelector('[data-v]');
    const parca = (x, z, u) => { const o = z.o; x.save(); x.globalAlpha = z.a * (z.n > 1 && !o.dol ? 1 : u); if (z.n > 1 && !o.dol && !o.bant && u < 1) { const P = o.straight ? siklastir(o.points, 3) : o.points; drawObj(x, { ...o, points: P.slice(0, Math.max(2, Math.ceil(P.length * u))), __ready: 0 }) } else drawObj(x, o); x.restore() };
    const cizK = () => kur(() => {
      if (an < (bas ? Z[bas - 1].b : 0)) { bas = 0; kg.setTransform(1, 0, 0, 1, 0, 0); kg.clearRect(0, 0, W, Hh) } if (!bas) { kg.setTransform(1, 0, 0, 1, 0, 0); kg.drawImage(zem, 0, 0) } don(kg);
      while (bas < Z.length && Z[bas].b + Z[bas].s <= an) parca(kg, Z[bas++], 1); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(kat, 0, 0); don(g); for (let i = bas; i < Z.length && Z[i].b < an; i++) parca(g, Z[i], (an - Z[i].b) / Z[i].s);
      ks.value = an / TOP * 1000; ks.style.setProperty('--dolu', an / TOP * 100 + '%');
    });
    let sonT = 0; const kare = n => { if (!yur) return; an += Math.min(80, n - sonT) * hiz; sonT = n; if (an >= TOP) { an = TOP; cizK(); dur(); if (kay) kay.stop(); return } cizK(); raf = requestAnimationFrame(kare) };
    const yaz = () => { du.textContent = T0 && yur ? tr('Duraklat') : tr('Oynat') }, dur = () => { yur = false; cancelAnimationFrame(raf); yaz() }, git = () => { if (an >= TOP) an = 0; yur = true; sonT = performance.now(); yaz(); raf = requestAnimationFrame(kare) };
    du.onclick = () => yur ? dur() : git(); ks.oninput = () => { dur(); an = ks.value / 1000 * TOP; cizK() };
    for (const v of [1, 2, 4, 8]) { const b = E('<button type="button"' + (v === hiz ? ' class="on"' : '') + '>' + v + '×</button>'); b.onclick = () => { hiz = v; hz.querySelectorAll('button').forEach(q => q.classList.toggle('on', q === b)) }; hz.appendChild(b) }
    vd.onclick = async () => {
      if (kay) return; const tip = ['video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(q => window.MediaRecorder && MediaRecorder.isTypeSupported(q)); if (!tip) return toast.error('Bu bilgisayarda video kaydı desteklenmiyor');
      dur(); an = 0; cizK(); const pr = [], ak = c.captureStream(30); kay = new MediaRecorder(ak, { mimeType: tip, videoBitsPerSecond: 9e6 }); kay.ondataavailable = e => e.data.size && pr.push(e.data);
      const bitti = new Promise(r => { kay.onstop = r }); du.disabled = ks.disabled = vd.disabled = true; vd.textContent = tr('Kaydediliyor…'); kay.start(500); git(); await bitti; ak.getTracks().forEach(q => q.stop()); kay = null; du.disabled = ks.disabled = vd.disabled = false; vd.textContent = tr('Video olarak kaydet');
      if (d.open) await proArayuz.kaydet(new Blob(pr, { type: tip.split(';')[0] }), (doc.title || 'Notis').replace(/[\\/:*?"<>|]/g, ' ').trim() + (tip.includes('mp4') ? '.mp4' : '.webm')); OZEL._video = pr.reduce((a, b) => a + b.size, 0);
    };
    d.querySelector('.kapat').onclick = () => d.close(); d.addEventListener('close', () => { dur(); if (kay) try { kay.stop() } catch (_) { } d.remove() }); d.showModal(); du.focus(); cizK(); git(); OZEL._oyn = { git: v => { dur(); an = v * TOP; cizK() }, c, TOP };
  }

  /* ================================================= STÜDYO PANELİ */
  const KART = [
    ['kova', 'Boya Kovası', 'Kapalı alanı tek dokunuşla boyar, küçük boşlukları kendisi kapatır.', () => setTool('kova')],
    ['damla', 'Renk Damlalığı', 'Fotoğraftan veya çizimden renk alır.', () => setTool('damla')],
    ['kenar', 'Yaslanan Cetvel', 'Kenarına yaslanan her kalem dümdüz çizer.', () => cetvel()],
    ['simetri', 'Simetri', 'Bir çiz, aynada ya da 12 dilimde çoğalsın.', () => simetri()],
    ['bant', 'Çalışma Bandı', 'Cevabın üstünü ört, dokununca açılsın.', () => setTool('bant')],
    ['oynat', 'Çizimi Oynat', 'Çizimin baştan oynar, video olarak kaydedilir.', () => oynat()]];
  const KALEM = ['Keçeli', 'Teknik', 'Kaligrafi', 'Fırça', 'Air Brush'], KISA = { 'Keçeli': 'Dolgun ve eşit', 'Teknik': 'İnce, sabit çizgi', 'Kaligrafi': 'Keski uç', 'Fırça': 'Kıl dokusu', 'Air Brush': 'Yumuşak püskürtme' };
  let pan = null;
  addEventListener('notis:menukapat', () => panelKapat());
  function panelKapat() { if (pan) { pan.remove(); pan = null; const b = $i('studyoBtn'); if (b) b.classList.remove('on2') } }
  function galeri() {
    if (pan) return panelKapat(); if (window.proKapat) proKapat.transient(); dispatchEvent(new Event('notis:menukapat')); const btn = $i('studyoBtn');
    pan = E('<div class="pop on oz-pan" role="dialog" aria-label="Stüdyo"><h4>Stüdyo araçları</h4><div class="oz-kart"></div><h4>Özel kalemler</h4><div class="oz-kalem"></div><h4>Çizgi biçimi</h4><div class="pk-seg secim" data-b></div></div>');
    for (const [id, ad, ac, fn] of KART) { const b = E('<button type="button"><i>' + I[id] + '</i><span><b>' + ad + '</b><small>' + ac + '</small></span>' + (KEYMAP[id] ? '<kbd>' + KEYMAP[id].toUpperCase() + '</kbd>' : '') + '</button>'); if ((id === 'kenar' && C) || (id === 'simetri' && sim) || tool === id) b.classList.add('on'); b.onclick = () => { panelKapat(); fn() }; pan.querySelector('.oz-kart').appendChild(b) }
    for (const ad of KALEM) {
      const i = CPENS.findIndex(p => p.n === ad); if (i < 0) continue; const b = E('<button type="button"' + (curCP === CPENS[i] ? ' class="on"' : '') + '><canvas width="208" height="84"></canvas><b>' + (ad === 'Air Brush' ? 'Püskürtme' : ad) + '</b><small>' + KISA[ad] + '</small></button>'); b.onclick = () => { panelKapat(); applyCPen(i) }; pan.querySelector('.oz-kalem').appendChild(b);
      const g = b.querySelector('canvas').getContext('2d'), cp = CPENS[i], P = []; for (let j = 0; j <= 90; j++) { const u = j / 90; P.push({ x: 13 + u * 78, y: 21 - Math.sin(u * 6.4) * 10 * (1 - u * .25), p: .5, t: j * (4 + 3 * Math.sin(u * 7)) }) }
      const o = { type: 'stroke', tool: 'smart', color: getComputedStyle(document.body).getPropertyValue('--tx').trim() || '#eee', size: Math.min(cp.width, 7), opacity: Math.max(cp.op, .5), pk: .8, nib: 1, cp, points: P }; cpFx(o); if (o.fx && o.fx.s) { o.fx.s.r = 8; o.fx.sd = 7 } const oz = INK.z, oq = INK.q, vs = view.s; INK.z = 1; INK.q = 2;
      try { view.s = 1; g.scale(2, 2); o.points = proSilk.iz(o, true); o.points = izUcu(o, o.points); o._canli = 1; drawStroke(g, o) } catch (_) { } finally { INK.z = oz; INK.q = oq; view.s = vs }
    }
    bicimler(pan.querySelector('[data-b]'));
    document.body.appendChild(pan); const r = btn && btn.offsetParent ? btn.getBoundingClientRect() : { right: 60, left: 60, bottom: innerHeight - 20 }, w = pan.offsetWidth, h = pan.offsetHeight, sol = r.left > innerWidth / 2;
    pan.style.left = Math.max(10, sol ? r.left - w - 12 : r.right + 12) + 'px'; pan.style.top = Math.max(10, Math.min(innerHeight - h - 10, r.bottom - h)) + 'px'; if (btn) btn.classList.add('on2');
  }
  const BIC = ['<svg width="26" height="10"><path d="M2 5h22" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>', '<svg width="26" height="10"><path d="M2 5h22" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="4.500 4.500"/></svg>', '<svg width="26" height="10"><path d="M2 5h22" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-dasharray=".010 5.400"/></svg>'];
  function bicimler(sg) { ['Düz çizgi', 'Kesik çizgi', 'Noktalı çizgi'].forEach((a, i) => { const b = E('<button type="button" title="' + a + '" aria-label="' + a + '"' + ((S.cizgiB || 0) === i ? ' class="on"' : '') + '>' + BIC[i] + '</button>'); b.onclick = () => { S.cizgiB = i; saveOpts(); sg.querySelectorAll('button').forEach((q, j) => q.classList.toggle('on', j === i)); if (!sg.closest('#toolOpts')) renderOpts(); const L = selection.filter(o => o.type === 'stroke' && !o.dol && !o.bant && o.tool !== 'hl'); if (L.length) { stilAni('ds' + i); L.forEach(o => { o.ds = i || undefined }) } if (selection.length) redraw() }; sg.appendChild(b) }) }
  addEventListener('pointerdown', e => { if (pan && !pan.contains(e.target) && !(e.target.closest && e.target.closest('#studyoBtn'))) { panelKapat(); window._menuKapandi = performance.now() } }, true);
  addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (pan) { panelKapat(); e.stopPropagation(); return }
    /* Tek Esc tek iş yapar: yazı kutusundayken ya da çizerken alet kapanmaz, alet kapandıysa sunum ve çözüm modu sürer. */
    if (document.querySelector('dialog[open]') || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || yarimIs() || document.querySelector('.menu[role=menu],#palWrap.on')) return;
    if (tool === 'damla') onceKalem(); else if (C) cetvel(false); else if (sim && sim.sec) { delete sim.sec } else return; e.stopPropagation(); e.preventDefault() }, true);

  /* ================================================= RAY */
  function isaretle() { document.querySelectorAll('#rail .rtool').forEach(b => { if (b.dataset.t === 'kenar') b.classList.toggle('on2', !!C); if (b.dataset.t === 'simetri') b.classList.toggle('on2', !!sim) }) }
  function sigdir() {                                            // sığmayan yeni araçlar yalnız Stüdyo panelinde durur
    const r = $i('rail'); if (!r) return; const oz = [...r.querySelectorAll('.rtool.oz')], ay = oz.length && oz[oz.length - 1].nextElementSibling; r.classList.remove('sik'); oz.forEach(b => b.hidden = false); if (ay) ay.hidden = false;
    for (let i = oz.length - 1; i >= 0 && r.scrollHeight > r.clientHeight + 1; i--) { oz[i].hidden = true; if (!i && ay) ay.hidden = true }
    if (r.scrollHeight > r.clientHeight + 1) r.classList.add('sik');
  }
  function ray() {
    const r = $i('rail'), b = E('<button type="button" class="rtool" id="studyoBtn">' + I.studyo + '<span class="tip">Stüdyo araçları</span></button>'); b.addEventListener('click', galeri); r.appendChild(b); isaretle(); requestAnimationFrame(sigdir);
  }

  window.OZEL = {
    bas(e, pt) {
      if (sim && sim.sec) { sim.x = pt.x; sim.y = pt.y; sim.pg = page().id; merkez.set(sim.pg, [pt.x, pt.y]); delete sim.sec; drawOverlay(); tut = {}; return true }
      const y = e.button === 0 && !['eraser', 'laser', 'damla', 'pan'].includes(tool) && cetvelNerede(pt);
      if (y === 'tasi') { const dx = C.x - pt.x, dy = C.y - pt.y; tut = { bir: q => { C.x = q.x + dx; C.y = q.y + dy } }; return true }
      if (y === 'don') { const a = C.a - Math.atan2(pt.y - C.y, pt.x - C.x); tut = { bir: q => { C.a = aciOtur(a + Math.atan2(q.y - C.y, q.x - C.x)) } }; return true }
      if (tool === 'damla') { const r = pikselRengi(e); if (r) { renkVer(r.c); toast('Renk alındı: ' + r.c) } tut = {}; imlec = null; onceKalem(); return true }
      if (tool !== 'kova' && tool !== 'bant') return false;
      if (!yazilabilir()) return true;
      if (tool === 'kova') { doldur(pt); tut = {}; return true }
      const v = bantlar().filter(o => hitTest(o, pt, 0)).pop(); bantT = { a: { x: pt.x, y: pt.y }, v }; tut = { bir: q => { if (dist(q, bantT.a) > PX(7)) bantT.v = null; bantT.b = bantT.v ? null : bantHedef(q) }, son: () => { const q = bantT; if (q.v) bantCevir(q.v); else if (q.b && dist(q.a, q.b) > PX(10)) { snapshot(); layer().objects.push(bantNesne(q.b)); redraw() } bantT = null } };
      return true;
    },
    sur(e, pt) {
      if (tut) { if (tut.bir) { tut.bir(pt, e); drawOverlay() } return true }
      if (tool === 'damla') { imlec = { e, r: pikselRengi(e) }; drawOverlay(); return true }
      if (live && (!son || Math.hypot(e.clientX - son.x, e.clientY - son.y) > 3)) son = { x: e.clientX, y: e.clientY, t: performance.now() };
      if (!live && C) stage.style.cursor = { tasi: 'move', don: 'grab' }[cetvelNerede(pt)] || (tool === 'pan' ? 'grab' : tool === 'text' ? 'text' : 'default');
      return false;
    },
    kalk() { if (!tut) return false; const t = tut; tut = null; if (t.son) t.son(); drawOverlay(); return true },
    basla(o, e) { son = { x: e.clientX, y: e.clientY, t: performance.now() }; const p = o.points[0]; if (cetvelNerede(p) === 'kenar') { o._kn = Math.sign(ic(p).v) || 1; Object.assign(p, kenarla(o, p)) } },
    iptal() { tut = null; if (bantT) { bantT = null; drawOverlay() } }, mesgul: () => !!(tut && (tut.bir || tut.son)),
    kenarla, eslesme, kopyala, cetvel, simetri, oynat, galeri, ray, sigdir, doldur,
    /* Kaplamaya çizecek bir şey var mı? (notis.js · drawOverlay) */
    bos: () => !((bantT && bantT.b) || tool === 'damla'), alet, esler,
    ciz(g) { if (bantT && bantT.b) bantCiz(g, bantNesne(bantT.b)); if (tool === 'damla') buyutec(g) },
    secenek(box, A) {
      const sg = (l, d, f) => { const w = E('<div class="pk-seg secim"></div>'); for (const [k, a] of l) { const b = E('<button type="button"' + (k === d ? ' class="on"' : '') + '>' + a + '</button>'); b.onclick = () => { f(k); saveOpts(); renderOpts() }; w.appendChild(b) } box.appendChild(w); return w };
      if (tool === 'kova') sg([['duz', 'Düz'], ['cizgi', 'Taralı'], ['capraz', 'Çapraz'], ['nokta', 'Noktalı']], S.kovaD, k => { S.kovaD = k });
      if (tool === 'bant') {
        const d = E('<div class="ctrl"></div>'); for (const c of ['#FFC94D', '#FF9EB5', '#8FD6B5', '#8DBBFF', '#C9B3FF', '#D8DCE6']) { const b = E('<button type="button" class="sw' + (c === S.bantR ? ' on' : '') + '" style="background:' + c + ';width:16px;height:16px"></button>'); b.onclick = () => { S.bantR = c; saveOpts(); renderOpts() }; d.appendChild(b) } box.appendChild(d);
        A.kay('Bant genişliği', '↕', 14, 90, 2, S.bantW, '', v => { S.bantW = v });
        for (const [a, v] of [['Hepsini aç', 1], ['Hepsini kapat', 0]]) { const b = E('<button type="button" class="ghost oz-kucuk">' + a + '</button>'); b.onclick = () => { const L = bantlar().filter(o => !!o.acik !== !!v); if (!L.length) return; snapshotDeep(); L.forEach(o => o.acik = v); redraw() }; box.appendChild(b) }
      }
      if (['smart', 'ball', 'fountain', 'pencil'].includes(tool) && !(curCP && curCP.spray)) { const w = E('<div class="pk-seg secim oz-bic"></div>'); bicimler(w); box.appendChild(w) }
    }
  };
  /* damlalık bitince önceki kaleme dönülür */
  const st = window.setTool; window.setTool = function (t) { if (t === 'damla' && tool !== 'damla') { onceki = tool; oncekiCP = curCP } if (sim) delete sim.sec; const r = st.apply(this, arguments); if (t !== 'damla') imlec = null; if (tool === 'damla' || tool === 'kova' || tool === 'bant') stage.style.cursor = 'crosshair'; drawOverlay(); return r };
  /* cetvelin üstünde tekerlek: 1° (Shift ile 15°) döndürür */
  stage.addEventListener('wheel', e => { if (!C || e.ctrlKey) return; const y = cetvelNerede(localPt(e)); if (y !== 'tasi' && y !== 'don') return; e.preventDefault(); e.stopImmediatePropagation(); C.a += Math.sign(e.deltaY || e.deltaX) * (e.shiftKey ? 15 : 1) * Math.PI / 180; drawOverlay() }, { capture: true, passive: false });
  const rr = $i('rail'); if (rr) new ResizeObserver(() => sigdir()).observe(rr);
  buildRail(); renderOpts();
})();
