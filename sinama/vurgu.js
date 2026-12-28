/* FOSFORLU KALEM — YÜKLENEN FOTOĞRAFIN ÜZERİNDE
   Kullanıcı: "yüklediğim fotonun üzerinde fosforlu kalemi kullanamıyorum".
   Kusur BİREBİR üretilir: gerçek bir görsel nesnesi eklenir, üzerine
   fosforluyla çizilir, EKRAN PİKSELİ ölçülür.
   NOT: her ölçüm noktasının KANVAS İÇİNDE olduğu ayrıca doğrulanır —
   kanvas dışı okuma [0,0,0] döner ve sahte yeşil üretir. */
const { chromium } = require('playwright');
const PORT=process.argv[2]||'8931';
let ok=0,bad=0; const chk=(n,c,d)=>{if(c){ok++;console.log('  ✓ '+n)}else{bad++;console.log('  ✗ '+n+' → '+d)}};
const D=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2]);
const PAR=a=>(a[0]+a[1]+a[2])/3;
/* Fotoğraf belge (0,0)-(400,300) aralığına konur: görünür alanın tam içinde. */
const FX=0, FY=0, FW=400, FH=300;
const VY=150;          // vurgu çizgisinin y'si
const OLC=[200,VY];    // vurgunun ortası
const DIS=[200,260];   // aynı fotoğraf, vurgusuz yer

