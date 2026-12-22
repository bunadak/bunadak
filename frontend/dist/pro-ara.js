/* ============================================================================
   BELGEDE ARA (Ctrl+F) — PDF metninde ve tuvale yazılmış metinlerde arar,
   sonuçları sayfanın üzerinde işaretler, ok tuşlarıyla gezdirir.
   ========================================================================= */
(function () {
  'use strict';
  const olc = document.createElement('canvas').getContext('2d'); olc.font = '20px Arial, sans-serif';   // harf genişliği eşit değil
  let belge = null, kut = null, kat = null, inp = null, son = [], ix = -1, no = 0, zm = 0;
  const kv = s => String(s).toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/̇/g, '').replace(/[âàáä]/g, 'a').replace(/[ç]/g, 'c').replace(/[ğ]/g, 'g').replace(/[öôó]/g, 'o').replace(/[şś]/g, 's').replace(/[üûú]/g, 'u').replace(/[éèê]/g, 'e').replace(/[îí]/g, 'i');
  function kur() {
    kut = document.createElement('div'); kut.id = 'araKut';
    kut.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.600-3.600"/></svg><input placeholder="Belgede ara" spellcheck="false"><span class="ar-n"></span><button type="button" title="Önceki (Shift+Enter)">‹</button><button type="button" title="Sonraki (Enter)">›</button><button type="button" title="Kapat (Esc)">✕</button>';
    document.body.appendChild(kut); kat = document.createElement('div'); kat.id = 'araKat'; stage.appendChild(kat);
    inp = kut.querySelector('input'); const b = kut.querySelectorAll('button');
    b[0].addEventListener('click', () => git(-1)); b[1].addEventListener('click', () => git(1)); b[2].addEventListener('click', kapat);
    inp.addEventListener('input', () => { clearTimeout(zm); zm = setTimeout(ara, 180) });
    inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); git(e.shiftKey ? -1 : 1) } else if (e.key === 'Escape') { e.preventDefault(); kapat() } });
    (window.cizimSonu = window.cizimSonu || []).push(() => { if (kut.classList.contains('on')) yerles() });
  }
  function kutular(ps, q) {                 // sayfa parçaları → eşleşme kutuları (0..1, sayfa genişliğine oranla)
    let s = ''; const h = []; ps.forEach((p, i) => { const t = p.s === '\n' ? ' ' : p.s; for (let k = 0; k < t.length; k++) { const c = kv(t[k]); for (let m = 0; m < c.length; m++) { s += /\s/.test(c[m]) ? ' ' : c[m]; h.push([i, k]) } } if (p.e) { s += ' '; h.push([i, t.length]) } });
    const out = []; let a = 0; while ((a = s.indexOf(q, a)) >= 0) {
      const g = new Map(); for (let k = a; k < a + q.length; k++) { const [i, c] = h[k]; if (ps[i].w == null) continue; const v = g.get(i) || [c, c]; v[0] = Math.min(v[0], c); v[1] = Math.max(v[1], c); g.set(i, v) }
      const r = []; g.forEach((v, i) => { const p = ps[i], t = olc.measureText(p.s).width || 1, a0 = olc.measureText(p.s.slice(0, v[0])).width / t, a1 = olc.measureText(p.s.slice(0, v[1] + 1)).width / t; r.push({ x: p.x + p.w * a0, y: p.y, w: p.w * (a1 - a0), h: p.h }) }); if (r.length) out.push(r); a += q.length
    } return out;
  }
  async function ara() {
    const q = kv(inp.value.trim()).replace(/\s+/g, ' '), n = ++no; belge = doc; son = []; ix = -1; yaz(); yerles(); if (q.length < 2) return;
    kut.classList.add('mesgul'); const pg = doc.pages, bas = cur;
    for (let i = 0; i < pg.length; i++) {
      const p = pg[i]; const pno = window.proPdfHD && proPdfHD.var() ? proPdfHD.no(p) : 0;
      if (pno) { try { const ps = await proPdfHD.metin(pno); if (n !== no) return; kutular(ps, q).forEach(r => son.push({ p, r: r.map(b => ({ x: b.x * p.w, y: b.y * p.w, w: b.w * p.w, h: b.h * p.w })) })) } catch (_) { if (n !== no) return } }
      for (const l of p.layers) if (l.visible) for (const o of l.objects) if (o.type === 'text' && kv(o.text || o.t || '').includes(q)) { const b = bboxOf(o); son.push({ p, r: [{ x: b.x0, y: b.y0, w: b.x1 - b.x0, h: b.y1 - b.y0 }] }) }
      if (ix < 0 && i >= bas && son.length) { ix = son.findIndex(s => doc.pages.indexOf(s.p) >= bas); if (ix >= 0) goster() } if (i % 8 === 0) yaz();
    }
    if (n !== no) return; kut.classList.remove('mesgul'); if (ix < 0 && son.length) { ix = 0; goster() } yaz(); yerles();
  }
  function yaz() { kut.querySelector('.ar-n').textContent = son.length ? (ix + 1) + ' / ' + son.length : (inp.value.trim().length > 1 && !kut.classList.contains('mesgul') ? (typeof tr === 'function' ? tr('Sonuç yok') : 'Sonuç yok') : '') }
  function git(d) { if (!son.length) return; ix = (ix + d + son.length) % son.length; goster() }
  function goster() {
    const s = son[ix]; if (!s) return; const i = doc.pages.indexOf(s.p); if (i < 0) return; const o = boardMode() ? { x: 0, y: 0 } : layout()[i], b = s.r[0], I = viewInset(), r = stage.getBoundingClientRect(); if (i !== cur) gotoPage(i);
    const x = (b.x + o.x) * view.s + view.x, y = (b.y + o.y) * view.s + view.y;
    if (y < I.t + 60 || y > r.height - 120) view.y = I.t + (r.height - I.t) * .38 - (b.y + o.y) * view.s; if (x < I.l + 20 || x + b.w * view.s > r.width - I.r - 20) view.x = I.l + 60 - (b.x + o.x) * view.s; redraw(); yaz(); yerles();
  }
  function yerles() {
    if (belge && belge !== doc) { kapat(); return }          // başka çalışma açıldı: eski sonuçlar geçersiz
    kat.innerHTML = ''; if (!kut.classList.contains('on') || !son.length) return; const L = boardMode() ? [{ x: 0, y: 0 }] : layout(), H = stage.clientHeight; let n = 0;
    for (let k = 0; k < son.length && n < 400; k++) { const s = son[k], i = doc.pages.indexOf(s.p); if (i < 0) continue; for (const b of s.r) { const y = (b.y + L[i].y) * view.s + view.y; if (y < -60 || y > H + 20) continue; const e = document.createElement('i'); if (k === ix) e.className = 'on'; e.style.cssText = 'left:' + ((b.x + L[i].x) * view.s + view.x) + 'px;top:' + y + 'px;width:' + b.w * view.s + 'px;height:' + b.h * view.s + 'px'; kat.appendChild(e); n++ } }
  }
  function ac() { if (!kut) kur(); kut.classList.add('on'); inp.focus(); inp.select(); if (inp.value) ara() }
  function kapat() { no++; belge = null; kut.classList.remove('on', 'mesgul'); son = []; ix = -1; kat.innerHTML = ''; inp.blur() }
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'f' && !document.querySelector('dialog[open]')) { e.preventDefault(); e.stopPropagation(); ac() } else if (e.key === 'Escape' && kut && kut.classList.contains('on') && !document.querySelector('dialog[open]') && textEdit.style.display !== 'block') { e.preventDefault(); e.stopPropagation(); kapat() } }, true);
  window.proAra = { ac, kapat, ara, durum: () => ({ n: son.length, ix }), yaz: t => { inp.value = t; return ara() } };
})();
