/* KAYIT METNİ: parçalı ve önbellekli kayıt, her değişiklikten sonra JSON.stringify'ın yazacağının AYNISINI
   diske yazıyor mu; kapak ve küçük resim çizilirken ekrandaki çizim bozuluyor mu. */
const {chromium}=require('playwright');const P=process.argv[2]||8931;let ok=0,k=0;const chk=(a,b,c)=>{b?ok++:(k++,console.log('  ✗',a,c===undefined?'':JSON.stringify(c).slice(0,300)))};
(async()=>{const b=await chromium.launch({args:['--no-sandbox']});const p=await b.newPage({viewport:{width:1300,height:800}});const H=[];p.on('pageerror',e=>H.push(e.message));
await p.goto('http://127.0.0.1:'+P+'/index.html');await p.waitForTimeout(5000);
const r=await p.evaluate(async()=>{
 localStorage.setItem('notis_board_save','1');
 const rd=(st,id)=>new Promise(r=>{const q=indexedDB.open('notis_lib');q.onsuccess=()=>{const g=q.result.transaction(st).objectStore(st).get(id);g.onsuccess=()=>{q.result.close();r(g.result)}}});
 const asil=()=>JSON.stringify({title:doc.title,cur,pages:doc.pages.map(p=>serializePage(p,true))},jsonSafe);
 const c=document.createElement('canvas');c.width=c.height=300;const g=c.getContext('2d');for(let i=0;i<4000;i++){g.fillStyle='hsl('+i*7+' 70% 50%)';g.fillRect(i*37%300,i*91%300,9,9)}const foto=c.toDataURL('image/png');
 const X=(s,n)=>Array.from({length:n},(_,i)=>s%4===0?{x:100+i*2.13+s,y:200+30*Math.sin(i/9+s),p:.6}:s%4===1?{x:100+i*2+s,y:300+i%7,p:.5,t:i*1.7}:s%4===2?{x:i+s,y:400-i}:{x:i*3+s,y:-0,p:null});
 const L=layer().objects=[];
 for(let i=0;i<40;i++)L.push({type:'stroke',tool:['ball','smart','hl','pencil'][i%4],color:'#1d4ed8',size:3+i%3,opacity:1,iz:i%2?3:undefined,points:X(i,4+i*3),_bb:null});
 const im=new Image();im.src=foto;await im.decode();
 L.push({type:'image',x:10,y:10,w:200,h:200,src:foto,_img:im,opacity:1},{type:'text',x:40,y:60,text:'Işık "tırnak" \\ \n satır \u2028 é',size:20,color:'#111'},{type:'group',children:[{type:'image',x:300,y:10,w:90,h:90,src:foto,_img:im},{type:'stroke',tool:'ball',color:'#000',size:2,points:X(4,30)}]});
 L.push({type:'stroke',tool:'ball',color:'#0a0',size:2,points:X(0,60).map((q,i)=>({...q,ek:i}))});
 const o={};const sin=async(ad,f)=>{if(f)await f();const beklenen=asil();const s=await LIB.saveNow(true);const e=await rd('data',LIB.currentId());o[ad]=s===true&&!!e&&e.json===beklenen||{s,bas:e&&[...e.json].findIndex((q,i)=>q!==beklenen[i]),u:[e&&e.json.length,beklenen.length]}};
 await sin('ilk kayıt');await sin('değişiklik yok');
 await sin('yeni çizgi',()=>L.push({type:'stroke',tool:'smart',color:'#c00',size:4,opacity:.7,iz:3,points:X(8,120)}));
 await sin('taşıma',()=>{L.slice(0,9).forEach(q=>transformObj(q,(x,y)=>({x:x+3,y:y-4})))});
 await sin('tek noktanın yalnız bir sayısı yerinde değişti',()=>{L[12].points[7].y+=1e-9});
 await sin('yalnız basınç değişti',()=>{L[12].points[9].p=.61});
 await sin('noktanın zamanı silindi',()=>{delete L[13].points[5].t});
 await sin('basınç boş oldu',()=>{L[16].points[3].p=null});
 await sin('nokta eklendi',()=>{L[20].points.push({x:1,y:2,p:.3})});
 await sin('renk ve kalınlık',()=>{L[3].color='#0f0';L[3].size=9;L[4].opacity=.25});
 await sin('fotoğraf değişti',()=>{L[40].src=foto.slice(0,-40)+'A'.repeat(36)+foto.slice(-4)});
 await sin('gruptaki çizgi yerinde oynadı',()=>{L[42].children[1].points[2].x=77.125});
 await sin('geri al',()=>{snapshotDeep();transformObj(L[5],(x,y)=>({x:x*2,y}));undo()});
 await sin('silgi',()=>{snapshot();page().layers[0].objects.splice(3,6)});
 await sin('silgiyi geri al',()=>undo());
 await sin('yeni katman ve kapalı katman',()=>{page().layers.push(newLayer('İki "2"'));page().layers[0].visible=false});
 page().layers[0].visible=true;
 await sin('yeni sayfa',()=>{doc.pages.push(newPage('lined'));doc.pages[0].infinite=false;invalidateLayout()});
 await sin('sayfa görseli',()=>{doc.pages[1].bg=foto});
 const u1=(await rd('meta',LIB.currentId())).updatedAt;await new Promise(r=>setTimeout(r,30));
 await sin('yalnız sayfa değişti',()=>{gotoPage(1)});o['yalnız sayfa değişince tarih ve kapak aynı']=(await rd('meta',LIB.currentId())).updatedAt===u1&&(await rd('meta',LIB.currentId())).thumb.length>800;
 const id=LIB.currentId(),json=(await rd('data',id)).json;gotoPage(0);await LIB.saveNow(true);const js=(await rd('data',id)).json;
 LIB.fresh();doc={title:'Adsız Tahta',pages:[newPage('blank')]};cur=0;curLayerId=doc.pages[0].layers[0].id;await LIB.openWork(id,true);await new Promise(r=>setTimeout(r,800));
 o['açılınca aynı belge']=JSON.stringify(doc.pages[0].layers[0].objects,jsonSafe)===JSON.stringify(JSON.parse(js).pages[0].layers[0].objects);
 const once=(await rd('meta',id)).updatedAt;await LIB.saveNow(true);o['açılış yeni kayıt doğurmadı']=(await rd('meta',id)).updatedAt===once;
 /* büyük belge işçiden yazılır; işçi bozulursa eski yol */
 const W0=window.Worker;let isciSay=0,posta=0;window.Worker=class extends W0{constructor(u){super(u);isciSay++}postMessage(m){posta+=JSON.stringify(m).length;super.postMessage(m)}};
 const B=page().layers[0].objects;for(let i=0;i<260;i++)B.push({type:'stroke',tool:'smart',color:'#00c',size:2,iz:3,points:Array.from({length:400},(_,j)=>({x:i+j*1.123456,y:j*.7654321+i,p:.5}))});
 await sin('büyük belge');o['büyük belge işçiden yazıldı']=isciSay===1||isciSay;const p1=posta;posta=0;
 await sin('büyük belgede tek nokta',()=>{B[B.length-5].points[30].y+=.5});o['yalnız değişen parça gitti']=p1>2.5e6&&posta<p1/8||{p1,posta};
 await sin('büyük belgede silme ve ekleme',()=>{B.splice(B.length-40,20);B.push({type:'stroke',tool:'smart',color:'#0cc',size:2,points:X(3,300)})});
 await Promise.all([LIB.saveNow(true),(B[50].points[0].x+=1,LIB.saveNow(true)),(B[51].points[0].x+=1,LIB.saveNow(true))]);await sin('art arda üç kayıt');
 window.Worker=class{constructor(){throw new Error('engelli')}};LIB.fresh();await new Promise(r=>setTimeout(r,400));
 doc.pages[0].layers[0].objects=[];await LIB.saveNow(true);doc.pages[0].layers[0].objects=B;await sin('işçi yoksa eski yol');
 window.Worker=class{constructor(){setTimeout(()=>this.onerror({message:'çöktü'}),60)}postMessage(){}terminate(){}};await sin('işçi çökerse eski yol',()=>{B[52].points[0].x+=1});window.Worker=W0;
 /* kapak ve küçük resim parçalı çizilirken ekran */
 doc.pages.length=1;doc.pages[0].infinite=true;const M=page().layers[0].objects=[];for(let i=0;i<700;i++)M.push({type:'stroke',tool:['ball','fountain','smart'][i%3],color:'#111827',size:2.4,opacity:1,points:Array.from({length:120},(_,j)=>({x:60+(i%14)*85+j*.6,y:90+(i/14|0)*13+7*Math.sin(j/5+i),p:.6}))});
 view.s=1.6;view.x=-40;view.y=-30;redraw();const oku=()=>{const d=ctx.getImageData(0,0,cv.width,cv.height).data;let h=0;for(let i=0;i<d.length;i++)h=Math.imul(h^d[i],16777619);return h};
 const a=oku();const s=LIB.saveNow(true);let ayni=true,n=0;const bitti=s.then(()=>1);while(!(await Promise.race([bitti,new Promise(r=>setTimeout(r,25))]))){n++;redraw();if(oku()!==a)ayni=false;if(INK.q!==DPR*view.s)ayni='ölçek '+INK.q}
 redraw();o['kapak çizilirken ekran aynı']=ayni===true&&oku()===a||{ayni,n};o['kapak dilimlere bölündü']=n>0||n;
 const tk=async()=>{const q=document.createElement('canvas');q.width=248;q.height=350;const it=new Image();it.src=(await rd('meta',LIB.currentId())).thumb;await it.decode();return[it.width,it.height]};o['kapak görseli geçerli']=(await tk())[0]===440;
 const cc=document.createElement('canvas');cc.width=248;cc.height=350;page()._th=null;const K=thumbKey(page());kucukCiz(cc,page(),K);await new Promise(r=>setTimeout(r,2500));
 const dd=document.createElement('canvas');dd.width=248;dd.height=350;const oz=INK.z,oq=INK.q;renderPageTo(dd,page(),248/page().w);INK.z=oz;INK.q=oq;o['küçük resim tek seferde çizilenle aynı']=cc.toDataURL()===dd.toDataURL()&&page()._thK===K;
 return o});
for(const a in r)chk(a,r[a]===true,r[a]);chk('hata yok',!H.length,H);
console.log(`  ${ok} geçti, ${k} kaldı`);await b.close();process.exit(k?1:0)})()
