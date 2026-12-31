/* BASINÇ — beş ana kalem varsayılan olarak eşit kalınlıkta; çark kalemleri (kaligrafi, fırça) eskisi gibi.
   Eski kayıt bir kez sıfırlanır, sonra yapılan seçim kalıcıdır. node basinc.js [kapı] */
const {chromium}=require('playwright');const P=process.argv[2]||8931;let ok=0,bad=0;const chk=(a,c,d)=>{c?ok++:bad++;console.log((c?'  ✓ ':'  ✗ ')+a+(d===undefined?'':'  '+JSON.stringify(d)))};
(async()=>{const b=await chromium.launch({args:['--no-sandbox']});
const ac=async kayit=>{const x=await b.newContext({viewport:{width:1300,height:800}});const p=await x.newPage();p.on('pageerror',e=>chk('sayfa hatası',false,e.message));if(kayit)await p.addInitScript(k=>{if(!localStorage.getItem('__k')){localStorage.setItem('__k','1');for(const a in k)localStorage.setItem(a,k[a])}},kayit);await p.goto('http://127.0.0.1:'+P+'/index.html');await p.waitForTimeout(3800);return p};
/* aynı hareket iki kez: baskı artarak ve hep hafif. ac: iki çizginin kalınlık verisi arasındaki en büyük fark */
const ciz=(p,k)=>p.evaluate(async k=>{if(typeof k==='number')applyCPen(k);else if(k)setTool(k);const R=stage.getBoundingClientRect();let t=performance.now()-900;const ev=(ty,x,y,pr)=>{const e=new PointerEvent(ty,{pointerId:5,pointerType:'pen',isPrimary:true,button:ty==='pointermove'?-1:0,buttons:ty==='pointerup'?0:1,clientX:x,clientY:y,pressure:pr,bubbles:true,cancelable:true});Object.defineProperty(e,'timeStamp',{value:t+=6});e.getCoalescedEvents=()=>[e];stage.dispatchEvent(e)};
 const tek=async pr=>{page().layers.forEach(l=>l.objects=[]);redraw();t=1e6;const f=i=>[R.left+400+i*3,R.top+300,pr(i/90)];ev('pointerdown',...f(0));for(let i=1;i<=90;i++)ev('pointermove',...f(i));ev('pointerup',...f(90).slice(0,2),0);await new Promise(r=>setTimeout(r,60));
 return layer().objects.at(-1)};const o=await tek(v=>.1+.85*v),o2=await tek(()=>.2);let ac=0;o.points.forEach((q,i)=>{const z=o2.points[Math.min(i,o2.points.length-1)];ac=Math.max(ac,Math.abs(q.p-z.p))});return{pk:o.pk,ac:+ac.toFixed(2),ad:typeof k==='number'?CPENS[k].n:k}},k);
let p=await ac();const ilk=await ciz(p,null);chk('açılıştaki kalem eşit kalınlık',ilk.pk===0&&ilk.ac===0,ilk);
for(const k of['smart','ball','fountain','pencil','rgb']){const r=await ciz(p,k);chk(k+' eşit kalınlık',r.pk===0&&r.ac===0,r)}
for(let i=0;i<await p.evaluate(()=>CPENS.length);i++){const r=await ciz(p,i);if(/alig|ırça/i.test(r.ad))chk('çark: '+r.ad+' basınca duyarlı',r.pk===.8&&r.ac>.2,r)}
{const r=await ciz(p,'smart');chk('çarktan akıllıya dönünce yine eşit',r.pk===0&&r.ac===0,r)}
p=await ac({notis_mig_v20:'1',notis_pk1:JSON.stringify({PCFG:{smart:{op:1,press:80,stab:3,flow:95,nib:0},ball:{op:1,press:55,stab:1,flow:77,nib:1}},PKCUSTOM:[{id:'x1',name:'Benim',base:'ball',size:3,op:1,press:60,stab:1,flow:100,nib:1}]})});
let r=await p.evaluate(()=>[PCFG.smart.press,PCFG.ball.press,PCFG.ball.flow,PKCUSTOM[0]&&PKCUSTOM[0].press]);chk('eski kayıt: basınç sıfırlandı, diğer ayar ve özel kalem korundu',r.join()==='0,0,77,60',r);
await p.evaluate(()=>{PCFG.smart.press=70;pkApply('smart');savePK()});await p.reload();await p.waitForTimeout(3500);r=await ciz(p,'smart');chk('sonradan açılan basınç kalıcı',r.pk===.7&&r.ac>.3,r);
r=await p.evaluate(()=>{pkFactoryReset();return[PCFG.smart.press,PCFG.fountain.press]});chk('fabrika ayarı da sıfır',r.join()==='0,0',r);
console.log(`\n  ${ok} geçti, ${bad} kaldı`);await b.close();process.exit(bad?1:0)})();
