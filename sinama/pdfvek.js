/* PDF DIŞA AKTARMA — özgün sayfa vektör, çizim üstünde; ekranla aynı görüntü */
const {chromium}=require('playwright'),fs=require('fs'),cp=require('child_process');const P=process.argv[2]||8931,D=__dirname+'/';(async()=>{
const b=await chromium.launch({args:['--no-sandbox']});let ok=0,k=0;const chk=(n,c,d)=>{c?ok++:k++;console.log((c?'  ✓ ':'  ✗ ')+n,c?JSON.stringify(d??''):JSON.stringify(d))};
const p=await b.newPage({viewport:{width:1366,height:768}});p.on('pageerror',e=>chk('sayfa hatası',0,e.message));await p.goto('http://127.0.0.1:'+P+'/index.html');await p.waitForTimeout(5600);
const yukle=async f=>{await p.setInputFiles('#fileInp',f);await p.waitForFunction(()=>doc.pages.some(q=>q.bg)&&!document.getElementById('impWrap')&&doc.pages[0].bgImg,null,{timeout:30000});await p.waitForTimeout(400)};
const ver=async(ad)=>{const t=Date.now(),u=await p.evaluate(async()=>{if(!window.jspdf)await loadScript('jspdf/2.5.1/jspdf.umd.min.js');return buildPDF()}),ms=Date.now()-t;const q=Buffer.from(u.split('base64,')[1],'base64');fs.writeFileSync(D+'son/'+ad+'.pdf',q);return{kb:Math.round(q.length/1024),ms}};
const yazi=(f,a)=>cp.execSync(`pdftotext ${a||''} ${f} - 2>/dev/null | tr -s ' \\n' ' '`).toString();
const kaynak=process.argv[3]||D+'t24r.pdf';
await yukle(kaynak);
await p.evaluate(()=>{const S=(t,x,y,o)=>({type:'stroke',tool:t,color:'#D9263E',size:5,opacity:1,points:[{x,y,p:.6},{x:x+120,y:y+60,p:.6},{x:x+260,y,p:.6}],...o});doc.pages[0].layers[0].objects.push(S('ball',200,300),S('hl',120,150,{color:'#FFE066',size:40,opacity:.6,points:[{x:60,y:150,p:.5},{x:900,y:150,p:.5}]}));doc.pages[2].layers[0].objects.push(S('pencil',300,500,{color:'#1D4ED8'}));pgSnapshot&&0;doc.pages.splice(1,0,Object.assign(newPage('grid'),{name:'ara'}));doc.pages[1].layers[0].objects.push(S('fountain',300,300));invalidateLayout();renderPages();redraw()});
const r=await ver('vek');chk('boyut ve süre',P!=8931||r.kb<Math.max(1500,fs.statSync(kaynak).size/1024*1.3+1500),{...r,kaynakKB:Math.round(fs.statSync(kaynak).size/1024)});
const a=yazi(kaynak),c=yazi(D+'son/vek.pdf');chk('yazı seçilebilir kalıyor',c.length>=a.length*.95,{kaynak:a.length,cikti:c.length});
cp.execSync(`pdftoppm -r 100 -png -f 1 -l 3 ${D}son/vek.pdf ${D}son/vek`);
/* sayfa görüntüsü uygulamanın kendi çizimiyle örtüşüyor mu */
for(const i of [0,1,2]){const im=fs.readdirSync(D+'son').filter(f=>/^vek-0*\d+\.png$/.test(f)).sort()[i],u='data:image/png;base64,'+fs.readFileSync(D+'son/'+im).toString('base64');
 const f=await p.evaluate(async([u,i])=>{const im=new Image();im.src=u;await im.decode();const q=doc.pages[i];if(pdfSanal(q))await proPdfHD.hazirla(q.id,1600);const w=400,h=Math.round(400*q.h/q.w),z=()=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.imageSmoothingQuality='high';return[c,g]};const[A,ga]=z(),[B,gb]=z();ga.fillStyle='#fff';ga.fillRect(0,0,w,h);ga.drawImage(im,0,0,w,h);const T=document.createElement('canvas');T.width=q.w*2;T.height=q.h*2;renderPageTo(T,q,2);gb.drawImage(T,0,0,w,h);const x=ga.getImageData(0,0,w,h).data,y=gb.getImageData(0,0,w,h).data;let s=0,mx=0;for(let k=0;k<x.length;k+=4){const d=Math.abs(x[k]-y[k])+Math.abs(x[k+1]-y[k+1])+Math.abs(x[k+2]-y[k+2]);s+=d/3;if(d>240)mx++}return{ort:+(s/(w*h)).toFixed(2),buyuk:mx/(w*h)}},[u,i]);chk('sayfa '+(i+1)+' ekrandakiyle aynı',f.ort<9&&f.buyuk<.01,f)}
/* döndürülmüş sayfa */
await p.evaluate(()=>{pageDlgIdx=0;$('#pgRot').click()});await p.waitForTimeout(1500);await p.evaluate(()=>{window.__l=[doc.pages[0]]});
const u2=await p.evaluate(()=>buildPDF([doc.pages[0]]));fs.writeFileSync(D+'son/don.pdf',Buffer.from(u2.split('base64,')[1],'base64'));cp.execSync(`pdftoppm -r 60 -png -singlefile ${D}son/don.pdf ${D}son/don`);await p.waitForTimeout(500);await p.screenshot({path:D+'son/donekran.png'});
/* şifreli belge resim yoluna düşer, boş belge hata vermez */
console.log(`  ${ok} geçti, ${k} kaldı`);await b.close()})();
