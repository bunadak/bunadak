/* SİMETRİ · ÖZELLİKLER — kova, silgi, geri al, sayfa merkezi, Esc, renk, kayıt. node simozel.js [kapı] */
const {chromium}=require('playwright');const P=process.argv[2]||8931;let ok=0,bad=0;const chk=(a,c,d)=>{c?ok++:bad++;console.log((c?'  ✓ ':'  ✗ ')+a+(c?'':'  '+JSON.stringify(d)))};
(async()=>{const b=await chromium.launch({args:['--no-sandbox']});const p=await b.newPage({viewport:{width:1500,height:900}});p.on('pageerror',e=>chk('sayfa hatası',false,e.message));await p.goto('http://127.0.0.1:'+P+'/index.html');await p.waitForTimeout(4200);
const E=(f,a)=>p.evaluate(f,a),w=ms=>p.waitForTimeout(ms),n=()=>E(()=>layer().objects.length),bas=async k=>{await p.keyboard.press(k);await w(120)};
const ciz=async L=>{await p.mouse.move(...L[0]);await p.mouse.down();for(let i=1;i<L.length;i++){const[a,c]=L[i-1],[d,e]=L[i];for(let j=1;j<=8;j++)await p.mouse.move(a+(d-a)*j/8,c+(e-c)*j/8)}await p.mouse.up();await w(60)};
const temiz=k=>E(k=>{page().layers.forEach(l=>l.objects=[]);page()._undo=[];OZEL.simetri(false);if(k)OZEL.simetri(k);setTool('ball');redraw()},k);
await temiz('dikey');const M=await E(()=>{const r=cv.getBoundingClientRect(),m=toDocCenterLocal(),o=curOff();return[r.left+view.x+(m.x+o.x)*view.s,r.top+view.y+(m.y+o.y)*view.s]});const X=M[0],Y=M[1];
/* kova */
const kare=[[X+80,Y-120],[X+240,Y-120],[X+240,Y+20],[X+80,Y+20],[X+80,Y-120]];await ciz(kare);chk('kare iki yanda',await n()===2,await n());
await E(()=>setTool('kova'));await p.mouse.click(X+160,Y-50);await w(250);let r=await E(()=>{const d=layer().objects.filter(o=>o.dol).map(bboxOf);return[d.length,...d.map(q=>Math.round((q.x0+q.x1)/2))]});const mx=await E(()=>Math.round(toDocCenterLocal().x));
chk('kova iki yanı da doldurur',r[0]===2&&Math.abs(r[1]+r[2]-2*mx)<=2,[r,mx]);await bas('Control+z');chk('kova tek adımda geri alınır',await E(()=>layer().objects.filter(o=>o.dol).length)===0);
/* tek yanda kapalı alan: öbür yana boya taşmaz */
await temiz();await ciz(kare);await E(()=>{OZEL.simetri('dikey');setTool('kova')});await p.mouse.click(X+160,Y-50);await w(250);r=await E(()=>layer().objects.filter(o=>o.dol).length);chk('eşi olmayan alana boya konmaz',r===1,r);
/* silgi */
await temiz('dikey');await ciz([[X+90,Y+60],[X+260,Y+60]]);await E(()=>{S.eraseSplit=false;setTool('eraser')});await ciz([[X+160,Y+40],[X+162,Y+80]]);chk('silgi iki yanı da siler',await n()===0,await n());await bas('Control+z');chk('geri alınca ikisi de gelir',await n()===2,await n());
await E(()=>{S.eraseSplit=true;setTool('eraser')});await ciz([[X+160,Y+40],[X+162,Y+80]]);r=await E(()=>layer().objects.length);chk('kısmi silgi iki yanda da böler',r===4,r);await E(()=>{S.eraseSplit=false});
/* on iki dilim: renk değiştirirken simetri ve kopya sayısı korunur */
await temiz('12');await E(()=>setTool('rgb'));for(const[i,m]of[[0,'canli'],[1,'neon'],[2,'tup'],[3,'kromatik']]){await E(m=>proNeon.set(m),m);await ciz([[X+60+i*18,Y-70],[X+130+i*18,Y-90]])}chk('RGB kipi değişince simetri sürer',await n()===96&&await E(()=>OZEL.eslesme().length)===23,await n());
await E(()=>{setTool('ball');penColor='#E03131';buildSwatches()});await ciz([[X+60,Y-20],[X+130,Y-30]]);r=await E(()=>[layer().objects.length,...new Set(layer().objects.slice(-24).map(o=>o.color))]);chk('renk bütün kopyalarda',r.join()==='120,#E03131',r);
await bas('Control+z');chk('24 kopya tek adımda geri alınır',await n()===96,await n());await bas('Control+y');chk('yinele',await n()===120,await n());
/* Esc simetriyi kapatmaz */
await E(()=>openSettings());await w(200);await bas('Escape');await bas('Escape');chk('Esc simetriyi kapatmaz',await E(()=>OZEL.eslesme().length)===23);await bas('F6');chk('F6 kapatır',await E(()=>OZEL.eslesme().length)===0);await bas('F6');chk('F6 yeniden açar, dilim sayısı hatırlanır',await E(()=>OZEL.eslesme().length)===23);
/* kopyanın geçişi kayıtta kalır, bozuk değer çökertmez */
r=await E(()=>{const s=JSON.parse(JSON.stringify(serializePage(page()),jsonSafe)),q=sanitizePage(s);const c=q.layers.flatMap(l=>l.objects).filter(o=>o.sy).length;layer().objects.forEach(o=>{if(o.sy)o.sy='bozuk'});redraw();return c});chk('kopyanın renk yönü kaydediliyor',r>0,r);
/* eksenler, cetvel kendi tuvalinde */
r=await E(()=>[!!document.getElementById('aletK')&&!aletK.hidden,OZEL.bos(),kaplamaBos()]);chk('eksenler çizim tuvalini meşgul etmiyor',r.join()==='true,true,true',r);await bas('F6');r=await E(()=>aletK.hidden);chk('simetri kapanınca eksenler gider',r===true,r);
console.log(`\n  ${ok} geçti, ${bad} kaldı`);await b.close();process.exit(bad?1:0)})();
