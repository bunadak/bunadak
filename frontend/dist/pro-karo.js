/* =============================================================================
 * Notis PRO — KAROLU CANLI MÜREKKEP
 *
 * Ölçüm: süren çizginin kare süresini mürekkep değil, KAPLAMA TUVALİNİN BOYU
 * belirliyordu. 3840×2000'lik tuvalde tek piksel değişse bile tarayıcı bütün
 * tuvali (30 MB) yeniden sunuyor; kare 16,7 ms yerine 33 ms sürüyordu.
 *
 * Burada süren çizgi, aynı çözünürlükte ve aynı piksel ızgarasında duran 256×256
 * (CSS) karolara basılır. Her karede yalnız GÖRÜNTÜSÜ DEĞİŞEN karo yenilenir.
 *
 * Neden aynı görüntü çıkar:
 *   · drawStroke'a dokunulmaz. Çizim komutları önce bir kayıt bağlamına yazılır,
 *     sonra karoya aynı sırayla, aynı ölçülerle geçirilir.
 *   · Her ekran pikseli tek bir karoya aittir; çizgi parçalara bölünmez, karo
 *     kendi alanına düşen mürekkebin TAMAMINI yeniden basar. Saydam mürekkepte
 *     üst üste binme, eklemde dikiş olamaz.
 *   · Neyin değiştiği tahmin edilmez: bu karenin yolu bir öncekiyle sayı sayı
 *     karşılaştırılır. Bir yolun iki ortak noktası arasındaki parça değişince
 *     dolgu, o parçaların kutusu dışında değişemez.
 * Desteklenmeyen her durumda cizdir() false döner ve eski yol çalışır.
 * ========================================================================== */
