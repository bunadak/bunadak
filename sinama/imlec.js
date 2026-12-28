/* İMLEÇ PANELİ — görünüm DEĞİL, GERÇEKTEN ÇALIŞMA testi.
   Her kart tıklanır; imlecin gerçekten değiştiği, ayarın kaydedildiği ve
   yeniden açılışta korunduğu doğrulanır. */
const { chromium } = require('playwright');
const PORT=process.argv[2]||'8931';
let ok=0,bad=0; const chk=(n,c,d)=>{if(c){ok++;console.log('  ✓ '+n)}else{bad++;console.log('  ✗ '+n+' → '+d)}};
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--no-sandbox']});
  const p=await b.newPage({viewport:{width:1500,height:1000},deviceScaleFactor:1});
  const errs=[]; p.on('pageerror',e=>errs.push(String(e).slice(0,200)));
  await p.goto('http://127.0.0.1:'+PORT+'/index.html'); await p.waitForTimeout(5600);
  const ayarAc=async()=>{
    await p.evaluate(()=>{ if(!document.querySelector('dialog[open]'))document.getElementById('setBtn').click() });
    await p.waitForTimeout(700);
    await p.evaluate(()=>{ const t=[...document.querySelectorAll('button,[role=tab],.stab,.set-tab')]
      .find(e=>/Uygulama Ayarl/.test(e.textContent||'')); if(t)t.click() });
    await p.waitForTimeout(600);
  };
  await ayarAc();

  /* --- panel kuruldu mu --- */
  const yapi = await p.evaluate(()=>({
    grid:!!document.getElementById('oCurFig'),
    sekme:[...document.querySelectorAll('.pcur-chip')].map(e=>e.textContent.trim()),
    onizleme:!!document.getElementById('proCurPrev'),
    boyut:!!document.getElementById('oCurSize')
  }));
  chk('figür ızgarası var', yapi.grid, JSON.stringify(yapi));
  chk('kategori sekmeleri: Tümü · Temel · Sanat Kalemleri · Dokular & Araçlar',
    JSON.stringify(yapi.sekme)===JSON.stringify(['Tümü','Temel','Sanat Kalemleri','Dokular & Araçlar']),
    JSON.stringify(yapi.sekme));
  chk('canlı önizleme ve boyut kaydırağı var', yapi.onizleme&&yapi.boyut, JSON.stringify(yapi));

  /* --- sekmeler gerçekten süzüyor mu, toplam 18 kart --- */
  const sayim = await p.evaluate(async ()=>{
    const out={};
    for(const g of ['hepsi','temel','sanat','doku']){
      document.querySelector('.pcur-chip[data-g='+g+']').click();
      await new Promise(r=>setTimeout(r,160));
      out[g]=document.querySelectorAll('#oCurFig .pcur-card').length;
    }
    document.querySelector('.pcur-chip[data-g=hepsi]').click();
    await new Promise(r=>setTimeout(r,160));
    return out;
  });
  chk('Tümü 18 kart gösteriyor', sayim.hepsi===18, JSON.stringify(sayim));
  chk('gruplar süzüyor ve toplamları tutuyor',
    sayim.temel+sayim.sanat+sayim.doku===18, JSON.stringify(sayim));

  /* --- HER FİGÜR GERÇEKTEN UYGULANIYOR MU --- */
  const figler = await p.evaluate(()=>[...document.querySelectorAll('#oCurFig .pcur-card')].map(e=>e.dataset.v));
  chk('18 figür listelendi', figler.length===18, JSON.stringify(figler.length));
  const sonuc = await p.evaluate(async (figler)=>{
    const out=[];
    const imlecOku=()=>{
      /* uygulama imleci canvas/stage üzerinde CSS cursor olarak kurar */
      const st=document.getElementById('stage')||document.body;
      return (st.style.cursor||getComputedStyle(st).cursor||'').slice(0,60);
    };
    for(const f of figler){
      document.querySelector('#oCurFig .pcur-card[data-v="'+f+'"]').click();
      await new Promise(r=>setTimeout(r,180));
      /* Izgara tıklamadan sonra yeniden kuruluyor: eski düğüm koparılmış
         olur, ona bakmak yanlış sonuç verir. Kartı YENİDEN sorguluyoruz. */
      const kart=document.querySelector('#oCurFig .pcur-card[data-v="'+f+'"]');
      let kayit=null; try{ kayit=JSON.parse(localStorage.getItem('notis_cursor_opts')||'{}').fig }catch(_){}
      out.push({f, aktif:!!(kart&&kart.classList.contains('on')), kayit,
        rozet:!!(kart&&kart.querySelector('.pc-badge')), imlec:imlecOku()});
    }
    return out;
  }, figler);
  const kotuSecim = sonuc.filter(x=>!x.aktif||x.kayit!==x.f||!x.rozet);
  chk('her figür tıklanınca SEÇİLİ oluyor, kaydediliyor ve AKTİF rozeti alıyor',
    kotuSecim.length===0, JSON.stringify(kotuSecim.slice(0,3)));

  /* figür değişince imleç GERÇEKTEN değişiyor mu: tuval üstünde ölç */
  /* İmleci ÖLÇMEK için panel kapatılmalı: panel açıkken uygulama tuval
     imlecini kurmuyor, ölçüm hep "default" çıkıyordu. */
  const imlecler = {};
  for(const f of figler){
    await ayarAc();
    await p.evaluate(f=>{ document.querySelector('#oCurFig .pcur-card[data-v="'+f+'"]').click() }, f);
    await p.waitForTimeout(150);
    await p.keyboard.press('Escape'); await p.waitForTimeout(260);
    await p.mouse.move(640,520); await p.waitForTimeout(220);
    /* İmleç #stage'e değil, kök öğedeki --pro-cur değişkenine kurulup
       body.pro-cur sınıfıyla uygulanıyor; doğru yerden okuyoruz. */
    imlecler[f]=await p.evaluate(()=>{
      const v=document.documentElement.style.getPropertyValue('--pro-cur')||'';
      return (document.body.classList.contains('pro-cur')?v:'');
    });
  }
  const urlOlan=Object.keys(imlecler).filter(f=>f!=='off'&&/^url\(/.test(imlecler[f]));
  chk('figür seçimi imleci GERÇEKTEN kuruyor (17 figürde özel imleç)',
    urlOlan.length===17, JSON.stringify(Object.keys(imlecler).filter(f=>f!=='off'&&!/^url\(/.test(imlecler[f]))));
  chk('her figür FARKLI bir imleç üretiyor',
    new Set(urlOlan.map(f=>imlecler[f])).size===urlOlan.length,
    'benzersiz: '+new Set(urlOlan.map(f=>imlecler[f])).size+'/'+urlOlan.length);
  chk('“Kapalı” sistem imlecini bırakıyor', !/^url\(/.test(imlecler['off']||''), String(imlecler['off']).slice(0,40));

  /* --- boyut kaydırağı --- */
  const boyut = await p.evaluate(async ()=>{
    const r=document.getElementById('oCurSize'); if(!r)return {yok:true};
    const once=JSON.parse(localStorage.getItem('notis_cursor_opts')||'{}').size;
    r.value=48; r.dispatchEvent(new Event('input',{bubbles:true}));
    await new Promise(z=>setTimeout(z,220));
    const sonra=JSON.parse(localStorage.getItem('notis_cursor_opts')||'{}').size;
    const et=document.getElementById('oCurSizeOut');
    r.value=20; r.dispatchEvent(new Event('input',{bubbles:true}));
    await new Promise(z=>setTimeout(z,220));
    return {once, sonra, etiket:(et&&et.textContent||'').trim(),
      geri:JSON.parse(localStorage.getItem('notis_cursor_opts')||'{}').size};
  });
  chk('boyut kaydırağı ayarı değiştirip kaydediyor', boyut.sonra===48&&boyut.geri===20, JSON.stringify(boyut));
  chk('fabrika boyutu ÖNERİLEN olarak işaretli', /ÖNERİLEN/.test(boyut.etiket||''), JSON.stringify(boyut));

  /* --- kalıcılık: yeniden yükle --- */
  await p.evaluate(()=>{ document.querySelector('#oCurFig .pcur-card[data-v="brush"]').click() });
  await p.waitForTimeout(300);
  await p.reload(); await p.waitForTimeout(5600);
  await ayarAc();
  const kal = await p.evaluate(()=>({
    secili:(document.querySelector('#oCurFig .pcur-card.on')||{}).dataset,
    grup:(document.querySelector('.pcur-chip.on')||{}).dataset
  }));
  chk('seçim yeniden açılışta korunuyor (Fırça)', kal.secili&&kal.secili.v==='brush', JSON.stringify(kal));
  chk('panel seçili figürün grubunda açılıyor', kal.grup&&kal.grup.g==='sanat', JSON.stringify(kal));

  chk('sayfa hatası yok', errs.length===0, errs.join(' | '));
  console.log('\n  '+ok+' geçti, '+bad+' kaldı');
  await p.close(); await b.close(); process.exit(bad?1:0);
})();
