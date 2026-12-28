/* KALEM SÖZLEŞMESİ — v4.9.2 temeli + ölçek bağımsızlığı
   Kullanıcının kararı: kalemle ilgili her şey v4.9.2'deki gibi olacak;
   TEK fark, akıllı kalemin çizim alanındaki kabiliyetinin PDF'lerde
   (yani yakınlaştırılmış görünümlerde) de aynı olması. */
const { chromium } = require('playwright');
const PORT=process.argv[2]||'8931';
let ok=0,bad=0; const chk=(n,c,d)=>{if(c){ok++;console.log('  ✓ '+n)}else{bad++;console.log('  ✗ '+n+' → '+d)}};
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--no-sandbox']});
  const p=await b.newPage({viewport:{width:1340,height:880},deviceScaleFactor:1});
  const errs=[]; p.on('pageerror',e=>errs.push(String(e).slice(0,200)));
  await p.goto('http://127.0.0.1:'+PORT+'/index.html'); await p.waitForTimeout(5600);
  const cdp=await p.context().newCDPSession(p);
  const ev=(t,x,y)=>cdp.send('Input.dispatchMouseEvent',
    {type:t,x,y,button:'left',buttons:t==='mouseReleased'?0:1,clickCount:1,pointerType:'pen',force:.65});

  /* ---------- 1) v4.9.2 VARSAYILANLARI ---------- */
  const v = await p.evaluate(()=>({
    hlUnder:S.hlUnder, hlColor:S.hlColor, inkQ:S.inkQ, proPens:S.proPens,
    livingInk:S.livingInk, penDNA:S.penDNA, smartSnap:S.smartSnap,
    hb:typeof hlAltKarisim, sira:cizimSirasi.toString().replace(/\s+/g,' ').slice(0,80)
  }));
  chk('fosforlu "yazının altında" varsayılan AÇIK (v4.9.2)', v.hlUnder===true, JSON.stringify(v));
  chk('fosforlu rengi v4.9.2 varsayılanında', v.hlColor==='#FFE066', JSON.stringify(v));
  /* FOSFORLU, v4.9.2'DEN KASTEN AYRILAN TEK YER — kullanıcının açık isteği:
     "yüklediğim fotonun üzerinde fosforlu kalemi kullanamıyorum". v4.9.2'de
     işaretli vurgu listenin EN DİBİNE iniyordu, donuk bir fotoğrafın altında
     tamamen görünmez oluyordu (ölçüldü: piksel farkı 0). Kalem MOTORU yine
     v4.9.2; değişen yalnız vurgunun sırası ve karışım kararı.
     Ayrıntılı kapsama: vurgu.js + vurgu2.js. */
  chk('fosforlu alt-zemin karışımı VAR (fotoğraf üstü düzeltmesi)', v.hb==='function', v.hb);
  /* Dizge kalıbı yerine DAVRANIŞ sınanır: v4.9.2'de işaretli vurgu listenin
     en dibine iner, görseller hiç taşınmaz. */
  const siraMantik = await p.evaluate(()=>{
    const mk=(t,hu)=>({type:t==='image'?'image':'stroke',tool:t==='hl'?'hl':'ball',hu:hu?1:0,points:[{x:0,y:0}]});
    const d=(L)=>cizimSirasi({objects:L}).map(o=>o.type==='image'?'G':(o.hu?'V':'M')).join('');
    return { a:d([mk('image'),mk('ball'),mk('hl',1)]),
             b:d([mk('ball'),mk('hl',1),mk('image')]),
             c:d([mk('ball'),mk('ball')]) };
  });
  chk('vurgu GÖRSELİN ÜSTÜNDE, el yazısının ALTINDA',
    siraMantik.a==='GVM' && siraMantik.b==='VMG' && siraMantik.c==='MM',
    JSON.stringify(siraMantik));

  /* ---------- 2) ÇİZGİ OLUŞTURMA — v4.9.2 DAVRANIŞI ----------
     Ölçüldü: saf dokunuş (hareketsiz bas-bırak) v4.9.2'de de nesne
     oluşturmuyor; en ufak hareketle çizgi doğuyor. Kullanıcı kalem
     davranışının v4.9.2 ile birebir olmasını istedi, bu yüzden burada
     DEĞER YARGISI değil PARİTE sınanıyor. */
  for(const k of ['smart','ball','fountain','pencil','hl','rgb']){
    await p.evaluate(k=>{layer().objects.length=0;setTool(k);redraw()},k);
    await p.waitForTimeout(160);
    const ekr=await p.evaluate(()=>({x:view.x,y:view.y,s:view.s}));
    const tx=Math.round(ekr.x+420*ekr.s), ty=Math.round(ekr.y+430*ekr.s);
    await ev('mousePressed',tx,ty); await p.waitForTimeout(60); await ev('mouseReleased',tx,ty);
    await p.waitForTimeout(360);
    const dokunus=await p.evaluate(()=>layer().objects.length);
    await p.evaluate(()=>{layer().objects.length=0;redraw()});
    await ev('mousePressed',tx,ty);
    for(let i=1;i<=4;i++)await ev('mouseMoved',tx+i*2,ty+i);
    await ev('mouseReleased',tx+8,ty+4);
    await p.waitForTimeout(400);
    const hareket=await p.evaluate(()=>{
      const o=layer().objects.at(-1);
      return {n:layer().objects.length, np:o&&o.points?o.points.length:0, t:o&&o.tool};
    });
    chk('en ufak hareketle çizgi oluşuyor · '+k,
      hareket.n===1 && hareket.np>1 && hareket.t===k, JSON.stringify({dokunus,hareket}));
  }

  /* ---------- 3) ÖLÇEK BAĞIMSIZLIĞI (tek yeni davranış) ---------- */
  const mk=()=>{let s=4242;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}};
  const yol=(()=>{const r=mk(),a=[];
    for(let i=0;i<=90;i++){const t=i/90;a.push({x:260+t*620,y:380+Math.sin(t*5.4)*70+(r()-.5)*3.0})}
    return a})();
  const olcVer=async(z)=>{
    await p.evaluate(zz=>{layer().objects.length=0;setTool('smart');view.x=0;view.y=0;view.s=zz;redraw()},z);
    await p.waitForTimeout(280);
    await ev('mousePressed',Math.round(yol[0].x),Math.round(yol[0].y));
    for(let i=1;i<yol.length;i++)await ev('mouseMoved',Math.round(yol[i].x),Math.round(yol[i].y));
    await ev('mouseReleased',Math.round(yol.at(-1).x),Math.round(yol.at(-1).y));
    await p.waitForTimeout(460);
    return p.evaluate(()=>{
      const o=layer().objects.at(-1); if(!o||!o.points)return null;
      const P=o.points; let L=0;
      for(let i=1;i<P.length;i++)L+=Math.hypot(P[i].x-P[i-1].x,P[i].y-P[i-1].y);
      let s2=0,n=0;
      for(let i=2;i<P.length;i++){
        const a1=Math.atan2(P[i-1].y-P[i-2].y,P[i-1].x-P[i-2].x);
        const a2=Math.atan2(P[i].y-P[i-1].y,P[i].x-P[i-1].x);
        let d=a2-a1; while(d>Math.PI)d-=2*Math.PI; while(d<-Math.PI)d+=2*Math.PI; s2+=d*d;n++;
      }
      return {nokta:P.length, yogunluk:+(P.length/(L*view.s)).toFixed(3),
        titresim:+Math.sqrt(s2/n).toFixed(4)};
    });
  };
  const taban = await olcVer(1.0);
  for(const z of [0.6,1.287,2.0,3.0]){
    const r = await olcVer(z);
    chk('ölçek '+z+': kalem %100 ile AYNI karakterde',
      Math.abs(r.yogunluk-taban.yogunluk)<0.02 && Math.abs(r.nokta-taban.nokta)<=4,
      JSON.stringify({taban,bu:r}));
  }

  /* ---------- 4) PDF SAYFASINDA DA AYNI ---------- */
  const pdfSonuc = await (async()=>{
    await p.evaluate(async ()=>{
      doc.pages[0].infinite=false; layer().objects.length=0;
      const c=document.createElement('canvas'); c.width=1000;c.height=1414;
      const g=c.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,1000,1414);
      const im=new Image(); im.src=c.toDataURL('image/png');
      await new Promise(z=>{im.onload=z;im.onerror=z});
      doc.pages[0].bg=im.src; doc.pages[0].bgImg=im; doc.pages[0].bgW=1000; doc.pages[0].pdfI=1;
      invalidateLayout(); fit(); setTool('smart'); redraw();
      await new Promise(z=>setTimeout(z,420));
    });
    await ev('mousePressed',Math.round(yol[0].x),Math.round(yol[0].y));
    for(let i=1;i<yol.length;i++)await ev('mouseMoved',Math.round(yol[i].x),Math.round(yol[i].y));
    await ev('mouseReleased',Math.round(yol.at(-1).x),Math.round(yol.at(-1).y));
    await p.waitForTimeout(460);
    return p.evaluate(()=>{
      const o=layer().objects.at(-1); const P=o.points; let L=0;
      for(let i=1;i<P.length;i++)L+=Math.hypot(P[i].x-P[i-1].x,P[i].y-P[i-1].y);
      return {olcek:+view.s.toFixed(3), nokta:P.length, yogunluk:+(P.length/(L*view.s)).toFixed(3)};
    });
  })();
  chk('PDF sayfasında (kendi açılış ölçeğinde) kalem tahtayla AYNI',
    Math.abs(pdfSonuc.yogunluk-taban.yogunluk)<0.02, JSON.stringify({taban,pdf:pdfSonuc}));

  /* ---------- 5) SONRADAN EKLENEN GÖRSEL ÜSTTE KALIR ---------- */
  const sira = await p.evaluate(async ()=>{
    layer().objects.length=0;
    layer().objects.push({type:'stroke',tool:'ball',color:'#D92D20',size:26,opacity:1,
      points:[{x:200,y:400,p:.9},{x:700,y:400,p:.9}]});
    redraw(); await new Promise(z=>setTimeout(z,240));
    const g=cv.getContext('2d',{willReadFrequently:true});
    const bak=()=>{const d=g.getImageData(Math.round((view.x+450*view.s)*DPR),
      Math.round((view.y+400*view.s)*DPR),1,1).data; return [d[0],d[1],d[2]]};
    const once=bak();
    const c=document.createElement('canvas'); c.width=420;c.height=220;
    const gg=c.getContext('2d'); gg.fillStyle='#1E2A4A'; gg.fillRect(0,0,420,220);
    const im=new Image(); im.src=c.toDataURL('image/png');
    await new Promise(z=>{im.onload=z;im.onerror=z});
    layer().objects.push({type:'image',x:240,y:300,w:420,h:220,rot:0,src:im.src,_img:im,opacity:1});
    redraw(); await new Promise(z=>setTimeout(z,300));
    return {once, sonra:bak()};
  });
  chk('sonradan eklenen fotoğraf çizimin ÜSTÜNÜ örtüyor',
    Math.max(...[0,1,2].map(i=>Math.abs(sira.sonra[i]-[30,42,74][i])))<20, JSON.stringify(sira));

  chk('sayfa hatası yok', errs.length===0, errs.join(' | '));
  console.log('\n  '+ok+' geçti, '+bad+' kaldı');
  await cdp.detach(); await p.close(); await b.close(); process.exit(bad?1:0);
})();
