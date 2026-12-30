/* GÖRÜNEN MÜREKKEP OYNAMAZ — kullanıcının videodaki şikâyeti: kalemin ucunda
   titreme, yazının göz önünde çekilip toparlanması.
   Her karede tuval okunur ve bir önceki kareyle karşılaştırılır: ekrandaki boyadan
   açılan (silinen, incelen, kayan) piksel sayılır. "görünür": ton farkı 64'ten büyük.
   Mürekkep 5.4.0'dan beri kalemin ucuna kadar gelir (5.3.0 son 4-8 pikseli gizliyordu);
   uçtaki oynama sıfır olamaz, sınırlar 5.1.0'ın ölçülen değerinin en çok üçte biridir
   (hızlı akıllı kalem 157, tükenmez 162). Sistem imleci hiç gizlenmez. 5.1.0'da kalır.
   node gorunen.js [port] [bos|yakin|kesir|cark|ozel] */
const {chromium}=require('playwright');const P=/^\d+$/.test(process.argv[2])?process.argv[2]:8931,K=process.argv[3]||'bos';
let ok=0,bad=0;const chk=(a,c,d)=>{c?ok++:bad++;console.log('  '+(c?'✓':'✗')+' '+a+'  '+d)};
(async()=>{const b=await chromium.launch({args:['--no-sandbox']});const p=await b.newPage({viewport:{width:1200,height:700},deviceScaleFactor:K==='kesir'?1.25:1});const H=[];p.on('pageerror',e=>H.push(e.message));
await p.goto('http://127.0.0.1:'+P+'/index.html');await p.waitForTimeout(6000);
await p.evaluate(()=>{hizKarar=()=>{}});   // ölçüm yükü çözünürlük frenini tetiklemesin
const Q=K==='kesir'?1.25*1.25:1;   // eşikler alanla orantılı: yoğun ekranda aynı çizgi daha çok pikseldir
const kalem=K==='cark'?await p.evaluate(()=>CPENS.map((c,i)=>i).filter(i=>!CPENS[i].spray)):K==='ozel'?['smart+dur','ball+dur','fountain+dur','pencil+dur','smart+basdur','ball+basdur','smart+kesik','ball+nokta','hl','hl+dur']:['smart','ball','fountain','pencil','rgb'];
for(const t of kalem)for(const h of K==='cark'?['orta']:K==='ozel'?['yavas','orta']:['yavas','orta','hizli']){
 const r=await p.evaluate(async([t0,h,K])=>{const [t,ek]=typeof t0==='string'?t0.split('+'):[t0];S.cizgiB=ek==='kesik'?1:ek==='nokta'?2:0;
  page().layers.forEach(l=>l.objects=[]);page()._undo=[];view.s=K==='yakin'?2.5:1;view.x=view.y=0;if(typeof t==='number'){setTool('smart');curCP=CPENS[t];penSize=curCP.width;penOp=curCP.op}else setTool(t);penColor='#101828';if(window.proNeon&&t==='rgb')proNeon.opts().kip='cift';redraw();
  await new Promise(r=>setTimeout(r,350));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  const V={yavas:110,orta:420,hizli:1300}[h],R=stage.getBoundingClientRect();let sd=5;const rn=()=>(sd=sd*16807%2147483647)/2147483647-.5;
  const yol=s=>[R.left+250+s*.42+34*Math.sin(s/31),R.top+330+60*Math.sin(s/47)+22*Math.cos(s/19)];
  const X0=200,Y0=200,W=800,Hh=280,q=DPR,al=()=>{const a=(()=>{const f=window.__f||(window.__f=document.createElement('canvas'));f.width=W*q;f.height=Hh*q;const g=f.getContext('2d',{willReadFrequently:true});g.drawImage(ovl,-X0*q,-Y0*q);for(const k of window.proKaro?proKaro.karolar():[]){const e=4*DPR,n=k.width-2*e;g.drawImage(k,e,e,n,n,(parseInt(k.style.left)+4)*DPR-X0*q,(parseInt(k.style.top)+4)*DPR-Y0*q,n,n)}return g.getImageData(0,0,W*q,Hh*q).data})(),b=cv.getContext('2d').getImageData(X0*q,Y0*q,W*q,Hh*q).data,o=new Uint8ClampedArray(a.length/4);for(let i=0,j=0;i<a.length;i+=4,j++){const k=a[i+3]/255;o[j]=255-((a[i]*k+b[i]*(1-k))*.3+(a[i+1]*k+b[i+1]*(1-k))*.6+(a[i+2]*k+b[i+2]*(1-k))*.1)}return o};
  const ev=(ty,x,y,T)=>{const e=new PointerEvent(ty,{pointerId:5,pointerType:'pen',isPrimary:true,button:ty==='pointermove'?-1:0,buttons:ty==='pointerup'?0:1,clientX:x,clientY:y,pressure:ty==='pointerup'?0:.5,bubbles:true,cancelable:true});Object.defineProperty(e,'timeStamp',{value:T});cv.dispatchEvent(e)};
  const raf=()=>new Promise(r=>requestAnimationFrame(r)),mc=new MessageChannel(),son=()=>new Promise(r=>{mc.port1.onmessage=r;mc.port2.postMessage(0)});
  // saat elle yürür: her kare 16,67 ms, kalem 240 Hz
  const pn=performance.now.bind(performance);let T=pn();performance.now=()=>T;
  const N=h==='yavas'?70:h==='orta'?48:26;ev('pointerdown',...yol(0),T);let M=al(),M0=M.reduce((a,x)=>a+(x>60),0),gor=0,acilan=0,enc=0,s=0,fig=0,figYok=0,ucOn=0;
  for(let k=0;k<N;k++){const dur=ek==='dur'&&k>N*.4&&k<N*.4+14||ek==='basdur'&&k<14;for(let j=0;j<4;j++){T+=4.17;if(dur)continue;s+=V*.00417;const u=yol(s);ev('pointermove',u[0]+rn()*.9,u[1]+rn()*.9,T)}
   await raf();await son();const A=al();let n=0;for(let i=0;i<A.length;i++){const d=M[i]-A[i];if(d>64)gor++;if(d>24){n++;if(d>enc)enc=d}M[i]=A[i]}acilan+=n;
   const f=document.getElementById('ucFigur');if(f||getComputedStyle(cv).cursor.slice(0,4)!=='url(')figYok++;}
  const A=al();const L=yol(s);ev('pointerup',L[0],L[1],T+2);const C=al();let kal=0,ke=0;for(let i=0;i<A.length;i++){const d=A[i]-C[i];if(d>24){kal++;if(d>ke)ke=d}}
  performance.now=pn;await new Promise(r=>setTimeout(r,120));const f=document.getElementById('ucFigur');
  return{M0,gor,acilan,enc:Math.round(enc),kal,ke,fig:f?f.style.display:'yok',figYok,n:layer().objects.length}},[t,h,K]);
 const ad=typeof t==='number'?'çark '+t:t;chk(K+' · '+ad+' · '+h,r.gor<={yavas:12,orta:30,hizli:48}[h]*Q&&r.acilan<=(h==='hizli'?900:640)*Q&&r.enc<=200&&r.kal<=16*Q&&r.n===1&&r.figYok<=1&&r.fig==='yok',`görünür değişen piksel ${r.gor} · kenar tonu ${r.acilan} (en çok ${r.enc}) · kalkışta değişen ${r.kal} (${r.ke}) · imleçsiz kare ${r.figYok}`)}
chk('hata yok',!H.length,H.slice(0,2).join());console.log('  '+ok+' geçti, '+bad+' kaldı');await b.close();process.exit(bad?1:0)})()
