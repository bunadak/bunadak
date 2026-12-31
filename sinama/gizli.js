/* GİZLİ KISAYOLLAR (Alt + harf): on tanesi de gerçek tuş ve fareyle. node gizli.js [kapı] */
const {chromium}=require('playwright');const P=process.argv[2]||8931;let ok=0,bad=0;const chk=(a,c,d)=>{c?ok++:bad++;console.log((c?'  ✓ ':'  ✗ ')+a+(c?'':'  '+JSON.stringify(d)))};
(async()=>{const b=await chromium.launch({args:['--no-sandbox']});const p=await b.newPage({viewport:{width:1500,height:900}});p.on('pageerror',e=>chk('sayfa hatası',false,e.message));await p.goto('http://127.0.0.1:'+P+'/index.html');await p.waitForTimeout(4200);
const E=(f,a)=>p.evaluate(f,a),w=ms=>p.waitForTimeout(ms),tus=async k=>{await p.keyboard.press(k);await w(90)},n=()=>E(()=>page().layers.reduce((a,l)=>a+l.objects.length,0));
const ciz=async L=>{await p.mouse.move(...L[0]);await p.mouse.down();for(let i=1;i<L.length;i++){const[a,c]=L[i-1],[d,e]=L[i];for(let j=1;j<=6;j++)await p.mouse.move(a+(d-a)*j/6,c+(e-c)*j/6)}await p.mouse.up();await w(40)};
const harf=(x,y)=>ciz([[x,y],[x+8,y+24],[x+16,y],[x+22,y+24]]),soz=async(x,y,k=3,e=0)=>{for(let i=0;i<k;i++)await harf(x+i*30,y+i*30*e)};
const temiz=()=>E(()=>{page().layers.forEach(l=>l.objects=[]);page()._undo=[];page()._redo=[];selection=[];OZEL.simetri(false);setTool('ball');penColor='#1971C2';redraw()});
/* S */
await temiz();await soz(400,300,1);await soz(620,300,1);await E(()=>{S.eraseSplit=false;setTool('eraser')});await ciz([[395,310],[425,314]]);const n1=await n();await E(()=>setTool('ball'));await soz(400,500,2);await tus('Alt+s');chk('S silineni getirir, sonradan yazılan durur',n1===1&&await n()===4,[n1,await n()]);await tus('Control+z');chk('S geri alınır',await n()===3,await n());
await temiz();await soz(400,300,1);await E(()=>{S.eraseSplit=true;setTool('eraser')});await ciz([[398,312],[424,312]]);const nb=await n();await tus('Alt+s');chk('S kısmi silinen çizgiyi parçaları bırakmadan toparlar',nb!==1&&await n()===1,[nb,await n()]);await E(()=>{S.eraseSplit=false});
await temiz();await soz(400,300,3);await tus('Control+a');await tus('Delete');await tus('Alt+s');chk('S Del ile silineni getirir',await n()===3);
/* E */
await temiz();await soz(400,300,1);const v0=await E(()=>({...view}));await E(()=>{view.x-=3000;view.y-=1200;view.s=1.6;redraw()});const v1=await E(()=>({...view}));await tus('Alt+e');let v=await E(()=>({...view}));chk('E son yazılan yere döner',Math.abs(v.x-v0.x)<1&&Math.abs(v.y-v0.y)<1&&Math.abs(v.s-v0.s)<1e-6,[v,v0]);await tus('Alt+e');v=await E(()=>({...view}));chk('E ikinci basışta geri gelir',Math.abs(v.x-v1.x)<1&&Math.abs(v.s-v1.s)<1e-6,[v,v1]);await E(v=>{Object.assign(view,v);redraw()},v0);
/* W */
await temiz();await soz(350,300,3);await soz(560,300,4);await tus('Alt+w');let r=await E(()=>[tool,selection.length]);chk('W son sözcüğü seçer',r.join()==='select,4',r);await tus('Alt+w');r=await E(()=>selection.length);chk('W yeniden: önceki sözcük de',r===7,r);
/* C */
await temiz();await soz(350,300,3);await E(()=>{penColor='#E03131'});await tus('Alt+c');r=await E(()=>layer().objects.map(o=>o.color).join());chk('C yalnız son çizgiyi boyar',r==='#1971C2,#1971C2,#E03131',r);await tus('Alt+c');r=await E(()=>layer().objects.filter(o=>o.color==='#E03131').length);chk('C yeniden: bir önceki de',r===2,r);await tus('Control+z');await tus('Control+z');r=await E(()=>layer().objects.filter(o=>o.color==='#1971C2').length);chk('C geri alınır',r===3,r);
/* L */
await temiz();{const D=[];for(let i=0;i<=26;i++)D.push([600+80*Math.cos(i/26*6.28)+(i%3),350+78*Math.sin(i/26*6.28)-(i%2)*2]);await ciz(D)}await tus('Alt+l');r=await E(()=>{const o=layer().objects[0];return[layer().objects.length,!!o.straight]});chk('L çizgiyi şekle çevirir',r.join()==='1,true',r);await tus('Control+z');chk('L geri alınır',!await E(()=>layer().objects[0].straight));
/* A */
await temiz();await soz(350,300,8,.2);const eg=()=>E(()=>{const c=layer().objects.map(o=>{const k=bboxOf(o);return[(k.x0+k.x1)/2,(k.y0+k.y1)/2]});return(c.at(-1)[1]-c[0][1])/(c.at(-1)[0]-c[0][0])});const e0=await eg();await tus('Alt+a');const e1=await eg();chk('A satırı yataya getirir',Math.abs(e0)>.17&&Math.abs(e1)<.02,[e0,e1]);await tus('Control+z');chk('A geri alınır',Math.abs(await eg()-e0)<1e-6);
/* M */
await temiz();await soz(400,250,2);await soz(400,420,2);await p.mouse.move(420,350);const Y=()=>E(()=>layer().objects.map(o=>Math.round(bboxOf(o).y0)));const y0=await Y();await tus('Alt+m');const y1=await Y();chk('M yalnız alttakini iter',y1[0]===y0[0]&&y1[2]===y0[2]+60&&y1[3]===y0[3]+60,[y0,y1]);await tus('Alt+Shift+M');chk('Shift+M geri toplar',(await Y()).join()===y0.join(),await Y());
await tus('Alt+Shift+M');await tus('Alt+Shift+M');await tus('Alt+Shift+M');r=await Y();chk('Shift+M üst satıra bindirmez',r[2]>=y0[0]+24,r);
/* D */
await temiz();await soz(400,300,3);await p.mouse.move(800,500);await w(40);await tus('Alt+d');await p.mouse.move(800,650);await tus('Alt+d');r=await E(()=>{const O=layer().objects,q=O.slice(3,6).map(bboxOf),f=localPt({clientX:800,clientY:500});return[O.length,Math.round((Math.min(...q.map(k=>k.x0))+Math.max(...q.map(k=>k.x1)))/2-f.x),Math.round((Math.min(...q.map(k=>k.y0))+Math.max(...q.map(k=>k.y1)))/2-f.y)]});chk('D imlece damgalar, art arda basılır',r[0]===9&&Math.abs(r[1])<=1&&Math.abs(r[2])<=1,r);
/* K */
await temiz();await soz(400,300,2);await E(()=>{penColor='#E03131'});await soz(400,420,3);await p.mouse.move(404,312);await w(40);await tus('Alt+k');r=await E(()=>[selection.length,selection[0]&&selection[0].color]);chk('K benzerlerini seçer',r.join()==='2,#1971C2',r);
/* H */
await temiz();await soz(400,300,3);const pik=()=>E(()=>{const f=ctx.getImageData(300*DPR,150*DPR,400*DPR,300*DPR).data;let a=0;for(let i=0;i<f.length;i+=4)if(f[i]<120)a++;return a});const k0=await pik();await p.keyboard.down('Alt');await p.keyboard.down('h');await w(80);const k1=await pik();await p.keyboard.up('h');await p.keyboard.up('Alt');await w(80);chk('H basılıyken çizim yok, bırakınca döner',k0>50&&k1===0&&await pik()===k0,[k0,k1,await pik()]);
/* simetri eşleri tek çizgi sayılır, yazı kutusunda ve pencerede çalışmaz, listede görünür */
await temiz();await E(()=>OZEL.simetri('dort'));await ciz([[900,300],[980,320]]);await E(()=>{penColor='#E03131'});await tus('Alt+c');r=await E(()=>layer().objects.filter(o=>o.color==='#E03131').length);chk('simetride bütün eşler boyanır',r===4,r);
await E(()=>openSettings('keys'));await w(300);const n2=await n();await tus('Alt+d');chk('açık pencerede çalışmaz',await n()===n2);r=await E(()=>[...document.querySelectorAll('.ks-sabit')].filter(q=>/^Alt \+ (Shift \+ )?[A-Z]$/.test(q.dataset.tus)).length);chk('kısayol listesinde on biri de yazıyor',r===11,r);
console.log(`\n  ${ok} geçti, ${bad} kaldı`);await b.close();process.exit(bad?1:0)})();
