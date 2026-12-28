const {chromium}=require('playwright');const fs=require('fs');const port=process.argv[2]||8931;
let ok=0,bad=0;const chk=(a,k,d)=>{k?ok++:bad++;console.log((k?'  ✓ ':'  ✗ ')+a+(k?'':'  → '+JSON.stringify(d)))};
(async()=>{const b=await chromium.launch({args:['--no-sandbox']});const c=await b.newContext({viewport:{width:1366,height:768},deviceScaleFactor:1.25});
 const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://127.0.0.1:'+port+'/index.html');await p.waitForTimeout(6000);
 const yuk=(f)=>p.evaluate(async(b64)=>{const bin=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));await importPDF(new File([bin],'Ders Notu.pdf',{type:'application/pdf'}))},fs.readFileSync(f).toString('base64'));
 const bekle=(ms=6000)=>p.evaluate(async ms=>{const t=performance.now();while(!page().bgImg&&performance.now()-t<ms)await new Promise(r=>setTimeout(r,20));return !!page().bgImg},ms);
 const koyu=()=>p.evaluate(()=>{const d=ctx.getImageData(0,0,cv.width,cv.height).data;let n=0;for(let i=0;i<d.length;i+=64)if(d[i]<90)n++;return n});
 await p.evaluate(()=>{window.__dl=[];window.dl=dl=async(u,n)=>{__dl.push([n,u]);return n}}).catch(()=>{});
 await yuk('t24r.pdf');chk('resimli PDF açıldı',await p.evaluate(()=>doc.pages.length)===24);chk('sayfa çizildi',await bekle());
 await p.waitForTimeout(400);chk('metin ekranda',await koyu()>500,await koyu());
 const id=await p.evaluate(()=>LIB.currentId());
 await p.evaluate(()=>{layer().objects.push({type:'stroke',tool:'ball',color:'#EF4444',size:6,opacity:1,points:[{x:100,y:100,p:.6},{x:300,y:200,p:.6},{x:500,y:150,p:.6},{x:700,y:300,p:.6}]});redraw();LIB.dirty()});await p.waitForTimeout(1600);
 const boy=await p.evaluate(async id=>JSON.stringify(await new Promise(r=>{const q=indexedDB.open('notis_lib');q.onsuccess=()=>{const g=q.result.transaction('data').objectStore('data').get(id);g.onsuccess=()=>r(g.result)}})).length,id);
 chk('kayıt küçük (<40 KB)',boy<40000,boy);
 await p.evaluate(()=>gotoPage(20));chk('21. sayfaya atlayınca çizildi',await bekle());
 // çoğalt / sil
 await p.evaluate(()=>dupPage(20));await p.waitForTimeout(700);chk('çoğaltılan sayfa çizildi',await bekle()&&await p.evaluate(()=>doc.pages.length===25&&page().bg==='pdf:21'));
 await p.waitForTimeout(1500);await p.evaluate(()=>LIB.saveNow());// yeniden aç (uygulama kapanışta tam olarak bunu bekler)
 await p.reload();await p.waitForTimeout(6500);await p.evaluate(id=>LIB.openWork(id),id);chk('yeniden açınca çizildi',await bekle());
 chk('çizim duruyor',await p.evaluate(()=>doc.pages[0].layers[0].objects.length)===1);
 chk('küçük resim var',await p.evaluate(async id=>{const m=(await LIB.all()).find(x=>x.id===id);return m.thumb.length>2000},id));
 // paket
 const pk=await p.evaluate(async()=>{const s=await notisPaket();await importNotis(new File([s],'x.notis'));return s.length});
 {const t=Date.now(),bk=await bekle(),dd=await p.evaluate(id=>[LIB.currentId()!==id,doc.pages.length,cur],id);chk('.notis gidiş dönüşü',bk&&dd[0]&&dd[1]===25,[pk,bk,dd,Date.now()-t]);}
 // dışa aktarma
 const pdf=await p.evaluate(async()=>{proExport.setRange('1,21');const u=await buildPDFDataURL();proExport.setRange('');return u.length});
 chk('PDF dışa aktarma',pdf>40000&&pdf<3e6,pdf);
 const svg=await p.evaluate(async()=>{gotoPage(3);await proPdfHD.hazirla(page().id,1600);return pageToSVG(page()).includes('data:image/jpeg')});chk('SVG sayfa görselini içerir',svg);
 // yan panel küçük resimleri
 await p.evaluate(()=>{$('#sideBtn').click()});await p.waitForTimeout(1500);
 chk('sayfa paneli küçük resimleri',await p.evaluate(()=>doc.pages.slice(0,2).every(x=>x._th)));
 // derin yakınlaştırma
 await p.evaluate(()=>{$('#sideBtn').click();setZoom(6)});await p.waitForTimeout(1800);
 chk('%600: görünen dilim tam keskinlikte',await p.evaluate(()=>proPdfHD.durum().dilim));
 // hızlı kaydırma: bütün sayfaları gez, boş kalmasın
 const bos=await p.evaluate(async()=>{fit();for(let i=0;i<doc.pages.length;i+=2){gotoPage(i);await new Promise(r=>setTimeout(r,40))}await new Promise(r=>setTimeout(r,1500));return [page().bgImg?1:0,proPdfHD.durum().bellek]});
 chk('hızlı gezinti sonrası dolu, bellek sınırlı',bos[0]&&bos[1]<520,bos);
 // şifreli
 const s=yuk('tsifre.pdf');await p.waitForSelector('.ask-dlg .ask-val');await p.fill('.ask-val','yanlis');await p.click('.ask-yes');await p.waitForTimeout(900);
 chk('yanlış şifrede yeniden sorar',await p.evaluate(()=>/yanlış/i.test(document.querySelector('.ask-dlg .ask-t')?.textContent||'')));
 await p.fill('.ask-val','gizli');await p.click('.ask-yes');await s;chk('şifreli PDF açıldı',await bekle()&&await p.evaluate(()=>doc.pages.length===3));
 const n0=await p.evaluate(async()=>(await LIB.all()).length);
 await p.evaluate(async()=>{await importPDF(new File(['bu pdf degil'],'bozuk.pdf'))});
 chk('bozuk dosya: kayıt oluşmaz, açık belge durur',await p.evaluate(async n=>(await LIB.all()).length===n&&doc.pages.length===3,n0));
 chk('bozuk dosyadan sonra açık PDF hâlâ çizilir',await p.evaluate(async()=>{gotoPage(2);await new Promise(r=>setTimeout(r,1500));return !!page().bgImg}));
 chk('sayfa hatası yok',!er.length,er.slice(0,3));
 console.log('\n  '+ok+' geçti, '+bad+' kaldı');await b.close();process.exit(bad?1:0)})();