(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--no-sandbox']});
  const p=await b.newPage({viewport:{width:1340,height:880},deviceScaleFactor:1});
  const errs=[]; p.on('pageerror',e=>errs.push(String(e).slice(0,200)));
  await p.goto('http://127.0.0.1:'+PORT+'/index.html'); await p.waitForTimeout(5600);
  const cdp=await p.context().newCDPSession(p);
  const ev=(t,x,y)=>cdp.send('Input.dispatchMouseEvent',
    {type:t,x,y,button:'left',buttons:t==='mouseReleased'?0:1,clickCount:1,pointerType:'pen',force:.65});
  const E=async(dx,dy)=>p.evaluate(([x,y])=>[Math.round(view.x+x*view.s),Math.round(view.y+y*view.s)],[dx,dy]);
  const PIX=async(dx,dy)=>p.evaluate(([x,y])=>{
    const sx=Math.round((view.x+x*view.s)*DPR), sy=Math.round((view.y+y*view.s)*DPR);
    if(sx<0||sy<0||sx>=cv.width||sy>=cv.height)return null;      // kanvas dışı → sahte veri yok
    const d=cv.getContext('2d').getImageData(sx,sy,1,1).data; return [d[0],d[1],d[2]];
  },[dx,dy]);

  async function foto(renk){
    return p.evaluate(async([renk,FX,FY,FW,FH])=>{
      layer().objects.length=0;
      const c=document.createElement('canvas'); c.width=FW; c.height=FH;
      const g=c.getContext('2d'); g.fillStyle=renk; g.fillRect(0,0,FW,FH);
      const url=c.toDataURL('image/png');
      const im=new Image(); im.src=url;
      await new Promise(r=>{ if(im.complete)r(); else im.onload=r; });
      layer().objects.push({type:'image',x:FX,y:FY,w:FW,h:FH,rot:0,src:url,_img:im,opacity:1});
      redraw(); return true;
    },[renk,FX,FY,FW,FH]);
  }
  async function ciz(arac,y,x0,x1){
    await p.evaluate(a=>{setTool(a);redraw()},arac); await p.waitForTimeout(200);
    const [sx0,sy0]=await E(x0,y), [sx1]=await E(x1,y);
    await ev('mousePressed',sx0,sy0);
    const N=26; for(let i=1;i<=N;i++) await ev('mouseMoved',Math.round(sx0+(sx1-sx0)*i/N),sy0);
    await ev('mouseReleased',sx1,sy0);
    await p.waitForTimeout(500);
  }

  /* --- 0) ölçüm noktaları gerçekten kanvasın içinde mi? --- */
  await foto('#F2F2F2');
  const g0=await PIX(OLC[0],OLC[1]), g1=await PIX(DIS[0],DIS[1]);
  chk('ölçüm noktaları kanvas içinde (sahte veri yok)', g0!==null&&g1!==null, JSON.stringify([g0,g1]));
  chk('her iki nokta da FOTOĞRAFIN üzerinde', g0&&g1&&D(g0,[242,242,242])<12&&D(g1,[242,242,242])<12,
      JSON.stringify([g0,g1]));

  console.log('\n--- 1) AÇIK FOTOĞRAF ÜZERİNDE ---');
  await ciz('hl',VY,40,360);
  const ac1=await PIX(OLC[0],OLC[1]), acDis=await PIX(DIS[0],DIS[1]);
  const n1=await p.evaluate(()=>layer().objects.filter(o=>o.tool==='hl').length);
  console.log('  vurgulu='+JSON.stringify(ac1)+'  vurgusuz='+JSON.stringify(acDis)+'  hl nesne='+n1);
  chk('açık fotoğrafta vurgu çizgisi oluşuyor', n1===1, 'hl='+n1);
  chk('açık fotoğrafta vurgu GÖRÜNÜYOR (fark ≥ 40)', ac1&&acDis&&D(ac1,acDis)>=40,
      'fark='+(ac1&&acDis?D(ac1,acDis):'?')+' '+JSON.stringify([ac1,acDis]));
  chk('açık fotoğrafta vurgu SARI yönünde (mavi kanal düşüyor)', ac1&&acDis&&ac1[2]<acDis[2]-25,
      JSON.stringify([ac1,acDis]));

  console.log('\n--- 2) KOYU FOTOĞRAF ÜZERİNDE ---');
  await foto('#2B3A5C');
  await ciz('hl',VY,40,360);
  const ko1=await PIX(OLC[0],OLC[1]), koDis=await PIX(DIS[0],DIS[1]);
  const n2=await p.evaluate(()=>layer().objects.filter(o=>o.tool==='hl').length);
  console.log('  vurgulu='+JSON.stringify(ko1)+'  vurgusuz='+JSON.stringify(koDis)+'  hl nesne='+n2);
  chk('koyu fotoğrafta vurgu çizgisi oluşuyor', n2===1, 'hl='+n2);
  chk('koyu fotoğrafta vurgu GÖRÜNÜYOR (fark ≥ 40)', ko1&&koDis&&D(ko1,koDis)>=40,
      'fark='+(ko1&&koDis?D(ko1,koDis):'?')+' '+JSON.stringify([ko1,koDis]));
  chk('koyu fotoğrafta vurgu AYDINLATIYOR (karartmıyor)', ko1&&koDis&&PAR(ko1)>PAR(koDis)+20,
      'vurgulu='+(ko1?PAR(ko1).toFixed(1):'?')+' vurgusuz='+(koDis?PAR(koDis).toFixed(1):'?'));

  console.log('\n--- 3) ÇİZİM SIRASI (v4.10.0 kusuru geri gelmesin) ---');
  const sira=await p.evaluate(()=>{
    const mk=(t,hu)=>({type:t==='image'?'image':'stroke',tool:t==='hl'?'hl':'ball',hu:hu?1:0,points:[{x:0,y:0}]});
    const d=(L)=>cizimSirasi({objects:L}).map(o=>o.type==='image'?'G':(o.hu?'V':'M')).join('');
    return { a:d([mk('image'),mk('ball'),mk('hl',1)]),
             b:d([mk('ball'),mk('hl',1),mk('image')]),
             c:d([mk('image'),mk('ball'),mk('hl',1),mk('image'),mk('ball')]),
             d:d([mk('ball'),mk('ball')]),
             e:d([mk('hl',1),mk('ball')]) };
  });
  console.log('  '+JSON.stringify(sira));
  chk('vurgu fotoğrafın ÜSTÜNDE, kalemin ALTINDA', sira.a==='GVM', sira.a);
  chk('sonradan eklenen fotoğraf EN ÜSTTE kalıyor', sira.b==='VMG', sira.b);
  chk('çok fotoğraflı sayfada her vurgu kendi fotoğrafının üstünde', sira.c==='GVMGM', sira.c);
  chk('vurgusuz katmanda sıra hiç değişmiyor', sira.d==='MM', sira.d);
  chk('fotoğrafsız sayfada vurgu yine kalemin altında', sira.e==='VM', sira.e);

  console.log('\n--- 4) EL YAZISININ ALTINDA KALMA KORUNUYOR ---');
  await p.evaluate(()=>{layer().objects.length=0;redraw()});
  await ciz('ball',VY,40,360);
  const mur=await PIX(OLC[0],OLC[1]);
  await ciz('hl',VY,40,360);
  const mur2=await PIX(OLC[0],OLC[1]);
  console.log('  mürekkep tek başına='+JSON.stringify(mur)+'  vurgu eklenince='+JSON.stringify(mur2));
  chk('vurgu el yazısının ALTINA giriyor (mürekkep korunuyor)', mur&&mur2&&D(mur,mur2)<=45,
      'fark='+(mur&&mur2?D(mur,mur2):'?')+' '+JSON.stringify([mur,mur2]));

  chk('sayfa hatası yok', errs.length===0, errs.join(' | '));
  console.log('\n  '+ok+' geçti, '+bad+' kaldı');
  await p.close(); await b.close(); process.exit(bad?1:0);
})();
