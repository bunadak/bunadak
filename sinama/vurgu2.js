/* FOSFORLU — DIŞA AKTARIM, KAYIT, HİSTEREZİS, SEÇİM, GERİ AL, MALİYET
   Ekranda doğru olması yetmez: PNG/PDF/SVG, küçük resim, kayıt
   gidiş-dönüşü ve seçim de aynı sonucu vermeli. */
const { chromium } = require('playwright');
const PORT=process.argv[2]||'8931';
let ok=0,bad=0; const chk=(n,c,d)=>{if(c){ok++;console.log('  ✓ '+n)}else{bad++;console.log('  ✗ '+n+' → '+d)}};
const D=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2]);
const PAR=a=>(a[0]+a[1]+a[2])/3;

(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--no-sandbox']});
  const p=await b.newPage({viewport:{width:1340,height:880},deviceScaleFactor:1});
  const errs=[]; p.on('pageerror',e=>errs.push(String(e).slice(0,200)));
  await p.goto('http://127.0.0.1:'+PORT+'/index.html'); await p.waitForTimeout(5600);
  const cdp=await p.context().newCDPSession(p);
  const ev=(t,x,y)=>cdp.send('Input.dispatchMouseEvent',
    {type:t,x,y,button:'left',buttons:t==='mouseReleased'?0:1,clickCount:1,pointerType:'pen',force:.65});
  const E=async(dx,dy)=>p.evaluate(([x,y])=>[Math.round(view.x+x*view.s),Math.round(view.y+y*view.s)],[dx,dy]);
  /* Kanvas DIŞI okuma [0,0,0] döner ve sahte yeşil üretir; null dönüp
     testin kendisi tarafından yakalanır. */
  const PIX=async(dx,dy)=>p.evaluate(([x,y])=>{
    const sx=Math.round((view.x+x*view.s)*DPR), sy=Math.round((view.y+y*view.s)*DPR);
    if(sx<0||sy<0||sx>=cv.width||sy>=cv.height)return null;
    const d=cv.getContext('2d').getImageData(sx,sy,1,1).data; return [d[0],d[1],d[2]];
  },[dx,dy]);
  async function ciz(arac,y,x0,x1,boy){
    /* setTool, S.applyDefaults açıkken penSize'ı kendi varsayılanıyla EZER;
       bu yüzden boyut setTool'dan SONRA uygulanır. */
    await p.evaluate(([a,boy])=>{setTool(a);if(boy)penSize=boy;redraw()},[arac,boy||0]);
    await p.waitForTimeout(200);
    const [sx0,sy0]=await E(x0,y), [sx1]=await E(x1,y);
    await ev('mousePressed',sx0,sy0);
    for(let i=1;i<=26;i++) await ev('mouseMoved',Math.round(sx0+(sx1-sx0)*i/26),sy0);
    await ev('mouseReleased',sx1,sy0); await p.waitForTimeout(500);
  }
  async function foto(renk,x,y,w,h){
    return p.evaluate(async([renk,x,y,w,h])=>{
      const c=document.createElement('canvas'); c.width=w; c.height=h;
      const g=c.getContext('2d'); g.fillStyle=renk; g.fillRect(0,0,w,h);
      const url=c.toDataURL('image/png');
      const im=new Image(); im.src=url;
      await new Promise(r=>{ if(im.complete)r(); else im.onload=r; });
      layer().objects.push({type:'image',x,y,w,h,rot:0,src:url,_img:im,opacity:1});
      redraw(); return true;
    },[renk,x,y,w,h]);
  }

  console.log('\n--- 1) DIŞA AKTARIM (PNG/PDF yolu) — koyu fotoğraf ---');
  await p.evaluate(()=>{layer().objects.length=0;redraw()});
  await foto('#2B3A5C',0,0,400,300);
  await ciz('hl',150,40,360);
  const dis=await p.evaluate(async()=>{
    /* renderPageTo PNG ve PDF'in ikisinin de kullandığı yol */
    const pg=page(), sc=2;
    const c=document.createElement('canvas'); c.width=pg.w*sc; c.height=pg.h*sc;
    renderPageTo(c,pg,sc);
    const g=c.getContext('2d');
    const rd=(x,y)=>{const d=g.getImageData(Math.round(x*sc),Math.round(y*sc),1,1).data;return[d[0],d[1],d[2]]};
    return {vurgulu:rd(200,150), vurgusuz:rd(200,260), boyut:[c.width,c.height]};
  });
  console.log('  '+JSON.stringify(dis));
  chk('dışa aktarımda vurgu GÖRÜNÜYOR', D(dis.vurgulu,dis.vurgusuz)>=40, JSON.stringify(dis));
  chk('dışa aktarımda vurgu AYDINLATIYOR (ekranla aynı)', PAR(dis.vurgulu)>PAR(dis.vurgusuz)+20,
      PAR(dis.vurgulu).toFixed(1)+' / '+PAR(dis.vurgusuz).toFixed(1));

  console.log('\n--- 2) SVG ---');
  const svg=await p.evaluate(()=>pageToSVG(page()));
  const iS=svg.indexOf('<image'), iP=svg.indexOf('mix-blend-mode');
  chk('SVG koyu zeminde "screen" yazıyor', /mix-blend-mode:screen/.test(svg),
      (svg.match(/mix-blend-mode:[a-z]+/)||['yok'])[0]);
  chk('SVG\'de vurgu GÖRSELDEN SONRA geliyor (üstünde)', iS>=0&&iP>iS, 'image@'+iS+' blend@'+iP);

  console.log('\n--- 3) KAYIT GİDİŞ-DÖNÜŞÜ (hb diske yazılıp geri okunuyor) ---');
  const rt=await p.evaluate(()=>{
    const once=layer().objects.filter(o=>o.tool==='hl')[0];
    const kopya=JSON.parse(JSON.stringify(layer().objects.map(o=>{const q={...o};delete q._img;delete q._bb;return q})));
    const sonra=kopya.filter(o=>o.tool==='hl')[0];
    return {oncekiHb:once&&once.hb, sonrakiHb:sonra&&sonra.hb, huKoru:!!(sonra&&sonra.hu)};
  });
  console.log('  '+JSON.stringify(rt));
  chk('hb kaydediliyor (koyu zemin → screen)', rt.oncekiHb==='screen', String(rt.oncekiHb));
  chk('hb gidiş-dönüşte korunuyor', rt.sonrakiHb===rt.oncekiHb, JSON.stringify(rt));
  chk('hu bayrağı gidiş-dönüşte korunuyor', rt.huKoru===true, JSON.stringify(rt));

  console.log('\n--- 4) HİSTEREZİS: beyaz kâğıt + kalın mürekkep kararı ÇEVİRMEMELİ ---');
  await p.evaluate(()=>{layer().objects.length=0;penSize=28;setTool('ball');redraw()});
  await ciz('ball',150,40,360);           // kalın koyu çizgi
  await p.evaluate(()=>{penSize=28});
  await ciz('hl',150,40,360);             // tam üstünden vurgu
  const h1=await p.evaluate(()=>{const o=layer().objects.filter(x=>x.tool==='hl')[0];return o&&o.hb});
  console.log('  beyaz kâğıt + kalın mürekkep → hb='+h1);
  chk('beyaz kâğıtta karar "multiply" kalıyor', h1==='multiply', String(h1));

  console.log('\n--- 5) HİSTEREZİS ters yön: KOYU TAHTA + açık fotoğraf ---');
  await p.evaluate(()=>{layer().objects.length=0;penSize=24;applyBoard('chalk');redraw()});
  await p.waitForTimeout(300);
  const koyuTahta=await p.evaluate(()=>({board:S.board,bg:boardBg(),tahtaKarar:hlKarisim()}));
  await ciz('hl',150,40,360);             // tahtanın kendi üstünde
  const h2=await p.evaluate(()=>{const o=layer().objects.filter(x=>x.tool==='hl')[0];return o&&o.hb});
  await p.evaluate(()=>{layer().objects.length=0;redraw()});
  await foto('#F2F2F2',0,0,400,300);
  await ciz('hl',150,40,360);             // açık fotoğrafın üstünde
  const h3=await p.evaluate(()=>{const o=layer().objects.filter(x=>x.tool==='hl')[0];return o&&o.hb});
  console.log('  '+JSON.stringify(koyuTahta)+'  tahta üstü hb='+h2+'  açık foto üstü hb='+h3);
  chk('koyu tahtada tahta üstü "screen"', h2==='screen', String(h2));
  chk('koyu tahtada AÇIK fotoğraf üstü "multiply"\'a dönüyor', h3==='multiply', String(h3));
  await p.evaluate(()=>{applyBoard('white');layer().objects.length=0;redraw()});
  await p.waitForTimeout(300);

  console.log('\n--- 6) "YAZININ ALTINDA" KAPALIYKEN ---');
  await p.evaluate(()=>{S.hlUnder=false;layer().objects.length=0;redraw()});
  await foto('#2B3A5C',0,0,400,300);
  await ciz('hl',150,40,360);
  const kapali=await p.evaluate(()=>{
    const o=layer().objects.filter(x=>x.tool==='hl')[0];
    const L=cizimSirasi(layer()).map(q=>q.type==='image'?'G':(q.hu?'V':'M')).join('');
    return {hu:o&&o.hu, sira:L};
  });
  console.log('  '+JSON.stringify(kapali));
  chk('kapalıyken hu işareti konmuyor', !kapali.hu, JSON.stringify(kapali));
  chk('kapalıyken sıra hiç değişmiyor (vurgu en üstte)', kapali.sira==='GM', kapali.sira);
  await p.evaluate(()=>{S.hlUnder=true});

  console.log('\n--- 7) SEÇİM ve GERİ AL ---');
  await p.evaluate(()=>{layer().objects.length=0;redraw()});
  await foto('#2B3A5C',0,0,400,300);
  await ciz('hl',150,40,360);
  const sec=await p.evaluate(()=>{
    const h=topHit({x:200,y:150});
    return {tip:h&&h.type, arac:h&&h.tool};
  });
  chk('vurgu seçilebiliyor (topHit buluyor)', sec.arac==='hl', JSON.stringify(sec));
  const n0=await p.evaluate(()=>layer().objects.length);
  await p.keyboard.press('Control+z'); await p.waitForTimeout(400);
  const n1=await p.evaluate(()=>layer().objects.length);
  await p.keyboard.press('Control+y'); await p.waitForTimeout(400);
  const n2=await p.evaluate(()=>layer().objects.length);
  console.log('  nesne: '+n0+' → geri al '+n1+' → yinele '+n2);
  chk('geri al vurguyu kaldırıyor', n1===n0-1, n0+'→'+n1);
  chk('yinele vurguyu geri getiriyor', n2===n0, n1+'→'+n2);

  console.log('\n--- 8) MALİYET: pointerdown okuması çizimi geciktiriyor mu ---');
  const mal=await p.evaluate(()=>{
    const o=layer().objects.filter(x=>x.tool==='hl')[0]||{points:[{x:200,y:150}]};
    const t0=performance.now();
    for(let i=0;i<50;i++)hlAltKarisim({clientX:400,clientY:400},24);
    const t1=performance.now();
    return {birOkuma:(t1-t0)/50};
  });
  console.log('  bir okuma = '+mal.birOkuma.toFixed(3)+' ms');
  chk('çizgi başına maliyet < 2 ms', mal.birOkuma<2, mal.birOkuma.toFixed(3)+' ms');

  console.log('\n--- 9) FOTOĞRAF + EL YAZISI + VURGU (piksel) ---');
  await p.evaluate(()=>{layer().objects.length=0;redraw()});
  await foto('#2B3A5C',0,0,400,300);
  await ciz('ball',150,120,280,10);        // fotoğrafın üstüne DAR bir yazı
  const y1=await PIX(200,150);
  await ciz('hl',150,40,360,30);           // yazıdan GENİŞ vurgu (40..360)
  const y2=await PIX(200,150), y3=await PIX(340,150);
  console.log('  yazı='+JSON.stringify(y1)+'  vurgudan sonra yazı='+JSON.stringify(y2)+
              '  yalnız vurgu='+JSON.stringify(y3));
  chk('(9) ölçüm noktaları kanvas içinde', y1&&y2&&y3, JSON.stringify([y1,y2,y3]));
  chk('fotoğraf üstündeki el yazısı vurgudan sonra da KORUNUYOR', y1&&y2&&D(y1,y2)<=45,
      'fark='+(y1&&y2?D(y1,y2):'?'));
  chk('fotoğraf üstünde vurgu yazının yanında GÖRÜNÜYOR',
      y3&&PAR(y3)>PAR([43,58,92])+20, (y3?PAR(y3).toFixed(1):'?')+' vs foto 64.3');

  console.log('\n--- 10) PDF/ARKA PLAN GÖRSELİ OLAN SAYFA (belge modu) ---');
  /* Sonsuz TAHTADA sayfa arka planı hiç çizilmez; PDF senaryosu belge
     modunda geçer. Uygulamanın kendi yolundan (yeni sayfa) geçilir ve
     ölçüm noktaları SAYFANIN kendi ölçüsünden hesaplanır. */
  const bgOk=await p.evaluate(async()=>{
    if(boardMode())document.querySelector('#pgAdd').click();
    await new Promise(r=>setTimeout(r,700));
    layer().objects.length=0;
    const pg=page();
    const c=document.createElement('canvas'); c.width=pg.w;c.height=pg.h;
    const g=c.getContext('2d'); g.fillStyle='#22304A'; g.fillRect(0,0,c.width,c.height);
    pg.bg=c.toDataURL('image/png'); pg.bgImg=null; pg._bgLoad=false;
    ensureBg(pg);
    for(let i=0;i<60 && !(pg.bgImg&&pg.bgImg.complete);i++)await new Promise(r=>setTimeout(r,50));
    redraw();
    return {sayfa:cur, toplam:doc.pages.length, yuklu:!!(pg.bgImg&&pg.bgImg.complete&&pg.bgImg.naturalWidth),
            board:boardMode(), w:pg.w, h:pg.h};
  });
  await p.waitForTimeout(500);
  console.log('  '+JSON.stringify(bgOk));
  chk('belge moduna geçildi ve PDF arka planı yüklendi',
      bgOk&&bgOk.yuklu===true&&bgOk.board===false, JSON.stringify(bgOk));
  /* Ölçüm noktaları EKRANIN merkezinden geri çevrilir: böylece kanvas içinde
     olmaları garanti, ve sayfanın gerçekten görünen kısmına düşerler. */
  const M=await p.evaluate(()=>{
    const gx=cv.width/DPR/2, gy=cv.height/DPR/2;
    const dx=(gx-view.x)/view.s, dy=(gy-view.y)/view.s;
    return {MX:Math.round(dx), MY:Math.round(dy), MY2:Math.round(dy+90/view.s),
            view:{x:view.x,y:view.y,s:+view.s.toFixed(3)}};
  });
  console.log('  ölçüm: '+JSON.stringify(M));
  const MX=M.MX, MY=M.MY, MY2=M.MY2;
  const on=await PIX(MX,MY2);
  chk('(10) ölçüm noktası kanvas içinde ve PDF sayfasının üzerinde',
      on&&D(on,[34,48,74])<25, JSON.stringify(on));
  await ciz('hl',MY,Math.round(bgOk.w*0.2),Math.round(bgOk.w*0.8),30);
  const pdfh=await p.evaluate(()=>{const o=layer().objects.filter(x=>x.tool==='hl')[0];return o&&o.hb});
  const pv=await PIX(MX,MY), pd=await PIX(MX,MY2);
  console.log('  hb='+pdfh+'  vurgulu='+JSON.stringify(pv)+'  vurgusuz='+JSON.stringify(pd));
  chk('koyu PDF sayfasında karar "screen"', pdfh==='screen', String(pdfh));
  chk('koyu PDF sayfasında vurgu GÖRÜNÜYOR', pv&&pd&&D(pv,pd)>=40,
      'fark='+(pv&&pd?D(pv,pd):'?'));
  chk('koyu PDF sayfasında vurgu AYDINLATIYOR', pv&&pd&&PAR(pv)>PAR(pd)+20,
      (pv?PAR(pv).toFixed(1):'?')+' / '+(pd?PAR(pd).toFixed(1):'?'));

  chk('sayfa hatası yok', errs.length===0, errs.join(' | '));
  console.log('\n  '+ok+' geçti, '+bad+' kaldı');
  await p.close(); await b.close(); process.exit(bad?1:0);
})();
