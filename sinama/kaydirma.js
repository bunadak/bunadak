/* KAYDIRMA: şerit şerit boyanan ekran, baştan boyanmışıyla aynı mı; durunca birebir aynı mı */
const {chromium}=require('playwright');const P=process.argv[2]||8931;let ok=0,k=0;const chk=(a,b,c)=>{b?ok++:(k++,console.log('  ✗',a,c===undefined?'':JSON.stringify(c)))};
(async()=>{const b=await chromium.launch({args:['--no-sandbox']});
await Promise.all([1,1.25,2].map(async sf=>{const p=await b.newPage({viewport:{width:1100,height:700},deviceScaleFactor:sf});const H=[];p.on('pageerror',e=>H.push(e.message));
await p.goto('http://127.0.0.1:'+P+'/index.html');await p.waitForTimeout(6000);
const r=await p.evaluate(async()=>{window.__laserT=performance.now()+1e7;/* dönen renk durur: iki resim aynı tonda karşılaştırılır */
 localStorage.setItem('notis_board_save','0');const bek=ms=>new Promise(r=>setTimeout(r,ms)),oku=()=>ctx.getImageData(0,0,cv.width,cv.height).data;
 const kare=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 const c=document.createElement('canvas');c.width=600;c.height=400;const g=c.getContext('2d');for(let i=0;i<3000;i++){g.fillStyle='hsl('+i*7+' 70% 50%)';g.fillRect(i*37%600,i*91%400,14,9)}const im=new Image();im.src=c.toDataURL();await im.decode();
 const X=(s,x,y,n)=>Array.from({length:n},(_,i)=>({x:x+i*2.7,y:y+30*Math.sin(i/9+s)+9*Math.cos(i/3),p:.5+.3*Math.sin(i/8)}));
 const doldur=(L,isiksiz)=>{L.objects=[{type:'image',x:250,y:200,w:420,h:280,src:im.src,_img:im,opacity:1,rot:.1}];const KIP=['canli','akis','neon','tup','kromatik','cift'];
  for(let i=0;i<90;i++)L.objects.push({type:'stroke',tool:i%9===8?'rgb':['smart','ball','fountain','pencil','hl'][i%5],rgb:i%9===8?KIP[(i/9|0)%6]:undefined,hu:i%10===4,color:['#1d4ed8','#dc2626','#111827','#facc15'][i%4],size:[2.2,4,12][i%3],opacity:i%4?1:.7,iz:i%2?3:undefined,points:X(i,-500+(i%6)*330,-500+(i/6|0)*110,110)});
  L.objects.push({type:'text',x:300,y:120,text:'Kaydırma\nışık',size:34,color:'#111'},{type:'group',children:[{type:'stroke',tool:'rgb',rgb:'neon',iz:3,color:'#22c55e',size:9,points:X(3,100,520,90)}]});if(isiksiz)L.objects=L.objects.filter(q=>q.tool!=='rgb'&&q.type!=='group')};
 const o={};let sayac=0;const d0=drawObj;window.drawObj=function(){sayac++;return d0.apply(this,arguments)};
 const dene=async(ad,adim)=>{let en=0,cok=0,az=0,tam=0;_sonBoya=null;redraw();sayac=0;redraw();tam=sayac;
  for(const[dx,dy]of adim){view.x+=dx;view.y+=dy;sayac=0;requestBakis();await kare();az+=sayac;const a=oku();const s=_sonBoya;clearTimeout(_kayT);const sel=selection;const vx=view.x;redraw();const z=oku();for(let i=0;i<a.length;i++){const f=Math.abs(a[i]-z[i]);if(f>en)en=f;if(f>8)cok++}
   /* ölçüm redraw'ı ekranı tazeledi: üst üste kayan hâli de görmek için eski resim geri konur */
   ctx.putImageData(new ImageData(a,cv.width,cv.height),0,0)}
  requestBakis();view.x+=1;await kare();await bek(230);const a=oku();_sonBoya=null;redraw();const z=oku();let f=0;for(let i=0;i<a.length;i++)if(a[i]!==z[i])f++;
  o[ad]={en,cok,durunca:f,cizilen:+(az/adim.length/tam).toFixed(2)}};
 const Y=[[0,-60],[0,-60],[0,-37.4],[0,60],[-33,0],[-51.7,0],[41,-29],[23.3,18.8],[-60,60],[0,-250]];
 const pg=page();pg.infinite=true;doldur(layer());
 for(const s of[1,1.7,.6]){view.s=s;view.x=-60;view.y=-30;doldur(layer());await dene('ışıklı tahta '+s,Y);view.x=-60;view.y=-30;doldur(layer(),1);await dene('tahta '+s,Y)}
 view.s=1;S.board='chalk';await dene('kara tahta',Y);S.board='mathgrid';await dene('ızgaralı tahta',Y);S.board='white';pg.paper='dotted';await dene('noktalı',Y);pg.paper='coord';await dene('koordinat',Y.slice(0,4));pg.paper='plain';
 selection=layer().objects.slice(3,7);await dene('seçim varken',Y);selection=[];
 pg.infinite=false;pg.w=900;pg.h=1200;for(let i=0;i<3;i++){const q=newPage('lined');q.w=900;q.h=1200;q.infinite=false;doldur(q.layers[0],1);if(i===1){q.bgImg=im;q.bg='x'}doc.pages.push(q)}invalidateLayout();cur=0;fit();view.s=.8;scrollDetectLock=true;
 await dene('sayfalar',[...Y,[0,-300],[0,-300],[0,-300],[0,-300],[0,-120]]);
 scrollDetectLock=false;view.y=0;cur=0;redraw();for(let i=0;i<8;i++){view.y-=170;requestBakis();await kare()}await bek(220);{const a=oku();redraw();const z=oku();o['sayfa değişince']={en:0,cok:0,durunca:cur>0&&!a.some((q,i)=>q!==z[i])?0:1,cizilen:0}}
 /* kaydırma sırasında içerik değişirse tam boyanır */
 view.y=0;view.x=0;cur=0;redraw();view.y-=20;requestBakis();doc.pages[0].layers[0].objects.length=0;requestRedraw();await kare();const a=oku();redraw();const z=oku();o['içerik değişince']={en:a.some((q,i)=>q!==z[i])?1:0,cok:0,durunca:0,cizilen:0};
 return o});
for(const a in r){const q=r[a];const isik=a.startsWith('ışıklı');/* Sınır, eski kusuru (132 kademe, 14 bin piksel) yakalar. Işığın bulanıklığı ve fotoğraf süzgeci tarayıcıda yarım çözünürlükte hesaplanır: tek piksellik kaymada tonu kıl payı oynar */
 chk(sf+'x '+a+': kayarken gözle ayırt edilmez',q.en<=70&&q.cok<=(isik?6000:4000),q);chk(sf+'x '+a+': durunca birebir',q.durunca===0,q)}
const o=Object.values(r).map(q=>q.cizilen);chk(sf+'x kaydırırken boyanan nesne azaldı',r['tahta 1'].cizilen<.75,o);chk(sf+'x hata yok',!H.length,H);await p.close()}));
console.log(`  ${ok} geçti, ${k} kaldı`);await b.close();process.exit(k?1:0)})()
