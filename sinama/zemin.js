/* ZEMİN DEĞİŞSE DE KALEM DEĞİŞMEZ — kullanıcı: "zemin değişse de, pdf foto olsa da kalemlerde farklılık yaşanmamalı".
   Her yüzey KENDİ açılış görünümünde (tahta %100, sayfa/PDF genişliğe sığmış, sunum) açılır, aynı el hareketi
   verilir. Ekrandaki kalınlık, dolgunluk ve renk beyaz tahtadakiyle aynı olmalı; süren çizgi kalem kalkınca
   değişmemeli; çizginin uzağında zemin tek piksel oynamamalı. */
const {chromium}=require('playwright');const P=process.argv[2]||8931,T=(process.argv[3]||'smart,ball,fountain,pencil,rgb,hl').split(',');let ok=0,bad=0;const chk=(n,c,d)=>{c?ok++:bad++;console.log('  '+(c?'✓':'✗')+' '+n+'  '+d)};
(async()=>{const b=await chromium.launch({args:['--no-sandbox']});const p=await b.newPage({viewport:{width:1700,height:900}});p.on('pageerror',e=>chk('sayfa hatası',0,e.message));await p.goto('http://127.0.0.1:'+P+'/index.html');await p.waitForTimeout(5500);
await p.addStyleTag({content:'#ucFigur,.toast,#toast{visibility:hidden!important}*{transition:none!important;animation:none!important}'});await p.evaluate(()=>{hizKarar=()=>{}});
const clip={x:480,y:300,width:640,height:260};
const TEMEL={};const olc=(t,z,a,b)=>p.evaluate(async Q=>{const y=async s=>{const i=new Image();i.src='data:image/png;base64,'+s;await i.decode();const k=document.createElement('canvas');k.width=i.width;k.height=i.height;const g=k.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0);return[g.getImageData(0,0,k.width,k.height).data,k.width,k.height]};
 const [Z,w,h]=await y(Q[0]),[A]=await y(Q[1]),[B]=await y(Q[2]),[Z0]=await y(Q[3]),[B0]=await y(Q[4]),N=w*h,m=new Uint8Array(N),D=new Uint8Array(N);let deg=0;
 for(let i=0;i<N;i++){const j=i*4;D[i]=Math.max(Math.abs(Z[j]-B[j]),Math.abs(Z[j+1]-B[j+1]),Math.abs(Z[j+2]-B[j+2]));if(Math.max(Math.abs(A[j]-B[j]),Math.abs(A[j+1]-B[j+1]),Math.abs(A[j+2]-B[j+2]))>48)deg++;if(D[i]>40)m[i]=1}
 /* dolgunluk: gövdenin kapladığı piksel. Harflerin üstü sayılmaz (siyah harfte siyah çizgi fark vermez); beyaz tahtadaki aynı piksellerle kıyaslanır */
 const g=i=>Z[i*4+1],koyu=[...Array(200)].filter((_,i)=>g(i*733%N)<90).length>140,duz=i=>koyu?g(i)<90:g(i)>150;
 const kapla=F=>{const v=[];for(let i=0;i<N;i++)if(duz(i)&&F[i]>5)v.push(F[i]);v.sort((a,b)=>b-a);const e=(v[v.length>>3]||1)*.4;return v.filter(q=>q>e).length};
 const D0=new Uint8Array(N);for(let i=0;i<N;i++){const j=i*4;D0[i]=Math.max(Math.abs(Z0[j]-B0[j]),Math.abs(Z0[j+1]-B0[j+1]),Math.abs(Z0[j+2]-B0[j+2]))}const kap=kapla(D)/kapla(D0);
 let uzak=0;for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2)if(D[y*w+x]>3){let yakin=0;for(let v=Math.max(0,y-14);v<Math.min(h,y+15)&&!yakin;v+=2)for(let u=Math.max(0,x-14);u<Math.min(w,x+15);u+=2)if(m[v*w+u]){yakin=1;break}if(!yakin)uzak++}
 return{kap,deg,uzak}},[z,a,b,...(TEMEL[t]||[z,b])].map(q=>q.toString('base64')));
