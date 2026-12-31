/* SİMETRİ — akıcı mı, bırakınca aynı mı kalıyor, özellikleri kayboluyor mu
   node simetri.js [kapı] [kipler: dikey,12] [kalemler]  · 5.6.0'da 12 dilim RGB ile kare 200 ms'yi aşıyordu */
const {chromium}=require('playwright');const P=process.argv[2]||8931,SK=(process.argv[3]||'dikey,dort,12').split(','),KL=(process.argv[4]||'smart,ball,pencil,hl,rgb:canli,rgb:neon,rgb:tup,rgb:akis,rgb:kromatik,rgb:cift,cp7,cp8,cp9,kesik').split(','),SINIR=+(process.argv[5]||45);
let ok=0,bad=0;const chk=(a,c,d)=>{c?ok++:bad++;console.log((c?'  ✓ ':'  ✗ ')+a+'  '+d)};
(async()=>{const b=await chromium.launch({args:['--no-sandbox']});const p=await b.newPage({viewport:{width:1500,height:900}});const H=[];p.on('pageerror',e=>H.push(e.message));
await p.goto('http://127.0.0.1:'+P+'/index.html');await p.waitForTimeout(5500);
await p.evaluate(()=>{window.__u=[];new PerformanceObserver(l=>{for(const e of l.getEntries())__u.push(e.duration)}).observe({entryTypes:['longtask']});window.__k=[];let s=0;(function f(t){if(window.__olc){if(s)__k.push(t-s);s=t}else s=0;requestAnimationFrame(f)})(0)});
for(const k of SK)for(const t of KL){
 await p.evaluate(([k,t])=>{page().layers.forEach(l=>l.objects=[]);page()._undo=[];OZEL.simetri(false);OZEL.simetri(k);S.cizgiB=0;const[a,m]=t.split(':');if(m)proNeon.set(m);if(/^cp/.test(a))applyCPen(+a.slice(2));else setTool(a==='kesik'?'smart':a);if(a==='kesik')S.cizgiB=1;redraw();drawOverlay()},[k,t]);
 await p.waitForTimeout(120);const D0=await p.evaluate(()=>{__u.length=__k.length=0;window.__olc=1;return DPR});
 const n=70,f=i=>[900+i*2.6,430-i*1.3+60*Math.sin(i/9)];await p.mouse.move(...f(0));await p.mouse.down();for(let i=1;i<n;i++){await p.mouse.move(...f(i));await new Promise(r=>setTimeout(r,7))}
 const s=await p.evaluate(()=>{window.__olc=0;const q=__k.slice(2).sort((a,b)=>a-b);return{o:q[q.length>>1]|0,e:q.at(-1)|0,u:Math.max(0,...__u)|0}});
 await p.waitForTimeout(160);await p.evaluate(()=>{const s=document.createElement('style');s.id='__g';s.textContent='.oz-cubuk{display:none!important}#stage~*,#rail,#topbar,#ring,#toastWrap,#miniBar,#memHint{visibility:hidden!important}';document.head.append(s)});
 const kl={x:260,y:110,width:1000,height:740},A=await p.screenshot({clip:kl});await p.evaluate(()=>{window.__laserT=performance.now();window.__olc=1;__k.length=__u.length=0});await p.mouse.up();await p.waitForTimeout(140);
 const c=await p.evaluate(()=>{window.__olc=0;return{e:Math.max(0,...__k)|0,u:Math.max(0,...__u)|0,n:layer().objects.length,D:DPR}});
 await p.evaluate(()=>{if(window.__ton)return});const B=await p.screenshot({clip:kl});
 const d=await p.evaluate(async([a,b])=>{const im=async s=>{const i=new Image();i.src='data:image/png;base64,'+s;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d');g.drawImage(i,0,0);return g.getImageData(0,0,c.width,c.height).data};const x=await im(a),y=await im(b);let n=0,e=0,m=0;for(let i=0;i<x.length;i+=4){const q=Math.max(Math.abs(x[i]-y[i]),Math.abs(x[i+1]-y[i+1]),Math.abs(x[i+2]-y[i+2]));if(q>32)n++;if(q>e)e=q;if(Math.min(y[i],y[i+1],y[i+2])<235)m++}return{n,e,m}},[A.toString('base64'),B.toString('base64')]);
 await p.evaluate(()=>document.getElementById('__g').remove());
 const say={dikey:2,dort:4}[k]||+k*2;chk(`${k} · ${t}`,s.o<=SINIR&&c.e<=120&&d.n<=d.m*.004+4&&c.n===say&&c.D===D0,`kare ${s.o}/${s.e} ms · uzun iş ${s.u} · bırakınca ${c.e}/${c.u} ms · değişen ${d.n}/${d.m} (en çok ${d.e}) · nesne ${c.n} · netlik ${D0}→${c.D}`)}
chk('hata yok',!H.length,H.slice(0,3).join());console.log(`\n  ${ok} geçti, ${bad} kaldı`);await b.close();process.exit(bad?1:0)})()
