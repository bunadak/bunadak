/* "0" KISAYOLU — yakınlaştırma öncesi görünüme dönüyor mu? */
const { chromium } = require('playwright');
const PORT=process.argv[2]||'8931';
let ok=0,bad=0; const chk=(n,c,d)=>{if(c){ok++;console.log('  ✓ '+n)}else{bad++;console.log('  ✗ '+n+' → '+d)}};
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--no-sandbox']});
  const p=await b.newPage({viewport:{width:1340,height:880},deviceScaleFactor:1});
  const errs=[]; p.on('pageerror',e=>errs.push(String(e).slice(0,200)));
  await p.goto('http://127.0.0.1:'+PORT+'/index.html'); await p.waitForTimeout(5600);
  const gor=()=>p.evaluate(()=>({x:+view.x.toFixed(1),y:+view.y.toFixed(1),s:+view.s.toFixed(4)}));
  const yakin=(k,cx,cy)=>p.evaluate(({k,cx,cy})=>{ setZoom(view.s*k,cx,cy) },{k,cx,cy});
  const sifir=async()=>{ await p.keyboard.press('0'); await p.waitForTimeout(420) };
  const esit=(a,c)=>Math.abs(a.x-c.x)<2&&Math.abs(a.y-c.y)<2&&Math.abs(a.s-c.s)<0.002;

  /* --- sonsuz tahtada: biraz içerik, sonra bir köşeye yakınlaş --- */
  await p.evaluate(()=>{
    layer().objects.length=0;
    for(let i=0;i<6;i++)layer().objects.push({type:'stroke',tool:'ball',color:'#101828',size:6,opacity:1,
      points:[{x:200+i*120,y:300+i*60,p:.6},{x:300+i*120,y:380+i*60,p:.6}]});
    redraw();
  });
  await p.waitForTimeout(300);
  /* kullanıcı kendi görünümünü kurar (kaydırır) */
  await p.evaluate(()=>{ view.x=-180; view.y=-90; view.s=1.15; redraw() });
  await p.waitForTimeout(260);
  const baslangic = await gor();

  await yakin(2.6, 1100, 700);                 // sağ alt köşeye yakınlaş
  await p.waitForTimeout(300);
  const yakinHal = await gor();
  chk('yakınlaştırma uygulandı', yakinHal.s>baslangic.s*2, JSON.stringify({baslangic,yakinHal}));

  await sifir();
  const donus = await gor();
  chk('“0” YAKINLAŞTIRMA ÖNCESİ görünüme döndü (ölçek VE konum)',
    esit(donus,baslangic), JSON.stringify({baslangic,donus}));

  /* ikinci kez basınca tam sığdırma yapmalı */
  await sifir();
  const ikinci = await gor();
  chk('ikinci “0” tam sığdırmaya geçiyor', !esit(ikinci,baslangic), JSON.stringify({baslangic,ikinci}));

  /* --- yakınlaştırıp GEZİNİNCE de dönüş noktası korunuyor mu --- */
  await p.evaluate(()=>{ view.x=-40; view.y=-20; view.s=1; redraw() });
  await p.waitForTimeout(260);
  const b2 = await gor();
  await yakin(3, 400, 300); await p.waitForTimeout(260);
  await p.evaluate(()=>{ view.x-=260; view.y-=140; redraw() });   // yakınken gezin
  await p.waitForTimeout(260);
  await sifir();
  const d2 = await gor();
  chk('yakınken gezinsen de “0” başlangıç görünümüne döndürüyor',
    esit(d2,b2), JSON.stringify({b2,d2}));

  /* --- art arda yakınlaştırma tek bir dönüş noktası bırakmalı --- */
  await p.evaluate(()=>{ view.x=10; view.y=20; view.s=.9; redraw() });
  await p.waitForTimeout(260);
  const b3 = await gor();
  await yakin(1.4,600,400); await p.waitForTimeout(160);
  await yakin(1.4,600,400); await p.waitForTimeout(160);
  await yakin(1.4,600,400); await p.waitForTimeout(260);
  await sifir();
  const d3 = await gor();
  chk('art arda yakınlaştırmada dönüş noktası İLK hâl', esit(d3,b3), JSON.stringify({b3,d3}));

  chk('sayfa hatası yok', errs.length===0, errs.join(' | '));
  console.log('\n  '+ok+' geçti, '+bad+' kaldı');
  await p.close(); await b.close(); process.exit(bad?1:0);
})();
