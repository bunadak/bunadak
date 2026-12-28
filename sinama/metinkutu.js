/* METİN KUTUSU GÖRÜNÜR ALANDA KALIYOR MU — gerçek yazma ile */
const { chromium } = require('playwright');
const PORT=process.argv[2]||'8931';
let ok=0,bad=0; const chk=(n,c,d)=>{if(c){ok++;console.log('  ✓ '+n)}else{bad++;console.log('  ✗ '+n+' → '+d)}};
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--no-sandbox']});
  const p=await b.newPage({viewport:{width:1340,height:880},deviceScaleFactor:1});
  const errs=[]; p.on('pageerror',e=>errs.push(String(e).slice(0,200)));
  await p.goto('http://127.0.0.1:'+PORT+'/index.html'); await p.waitForTimeout(5600);

  const dene=async(ad, oranX, oranY, metin)=>{
    await p.evaluate(({oranX,oranY})=>{
      try{ if(typeof closeTextEditor==='function')closeTextEditor() }catch(_){}
      const r=stage.getBoundingClientRect();
      setTool('text');
      openTextEditor({x:(r.width*oranX-view.x)/view.s, y:(r.height*oranY-view.y)/view.s});
    },{oranX,oranY});
    await p.waitForTimeout(300);
    /* GERÇEK yazma: tuş tuş */
    await p.keyboard.type(metin, {delay:4});
    await p.waitForTimeout(420);
    const q=await p.evaluate(()=>{
      const te=document.getElementById('textEdit');
      const r=stage.getBoundingClientRect(), ins=viewInset(), z=te.getBoundingClientRect();
      return { sagTasma:Math.round(z.right-(r.right-ins.r)), solTasma:Math.round((r.left+ins.l)-z.left),
        altTasma:Math.round(z.bottom-r.bottom), ustTasma:Math.round((r.top+ins.t)-z.top),
        en:Math.round(z.width), alan:Math.round(r.width-ins.l-ins.r),
        yuksek:Math.round(z.height), alanY:Math.round(r.height-ins.t),
        kirpik:te.scrollWidth>te.clientWidth+2 };
    });
    chk(ad+': sağa taşmıyor', q.sagTasma<=0, JSON.stringify(q));
    chk(ad+': sola taşmıyor', q.solTasma<=0, JSON.stringify(q));
    /* Kutu çalışma alanından UZUNSA üst ve alt aynı anda sağlanamaz;
       o durumda imlecin bulunduğu ALT kenarın görünmesi şarttır. */
    chk(ad+': alta taşmıyor (imlecin olduğu kenar görünür)', q.altTasma<=2, JSON.stringify(q));
    chk(ad+': kutu sığıyorsa üste de taşmıyor',
      q.yuksek>q.alanY || q.ustTasma<=0, JSON.stringify(q));
    chk(ad+': yazı kutu içinde kırpılmıyor', !q.kirpik, JSON.stringify(q));
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  };

  await dene('sonsuz tahta · sağ kenarda', 0.80, 0.18, 'efwergwrgrevgregreagaregergaergaerg');
  await dene('sonsuz tahta · alt kenarda', 0.50, 0.92, 'alt kenarda yazilan uzun bir satir daha');
  await dene('sonsuz tahta · ÇOK uzun satır', 0.70, 0.40,
    'bu satir calisma alaninin tamamindan daha uzun olmali ki kutu alandan genis kalsin ve bas gorunsun');

  /* belge kipinde de aynı */
  await p.evaluate(()=>{ doc.pages[0].infinite=false; invalidateLayout(); fit(); redraw() });
  await p.waitForTimeout(400);
  await dene('belge kipi · sağ kenarda', 0.82, 0.25, 'belge kipinde de tasma olmamali kesinlikle');

  /* ---------- KAYDEDİLEN METİN: gördüğünle aynı mı, taşıyor mu ---------- */
  await p.evaluate(()=>{ doc.pages[0].infinite=true; layer().objects.length=0; invalidateLayout(); fit(); redraw() });
  await p.waitForTimeout(400);
  /* Çalışma alanından KESİNLİKLE uzun olacak kadar metin (fotoğraftaki
     gibi: tek nefeste yazılmış, boşluksuz uzun bir dizi). */
  const uzun='gregregergregergregre'+'eeeeerge'.repeat(60);
  await p.evaluate(()=>{ const r=stage.getBoundingClientRect(); setTool('text');
    openTextEditor({x:(r.width*0.20-view.x)/view.s, y:(r.height*0.25-view.y)/view.s}) });
  await p.waitForTimeout(300);
  await p.keyboard.type(uzun,{delay:2});
  await p.waitForTimeout(500);
  const ekranda = await p.evaluate(()=>{
    const te=document.getElementById('textEdit');
    /* Satır yüksekliği 'normal' olabiliyor, parseFloat NaN veriyordu.
       Tek satırlık yüksekliği ÖLÇEREK buluyoruz: değeri geçici boşaltıp
       kutunun doğal yüksekliğini okuyoruz. */
    const tam=te.scrollHeight, deger=te.value;
    te.value='x'; te.style.height='0px'; const bir=te.scrollHeight;
    te.value=deger; te.style.height='0px'; te.style.height=te.scrollHeight+'px';
    return {satir:Math.max(1,Math.round(tam/Math.max(1,bir))), bir, tam,
      en:Math.round(te.getBoundingClientRect().width)};
  });
  await p.keyboard.press('Control+Enter');     // metni kaydet
  await p.waitForTimeout(500);
  const kayit = await p.evaluate(()=>{
    const o=layer().objects.find(x=>x.type==='text');
    if(!o)return {yok:true};
    const r=stage.getBoundingClientRect(), ins=viewInset();
    const b=bboxOf(o);
    return { satir:o.text.split('\n').length, uzunluk:o.text.length,
      enBelge:Math.round(b.x1-b.x0), enEkran:Math.round((b.x1-b.x0)*view.s),
      alan:Math.round(r.width-ins.l-ins.r) };
  });
  chk('uzun metin KAYDEDİLİRKEN satırlara bölündü', kayit.satir>1, JSON.stringify(kayit));
  chk('kaydedilen metin çalışma alanından geniş DEĞİL',
    kayit.enEkran<=kayit.alan, JSON.stringify(kayit));
  chk('gördüğün satır sayısı ile kaydedilen aynı (±1)',
    Math.abs(kayit.satir-ekranda.satir)<=1, JSON.stringify({ekranda,kayit}));
  chk('metnin tamamı korundu (harf kaybı yok)',
    kayit.uzunluk>=uzun.length, JSON.stringify({girilen:uzun.length,kayit:kayit.uzunluk}));

  chk('sayfa hatası yok', errs.length===0, errs.join(' | '));
  console.log('\n  '+ok+' geçti, '+bad+' kaldı');
  await p.close(); await b.close(); process.exit(bad?1:0);
})();
