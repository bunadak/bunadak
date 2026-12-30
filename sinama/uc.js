/* KALEMİN UCU — "çizim kasıyor, gecikiyor" (5.3.0). Dört şart:
   1) her karede mürekkep, kalemin en yeni yerine 1,5 px'ten yakın biter
   2) sistem imleci çizerken de görünür; ekranda ikinci bir kalem yoktur
   3) çizerken büyük kaplama tuvaline dokunulmaz (kareyi 16 → 33 ms yapan buydu)
   4) vurgu başlatmak ana tuvali doğrudan okumaz (tuval ekran kartından düşüyordu)
   node uc.js [port]. 5.3.0'da kalır. */
const {chromium}=require('playwright');const P=process.argv[2]||8931;let ok=0,bad=0;const chk=(a,c,d='')=>{c?ok++:bad++;console.log('  '+(c?'✓':'✗')+' '+a+'  '+d)};
(async()=>{const b=await chromium.launch({args:['--no-sandbox']}),p=await b.newPage({viewport:{width:1200,height:700}}),H=[];p.on('pageerror',e=>H.push(e.message));
await p.goto('http://127.0.0.1:'+P+'/index.html');await p.waitForTimeout(6000);
const r=await p.evaluate(async()=>{hizKarar=()=>{};const O=[];
 const raf=()=>new Promise(r=>requestAnimationFrame(r)),R=stage.getBoundingClientRect(),q=DPR;
 const G=CanvasRenderingContext2D.prototype;let kap=0,oku=0;for(const k of ['fill','stroke','clearRect','drawImage']){const e=G[k];G[k]=function(){if(this.canvas===ovl)kap++;return e.apply(this,arguments)}}const gi=G.getImageData;G.getImageData=function(){if(this.canvas===cv)oku++;return gi.apply(this,arguments)};
 const kare=(x,y)=>{const n=24,f=document.createElement('canvas');f.width=f.height=2*n*q;const g=f.getContext('2d'),X=(x-R.left-n)*q,Y=(y-R.top-n)*q;G.drawImage.call(g,ovl,-X,-Y);kap&&0;
  for(const k of window.proKaro?proKaro.karolar():[]){const e=4*DPR,m=k.width-2*e;g.drawImage(k,e,e,m,m,(parseInt(k.style.left)+4)*DPR-X,(parseInt(k.style.top)+4)*DPR-Y,m,m)}
  const d=gi.call(g,0,0,2*n*q,2*n*q).data;let en=1e9;for(let j=0,i=3;j<2*n*q;j++)for(let k=0;k<2*n*q;k++,i+=4)if(d[i]>60){const h=Math.hypot(k+.5-n*q,j+.5-n*q);if(h<en)en=h}return en/q};
 for(const t of ['smart','ball','fountain','pencil','rgb'])for(const V of [90,420,1300]){
  page().layers.forEach(l=>l.objects=[]);view.s=1;view.x=view.y=0;curCP=null;setTool(t);penColor='#101828';if(t==='rgb'&&window.proNeon)proNeon.opts().kip='cift';redraw();await new Promise(r=>setTimeout(r,250));
  const yol=s=>[R.left+240+s*.42+34*Math.sin(s/31),R.top+330+60*Math.sin(s/47)+22*Math.cos(s/19)],ev=(ty,x,y,T)=>{const e=new PointerEvent(ty,{pointerId:5,pointerType:'pen',isPrimary:true,button:ty==='pointermove'?-1:0,buttons:ty==='pointerup'?0:1,clientX:x,clientY:y,pressure:ty==='pointerup'?0:.5,bubbles:true,cancelable:true});Object.defineProperty(e,'timeStamp',{value:T});cv.dispatchEvent(e)};
  const pn=performance.now.bind(performance);let T=pn(),s=0,ara=[],gizli=0,iki=0,kp=0;performance.now=()=>T;ev('pointerdown',...yol(0),T);
  for(let k=0;k<(V===90?60:26);k++){for(let j=0;j<4;j++){T+=4.17;s+=V*.00417;ev('pointermove',...yol(s),T)}const k0=kap;await raf();if(k>3){kp+=kap-k0;ara.push(kare(...yol(s)))}if(getComputedStyle(cv).cursor.slice(0,4)!=='url(')gizli++;const f=document.getElementById('ucFigur');if(f&&f.style.display!=='none')iki++}
  ev('pointerup',...yol(s),T+2);performance.now=pn;ara.sort((a,b)=>a-b);O.push({ad:t+' '+V,enc:ara.at(-1),orta:ara[ara.length>>1],gizli,iki,kp})}
 const o0=oku;for(let i=0;i<4;i++){setTool('hl');const e=(ty,x)=>cv.dispatchEvent(new PointerEvent(ty,{pointerId:5,pointerType:'pen',isPrimary:true,button:ty==='pointermove'?-1:0,buttons:ty==='pointerup'?0:1,clientX:x,clientY:300,pressure:.5,bubbles:true}));e('pointerdown',300);for(let x=300;x<420;x+=20){e('pointermove',x);await raf()}e('pointerup',420);await raf()}
 return{O,oku:oku-o0}});
for(const o of r.O)chk(o.ad+' px/s',o.enc<=1.5&&!o.gizli&&!o.iki&&!o.kp,`uca uzaklık ortanca ${o.orta.toFixed(2)} · en çok ${o.enc.toFixed(2)} px · imleçsiz kare ${o.gizli} · çift kalem ${o.iki} · büyük tuvale işlem ${o.kp}`);
chk('vurgu ana tuvali okumuyor',r.oku===0,'okuma '+r.oku);chk('hata yok',!H.length,H.slice(0,2).join());console.log('  '+ok+' geçti, '+bad+' kaldı');await b.close();process.exit(bad?1:0)})()
