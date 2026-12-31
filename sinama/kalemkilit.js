/* KALEM KİLİDİ — kullanıcının en beğendiği 5.1.0 kaleminin ölçülmüş izi.
   1) Aynı el hareketi 5.1.0 ile aynı çizgiyi vermeli: bütün noktaların konumu ve
      gövdenin kalınlığı birebir. Son 20 noktanın kalınlığı dışarıda: uçtaki incelme
      5.3.0'dan beri noktalara yazılmıyor, boyarken uygulanıyor (notis.js · UC).
   2) Kalem çizerken çalışan dinleyiciler 5.1.0'dakinden fazla olmamalı; ham hareket
      olayı (pointerrawupdate) hiç dinlenmemeli: tarayıcının kalem akışını değiştirir.
   Bu sınama kırmızıysa SINAMA değil KOD düzeltilir. */
const {chromium}=require('playwright'),crypto=require('crypto');const P=process.argv[2]||8931;
/* rgb: 5.7.0'dan beri baskıdan etkilenmez; kilidi yalnız çizginin yoludur (5.1.0'da ölçüldü) */
const IZ={smart:'29bbffad',ball:'6e4f0b79',fountain:'274e7fd8',pencil:'8c479073',rgb:'188326ff',hl:'96456e9c'};
let ok=0,bad=0;const chk=(a,c,d)=>{c?ok++:bad++;console.log('  '+(c?'✓':'✗')+' '+a+' '+(c?'':JSON.stringify(d)))};
(async()=>{const b=await chromium.launch({args:['--no-sandbox']});const cx=await b.newContext({viewport:{width:1366,height:768},deviceScaleFactor:1.25}),p=await cx.newPage();
await p.addInitScript(()=>{const a=EventTarget.prototype.addEventListener;window.__ol={};EventTarget.prototype.addEventListener=function(t,f,o){if(/^pointer(move|rawupdate)$/.test(t)&&typeof f==='function'&&(this===window||this===document||this.id==='stage')){const k=t+(this===window?'@pencere':this===document?'@belge':'@tuval');return a.call(this,t,function(e){if(e.pointerType==='pen'&&window.__say)__ol[k]=(__ol[k]||0)+1;return f.apply(this,arguments)},o)}return a.call(this,t,f,o)}});
await p.goto('http://127.0.0.1:'+P+'/index.html');await p.waitForTimeout(6000);
/* motor, 5.1.0'ın basınç değerleriyle kilitlidir (5.7.0'da varsayılan sıfır oldu, motor aynı) */
await p.evaluate(()=>{PCFG.smart.press=80;PCFG.ball.press=55;PCFG.fountain.press=85;PCFG.pencil.press=70});
for(const t in IZ){const j=await p.evaluate(async t=>{page().layers.forEach(l=>l.objects=[]);page()._undo=[];redraw();setTool(t);await new Promise(r=>setTimeout(r,300));
  const pn=performance.now;let T=1e6;performance.now=()=>T;const ev=(ty,x,y,pr)=>{const e=new PointerEvent(ty,{pointerId:5,pointerType:'pen',isPrimary:true,button:ty==='pointermove'?-1:0,buttons:ty==='pointerup'?0:1,clientX:x,clientY:y,pressure:pr,bubbles:true,cancelable:true});Object.defineProperty(e,'timeStamp',{value:T});return e};
  const f=i=>[300+i*4+18*Math.sin(i/9)+((i*7919)%11-5)*.12,380+70*Math.sin(i/14)+((i*104729)%13-6)*.12],pr=i=>.35+.25*Math.sin(i/20);
  cv.dispatchEvent(ev('pointerdown',...f(0),pr(0)));for(let i=1;i<150;i++){T+=4.17;cv.dispatchEvent(ev('pointermove',...f(i),pr(i)))}cv.dispatchEvent(ev('pointerup',...f(149),0));performance.now=pn;
  await new Promise(r=>setTimeout(r,300));return JSON.stringify(layer().objects.map(o=>[o.tool,o.size,o.color,o.points.length,o.points.map((q,i,A)=>t!=='rgb'&&i<A.length-20?[q.x,q.y,q.p]:[q.x,q.y])]))},t);
 const h=crypto.createHash('md5').update(j).digest('hex').slice(0,8);chk(t+': çizgi 5.1.0 ile birebir aynı',h===IZ[t],h)}
const c=await cx.newCDPSession(p),o=(type,x,y,bt)=>c.send('Input.dispatchMouseEvent',{type,x,y,button:bt?'left':'none',buttons:bt,clickCount:1,pointerType:'pen',force:.5});
await p.evaluate(()=>{setTool('ball')});await o('mouseMoved',300,600,0);await o('mousePressed',300,600,1);await p.evaluate(()=>{window.__say=1});
for(let i=1;i<200;i++){o('mouseMoved',300+i*2,600+20*Math.sin(i/9),1);await new Promise(r=>setTimeout(r,4))}
await p.waitForTimeout(100);const s=await p.evaluate(()=>{window.__say=0;return __ol});await o('mouseReleased',698,600,1);
const say=k=>Object.keys(s).filter(x=>x.startsWith(k)).reduce((n,x)=>n+s[x],0),kare=s['pointermove@belge']||1;
chk('ham kalem olayı dinlenmiyor',say('pointerrawupdate')===0,s);chk('kalem hareketinde fazladan dinleyici yok (5.1.0: 6)',say('pointermove')/kare<=6.01,s);
/* avuç: kalem havada dururken değen el yok sayılır, kalem uzaklaşınca parmak yine çalışır */
const a=await p.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),E=(ty,id,tip,x,y,ek)=>cv.dispatchEvent(new PointerEvent(ty,{pointerId:id,pointerType:tip,isPrimary:true,button:ty==='pointermove'?-1:0,buttons:ty==='pointerup'?0:1,clientX:x,clientY:y,pressure:.5,bubbles:true,cancelable:true,...ek}));
  const ciz=async(id)=>{const n=layer().objects.length;E('pointerdown',id,'touch',500,400);for(let i=1;i<20;i++){E('pointermove',id,'touch',500+i*8,400);await w(8)}E('pointerup',id,'touch',660,400);await w(80);return layer().objects.length-n};
  E('pointerover',9,'pen',480,380,{buttons:0});await w(900);const h=await ciz(21);E('pointerout',9,'pen',480,380,{buttons:0,relatedTarget:null});await w(700);const u=await ciz(22);return[h,u]});
chk('kalem havadayken değen avuç çizmez',a[0]===0,a);chk('kalem uzaklaşınca parmak yine çizer',a[1]===1,a);
console.log('  '+ok+' geçti, '+bad+' kaldı');await b.close();process.exit(bad?1:0)})()
