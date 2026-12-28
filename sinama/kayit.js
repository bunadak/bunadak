/* KAYIT GÜVENLİĞİ: eski sürümde (8953) ve şimdi (8931) */
const {chromium}=require('playwright'),fs=require('fs');const P=process.argv[2]||8931;(async()=>{const b=await chromium.launch({args:['--no-sandbox']});const p=await b.newPage({viewport:{width:1200,height:800}});let ok=0,k=0;const chk=(n,c,d)=>{c?ok++:k++;console.log((c?'  ✓ ':'  ✗ ')+n,c?'':JSON.stringify(d))};p.on('pageerror',e=>chk('sayfa hatası',0,e.message));
await p.goto('http://127.0.0.1:'+P+'/index.html');await p.waitForTimeout(6200);await p.evaluate(()=>localStorage.setItem('notis_board_save','1'));
const r=await p.evaluate(async()=>{const rd=(st,id)=>new Promise(r=>{const q=indexedDB.open('notis_lib');q.onsuccess=()=>{const g=q.result.transaction(st).objectStore(st).get(id);g.onsuccess=()=>r(g.result)}});const bek=ms=>new Promise(r=>setTimeout(r,ms));window.rd=rd;
 const S=n=>({type:'stroke',tool:'ball',color:'#111827',size:3,opacity:1,points:[{x:n,y:100,p:.6},{x:n+50,y:200,p:.6},{x:n+90,y:150,p:.6}]});
 const o={};layer().objects.push(S(10));await LIB.saveNow();const A=LIB.currentId();
 // sayfaya görsel ekle, çiz ve kayıt sürerken yeni tahtaya geç
 const c=document.createElement('canvas');c.width=c.height=900;const g=c.getContext('2d');for(let i=0;i<9000;i++){g.fillStyle='hsl('+i+',80%,50%)';g.fillRect(Math.random()*900,Math.random()*900,9,9)}
 page().bg=c.toDataURL('image/png');layer().objects.push(S(200));LIB.fresh();const B=LIB.currentId();doc={title:'Adsız Tahta',pages:[newPage('blank')]};curLayerId=doc.pages[0].layers[0].id;cur=0;
 await bek(900);const a=JSON.parse((await rd('data',A)).json),bb=await rd('data',B);o.a=a.pages[0].layers[0].objects.length;o.b=!!bb;
 // süren yazmayı bekleme
 page().bg=c.toDataURL('image/png')+'';for(let i=0;i<300;i++)layer().objects.push(S(i));LIB.saveNow();await LIB.saveNow();const t=await rd('data',B);o.c=t?JSON.parse(t.json).pages[0].layers[0].objects.length:0;return o});
chk('kayıt sürerken yeni tahta: eski çalışmanın son çizgisi durdu',r.a===2,r);chk('eski çizim yeni kimliğe yazılmadı',!r.b,r);chk('ikinci kayıt çağrısı yazmanın bitmesini bekledi',r.c===300,r);
// yazma hatası: sonraki kayıt yeniden dener
if(P==8931){const h=await p.evaluate(async()=>{const op=IDBObjectStore.prototype.put;let n=0;IDBObjectStore.prototype.put=function(...a){if(this.name==='data'&&n++<1)throw new DOMException('dolu','QuotaExceededError');return op.apply(this,a)};layer().objects.push({type:'stroke',tool:'ball',color:'#111827',size:3,opacity:1,points:[{x:1,y:1,p:.5},{x:90,y:90,p:.5}]});await LIB.saveNow();await LIB.saveNow();IDBObjectStore.prototype.put=op;const t=await rd('data',LIB.currentId());return JSON.parse(t.json).pages[0].layers[0].objects.length});chk('yazma hatasından sonra yeniden denendi',h===301,h)}
console.log(`  ${ok} geçti, ${k} kaldı`);await b.close()})();
