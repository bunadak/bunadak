/* SİMETRİ · YÜK — sayfada ışıklı 12 dilimli desenler birikince: boşta, çizerken, kaydırırken kare süresi.
   Tek karelik sınırlar: boşta 7, çizerken 4, kaydırırken 6 kat. Kaydırmada uygulamanın işi kare başına 15 ms; uzayan kare ekran kartsız makinenin sunumudur (5.6.0: 417 ms) */
const {chromium}=require('playwright');const P=process.argv[2]||8931,KL=(process.argv[3]||'canli,neon,kromatik').split(','),SINIR=+(process.argv[4]||40);
let ok=0,bad=0;const chk=(a,c,d)=>{c?ok++:bad++;console.log((c?'  ✓ ':'  ✗ ')+a+'  '+d)};
(async()=>{const b=await chromium.launch({args:['--no-sandbox']});const p=await b.newPage({viewport:{width:1500,height:900}});const H=[];p.on('pageerror',e=>H.push(e.message));
await p.goto('http://127.0.0.1:'+P+'/index.html');await p.waitForTimeout(5500);
await p.evaluate(()=>{window.__k=[];let s=0;(function f(t){if(window.__olc){if(s)__k.push(t-s);s=t}else s=0;requestAnimationFrame(f)})(0)});
const olc=async f=>{await p.evaluate(()=>{__k.length=0;window.__olc=1});await f();return p.evaluate(()=>{window.__olc=0;const q=__k.slice(1).sort((a,b)=>a-b);return{o:Math.round(q[q.length>>1]||0),e:Math.round(q.at(-1)||0)}})};
const ciz=async(x,y,n=40)=>{await p.mouse.move(x,y);await p.mouse.down();for(let i=1;i<n;i++){await p.mouse.move(x+i*4,y+30*Math.sin(i/6));await new Promise(r=>setTimeout(r,8))}await p.mouse.up()};
for(const m of KL){
 await p.evaluate(m=>{page().layers.forEach(l=>l.objects=[]);page()._undo=[];view.s=1;OZEL.simetri(false);OZEL.simetri('12');setTool('rgb');proNeon.set(m);redraw()},m);
 for(let i=0;i<5;i++)await ciz(860+i*22,300+i*32);const D=await p.evaluate(()=>DPR);await p.waitForTimeout(300);
 const bos=await olc(()=>p.waitForTimeout(1800)),c1=await olc(()=>ciz(900,560,60));await p.evaluate(()=>setTool('smart'));const c2=await olc(()=>ciz(880,240,60));
 const kay=await olc(async()=>{await p.mouse.move(700,450);for(let i=0;i<40;i++){await p.mouse.wheel(0,i<20?12:-12);await new Promise(r=>setTimeout(r,16))}});
 const n=await p.evaluate(()=>[layer().objects.length,DPR]);
 chk('12 dilim · '+m,[bos,c1,c2,kay].every((q,i)=>q.o<=SINIR&&q.e<=SINIR*[7,4,4,6][i])&&n[0]===168&&n[1]===2,`boşta ${bos.o}/${bos.e} · RGB çizerken ${c1.o}/${c1.e} · akıllı çizerken ${c2.o}/${c2.e} · kaydırırken ${kay.o}/${kay.e} ms · nesne ${n[0]} · netlik ${D}→${n[1]}`)}
chk('hata yok',!H.length,H.join());console.log(`\n  ${ok} geçti, ${bad} kaldı`);await b.close();process.exit(bad?1:0)})()
