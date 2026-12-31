/* GİZLİ KISAYOLLAR — Alt + harf. Hepsi tek Ctrl+Z ile geri alınır; ağır sayfada da anında çalışır:
   değişen nesnenin kopyası yerine konur, eskisi geri alma adımında olduğu gibi durur. */
(function () {
  'use strict';
  const ESK = new WeakMap(), SIL = [], ALT = {};            // kopya → simetrideki asıl çizgi · silinenler · tuş → iş
  let yazN = 0, sonYer = null, geriYer = null, boya = null, dam = null, gizli = false, sec = null;
  const say = (a, n) => toast(a.replace('#', n)), yok = a => toast.uyar(a);
  const acikK = () => page().layers.filter(l => l.visible && !l.locked);
  const kutu = L => { const b = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }; for (const o of L) { const k = bboxOf(o); if (!k) continue; b.x0 = Math.min(b.x0, k.x0); b.y0 = Math.min(b.y0, k.y0); b.x1 = Math.max(b.x1, k.x1); b.y1 = Math.max(b.y1, k.y1) } return b };
  const klon = o => { const c = {}; for (const a in o) if (a.charAt(0) !== '_') c[a] = o[a]; if (o.points) c.points = o.points.map(q => ({ ...q })); if (o.sil) c.sil = o.sil.map(q => ({ ...q })); if (o.children) c.children = o.children.map(klon); if (o._img) c._img = o._img; if (ESK.has(o)) ESK.set(c, ESK.get(o)); return c };
  /* nesneleri kopyalarıyla değiştirir: fn(kopya) içeriği düzenler */
  const degis = (L, fn) => {
    snapshot(); const M = new Map(); for (const o of L) { const c = klon(o); M.set(o, fn(c) || c) }
    for (const [o, c] of M) if (ESK.has(o)) ESK.set(c, M.get(ESK.get(o)) || ESK.get(o));
    for (const l of page().layers) if (l.objects.some(o => M.has(o))) l.objects = l.objects.map(o => M.get(o) || o);
    selection = selection.map(o => M.get(o) || o); redraw(); drawOverlay(); renderSelInfo(); return [...M.values()];
  };
  /* son çizgiler: simetride asıl çizgi ve bütün eşleri tek çizgi sayılır */
  const cizgiler = n => { const O = layer().objects, C = []; let k = null; for (let i = O.length - 1; i >= 0; i--) { const o = O[i]; if (o.type !== 'stroke') continue; const a = ESK.get(o) || o; if (a !== k) { if (C.length === n) break; C.push([]); k = a } C.at(-1).push(o) } return C };
  /* son sözcük: kalemi kaldırıp yazmayı sürdürdüğün, birbirine yakın çizgiler */
  const sozcuk = (atla, ara) => {
    const C = cizgiler(atla + 160).slice(atla); if (!C.length) return []; const L = [...C[0]]; let b = kutu(L), h = 14 / view.s;
    for (let i = 1; i < C.length; i++) { const k = kutu(C[i]); h = Math.max(h, b.y1 - b.y0); const u = Math.min(h, 90 / view.s) * ara; if (k.x0 > b.x1 + u || k.x1 < b.x0 - u || k.y0 > b.y1 + h * .35 || k.y1 < b.y0 - h * .35) break; L.push(...C[i]); b = kutu([...L]) }
    L.n = 0; const S = new Set(L); for (const c of C) { if (!S.has(c[0])) break; L.n++ } return L;
  };
  const sececek = L => { if (tool !== 'select') setTool('select'); selection = L; redraw(); drawOverlay(); renderSelInfo() };
  const imlec = () => hoverPt || toDocCenterLocal();

  /* S — silineni geri getir: arada yazdıkların silinmez, yalnız son sildiğin döner */
  ALT.s = () => {
    const p = page(), V = new Set(p.layers.flatMap(l => l.objects));
    for (let i = SIL.length - 1; i >= 0; i--) {
      const e = SIL[i]; if (e.p !== p) continue; SIL.splice(i, 1); const R = e.R.filter(q => !V.has(q.o)); if (!R.length) continue;
      snapshot(); for (const l of p.layers) if (l.objects.some(o => e.A.has(o))) l.objects = l.objects.filter(o => !e.A.has(o));
      const D = new Map(); for (const q of R) { const l = p.layers.find(l => l.id === q.l && !l.locked) || layer(); if (!D.has(l)) { D.set(l, 1); l.objects = l.objects.slice() } l.objects.splice(Math.min(q.i, l.objects.length), 0, q.o) }
      redraw(); renderSelInfo(); return say('# öge geri geldi', R.length);
    }
    yok('Bu sayfada geri getirilecek silinmiş öge yok');
  };
  /* E — son yazdığım yer; ikinci basış önceki görünüme döner */
  const yerim = () => { const f = curOff(); return { d: doc, p: page(), s: view.s, x: view.x + f.x * view.s, y: view.y + f.y * view.s } };
  const git = e => { const i = doc.pages.indexOf(e.p); if (i < 0) return false; if (i !== cur) gotoPage(i); const f = curOff(); view.s = e.s; view.x = e.x - f.x * e.s; view.y = e.y - f.y * e.s; $('#zoomLbl').textContent = Math.round(e.s * 100) + '%'; redraw(); drawOverlay(); return true };
  const ayni = (a, b) => a.p === b.p && Math.abs(a.s / b.s - 1) < .01 && Math.hypot(a.x - b.x, a.y - b.y) < 24;
  ALT.e = () => {
    if (scratch) return; const s = yerim(); let h = sonYer && sonYer.d === doc && doc.pages.includes(sonYer.p) ? sonYer : null;
    if (!h) { const c = cizgiler(1)[0]; if (!c) return yok('Bu sayfada henüz çizim yok'); const b = kutu(c), r = stage.getBoundingClientRect(); h = { ...s, x: r.width / 2 - (b.x0 + b.x1) / 2 * s.s, y: r.height / 2 - (b.y0 + b.y1) / 2 * s.s } }
    if (ayni(s, h)) { if (geriYer && geriYer.d === doc && !ayni(geriYer, s)) { git(geriYer); geriYer = null } return }
    geriYer = s; git(h);
  };
  /* W — son yazdığım sözcüğü seç; her basış bir öncekini de ekler */
  ALT.w = () => {
    if (!yazilabilir()) return;
    if (sec && (sec.n !== yazN || sec.o !== doc || !selection.length || selection.at(-1) !== sec.L.at(-1))) sec = null;
    const a = sec ? sec.k : 0, L = sozcuk(a, .55); if (!L.length) return sec ? 0 : yok('Bu sayfada henüz çizim yok');
    sec = { n: yazN, o: doc, k: a + L.n, L: [...(sec ? sec.L : []), ...L] }; sececek(sec.L.slice());
  };
  /* C — son çizgi şimdiki renge döner; her basış bir önceki çizgiyi de boyar */
  ALT.c = () => {
    if (!yazilabilir()) return; const fn = o => { const g = q => { if (q.children) return q.children.forEach(g); if (q.type === 'image') return; delete q.rgb; q.color = penColor; if (tool === 'rgb' && q.type === 'stroke' && window.proNeon) q.rgb = proNeon.mode() }; g(o) };
    if (selection.length) { degis(selection, fn); return }
    if (!boya || boya.n !== yazN || boya.d !== doc || boya.p !== page() || boya.r !== penColor + tool) boya = { n: yazN, d: doc, p: page(), r: penColor + tool, k: 0 };
    const C = cizgiler(boya.k + 1); if (C.length <= boya.k) return yok('Boyanacak başka çizgi yok'); boya.k++; degis(C.at(-1), fn);
  };
  /* L — son çizgi (ya da seçim) düzgün şekle dönüşür */
  ALT.l = () => {
    if (!yazilabilir()) return; const L = (selection.length ? selection : cizgiler(1)[0] || []).filter(o => o.type === 'stroke' && !o.straight && recognizeShape(o));
    if (!L.length) return yok('Bu çizgi bir şekle benzemiyor');
    degis(L, c => { const s = recognizeShape(c); if (s) { delete s.iz; delete s._bb } return s });
  };
  /* A — yamuk satır yataya döner */
  ALT.a = () => {
    if (!yazilabilir()) return; const L = selection.length ? selection.slice() : sozcuk(0, 2.4); if (!L.length) return yok('Bu sayfada henüz çizim yok');
    const b = kutu(L); let n = 0, sx = 0, sy = 0, xx = 0, xy = 0; const ek = (x, y, w) => { n += w; sx += x * w; sy += y * w; xx += x * x * w; xy += x * y * w };
    const g = o => { if (o.children) return o.children.forEach(g); if (o.points) for (let i = 1; i < o.points.length; i++) { const p = o.points[i - 1], q = o.points[i]; ek((p.x + q.x) / 2, (p.y + q.y) / 2, Math.hypot(q.x - p.x, q.y - p.y)) } else { const k = bboxOf(o); ek((k.x0 + k.x1) / 2, (k.y0 + k.y1) / 2, k.x1 - k.x0) } }; L.forEach(g);
    const d = n * xx - sx * sx, a = d > 0 ? Math.atan((n * xy - sx * sy) / d) : 0;
    if (b.x1 - b.x0 < 1.4 * (b.y1 - b.y0) || Math.abs(a) > .7) return yok('Düzeltmek için önce satırı seç (Alt+W)'); if (Math.abs(a) < .004) return toast('Satır zaten düz ✔');
    const cx = sx / n, cy = sy / n; degis(L, c => { rotateObj(c, cx, cy, -a) }); toast('Satır düzeltildi ✔');
  };
  /* M — imlecin altındaki her şey aşağı kayar, araya yazacak yer açılır; Shift geri toplar */
  ALT.m = e => {
    const y = imlec().y, ad = 60 * (e && e.shiftKey ? -1 : 1), L = acikK().flatMap(l => l.objects).filter(o => { const b = bboxOf(o); return b && (b.y0 + b.y1) / 2 > y }); if (!L.length) return yok('İmlecin altında kaydırılacak bir şey yok');
    const b = kutu(L), p = page(); if (!boardMode() && ad > 0 && b.y1 + ad > p.h) return yok('Sayfanın altında yer kalmadı');
    if (ad < 0) { const U = acikK().flatMap(l => l.objects).filter(o => !L.includes(o)).map(bboxOf).filter(k => k && k.x1 > b.x0 && k.x0 < b.x1); if (b.y0 + ad < Math.max(y - 60, ...U.map(k => k.y1))) return yok('Yukarıda toplanacak boşluk kalmadı') }
    degis(L, c => { transformObj(c, (x, y) => ({ x, y: y + ad }), 1) });
  };
  /* D — seçim ya da son sözcük, imlecin olduğu yere damga gibi basılır */
  ALT.d = () => {
    if (!yazilabilir()) return; if (selection.length) dam = { n: yazN, L: selection.map(klon) }; else if (!dam || dam.n !== yazN) { const L = sozcuk(0, .55); if (!L.length) return yok('Damgalanacak bir şey yok'); dam = { n: yazN, L: L.reverse().map(klon) } }
    const b = kutu(dam.L), q = imlec(), dx = q.x - (b.x0 + b.x1) / 2, dy = q.y - (b.y0 + b.y1) / 2; snapshot();
    layer().objects.push(...dam.L.map(o => { const c = klon(o); transformObj(c, (x, y) => ({ x: x + dx, y: y + dy }), 1); return c })); redraw(); drawOverlay();
  };
  /* K — imlecin altındakiyle aynı kalem ve renkte olan her şeyi seç */
  ALT.k = () => {
    const T = acikK().flatMap(l => l.objects), q = hoverPt; let o = null; if (q) for (let i = T.length - 1; i >= 0 && !o; i--) if (hitTest(T[i], q, 8 / view.s)) o = T[i];
    o = o || selection[0] || (cizgiler(1)[0] || [])[0]; if (!o) return yok('Bu sayfada henüz çizim yok');
    const im = a => [a.type, a.tool, a.rgb || '', a.rgb || a.type === 'image' ? '' : String(a.color).toLowerCase()].join(), L = T.filter(a => im(a) === im(o)); sececek(L); say('# benzer öge seçildi', L.length);
  };
  /* H — basılı tuttukça çizimler görünmez, altındaki PDF, fotoğraf ve kâğıt kalır */
  const goster = () => { if (!gizli) return; gizli = false; redraw() };
  ALT.h = () => { if (!gizli) { gizli = true; redraw() } };

  const AD = { s: 'Silineni geri getir', e: 'Son yazdığım yere git / geri dön', w: 'Son yazdığım sözcüğü seç', c: 'Son çizgiyi şimdiki renge boya', l: 'Son çizgiyi düzgün şekle çevir', a: 'Yamuk satırı düzelt', m: 'İmlecin altında yer aç', d: 'Son yazdığımı imlece damgala', k: 'Benzerlerinin hepsini seç', h: 'Çizimleri gizle (basılı tut)' };
  const is = (k, e) => { if (yarimIs()) return; if (k !== 'h') goster(); ALT[k](e) };
  addEventListener('keydown', e => {
    if (!e.altKey || e.ctrlKey || e.metaKey || recAction || (e.getModifierState && e.getModifierState('AltGraph'))) return; const k = e.key.length === 1 ? e.key.toLowerCase() : ''; if (!ALT[k]) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable || document.querySelector('dialog[open]')) return;
    e.preventDefault(); if (!e.repeat) is(k, e);
  });
  addEventListener('keyup', e => { if (gizli && (e.key === 'Alt' || e.key.toLowerCase() === 'h')) { e.preventDefault(); goster() } }); addEventListener('blur', goster); addEventListener('pointerdown', goster, true);

  window.GIZLI = {
    AD, is, bak: o => gizli && o.type !== 'image',
    yaz(o, es) { yazN++; for (const c of es) ESK.set(c, o); sonYer = scratch ? sonYer : yerim(); geriYer = null },
    /* silme işinden hemen sonra çağrılır: son geri alma adımıyla şimdiki hâlin farkı saklanır */
    silindi() { const p = page(), u = p._undo.at(-1); if (!u) return; const V = new Set(p.layers.flatMap(l => l.objects)), E = new Set(), R = []; for (const l of u.L) l.objects.forEach((o, i) => { E.add(o); if (!V.has(o)) R.push({ o, l: l.id, i }) }); if (!R.length) return; SIL.push({ p, R, A: new Set([...V].filter(o => !E.has(o))) }); for (let i = SIL.length - 1; i >= 0; i--) if (SIL[i].p !== p && !doc.pages.includes(SIL[i].p)) SIL.splice(i, 1); if (SIL.length > 40) SIL.shift() }
  };
})();
