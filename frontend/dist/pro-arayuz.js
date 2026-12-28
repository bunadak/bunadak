/* ============================================================================
   ARAYÜZ — üst çubuk, kütüphane penceresi, dışa aktarma, yedek, durum göstergesi
   Var olan düğmelerin işlevleri korunur; burada yalnız düzen ve yeni pencereler.
   ========================================================================= */
(function () {
  'use strict';
  const $i = x => document.getElementById(x), T = t => (typeof tr === 'function' ? tr(t) : t);
  const E = h => { const d = document.createElement('div'); d.innerHTML = h.trim(); return d.firstElementChild };
  const sv = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
  const IK = {
    arti: sv('<path d="M12 5v14M5 12h14"/>'), kitap: sv('<path d="M5 4h4v16H5zM10.500 4h4v16h-4z"/><path d="m16.200 5.200 3.400-.900 3.500 14.700-3.400.900z" transform="translate(-1.500 0)"/>'),
    tahta: sv('<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>'), kagit: sv('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 16.500h6"/>'),
    ac: sv('<path d="M3 7a2 2 0 0 1 2-2h4l2 2.500h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'), slayt: sv('<rect x="3" y="4" width="18" height="13" rx="2"/><path d="m10.500 8 4 2.500-4 2.500zM12 17v4"/>'),
    web: sv('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>'), yildiz: sv('<path d="m12 3.500 2.600 5.400 5.900.800-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900L3.500 9.700l5.900-.800z"/>'),
    kalemler: sv('<path d="M4 20 5.200 15.500 15 5.700a2 2 0 0 1 2.900 0l.400.400a2 2 0 0 1 0 2.900L8.500 18.800z"/><path d="M14 20h6"/>'), klasor: sv('<path d="M3 7a2 2 0 0 1 2-2h4l2 2.500h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
    nokta: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5.500" cy="12" r="1.700"/><circle cx="12" cy="12" r="1.700"/><circle cx="18.500" cy="12" r="1.700"/></svg>',
    ara: sv('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.600-3.600"/>'), resim: sv('<rect x="3" y="4" width="18" height="16" rx="2.200"/><circle cx="8.600" cy="9.400" r="1.600"/><path d="m4 17 5-5 4 4 2.500-2.500L20 17"/>'),
    yazici: sv('<path d="M7 9V3h10v6M7 18H5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M7 14h10v7H7z"/>'), vektor: sv('<path d="M5 19C5 11 11 5 19 5"/><rect x="3" y="17" width="4" height="4" rx="1"/><rect x="17" y="3" width="4" height="4" rx="1"/>'), kutu: sv('<path d="M4 8h16v11a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 19zM3 4h18v4H3zM10 12h4"/>')
  };

  /* ------------------------------------------------------- açılır menü */
  let acikM = null;
  function menuKapat() { if (acikM) { const a = acikM.__a, ic = acikM.contains(document.activeElement); acikM.remove(); acikM = null; if (ic && a && a.isConnected) a.focus({ preventScroll: true }) } }
  addEventListener('notis:menukapat', menuKapat);
  function menu(a, ogeler, sinif) {
    const ayni = acikM && acikM.__a === a; menuKapat(); if (ayni) return; if (!a.closest('dialog') && window.proKapat) proKapat.transient();
    const m = E('<div class="menu ' + (sinif || '') + '" role="menu"></div>'); m.__a = a; acikM = m;
    ogeler.forEach(o => {
      if (o === '-') return m.appendChild(E('<hr>')); if (o instanceof Node) return m.appendChild(o);
      const b = E('<button type="button" role="menuitem"' + (o.tehlike ? ' class="tehlike"' : '') + '>' + (o.ik || '') + '<span></span>' + (o.k ? '<kbd>' + o.k + '</kbd>' : '') + '</button>');
      b.querySelector('span').textContent = o.t; if (o.sec) b.classList.add('on'); b.addEventListener('click', e => { e.stopPropagation(); menuKapat(); o.fn() }); m.appendChild(b);
    });
    (a.closest('dialog') || document.body).appendChild(m);
    m.style.left = m.style.top = '0'; const r = a.getBoundingClientRect(), w = Math.ceil(m.getBoundingClientRect().width), h = m.offsetHeight;
    m.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.right - w < 8 ? r.left : Math.min(r.left, innerWidth - w - 8))) + 'px';
    m.style.top = (r.bottom + h + 10 > innerHeight ? Math.max(8, r.top - h - 6) : r.bottom + 6) + 'px';
    if (r.right > innerWidth / 2 && !(r.right - w < 8 && r.left + w < innerWidth - 8)) { const L = parseFloat(m.style.left); if (L + w >= innerWidth - 16) { m.style.left = 'auto'; m.style.right = '8px' } }   // sağ kenara yaslanan menü sağdan tutulur: yazı tipi sonradan genişlese de taşmaz
    /* klavye: odak menüye geçer, oklar gezer, Tab kapatır */
    m.tabIndex = -1; m.focus({ preventScroll: true });
    m.addEventListener('keydown', e => {
      const L = [...m.querySelectorAll('button')], i = L.indexOf(document.activeElement), g = { ArrowDown: i + 1, ArrowUp: i < 0 ? L.length - 1 : i - 1, Home: 0, End: L.length - 1 }[e.key];
      if (g !== undefined && L.length) { e.preventDefault(); e.stopPropagation(); L[(g + L.length) % L.length].focus() } else if (e.key === 'Tab') { e.preventDefault(); menuKapat() } else if (e.key === 'Enter' || e.key === ' ') e.stopPropagation();
    });
  }
  addEventListener('pointerdown', e => { if (acikM && !acikM.contains(e.target) && !(acikM.__a && acikM.__a.contains(e.target))) { menuKapat(); window._menuKapandi = performance.now() } }, true);
  addEventListener('keydown', e => { if (e.key === 'Escape' && acikM) { e.stopPropagation(); e.preventDefault(); menuKapat() } }, true);

  /* --------------------------------------------------------- üst çubuk */
  function ustCubuk() {
    const sag = $i('tbRight'); if (!sag || $i('ekleBtn')) return;
    const cu = $i('topbar'), ust = () => document.documentElement.style.setProperty('--ust', (cu.offsetHeight ? cu.offsetTop + cu.offsetHeight + 4 : 0) + 'px'); ust(); new ResizeObserver(ust).observe(cu);
    const ek = E('<button class="tbtn" id="ekleBtn" title="Yeni veya aç">' + $i('homeBtn').innerHTML + '</button>'), kt = E('<button class="tbtn" id="kutBtn" title="Kütüphane (Ctrl+O)">' + IK.kitap + '</button>'), pr = E('<button class="tbtn" id="profBtn" title="Kayıtlı kalemlerim (1-6)">' + IK.kalemler + '</button>');
    sag.insertBefore(ek, $i('importBtn')); sag.insertBefore(kt, $i('importBtn'));
    /* sığmayan araç seçenekleri: şerit kayar, kenarı solar, tekerlek yana kaydırır */
    const sr = $i('tbTools'), sg = () => { sr.classList.toggle('solda', sr.scrollLeft > 2); sr.classList.toggle('sagda', sr.scrollLeft + sr.clientWidth < sr.scrollWidth - 2) };
    sr.addEventListener('scroll', sg, { passive: true }); new ResizeObserver(sg).observe(sr); new MutationObserver(() => requestAnimationFrame(sg)).observe(sr, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
    sr.addEventListener('wheel', e => { if (sr.scrollWidth > sr.clientWidth && !e.ctrlKey) { sr.scrollLeft += e.deltaY || e.deltaX; e.preventDefault() } }, { passive: false }); sg();
    ['importBtn', 'homeBtn', 'slideBtn', 'webBtn'].forEach(k => { const b = $i(k); if (b) b.classList.add('gizli') });
    ek.addEventListener('click', () => menu(ek, [
      { t: 'Yeni tahta', ik: IK.tahta, fn: () => $i('homeBtn').click() },
      { t: 'Kâğıt ve şablonlar', ik: IK.kagit, k: 'Ctrl+Shift+N', fn: () => proSablon.ac() }, '-',
      { t: 'PDF veya görsel aç', ik: IK.ac, fn: () => $i('importBtn').click() },
      { t: 'Slayt sunusu', ik: IK.slayt, fn: () => $i('slideBtn').click() },
      { t: 'Web sayfası yansıt', ik: IK.web, fn: () => $i('webBtn').click() }]));
    kt.addEventListener('click', kutuphane);
    const fr = $i('favRow'), fs = $i('favSave'), tb = $i('tbTools');
    if (fr && fs && tb) {
      const sep = fr.previousElementSibling; tb.appendChild(pr); if (sep && sep.classList.contains('tb-sep')) sep.classList.add('gizli');
      const kap = E('<div class="prof-kap"><b>Kayıtlı kalemlerim</b></div>'), dep = E('<div hidden></div>'); document.body.appendChild(dep); kap.append(fr, fs); fs.innerHTML = IK.arti + '<span>Bu kalemi kaydet</span>'; dep.appendChild(kap);
      pr.addEventListener('click', () => { menu(pr, [kap], 'prof'); if (!acikM) dep.appendChild(kap) });
      new MutationObserver(() => { if (!kap.isConnected) dep.appendChild(kap) }).observe(document.body, { childList: true });
      fr.addEventListener('click', () => setTimeout(menuKapat, 0));
    }
  }

  /* --------------------------------------- kütüphane: yıldız ve klasör */
  const EK = (() => { try { return JSON.parse(localStorage.getItem('notis_lib_ek') || '{}') } catch (_) { return {} } })();
  const ekK = () => { try { localStorage.setItem('notis_lib_ek', JSON.stringify(EK)) } catch (_) { } };
  const klasorler = () => [...new Set(sonIt.map(m => (EK[m.id] || {}).k).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'tr'));
  let kd = null, gor = 'hepsi', kls = null, qq = '', srl = 'date', sonIt = [];
  const AD = { pdf: 'PDF', image: 'Görsel', board: 'Tahta' }, tur = m => AD[m.kind] ? m.kind : 'board';
  const once = t => { const s = (Date.now() - t) / 1000; const f = new Intl.RelativeTimeFormat(window.proI18n ? proI18n.lang() : 'tr', { numeric: 'auto' }); return s < 60 ? T('az önce') : s < 3600 ? f.format(-Math.floor(s / 60), 'minute') : s < 86400 ? f.format(-Math.floor(s / 3600), 'hour') : s < 604800 ? f.format(-Math.floor(s / 86400), 'day') : new Date(t).toLocaleDateString(window.proI18n ? proI18n.lang() : 'tr', { day: 'numeric', month: 'short', year: 'numeric' }) };
  async function kutuphane() {
    if (!kd) {
      kd = E('<dialog id="kutDlg" class="pencere tam"><aside class="kt-yan"><h3>Kütüphane</h3><nav class="kt-nav"></nav><div class="kt-kl"></div><i class="bosluk"></i><button type="button" class="kt-yedek">' + IK.kutu + '<span>Yedek al</span></button></aside>' +
        '<section class="kt-ana"><header><label class="ay-ara">' + IK.ara + '<input class="kt-q" placeholder="Çalışma ara" spellcheck="false"></label><div class="secim kt-sir"><button type="button" data-s="date">Son açılan</button><button type="button" data-s="name">Ada göre</button><button type="button" data-s="pages">Sayfa sayısı</button></div><i class="bosluk"></i><button type="button" class="ghost kt-ac">PDF veya görsel aç</button><button type="button" class="cta kt-yeni">Yeni</button><button type="button" class="kapat" aria-label="Kapat">✕</button></header><div class="kt-ic"></div></section></dialog>');
      document.body.appendChild(kd);
      kd.querySelector('.kapat').addEventListener('click', () => kd.close());
      kd.querySelector('.kt-yedek').addEventListener('click', () => yedekAl());
      kd.querySelector('.kt-ac').addEventListener('click', () => { kd.close(); $i('importBtn').click() });
      const y = kd.querySelector('.kt-yeni'); y.addEventListener('click', () => menu(y, [{ t: 'Yeni tahta', ik: IK.tahta, fn: () => { kd.close(); $i('homeBtn').click() } }, { t: 'Kâğıt ve şablonlar', ik: IK.kagit, fn: () => { kd.close(); proSablon.ac() } }]));
      const q = kd.querySelector('.kt-q'); q.addEventListener('input', () => { qq = sade(q.value.trim()); kart() }); q.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape' && q.value) { e.preventDefault(); q.value = ''; qq = ''; kart() } });
      kd.querySelectorAll('.kt-sir button').forEach(b => b.addEventListener('click', () => { srl = b.dataset.s; kart() }));
      /* dosyayı pencereye bırak → içe aktar */
      kd.addEventListener('drop', () => setTimeout(() => { if (kd.open) kd.close() }, 0));
    }
    openDlg(kd); await tazele();
  }
  const sonA = m => Math.max(m.updatedAt || 0, (EK[m.id] || {}).a || 0);   // son açılma ya da son değişme
  async function tazele() { if (!kd) return; try { sonIt = await LIB.all() || [] } catch (_) { sonIt = [] } kart() }
  function suz(m) {
    const e = EK[m.id] || {};
    return (gor === 'hepsi' || (gor === 'yildiz' ? e.f : gor === 'klasor' ? e.k === kls : tur(m) === gor)) && (!qq || sade((m.title || '') + ' ' + T(AD[tur(m)]) + ' ' + (e.k || '')).includes(qq));
  }
  function kart() {
    const nv = kd.querySelector('.kt-nav'), kl = kd.querySelector('.kt-kl'), ic = kd.querySelector('.kt-ic');
    const say = f => sonIt.filter(f).length, sat = (id, t, ik, n, on, fn) => { const b = E('<button type="button">' + ik + '<span></span><i>' + n + '</i></button>'); b.querySelector('span').textContent = t; b.classList.toggle('on', on); b.addEventListener('click', fn); return b };
    nv.innerHTML = '';[['hepsi', 'Tümü', IK.kitap, sonIt.length], ['yildiz', 'Yıldızlı', IK.yildiz, say(m => (EK[m.id] || {}).f)], ['pdf', 'PDF', IK.kagit, say(m => tur(m) === 'pdf')], ['image', 'Görseller', IK.resim, say(m => tur(m) === 'image')], ['board', 'Tahtalar', IK.tahta, say(m => tur(m) === 'board')]].forEach(x => nv.appendChild(sat(x[0], x[1], x[2], x[3], gor === x[0], () => { gor = x[0]; kart() })));
    kl.innerHTML = '<h4>Klasörler</h4>'; const ks = klasorler(); if (gor === 'klasor' && !ks.includes(kls)) gor = 'hepsi';
    ks.forEach(k => {
      const w = E('<div class="kt-kls"></div>'), b = E('<button type="button" class="kt-km" title="Klasör seçenekleri">' + IK.nokta + '</button>'), tasi = y => { for (const i in EK) if (EK[i].k === k) { if (y) EK[i].k = y; else delete EK[i].k } ekK(); if (kls === k) kls = y || null; kart() };
      const mn = v => { v.preventDefault(); v.stopPropagation(); menu(b, [{ t: 'Yeniden adlandır', ik: IK.kalemler, fn: async () => { const v2 = await askText('Klasörü yeniden adlandır', '', k); if (v2 && v2.trim()) tasi(v2.trim().slice(0, 40)) } }, { t: 'Klasörü kaldır', ik: IK.kutu, fn: () => { tasi(null); toast('Klasör kaldırıldı, içindeki çalışmalar duruyor') } }]) };
      b.addEventListener('click', mn); w.addEventListener('contextmenu', mn);
      w.append(sat(k, k, IK.klasor, say(m => (EK[m.id] || {}).k === k), gor === 'klasor' && kls === k, () => { gor = 'klasor'; kls = k; kart() }), b); kl.appendChild(w);
    });
    if (!ks.length) kl.appendChild(E('<p>Bir çalışmayı menüsünden klasöre taşı.</p>'));
    kd.querySelectorAll('.kt-sir button').forEach(b => b.classList.toggle('on', b.dataset.s === srl));
    const it = sonIt.filter(suz).sort((a, b) => srl === 'name' ? (a.title || '').localeCompare(b.title || '', 'tr') : srl === 'pages' ? (b.pages || 0) - (a.pages || 0) : sonA(b) - sonA(a));
    ic.innerHTML = '';
    if (!it.length) {
      const b = E('<div class="bos-durum">' + IK.kitap + '<b></b><span></span></div>'); b.querySelector('b').textContent = sonIt.length ? 'Eşleşen çalışma yok' : 'Kütüphanen seni bekliyor';
      b.querySelector('span').textContent = sonIt.length ? 'Aramayı ya da bölümü değiştir.' : 'Bir PDF aç ya da çizmeye başla. Çalışmaların kendiliğinden buraya gelir.'; ic.appendChild(b); return;
    }
    const g = E('<div class="kt-izgara"></div>'), acik = LIB.currentId(); ic.appendChild(g);
    it.forEach(m => {
      const e = EK[m.id] || {}, k = E('<article class="kt-kart" tabindex="0"><div class="kt-kapak"></div><button type="button" class="kt-yz" title="Yıldızla">' + IK.yildiz + '</button><div class="kt-alt"><div><b></b><p><span class="kt-tur"></span><span class="kt-sf"></span><span class="kt-zm"></span></p></div><button type="button" class="kt-m" title="Seçenekler">' + IK.nokta + '</button></div></article>');
      const kp = k.querySelector('.kt-kapak'); if (m.thumb) { const im = new Image(); im.loading = 'lazy'; im.alt = ''; im.src = m.thumb; kp.appendChild(im) } else kp.innerHTML = IK[tur(m) === 'image' ? 'resim' : tur(m) === 'pdf' ? 'kagit' : 'tahta'];
      k.querySelector('b').textContent = m.title || 'Adsız'; k.querySelector('.kt-tur').textContent = AD[tur(m)]; k.querySelector('.kt-sf').textContent = (m.pages || 1) + ' sayfa'; k.querySelector('.kt-zm').textContent = once(sonA(m));
      k.classList.toggle('acik', m.id === acik); k.classList.toggle('yildizli', !!e.f);
      const ac = async () => { if (m.id === LIB.currentId()) { kd.close(); return } k.classList.add('aciliyor'); const ok = await LIB.openWork(m.id); if (ok !== false) kd.close(); k.classList.remove('aciliyor') };
      k.addEventListener('click', ac); k.addEventListener('keydown', v => { if (v.key === 'Enter' && v.target === k) ac() });
      k.querySelector('.kt-yz').addEventListener('click', v => { v.stopPropagation(); (EK[m.id] = EK[m.id] || {}).f = e.f ? 0 : 1; ekK(); kart() });
      const mb = k.querySelector('.kt-m'), mn = v => { v.preventDefault(); v.stopPropagation(); menu(mb, secenek(m, ac)) }; mb.addEventListener('click', mn); k.addEventListener('contextmenu', mn); g.appendChild(k);
    });
  }
  function secenek(m, ac) {
    const e = EK[m.id] || {};
    return [{ t: 'Aç', ik: IK.ac, fn: ac }, { t: 'Yeniden adlandır', ik: IK.kalemler, fn: async () => { const v = await askText('Çalışmayı yeniden adlandır', '', m.title || ''); if (v && v.trim()) { await LIB.rename(m.id, v.trim()); tazele() } } },
      { t: 'Çoğalt', ik: IK.kagit, fn: async () => { try { const n = await LIB.cogalt(m.id); if (e.k) { EK[n] = { k: e.k }; ekK() } tazele() } catch (x) { toast.error('Çoğaltılamadı: ' + x.message) } } }, '-',
      ...klasorler().filter(k => k !== e.k).slice(0, 8).map(k => ({ t: k, ik: IK.klasor, fn: () => { (EK[m.id] = EK[m.id] || {}).k = k; ekK(); kart() } })),
      { t: 'Yeni klasöre taşı', ik: IK.klasor, fn: async () => { const v = await askText('Yeni klasör', 'Klasörün adını yaz.', ''); if (v && v.trim()) { (EK[m.id] = EK[m.id] || {}).k = v.trim().slice(0, 40); ekK(); kart() } } },
      ...(e.k ? [{ t: 'Klasörden çıkar', ik: IK.klasor, fn: () => { delete EK[m.id].k; ekK(); kart() } }] : []), '-',
      { t: 'Sil', ik: IK.kutu, tehlike: 1, fn: async () => { await LIB.softDelete(m.id, m.title || 'Adsız'); tazele() } }];
  }

  /* --------------------------------------------------------------- yedek */
  async function kaydet(blob, ad) {
    const A = goApp();
    if (A && A.SaveDialog && A.AppendFile) {
      const y = await A.SaveDialog(ad); if (!y) return null;
      const P = 3 * 1024 * 1024; for (let i = 0; i < blob.size || i === 0; i += P) { await A.AppendFile(y, await blobB64(blob.slice(i, i + P)), i === 0, i + P >= blob.size); await new Promise(r => setTimeout(r, 0)) }
      toastShow('“' + ad + '” kaydedildi', { action: 'Klasörü aç', ms: 9000, onAction: () => { try { A.RevealFile(y) } catch (_) { } } }); return y;
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = ad; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return ad;
  }
  let mesgul = false;
  async function yedekAl() {
    if (mesgul) return; mesgul = true; impStart('Yedek hazırlanıyor', () => { });
    try { const r = await LIB.yedekYap((i, n) => ilerle(i, n)); impDone(); const d = new Date(), k = x => String(x).padStart(2, '0'); const y = await kaydet(r.blob, 'Notis yedek ' + d.getFullYear() + '-' + k(d.getMonth() + 1) + '-' + k(d.getDate()) + '.notisyedek'); if (y) toast(r.kayit + ' çalışma yedeklendi'); return y }
    catch (e) { impDone(); toast.kritik('Yedek alınamadı: ' + (e && e.message || e)) } finally { mesgul = false }
  }
  function ilerle(i, n) { const w = $i('impWrap'); if (!w) return; w.querySelector('.imp-bar i').style.width = Math.round(i / Math.max(1, n) * 100) + '%'; w.querySelector('.imp-d').textContent = i + ' / ' + n; impSonAdim = Date.now() }
  function yedekSec() { const f = E('<input type="file" accept=".notisyedek">'); f.addEventListener('change', () => f.files[0] && yedekYukle(f.files[0])); f.click() }
  async function yedekYukle(f) {
    if (mesgul) return; mesgul = true;
    try {
      const o = await LIB.yedekOku(f);
      const ok = await askConfirm({ title: 'Yedek yüklensin mi?', body: '<b>' + o.metas.length + ' çalışma</b> · ' + new Date(o.at).toLocaleDateString() + '<br>Şimdiki çalışmaların silinmez. Aynı çalışma varsa yeni olan kalır.', okText: 'Yükle' }); if (!ok) return;
      impStart('Yedek yükleniyor', () => { }); const r = await LIB.yedekYukle(f, o, ilerle); impDone();
      try { const e = JSON.parse(o.ay.notis_lib_ek || '{}'); for (const k in e) if (!EK[k]) EK[k] = e[k]; ekK() } catch (_) { }
      const a = await askConfirm({ title: r.yeni + ' çalışma yüklendi', body: 'Yedekteki kalem ayarların ve tercihlerin de uygulansın mı? Uygulama yeniden açılır.', okText: 'Ayarları da yükle', cancelText: 'Yalnız çalışmalar' });
      if (a) { for (const k in o.ay) if (k !== 'notis_lib_ek') try { localStorage.setItem(k, o.ay[k]) } catch (_) { } mesgul = false; location.reload(); return }
      if (r.acik) await LIB.openWork(LIB.currentId(), true); tazele(); return r;
    } catch (e) { impDone(); toast.kritik('Yedek yüklenemedi: ' + (e && e.message || e)) } finally { mesgul = false }
  }
  window.proYedek = { al: yedekAl, sec: yedekSec, yukle: yedekYukle };

  /* --------------------------------------------------------- dışa aktarma */
  const BI = [['pdf', 'PDF', 'Bütün sayfalar, baskı kalitesinde', IK.kagit], ['png', 'PNG', 'Resim olarak', IK.resim], ['svg', 'SVG', 'Vektör, Figma ve Illustrator için', IK.vektor], ['notis', 'Notis projesi', 'Sonradan düzenlenebilir', IK.kutu], ['print', 'Yazdır', 'Gerçek kâğıt ölçüsünde', IK.yazici]];
  const D = { b: 'pdf', k: 2, a: 'sayfa', z: 0, ta: 'sayfa' };   // ta: kullanıcının istediği kapsam; a: o an geçerli olan
  function disa() {
    const d = $i('expDlg'), g = d.querySelector('.dlg-body'), s = $i('expFmt'); if (!d || d.dataset.yeni) return; d.dataset.yeni = 1; d.classList.add('pencere');
    s.closest('.fld').hidden = true;
    const k = E('<div class="bi-izgara"></div>'); BI.forEach(b => { const x = E('<button type="button" data-b="' + b[0] + '">' + b[3] + '<b>' + b[1] + '</b><span>' + b[2] + '</span></button>'); x.addEventListener('click', () => { D.b = b[0]; esle() }); k.appendChild(x) });
    const sg = (ad, o, al) => { const x = E('<div class="set-row"><div><div class="t">' + ad + '</div></div><div class="secim"></div></div>'); o.forEach(v => { const b = E('<button type="button"></button>'); b.textContent = v[1]; b.dataset.v = v[0]; b.addEventListener('click', () => { D[al] = v[0]; if (al === 'a') D.ta = v[0]; esle() }); x.lastElementChild.appendChild(b) }); x.dataset.al = al; return x };
    const p = E('<div class="ay-kart bi-png"></div>'); p.append(sg('Kapsam', [['sayfa', 'Bu sayfa'], ['icerik', 'Yalnız çizim'], ['secim', 'Seçili nesneler']], 'a'), sg('Boyut', [[1, 'Ekran'], [2, 'Yüksek'], [4, 'Çok yüksek']], 'k'), sg('Zemin', [[0, 'Kâğıt'], [1, 'Saydam']], 'z'));
    g.prepend(k, p);
    const kp = E('<button type="button" class="ghost" id="expKopya">Panoya kopyala</button>'); d.querySelector('.dlg-foot').prepend(kp);
    kp.addEventListener('click', async () => { try { const c = await resim(); const bl = await new Promise(r => c.toBlob(r, 'image/png')); await navigator.clipboard.write([new ClipboardItem({ 'image/png': bl })]); d.close(); toast('Resim panoya kopyalandı') } catch (e) { toast.kritik('Kopyalanamadı: ' + (e && e.message || e)) } });
    /* PNG yeni yoldan; öteki biçimler var olan, sınanmış yoldan */
    $i('expGo').addEventListener('click', async e => {
      if (D.b !== 'png') { s.value = D.b; return } e.stopImmediatePropagation(); d.close();
      try { const c = await resim(), bl = await new Promise(r => c.toBlob(r, 'image/png')); if (!bl) throw new Error('resim çok büyük, daha küçük boyut seç'); await kaydet(bl, dosyaAdi(doc.title) + '.png') } catch (x) { toast.kritik('PNG oluşturulamadı: ' + (x && x.message || x)) }
    }, true);
    function esle() {
      k.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.b === D.b)); s.value = D.b; s.dispatchEvent(new Event('change'));
      p.hidden = D.b !== 'png'; kp.hidden = D.b !== 'png'; $i('expGo').textContent = D.b === 'print' ? 'Yazdır' : 'Kaydet';
      D.a = D.ta;
      const sc = p.querySelector('[data-v=secim]'); sc.disabled = !(typeof selection !== 'undefined' && selection.length); if (sc.disabled && D.a === 'secim') D.a = D.ta = 'sayfa';
      const sy = p.querySelector('[data-v=sayfa]'); sy.disabled = !!(scratch || boardMode()); if (sy.disabled && D.a === 'sayfa') D.a = 'icerik';
      p.querySelectorAll('.set-row').forEach(r => r.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === String(D[r.dataset.al]))));
    }
    d.__esle = esle; $i('exportBtn').addEventListener('click', () => setTimeout(esle, 20)); setTimeout(esle, 30);
  }
  async function resim(o) {
    o = Object.assign({}, D, o); const pg = scratch ? scratch.page : page(); let x = 0, y = 0, w = pg.w, h = pg.h, ns = null;
    if (o.a === 'secim' && selection.length) { const s = new Set(selection.map(q => q.id || q)); ns = q => s.has(q.id) || s.has(q) || selection.includes(q) }
    if (o.a !== 'sayfa') {
      let b = null; for (const l of pg.layers) if (l.visible) for (const q of l.objects) if (!ns || ns(q)) { const r = bboxOf(q); b = b ? { x0: Math.min(b.x0, r.x0), y0: Math.min(b.y0, r.y0), x1: Math.max(b.x1, r.x1), y1: Math.max(b.y1, r.y1) } : { ...r } }
      if (!b) throw new Error('sayfada çizim yok'); const m = 24; x = b.x0 - m; y = b.y0 - m; w = b.x1 - b.x0 + 2 * m; h = b.y1 - b.y0 + 2 * m;
    }
    let k = o.k; k = Math.min(k, 16000 / w, 16000 / h, Math.sqrt(120e6 / (w * h)));
    if (pdfSanal(pg) && o.a === 'sayfa') await proPdfHD.hazirla(pg.id, w * k);
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); const g = c.getContext('2d'), oz = INK.z, oq = INK.q;
    INK.z = 1; INK.q = k; g.imageSmoothingQuality = 'high';
    try {
      g.setTransform(k, 0, 0, k, -x * k, -y * k);
      if (!o.z && (boardMode() || pg.infinite) && !scratch) { g.fillStyle = boardBg(); g.fillRect(x, y, w, h); paperPattern(g, pg.paper, x, y, x + w, y + h); drawBoardStyle(g, x, y, x + w, y + h) }
      else if (!o.z) { g.fillStyle = kagitRengi(); g.fillRect(x, y, w, h); if (o.a === 'sayfa') { if (pg.bgImg && pg.bgImg.complete) drawPageBg(g, pg, pg.w, pg.h); paperPattern(g, pg.paper, 0, 0, pg.w, pg.h, pg) } }
      for (const l of pg.layers) { if (!l.visible) continue; g.save(); g.globalAlpha = l.opacity; for (const q of cizimSirasi(l)) if (!ns || ns(q)) drawObj(g, q); g.restore() }
    } finally { INK.z = oz; INK.q = oq }
    return c;
  }

  /* ----------------------------------------------------- sayfa özellikleri */
  function sayfaPenceresi() {
    const d = $i('pageDlg'), s = $i('pgPaper'); if (!d || d.dataset.yeni) return; d.dataset.yeni = 1; d.classList.add('pencere');
    const f = s.closest('.fld'); f.hidden = true;
    const r = E('<div class="set-row"><div><div class="t">Kâğıt</div><div class="d" id="pgKag"></div></div><button type="button" class="ghost">Değiştir</button></div>');
    f.after(r); r.querySelector('button').addEventListener('click', () => { const i = pageDlgIdx; d.close(); gotoPage(i); proSablon.ac() });
    const y = () => { try { $i('pgKag').textContent = paperName(doc.pages[pageDlgIdx].paper) } catch (_) { } };
    new MutationObserver(() => { if (d.open) y() }).observe(d, { attributes: true, attributeFilter: ['open'] });
    const rows = [...d.querySelectorAll('.set-row')], k = E('<div class="ay-kart"></div>'); rows[0].before(k); rows.forEach(x => k.appendChild(x));
  }

  /* ------------------------------------- yakınlaştırma ve sayfa göstergesi */
  let hud = null, hz = 0, sonS = 0, sonP = -1, hazir = 0;
  function gosterge() {
    const s = Math.round(view.s * 100), p = cur, n = doc.pages.length, z = s !== sonS, q = p !== sonP; if (!z && !q) return;
    sonS = s; sonP = p; if (performance.now() < 7500 || !hazir) { hazir = 1; return } if (document.querySelector('dialog[open]')) return;
    if (!hud) { hud = E('<div id="hud" aria-hidden="true"></div>'); document.body.appendChild(hud) }
    hud.textContent = (z ? '%' + s : '') + (z && q && n > 1 ? '   ' : '') + (q && n > 1 ? (p + 1) + ' / ' + n : ''); if (!hud.textContent) return;
    hud.classList.add('on'); clearTimeout(hz); hz = setTimeout(() => hud.classList.remove('on'), 1100);
  }

  /* ------------------------------------------------------------ kısayollar */
  addEventListener('keydown', e => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return; const k = e.key.toLowerCase();
    if (document.querySelector('dialog[open]') && !(kd && kd.open)) return;
    if (k === 'o' && !e.shiftKey) { e.preventDefault(); e.stopPropagation(); if (kd && kd.open) kd.close(); else kutuphane() }
    else if (k === 'n' && e.shiftKey) { e.preventDefault(); e.stopPropagation(); if (kd && kd.open) kd.close(); proSablon.ac() }
  }, true);

  function kur() {
    ustCubuk(); disa(); sayfaPenceresi(); (window.cizimSonu = window.cizimSonu || []).push(gosterge);
    const h = document.querySelector('#p-library .side-head'); if (h) { const b = E('<button type="button" class="kt-buyuk">' + IK.kitap + '<span>Kütüphaneyi aç</span></button>'); h.after(b); b.addEventListener('click', kutuphane) }
    const o = $i('stOpenLib'); if (o) { const y = o.cloneNode(true); o.replaceWith(y); y.addEventListener('click', () => { setDlg.close(); kutuphane() }) }
    const a = $i('pgAdd'); if (a) { const b = E('<button class="mini" id="pgSab" title="Kâğıt ve şablonlar">' + IK.kagit + '</button>'); a.before(b); b.addEventListener('click', () => proSablon.ac()) }
    if (window.PAL_CMDS) { const e = window.PAL_CMDS; window.PAL_CMDS = function () { return [{ t: 'Kütüphane', k: 'CTRL+O', sec: 'Eylem', fn: kutuphane }, { t: 'Kâğıt ve şablonlar', k: 'CTRL+SHIFT+N', sec: 'Eylem', fn: () => proSablon.ac() }, { t: 'Kütüphane yedeği al', sec: 'Eylem', fn: yedekAl }, { t: 'PDF içinde ara', k: 'CTRL+F', sec: 'Gezinme', fn: () => window.proAra && proAra.ac() }].concat(e()) } }
  }
  kur();
  const oac = LIB.openWork; LIB.openWork = async (id, sorma) => { const r = await oac(id, sorma); if (LIB.currentId() === id) { (EK[id] = EK[id] || {}).a = Date.now(); ekK() } return r };
  window.proArayuz = { kutuphane, resim, menu, kaydet, EK, tazele };
})();
