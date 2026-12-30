/* DONMA / TAKILMA ÖLÇÜMÜ — ağır belgede (1500 gerçek kalem çizgisi + 4 büyük fotoğraf) her işin ana iş
   parçacığını en çok kaç ms kilitlediği. Kullanım: node akici.js <kapı> <senaryo,...> [profil] */
const {chromium}=require('playwright');const P=process.argv[2]||8931,T=(process.argv[3]||'').split(',').filter(Boolean),PROF=process.argv[4]==='sinir'?0:process.argv[4];
/* 'sinir' yazılırsa geçti/kaldı der. 5.5.0'da: kaydet 1003, yazDuraYaz 988, kaydir 895, sayfaPaneli 470, silgi 154, yakinlas 229 */
const SINIR=JSON.parse(process.env.SINIR||(process.argv[4]==='sinir'?'{"bosta":60,"kaydet":200,"yaz":120,"yazDuraYaz":250,"fosforlu":150,"kaydir":180,"yakinlas":220,"silgi":145,"secTasi":200,"geriAl":150,"kutuphane":150,"ayarlar":180,"sayfaPaneli":250,"fotoEkle":350,"calismaAc":900,"pdfAc":350,"pdfKaydir":250,"pdfYaz":200,"pdfYakinlas":300}':'{}'));let ok=0,bad=0;
(async()=>{const b=await chromium.launch({args:['--no-sandbox','--js-flags=--expose-gc']});const p=await b.newPage({viewport:{width:1600,height:900}});const H=[];p.on('pageerror',e=>H.push(e.message));
await p.goto('http://127.0.0.1:'+P+'/index.html');await p.waitForTimeout(4800);const cdp=await p.context().newCDPSession(p);await cdp.send('Profiler.enable');
await p.evaluate(()=>{window.__g=[];new PerformanceObserver(l=>{for(const e of l.getEntries())__g.push([e.startTime,e.duration])}).observe({entryTypes:['longtask']})});
const ciz=async(x,y,n,b=60)=>{await p.mouse.move(x,y);await p.mouse.down();for(let i=1;i<=n;i++)await p.mouse.move(x+i*b/n*2,y+22*Math.sin(i/2.2));await p.mouse.up()};
/* gerçek motorla birkaç harf çiz, sonra çoğalt */
await p.evaluate(()=>{setTool('smart');view.s=1;redraw()});for(let i=0;i<4;i++)await ciz(300+i*160,300,26);await p.waitForTimeout(400);
const bilgi=await p.evaluate(async()=>{const l=layer(),K=l.objects.slice();l.objects.length=0;
 for(let i=0;i<1500;i++){const o=K[i%K.length],dx=(i%25)*140-(i%4)*160-300,dy=(i/25|0)*60-250;l.objects.push({...o,id:'s'+i,_bb:null,points:o.points.map(q=>({...q,x:Math.round((q.x+dx)*1e3)/1e3,y:Math.round((q.y+dy)*1e3)/1e3}))})}
 for(let f=0;f<4;f++){const c=document.createElement('canvas');c.width=3600;c.height=2700;const g=c.getContext('2d'),d=g.createLinearGradient(0,0,3600,2700);d.addColorStop(0,'#1b2a44');d.addColorStop(1,'#d8b38a');g.fillStyle=d;g.fillRect(0,0,3600,2700);
  for(let i=0;i<9000;i++){g.fillStyle=`hsl(${i*37%360} 60% ${i*13%100}%)`;g.fillRect(i*997%3600,i*613%2700,40,26)}
  const im=new Image();im.src=c.toDataURL('image/jpeg',.92);await im.decode();l.objects.splice(f*300,0,{type:'image',id:'f'+f,x:200+f*760,y:500+f*500,w:640,h:480,rot:0,src:im.src,_img:im,opacity:1})}
 fixLayer();redraw();renderLayers();return{nesne:l.objects.length,nokta:l.objects.reduce((a,o)=>a+(o.points?o.points.length:0),0),foto:l.objects.filter(o=>o.src).map(o=>(o.src.length/1e6).toFixed(1)+'MB').join(' ')}});
console.log('  belge:',JSON.stringify(bilgi));await p.waitForTimeout(6000);
const say=async(ad,is,bekle=300)=>{if(T.length&&!T.includes(ad))return;await p.evaluate(()=>{__g.length=0;window.__k=[];let s=performance.now();window.__d=1;(function f(){const n=performance.now();__k.push(n-s);s=n;if(__d)requestAnimationFrame(f)})()});
 if(PROF){await cdp.send('Profiler.setSamplingInterval',{interval:500});await cdp.send('Profiler.start')}
 await is();await p.waitForTimeout(bekle);const r=await p.evaluate(()=>{__d=0;return{g:__g.map(q=>Math.round(q[1])),k:__k.slice(1)}});r.g.sort((a,b)=>b-a);r.k.sort((a,b)=>b-a);
 const en=r.g[0]||0,top=r.g.reduce((a,q)=>a+Math.max(0,q-50),0),s=SINIR[ad],iyi=s==null||en<=s;s!=null&&(iyi?ok++:bad++);
 console.log(`  ${s==null?'·':iyi?'✓':'✗'} ${ad.padEnd(14)} en uzun kilit ${String(en).padStart(5)} ms${s!=null?' (sınır '+s+')':''} · toplam ${String(top).padStart(5)} · en uzun kare ${Math.round(r.k[0]||0)} · ortanca ${Math.round(r.k[r.k.length>>1]||0)}`);
 if(PROF){const{profile:q}=await cdp.send('Profiler.stop');const M={},dt=q.timeDeltas,N={};q.nodes.forEach(n=>N[n.id]=n);const ust={};q.nodes.forEach(n=>(n.children||[]).forEach(c=>ust[c]=n.id));const I={};
  q.samples.forEach((s,i)=>{const n=N[s],f=n.callFrame,k=f.functionName+' '+f.url.split('/').pop()+':'+(f.lineNumber+1);M[k]=(M[k]||0)+dt[i]/1e3;const g=new Set();let u=s;while(u){const f=N[u].callFrame,k=f.functionName+' '+f.url.split('/').pop()+':'+(f.lineNumber+1);if(!g.has(k)){g.add(k);I[k]=(I[k]||0)+dt[i]/1e3}u=ust[u]}});
  const y=(O,n)=>Object.entries(O).filter(e=>!/^\((idle|program|root)/.test(e[0])).sort((a,b)=>b[1]-a[1]).slice(0,n).map(e=>`        ${e[1].toFixed(0).padStart(6)} ms  ${e[0]}`).join('\n');console.log('      kendi:\n'+y(M,+PROF)+'\n      toplam:\n'+y(I,+PROF+6))}};
const teker=async(n,dx,dy,k)=>{if(k)await p.keyboard.down('Control');for(let i=0;i<n;i++){await p.mouse.wheel(dx,dy);await p.waitForTimeout(16)}if(k)await p.keyboard.up('Control')};
await say('bosta',async()=>{},3000);
await say('kaydet',async()=>{await p.evaluate(()=>{layer().objects[5].color='#224466';LIB.dirty()})},4000);
await say('yaz',async()=>{await p.evaluate(()=>{setTool('smart')});for(let i=0;i<8;i++)await ciz(300+i*130,150+(i%3)*30,22,50)},100);
await say('yazDuraYaz',async()=>{for(let i=0;i<5;i++){await ciz(300+i*150,200,22,50);await p.waitForTimeout(1150);await ciz(330+i*150,240,30,50)}},2500);
await say('fosforlu',async()=>{await p.evaluate(()=>{setTool('hl')});for(let i=0;i<4;i++)await ciz(250,400+i*50,40,500)},200);
await say('kaydir',async()=>{await p.mouse.move(800,450);await teker(40,0,60);await teker(40,0,-60)});
await say('yakinlas',async()=>{await p.mouse.move(800,450);await teker(12,0,-120,1);await teker(24,0,120,1);await teker(12,0,-120,1)});
await say('silgi',async()=>{await p.evaluate(()=>{fit&&0;setTool('eraser')});await ciz(300,320,40,500)},400);
await say('secTasi',async()=>{await p.evaluate(()=>{setTool('select');selection=layer().objects.slice(400,700);redraw();renderSelInfo()});const q=await p.evaluate(()=>{const r=cv.getBoundingClientRect(),b=selBBox();return[r.left+view.x+(b.x0+b.x1)/2*view.s,r.top+view.y+(b.y0+b.y1)/2*view.s]});await p.mouse.move(800,Math.min(800,Math.max(120,q[1])));await p.mouse.down();for(let i=0;i<20;i++)await p.mouse.move(800+i*5,Math.min(800,Math.max(120,q[1]))+i*3);await p.mouse.up();await p.keyboard.press('Escape')},400);
await say('geriAl',async()=>{for(let i=0;i<5;i++){await p.keyboard.press('Control+z');await p.waitForTimeout(60)}for(let i=0;i<5;i++){await p.keyboard.press('Control+y');await p.waitForTimeout(60)}});
await say('kutuphane',async()=>{await p.evaluate(()=>{window.proKutuphane?0:0});await p.keyboard.press('Control+l').catch(()=>{});await p.waitForTimeout(400);await p.keyboard.press('Escape')});
await say('ayarlar',async()=>{await p.evaluate(()=>openSettings());await p.waitForTimeout(500);await p.keyboard.press('Escape')});
await say('sayfaPaneli',async()=>{await p.click('#sideBtn');await p.waitForTimeout(900);await p.click('#sideBtn')},500);
/* büyük fotoğraf dosyası, kalabalık çalışmayı yeniden açma, uzun PDF */
await say('fotoEkle',async()=>{await p.evaluate(async()=>{const im=layer().objects.find(o=>o.src),f=await(await fetch(im.src)).blob();window.__f=new File([f],'foto.jpg',{type:'image/jpeg'});__g.length=0;importImageFile(__f)});await p.waitForTimeout(1500)},500);
await say('calismaAc',async()=>{await p.evaluate(async()=>{setTool('pan');localStorage.setItem('notis_board_save','1');LIB.dirty();await LIB.saveNow(true);const id=LIB.currentId();__g.length=0;await LIB.openWork(id,true)});await p.waitForTimeout(2500)},500);
await say('pdfAc',async()=>{const fs=require('fs'),yol=process.env.PDF||__dirname+'/t24r.pdf';await p.evaluate(b64=>{const u=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));importPDF(new File([u],'kitap.pdf',{type:'application/pdf'}))},fs.readFileSync(yol).toString('base64'));await p.waitForTimeout(5000)},500);
await say('pdfKaydir',async()=>{await p.mouse.move(800,450);await teker(90,0,160)},800);
await say('pdfYaz',async()=>{await p.evaluate(()=>setTool('ball'));for(let i=0;i<6;i++)await ciz(420+i*110,300+(i%3)*40,24,50)},2500);
await say('pdfYakinlas',async()=>{await p.mouse.move(800,450);await teker(10,0,-120,1);await teker(10,0,120,1)},800);
if(H.length)console.log('  hata:',H.slice(0,3));if(ok+bad)console.log(`\n  ${ok} geçti, ${bad} kaldı`);await b.close();process.exit(bad||H.length?1:0)})()