(function () {
  'use strict';
  const KB = 256;                                       // karo kenarı (CSS px): her ekran ölçeğinde tam piksele oturur
  const KE = 4;                                         // görünmeyen kenar payı: tarayıcı eğriyi tuval kenarında bölünce oluşan yuvarlama farkı burada kalır
  let karolar = [], sut = 0, sat = 0, S = 0, E = 0, imza = '', kip = '', acik = false, W = 0, H = 0;
  let once = [], simdi = [], havuz = [];                // önceki ve bu karenin işlemleri

  /* ------------------------------------------------------------ YOL: [tür, 6 sayı] */
  const AD = 7;
  function Yol() { this.b = new Float64Array(AD * 32); this.n = 0; this.kul = 0 }
  Yol.prototype.ek = function (t, a, b, c, d, e, f) {
    if (this.kul) throw new Error('yol kullanıldı');
    let i = this.n * AD;
    if (i + AD > this.b.length) { const y = new Float64Array(this.b.length * 2); y.set(this.b); this.b = y }
    const B = this.b; B[i] = t; B[i + 1] = a; B[i + 2] = b; B[i + 3] = c; B[i + 4] = d; B[i + 5] = e; B[i + 6] = f; this.n++;
  };
  const yolAl = () => { const y = havuz.pop() || new Yol(); y.n = 0; y.kul = 0; return y };
  const birak = L => { for (const o of L) if (o.yol.kul) { o.yol.kul = 0; if (havuz.length < 256) havuz.push(o.yol) } L.length = 0 };

  /* ------------------------------------------------------------ KAYIT BAĞLAMI */
  const DUR = ['a', 'b', 'c', 'd', 'e', 'f', 'fillStyle', 'strokeStyle', 'globalAlpha', 'globalCompositeOperation', 'lineWidth', 'lineCap', 'lineJoin', 'shadowColor', 'shadowBlur'];
  const kayit = {
    yigin: [], yol: null, m0: null,
    sifirla(m) {
      this.yigin.length = 0; this.yol = null;
      this.a = m.a; this.b = m.b; this.c = m.c; this.d = m.d; this.e = m.e; this.f = m.f;
      this.fillStyle = this.strokeStyle = '#000000'; this._ga = 1; this.globalCompositeOperation = 'source-over';
      this._lw = 1; this.lineCap = 'butt'; this.lineJoin = 'miter'; this.shadowColor = 'rgba(0,0,0,0)'; this.shadowBlur = 0;
    },
    get globalAlpha() { return this._ga }, set globalAlpha(v) { if (v >= 0 && v <= 1) this._ga = v },
    get lineWidth() { return this._lw }, set lineWidth(v) { if (v > 0 && v < Infinity) this._lw = v },
    save() { const s = {}; for (const k of DUR) s[k] = this[k]; this.yigin.push(s) },
    restore() { const s = this.yigin.pop(); if (s) for (const k of DUR) this[k] = s[k] },
    transform(a, b, c, d, e, f) {
      const A = this.a, B = this.b, C = this.c, D = this.d;
      this.e += A * e + C * f; this.f += B * e + D * f;
      this.a = A * a + C * b; this.b = B * a + D * b; this.c = A * c + C * d; this.d = B * c + D * d;
    },
    translate(x, y) { this.e += this.a * x + this.c * y; this.f += this.b * x + this.d * y },
    beginPath() { if (this.yol && !this.yol.kul) havuz.push(this.yol); this.yol = yolAl(); this.m0 = [this.a, this.b, this.c, this.d, this.e, this.f] },
    moveTo(x, y) { this.yol.ek(0, x, y, 0, 0, 0, 0) },
    lineTo(x, y) { this.yol.ek(this.yol.n ? 1 : 0, x, y, 0, 0, 0, 0) },
    quadraticCurveTo(a, b, x, y) { if (!this.yol.n) this.yol.ek(0, a, b, 0, 0, 0, 0); this.yol.ek(2, a, b, x, y, 0, 0) },
    arc(x, y, r, a0, a1, ccw) { this.yol.ek(3, x, y, r, a0, a1, ccw ? 1 : 0) },
    closePath() { this.yol.ek(4, 0, 0, 0, 0, 0, 0) },
    createLinearGradient(x0, y0, x1, y1) { return new Gecis(x0, y0, x1, y1) },
    fill(k) { if (k !== undefined) throw new Error('kural'); is(0) },
    stroke() { is(1) },
  };
  for (const k of ['clip', 'rect', 'ellipse', 'arcTo', 'bezierCurveTo', 'fillRect', 'strokeRect', 'clearRect', 'drawImage', 'fillText', 'strokeText', 'setLineDash', 'setTransform', 'resetTransform', 'scale', 'rotate', 'createRadialGradient', 'createPattern', 'roundRect'])
    kayit[k] = () => { throw new Error('desteklenmiyor: ' + k) };
  function Gecis(x0, y0, x1, y1) { this.p = [x0, y0, x1, y1]; this.d = []; this.k = this.p.join(); this.g = null }
  Gecis.prototype.addColorStop = function (o, r) { this.d.push([o, r]); this.k += '|' + o + r };
  Gecis.prototype.ver = function (g) { if (!this.g) { this.g = g.createLinearGradient(...this.p); for (const q of this.d) this.g.addColorStop(q[0], q[1]) } return this.g };

  function is(cz) {
    const K = kayit, y = K.yol, m = K.m0; if (!y || !y.n) return;
    if (y.kul || m[0] !== K.a || m[1] !== K.b || m[2] !== K.c || m[3] !== K.d || m[4] !== K.e || m[5] !== K.f) throw new Error('yol/dönüşüm');
    y.kul = 1; const ol = Math.sqrt(Math.abs(K.a * K.d - K.b * K.c)), gl = K.shadowBlur > 0;
    simdi.push({ yol: y, cz, a: K.a, b: K.b, c: K.c, d: K.d, e: K.e, f: K.f, st: cz ? K.strokeStyle : K.fillStyle, ga: K._ga, gco: K.globalCompositeOperation,
      lw: cz ? K._lw : 0, cap: cz ? K.lineCap : '', join: cz ? K.lineJoin : '', sc: gl ? K.shadowColor : '', sb: gl ? K.shadowBlur : 0,
      /* boyanın yolun dışına taşabileceği en uzak yer, aygıt pikseli */
      pay: (cz ? K._lw * ol * .75 : 0) + (gl ? K.shadowBlur * 2 + 4 : 0) + 3 });
  }
  const renk = v => v instanceof Gecis ? v.k : v;
  const ayniHal = (p, q) => p.cz === q.cz && p.a === q.a && p.b === q.b && p.c === q.c && p.d === q.d && p.e === q.e && p.f === q.f && p.ga === q.ga && p.gco === q.gco &&
    p.lw === q.lw && p.cap === q.cap && p.join === q.join && p.sc === q.sc && p.sb === q.sb;
  /* RGB kalemin geçişi çizginin kutusuna bağlıdır: kutu büyüdükçe BÜTÜN çizginin rengi
     değişir, ama ışığı (gölgesi) tek renktir ve değişmez. Bulanıklık karenin en pahalı
     işi olduğundan ışık karo başına ayrı tutulur; renk değişince yalnız mürekkep basılır. */
  const isikli = L => { if (!L.length || !L[0].sb || L[0].gco !== 'source-over' || !(L[0].st instanceof Gecis)) return false; for (let i = 1; i < L.length; i++) if (L[i].sb) return false; return true };

  /* ------------------------------------------------------------ DEĞİŞEN YER */
  let x0 = 0, y0 = 0, x1 = 0, y1 = 0;
  const nk = (x, y) => { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y };
  /* i..j (j dahil) komutlarının kutusu; başladıkları nokta da içindedir */
  function kutu(Y, i, j) {
    const B = Y.b; let k = i;
    if (k > 0) { let q = (k - 1) * AD; if (B[q] === 4) { while (q > 0 && B[q] !== 0) q -= AD } if (B[q] === 3) { nk(B[q + 1] - B[q + 3], B[q + 2] - B[q + 3]); nk(B[q + 1] + B[q + 3], B[q + 2] + B[q + 3]) } else if (B[q] === 2) nk(B[q + 3], B[q + 4]); else nk(B[q + 1], B[q + 2]) }
    for (; k <= j && k < Y.n; k++) {
      const q = k * AD, t = B[q];
      if (t === 2) { nk(B[q + 1], B[q + 2]); nk(B[q + 3], B[q + 4]) }
      else if (t === 3) { nk(B[q + 1] - B[q + 3], B[q + 2] - B[q + 3]); nk(B[q + 1] + B[q + 3], B[q + 2] + B[q + 3]) }
      else if (t === 4) { let s = q; while (s > 0 && B[s] !== 0) s -= AD; if (B[s] === 0) nk(B[s + 1], B[s + 2]) }
      else nk(B[q + 1], B[q + 2]);
    }
  }
  const altSon = Y => { const B = Y.b; for (let i = 1; i < Y.n; i++) if (B[i * AD] === 0) return i; return Y.n };
  function esitK(A, i, B, j) { i *= AD; j *= AD; for (let k = 0; k < AD; k++) if (A[i + k] !== B[j + k]) return false; return true }
  /* İki yolun ayrıldığı yerin kutusu (yolun kendi biriminde). false: aynı */
  function fark(P, Q, dolgu) {
    const A = P.b, B = Q.b, a = altSon(P), b = altSon(Q), m = Math.min(a, b); let p = 0, s = 0, var_ = false;
    x0 = y0 = 1e9; x1 = y1 = -1e9;
    while (p < m && esitK(A, p, B, p)) p++;
    if (p < a || p < b) {
      var_ = true; if (!p) { kutu(P, 0, a - 1); kutu(Q, 0, b - 1) }
      else {
        while (s < m - p && esitK(A, a - 1 - s, B, b - 1 - s)) s++;
        kutu(P, p, Math.min(a - 1, a - s)); kutu(Q, p, Math.min(b - 1, b - s));
        if (dolgu && !(s && A[(a - 1) * AD] === 4)) nk(A[1], A[2]);       // kapanmamış yolu dolgu kendisi kapatır
      }
    }
    let i = a, j = b; while (i < P.n && j < Q.n && esitK(A, i, B, j)) { i++; j++ }
    if (i < P.n || j < Q.n) { var_ = true; if (i < P.n) kutu(P, i, P.n - 1); if (j < Q.n) kutu(Q, j, Q.n - 1) }
    return var_;
  }
  const kirli = new Set(), isikKirli = new Set(); let isik = false, nesil = 1;
  function isaretle(o, K) {                                // x0..y1 kutusunun değdiği karolar
    let X0 = 1e9, Y0 = 1e9, X1 = -1e9, Y1 = -1e9;
    for (const [x, y] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) { const u = o.a * x + o.c * y + o.e, v = o.b * x + o.d * y + o.f; if (u < X0) X0 = u; if (u > X1) X1 = u; if (v < Y0) Y0 = v; if (v > Y1) Y1 = v }
    const p = o.pay, i0 = Math.max(0, Math.floor((X0 - p) / S)), i1 = Math.min(sut - 1, Math.floor((X1 + p) / S)), j0 = Math.max(0, Math.floor((Y0 - p) / S)), j1 = Math.min(sat - 1, Math.floor((Y1 + p) / S));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { kirli.add(j * sut + i); if (K) isikKirli.add(j * sut + i) }
  }
  const tumu = (o, K) => { x0 = y0 = 1e9; x1 = y1 = -1e9; kutu(o.yol, 0, o.yol.n - 1); isaretle(o, K) };

  /* ------------------------------------------------------------ KAROYA BASMA
     Karonun bir yanında kalan art arda komutlar tek düz çizgiye iner: karonun
     içindeki görüntü değişmez, 10 bin komutluk uzun çizgi karoda birkaç yüze düşer. */
  let g = null, ux = 0, uy = 0, L = 0, T = 0, R = 0, B_ = 0;
  const kose = [];                                       // karoya hiç girmeyen yolun köşeleri
  function gecir(Y, cz) {
    const B = Y.b, n = Y.n; let i = 0, var_ = false, icte = false; kose.length = 0;
    g.beginPath();
    while (i < n) {
      let sx = 0, sy = 0, cx = 0, cy = 0, kod = 15, bas = i, ilk = true, bek = false;   // bir alt yol
      do {
        const q = i * AD, t = B[q]; let a, b, c, d, nx, ny;
        if (t === 0) { sx = cx = B[q + 1]; sy = cy = B[q + 2]; i++; continue }
        if (t === 1) { nx = B[q + 1]; ny = B[q + 2]; a = Math.min(cx, nx); c = Math.max(cx, nx); b = Math.min(cy, ny); d = Math.max(cy, ny) }
        else if (t === 2) { const mx = B[q + 1], my = B[q + 2]; nx = B[q + 3]; ny = B[q + 4]; a = Math.min(cx, mx, nx); c = Math.max(cx, mx, nx); b = Math.min(cy, my, ny); d = Math.max(cy, my, ny) }
        else if (t === 3) { const x = B[q + 1], y = B[q + 2], r = B[q + 3]; nx = x + r * Math.cos(B[q + 5]); ny = y + r * Math.sin(B[q + 5]); a = x - r; c = x + r; b = y - r; d = y + r; if (i > bas) { a = Math.min(a, cx); c = Math.max(c, cx); b = Math.min(b, cy); d = Math.max(d, cy) } else { sx = x + r * Math.cos(B[q + 4]); sy = y + r * Math.sin(B[q + 4]); cx = sx; cy = sy } }
        else { nx = sx; ny = sy; a = Math.min(cx, nx); c = Math.max(cx, nx); b = Math.min(cy, ny); d = Math.max(cy, ny) }
        const k = (c < L ? 1 : 0) | (a > R ? 2 : 0) | (d < T ? 4 : 0) | (b > B_ ? 8 : 0);
        if (kod & k) { kod &= k; bek = true }           // hâlâ aynı yanda
        else {
          if (ilk) { g.moveTo(sx, sy); ilk = false; if (!icte) kose.push(1, sx, sy) }
          if (bek) { g.lineTo(cx, cy); if (!icte) kose.push(0, cx, cy) }
          if (k) { kod = k; bek = true }                // başka bir yana geçti
          else {
            icte = true; bek = false; kod = 15;
            if (t === 1) g.lineTo(nx, ny); else if (t === 2) g.quadraticCurveTo(B[q + 1], B[q + 2], nx, ny);
            else if (t === 3) g.arc(B[q + 1], B[q + 2], B[q + 3], B[q + 4], B[q + 5], !!B[q + 6]); else g.closePath();
          }
        }
        cx = nx; cy = ny; i++;
      } while (i < n && B[i * AD] !== 0);
      if (ilk) continue;                                // alt yolun tamamı karonun bir yanında
      if (bek) { g.lineTo(cx, cy); if (!icte) kose.push(0, cx, cy) }
      var_ = true;
    }
    if (!var_ || icte) return var_;
    return !cz && icinde();                             // karo yolun dışındaysa boyanacak bir şey yoktur
  }
  /* Karoya hiçbir kenarı girmeyen dolgu karoyu ya tümden kaplar ya hiç: ortasının sarımına bakılır */
  function icinde() {
    const x = (L + R) / 2, y = (T + B_) / 2; let s = 0;
    for (let a = 0; a < kose.length;) {
      let b = a + 3; while (b < kose.length && !kose[b]) b += 3;
      for (let i = a, j = b - 3; i < b; j = i, i += 3) { const px = kose[j + 1], py = kose[j + 2], qx = kose[i + 1], qy = kose[i + 2]; if (py <= y !== qy <= y && x < px + (y - py) * (qx - px) / (qy - py)) s += qy > py ? 1 : -1 }
      a = b;
    }
    return s !== 0;
  }
  function boya(no, ust, alt) {
    const i = no % sut, j = no / sut | 0, N = S + 2 * E; let k = karolar[no];
    ux = i * S - E; uy = j * S - E;
    if (!k) {
      const c = document.createElement('canvas'); c.className = 'karo'; c.width = c.height = N;
      c.style.cssText = 'left:' + (i * KB - KE) + 'px;top:' + (j * KB - KE) + 'px;width:' + (KB + 2 * KE) + 'px;height:' + (KB + 2 * KE) + 'px;visibility:hidden';
      k = karolar[no] = { c, g: c.getContext('2d'), acik: false, kip: '' }; ovl.parentNode.insertBefore(c, ovl.nextSibling);
    }
    g = k.g; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, N, N);
    if (alt) g.drawImage(cv, ux, uy, N, N, 0, 0, N, N);
    let dolu = false;
    for (let io = 0; io < simdi.length; io++) {
      const o = simdi[io];
      /* karonun yolun kendi birimindeki kutusu */
      const det = o.a * o.d - o.b * o.c; if (!det) continue; L = T = 1e9; R = B_ = -1e9;
      for (const [x, y] of [[ux - o.pay, uy - o.pay], [ux + N + o.pay, uy - o.pay], [ux + N + o.pay, uy + N + o.pay], [ux - o.pay, uy + N + o.pay]]) {
        const u = x - o.e, v = y - o.f, X = (o.d * u - o.c * v) / det, Y = (o.a * v - o.b * u) / det; if (X < L) L = X; if (X > R) R = X; if (Y < T) T = Y; if (Y > B_) B_ = Y }
      const ayri = isik && !io;
      if (ayri) {
        if (k.nesil !== nesil || isikKirli.has(no)) {
          if (!k.ig) { const c = document.createElement('canvas'); c.width = c.height = N; k.ig = c.getContext('2d') }
          k.nesil = nesil; g = k.ig; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, N, N);
          const UZ = 4 * N;                             // çizginin kendisi tuvalin dışına basılır, içeri yalnız ışığı düşer
          g.setTransform(o.a, o.b, o.c, o.d, o.e - ux - UZ, o.f - uy);
          if (k.isikVar = gecir(o.yol, o.cz)) {
            g.save(); g.globalAlpha = o.ga; g.shadowColor = o.sc; g.shadowBlur = o.sb; g.shadowOffsetX = UZ; g.fillStyle = g.strokeStyle = '#000';
            if (o.cz) { g.lineWidth = o.lw; g.lineCap = o.cap; g.lineJoin = o.join; g.stroke() } else g.fill();
            g.restore();
          }
          g = k.g;
        }
        if (k.isikVar) { g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(k.ig.canvas, 0, 0); dolu = true }
      }
      g.setTransform(o.a, o.b, o.c, o.d, o.e - ux, o.f - uy);
      if (!gecir(o.yol, o.cz)) continue; dolu = true;
      const st = o.st instanceof Gecis ? o.st.ver(g) : o.st; g.save();      // geçişli boya bağlamda iz bırakır: her işlem temiz durumda
      g.globalAlpha = o.ga; g.globalCompositeOperation = o.gco; if (o.sb && !ayri) { g.shadowColor = o.sc; g.shadowBlur = o.sb }
      if (o.cz) { g.strokeStyle = st; g.lineWidth = o.lw; g.lineCap = o.cap; g.lineJoin = o.join; g.stroke() }
      else { g.fillStyle = st; g.fill() }
      g.restore();
    }
    if (!dolu) { if (k.acik) { k.acik = false; k.c.style.visibility = 'hidden' } return }
    if (ust) { g.save(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; ust(g, ux, uy, N); g.restore() }
    if (k.kip !== kip) { k.kip = kip; k.c.style.mixBlendMode = kip }
    if (!k.acik) { k.acik = true; k.c.style.visibility = 'visible' }
  }

  /* ------------------------------------------------------------ DIŞA AÇIK */
  function hazirla() {
    const im = ovl.width + 'x' + ovl.height + '@' + DPR; if (im === imza) return S > 0;
    kapat(); for (const k of karolar) if (k) k.c.remove(); karolar = []; imza = im;
    const fz = window.devicePixelRatio || 1, tam = v => Math.abs(v - Math.round(v)) < 1e-6;
    S = tam(KE * fz) && tam(KE * DPR) ? Math.round(KB * DPR) : 0; E = Math.round(KE * DPR);
    if (!S) return false;                               // karo tam piksele oturmuyor (ör. %110): eski yol
    W = ovl.width; H = ovl.height; sut = Math.ceil(W / S); sat = Math.ceil(H / S); return true;
  }
  /* m: tuval dönüşümü · ciz(c): çizgiyi verilen bağlama basar · k: karışım kipi
     ust(g,x,y,S): karoya sonradan uygulanacak iş (yazının altında kalan vurgu)
     alt: karoya önce sayfanın o parçası kopyalanır (sayfayla ışık toplayan kipler)
     api.agir: bu çizgide karo yolu eskisinden pahalı. Yüzlerce ayrı damla (püskürtme)
     ya da her parçası ayrı parlayan kesikli RGB: çizgi sonuna kadar eski yoldan gider. */
  function cizdir(m, ciz, k, ust, alt) {
    api.agir = false;
    if (!hazirla()) return false;
    kayit.sifirla(m); birak(simdi);
    try { ciz(kayit) } catch (e) { birak(simdi); kapat(); api.hata = e; return false }
    if (simdi.length > 40 && (simdi.length > 1200 || simdi.some(q => q.sb > 0))) { birak(simdi); kapat(); api.agir = true; return false }
    kirli.clear(); isikKirli.clear();
    const is1 = isikli(simdi); if (is1 !== isik) { isik = is1; nesil++ }
    if (k !== kip) { kip = k; for (const q of karolar) if (q && q.acik && q.kip !== k) { q.kip = k; q.c.style.mixBlendMode = k } }
    const n = Math.max(once.length, simdi.length);
    for (let i = 0; i < n; i++) {
      const p = once[i], q = simdi[i];
      if (p && q && ayniHal(p, q)) {
        if (fark(p.yol, q.yol, !q.cz)) isaretle(q, !i);
        if (renk(p.st) !== renk(q.st)) { tumu(p); tumu(q) }
      } else { if (p) tumu(p, !i); if (q) tumu(q, !i) }
    }
    for (const no of kirli) boya(no, ust, alt);
    birak(once); const t = once; once = simdi; simdi = t; acik = true; api.son = kirli.size;
    return true;
  }
  /* Çizgi bitti: karolar gizlenir (içleri bir sonraki kullanımda silinir) */
  function kapat() {
    if (!acik) return; acik = false; nesil++; birak(once);
    for (const k of karolar) if (k && k.acik) { k.acik = false; k.c.style.visibility = 'hidden' }
  }
  const api = window.proKaro = { PAY: KE, cizdir, kapat, yenile() { kapat(); imza = '' }, acik: () => acik, son: 0, hata: null, agir: false, karolar: () => karolar.filter(k => k && k.acik).map(k => k.c) };
})();
