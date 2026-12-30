/* FOSFORLU FOTOĞRAFIN BİR YANINDAN GİRİP ÖBÜR YANINDAN ÇIKINCA — kullanıcının videosu:
   "fotoğrafı aşan fosfor çizgileri fotonun altına işliyor". "Düzleştir" çizgiyi iki uca indiriyor,
   uçların ikisi de dışarıda kalınca altındaki fotoğraf görülmüyordu. Hem çizerken hem kalem kalkınca,
   içeride ve dışarıda vurgu GÖRÜNMELİ; koyu fotoğraf aydınlanmalı, kararmamalı. */
const {chromium}=require('playwright');const P=process.argv[2]||8931;let ok=0,bad=0;const chk=(n,c,d)=>{c?ok++:bad++;console.log('  '+(c?'✓':'✗')+' '+n+'  '+(d||''))};
const L=a=>.2126*a[0]+.7152*a[1]+.0722*a[2],F=(a,b)=>Math.max(...[0,1,2].map(i=>Math.abs(a[i]-b[i])));
(async()=>{const b=await chromium.launch({args:['--no-sandbox']});const p=await b.newPage({viewport:{width:1400,height:900}});p.on('pageerror',e=>chk('sayfa hatası',0,e.message));
await p.goto('http://127.0.0.1:'+P+'/index.html');await p.waitForTimeout(5000);await p.addStyleTag({content:'#ucFigur,.toast,#toast{visibility:hidden!important}*{transition:none!important;animation:none!important}'});
const px=async Q=>{const s=(await p.screenshot()).toString('base64');return p.evaluate(async([s,Q])=>{const i=new Image();i.src='data:image/png;base64,'+s;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d');g.drawImage(i,0,0);return Q.map(q=>[...g.getImageData(q[0],q[1],1,1).data].slice(0,3))},[s,Q])};
/* fotoğraf ekranda 500..900 × 250..650 */
const kur=(tur,duz,alt,tahta,don)=>p.evaluate(async([tur,duz,alt,tahta,don])=>{doc={...doc,pages:[newPage()]};cur=0;page().infinite=true;S.board=tahta;S.snapHl=duz;S.hlUnder=alt;fixLayer();view.s=1;view.x=0;view.y=0;
 const c=document.createElement('canvas');c.width=c.height=400;const g=c.getContext('2d');g.fillStyle=tur==='acik'?'#e9eef5':'#182234';g.fillRect(0,0,400,400);if(tur==='karisik'){g.fillStyle='#fff';g.fillRect(150,0,100,400)}
 const i=new Image();i.src=c.toDataURL();await i.decode();const r=cv.getBoundingClientRect();layer().objects.push({type:'image',id:'f',x:500-r.left,y:250-r.top,w:400,h:400,rot:don||0,src:i.src,_img:i,opacity:1});
 setTool('hl');penSize=24;S.hlColor='#FFE066';redraw()},[tur,duz,alt,tahta,don]);
let GRUP=false;const TIP={'soldan sağa':[[380,450],[1020,450]],'sağdan sola':[[1020,450],[380,450]],'yukarıdan aşağı':[[600,150],[600,750]],'çapraz':[[420,330],[980,570]],'içeriden dışarı':[[560,450],[1020,450]],'dışarıdan içeri':[[380,450],[840,450]]};
const dene=async(ad,tur,duz,alt,tahta,yol,don)=>{await kur(tur,duz,alt,tahta,don);if(GRUP)await p.evaluate(()=>{const l=layer().objects,i=l.findIndex(o=>o.type==='image');l[i]={type:'group',children:[l[i]]};redraw()});await p.waitForTimeout(80);const [a,z]=TIP[yol],at=t=>[Math.round(a[0]+(z[0]-a[0])*t),Math.round(a[1]+(z[1]-a[1])*t)];
 const T=[.06,.3,.5,.7,.92],Q=T.map(at),once=await px(Q);await p.mouse.move(...a);await p.mouse.down();for(let i=1;i<=24;i++){await p.mouse.move(...at(i/24));if(i%6===0)await p.waitForTimeout(17)}await p.waitForTimeout(250);const canli=await px(Q);await p.mouse.up();await p.waitForTimeout(250);const son=await px(Q);
 const kon=(v)=>Q.every((q,i)=>{const f=F(v[i],once[i]);return f>=28&&(L(once[i])<90?L(v[i])>L(once[i])+20:true)});
 const nk=await p.evaluate(()=>layer().objects.at(-1).points.length);
 chk(`${ad} · ${yol}`,kon(canli)&&kon(son)&&Q.every((q,i)=>F(canli[i],son[i])<=6),`nokta ${nk} · çizerken ${canli.map((v,i)=>F(v,once[i]))} · sonra ${son.map((v,i)=>(L(v)-L(once[i])).toFixed(0))}`)};
for(const y in TIP)await dene('koyu foto, düzleştir',"koyu",true,true,'white',y);
for(const y of['soldan sağa','çapraz']){await dene('koyu foto, serbest','koyu',false,true,'white',y);await dene('koyu foto, düzleştir, üstte','koyu',true,false,'white',y);await dene('karışık foto','karisik',true,true,'white',y);await dene('açık foto','acik',true,true,'white',y);await dene('dönük koyu foto','koyu',true,true,'white',y,.5)}
await dene('kara tahtada açık foto','acik',true,true,'blackboard','soldan sağa');
GRUP=true;for(const y of['soldan sağa','çapraz'])await dene('gruplanmış koyu foto','koyu',true,true,'white',y);GRUP=false;
/* dışa aktarma ve yeniden açma aynı sonucu vermeli */
await dene('dışa aktarmadan önce','koyu',true,true,'white','soldan sağa');
const r=await p.evaluate(async()=>{const im=layer().objects[0],o=layer().objects.at(-1),pg=page();const bak=c=>{const g=c.getContext('2d');return[g.getImageData(200,220,1,1).data[0],g.getImageData(200,350,1,1).data[0]]};
 const pg2=JSON.parse(JSON.stringify({...pg,layers:pg.layers.map(l=>({...l,objects:l.objects.map(q=>{const y={...q};for(const k of Object.keys(y))if(k[0]==='_')delete y[k];return y})}))}));
 for(const q of pg2.layers.flatMap(l=>l.objects))if(q.type==='image'){q._img=im._img}
 for(const l of pg2.layers)for(const q of l.objects)if(q.points)for(const n of q.points){n.x-=im.x;n.y-=im.y}for(const l of pg2.layers)for(const q of l.objects)if(q.type==='image'){q.x=0;q.y=0}
 const oy=o.points[0].y-im.y;pg2.infinite=false;const ek=doc.pages;doc.pages=[pg2];const c=document.createElement('canvas');c.width=pg2.w;c.height=pg2.h;renderPageTo(c,pg2,1);doc.pages=ek;const g=c.getContext('2d');return{v:[...g.getImageData(200,oy|0,1,1).data].slice(0,3),z:[...g.getImageData(200,380,1,1).data].slice(0,3)}});
chk('dışa aktarımda da fotoğrafın üstünde aydınlık',L(r.v)>L(r.z)+20,JSON.stringify(r));
/* yük: fotoğrafın üstünden geçen uzun vurguyla ekranı 200 kez hazırlamak */
const ms=await p.evaluate(()=>{const o=layer().objects.at(-1);o.points=Array.from({length:1500},(_,i)=>({x:200+i*.6,y:300+40*Math.sin(i/60),p:.5}));o._bb=null;cizimSirasi(layer());const t=performance.now();for(let i=0;i<500;i++)hlBolge(o);return(performance.now()-t)/500});
chk('fotoğraf araması ucuz',ms<.3,ms.toFixed(4)+' ms');
console.log(`\n  ${ok} geçti, ${bad} kaldı`);await b.close();process.exit(bad?1:0)})()