const ZEMIN={tahta:'beyaz tahta',krem:'krem tahta',kara:'kara tahta',sayfa:'düz sayfa',sablon:'kareli sayfa',foto:'fotoğraf üstü',pdf:'gerçek PDF',kayitli:'kayıtlı tahta (kütüphaneden)',sunum:'sunum'};
for(const z in ZEMIN){
 if(z==='pdf'){await p.evaluate(()=>{window.__e=doc});await p.setInputFiles('#fileInp',__dirname+'/t24r.pdf');await p.waitForFunction(()=>doc!==__e&&doc.pages[0].bgImg&&!document.getElementById('impWrap'),null,{timeout:20000});await p.waitForTimeout(900)}
 else await p.evaluate(async z=>{if(presenting&&window.exitPresent)exitPresent();doc={...doc,pages:[newPage()]};cur=0;const pg=page();S.board=z==='krem'?'classic':z==='kara'?'blackboard':'white';pg.infinite=!/sayfa|sablon|sunum/.test(z);if(z==='sablon')pg.paper='grid';
  if(z==='foto'){const c=document.createElement('canvas');c.width=900;c.height=500;const g=c.getContext('2d');g.fillStyle='#f4f6fa';g.fillRect(0,0,900,500);const i=new Image();i.src=c.toDataURL();await i.decode();layer().objects.push({type:'image',id:'f',x:-450,y:-120,w:900,h:500,opacity:1,_img:i,src:''})}
  if(z==='kayitli')layer().objects.push({type:'stroke',tool:'ball',color:'#334155',size:2.2,opacity:1,iz:1,points:[{x:0,y:0,p:.6},{x:260,y:0,p:.6}]});
  fixLayer();fit();if(z==='sunum'){presenting=true;fitPresent()}redraw()},z);
 await p.waitForTimeout(400);const s=await p.evaluate(()=>view.s);
 for(const t of T){await p.evaluate(([t,z])=>{if(t.startsWith('cp')){applyCPen(+t.slice(2));penColor=z==='kara'?'#F3F2EA':'#111827'}else{setTool(t);curCP=null;penSize=t==='hl'?14:2.2}penColor=z==='kara'?'#F3F2EA':'#111827';Math.random=()=>.37;S.hlColor='#FFE066';layer().objects=layer().objects.filter(o=>o.type==='image'||z==='kayitli'&&o.iz===1);redraw()},[t,z]);await p.waitForTimeout(200);const Z=await p.screenshot({clip});
  await p.evaluate(async()=>{const pn=performance.now.bind(performance);let T=pn();performance.now=()=>T;const f=s=>[530+s*.5+20*Math.sin(s/40),430+80*Math.sin(s/90)],ev=(ty,q)=>{const e=new PointerEvent(ty,{pointerId:5,pointerType:'pen',isPrimary:true,button:ty==='pointermove'?-1:0,buttons:ty==='pointerup'?0:1,clientX:q[0],clientY:q[1],pressure:ty==='pointerup'?0:.5,bubbles:true,cancelable:true});Object.defineProperty(e,'timeStamp',{value:T});cv.dispatchEvent(e)};
   let s=0;ev('pointerdown',f(0));for(let k=0;k<50;k++){for(let j=0;j<4;j++){T+=4.17;s+=5;ev('pointermove',f(s))}await new Promise(r=>requestAnimationFrame(r))}T+=400;await new Promise(r=>setTimeout(r,90));window.__b=()=>{ev('pointerup',f(s));performance.now=()=>pn()}});
  const A=await p.screenshot({clip});await p.evaluate(()=>__b());await p.waitForTimeout(250);const B=await p.screenshot({clip}),r=await olc(t,Z,A,B),en=await p.evaluate(()=>layer().objects.at(-1).size*view.s);
  if(z==='tahta'){TEMEL[t]=[Z,B];TEMEL[t].en=en}const k=r.kap,e=en/TEMEL[t].en;
  chk(`${ZEMIN[z]} · ${t}`,Math.abs(k-1)<(t==='cp9'?.09:.05)&&Math.abs(e-1)<.03&&r.deg<=30&&(r.uzak===0||t==='cp9'),`yakınlık ${s.toFixed(2)} · kalınlık x${e.toFixed(2)} · dolgunluk x${k.toFixed(2)} · kalkınca değişen ${r.deg} · uzakta oynayan ${r.uzak}`)}
}
/* seçince kaydırıcı ekrandaki sayıyı gösterir, değiştirince de o kalınlık olur; yakınlaştırınca çizgi sayfayla büyür */
{const r=await p.evaluate(async()=>{const w=()=>new Promise(r=>setTimeout(r,60));if(presenting){presenting=false}doc={...doc,pages:[newPage()]};cur=0;S.board='white';fixLayer();fit();setTool('ball');penSize=3;const o={type:'stroke',tool:'ball',color:'#111827',size:kalemBoy(),opacity:1,iz:1,points:[{x:200,y:200,p:.6},{x:400,y:200,p:.6}]};layer().objects.push(o);setTool('select');selection=[o];renderSelInfo();await w();const a=+$('#sizeRng').value;styleSelection({size:6});const b=o.size*view.s,s0=o.size;view.s*=2;const c=kalemBoy(6);return{a,b,ayni:Math.abs(c-s0)<.01,kalem:penSize}});
chk('sayfada seçilen çizginin kalınlığı kaydırıcıda doğru, değişince ekranda o kalınlık',r.a===3&&Math.abs(r.b-6)<.02&&r.ayni&&r.kalem===3,JSON.stringify(r))}
console.log(`\n  ${ok} geçti, ${bad} kaldı`);await b.close();process.exit(bad?1:0)})()
