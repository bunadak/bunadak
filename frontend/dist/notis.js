/* ============ EXE DİSK DEPOSU ÖNYÜKLEMESİ ============
   Yerel sunucu, C:\Notis\Data\kv.json içeriğini window.__NOTIS_KV olarak
   belgeye GÖMER. Burada localStorage'a basılır ve sonraki her yazım diske
   aynalanır. Tarayıcıda (sunucu yokken) bu blok kendini devre dışı bırakır. */
(function(){try{
  if(window.__NOTIS_KV==null)return;
  window.__NOTIS_SRV=true;
  /* Çevrimdışı fontlar: Manrope + Sora exe içinden gelir */
  try{var fl=document.createElement('link');fl.rel='stylesheet';fl.href='/libs/fonts/fonts.css';
    document.head.appendChild(fl)}catch(e){}
  var o=window.__NOTIS_KV;
  for(var k in o){try{localStorage.setItem(k,o[k])}catch(e){}}
  /* TOPLU yazım: değişiklikler 400ms biriktirilip TEK istekle diske gider.
     Yazım başarısız olursa görünür uyarı + otomatik yeniden deneme. */
  var q={},qt=null,failN=0;
  function flush(){
    qt=null;var ks=Object.keys(q);if(!ks.length)return;
    var batch=ks.map(function(k){return {k:k,v:q[k]}});q={};
    var x=new XMLHttpRequest();x.open('POST','/kv',true);
    x.setRequestHeader('Content-Type','application/json');
    x.onload=function(){if(x.status===200){failN=0;return}fail(batch)};
    x.onerror=function(){fail(batch)};
    try{x.send(JSON.stringify({batch:batch}))}catch(e){fail(batch)}
  }
  function fail(batch){
    batch.forEach(function(it){if(!(it.k in q))q[it.k]=it.v});   // kaybetme, tekrar dene
    failN++;
    if(failN<=5)qt=qt||setTimeout(flush,1200);
    if(failN===2&&typeof toast==='function')toast('⚠ Ayarlar diske yazılamıyor — tekrar deneniyor',4000);
    if(failN===5&&typeof toast==='function')toast('⚠ Disk yazımı BAŞARISIZ — Ayarlar → Depolama\'ya bak',6000);
  }
  function enq(k,v){q[k]=v;if(!qt)qt=setTimeout(flush,400)}
  var _s=Storage.prototype.setItem,_r=Storage.prototype.removeItem,_c=Storage.prototype.clear;
  Storage.prototype.setItem=function(k,v){_s.call(this,k,v);if(this===window.localStorage)enq(String(k),String(v))};
  Storage.prototype.removeItem=function(k){_r.call(this,k);if(this===window.localStorage)enq(String(k),null)};
  Storage.prototype.clear=function(){_c.call(this);if(this===window.localStorage){q={};var x=new XMLHttpRequest();x.open('POST','/kv',true);x.setRequestHeader('Content-Type','application/json');x.send(JSON.stringify({clear:true}))}};
  window.addEventListener('pagehide',function(){ // kapanışta bekleyenleri güvenle mühürle
    if(qt){clearTimeout(qt)}var ks=Object.keys(q);if(!ks.length)return;
    var batch=ks.map(function(k){return {k:k,v:q[k]}});q={};
    try{navigator.sendBeacon('/kv',new Blob([JSON.stringify({batch:batch})],{type:'application/json'}))}catch(e){}
  });
}catch(e){}})();
/* --- Açılış efekti: 3.1sn sonra veya dokununca sökülür --- */
(function(){
  const sp=document.getElementById('splash');if(!sp)return;
  let done=false;
  const finish=()=>{if(done)return;done=true;try{sp.remove()}catch(e){}};
  setTimeout(finish,3120);
  sp.addEventListener('click',()=>{sp.style.animation='spOut .35s ease forwards';setTimeout(finish,360)});
  sp.addEventListener('animationend',e=>{if(e.animationName==='spOut')finish()});
})();
/* ============================================================
   NOTIS 2.1 — çekirdek
============================================================ */
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const uid=()=>Math.random().toString(36).slice(2,10);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
/* BİLDİRİMLER — İKİ SEVİYELİ
   Eskiden bu fonksiyon boştu; koddaki 60+ mesaj ("Bu katman kilitli", "Kayıt
   açılamadı", "PDF eklenemedi", "Son sayfa silinemez"…) sessizce yutuluyordu.
   Kullanıcı kilitli katmana çiziyor, hiçbir şey olmuyor, "uygulama dondu"
   diyordu. Artık:
     • bilgi  → sağ altta 2.4 sn, sunum/odak modunda gizli, opsiyonla kapatılabilir
     • hata   → kalıcı, kapat düğmeli, ASLA kapatılamaz (opsiyondan bağımsız)
     • eylem  → "Geri al" gibi bir düğme taşıyabilir (yıkıcı işlemler için) */
let TOASTW=null;
function toastWrap(){
  if(!TOASTW){TOASTW=document.createElement('div');TOASTW.id='toastWrap';
    document.addEventListener('close',()=>{if(TOASTW.children.length)toastWrap()},true)}
  /* Modal pencere açıkken bildirim onun İÇİNDE durur: dışarıda kalırsa
     pencerenin altında kalıyor ve "Geri al" düğmesine basılamıyordu. */
  const h=[...document.querySelectorAll('dialog[open]')].pop()||document.body;
  if(TOASTW.parentNode!==h)h.appendChild(TOASTW);return TOASTW;
}
/* EKRAN BİLDİRİMLERİ — TEK ANAHTAR, VARSAYILAN KAPALI
   Kullanıcı çalışma ekranına hiçbir şey düşmesini istemiyor. Anahtar kapalıyken
   BİLGİ de HATA da gösterilmez; ekrana sıfır bildirim düşer.
   Bastırılan her mesaj yine de kaydedilir ve Ayarlar › Depolama › "Son
   bildirimler" listesinden görülebilir — böylece hiçbir bilgi kaybolmaz,
   yalnız çalışma ekranı temiz kalır. */
function toastOn(){try{return localStorage.getItem('notis_notify')==='1'}catch(_){return false}}
window.__notisLog=[];
function logMsg(kind,msg){
  try{
    window.__notisLog.push({t:new Date().toISOString(),kind,msg:String(msg).replace(/<[^>]*>/g,'').slice(0,220)});
    if(window.__notisLog.length>60)window.__notisLog.shift();
  }catch(_){}
}
function toastShow(msg,opt){
  opt=opt||{};
  const err=opt.level==='error';
  logMsg(err?'hata':'bilgi',msg);
  /* Bazı hatalar sessiz kalmamalı: PDF içe aktarma çökerse kullanıcı bunu
     görmeli, yoksa "yükledim ama hiçbir şey olmadı" deneyimi doğar. opt.force
     yalnız bu tür kritik hatalar için kullanılır; gündelik bildirimler yine
     anahtara uyar ve çalışma ekranı temiz kalır. */
  if(!toastOn()&&!opt.force)return null;            // sıfır bildirim modu
  try{if(!err&&(typeof presenting!=='undefined'&&presenting))return null}catch(_){}
  const w=toastWrap();
  const t=document.createElement('div');
  t.className='ntoast'+(err?' err':'');
  const sp=document.createElement('span');sp.className='nt-msg';sp.textContent=msg;
  t.appendChild(sp);
  const kill=()=>{if(!t.isConnected)return;t.classList.add('out');setTimeout(()=>t.remove(),220)};
  if(opt.action&&typeof opt.onAction==='function'){
    const ab=document.createElement('button');ab.className='nt-act';ab.type='button';ab.textContent=opt.action;
    ab.addEventListener('click',()=>{try{opt.onAction()}catch(_){}kill()});
    t.appendChild(ab);
  }
  if(err||opt.action){
    const cb=document.createElement('button');cb.className='nt-x';cb.type='button';cb.setAttribute('aria-label','Kapat');cb.textContent='✕';
    cb.addEventListener('click',kill);t.appendChild(cb);
  }
  w.appendChild(t);
  while(w.children.length>4){const s=[...w.children].find(x=>!x.querySelector('.nt-act')&&x!==t);if(!s)break;s.remove()}   // geri alma düğmesi süresi dolmadan silinmez
  requestAnimationFrame(()=>t.classList.add('in'));
  const ms=opt.ms!=null?opt.ms:(err?0:2400);
  if(ms>0)setTimeout(kill,ms);
  return {close:kill};
}
/* Geriye dönük imza: toast('mesaj') ve toast('mesaj', süreMs) her yerde çalışır */
function toast(msg,ms){
  if(msg==null)return null;
  return toastShow(String(msg),{ms:typeof ms==='number'?ms:undefined});
}
toast.info =(m,ms)=>toastShow(String(m),{ms:typeof ms==='number'?ms:undefined});
/* Hata, kullanıcının yaptığı bir işin neden sonuçsuz kaldığını söyler: bildirimler
   kapalıyken de görünür, kendiliğinden kapanır. */
toast.error=(m,o)=>toastShow(String(m),Object.assign({level:'error',force:true,ms:5200},o||{}));
/* Kritik hata: bildirimler kapalı olsa bile gösterilir. Yalnız kullanıcının
   başlattığı bir iş sessizce başarısız olduğunda kullanılır. */
toast.kritik=(m)=>toastShow(String(m),{level:'error',force:true});  // kapatana kadar durur
/* Kısa uyarı: kullanıcının yaptığı şey HİÇBİR sonuç vermiyorsa (kilitli katman
   gibi) nedenini söyler. Aynı uyarı ekrandayken yenisi eklenmez. */
let _uyari=null;
toast.uyar=(m)=>{if(_uyari&&_uyari.m===m&&performance.now()-_uyari.t<3600)return;_uyari={m,t:performance.now()};return toastShow(String(m),{level:'error',force:true,ms:3600})};
toast.action=(m,label,fn,ms)=>toastShow(String(m),{action:label,onAction:fn,ms:ms==null?8000:ms});
window.toast=toast;

const S={smooth:.45,stab:.22,pressure:true,predict:false,cizgiB:0,tutSekil:false,kovaD:'duz',bantR:'#FFC94D',bantW:26,shapeFix:false,snapHl:true,miniBar:true,ring:true,grain:true,leftHanded:false,
  unit:'cm',eraseSplit:false,lasso:false,
  snapGrid:false,grid:20,guides:true,angleSnap:false,laser:'#FF4D5E',spot:150,spotDim:88,
  /* Lazer · spot · iletki ayarları — üst çubuktaki opsiyonlardan gelir.
     Hepsi S içinde olduğu için saveOpts() kendiliğinden kalıcı yapar. */
  laserW:7,laserT:550,laserGlow:true,
  /* Fosforlu: rengi kodda '#FFE066' olarak SABİT yazılıydı, değiştirmek
     teknik olarak mümkün değildi. Artık kendi rengi var.
     Uç tipi ve karışım kipi artık birer DENETİM DEĞİL: karışım tahtanın
     parlaklığından kendiliğinden seçilir (bkz. hlKarisim), uç ise
     fosforlunun doğal kesik ucudur — kullanıcıya ayar diye sorulmaz. */
  hlColor:'#FFE066',hlUnder:true,
  spotFeather:26,spotShape:'daire',spotTint:'gece',
  protR:160,protRot:0,protFull:false,protRead:true,protOp:90,
  applyDefaults:true,wheelPage:true,
  /* Opsiyonlar — hepsi kapalı başlar */
  smartSnap:false,focusWrite:false,autoZoom:false,livingInk:false,penDNA:false,memCanvas:false,compact:true,edgeScroll:false,cornerUI:false,hideLeft:false,hideTop:false,ultraInk:false,inkQ:1,proPens:false,board:'white',
  defColor:'#111827',defOp:1};
const INK={z:1,q:1}; // z: Living Ink zoom bağlamı · q: 1 doküman biriminin kaç aygıt pikseline düştüğü (kiriş sıklığı buna göre seçilir)
// Living Ink: geçerli render'ın zoom bağlamı (dışa aktarımda 1)
const ES={dx:0,dy:0,raf:0}; // Kenar oto-kaydırma: kare başına tek redraw
let curCP=null;  // Çark kalemi (özel kalem) aktifse burada tutulur — normal araca geçince sıfırlanır
const DEF={smart:2.2,ball:2.2,fountain:2.4,pencil:2.2,hl:18,text:24,rgb:3.2};const DEFV=2; // kalınlık kalibrasyon sürümü
/* KISAYOLLAR — SEKTÖR STANDARDINA GÖRE
   Üç atama sektörde yerleşik olanın dışındaydı ve kas hafızasıyla çakışıyordu:
     H  → her yerde EL (kaydırma) aracıdır (Photoshop, Illustrator, Figma,
          Acrobat, Procreate). Burada fosforluya verilmişti; üstelik el aracı
          vardı ama HİÇ kısayolu yoktu.
     R  → her yerde dikdörtgen/şekil aracıdır (Figma, Excalidraw, Miro).
          Burada rastgele renge verilmişti.
     V/B/P/E/T/L/X zaten standarttı, dokunulmadı.
   Yer değiştirenler: fosforlu H→Y (sarı), şekiller G→R, rastgele renk R→G. */
const KEYDEF={present:'F5',select:'v',pan:'h',smart:'a',ball:'b',fountain:'f',pencil:'p',hl:'y',rgb:'n',eraser:'e',text:'t',line:'l',compass:'c',prot:'i',shapes:'r',fit:'0',randColor:'g',boardSwap:'w',panelCycle:'F9',blackPen:'k',darkMode:'d',solve:'q',laser:'j',spot:'o',wipe:'F8',sidePanel:'s',rgbCycle:'m',zoom100:'u',kova:'z',damla:'F2',kenar:'F4',simetri:'F6',bant:'F7',oynat:'F10'};
let KEYMAP={...KEYDEF};
const KEYLABELS={present:'Sunum modu (tam ekran sunum)',kova:'Boya kovası',damla:'Renk damlalığı',kenar:'Yaslanan cetvel',simetri:'Simetri',bant:'Çalışma bandı',oynat:'Çizimi oynat',select:'Seçim aracı',pan:'Kaydır (El) — tuvali sürükle',smart:'Akıllı kalem',rgb:'RGB kalem',ball:'Tükenmez kalem',fountain:'Dolma kalem',pencil:'Kurşun kalem',hl:'Fosforlu kalem',eraser:'Silgi',text:'Metin',line:'Akıllı cetvel',compass:'Pergel',prot:'İletki (açıölçer)',shapes:'Şekiller paneli',fit:'Sığdır — çalışma alanına oturt (PDF/slayt/tahta)',randColor:'Rastgele renge geç',boardSwap:'Boş tahta ↔ son çalışmaya dön',panelCycle:'Panel gizle döngüsü (sol → sol+üst → hepsi görünür)',blackPen:'Siyah kaleme geç',darkMode:'Karanlık mod (tüm uygulama) aç/kapat',solve:'Çözüm modu (soru taşı)',laser:'Lazer işaretçi',spot:'Spot ışığı aç/kapat',wipe:'Tahtayı temizle',sidePanel:'Yan paneli aç/kapat',rgbCycle:'RGB kalem — sıradaki kip',zoom100:'Gerçek boyut (%100)'};

const SWATCH=['#243B6B','#111827','#C0392B','#E8590C','#0B7285','#2B8A3E','#845EF7','#FFE066'];
const SWNAME=['Lacivert','Siyah','Kırmızı','Turuncu','Petrol','Yeşil','Mor','Sarı'];
let doc={title:'Adsız Tahta',pages:[]};
let cur=0, curLayerId=null, tool='smart';
let penColor=SWATCH[1], penSize=2.2, penOp=1; // varsayılan renk: siyah (fosforlu kendi sarısını kullanır)
let view={x:0,y:0,s:1};
const GAP=48;
let favs=[
  {name:'Mürekkep',tool:'ball',color:'#243B6B',size:3,op:1},
  {name:'Dolma',tool:'fountain',color:'#111827',size:4.5,op:1},
  {name:'Fosforlu',tool:'hl',color:'#FFE066',size:18,op:.5},
  {name:'Kurşun',tool:'pencil',color:'#4B5563',size:2.5,op:.85},
];
let selection=[];
let eraserTypes={stroke:true,hl:true,text:true,image:false}; // Matis kurali: resimler varsayilan korunur
let laserOn=false, spotOn=false, protractor=null;
let activeSticker=null, importedStickers=[];
let presenting=false;
let scratch=null, solveDraft=null;
let prevPen='ball';
const EMOJI=['⭐','❤️','✅','🔥','📌','💡','🎯','📚','☕','🌙','☀️','🌈','✏️','📎','🏆','🎉','🧠','⏰','🍀','🎵','💪','🔖','🌸','⚡'];

/* Tuvale çizilen ya da JS'te birleştirilen metinler için çeviri */
function tr(t){try{const a=window.proI18n;if(!a)return t;const l=a.lang();if(l==='tr')return t;
  const d=a.dict[t];return d&&d[a.IDX[l]]||t}catch(_){return t}}
/* ARAMA — bütün arama kutuları aynı kuralı kullanır: büyük/küçük, ı/i ve
   aksan ayrımı yok; Türkçe asıl ad da ekrandaki çevirisi de bulunur. */
function sade(s){return String(s==null?'':s).replace(/[İIı]/g,'i').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')}
function sadeAra(t){const c=tr(t);return c===t?sade(t):sade(t)+' '+sade(c)}
function newLayer(name){return{id:uid(),name,visible:true,locked:false,opacity:1,objects:[]}}
function newPage(paper='plain'){return{id:uid(),name:'Sayfa '+(doc.pages.length+1),paper,bookmark:false,infinite:false,bg:null,bgImg:null,w:1000,h:1414,layers:[newLayer('Katman 1')],_undo:[],_redo:[]}}
/* SAYFA SERİLEŞTİRME — TEK KAPI (kritik kayıt güvenliği)
   Sayfa nesnesine çalışma anında iliştirilen geçici alanlar (görsel önbellekleri,
   ölçüm yardımcıları, tembel yükleme bayrakları) JSON'a ASLA yazılmaz. Bir DOM
   nesnesi (Image/Canvas) JSON.stringify'dan '{}' olarak geçer; kayda sızarsa
   dosya yeniden açıldığında o alan "gerçek görsel" sanılıp sayfa boş kalır.
   Kural: 'bgImg' ve alt çizgiyle başlayan TÜM alanlar atılır.
   thin=true → sayfa görselleri '@keep' ile kısaltılır (ince yama kaydı). */
/* JSON yazarken geçici alanları eler — nesnelere iliştirilen görsel/ölçüm
   önbellekleri (o._img, o._bb ...) kayda '{}' olarak sızamaz. serializePage
   sayfa düzeyini, bu eleyici nesne düzeyini korur. */
function jsonSafe(k,v){return (k.charAt(0)==='_'&&k!=='_undo'&&k!=='_redo')?undefined:v}
/* Arka planı saklı PDF'in kendisinden taranan sayfa (bkz. pro-pdfhd.js) */
function pdfSanal(p){return !!(p&&typeof p.bg==='string'&&p.bg.startsWith('pdf:'))}
function serializePage(p,thin){
  const o={};
  for(const k in p){if(k==='bgImg'||k.charAt(0)==='_')continue;o[k]=p[k]}
  o._undo=[];o._redo=[];
  if(thin)o.bg=p.bg?(pdfSanal(p)?p.bg:'@keep'):null;   // 'pdf:12' zaten birkaç bayt
  return o;
}
/* Kayıttan gelen sayfayı temizler: eski sürümlerin kayda sızdırdığı bozuk
   görsel alanları silinir, sayfa her zaman tertemiz durumda açılır. */
function sanitizePage(p){
  for(const k in p)if(k.charAt(0)==='_')delete p[k];
  p._undo=[];p._redo=[];p.bgImg=null;p._bgLoad=false;
  /* Eksik ya da bozuk tek bir parça bütün çalışmayı açılmaz yapmasın */
  /* Dosya başkasından gelmiş olabilir: alanlar yalnız beklenen biçimde kabul edilir */
  if(p.paper!=null&&!/^[\w-]{1,40}$/.test(p.paper))p.paper='plain';
  if(p.name!=null&&typeof p.name!=='string')p.name=String(p.name);
  if(!p.id)p.id=uid();if(!(p.w>0))p.w=1000;if(!(p.h>0))p.h=1414;
  if(!Array.isArray(p.layers)||!p.layers.length)p.layers=[newLayer('Katman 1')];
  p.layers=p.layers.filter(l=>l&&typeof l==='object');
  p.layers.forEach(l=>{if(!l.id)l.id=uid();if(l.opacity==null)l.opacity=1;if(l.visible==null)l.visible=true;l.objects=(Array.isArray(l.objects)?l.objects:[]).filter(nesneTamam)});
  if(!p.layers.length)p.layers=[newLayer('Katman 1')];
  return p;
}
function nesneTamam(o){
  if(!o||typeof o!=='object')return false;const S=Number.isFinite;
  if(o.type==='stroke'){if(!Array.isArray(o.points))return false;const n=o.points.length;if(!o.points.every(q=>q&&S(q.x)&&S(q.y)))o.points=o.points.filter(q=>q&&S(q.x)&&S(q.y));return n>0&&o.points.length>0}
  if(o.type==='text')return typeof o.text==='string'&&S(o.x)&&S(o.y);
  if(o.type==='image')return S(o.x)&&S(o.y)&&o.w>0&&o.h>0;
  if(o.type==='group'){if(!Array.isArray(o.children))return false;o.children=o.children.filter(nesneTamam);return o.children.length>0}
  return false}
/* AYAR YAZIMI — KOTA KORUMALI
   Tarayıcı deposu dolduğunda setItem sessizce hata fırlatır; eski kodda bu
   hata yutulduğu için AYARLAR ARTIK KAYDEDİLMİYORDU. Kullanıcı açısından
   görüntü tam olarak şuydu: "bir opsiyonu bir kez kullandım, ikincisinde
   kullanım iznim bitmiş gibi" — çünkü tercih diske hiç yazılmıyordu.
   Artık kota dolduğunda önemsiz veriler (yazı geçmişi, kalem istatistiği)
   budanır, yazım tekrar denenir ve durum kullanıcıya BİR KEZ bildirilir. */
let lsWarned=false;
function lsSet(k,v){
  try{localStorage.setItem(k,v);return true}catch(e){}
  const junk=['notis_memtx','notis_dna'];
  for(const j of junk){
    try{localStorage.removeItem(j)}catch(_){}
    try{localStorage.setItem(k,v);
      if(!lsWarned){lsWarned=true;setTimeout(()=>toast('Depolama doluydu — geçmiş veriler temizlendi, ayarların kaydedildi'),400)}
      return true}catch(_){}
  }
  if(!lsWarned){lsWarned=true;
    setTimeout(()=>toast('⚠ Ayarlar kaydedilemiyor: tarayıcı deposu dolu. Ayarlar › Depolama\'dan yer aç.',7000),400)}
  return false;
}
window.notisLsSet=lsSet;
/* ÖLÇÜ BİRİMİ — SAYFA BOYUTUNDAN TÜRETİLİR
   Cetvel ve pergel "cm" değerini sabit 37.8 (96 DPI varsayımı) ile hesaplıyordu.
   Oysa sayfa 1000 birim genişliğinde ve A4 oranında: A4 = 21 cm ise 1 cm =
   47.62 birim. Yani "5.0 cm" yazan çizgi gerçekte 4.0 cm'di — %26 hata.
   Geometri dersinde ölçü veren bir araçta bu kabul edilemez.
   Artık ölçek sayfanın GERÇEK kâğıt genişliğinden türetilir; sayfa özelliklerine
   kâğıt boyutu girilmemişse orana bakılarak A4/A5/Letter tahmin edilir. */
const PAPER_CM={a4:[21.0,29.7],a5:[14.8,21.0],a3:[29.7,42.0],letter:[21.59,27.94],
                legal:[21.59,35.56],b5:[17.6,25.0]};
function pageWidthCm(p){
  p=p||page();if(!p)return 21.0;
  if(p.paperCm>0)return p.paperCm;                       // kullanıcı elle girdiyse
  const r=p.h/p.w;                                        // en-boy oranı
  /* DİKKAT: A4, A3 ve A5'in en-boy oranı neredeyse AYNIDIR (√2). Yalnız orana
     bakan bir seçici bunları ayırt edemez — ilk sürümde A4 sayfayı A3 sanıp
     ölçüyü %41 şişiriyordu. Bu yüzden varsayılan A4'tür ve başka bir boyuta
     ancak oran BELİRGİN biçimde daha iyi eşleşiyorsa geçilir (Letter, Legal).
     Kesin ölçü isteyen sayfa özelliklerinden gerçek genişliği girer. */
  const ORDER=['a4','letter','legal','b5'];
  let best='a4',bd=Math.abs(PAPER_CM.a4[1]/PAPER_CM.a4[0]-r);
  for(const k of ORDER){const[w0,h0]=PAPER_CM[k];const d=Math.abs(h0/w0-r);
    if(d<bd-0.008){bd=d;best=k}}
  /* Yatay sayfa: oran ters çevrilerek denenir */
  if(r<1){
    let bl='a4',bld=Math.abs(PAPER_CM.a4[0]/PAPER_CM.a4[1]-r);
    for(const k of ORDER){const[w0,h0]=PAPER_CM[k];const d=Math.abs(w0/h0-r);
      if(d<bld-0.008){bld=d;bl=k}}
    return bld<0.09?PAPER_CM[bl][1]:29.7;                 // yatayda genişlik = uzun kenar
  }
  return bd<0.09?PAPER_CM[best][0]:21.0;
}
/* Sayfa arka planını çizer — sayfa döndürülmüşse (bgRot) görsel de döner.
   Eskiden yalnız sayfa boyutu takas ediliyor, arka plan eziliyordu. */
function drawPageBg(c,pg,w,h){
  const im=pg&&pg.bgImg;if(!im||!im.complete)return false;
  const r=((pg.bgRot||0)%360+360)%360;
  if(!r){c.drawImage(im,0,0,w,h);
    const d=pg._dilim;                      // derin yakınlaştırmada görünen dilim, tam keskinlikte
    if(d&&c===ctx&&d.taban===im&&w===pg.w&&view.s>d.s*.8)c.drawImage(d.bm,d.x,d.y,d.w,d.h);
    return true}
  c.save();
  if(r===90){c.translate(w,0);c.rotate(Math.PI/2);c.drawImage(im,0,0,h,w)}
  else if(r===180){c.translate(w,h);c.rotate(Math.PI);c.drawImage(im,0,0,w,h)}
  else{c.translate(0,h);c.rotate(-Math.PI/2);c.drawImage(im,0,0,h,w)}
  c.restore();return true;
}
window.drawPageBg=drawPageBg;
function pxPerCm(p){p=p||page();return (p&&p.w?p.w:1000)/pageWidthCm(p)}
function fmtLen(u){                                       // belge birimi → seçili ölçü birimi
  const cm=u/pxPerCm();
  const un=(typeof S!=='undefined'&&S.unit)||'cm';
  if(un==='mm')return (cm*10).toFixed(0)+' mm';
  if(un==='in')return (cm/2.54).toFixed(2)+' in';
  return cm.toFixed(1)+' cm';
}
window.fmtLen=fmtLen;window.pxPerCm=pxPerCm;
function page(){return scratch?scratch.page:doc.pages[cur]}
function layer(){const p=page();return p.layers.find(l=>l.id===curLayerId)||p.layers[p.layers.length-1]}
function boardMode(){return !!scratch||(doc.pages.length===1&&doc.pages[0].infinite)}
/* SAYFA DEĞİŞMEZİ: "sonsuz" yalnız TEK sayfalık belgenin hâlidir.
   boardMode zaten böyle tanımlı; iki sayfa varken bir sayfanın sonsuz
   işaretli kalması tutarsız bir durumdur — panelde ∞ rozeti belirir ve
   düzen beklenmedik davranır. Çoğalt yolundaki bir sıralama hatası tam
   olarak bunu üretiyordu (kopya, bayrak kapatılmadan ÖNCE seriye
   çevriliyordu) ve bozuk durum BELGEYE KAYDEDİLİYORDU: kullanıcı yeniden
   açtığında aynı bozukluk geri geliyor, "kendiliğinden düzelmiyordu".
   Bu yüzden düzeltme yalnız o yolda değil, belgenin yüklendiği her yerde
   uygulanır; daha önce bozulmuş kayıtlar da açılırken onarılır. */
function pagesTutarla(){
  if(!doc||!doc.pages||doc.pages.length<2)return false;
  let onarildi=false;
  for(const p of doc.pages)if(p&&p.infinite){p.infinite=false;onarildi=true}
  if(onarildi)invalidateLayout();
  return onarildi;
}

/* ---------- düzen: sayfalar dikey akış ---------- */
let layoutCache=null;
function pageGap(){ // PDF belgelerinde sayfalar BİTİŞİK akar (kitap gibi), tahta sayfalarında boşluk kalır
  return (doc.pages.length>1&&doc.pages.every(p=>p.bg))?0:GAP}
function layout(){if(layoutCache)return layoutCache;
  if(boardMode())return layoutCache=[{x:0,y:0}];
  const g=pageGap();let y=0;const a=[];for(const p of doc.pages){a.push({x:0,y});y+=p.h+g}return layoutCache=a}
let _bakis=false;   // yalnız görünüm değişti: bkz. requestBakis
function invalidateLayout(){layoutCache=null;if(window.LIB)LIB.dirty()}
function curOff(){return boardMode()?{x:0,y:0}:layout()[cur]}
function bandAt(gy){const L=layout(),g=pageGap();for(let i=0;i<doc.pages.length;i++){if(gy<L[i].y+doc.pages[i].h+g/2)return i}return doc.pages.length-1}

/* ---------- Geri al / Yinele ---------- */
/* PERFORMANS — undo yığını görüntü havuzu:
   Geri-al anlık görüntüleri katmanları JSON'a çevirir. İçe aktarılmış soru
   görselleri / PDF sayfaları MB'larca dataURL taşır; bunlar her çizgi
   başlangıcında (snapshot) yeniden kopyalansaydı çizim belirgin şekilde
   takılırdı ("arkamdan çiziyor" hissi). Büyük src dizeleri havuzda tek kopya
   tutulur, undo kayıtlarına yalnız kısa kimlik yazılır. */
const _srcPool=new Map();let _srcSeq=1;
function _srcTok(v){if(typeof v!=='string'||v.length<512||v.startsWith('@up:'))return v;
  let id=_srcPool.get(v);
  if(id==null){id='@up:'+(_srcSeq++);_srcPool.set(v,id);_srcPool.set(id,v)}
  return id}
function packLayers(layers){return JSON.stringify(layers,(k,v)=>k==='src'?_srcTok(v):v)}
function unpackSrc(o){if(typeof o.src==='string'&&o.src.startsWith('@up:'))o.src=_srcPool.get(o.src)||o.src;
  if(o.type==='group')o.children.forEach(unpackSrc)}
/* ============================================================
   GERİ ALMA — YAPISAL (ucuz) + DERİN (yalnız gerektiğinde)
   ------------------------------------------------------------
   Eski hâlde HER çizgide tüm katmanların TAM JSON kopyası alınıyordu ve 40
   adım saklanıyordu. 500 çizgili bir sayfada her yeni çizgi megabaytlarca
   serileştirme demekti: kalem gecikmesi giderek artıyor, bellek şişiyordu.

   Gözlem: geri alma adımlarının ezici çoğunluğu nesne EKLEME/SİLME'dir
   (her çizgi, her silme, her yapıştırma). Bu işlemlerde nesnelerin KENDİSİ
   değişmez — yalnız hangi dizide oldukları değişir. Bu yüzden:

     • YAPISAL anlık görüntü  → katman dizilerinin işaretçi fotoğrafı.
       Serileştirme YOK, kopya YOK. Maliyet: O(nesne sayısı) işaretçi.
     • DERİN anlık görüntü    → yalnız nesne İÇERİĞİ değişecekse (taşı,
       ölçekle, döndür, hizala, metni düzenle). İçerik AYNI nesneye geri
       yazılır: yığının altındaki yapısal kayıtlar o nesneyi gösterir, yeni
       kopya üretilirse ikinci geri alma nesneyi taşınmış hâliyle getirirdi.

   İkisi aynı yığında karışık durabilir. Her adımın sıra numarası (n) var;
   sayfa işlemleri de aynı sırayı kullanır, Ctrl+Z hep EN SON işi geri alır.
============================================================ */
function structSnap(layers){
  return {__s:1,L:layers.map(l=>({id:l.id,name:l.name,visible:l.visible,locked:l.locked,
    opacity:l.opacity,objects:l.objects.slice()}))};
}
let ISLEM=0;
function derinSnap(layers){const e=structSnap(layers),
  al=o=>{const c=o.type==='group'?o.children.map(al):null,k={};
    for(const a in o)if(a.charAt(0)!=='_'&&!(c&&a==='children'))k[a]=o[a];
    return{o,j:JSON.stringify(k,(a,v)=>a==='src'?_srcTok(v):v),c}};
  e.C=e.L.map(l=>l.objects.map(al));return e}
function derinGeri(e){const o=e.o,k=JSON.parse(e.j);
  if(k.src&&k.src.startsWith('@up:'))k.src=_srcPool.get(k.src)||k.src;
  const im=k.src&&k.src===o.src?o._img:null;
  for(const a in o)delete o[a];
  Object.assign(o,k);if(e.c)o.children=e.c.map(derinGeri);
  if(im)o._img=im;else if(o.type==='image')hydrate(o);
  _inkCache.delete(o);return o}
function snapshot(deep){
  const p=page();p._rev=(p._rev||0)+1;   // küçük resim önbelleğini geçersiz kılar
  const e=deep?derinSnap(p.layers):structSnap(p.layers);e.n=++ISLEM;
  p._undo.push(e);
  if(p._undo.length>60)p._undo.shift();
  p._redo.length=0;if(!scratch)PGREDO.length=0;updUndoBtns();if(window.LIB)LIB.dirty();
}
function snapshotDeep(){snapshot(true)}
function restore(snap){
  const p=page();
  if(snap.C)snap.C.forEach(l=>l.forEach(derinGeri));
  /* Katmanın adı, görünürlüğü, kilidi ve opaklığı çizim adımı değildir:
     bir çizgiyi geri almak onları eskiye döndürmez. */
  const simdi=new Map(p.layers.map(l=>[l.id,l]));
  p.layers=snap.L.map(l=>{const k=simdi.get(l.id)||l;return{id:l.id,name:k.name,visible:k.visible,locked:k.locked,
    opacity:k.opacity,objects:l.objects.slice()}});
  p._rev=(p._rev||0)+1;
  if(!p.layers.find(l=>l.id===curLayerId))curLayerId=p.layers[p.layers.length-1].id;
  selection=[];redraw();renderLayers();updUndoBtns();if(window.LIB)LIB.dirty();
}
/* Fotoğraf önce arka planda çözülür, sonra çizilir; art arda gelen fotoğraflar tek kerede çizilir. */
function coz(im){return im.decode?im.decode().catch(()=>{}):Promise.resolve()}
function hydrate(o){if(o.type==='image'&&o.src&&!(o._img instanceof HTMLImageElement)){const im=new Image();im.onload=()=>coz(im).then(requestRedraw);im.src=o.src;o._img=im}if(o.type==='group')o.children.forEach(hydrate)}
/* Karşı yığına alınan görüntü AYNI türdendir: derin adım geri alınırken o anki
   içerik de saklanır, yineleme onu nesnelerin kendisine geri yazar. */
const sonu=a=>a[a.length-1];
function karsi(e,p){const k=e.C?derinSnap(p.layers):structSnap(p.layers);k.n=e.n;return k}
/* Kalem kâğıttayken Ctrl+Z yalnız SÜREN işi bırakır. Eskiden önceki çizgiyi
   geri alıyor, süren çizgi bitince de yineleme listesi silindiği için o çizgi
   bir daha geri getirilemiyordu. */
function yarimIs(){return !!(live||drag||lineDraft||compassDraft||solveDraft||(window.OZEL&&OZEL.mesgul()))}
function undo(){if(yarimIs()){jestGeriSar();return}const p=page(),t=sonu(p._undo),g=pgSira(PGUNDO);
  if(g&&!(t&&t.n>g.n)&&!doc.pages.some(q=>q!==p&&q._undo.length&&sonu(q._undo).n>g.n)){if(pgUndo())toast('Sayfa işlemi geri alındı');return}
  if(!t){
    /* Sıradaki iş başka sayfada: önce oraya gidilir, orada geri alınır.
       Eskiden düğme açık görünüyor ama hiçbir şey olmuyordu. */
    if(!g)return;let i=-1,n=-1;doc.pages.forEach((q,k)=>{const e=sonu(q._undo);if(e&&e.n>n){n=e.n;i=k}});
    if(i<0||i===cur)return;gotoPage(i);undo();return}
  p._undo.pop();p._redo.push(karsi(t,p));restore(t)}
function redo(){if(yarimIs())return;const p=page(),t=sonu(p._redo),g=pgSira(PGREDO);
  if(g&&!(t&&t.n<g.n)){pgRedo();return}
  if(!t)return;p._redo.pop();p._undo.push(karsi(t,p));restore(t)}
function updUndoBtns(){const p=page();$('#undoBtn').disabled=!p._undo.length&&!pgSira(PGUNDO);$('#redoBtn').disabled=!p._redo.length&&!pgSira(PGREDO)}
/* SAYFA İŞLEMLERİ (ekle · sil · çoğalt · kâğıt · döndür)
   Sayfa listesi ve sayfa alanları saklanır; sayfaların kendisi ve çizim
   geçmişi yerinde kalır. Yalnız içeriği değiştiren işlem (döndürme, tahtayı
   sayfaya oturtma) katmanların derin görüntüsünü de alır. Kayıt belgeye
   bağlıdır: başka bir çalışma açılınca geçersiz olur. */
const PGUNDO=[],PGREDO=[];
function pgSira(y){const e=sonu(y);return e&&e.d===doc&&!scratch?e:null}
function pgKopya(derin){return{d:doc,cur,derin,P:doc.pages.map(p=>{const k={};
  for(const a in p)if(a.charAt(0)!=='_'&&a!=='layers'&&a!=='bgImg')k[a]=p[a];
  return{p,k,S:derin?derinSnap(p.layers):null}})}}
function pgSnapshot(derin){const e=pgKopya(!!derin);e.n=++ISLEM;PGUNDO.push(e);
  if(PGUNDO.length>20)PGUNDO.shift();PGREDO.length=0;doc.pages.forEach(p=>{p._redo.length=0});updUndoBtns()}
function pgKur(e){
  doc.pages=e.P.map(({p,k,S})=>{
    if(p.bg!==k.bg){p.bgImg=null;p._bgLoad=false;p._edge=null;p._edgeN=null}
    for(const a in p)if(a.charAt(0)!=='_'&&a!=='layers'&&a!=='bgImg'&&!(a in k))delete p[a];
    Object.assign(p,k);
    if(S){S.C.forEach(l=>l.forEach(derinGeri));p.layers=S.L.map(l=>({...l,objects:l.objects.slice()}))}
    p._rev=(p._rev||0)+1;return p});
  const tahta=boardMode();
  cur=clamp(e.cur,0,doc.pages.length-1);
  if(!page().layers.find(l=>l.id===curLayerId))curLayerId=page().layers[0].id;
  selection=[];pagesTutarla();invalidateLayout();renderPages();renderLayers();
  if(tahta)fit();else gotoPage(cur);
  updCornerPg();updUndoBtns();redraw();if(window.LIB)LIB.dirty()}
function pgGec(a,b){const e=pgSira(a);if(!e)return false;a.pop();const k=pgKopya(e.derin);k.n=e.n;b.push(k);pgKur(e);return true}
function pgUndo(){return pgGec(PGUNDO,PGREDO)}
function pgRedo(){return pgGec(PGREDO,PGUNDO)}
window.pgUndo=pgUndo;
/* TAHTA → SAYFA: sonsuz tahtada çizim sayfa sınırlarının dışına taşmış
   olabilir. Sayfa çizimin tamamını alacak kadar büyür ve çizim içine
   ortalanır; hiçbir çizgi sayfa dışında, dışa aktarımda eksik kalmaz. */
function icerikKutusu(p,gorunen){let b=null;for(const l of p.layers)if(!gorunen||l.visible)for(const o of l.objects){const q=bboxOf(o);
  b=b?{x0:Math.min(b.x0,q.x0),y0:Math.min(b.y0,q.y0),x1:Math.max(b.x1,q.x1),y1:Math.max(b.y1,q.y1)}:q}return b}
function tahtadanSayfaya(p){
  if(!p.infinite)return;p.infinite=false;p._rev=(p._rev||0)+1;
  const b=icerikKutusu(p);if(!b||p.bg||(b.x0>=0&&b.y0>=0&&b.x1<=p.w&&b.y1<=p.h))return;
  const pay=48,w=b.x1-b.x0,h=b.y1-b.y0,W=Math.max(1000,Math.ceil(w+pay*2)),H=Math.max(1414,Math.ceil(h+pay*2));
  const dx=(W-w)/2-b.x0,dy=pay-b.y0;
  p.layers.forEach(l=>l.objects.forEach(o=>transformObj(o,(x,y)=>({x:x+dx,y:y+dy}))));
  if(W!==1000||H!==1414)p.paperCm=+(W*21/1000).toFixed(2);
  p.w=W;p.h=H}

/* ============================================================
   GÖRÜNÜM
============================================================ */
const stage=$('#stage'), cv=$('#cv'), ovl=$('#ovl');
const ctx=cv.getContext('2d'), octx=ovl.getContext('2d');ctx.imageSmoothingQuality='high';octx.imageSmoothingQuality='high';
let DPR=Math.min(2,window.devicePixelRatio||1);
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-kapat]');if(b){const d=document.getElementById(b.dataset.kapat);if(d)d.close()}});
/* Uyku ya da ekran kartı sıfırlanması tuvalin piksellerini siler: geri gelince
   kendiliğinden yeniden çizilir. */
for(const c of [cv,ovl])c.addEventListener('contextrestored',()=>{try{doc.pages.forEach(p=>{p._th=null});_ovlBos=false;if(window.proKaro)proKaro.yenile();redraw();drawOverlay()}catch(_){}});
let stageRect=null;
/* Tuval tamponu TAM SAYI aygıt pikseli olmalı ve CSS boyutu buna birebir
   karşılık gelmeli. canvas.width kesirli değeri aşağı kırptığı için eskiden
   tampon, kapladığı fiziksel alandan yarım piksel küçük kalabiliyordu; tarayıcı
   da tüm tuvali yeniden örnekliyordu. Kesirli ekran ölçeğinde (%125 / %150 —
   Windows'ta en yaygın durum) bu her zaman oluyordu ve yeniden örnekleme,
   zaten yumuşatılmış kenarı merdivene çeviriyordu. Aşağıdaki eşleme tamponu
   fiziksel piksele birebir oturtur. */
function resize(){const r=stageRect=stage.getBoundingClientRect();
  /* Tampon, AYGIT pikselinin tam katıdır (bkz. applyDPR): önce kaç fiziksel
     piksel kapladığımızı bulur, sonra kat ile çarparız. Böylece tarayıcı
     tuvali her zaman tam 1:1 ya da 2:1 küçültür. */
  const fz=window.devicePixelRatio||1,kat=Math.max(1,Math.round(DPR/fz));
  DPR=fz*kat;
  const bw=Math.max(1,Math.ceil(r.width*fz-.01))*kat,bh=Math.max(1,Math.ceil(r.height*fz-.01))*kat;
  [cv,ovl].forEach(c=>{if(c.width!==bw)c.width=bw;if(c.height!==bh)c.height=bh;
    c.style.width=(bw/DPR)+'px';c.style.height=(bh/DPR)+'px'});
  ctx.imageSmoothingQuality='high';octx.imageSmoothingQuality='high';/* boyutlandırma bağlamı sıfırlar — kalite ayarını geri kur */redraw();drawOverlay()}
window.addEventListener('resize',resize);
/* Ekran yoğunluğu değişebilir: pencere başka monitöre taşınır ya da Windows
   ekran ölçeği değiştirilir. DPR eskiden yalnızca açılışta okunuyordu, bu yüzden
   böyle bir durumda tampon ile fiziksel piksel KALICI olarak uyuşmuyor ve
   çizgiler yeniden başlatılana kadar bulanık/merdivenli kalıyordu. */
let _dprMQ=null;
function watchDPR(){
  if(!window.matchMedia)return;
  try{
    if(_dprMQ&&_dprMQ.mq&&_dprMQ.fn)_dprMQ.mq.removeEventListener('change',_dprMQ.fn);
    const mq=window.matchMedia('(resolution: '+(window.devicePixelRatio||1)+'dppx)');
    const fn=()=>{if(typeof applyDPR==='function')applyDPR();watchDPR()};
    mq.addEventListener('change',fn);_dprMQ={mq,fn};
  }catch(_){}
}
function toDoc(e){const r=stageRect||(stageRect=stage.getBoundingClientRect());return{x:(e.clientX-r.left-view.x)/view.s,y:(e.clientY-r.top-view.y)/view.s}}
/* YAKINLAŞTIRMA ÖNCESİ GÖRÜNÜM — "0" geri getirir
   Kullanıcı bir yeri yakınlaştırıp "0"a bastığında uzaklaşıyor ama BAŞKA bir
   yere düşüyordu: fit() içeriğin tamamını ortalar, yani yakınlaştırmadan
   önce baktığın yeri değil. Sonsuz tahtada bu özellikle kaybettirici.
   Artık yakınlaştırma GEZİSİNİN ilk anındaki görünüm saklanıyor ve "0" önce
   oraya döndürüyor; ikinci kez basınca eski davranış (tam sığdırma) çalışır.
   Kaydırma snapshot'ı silmez: yakınlaştırıp gezinsen de dönülecek yer
   yakınlaştırmaya başladığın yerdir. */
let zoomOncesi=null;
function zoomAnSakla(){
  if(zoomOncesi)return;
  zoomOncesi={x:view.x,y:view.y,s:view.s};
}
function zoomGeriDon(){
  if(!zoomOncesi)return false;
  const olcekFark=Math.abs(zoomOncesi.s-view.s)/Math.max(.001,view.s);
  const konumFark=Math.hypot(zoomOncesi.x-view.x,zoomOncesi.y-view.y);
  if(olcekFark<.02&&konumFark<8){zoomOncesi=null;return false}   // zaten oradayız
  view.x=zoomOncesi.x;view.y=zoomOncesi.y;view.s=zoomOncesi.s;
  zoomOncesi=null;viewFitted=false;
  $('#zoomLbl').textContent=Math.round(view.s*100)+'%';
  redraw();
  return true;
}
window.zoomGeriDon=zoomGeriDon;
function setZoom(s,cx,cy){if(typeof azCancel==='function')azCancel();zoomAnSakla();viewFitted=false;const r=stage.getBoundingClientRect();cx=cx??r.width/2;cy=cy??r.height/2;s=clamp(s,.1,8);const k=s/view.s;view.x=cx-(cx-view.x)*k;view.y=cy-(cy-view.y)*k;view.s=s;$('#zoomLbl').textContent=Math.round(s*100)+'%';_bakis=true;redraw()}
/* Görünüm hâlâ "sığdırılmış" durumda mı? Kullanıcı yakınlaştırıp kaydırınca
   false olur; böylece otomatik yeniden sığdırma kimsenin zoom'unu ezmez. */
let viewFitted=false;
/* Tuval artık panellerin ALTINI da kapsıyor (v3.6 yüzen panel düzeni).
   İçeriği yerleştirirken görünür alanı kullanmalıyız; yoksa sayfa ya da
   tahta içeriği araç rayının / yan panelin altında kalırdı. */
function viewInset(){
  let l=0,rg=0,t=0;
  try{
    const b=document.body,sr=stage.getBoundingClientRect();
    if(!b.classList.contains('present')){
      const e=$('#rail');
      if(e&&getComputedStyle(e).display!=='none'){const q=e.getBoundingClientRect();
        if(q.width>0){if(b.classList.contains('solak'))rg=Math.max(0,sr.right-q.left)+6;else l=Math.max(0,q.right-sr.left)+6}}
      const sd=$('#side');
      if(sd&&getComputedStyle(sd).display!=='none'){const q=sd.getBoundingClientRect();
        if(q.width>0)rg=Math.max(rg,sr.right-q.left+6)}
      /* Tuval v3.7'de üst panelin de ALTINI kapsıyor; içerik onun arkasında
         kalmasın diye üst pay da hesaplanır. */
      const tb=$('#topbar');
      if(tb&&getComputedStyle(tb).display!=='none'){const q=tb.getBoundingClientRect();
        if(q.height>0)t=Math.max(0,q.bottom-sr.top)+6}
    }
  }catch(_){}
  return {l,r:rg,t};
}
function fitRect(){
  const r=stage.getBoundingClientRect(),ins=viewInset();
  return {left:ins.l,top:ins.t,width:Math.max(80,r.width-ins.l-ins.r),
          height:Math.max(80,r.height-ins.t),full:r.width};
}
function fit(){const p=page(),r=stage.getBoundingClientRect(),fr=fitRect();
  if(boardMode()){
    /* Sonsuz tahta: içerik VARSA ekrana ortalayarak sığdır — kütüphaneden açılan
       çözümler köşeye kaçmaz, tam kaydedildiği görünümde karşına gelir.
       Boş tahtada eski davranış (origin görünümü) aynen korunur. */
    let bb=null;
    for(const l of p.layers){if(!l.visible)continue;
      for(const o of l.objects){const b=objBB(o);
        if(!bb)bb={x0:b.x0,y0:b.y0,x1:b.x1,y1:b.y1};
        else{bb.x0=Math.min(bb.x0,b.x0);bb.y0=Math.min(bb.y0,b.y0);bb.x1=Math.max(bb.x1,b.x1);bb.y1=Math.max(bb.y1,b.y1)}}}
    if(bb&&bb.x1-bb.x0>1){
      const pad=56;
      const s=clamp(Math.min((fr.width-pad*2)/(bb.x1-bb.x0),(fr.height-pad*2)/Math.max(1,bb.y1-bb.y0)),.12,1);      // en çok %100: açılan tahtada kalem boş tahtadakinden kalın yazmasın
      view={s,x:fr.left+(fr.width-(bb.x0+bb.x1)*s)/2,y:fr.top+(fr.height-(bb.y0+bb.y1)*s)/2};
    }else view={x:fr.left+fr.width/2,y:fr.top+fr.height/3,s:1};
  }
  else if(presenting){fitPresent()}
  else{
    /* PDF · Belge: sayfa çalışma alanının GENİŞLİĞİNİ tam doldurur — yanlarda
       boşluk/siyah bant kalmaz. Dikey kaydırmalı sayfa akışı aynen korunur.
       Sayfa ekrandan uzunsa yüksekliğe göre kısıtlanmaz (kaydırarak okunur). */
    const off=layout()[cur];
    const s=clamp(fr.width/p.w,.05,6);
    view={x:fr.left,y:fr.top-off.y*s,s};
  }
  viewFitted=true;
  zoomOncesi=null;        // sığdırma yeni "ev"dir: eski dönüş noktası geçersiz
  $('#zoomLbl').textContent=Math.round(view.s*100)+'%';redraw()}
/* YATAY ORTALAMA — yakınlaştırmaya DOKUNMADAN.
   Çekmece açılıp kapanınca kullanılabilir genişlik değişir. Burada fit()
   çağırmak sorunu çözerdi ama kullanıcının yakınlaştırmasını da sıfırlardı:
   ölçüldü, çekmece kapanınca 1.007 → 1.287 sıçrıyordu. Aynı mürekkep farklı
   boyutta görününce "çizim kalitesi değişti" hissi doğuyor. Bu yüzden ölçek
   korunur, sayfa yalnızca yeni genişlikte yeniden ortalanır. Sayfa alandan
   genişse ortalama onu kaydırmaz, sol kenara hizalar. */
function ortalaYatay(){
  if(boardMode())return;                      // tahtada kaydırma kullanıcıya ait
  const p=page(),fr=fitRect(),off=layout()[cur];
  if(!p||!off)return;
  const en=p.w*view.s;
  view.x = en<=fr.width ? fr.left+(fr.width-en)/2 : fr.left;
  $('#zoomLbl').textContent=Math.round(view.s*100)+'%';
  redraw();
}
/* KALEM HER ZEMİNDE AYNI — kaydırıcıdaki sayı, yüzey kendi açılış görünümündeyken EKRANDAKİ
   kalınlıktır. PDF ve sayfa genişliğe sığsın diye büyütülerek, sunum küçültülerek açılır;
   kalınlık sayfa biriminde tutulduğu için aynı kalem PDF'te 1.65 kat kalın, sunumda 0.58 kat
   ince yazıyordu. kalemKat: yüzeyin açılış yakınlığı (sonsuz tahtada 1). Çizginin sayfadaki
   boyu buna bölünür; yakınlaştırınca çizgi yine sayfayla birlikte büyür.
   Sağ çekmece hesaba katılmaz: açılıp kapanınca aynı sayfadaki yazıların boyu ayrılmasın. */
function kalemKat(){
  try{
    if(boardMode())return 1;
    const p=page(),fr=fitRect(),en=clamp(Math.max(80,fr.full-(document.body.classList.contains('solak')?0:fr.left))/p.w,.05,6);
    if(presenting||(window.proSlideActive&&proSlideActive())){const t=Math.min(fr.width/p.w,fr.height/p.h)*.97;return clamp(view.s,Math.min(t,en),Math.max(t,en))}
    return en;
  }catch(_){return 1}
}
function kalemBoy(v){return Math.round((v??penSize)/kalemKat()*1e3)/1e3}
function fitPresent(){const p=page(),fr=fitRect();
  const s=Math.min(fr.width/p.w,fr.height/p.h)*.97;const off=curOff();
  view={x:fr.left+(fr.width-p.w*s)/2,y:fr.top+(fr.height-p.h*s)/2-off.y*s,s};
  $('#zoomLbl').textContent=Math.round(s*100)+'%';redraw()}

/* ============================================================
   KÂĞIT DESENLERİ
============================================================ */
let _pkR='',_pkK=false;
function paperKoyu(){const h=kagitRengi();if(h===_pkR)return _pkK;_pkR=h;const n=parseInt(String(h).replace('#',''),16);
  return _pkK=((n>>16&255)*.299+(n>>8&255)*.587+(n&255)*.114)<120}
function paperPattern(c,pp,x0,y0,x1,y1){
  c.save();c.lineWidth=1;if(pp==='iso'){c.beginPath();c.rect(x0,y0,x1-x0,y1-y0);c.clip()}
  const g=32,fine=10;
  /* Koyu tahtada (kara tahta vb.) aynı desen açık tonla: eskiden görünmüyordu */
  const koyu=paperKoyu(),R=(r,a)=>koyu?'rgba(196,210,245,'+(a*.95).toFixed(3)+')':'rgba('+r+','+a+')';
  const strokeLines=(step,color,horiz,vert)=>{c.strokeStyle=color;c.beginPath();
    if(vert)for(let x=Math.floor(x0/step)*step;x<=x1;x+=step){c.moveTo(x,y0);c.lineTo(x,y1)}
    if(horiz)for(let y=Math.floor(y0/step)*step;y<=y1;y+=step){c.moveTo(x0,y);c.lineTo(x1,y)}
    c.stroke()};
  if(pp==='lined')strokeLines(g,R('60,90,160',.20),true,false);
  else if(pp==='grid')strokeLines(g,R('60,90,160',.16),true,true);
  else if(pp==='graph'){strokeLines(fine,R('200,90,80',.10),true,true);strokeLines(fine*5,R('200,90,80',.22),true,true)}
  else if(pp==='dotted'){c.fillStyle=R('60,90,160',.30);for(let x=Math.floor(x0/28)*28;x<=x1;x+=28)for(let y=Math.floor(y0/28)*28;y<=y1;y+=28){c.beginPath();c.arc(x,y,1.1,0,7);c.fill()}}
  else if(pp==='iso'){   // gerçek izometrik: ±30° ve dikey; başlangıcı sayfaya bağlı, ekranla kaymaz
    const st=30,t=Math.tan(Math.PI/6),dx=st/(2*t);c.strokeStyle=R('60,90,160',.18);c.beginPath();
    for(let k=Math.floor((y0-t*x1)/st)*st;k<=y1-t*x0;k+=st){c.moveTo(x0,t*x0+k);c.lineTo(x1,t*x1+k)}
    for(let k=Math.floor((y0+t*x0)/st)*st;k<=y1+t*x1;k+=st){c.moveTo(x0,-t*x0+k);c.lineTo(x1,-t*x1+k)}c.stroke();
    c.strokeStyle=R('60,90,160',.10);c.beginPath();for(let x=Math.floor(x0/dx)*dx;x<=x1;x+=dx){c.moveTo(x,y0);c.lineTo(x,y1)}c.stroke()}
  else if(pp==='coord'){strokeLines(g,R('60,90,160',.13),true,true);const cx=(x0+x1)/2,cy=(y0+y1)/2;c.strokeStyle=R('30,50,110',.55);c.lineWidth=1.6;c.beginPath();c.moveTo(x0,cy);c.lineTo(x1,cy);c.moveTo(cx,y0);c.lineTo(cx,y1);c.stroke();
    c.fillStyle=R('30,50,110',.55);c.beginPath();c.moveTo(x1,cy);c.lineTo(x1-10,cy-5);c.lineTo(x1-10,cy+5);c.fill();c.beginPath();c.moveTo(cx,y0);c.lineTo(cx-5,y0+10);c.lineTo(cx+5,y0+10);c.fill()}
  c.restore();
}

/* ============================================================
   NESNE ÇİZİMİ
============================================================ */
/* Yol HER durumda sıfırlanır: eskiden tek noktada hiçbir şey yapmadan dönüyor,
   ardından gelen stroke() bir önceki çizginin yolunu yeniden basıyordu. */
function strokePath(c,pts){yolBasla(c);if(!pts.length)return;c.moveTo(pts[0].x,pts[0].y);if(pts.length<2){c.lineTo(pts[0].x,pts[0].y);return}
  for(let i=1;i<pts.length-1;i++){const mx=(pts[i].x+pts[i+1].x)/2,my=(pts[i].y+pts[i+1].y)/2;c.quadraticCurveTo(pts[i].x,pts[i].y,mx,my)}
  if(!pts.acik)c.lineTo(pts.at(-1).x,pts.at(-1).y)}          // süren çizgi son iki noktanın ortasında biter: oradan sonrası da aynı eğriyle devam eder
/* KALİTELİ MÜREKKEP: değişken kalınlıklı stroke'u TEK dolgu poligonu olarak çizer.
   Eski yöntem (segment segment çizim) yarı saydam uçların üst üste binmesiyle
   'noktalı' görünüm yaratıyordu; tek dolguda alfa üniform — tükenmez gibi
   kesintisiz, ama basınca/hıza duyarlı gerçek mürekkep. */
/* NOM: kalemin olağan kalınlığı. Süzgeç pencereleri eskiden çizginin o ana kadarki
   en kalın yerine ve ortalama adımına bakıyordu; çizgi uzadıkça pencere 5-6-7 diye
   değişiyor, arkadaki yazının kalınlığı belli belirsiz soluyordu. */
/* YOL ÖNBELLEĞİ — bitmiş bir çizginin kenarı her karede baştan hesaplanıyordu: 1500 çizgilik
   sayfada kaydırmanın ve silginin takılması buradandı. Kenar, _inkCache girdisinde hazır yol
   (Path2D) olarak durur; girdi zaten çizgi taşınınca, yeniden boyutlanınca ya da yakınlaştırma
   değişince düşer. Aynı yol aynı dolguyla basılır, görüntü tek piksel değişmez. İlk basışta yol
   kurulmaz (süren çizgi ve tek seferlik çizimler boşuna kurmasın); bellek _yolN ile sınırlıdır. */
let _yolNesil=1,_yolN=0;const YOL_SINIR=2.4e6;
function yolGirdi(c,o,tam){
  if(tam.kes||tam.acik||o._canli||o.__ready||typeof CanvasRenderingContext2D==='undefined'||!(c instanceof CanvasRenderingContext2D))return null;
  const e=inkGirdi(o);if(!e||e.pts!==tam)return null;
  const E=ENGINE_DEFAULTS,k=[o.tool,o.size,o.pk,o.nib,o.tp,o.zk,o.te,o.iz,o.fx?(o.fx.cp?2:1):0,S.proPens,E.minWidth,E.maxWidth].join();
  if(e.yk!==k||e.yn!==_yolNesil){e.yk=k;e.yn=_yolNesil;e.y=null;return null}
  if(!e.y){e.y={};_yolN+=tam.length;if(_yolN>YOL_SINIR){_yolN=tam.length;e.yn=++_yolNesil}}
  return e.y;
}
/* strokePath + stroke, hazır yolla. ad: aynı çizginin farklı yolları (gövde, ray...) */
function yolBas(c,pts,Y,ad,uret){
  if(!Y){strokePath(c,uret?uret():pts);c.stroke();return}
  let p=Y[ad];if(!p){p=new Path2D();strokePath(p,uret?uret():pts);Y[ad]=p}
  c.stroke(p);
}
function fillInkStroke(c,rawPts,widthAt,SON,NOM,Y){
  if(Y){if(!Y.f){Y.f=new Path2D();inkKenar(Y.f,rawPts,widthAt,SON,NOM)}c.fill(Y.f);return}
  inkKenar(c,rawPts,widthAt,SON,NOM);c.fill();
}
function yolBasla(c){if(c.beginPath)c.beginPath()}
function inkKenar(c,rawPts,widthAt,SON,NOM){       // SON: "son söz" motorunun çizgisi (o.iz===2), değeri kalemin boyu
  // ardışık çakışık noktaları ele (sıfır yön vektörü kalınlığı söndürür)
  const pts=[rawPts[0]],kes=rawPts.kes||0;let KES=0;
  for(let i=1;i<rawPts.length;i++){const q=rawPts[i],l=pts[pts.length-1];
    if(Math.abs(q.x-l.x)>.01||Math.abs(q.y-l.y)>.01)pts.push(q);if(i===kes)KES=pts.length-1}
  const L=pts.length;
  if(L===1){const w=widthAt(pts[0],0,1,0,0)/2;yolBasla(c);c.arc(pts[0].x,pts[0].y,Math.max(.3,w),0,7);return}
  /* Yay uzunluğu: kalınlık kararları NOKTA SIRASINA değil gerçek mesafeye
     dayanır. Sıraya dayalı olunca aynı çizgi, örnekleme sıklığına göre
     farklı incelir ve gövdede kısa dalgalı boğumlar oluşur. */
  const kum=new Float64Array(L);
  for(let i=1;i<L;i++)kum[i]=kum[i-1]+Math.hypot(pts[i].x-pts[i-1].x,pts[i].y-pts[i-1].y);
  const T=kum[L-1],a0=Math.min(L-1,NOM?40:1e9),adim=kum[a0]/a0;
  let W=new Float64Array(L),mx=0;
  for(let i=0;i<L;i++){W[i]=Math.max(.4,widthAt(pts[i],i,L,kum[i],T));if(W[i]>mx)mx=W[i]}
  if(NOM)mx=NOM;
  /* KALINLIK SÜREKLİLİĞİ — basınç sensörünün basamakları ve hız gürültüsü
     burada son kez süzülür. Pencere kalemin kendi kalınlığı kadardır: gözle
     seçilebilen kalınlık geçişleri durur, boğum bırakan kısa dalga gider.
     Pencere simetrik ve yereldir, arkada kalan gövdeyi oynatmaz. */
  const hw=Math.min(24,Math.round(Math.max(mx*.9,1.6)/Math.max(adim,1e-6)));
  if(!SON&&hw>0&&L>4)for(let tur=0;tur<2;tur++){
    const O=new Float64Array(L+1);for(let i=0;i<L;i++)O[i+1]=O[i]+W[i];
    const N=new Float64Array(L);
    for(let i=0;i<L;i++){const k=Math.min(hw,i,L-1-i);N[i]=(O[i+k+1]-O[i-k])/(2*k+1)}
    W=N;
  }
  /* YÖN — kalın çizgide normal, küçük konum gürültüsünü yarıçapla çarpıp
     kenara taşır. Yön, yarıçapın küçük bir kesri boyunca okunur. */
  /* SON: ölçüler çizginin boyuna değil yalnız kaleme bağlıdır; çizgi uzadıkça
     geride kalan kenar bir piksel bile oynamaz. */
  const ad=SON?kum[Math.min(L-1,8)]/Math.min(L-1,8):adim;
  const hd=Math.max(1,Math.min(6,Math.round((SON||mx)*.12/Math.max(ad,1e-6))));
  const hu=SON?hd:Math.max(hd,Math.min(Math.round(mx*.3/Math.max(adim,1e-6)),(L-1)>>2));
  const DX=new Float64Array(L),DY=new Float64Array(L);
  for(let i=0;i<L;i++){
    /* Uçta tek komşuya bakmak kapağı rastgele yöne çevirir, uçta küçük bir
       diken bırakırdı; pencere uçta tek yana açılır. */
    const k=(i<hu||L-1-i<hu)?hu:hd;
    const a=pts[Math.max(0,i-k)],b=pts[Math.min(L-1,i+k)];
    let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
    if(d<1e-6){const a2=pts[Math.max(0,i-1)],b2=pts[Math.min(L-1,i+1)];dx=b2.x-a2.x;dy=b2.y-a2.y;d=Math.hypot(dx,dy)||1}
    DX[i]=dx/d;DY[i]=dy/d;
  }
  /* SÜREN ÇİZGİ — kalınlık ve yön çizginin tamamından okundu; kenar, sonraki karede
     de aynı olacağı yerde (iki noktanın ortasında) yuvarlak uçla biter. */
  if(KES>1&&KES<L-1){fillInkAcik(c,pts,W,DX,DY,kum,KES);return}
  if(rawPts.acik&&L>hd+3){fillInkAcik(c,pts,W,DX,DY,kum,L-1-hd);return}
  const lx=i=>pts[i].x-DY[i]*W[i]/2,ly=i=>pts[i].y+DX[i]*W[i]/2;
  const rx=i=>pts[i].x+DY[i]*W[i]/2,ry=i=>pts[i].y-DX[i]*W[i]/2;
  yolBasla(c);
  let ax=lx(0),ay=ly(0);c.moveTo(ax,ay);
  if(L>2){ax=lx(1);ay=ly(1)}
  for(let i=1;i<L-1;i++){const nx=lx(i+1),ny=ly(i+1);c.quadraticCurveTo(ax,ay,(ax+nx)/2,(ay+ny)/2);ax=nx;ay=ny}
  c.lineTo(lx(L-1),ly(L-1));
  {const a=Math.atan2(DY[L-1],DX[L-1]);c.arc(pts[L-1].x,pts[L-1].y,W[L-1]/2,a+Math.PI/2,a-Math.PI/2,true)}
  ax=rx(L-1);ay=ry(L-1);
  if(L>2){ax=rx(L-2);ay=ry(L-2)}
  for(let i=L-2;i>0;i--){const nx=rx(i-1),ny=ry(i-1);c.quadraticCurveTo(ax,ay,(ax+nx)/2,(ay+ny)/2);ax=nx;ay=ny}
  c.lineTo(rx(0),ry(0));
  {const a=Math.atan2(DY[0],DX[0]);c.arc(pts[0].x,pts[0].y,W[0]/2,a-Math.PI/2,a+Math.PI/2,true)}
  c.closePath();
  /* KESKİN DÖNÜŞ DOLGUSU — kavis yarıçapı kalemin yarısından darsa ofset
     kenarı kendi üstüne katlanır: dışta köşe kesik kalır, içte iğne deliği
     açılır. O noktalara aynı yola, AYNI yönde tam daire eklenir; tek dolgu
     olduğu için saydam mürekkepte üst üste binme izi bırakmaz. */
  keskinDolgu(c,pts,W,DX,DY,kum,L-1);
}
function keskinDolgu(c,pts,W,DX,DY,kum,SN){
  let son=-1e9;
  for(let i=1;i<SN;i++){
    const ds=kum[i+1]-kum[i-1];if(!(ds>0))continue;
    const cr=Math.abs(DX[i-1]*DY[i+1]-DY[i-1]*DX[i+1]),dt=DX[i-1]*DX[i+1]+DY[i-1]*DY[i+1];
    const don=Math.atan2(cr,dt);
    if(don*W[i]/2>ds*.85&&don>.12&&kum[i]-son>W[i]*.12){
      const w=W[i]/2;c.moveTo(pts[i].x+w,pts[i].y);c.arc(pts[i].x,pts[i].y,w,0,Math.PI*2,true);son=kum[i];
    }
  }
}
function fillInkAcik(c,pts,W,DX,DY,kum,E){
  const X=(i,s)=>pts[i].x-s*DY[i]*W[i]/2,Y=(i,s)=>pts[i].y+s*DX[i]*W[i]/2;
  yolBasla(c);c.moveTo(X(0,1),Y(0,1));
  for(let i=1;i<E;i++)c.quadraticCurveTo(X(i,1),Y(i,1),(X(i,1)+X(i+1,1))/2,(Y(i,1)+Y(i+1,1))/2);
  const mx=(pts[E-1].x+pts[E].x)/2,my=(pts[E-1].y+pts[E].y)/2,x1=(X(E-1,1)+X(E,1))/2,y1=(Y(E-1,1)+Y(E,1))/2,x2=(X(E-1,-1)+X(E,-1))/2,y2=(Y(E-1,-1)+Y(E,-1))/2;
  c.arc(mx,my,Math.hypot(x1-mx,y1-my),Math.atan2(y1-my,x1-mx),Math.atan2(y2-my,x2-mx),true);
  for(let i=E-1;i>0;i--)c.quadraticCurveTo(X(i,-1),Y(i,-1),(X(i,-1)+X(i-1,-1))/2,(Y(i,-1)+Y(i-1,-1))/2);
  c.lineTo(X(0,-1),Y(0,-1));
  {const a=Math.atan2(DY[0],DX[0]);c.arc(pts[0].x,pts[0].y,W[0]/2,a-Math.PI/2,a+Math.PI/2,true)}
  c.closePath();keskinDolgu(c,pts,W,DX,DY,kum,E);
}
/* ============ PRO KALEM SANAT KATMANI ============
   Her kalem kendi imzasını kazanır. Tüm efektler DETERMİNİSTİK
   (tohum, çizginin ilk noktasından türetilir → her redraw'da birebir aynı)
   ve tek geçişli dolgular/inceler üzerine kurulu (performans dostu). */
/* Renk tonlama: PRO mürekkep derinliği için */
function shade(hex,k){ // k: -1..1 (negatif koyulaştırır)
  try{
    const n=parseInt(hex.slice(1),16);
    let r=(n>>16)&255,g=(n>>8)&255,b=n&255;
    if(k<0){r*=1+k;g*=1+k;b*=1+k}else{r+=(255-r)*k;g+=(255-g)*k;b+=(255-b)*k}
    return '#'+((1<<24)|(Math.round(r)<<16)|(Math.round(g)<<8)|Math.round(b)).toString(16).slice(1);
  }catch(e){return hex}
}
const strokeSeed=(pts)=>((Math.round(pts[0].x*13.7)*73856093)^(Math.round(pts[0].y*7.3)*19349663))>>>0;
function offsetRail(pts,d){ // yol boyunca ±d ofsetli ray (fosforlu pigment kenarı, dolma parlaklığı)
  const L=pts.length,out=new Array(L);
  for(let i=0;i<L;i++){
    const a=pts[Math.max(0,i-1)],b=pts[Math.min(L-1,i+1)];
    let dx=b.x-a.x,dy=b.y-a.y;const n=Math.hypot(dx,dy)||1;
    out[i]={x:pts[i].x-dy/n*d,y:pts[i].y+dx/n*d};
  }
  out.acik=pts.acik;
  return out;
}
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
/* Air Brush: yol boyunca deterministik püskürtme — seed'li, her redraw'da aynı görüntü */
function drawSpray(c,o){
  const pts=o.points,fx=o.fx,rnd=mulberry32(fx.sd),R=fx.s.r,ZK=o.zk||1,step=Math.max(2/ZK,o.size*fx.s.sp*30);
  c.save();c.fillStyle=o.color;c.globalAlpha*=o.opacity;
  const dots=Math.round(6+fx.s.d*12);
  /* e: küme, yolun tam 'step' katlarına konur. Noktanın sırasına bağlıyken yolun kıl payı
     oynaması bir kümeyi kaydırıyor, ondan sonraki bütün damlalar yerini değiştiriyordu. */
  if(fx.s.e){let top=0,n=1;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],d=dist(a,b);
      for(;d>0&&n*step<=top+d;n++){const u=(n*step-top)/d,x=a.x+(b.x-a.x)*u,y=a.y+(b.y-a.y)*u,rr=R*(.55+.9*((a.p??.6)*(1-u)+(b.p??.6)*u));
        for(let k=0;k<dots;k++){const w=rnd()*Math.PI*2,r=Math.sqrt(rnd())*rr,sz=(.5+rnd()*1.6)/ZK;c.beginPath();c.arc(x+Math.cos(w)*r,y+Math.sin(w)*r,sz,0,7);c.fill()}}
      top+=d}c.restore();return}
  let acc=0;
  for(let i=1;i<pts.length;i++){
    const p0=pts[i-1],p1=pts[i],d=dist(p0,p1);acc+=d;
    if(acc<step)continue;acc=0;
    const pr=p1.p??.6,rr=R*(0.55+0.9*pr);
    for(let k=0;k<dots;k++){
      const a=rnd()*Math.PI*2,r=Math.sqrt(rnd())*rr;      // merkeze yoğun dağılım
      const sz=.5+rnd()*1.6;
      c.beginPath();c.arc(p1.x+Math.cos(a)*r,p1.y+Math.sin(a)*r,sz,0,7);c.fill()}
  }
  c.restore();
}
/* ---------------------------------------------------------------------------
 * Pro Ink — yüksek kalite mürekkep yumuşatma (smooth ink)
 * Serbest kalem çizgilerini el titremesinden arındırıp ipeksi eğrilere çevirir.
 * İki aşama: (1) alçak-geçiren ağırlıklı ortalama (tremor'ı yutar), (2) Chaikin
 * köşe-kesme spline'ı (pürüzsüz eğrilik). Bu, yüksek kaliteli kalem motorlarında
 * kullanılan standart bir tekniktir. Çizgi/şekil/pergel (o.straight) DOKUNULMAZ.
 * Sonuç WeakMap'te önbelleklenir (kayıtta saklanmaz, yeniden çizimde ucuz).
 * ------------------------------------------------------------------------- */
const _inkCache=new WeakMap();
/* ---- Kiriş sıklığı: tırtığın kökü ----
   Chaikin köşe-kesmenin LİMİT EĞRİSİ geçiş sayısından BAĞIMSIZDIR (düzgün
   ikinci dereceden B-spline). Her geçiş yalnızca o eğriyi temsil eden çokgeni
   ikiye böler; eğrinin kendisi kımıldamaz. Dolayısıyla geçiş eklemek kalemin
   HİSSİNİ, biçimini, basınç tepkisini değiştirmez — sadece mürekkep sınırını
   oluşturan kirişleri inceltir.
   Eski davranış sabit 2 geçişti. Nokta sayısı işletim sisteminin ürettiği olay
   sayısına bağlı olduğu için hızlı yazarken kirişler kalem yarıçapından uzun
   kalıyordu; o zaman sol/sağ ofset noktaları arasındaki açı sıçraması kenarda
   gözle görülür köşeler (tırtık) bırakıyordu. Artık hedef kiriş uzunluğu
   kalemin yarıçapına ve ekran ölçeğine göre seçiliyor: yazı hızı ne olursa
   olsun mürekkep sınırı aynı inceliğe ulaşıyor. */
function proInkChord(rad){
  /* KUSURSUZ ÇİZGİ: normalde q 8'de kısılır ve hedef 1.5 pikselde durur, yani
     8× üstü yakınlaştırmalarda hedef küçülmeyi bırakıp çokgen yeniden
     görünür hâle gelir. Anahtar açıkken kısma 32'ye çıkar ve hedef piksel
     ALTINA iner: kiriş hiçbir yakınlaştırmada bir pikseli aşmaz. */
  const qmax=INK_PERFECT?32:8, hedefPx=INK_PERFECT?.7:1.5, tabanPx=INK_PERFECT?.25:.5;
  const q=Math.max(.25,Math.min(qmax,INK.q||1));
  /* DÜZLEŞTİRME TOLERANSI — iki koşulun küçüğü:
     · Ekran: kiriş ~1.5 aygıt pikselini aşmasın. Bu ölçekte çokgen köşeleri
       yumuşatmanın altında kalır; yakınlaştırdıkça kendiliğinden sıklaşır.
     · Geometri: kiriş kalem yarıçapını geçmesin, yoksa sol/sağ ofset çokgeni
       gerçek ofset eğrisini izleyemez ve kenarda ezilme/çıkıntı olur.
     Alt sınır yarım aygıt pikseli: daha incesi göze görünmez, boşa iştir. */
  return Math.max(tabanPx/q, Math.min(Math.max(.12,rad||1.1), hedefPx/q));
}
function proInkSmooth(src,rad){
  const n=src.length; if(n<4) return src;
  const P=p=>(p==null?0.6:p);
  // ORİJİNAL kalem teknolojisi: hafif merkez-ağırlıklı alçak-geçiren (/8) —
  // gecikmeyi minimumda tutar, temiz kalem girişinde çizgi kaleme yapışık kalır.
  const a=[src[0]];
  for(let i=1;i<n-1;i++){const p0=src[i-1],p1=src[i],p2=src[i+1];
    a.push({x:(p0.x+6*p1.x+p2.x)/8,y:(p0.y+6*p1.y+p2.y)/8,p:(P(p0.p)+6*P(p1.p)+P(p2.p))/8,t:p1.t});}
  a.push(src[n-1]);
  /* Kusursuz Çizgi: Chaikin geçişlerinden ÖNCE eğrilik gürültüsü düzlenir.
     Chaikin yalnız çokgeni inceltir, eğriliği düzeltmez — sıralama önemli. */
  let cur=INK_PERFECT?inkFair(a,6):a;
  for(let pass=0,k=proInkPasses(cur,rad);pass<k;pass++){
    const out=[cur[0]];
    for(let i=0;i<cur.length-1;i++){const A=cur[i],B=cur[i+1];
      out.push({x:A.x*0.75+B.x*0.25,y:A.y*0.75+B.y*0.25,p:P(A.p)*0.75+P(B.p)*0.25,t:A.t});
      out.push({x:A.x*0.25+B.x*0.75,y:A.y*0.25+B.y*0.75,p:P(A.p)*0.25+P(B.p)*0.75,t:B.t});}
    out.push(cur[cur.length-1]); cur=out;
  }
  return cur;
}
/* Kaç geçiş gerekir? Her geçiş ortalama kirişi yarıya indirir.
   Taban 2 geçiş (eski davranış) — hiçbir durumda eskisinden kaba olmaz.
   Üst sınır hem geçiş (7) hem de toplam nokta bütçesiyle (çok uzun stroklarda
   yeniden çizim hızını korumak için) kısıtlanır. */
/* Kusursuz Çizgi bu üç değeri yükseltir (pro-perfect.js). Klasik betiklerde
   üst düzey let bildirimi global sözcüksel kapsamda durur: başka katman adıyla
   doğrudan atayabilir. */
let INK_BUDGET=9000, INK_KMAX=7, INK_PERFECT=false;

/* AÇI ALANINDA DÜZLEME (fairing)
   Konum alanında alçak-geçiren süzgeç çizgiyi kısaltır ve tırtığı tam
   silmez; tırtık ve titreme asıl olarak YÖN açısının yüksek frekanslı
   salınımıdır. Bu süzgeç kiriş uzunluklarını aynen koruyup yalnız yön
   açılarını düzler, sonra çizgiyi yeniden kurar — biriken sapma yay
   uzunluğuna oranla dağıtılarak iki uç noktaya da birebir sabitlenir.
   Böylece çizginin boyu, yeri ve uçları değişmez, yalnız eğrilik
   gürültüsü gider. */
function inkFair(a,iter){
  const n=a.length; if(n<5||iter<1) return a;
  const L=new Array(n-1),th=new Array(n-1);
  for(let i=1;i<n;i++){const dx=a[i].x-a[i-1].x,dy=a[i].y-a[i-1].y;
    L[i-1]=Math.hypot(dx,dy);th[i-1]=Math.atan2(dy,dx)}
  for(let i=1;i<th.length;i++){        // açıları sürekli hâle getir
    while(th[i]-th[i-1]>Math.PI)th[i]-=2*Math.PI;
    while(th[i]-th[i-1]<-Math.PI)th[i]+=2*Math.PI}
  for(let k=0;k<iter;k++){const o=th.slice();
    for(let i=1;i<th.length-1;i++)th[i]=(o[i-1]+2*o[i]+o[i+1])/4}
  let x=a[0].x,y=a[0].y;
  const out=[{...a[0]}],kum=new Array(n).fill(0);
  for(let i=0;i<L.length;i++){x+=Math.cos(th[i])*L[i];y+=Math.sin(th[i])*L[i];
    kum[i+1]=kum[i]+L[i];out.push({x,y,p:a[i+1].p,t:a[i+1].t})}
  const Lt=kum[n-1]||1, ex=a[n-1].x-x, ey=a[n-1].y-y;
  if(Math.hypot(ex,ey)>1e-9)for(let i=1;i<n;i++){const f=kum[i]/Lt;
    out[i].x+=ex*f;out[i].y+=ey*f}
  return out;
}
function kirisOrt(a){const n=a.length;let s=0;for(let i=1;i<n;i++)s+=Math.hypot(a[i].x-a[i-1].x,a[i].y-a[i-1].y);return n<2?0:s/(n-1)}
let _sonOrt=0,_sonN=0;
function proInkPasses(a,rad){_sonN=a.length;_sonOrt=kirisOrt(a);return gecisSay(_sonN,_sonOrt,rad)}
function gecisSay(n,avg,rad){
  if(n<2||!(avg>0)) return 2;
  const tgt=proInkChord(rad);
  let k=Math.ceil(Math.log2(avg/tgt));
  if(!isFinite(k))k=2;
  /* Taban normalde 2 geçiştir: Chaikin'in ilk iki geçişi çizginin BİÇİMİNİ
     belirler, daha azı çokgenin kendisini bırakır. Ama girdi zaten hedef
     kirişten inceyse (titreşim giderme katmanı çizgiyi yeniden örneklemiş
     olabilir) eklenecek geçiş yalnızca nokta sayısını katlar, hiçbir şeyi
     düzeltmez — o durumda taban sıfırdır. */
  const yogun=avg<=tgt*1.05, taban=yogun?0:2;
  if(k<taban)k=taban;
  if(k>INK_KMAX)k=INK_KMAX;
  while(k>taban&&n*Math.pow(2,k)>INK_BUDGET)k--;
  return k;
}
/* İz motorunun çizgisi zaten son hâlidir: yakınlaştırınca yalnız ARASI doldurulur.
   Dört noktalı bölme bütün noktaların içinden geçer, eğri yerinden oynamaz. */
function izGecis(ort,ch){return Math.min(4,Math.ceil(Math.log2(ort/ch)-.15))}
function izIncelt(P,ch){
  let k=izGecis(_sonOrt=kirisOrt(P),ch);
  for(;k>0&&P.length*2<60000;k--){const N=P.length,O=new Array(2*N-1);
    for(let i=0;i<N;i++){const b=O[2*i]=P[i];if(i<N-1){const a=P[i?i-1:0],c=P[i+1],e=P[i+2<N?i+2:N-1];
      O[2*i+1]={x:(9*(b.x+c.x)-a.x-e.x)/16,y:(9*(b.y+c.y)-a.y-e.y)/16,p:(b.p+c.p)/2}}}
    P=O}
  return P;
}
/* RGB kalem aynı çizgiyi başka renk ve kalınlıkta birkaç kez basar; bunlar asıl nesnenin geçici
   kopyalarıdır (_kok: asıl nesne, _ces: kalınlığı farklı kopyanın adı). Hesap asıl nesnenin
   girdisinde durur: hem her karede yenilenmez hem de asıl nesne değişince hepsi birden düşer. */
/* _kucukCizim: kapak ve küçük resimler başka ölçekte örülür; ekrandaki çizginin hesabını bozmasınlar. */
let _kucukCizim=0;
const girdiAd=o=>(_kucukCizim?'~':'')+(o._ces||'');
function inkGirdi(o){const b=_inkCache.get(o._kok||o),a=girdiAd(o);return b&&(a?b.alt&&b.alt[a]:b)}
function inkGirdiKoy(o,e){const k=o._kok||o,a=girdiAd(o);let b=_inkCache.get(k);
  if(!a){e.alt=b&&b.alt;_inkCache.set(k,e);return}
  if(!b)_inkCache.set(k,b={n:-1});(b.alt||(b.alt={}))[a]=e}
function proInkPts(o){
  const src=o.points;
  /* Canlı önizleme kendi kirişini zaten hedefe indirdi (bkz. liveFaired):
     yeniden bölmek hem gereksiz hem de bütçeye takılıp kiriş kabalaştırır. */
  if(o.__ready) return src;
  if(o.straight||!src||src.length<4) return src;
  const v=1; // orijinal motor: ayar bağımlılığı yok
  /* Geçerlilik: nokta sayısı + UÇ NOKTA KOORDİNATLARI.
     Taşı/ölçekle/döndür noktaları YERİNDE değiştirir, sayıyı değiştirmez —
     uçlar da kontrol edilmezse tuval eski konumdaki gövdeyi çizmeye devam eder
     (nesne "taşınmıyor" gibi görünür, uçlardan hayalet çizgiler sarkar). */
  const h=src[0],t=src[src.length-1];
  /* Hedef kiriş uzunluğu da anahtara girer: yakınlaştırınca (veya yüksek
     çözünürlüklü dışa aktarımda) mürekkep daha ince kirişlerle yeniden
     örülsün, uzaklaşınca boşuna nokta üretilmesin. */
  const rad=Math.max(.3,(o.size||2.2)*.5), ch=proInkChord(rad);
  let e=inkGirdi(o);
  const pf=INK_PERFECT+'|'+INK_KMAX+'|'+INK_BUDGET+'|'+(o.iz?1:0);
  if(e&&e.n===src.length&&e.v===v&&e.pf===pf&&e.hx===h.x&&e.hy===h.y&&e.tx===t.x&&e.ty===t.y){
    if(e.ch===ch) return e.pts;
    /* Yakınlaştırma hedef kirişi değiştirdi. Noktalar yalnız BÖLME SAYISINA bağlıdır; o aynı
       çıkıyorsa sonuç da aynıdır — her tekerlek adımında bütün çizgiler baştan kurulmaz. */
    if((o.iz?Math.max(0,izGecis(e.ort,ch)):gecisSay(e.on,e.ort,rad))===e.k){e.ch=ch;return e.pts}
  }
  const pts=o.iz?izIncelt(src,ch):proInkSmooth(src,rad),ort=_sonOrt;
  inkGirdiKoy(o,{n:src.length,v,ch,pts,pf,ort,on:_sonN,k:o.iz?Math.max(0,izGecis(ort,ch)):gecisSay(_sonN,ort,rad),hx:h.x,hy:h.y,tx:t.x,ty:t.y}); return pts;
}
/* Grafit / keçe dokusu — seed'li deterministik ofset geçişleri; silmez, katman ekler.
   Eskiden yalnız akıllı kalem dalının içindeydi ve o.fx'i de yalnız çark kalemleri
   üretiyordu, yani beş ana kalemde doku denetimi diye bir şey yoktu. Artık ortak:
   hangi kalem olursa olsun kalem kartındaki Doku/Tane değerleriyle çalışır. */
function inkTexture(c,o,pts){
  const FX=o.fx; if(!FX||!(FX.t||FX.g||FX.n)||!pts||pts.length<2)return;
  const gz=Math.max(1,INK.z)*(o.zk||1),rnd=mulberry32(FX.sd||1),k=(FX.t||0)+(FX.g||0);
  const jit=.4+(FX.n||0)*1.4;
  for(let pass=0;pass<(k>.4?2:1);pass++){
    c.save();c.globalAlpha*=clamp(.16+k*.4,.1,.5);
    c.translate((rnd()*2-1)*jit/gz,(rnd()*2-1)*jit/gz);
    c.lineWidth=Math.max(.3/(o.zk||1),o.size*(.4+rnd()*.25));strokePath(c,pts);c.stroke();c.restore()}
}
let _kirpNo=1;
/* --- ÇİZGİ BİÇİMİ: kesik ve noktalı. Kalemin kendi kalınlık tepkisi korunur;
   çizgi baştan ölçülür, bu yüzden çizerken geride kalan parçalar yürümez. --- */
function kesikParca(o,P){
  const z=o.zk||1,w=Math.max(1/z,o.size),dolu=o.ds===2?0:w*3.2+5/z,bos=o.ds===2?w*1.9+3/z:w*2.3+4/z,out=[];
  let s=0,hedef=0,ic=o.ds!==2,par=ic?[P[0]]:null;if(o.ds===2){out.push([P[0]]);hedef=bos}else hedef=dolu;
  for(let i=1;i<P.length;i++){let a=P[i-1];const b=P[i];let L=Math.hypot(b.x-a.x,b.y-a.y);
    while(s+L>=hedef&&L>0){const u=(hedef-s)/L,q={x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,p:a.p==null?b.p:a.p+((b.p??a.p)-a.p)*u};
      L-=hedef-s;s=hedef;a=q;
      if(o.ds===2){out.push([q]);hedef+=bos}
      else if(ic){par.push(q);out.push(par);par=null;ic=false;hedef+=bos}
      else{par=[q];ic=true;hedef+=dolu}}
    s+=L;if(ic&&par)par.push(b)}
  if(ic&&par&&par.length>1){par.acik=P.acik;out.push(par)}     // süren çizginin son parçası da ucunu oynatmadan uzar
  return out;
}
/* --- BOYA KOVASI dolgusu: kapalı bölgenin çevresi (delikler köprüyle bağlı) --- */
function dolguYolu(c,P){c.beginPath();c.moveTo(P[0].x,P[0].y);for(let i=1;i<P.length;i++)c.lineTo(P[i].x,P[i].y);c.closePath()}
function dolguCizgileri(o){                             // desen: [x0,y0,x1,y1] dizisi
  const b=bboxOf(o),g=o.ar||9,out=[],h=b.y1-b.y0,yon=o.dol==='capraz'?[1,-1]:[1];
  for(const y of yon)for(let k=Math.floor((b.x0-h)/g)*g;k<b.x1+h;k+=g)out.push(y>0?[k,b.y1,k+h,b.y0]:[k,b.y0,k+h,b.y1]);
  return out;
}
function dolguCiz(c,o){
  const P=o.points;if(!P||P.length<3)return;
  c.save();c.globalAlpha*=o.opacity;c.fillStyle=c.strokeStyle=o.color;dolguYolu(c,P);
  if(o.dol==='duz')c.fill('evenodd');
  else{c.save();c.globalAlpha*=.14;c.fill('evenodd');c.restore();c.clip('evenodd');
    if(o.dol==='nokta'){const b=bboxOf(o),g=o.ar||9;c.beginPath();
      for(let y=Math.floor(b.y0/g)*g,i=0;y<b.y1;y+=g*.86,i++)for(let x=Math.floor(b.x0/g)*g+(i&1?g/2:0);x<b.x1;x+=g){c.moveTo(x+g*.17,y);c.arc(x,y,g*.17,0,7)}c.fill()}
    else{c.beginPath();for(const q of dolguCizgileri(o)){c.moveTo(q[0],q[1]);c.lineTo(q[2],q[3])}c.lineWidth=(o.ar||9)*.17;c.stroke()}}
  c.restore();
}
function icindeMi(P,pt){let v=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a.y>pt.y)!==(b.y>pt.y)&&pt.x<(b.x-a.x)*(pt.y-a.y)/(b.y-a.y)+a.x)v=!v}return v}
/* --- ÇALIŞMA BANDI: cevabı örter, dokununca açılır --- */
function bantCiz(c,o){
  const a=o.points[0],b=o.points.at(-1),L=dist(a,b),h=o.size/2;if(L<1)return;
  c.save();c.translate(a.x,a.y);c.rotate(Math.atan2(b.y-a.y,b.x-a.x));
  const r=Math.min(3,h*.25);c.beginPath();c.roundRect?c.roundRect(0,-h,L,2*h,r):c.rect(0,-h,L,2*h);
  if(o.acik){c.fillStyle=o.color;c.globalAlpha*=.13;c.fill();c.globalAlpha*=5;c.strokeStyle=o.color;c.lineWidth=Math.max(.8,h*.06);c.setLineDash([h*.45,h*.32]);c.stroke();c.restore();return}
  c.fillStyle=o.color;c.fill();c.clip();
  c.fillStyle='rgba(255,255,255,.22)';const g=h*.9;c.beginPath();for(let x=-2*h;x<L+2*h;x+=g*2){c.moveTo(x,h);c.lineTo(x+g,h);c.lineTo(x+g+2*h,-h);c.lineTo(x+2*h,-h);c.closePath()}c.fill();
  c.fillStyle='rgba(255,255,255,.28)';c.fillRect(0,-h,L,h*.12);c.fillStyle='rgba(0,0,0,.09)';c.fillRect(0,h*.88,L,h*.12);
  c.restore();
}
function drawStroke(c,o){
  if(o.dol){dolguCiz(c,o);return}
  if(o.bant){bantCiz(c,o);return}
  let KIP=null;
  if(o.tool==='hl'){KIP=o._kip;
    if(!KIP){const z=hlBolge(o);if(z.r.length){hlBolgeCiz(c,o,z);return}KIP=z.t}
    if(o._canli)KIP='source-over'}                          // canlıda karışımı kaplama tuvalinin kendisi yapar (drawLive)
  const tam=proInkPts(o);if(!tam||!tam.length)return;
  /* Süren çizgi: ölçüler TAM çizgiden okunur, boya kesim yerinde (tam.kes) biter. */
  let pts=tam;if(tam.kes){pts=tam.slice(0,tam.kes+1);pts.acik=true}
  if(o.ds&&!o.nk&&pts.length>1){/* incelme yalnız çizginin gerçek ucuna: boşlukta biten çizginin son parçası sivrilmez */for(const P of kesikParca(o,pts))drawStroke(c,{...o,iz:o.iz===3&&(pts.acik||P.at(-1)!==pts.at(-1))?1:o.iz,ds:0,te:0,nib:o.nib===0?1:o.nib,points:P,straight:o.straight,nk:P.length<2?1:0,__ready:1});return}
  if(o.fx&&o.fx.s){drawSpray(c,o);return}                 // Air Brush özel dalı
  const Y=yolGirdi(c,o,tam);
  if(o.nk){c.save();c.globalAlpha*=o.opacity;c.fillStyle=o.color;if(KIP)c.globalCompositeOperation=KIP;
    c.beginPath();c.arc(pts[0].x,pts[0].y,Math.max(.4,o.size*(o.tool==='hl'?.5:.62)),0,7);c.fill();c.restore();return}
  c.save();c.lineCap='round';c.lineJoin='round';c.strokeStyle=o.color;c.globalAlpha*=o.opacity;
  if(KIP){c.globalCompositeOperation=KIP;c.lineCap='butt'}
  const HLPRO=(o.tool==='hl'&&S.proPens&&pts.length>2&&!o.straight);
  if(!KIP&&o.fx&&o.fx.b&&!o._canli)c.globalCompositeOperation=o.fx.b;      // çark kalemi blend (Fosforlu: multiply)
  /* Kalem Stüdyosu: pk = basınç etkisi (0.8 = klasik davranış), nib = uç yapısı
     0 sivri (uçlarda incelir) · 1 ince · 2 dolgun (%18 geniş) · 3 keski (düz kesim) */
  const NIB=o.nib??1, NW=NIB===2?1.18:1, PKK=o.pk==null?1:clamp(o.pk/.8,0,1.75);
  if(NIB===3&&o.tool!=='hl')c.lineCap='butt';
  /* GEOMETRİK NESNELER (şekil düzelt, şekiller paneli, cetvel, pergel):
     hangi kalemle çizilirse çizilsin DAİMA temiz, sabit kalınlıkta çizgi.
     Aşağıdaki kalem-özel dallar (değişken kalınlık, uç inceltme, nefes)
     bunlara uygulanırsa kare gözyaşı damlasına döner. */
  if(o.straight){
    c.lineWidth=o.size*NW;
    c.beginPath();c.moveTo(pts[0].x,pts[0].y);
    for(let i=1;i<pts.length;i++)c.lineTo(pts[i].x,pts[i].y);
    c.stroke();c.restore();return;
  }
  /* Uç inceltme uzunluğu artık kalem kartından gelir (o.tp). Varsayılan 6 nokta —
     eski sabit davranışla birebir aynıdır, yalnız kullanıcı isterse uzatıp
     kısaltabilir. Sivri uçta geçerlidir. */
  const TPW=Math.max(1,o.tp==null?6:o.tp);
  const ZK=o.zk||1,TPU=Math.max(TPW*.6/ZK,o.size*TPW*.16); // nokta → belge birimi; kalın kalemde uç kalınlıkla orantılı uzar
  /* "Son söz" çizgisinde uç incelmesi yalnız kalem kalkarken eklenen son
     parçada olur (o.te, kalem boyu cinsinden); çizerken uç incelip kalınlaşmaz. */
  /* SONDAKİ İNCELME (5.1.0 biçimi): basınç incelir, kalınlık süzgeci SONRA geçer; incelme
     gövdeye yumuşak bağlanır, omuz (kırık) yapmaz. Boyu çizginin %30'unu geçmez: ü'nün
     noktaları kıl gibi kalmaz. Çizerken de aynı hesap: kalkışta kalınlık oynamaz. */
  const IZ3=o.iz===3,M3=IZ3&&!o.fx&&PEN_MODEL[o.tool];
  const sonP=(p,s,T)=>{const uc=M3?Math.min(M3.cap/ZK,o.size*2.4,T*.3):0,u=T-s;if(!(u<uc))return p;const m=ucKat(M3,uc,o.size);return p*(m+(1-m)*u/uc)};
  const SON=o.iz===2?Math.max(.5,o.size):0,TE=SON?(o.te||0)*o.size:1e9;
  const sona=(s,T,u)=>TE>0?(T-s)/Math.min(u,TE):1;
  const nibEnd=(s,T)=>NIB===0?(d=>.3+.7*d*(2-d))(Math.max(0,Math.min(1,s/TPU,sona(s,T,TPU)))):1;
  if(o.tool==='smart'){const L=pts.length,EG=ENGINE_DEFAULTS,FX=o.fx;
    const PRO=S.proPens?1.12:1;               // Pro: kalınlık tepkisi zenginleşir
    /* TEK RENK, TEK DOLGU. Burada üç "imza" katmanı vardı: kaydırılmış koyu
       gölge kenarı tek yanda bulanıklaştırıyor, uçtan uca renk geçişi kapalı
       harflerde (o, a, e) ek yerinde renk sıçraması bırakıyor, "mürekkep
       birikmesi" benekleri de gövdeden taşıp kenarı boğumluyordu. Ölçüm:
       genişlik dalgası 0.148 px → gövdenin kendisi 0.03 px. */
    c.fillStyle=o.color;
    fillInkStroke(c,tam,(pt,i,n,sy,T)=>{
      const pr=.6+(sonP((pt&&pt.p)??.6,sy,T)-.6)*PKK*PRO;
      let w=Math.max(.4/ZK,o.size*NW*nibEnd(sy,T)*(0.45+1.25*pr));
      if(FX&&FX.cp)w=clamp(w,EG.minWidth/ZK,Math.max(EG.maxWidth/ZK,EG.maxWidth*o.size/6)); // motor sınırı — yalnız çark kalemleri
      return w;
    },SON,IZ3&&!(FX&&FX.cp)?o.size*NW*1.4:0,Y);
    const WETX=(FX&&FX.w)||0;
    if(WETX>.12){                                            // çift-ton: koyu ıslak çekirdek
      c.save();c.globalAlpha*=clamp(WETX*.5,.08,.42);
      c.lineWidth=o.size*.5;yolBas(c,pts,Y,'g');c.restore();
    }
  }else if(o.tool==='fountain'){const L=pts.length;
    /* Dolma kalem eskiden her kirişi AYRI bir çizgi olarak basıyordu: kalınlık
       kiriş başına basamak basamak değişiyor, üst üste binen yuvarlak uçlar da
       her eklemde alfa harmanlanıp boncuklanıyordu — kenar testere ağzına
       dönüyordu (ölçüm: diğer kalemlerin 2.5 katı kenar titreşimi).
       Artık gövde TEK yol olarak örülüp tek seferde dolduruluyor: kalınlık
       noktadan noktaya sürekli, eklem yok, boncuklanma yok. Kalınlık formülü
       ve basınç tepkisi birebir korunur — yalnızca basma yöntemi değişti. */
    c.fillStyle=o.color;
    fillInkStroke(c,tam,(pt,i,n,sy,T)=>{
      const pr=.5+(sonP((pt&&pt.p)??.5,sy,T)-.5)*PKK;
      return Math.max(.4,o.size*NW*nibEnd(sy,T)*(0.35+1.35*pr));
    },SON,IZ3?o.size*NW*1.75:0,Y);
      if(S.proPens){
        c.save();c.globalAlpha*=.26;c.lineWidth=o.size*NW*.52;yolBas(c,pts,Y,'g');c.restore();  // koyu mürekkep çekirdeği
        /* PRO İMZA: ıslak mürekkep parlaklığı — çizginin bir yanında ince ışık şeridi */
        c.save();c.globalAlpha*=.16;c.strokeStyle='#FFFFFF';
        c.lineWidth=Math.max(.5,o.size*NW*.14);
        yolBas(c,pts,Y,'r',()=>offsetRail(pts,o.size*NW*.22));c.restore();
      }
}else if(o.tool==='pencil'){
    /* Living Ink açıkken doku ofseti zoom'a göre yeniden hesaplanır — yakınlaşınca
       grain büyüyüp bulanmak yerine gerçek kalem dokusu gibi incelikli kalır. */
    const gz=Math.max(1,INK.z);
    c.globalAlpha*=.82;c.lineWidth=o.size*NW;yolBas(c,pts,Y,'g');
    c.globalAlpha*=.35;c.lineWidth=o.size*.55;c.save();c.translate(.7/gz/ZK,.5/gz/ZK);yolBas(c,pts,Y,'g');c.restore();
    if(INK.z>1.8){c.globalAlpha*=.5;c.lineWidth=o.size*.3;c.save();c.translate(-.45/gz,.32/gz);yolBas(c,pts,Y,'g');c.restore()}
    if(S.proPens){                            // PRO İMZA Kurşun: gerçek grafit dokusu
      const rnd=mulberry32(strokeSeed(pts));
      for(let k=0;k<2;k++){c.save();
        c.globalAlpha*=.16+rnd()*.08;
        c.translate((rnd()*2-1)*.9/gz,(rnd()*2-1)*.9/gz);
        c.lineWidth=o.size*(.28+rnd()*.2);yolBas(c,pts,Y,'g');c.restore()}
    }
  }else if(o.tool==='ball'&&S.proPens){      // PRO İMZA Tükenmez: ipek 'nefes alan' çizgi
    c.fillStyle=o.color;
    /* Eskiden kalınlık nokta sırasına bağlı bir sinüsle ±%5 oynuyordu; yoğun
       örneklemede bu ~6 px dalga boylu bir boğum demekti. Bilye sabit
       kalınlıkta yazar: yalnız kalkışta, gerçek mesafeyle hafifçe incelir. */
    const uc=Math.min(3/ZK,o.size*1.4);
    fillInkStroke(c,tam,(pt,i,n,sy,T)=>{
      const d=Math.min(1,sona(sy,T,uc),(sy+uc*.6)/uc);
      return o.size*NW*(.62+.38*d*(2-d))*(1+(sonP((pt&&pt.p)??.9,sy,T)-.9)*.55*PKK);
    },SON,IZ3?o.size*NW:0,Y);
  }else{c.lineWidth=o.size*NW;
    if(o.straight){c.beginPath();c.moveTo(pts[0].x,pts[0].y);for(let i=1;i<pts.length;i++)c.lineTo(pts[i].x,pts[i].y)}
    else yolBas(c,pts,Y,'g');
    if(o.straight)c.stroke();
    if(HLPRO){ // PRO İMZA Fosforlu: kenarlarda pigment toplanması
      c.save();c.globalAlpha*=.28;c.lineWidth=Math.max(.6,o.size*NW*.10);
      yolBas(c,pts,Y,'a',()=>offsetRail(pts, o.size*NW*.42));
      yolBas(c,pts,Y,'b',()=>offsetRail(pts,-o.size*NW*.42));
      c.restore();
    }}
  inkTexture(c,o,pts);        // doku katmanı — tüm kalemler için ortak
  c.restore();
}
/* Yazı tipi: "Güzel El Yazısı" açıkken metin, Excalifont el yazısı fontuyla çizilir */
/* METİN YAZI TİPLERİ
   Uygulama çevrimdışı bir masaüstü gövdesidir; ağdan yazı tipi çekemez.
   Bu yüzden üçlü, Windows'ta KURULU gelen ailelerden seçildi ve her biri
   için sırayla yedek verildi. "El yazısı" ailesinin başındaki Ink Free
   Windows 10/11 ile gelir ve el çizimi tahta görünümünü veren asıl yüzdür. */
const TEXTFONTS={
  el:'"Ink Free","Segoe Print","Bradley Hand","Comic Sans MS",cursive',
  duz:'Manrope,"Segoe UI",system-ui,sans-serif',
  kod:'"Cascadia Code",Consolas,"Courier New",ui-monospace,monospace'
};
const TEXTFONTADI={el:'El Yazısı',duz:'Düz',kod:'Daktilo'};
let textFont='el', textAlign='left';
function textFontCSS(size,scale,fam){const s=size*(scale||1);
  const a=TEXTFONTS[fam||textFont]||TEXTFONTS.duz;
  return (fam==='kod'||(!fam&&textFont==='kod')?'500 ':'600 ')+s+'px '+a}
/* Satır genişliği gerçekten ÖLÇÜLÜR: eski bbox karakter sayısını sabit bir
   katsayıyla çarpıyordu, oransız yazı tiplerinde seçim çerçevesi yazının
   yanından kayıyordu. */
let _olcC=null;
function textOlc(o){
  if(!_olcC)_olcC=document.createElement('canvas').getContext('2d');
  _olcC.font=textFontCSS(o.size,1,o.font);
  let w=0; for(const ln of String(o.text||'').split('\n'))w=Math.max(w,_olcC.measureText(ln).width);
  return w;
}
/* METİN GENİŞLİK SINIRI — ekran koordinatında kullanılabilir alan.
   Düzenleyici ve kayıt AYNI sınırı kullanır, böylece ikisi aynı yerden
   bölünür. Pay, kutunun kenara yapışmaması içindir. */
function metinEnSinir(){
  try{
    const r=stage.getBoundingClientRect(), ins=viewInset();
    return Math.max(120, Math.round(r.width-ins.l-ins.r-36));
  }catch(_){ return 900 }
}
/* Metni belge biriminde verilen genişliğe göre böler. Önce kullanıcının
   kendi Enter'ları korunur; her paragraf ayrı sarılır. Kelime sığmıyorsa
   (tek uzun dizge) harf harf bölünür, yani hiçbir şey dışarı taşmaz. */
function metinSar(metin,o,enBelge){
  if(!_olcC)_olcC=document.createElement('canvas').getContext('2d');
  _olcC.font=textFontCSS(o.size,1,o.font);
  const olc=t=>_olcC.measureText(t).width;
  const cik=[];
  for(const par of String(metin||'').split('\n')){
    if(olc(par)<=enBelge){cik.push(par);continue}
    let satir='';
    const parcalar=par.split(/(\s+)/);
    for(const p of parcalar){
      if(!p)continue;
      if(olc(satir+p)<=enBelge){satir+=p;continue}
      if(satir.trim()){cik.push(satir.replace(/\s+$/,''));satir=''}
      if(olc(p)<=enBelge){satir=p.replace(/^\s+/,'');continue}
      /* tek kelime bile sığmıyor: harf harf */
      let k='';
      for(const ch of p){
        if(olc(k+ch)<=enBelge){k+=ch;continue}
        if(k)cik.push(k);
        k=ch;
      }
      satir=k;
    }
    cik.push(satir.replace(/\s+$/,''));
  }
  return cik.join('\n');
}
function textYaz(c,o){
  c.font=textFontCSS(o.size,1,o.font);c.textBaseline='top';
  const hiz=o.align||'left';
  if(hiz!=='left'){const w=textOlc(o);c.textAlign=hiz==='center'?'center':'right';
    const x=hiz==='center'?o.x+w/2:o.x+w;
    o.text.split('\n').forEach((ln,i)=>c.fillText(ln,x,o.y+i*o.size*1.25));return}
  c.textAlign='left';
  o.text.split('\n').forEach((ln,i)=>c.fillText(ln,o.x,o.y+i*o.size*1.25));
}
/* METİN — KISMİ SİLME MASKESİ
   Metin noktalardan oluşmadığı için çizgiler gibi parçalara ayrılamaz.
   Kısmi silgi bu yüzden metne hiç dokunmuyordu. Artık silginin değdiği
   yerler o.sil listesinde daire olarak tutuluyor ve metin çizilirken bu
   daireler metnin KENDİ tamponundan düşülüyor. Önemli olan tamponda
   yapılması: doğrudan sayfaya 'destination-out' uygulansaydı metnin
   altındaki her şey de silinirdi. Metnin kendisi bozulmaz — hâlâ
   düzenlenebilir, maske geri alınabilir ve kayda girer. */
function drawText(c,o){
  c.save();c.globalAlpha*=o.opacity??1;c.fillStyle=o.color;
  if(o.rot){const k=metinKutu(o),cx=(k.x0+k.x1)/2,cy=(k.y0+k.y1)/2;c.translate(cx,cy);c.rotate(o.rot);c.translate(-cx,-cy)}
  const S2=o.sil;
  if(!S2||!S2.length){ textYaz(c,o); c.restore(); return }
  const b=metinKutu(o), pay=Math.max(4,o.size*.3);
  const x0=b.x0-pay, y0=b.y0-pay, W=(b.x1-b.x0)+pay*2, H=(b.y1-b.y0)+pay*2;
  /* Tampon çözünürlüğü o anki ölçeğe uyar: yakınlaştırmada metin bulanıklaşmasın */
  const k=Math.max(1,Math.min(8,(typeof INK!=='undefined'&&INK.q)?INK.q:1));
  const cw=Math.max(1,Math.round(W*k)), ch=Math.max(1,Math.round(H*k));
  let t;
  try{ t=document.createElement('canvas'); t.width=cw; t.height=ch }
  catch(_){ textYaz(c,o); c.restore(); return }
  const g=t.getContext('2d');
  g.setTransform(k,0,0,k,-x0*k,-y0*k);
  g.fillStyle=o.color; textYaz(g,o);
  g.globalCompositeOperation='destination-out';
  for(const q of S2){ g.beginPath(); g.arc(q.x,q.y,q.r,0,7); g.fill() }
  g.setTransform(1,0,0,1,0,0);
  c.drawImage(t,x0,y0,W,H);
  c.restore();
}
function drawImage(c,o){if(!o._img||!o._img.complete)return;c.save();c.globalAlpha*=o.opacity??1;
  c.translate(o.x+o.w/2,o.y+o.h/2);c.rotate(o.rot||0);c.drawImage(o._img,-o.w/2,-o.h/2,o.w,o.h);c.restore()}
let _duzO=null;                               // düzenleyicide açık metin: tuvalde ikinci kez çizilmez
function drawObj(c,o){if(o===_duzO&&c===ctx)return;const mk=o._mk;if(mk){c.save();c.globalAlpha*=.22}if(o.type==='stroke')drawStroke(c,o);else if(o.type==='text')drawText(c,o);else if(o.type==='image')drawImage(c,o);else if(o.type==='group'){c.save();c.globalAlpha*=o.opacity??1;o.children.forEach(ch=>drawObj(c,ch));c.restore()}if(mk)c.restore()}

/* Metnin döndürülmemiş kutusu. o.rot kutunun ortasından uygulanır; silme
   maskesi (o.sil) de bu düz kutunun koordinatındadır. */
function metinKutu(o){return{x0:o.x,y0:o.y,x1:o.x+textOlc(o),y1:o.y+o.text.split('\n').length*o.size*1.25}}
function duzNokta(o,pt){if(!o.rot)return pt;const k=o.type==='text'?metinKutu(o):{x0:o.x,y0:o.y,x1:o.x+o.w,y1:o.y+o.h},cx=(k.x0+k.x1)/2,cy=(k.y0+k.y1)/2,
  c=Math.cos(o.rot),s=Math.sin(o.rot),dx=pt.x-cx,dy=pt.y-cy;return{x:cx+dx*c+dy*s,y:cy-dx*s+dy*c}}
function donukKutu(k,a){const cx=(k.x0+k.x1)/2,cy=(k.y0+k.y1)/2,w=(k.x1-k.x0)/2,h=(k.y1-k.y0)/2,c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a)),W=w*c+h*s,H=w*s+h*c;
  return{x0:cx-W,y0:cy-H,x1:cx+W,y1:cy+H}}
function aciDuz(a){a=Math.atan2(Math.sin(a),Math.cos(a));return Math.abs(a)<1e-6?0:a}
function bboxOf(o){
  if(o.type==='stroke'){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const p of o.points){x0=Math.min(x0,p.x);y0=Math.min(y0,p.y);x1=Math.max(x1,p.x);y1=Math.max(y1,p.y)}const m=o.size/2+2;return{x0:x0-m,y0:y0-m,x1:x1+m,y1:y1+m}}
  if(o.type==='text'){const k=metinKutu(o);return o.rot?donukKutu(k,o.rot):k}
  if(o.type==='image'){const k={x0:o.x,y0:o.y,x1:o.x+o.w,y1:o.y+o.h};return o.rot?donukKutu(k,o.rot):k}
  if(o.type==='group'){let b={x0:1e9,y0:1e9,x1:-1e9,y1:-1e9};for(const ch of o.children){const cb=bboxOf(ch);b.x0=Math.min(b.x0,cb.x0);b.y0=Math.min(b.y0,cb.y0);b.x1=Math.max(b.x1,cb.x1);b.y1=Math.max(b.y1,cb.y1)}return b}
}
function selBBox(){let b={x0:1e9,y0:1e9,x1:-1e9,y1:-1e9};for(const o of selection){const cb=bboxOf(o);b.x0=Math.min(b.x0,cb.x0);b.y0=Math.min(b.y0,cb.y0);b.x1=Math.max(b.x1,cb.x1);b.y1=Math.max(b.y1,cb.y1)}return b}
/* Performans: bbox önbelleği — geometri değişince transformObj/rotateObj geçersiz kılar.
   Redraw ve Akıllı Snap her karede binlerce noktayı taramak yerine bunu kullanır. */
function objBB(o){return o._bb||(o._bb=bboxOf(o))}
/* ÇİZİM SIRASI — "Yazının altında" işaretli vurgular katmanın en altına.
   Dizi sırası (oluşturma sırası) hiç değişmez; yalnız çizilirken iki geçiş
   yapılır. İşaretli vurgu yoksa dizinin KENDİSİ döner: yeni dizi yok, ek
   maliyet yok, yani vurgu kullanmayan sayfalar bundan hiç etkilenmez. */
function cizimSirasi(l){
  const L=l.objects; let v=false;
  for(let i=0;i<L.length;i++)if(L[i]&&L[i].hu){v=true;break}
  if(!v)return altBagla(l,L);
  /* İşaretli vurgu EL YAZISININ altına iner — ama GÖRSELİN altına İNMEZ.
     Görsel donuktur; altına inen vurgu tamamen görünmez olur, kullanıcı da
     fotoğrafın üzerinde fosforluyu hiç kullanamaz. Bu yüzden katman
     görsellerle bölümlere ayrılır: her bölümde önce o bölümü açan görsel,
     sonra vurgular, en üstte el yazısı. Görsellerin kendi sırası HİÇ
     değişmez — sonradan eklenen fotoğraf eski çizimin üstünü örtmeye
     devam eder. Tek geçiş, O(n). */
  const out=[]; let vur=[], mur=[];
  const bosalt=()=>{
    for(let i=0;i<vur.length;i++)out.push(vur[i]);
    for(let i=0;i<mur.length;i++)out.push(mur[i]);
    vur.length=0; mur.length=0;
  };
  for(const o of L){
    if(o&&resimliMi(o)){ bosalt(); out.push(o); continue }
    (o&&o.hu?vur:mur).push(o);
  }
  bosalt();
  return altBagla(l,out);
}
function transformObj(o,fn,sizeK=1){
  o._bb=null;_inkCache.delete(o); // noktalar değişiyor → yumuşatma önbelleği MUTLAKA tazelensin
  if(o.type==='stroke'){o.points.forEach(p=>{const n=fn(p.x,p.y);p.x=n.x;p.y=n.y});o.size*=sizeK}
  else if(o.type==='text'){
    const k=metinKutu(o),w=k.x1-k.x0,h=k.y1-k.y0,ox=o.x,oy=o.y;
    if(o.rot){const c=fn(o.x+w/2,o.y+h/2);o.x=c.x-w*sizeK/2;o.y=c.y-h*sizeK/2}else{const n=fn(o.x,o.y);o.x=n.x;o.y=n.y}
    o.size*=sizeK;if(o.sil)o.sil=o.sil.map(q=>({x:o.x+(q.x-ox)*sizeK,y:o.y+(q.y-oy)*sizeK,r:q.r*sizeK}))}
  else if(o.type==='image'){const c=fn(o.x+o.w/2,o.y+o.h/2);o.w*=sizeK;o.h*=sizeK;o.x=c.x-o.w/2;o.y=c.y-o.h/2}
  else if(o.type==='group')o.children.forEach(ch=>transformObj(ch,fn,sizeK));
}
function rotateObj(o,cx,cy,a){
  o._bb=null;
  const rot=(x,y)=>{const dx=x-cx,dy=y-cy;return{x:cx+dx*Math.cos(a)-dy*Math.sin(a),y:cy+dx*Math.sin(a)+dy*Math.cos(a)}};
  if(o.type==='image'){const c=rot(o.x+o.w/2,o.y+o.h/2);o.x=c.x-o.w/2;o.y=c.y-o.h/2;o.rot=aciDuz((o.rot||0)+a)}
  else if(o.type==='text'){const k=metinKutu(o),cx0=(k.x0+k.x1)/2,cy0=(k.y0+k.y1)/2,c=rot(cx0,cy0),dx=c.x-cx0,dy=c.y-cy0;
    o.x+=dx;o.y+=dy;if(o.sil)o.sil=o.sil.map(q=>({x:q.x+dx,y:q.y+dy,r:q.r}));o.rot=aciDuz((o.rot||0)+a)}
  else if(o.type==='group')o.children.forEach(ch=>rotateObj(ch,cx,cy,a));
  else transformObj(o,rot,1);
}

/* ============================================================
   ANA ÇİZİM — sürekli kaydırmalı sayfa akışı
============================================================ */
let scrollDetectLock=false;
/* ---------------------------------------------------------------------------
 * KESİNTİSİZ ZEMİN (PDF · Slayt)
 * Sayfa oranı çalışma alanının oranına eşit olmadığında kenarlarda uygulamanın
 * koyu zemini görünüyordu. Belge PDF/slayt ise, sayfanın KENAR RENGİ (görselin
 * çerçevesinden örneklenen medyan renk) tüm çalışma alanına yayılır: sayfa
 * kâğıdın içinde erir, siyah bant kalmaz. Renk sayfa başına bir kez hesaplanır.
 * ------------------------------------------------------------------------- */
function pageEdgeColor(pg){
  if(!pg)return kagitRengi();
  if(pg._edge)return pg._edge;
  if(!(pg.bgImg&&pg.bgImg.complete&&pg.bgImg.naturalWidth))return pg.bg?null:kagitRengi();
  try{
    /* Görselin EN DIŞ 1 piksellik şeridi dört kenardan ayrı ayrı örneklenir
       (küçültme karışımı olmadan) ve medyanı alınır — sayfanın gerçek kenar
       rengi bulunur, içerideki çerçeve/başlık renkleri sonuca sızmaz. */
    const im=pg.bgImg,W=im.naturalWidth,H=im.naturalHeight,K=16;
    const c=document.createElement('canvas');c.width=K;c.height=4;
    const g=c.getContext('2d',{willReadFrequently:true});
    g.drawImage(im,0,0,W,1,        0,0,K,1);   // üst
    g.drawImage(im,0,H-1,W,1,      0,1,K,1);   // alt
    g.drawImage(im,0,0,1,H,        0,2,K,1);   // sol  (dikey şerit yatırılır)
    g.drawImage(im,W-1,0,1,H,      0,3,K,1);   // sağ
    const d=g.getImageData(0,0,K,4).data,R=[],G=[],B=[];
    for(let i=0;i<d.length;i+=4){R.push(d[i]);G.push(d[i+1]);B.push(d[i+2])}
    const med=a=>{a.sort((p,q)=>p-q);return a[a.length>>1]};
    pg._edge='rgb('+med(R)+','+med(G)+','+med(B)+')';
  }catch(e){pg._edge=kagitRengi()}
  return pg._edge;
}
/* Kesintisiz zemin: PDF/belge ve slayt sayfalarında, kâğıdın dışında kalan
   alan sayfanın kendi kenar rengiyle dolar — koyu bant görünmez. */
function seamlessBg(){
  try{return !boardMode()&&doc.pages.length>0}
  catch(e){return false}
}
/* KAYDIRMA — görünüm yalnız yer değiştirdiyse ekrandaki resim o kadar kaydırılır, yeni açılan
   kenar şeridi boyanır; eskiden her karede bütün sayfa baştan boyanıyordu. Çevirme her zaman tam
   aygıt pikselidir, kayan resim yeniden boyanmışıyla aynıdır. Başka HERHANGİ bir değişiklikte
   (içerik, ölçek, sayfa, pencere) tam boyama yapılır; kaydırma durunca da bir kez tam boyanır. */
let _sonBoya=null,_kayT=0,_serit=null;
function kaydirSerit(){
  const b=_sonBoya,p=page();_serit=null;
  if(!b||b.p!==p||b.d!==doc||b.cur!==cur||b.s!==view.s||b.D!==DPR||b.w!==cv.width||b.h!==cv.height||(boardMode()&&p.paper==='coord'))return null;
  const dx=Math.round(DPR*view.x)-b.x,dy=Math.round(DPR*view.y)-b.y,W=cv.width,H=cv.height;
  if(Math.abs(dx)>=W*.8||Math.abs(dy)>=H*.8)return null;
  const R=[];if(dy)R.push([0,dy>0?0:H+dy,W,Math.abs(dy)]);
  if(dx)R.push([dx>0?0:W+dx,dy>0?dy:0,Math.abs(dx),H-Math.abs(dy)]);
  return{dx,dy,R};
}
/* Çizgi şeride değiyor mu: ışıklı ve püskürtme kalemler kutularının dışına taşar */
function seritte(bb,o,ox,oy){
  if(!_serit)return true;
  const k=DPR*view.s,X=Math.round(DPR*view.x)+ox*k,Y=Math.round(DPR*view.y)+oy*k,m=(o.type==='stroke'&&!o.rgb&&!o.fx?8:170)*k+4;
  for(const r of _serit)if(bb.x1*k+X>=r[0]-m&&bb.x0*k+X<=r[0]+r[2]+m&&bb.y1*k+Y>=r[1]-m&&bb.y0*k+Y<=r[1]+r[3]+m)return true;
  return false;
}
/* bolge: [[x,y,en,boy]] aygıt pikseli. Görünüm aynıysa yalnız orası yeniden boyanır (Canlı RGB'nin dönen rengi). */
function redraw(bolge){
  if(Array.isArray(bolge)&&!rafPending&&!_bakis){const k=kaydirSerit();
    if(k&&!k.dx&&!k.dy){try{redrawIc({dx:0,dy:0,R:bolge})}finally{_serit=null}return}}
  const kay=_bakis?kaydirSerit():null;clearTimeout(_kayT);
  try{redrawIc(kay)}finally{_serit=null}
  if(kay)_kayT=setTimeout(()=>{if(live||drag){requestBakis();return}_sonBoya=null;_bakis=true;window.redraw()},140);
}
function redrawIc(kay){ctx.imageSmoothingQuality='high';
  const p=page();if(!p)return;const _giz=window.GIZLI;
  if(_bakis){_bakis=false;layoutCache=null}else invalidateLayout();const L=layout();
  if(kay){
    ctx.save();ctx.setTransform(1,0,0,1,0,0);
    if(kay.dx||kay.dy){ctx.globalCompositeOperation='copy';ctx.drawImage(cv,kay.dx,kay.dy);ctx.globalCompositeOperation='source-over'}
    ctx.beginPath();for(const q of kay.R)ctx.rect(...q);ctx.clip();ctx.clearRect(0,0,cv.width,cv.height);_serit=kay.R;
  }else{ctx.setTransform(DPR,0,0,DPR,0,0);ctx.clearRect(0,0,cv.width,cv.height)}
  _sonBoya={p,d:doc,cur,s:view.s,D:DPR,w:cv.width,h:cv.height,x:Math.round(DPR*view.x),y:Math.round(DPR*view.y)};
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  // Piksel hizalama: kesirli çevirmelerin yol açtığı metin titremesini önler
  ctx.setTransform(DPR*view.s,0,0,DPR*view.s,Math.round(DPR*view.x),Math.round(DPR*view.y));
  const r=stageRect||(stageRect=stage.getBoundingClientRect());
  /* Görünen alan, tuvalin kendi pikselleriyle ölçülür: yuvarlanmamış konumla ölçülünce zemin son
     piksel sütununu yarım boyuyor, kaydırırken o yarım sütun içeri taşınıp iz bırakıyordu. */
  const _k=DPR*view.s,vx0=-Math.round(DPR*view.x)/_k,vy0=-Math.round(DPR*view.y)/_k,vx1=vx0+cv.width/_k,vy1=vy0+cv.height/_k;
  INK.z=S.livingInk?view.s:1; INK.q=DPR*view.s; // Living Ink: mürekkep bu zoom'a göre yeniden hesaplanır
  if(boardMode()){
    ctx.fillStyle=boardBg();ctx.fillRect(vx0,vy0,vx1-vx0,vy1-vy0);
    paperPattern(ctx,p.paper,vx0,vy0,vx1,vy1);
    ensureBg(p);
    drawBoardStyle(ctx,vx0,vy0,vx1,vy1);
    drawGridHint(p,vx0,vy0,vx1,vy1);
    for(const l of p.layers){if(!l.visible)continue;ctx.save();ctx.globalAlpha=l.opacity;
      for(const o of cizimSirasi(l)){if(_giz&&_giz.bak(o))continue;const bb=objBB(o);if(bb.x1<vx0||bb.x0>vx1||bb.y1<vy0||bb.y0>vy1||!seritte(bb,o,0,0))continue;drawObj(ctx,o)}ctx.restore()}
  }else{
    /* İKİ GEÇİŞLİ ÇİZİM — kritik:
       Önce TÜM sayfa zeminleri, sonra TÜM çizimler çizilir. Tek geçişte
       sayfa sınırını aşan bir çizgi, sonraki sayfanın beyaz zemini altında
       kalıp SİLİNMİŞ gibi görünüyordu. İki geçişle mürekkep hep üstte kalır. */
    let visA=-1,visB=-1;const visIdx=[];
    /* Kesintisiz zemin: sayfanın kenar rengi tüm çalışma alanına yayılır —
       kenarlarda koyu bant kalmaz (PDF ve slaytlarda kâğıt tüm alanı kaplar). */
    let seam=null;
    if(seamlessBg()){
      /* Kâğıdın dışında kalan her yer — panellerin altı ve çekmecenin arkası
         dahil — sayfanın kendi rengiyle dolar; koyu bant diye bir şey kalmaz.
         Arka plan görseli olan sayfada (PDF/slayt) kenar rengi kullanılır ki
         kâğıt ile zemin arasında görünür bir sınır oluşmasın. */
      const _pg=doc.pages[cur];
      if(_pg&&_pg.bg){ ensureBg(_pg); seam=pageEdgeColor(_pg)||kagitRengi() }
      else seam=kagitRengi();
      ctx.save();ctx.fillStyle=seam;ctx.fillRect(vx0,vy0,vx1-vx0,vy1-vy0);ctx.restore();
    }
    for(let i=0;i<doc.pages.length;i++){
      const pg=doc.pages[i],off=L[i];
      if(off.y>vy1||off.y+pg.h<vy0)continue;
      if(visA<0)visA=i;visB=i;visIdx.push(i);
      ensureBg(pg);                              // görünür sayfa: görseli tembel yükle
      ctx.save();ctx.translate(off.x,off.y);
      ctx.save();
      /* Zemin kesintisizken gölge çizilmez — yoksa kâğıdın etrafında halka olur */
      if(!seam){ctx.shadowColor='rgba(4,8,25,.5)';ctx.shadowBlur=26/view.s;ctx.shadowOffsetY=6/view.s}
      ctx.fillStyle=kagitRengi();ctx.fillRect(0,0,pg.w,pg.h);ctx.restore();
      ctx.save();ctx.beginPath();ctx.rect(0,0,pg.w,pg.h);ctx.clip();
      if(pg.bgImg&&pg.bgImg.complete)drawPageBg(ctx,pg,pg.w,pg.h);
      else if(pg.bg){ // görsel yolda: zarif yüklenme göstergesi (boş sayfa sanılmasın)
        ctx.save();ctx.fillStyle='rgba(17,24,39,.10)';
        ctx.font=(13/Math.max(.4,view.s))+'px Manrope,sans-serif';ctx.textAlign='center';
        ctx.fillText(pg._pdfHata>2?tr('Bu sayfa çizilemedi'):tr('sayfa yükleniyor…'),pg.w/2,pg.h/2);ctx.restore()}
      paperPattern(ctx,pg.paper,0,0,pg.w,pg.h,pg);
      if(i===cur)drawGridHint(pg,0,0,pg.w,pg.h);
      ctx.restore();
      ctx.restore();
    }
    /* SAYFA AYRACI — zemin artık kesintisiz olduğu için sayfalar arasındaki
       boşluk da kâğıt rengindedir; ayraç olmasa çok sayfalı belge tek bir
       uzun kâğıt gibi görünürdü. Boşluğun ortasına, yalnız kâğıt genişliği
       boyunca ince bir çizgi çiziyoruz: koyu bant yok ama sayfanın nerede
       bittiği belli. Tek sayfalık belgede hiç çizilmez. */
    if(seam&&doc.pages.length>1){
      const g=pageGap();
      ctx.save();
      ctx.strokeStyle='rgba(17,24,39,.14)';
      ctx.lineWidth=Math.max(.5,1/view.s);
      for(let i=0;i+1<doc.pages.length;i++){
        const yAyrac=L[i].y+doc.pages[i].h+g/2;
        if(yAyrac<vy0||yAyrac>vy1)continue;
        const x0=L[i].x, x1=L[i].x+doc.pages[i].w;
        ctx.beginPath();ctx.moveTo(x0,yAyrac);ctx.lineTo(x1,yAyrac);ctx.stroke();
      }
      ctx.restore();
    }
    /* 2. geçiş: çizimler — komşu sayfalara taşan mürekkep korunur (kırpılmaz) */
    const drawFrom=(i)=>{
      const pg=doc.pages[i],off=L[i];if(!pg||!off)return;
      ctx.save();ctx.translate(off.x,off.y);
      const lx0=vx0-off.x,ly0=vy0-off.y,lx1=vx1-off.x,ly1=vy1-off.y;
      for(const l of pg.layers){if(!l.visible)continue;ctx.save();ctx.globalAlpha=l.opacity;
        for(const o of cizimSirasi(l)){if(_giz&&_giz.bak(o))continue;const bb=objBB(o);if(bb.x1<lx0||bb.x0>lx1||bb.y1<ly0||bb.y0>ly1||!seritte(bb,o,off.x,off.y))continue;drawObj(ctx,o)}ctx.restore()}
      ctx.restore();
    };
    // görünmeyen bir önceki/sonraki sayfadan taşan çizimler de görünsün
    if(visA>0)drawFrom(visA-1);
    for(const i of visIdx)drawFrom(i);
    if(visB>=0&&visB+1<doc.pages.length)drawFrom(visB+1);
    prefetchBgs(visA<0?cur:visA,visB<0?cur:visB); // komşu sayfaları önden ısıt
    evictFarBgs(visA<0?cur:visA,visB<0?cur:visB); // uzak sayfaları bellekten bırak
    // kaydırmayla geçerli sayfayı algıla
    if(!scrollDetectLock&&!drag&&!live){const cy=(r.height*.45-view.y)/view.s;const i=bandAt(cy);
      if(i!==cur){cur=i;selection=[];fixLayer();markPages();renderLayers();updUndoBtns();updCornerPg();if(window.LIB)LIB.dirty()}}
  }
  if(selection.length){const off=curOff();ctx.save();ctx.translate(off.x,off.y);drawSelection();ctx.restore()}
  if(kay)ctx.restore();
  syncTextEditPos();
  if(window.proPdfHD)proPdfHD.cizildi();
  if(window.cizimSonu)for(const f of cizimSonu)f();
}
/* TEMBEL SAYFA GÖRSELİ YÜKLEYİCİ + BELLEK TAHLİYESİ
   200 sayfalık PDF açılırken artık TÜM görseller çözülmez (4+ GB bellek!) —
   yalnız görünür sayfalar (±6 komşu) yüklenir, uzaklaşınca bellekten bırakılır. */
const BGQ={q:[],busy:0,MAX:5,t:0};   // t: son ilerleme zamanı (tıkanma tespiti)
function ensureBg(p){
  if(!p||!p.bg||p.bgImg||p._bgLoad)return;
  if(pdfSanal(p)){if(window.proPdfHD)proPdfHD.tetikle();return}
  p._bgLoad=true;BGQ.q.unshift(p);pumpBG();      // LIFO: en son görünen ÖNCE yüklenir
}
/* Belge değişince kuyruk temizlenir. KRİTİK: kuyruktan düşen sayfaların
   '_bgLoad' bayrağı da sıfırlanmalı — yoksa ensureBg() o sayfaları bir daha
   asla sıraya almaz ve sayfa kalıcı olarak BOŞ görünür. */
function bgqReset(){
  const q=BGQ.q.slice();BGQ.q.length=0;
  q.forEach(p=>{if(p&&!p.bgImg)p._bgLoad=false});
  BGQ.t=performance.now();
}
function pumpBG(){
  while(BGQ.busy<BGQ.MAX&&BGQ.q.length){
    const p=BGQ.q.shift();
    if(!p._bgLoad)continue;
    BGQ.busy++;BGQ.t=performance.now();
    const im=new Image();
    im.decoding='async';
    /* Her görsel için tek seferlik bitiş: onload/onerror/zaman aşımı hangisi
       önce gelirse. Sayaç ASLA askıda kalmaz — bir görsel hiç yanıt vermezse
       bile kuyruk akmaya devam eder (PDF'in boş kalması hatasının kökü). */
    let done=false;
    const finish=(ok)=>{
      if(done)return;done=true;clearTimeout(tm);
      if(ok&&p._bgLoad)p.bgImg=im;
      p._bgLoad=false;BGQ.busy--;BGQ.t=performance.now();
      pumpBG();if(ok)requestRedraw();
    };
    const tm=setTimeout(()=>finish(false),25000);
    im.onload=()=>finish(true);
    im.onerror=()=>finish(false);
    im.src=p.bg;
  }
}
function prefetchBgs(i0,i1){                     // görünenin ötesini önden ısıt — geç kalma biter
  for(let d=1;d<=4;d++){
    if(doc.pages[i1+d])ensureBg(doc.pages[i1+d]);
    if(doc.pages[i0-d])ensureBg(doc.pages[i0-d]);
  }
}
function evictFarBgs(i0,i1){
  if(doc.pages.length<=30)return;
  for(let i=0;i<doc.pages.length;i++){
    if(i>=i0-12&&i<=i1+12)continue;              // geniş histerezis: gel-git ile boşaltma olmaz
    const p=doc.pages[i];if(pdfSanal(p))continue;   // PDF sayfalarının belleğini sayfa servisi yönetir
    if(p.bgImg||p._bgLoad){p.bgImg=null;p._bgLoad=false}
  }
}
let rafPending=false;
/* Kaydırma ve yakınlaştırma belgeyi değiştirmez: bu kareler kaydı uyandırmaz.
   Aynı karede gerçek bir değişiklik de istenirse kayıt yine yapılır. */
let _rafBakis=false;
function requestBakis(){if(!rafPending){_rafBakis=true;_rafKur()}}
function requestRedraw(){_rafBakis=false;_rafKur()}
function _rafKur(){if(rafPending)return;rafPending=true;requestAnimationFrame(()=>{rafPending=false;_bakis=_rafBakis;_rafBakis=false;redraw()})}
function drawGridHint(p,x0,y0,x1,y1){
  if(S.snapGrid&&p.paper!=='grid'&&p.paper!=='graph'){ctx.save();ctx.fillStyle='rgba(79,160,180,.18)';const g=S.grid;
    for(let x=Math.ceil(x0/g)*g;x<x1;x+=g)for(let y=Math.ceil(y0/g)*g;y<y1;y+=g)ctx.fillRect(x-.7,y-.7,1.4,1.4);ctx.restore()}}
function drawSelection(){
  const b=selBBox();ctx.save();ctx.strokeStyle='#4FE3C1';ctx.lineWidth=1.4/view.s;ctx.setLineDash([6/view.s,4/view.s]);
  ctx.strokeRect(b.x0,b.y0,b.x1-b.x0,b.y1-b.y0);ctx.setLineDash([]);
  const hs=7/view.s;ctx.fillStyle='#4FE3C1';
  for(const[hx,hy]of[[b.x0,b.y0],[b.x1,b.y0],[b.x0,b.y1],[b.x1,b.y1]])ctx.fillRect(hx-hs/2,hy-hs/2,hs,hs);
  const rc={x:(b.x0+b.x1)/2,y:b.y0-24/view.s};
  ctx.beginPath();ctx.moveTo((b.x0+b.x1)/2,b.y0);ctx.lineTo(rc.x,rc.y);ctx.stroke();
  ctx.beginPath();ctx.arc(rc.x,rc.y,5/view.s,0,7);ctx.fill();
  ctx.restore();
}
function fixLayer(){const p=page();if(!p.layers.find(l=>l.id===curLayerId))curLayerId=p.layers[p.layers.length-1].id}
function updCornerPg(){$('#cornerPg').textContent=(cur+1)+'/'+doc.pages.length;
  const one=doc.pages.length<2;$('#pgPrev').style.display=$('#pgNext').style.display=$('#cornerPg').style.display=$('#pgSep').style.display=one?'none':''}

/* ============================================================
   GİRİŞ — işaretçi olayları (yerel sayfa koordinatı)
============================================================ */
let pointers=new Map(), pinch=null, panning=false, spaceHeld=false, hoverPt=null;
/* Son GERÇEK kullanıcı girdisinin zamanı — öz-onarım bekçisi askıda kalmış
   durumu ancak kullanıcı bir süredir hiçbir şey yapmıyorken sıfırlar, böylece
   uzun bir çizginin ortasına asla müdahale etmez. */
let lastInputT=performance.now();
{const mark=()=>{lastInputT=performance.now()};
 ['pointerdown','pointermove','pointerup','wheel','keydown','keyup'].forEach(t=>
   window.addEventListener(t,mark,{capture:true,passive:true}));}
let live=null, drag=null, lineDraft=null, compassDraft=null;
let laserTrail=[], stabPt=null;
/* Aktif çizgiyi BAŞLATAN işaretçinin kimliği — mürekkep hattına yalnız bu işaretçi
   girebilir. Yoksa ikinci bir işaretçi (ör. pen çizerken yerinde duran fare imlecinin
   mikro titremesi, avuç dokunuşu, hover) çizgiye yabancı noktalar enjekte eder ve
   çizgide hayalet düz çizgiler + kaymış seçim kutusu oluşurdu. */
let strokePid=null;

function localPt(e){const g=toDoc(e);const off=curOff();return{x:g.x-off.x,y:g.y-off.y}}
function switchPage(i){if(i===cur)return;
  /* Sayfa, kalem kâğıttayken değişirse çizgi başladığı sayfada kalır. */
  if(live)sealOrphanLive(true);if(yarimIs())jestGeriSar();
  commitText();cur=i;selection=[];fixLayer();markPages();renderLayers();updUndoBtns();updCornerPg()}

/* Kilitli ya da gizli katmana hiçbir araç yazmaz: yazılan nesne ya bir daha
   seçilemiyor ya da hiç görünmüyordu. Tek kapı burası. */
function yazilabilir(){const l=layer();if(!l)return false;
  if(l.locked){toast.uyar('Bu katman kilitli 🔒 — çizmek için katman panelinden kilidi aç.');return false}
  if(!l.visible){toast.uyar('Bu katman gizli — çizmek için katman panelinden göz simgesine bas.');return false}
  return true}
window.yazilabilir=yazilabilir;

/* Yetim canlı çizgi sigortası: bitirme olayı herhangi bir sebeple kaybolmuşsa
   (örn. işaretçi kaydı düşmüş, kalkış yutulmuş) canlı çizgiyi olduğu yerde mühürle.
   Yoksa 'live' sonsuza dek açık kalır ve imleci takip eden hayalet çizgiye dönüşür. */
function sealOrphanLive(force){
  if(!live)return;
  if(!force&&strokePid!=null&&pointers.has(strokePid))return;  // çizen işaretçi hâlâ aktif — dokunma
  pointers.delete(strokePid);
  if(live.erasing)commitErase();
  else if(live.type==='stroke'&&live.points)commitStroke();
  else{live=null;drawOverlay()}
  fwLeave();azOut();
}
/* ============================================================
   AVUÇ ENGELLEME
   Kalemle yazarken ekrana değen el "ikinci parmak" sayılıyor, çizgi siliniyor
   ve sayfa yakınlaşıyordu. Kalem ekrandayken, hemen üstündeyken ve kalktıktan
   sonraki yarım saniyede tuvale değen parmak yok sayılır. Avuç kalemden ÖNCE
   değdiyse yaptığı iş geri sarılır, söz kalemindir. Yok sayılan temasın hiçbir
   olayı uygulamaya ulaşmaz: kendi iptali de sürmekte olan çizgiyi bölemez.
============================================================ */
const AVUC={yok:new Set(),kalem:null,yakin:false,t:-1e9,tik:-1};
let _jest=null;
const tuvalMi=t=>t===cv||t===ovl||t===stage;
function jestBasla(e){const p=page();_jest={id:e.pointerId,t:performance.now(),p,ust:sonu(p._undo),redo:p._redo.slice()}}
/* Hiçbir şeyi değiştirmeden biten iş, geri alma adımı bırakmaz. */
function bosAdim(){const j=_jest,p=page();if(!j||j.p!==p||!p._undo.length||sonu(p._undo)===j.ust)return;
  p._undo.pop();if(sonu(p._undo)===j.ust){p._redo.length=0;p._redo.push(...j.redo)}updUndoBtns()}
/* Tek temasla başlamış işi hiç olmamış gibi geri sarar. */
function jestGeriSar(){
  const j=_jest;_jest=null;
  if(live&&live.marks)live.marks.forEach(o=>{delete o._mk});
  live=drag=lineDraft=compassDraft=solveDraft=null;laserOn=false;strokePid=null;
  if(window.OZEL)OZEL.iptal();
  if(j&&j.p===page()&&sonu(j.p._undo)!==j.ust){
    let ilk=null;while(j.p._undo.length&&sonu(j.p._undo)!==j.ust)ilk=j.p._undo.pop();
    if(ilk){restore(ilk);j.p._redo.length=0;j.p._redo.push(...j.redo);updUndoBtns()}
  }
  fwLeave();azCancel();redraw();drawOverlay();
}
/* Parmakla sürmekte olan gerçek bir iş var mı? Varsa ikinci temas onu silemez. */
function jestSuruyor(){
  if(!_jest||!(live||drag||lineDraft||compassDraft||solveDraft||laserOn||(window.OZEL&&OZEL.mesgul())))return false;
  const i=pointers.get(_jest.id);return !!i&&i.yol>24&&performance.now()-_jest.t>250;
}
window.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'){
    avucBitti(e.pointerId);
    if((AVUC.kalem!=null&&pointers.has(AVUC.kalem))||(tuvalMi(e.target)&&kalemVar())){
      avucYok(e.pointerId);AVUC.tik=e.pointerId;e.stopImmediatePropagation();e.preventDefault()}
    return}
  if(e.pointerType==='pen'){AVUC.kalem=e.pointerId;AVUC.t=performance.now()}
  if(!tuvalMi(e.target))return;
  let vardi=false;
  for(const[id,i]of[...pointers])if(i.tip==='touch'){vardi=true;avucYok(id);pointers.delete(id)}
  if(!vardi)return;
  if(pinch){if(performance.now()-pinch.t<700){view.s=pinch.s;view.x=pinch.vx;view.y=pinch.vy;$('#zoomLbl').textContent=Math.round(view.s*100)+'%'}pinch=null}
  if(panning){view.x=panning.vx;view.y=panning.vy;panning=false}
  jestGeriSar();
},true);
/* KALEM YOLUNA DOKUNULMAZ: burada kalemin hareketlerini dinleyen HİÇBİR şey
   yoktur. Ham hareket olayını (pointerrawupdate) dinlemek bile tarayıcının kalem
   akışını değiştirir. Kalemin yakında olduğu yalnız ekrana girişinden ve çıkışından
   anlaşılır; hareket, yalnız yok sayılan bir temas varken ve onun için dinlenir. */
const avucHareket=e=>{if(AVUC.yok.has(e.pointerId))e.stopImmediatePropagation()};
function avucYok(id){if(!AVUC.yok.size)window.addEventListener('pointermove',avucHareket,true);AVUC.yok.add(id)}
function avucBitti(id){if(AVUC.yok.delete(id)&&!AVUC.yok.size)window.removeEventListener('pointermove',avucHareket,true)}
function kalemVar(){const t=performance.now()-AVUC.t;return (AVUC.kalem!=null&&pointers.has(AVUC.kalem))||t<500||(AVUC.yakin&&t<60000)}
for(const t of ['pointerup','pointercancel'])window.addEventListener(t,e=>{
  if(e.pointerType==='pen'){AVUC.t=performance.now();if(e.pointerId===AVUC.kalem)AVUC.kalem=null;return}
  if(!AVUC.yok.has(e.pointerId))return;
  avucBitti(e.pointerId);e.stopImmediatePropagation();
},true);
window.addEventListener('pointerover',e=>{if(e.pointerType==='pen'){AVUC.yakin=true;AVUC.t=performance.now()}},true);
window.addEventListener('pointerout',e=>{if(e.pointerType==='pen'&&!e.relatedTarget){AVUC.yakin=false;AVUC.t=performance.now()}},true);
window.addEventListener('click',e=>{if(e.pointerType==='touch'&&e.pointerId===AVUC.tik){AVUC.tik=-1;e.stopImmediatePropagation();e.preventDefault()}},true);

stage.addEventListener('pointerdown',e=>{
  if(e.target!==cv&&e.target!==ovl&&e.target!==stage)return;
  /* İki parmak dışındaki fazladan temas ve süren işin üstüne gelen temas yok sayılır. */
  if(e.pointerType==='touch'&&pointers.size&&!pointers.has(e.pointerId)&&
     (pointers.size>1||[...pointers.values()][0].tip!=='touch'||jestSuruyor())){avucYok(e.pointerId);return}
  if(e.pointerType!=='touch'&&pointers.size&&!pointers.has(e.pointerId)){sealOrphanLive(true);pointers.clear()}   // fare ile kalem birlikte "iki parmak" değildir
  commitText(); // açık metin kutusu varsa ÖNCE kaydet — yoksa blur'dan önce içerik sıfırlanıp yazı kayboluyordu
  const yut=miniBar.classList.contains('on')||!!document.querySelector('.pop.on')||performance.now()-(window._menuKapandi||-1e9)<60||undefined;
  hideMiniBar();
  try{stage.setPointerCapture(e.pointerId)}catch(_){} // bazı sentetik/iptal edilmiş işaretçilerde fırlatır — akışı asla kilitleme
  if(e.button===2){sealOrphanLive(true);rightPress(e);return} // çizim ortasında sağ tık: çizgiyi mühürle, asla askıda bırakma
  sealOrphanLive();
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,tip:e.pointerType,yol:0});
  if(pointers.size===2){const[a,b]=[...pointers.values()];panning=false;jestGeriSar();
    pinch={t:performance.now(),d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),s:view.s,cx:(a.x+b.x)/2,cy:(a.y+b.y)/2,vx:view.x,vy:view.y};return}
  if(!boardMode()&&!presenting){const g=toDoc(e);switchPage(bandAt(g.y))}
  jestBasla(e);
  const pt=localPt(e);
  if(spaceHeld||tool==='pan'||e.button===1){panning={sx:e.clientX,sy:e.clientY,vx:view.x,vy:view.y};return}
  /* Kalemin arkasındaki silgi ucu, seçili araç ne olursa olsun siler. */
  if(e.pointerType==='pen'&&(e.button===5||e.buttons&32)){live={erasing:true,marks:new Set()};strokePid=e.pointerId;if(S.eraseSplit)snapshot();markEraseAt(pt);return}
  if(tool==='laser'){laserOn=true;pushLaser(e);return}
  if(window.OZEL&&OZEL.bas(e,pt))return;
  if(tool==='spot')return;
  if(tool==='select'){startSelect(e,pt);return}
  if(tool!=='eraser'&&tool!=='solve'&&tool!=='prot'&&!yazilabilir())return;
  if(tool==='text'){openTextEditor(pt);return}
  if(tool==='sticker'){stampSticker(pt);return}
  if(tool==='eraser'){live={erasing:true,marks:new Set()};strokePid=e.pointerId;if(S.eraseSplit)snapshot();markEraseAt(pt);return}
  if(tool==='solve'){solveDraft={a:pt,b:pt};return}
  if(tool==='line'){lineDraft={a:pt,b:pt};return}
  if(tool==='compass'){compassDraft={c:pt,r:0};return}
  if(tool==='prot'){
    if(!protractor){protractor={x:pt.x,y:pt.y};drawOverlay();return}
    /* KENARDAN TUTUNCA DÖNDÜRÜR: bir açıyı ölçmek için iletkiyi çizgiye
       hizalamak gerekir; döndürülemeyen açıölçerle bu yapılamıyordu.
       İçeriden tutmak eskisi gibi taşır. */
    if(protKenar(pt)){drag={type:'protRot',a0:Math.atan2(pt.y-protractor.y,pt.x-protractor.x),r0:+S.protRot||0};return}
    if(hitProt(pt)){drag={type:'prot',off:{x:pt.x-protractor.x,y:pt.y-protractor.y}};return}
    protractor={x:pt.x,y:pt.y};drawOverlay();return;
  }
  if(selection.length){selection=[];renderSelInfo();redraw()}   // yapıştırılan nesne seçili kalıp sonraki renk seçimiyle boyanmasın
  const p0=basincVar()?(e.pressure||0.5):0.5;
  /* RGB kalemle çizilen her çizgi KENDİ kipini taşır. Efekt böylece genel
     bir anahtar değil, nesnenin özelliğidir: normal kalemle yazılanlar RGB
     açıldı diye değişmez, RGB ile yazılanlar kip sonradan değiştirilse bile
     çizildikleri hâlde kalır ve dosyaya da öyle kaydedilir. */
  const rgbKip=(tool==='rgb'&&window.proNeon)?window.proNeon.mode():null;
  live={type:'stroke',tool,color:tool==='hl'?(S.hlColor||'#FFE066'):penColor,size:kalemBoy(),
    /* Fosforluda alttaki zemine göre karışım: karar BURADA, çizgi başına bir
       kez verilir ve nesnede taşınır. commitStroke aynı nesneyi kaydettiği
       için önizleme ile kayıt birebir aynı kalır. */
    hb:(tool==='hl'?hlAltKarisim(e,kalemBoy()):undefined),
    rgb:rgbKip||undefined,
    opacity:(tool==='hl'?Math.min(penOp,.6):penOp)*(typeof pkFlowK==='function'?pkFlowK():1)*(curCP&&curCP.flow!=null?curCP.flow:1),
    pk:(typeof pkPressK==='function'?pkPressK():.8),nib:(typeof pkNibK==='function'?pkNibK():1),
    tp:(typeof pkTaperK==='function'?pkTaperK():undefined),
    fx:(typeof pkFxOf==='function'?pkFxOf():undefined),
    cp:curCP?{...curCP}:undefined,yut,points:[{x:pt.x,y:pt.y,p:p0,t:e.timeStamp>0&&Math.abs(e.timeStamp-performance.now())<5000?e.timeStamp:performance.now()}]};
  /* Gerçek basınç kararı çizgi BAŞINDA verilir ve değişmez: ortasında dönmesi
     geride kalan kalınlığı oynatırdı. Fare hep 0.5 bildirir. */
  if(basincVar()&&e.pointerType!=='mouse'&&e.pressure>0&&Math.abs(e.pressure-.5)>.004&&e.pressure<1)live.gb=1;
  {const k=kalemKat();if(Math.abs(k-1)>.001)live.zk=Math.round(k*1e3)/1e3}   // sabit ölçüler (uç boyu, kesik arası, damla) de ekranda aynı kalsın
  cpFx(live);if(S.cizgiB&&tool!=='hl'&&!(live.fx&&live.fx.s))live.ds=S.cizgiB;
  if(window.OZEL)OZEL.basla(live,e);strokePid=e.pointerId;requestLiveDraw(e);
  fwEnter();azIn(e); // opsiyonlar: Odaklı Yazım Modu + Otomatik Odak Zoom
});
stage.addEventListener('pointermove',e=>{window.__sonHar=performance.now();
  if(rightState){if(ringOpen)ringMove(e);return}
  const info=pointers.get(e.pointerId);if(info){if(info.tip==='touch')info.yol+=Math.hypot(e.clientX-info.x,e.clientY-info.y);info.x=e.clientX;info.y=e.clientY}
  if(pinch&&pointers.size===2){const[a,b]=[...pointers.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);
    const ns=clamp(pinch.s*d/pinch.d,.1,8);const cx=(a.x+b.x)/2,cy=(a.y+b.y)/2;const k=ns/pinch.s;const r=stageRect||(stageRect=stage.getBoundingClientRect());
    zoomAnSakla();
    view.s=ns;
    view.x=(pinch.cx-r.left)-((pinch.cx-r.left)-pinch.vx)*k+(cx-pinch.cx);
    view.y=(pinch.cy-r.top)-((pinch.cy-r.top)-pinch.vy)*k+(cy-pinch.cy);
    $('#zoomLbl').textContent=Math.round(ns*100)+'%';requestBakis();return}
  if(panning){view.x=panning.vx+e.clientX-panning.sx;view.y=panning.vy+e.clientY-panning.sy;requestBakis();return}
  const pt=localPt(e);
  if(laserOn&&tool==='laser'){pushLaser(e);return}
  if(tool==='spot'&&spotOn)moveSpot(e);
  hoverPt=pt;
  if(window.OZEL&&OZEL.sur(e,pt))return;
  /* İletkinin açı okuması imleci izler: fare basılı olmasa da tazelenir. */
  if(tool==='prot'&&protractor&&S.protRead&&!drag){drawOverlay();return}
  if(drag){dragSoon(pt,e);return}
  if(solveDraft){solveDraft.b=pt;drawOverlay();return}
  if(lineDraft){lineDraft.b=applyAngleSnap(lineDraft.a,pt,e.shiftKey);drawOverlay();return}
  if(compassDraft){compassDraft.r=dist(compassDraft.c,pt);drawOverlay();return}
  if(live&&live.erasing){if(e.pointerId===strokePid){if(!e.buttons)sealOrphanLive(true);else markEraseAt(pt)}return}
  if(live&&live.type==='stroke'){
    if(e.pointerId!==strokePid)return; // yalnız çizgiyi başlatan işaretçi mürekkep besler
    if(!e.buttons){sealOrphanLive(true);return} // kalkış olayı kaybolmuşsa: mühürle — imleci takip eden hayalet çizgi OLMAZ
    /* Yüksek kalite mürekkep: birleştirilmiş (coalesced) olaylar + hıza duyarlı sabitleyici.
       Yavaş çizerken titremeyi yutar, hızlı çizerken gecikmesiz takip eder (One-Euro yaklaşımı). */
    if(S.edgeScroll){
      /* Kenar oto-kaydırma: rAF ile kare başına TEK tam-çizim — kenarda donma yok */
      const r2=stageRect||(stageRect=stage.getBoundingClientRect()),M=34,sp=9;let ddx=0,ddy=0;
      if(e.clientX<r2.left+M)ddx=sp;else if(e.clientX>r2.right-M)ddx=-sp;
      if(e.clientY<r2.top+M)ddy=sp;else if(e.clientY>r2.bottom-M)ddy=-sp;
      if(ddx||ddy){ES.dx+=ddx;ES.dy+=ddy;
        if(!ES.raf)ES.raf=requestAnimationFrame(()=>{ES.raf=0;
          if(!ES.dx&&!ES.dy)return;
          view.x+=ES.dx;view.y+=ES.dy;ES.dx=ES.dy=0;
          if(azBase)azCancel();redraw()})}
    }
    inkFeed((e.getCoalescedEvents&&e.getCoalescedEvents().length)?e.getCoalescedEvents():[e]);
    requestLiveDraw(e);
  }
});
/* Canlı çizgi örnekleyici — pointermove ve (144Hz modunda) pointerrawupdate
   aynı hattı besler; nokta-aralığı eşiği yinelenen olayları kendiliğinden eler. */
/* Kenar cetveline yaslanan çizgide uç, cetvelin kenarına izdüşürülür. */
function ucNokta(e){const p=localPt(e);return live&&live._kn&&window.OZEL?OZEL.kenarla(live,p):p}
function inkFeed(evs){
  /* Noktalar HAM girer: burada geciktiren hiçbir süzgeç yoktur. Titremeyi iz
     motoru, noktanın iki yanına birden bakarak ayıklar. */
  for(const ce of evs){
    const cp=ucNokta(ce),lp=live.points.at(-1);
    if(dist(lp,cp)<.12/view.s)continue;
    /* Her birleşik örnek kendi zaman damgasını taşır; saat geri gidemez. */
    let ts=ce.timeStamp;
    if(!(ts>0)||Math.abs(ts-performance.now())>5000)ts=performance.now();
    if(lp.t!=null&&ts<=lp.t)ts=lp.t+.25;
    live.points.push({x:cp.x,y:cp.y,p:basincVar()?(ce.pressure||0.5):0.5,t:ts});
  }
}
/* canlı çizimi kare hızına (rAF) kilitle — pointermove seli overlay'i boğmasın */
let liveRaf=false,liveEv=null,liveBekle=false;
function requestLiveDraw(e){liveEv=e;if(liveRaf)return;liveRaf=true;
  requestAnimationFrame(t=>{liveRaf=false;if(live&&live.type==='stroke'){drawLive(liveEv);if(liveBekle&&live)requestLiveDraw(liveEv)}})}
stage.addEventListener('pointerup',e=>{pointers.delete(e.pointerId);finishPointer(e)});
stage.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId);finishPointer(e)});
function finishPointer(e){
  if(rightState){rightRelease(e);return}
  if(pointers.size<2)pinch=null;
  if(panning){panning=false;return}
  if(laserOn){laserOn=false;return}
  if(window.OZEL&&OZEL.kalk(e))return;
  if(drag){endDrag();return}
  if(solveDraft){finishSolve();return}
  if(lineDraft){commitLine();return}
  if(compassDraft){commitCompass();return}
  if(live&&live.erasing){if(e.pointerId===strokePid)commitErase();else if(strokePid==null||!pointers.has(strokePid))sealOrphanLive(true);return}
  if(live&&live.type==='stroke'){
    if(e.pointerId!==strokePid){ // yabancı işaretçinin kalkışı çizgiyi bitiremez…
      if(strokePid==null||!pointers.has(strokePid))sealOrphanLive(true); // …ama çizen işaretçi kayıtlardan düşmüşse çizgiyi mühürler
      return}
    /* Kalkış olayı son hareketten bir pikselden az ayrıysa çizgi ekrandaki yerinde biter:
       o kırıntı çizgiyi uzatmaz, yalnız ucunu gözün önünde kımıldatırdı. */
    const pt=ucNokta(e),p=basincVar()?(e.pressure||0.5):0.5;
    const lp=live.points.at(-1);
    if(lp&&dist(lp,pt)>1/view.s)live.points.push({x:pt.x,y:pt.y,p:p>.01&&live.gb?Math.min(p,lp.p):lp.p,t:Math.max((lp.t||0)+.25,e.timeStamp||0)});
    commitStroke();fwLeave();azOut();return}
}
/* CANLI ÇİZGİ — önizleme ile kayıt aynı motordan, aynı diziden gelir
   (bkz. pro-silk.js · İZ MOTORU). Mürekkep kalemin ucuna kadar gösterilir;
   sistem imleci çizerken de görünür kalır: donanım imleci elin gecikmesiz
   tek karşılığıdır, gizlenince bütün çizim hattının payı göze görünür. */
function livePts(o){return window.proSilk.iz(o,false)}
/* Kısacık dokunuş nokta bırakır: i, j, ünlem ve cümle sonu için. */
function noktaMi(o){
  const P=o.points,a=P[0];if(P.length>40)return false;
  for(const q of P)if(dist(a,q)>Math.max(o.size*.45,1.2/view.s))return false;
  return true;
}
function izUcu(o,pts){                           // çark kalemi dinamiği, canlıda da aynı
  return o.cp?cpInk({...o,points:pts.map(q=>({x:q.x,y:q.y,p:q.p,t:q.t}))},o.cp).points:pts;
}
function canliOnizleme(o){
  if(o._tut)return{...o._tut};                          // basılı tutunca oluşan düzgün şekil
  if(noktaMi(o)){                                       // el durunca nokta belirir, çizgiye dönüşünce silinmez
    const r=window.proSilk.nokta(o,performance.now());liveBekle=r.bekle;
    return{...o,points:o.cp||!PEN_MODEL[o.tool]||o.tool==='pencil'?[]:r.pts,iz:2,__ready:1}}
  const r=window.proSilk.canli(o,performance.now());liveBekle=r.bekle;
  const q={...o,iz:3,__ready:1};if(r.pts.length<2){q.points=o.tool==='pencil'||o.cp?[]:r.pts;return q}
  q.points=izUcu(q,r.pts).slice();q.points.kes=r.kes;
  /* Düzleştir açıkken düz vurgu, kalem kalkmadan da düz görünür. */
  if(o.tool!=='hl'||!S.snapHl||o._egri)return q;
  const d=snapStraighten({...q});if(!d.straight){let L=0;for(let i=1;i<q.points.length;i++)L+=dist(q.points[i-1],q.points[i]);if(L>60/view.s)o._egri=1}   // bir kez kavislenen vurgu geri düzleşmez
  return d;
}
let _kapKip='';
function kaplamaKip(k){if(k!==_kapKip){_kapKip=k;ovl.style.mixBlendMode=k}}
/* Çark kaleminin dokusu ve karışımı çizgi BAŞINDA kurulur: önizleme de onu görür. */
function cpFx(o){
  const cp=o.cp;if(!cp)return;
    const fx={};
    if(cp.blend)fx.b=cp.blend;
    if(cp.tx)fx.t=cp.tx; if(cp.gr)fx.g=cp.gr; if(cp.ns)fx.n=cp.ns; if(cp.wet)fx.w=cp.wet;
    if(cp.spray)fx.s={r:(cp.sprayR||18)/(o.zk||1),d:clamp(cp.sprayD||.7,.05,1),sp:Math.max(.005,cp.sp||.01),e:1};
    if(Object.keys(fx).length){fx.cp=1;fx.sd=(Math.random()*0x7fffffff)|0;o.fx=fx}
}
function drawLive(e){
  /* Kaplamada kılavuz yoksa süren çizgi küçük karolara basılır (pro-karo.js):
     dev tuval her karede yeniden sunulmaz. Karoya sığmayan her durum eski yoldan gider. */
  let karo=!!window.proKaro&&kaplamaBos();if(karo){if(!_ovlBos)drawOverlay()}else drawOverlay();
  const off=curOff(),kx=Math.round(DPR*(view.x+off.x*view.s)),ky=Math.round(DPR*(view.y+off.y*view.s));
  octx.save();octx.setTransform(DPR*view.s,0,0,DPR*view.s,kx,ky);
  /* ÇİZERKEN GÖRÜNEN = BIRAKINCA KALAN — karışım (çarpma, aydınlatma) artık
     kaplama tuvalinin tamamına uygulanır; altındaki sayfayla kayıttaki gibi
     karışır. Eskiden kaplama düz boyaydı, kalem kalkınca renk değişiyordu. */
  liveBekle=false;const o=canliOnizleme(live),hl=o.tool==='hl';if(!o.points.length){if(karo)proKaro.kapat();octx.restore();return}
  let kip=o.fx&&o.fx.b||'';
  if(hl){
    if(window.proDark&&proDark.murekkep&&proDark.murekkep())o.fx={...(o.fx||{}),b:'screen'};
    const L0=layer(),A=altResimler(L0);for(const q of L0.objects)resimTopla(q,A);
    o._alt=A;const z=hlBolge(o);kip=z.r.length?'':z.t;
  }
  if(kip==='source-over')kip='';
  /* Kromatik kip sayfanın ışığıyla TOPLANIR: kaplama boşken toplanacak bir şey yoktu,
     kalem kalkınca renk değişiyordu. Yarı saydam katmanda da çizgi baştan saydamdır. */
  const TOPLA=o.rgb==='kromatik',LO=layer().opacity??1,bas=(c,q=o)=>{c.save();c.globalAlpha=LO;drawStroke(c,q);c.restore()};
  if(karo&&!live._ag&&!(hl&&(hlBolge(o).r.length||(o._alt.length||S.hlUnder)&&window.OZEL&&OZEL.eslesme().length))){
    o._canli=1;const T=window.OZEL?OZEL.eslesme():[],L=hl&&S.hlUnder&&!T.length?layer().objects:null;let ust=null;
    if(L){                                                // "yazının altında": aşağıdaki oymanın karoya düşen kısmı
      const b=objBB(o),g=live.size*1.2+4,Q=[];let i=L.length-1;while(i>=0&&!(L[i]&&resimliMi(L[i])))i--;
      for(i++;i<L.length;i++){const q=L[i];if(q.hu||q.tool==='hl'||q.rgb||(q.fx&&q.fx.b))continue;
        const k=objBB(q);if(!k||k.x1<b.x0-g||k.x0>b.x1+g||k.y1<b.y0-g||k.y0>b.y1+g)continue;Q.push(q,k)}
      if(Q.length)ust=(c,x,y,n)=>{const s=DPR*view.s;c.setTransform(s,0,0,s,kx-x,ky-y);c.globalCompositeOperation='destination-out';
        const X0=(x-kx)/s-g,X1=(x+n-kx)/s+g,Y0=(y-ky)/s-g,Y1=(y+n-ky)/s+g;
        for(let j=0;j<Q.length;j+=2){const k=Q[j+1];if(k.x1<X0||k.x0>X1||k.y1<Y0||k.y0>Y1)continue;drawObj(c,Q[j])}};
    }
    if(proKaro.cizdir({a:DPR*view.s,b:0,c:0,d:DPR*view.s,e:kx,f:ky},c=>bas(c),kip,ust,TOPLA,T)){if(proKaro.bekle)liveBekle=true;octx.restore();return}
    if(proKaro.agir)live._ag=1;
  }
  _ovlBos=false;if(window.proKaro)proKaro.kapat();
  let kopya=false;
  if(TOPLA||hl&&hlBolge(o).r.length){kopya=true;
    /* İki ayrı karışım tek kaplamaya sığmaz: sayfanın o parçası kaplamaya
       kopyalanır, vurgu onun üstünde kayıttaki kipleriyle karıştırılır. */
    kaplamaKip('');const b=TOPLA&&window.OZEL&&OZEL.eslesme().length?{x0:-1e6,y0:-1e6,x1:1e6,y1:1e6}:objBB(o),g=o.size*(TOPLA?4:2)+4,m=octx.getTransform();
    const x0=Math.max(0,Math.floor((b.x0-g)*m.a+m.e)),y0=Math.max(0,Math.floor((b.y0-g)*m.d+m.f)),x1=Math.min(cv.width,Math.ceil((b.x1+g)*m.a+m.e)),y1=Math.min(cv.height,Math.ceil((b.y1+g)*m.d+m.f));
    if(x1>x0&&y1>y0){octx.save();octx.setTransform(1,0,0,1,0,0);octx.globalCompositeOperation='destination-over';octx.drawImage(cv,x0,y0,x1-x0,y1-y0,x0,y0,x1-x0,y1-y0);octx.restore()}
    bas(octx);
  }else{o._canli=1;kaplamaKip(kip);bas(octx)}
  /* "Yazının altında": kâğıttaki yazı vurgunun üstünde kalacak → önizlemede
     yazının olduğu yer vurgudan OYULUR, alttaki yazı olduğu gibi görünür.
     Yalnız gerçekten örtüşen nesnelere bakılır; maliyet sayfayla büyümez. */
  if(hl&&S.hlUnder){
    const L=layer().objects,b=objBB(o),g=live.size*1.2+4;let i=L.length-1;while(i>=0&&!(L[i]&&resimliMi(L[i])))i--;
    octx.save();octx.beginPath();octx.rect(b.x0-g,b.y0-g,b.x1-b.x0+2*g,b.y1-b.y0+2*g);octx.clip();if(!kopya)octx.globalCompositeOperation='destination-out';   // kopyada yazı da var: üstüne yeniden basılır
    for(i++;i<L.length;i++){const q=L[i];if(q.hu||q.tool==='hl'||q.rgb||(q.fx&&q.fx.b))continue;
      const k=objBB(q);if(!k||k.x1<b.x0-g||k.x0>b.x1+g||k.y1<b.y0-g||k.y0>b.y1+g)continue;drawObj(octx,q)}
    octx.restore();
  }
  /* kromatik kaymanın yönü sayfaya göredir: ayna, renkleri değil yalnız çizgiyi çevirir */
  if(TOPLA&&window.OZEL)for(const q of OZEL.kopyala(o)){q.points.kes=o.points.kes;bas(octx,q)}
  else if(window.OZEL&&hl)for(const q of OZEL.kopyala(o)){q._alt=o._alt;q.points.kes=o.points.kes;if(!kopya)q._kip='source-over';bas(octx,q)}
  else if(window.OZEL)for(const T of OZEL.eslesme()){octx.save();octx.transform(...T);bas(octx);octx.restore()}
  octx.restore();
}
function commitStroke(){
  let o=live;live=null;kaplamaKip('');
  if(o.points.length<2&&o.yut){drawOverlay();return}   // açık bir kutuyu kapatan tıklama iz bırakmaz
  const cp=o.cp;delete o.cp; // çark kalemi parametreleri — stroke'a serileştirilmez
  const y3=v=>Math.round(v*1e3)/1e3,tut=o._tut,egri=o._egri;delete o._tut;delete o._kn;delete o._egri;delete o._ag;
  if(tut){o=tut}
  else if(noktaMi(o)){o.points=o.points.slice(0,1);o.nk=1}
  else{o.points=(window.proSilk?window.proSilk.bitir(o):o.points).map(q=>({x:y3(q.x),y:y3(q.y),p:y3(q.p??.6),t:q.t==null?undefined:Math.round(q.t*10)/10}));o.iz=3}
  delete o.__iz;
  if(o.nk||tut);
  else if(o.tool==='hl'&&S.snapHl&&!egri)o=snapStraighten(o);
  else if(cp)o=cpInk(o,cp);                 // Çark kalemi: basınç+hız karışımı, uç inceltme
  /* ŞEKİL DÜZELTME AYRI BİR AŞAMADIR — kalem modelinin alternatifi değil.
     Eskiden bu satır yukarıdaki zincirin son "else if"iydi. Anahtarın
     gösterildiği üç kalem (tükenmez · dolma · kurşun) PEN_MODEL içinde
     olduğu için zincir her zaman penInk dalında bitiyor ve buraya HİÇ
     gelinmiyordu: opsiyon açılsa bile hiçbir şey olmuyordu. Artık kalem
     modeli uygulandıktan SONRA, bağımsız olarak çalışır.
     Çıktı straight:true taşır; pro-silk bu bayrağı gören çizgiye
     dokunmaz, yani düzeltilen şekil sonradan yeniden yumuşatılmaz. */
  if(S.shapeFix&&o.tool!=='hl'&&!o.straight&&!o.nk){const f=recognizeShape(o);if(f)o=f}
  snapshot();
  /* "Yazının altında" bir ÇİZİM SIRASI tercihidir, dizi sırası değil.
     Bir süre vurguyu diziye öne sokarak denedim; çalışıyordu ama uygulamanın
     her yerinde geçerli olan bir değişmezi bozuyordu: "az önce biten çizgi
     dizinin SONUNCUSUDUR". pro-silk.js tam olarak buna dayanıyor
     (objects[length-1] alıp noktalarını SILK çıktısıyla değiştiriyor), yani
     vurgu öne sokulunca SILK kurşun kalem çizgisini eziyor ve kalemin izi
     vurgunun yolunu takip eder hâle geliyordu — kullanıcının bildirdiği
     "fosforluyla çizerken altta kurşun kalem de çiziyor" kusuru buydu.
     Artık nesne her zaman sona eklenir, bayrak çizginin ÜZERİNDE taşınır
     (o.hu) ve sıra yalnız çizim anında kurulur (bkz. cizimSirasi). Bayrak
     çizgide durduğu için ayar sonradan değişse de eski vurgular çizildikleri
     gibi kalır ve dışa aktarıma aynen gider. */
  if(o.tool==='hl'&&S.hlUnder)o.hu=1;
  const es=window.OZEL?OZEL.kopyala(o):[];
  layer().objects.push(o,...es);if(window.GIZLI)GIZLI.yaz(o,es);
  dnaRecord(o);if(!tekCiz(o,es))redraw();drawOverlay();
}
function kopyaBas(o){
  if(!window.proKaro||!proKaro.acik()||proKaro.agir||o.tool==='hl'&&(o._alt||[]).length)return false;
  const off=curOff(),kx=Math.round(DPR*(view.x+off.x*view.s)),ky=Math.round(DPR*(view.y+off.y*view.s)),q={...o,_canli:1};
  let kip=o.tool==='hl'?hlBolge(o).t:o.fx&&o.fx.b||'';if(kip==='source-over')kip='';
  if(window.proDark&&proDark.murekkep&&proDark.murekkep()){q.color=proDark.murekkepRengi(o.color);if(o.tool==='hl')kip='screen'}
  return proKaro.cizdir({a:DPR*view.s,b:0,c:0,d:DPR*view.s,e:kx,f:ky},c=>{c.save();drawStroke(c,q);c.restore()},kip,null,o.rgb==='kromatik',OZEL.eslesme(),true)&&proKaro.bas(ctx,kip);
}
/* YENİ ÇİZGİYİ TEK BAŞINA BAS — dolu bir sayfada her kalem kalkışında bütün
   sayfayı yeniden çizmek (900 çizgide ~45 ms, üstelik iki kez) sonraki harfin
   başını geciktiriyordu. Çizgi zaten en üste geldiği için tek başına basılır;
   sıranın ya da zeminin değiştiği her durumda tam çizime dönülür. */
function tekCiz(o,es){
  const p=page(),l=layer();
  if(rafPending||selection.length||!l.visible||o.hu)return false;
  for(let i=p.layers.indexOf(l)+1;i<p.layers.length;i++)if(p.layers[i].visible&&p.layers[i].objects.length)return false;
  if(l.opacity<1)return false;
  const off=curOff();
  ctx.save();ctx.setTransform(DPR*view.s,0,0,DPR*view.s,Math.round(DPR*view.x),Math.round(DPR*view.y));ctx.translate(off.x,off.y);
  INK.z=S.livingInk?view.s:1;INK.q=DPR*view.s;
  if(o.tool==='hl')cizimSirasi(l);                       // altındaki fotoğrafları bağla
  /* Simetride ekrandaki kopyalar olduğu gibi sayfaya basılır: 24 çizgi baştan çizilmez, tek piksel oynamaz. */
  const f=()=>{if(!(es.length&&kopyaBas(o)))for(const q of[o,...es])drawObj(ctx,q)};
  if(window.proDark&&proDark.kare)proDark.kare(f);else f();
  ctx.restore();
  if(window.cizimSonu)for(const g of cizimSonu)g();
  return true;
}
/* Çark kalemleri mürekkep motoru: her kalemin kendi Pressure/Velocity karışımı.
   Yavaş çizim → kalın (velocity), sert bastırma → kalın (pressure);
   EMA yumuşatması kalemin smoothing'ine bağlı, uçlar taperS/taperE piksel boyunca incelir. */
function cpInk(o,cp){
  const EG=ENGINE_DEFAULTS,pts=o.points,n=pts.length;
  if(n<3){pts.forEach(p=>p.p=.62);return o}
  const v=new Array(n).fill(0);
  for(let i=1;i<n;i++){const dt=Math.max(1,(pts[i].t??i)-(pts[i-1].t??(i-1)));v[i]=dist(pts[i-1],pts[i])/dt}
  v[0]=v[1];
  for(let k=0;k<2;k++)for(let i=1;i<n;i++)v[i]=v[i-1]*.4+v[i]*.6; // oneEuro tarzı hız süzgeci
  const vRef=1.15/view.s;                                     // mutlak hız: çizgi uzadıkça geride kalan kalınlık oynamaz
  const flat=!o.gb;                                           // fare/parmak: gerçek basınç yok
  const amp=cp.thin!=null?(.25+1.15*cp.thin):1;               // thinning: kalınlık oynama genliği
  const crv=(x,g)=>{const d=x-.5;return .5+Math.sign(d)*Math.pow(Math.abs(d)*2,g)/2}; // simetrik gamma
  const inertia=clamp(.35+cp.smoothing*.4,.35,.8);
  let ema=.62;
  for(let i=0;i<n;i++){
    const vf=Math.pow(clamp(1-v[i]/vRef,0,1),EG.velocityCurve);// velocityCurve: yavaş=1 kalın, hızlı=0 ince
    let pf=clamp(pts[i].p??.5,0,1);
    if(flat&&cp.simP)pf=vf;                                   // simulatePressure: hızdan basınç sentezi
    pf=crv(pf,EG.pressureCurve);                              // pressureCurve tepki eğrisi
    let w=.62 + amp*(cp.velocity*(vf-.5)*.9 + cp.pressure*(pf-.5)*1.1);
    if(cp.wet)w+=cp.wet*.22*vf;                               // wetness: yavaşta mürekkep birikir
    if(cp.rot==='angle'&&i>0){const a=Math.atan2(pts[i].y-pts[i-1].y,pts[i].x-pts[i-1].x);
      w*=.42+.58*Math.abs(Math.sin(a-Math.PI/4))}             // kaligrafi: 45° keski ucu
    w=clamp(w,.24,1.45);
    ema=ema*inertia+w*(1-inertia);
    pts[i].p=ema;
  }
  const zk=o.zk||1,tS=cp.taperS/zk;if(tS>0){let acc=0;for(let i=0;i<n-1;i++){pts[i].p*=clamp(acc/tS,.12,1);acc+=dist(pts[i],pts[i+1]);if(acc>=tS)break}}
  const tE=o.iz===2?Math.min(cp.taperE||0,(o.te||0)*o.size):cp.taperE/zk;   // çizerken uç incelmez, yalnız kalkışta eklenen parça incelir
  if(tE>0){let acc=0;for(let i=n-1;i>0;i--){pts[i].p*=clamp(acc/tE,.12,1);acc+=dist(pts[i],pts[i-1]);if(acc>=tE)break}}
  return o;
}
/* Matis Akilli Kalem: yavas cizgide murekkep dolgun, hizlanınca incelir.
   Taban 0.35 (Matis varsayilani). Hizlar 90. yuzdelige gore olceklenir,
   EMA ile yumusatilir, cizgi uclari dogal kalem kalkisi gibi inceltilir. */
/* HER KALEM KENDİ AMACINA GÖRE — hız → basınç modelleri
   ----------------------------------------------------------------------------
   Ölçüm şunu gösterdi: basınç vermeyen bir aygıtla (fare, dokunmatik yüzey,
   çoğu dokunmatik ekran) tükenmez, dolma ve kurşun kalemin ÜÇÜ de sabit
   0.60 basınçla çiziyordu — yani üçü birbirinin aynısıydı. "Basınca duyarlı
   mürekkep" diye tanıtılan dolma kalem, kalemsiz bir makinede tükenmezden
   ayırt edilemiyordu.

   Artık gerçek basınç YOKSA her kalem kendi karakterine göre hızdan basınç
   türetir; gerçek basınç VARSA kaleme dokunulmaz, kalemin verdiği değer
   aynen kullanılır (uç inceltme yine uygulanır). Model alanları:
     base     en ince hâl · mid sakin elin ağırlığı · exp hıza duyarlılık
     taper    uç inceltmenin yay uzunluğuna oranı · taperMin uçtaki en ince kat
     cap      inceltmenin en çok kaç doküman birimi süreceği
   Değerler kalemlerin ilan edilen amacına göre seçildi: tükenmez neredeyse
   sabit, dolma kaligrafik geniş aralıklı, kurşun hafif (dokusu baskındır),
   akıllı kalem dengeli. Fosforlu kalem modele hiç girmez — vurgu kaleminin
   amacı eşit kalınlıktır. */
const PEN_MODEL={
  smart:   {base:.42, mid:.70, exp:1.6, taper:.09, taperMin:.46, cap:7},
  fountain:{base:.30, mid:.72, exp:2.0, taper:.16, taperMin:.22, cap:12},
  pencil:  {base:.58, mid:.78, exp:1.1, taper:.05, taperMin:.70, cap:4},
  ball:    {base:.80, mid:.92, exp:.8,  taper:.03, taperMin:.82, cap:3},
  /* RGB kalem mürekkep DAVRANIŞI bakımından akıllı kalemdir; farkı rengidir. */
  rgb:     {base:.42, mid:.70, exp:1.6, taper:.09, taperMin:.46, cap:7},
};
/* Aygıt gerçekten basınç veriyor mu? Kalemsiz girdide bütün örnekler aynı
   sabit değeri taşır; o zaman modele geçilir. */
function hasRealPressure(pts){
  let mn=2,mx=-1;
  for(const q of pts){const p=(q.p==null?.5:q.p); if(p<mn)mn=p; if(p>mx)mx=p}
  return pts.length>4&&(mx-mn)>.06;
}
/* Yay uzunluğuna göre uç inceltme — nokta sayısından bağımsız */
function inkTaper(pts,M,boy,zk){
  const n=pts.length,kum=new Array(n).fill(0);
  for(let i=1;i<n;i++)kum[i]=kum[i-1]+dist(pts[i-1],pts[i]);
  const L=kum[n-1]; if(!(L>1e-6))return;
  const uc=Math.min(L*M.taper,M.cap/(zk||1)); if(!(uc>1e-6))return;
  const tm=ucKat(M,uc,boy);
  for(let i=0;i<n;i++){const d=Math.min(kum[i],L-kum[i]);
    if(d<uc)pts[i].p*=tm+(1-tm)*(d/uc)}
}
/* Kalın kalemde uç, kendi kalınlığından kısa mesafede sivrilirse yuvarlak
   yerine kesik görünür: sivrilme miktarı mesafe/kalınlık oranıyla sınırlı. */
function ucKat(M,uc,boy){return 1-(1-M.taperMin)*Math.min(1,uc/Math.max(.1,(boy||2)*1.2))}
function penInk(o){
  const M=PEN_MODEL[o.tool]; if(!M)return o;
  const pts=o.points,n=pts.length;
  if(n<3){pts.forEach(p=>p.p=M.mid);return o}
  if(hasRealPressure(pts)){inkTaper(pts,M,o.size,o.zk);return o}   // kalem varsa kaleme karışılmaz
  const zam=pts.every(q=>typeof q.t==='number'&&isFinite(q.t));
  const v=new Array(n).fill(0);
  for(let i=1;i<n;i++){const dt=zam?Math.max(1,pts[i].t-pts[i-1].t):1;
    v[i]=dist(pts[i-1],pts[i])/dt}
  v[0]=v[1];
  for(let k=0;k<2;k++){                                 // faz kaymasız süzgeç
    for(let i=1;i<n;i++)v[i]=v[i-1]*.42+v[i]*.58;
    for(let i=n-2;i>=0;i--)v[i]=v[i+1]*.42+v[i]*.58;
  }
  const sorted=[...v].sort((a,b)=>a-b);
  const vMed=Math.max(sorted[Math.floor(n*.5)],.02);
  const g1=(M.mid-M.base)/(1-M.base);                   // sakin el → mid
  const R0=Math.pow(g1/Math.max(1e-6,1-g1),1/M.exp);
  for(let i=0;i<n;i++){
    const g=1/(1+Math.pow(Math.max(v[i]/vMed,0)/R0,M.exp));
    pts[i].p=clamp(M.base+(1-M.base)*g,M.base,1);
  }
  inkTaper(pts,M,o.size,o.zk);
  return o;
}

/* matisInk — ESKİ AD, GERİYE DÖNÜK UYUMLULUK
   Akıllı kalemin mürekkep dinamiği artık penInk içindeki PEN_MODEL.smart
   girdisiyle tanımlı. Bu ad, kalem önizleme şeritlerini çizen eski
   çağrı yerleri için duruyor ve aynı modele yönlendiriyor. */
function matisInk(o){
  const t=o.tool; o.tool='smart';
  const r=penInk(o); r.tool=t; return r;
}
function snapStraighten(o){
  const a=o.points[0],b=o.points.at(-1);let len=0;for(let i=1;i<o.points.length;i++)len+=dist(o.points[i-1],o.points[i]);
  if(dist(a,b)/Math.max(len,1)>.90){let ang=Math.atan2(b.y-a.y,b.x-a.x);const deg=ang*180/Math.PI;
    for(const t of[0,45,90,135,180,-45,-90,-135,-180])if(Math.abs(deg-t)<6){ang=t*Math.PI/180;break}
    const L=dist(a,b);o.points=[a,{x:a.x+Math.cos(ang)*L,y:a.y+Math.sin(ang)*L,p:.5}];o.straight=true}
  return o;
}
function rdp(pts,eps){if(pts.length<3)return pts;let dm=0,idx=0;const a=pts[0],b=pts.at(-1);
  for(let i=1;i<pts.length-1;i++){const p=pts[i];const t=Math.abs((b.y-a.y)*p.x-(b.x-a.x)*p.y+b.x*a.y-b.y*a.x)/Math.max(dist(a,b),.001);if(t>dm){dm=t;idx=i}}
  if(dm>eps){const l=rdp(pts.slice(0,idx+1),eps),r=rdp(pts.slice(idx),eps);return l.slice(0,-1).concat(r)}return[a,b]}
/* ============================================================================
   ŞEKİL DÜZELTME — ölçülerek karar veren tanıyıcı  (opsiyon · varsayılan KAPALI)
   ----------------------------------------------------------------------------
   Eskisi kutu sınırına (bbox) dayanıyordu: eğik çizilmiş bir kare eksenlere
   oturmuş dikdörtgene, eğik elips eksenlere oturmuş elipse dönüyordu; üçgen
   yalnız RDP köşe sayısına bakıyor, beşgen-altıgen hiç tanınmıyordu. Üstelik
   hiç çalışmıyordu: commitStroke'ta kalem modeliyle AYNI else-if zincirinde
   olduğu için PEN_MODEL dalı her zaman kazanıyor ve buraya hiç gelinmiyordu.

   Yeni tanıyıcı aday şekilleri TEK TEK uydurur ve her biri için ortalama
   sapmayı köşegene bölerek normalize bir hata üretir; en küçük hatalı aday,
   yalnız eşiğin altındaysa kabul edilir. Böylece "şekle benzemeyen" bir
   karalama olduğu gibi kalır — düzeltme ancak emin olunduğunda yapılır.

   Adaylar: çizgi · ok · daire · elips (eğik) · dikdörtgen (eğik) · üçgen ·
   beşgen…sekizgen. Dikdörtgen EN KÜÇÜK ALANLI dönen dikdörtgenle bulunur,
   elips ana bileşenlerle; ikisi de çizimin kendi açısını korur.
   ========================================================================= */
const SD_ESIK=0.055;            // kabul eşiği: ortalama sapma / köşegen
const SD_N=120;                 // uydurma için eşit aralıklı örnek sayısı

/* Yay uzunluğuna göre eşit aralıklı örnekleme — uydurmaların hepsi bunu
   kullanır, böylece yavaş çizilen bölgeler fazla ağırlık kazanmaz. */
function sdOrnek(pts,n){
  const L=[0];for(let i=1;i<pts.length;i++)L.push(L[i-1]+dist(pts[i-1],pts[i]));
  const T=L[L.length-1];if(!(T>0))return pts.slice();
  const out=[];let j=0;
  for(let i=0;i<n;i++){const s=T*i/(n-1);
    while(j<L.length-2&&L[j+1]<s)j++;
    const t=(s-L[j])/Math.max(1e-9,L[j+1]-L[j]);
    out.push({x:pts[j].x+(pts[j+1].x-pts[j].x)*t,y:pts[j].y+(pts[j+1].y-pts[j].y)*t})}
  return out;
}
const sdNokDogru=(p,a,b)=>{            // noktadan DOĞRU PARÇASINA uzaklık
  const vx=b.x-a.x,vy=b.y-a.y,L2=vx*vx+vy*vy;
  if(L2<1e-12)return Math.hypot(p.x-a.x,p.y-a.y);
  let t=((p.x-a.x)*vx+(p.y-a.y)*vy)/L2;t=t<0?0:t>1?1:t;
  return Math.hypot(p.x-(a.x+vx*t),p.y-(a.y+vy*t));
};
const sdNokCokgen=(p,V)=>{let m=Infinity;
  for(let i=0;i<V.length-1;i++){const d=sdNokDogru(p,V[i],V[i+1]);if(d<m)m=d}return m};
const sdOrt=(P,f)=>{let s=0;for(const p of P)s+=f(p);return s/P.length};

/* Dışbükey kabuk (Andrew monotone chain) — en küçük alanlı dikdörtgen için */
function sdKabuk(P){
  const p=P.slice().sort((a,b)=>a.x-b.x||a.y-b.y);
  const cr=(o,a,b)=>(a.x-o.x)*(b.y-o.y)-(a.y-o.y)*(b.x-o.x);
  const alt=[],ust=[];
  for(const q of p){while(alt.length>1&&cr(alt[alt.length-2],alt[alt.length-1],q)<=0)alt.pop();alt.push(q)}
  for(let i=p.length-1;i>=0;i--){const q=p[i];
    while(ust.length>1&&cr(ust[ust.length-2],ust[ust.length-1],q)<=0)ust.pop();ust.push(q)}
  alt.pop();ust.pop();return alt.concat(ust);
}
/* Dönen kaliperlerle EN KÜÇÜK ALANLI dikdörtgen: çizimin kendi açısını verir */
function sdMinDikdortgen(P){
  const H=sdKabuk(P);if(H.length<3)return null;
  let iyi=null;
  for(let i=0;i<H.length;i++){
    const a=H[i],b=H[(i+1)%H.length];
    const ang=Math.atan2(b.y-a.y,b.x-a.x),c=Math.cos(-ang),s=Math.sin(-ang);
    let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
    for(const q of H){const x=q.x*c-q.y*s,y=q.x*s+q.y*c;
      if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
    const alan=(x1-x0)*(y1-y0);
    if(!iyi||alan<iyi.alan)iyi={alan,ang,x0,x1,y0,y1};
  }
  const {ang,x0,x1,y0,y1}=iyi,c=Math.cos(ang),s=Math.sin(ang);
  const koy=(x,y)=>({x:x*c-y*s,y:x*s+y*c});
  return {ang,w:x1-x0,h:y1-y0,
    V:[koy(x0,y0),koy(x1,y0),koy(x1,y1),koy(x0,y1),koy(x0,y0)],
    cx:((x0+x1)/2)*c-((y0+y1)/2)*s, cy:((x0+x1)/2)*s+((y0+y1)/2)*c};
}
/* Çember uydurma (Kåsa, doğrusal en küçük kareler) */
function sdCember(P){
  let sx=0,sy=0,sxx=0,syy=0,sxy=0,sxz=0,syz=0,sz=0;const n=P.length;
  for(const p of P){const z=p.x*p.x+p.y*p.y;
    sx+=p.x;sy+=p.y;sxx+=p.x*p.x;syy+=p.y*p.y;sxy+=p.x*p.y;sxz+=p.x*z;syz+=p.y*z;sz+=z}
  const A=[[2*(sxx-sx*sx/n),2*(sxy-sx*sy/n)],[2*(sxy-sx*sy/n),2*(syy-sy*sy/n)]];
  const B=[sxz-sx*sz/n,syz-sy*sz/n];
  const det=A[0][0]*A[1][1]-A[0][1]*A[1][0];
  if(Math.abs(det)<1e-9)return null;
  const cx=(B[0]*A[1][1]-B[1]*A[0][1])/det, cy=(A[0][0]*B[1]-A[1][0]*B[0])/det;
  let r=0;for(const p of P)r+=Math.hypot(p.x-cx,p.y-cy);r/=n;
  return {cx,cy,r};
}
/* Elips: ana bileşenlerle eksen yönü, sonra 1/a² ve 1/b² için 2x2 en küçük kareler */
function sdElips(P){
  let cx=0,cy=0;for(const p of P){cx+=p.x;cy+=p.y}cx/=P.length;cy/=P.length;
  let mxx=0,myy=0,mxy=0;
  for(const p of P){const dx=p.x-cx,dy=p.y-cy;mxx+=dx*dx;myy+=dy*dy;mxy+=dx*dy}
  const ang=.5*Math.atan2(2*mxy,mxx-myy),c=Math.cos(ang),s=Math.sin(ang);
  let a11=0,a12=0,a22=0,b1=0,b2=0;
  for(const p of P){const dx=p.x-cx,dy=p.y-cy;
    const u=dx*c+dy*s, v=-dx*s+dy*c, U=u*u, V=v*v;
    a11+=U*U;a12+=U*V;a22+=V*V;b1+=U;b2+=V}
  const det=a11*a22-a12*a12;if(Math.abs(det)<1e-12)return null;
  const A=(b1*a22-b2*a12)/det, B=(a11*b2-a12*b1)/det;
  if(!(A>1e-12)||!(B>1e-12))return null;
  return {cx,cy,a:1/Math.sqrt(A),b:1/Math.sqrt(B),ang};
}
const sdElipsHata=(P,E)=>{const c=Math.cos(E.ang),s=Math.sin(E.ang),k=Math.min(E.a,E.b);
  return sdOrt(P,p=>{const dx=p.x-E.cx,dy=p.y-E.cy;
    const u=(dx*c+dy*s)/E.a, v=(-dx*s+dy*c)/E.b;
    return Math.abs(Math.hypot(u,v)-1)*k})};

/* KÖŞE TESPİTİ — RDP yerine dönüş açısının yerel tepeleri
   RDP tek bir eşikle çalışır ve elle çizilmiş bir beşgende gürültü yüzünden
   7 köşe buluyordu; yanlış köşe sayısıyla kurulan çokgen kötü oturduğu için
   beşgen de altıgen de DAİREYE dönüşüyordu. Burada eşit aralıklı eğri
   üzerinde, sabit yay mesafesindeki komşularla dönüş açısı hesaplanır;
   gerçek köşeler belirgin yerel tepeler olarak çıkar, gürültü çıkmaz. */
function sdKoseler(Q,diag){
  const n=Q.length;if(n<12)return null;
  const k=Math.max(4,Math.round(n/12)),ac=new Array(n);
  for(let i=0;i<n;i++){
    const a=Q[(i-k+n)%n],c=Q[i],b=Q[(i+k)%n];
    const a1=Math.atan2(c.y-a.y,c.x-a.x),a2=Math.atan2(b.y-c.y,b.x-c.x);
    let d=a2-a1;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;
    ac[i]=Math.abs(d);
  }
  const win=Math.max(3,Math.round(n/10)),esik=28*Math.PI/180,idx=[];
  for(let i=0;i<n;i++){
    if(ac[i]<esik)continue;
    let tepe=true;
    for(let j=-win;j<=win&&tepe;j++){if(!j)continue;const m=(i+j+n)%n;
      if(ac[m]>ac[i]||(ac[m]===ac[i]&&m<i))tepe=false}
    if(tepe)idx.push(i);
  }
  if(idx.length<3||idx.length>8)return null;
  /* Birbirine çok yakın düşenleri tek köşe say */
  const out=[];
  for(const i of idx){
    const p=Q[i];
    if(out.length&&Math.hypot(p.x-out[out.length-1].x,p.y-out[out.length-1].y)<diag*.07)continue;
    out.push(p);
  }
  if(out.length>=3&&Math.hypot(out[0].x-out[out.length-1].x,out[0].y-out[out.length-1].y)<diag*.07)out.pop();
  return out.length>=3&&out.length<=8?out:null;
}
const sdCokgenNok=(c,r,n,ang)=>{const V=[];
  for(let i=0;i<=n;i++){const t=ang+i/n*Math.PI*2;V.push({x:c.x+Math.cos(t)*r,y:c.y+Math.sin(t)*r})}return V};
const sdEgriNok=(cx,cy,a,b,ang,n)=>{const c=Math.cos(ang),s=Math.sin(ang),V=[];
  for(let i=0;i<=n;i++){const t=i/n*Math.PI*2,u=Math.cos(t)*a,v=Math.sin(t)*b;
    V.push({x:cx+u*c-v*s,y:cy+u*s+v*c,p:.5})}return V};
/* Açıyı 0/45/90… kılavuzuna oturt — yalnız eşik kadar yakınsa */
const sdAciKilit=(ang,adim,tol)=>{const k=Math.PI/adim;
  const n=Math.round(ang/k)*k;return Math.abs(ang-n)<tol?n:ang};

function recognizeShape(o){
  const pts=o.points;if(!pts||pts.length<6)return null;
  const b=bboxOf(o),W=b.x1-b.x0,H=b.y1-b.y0,diag=Math.hypot(W,H);
  if(diag<24)return null;
  const P=sdOrnek(pts,SD_N);
  let yol=0;for(let i=1;i<pts.length;i++)yol+=dist(pts[i-1],pts[i]);
  const ucMesafe=dist(pts[0],pts.at(-1));
  const kapali=ucMesafe<diag*.25&&yol>diag*1.4;
  const mk=p=>({x:p.x,y:p.y,p:.5});
  const adaylar=[];let koseGuvenli=false;

  /* ---------------- AÇIK ÇİZİMLER: çizgi ve ok ---------------- */
  if(!kapali){
    const A=pts[0],B=pts.at(-1);
    if(yol/Math.max(ucMesafe,1)<1.15){
      const h=sdOrt(P,p=>sdNokDogru(p,A,B));
      adaylar.push({ad:'cizgi',grup:'acik',hata:h/diag,ceza:0,yap:()=>{
        let ang=Math.atan2(B.y-A.y,B.x-A.x);
        ang=sdAciKilit(ang,4,6*Math.PI/180);     // 0/45/90… 6° içindeyse kilitle
        const L=dist(A,B);
        return{...o,straight:true,points:[mk(A),{x:A.x+Math.cos(ang)*L,y:A.y+Math.sin(ang)*L,p:.5}]}}});
    }
    /* OK: gövde + sonda geri dönen kısa iki çentik. Koşullar dar tutuldu,
       sıradan bir çizgi yanlışlıkla oka dönmesin. */
    const kose=rdp(pts,diag*.05);
    if(kose.length>=4&&kose.length<=5){
      const uc=kose[kose.length-3];                     // okun ucu
      const kuyruk=kose[0];
      const govde=dist(kuyruk,uc);
      const k1=kose[kose.length-2],k2=kose[kose.length-1];
      const l1=dist(uc,k1),l2=dist(k1,k2);
      if(govde>diag*.45&&l1<govde*.42&&l2<govde*.52&&l1>diag*.05){
        const gAng=Math.atan2(uc.y-kuyruk.y,uc.x-kuyruk.x);
        const a1=Math.atan2(k1.y-uc.y,k1.x-uc.x);
        let d1=Math.abs(((a1-gAng+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI)*180/Math.PI;
        if(d1>120&&d1<175){
          const V=[kuyruk,uc,k1,uc,k2];
          const h=sdOrt(P,p=>sdNokCokgen(p,V));
          adaylar.push({ad:'ok',grup:'acik',hata:h/diag,ceza:.004,yap:()=>{
            let ang=sdAciKilit(gAng,4,5*Math.PI/180);
            const L=govde,bas=Math.min(L*.26,diag*.18),ac=.42;
            const T={x:kuyruk.x+Math.cos(ang)*L,y:kuyruk.y+Math.sin(ang)*L};
            const h1={x:T.x-Math.cos(ang-ac)*bas,y:T.y-Math.sin(ang-ac)*bas};
            const h2={x:T.x-Math.cos(ang+ac)*bas,y:T.y-Math.sin(ang+ac)*bas};
            return{...o,straight:true,points:[mk(kuyruk),mk(T),mk(h1),mk(T),mk(h2)]}}});
        }
      }
    }
  }

  /* ---------------- KAPALI ÇİZİMLER ---------------- */
  if(kapali){
    const Q=P.slice(0,-1);                               // son nokta ilkine eşit

    const C=sdCember(Q);
    if(C&&C.r>4){
      const h=sdOrt(Q,p=>Math.abs(Math.hypot(p.x-C.cx,p.y-C.cy)-C.r));
      adaylar.push({ad:'daire',grup:'yuvarlak',hata:h/diag,ceza:0,yap:()=>
        ({...o,straight:true,points:sdEgriNok(C.cx,C.cy,C.r,C.r,0,96)})});
    }
    const E=sdElips(Q);
    if(E&&E.a>4&&E.b>4){
      adaylar.push({ad:'elips',grup:'yuvarlak',hata:sdElipsHata(Q,E)/diag,ceza:.006,yap:()=>{
        let {a,bb,ang}=({a:E.a,bb:E.b,ang:E.ang});
        /* Eksenler yakınsa daire yap; açı eksene yakınsa eksene otur. */
        if(Math.abs(a-bb)/Math.max(a,bb)<.14){const r=(a+bb)/2;return{...o,straight:true,points:sdEgriNok(E.cx,E.cy,r,r,0,96)}}
        ang=sdAciKilit(ang,2,8*Math.PI/180);
        return{...o,straight:true,points:sdEgriNok(E.cx,E.cy,a,bb,ang,96)}}});
    }
    const R=sdMinDikdortgen(Q);
    if(R&&R.w>4&&R.h>4){
      const h=sdOrt(Q,p=>sdNokCokgen(p,R.V));
      adaylar.push({ad:'dikdortgen',grup:'kose',hata:h/diag,ceza:.004,yap:()=>{
        let ang=sdAciKilit(R.ang,2,6*Math.PI/180);       // eksene 6° yakınsa dikleştir
        let w=R.w,hh=R.h;
        if(Math.abs(w-hh)/Math.max(w,hh)<.12){w=hh=(w+hh)/2}   // kareye yuvarla
        const c=Math.cos(ang),s=Math.sin(ang),V=[];
        for(const [sx,sy] of [[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]]){
          const u=sx*w/2,v=sy*hh/2;
          V.push({x:R.cx+u*c-v*s,y:R.cy+u*s+v*c,p:.5})}
        return{...o,straight:true,points:V}}});
    }
    /* Çokgenler: dönüş açısı tepelerinden bulunan köşeler; bulunamazsa
       RDP'ye düşülür (çok az noktalı, çok kısa çizimler için). */
    let K=sdKoseler(Q,diag);
    koseGuvenli=!!K;
    if(!K){
      const kk=rdp(pts,diag*.042);
      K=kk.slice(0,-1);
      if(K.length>1&&dist(K[0],K[K.length-1])<diag*.12)K=K.slice(0,-1);
    }
    /* DÖRTGEN AYRIMI: ham RDP köşeleri çizgiye her zaman daha iyi oturur,
       bu yüzden elle çizilmiş bir kare "eğri büğrü dörtgen" olarak kalıyordu.
       Köşeleri 90°'ye yakınsa dörtgen adayı elenir ve iş en küçük alanlı
       dikdörtgene bırakılır — kare kare olur. Gerçek bir yamuk ya da
       paralelkenar çizildiyse açılar 90°'den uzaktır ve aday korunur. */
    let dortgenBenzer=false;
    if(K.length===4){
      let enSapma=0;
      for(let i=0;i<4;i++){
        const a=K[(i+3)%4],c0=K[i],b2=K[(i+1)%4];
        const a1=Math.atan2(a.y-c0.y,a.x-c0.x),a2=Math.atan2(b2.y-c0.y,b2.x-c0.x);
        let d=Math.abs(a1-a2)*180/Math.PI;if(d>180)d=360-d;
        enSapma=Math.max(enSapma,Math.abs(d-90));
      }
      dortgenBenzer=enSapma<20;
    }
    if(K.length>=3&&K.length<=8&&!dortgenBenzer){
      const V=K.concat([K[0]]);
      const h=sdOrt(Q,p=>sdNokCokgen(p,V));
      const n=K.length;
      adaylar.push({ad:'cokgen'+n,grup:'kose',hata:h/diag,ceza:.003+(n-3)*.002,yap:()=>{
        /* Düzgün çokgene yakınsa (kenarlar ve yarıçaplar birbirine yakın)
           tam düzgün çokgene oturt; değilse köşeleri olduğu gibi kullan. */
        let cx=0,cy=0;for(const p of K){cx+=p.x;cy+=p.y}cx/=n;cy/=n;
        const rr=K.map(p=>Math.hypot(p.x-cx,p.y-cy));
        const rmin=Math.min(...rr),rmax=Math.max(...rr);
        /* Beş ve daha çok kenarlı bir şekli elle çizen hemen herkes DÜZGÜN
           çokgen çizmek ister; ham köşelerle bırakmak "eğri büğrü altıgen"
           veriyordu. Dönme açısı, köşe açılarından beklenen paylarının
           çıkarılmasıyla elde edilen farkların DAİRESEL ortalamasıdır —
           düz ortalama ±π sınırında sarmalanıp şekli çarpıtırdı. Çizim
           saat yönündeyse pay da ters yönde sayılır. */
        if(n>=5&&(rmax-rmin)/rmax<.30){
          const r=rr.reduce((a2,b2)=>a2+b2,0)/n;
          let alan=0;for(let i=0;i<n;i++){const a=K[i],b2=K[(i+1)%n];alan+=a.x*b2.y-b2.x*a.y}
          const yon=alan>=0?1:-1;
          let sx=0,sy=0;
          for(let i=0;i<n;i++){const a=Math.atan2(K[i].y-cy,K[i].x-cx)-yon*i*2*Math.PI/n;
            sx+=Math.cos(a);sy+=Math.sin(a)}
          const a0=Math.atan2(sy,sx);
          const V2=[];for(let i=0;i<=n;i++){const t=a0+yon*i*2*Math.PI/n;
            V2.push({x:cx+Math.cos(t)*r,y:cy+Math.sin(t)*r,p:.5})}
          return{...o,straight:true,points:V2}}
        return{...o,straight:true,points:V.map(mk)}}});
    }
  }

  if(!adaylar.length)return null;
  adaylar.sort((x,y)=>(x.hata+x.ceza)-(y.hata+y.ceza));
  let en=adaylar[0];
  /* KÖŞE KANITI — altıgen daireye dönüşüyordu.
     Düzgün bir altıgenin kenar ortası yarıçapın %87'sidir; çembere o kadar
     yakındır ki ham hata karşılaştırmasında çember kazanıyordu. Oysa
     belirgin köşelerin varlığı, kullanıcının çokgen çizdiğine dair bağımsız
     ve güçlü bir kanıttır. Bu yüzden köşeler GÜVENLE bulunduysa yuvarlak
     aday ancak belirgin biçimde (1.6 kat) daha iyi oturuyorsa kazanır. */
  if(koseGuvenli&&en.grup==='yuvarlak'){
    const k=adaylar.find(a=>a.grup==='kose');
    if(k&&k.hata<=en.hata*1.6)en=k;
  }
  if(en.hata>SD_ESIK)return null;      // şekle benzemiyor → çizim olduğu gibi kalsın
  const r=en.yap();
  if(!r||!r.points||r.points.length<2)return null;
  r.sd=en.ad;                           // hangi şekle oturduğu (ölçüm/test için)
  return r;
}
function applyAngleSnap(a,b,force){
  if(!S.angleSnap&&!force)return b;
  const ang=Math.atan2(b.y-a.y,b.x-a.x),L=dist(a,b);
  const sn=Math.round(ang/(Math.PI/12))*(Math.PI/12);
  return{x:a.x+Math.cos(sn)*L,y:a.y+Math.sin(sn)*L};
}
function commitLine(){const d=lineDraft;lineDraft=null;if(dist(d.a,d.b)*view.s<3){drawOverlay();return}
  snapshot();const o={type:'stroke',tool:'ball',straight:true,color:penColor,size:kalemBoy(),opacity:penOp,points:[{...d.a,p:.5},{...d.b,p:.5}]};layer().objects.push(o,...(window.OZEL?OZEL.kopyala(o):[]));redraw();drawOverlay()}
function commitCompass(){const d=compassDraft;compassDraft=null;if(!d||d.r*view.s<4){drawOverlay();return}
  const np=[];for(let a=0;a<=72;a++){const t=a/72*Math.PI*2;np.push({x:d.c.x+Math.cos(t)*d.r,y:d.c.y+Math.sin(t)*d.r,p:.5})}
  snapshot();const o={type:'stroke',tool:'ball',straight:true,color:penColor,size:kalemBoy(),opacity:penOp,points:np};layer().objects.push(o,...(window.OZEL?OZEL.kopyala(o):[]));redraw();drawOverlay()}

/* Silgi, grubu boş yerinden değil çizgisinden siler. */
function grupDeger(g,pt,rad){return(g.children||[]).some(c=>c.type==='group'?grupDeger(c,pt,rad):hitTest(c,pt,rad))}
/* Matis silgisi: surukledikce degdiklerin SILINECEK diye isaretlenir (soluklasir),
   parmagini kaldirinca hepsi tek hamlede silinir — tek Ctrl+Z ile tumu geri gelir.
   Resimler ve kilitli katmanlar korunur. */
function markEraseAt(pt){
  if(!live||!live.marks)return;
  const rad=Math.max(8,penSize*2);let hitAny=false;
  /* Kısmi (çizgi) silgi — OPSİYON, varsayılan KAPALI. Kapalıyken bu satırın
     altındaki her şey 2.9.2 ile birebir aynıdır; yarıçap formülü de aynı. */
  const N=window.OZEL&&OZEL.esler?OZEL.esler(pt):[pt];   // simetri açıkken eşleri de silinir
  if(S.eraseSplit){let v=false;for(const q of N)if(splitEraseAt(q,rad))v=true;if(v){live.oldu=1;redraw()}return}
  for(const l of page().layers){if(l.locked||!l.visible)continue;
    for(const o of l.objects){
      if(o._mk||!eraserAllowed(o))continue;
      if(N.some(q=>o.type==='group'?grupDeger(o,q,rad):hitTest(o,q,rad))){o._mk=true;live.marks.add(o);hitAny=true}
    }}
  if(hitAny)redraw();
}
/* Silginin değdiği noktaları çizgiden çıkarır, kalan parçaları ayrı çizgiler
   yapar. Geri alma jest başına tektir (pointerdown'da anlık görüntü alınır). */
function splitEraseAt(pt,rad){
  const r2=rad*rad;let degisti=false;
  for(const l of page().layers){
    if(l.locked||!l.visible)continue;
    const out=[];let layerChanged=false;
    for(const o of l.objects){
      /* METİN — KISMİ SİLME
         Metin nesnesi noktalardan oluşmadığı için parçalara ayrılamaz; onun
         yerine üzerine bir SİLME MASKESİ işlenir (o.sil). Metnin kendisi
         bozulmaz, hâlâ düzenlenebilir ve geri alınabilir; yalnız silginin
         değdiği yerler çizilmez. Eskiden kısmi silgi metne hiç dokunmuyordu. */
      if(o.type==='text'){
        if(!eraserAllowed(o)){out.push(o);continue}
        if(!hitTest(o,pt,rad)){out.push(o);continue}
        /* Nesne yerinde değiştirilmez, kopyası konur: geri alma görüntüsü
           eski nesneyi tuttuğu için silinen harfler böyle geri gelir. */
        const q2=duzNokta(o,pt),c2=Object.assign({},o,{sil:(o.sil||[]).concat({x:+q2.x.toFixed(2),y:+q2.y.toFixed(2),r:+rad.toFixed(2)}),_bb:null});
        degisti=true;layerChanged=true;out.push(c2);continue;
      }
      if(o.type!=='stroke'||!o.points||!eraserAllowed(o)){out.push(o);continue}
      /* DÜZ ÇİZGİ / DÜZELTİLMİŞ ŞEKİL — KISMİ SİLME
         Eskiden 'straight' bayraklı her çizgi kısmi silginin DIŞINDAYDI:
         şekil düzeltmeden çıkan kare, daire, çokgen ve "Düzleştir" ile
         çizilen çizgiler yalnız bütün olarak silinebiliyordu.
         Sebebi teknikti: böyle bir çizgi yalnız birkaç denetim noktası
         taşıyor, dolayısıyla nokta atmak görünen çizgiyi kesmiyordu.
         Çözüm bayrağı delmek değil, çizgiyi SIKLAŞTIRMAK: silgi değdiği
         anda, yalnız o çizgi, görünen geometrisiyle aynı yoğun noktalara
         açılır ve sonrası normal kısmi silme yoludur. */
      if(o.dol||o.bant){if(hitTest(o,pt,o.dol?0:rad)){layerChanged=degisti=true}else out.push(o);continue}   // dolgu ve bant bütün silinir
      if(o.straight&&o.points.length>1){
        const b3=objBB(o);
        if(pt.x<b3.x0-rad||pt.x>b3.x1+rad||pt.y<b3.y0-rad||pt.y>b3.y1+rad){out.push(o);continue}
        o.points=siklastir(o.points,Math.max(1.2,rad*0.35));
        o._bb=null;
      }
      const b=objBB(o);
      if(pt.x<b.x0-rad||pt.x>b.x1+rad||pt.y<b.y0-rad||pt.y>b.y1+rad){out.push(o);continue}
      const P=o.points;
      let vurdu=false;
      const keep=new Array(P.length);
      for(let i=0;i<P.length;i++){
        const dx=P[i].x-pt.x,dy=P[i].y-pt.y;
        const uzak=(dx*dx+dy*dy)>r2;
        keep[i]=uzak;if(!uzak)vurdu=true;
      }
      if(!vurdu){out.push(o);continue}
      layerChanged=true;degisti=true;
      /* kalan kesintisiz parçaları topla */
      let run=[];
      const flush=()=>{
        if(run.length>=2){
          const c=Object.assign({},o);
          c.points=run;c._bb=null;delete c._mk;
          if(typeof _inkCache!=='undefined')_inkCache.delete(c);
          out.push(c);
        }
        run=[];
      };
      for(let i=0;i<P.length;i++){if(keep[i])run.push(P[i]);else flush()}
      flush();
    }
    if(layerChanged)l.objects=out;
  }
  return degisti;
}
function commitErase(){
  const splitMode=S.eraseSplit;
  const marks=live&&live.marks?live.marks:null,oldu=live&&live.oldu;live=null;
  if(splitMode&&!oldu){bosAdim();return}
  if(splitMode){if(window.GIZLI)GIZLI.silindi();redraw();if(window.LIB)LIB.dirty();return}   // bölme anında uygulandı
  if(!marks||!marks.size){redraw();return}
  marks.forEach(o=>{delete o._mk});      // undo gorüntusu temiz kalsin
  snapshot();                            // jest basina tek geri-al adimi
  for(const l of page().layers)l.objects=l.objects.filter(o=>!marks.has(o));
  if(window.GIZLI)GIZLI.silindi();redraw();
  toast(marks.size+' öge silindi — Ctrl+Z ile geri al');
}
function eraserAllowed(o){
  if(o.type==='stroke')return o.tool==='hl'?eraserTypes.hl:eraserTypes.stroke;
  if(o.type==='text')return eraserTypes.text;
  if(o.type==='image')return eraserTypes.image;
  return true;
}
function hitTest(o,pt,rad){
  if(o.dol)return icindeMi(o.points,pt);
  if(o.type==='stroke'){{const b=objBB(o),g=rad+o.size/2;if(pt.x<b.x0-g||pt.x>b.x1+g||pt.y<b.y0-g||pt.y>b.y1+g)return false}
    for(let i=1;i<o.points.length;i++)if(segDist(pt,o.points[i-1],o.points[i])<rad+o.size/2)return true;
    if(o.points.length===1)return dist(pt,o.points[0])<rad+o.size/2;return false}
  if(o.rot)pt=duzNokta(o,pt);
  const b=o.type==='text'?metinKutu(o):o.type==='image'?{x0:o.x,y0:o.y,x1:o.x+o.w,y1:o.y+o.h}:bboxOf(o);return pt.x>=b.x0-rad&&pt.x<=b.x1+rad&&pt.y>=b.y0-rad&&pt.y<=b.y1+rad;
}
/* Çok noktalı hâle getir: ardışık noktalar arasına, aralarındaki mesafe adım
   değerinin altına inene kadar ara noktalar serpiştirir. Basınç (p) doğrusal
   olarak taşınır, yani çizginin kalınlık profili korunur. Geometri
   DEĞİŞMEZ — yalnız örnekleme sıklaşır. */
function siklastir(P,adim){
  if(!P||P.length<2)return P;
  const out=[P[0]];
  for(let i=1;i<P.length;i++){
    const a=P[i-1],b=P[i];
    const d=Math.hypot(b.x-a.x,b.y-a.y);
    const n=Math.max(1,Math.ceil(d/Math.max(.5,adim)));
    for(let k=1;k<=n;k++){
      const t=k/n;
      out.push({x:a.x+(b.x-a.x)*t, y:a.y+(b.y-a.y)*t,
        p:(a.p==null?.5:a.p)+(((b.p==null?.5:b.p))-(a.p==null?.5:a.p))*t});
    }
  }
  return out;
}
function segDist(p,a,b){const dx=b.x-a.x,dy=b.y-a.y;const L=dx*dx+dy*dy;if(!L)return dist(p,a);
  let t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/L,0,1);return Math.hypot(p.x-(a.x+t*dx),p.y-(a.y+t*dy))}

/* ============================================================
   SEÇİM
============================================================ */
/* Tıklama, GÖRÜNEN en üstteki nesneyi seçmeli. Alta inen vurgular dizide
   yazıdan sonra durduğu için düz dizi sırası yanlış cevap verirdi: üstünde
   yazı dururken vurgu seçilirdi. Çizim sırasının tersinden tarıyoruz, yani
   seçilen her zaman gözle üstte görünendir. */
function topHit(pt){const p=page();
  for(let li=p.layers.length-1;li>=0;li--){const l=p.layers[li];if(!l.visible||l.locked)continue;
    const L=cizimSirasi(l);
    for(let oi=L.length-1;oi>=0;oi--){if(hitTest(L[oi],pt,6/view.s))return L[oi]}}
  return null}
function startSelect(e,pt){
  if(selection.length){
    const b=selBBox(),hs=10/view.s;
    const corners=[{x:b.x0,y:b.y0},{x:b.x1,y:b.y0},{x:b.x0,y:b.y1},{x:b.x1,y:b.y1}];
    for(const c of corners)if(dist(pt,c)<hs){drag={type:'scale',b,fix:{x:b.x0+b.x1-c.x,y:b.y0+b.y1-c.y}};snapshotDeep();return}
    const rc={x:(b.x0+b.x1)/2,y:b.y0-24/view.s};
    if(dist(pt,rc)<10/view.s){drag={type:'rotate',cx:(b.x0+b.x1)/2,cy:(b.y0+b.y1)/2,start:Math.atan2(pt.y-(b.y0+b.y1)/2,pt.x-(b.x0+b.x1)/2)};snapshotDeep();return}
  }
  if(selection.length){const b=selBBox();
    if(pt.x>=b.x0&&pt.x<=b.x1&&pt.y>=b.y0&&pt.y<=b.y1){
      const inHit=topHit(pt);
      if(inHit&&inHit.type==='text'&&selection.includes(inHit)&&e.detail===2){editTextObj(inHit);return}
      if(inHit&&!selection.includes(inHit)&&!e.shiftKey){selection=[inHit]}
      else if(inHit&&e.shiftKey&&!selection.includes(inHit))selection.push(inHit);
      drag={type:'move',last:pt,moved:false};snapshotDeep();redraw();renderSelInfo();return}}
  const hit=topHit(pt);
  if(hit){
    if(hit.type==='text'&&selection.includes(hit)&&e.detail===2){editTextObj(hit);return}
    if(e.shiftKey){selection.includes(hit)?selection=selection.filter(o=>o!==hit):selection.push(hit)}
    else if(!selection.includes(hit))selection=[hit];
    drag={type:'move',last:pt,moved:false};snapshotDeep();
  }else{selection=[];
    /* Kement modu (Ayarlar/araç satırı) veya Alt basılıysa serbest çizim seçimi */
    if(S.lasso)drag={type:'lasso',path:[pt]};
    else drag={type:'marquee',a:pt,b:pt,alt:!!e.altKey}}
  redraw();renderSelInfo();
}
/* Nesne sürüklerken kare kilidi: her pointermove'da redraw + drawOverlay +
   renderSelInfo (DOM yazımı) çalışıyordu. 50 çizgilik bir seçimi taşımak
   ciddi kasıyordu; artık kare başına tek geçiş yapılır. */
let dragRaf=false,dragPt=null,dragEv=null;
function dragSoon(pt,e){dragPt=pt;dragEv=e;if(dragRaf)return;dragRaf=true;
  requestAnimationFrame(()=>{dragRaf=false;if(drag)dragMove(dragPt,dragEv)})}
function dragMove(pt,e){
  if(drag.type==='prot'){protractor.x=pt.x-drag.off.x;protractor.y=pt.y-drag.off.y;drawOverlay();return}
  if(drag.type==='protRot'){
    const a=Math.atan2(pt.y-protractor.y,pt.x-protractor.x);
    let d=(drag.r0+(a-drag.a0)*180/Math.PI)%360;if(d>180)d-=360;if(d<-180)d+=360;
    S.protRot=Math.round(d*10)/10;
    if(tool==='prot')renderOpts();                 // kaydırak da anlık güncellensin
    drawOverlay();return}
  if(drag.type==='move'||drag.type==='scale'||drag.type==='rotate'){
    /* Titreyen bir tıklama nesneyi yerinden oynatmasın */
    if(!drag.moved){if(!drag.ilk)drag.ilk=pt;if(dist(drag.ilk,pt)*view.s<2.5)return;drag.moved=true}}
  if(drag.type==='move'){
    let dx=pt.x-drag.last.x,dy=pt.y-drag.last.y;drag.moved=true;
    selection.forEach(o=>transformObj(o,(x,y)=>({x:x+dx,y:y+dy}),1));
    let guides=[];const b=selBBox(),p=page();
    if(S.snapGrid){const g=S.grid;const sx=Math.round(b.x0/g)*g-b.x0,sy=Math.round(b.y0/g)*g-b.y0;
      if(Math.abs(sx)<6/view.s||Math.abs(sy)<6/view.s){selection.forEach(o=>transformObj(o,(x,y)=>({x:x+(Math.abs(sx)<6/view.s?sx:0),y:y+(Math.abs(sy)<6/view.s?sy:0)}),1))}}
    if(S.guides&&!p.infinite){const c={x:(b.x0+b.x1)/2,y:(b.y0+b.y1)/2},tol=6/view.s;
      if(Math.abs(c.x-p.w/2)<tol){const d=p.w/2-c.x;selection.forEach(o=>transformObj(o,(x,y)=>({x:x+d,y}),1));guides.push({v:p.w/2})}
      if(Math.abs(c.y-p.h/2)<tol){const d=p.h/2-c.y;selection.forEach(o=>transformObj(o,(x,y)=>({x,y:y+d}),1));guides.push({h:p.h/2})}}
    if(S.smartSnap){
      /* Akıllı Snap (opsiyon): sayfa ortası + diğer nesnelerin/metinlerin kenar ve merkezlerine
         hafif mıknatıslanma. En yakın aday kazanır, hizalanınca kılavuz çizgi belirir. */
      const b2=selBBox(),tol=6/view.s;let bx=null,by=null,gv=null,gh=null;
      const cX=[],cY=[];if(!p.infinite){cX.push(p.w/2);cY.push(p.h/2)}
      let cnt=0;
      outer:for(const l of p.layers){if(!l.visible)continue;
        for(const o of l.objects){if(selection.includes(o))continue;if(++cnt>350)break outer;
          const ob=objBB(o);cX.push(ob.x0,(ob.x0+ob.x1)/2,ob.x1);cY.push(ob.y0,(ob.y0+ob.y1)/2,ob.y1)}}
      const mX=[b2.x0,(b2.x0+b2.x1)/2,b2.x1],mY=[b2.y0,(b2.y0+b2.y1)/2,b2.y1];
      for(const c2 of cX)for(const m of mX){const d=c2-m;if(Math.abs(d)<tol&&(bx===null||Math.abs(d)<Math.abs(bx))){bx=d;gv=c2}}
      for(const c2 of cY)for(const m of mY){const d=c2-m;if(Math.abs(d)<tol&&(by===null||Math.abs(d)<Math.abs(by))){by=d;gh=c2}}
      if(bx!==null||by!==null){selection.forEach(o=>transformObj(o,(x,y)=>({x:x+(bx||0),y:y+(by||0)}),1));
        if(gv!==null)guides.push({v:gv});if(gh!==null)guides.push({h:gh})}}
    drag.last=pt;drag.guides=guides;redraw();drawOverlay();renderSelInfo();return}
  if(drag.type==='scale'){
    const b=drag.b,fx=drag.fix;
    const k=clamp(Math.hypot(pt.x-fx.x,pt.y-fx.y)/Math.hypot(b.x1-b.x0,b.y1-b.y0),.05,20);
    const kk=k/(drag.k||1);drag.k=k;
    selection.forEach(o=>transformObj(o,(x,y)=>({x:fx.x+(x-fx.x)*kk,y:fx.y+(y-fx.y)*kk}),kk));
    redraw();renderSelInfo();return}
  if(drag.type==='rotate'){
    const a=Math.atan2(pt.y-drag.cy,pt.x-drag.cx),da=a-drag.start;drag.start=a;
    /* 15°'nin katlarına yaklaşınca oturur; Shift basılıyken yalnız o açılarda durur */
    drag.ham=(drag.ham||0)+Math.atan2(Math.sin(da),Math.cos(da));
    const t0=selection.length===1?(selection[0].rot||0)-(drag.uy||0):0,K=Math.PI/12,h=t0+drag.ham,y=Math.round(h/K)*K;
    const hd=(e&&e.shiftKey)||Math.abs(h-y)<.03?y-t0:drag.ham,ek=hd-(drag.uy||0);drag.uy=hd;
    if(ek)selection.forEach(o=>rotateObj(o,drag.cx,drag.cy,ek));redraw();renderSelInfo();return}
  if(drag.type==='marquee'){drag.b=pt;drag.alt=!!(e&&e.altKey);drawOverlay();return}
  if(drag.type==='lasso'){const l=drag.path[drag.path.length-1];
    if(!l||dist(l,pt)>2/view.s)drag.path.push(pt);drawOverlay();return}
}
/* Bir nesnenin ÖRNEK noktaları — kesişim ve kement testleri için */
function objSample(o){
  const out=[];
  const push=(x,y)=>out.push({x,y});
  if(o.type==='stroke'&&o.points){
    const st=Math.max(1,Math.floor(o.points.length/40));
    for(let i=0;i<o.points.length;i+=st)push(o.points[i].x,o.points[i].y);
    const l=o.points[o.points.length-1];push(l.x,l.y);
  }else if(o.type==='group'&&o.children){o.children.forEach(c=>objSample(c).forEach(p=>out.push(p)))}
  else{const b=bboxOf(o);
    push(b.x0,b.y0);push(b.x1,b.y0);push(b.x1,b.y1);push(b.x0,b.y1);
    push((b.x0+b.x1)/2,(b.y0+b.y1)/2);}
  return out;
}
/* Poligon içi nokta testi (ray casting) — kement seçimi için */
function inPoly(pt,poly){
  let inside=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const a=poly[i],b=poly[j];
    if(((a.y>pt.y)!==(b.y>pt.y))&&(pt.x<(b.x-a.x)*(pt.y-a.y)/((b.y-a.y)||1e-9)+a.x))inside=!inside;
  }
  return inside;
}
function endDrag(){
  if(drag.type==='marquee'){const a=drag.a,b=drag.b;const x0=Math.min(a.x,b.x),x1=Math.max(a.x,b.x),y0=Math.min(a.y,b.y),y1=Math.max(a.y,b.y);
    if(x1-x0>4||y1-y0>4){selection=[];
      /* VARSAYILAN: KESİŞİM (dokunan seçilir) — Illustrator/Figma davranışı.
         Eskiden nesnenin TAMAMI çerçevenin içinde olmak zorundaydı; uzun bir
         çizgiyi kısmen çevreleyen kullanıcı hiçbir şey seçemiyor ve "seçim
         çalışmıyor" diyordu. Alt basılıysa eski "tam kapsama" moduna geçer. */
      const tam=!!drag.alt;
      for(const l of page().layers){if(!l.visible||l.locked)continue;
        for(const o of l.objects){const ob=bboxOf(o);
          if(tam){if(ob.x0>=x0&&ob.x1<=x1&&ob.y0>=y0&&ob.y1<=y1)selection.push(o)}
          else if(!(ob.x1<x0||ob.x0>x1||ob.y1<y0||ob.y0>y1))selection.push(o)}}}
  }
  /* KEMENT — el yazısında satır arasından tek kelime seçmek dikdörtgenle
     mümkün değildi; komşu satırlar da kapsanıyordu. */
  if(drag.type==='lasso'&&drag.path&&drag.path.length>3){
    selection=[];
    for(const l of page().layers){if(!l.visible||l.locked)continue;
      for(const o of l.objects){
        const sm=objSample(o);
        let ic=0;for(const q of sm)if(inPoly(q,drag.path))ic++;
        if(ic&&ic>=Math.max(1,Math.floor(sm.length*0.45)))selection.push(o);
      }}
  }
  if((drag.type==='move'||drag.type==='scale'||drag.type==='rotate')&&!drag.moved)bosAdim();
  drag=null;redraw();drawOverlay();renderSelInfo();
}
/* ============================================================
   YER İMLERİ VE SAYFAYA GİTME (madde 51, 93)
   Sayfa kartında yıldız yakılabiliyordu ama yer imi LİSTESİ, atlama ya da
   filtreleme yoktu: 300 sayfalık bir belgede 20 yer imi koyan kullanıcı
   hiçbirine ulaşamıyordu. Gezinmenin tek yolu tekerlekle kaydırmaktı.
============================================================ */
function toggleBookmark(i){
  const p=doc.pages[i==null?cur:i];if(!p)return;
  p.bookmark=!p.bookmark;renderPages();if(window.LIB)LIB.dirty();
  toast(p.bookmark?'⭐ Yer imi eklendi — Alt+↑/↓ ile yer imleri arasında gez'
                  :'Yer imi kaldırıldı');
}
function gotoBookmark(dir){
  const n=doc.pages.length;
  const marks=[];for(let i=0;i<n;i++)if(doc.pages[i].bookmark)marks.push(i);
  if(!marks.length)return toast.error('Hiç yer imi yok — Ctrl+B ile ekle');
  let t=null;
  if(dir>0)t=marks.find(i=>i>cur);
  else{for(const i of marks)if(i<cur)t=i}
  if(t==null)t=dir>0?marks[0]:marks[marks.length-1];
  gotoPage(t);toast('Yer imi: sayfa '+(t+1)+' / '+n);
}
async function gotoPageAsk(){
  const n=doc.pages.length;
  const v=await askText('Sayfaya git','1 – '+n+' arasında bir sayfa numarası yaz.',String(cur+1));
  if(v==null)return;
  const i=Math.round(parseFloat(String(v).replace(',','.')))-1;
  if(!isFinite(i)||i<0||i>=n)return toast.error('Geçersiz sayfa numarası (1 – '+n+')');
  gotoPage(i);
}
/* ============================================================
   Z-SIRASI · GRUP ÇÖZME · SEÇİME STİL UYGULAMA
   Üçü de eksikti: yanlışlıkla üste gelen bir fosforlu altındaki yazıyı
   kalıcı örtüyordu, şekil kütüphanesinden gelen her şey sonsuza kadar grup
   kalıyordu, yanlış renkle yazan kullanıcı silip baştan yazmak zorundaydı.
============================================================ */
function zOrder(mode){
  if(!selection.length)return toast.error('Önce bir nesne seç');
  snapshot();
  const p=page();
  for(const l of p.layers){
    const sel=l.objects.filter(o=>selection.includes(o));
    if(!sel.length)continue;
    const rest=l.objects.filter(o=>!selection.includes(o));
    if(mode==='front')l.objects=rest.concat(sel);
    else if(mode==='back')l.objects=sel.concat(rest);
    else{
      /* bir öne / bir arkaya: her nesneyi komşusuyla takas et */
      const arr=l.objects.slice();
      const idx=sel.map(o=>arr.indexOf(o)).sort((a,b)=>mode==='up'?b-a:a-b);
      for(const i of idx){
        const j=mode==='up'?i+1:i-1;
        if(j<0||j>=arr.length||selection.includes(arr[j]))continue;
        const t=arr[i];arr[i]=arr[j];arr[j]=t;
      }
      l.objects=arr;
    }
  }
  redraw();renderSelInfo();
  toast({front:'En öne getirildi',back:'En arkaya gönderildi',up:'Bir öne alındı',down:'Bir arkaya alındı'}[mode]);
}
function ungroupSelection(){
  const gr=selection.filter(o=>o.type==='group');
  if(!gr.length)return toast.error('Seçimde çözülecek grup yok');
  snapshotDeep();
  const p=page(),geri=[];let n=0;
  for(const l of p.layers){
    const out=[];
    for(const o of l.objects){
      if(gr.includes(o)&&o.children&&o.children.length){
        /* Grup opaklığı çocuklara dağıtılır — görünüm değişmez */
        const go=o.opacity??1;
        /* Parça, gruplanmadan önceki katmanına döner */
        o.children.forEach((c,i)=>{c.opacity=(c.opacity??1)*go;c._bb=null;
          const kl=o.kl&&o.kl[i],h=kl&&kl!==l.id&&p.layers.find(q=>q.id===kl&&!q.locked);
          if(h)geri.push([h,c]);else out.push(c)});
        n++;
      }else out.push(o);
    }
    l.objects=out;
  }
  geri.forEach(([h,c])=>h.objects.push(c));
  selection=selection.filter(o=>!gr.includes(o));
  gr.forEach(g=>{if(g.children)g.children.forEach(c=>selection.push(c))});
  redraw();renderSelInfo();
  toast(n+' grup çözüldü — parçalar ayrı ayrı düzenlenebilir');
}
/* Üst çubuktaki renk / kalınlık / opaklık kontrolleri SEÇİME uygulanır */
/* Kaydırak sürüklenirken her ara değer ayrı bir geri alma adımı olmasın. */
let _stil={k:'',t:-1e9,s:null};
function stilAni(k){const s=selection.join?selection:[],ay=_stil.k===k&&performance.now()-_stil.t<900&&_stil.s===sonu(page()._undo)&&_stil.o===s[0];
  if(!ay)snapshotDeep();_stil={k,t:performance.now(),s:sonu(page()._undo),o:s[0]}}
function styleSelection(patch){
  if(!selection.length)return false;
  stilAni(Object.keys(patch).join());
  const walk=o=>{
    if(o.type==='group'&&o.children){o.children.forEach(walk);return}
    if(patch.color!=null&&o.tool!=='hl')o.color=patch.color;
    if(patch.opacity!=null)o.opacity=patch.opacity;
    if(patch.size!=null){
      if(o.type==='text'){o.size=patch.size*2.6;o._bb=null}
      else if(o.size!=null)o.size=kalemBoy(patch.size);
    }
    o._bb=null;if(typeof _inkCache!=='undefined')_inkCache.delete(o);
  };
  selection.forEach(walk);
  redraw();renderSelInfo();
  return true;
}
window.styleSelection=styleSelection;
function deleteSelection(){if(!selection.length)return;snapshot();
  for(const l of page().layers)l.objects=l.objects.filter(o=>!selection.includes(o));
  if(window.GIZLI)GIZLI.silindi();selection=[];redraw();renderSelInfo()}
function groupSelection(){if(selection.length<2)return;
  if(!yazilabilir())return;snapshotDeep();
  const nr=new Map();for(const l of page().layers)for(const o of l.objects)nr.set(o,l.id);
  const g={type:'group',children:[...selection],opacity:1,kl:selection.map(o=>nr.get(o)||'')};
  for(const l of page().layers)l.objects=l.objects.filter(o=>!selection.includes(o));
  layer().objects.push(g);selection=[g];redraw();renderSelInfo();toast('Nesneler gruplandı')}
function duplicateSelection(){if(!selection.length||!yazilabilir())return;snapshot();
  const copies=selection.map(o=>{const c=JSON.parse(JSON.stringify(o));hydrate(c);transformObj(c,(x,y)=>({x:x+24,y:y+24}),1);return c});
  layer().objects.push(...copies);selection=copies;redraw()}
/* PANO — Ctrl+C / Ctrl+X / Ctrl+V
   Seçimi kopyalamanın tek yolu Ctrl+D (çoğalt) idi; kesme ve yapıştırma hiç
   yoktu, oysa bu üçlü her uygulamada aynıdır. Pano uygulama içinde tutulur:
   sistem panosuna yazmak nesneleri düz metne çevirirdi ve geri okunamazdı. */
let PANO=[],PANO_N=0,PANO_YAZI=null;
/* Kopyalanan metinlerin yazısı sistem panosuna da konur: başka programa
   yapıştırılabilir ve panoda kalmış eski bir ekran alıntısı öne geçmez. */
function panoyaYaz(){
  const L=[];const gez=o=>{if(o.type==='text')L.push(o.text);else if(o.children)o.children.forEach(gez)};selection.forEach(gez);
  const t=L.join('\n')||'Notis Pro';PANO_YAZI=t;
  try{navigator.clipboard.writeText(t).catch(()=>{PANO_YAZI=null})}catch(_){PANO_YAZI=null}
}
function copySelection(kes){
  if(!selection.length)return false;
  panoyaYaz();PANO_N=kes?-1:0;
  PANO=selection.map(o=>JSON.parse(JSON.stringify(o,jsonSafe)));
  if(kes){snapshot();
    for(const l of page().layers)l.objects=l.objects.filter(o=>!selection.includes(o));
    selection=[];redraw();drawOverlay();renderSelInfo()}
  toast(PANO.length+(kes?' öge kesildi':' öge kopyalandı'));
  return true;
}
function pasteSelection(){
  if(!PANO.length||!yazilabilir())return false;
  const ote=24*++PANO_N;      // art arda yapıştırınca üst üste binmez
  snapshot();
  const kop=PANO.map(o=>{const c=JSON.parse(JSON.stringify(o));hydrate(c);
    transformObj(c,(x,y)=>({x:x+ote,y:y+ote}),1);return c});
  layer().objects.push(...kop);
  selection=kop;redraw();drawOverlay();renderSelInfo();
  toast(kop.length+' öge yapıştırıldı');
  return true;
}
function alignSelection(mode){if(!selection.length)return;const p=page();if(boardMode())return toast('Hizalama sayfa modunda çalışır');
  snapshotDeep();const b=selBBox();let dx=0,dy=0;
  if(mode==='l')dx=-b.x0+40;if(mode==='r')dx=p.w-40-b.x1;if(mode==='cx')dx=p.w/2-(b.x0+b.x1)/2;
  if(mode==='t')dy=-b.y0+40;if(mode==='b')dy=p.h-40-b.y1;if(mode==='cy')dy=p.h/2-(b.y0+b.y1)/2;
  selection.forEach(o=>transformObj(o,(x,y)=>({x:x+dx,y:y+dy}),1));redraw();renderSelInfo()}
/* Seçim aracında, seçili nesnenin rengi · kalınlığı · opaklığı üst çubukta
   durur. Kalemin kendi değerlerine dokunulmaz; araç değişince onlar geri gelir. */
let _secD=false;
function secimDenetim(){
  const v=tool==='select'&&selection.length>0;if(!v&&!_secD)return;_secD=v;
  if(tool!=='select'){olcuYaz();return}
  $('#colorWrap').style.display=v?'flex':'none';$('#opCtrl').style.display=v?'flex':'none';
  const ilk=o=>o.type==='group'&&o.children?o.children.map(ilk).find(Boolean):o.type==='stroke'||o.type==='text'?o:null,o=selection.map(ilk).find(Boolean);
  $('#sizeCtrl').style.display=v&&o?'flex':'none';if(!v){olcuYaz();return}
  if(o){const s=Math.round((o.type==='text'?o.size/2.6:o.size*kalemKat())*10)/10;$('#sizeRng').value=s;$('#sizeOut').textContent=s}
  const op=Math.round((((o||selection[0]).opacity)??1)*100);$('#opRng').value=op;$('#opOut').textContent=op}
function renderSelInfo(){secimDenetim();const el=$('#selInfo');if(!el)return;if(!selection.length){el.innerHTML='Seçili nesne yok.<br>Seçim aracıyla (V) tıkla veya alan çiz.';return}
  const b=selBBox();el.innerHTML=`<b style="color:var(--tx)">${selection.length} nesne seçili</b><br>Konum: ${Math.round(b.x0)}, ${Math.round(b.y0)}<br>Boyut: ${Math.round(b.x1-b.x0)} × ${Math.round(b.y1-b.y0)} px`}

/* ============================================================
   ÜSTKATMAN — kılavuz, HUD, iletki, lazer, spot, tekerlek
============================================================ */
/* Kaplama tuvali boşken yeniden silinmez: silmek bile bütün tuvali yeniden sundurur. */
let _ovlBos=false;
function kaplamaBos(){return!(drag||solveDraft||lineDraft||compassDraft||protractor||(window.OZEL&&!(OZEL.bos&&OZEL.bos())))}
function drawOverlay(){
  if(window.proKaro)proKaro.kapat();
  if(window.OZEL&&OZEL.alet)OZEL.alet();                 // cetvel ve simetri eksenleri kendi tuvalinde durur
  const bos=kaplamaBos();if(bos&&_ovlBos)return;_ovlBos=bos;
  octx.setTransform(DPR,0,0,DPR,0,0);octx.clearRect(0,0,ovl.width,ovl.height);
  const off=curOff();
  octx.setTransform(DPR*view.s,0,0,DPR*view.s,Math.round(DPR*(view.x+off.x*view.s)),Math.round(DPR*(view.y+off.y*view.s)));
  if(drag&&drag.type==='marquee'){octx.strokeStyle='#4FE3C1';octx.setLineDash([5/view.s,4/view.s]);octx.lineWidth=1/view.s;
    octx.strokeRect(drag.a.x,drag.a.y,drag.b.x-drag.a.x,drag.b.y-drag.a.y);octx.setLineDash([]);
    if(drag.alt)hudLabel((drag.a.x+drag.b.x)/2,Math.min(drag.a.y,drag.b.y)-14/view.s,'Tam kapsama (Alt)')}
  if(drag&&drag.type==='lasso'&&drag.path&&drag.path.length>1){
    octx.save();octx.strokeStyle='#4FE3C1';octx.lineWidth=1.4/view.s;octx.setLineDash([6/view.s,4/view.s]);
    octx.beginPath();octx.moveTo(drag.path[0].x,drag.path[0].y);
    for(let i=1;i<drag.path.length;i++)octx.lineTo(drag.path[i].x,drag.path[i].y);
    octx.closePath();octx.stroke();
    octx.setLineDash([]);octx.fillStyle='rgba(79,227,193,.08)';octx.fill();octx.restore()}
  if(drag&&drag.guides)for(const g of drag.guides){octx.strokeStyle='#FF5DAB';octx.lineWidth=1/view.s;octx.beginPath();
    if(g.v!==undefined){octx.moveTo(g.v,-1e4);octx.lineTo(g.v,1e4)}else{octx.moveTo(-1e4,g.h);octx.lineTo(1e4,g.h)}octx.stroke()}
  if(solveDraft){const{a,b}=solveDraft;const x0=Math.min(a.x,b.x),y0=Math.min(a.y,b.y),w=Math.abs(b.x-a.x),h=Math.abs(b.y-a.y);
    octx.save();octx.fillStyle='rgba(132,94,247,.08)';octx.fillRect(x0,y0,w,h);
    octx.strokeStyle='#845EF7';octx.lineWidth=2/view.s;octx.setLineDash([7/view.s,5/view.s]);
    octx.strokeRect(x0,y0,w,h);octx.setLineDash([]);octx.restore();
    if(w>40)hudLabel(x0+w/2,y0-16/view.s,'Soru alanı — bırakınca taşınır')}
  if(lineDraft){const{a,b}=lineDraft;octx.strokeStyle=penColor;octx.lineWidth=kalemBoy();octx.lineCap='round';
    octx.beginPath();octx.moveTo(a.x,a.y);octx.lineTo(b.x,b.y);octx.stroke();
    const L=dist(a,b),ang=(Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI+360)%360;
    hudLabel((a.x+b.x)/2,(a.y+b.y)/2-18/view.s,`${fmtLen(L)} · ${ang.toFixed(1)}°`)}
  /* İLETKİ — drawProtractor() kodda hazırdı ama hiçbir yerden çağrılmıyordu.
     Artık araç seçilince tuvale yerleşir, sürüklenerek taşınır. */
  if(protractor)drawProtractor();
  if(window.OZEL)OZEL.ciz(octx);
  if(compassDraft&&compassDraft.r>2){const d=compassDraft;octx.strokeStyle=penColor;octx.lineWidth=kalemBoy();
    octx.beginPath();octx.arc(d.c.x,d.c.y,d.r,0,7);octx.stroke();
    octx.setLineDash([4/view.s,4/view.s]);octx.lineWidth=1/view.s;octx.beginPath();octx.moveTo(d.c.x,d.c.y);
    octx.lineTo(d.c.x+d.r,d.c.y);octx.stroke();octx.setLineDash([]);
    hudLabel(d.c.x,d.c.y-d.r-16/view.s,`r = ${fmtLen(d.r)}`)}
}
function hudLabel(x,y,txt){octx.save();octx.font=`700 ${12/view.s}px Manrope`;const w=octx.measureText(txt).width+14/view.s;
  octx.fillStyle='rgba(20,26,58,.92)';roundRect(octx,x-w/2,y-10/view.s,w,20/view.s,6/view.s);octx.fill();
  octx.fillStyle='#EAEDFF';octx.textAlign='center';octx.textBaseline='middle';octx.fillText(txt,x,y+.5/view.s);octx.restore()}
function roundRect(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
/* ============================================================================
   İLETKİ (AÇIÖLÇER)
   ----------------------------------------------------------------------------
   Eski hâli ölçü aleti değil, bir süstü: boyutu sabit 160 birim, döndürülemez,
   yalnız 10°'lik taksimat, okunacak bir değer yok. Bir açıyı ölçmek için
   iletkiyi çizgiye hizalamak gerekir; döndürülemeyen bir açıölçerle bu
   yapılamaz.

   Yenisi gerçek bir alet gibi davranır:
     · BOYUT    — üst çubuktan yarıçap (90–420)
     · DÖNDÜRME — kaydırakla ya da KENARINDAN tutup çevirerek
     · YARIM/TAM— 180° yay ya da 360° kadran
     · AÇI OKU  — imlecin taban çizgisine göre açısı, anlık ve büyük yazıyla,
                  ayrıca imlece giden ışın
     · OPAKLIK  — altındaki çizimi kapatmasın
   Taksimat üç kademeli: 1° kısa · 5° orta · 10° uzun ve rakamlı.
   ========================================================================= */
function protR(){return Math.max(60,+S.protR||160)}
function hitProt(pt){return protractor&&dist(pt,protractor)<protR()+12}
/* Kenara yakınlık: buradan tutunca taşımak yerine DÖNDÜRÜLÜR. */
function protKenar(pt){return protractor&&Math.abs(dist(pt,protractor)-protR())<Math.max(16,protR()*.09)}
function drawProtractor(){
  const{x,y}=protractor,R=protR();
  const rot=(+S.protRot||0)*Math.PI/180, tam=!!S.protFull;
  const op=Math.max(.2,Math.min(1,(+S.protOp||90)/100));
  const s=1/view.s;                       // ekran kalınlıkları zoom'dan bağımsız
  octx.save();octx.globalAlpha=op;
  /* Gövde */
  octx.fillStyle='rgba(79,227,193,.10)';octx.strokeStyle='rgba(79,227,193,.9)';octx.lineWidth=1.5*s;
  octx.beginPath();
  if(tam)octx.arc(x,y,R,0,Math.PI*2);
  else{octx.arc(x,y,R,Math.PI+rot,rot);octx.closePath()}
  octx.fill();octx.stroke();
  /* Taban çizgisi — ölçüm bu hatta göre yapılır */
  octx.beginPath();octx.lineWidth=1.2*s;
  octx.moveTo(x-Math.cos(rot)*R,y-Math.sin(rot)*R);
  octx.lineTo(x+Math.cos(rot)*R,y+Math.sin(rot)*R);octx.stroke();
  /* Taksimat: 1° kısa · 5° orta · 10° uzun + rakam */
  const son=tam?360:180;
  octx.fillStyle='rgba(20,60,52,.92)';octx.textAlign='center';octx.textBaseline='middle';
  octx.font=Math.max(9,R*.068).toFixed(1)+'px Manrope, sans-serif';
  /* Rakam sıklığı yarıçapa ve kadran tipine göre: tam dairede 10°'de bir
     yazmak 36 rakam demek, küçük iletkide hepsi üst üste biniyordu. */
  const rkAdim = tam ? (R>=300?20:30) : (R>=150?10:30);
  for(let a=0;a<=son;a+=1){
    if(a===son&&tam)break;
    const uzun=a%10===0, orta=a%5===0;
    if(!orta&&R<150)continue;             // küçük iletkide 1°'ler kalabalık yapmasın
    const t=rot-a*Math.PI/180;
    const ic=R-(uzun?R*.115:orta?R*.072:R*.04);
    octx.lineWidth=(uzun?1.4:orta?1.1:.8)*s;
    octx.beginPath();
    octx.moveTo(x+Math.cos(t)*ic,y+Math.sin(t)*ic);
    octx.lineTo(x+Math.cos(t)*R,y+Math.sin(t)*R);octx.stroke();
    if(uzun&&a%rkAdim===0)
      octx.fillText(a,x+Math.cos(t)*(R-R*.19),y+Math.sin(t)*(R-R*.19));
  }
  /* Merkez */
  octx.beginPath();octx.arc(x,y,3.5*s,0,7);octx.fill();
  /* AÇI OKU — imlecin taban çizgisine göre açısı */
  if(S.protRead&&hoverPt&&tool==='prot'){
    const dx=hoverPt.x-x, dy=hoverPt.y-y, L=Math.hypot(dx,dy);
    if(L>6){
      let a=(rot-Math.atan2(dy,dx))*180/Math.PI;
      a=((a%360)+360)%360;                 // 0–360
      const gos=tam?a:(a>180?360-a:a);     // yarım iletkide 0–180
      octx.globalAlpha=Math.min(1,op+.25);
      octx.strokeStyle='#FF5DAB';octx.lineWidth=1.6*s;octx.setLineDash([6*s,4*s]);
      octx.beginPath();octx.moveTo(x,y);
      octx.lineTo(x+dx/L*R,y+dy/L*R);octx.stroke();octx.setLineDash([]);
      /* Ölçülen yayı vurgula: taban çizgisinden imlece, KISA yoldan. */
      const cur=Math.atan2(dy,dx);
      let fark=cur-rot;while(fark>Math.PI)fark-=2*Math.PI;while(fark<-Math.PI)fark+=2*Math.PI;
      octx.strokeStyle='rgba(255,93,171,.85)';octx.lineWidth=3*s;
      octx.beginPath();octx.arc(x,y,R*.42,rot,rot+fark,fark<0);octx.stroke();
      hudLabel(x+dx/L*(R*.62), y+dy/L*(R*.62), gos.toFixed(1)+'°');
    }
  }
  octx.restore();
}
/* Son lazer noktasının zamanı: Canlı RGB döngüsü iz ekrandayken yeniden
   çizim yapmasın diye okunuyor (pro-neon.js). İz dizisinin DOLU olmasına
   bakmak yetmiyordu: ilk nokta eklenmeden önceki kare sızıyordu. */
function pushLaser(e){laserKick();window.__laserT=performance.now();const r=stageRect||(stageRect=stage.getBoundingClientRect());laserTrail.push({x:e.clientX-r.left,y:e.clientY-r.top,t:performance.now()})}
let laserRunning=false;
function laserKick(){if(!laserRunning){laserRunning=true;requestAnimationFrame(laserLoop)}}
function laserLoop(){
  /* Kalınlık, iz süresi ve parıltı artık üst çubuktaki lazer opsiyonlarından
     gelir; eskiden üçü de sabitti (7 px · 550 ms · her zaman parıltılı). */
  const OMR=Math.max(120,+S.laserT||550), KAL=Math.max(2,+S.laserW||7);
  const now=performance.now();laserTrail=laserTrail.filter(p=>now-p.t<OMR);
  if(laserTrail.length){
    drawOverlay();_ovlBos=false;
    octx.setTransform(DPR,0,0,DPR,0,0);octx.save();octx.lineCap='round';octx.lineJoin='round';
    const par=S.laserGlow!==false;
    for(let i=1;i<laserTrail.length;i++){const a=laserTrail[i-1],b=laserTrail[i];const age=(now-b.t)/OMR;
      octx.strokeStyle=S.laser;octx.globalAlpha=(1-age)*.85;
      octx.lineWidth=KAL*(1-age)+KAL*.28;
      octx.shadowColor=par?S.laser:'transparent';octx.shadowBlur=par?KAL*2:0;
      octx.beginPath();octx.moveTo(a.x,a.y);octx.lineTo(b.x,b.y);octx.stroke()}
    const lp=laserTrail.at(-1);
    if(lp&&now-lp.t<80){octx.globalAlpha=1;octx.fillStyle='#fff';
      octx.shadowColor=par?S.laser:'transparent';octx.shadowBlur=par?KAL*3.1:0;
      octx.beginPath();octx.arc(lp.x,lp.y,KAL*.72,0,7);octx.fill();
      octx.fillStyle=S.laser;octx.globalAlpha=.45;octx.beginPath();octx.arc(lp.x,lp.y,KAL*1.3,0,7);octx.fill()}
    octx.restore();
  }
  /* İz boşken döngü DURUR: laptopta boşuna 60 fps uyanma, fan ve pil tüketimi
     yoktu yere sürüyordu. pushLaser() yeniden başlatır. */
  if(laserTrail.length||laserOn)requestAnimationFrame(laserLoop);else laserRunning=false;
}
const spot=$('#spot');
/* PROJEKTÖR — her karede değil, yalnız yarıçap değişince yeniden kurulur.
   Eskiden moveSpot her pointermove'da #spot'un background'una tam ekran bir
   radial-gradient METNİ yazıyordu; tarayıcı bunu her karede yeniden
   ayrıştırıp tüm ekranı rasterliyordu. Ölçüm: kare süresi 16.4 → 27.0 ms,
   yani ışık tek başına +10.6 ms. Çizerken hissedilen kasma buydu.

   İlk denemem delikten 9999px'lik bir box-shadow çıkarmaktı; ölçünce
   hiçbir şey kazandırmadığı görüldü (gölgesiz 17.1 ms, gölgeli 27.5 ms).
   Çünkü sorun gradyan metni değil, deliğin her hareketinde TÜM EKRANI
   kaplayan karartmanın yeniden boyanmasıydı.

   Çözüm karartmayı parçalamak: dört büyük düz renk dikdörtgeni deliğin
   solunu, sağını, üstünü ve altını kapatır. Hiçbiri diğeriyle örtüşmez
   (örtüşse şeffaflık üst üste binip köşelerde koyu bir çerçeve çıkardı).
   Hepsi sabit boyutludur ve yalnız transform ile taşınır; düz renk
   katmanının taşınması ekran kartında neredeyse bedavadır. Deliğin
   kendi kutusu da yumuşak kenarı veren gradyanı taşır. */
let spotHole=null, spotR=-1, spotKenar=null, spotDimSon=-1;
/* Karartma rengi. %100'de TAM OPAKTIR ve bu yalnız bir görünüm tercihi
   değildir: opak bir katmanın altında kalan her şey bileştiricide tamamen
   elenir, yarı saydam olanın altındaki ise her karede yeniden harmanlanır.
   Ölçüm (yazılım rasterleyici, 1340x880): ışık kapalı 16.52 ms, %86 saydam
   26.29 ms, tam opak 16.55 ms. Yani saydamlık kareye ~10 ms ekliyordu;
   kullanıcının "ışık açılınca kasıyor" dediği şey buydu. */
/* KARARTMA YOĞUNLUĞU
   Fabrika değeri %88: dışarısı hafifçe görünür. 4.3.0'da bunu %100 yapmıştım
   çünkü opak bir katmanın altındaki her şey bileştiricide eleniyor ve kare
   süresi tabana iniyordu. Ama görüntü bozuldu: açık temada sahne tamamen
   kapanıyordu. Görünüm, kazanılan milisaniyeden önemli.

   Saydamlığı katman düzeyine (#spot{opacity}) taşımayı da denedim; ölçüm
   onu eledi — grup opaklığı ekran dışı bir ara tampon açtığı için en pahalı
   seçenek çıktı. Temiz sayfada, 1340x880, kare süresi:
     ışık kapalı 16.6 ms · renkte alfa %88 27.0 ms · katman opaklığı 37.0 ms
     · tam opak %100 17.3 ms
   Bu yüzden saydamlık RENGE yazılır ve %100 hâlâ bedava seçenek olarak
   ayarda durur. Asıl kasma düzeltmeleri (kareye tek güncelleme, çift
   çağrının kaldırılması, hareketin yalnız transform olması) yerinde. */
/* Karartma tonu artık seçilebilir: gece lacivertinin yanında saf siyah
   (sinema hissi) ve sıcak kahve (kâğıt üstünde göz yormayan) seçenekleri. */
const SPOT_TON={gece:[6,9,24],siyah:[0,0,0],sicak:[26,16,8],mor:[22,8,32]};
function spotRenk(){const a=Math.max(40,Math.min(100,+S.spotDim||88))/100;
  const t=SPOT_TON[S.spotTint||'gece']||SPOT_TON.gece;
  return a>=1?('rgb('+t.join(',')+')'):('rgba('+t.join(',')+','+a.toFixed(2)+')')}
function spotAlfa(){spot.style.opacity='';spotR=-1;if(spotOn)spotKur()}
/* ---------------------------------------------------------------------------
   TEK YÜZEY — deliğin çevresindeki çizgilerin gerçek sebebi
   ---------------------------------------------------------------------------
   Karartma uzun süre BEŞ parçadan kuruluydu: ortada degradeli bir kutu
   (#spotHole) ve onu çevreleyen dört düz renk dikdörtgeni (.spot-k). İki
   parçanın birleştiği yer, tarayıcı için iki ayrı dikdörtgenin kenarıdır ve
   aygıt pikseline oturması YUVARLAMAYA bağlıdır.

   Ekran ölçeği tam sayıyken (DPR 1 ve 2) kenarlar tam piksele düşer, boşluk
   açılmaz ve kusur görünmez — bu yüzden önceki ölçümlerim temiz çıkıyordu.
   Windows'ta yaygın olan KESİRLİ ölçekte (%125 ve %150) ise kenar yarım
   piksele düşer ve iki parçanın arasında bir aygıt pikseli genişliğinde
   boşluk kalır; o boşluktan KARARTILMAMIŞ tuval sızar. Ölçüm, sol kenarı
   kesen yatay tarama, R kanalı:
     DPR 1.00 → komşu sıçrama   3 kademe (yok)
     DPR 1.25 → komşu sıçrama   7 kademe
     DPR 1.50 → komşu sıçrama 106 kademe  (38 … 143 … 38) ← görünen çizgi
     DPR 2.00 → komşu sıçrama   3 kademe (yok)

   Bir pay ya da daha iyi bir degrade bunu çözmez: kusur rengin kendisinde
   değil, iki yüzeyin BİRLEŞME yerinde. Tek çözüm birleşme yerini ortadan
   kaldırmaktır. Artık karartma tek bir eleman: sahneyi baştan sona kaplar
   ve delik, degradenin MERKEZİ imleçle taşınarak açılır. Komşusu olmayan
   bir yüzeyde yuvarlama hatası da olamaz.

   HAREKET YİNE YALNIZ TRANSFORM
   İlk denemede tek yüzeyi sahne boyunda tutup degradenin MERKEZİNİ her
   karede yeniden yazdım. Kusur gitti ama hareket pahalılaştı, çünkü merkez
   değişince degrade baştan boyanıyor. Ölçüm (DPR 1.5, hareket hâlinde):
     beş parça (eski) ortanca 16.70 ms · p95 18.70 ms
     tek yüzey + degrade yeniden yazımı 18.50 ms · p95 32.60 ms
   Sen bir kez "ışık açılınca kasıyor" dedin; bir kusuru başkasıyla takas
   etmek olmaz.

   Bu yüzden yüzey tek KALIYOR ama degrade sabit duruyor: eleman, deliğin
   sahnenin neresinde olursa olsun sahneyi tamamen örtecek kadar büyük
   tutulur (kenarı sahnenin iki katı), degrade ortasına sabitlenir ve
   eleman translate3d ile taşınır. Degrade hiç yeniden boyanmaz, hareket
   saf bileştirme işine döner — eski kadar ucuz, ama birleşme yeri yok. */
function spotKur(){
  if(!spotHole){
    spotHole=document.createElement('div');spotHole.id='spotHole';spot.appendChild(spotHole);
    spotKenar=[];               // parça kalmadı; eski alan uyumluluk için boş
  }
  const r=(S.spot|0), rect=stageRect||stage.getBoundingClientRect();
  /* Sahnenin herhangi bir noktasına merkezlendiğinde sahneyi tamamen
     örtmesi için yarı genişliğin sahne genişliği, yarı yüksekliğin sahne
     yüksekliği kadar olması yeter. Kare bir eleman gereksiz yere büyük
     doku tutuyordu; dikdörtgen hâli aynı işi yarı alanla görüyor. */
  const yw=Math.ceil(rect.width)+2, yh=Math.ceil(rect.height)+2;
  if(spotR===r&&spotDimSon===S.spotDim&&spotYW===yw&&spotYH===yh&&spotYumSon===S.spotFeather&&spotSekSon===S.spotShape&&spotTonSon===S.spotTint)return;
  spotYumSon=S.spotFeather;spotSekSon=S.spotShape;spotTonSon=S.spotTint;
  spotR=r; spotDimSon=S.spotDim; spotYW=yw; spotYH=yh;
  spotHole.style.width=(yw*2)+'px'; spotHole.style.height=(yh*2)+'px';
  /* Kenar yumuşaklığı artık ayarlanabilir (eskiden sabit 26 px). */
  const YUM=Math.max(0,+S.spotFeather==null?26:+S.spotFeather);
  /* ŞEKİL — daire tek seçenek değil.
     "Bant" yatay bir şerit açar: bir satır metni ya da bir tablo satırını
     vurgulamak için daireden çok daha kullanışlıdır. Elips geniş bir
     bölgeyi, "sütun" dikey bir kolonu öne çıkarır.
     Elips biçimli degradede duraklar YÜZDEdir (iki yarıçapa birden
     oranlanır); daire için piksel duraklar korunur. */
  const SEK=S.spotShape||'daire';
  if(SEK==='daire'){
    spotHole.style.backgroundImage='radial-gradient(circle at '+yw+'px '+yh+
      'px, transparent 0 '+Math.max(0,r-2)+'px, '+spotRenk()+' '+(r+YUM)+'px)';
  }else{
    const k={elips:[1.75,1],bant:[4.6,.40],sutun:[.40,4.6]}[SEK]||[1.75,1];
    const rx=Math.max(14,r*k[0]), ry=Math.max(14,r*k[1]);
    const ic=Math.max(0,Math.min(96,(1-YUM/(rx+YUM))*100));
    spotHole.style.backgroundImage='radial-gradient('+(rx+YUM).toFixed(0)+'px '+
      (ry+YUM).toFixed(0)+'px at '+yw+'px '+yh+'px, transparent 0 '+
      ic.toFixed(1)+'%, '+spotRenk()+' 100%)';
  }
}
let spotYW=-1, spotYH=-1, spotYumSon=-1, spotSekSon='', spotTonSon='';
function spotTasi(x,y){
  if(!spotHole||spotYW<0)return;
  spotHole.style.transform='translate3d('+(Math.round(x)-spotYW)+'px,'+
    (Math.round(y)-spotYH)+'px,0)';
}
/* Kalem saniyede 120–240 olay üretir, ekran 60 kare gösterir. Işık her
   olayda güncellenince ekranın göremeyeceği 2–3 kat fazla iş yapılıyordu.
   Artık son konum saklanır ve kareye yalnız BİR kez uygulanır. */
let spotBek=0, spotX=0, spotY=0;
function spotUygula(){spotBek=0;spotKur();spotTasi(spotX,spotY);
  /* Spot ışığının son hareket zamanı: Canlı RGB döngüsü bu sırada
     yeniden çizim yapmasın diye okunuyor (pro-neon.js). */
  window.__spotT=performance.now()}
function moveSpot(e){const r=stageRect||(stageRect=stage.getBoundingClientRect());
  spotX=e.clientX-r.left; spotY=e.clientY-r.top;
  if(!spotBek)spotBek=requestAnimationFrame(spotUygula)}
function toggleSpot(on){spotOn=on??!spotOn;spot.style.display=spotOn?'block':'none';
  /* Açılış da bir hareket sayılır: ilk pointermove gelene kadar geçen
     karede Canlı RGB bir tur ilerliyordu. */
  window.__spotT=performance.now();
  if(spotOn){const r=stage.getBoundingClientRect();spotKur();spotAlfa();spotTasi(r.width/2,r.height/2)}
  markRail()}
/* moveSpot yukarıdaki ana pointermove dalında zaten çağrılıyor; burada
   ikinci kez çağırmak aynı işi iki katına çıkarıyordu. Yalnız araç spot
   DEĞİLKEN (sunum sırasında kalemle çizerken) gerekir. */
stage.addEventListener('pointermove',e=>{if(spotOn&&tool!=='spot')moveSpot(e);if(presenting)armFade()});

/* tekerlek: normalde kaydır · Ctrl ile yakınlaş · sunumda sayfa çevir */
let wheelAcc=0,wheelLock=0;
/* SAYFA YAKINLAŞTIRMASINI TAMAMEN KAPAT
   Dokunmatik yüzeyde iki parmak sıkıştırma (ve Ctrl+tekerlek) tarayıcının
   SAYFA yakınlaştırmasını tetikliyordu. Tuvalin kendi yakınlaştırması bunu
   zaten ele alıyor; ama fare araç rayının, üst panelin ya da yan panelin
   üstündeyken olayı kimse yakalamıyordu ve bütün arayüz — araç simgeleri
   dahil — büyüyordu. Simgeler hiçbir koşulda büyümemeli: yakınlaştırma
   yalnızca çalışma alanına aittir. */
window.addEventListener('wheel',e=>{
  if(!e.ctrlKey)return;
  if(stage&&stage.contains(e.target))return;      // tuvalin kendi işleyicisi devrede
  e.preventDefault();
},{passive:false,capture:true});
window.addEventListener('keydown',e=>{
  if(!(e.ctrlKey||e.metaKey))return;
  if(e.key==='+'||e.key==='-'||e.key==='='||e.key==='_')e.preventDefault();
},{capture:true});
/* Jest olayları (bazı yüzeylerde tekerlek yerine bunlar gelir) */
for(const ev of ['gesturestart','gesturechange','gestureend'])
  window.addEventListener(ev,e=>e.preventDefault(),{passive:false,capture:true});

stage.addEventListener('wheel',e=>{
  e.preventDefault();
  if(spotOn&&!e.ctrlKey){S.spot=clamp(S.spot-Math.sign(e.deltaY)*14,60,420);moveSpot(e);return}
  if(e.ctrlKey){const r=stageRect||(stageRect=stage.getBoundingClientRect());setZoom(view.s*(e.deltaY<0?1.09:1/1.09),e.clientX-r.left,e.clientY-r.top);return}
  if(presenting&&S.wheelPage&&doc.pages.length>1){
    const now=performance.now();if(now<wheelLock)return;
    wheelAcc+=e.deltaY;
    if(Math.abs(wheelAcc)>80){gotoPage(cur+(wheelAcc>0?1:-1));wheelAcc=0;wheelLock=now+380}
    return;
  }
  view.x-=e.shiftKey?e.deltaY:e.deltaX;view.y-=e.shiftKey?0:e.deltaY;requestBakis();
},{passive:false});

/* ============================================================
   METİN, ÇIKARTMA, GRAFİK
============================================================ */
const textEdit=$('#textEdit');let editingObj=null,textPos=null,textOpenT=0;
let _metinIlk='';
function openTextEditor(pt,obj){
  editingObj=_duzO=obj||null;textPos=pt;textOpenT=performance.now();if(obj)redraw();
  const off=curOff();
  const size=obj?obj.size:DEF.text;
  textEdit.value=obj?obj.text:'';_metinIlk=textEdit.value;
  textEdit.style.display='block';
  textEdit.style.left=((pt.x+off.x)*view.s+view.x)+'px';
  textEdit.style.top=((pt.y+off.y)*view.s+view.y-4)+'px';
  textEdit.style.font=textFontCSS(size,view.s,obj?obj.font:textFont);
  textEdit.style.textAlign=obj?(obj.align||'left'):textAlign;
  textEdit.style.color=obj?obj.color:penColor;
  /* KUTU YOK — SAYFAYA YAZILIR
     Burada maxWidth '60ch' ve minWidth 180px veriliyordu: yazı 60 karakterde
     kendiliğinden alt satıra kaydırılıyor, tek harf yazsan bile geniş bir
     dikdörtgen çiziliyordu. Dahası kaydedilen metin yalnız senin bastığın
     Enter'larda bölünür (drawText, text.split('\n')), yani düzenleyicide
     gördüğün sarma sonuca HİÇ yansımıyordu — iki görüntü birbirini
     tutmuyordu.
     Artık kaydırma kapalı (wrap=off): satır yalnız Enter ile iner, kutu
     yazdıkça hem ene hem boya içeriğine göre büyür ve metni sarmalar.
     Böylece ekranda gördüğün ile sayfaya düşen birebir aynı. */
  /* v4.10.1 — SINIRSIZ TEK SATIR OLMAZ
     wrap=off ile satır sonsuza kadar uzuyordu. Kutuyu görünür tutmak için
     görünümü kaydırmak da çözüm değilmiş: uzun bir satırda ekran yazıyla
     birlikte kayıyor, yazının BAŞI görünmez oluyordu — kullanıcının
     bildirdiği "kayar ekranda olmuyor" durumu buydu.
     Doğru sınır dar bir kutu (eski 60ch) değil, ÇALIŞMA ALANININ KENDİSİ:
     metin ekranın kenarına gelince alt satıra geçer. Enter'la istediğin
     yerde satır inmeye devam eder; tek değişen, ekran dışına taşmaması.
     Kayda giren metin de aynı noktalardan bölünür (bkz. metinSar), yani
     gördüğünle kaydedilen birebir aynı kalır. */
  textEdit.wrap='soft';
  textEdit.style.whiteSpace='pre-wrap';
  textEdit.style.overflowWrap='anywhere';
  textEdit.style.maxWidth=metinEnSinir()+'px';
  textEdit.style.resize='none';
  textEdit.style.minWidth=Math.max(14,size*view.s*.75)+'px';
  textEdit.style.width='auto';textEdit.style.height=(size*view.s*1.6)+'px';
  setTimeout(()=>{textEditOlc();textEditGorunur()},0);
  syncTextEditPos();
  setTimeout(()=>textEdit.focus(),0);
}
/* METİN KUTUSU TUVALLE BİRLİKTE HAREKET EDER
   Kutu ekran koordinatına sabitlenmişti: yazarken tekerlekle kaydırınca ya da
   yakınlaştırınca tuval kayıyor, kutu ekranda duruyor ve yazı bambaşka bir
   yere düşüyordu. Artık her yeniden çizimde konumu tazelenir. */
function syncTextEditPos(){
  if(!textEdit||textEdit.style.display!=='block'||!textPos)return;
  const off=curOff();
  textEdit.style.left=((textPos.x+off.x)*view.s+view.x)+'px';
  textEdit.style.top=((textPos.y+off.y)*view.s+view.y-4)+'px';
  const size=editingObj?editingObj.size:DEF.text;
  textEdit.style.font=textFontCSS(size,view.s,editingObj?editingObj.font:textFont);
  textEdit.style.minWidth=Math.max(14,size*view.s*.75)+'px';
  if(typeof textEditOlc==='function')textEditOlc();   // yazı tipi ölçeği değişti → kutu yeniden ölçülsün
}
window.syncTextEditPos=syncTextEditPos;
/* Kutu içeriğe göre İKİ YÖNDE birden büyür. Kaydırma kapalı olduğu için
   uzun bir satır yatay kaydırma çubuğunun arkasında kalırdı; genişlik her
   tuş vuruşunda scrollWidth'e çekilerek metin hep görünür tutulur. */
function textEditOlc(){
  if(!textEdit||textEdit.style.display!=='block')return;
  /* GENİŞLİK TUVALLE ÖLÇÜLÜR, DOM'LA DEĞİL.
     Önce 'width=0' verip scrollWidth okumak sarma AÇIKKEN işe yaramıyor:
     sıfır genişlikte tarayıcı her kelimeyi (hatta her harfi) alt satıra
     atıyor ve scrollWidth tek harfin genişliği çıkıyordu — kutu bir harf
     enine iniyordu. Metnin doğal genişliğini, çizimde kullanılan aynı
     yazı tipiyle tuvalden ölçüyoruz; kutu bunun ile çalışma alanı sınırı
     arasında, hangisi küçükse ona oturur. */
  const sinir=metinEnSinir();
  const size=editingObj?editingObj.size:DEF.text;
  const font=editingObj?editingObj.font:textFont;
  const dogal=textOlc({text:(textEdit.value||' '),size:size,font:font})*view.s;
  textEdit.style.width=Math.max(14,Math.min(sinir,Math.ceil(dogal)+8))+'px';
  textEdit.style.height='0px';  textEdit.style.height=(textEdit.scrollHeight)+'px';
}
/* KUTU HER ZAMAN GÖRÜNÜR ALANDA KALIR
   Kutu içeriğe göre büyüdüğü için, ekranın sağına yakın başlanan bir metin
   yazdıkça çalışma alanının dışına taşıyordu: yazının devamı ekranda hiç
   görünmüyordu (ölçüldü: sahnenin 139 px dışına çıkıyordu). Sonsuz tahtada
   bu özellikle can sıkıcı, çünkü orada "sayfa sonu" diye bir şey yok.
   Çözüm her metin düzenleyicisinin yaptığı şey: imleci görünür tutmak için
   görünümü EN AZ miktarda kaydırmak. Kutu alandan genişse sol kenara
   hizalanır, yani yazının başı kaybolmaz. */
function textEditGorunur(){
  try{
    if(!textEdit||textEdit.style.display!=='block'||!textPos)return;
    const r=stage.getBoundingClientRect(), ins=viewInset();
    const q=textEdit.getBoundingClientRect();
    const pay=14;
    const sol=r.left+ins.l+pay, sag=r.right-ins.r-pay;
    const ust=r.top+ins.t+pay, alt=r.bottom-pay;
    let dx=0,dy=0;
    if(q.right>sag)dx=sag-q.right;
    if(q.left+dx<sol)dx=sol-q.left;      // kutu alandan genişse: başı göster
    /* Kutu alandan UZUNSA üst ve alt aynı anda sağlanamaz. Öncelik ALT
       kenarda: imleç orada, yani yazdığın yer görünür kalmalı. Kutu sığıyorsa
       üst kenar da içeri çekilir. */
    if(q.bottom>alt)dy=alt-q.bottom;
    if(q.height<=(alt-ust)&&q.top+dy<ust)dy=ust-q.top;
    if(Math.abs(dx)<0.5&&Math.abs(dy)<0.5)return;
    view.x+=dx; view.y+=dy;
    const off=curOff();
    textEdit.style.left=((textPos.x+off.x)*view.s+view.x)+'px';
    textEdit.style.top=((textPos.y+off.y)*view.s+view.y-4)+'px';
    redraw();
  }catch(_){}
}
window.textEditGorunur=textEditGorunur;
window.textEditOlc=textEditOlc;
textEdit.addEventListener('input',()=>{textEditOlc();textEditGorunur()});
function commitText(){
  if(textEdit.style.display==='none'||textEdit.style.display==='')return;
  const val=textEdit.value.trim();textEdit.style.display='none';_duzO=null;
  /* Kayda giren metin, düzenleyicide göründüğü yerlerden bölünür: sınır
     ekran biriminde hesaplanıp belge birimine çevrilir (görünüm ölçeği).
     Böylece ekranda gördüğün satır düzeni sayfaya aynen düşer ve metin
     hiçbir zaman çalışma alanının dışına taşmaz. */
  const _enB=metinEnSinir()/Math.max(.05,view.s);
  const _sar=t=>metinSar(t,{size:(editingObj?editingObj.size:DEF.text),
    font:(editingObj?editingObj.font:textFont)},_enB);
  if(editingObj){const eo=editingObj;
    if(!val){snapshot();for(const l of page().layers)l.objects=l.objects.filter(o=>o!==eo);selection=selection.filter(o=>o!==eo);renderSelInfo()}
    else if(textEdit.value!==_metinIlk){snapshotDeep();eo.text=_sar(textEdit.value);delete eo.sil;eo._bb=null}
    editingObj=null}
  else if(val){snapshot();layer().objects.push({type:'text',x:textPos.x,y:textPos.y,text:_sar(textEdit.value),
    size:DEF.text,color:penColor,opacity:penOp,font:textFont,align:textAlign})}
  if(val)memStore(val);memHide();
  redraw();
}
textEdit.addEventListener('keydown',e=>{if(e.key==='Escape'){textEdit.style.display='none';editingObj=_duzO=null;redraw()}if(e.key==='Enter'&&e.ctrlKey)commitText();e.stopPropagation()});
textEdit.addEventListener('blur',()=>{
  if(performance.now()-textOpenT<250){setTimeout(()=>{if(textEdit.style.display==='block')textEdit.focus()},0);return}
  commitText()});
/* Metin düzenlenince silme maskesi kalkar: harfler değiştiği için eski
   maske artık başka yerleri keserdi. */
function editTextObj(o){openTextEditor({x:o.x,y:o.y},o)}
function stampSticker(pt){
  if(!activeSticker)return toast.uyar('Önce panelden bir çıkartma seç');
  snapshot();
  if(activeSticker.emoji)layer().objects.push({type:'text',x:pt.x-28,y:pt.y-28,text:activeSticker.emoji,size:56,color:'#000',opacity:1});
  else{const im=new Image();im.src=activeSticker.src;const o={type:'image',x:pt.x-60,y:pt.y-60,w:120,h:120,rot:0,src:activeSticker.src,_img:im,opacity:1};im.onload=()=>{o.h=120*im.height/im.width;redraw()};layer().objects.push(o)}
  redraw();
}
/* ---------- çift tıkla metin düzenle ---------- */
stage.addEventListener('dblclick',e=>{
  /* Çift tık YALNIZCA mevcut bir metni düzenler.
     Boş alana çift tık hiçbir şey yapmaz: ne metin kutusu açar, ne kalem değiştirir
     (hızlı yazarken istem dışı Fosforlu'ya geçiş sorunu bu yüzden kaldırıldı). */
  const pt=localPt(e);const hit=topHit(pt);
  if(hit&&hit.type==='text')editTextObj(hit);
});

/* ============================================================
   ŞEKİL KÜTÜPHANESİ — matematiksel şekiller & figürler
============================================================ */
function cPts(cx,cy,rx,ry,t0=0,t1=Math.PI*2,n=48){const a=[];for(let i=0;i<=n;i++){const t=t0+(t1-t0)*i/n;a.push([cx+Math.cos(t)*rx,cy+Math.sin(t)*ry])}return a}
function nPoly(n,rot=-Math.PI/2){const a=[];for(let i=0;i<=n;i++){const t=rot+i/n*Math.PI*2;a.push([50+Math.cos(t)*42,52+Math.sin(t)*42])}return a}
function fxPts(f,x0,x1,n=64){const a=[];for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n;a.push([x,f(x)])}return a}
const SHAPES=[
 ['Kare',[[[12,12],[88,12],[88,88],[12,88],[12,12]]]],
 ['Dikdörtgen',[[[6,26],[94,26],[94,74],[6,74],[6,26]]]],
 ['Daire',[cPts(50,50,40,40)]],
 ['Elips',[cPts(50,50,44,27)]],
 ['Üçgen',[[[50,10],[90,86],[10,86],[50,10]]]],
 ['Dik Üçgen',[[[16,12],[16,86],[88,86],[16,12]],[[16,72],[30,72],[30,86]]]],
 ['Beşgen',[nPoly(5)]],
 ['Altıgen',[nPoly(6)]],
 ['Sekizgen',[nPoly(8,Math.PI/8)]],
 ['Yıldız',[(()=>{const a=[];for(let i=0;i<=10;i++){const t=-Math.PI/2+i/10*Math.PI*2,r=i%2?18:44;a.push([50+Math.cos(t)*r,52+Math.sin(t)*r])}return a})()]],
 ['Eşkenar Dörtgen',[[[50,8],[88,50],[50,92],[12,50],[50,8]]]],
 ['Yamuk',[[[26,26],[74,26],[94,76],[6,76],[26,26]]]],
 ['Paralelkenar',[[[26,28],[94,28],[74,74],[6,74],[26,28]]]],
 ['Yarım Daire',[cPts(50,62,40,40,Math.PI,Math.PI*2),[[10,62],[90,62]]]],
 ['Daire Dilimi',[[[50,58],...cPts(50,58,40,40,-2.35,-0.55),[50,58]]]],
 ['Venn',[cPts(37,50,27,27),cPts(63,50,27,27)]],
 ['Ok',[[[8,50],[82,50]],[[64,32],[84,50],[64,68]]]],
 ['Çift Ok',[[[18,50],[82,50]],[[64,32],[84,50],[64,68]],[[36,32],[16,50],[36,68]]]],
 ['Açı',[[[10,84],[92,84]],[[10,84],[74,20]],cPts(10,84,24,24,-0.72,0)]],
 ['Dik Açı',[[[16,12],[16,86]],[[16,86],[90,86]],[[16,70],[32,70],[32,86]]]],
 ['Koordinat',[[[50,6],[50,94]],[[6,50],[94,50]],[[46,12],[50,6],[54,12]],[[88,46],[94,50],[88,54]]]],
 ['Sayı Doğrusu',[[[4,50],[96,50]],[[10,44],[4,50],[10,56]],[[90,44],[96,50],[90,56]],...[20,32,44,56,68,80].map(x=>[[x,44],[x,56]])]],
 ['Parabol',[fxPts(x=>88-((x-50)*(x-50))/23,12,88)]],
 ['Sinüs',[fxPts(x=>50-26*Math.sin((x-5)/90*Math.PI*3),5,95,90),[[5,50],[95,50]]]],
 ['Mutlak Değer',[[[14,18],[50,86],[86,18]]]],
 ['Kesişen Doğrular',[[[8,18],[92,82]],[[8,82],[92,18]]]],
 ['Çember + r',[cPts(50,50,38,38),[[50,50],[88,50]],cPts(50,50,2,2)]],
 ['Tablo',[[[8,20],[92,20],[92,80],[8,80],[8,20]],[[8,40],[92,40]],[[8,60],[92,60]],[[36,20],[36,80]],[[64,20],[64,80]]]],
 ['Küp',[[[20,38],[70,38],[70,88],[20,88],[20,38]],[[20,38],[38,20],[88,20],[70,38]],[[88,20],[88,70],[70,88]]]],
 ['Silindir',[cPts(50,24,32,11),[[18,24],[18,76]],[[82,24],[82,76]],cPts(50,76,32,11,0,Math.PI)]],
 ['Koni',[[[50,12],[80,78]],[[50,12],[20,78]],cPts(50,78,30,10)]],
 ['Piramit',[[[50,88],[14,68],[50,56],[86,68],[50,88]],[[50,12],[14,68]],[[50,12],[86,68]],[[50,12],[50,88]]]],
 ['Doğru Parçası',[[[12,50],[88,50]],cPts(12,50,3,3),cPts(88,50,3,3)]],
 ['Işın',[[[12,50],[84,50]],cPts(12,50,3,3),[[68,36],[86,50],[68,64]]]],
 ['Yedigen',[nPoly(7)]],
 ['Ongen',[nPoly(10)]],
 ['Altı Köşeli Yıldız',[nPoly(3),nPoly(3,Math.PI/2)]],
 ['Yay',[cPts(50,72,42,42,Math.PI+0.5,Math.PI*2-0.5),cPts(50+Math.cos(Math.PI+0.5)*42,72+Math.sin(Math.PI+0.5)*42,2.5,2.5),cPts(50+Math.cos(-0.5)*42,72+Math.sin(-0.5)*42,2.5,2.5)]],
 ['Kiriş',[cPts(50,50,38,38),[[22,24],[85,62]]]],
 ['Teğet',[cPts(50,58,32,32),[[8,26],[92,26]]]],
 ['Merkez Açı',[cPts(50,52,38,38),[[50,52],[86,38]],[[50,52],[70,86]],cPts(50,52,16,16,-0.37,1.04)]],
 ['Küre',[cPts(50,50,38,38),cPts(50,50,38,13),cPts(50,50,13,38)]],
 ['Dikdörtgen Prizma',[[[12,40],[64,40],[64,88],[12,88],[12,40]],[[12,40],[32,22],[84,22],[64,40]],[[84,22],[84,70],[64,88]]]],
 ['Hiperbol',[fxPts(x=>50-350/(x-50),58,92),fxPts(x=>50-350/(x-50),8,42),[[50,6],[50,94]],[[6,50],[94,50]]]],
 ['Üstel Eğri',[fxPts(x=>92-2.2*Math.exp((x-10)/24),10,88),[[10,92],[92,92]],[[10,8],[10,92]]]],
 ['Logaritma',[fxPts(x=>62-17*Math.log((x-8)/6),16,92),[[10,8],[10,92]],[[6,62],[94,62]]]],
 ['Kosinüs',[fxPts(x=>50-26*Math.cos((x-5)/90*Math.PI*3),5,95,90),[[5,50],[95,50]]]],
 ['Pasta Grafiği',[cPts(50,52,38,38),[[50,52],[88,52]],[[50,52],[50,14]],[[50,52],[24,80]]]],
 ['Sütun Grafiği',[[[12,10],[12,88]],[[12,88],[92,88]],[[22,88],[22,58],[36,58],[36,88]],[[44,88],[44,34],[58,34],[58,88]],[[66,88],[66,48],[80,48],[80,88]]]],
 ['Çizgi Grafiği',[[[12,10],[12,88]],[[12,88],[92,88]],[[16,74],[36,50],[54,62],[72,28],[90,40]],cPts(36,50,2.5,2.5),cPts(54,62,2.5,2.5),cPts(72,28,2.5,2.5)]],
 ['Kalp',[(()=>{const a=[];for(let i=0;i<=60;i++){const t=i/60*Math.PI*2;a.push([50+2.4*16*Math.pow(Math.sin(t),3),46-2.4*(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))])}return a})()]],
];
const SYMBOLS=['π','θ','α','β','Δ','∑','√','∞','∠','≈','≠','≤','≥','±','°','⊥','∥','∈','∅','∫','x²','½','⇒','⇔'];
function polysToPath(polys){return polys.map(pl=>'M'+pl.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')).join(' ')}
let shapeBuilt=false;
function buildShapePop(){if(shapeBuilt)return;shapeBuilt=true;
  const g=$('#shapeGrid');
  SHAPES.forEach(([name,polys])=>{const b=document.createElement('button');b.className='shp';b.title=name;
    b.innerHTML=`<svg width="30" height="30" viewBox="0 0 100 100"><path d="${polysToPath(polys)}" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    b.addEventListener('click',()=>{insertShape(polys);$('#shapePop').classList.remove('on')});
    g.appendChild(b)});
  const s=$('#symGrid');
  SYMBOLS.forEach(ch=>{const b=document.createElement('button');b.className='sym';b.textContent=ch;
    b.addEventListener('click',()=>{insertSymbol(ch);$('#shapePop').classList.remove('on')});
    s.appendChild(b)});
}
function toggleShapePop(anchor){buildShapePop();const p=$('#shapePop');
  if(p.classList.contains('on')){p.classList.remove('on');return}
  const r=(anchor||$('.rtool[data-t="shapes"]')).getBoundingClientRect();
  p.style.left=(document.body.classList.contains('present')?70:(r.right+12))+'px';
  p.style.top=clamp(r.top-40,12,Math.max(12,innerHeight-420))+'px';
  p.classList.add('on');
  /* Konum, panelin GERÇEK ölçüsüne göre yeniden kurulur. Eskiden yükseklik
     420 px varsayılıyordu; panel 540 px'e kadar çıkabildiği için alt kenardan
     taşıyor ve içeriği görmek için kaydırmak gerekiyordu. */
  requestAnimationFrame(()=>{
    if(!p.classList.contains('on'))return;
    const M=12,w=p.offsetWidth,h=p.offsetHeight;
    let left=document.body.classList.contains('present')?70:(r.right+12);
    if(left+w>innerWidth-M)left=Math.max(M,r.left-w-12);   // sığmıyorsa rayın SOLUNA
    if(left+w>innerWidth-M)left=Math.max(M,innerWidth-w-M);
    let top=r.top-40;
    if(top+h>innerHeight-M)top=innerHeight-h-M;
    if(top<M)top=M;
    p.style.left=Math.round(left)+'px';p.style.top=Math.round(top)+'px';
  });
}
document.addEventListener('pointerdown',e=>{const p=$('#shapePop');
  if(p.classList.contains('on')&&!p.contains(e.target)&&!e.target.closest('.rtool[data-t="shapes"]'))p.classList.remove('on')});
function viewCenterLocal(){const r=stage.getBoundingClientRect(),off=curOff();
  return{x:(r.width/2-view.x)/view.s-off.x,y:(r.height/2-view.y)/view.s-off.y}}
function insertShape(polys){
  if(!yazilabilir())return;snapshot();const c=viewCenterLocal(),K=2.2;
  const children=polys.map(pl=>({type:'stroke',tool:'ball',straight:true,color:penColor,size:kalemBoy(clamp(penSize,2,6)),opacity:1,
    points:pl.map(([x,y])=>({x:c.x+(x-50)*K,y:c.y+(y-50)*K,p:.5}))}));
  const g={type:'group',children,opacity:1};
  layer().objects.push(g);selection=[g];setTool('select');redraw();renderSelInfo();
}
function insertSymbol(ch){
  if(!yazilabilir())return;snapshot();const c=viewCenterLocal();
  const o={type:'text',x:c.x-24,y:c.y-34,text:ch,size:64,color:penColor,opacity:1};
  layer().objects.push(o);selection=[o];setTool('select');redraw();renderSelInfo();
}

/* ============================================================
   TAHTAYI TEMİZLE
============================================================ */
function wipeBoard(){
  const p=page();if(!p.layers.some(l=>l.objects.length))return toast('Tahta zaten temiz ✨');
  snapshot();
  p.layers.forEach(l=>{if(!l.locked)l.objects=[]});
  if(window.GIZLI)GIZLI.silindi();selection=[];redraw();renderSelInfo();
  toast('Tahta temizlendi — Ctrl+Z ile geri alabilirsin');
}

/* ============================================================
   ÇÖZÜM MODU — soruyu çerçevele, boş alanda çöz, iz bırakma
============================================================ */
function solveClick(){
  if(scratch){exitScratch();return}
  if(presenting){toast('Önce sunum modundan çık');return}
  setTool('solve');
  toast('Soruyu sürükleyerek çerçeve içine al — çözüm alanına taşınacak');
}
function capturePageRegion(pg,x0,y0,w,h){
  // Soru büyük gösterileceği için yakalama çözünürlüğü bölge genişliğine göre artar (keskin görüntü)
  const k=clamp(1000/Math.max(w,1),2,4),c=document.createElement('canvas');c.width=Math.max(2,Math.round(w*k));c.height=Math.max(2,Math.round(h*k));
  const g=c.getContext('2d');g.imageSmoothingQuality='high';g.scale(k,k);g.translate(-x0,-y0);
  g.fillStyle=kagitRengi();g.fillRect(x0,y0,w,h);
  if(pg.bgImg&&pg.bgImg.complete)drawPageBg(g,pg,pg.w,pg.h);
  paperPattern(g,pg.paper,x0,y0,x0+w,y0+h);
  for(const l of pg.layers){if(!l.visible)continue;g.save();g.globalAlpha=l.opacity;for(const o of cizimSirasi(l))drawObj(g,o);g.restore()}
  return c.toDataURL('image/png');
}
function finishSolve(){
  const d=solveDraft;solveDraft=null;drawOverlay();
  if(!d)return;
  const x0=Math.min(d.a.x,d.b.x),y0=Math.min(d.a.y,d.b.y),w=Math.abs(d.b.x-d.a.x),h=Math.abs(d.b.y-d.a.y);
  if(w<30||h<30){toast('Çerçeve çok küçük — soruyu kapsayacak şekilde sürükle');return}
  enterScratch(x0,y0,w,h);
}
function enterScratch(x0,y0,w,h){
  const pg=page();
  const url=capturePageRegion(pg,x0,y0,w,h);
  /* Referans düzen: soru SOL ÜSTTE kenar payıyla durur —
     YATAY kesit genişlik ağırlıklı, KARE/DİKEY kesit yükseklik ağırlıklı büyür.
     Kalan tüm sonsuz alan çözüm alanıdır. */
  const r=stageRect||stage.getBoundingClientRect();
  const m=Math.round(Math.min(r.width,r.height)*.08);
  const land=w/h>=1.15;
  let dispW,dispH;
  if(land){dispW=r.width*.54;dispH=dispW*h/w;
    if(dispH>r.height*.78){dispH=r.height*.78;dispW=dispH*w/h}}
  else{dispH=r.height*.78;dispW=dispH*w/h;
    if(dispW>r.width*.54){dispW=r.width*.54;dispH=dispW*h/w}}
  const qLayer=newLayer('Soru');qLayer.locked=true;
  const sLayer=newLayer('Çözüm');
  const im=new Image();im.onload=redraw;im.src=url;
  qLayer.objects.push(
    {type:'image',x:0,y:0,w:dispW,h:dispH,rot:0,src:url,_img:im,opacity:1}
  );
  const sp={id:uid(),name:'Çözüm',paper:'plain',bookmark:false,infinite:true,bg:null,bgImg:null,w:1000,h:1414,layers:[qLayer,sLayer],_undo:[],_redo:[]};
  scratch={page:sp,backView:{...view},backLayer:curLayerId,backTool:tool};
  curLayerId=sLayer.id;selection=[];
  document.body.classList.add('scratch');if(document.body.classList.contains('side-open'))$('#sideBtn').click();
  setTool('smart');
  view={x:m,y:m,s:1};
  $('#zoomLbl').textContent='100%';
  updUndoBtns();renderLayers();redraw();
  toast(land?'Soru üstte — altı ve sağı çözüm alanın':'Soru solda — sağdaki tüm alan çözüm alanın');
}
function exitScratch(){
  if(!scratch)return;
  const solved=scratch.page,kim=scratch;
  view=scratch.backView;curLayerId=scratch.backLayer;
  scratch=null;solveDraft=null;selection=[];
  document.body.classList.remove('scratch');
  setTool('smart');
  fixLayer();updUndoBtns();renderLayers();markPages();updCornerPg();
  $('#zoomLbl').textContent=Math.round(view.s*100)+'%';
  redraw();
  saveSolveToLibrary(solved,kim);
}
/* Çözüm modundan çıkarken çözülen soruyu kütüphaneye kaydet.
   Küçük resim, çözümün gerçek sınırlarından (bbox) yakalanır. */
let cozumYazim=Promise.resolve();
function saveSolveToLibrary(sp,kim){
  kim=kim||{};
  const yaz=u=>cozumYazim=cozumYazim.then(()=>LIB.saveExternal(kim.baslik,[sp],'solve',kim.sid,u)).then(()=>done()).catch(e=>{console.warn('çözüm kaydı:',e);toast.kritik('Çözüm kaydedilemedi. Diskte yer kalmamış olabilir.')});
  const done=()=>toast('Çözüm kütüphaneye kaydedildi ✓');
  try{
    if(localStorage.getItem('notis_solve_save')==='0')return;   // opsiyonel: kapatılabilir
    if(!sp||!sp.layers||!sp.layers.some(l=>l.objects&&l.objects.length))return;
    let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
    for(const l of sp.layers)for(const o of l.objects){
      const b=bboxOf(o);if(!b)continue;
      x0=Math.min(x0,b.x0);y0=Math.min(y0,b.y0);x1=Math.max(x1,b.x1);y1=Math.max(y1,b.y1)}
    if(!isFinite(x0)){x0=0;y0=0;x1=sp.w;y1=sp.h}
    const pad=28;x0-=pad;y0-=pad;x1+=pad;y1+=pad;
    const w=Math.max(8,x1-x0),h=Math.max(8,y1-y0);
    /* Alan açıkken yapılan ara kayıtlar aynı kaydın üstüne yazılır */
    if(!kim.sid){kim.sid=uid();kim.baslik='Çözüm · '+new Date().toLocaleString('tr-TR',
      {day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}
    const iz=JSON.stringify([sp.layers],jsonSafe).length+':'+sp.layers.reduce((n,l)=>n+l.objects.length,0);
    if(scratch&&kim.iz===iz)return cozumYazim;kim.iz=iz;
    let url='';try{url=capturePageRegion(sp,x0,y0,w,h)}catch(e){}
    if(!url)return yaz();
    const tw=220,th=Math.max(80,Math.min(300,Math.round(tw*h/w)));
    const c=document.createElement('canvas');c.width=tw;c.height=th;
    const g=c.getContext('2d');g.fillStyle=kagitRengi();g.fillRect(0,0,tw,th);
    const im=new Image();
    return new Promise(r=>{
      im.onload=()=>{try{g.drawImage(im,0,0,tw,th)}catch(e){}r(yaz(c.toDataURL('image/jpeg',.72)))};
      im.onerror=()=>r(yaz());im.src=url});
  }catch(e){console.warn('çözüm kaydı:',e)}
  return cozumYazim;
}
$('#scBack').addEventListener('click',exitScratch);
$('#scWipe').addEventListener('click',()=>{if(!scratch)return;
  snapshot();scratch.page.layers.forEach(l=>{if(!l.locked)l.objects=[]});selection=[];redraw()});


/* ============================================================
   ARAÇ RAYI
============================================================ */
/* ============================================================
   İKİ TONLU SİMGE AİLESİ
   Her simge: beyaz/currentColor ince çizgi + küçük AMBER vurgu.
   Vurgu rengi --ic-acc'ten gelir; böylece aynı tablo araç rayında,
   hareket halkasında ve panellerde doğru renkle çizilir.
   Beş kalem aynı eksende, aynı uzunlukta, tek bir üreteçten çıktı:
   ayrım siluet seviyesinde — 18 px'te bile birbirine karışmazlar.
   Alanlar:  w = beyaz çizgi · aD/aD2 = amber çizgi · aF/aF2 = amber dolgu
============================================================ */
const ICON={
 select:{w:'M7 4.6 17.2 22.4l2.2-7.4 7.4-2.2z',aD:'M23.5 20v7M20 23.5h7'},
 pan:{w:'M24 14.7V8a2.7 2.7 0 0 0-5.3 0v6.7m0-4.7V5.3a2.7 2.7 0 0 0-5.3 0v9.4M13.3 14V8a2.7 2.7 0 0 0-5.3 0v10.7M24 10.7a2.7 2.7 0 1 1 5.3 0v8a10.7 10.7 0 0 1-10.7 10.7h-2.7c-3.7 0-6-1.1-8-3.1l-4.8-4.8a2.7 2.7 0 0 1 3.8-3.8l3.4 3.4'},
 smart:{w:'M5 27 L11.05 23.99 L23.96 11.08 A2.15 2.15 0 0 1 20.92 8.04 L8.01 20.95 Z M8.01 20.95 L11.05 23.99',aF:'M21.56 1.91 L22.54 3.38 L24.01 4.36 L22.54 5.34 L21.56 6.81 L20.58 5.34 L19.11 4.36 L20.58 3.38 Z M17.24 4.92 L17.78 5.73 L18.59 6.27 L17.78 6.81 L17.24 7.62 L16.7 6.81 L15.89 6.27 L16.7 5.73 Z'},
 ball:{w:'M12.3 7.2a3.7 3.7 0 0 1 7.4 0 V18.6 h-7.4 Z M12.3 14.4 h7.4 M12.5 18.6 L16 25.3 L19.5 18.6',aF2:'M14.55 26.75a1.45 1.45 0 1 0 2.9 0a1.45 1.45 0 1 0 -2.9 0'},
 fountain:{w:'M5 27 L10.62 26.26 L13.66 22.09 L9.91 18.34 L5.74 21.38 Z M13.41 21.84 L26.72 8.54 A2.3 2.3 0 0 1 23.46 5.28 L10.16 18.59 M18.6 13.4 L21.9 16.7',aD:'M5.78 26.22 L9.31 22.69',aD2:'M9.12 21.98a0.9 0.9 0 1 0 1.8 0a0.9 0.9 0 1 0 -1.8 0'},
 pencil:{w:'M5 27 L12.07 23.61 L28.63 7.05 L24.95 3.37 L8.39 19.93 Z M8.39 19.93 L12.07 23.61 M21.84 6.48 L25.52 10.16',aF:'M5 27 L6.24 23.85 L8.15 25.76 Z'},
 hl:{w:'M2.28 24.28 L10.2 27.25 L29.51 7.93 L24.07 2.49 Z M20.32 6.24 L25.76 11.68',aD:'M7.51 19.05 L14.23 23.22'},
 eraser:{w:'m9.6 25.6-4.2-4.2a2.4 2.4 0 0 1 0-3.4l9.6-9.6a2.4 2.4 0 0 1 3.4 0l5.6 5.6a2.4 2.4 0 0 1 0 3.4l-7.8 8.2zM8.4 16.8l8.8 8.8',aD:'M17.5 28.4h9.5'},
 wipe:{w:'m25 5-9.8 9.8M14.4 13.4 4.9 22.9a3.1 3.1 0 0 0 0 4.4 3.1 3.1 0 0 0 4.4 0l9.5-9.5',aD:'m11.1 20.1 3.9 3.9'},
 text:{w:'M6.5 9.4V6.2h19v3.2M16 6.6v19M12 25.6h8',aD:'M24.5 23.4h4'},
 line:{w:'M4 28 28 4',aD:'M8 28H4v-4M28 8V4h-4'},
 compass:{w:'M16 3.8a2.6 2.6 0 1 1 0 5.2 2.6 2.6 0 0 1 0-5.2zM16 9 7.4 27.6M16 9l8.6 18.6',aD:'M9.4 22c4 2.6 9.2 2.6 13.2 0'},
 prot:{w:'M4 24a12 12 0 0 1 24 0z',aD:'M16 24V12m6 12-1.4-5.4M10 24l1.4-5.4'},
 shapes:{w:'M11 5.8a5.6 5.6 0 1 1 0 11.2 5.6 5.6 0 0 1 0-11.2z',aD:'m21.4 15.6 5.4 9.4H16z'},
 kova:{w:'M13.200 4.200 25 16 15.400 25.600a3 3 0 0 1-4.200 0L4.900 19.300a3 3 0 0 1 0-4.200L15 5M5 17.500h18.500',aF:'M27.600 20.500s2.900 3.500 2.900 5.500a2.900 2.900 0 0 1-5.800 0c0-2 2.900-5.500 2.900-5.500z'},
 damla:{w:'m16.500 9 6.500 6.500M19 11.500 7.800 22.700 6 26l3.300-1.800L20.500 13',aD:'m18.500 7.500 3-3a3.900 3.900 0 0 1 5.900 5.900l-3 3'},
 kenar:{w:'M3 20.500 20.500 3 29 11.500 11.500 29z',aD:'m8.500 17.500 2.500 2.500M13 13l3.500 3.500M17.500 8.500 20 11'},
 simetri:{w:'M12 7 4 25h8zM20 7l8 18h-8z',aD:'M16 3.500v4M16 11.500v4M16 19.500v4M16 27.500v1'},
 bant:{w:'M4 10.500h24v11H4z',aD:'m9 21.500 5-11M16 21.500l5-11'},
 oynat:{w:'M16 4a12 12 0 1 1-10.400 6M5.200 4.500v5.700h5.700',aF:'M13.200 11v10l8-5z'},
 studyo:{w:'M5 5h8.500v8.500H5zM5 18.500h8.500V27H5zM18.500 18.500H27V27h-8.500z',aD:'M22.700 4.500v9M18.200 9h9'},
 graph:{w:'M4 4v24h24',aD:'M8 20c2.7-8 5.3-12 8-12s5.3 8 8 12'},
 laser:{w:'M16 5.6a10.4 10.4 0 1 1 0 20.8 10.4 10.4 0 0 1 0-20.8z',aF:'M16 11.6a4.4 4.4 0 1 1 0 8.8 4.4 4.4 0 0 1 0-8.8z'},
 spot:{w:'M12 24h8M13.3 29.3h5.3M16 2.7a9.3 9.3 0 0 0-5.3 16.9c.8.7 1.3 1.9 1.3 3.1h8c0-1.2.5-2.4 1.3-3.1A9.3 9.3 0 0 0 16 2.7z',aD:'M16 8.4v4.4'},
 focus:{w:'M4 9.3V6.7a2.7 2.7 0 0 1 2.7-2.7h2.7m13.3 0h2.7A2.7 2.7 0 0 1 28 6.7v2.7m0 13.3v2.7a2.7 2.7 0 0 1-2.7 2.7h-2.7M9.3 28H6.7A2.7 2.7 0 0 1 4 25.3v-2.7',aD:'M16 12a4 4 0 1 1 0 8 4 4 0 0 1 0-8z'},
 solve:{w:'M4 6.7h13.3v13.3H4zM17.3 13.3h5.3a2.7 2.7 0 0 1 2.7 2.7v6.7a2.7 2.7 0 0 1-2.7 2.7h-6.7a2.7 2.7 0 0 1-2.7-2.7v-2.7',aD:'m20 16 2.7 2.7L28 13.3'},
 undo:{aD:'M12 20 6 14l6-6M6 14h11a7 7 0 0 1 0 14h-3'},
 redo:{aD:'m20 20 6-6-6-6M26 14H15a7 7 0 0 0 0 14h3'},
 more:{w:'M7 14a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM16 14a2 2 0 1 1 0 4 2 2 0 0 1 0-4z',aF:'M25 14a2 2 0 1 1 0 4 2 2 0 0 1 0-4z'},
 pro:{aD:'m16 4.8 3.1 6.6 7 1-5.1 5.1 1.2 7.2L16 21.3l-6.2 3.4 1.2-7.2-5.1-5.1 7-1z'},
 color:{w:'M16 4a12 12 0 1 0 0 24c1.2 0 2.1-1 2.1-2.2 0-.56-.23-1.07-.57-1.44a2.13 2.13 0 0 1 1.56-3.6h2.53A6.35 6.35 0 0 0 28 14.4C28 8.65 22.63 4 16 4zM10.1 13.6a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 0 1 0-3.2zM14.9 8.8a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 0 1 0-3.2z',aF:'M21.1 10.7a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 0 1 0-3.2z'},
 page:{w:'M9 4h14a3 3 0 0 1 3 3v18a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM11 11h10M11 16h10',aD:'M11 21h6'},
 pgAdd:{w:'M9 4h14a3 3 0 0 1 3 3v18a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z',aD:'M16 11v10M11 16h10'},
 pgPrev:{w:'M19 9l-7 7 7 7',aD:'M25 6v20'},
 pgNext:{w:'M13 9l7 7-7 7',aD:'M7 6v20'},
 fit:{aD:'M5 12V7a2 2 0 0 1 2-2h5M20 5h5a2 2 0 0 1 2 2v5M27 20v5a2 2 0 0 1-2 2h-5M12 27H7a2 2 0 0 1-2-2v-5'},
 bookmark:{w:'M8.5 4.5h15a1.5 1.5 0 0 1 1.5 1.5v21.5l-9-5.8-9 5.8V6a1.5 1.5 0 0 1 1.5-1.5z',aD:'M13 12h6'}
};
/* Tek kaynak, üç boyut: ray 18 px · halka 29 px · panel 15 px.
   Çizgi kalınlığı boyuta göre ayarlanır, yoksa küçükte silik,
   büyükte kalın görünür. */
function ico(id,size,sw){
  const m=ICON[id];if(!m)return '';
  const S=sw||2.3,A=(S+0.25).toFixed(2);
  let b='';
  if(m.w)b+='<path d="'+m.w+'" stroke="currentColor" stroke-width="'+S+'" stroke-linecap="round" stroke-linejoin="round" fill="none"/>';
  if(m.aD)b+='<path d="'+m.aD+'" stroke="var(--ic-acc,currentColor)" stroke-width="'+A+'" stroke-linecap="round" stroke-linejoin="round" fill="none"/>';
  if(m.aD2)b+='<path d="'+m.aD2+'" stroke="var(--ic-acc,currentColor)" stroke-width="'+A+'" stroke-linecap="round" stroke-linejoin="round" fill="none"/>';
  if(m.aF)b+='<path d="'+m.aF+'" fill="var(--ic-acc,currentColor)" stroke="none"/>';
  if(m.aF2)b+='<path d="'+m.aF2+'" fill="var(--ic-acc,currentColor)" stroke="none"/>';
  return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 32 32" fill="none">'+b+'</svg>';
}
const I=(()=>{const o={};for(const k in ICON)o[k]=ico(k,19,2.6);return o})();
/* RGB kalem simgesi iki tonlu simge dilinin dışındadır ve olmalıdır: aracın
   bütün anlamı renk tayfı. Gövde diğer kalemlerle aynı eğimde; ucundan çıkan
   çizgi tayfın kendisi. */
I.rgb='<svg width="19" height="19" viewBox="0 0 32 32" fill="none">'+
  '<defs><linearGradient id="rgbG" x1="0" y1="1" x2="1" y2="0">'+
  '<stop offset="0" stop-color="#FF3B6B"/><stop offset=".3" stop-color="#FFB454"/>'+
  '<stop offset=".58" stop-color="#3DDC84"/><stop offset=".8" stop-color="#36C5F0"/>'+
  '<stop offset="1" stop-color="#9B6BFF"/></linearGradient></defs>'+
  '<path d="M4.6 27.4 10.9 24.1 24.6 10.4A2.3 2.3 0 0 0 21.3 7.1L7.6 20.8Z" '+
  'stroke="currentColor" stroke-width="2.3" stroke-linejoin="round" fill="none"/>'+
  '<path d="M7.6 20.8 10.9 24.1" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>'+
  '<path d="M16.6 27.6c3.4-4.6 7.2-6 12.8-5.8" stroke="url(#rgbG)" stroke-width="3.2" '+
  'stroke-linecap="round" fill="none"/></svg>';
const TOOLS=[
 {id:'select',n:'Seçim',k:'select'},{id:'pan',n:'Kaydır (El)',k:'pan'},'—',
 {id:'smart',n:'Akıllı Kalem',k:'smart'},{id:'ball',n:'Tükenmez Kalem',k:'ball'},{id:'fountain',n:'Dolma Kalem',k:'fountain'},{id:'pencil',n:'Kurşun Kalem',k:'pencil'},{id:'hl',n:'Fosforlu Kalem',k:'hl'},{id:'rgb',n:'RGB Kalem',k:'rgb'},{id:'eraser',n:'Akıllı Silgi',k:'eraser'},{id:'wipe',n:'Tahtayı Temizle',k:''},'—',
 {id:'text',n:'Metin',k:'text'},{id:'line',n:'Akıllı Cetvel',k:'line'},{id:'compass',n:'Dijital Pergel',k:'compass'},{id:'prot',n:'İletki (Açıölçer)',k:'prot'},{id:'shapes',n:'Şekiller & Figürler',k:'shapes'},'—',
 {id:'kova',n:'Boya Kovası',k:'kova',oz:1},{id:'damla',n:'Renk Damlalığı',k:'damla',oz:1},{id:'kenar',n:'Yaslanan Cetvel',k:'kenar',oz:1},{id:'simetri',n:'Simetri',k:'simetri',oz:1},{id:'bant',n:'Çalışma Bandı',k:'bant',oz:1},'—',
 {id:'laser',n:'Lazer İşaretçi',k:''},{id:'spot',n:'Spot Işığı',k:''},'—',
 {id:'solve',n:'Çözüm Modu',k:'solve'}
];
function buildRail(){const el=$('#rail');el.innerHTML='';
  for(const t of TOOLS){
    if(t==='—'){el.insertAdjacentHTML('beforeend','<div class="rail-sep"></div>');continue}
    const b=document.createElement('button');b.className='rtool';b.dataset.t=t.id;
    const key=t.k&&KEYMAP[t.k]?KEYMAP[t.k].toUpperCase():'';
    b.setAttribute('aria-label',t.n);
    b.innerHTML=(I[t.id]||'')+`<span class="tip">${t.n}${key?`<kbd>${key}</kbd>`:''}</span>`;
    b.addEventListener('click',()=>{
      if(t.id==='shapes'){toggleShapePop(b);return}
      if(t.id==='wipe'){wipeBoard();return}
      if(t.id==='spot'){toggleSpot();return}
      if(t.id==='solve'){solveClick();return}
      if(t.id==='kenar'){OZEL.cetvel();return}
      if(t.id==='simetri'){OZEL.simetri();return}
      setTool(t.id);
    });
    if(t.oz)b.classList.add('oz');el.appendChild(b);
  }
  if(window.OZEL)OZEL.ray();
  markRail();
}
function toDocCenterLocal(){const r=stage.getBoundingClientRect();const off=curOff();
  return{x:(r.width/2-view.x)/view.s-off.x,y:(r.height/2-view.y)/view.s-off.y}}
function markRail(){$$('.rtool').forEach(b=>{b.classList.toggle('on',b.dataset.t===tool);
  if(b.dataset.t==='spot')b.classList.toggle('on2',spotOn);
  if(b.dataset.t==='solve')b.classList.toggle('on2',!!scratch||tool==='solve')})}
const TOOLNAMES={select:'Seçim',smart:'Akıllı Kalem',rgb:'RGB Kalem',ball:'Tükenmez',fountain:'Dolma Kalem',pencil:'Kurşun Kalem',hl:'Fosforlu',eraser:'Akıllı Silgi',text:'Metin',line:'Akıllı Cetvel',compass:'Pergel',prot:'İletki',laser:'Lazer',spot:'Spot',pan:'Kaydır',sticker:'Çıkartma',solve:'Soru Taşı',kova:'Boya Kovası',damla:'Renk Damlalığı',bant:'Çalışma Bandı'};
/* Kalem olmayan araçların kendi kalınlığı var: fosforludan (18 px, %60)
   cetvele geçince çizgi 18 px ve soluk çıkmaz, geri dönünce kalem değişmez. */
const ARAC0={line:{s:2.2,o:1},compass:{s:2.2,o:1},eraser:{s:5,o:1},text:{o:1}};
const aracO=t=>ARAC0[t]?((S.arac=S.arac||{})[t]=Object.assign({},ARAC0[t],S.arac[t])):null;
let _kalemO=null;
function olcuYaz(){$('#sizeRng').value=penSize;$('#sizeOut').textContent=penSize;$('#opRng').value=Math.round(penOp*100);$('#opOut').textContent=Math.round(penOp*100)}
function setTool(t){const _PENS=['smart','ball','fountain','pencil','hl'];if(_PENS.includes(tool)&&tool!==t)prevPen=tool;curCP=null;
  {const a=aracO(t);if(!ARAC0[tool]&&a)_kalemO={s:penSize,o:penOp};
   if(a){if(a.s)penSize=a.s;penOp=a.o;olcuYaz()}
   else if(ARAC0[tool]&&_kalemO){penSize=_kalemO.s;penOp=_kalemO.o;_kalemO=null;olcuYaz()}}
  if(tool==='prot'&&t!=='prot'){protractor=null;try{drawOverlay()}catch(_){}}   // iletkiden çıkınca tuvalden kalkar
  tool=t;if(t!=='select'){const v=selection.length;selection=[];renderSelInfo();if(v)redraw()}   // seçili bir şey yoksa sayfa değişmez: kalem seçmek ağır sayfada takılmasın
  if(S.applyDefaults&&DEF[t]!==undefined){penSize=DEF[t];$('#sizeRng').value=penSize;$('#sizeOut').textContent=penSize}
  if(S.applyDefaults&&typeof PCFG!=='undefined'&&PCFG[t]){penOp=PCFG[t].op??penOp;
    $('#opRng').value=Math.round(penOp*100);$('#opOut').textContent=Math.round(penOp*100)}
  if(typeof pkOnTool==='function')pkOnTool(t);
  markRail();renderOpts();
  stage.style.cursor=t==='pan'?'grab':t==='text'?'text':'default'}
function renderOpts(){
  $('#toolName').textContent=(tool==='smart'?'✦ ':'')+(TOOLNAMES[tool]||tool);
  // Bağlama duyarlı üst çubuk: yalnızca seçili araçla ilgili kontroller görünür
  const PENS=['smart','ball','fountain','pencil','hl','rgb'];
  const showColor=(PENS.includes(tool)&&tool!=='hl')||['text','line','compass','kova'].includes(tool);
  const showSize=PENS.includes(tool)||['line','compass','eraser'].includes(tool);
  const showOp=PENS.includes(tool)||['line','compass','kova'].includes(tool);
  /* RGB kalemde kalem profilleri gizlenir: üst çubukta kip şeridine yer
     açmak gerekiyor ve profiller klasik kalemlerin uç/basınç ayarları
     için tutuluyor, RGB'nin ayarı kipidir. */
  const showFav=PENS.includes(tool)&&tool!=='rgb';
  $('#colorWrap').style.display=showColor?'flex':'none';
  $('#sizeCtrl').style.display=showSize?'flex':'none';
  $('#opCtrl').style.display=showOp?'flex':'none';
  $('#favRow').style.display=showFav?'flex':'none';
  $('#favSave').style.display=showFav?'':'none';
  const box=$('#toolOpts');box.innerHTML='';
  const tgl=(lbl,key,scope)=>{const on=scope?eraserTypes[key]:S[key];
    const l=document.createElement('label');l.className='tglrow'+(on?' on':'');
    const c=document.createElement('input');c.type='checkbox';c.checked=on;
    c.addEventListener('change',()=>{if(scope)eraserTypes[key]=c.checked;else{S[key]=c.checked;syncSettingsUI()}l.classList.toggle('on',c.checked);saveOpts();redraw()});
    l.append(c,document.createTextNode(lbl));box.appendChild(l)};
  /* --- Üst çubuk için ortak yapıcılar: kaydırak ve renk şeridi ---
     Kalemlerin kalınlık/opaklık denetimleriyle aynı ".ctrl" dilini kullanır,
     böylece lazer, spot ve iletki opsiyonları araç çubuğuna yabancı
     durmaz. Değer S'e yazılır ve saveOpts() ile kalıcı olur. */
  const kay=(baslik,ikon,min,max,adim,deger,birim,uygula)=>{
    const d=document.createElement('div');d.className='ctrl';d.title=baslik;
    d.innerHTML='<span style="font-size:13px;line-height:1">'+ikon+'</span>';
    const i=document.createElement('input');i.type='range';
    i.min=min;i.max=max;i.step=adim;i.value=deger;
    const v=document.createElement('span');v.className='val';
    const yaz=()=>{v.textContent=(Math.round(i.value*10)/10)+birim};yaz();
    i.addEventListener('input',()=>{yaz();uygula(+i.value);saveOpts()});
    d.append(i,v);box.appendChild(d);return i};
  const renkSec=(baslik,deger,uygula)=>{
    const d=document.createElement('div');d.className='ctrl';d.title=baslik;
    const RENK=['#FF4D5E','#FF8A3D','#FFD43B','#4FE3C1','#4DA3FF','#C77DFF','#FFFFFF'];
    for(const c of RENK){
      const b2=document.createElement('button');b2.type='button';b2.className='sw'+(c===deger?' on':'');
      b2.style.background=c;b2.style.width='16px';b2.style.height='16px';
      b2.addEventListener('click',()=>{uygula(c);saveOpts();renderOpts()});
      d.appendChild(b2)}
    const inp=document.createElement('input');inp.type='color';inp.value=deger;
    inp.title='Özel renk';inp.style.cssText='width:26px;height:22px;border:none;background:none;cursor:pointer;padding:0';
    inp.addEventListener('input',()=>{uygula(inp.value);saveOpts()});
    d.appendChild(inp);box.appendChild(d)};
  /* --- FOSFORLU: renk · uç · karışım · düzleştir --- */
  if(tool==='hl'){
    /* Fosforlu renkleri ayrı bir şerit: kalem renk şeridi koyu mürekkep
       tonlarıdır, vurgu için uygun değil. */
    const HLR=['#FFE066','#A9E34B','#FF8FD6','#FFA94D','#66D9E8','#C8A6FF','#FFF3A0'];
    const d=document.createElement('div');d.className='ctrl';d.title='Fosforlu rengi';
    const yen=(c)=>{S.hlColor=c;saveOpts();
      /* Seçili vurgular da anında değişsin — fosforlu çizgiler genel renk
         şeridinden kasten etkilenmez (styleSelection'daki hl ayrıklığı). */
      try{const L=selection.filter(o=>o.type==='stroke'&&o.tool==='hl');if(L.length){stilAni('hl');L.forEach(o=>{o.color=c})}}catch(_){}
      redraw();renderOpts()};
    for(const c of HLR){
      const b2=document.createElement('button');b2.type='button';
      b2.className='sw'+(c===S.hlColor?' on':'');b2.style.background=c;
      b2.style.width='16px';b2.style.height='16px';
      b2.addEventListener('click',()=>yen(c));d.appendChild(b2)}
    const inp=document.createElement('input');inp.type='color';inp.value=S.hlColor||'#FFE066';
    inp.title='Özel renk';inp.style.cssText='width:26px;height:22px;border:none;background:none;cursor:pointer;padding:0';
    inp.addEventListener('input',()=>yen(inp.value));
    d.appendChild(inp);box.appendChild(d);
    /* TEK ÖZELLİK, RENGİN YANINDA: "Yazının altında".
       Fosforlunun gerçek sorunu renk değil, YAZIYI ÖRTMESİ. Vurgu mürekkebin
       üstüne binince yazı donuklaşıyor, kalın vurguda okunmaz oluyordu.
       Açıkken vurgu kendi katmanındaki yazının ALTINA giriyor: kâğıda önce
       fosforluyla boyayıp üstüne yazmış gibi. Kaldırdığım uç/karışım
       şeritlerinin yerine bu geldi — tek düğme, gerçek karşılığı olan. */
    tgl('Yazının altında','hlUnder');
    tgl('Düzleştir','snapHl');
  }
  /* Şekil düzeltme artık KALEM MODELİNDEN BAĞIMSIZ bir aşama olduğu için
     fosforlu dışındaki her kalemde çalışıyor (fosforlunun kendi
     "Düzleştir"i var). Anahtar da aynı yerde görünmeli: ayarlardaki genel
     anahtarla üst çubuktaki anahtarın kapsamı artık birebir aynı. */
  if(PENS.includes(tool)&&tool!=='hl')tgl('Şekil düzelt','shapeFix');
  if(window.OZEL)OZEL.secenek(box,{tgl,kay,renkSec});
  if(tool==='line')tgl('15° yapış','angleSnap');
  if(tool==='eraser'){
    /* Silgi modu: Nesne (isabet edeni tamamen sil) ↔ Kısmi (çizgiyi böl) */
    tgl('✂ Kısmi silme','eraseSplit');
    tgl('Çizgi','stroke',1);tgl('Vurgu','hl',1);tgl('Metin','text',1);tgl('Görsel','image',1)}
  if(tool==='select')tgl('◌ Kement','lasso');
  /* --- LAZER: renk · kalınlık · iz süresi · parıltı --- */
  if(tool==='laser'){
    renkSec('Lazer rengi',S.laser,v=>{S.laser=v});
    kay('Kalınlık','✒',2,22,1,S.laserW,'',v=>{S.laserW=v});
    kay('İz süresi','⏱',120,2200,20,S.laserT,'ms',v=>{S.laserT=v});
    tgl('✨ Parıltı','laserGlow');
  }
  /* --- SPOT IŞIĞI: yarıçap · karartma · kenar yumuşaklığı --- */
  if(tool==='spot'){
    kay('Işık yarıçapı','◎',60,400,10,S.spot,'px',v=>{S.spot=v;if(spotOn){spotR=-1;spotKur();spotTasi(spotX,spotY)}});
    kay('Karartma','◐',40,100,2,S.spotDim,'%',v=>{S.spotDim=v;spotAlfa()});
    kay('Kenar yumuşaklığı','≈',0,90,2,S.spotFeather,'px',v=>{S.spotFeather=v;if(spotOn){spotR=-1;spotKur();spotTasi(spotX,spotY)}});
    const taze=()=>{if(spotOn){spotR=-1;spotKur();spotTasi(spotX,spotY)}};
    const seg2=(baslik,secenekler,deger,uygula)=>{
      const w=document.createElement('div');w.className='pk-seg';w.title=baslik;w.style.flex='0 0 auto';
      for(const [v,ad] of secenekler){
        const b3=document.createElement('button');b3.type='button';b3.textContent=ad;
        if(v===deger)b3.className='on';
        b3.addEventListener('click',()=>{uygula(v);saveOpts();taze();renderOpts()});
        w.appendChild(b3)}
      box.appendChild(w)};
    /* Daire tek seçenek değil: "Bant" bir satır metni, "Sütun" bir kolonu
       vurgulamak için daireden çok daha kullanışlı. */
    seg2('Işık şekli',[['daire','● Daire'],['elips','⬭ Elips'],['bant','▭ Bant'],['sutun','▯ Sütun']],
      S.spotShape||'daire',v=>{S.spotShape=v});
    seg2('Karartma tonu',[['gece','Gece'],['siyah','Siyah'],['sicak','Sıcak'],['mor','Mor']],
      S.spotTint||'gece',v=>{S.spotTint=v});
  }
  /* --- İLETKİ: boyut · döndürme · yarım/tam · açı oku · opaklık --- */
  if(tool==='prot'){
    kay('Boyut','◹',90,420,10,S.protR,'px',v=>{S.protR=v;drawOverlay()});
    kay('Döndürme','↻',-180,180,1,S.protRot,'°',v=>{S.protRot=v;drawOverlay()});
    kay('Opaklık','◍',20,100,5,S.protOp,'%',v=>{S.protOp=v;drawOverlay()});
    const t2=(lbl,key)=>{const on=S[key];
      const l=document.createElement('label');l.className='tglrow'+(on?' on':'');
      const c=document.createElement('input');c.type='checkbox';c.checked=on;
      c.addEventListener('change',()=>{S[key]=c.checked;l.classList.toggle('on',c.checked);saveOpts();drawOverlay()});
      l.append(c,document.createTextNode(lbl));box.appendChild(l)};
    t2('◯ Tam daire','protFull');
    t2('∡ Açı oku','protRead');
  }
  if(tool==='text'){
    const sel=document.createElement('select');sel.className='num';sel.style.width='76px';sel.title='Yazı boyutu';
    [14,16,18,20,24,28,32,40,48,64].forEach(v=>{const o=document.createElement('option');o.value=v;o.textContent=v+' pt';if(v===DEF.text)o.selected=true;sel.appendChild(o)});
    sel.addEventListener('change',()=>{DEF.text=+sel.value;const d=$('#dText');if(d)d.value=DEF.text});
    box.appendChild(sel);
  }
}

/* ============================================================
   RENKLER & PROFİLLER
============================================================ */
function buildSwatches(){const el=$('#swatches');el.innerHTML='';
  SWATCH.forEach(c=>{const b=document.createElement('button');b.className='sw'+(c===penColor?' on':'');b.style.background=c;
    b.addEventListener('click',()=>{penColor=c;buildSwatches();styleSelection({color:c})});el.appendChild(b)})}
$('#sizeRng').addEventListener('input',e=>{if(tool==='select'&&selection.length){$('#sizeOut').textContent=e.target.value;styleSelection({size:+e.target.value});return}penSize=+e.target.value;{const a=aracO(tool);if(a&&a.s){a.s=penSize;saveOpts()}}$('#sizeOut').textContent=penSize;styleSelection({size:penSize})});
$('#opRng').addEventListener('input',e=>{if(tool==='select'&&selection.length){$('#opOut').textContent=e.target.value;styleSelection({opacity:e.target.value/100});return}penOp=e.target.value/100;{const a=aracO(tool);if(a&&tool!=='text'){a.o=penOp;saveOpts()}}$('#opOut').textContent=e.target.value;styleSelection({opacity:penOp})});
const wheelPop=$('#wheelPop'),wcv=$('#wheelCv'),wctx=wcv.getContext('2d');
let hue=222;
function drawWheel(){const W=180,cx=90,cy=90,R=86,r=64;
  wctx.clearRect(0,0,W,W);
  for(let a=0;a<360;a+=2){wctx.beginPath();wctx.strokeStyle=`hsl(${a},95%,55%)`;wctx.lineWidth=R-r;
    wctx.arc(cx,cy,(R+r)/2,(a-1.5)*Math.PI/180,(a+1.5)*Math.PI/180);wctx.stroke()}
  const sz=84,x0=cx-sz/2,y0=cy-sz/2;
  for(let i=0;i<sz;i++)for(let j=0;j<sz;j++){const s=i/sz,v=1-j/sz;wctx.fillStyle=`hsl(${hue} ${s*100}% ${(v*(1-s/2))*100}%)`;wctx.fillRect(x0+i,y0+j,1,1)}
  wctx.strokeStyle='#fff';wctx.lineWidth=2;wctx.strokeRect(x0,y0,sz,sz);
}
function wheelPick(e){const r=wcv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,cx=90,cy=90,d=Math.hypot(x-cx,y-cy);
  if(d>60&&d<92){hue=((Math.atan2(y-cy,x-cx)*180/Math.PI)+360)%360;drawWheel()}
  else if(Math.abs(x-cx)<=42&&Math.abs(y-cy)<=42){const s=(x-(cx-42))/84,v=1-(y-(cy-42))/84;
    penColor=hslToHex(hue,s*100,(v*(1-s/2))*100);$('#hexInp').value=penColor;$('#wheelPrev').style.background=penColor;buildSwatches()}}
wcv.addEventListener('pointerdown',e=>{wheelPick(e);const mv=ev=>wheelPick(ev);const up=()=>{window.removeEventListener('pointermove',mv);window.removeEventListener('pointerup',up)};
  window.addEventListener('pointermove',mv);window.addEventListener('pointerup',up)});
function hslToHex(h,s,l){s/=100;l/=100;const k=n=>(n+h/30)%12,a=s*Math.min(l,1-l);
  const f=n=>l-a*Math.max(-1,Math.min(k(n)-3,Math.min(9-k(n),1)));
  return'#'+[f(0),f(8),f(4)].map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('')}
$('#wheelBtn').addEventListener('click',e=>{const r=e.target.getBoundingClientRect();
  wheelPop.style.left=Math.min(r.left,innerWidth-220)+'px';wheelPop.style.top=(r.bottom+10)+'px';
  wheelPop.classList.toggle('on');drawWheel();$('#wheelPrev').style.background=penColor;$('#hexInp').value=penColor});
$('#hexInp').addEventListener('change',e=>{const v=e.target.value.trim();if(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v)){penColor=v;$('#wheelPrev').style.background=v;buildSwatches()}});
document.addEventListener('pointerdown',e=>{if(!wheelPop.contains(e.target)&&e.target.id!=='wheelBtn')wheelPop.classList.remove('on')});
function renderFavs(){const el=$('#favRow');el.innerHTML='';
  favs.slice(0,6).forEach((f,i)=>{const b=document.createElement('button');b.className='fdot';b.style.background=f.color;
    b.title=`${f.name} · ${TOOLNAMES[f.tool]} ${f.size}px  (${i+1} · sağ tık: sil)`;
    b.innerHTML=`<span>${i+1}</span>`;
    b.addEventListener('click',()=>applyFav(i));
    b.addEventListener('contextmenu',async e=>{e.preventDefault();
      if(!toastOn()){
        const ok=await askConfirm({title:'“'+esc(f.name)+'” profili silinsin mi?',
          body:'Kalem profili kalıcı olarak silinecek.',okText:'Sil',danger:true});
        if(!ok)return;
      }
      const gone=favs.splice(i,1)[0];renderFavs();saveOpts();
      toast.action('“'+gone.name+'” profili silindi','Geri al',()=>{favs.splice(i,0,gone);renderFavs();saveOpts()})});
    el.appendChild(b)})}
function applyFav(i){const f=favs[i];if(!f)return;
  /* ÖNCE setTool: çark kalemi (curCP) sıfırlanır ve pkOnTool() çalışır.
     Eskiden doğrudan tool=f.tool atanıyordu; Air Brush aktifken profile
     geçince profil adı değişiyor ama püskürtme motoru devrede kalıyordu. */
  if(typeof setTool==='function')setTool(f.tool);else tool=f.tool;
  if(f.tool!=='hl')penColor=f.color;penOp=f.op;
  penSize=f.size; // profil kalınlığı varsayılanı ezer
  $('#sizeRng').value=f.size;$('#sizeOut').textContent=f.size;$('#opRng').value=f.op*100;$('#opOut').textContent=Math.round(f.op*100);
  buildSwatches();markRail();renderOpts();stage.style.cursor='default'}
$('#favSave').addEventListener('click',async()=>{if(favs.length>=6)return toast('En fazla 6 profil (sağ tık: sil)');
  const nm=await askText('Kalem profili kaydet','Bu renk, kalınlık ve araç birlikte saklanır.',TOOLNAMES[tool]||'Kalem');
  if(!nm)return;
  favs.push({name:String(nm).slice(0,12),tool:['smart','ball','fountain','pencil','hl'].includes(tool)?tool:'ball',color:penColor,size:penSize,op:penOp});renderFavs();saveOpts()});

/* ============================================================
   PANELLER
============================================================ */
$('#sideBtn').addEventListener('click',()=>{document.body.classList.toggle('side-open');
  $('#sideBtn').classList.toggle('on',document.body.classList.contains('side-open'));
  if(document.body.classList.contains('side-open'))renderPages();
  resize();
  /* Çekmece açılıp kapanınca KULLANILABİLİR GENİŞLİK değişir; eskiden yalnız
     tuval boyutlanıyor, sayfa yerinde kalıyor ve kenarda şerit açılıyordu.
     fit() çağırmıyoruz: o, kullanıcının yakınlaştırmasını da sıfırlardı.
     Ölçek korunur, sayfa yeni genişlikte yeniden ortalanır. */
  try{ ortalaYatay() }catch(_){}
  });
$$('.stab').forEach(t=>t.addEventListener('click',()=>{
  $$('.stab').forEach(x=>x.classList.remove('on'));t.classList.add('on');
  $$('.spanel').forEach(x=>x.classList.remove('on'));$('#p-'+t.dataset.p).classList.add('on');
  if(t.dataset.p==='pages')renderPages();
  if(t.dataset.p==='library'&&window.LIB)LIB.renderLib();
}));
function renderPageTo(c,p,scale){INK.z=1;INK.q=scale;const g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);
  g.setTransform(scale,0,0,scale,0,0);g.fillStyle=kagitRengi();g.fillRect(0,0,p.w,p.h);
  if(p.bgImg&&p.bgImg.complete)drawPageBg(g,p,p.w,p.h);
  paperPattern(g,p.paper,0,0,p.w,p.h,p);
  for(const l of p.layers){if(!l.visible)continue;g.save();g.globalAlpha=l.opacity;for(const o of cizimSirasi(l))drawObj(g,o);g.restore()}}
/* SAYFA PANELİNDEN ÇOĞALTMA — kullanıcının bildirdiği bozukluğun kaynağı.
   İki kusuru vardı:
   1) Kopya, "sonsuz" bayrağı kapatılmadan ÖNCE seriye çevriliyordu; böylece
      kopya infinite:true doğuyor, panelde o sayfaya ∞ rozeti basılıyordu
      (fotoğraftaki "Tahta (kopya) ∞" tam olarak buydu) ve bozuk durum
      belgeye kaydedildiği için yeniden açışta geri geliyordu.
   2) Tahtadan belgeye geçişte fit() çağrılmıyordu. Tahtada view.x serbesttir
      — nereye kaydırdıysan orada; belge düzenine geçince kâğıt ekranın
      dışında asılı kalıyor, geriye sahnenin koyu zemini görünüyordu. Bu
      "kendiliğinden düzelmiyordu", çünkü düzeni kimse yeniden kurmuyordu.
   #pgAdd ve #pgDup bu iki adımı zaten yapıyordu; eksik olan yalnız bu yoldu. */
function dupPage(i){const sPg=doc.pages[i];
  const tahtaydi=boardMode();pgSnapshot(tahtaydi);
  if(tahtaydi)tahtadanSayfaya(doc.pages[0]);    // kopyalamadan ÖNCE
  const c=sanitizePage(JSON.parse(JSON.stringify(serializePage(sPg),jsonSafe)));c.id=uid();c.name+=' (kopya)';
  c.infinite=false;
  c.layers.forEach(l=>l.objects.forEach(hydrate));if(sPg.bgImg&&!pdfSanal(sPg))c.bgImg=sPg.bgImg;
  doc.pages.splice(i+1,0,c);pagesTutarla();invalidateLayout();renderPages();gotoPage(i+1);
  if(tahtaydi)fit()}
/* Sayfanın küçük resmini önbellekten koyar; yoksa görünür olduğunda çizer. */
const THOBS=(()=>{try{return new IntersectionObserver(es=>{
  es.forEach(en=>{if(!en.isIntersecting)return;const c=en.target;THOBS.unobserve(c);
    const p=c.__pg;if(!p)return;paintThumb(c,p)})},{root:null,rootMargin:'300px'})}catch(_){return null}})();
function paintThumb(c,p){
  try{
    if(p._th&&p._thK===thumbKey(p)){const g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);
      g.drawImage(p._th,0,0,c.width,c.height);return}
    if(pdfSanal(p)&&!p.bgImg&&window.proPdfHD&&!c.__kuc){
      c.__kuc=1;const K=thumbKey(p);
      proPdfHD.kucuk(p,c.width).then(bm=>{const es=p.bgImg;bm.complete=true;bm.naturalWidth=bm.width;
        p.bgImg=bm;try{kucukCiz(c,p,K)}finally{p.bgImg=es;bm.close()}}).catch(()=>{}).finally(()=>{c.__kuc=0});
      const g=c.getContext('2d');g.fillStyle=kagitRengi();g.fillRect(0,0,c.width,c.height);return}
    kucukCiz(c,p,thumbKey(p));
  }catch(_){}
}
/* PARÇALI ÇİZİM — kapak ve küçük resim, kalabalık sayfada yüzlerce ms sürüyor ve o sırada uygulama
   donuyordu. İş birkaç ms'lik dilimlere bölünür; arada kalem, kaydırma ve ekran çalışır. İlk dilim
   hemen koşar: hafif sayfa eskisi gibi tek seferde biter. Uygulama arka plandaysa bölünmez. */
function* sayfaAdim(g,p,scale){
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,g.canvas.width,g.canvas.height);
  g.setTransform(scale,0,0,scale,0,0);g.fillStyle=kagitRengi();g.fillRect(0,0,p.w,p.h);
  if(p.bgImg&&p.bgImg.complete)drawPageBg(g,p,p.w,p.h);
  paperPattern(g,p.paper,0,0,p.w,p.h,p);yield;
  yield* katmanAdim(g,p)}
function* katmanAdim(g,p){for(const l of p.layers.slice()){if(!l.visible)continue;g.save();g.globalAlpha=l.opacity;for(const o of cizimSirasi(l).slice()){drawObj(g,o);yield}g.restore()}}
function dilim(it,q,ms){
  const oz=INK.z,oq=INK.q,t=performance.now();INK.z=1;INK.q=q;_kucukCizim++;
  try{do{if(it.next().done)return true}while(performance.now()-t<ms);return false}finally{_kucukCizim--;INK.z=oz;INK.q=oq}}
/* true: hemen bitti; yoksa bitince çözülen söz */
function parcali(it,q){
  if(dilim(it,q,document.hidden?1e9:6))return true;
  return(async()=>{for(;;){await new Promise(r=>setTimeout(r,0));if(dilim(it,q,document.hidden?1e9:live||drag||panning||pinch?3:9))return true}})()}
let _kucukSira=Promise.resolve();
function kucukCiz(c,p,K){
  const cache=document.createElement('canvas');cache.width=c.width;cache.height=c.height;
  const it=sayfaAdim(cache.getContext('2d'),p,c.width/p.w);
  const bitti=()=>{if(thumbKey(p)===K){p._th=cache;p._thK=K}
    if(c.__pg&&c.__pg!==p)return;const g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);g.drawImage(cache,0,0)};
  if(dilim(it,c.width/p.w,document.hidden?1e9:6)){bitti();return}
  {const g=c.getContext('2d');if(p._th)g.drawImage(p._th,0,0,c.width,c.height);else{g.fillStyle=kagitRengi();g.fillRect(0,0,c.width,c.height)}}
  _kucukSira=_kucukSira.then(()=>parcali(it,c.width/p.w)).then(bitti).catch(()=>{});
}
function thumbKey(p){
  let n=0;for(const l of p.layers)n+=l.objects.length;
  return n+'|'+(p._rev||0)+'|'+(p.bg?1:0)+'|'+(pdfSanal(p)||(p.bgImg&&p.bgImg.complete)?1:0)+'|'+p.paper+'|'+p.w+'x'+p.h+'|'+(p.bgRot||0);
}
function invalidateThumb(p){if(p){p._th=null;p._thK=''}}
window.invalidateThumb=invalidateThumb;
function thumbInto(c,p){
  c.__pg=p;
  if(p._th&&p._thK===thumbKey(p)){paintThumb(c,p);return}
  if(THOBS)THOBS.observe(c);else paintThumb(c,p);
}
let pgFilter='',pgBmOnly=false;
function renderPages(){if(scratch)return;const el=$('#pgList');if(!document.body.classList.contains('side-open'))return;el.innerHTML='';
  const q=sade(pgFilter.trim());
  let gorunen=0;
  doc.pages.forEach((p,i)=>{
    /* Filtre: yer imi ve ad/numara araması — 300 sayfalık belgede aradığını bul */
    if(pgBmOnly&&!p.bookmark)return;
    if(q&&!(sade(p.name).includes(q)||String(i+1)===q))return;
    gorunen++;
    const d=document.createElement('div');d.className='pg'+(i===cur?' on':'');d.dataset.i=i;
    // Büyük görsel önizleme (GoodNotes tarzı kart)
    /* KÜÇÜK RESİM ÖNBELLEĞİ + TEMBEL ÇİZİM
       Eskiden her renderPages() çağrısında HER sayfa için 248 px'lik bir tuval
       açılıp tüm nesneler yeniden çiziliyordu. Bu fonksiyon sayfa ekle/sil,
       yer imi, ad değiştir, panel aç — her birinde çağrılıyor; 300 sayfalık bir
       PDF'te yer imi düğmesine basmak saniyelerce donma demekti.
       Artık: (a) çizilen küçük resim sayfada saklanır, (b) yalnız GÖRÜNÜR
       kartlar çizilir (IntersectionObserver ile), (c) sayfa değişince
       önbellek geçersiz kılınır. */
    const th=document.createElement('canvas');th.width=248;th.height=Math.max(60,Math.round(248*p.h/p.w));
    thumbInto(th,p);
    const num=document.createElement('span');num.className='num';num.textContent=i+1;
    const bk=document.createElement('button');bk.className='bk'+(p.bookmark?' on':'');bk.title='Yer imi';
    bk.innerHTML='<svg width="13" height="13" viewBox="0 0 24 24" fill="'+(p.bookmark?'currentColor':'none')+'" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M19 21l-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>';
    bk.addEventListener('click',e=>{e.stopPropagation();p.bookmark=!p.bookmark;renderPages()});
    const meta=document.createElement('div');meta.className='meta';
    meta.innerHTML=`<div class="nm">${esc(p.name)}${p.infinite?' ∞':''}</div><div class="sub"><span>${esc(paperName(p.paper))}</span>${p.layers.length>1?' · '+p.layers.length+' <span>katman</span>':''}</div>`;
    // Üzerine gelince beliren eylemler: çoğalt · yeniden adlandır · özellikler · sil
    const acts=document.createElement('div');acts.className='acts';
    const mkA=(title,svg,fn,danger)=>{const b=document.createElement('button');if(danger)b.className='danger';b.title=title;b.innerHTML=svg;
      b.addEventListener('click',e=>{e.stopPropagation();fn()});acts.appendChild(b)};
    mkA('Çoğalt','<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',()=>dupPage(i));
    mkA('Yeniden adlandır','<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>',async()=>{const v=await askText('Sayfa adı','',p.name);if(v){p.name=v;renderPages();if(window.LIB)LIB.dirty()}});
    mkA('Özellikler','<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><path d="M12 1v3m0 16v3M4.2 4.2l2.1 2.1m11.4 11.4 2.1 2.1M1 12h3m16 0h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg>',()=>openPageDlg(i));
    mkA('Sil','<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>',()=>{
      if(doc.pages.length===1)return toast('Son sayfa silinemez');
      pgDestructive('“'+(p.name||('Sayfa '+(i+1)))+'” silindi',()=>{
        sayfaCikar(i)})},true);
    d.append(th,num,bk,acts,meta);
    d.addEventListener('click',()=>gotoPage(i));
    d.addEventListener('dblclick',()=>openPageDlg(i));
    el.appendChild(d);
  });
  if(!gorunen){
    const e0=document.createElement('div');e0.className='empty';
    e0.style.cssText='padding:22px;text-align:center;color:var(--mut);font-size:12.5px';
    e0.textContent=pgBmOnly?'Bu belgede yer imi yok — Ctrl+B ile ekle.':'Eşleşen sayfa yok.';
    el.appendChild(e0);
  }
}
/* Sayfa paneli araçları: arama · yalnız yer imleri · sayfaya git */
{const q=$('#pgSearch'),bf=$('#pgBmFilter'),gt=$('#pgGoto');
 if(q)q.addEventListener('input',()=>{pgFilter=q.value;renderPages()});
 if(bf)bf.addEventListener('click',()=>{pgBmOnly=!pgBmOnly;bf.classList.toggle('on',pgBmOnly);renderPages()});
 if(gt)gt.addEventListener('click',()=>gotoPageAsk());}
function markPages(){$$('#pgList .pg').forEach(d=>d.classList.toggle('on',+d.dataset.i===cur))}
/* Silinen sayfa açık olanın önündeyse açık sayfa ekranda kalır; açık sayfanın
   kendisiyse yerine gelenin katmanları ve boş bir seçim kurulur. */
function sayfaCikar(i){
  if(i<0||i>=doc.pages.length||doc.pages.length<2)return;
  if(live)sealOrphanLive(true);if(yarimIs())jestGeriSar();
  doc.pages.splice(i,1);if(i<cur)cur--;cur=clamp(cur,0,doc.pages.length-1);
  selection=[];fixLayer();invalidateLayout();renderPages();renderLayers();updUndoBtns();gotoPage(cur);
}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function paperName(p){return{plain:'Düz',lined:'Çizgili',dotted:'Noktalı',grid:'Kareli',graph:'Milimetrik',iso:'İzometrik',coord:'Koordinat'}[p]||p}
function gotoPage(i){if(scratch)return;i=clamp(i,0,doc.pages.length-1);switchPage(i);if(window.LIB)LIB.dirty();
  if(presenting)fitPresent();
  else if(!boardMode()){invalidateLayout();const off=layout()[cur];
    scrollDetectLock=true;try{view.y=-off.y*view.s+26;redraw()}finally{scrollDetectLock=false}}
  else redraw();
  updCornerPg()}
/* YENİ SAYFA — TAHTADAN BELGEYE GEÇİŞTE GÖRÜNÜM SIĞDIRILIR
   Sonsuz tahtadayken "+" basıldığında tahta bir sayfaya dönüştürülüyor ama
   GÖRÜNÜM tahtadaki yerinde bırakılıyordu. Tahtada view.x serbesttir (nereye
   kaydırdıysan orada); belgeye geçince sayfa düzenin kendi koordinatına
   oturuyor, dolayısıyla kâğıt ekranın yarısında kalıyor ve geri kalan yer
   sahnenin koyu zemini olarak görünüyordu — kullanıcının "tahta böyle
   oluyor" dediği görüntü buydu. Sayfa kipinde fit() kâğıdı çalışma alanının
   genişliğine tam oturtur, yani koyu bant diye bir şey kalmaz.
   Aynı sığdırma, Sayfa Özellikleri'ndeki "sonsuz" anahtarında zaten vardı
   (#pgInf); eksik olan yalnız bu iki yoldu. */
$('#pgAdd').addEventListener('click',()=>{
  const tahtaydi=boardMode();pgSnapshot(tahtaydi);
  if(tahtaydi)tahtadanSayfaya(doc.pages[0]); // tahtadan belgeye geç
  /* Yeni sayfa, o anki sayfanın kâğıdını alır. Eskiden tek sayfalık DÜZ bir
     tahtadan geçilirken kâğıt zorla "noktalı" yapılıyordu: kullanıcı düz
     beyaz tahtadayken "+" basınca karşısına noktalı bir sayfa çıkıyordu.
     Varsayılanı kullanıcı seçer, uygulama değil. */
  doc.pages.splice(cur+1,0,newPage(page().paper));
  pagesTutarla();invalidateLayout();renderPages();gotoPage(cur+1);
  if(tahtaydi)fit();
  toast('Yeni sayfa eklendi')});
/* SAYFA ÇOĞALT — KOPYA ASLA "SONSUZ" KALMAMALI
   Kopya, serializePage ile sayfanın o anki hâlinden çıkarılıyor. Eskiden bu
   satır en başta duruyor, "sonsuz" bayrağı ise ancak ondan SONRA
   kapatılıyordu; dolayısıyla kopya infinite:true olarak doğuyordu. Sonuç:
   belgede bir sayfa sonsuz, diğeri sonlu kalıyor, panelde o sayfaya ∞
   rozeti basılıyor ve düzen tutarsızlaşıyordu.
   Sonsuzluk yalnız TEK sayfalık belgenin hâlidir (bkz. boardMode); iki
   sayfa olduğu anda hiçbiri sonsuz olamaz. Bu yüzden bayrak önce kapatılır,
   kopyada da açıkça sıfırlanır. */
$('#pgDup').addEventListener('click',()=>{
  const tahtaydi=boardMode();pgSnapshot(tahtaydi);
  if(tahtaydi)tahtadanSayfaya(doc.pages[0]);    // kopyalamadan ÖNCE
  const c=sanitizePage(JSON.parse(JSON.stringify(serializePage(page()),jsonSafe)));
  c.id=uid();c.name+=' (kopya)';c.infinite=false;
  c.layers.forEach(l=>l.objects.forEach(hydrate));if(page().bgImg&&!pdfSanal(page()))c.bgImg=page().bgImg;
  doc.pages.splice(cur+1,0,c);pagesTutarla();invalidateLayout();renderPages();gotoPage(cur+1);
  if(tahtaydi)fit()});   // bkz. #pgAdd: tahtadan belgeye geçişte sığdırma şart
let pageDlgIdx=0;
function openPageDlg(i){pageDlgIdx=i;const p=doc.pages[i];
  $('#pgName').value=p.name;$('#pgPaper').value=p.paper;$('#pgInf').checked=p.infinite;$('#pgBk').checked=p.bookmark;
  $('#pgInf').disabled=doc.pages.length>1;
  openDlg(pageDlg)}
$('#pgName').addEventListener('input',e=>{doc.pages[pageDlgIdx].name=e.target.value;renderPages()});
$('#pgPaper').addEventListener('change',e=>{pgSnapshot();doc.pages[pageDlgIdx].paper=e.target.value;redraw();renderPages()});
$('#pgInf').addEventListener('change',e=>{const p=doc.pages[pageDlgIdx];pgSnapshot(true);if(e.target.checked)p.infinite=true;else tahtadanSayfaya(p);invalidateLayout();fit();renderPages();updCornerPg()});
$('#pgBk').addEventListener('change',e=>{doc.pages[pageDlgIdx].bookmark=e.target.checked;renderPages()});
/* PDF TANIMA — MIME TÜRÜNE GÜVENİLMEZ
   Dosya seçiciden gelen f.type değerini WebView2 Windows kayıt defterinden
   (HKCR\.pdf\Content Type) okur. Makinede PDF okuyucu kurulu değilse, ya da
   üçüncü parti bir okuyucu bu anahtarı değiştirdiyse f.type boş string ya da
   başka bir şey dönüyor. Eski kod yalnız f.type==='application/pdf' kontrol
   ettiği için PDF sessizce görsel dalına düşüyor, Image yüklemesi başarısız
   oluyor ve HİÇBİR ŞEY olmuyordu: ne belge açılıyor, ne kütüphaneye kayıt
   düşüyor, ne de hata görünüyordu. Tarayıcıda kendi MIME tablosu olduğu için
   sorun yalnız exe'de ortaya çıkıyordu.
   Artık üç kademe var: MIME → dosya uzantısı → dosyanın ilk baytları (%PDF). */
function isPdfFile(f){
  if(!f)return false;
  if(f.type==='application/pdf')return true;
  return /\.pdf$/i.test(f.name||'');
}
async function sniffPdf(f){
  try{
    const b=new Uint8Array(await f.slice(0,5).arrayBuffer());
    return b[0]===0x25&&b[1]===0x50&&b[2]===0x44&&b[3]===0x46;   // "%PDF"
  }catch(_){return false}
}
/* Dosya seçici tek ve paylaşımlı: accept her açılışta YENİDEN kurulur.
   Eskiden sayfa arka planı seçildikten sonra accept 'image/*' olarak
   kalıyordu; sonraki içe aktarmada Windows seçicisi PDF'leri hiç
   göstermiyor, kullanıcı dosyasını seçemiyordu. */
function pickFile(accept,target){
  const i=$('#fileInp');
  i.accept=accept;
  if(target!==undefined)imgTarget=target;
  i.value='';
  i.click();
}
let arkaId='';                                // görsel, özellikleri açık olan sayfaya konur
$('#pgBg').addEventListener('click',()=>{arkaId=(doc.pages[pageDlgIdx]||{}).id||'';pickFile('image/*','bg');pageDlg.close()});
$('#pgRot').addEventListener('click',()=>{
  /* Eskiden yalnız w/h takas ediliyordu: nesneler ve arka plan yerinde kalıyor,
     içerik sayfanın dışına taşıyordu. Artık sayfa ve İÇERİĞİ birlikte 90° döner. */
  const p=doc.pages[pageDlgIdx];if(!p)return;
  pgSnapshot(true);
  const W=p.w,H=p.h;
  const rot=(x,y)=>({x:H-y,y:x});                 // +90°: (x,y) → (H-y, x)
  const walk=o=>{
    if(o.type==='stroke'&&o.points){o.points=o.points.map(q=>{const r=rot(q.x,q.y);
      return Object.assign({},q,{x:r.x,y:r.y})});o._bb=null;if(typeof _inkCache!=='undefined')_inkCache.delete(o)}
    else if(o.type==='group'&&o.children)o.children.forEach(walk);
    else if(o.x!=null&&o.y!=null){
      /* Görsel ve metin kendi ORTASINDAN döner; en ve boy değişmez. */
      const k=o.type==='text'?metinKutu(o):{x0:o.x,y0:o.y,x1:o.x+(o.w||0),y1:o.y+(o.h||0)},cx=(k.x0+k.x1)/2,cy=(k.y0+k.y1)/2,r=rot(cx,cy);
      o.x+=r.x-cx;o.y+=r.y-cy;if(o.sil)o.sil=o.sil.map(q=>({x:q.x+r.x-cx,y:q.y+r.y-cy,r:q.r}));
      o.rot=aciDuz((o.rot||0)+Math.PI/2);o._bb=null;
    }
  };
  p.layers.forEach(l=>l.objects.forEach(walk));
  p.bgRot=(((p.bgRot||0)+90)%360);
  [p.w,p.h]=[H,W];
  p._edge=null;p._edgeN=null;
  invalidateLayout();fit();renderPages();if(window.LIB)LIB.dirty();
  toast.action('Sayfa 90° döndürüldü','Geri al',()=>{if(pgUndo())toast('Geri alındı ✔')});
});
$('#pgDel').addEventListener('click',()=>{if(doc.pages.length===1)return toast.error('Son sayfa silinemez — belgede en az bir sayfa kalmalı.');
  const nm=doc.pages[pageDlgIdx]&&doc.pages[pageDlgIdx].name||('Sayfa '+(pageDlgIdx+1));
  pageDlg.close();
  pgDestructive('“'+nm+'” silindi',()=>{
    sayfaCikar(pageDlgIdx)})});

function renderLayers(){const el=$('#layList');if(!el)return;el.innerHTML='';const p=page();
  [...p.layers].reverse().forEach(l=>{
    const d=document.createElement('div');d.className='lay'+(l.id===curLayerId?' on':'');
    const eye=document.createElement('button');eye.className='icobtn'+(l.visible?' on':'');
    eye.innerHTML=l.visible?'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>':'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m2 2 20 20M6.7 6.7C3.6 8.8 2 12 2 12s3.5 7 10 7c1.9 0 3.6-.5 5-1.2M10.6 5.1C11 5 11.5 5 12 5c6.5 0 10 7 10 7s-.9 1.8-2.6 3.5"/></svg>';
    eye.addEventListener('click',e=>{e.stopPropagation();l.visible=!l.visible;selection=[];redraw();renderLayers();LIB.dirty()});
    const lock=document.createElement('button');lock.className='icobtn'+(l.locked?' on':'');
    lock.innerHTML=l.locked?'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>':'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.7-1.5"/></svg>';
    lock.addEventListener('click',e=>{e.stopPropagation();l.locked=!l.locked;renderLayers();LIB.dirty()});
    const nm=document.createElement('span');nm.className='nm';nm.textContent=l.name;
    nm.addEventListener('dblclick',async e=>{e.stopPropagation();const v=await askText('Katman adı','',l.name);if(v){l.name=v;renderLayers();if(window.LIB)LIB.dirty()}});
    const op=document.createElement('input');op.type='range';op.min=10;op.max=100;op.value=l.opacity*100;op.title='Katman opaklığı';
    op.addEventListener('input',e=>{l.opacity=e.target.value/100;redraw();LIB.dirty()});op.addEventListener('pointerdown',e=>e.stopPropagation());
    const del=document.createElement('button');del.className='icobtn';del.innerHTML='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>';
    del.addEventListener('click',e=>{e.stopPropagation();if(p.layers.length===1)return toast('Son katman silinemez');
      snapshot();p.layers=p.layers.filter(x=>x!==l);if(curLayerId===l.id)curLayerId=p.layers[p.layers.length-1].id;redraw();renderLayers()});
    d.append(eye,lock,nm,op,del);
    d.addEventListener('click',()=>{curLayerId=l.id;renderLayers()});
    el.appendChild(d);
  });
}
$('#layAdd').addEventListener('click',()=>{const p=page();snapshot();const l=newLayer('Katman '+(p.layers.length+1));p.layers.push(l);curLayerId=l.id;renderLayers();LIB.dirty();toast('Katman eklendi')});
$('#layGroupBtn').addEventListener('click',groupSelection);
$$('#p-layers .chip[data-al]').forEach(b=>b.addEventListener('click',()=>alignSelection(b.dataset.al)));
function renderStickers(){const el=$('#stkGrid');el.innerHTML='';
  const mk=(data)=>{const b=document.createElement('button');b.className='stk';
    if(data.emoji)b.textContent=data.emoji;else{const im=document.createElement('img');im.src=data.src;b.appendChild(im)}
    b.addEventListener('click',()=>{activeSticker=data;$$('.stk').forEach(x=>x.classList.remove('on'));b.classList.add('on');setTool('sticker')});
    el.appendChild(b)};
  importedStickers.forEach(mk);
  EMOJI.forEach(e=>mk({emoji:e}));
}
$('#stkImport').addEventListener('click',()=>$('#stkInp').click());
$('#stkInp').addEventListener('change',e=>{const files=[...e.target.files];let n=0;
  files.forEach(f=>{const r=new FileReader();r.onload=()=>{importedStickers.unshift({src:r.result});if(++n===files.length){renderStickers();saveOpts();toast(n+' çıkartma içe aktarıldı')}};r.readAsDataURL(f)});
  e.target.value=''});

/* ============================================================
   İÇE / DIŞA AKTARMA
============================================================ */
let imgTarget='object';
function loadScript(src){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>rej(Error('yüklenemedi'));document.head.appendChild(s)})}
$('#importBtn').addEventListener('click',()=>pickFile('.pdf,.notis,image/*','object'));
/* .notis GERİ AÇMA (madde 20)
   "Düzenlenebilir proje dosyası" dışa aktarılıyor ama geri açılamıyordu —
   tek yönlü bir formattı. Artık doğrulanıp kütüphaneye eklenir ve açılır. */
/* PROJE PAKETİ — tek dosyada her şey: sayfalar, çizimler ve (varsa) PDF'in
   kendisi. Başka bilgisayarda da aynen açılır. */
function blobB64(b){return new Promise((rs,rj)=>{const r=new FileReader();
  r.onload=()=>rs(String(r.result).split(',')[1]||'');r.onerror=()=>rj(r.error);r.readAsDataURL(b)})}
async function notisPaket(){
  const o={v:2,app:'notis',title:doc.title,pages:doc.pages.map(p=>serializePage(p))};
  if(doc.pages.some(pdfSanal)){
    const k=window.proPdfHD&&proPdfHD.kaynak();
    if(!k)throw new Error('PDF kaynağı henüz hazır değil — birkaç saniye sonra yeniden dene');
    o.pdf=await blobB64(k);if(proPdfHD.sifre())o.pdfPw=proPdfHD.sifre();
  }
  return JSON.stringify(o,jsonSafe);
}
async function importNotis(f){
  try{
    const txt=await f.text();
    let o;try{o=JSON.parse(txt)}catch(_){throw new Error('dosya okunamadı (geçerli JSON değil)')}
    const pages=o&&o.pages;
    if(!Array.isArray(pages)||!pages.length)throw new Error('içinde sayfa yok');
    for(const p of pages){
      if(!p||typeof p!=='object')throw new Error('sayfa yapısı bozuk');
    }
    pages.forEach(p=>{sanitizePage(p);p.id=p.id||uid();
      p.layers.forEach(l=>{l.id=l.id||uid();(l.objects||[]).forEach(hydrate)})});
    const title=(o.title||f.name.replace(/\.notis$/i,''))||'Proje';
    const nid=uid();
    if(o.pdf){const bin=await(await fetch('data:application/pdf;base64,'+o.pdf)).blob();
      if(!await LIB.putBlob(nid+'::__pdf',bin))throw new Error('PDF kaynağı kaydedilemedi — depolama dolu olabilir');
      if(o.pdfPw)await LIB.putBlob(nid+'::__pdfpw',o.pdfPw)}
    const id=await LIB.saveExternal(title,pages,o.pdf?'pdf':'board',nid);
    await LIB.openWork(id);
    toast('“'+title+'” açıldı — '+pages.length+' sayfa 📂');
  }catch(err){toast.kritik('.notis dosyası açılamadı: '+(err&&err.message||err))}
}
$('#fileInp').addEventListener('change',async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  const hedef=imgTarget;imgTarget='object';        // yapışkan hedef sıfırlanır
  if(/\.notis$/i.test(f.name)){await importNotis(f);return}
  if(isPdfFile(f)){await importPDF(f);return}
  /* Ne uzantı ne MIME bir şey söylemiyorsa dosyanın ilk baytlarına bakılır:
     adı bozulmuş ya da MIME'ı boş gelen PDF'ler de açılır. */
  if(!/^image\//.test(f.type||'')&&await sniffPdf(f)){await importPDF(f);return}
  const r=new FileReader();
  /* SESSİZ BAŞARISIZLIK KAPATILDI: görsel olarak çözülemeyen dosyada eskiden
     hiçbir şey olmuyordu — ne bir şey açılıyor ne hata görünüyordu. */
  r.onerror=()=>toast.kritik('Dosya okunamadı: '+(f.name||''));
  r.onload=()=>{const im=new Image();
    im.onerror=()=>toast.kritik('“'+(f.name||'dosya')+'” desteklenen bir görsel ya da PDF değil.');
    im.onload=()=>{
    if(hedef==='bg'){const p=doc.pages.find(q=>q.id===arkaId)||page();pgSnapshot();p.bgImg=im;p.bg=r.result;p.bgRot=0;redraw();renderPages();LIB.dirty();toast('Görsel özel arka plan olarak ayarlandı')}
    else{snapshot();const p=page();const w=Math.min(420,im.width);const h=w*im.height/im.width;
      const rct=stage.getBoundingClientRect();const off=curOff();
      const cx=boardMode()?(rct.width/2-view.x)/view.s:(p.w/2), cy=boardMode()?(rct.height/2-view.y)/view.s:(p.h/2);
      const o={type:'image',x:cx-w/2,y:cy-h/2,w,h,rot:0,src:r.result,_img:im,opacity:1};
      layer().objects.push(o);selection=[o];setTool('select');redraw();toast('Görsel eklendi — sürükleyip boyutlandırabilirsin')}
  };im.src=r.result};
  r.readAsDataURL(f);
});
/* Görseli tahtaya yerleştir — dosya seçiciyle birebir aynı akış, bildirimsiz */
/* İçe aktarılan dikdörtgeni referans düzene göre yerleştir:
   sol-üst köşeye kenar payıyla · YATAY ise genişlik ağırlıklı,
   KARE/DİKEY ise yükseklik ağırlıklı büyük görünüm. */
function placeImportedRect(iw,ih){
  const r=stageRect||stage.getBoundingClientRect();
  const m=Math.round(Math.min(r.width,r.height)*.08);
  const land=iw/ih>=1.15;
  let W,H;
  if(land){W=r.width*.54;H=W*ih/iw;
    if(H>r.height*.78){H=r.height*.78;W=H*iw/ih}}
  else{H=r.height*.78;W=H*iw/ih;
    if(W>r.width*.54){W=r.width*.54;H=W*ih/iw}}
  const off=curOff();     // nesneler sayfa-yerel koordinatta durur: 2. sayfadan sonrası bu payı ister
  return {x:(m-view.x)/view.s-off.x, y:(m-view.y)/view.s-off.y, w:W/view.s, h:H/view.s, m, W, H};
}
function importImageFile(f,sira){if(!yazilabilir())return;if(window.LIB&&!doc.pages.some(p=>p.bg))LIB.tag('image',f.name);const r=new FileReader();
  r.onerror=()=>toast.kritik('Dosya okunamadı: '+(f.name||''));
  r.onload=()=>{const im=new Image();im.onerror=()=>toast.kritik('“'+(f.name||'dosya')+'” açılamadı — dosya bozuk ya da görsel değil.');im.onload=()=>coz(im).then(()=>{
    if(!yazilabilir())return;snapshot();
    const g=placeImportedRect(im.width||300,im.height||200);   // referans yerleşim: sol-üst, orana göre boyut
    g.x+=(sira||0)*36/view.s;g.y+=(sira||0)*36/view.s;
    const o={type:'image',x:g.x,y:g.y,w:g.w,h:g.h,rot:0,src:r.result,_img:im,opacity:1};
    layer().objects.push(o);selection=[o];setTool('select');redraw();
  });im.src=r.result};
  r.readAsDataURL(f)}
let _yap=0;
function metinYapistir(t){
  if(!yazilabilir())return;snapshot();const c=viewCenterLocal(),en=Math.min(560,metinEnSinir())/Math.max(.05,view.s);
  const o={type:'text',x:0,y:0,text:'',size:DEF.text,color:penColor,opacity:1,font:textFont,align:'left'};
  o.text=metinSar(t.replace(/\r/g,'').replace(/\t/g,'    ').slice(0,20000).replace(/\s+$/,''),o,en);
  const b=metinKutu(o);o.x=c.x-(b.x1-b.x0)/2;o.y=Math.max(c.y-(b.y1-b.y0)/2,(viewInset().t+20-view.y)/view.s-curOff().y);
  layer().objects.push(o);selection=[o];setTool('select');redraw();renderSelInfo()}
/* Pano: kopyalanan/kesilen foto, ekran alıntısı veya PDF → Ctrl+V ile doğrudan tahtaya */
window.addEventListener('paste',e=>{
  if(document.activeElement&&/^(input|textarea)$/i.test(document.activeElement.tagName))return; // yazı alanlarına karışma
  if(document.querySelector('dialog[open]')||_yap)return;_yap=1;setTimeout(()=>{_yap=0},200);
  const items=e.clipboardData&&e.clipboardData.items,yz=e.clipboardData?e.clipboardData.getData('text/plain'):'';e.preventDefault();
  if(!(PANO.length&&yz&&yz.replace(/\r/g,'')===PANO_YAZI))for(const it of items||[]){
    if(it.kind!=='file')continue;
    const f=it.getAsFile();if(!f)continue;
    if(isPdfFile(f)){importPDF(f);return}
    if(f.type.startsWith('image/')){importImageFile(f);return}
  }
  if(yz.trim()&&PANO_YAZI!==null&&yz.replace(/\r/g,'')!==PANO_YAZI||yz.trim()&&!PANO.length)metinYapistir(yz);
  else pasteSelection();
});
/* Sürükle-bırak: foto veya PDF dosyasını tut, tahtaya bırak */
/* Bütün pencerede dinlenir: üst çubuğa ya da kütüphaneye bırakılan dosyayı
   tarayıcı kendisi açmaya kalkıyordu. */
const dosyaVar=e=>!!(e.dataTransfer&&[...e.dataTransfer.types||[]].includes('Files'));
window.addEventListener('dragover',e=>{if(dosyaVar(e))e.preventDefault()});
window.addEventListener('drop',e=>{if(!dosyaVar(e))return;e.preventDefault();
  const fs=[...e.dataTransfer.files];if(!fs.length)return;
  const ozel=fs.find(f=>/\.notis$/i.test(f.name)||/\.notisyedek$/i.test(f.name)||isPdfFile(f));
  if(ozel){if(/\.notisyedek$/i.test(ozel.name)){if(window.proYedek)proYedek.yukle(ozel);return}
    if(isPdfFile(ozel))importPDF(ozel);else importNotis(ozel);return}
  const g=fs.filter(f=>f.type.startsWith('image/'));
  if(!g.length){toast.kritik('Bu dosya türü sürükleyerek açılamıyor: '+fs[0].name);return}
  g.forEach((f,i)=>importImageFile(f,i));
});
/* ANINDA AÇILIŞ — PDF'in kendisi saklanır, sayfalar göründükçe taranır.
   Başarısız olursa (işçi çalışmıyor, bozuk yapı) eski, sayfa sayfa tarayan
   yola düşülür: importPDFTarama. */
async function importPDF(f){
  if(!(window.proPdfHD&&proPdfHD.ac&&window.LIB&&!window.__NOTIS_SRV&&typeof Worker!=='undefined'&&typeof OffscreenCanvas!=='undefined'))return importPDFTarama(f);
  const title=String(f&&f.name||'PDF').replace(/\.pdf$/i,''),id=uid();
  impStart(title,()=>proPdfHD.kapat());const kart=impEl,bitti=()=>{if(impEl===kart)impDone()},iptal=()=>{if(impCancelled&&impEl===kart)throw Object.assign(new Error('iptal'),{vazgec:1})};
  try{
    try{await LIB.saveNow()}catch(_){}
    const blob=new Blob([await f.arrayBuffer()],{type:'application/pdf'});
    if(!blob.size)throw new Error('Invalid PDF');iptal();
    proPdfHD.kapat();
    const m=await proPdfHD.ac(blob,true,o=>impStep(o.i,o.N));
    iptal();
    const pages=[];
    for(let i=0;i<m.N;i++)pages.push({id:uid(),name:(i+1)+'. sayfa',paper:'plain',bookmark:false,infinite:false,
      bg:'pdf:'+(i+1),pdfI:i+1,w:1000,h:Math.max(50,Math.round(1000*m.h[i]/m.w[i])),layers:[newLayer('Katman 1')]});
    let th='';
    try{const bm=await proPdfHD.kucuk(pages[0],440),c=document.createElement('canvas');c.width=bm.width;c.height=bm.height;
      c.getContext('2d').drawImage(bm,0,0);bm.close();th=c.toDataURL('image/jpeg',.82)}catch(_){}
    iptal();
    if(!await LIB.putBlob(id+'::__pdf',blob))throw Object.assign(new Error('depolama alanı yetersiz — kütüphaneden eski kayıtları silip yeniden dene'),{kesin:1});
    if(proPdfHD.sifre())await LIB.putBlob(id+'::__pdfpw',proPdfHD.sifre());
    await LIB.saveExternal(title,pages,'pdf',id,th);
    if(proPdfHD.kaynak()===blob)proPdfHD.kimlik(id);bitti();
    await LIB.openWork(id);
  }catch(err){
    const vazgecti=impCancelled&&impEl===kart;bitti();
    /* Yükleme sürerken başka bir çalışma (ya da ikinci bir PDF) açıldı:
       PDF servisi artık onundur, ona dokunulmaz. */
    if(err&&err.baska&&!vazgecti)return toast.uyar('“'+title+'” '+tr('açılmadı: bu sırada başka bir çalışma açıldı.'));
    /* Ekrandaki belge de bir PDF olabilir: onun kaynağı geri bağlanır. */
    proPdfHD.kapat();proPdfHD.kayittanYukle(LIB.currentId());
    if(err&&err.vazgec)return toast('PDF açılmadı');
    console.warn('PDF anında açılış:',err);
    if(err&&err.kesin)return toast.kritik('PDF eklenemedi — '+err.message);
    if(/Invalid PDF|Missing PDF|empty|zero bytes/i.test(err&&err.message))return toast.kritik('PDF açılamadı — dosya bozuk ya da PDF değil.');
    return importPDFTarama(f);
  }
}
async function importPDFTarama(f){
  let cancelWorker=null;
  /* total/atlanan/N YUKARI TAŞINDI: catch bloğu iptal mesajında total'a
     bakıyordu ama total try içinde tanımlıydı — iptalde catch'in kendisi
     ReferenceError atıyor, asıl hata kayboluyordu. */
  let total=0,atlanan=0,N=0;
  impStart((f&&f.name||'PDF')+' içe aktarılıyor',()=>{if(cancelWorker)try{cancelWorker()}catch(_){}});
  try{
    /* ÇEVRİMDIŞI ÖNCELİK — pdf.js ve worker uygulamanın İÇİNDE gömülüdür.
       Eskiden bu satır exe'de cdnjs.cloudflare.com'a düşüyordu; internet yoksa
       ya da kurumsal vekil sunucu varsa PDF özelliklerinin tamamı ölüydü. */
    const LB=location.origin;
    const N0=2000;
    let targetW=Math.min(2400,Math.max(1600,(screen.width||1920)*(window.devicePixelRatio||1)));
    /* OLED Ultra Görüntü: PDF sayfaları 4K dokuya kadar yüksek çözünürlükte
       örneklenir — yakınlaştırmada metinler jilet gibi kalır (video kaydı kalitesi). */
    if(S.oledUltra)targetW=Math.min(3840,Math.round(targetW*1.6));
    const buf=await f.arrayBuffer();
    /* VEKTÖR KAYNAĞI SAKLANIR — yakınlaştırınca sayfa bu kaynaktan yeniden
       taranır (pro-pdfhd.js). Burada bir KOPYA alınır, çünkü buf birazdan
       worker'a DEVREDİLİYOR (zero-copy) ve devredilen tampon kullanılamaz
       hâle gelir; kopyasını almazsak elimizde boş bir tampon kalırdı. */
    const pdfBaytKopya=buf.slice(0);
    const title=f.name.replace(/\.pdf$/i,'');
    const workId=uid();let chunk=[],chunkSira=[];
    /* ATLANAN SAYFALAR UNUTULMUYOR
       Render'ı zaman aşımına uğrayan ya da worker'ın askıda kaldığı sayfalar
       eskiden sessizce kayboluyordu — "PDF eksik yüklendi" şikâyetinin ikinci
       yarısı buydu. Numaraları biriktirilir, worker aşaması bittikten sonra
       ana iş parçacığında ikinci kez denenir ve doğru sıraya yerleştirilir. */
    const atlananlar=[];
    /* HD katmanı içe aktarma başlar başlamaz kurulur: kullanıcı ilk sayfa
       gelir gelmez yakınlaştırabilir ve o anda keskin görüntüyü alır. */
    try{ if(window.proPdfHD){const q=proPdfHD.kaynakKur(pdfBaytKopya,workId);if(q&&q.catch)q.catch(()=>{})}
      LIB.putBlob(workId+'::__pdf',new Blob([pdfBaytKopya],{type:'application/pdf'})) }catch(_){}
    const meta=()=>({id:workId,title,updatedAt:Date.now(),pages:total,kind:'pdf',thumb:window.__pdfThumb||'',res:window.__pdfRes||0});
    const flushChunk=async()=>{
      if(!chunk.length)return;
      const pagesJson=JSON.stringify(chunk);chunk=[];
      const siraJson=chunkSira.slice();chunkSira=[];
      if(window.__NOTIS_SRV){
        let lastErr=null;
        for(let a=0;a<3;a++){
          try{
            const r=await fetch('/lib/append',{method:'POST',headers:{'Content-Type':'application/json'},
              body:JSON.stringify({meta:meta(),pagesJson})});
            if(r.ok){lastErr=null;break}
            lastErr=new Error('sunucu '+r.status);
          }catch(e){lastErr=e}
          await new Promise(r2=>setTimeout(r2,400*(a+1)));
        }
        if(lastErr)throw new Error('kayıt yazılamadı: '+lastErr.message);
      }else{
        window.__pdfAll=(window.__pdfAll||[]).concat(JSON.parse(pagesJson));
        window.__pdfSira=(window.__pdfSira||[]).concat(siraJson);
        /* Kayıt DAİMA sayfa sırasında tutulur: ikinci denemede tamamlanan
           sayfalar sona eklendiği için sıralama olmadan belge karışırdı.
           Akış sırası zaten artan olduğundan bu, yalnız tamamlama sonrası
           gerçek iş yapar. */
        if(window.__pdfSira.length===window.__pdfAll.length){
          const ix=window.__pdfSira.map((v,i)=>i).sort((a2,b2)=>window.__pdfSira[a2]-window.__pdfSira[b2]);
          const bozuk=ix.some((v,i)=>v!==i);
          if(bozuk){
            window.__pdfAll=ix.map(i=>window.__pdfAll[i]);
            window.__pdfSira=ix.map(i=>window.__pdfSira[i]);
          }
        }
        try{
          await LIB.saveExternal(title,window.__pdfAll,'pdf',workId);
        }catch(e){
          /* Depolama kotası: mesaj açık ve eyleme dönük olmalı — eskiden
             bu hata sessizce yutuluyor, PDF kütüphaneye hiç düşmüyordu. */
          const kota=/quota|exceed|storage|NotEnough|full/i.test(String(e&&(e.name+' '+e.message)||e));
          throw new Error(kota
            ?('depolama alanı yetersiz — '+total+' sayfa yazıldı. Kütüphaneden eski '
              +'çalışmaları silip yeniden deneyin ya da PDF\'i daha küçük parçalara bölün.')
            :('kütüphaneye yazılamadı: '+(e&&e.message||e)));
        }
      }
      if(typeof LIB!=='undefined'&&LIB.renderLib)LIB.renderLib();
    };
    /* ARA KAYITLARIN MALİYETİ — KARE'DEN DOĞRUSALA
       Ara kayıt, içe aktarma yarıda kesilse bile sayfaların kütüphanede
       durmasını sağlıyor; bu korunmalı. Ama her 4 sayfada BELGENİN TAMAMI
       yeniden yazılıyordu: 40 sayfalık 110 KB'lık bir PDF için diske 84.8 MB,
       200 sayfalık bir PDF için ~2 GB yazma demek. Gerçek boyutta bir PDF'te
       bu ya kotayı doldurup içe aktarmayı öldürüyor ya da uygulamayı
       dakikalarca kilitliyordu — "yüklüyorum, kütüphaneye düşmüyor".
       Artık kayıt aralığı ikiye katlanarak büyüyor (8, 16, 32 … 256): toplam
       yazma son belgenin yaklaşık iki katında kalıyor, güvenlik ağı aynen
       sürüyor ve son kayıt her hâlükârda yapılıyor. */
    let nextSave=8;
    const maybeFlush=async()=>{
      if(chunk.length&&total>=nextSave){await flushChunk();nextSave=Math.min(nextSave*2,256)}
    };
    const mkThumb=async(bg,pw,ph)=>{try{
      const tc=document.createElement('canvas');tc.width=220;tc.height=Math.round(220*ph/pw);
      const tg=tc.getContext('2d');tg.imageSmoothingQuality='high';
      const im=new Image();await new Promise(r=>{im.onload=r;im.onerror=r;im.src=bg});
      tg.drawImage(im,0,0,tc.width,tc.height);window.__pdfThumb=tc.toDataURL('image/jpeg',.72)}catch(e){}};
    /* Worker koşulundan __NOTIS_SRV kaldırıldı: exe'de her zaman false olduğu için
   PDF içe aktarma DAİMA ana iş parçacığında çalışıyor, arayüz tamamen donuyordu.
   OffscreenCanvas varsa worker kullanılır — arayüz akıcı kalır. */
const canWorker=typeof Worker!=='undefined'&&typeof OffscreenCanvas!=='undefined';
    /* ANA İŞ PARÇACIĞI YOLU — HEM YEDEK HEM ESKİ TARAYICI YOLU
       Worker yolu tutmazsa (gömülü worker dosyasına erişilemez, OffscreenCanvas
       kısıtlı, WebView2 worker isteğini karşılamaz) eskiden içe aktarmanın
       tamamı ölüyordu ve hata bildirimler kapalı olduğu için görünmüyordu.
       Artık kanıtlanmış ana iş parçacığı yoluna düşülür: PDF her koşulda açılır. */
    const anaYol=async(buf2,bastan)=>{
      /* ÇEVRİMDIŞI ÖNCELİK: pdf.js uygulamanın içine gömülüdür. Önce gömülü
         kopya denenir (internet gerekmez, açılış anında hazır); yalnız o
         bulunamazsa CDN'e düşülür. Böylece PDF ve SLAYT içe aktarma
         internetsiz makinelerde de tam çalışır. */
      let PB=location.origin;
      if(!window.pdfjsLib){
        try{await loadScript(PB+'/pdf.js/3.11.174/pdf.min.js')}
        catch(e){PB='https://cdnjs.cloudflare.com/ajax/libs';await loadScript(PB+'/pdf.js/3.11.174/pdf.min.js')}
        pdfjsLib.GlobalWorkerOptions.workerSrc=PB+'/pdf.js/3.11.174/pdf.worker.min.js';
        window.__pdfBase=PB;
      }else PB=window.__pdfBase||PB;
      const pdf=await pdfjsLib.getDocument(Object.assign({data:buf2},
        /^https?:\/\/(cdnjs|unpkg|cdn)\./.test(PB)?{}:
          {standardFontDataUrl:PB+'/pdf.js/3.11.174/standard_fonts/',
           cMapUrl:PB+'/pdf.js/3.11.174/cmaps/',cMapPacked:true})).promise;
      N=Math.min(pdf.numPages,N0);
      let tw=targetW;
      if(N>250)tw=Math.min(tw,1400);else if(N>120)tw=Math.min(tw,1600);else if(N>60)tw=Math.min(tw,2000);
      const q=N>120?.86:.93;
      const cnv=document.createElement('canvas'),g=cnv.getContext('2d');
      for(let i=Math.max(1,bastan|0||1);i<=N;i++){
        try{
          const pg=await pdf.getPage(i);const vp1=pg.getViewport({scale:1});
          const vp=pg.getViewport({scale:Math.min(3.0,Math.max(1.15,tw/vp1.width))});
          cnv.width=Math.round(vp.width);cnv.height=Math.round(vp.height);
          await pg.render({canvasContext:g,viewport:vp}).promise;
          let bg=cnv.toDataURL('image/webp',q);if(!bg.startsWith('data:image/webp'))bg=cnv.toDataURL('image/jpeg',q+.02);
          if(total===0)await mkThumb(bg,cnv.width,cnv.height);
          chunk.push({id:uid(),name:title+' · s.'+i,paper:'plain',bookmark:false,infinite:false,
            bg,bgImg:undefined,w:1000,h:Math.round(1000*vp.height/vp.width),
            layers:[newLayer('Katman 1')],_undo:[],_redo:[]});
          chunkSira.push(i);
          total++;pg.cleanup&&pg.cleanup();
        }catch(pe){atlanan++;atlananlar.push(i)}
        await maybeFlush();
        impStep(i,N);
        if(impCancelled){await flushChunk();break}
        await new Promise(r=>requestAnimationFrame(r));
      }
      await flushChunk();cnv.width=cnv.height=0;
    };
    /* ATLANAN SAYFALARI İKİNCİ KEZ DENE — ana iş parçacığında, tek tek.
       Worker'da zaman aşımına uğrayan ya da askıda kalan sayfalar burada
       kurtarılır ve flushChunk sıralaması sayesinde belgede doğru yerine
       oturur. Burada da başarısız olan sayfa gerçekten atlanmış sayılır ve
       kullanıcıya kaç sayfanın atlandığı dürüstçe bildirilir. */
    const eksikTamamla=async(buf2,liste)=>{
      let PB=location.origin;
      if(!window.pdfjsLib){
        try{await loadScript(PB+'/pdf.js/3.11.174/pdf.min.js')}
        catch(e){PB='https://cdnjs.cloudflare.com/ajax/libs';await loadScript(PB+'/pdf.js/3.11.174/pdf.min.js')}
        pdfjsLib.GlobalWorkerOptions.workerSrc=PB+'/pdf.js/3.11.174/pdf.worker.min.js';
        window.__pdfBase=PB;
      }else PB=window.__pdfBase||PB;
      const pdf=await pdfjsLib.getDocument(Object.assign({data:buf2},
        /^https?:\/\/(cdnjs|unpkg|cdn)\./.test(PB)?{}:
          {standardFontDataUrl:PB+'/pdf.js/3.11.174/standard_fonts/',
           cMapUrl:PB+'/pdf.js/3.11.174/cmaps/',cMapPacked:true})).promise;
      const son=Math.min(pdf.numPages,N0);
      const cnv=document.createElement('canvas'),g=cnv.getContext('2d');
      let kurtarilan=0;
      for(const i of liste){
        if(impCancelled)break;
        if(!(i>=1&&i<=son))continue;
        try{
          const pg=await pdf.getPage(i);const vp1=pg.getViewport({scale:1});
          const vp=pg.getViewport({scale:Math.min(3.0,Math.max(1.15,targetW/vp1.width))});
          cnv.width=Math.round(vp.width);cnv.height=Math.round(vp.height);
          await pg.render({canvasContext:g,viewport:vp}).promise;
          let bg=cnv.toDataURL('image/webp',.93);
          if(!bg.startsWith('data:image/webp'))bg=cnv.toDataURL('image/jpeg',.95);
          chunk.push({id:uid(),name:title+' · s.'+i,paper:'plain',bookmark:false,infinite:false,
            bg,bgImg:undefined,w:1000,h:Math.round(1000*vp.height/vp.width),
            layers:[newLayer('Katman 1')],_undo:[],_redo:[]});
          chunkSira.push(i);
          total++;atlanan=Math.max(0,atlanan-1);kurtarilan++;
          pg.cleanup&&pg.cleanup();
        }catch(_){ /* gerçekten işlenemiyor: atlanmış kalır */ }
        await new Promise(r=>requestAnimationFrame(r));
      }
      cnv.width=cnv.height=0;
      return kurtarilan;
    };

    if(canWorker){
      /* İÇE AKTARMA ARTIK DURMUYOR — TUR TUR DEVAM EDİYOR
         Eski akış tek bir worker'a bağlıydı: worker bir sayfada askıda
         kalırsa 180 saniye beklenip reject ediliyor, o ana kadar
         KAYDEDİLMEMİŞ sayfalar çöpe gidiyor ve içe aktarma ölüyordu.
         Kullanıcının gördüğü "7 sayfa yüklendi, sonra dondu, 7 sayfa kaldı"
         tam olarak buydu.

         Artık her worker bir TUR'dur. Tur askıda kalırsa:
           · o ana kadarki sayfalar diske yazılır (ilerleme kaybolmaz),
           · takılan sayfa atlanmış sayılır,
           · bir SONRAKİ sayfadan yeni bir worker'la devam edilir
             (worker protokolündeki startAt alanı tam bunun içindi,
              bugüne dek hiç kullanılmamıştı).
         Turlar tükenirse kalan sayfalar kanıtlanmış ana iş parçacığı
         yolunda tamamlanır. Böylece PDF her koşulda sonuna kadar yüklenir. */
      /* Bir sayfa için üst sınır. Worker'ın kendi sınırları 25+45+20 sn
         olduğundan 90 sn hiçbir gerçek sayfayı yanlışlıkla kesmez.
         __NOTIS_PAGE_TIMEOUT yalnız testlerin bu süreyi kısaltması için
         vardır; uygulamada tanımlı değildir. */
      /* 100 sn, worker'ın kendi üst sınırlarının toplamından (25+45+20=90 sn)
         BİLEREK biraz yüksek: böylece yavaş bir sayfada önce worker'ın kendi
         zaman aşımı devreye girer, temiz bir 'skip' üretir ve akış hiç
         kesilmez. Bizim watchdog'umuz yalnız worker'ın tamamen sustuğu
         durumda (kilit, çökme) devreye girer. */
      const SAYFA_SURESI=Math.max(3000,+(window.__NOTIS_PAGE_TIMEOUT||100000));
      const TUR_SINIRI=12;             // takılma başına yeniden deneme

      const tur=(basla,bufT)=>new Promise(resolve=>{
        let w;
        try{w=new Worker(location.origin+'/libs/notis/pdf-import-worker.js')}
        catch(e){return resolve({hata:e,sonI:basla-1})}
        let pending=Promise.resolve(),wd=null,sonI=basla-1,kapandi=false;
        const kapat=sonuc=>{
          if(kapandi)return; kapandi=true;
          clearTimeout(wd); try{w.terminate()}catch(_){}
          resolve(sonuc);
        };
        /* Watchdog SAYFA başınadır, belge başına değil: worker her sayfaya
           başlarken yaşam belirtisi yollar, uzun bir sayfa donma sanılmaz. */
        const kick=()=>{clearTimeout(wd);wd=setTimeout(()=>kapat({takildi:sonI+1,sonI}),SAYFA_SURESI)};
        kick();
        w.onerror=e=>kapat({hata:new Error(e.message||'worker hatası'),sonI});
        w.onmessage=ev=>{
          kick();
          const m=ev.data;
          pending=pending.then(async()=>{
            if(kapandi)return;
            if(m.t==='n'){N=m.N}
            else if(m.t==='hb'){/* yalnız yaşam belirtisi — kick yeterli */}
            else if(m.t==='p'){
              if(total===0){await mkThumb(m.bg,m.pw,m.ph);window.__pdfRes=m.pw}
              /* pdfI / bgW: sayfanın VEKTÖR kaynağındaki yeri ve saklanan
                 bitmap'in piksel genişliği. İstek üzerine yüksek çözünürlüklü
                 yeniden tarama (pro-pdfhd.js) bu ikisine dayanır; ikisi de
                 serializePage ile kayda girer, yani belge yeniden açıldığında
                 da kullanılabilir. */
              chunk.push({id:uid(),name:title+' · s.'+m.i,paper:'plain',bookmark:false,infinite:false,
                bg:m.bg,bgImg:undefined,w:1000,h:Math.round(1000*m.ph/m.pw),
                pdfI:m.i,bgW:m.pw,
                layers:[newLayer('Katman 1')],_undo:[],_redo:[]});
              chunkSira.push(m.i);
              total++;sonI=m.i;ev.data.bg=null;
              await maybeFlush();
              impStep(m.i,N);
              if(impCancelled){try{w.postMessage({t:'cancel'})}catch(_){}return kapat({iptal:true,sonI})}
              if(!kapandi)w.postMessage({t:'ack'});
            }
            else if(m.t==='skip'){atlanan++;atlananlar.push(m.i);sonI=m.i;if(!kapandi)w.postMessage({t:'ack'})}
            else if(m.t==='done'){kapat({tamam:true,sonI})}
            else if(m.t==='err'){kapat({hata:new Error(m.m),sonI})}
          }).catch(e=>kapat({hata:e,sonI}));
        };
        cancelWorker=()=>{try{w.postMessage({t:'cancel'})}catch(_){}kapat({iptal:true,sonI})};
        w.postMessage({buf:bufT,targetW,cap:3.0,maxN:N0,base:LB,startAt:basla},[bufT]);
      });

      let basla=1,deneme=0,tamam=false,iptal=false,ilkTurHata=null;
      while(deneme<=TUR_SINIRI){
        /* ArrayBuffer worker'a DEVREDİLİR (zero-copy), yani her tur kendi
           kopyasını okumalı; ilk turda zaten elimizde olan kullanılır. */
        const bufT=(deneme===0&&basla===1)?buf:await f.arrayBuffer();
        const r=await tur(basla,bufT);
        if(r.iptal){iptal=true;break}
        if(r.tamam){tamam=true;break}
        /* İLERLEME HER KOŞULDA DİSKE YAZILIR */
        await flushChunk();
        if(deneme===0&&total===0){ilkTurHata=r.hata||new Error('worker yanıt vermedi');break}
        deneme++;
        let sonraki;
        if(r.takildi!=null){sonraki=r.takildi+1;atlanan++;atlananlar.push(r.takildi)}   // askıda kalan sayfa atlanır
        else if(r.sonI>=basla){sonraki=r.sonI+1}                  // hata ama ilerleme var
        else{sonraki=basla+1;atlanan++;atlananlar.push(basla)}   // hiç ilerleme yok → o sayfayı atla
        if(N&&sonraki>N){tamam=true;break}
        basla=sonraki;
        try{console.warn('PDF içe aktarma '+basla+'. sayfadan sürüyor (tur '+deneme+')')}catch(_){}
      }
      /* SON KISMİ YIĞIN HER KOŞULDA YAZILIR
         Tur 'done' ile bitince döngü break ediyor ve chunk'ta kalan
         sayfalar yazılmamış oluyordu. Kayıt aralığı 8'den başladığı için
         8 sayfadan kısa bir PDF'te HİÇ yazma olmuyor, kütüphanede kayıt
         oluşmuyor ve belge "bozuk" diye açılamıyordu. Tur nasıl biterse
         bitsin (tamam · iptal · turlar tükendi) burada yazılır; chunk
         boşsa işlem zaten hiçbir şey yapmaz. */
      await flushChunk();
      if(ilkTurHata){
        /* Worker hiç çalışmadı → kanıtlanmış ana iş parçacığı yolu */
        try{console.warn('PDF worker yolu tutmadı → ana iş parçacığına düşülüyor:',ilkTurHata)}catch(_){}
        chunk=[];delete window.__pdfAll;nextSave=8;
        await anaYol(await f.arrayBuffer(),1);
      }else if(!tamam&&!iptal&&!impCancelled){
        /* Turlar tükendi ama sayfa kaldı → kalanı ana yolda bitir */
        try{console.warn('PDF: worker turları tükendi, kalan sayfalar ana iş parçacığında')}catch(_){}
        await anaYol(await f.arrayBuffer(),basla);
      }
    }else{
      await anaYol(buf,1);
    }
    /* Atlanan sayfalar için ikinci deneme — belge eksik kalmasın */
    if(!impCancelled&&atlananlar.length){
      const kalan=[...new Set(atlananlar)].filter(i=>i>=1&&(!N||i<=N)).sort((a2,b2)=>a2-b2);
      if(kalan.length){
        try{
          try{
            /* Göstergede kullanıcıya ne olduğunu söyle; yeni bir içe aktarma
               oturumu AÇMADAN (impStart iptal durumunu sıfırlardı). */
            const d=impEl&&impEl.querySelector('.imp-d');
            if(d)d.textContent='Atlanan '+kalan.length+' sayfa yeniden deneniyor…';
          }catch(_){}
          const k=await eksikTamamla(await f.arrayBuffer(),kalan);
          await flushChunk();
          try{console.warn('PDF: ikinci denemede '+k+'/'+kalan.length+' sayfa kurtarıldı')}catch(_){}
        }catch(e){try{console.warn('PDF ikinci deneme yapılamadı:',e)}catch(_){}}
      }
    }
    delete window.__pdfAll;delete window.__pdfSira;delete window.__pdfThumb;delete window.__pdfRes;
    if(!total)throw new Error('hiçbir sayfa işlenemedi');
    let diskte=total;
    if(window.__NOTIS_SRV){try{
      const ms=await(await fetch('/lib')).json();
      const me=ms.find(x=>x.id===workId); if(me)diskte=me.pages;
    }catch(e){}}
    if(typeof LIB!=='undefined'&&LIB.renderLib)LIB.renderLib();
    if(diskte<total)
      toast.kritik('⚠ '+total+' sayfadan yalnız '+diskte+' tanesi kaydedilebildi.');
    else
      toast('“'+title+'” hazır — '+total+' sayfa'+(atlanan?' · '+atlanan+' sayfa atlandı':'')+' 📚');
    /* KRİTİK: içe aktarma bitince BELGEYİ AÇ. Eskiden PDF yalnız kütüphaneye
       yazılıyor, ekranda hiçbir şey değişmiyordu — kullanıcı 30 saniye bekleyip
       "hiçbir şey olmadı" diyordu. */
    impDone();
    if(!impCancelled&&workId&&window.LIB&&LIB.openWork)await LIB.openWork(workId);
  }catch(err){
    console.error(err);impDone();
    if(impCancelled)toast('İçe aktarma iptal edildi'+(total?' — '+total+' sayfa kütüphanede duruyor':''));
    /* GÖRÜNÜR HATA: eskiden bu mesaj bildirimler kapalı olduğu için hiç
       görünmüyordu; kullanıcı PDF'i yüklüyor, ekranda hiçbir şey olmuyor,
       kütüphanede de kayıt çıkmıyordu. Artık her hâlükârda bildirilir. */
    else toast.kritik('PDF eklenemedi — '+(err&&err.message||err));
  }
}
/* SAYFA İŞLEMLERİ İÇİN GERİ ALMA
   Sayfa silme/ekleme/çoğaltma Ctrl+Z kapsamında değildi ve onay da yoktu:
   tek tıkla kalıcı veri kaybı. Artık her yıkıcı sayfa işlemi önce bir anlık
   görüntü alır, kullanıcıya 8 saniyelik "Geri al" bildirimi gösterilir. */
/* UYGULAMA İÇİ ONAY / GİRİŞ PENCERESİ
   window.confirm ve window.prompt WebView2'de sistem penceresi olarak çıkar,
   tasarımla uyumsuzdur ve bazı yapılandırmalarda hiç görünmez. Bunlar yerine
   uygulamanın kendi <dialog> bileşeni kullanılır.
   askConfirm(): yıkıcı işlemlerde onay. type:'text' verilirse kullanıcının
   belirtilen kelimeyi (ör. SİL) yazması istenir. */
function askConfirm(o){
  return new Promise(res=>{
    const d=document.createElement('dialog');d.className='ask-dlg';
    const need=o.confirmWord||'';
    d.innerHTML='<div class="ask-w"><div class="ask-t"></div><div class="ask-d"></div>'+
      (need?'<input class="ask-in" type="text" autocomplete="off" spellcheck="false">':'')+
      (o.input!=null?'<input class="ask-in ask-val" type="text" autocomplete="off">':'')+
      '<div class="ask-r"><button type="button" class="ask-no"></button>'+(o.ucuncu?'<button type="button" class="ask-no ask-uc"></button>':'')+
      '<button type="button" class="ask-yes"></button></div></div>';
    d.querySelector('.ask-t').textContent=o.title||'Emin misin?';
    d.querySelector('.ask-d').innerHTML=o.body||'';
    d.querySelector('.ask-no').textContent=o.cancelText||'Vazgeç';
    if(o.ucuncu){const u=d.querySelector('.ask-uc');u.textContent=o.ucuncu;u.addEventListener('click',()=>done('ucuncu'))}
    const yes=d.querySelector('.ask-yes');
    yes.textContent=o.okText||'Devam et';
    if(o.danger)yes.classList.add('danger');
    const val=d.querySelector('.ask-val'),word=need?d.querySelector('.ask-in'):null;
    if(val)val.value=o.input||'';
    if(need){word.placeholder=need+' yaz';yes.disabled=true;
      word.addEventListener('input',()=>{yes.disabled=word.value.trim().toLocaleUpperCase('tr')!==need.toLocaleUpperCase('tr')})}
    const done=v=>{try{d.close()}catch(_){}setTimeout(()=>d.remove(),80);res(v)};
    d.querySelector('.ask-no').addEventListener('click',()=>done(null));
    yes.addEventListener('click',()=>done(val?(val.value||''):true));
    d.addEventListener('cancel',e=>{e.preventDefault();done(null)});
    d.addEventListener('keydown',e=>{
      e.stopPropagation();
      if(e.key==='Enter'&&e.target.closest&&e.target.closest('.ask-no'))return; // odak Vazgeç'teyse Enter vazgeçer
      if(e.key==='Enter'&&!yes.disabled&&(!need||word.value)){e.preventDefault();yes.click()}
    });
    document.body.appendChild(d);
    openDlg(d);
    setTimeout(()=>{const f=word||val||(o.ucuncu&&yes);if(f){f.focus();if(val)val.select()}},60);
  });
}
window.askConfirm=askConfirm;
/* prompt() yerine uygulama içi metin girişi */
function askText(title,body,def){return askConfirm({title,body:body||'',input:def==null?'':def,okText:'Tamam'})}
window.askText=askText;

/* Yıkıcı sayfa işlemi sarmalayıcısı: anlık görüntü + geri al bildirimi */
async function pgDestructive(msg,fn,soru){
  /* Bildirimler kapalıyken "Geri al" düğmesi ekranda görünmez; bu yüzden
     yıkıcı işlem ÖNCE onay ister. Bildirimler açıkken eski akış sürer. */
  if(!toastOn()){
    const ok=await askConfirm({title:soru||'Silinsin mi?',
      body:tr('Vazgeçersen Ctrl+Z ile geri alabilirsin.'),
      okText:'Devam et',danger:true});
    if(!ok)return false;
  }
  pgSnapshot();
  fn();
  if(window.LIB)LIB.dirty();
  toast.action(msg,'Geri al',()=>{if(pgUndo())toast('Geri alındı ✔')});
  return true;
}

/* ---- İÇE AKTARMA İLERLEME PENCERESİ (iptal edilebilir) ---------------- */
let impCancelled=false,impEl=null,impCancelFn=null;
function impStart(name,onCancel){
  impCancelled=false;impCancelFn=onCancel||null;
  if(impEl&&impEl.isConnected)impEl.remove();
  impEl=document.createElement('div');impEl.id='impWrap';
  impEl.innerHTML='<div class="imp-card"><div class="imp-t"></div>'+
    '<div class="imp-bar"><i></i></div><div class="imp-d">Hazırlanıyor…</div>'+
    '<button type="button" class="imp-x">İptal</button></div>';
  impEl.querySelector('.imp-t').textContent=name;
  impEl.querySelector('.imp-x').addEventListener('click',()=>{
    impCancelled=true;
    impEl.querySelector('.imp-d').textContent='İptal ediliyor…';
    try{if(impCancelFn)impCancelFn()}catch(_){}
  });
  document.body.appendChild(impEl);
  requestAnimationFrame(()=>impEl&&impEl.classList.add('in'));
  impNobetKur();
}
/* TAKILMA NÖBETÇİSİ — sessiz bekleme yok
   Bir sayfa uzun sürdüğünde gösterge son ilerlemede donup kalıyordu;
   kullanıcı açısından uygulama ölmüş gibi görünüyordu ("bir türlü yükleme
   tamamlanmıyor"). Artık son sayfanın üzerinden geçen süre sayılıyor ve
   gecikme GÖRÜNÜR oluyor: hangi sayfada, kaç saniyedir. İş sürüyor, yalnız
   yavaş — bunu söylemek bile kullanıcıyı bekleme körlüğünden kurtarır. */
let impSonAdim=0, impSonMetin='', impNobet=null;
function impNobetKur(){
  if(impNobet)clearInterval(impNobet);
  impSonAdim=Date.now();
  impNobet=setInterval(()=>{
    if(!impEl||!impEl.isConnected){clearInterval(impNobet);impNobet=null;return}
    const gec=(Date.now()-impSonAdim)/1000;
    if(gec<5)return;
    const d=impEl.querySelector('.imp-d');
    if(d)d.textContent=impSonMetin+'  ·  bu sayfa '+gec.toFixed(0)+' sn sürüyor…';
  },1000);
}
function impStep(i,n){
  if(!impEl||!impEl.isConnected)return;
  const pct=n?Math.round(i/n*100):0;
  impEl.querySelector('.imp-bar i').style.width=pct+'%';
  impSonMetin=n?(i+' / '+n+' sayfa  ·  %'+pct):(i+' sayfa');
  impEl.querySelector('.imp-d').textContent=impSonMetin;
  impSonAdim=Date.now();
}
function impDone(){
  if(impNobet){clearInterval(impNobet);impNobet=null}
  if(!impEl)return;const e=impEl;impEl=null;impCancelFn=null;
  e.classList.remove('in');setTimeout(()=>e.remove(),200);
}
                                                                                                                                                                                                                                                                                                                                                    
$('#exportBtn').addEventListener('click',()=>openDlg(expDlg));
$('#expGo').addEventListener('click',async()=>{
  const fmt=$('#expFmt').value;expDlg.close();
  const title=dosyaAdi(doc.title);
  if(fmt==='png'){
    if(scratch){ // Cozum modu: soru (sol) + cozum (sag) tek karede
      const sp=scratch.page;
      let b={x0:1e9,y0:1e9,x1:-1e9,y1:-1e9},any=false;
      for(const l of sp.layers){if(!l.visible)continue;
        for(const o of l.objects){const ob=bboxOf(o);any=true;
          b.x0=Math.min(b.x0,ob.x0);b.y0=Math.min(b.y0,ob.y0);
          b.x1=Math.max(b.x1,ob.x1);b.y1=Math.max(b.y1,ob.y1)}}
      if(!any){toast.uyar('Dışa aktarılacak içerik yok');return}
      const PAD=48, W=b.x1-b.x0+PAD*2, H=b.y1-b.y0+PAD*2;
      const k=clamp(2400/W,1,3);
      const c=document.createElement('canvas');
      c.width=Math.round(W*k);c.height=Math.round(H*k);
      const g=c.getContext('2d');INK.z=1;INK.q=k;
      g.scale(k,k);g.translate(-(b.x0-PAD),-(b.y0-PAD));
      g.fillStyle=kagitRengi();g.fillRect(b.x0-PAD,b.y0-PAD,W,H);
      for(const l of sp.layers){if(!l.visible)continue;
        g.save();g.globalAlpha=l.opacity;for(const o of cizimSirasi(l))drawObj(g,o);g.restore()}
      dl(c.toDataURL('image/png'),title+'-cozum.png');
      toast('Soru + çözüm tek görselde indirildi');
    }else{
      const p=page();
      if(p.infinite){
        /* Sonsuz tahta: sabit sayfa dikdörtgeni değil, İÇERİĞİN TAMAMI aktarılır —
           foto ve çizimler nerede olursa olsun hiçbiri kırpılmaz. */
        let b={x0:1e9,y0:1e9,x1:-1e9,y1:-1e9},any=false;
        for(const l of p.layers){if(!l.visible)continue;
          for(const o of l.objects){const ob=bboxOf(o);any=true;
            b.x0=Math.min(b.x0,ob.x0);b.y0=Math.min(b.y0,ob.y0);
            b.x1=Math.max(b.x1,ob.x1);b.y1=Math.max(b.y1,ob.y1)}}
        if(!any){toast.uyar('Dışa aktarılacak içerik yok');return}
        const PAD=48,W=b.x1-b.x0+PAD*2,H=b.y1-b.y0+PAD*2;
        const k=clamp(2600/Math.max(W,H),1,3);
        const c=document.createElement('canvas');c.width=Math.round(W*k);c.height=Math.round(H*k);
        const g=c.getContext('2d');INK.z=1;INK.q=k;
        g.scale(k,k);g.translate(-(b.x0-PAD),-(b.y0-PAD));
        g.fillStyle=boardBg();g.fillRect(b.x0-PAD,b.y0-PAD,W,H);
        paperPattern(g,p.paper,b.x0-PAD,b.y0-PAD,b.x1+PAD,b.y1+PAD);
        drawBoardStyle(g,b.x0-PAD,b.y0-PAD,b.x1+PAD,b.y1+PAD);
        for(const l of p.layers){if(!l.visible)continue;g.save();g.globalAlpha=l.opacity;for(const o of cizimSirasi(l))drawObj(g,o);g.restore()}
        dl(c.toDataURL('image/png'),title+'.png');
        toast('Tahtadaki tüm içerik PNG olarak indirildi ✓');
      }else{
        const k=2,c=document.createElement('canvas');if(pdfSanal(p))await proPdfHD.hazirla(p.id,p.w*k);c.width=p.w*k;c.height=p.h*k;renderPageTo(c,p,k);
        dl(c.toDataURL('image/png'),title+'.png');
      }
    }}
  else if(fmt==='notis'){
    await dl('data:application/json;base64,'+await blobB64(new Blob([await notisPaket()])),title+'.notis')}
  else if(fmt==='svg'){
    try{
      const p=scratch?scratch.page:doc.pages[cur];
      if(pdfSanal(p))await proPdfHD.hazirla(p.id,2400);
      const svg=pageToSVG(p);
      await dl('data:image/svg+xml;base64,'+btoa(unescape(encodeURIComponent(svg))),title+'.svg');
    }catch(err){toast.kritik('SVG oluşturulamadı: '+(err&&err.message||err))}
  }
  else if(fmt==='print'){
    /* YAZDIRMA (madde 75): sayfalar gerçek kâğıt ölçüsünde PDF'e basılır ve
       Windows'un kendi yazdırma zincirine devredilir. */
    const A=goApp();
    if(!A||!A.PrintDocument)return toast.error('Yazdırma yalnız masaüstü sürümünde kullanılabilir.');
    toast('Yazdırma hazırlanıyor…');
    try{
      const data=await buildPDFDataURL(title);
      if(!data)return;
      await A.PrintDocument(title+'.pdf',data);
      toast('Yazdırma penceresine gönderildi 🖨');
    }catch(err){if(!(err&&err.vazgec))toast.kritik('Yazdırılamadı: '+(err&&err.message||err))}
  }
  else{
    toast('PDF hazırlanıyor…');
    /* jsPDF de gömülüdür — çevrimdışı dışa aktarma çalışsın */
    try{if(!window.jspdf){try{await loadScript(location.origin+'/jspdf/2.5.1/jspdf.umd.min.js')}
      catch(e){await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js')}}
      /* GERÇEK KÂĞIT BOYUTU — yazdırınca ölçü tutsun.
         Eskiden unit:'px', format:[1000,1414] veriliyordu; jsPDF px'i 96 DPI
         kabul ettiği için çıktı 264×373 mm oluyordu (A4 değil). Yazdıran
         kullanıcının içeriği küçülüyor/kırpılıyordu. Artık her sayfa kendi
         gerçek kâğıt ölçüsüyle (mm) yazılır. */
      const data=await buildPDF();
      await dl(data,title+'.pdf');
      toast('PDF hazır — gerçek kâğıt ölçüsünde ✓')}
    catch(err){if(!(err&&err.vazgec))toast.kritik('PDF dışa aktarılamadı: '+(err&&err.message||err))}
  }
});
/* DIŞA AKTARMA — GERÇEK "FARKLI KAYDET" PENCERESİ
   Eskiden <a download> + dev boyutlu data: URL kullanılıyordu. WebView2'de
   data: URL'e gezinme ve büyük indirmeler güvenilir değil; başarısız olursa
   hiçbir hata görünmüyordu (toast da boştu) — kullanıcı "PNG kaydetmiyor"
   diyordu. Go tarafındaki App.ExportFile zaten yazılmış ama hiç bağlanmamıştı.
   Artık native pencere kullanılır, dönen yol kullanıcıya gösterilir ve
   "Klasörü aç" düğmesi sunulur. Go yoksa (tarayıcı) eski yola düşülür. */
function goApp(){try{return window.go&&window.go.main&&window.go.main.App}catch(_){return null}}
/* Dosya adında yalnız Windows'un kabul etmediği işaretler temizlenir. */
function dosyaAdi(t){return String(t||'').replace(/[\\/:*?"<>|\x00-\x1f]/g,' ').replace(/\s+/g,' ').replace(/[. ]+$/,'').trim().slice(0,120)||'notis'}
async function dl(url,name){
  const A=goApp();
  if(A&&A.ExportFile){
    try{
      const path=await A.ExportFile(name,url);
      if(!path)return null;                                  // kullanıcı vazgeçti
      toastShow('“'+name+'” kaydedildi',{action:'Klasörü aç',
        onAction:()=>{try{A.RevealFile&&A.RevealFile(path)}catch(_){}},ms:9000});
      return path;
    }catch(e){
      toast.kritik('Dosya kaydedilemedi: '+(e&&e.message||e));
      return null;
    }
  }
  try{const a=document.createElement('a');a.href=url;a.download=name;a.click();return name}
  catch(e){toast.kritik('Dosya indirilemedi: '+(e&&e.message||e));return null}
}
/* SVG DIŞA AKTARMA (madde 89)
   Uygulamanın tüm övünç kaynağı vektörel mürekkep ama dışa aktarma seçenekleri
   yalnız PNG / PDF (raster) ve kendi formatıydı; Illustrator/Figma'ya taşımak
   imkânsızdı. fillInkStroke'un ürettiği değişken kalınlıklı poligon doğrudan
   <path> olarak yazılabiliyor — dönüşüm neredeyse birebir. */
/* PDF üretimi — dışa aktarma ve yazdırma aynı yolu kullanır */
async function buildPDF(){
  const{jsPDF}=window.jspdf;let pdf=null;
  for(const p of doc.pages){
    const k=1.5,c=document.createElement('canvas');c.width=p.w*k;c.height=p.h*k;renderPageTo(c,p,k);
    const wCm=pageWidthCm(p), hCm=wCm*p.h/p.w;
    const wMm=+(wCm*10).toFixed(2), hMm=+(hCm*10).toFixed(2);
    const or=p.w>p.h?'l':'p';
    if(!pdf)pdf=new jsPDF({orientation:or,unit:'mm',format:[wMm,hMm]});
    else pdf.addPage([wMm,hMm],or);
    pdf.addImage(c.toDataURL('image/jpeg',.9),'JPEG',0,0,wMm,hMm);
    await new Promise(r=>requestAnimationFrame(r));      // arayüz akıcı kalsın
  }
  return pdf.output('datauristring');
}
async function buildPDFDataURL(){
  if(!window.jspdf){
    try{await loadScript(location.origin+'/jspdf/2.5.1/jspdf.umd.min.js')}
    catch(e){await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js')}
  }
  return buildPDF();
}
function svgEsc(t){return String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function pageToSVG(p){
  const parts=[];
  parts.push('<?xml version="1.0" encoding="UTF-8"?>');
  /* Sonsuz tahtada sabit bir sayfa yok: çizimin tamamı alınır */
  const _k=p.infinite?icerikKutusu(p,true):null,K=_k?{x:Math.floor(_k.x0-48),y:Math.floor(_k.y0-48),w:Math.ceil(_k.x1-_k.x0+96),h:Math.ceil(_k.y1-_k.y0+96)}:{x:0,y:0,w:p.w,h:p.h};
  parts.push('<svg xmlns="http://www.w3.org/2000/svg" width="'+K.w+'" height="'+K.h+
    '" viewBox="'+K.x+' '+K.y+' '+K.w+' '+K.h+'">');
  parts.push('<rect x="'+K.x+'" y="'+K.y+'" width="'+K.w+'" height="'+K.h+'" fill="'+kagitRengi()+'"/>');
  let _bg=p.bg;
  if(pdfSanal(p)){_bg=null;if(p.bgImg){const c=document.createElement('canvas');c.width=p.bgImg.width;c.height=p.bgImg.height;
    c.getContext('2d').drawImage(p.bgImg,0,0);_bg=c.toDataURL('image/jpeg',.94)}}
  if(_bg){const r=((p.bgRot||0)%360+360)%360,W=r%180?p.h:p.w,Hh=r%180?p.w:p.h;       // döndürülmüş sayfanın zemini de döner
    parts.push('<image href="'+svgEsc(_bg)+'" x="0" y="0" width="'+W+'" height="'+Hh+'" preserveAspectRatio="none"'+(r?' transform="'+(r===90?'translate('+p.w+' 0)':r===180?'translate('+p.w+' '+p.h+')':'translate(0 '+p.h+')')+' rotate('+r+')"':'')+'/>')}
  if(window.kagitSVG)parts.push(kagitSVG(p,K));
  const num=v=>(Math.round(v*100)/100);
  let maskeNo=1;
  const emitMetin=o=>{
    const op=(o.opacity==null?1:o.opacity);
    /* Yazı tipi, kalınlık, hizalama ve satırlar tuvaldekiyle aynı (textYaz) */
    const m=document.createElement('canvas').getContext('2d'),f=/^(\d+) [\d.]+px (.*)$/.exec(textFontCSS(o.size,1,o.font));
    m.font=textFontCSS(o.size,1,o.font);const a2=m.measureText('Hg').actualBoundingBoxAscent;m.textBaseline='top';
    const dy=a2-m.measureText('Hg').actualBoundingBoxAscent,hz=o.align||'left',w=hz==='left'?0:textOlc(o),x=hz==='center'?o.x+w/2:o.x+w;
    parts.push('<text xml:space="preserve" font-size="'+num(o.size)+'" font-weight="'+f[1]+'" font-family="'+svgEsc(f[2])+
      '" text-anchor="'+(hz==='center'?'middle':hz==='right'?'end':'start')+'" fill="'+(o.color||'#111827')+'" opacity="'+num(op)+'">'+
      String(o.text||'').split('\n').map((t,i)=>'<tspan x="'+num(x)+'" y="'+num(o.y+i*o.size*1.25+dy)+'">'+svgEsc(t)+'</tspan>').join('')+'</text>');
  };
  const emit=o=>{
    const op=(o.opacity==null?1:o.opacity);
    if(o.type==='group'&&o.children){parts.push('<g opacity="'+num(op)+'">');o.children.forEach(emit);parts.push('</g>');return}
    if(o.type==='text'&&o.rot){const k=metinKutu(o);parts.push('<g transform="rotate('+num(o.rot*180/Math.PI)+' '+num((k.x0+k.x1)/2)+' '+num((k.y0+k.y1)/2)+')">');emit({...o,rot:0});parts.push('</g>');return}
    if(o.type==='text'){
      /* Kısmi silinmiş metin: ekranda maske uygulanıyor, SVG'de de
         uygulanmalı — yoksa dosyada silinmiş harfler geri gelirdi. */
      if(o.sil&&o.sil.length){
        const mid='m'+(maskeNo++), b=bboxOf(o), pay=Math.max(4,o.size*.4);
        parts.push('<mask id="'+mid+'" maskUnits="userSpaceOnUse" x="'+num(b.x0-pay)+'" y="'+num(b.y0-pay)+
          '" width="'+num((b.x1-b.x0)+pay*2)+'" height="'+num((b.y1-b.y0)+pay*2)+'">'+
          '<rect x="'+num(b.x0-pay)+'" y="'+num(b.y0-pay)+'" width="'+num((b.x1-b.x0)+pay*2)+
          '" height="'+num((b.y1-b.y0)+pay*2)+'" fill="#fff"/>'+
          o.sil.map(q=>'<circle cx="'+num(q.x)+'" cy="'+num(q.y)+'" r="'+num(q.r)+'" fill="#000"/>').join('')+
          '</mask>');
        parts.push('<g mask="url(#'+mid+')">');
        emitMetin(o);
        parts.push('</g>');
        return;
      }
      emitMetin(o); return;
    }

    if(o.type==='image'&&o.src){
      parts.push('<image href="'+svgEsc(o.src)+'" x="'+num(o.x)+'" y="'+num(o.y)+
        '" width="'+num(o.w)+'" height="'+num(o.h)+'" opacity="'+num(op)+
        (o.rot?'" transform="rotate('+num(o.rot*180/Math.PI)+' '+num(o.x+o.w/2)+' '+num(o.y+o.h/2)+')':'')+'"/>');return}
    if(o.type!=='stroke'||!o.points||!o.points.length)return;
    if(o.bant||o.rgb||(o.fx&&(o.fx.s||o.fx.t||o.fx.g||o.fx.w))){
      const b=bboxOf(o),m=o.size*(o.rgb?3:1.5)+(o.fx&&o.fx.s?(o.fx.s.r||18)*1.5:0)+6,x=b.x0-m,y=b.y0-m,w=b.x1-b.x0+2*m,h=b.y1-b.y0+2*m,k=Math.min(3,6000/w,6000/h);
      const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w*k));c.height=Math.max(1,Math.ceil(h*k));const g=c.getContext('2d'),oz=INK.z,oq=INK.q;INK.z=1;INK.q=k;
      g.setTransform(k,0,0,k,-x*k,-y*k);const kip=o.fx&&o.fx.b;try{drawObj(g,kip?{...o,fx:{...o.fx,b:undefined}}:o)}finally{INK.z=oz;INK.q=oq}
      parts.push('<image href="'+c.toDataURL('image/png')+'" x="'+num(x)+'" y="'+num(y)+'" width="'+num(c.width/k)+'" height="'+num(c.height/k)+'"'+(kip?' style="mix-blend-mode:'+kip+'"':'')+'/>');return}
    if(o.nk){parts.push('<circle cx="'+num(o.points[0].x)+'" cy="'+num(o.points[0].y)+'" r="'+num(o.size*(o.tool==='hl'?.5:.62))+'" fill="'+(o.color||'#111827')+'" opacity="'+num(op)+'"/>');return}
    if(o.points.length<2)return;
    if(o.dol){const D='M'+o.points.map(q=>num(q.x)+' '+num(q.y)).join('L')+'Z';
      if(o.dol==='duz'){parts.push('<path d="'+D+'" fill="'+o.color+'" fill-rule="evenodd" opacity="'+num(op)+'"/>');return}
      const id='k'+(_kirpNo++);parts.push('<clipPath id="'+id+'"><path clip-rule="evenodd" d="'+D+'"/></clipPath><path d="'+D+'" fill="'+o.color+'" fill-rule="evenodd" opacity="'+num(op*.14)+'"/>');
      const g=o.ar||9,b=bboxOf(o);let s='';
      if(o.dol==='nokta'){for(let y=Math.floor(b.y0/g)*g,i=0;y<b.y1;y+=g*.86,i++)for(let x=Math.floor(b.x0/g)*g+(i&1?g/2:0);x<b.x1;x+=g)s+='M'+num(x)+' '+num(y)+'h0'}
      else for(const q of dolguCizgileri(o))s+='M'+num(q[0])+' '+num(q[1])+'L'+num(q[2])+' '+num(q[3]);
      parts.push('<path clip-path="url(#'+id+')" d="'+s+'" stroke="'+o.color+'" stroke-width="'+num(g*(o.dol==='nokta'?.34:.17))+'" stroke-linecap="round" opacity="'+num(op)+'"/>');return}
    if(o.bant){const a=o.points[0],b=o.points.at(-1);parts.push('<path d="M'+num(a.x)+' '+num(a.y)+'L'+num(b.x)+' '+num(b.y)+'" stroke="'+o.color+'" stroke-width="'+num(o.size)+'" opacity="'+num(o.acik?.13:1)+'"/>');return}
    const pts=(o.straight?o.points:proInkPts(o))||o.points,kesik=o.ds?' stroke-dasharray="'+(o.ds===2?'0.01 '+num(o.size*1.9+3):num(o.size*3.2+5)+' '+num(o.size*2.3+4))+'"':'';
    let d='M '+num(pts[0].x)+' '+num(pts[0].y);
    for(let i=1;i<pts.length-1;i++){
      const mx=(pts[i].x+pts[i+1].x)/2,my=(pts[i].y+pts[i+1].y)/2;
      d+=' Q '+num(pts[i].x)+' '+num(pts[i].y)+' '+num(mx)+' '+num(my);
    }
    d+=' L '+num(pts[pts.length-1].x)+' '+num(pts[pts.length-1].y);
    /* Dışa aktarım ekranla aynı karışımı kullanmalı; koyu tahtada ekranda
       "screen" görünüp SVG'de "multiply" yazılırsa vurgu dosyada kaybolur. */
    const yol=(k,ek)=>parts.push('<path d="'+d+'" fill="none" stroke="'+(o.color||'#111827')+'" stroke-width="'+
      num(o.size||2)+'" stroke-linecap="round" stroke-linejoin="round" opacity="'+num(op)+'"'+(k?' style="mix-blend-mode:'+(k==='source-over'?'normal':k)+'"':'')+(ek||'')+'/>');
    if(o.tool!=='hl'){yol('',kesik);return}
    const z=hlBolge(o);if(!z.r.length){yol(z.t);return}
    const bb=objBB(o),g=(o.size||2)*2+4,kutu='M'+num(bb.x0-g)+' '+num(bb.y0-g)+'H'+num(bb.x1+g)+'V'+num(bb.y1+g)+'H'+num(bb.x0-g)+'Z';
    const res=im=>{let s='';resimYolu({moveTo:(x,y)=>s+='M'+num(x)+' '+num(y),lineTo:(x,y)=>s+='L'+num(x)+' '+num(y),closePath:()=>s+='Z'},im);return s};
    const kirp=(D)=>{const id='k'+(_kirpNo++);parts.push('<clipPath id="'+id+'"><path clip-rule="evenodd" d="'+D+'"/></clipPath>');return id};
    [{m:z.t},...z.r].forEach((q,i,T)=>{const K=[];if(q.im)K.push(kirp(res(q.im)));for(let j=i+1;j<T.length;j++)K.push(kirp(kutu+res(T[j].im)));
      /* karışım, kırpma gruplarının DIŞINA yazılır: kırpılan grup kendi içinde yalıtılır */
      if(!K.length){yol(q.m);return}
      parts.push('<g style="mix-blend-mode:'+(q.m==='source-over'?'normal':q.m)+'">'+K.map(k=>'<g clip-path="url(#'+k+')">').join(''));yol('');parts.push(K.map(()=>'</g>').join('')+'</g>')});
  };
  for(const l of p.layers){
    if(!l.visible)continue;
    parts.push('<g opacity="'+num(l.opacity==null?1:l.opacity)+'">');
    cizimSirasi(l).forEach(emit);   // SVG de ekranla aynı sırayı kullanır
    parts.push('</g>');
  }
  parts.push('</svg>');
  return parts.join('\n');
}
window.pageToSVG=pageToSVG;

/* ============================================================
   SUNUM · ODAK · ÇÖZÜM
============================================================ */
let fadeTimer=null;
function enterPresent(){hideMiniBar();if(ringOpen)closeRing(false);
  if(presenting)return;presenting=true;
  document.documentElement.requestFullscreen?.().catch(()=>{});
  document.body.classList.add('present-out');  // 1) üst çubuk fade, ray/panel slide
  stage.classList.add('present-zoom');         // 2) tuval yumuşak zoom
  setTimeout(()=>{
    document.body.classList.remove('present-out');
    document.body.classList.add('present');
    setTool('laser');fitPresent();markPr();armFade();
  },360);
  setTimeout(()=>stage.classList.remove('present-zoom'),950)}
function exitPresent(){presenting=false;
  document.body.classList.remove('present','present-out');
  stage.classList.remove('present-zoom');
  document.body.classList.add('present-in');   // paneller yumuşakça geri süzülür
  setTimeout(()=>document.body.classList.remove('present-in'),480);
  if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
  toggleSpot(false);setTool('smart');fit()}
function armFade(){clearTimeout(fadeTimer);$('#presentBar').classList.remove('fade');
  fadeTimer=setTimeout(()=>$('#presentBar').classList.add('fade'),2600)}
{const wb=$('#webBtn');if(wb)wb.addEventListener('click',()=>{if(window.proWebAsk)window.proWebAsk()});}
/* ◧ PANEL GİZLEME DÖNGÜSÜ — tek tuş, üç durak:
   1. basış → sol panel (araç rayı) gizlenir
   2. basış → üst panel de gizlenir (ikisi kapalı: tam ekran tuval)
   3. basış → ikisi birden geri gelir
   Ayarlar › Kısayollar'dan tuş değiştirilebilir. */
function panelCycle(){
  const L=!!S.hideLeft, T=!!S.hideTop;
  if(!L&&!T){S.hideLeft=true;S.hideTop=false}
  else if(L&&!T){S.hideLeft=true;S.hideTop=true}
  else{S.hideLeft=false;S.hideTop=false}
  saveOpts();applyPanels(true);
}
/* ⬛ Siyah kaleme geç — hangi renkle yazıyorsan tek tuşla siyaha döner.
   (Uygulamanın varsayılan siyahı; fosforlu kendi sarısını korur.) */
function blackPen(){
  penColor='#111827';
  buildSwatches();
  if(typeof buildMiniBar==='function')try{buildMiniBar()}catch(_){}
  if(window.proCursorSync)try{window.proCursorSync()}catch(_){}
  drawOverlay();
}
/* 🌑 Karanlık mod — tüm uygulamayı (arayüz + tahta + belge) tek tuşla çevirir.
   Opsiyon modülü yüklü değilse sessizce hiçbir şey yapmaz. */
function toggleDark(){
  if(!window.proDark)return;
  window.proDark.toggle();
  const on=window.proDark.active();
  const b=$('#oDark');if(b)b.checked=on;
  toast(on?'Karanlık mod AÇIK 🌑':'Karanlık mod kapalı');
}
/* 🔭 Akıllı sığdır: slayt modunda slaydı, diğer hâllerde sayfayı/tahtayı
   çalışma alanına oturtur. Kısayol: Ayarlar › Kısayollar › 'Sığdır'. */
function fitSmart(){
  try{
    if(window.proSlideActive&&window.proSlideActive()&&window.proSlideFit){window.proSlideFit();return}
  }catch(e){}
  /* Önce yakınlaştırma öncesi görünüme dön; zaten oradaysak tam sığdır. */
  if(zoomGeriDon())return;
  fit();
}
/* 🔄 Boş tahta ↔ son çalışma geçişi (tek tuş, gidiş-dönüş).
   PDF/slayt/görsel üzerinde çalışırken basınca: bulunduğun sayfa ve görünüm
   hafızaya alınır, temiz bir boş tahta açılır. Aynı tuşa tekrar basınca
   çalışmana ve TAM bıraktığın yere (sayfa + yakınlaştırma + konum) dönersin. */
let swapWork=null, swapBoard=null;
function boardSwap(){
  try{
    if(scratch)exitScratch();
    const LIBX=window.LIB;
    if(!LIBX)return;
    if(!boardMode()){
      /* ÇALIŞMADAN TAHTAYA: yerini işaretle, mühürle, tahtayı aç.
         Daha önce tahtada bir şey yaptıysan o tahta AYNEN geri gelir. */
      swapWork={id:LIBX.currentId?LIBX.currentId():null,cur,view:{...view}};
      Promise.resolve(LIBX.guvenli()).then(ok=>{
        if(!ok)return;
        try{if(window.proSlideExit)window.proSlideExit()}catch(e){}
        LIBX.fresh(swapBoard&&swapBoard.id);     // aynı tahta aynı kayıtta kalır, her gidiş-dönüşte kopyası oluşmaz
        if(swapBoard&&swapBoard.doc&&swapBoard.doc.pages&&swapBoard.doc.pages.length){
          doc=swapBoard.doc;
          cur=clamp(swapBoard.cur|0,0,doc.pages.length-1);
          const L=doc.pages[cur].layers;curLayerId=L[L.length-1].id;
          selection=[];invalidateLayout();renderPages();renderLayers();updCornerPg();updUndoBtns();
          view.s=swapBoard.view.s;view.x=swapBoard.view.x;view.y=swapBoard.view.y;
          viewFitted=false;redraw();drawOverlay();
        }else{
          doc={title:'Adsız Tahta',pages:[]};seedDoc();cur=0;selection=[];
          invalidateLayout();renderPages();renderLayers();updCornerPg();updUndoBtns();
          setTool('smart');fit();
        }
      });
      return;
    }
    /* TAHTADAN ÇALIŞMAYA: tahtayı olduğu gibi hafızada tut, çalışmayı aç ve
       tam bıraktığın sayfaya + yakınlaştırmaya + konuma dön. */
    if(!swapWork||!swapWork.id)return;
    swapBoard={doc,cur,view:{...view},id:LIBX.currentId()};
    const m=swapWork;
    Promise.resolve(LIBX.openWork(m.id,true)).then(ok=>{
      if(ok===false){swapBoard=null;return}
      requestAnimationFrame(()=>{
        cur=clamp(m.cur|0,0,doc.pages.length-1);
        const L=doc.pages[cur].layers;curLayerId=L[L.length-1].id;
        invalidateLayout();markPages();renderLayers();updCornerPg();updUndoBtns();
        view.s=m.view.s;view.x=m.view.x;view.y=m.view.y;
        viewFitted=false;redraw();drawOverlay();
      });
    }).catch(()=>{});
  }catch(e){}
}
/* 🎲 Rastgele renge geç (kısayul atanabilir: Ayarlar › Kısayollar) —
   canlı, doygun ve mevcut renkten belirgin şekilde farklı bir renk üretir */
function randPenColor(){
  const cur=penColor;
  let hex=cur,guard=0;
  while(hex.toLowerCase()===cur.toLowerCase()&&guard++<8){
    const h=Math.floor(Math.random()*360),s=.62+Math.random()*.28,l=.34+Math.random()*.2;
    const f=n=>{const k=(n+h/30)%12;const a=s*Math.min(l,1-l);
      return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1))))};
    hex='#'+[f(0),f(8),f(4)].map(x=>x.toString(16).padStart(2,'0')).join('').toUpperCase();
  }
  penColor=hex;buildSwatches();
  if(typeof buildMiniBar==='function')try{buildMiniBar()}catch(_){}
  drawOverlay();
}
$('#prExit').addEventListener('click',exitPresent);
$('#prSmart').addEventListener('click',()=>{setTool('smart');markPr()});
$('#prPen').addEventListener('click',()=>{setTool('ball');markPr()});
$('#prHl').addEventListener('click',()=>{setTool('hl');markPr()});
$('#prEraser').addEventListener('click',()=>{setTool('eraser');markPr()});
$('#prUndo').addEventListener('click',undo);
$$('.pdot').forEach(d=>d.addEventListener('click',()=>{penColor=d.dataset.c;buildSwatches();markPr()}));
$('#prLaser').addEventListener('click',()=>{setTool('laser');markPr()});
$('#prSpot').addEventListener('click',()=>{toggleSpot();markPr()});
function markPr(){$('#prSmart').classList.toggle('on',tool==='smart');$('#prPen').classList.toggle('on',tool==='ball');
  $('#prHl').classList.toggle('on',tool==='hl');$('#prEraser').classList.toggle('on',tool==='eraser');
  $('#prLaser').classList.toggle('on',tool==='laser');$('#prSpot').classList.toggle('on',spotOn);
  $$('.pdot').forEach(d=>d.classList.toggle('on',d.dataset.c.toLowerCase()===penColor.toLowerCase()))}

/* Odak modu KALDIRILDI (kullanıcı isteği). Geriye kalan tek kalıntı da temizlendi:
   önceden KEYMAP'te tuşu, gövdede .focus sınıfı ve çıkış çipi duruyordu; Z'ye
   basan kullanıcının tüm panelleri kayboluyor ve nasıl çıkacağını bilemiyordu.
   Panel gizleme artık F9 döngüsüyle yapılıyor (Ayarlar › Kısayollar). */



/* ============================================================
   AYARLAR — sekmeler, klavye düzenleyici, bağlamalar
============================================================ */
$$('.set-tab').forEach(t=>t.addEventListener('click',()=>{
  if(!t.dataset.s)return;                       // Çıkış Yap gibi eylem düğmeleri pane açmaz
  $$('.set-tab').forEach(x=>x.classList.remove('on'));t.classList.add('on');
  $$('.set-pane').forEach(x=>x.classList.remove('on'));$('#sp-'+t.dataset.s).classList.add('on');
  if(typeof updPaneHead==='function')updPaneHead(t.dataset.s);
  if(t.dataset.s==='pens'&&typeof pkSizeCv==='function')requestAnimationFrame(pkSizeCv);
  if(t.dataset.s==='storage'&&window.LIB)LIB.fillPane();
}));
/* Kalıcı pencereyi GÜVENLE aç: zaten açıkken showModal() istisna fırlatır ve
   o tıklamanın geri kalanı hiç çalışmaz — "opsiyon açılmıyor" hatasının bir
   diğer kaynağı buydu. */
function openDlg(d){
  if(!d)return false;
  /* Odak pencerenin kendisinde başlar: ilk düğme ya da arama kutusu boş yere yanmasın */
  const odak=()=>{const a=document.activeElement;if(a&&a!==d&&d.contains(a)&&!a.hasAttribute('autofocus')&&!d.classList.contains('ask-dlg')){d.tabIndex=-1;d.focus({preventScroll:true})}return true};
  try{if(d.open)return true;d.showModal();return odak()}
  catch(_){try{d.close()}catch(_){}try{d.showModal();return true}catch(_){return false}}
}
window.openDlg=openDlg;
window.addEventListener('pointerup',()=>setTimeout(()=>{const a=document.activeElement;if(a&&a.type==='range'&&!a.closest('dialog'))a.blur()},0),true);
function openSettings(tab){openDlg(setDlg);try{syncSettingsUI()}catch(_){}if(tab){$$('.set-tab').forEach(x=>x.classList.toggle('on',x.dataset.s===tab));
  $$('.set-pane').forEach(x=>x.classList.toggle('on',x.id==='sp-'+tab))}
  const _cur=$$('.set-tab').find(x=>x.classList.contains('on'));
  if(typeof updPaneHead==='function'&&_cur)updPaneHead(_cur.dataset.s);
  if(typeof renderPenCards==='function'){renderPenCards();syncPenUI();requestAnimationFrame(pkSizeCv)}
  if(tab==='storage'&&window.LIB)LIB.fillPane();
  try{if(window.__healLogRefresh)window.__healLogRefresh()}catch(_){}}
const bindT=(id,key,cb)=>{const n=$(id);if(n)n.addEventListener('change',e=>{S[key]=e.target.checked;cb&&cb();saveOpts();redraw()})};
const bindR=(id,key,k=1,cb)=>{const n=$(id);if(n)n.addEventListener('input',e=>{S[key]=e.target.value*k;cb&&cb();saveOpts()})};
bindT('#sShape','shapeFix',renderOpts);bindT('#sSnapHl','snapHl',renderOpts);
bindT('#sSnapGrid','snapGrid');bindT('#sGuides','guides');bindT('#sAngle','angleSnap',renderOpts);
bindT('#sApplyDef','applyDefaults');bindT('#sWheelPage','wheelPage');

bindR('#sGrid','grid',1,()=>{$('#sGridOut').textContent=S.grid+' px';redraw()});
bindR('#sSpot','spot',1,()=>$('#sSpotOut').textContent=S.spot+' px · sunumda fare tekeriyle de ayarlanır');
bindR('#sSpotDim','spotDim',1,()=>{spotAlfa();
  $('#sSpotDimOut').textContent=S.spotDim>=100
    ? '%100 — dışarısı tamamen kapalı'
    : '%'+S.spotDim+' — dışarısı hafifçe görünür (fabrika: %88)'});
$('#sLaser').addEventListener('input',e=>{S.laser=e.target.value;saveOpts()});
setTimeout(()=>{if(/^#[0-9a-f]{6}$/i.test(S.laser||''))$('#sLaser').value=S.laser},0);
/* Tema kimlikleri NÖTRDÜR. Önceki sürümlerde iç kimlikler ve README, tanınmış
   marka adlarını taşıyordu; ticari dağıtımda bu doğrudan marka hakkı ihlali
   iddiasına açık bir yüzeydi. Görünen etiketler zaten kendi adlarımızdı.
   Eski kimlikler ayarlarda saklı olabileceği için açılışta eşlenir. */
const THEMES=[['ink','Notis','#161C38','#FFB454'],['light','Aydınlık','#F2F4FB','#E8930C'],
 ['crimson','Kızıl Gece','#141414','#D22C2C'],['midnight','Gece Mavisi','#0F1B33','#1F6FD0'],
 ['ice','Buz Mavisi','#161F2A','#1E9BD0'],['burgundy','Bordo','#1C1416','#A81F2E'],
 ['paper','Saf Beyaz','#FFFFFF','#D93B3B']];
const THEME_MIGRATE={netflix:'crimson',disney:'midnight',prime:'ice',rakuten:'burgundy',youtube:'paper'};
function normTheme(t){return THEME_MIGRATE[t]||t}
function renderThemes(){const el=$('#themeGrid');if(!el)return;el.innerHTML='';
  const curT=document.documentElement.dataset.theme||'ink';
  THEMES.forEach(([id,n,pc,ac])=>{const b=document.createElement('button');b.className='thm'+(curT===id?' on':'');
    b.innerHTML=`<span class="prev" style="background:${pc}"><b style="background:${ac}"></b></span>${n}`;
    b.addEventListener('click',()=>{document.documentElement.dataset.theme=id;renderThemes();saveOpts()});
    el.appendChild(b)})}
/* Solak düzeni artık S.leftHanded olarak saklanır — her açılışta sıfırlanmaz */
function applyLeftHanded(on){document.body.classList.toggle('solak',!!on);resize()}
$('#sLeft').addEventListener('change',e=>{S.leftHanded=e.target.checked;applyLeftHanded(S.leftHanded);saveOpts()});
/* "Köşe kontrollerini göster" anahtarı kaldırıldı; köşe kontrolleri
   fabrika ayarındaki gibi gizli kalır. */
bindT('#sMini','miniBar');bindT('#sRing','ring');
$('#sGrain').addEventListener('change',e=>{S.grain=e.target.checked;document.body.classList.toggle('nograin',!S.grain);saveOpts()});
/* ÖLÇÜ BİRİMİ AYARI
   Kalem donanımı opsiyonları (avuç reddi, eğim, farede basınç) KALDIRILDI:
   kullanıcı kalem hissinin 2.9.2 sürümündeki hâlinde kalmasını istedi ve
   bunların hepsi işaretçi/mürekkep yolunda duruyordu. Geriye yalnız ölçü
   birimi seçimi kaldı — bu kalemle ilgisizdir. */
/* Ayarlar › Opsiyonlar: ekran bildirimlerini tamamen açıp kapatan tek anahtar */
function buildNotifyUI(){
  /* Bildirim anahtarı artık Uygulama Ayarları kategorisinde yaşıyor; o kategori
     yoksa (eski düzen) Gelişmiş'e düşer. Başlık da orada hazır olduğu için
     burada ikinci kez yazılmaz. */
  const slot=document.getElementById('appNotify');
  const host=slot||document.getElementById('sp-opts');
  if(!host||host.dataset.notify)return false;
  host.dataset.notify='1';
  const d=document.createElement('div');
  d.innerHTML=(slot?'':'<div class="set-sec-t" style="margin-top:18px">Bildirimler</div>')+
    '<div class="set-row"><div><div class="t">🔔 Ekran Bildirimleri</div>'+
    '<div class="d">Kapalıyken çalışma ekranına <b>hiçbir bildirim düşmez</b> — ne bilgi ne uyarı ne hata. '+
    'Varsayılan kapalıdır. Bastırılan mesajlar yine de kaydedilir; merak edersen '+
    '<b>Ayarlar › Depolama › Son bildirimler</b> listesinden bakabilirsin.</div></div>'+
    '<label class="sw-toggle"><input type="checkbox" id="oNotify"><i></i></label></div>';
  while(d.firstChild)host.appendChild(d.firstChild);
  const i=document.getElementById('oNotify');
  i.checked=toastOn();
  i.addEventListener('change',()=>{
    try{localStorage.setItem('notis_notify',i.checked?'1':'0')}catch(_){}
    if(i.checked)toast('Ekran bildirimleri açık 🔔');
    else{document.querySelectorAll('#toastWrap .ntoast').forEach(x=>x.remove())}
  });
  return true;
}
function buildNotifySoon(n){if(buildNotifyUI()||n<=0)return;setTimeout(()=>buildNotifySoon(n-1),400)}
function buildPenHwUI(){
  const host=document.getElementById('sp-draw')||document.getElementById('sp-opts');
  if(!host||host.dataset.penhw)return false;
  host.dataset.penhw='1';
  const el=h=>{const d=document.createElement('div');d.innerHTML=h.trim();return d.firstChild};
  host.appendChild(el('<div class="set-sec-t" style="margin-top:18px">Ölçü</div>'));
  const seg=el('<div class="set-row"><div><div class="t">📏 Ölçü Birimi</div><div class="d">'+
    'Cetvel ve pergelin gösterdiği birim. Ölçek <b>sayfanın gerçek kâğıt boyutundan</b> hesaplanır '+
    '(A4 = 21 cm).</div></div>'+
    '<div class="pk-seg" id="sUnit" style="flex:0 0 auto">'+
    ['cm','mm','in'].map(u=>'<button type="button" data-v="'+u+'"'+((S.unit||'cm')===u?' class="on"':'')+'>'+u+'</button>').join('')+
    '</div></div>');
  seg.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{
    seg.querySelectorAll('button').forEach(x=>x.classList.remove('on'));
    b.classList.add('on');S.unit=b.dataset.v;saveOpts();drawOverlay()}));
  host.appendChild(seg);
  return true;
}
function buildPenHwSoon(n){if(buildPenHwUI()||n<=0)return;setTimeout(()=>buildPenHwSoon(n-1),400)}
/* ÇİZİM PANELİ SEGMENTLERİ
   Yumuşatma: motor commitStroke'ta passes=round(S.smooth*2) yapar — yani
   gerçekte yalnız 0, 1, 2 geçiş vardır. 101 kademeli bir kaydıraç bunun
   100 kademesini yutuyordu; artık denetim motorun gerçek çözünürlüğünde.
   Fabrika değeri .45 → round(.9)=1 geçiş; "Orta" (.5) → round(1)=1 geçiş.
   Yani fabrika ayarı ile BİREBİR aynı çıktıyı verir.
   Titreme azaltma: her kalemin kendi değeri var ve kalem değişince
   uygulanıyor. Buradaki denetim o yüzden SEÇİLİ KALEMİN değerini düzenler. */
const SM_VAL=[0,.5,1];
function smIndex(){const v=(typeof S!=='undefined'?S.smooth:.45)*2;const n=Math.round(v);return n<=0?0:(n===1?1:2)}
function syncDrawSegs(){
  $$('#sSmoothSeg button').forEach((b,i)=>b.classList.toggle('on',i===smIndex()));
  const c=(typeof pkCfg==='function')?pkCfg(typeof livePen!=='undefined'?livePen:'smart'):null;
  const si=c?(c.stab??2):(typeof PK_STABV!=='undefined'?PK_STABV.indexOf(S.stab):2);
  $$('#sStabSeg button').forEach((b,i)=>b.classList.toggle('on',i===si));
  const lbl=$('#sStabPen');
  if(lbl&&typeof pkNameOf==='function')lbl.textContent=pkNameOf(typeof livePen!=='undefined'?livePen:'smart');
}
$$('#sSmoothSeg button').forEach((b,i)=>b.addEventListener('click',()=>{
  S.smooth=SM_VAL[i];saveOpts();syncDrawSegs()}));
$$('#sStabSeg button').forEach((b,i)=>b.addEventListener('click',()=>{
  const c=(typeof pkCfg==='function')?pkCfg(livePen):null;
  if(c){c.stab=i;if(typeof savePK==='function')savePK()}
  S.stab=(typeof PK_STABV!=='undefined'?PK_STABV[i]:S.stab);
  saveOpts();syncDrawSegs();
  if(typeof syncPenUI==='function'&&setDlg.open)syncPenUI();
  if(typeof pkRender==='function')pkRender();
}));
function syncSettingsUI(){$('#sShape').checked=S.shapeFix;$('#sSnapHl').checked=S.snapHl;$('#sAngle').checked=S.angleSnap;$('#sSnapGrid').checked=S.snapGrid;
  /* Kayıtlı değer ile ekrandaki denetim aynı olsun */
  const T=(i,v)=>{const e=$(i);if(e)e.checked=!!v},R=(i,v)=>{const e=$(i);if(e)e.value=v},Y=(i,t)=>{const e=$(i);if(e)e.textContent=t};
  T('#sGuides',S.guides);T('#sWheelPage',S.wheelPage);R('#sGrid',S.grid);Y('#sGridOut',S.grid+' px');
  R('#sSpot',S.spot);Y('#sSpotOut',S.spot+' px · sunumda fare tekeriyle de ayarlanır');
  R('#sSpotDim',S.spotDim);Y('#sSpotDimOut',S.spotDim>=100?'%100 — dışarısı tamamen kapalı':'%'+S.spotDim+' — dışarısı hafifçe görünür (fabrika: %88)');
  $$('#sUnit button').forEach(b=>b.classList.toggle('on',b.dataset.v===(S.unit||'cm')))}
/* kalem varsayılanları */
const DEFIDS={text:'#dText'}; // kalem kalınlıkları Kalem Stüdyosu kartlarından yönetilir
for(const[k,id]of Object.entries(DEFIDS)){$(id).addEventListener('change',e=>{DEF[k]=clamp(+e.target.value||DEF[k],.5,80);
  e.target.value=DEF[k];if(S.applyDefaults&&tool===k){penSize=DEF[k];$('#sizeRng').value=penSize;$('#sizeOut').textContent=penSize}
  if(typeof saveOpts==='function')saveOpts()})}
/* KLAVYE DÜZENLEYİCİ
   ------------------------------------------------------------
   Buradaki kayıt modu (recAction) askıda kalırsa uygulamadaki TÜM kısayollar
   ölür: aşağıdaki yakalama aşamalı dinleyici her tuşu yutar ve ana klavye
   dinleyicisi baştan döner. Eskiden kayıt yalnız geçerli bir tuşla veya Esc
   ile bitiyordu; pencere kapatılırsa, odak kaybedilirse ya da desteklenmeyen
   bir tuşa basılırsa SONSUZA KADAR açık kalıyordu — "F9 bazen çalışmıyor,
   kapatıp açınca düzeliyor" şikâyetinin kaynağı buydu.
   Artık kayıt; geçerli tuş · Esc · pencere kapanışı · sekme değişimi · odak
   kaybı · dışarı tıklama · 10 sn zaman aşımı — bunların HERHANGİ biriyle
   güvenle biter, ve bittiğinde hiçbir tuşu yutmaz. */
let recAction=null, recStartT=0;
function recStop(msg){
  if(!recAction)return false;
  recAction=null;recStartT=0;
  try{renderKeys()}catch(_){}
  if(msg)toast(msg);
  return true;
}
function recStart(act){
  recAction=act;recStartT=performance.now();
}
function renderKeys(){const el=$('#keyList');el.innerHTML='';
  for(const[act,lbl]of Object.entries(KEYLABELS)){
    const row=document.createElement('div');row.className='set-row';
    const kb=document.createElement('kbd');kb.className='k';kb.textContent=(KEYMAP[act]||'—').toUpperCase();
    kb.addEventListener('click',e=>{e.stopPropagation();const again=recAction===act;if(recAction)renderKeys();
      if(again)return;recStart(act);
      const nb=[...el.querySelectorAll('kbd.k')][Object.keys(KEYLABELS).indexOf(act)];
      if(nb){nb.classList.add('rec');nb.textContent='tuşa bas…'}});
    row.innerHTML=`<div class="t">${lbl}</div>`;row.appendChild(kb);el.appendChild(row);
  }
}
window.addEventListener('keydown',e=>{
  if(!recAction)return;
  const k=/^[İı]$/.test(e.key)?'i':e.key.length===1?e.key.toLowerCase():e.key;
  /* Değiştirici tuşlar tek başına bir şey seçmez — kaydı da bozmaz */
  if(k==='Shift'||k==='Control'||k==='Alt'||k==='Meta'||k==='CapsLock')return;
  e.preventDefault();e.stopPropagation();
  if(k==='Escape'||k==='Tab'){recStop('Kısayol kaydı iptal edildi');return}
  if(/^([a-z0-9]|F([1-9]|1[0-2]))$/.test(k)){
    const act=recAction;
    for(const a in KEYMAP)if(KEYMAP[a]===k&&a!==act){KEYMAP[a]=null; // çakışmayı boşalt ve söyle
      if(KEYLABELS[a])toast.uyar(tr('Bu tuş artık şu eylemde değil:')+' '+tr(KEYLABELS[a]))}
    KEYMAP[act]=k;recStop();buildRail();saveOpts();toast('Kısayol güncellendi');return;
  }
  /* Desteklenmeyen tuş: kaydı ASKIDA BIRAKMA — iptal et ve klavyeyi serbest bırak */
  recStop('Bu tuş kısayol olarak kullanılamaz — kayıt iptal edildi');
},true);
/* Kayıt modunun kapanmasını garanti eden çıkışlar */
{const dlg=$('#setDlg');
 if(dlg){dlg.addEventListener('close',()=>recStop());
   dlg.addEventListener('cancel',()=>recStop());
   dlg.addEventListener('pointerdown',ev=>{if(recAction&&!(ev.target instanceof HTMLElement&&ev.target.matches('kbd.k')))recStop()},true);}
 $$('.set-tab').forEach(t=>t.addEventListener('click',()=>recStop()));}
$('#keyReset').addEventListener('click',()=>{KEYMAP={...KEYDEF};recStop();buildRail();saveOpts();toast('Kısayollar sıfırlandı')});
$('#setBtn').addEventListener('click',()=>openSettings());
/* TAM EKRAN — masaüstü gövdesinde tarayıcı API'si çalışmaz.
   Düğme requestFullscreen/exitFullscreen çağırıyordu. Bu, tarayıcıda
   çalışır ama uygulama WebView2 içinde koştuğu için orada sessizce hiçbir
   şey yapmaz: düğmeye basınca bir şey olmuyordu. Masaüstünde pencere
   durumunu Go tarafı yönetir (SetFullscreen/IsFullscreen — sunum modunun
   da kullandığı yol); tarayıcıda eski davranış aynen korunur.
   F11 de aynı işleve bağlandı: WebView2 bu tuşu kendiliğinden işlemiyor. */
function goApp(){try{return window.go&&window.go.main&&window.go.main.App}catch(_){return null}}
async function tamEkranAc(){
  const A=goApp();
  if(A&&A.SetFullscreen&&A.IsFullscreen){
    try{const simdi=await A.IsFullscreen();await A.SetFullscreen(!simdi);
      try{toast(!simdi?'Tam ekran — F11 ile çık':'Tam ekrandan çıkıldı')}catch(_){}
      return true}catch(_){}
  }
  try{if(document.fullscreenElement)document.exitFullscreen();
      else document.documentElement.requestFullscreen();return true}catch(_){}
  return false;
}
window.tamEkranAc=tamEkranAc;
$('#fs2Btn').addEventListener('click',()=>{tamEkranAc()});
$('#homeBtn').addEventListener('click',async()=>{
  if(window.LIB&&!await LIB.guvenli())return;   // kayıt bitmeden ya da kullanıcı onaylamadan eldeki iş bırakılmaz
  if(scratch)exitScratch();
  if(presenting)exitPresent();
  if(window.LIB)LIB.fresh();               // mevcut çalışmayı mühürle, yeni oturum aç
  bosTahta();toast('Yeni boş tahta hazır')});
function bosTahta(){
  if(scratch)exitScratch();
  try{if(window.proPdfHD)proPdfHD.kapat()}catch(_){}
  doc={title:'Adsız Tahta',pages:[]};seedDoc();cur=0;selection=[];
  invalidateLayout();renderPages();renderLayers();updCornerPg();updUndoBtns();
  setTool('smart');fit()}
$('#undoBtn').addEventListener('click',undo);$('#redoBtn').addEventListener('click',redo);
$('#zoomIn').addEventListener('click',()=>setZoom(view.s*1.2));
$('#zoomOut').addEventListener('click',()=>setZoom(view.s/1.2));
$('#zoomLbl').addEventListener('click',()=>fitSmart());
$('#pgPrev').addEventListener('click',()=>gotoPage(cur-1));
$('#pgNext').addEventListener('click',()=>gotoPage(cur+1));

/* ============================================================
   KLAVYE
============================================================ */
window.addEventListener('keydown',e=>{
  if(recAction)return;
  if(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'||e.target.tagName==='SELECT')return;
  /* Açık bir pencerede (ayarlar, dışa aktarma, onay) odak bir DÜĞMEDEYKEN
     kısayollar tuvale gidiyordu: kullanıcı ayarlarda gezerken farkında olmadan
     araç değiştiriyor, hatta Backspace ile nesne siliyordu. */
  try{if(document.activeElement&&document.activeElement.closest&&document.activeElement.closest('dialog'))return}catch(_){}
  if(document.querySelector('dialog[open]'))return;
  /* Türkçe klavyede Caps Lock açıkken 'i' tuşu 'İ' gönderir */
  const k=/^[İı]$/.test(e.key)?'i':e.key.length===1?e.key.toLowerCase():e.key;
  if(e.code==='Space'&&document.activeElement&&document.activeElement.matches&&document.activeElement.matches('button:focus-visible,a:focus-visible'))return;
  if(e.code==='Space'&&!spaceHeld){spaceHeld=true;stage.style.cursor='grab';e.preventDefault();return}
  if(e.ctrlKey||e.metaKey){
    if(k==='z'){e.preventDefault();e.shiftKey?redo():undo();return}
    if(k==='y'){e.preventDefault();redo();return}
    if(e.repeat&&'gdkbvsnpcx'.includes(k)){e.preventDefault();return}
    if(k==='g'&&!e.altKey){e.preventDefault();e.shiftKey?ungroupSelection():groupSelection();return}
    if(k==='d'){e.preventDefault();duplicateSelection();return}
    if(k==='a'){e.preventDefault();selection=page().layers.flatMap(l=>l.locked||!l.visible?[]:l.objects);redraw();renderSelInfo();return}
    if(k==='k'){e.preventDefault();openPalette();return}
    if(k==='b'){e.preventDefault();toggleBookmark();return}
    if(k==='g'&&e.altKey){e.preventDefault();gotoPageAsk();return}
    if(k===']'){e.preventDefault();zOrder(e.shiftKey?'front':'up');return}
    if(k==='['){e.preventDefault();zOrder(e.shiftKey?'back':'down');return}
    /* ---- SEKTÖR STANDARDI KOMBİNASYONLAR ----
       Bunlar her uygulamada aynıdır ve burada hiç yoktu: kopyala/kes/yapıştır,
       kaydet, yakınlaştırma sıfırlama, yazdır, yeni sayfa. */
    if(k==='c'){e.preventDefault();copySelection(false);return}
    if(k==='x'){e.preventDefault();copySelection(true);return}
    /* Tarayıcının 'paste' olayı beklenir: panoda görsel ya da yazı olabilir.
       Olay hiç gelmezse (pano boş) uygulamanın kendi panosu yapıştırılır. */
    if(k==='v'){_yap=0;setTimeout(()=>{if(!_yap)pasteSelection()},120);return}
    if(k==='s'){e.preventDefault();
      if(window.LIB)LIB.elleKaydet();
      return}
    if(k==='0'){e.preventDefault();fitSmart();return}
    if(k==='1'){e.preventDefault();setZoom(1);return}
    if(k==='p'){e.preventDefault();const b2=$('#exportBtn');if(b2)b2.click();return}
    if(k==='n'){e.preventDefault();const b3=$('#pgAdd');if(b3)b3.click();return}
    if(k==='+'||k==='='){e.preventDefault();setZoom(view.s*1.2);return}
    if(k==='-'){e.preventDefault();setZoom(view.s/1.2);return}
    return;
  }
  const act=Object.keys(KEYMAP).find(a=>KEYMAP[a]===k);
  if(act&&!e.altKey){
    e.preventDefault();if(e.repeat)return;
    const tm={select:1,pan:1,smart:1,ball:1,fountain:1,pencil:1,hl:1,rgb:1,eraser:1,text:1,line:1,compass:1,prot:1,kova:1,damla:1,bant:1};
    if(act==='kenar'){OZEL.cetvel();return}
    if(act==='simetri'){OZEL.simetri();return}
    if(act==='oynat'){OZEL.oynat();return}
    if(tm[act]){setTool(act);return}
    if(act==='shapes'){toggleShapePop();return}
    if(act==='fit'){fitSmart();return}
    if(act==='randColor'){randPenColor();return}
    if(act==='boardSwap'){boardSwap();return}
    if(act==='panelCycle'){panelCycle();return}
    if(act==='blackPen'){blackPen();return}
    if(act==='darkMode'){toggleDark();return}
    if(act==='solve'){solveClick();return}
    /* Sonradan eklenen eylemler. Hepsi tuş atamasından değiştirilebilir;
       varsayılanları KEYDEF'te. */
    if(act==='laser'){setTool('laser');return}
    if(act==='spot'){toggleSpot();return}
    if(act==='wipe'){wipeBoard();return}
    if(act==='sidePanel'){const b=$('#sideBtn');if(b)b.click();return}
    if(act==='zoom100'){setZoom(1);return}
    if(act==='rgbCycle'){
      try{
        if(tool!=='rgb')setTool('rgb');
        const M=window.proNeon&&window.proNeon.modes;
        if(M&&M.length){const i=M.findIndex(x=>x[0]===window.proNeon.mode());
          window.proNeon.set(M[(i+1)%M.length][0]);}
      }catch(_){}
      return;
    }
  }
  /* Köşeli parantezler: kalem kalınlığı bir adım ince / kalın. Tek tuşla
     ayarlanabilen kısayollar yalnız harf ve rakam olabildiği için bunlar
     sabittir; Ctrl'lü hâlleri katman sırasıdır, karışmaz. */
  if((k==='['||k===']')&&!e.ctrlKey&&!e.metaKey){
    const r=$('#sizeRng'); if(r){
      const ad=+r.step||.5, v=Math.max(+r.min,Math.min(+r.max,(+r.value)+(k===']'?ad:-ad)));
      r.value=String(v); r.dispatchEvent(new Event('input',{bubbles:true}));
      e.preventDefault(); return;
    }
  }
  if(k==='x'&&!e.altKey&&!Object.values(KEYMAP).includes('x')){swapPen();return}
  if(['1','2','3','4','5','6'].includes(k)&&!Object.values(KEYMAP).includes(k)){applyFav(+k-1);return}
  if(k==='+'||k==='=')setZoom(view.s*1.2);
  if(k==='-')setZoom(view.s/1.2);
  /* Backspace yazı yazdığını sanan kullanıcının nesnelerini siliyordu —
     artık yalnız seçim aracı aktifken ve bir seçim varken siler. */
  if(k==='Delete'||(k==='Backspace'&&tool==='select'&&selection.length))deleteSelection();
  if(e.altKey&&k==='ArrowDown'){e.preventDefault();gotoBookmark(1);return}
  if(e.altKey&&k==='ArrowUp'){e.preventDefault();gotoBookmark(-1);return}
  if(k==='PageUp'||(presenting&&k==='ArrowLeft'))gotoPage(cur-1);
  if(k==='PageDown'||(presenting&&k==='ArrowRight'))gotoPage(cur+1);
  if(k==='F11'){e.preventDefault();document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()}
  if(k==='Escape'&&yarimIs()){jestGeriSar();return}      // süren işi bırak, başka hiçbir şeye dokunma
  if(presenting&&k==='s'){toggleSpot();markPr()}
  if(k==='Escape'&&spotOn){toggleSpot(false);if(presenting)markPr();return}
  if(k==='Escape'){
    if(palWrap.classList.contains('on')){closePalette();return}
    if(ringOpen){closeRing(false);return}
    hideMiniBar();
    if(presenting)exitPresent();
    else if(scratch)exitScratch();
    else{if(tool==='solve')setTool('smart');selection=[];lineDraft=null;compassDraft=null;solveDraft=null;redraw();drawOverlay()}}
  if(k==='?')openSettings('keys');   // kısayollar Klavye sekmesinde
});
window.addEventListener('keyup',e=>{if(e.code==='Space'){spaceHeld=false;stage.style.cursor=tool==='pan'?'grab':'default'}});


/* ============================================================
   YÜZEN MİNİ ARAÇ ÇUBUĞU (PDF #2)
   Çizim bitince ya da fare sağ tık (kısa) — imlecin yanında belirir
============================================================ */
const miniBar=$('#miniBar');let miniTimer=null;
function buildMiniBar(){
  miniBar.innerHTML='';
  SWATCH.slice(0,5).forEach(c=>{const b=document.createElement('button');b.className='msw'+(c.toLowerCase()===penColor.toLowerCase()?' on':'');b.style.background=c;b.title=c;
    b.addEventListener('click',()=>{penColor=c;buildSwatches();buildMiniBar();styleSelection({color:c});armMini()});miniBar.appendChild(b)});
  const sep=()=>{const s=document.createElement('span');s.className='msep';miniBar.appendChild(s)};
  sep();
  const rng=document.createElement('input');rng.type='range';rng.min=1;rng.max=40;rng.step=.5;rng.value=penSize;rng.title='Kalınlık';
  rng.addEventListener('input',e=>{penSize=+e.target.value;$('#sizeRng').value=penSize;$('#sizeOut').textContent=penSize;styleSelection({size:penSize});armMini()});
  rng.addEventListener('pointerdown',()=>clearTimeout(miniTimer));
  miniBar.appendChild(rng);
  sep();
  const mk=(html,title,fn)=>{const b=document.createElement('button');b.className='mbtn';b.title=title;b.innerHTML=html;
    b.addEventListener('click',()=>{fn();armMini()});miniBar.appendChild(b)};
  mk('<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>','Geri al (Ctrl+Z)',undo);
  mk('<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 21h8"/><path d="m15 5 4 4L7.5 20.5 2 22l1.5-5.5L15 5z"/></svg>','Kurşun kalem (P)',()=>{setTool('pencil');hideMiniBar()});
  mk('<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21H7z"/><path d="M22 21H7"/><path d="m5 11 9 9"/></svg>','Silgi (E)',()=>{setTool('eraser');hideMiniBar()});
  if(favs.length){sep();
    favs.slice(0,3).forEach((f,i)=>{const b=document.createElement('button');b.className='msw';b.style.background=f.color;b.title=f.name+' · '+f.size+'px';
      b.addEventListener('click',()=>{applyFav(i);buildMiniBar();armMini()});miniBar.appendChild(b)});
  }
}
function showMiniBar(cx,cy){
  if(!S.miniBar||presenting||ringOpen)return;
  buildMiniBar();
  miniBar.classList.add('on');
  const w=miniBar.offsetWidth,h=miniBar.offsetHeight;
  miniBar.style.left=clamp(cx+16,10,innerWidth-w-10)+'px';
  miniBar.style.top=clamp(cy+20,64,innerHeight-h-10)+'px';
  requestAnimationFrame(()=>miniBar.classList.add('vis'));
  armMini();
}
function armMini(){clearTimeout(miniTimer);miniTimer=setTimeout(hideMiniBar,2800)}
function hideMiniBar(){clearTimeout(miniTimer);if(!miniBar.classList.contains('on'))return;
  miniBar.classList.remove('vis');setTimeout(()=>miniBar.classList.remove('on'),200)}
miniBar.addEventListener('pointerenter',()=>clearTimeout(miniTimer));
miniBar.addEventListener('pointerleave',armMini);

/* ============================================================
   HAREKET HALKASI (PDF #11-12)
   Sağ tuşu BASILI TUT → araçlar imlecin etrafında · bırakınca seçilir
   Kısa sağ tık (fare) → mini araç çubuğu · Stylus yan tuşu → önceki kalem
============================================================ */
const gring=$('#gring');let ringOpen=false,ringHot=-1,rightState=null;
/* ============================================================
   HAREKET HALKASI — sağ tuşu BASILI TUT
   Tasarım: beş YAPRAK biçimli dilim (pasta dilimi değil), aralarında
   boşluk, koyu dolgu + ışıyan amber kenar. Göbekte GERİ AL / YİNELE:
   sol yarı geri al, sağ yarı yinele. Göbeğin tam ortasında küçük bir
   ölü bölge var — halka imlecin üstünde açıldığı için, kıpırdamadan
   bırakınca yanlışlıkla geri alma OLMAZ.
   Kısa sağ tık (fare) → mini araç çubuğu · Stylus yan tuşu → önceki kalem
============================================================ */
/* Halka simgeleri ORTAK tablodan gelir (ICON/ico) — tek kaynak, tek dil.
   Halkada daha büyük basıldığı için çizgi biraz inceltilir. */
const RICON=new Proxy({},{get:(_,k)=>ico(String(k),29,2.0)});
const RIW='stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none"';
const RIA='stroke="var(--ic-acc)" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" fill="none"';
const _RS=(d,sz)=>'<svg width="'+(sz||30)+'" height="'+(sz||30)+'" viewBox="0 0 32 32">'+d+'</svg>';
/* --- BİRİNCİ HALKA: beş seçenek + göbekte geri al / yinele --- */
const RING=[
 {n:'Seçim',    ic:'select', fn:()=>setTool('select')},
 {n:'Kalem',    ic:'ball',   fn:()=>ringSub('pens')},
 {n:'Silgi',    ic:'eraser', fn:()=>setTool('eraser')},
 {n:'Metin',    ic:'text',   fn:()=>setTool('text')},
 {n:'Şekiller', ic:'shapes', fn:()=>ringSub('shapes')},
];
/* Şekil çarkı — matematik figürlerinin en çok kullanılan 11'i + Tümü */
const RING_SHAPES=(()=>{
  const pick=['Kare','Daire','Üçgen','Elips','Koordinat','Sayı Doğrusu','Parabol','Açı','Çember + r','Küp','Silindir'];
  const items=pick.map(nm=>{const f=SHAPES.find(x=>x[0]===nm);return f?{n:f[0],shp:f[1],
    fn:()=>insertShape(f[1])}:null}).filter(Boolean);
  items.push({n:'Tümü…',ic:'more',fn:()=>toggleShapePop()});
  return items;
})();
let ringItems=RING, ringMode='root', ringR0=78, ringR=186;
/* Kalem çarkı: 10 profesyonel kalem — CPENS ile birebir eşleşir */
const _PI=(d)=>_RS(d.replace(/@W/g,RIW).replace(/@A/g,RIA));
const RING_CPENS=[
 {n:'Akıllı ⭐',svg:_PI('<path @W d="M22.4 4.6a3 3 0 0 1 4.2 4.2L11.9 23.5 5.6 25.5l2-6.3z"/><path @A d="m25.4 19.2 1.2 2.8 2.8 1.2-2.8 1.2-1.2 2.8-1.2-2.8-2.8-1.2 2.8-1.2z"/>'),fn:()=>applyCPen(0)},
 {n:'Tükenmez',svg:_PI('<path @W d="M22.4 4.6a3 3 0 0 1 4.2 4.2L11.9 23.5 5.6 25.5l2-6.3z"/><path @A d="M17.5 27.4h9.5"/>'),fn:()=>applyCPen(1)},
 {n:'Dolma',svg:_PI('<path @W d="m18.6 8 9.4 9.4-12.5 12.5H6.1a.7.7 0 0 1-.7-.7v-8.7z"/><path @A d="M18.6 8l4.7-4.7a2.8 2.8 0 0 1 4 4L22.6 12"/>'),fn:()=>applyCPen(2)},
 {n:'Kurşun',svg:_PI('<path @W d="M17.4 5.4 26.6 14.6 10.6 30.6H1.4v-9.2z"/><path @A d="m17.4 5.4 4-4 9.2 9.2-4 4"/>'),fn:()=>applyCPen(3)},
 {n:'Fosforlu',svg:_PI('<path @W d="m12 14.6-8 8v4h12l4-4"/><path @A d="m29.4 16-6.1 6.1a2.7 2.7 0 0 1-3.7 0l-6.9-6.9a2.7 2.7 0 0 1 0-3.7l5.4-5.4"/>'),fn:()=>applyCPen(4)},
 {n:'Keçeli',svg:_PI('<path @W d="M16 2.6v8M10.6 10.6h10.8l1.4 10.8H9.2z"/><path @A d="M12 21.4v6.8h8v-6.8"/>'),fn:()=>applyCPen(5)},
 {n:'Teknik',svg:_PI('<path @W d="M16 2.6 2.6 29.4h26.8z"/><path @A d="M16 12v9.4"/>'),fn:()=>applyCPen(6)},
 {n:'Kaligrafi',svg:_PI('<path @W d="M5.4 27c5.4-1.4 8-4 9.4-8l6.8-12 5.4 5.4-12 6.8c-4 1.4-6.6 4-8 9.4z"/><path @A d="m18.6 9.4 4 4"/>'),fn:()=>applyCPen(7)},
 {n:'Fırça',svg:_PI('<path @W d="m12.1 15.9 10.8-10.8a3.8 3.8 0 1 1 5.4 5.4L17.5 21.4"/><path @A d="M9.4 20a4 4 0 0 0-4 4c0 1.8-3.4 2-2.7 2.7 1.4 1.5 3.3 2.7 5.4 2.7a5.4 5.4 0 0 0 5.4-5.4 4 4 0 0 0-4-4z"/>'),fn:()=>applyCPen(8)},
 {n:'Air Brush',svg:_PI('<circle cx="16" cy="16" r="2" fill="var(--rg-acc)"/><circle cx="9.4" cy="12" r="1.4" fill="currentColor"/><circle cx="22.6" cy="12" r="1.4" fill="currentColor"/><circle cx="9.4" cy="20" r="1.4" fill="currentColor"/><circle cx="22.6" cy="20" r="1.4" fill="currentColor"/><circle cx="16" cy="8" r="1.4" fill="currentColor"/><circle cx="16" cy="24" r="1.4" fill="currentColor"/><circle cx="5.4" cy="16" r="1.1" fill="currentColor"/><circle cx="26.6" cy="16" r="1.1" fill="currentColor"/>'),fn:()=>applyCPen(9)},
];
/* --- alt çarklar: hiçbir işlev kaybolmaz --- */
const RING_SUB={
  pens:()=>[
    {n:'Akıllı',  ic:'smart',   fn:()=>setTool('smart')},
    {n:'Tükenmez',ic:'ball',    fn:()=>setTool('ball')},
    {n:'Dolma',   ic:'fountain',fn:()=>setTool('fountain')},
    {n:'Kurşun',  ic:'pencil',  fn:()=>setTool('pencil')},
    {n:'Fosforlu',ic:'hl',      fn:()=>setTool('hl')},
    {n:'Renk',    ic:'color', fn:()=>ringSub('colors')},
    {n:'Pro Set', ic:'pro',   fn:()=>ringSub('cpens')},
    {n:'Araçlar', ic:'more',  fn:()=>ringSub('tools')},
  ],
  cpens:()=>RING_CPENS,
  colors:()=>SWATCH.map((c,i)=>({n:'',dot:c,hint:SWNAME[i]||c,
    on:()=>c.toLowerCase()===String(penColor).toLowerCase(),
    fn:()=>{penColor=c;buildSwatches();styleSelection({color:c})}})),
  tools:()=>[
    {n:'Cetvel', ic:'line',    fn:()=>setTool('line')},
    {n:'Pergel', ic:'compass', fn:()=>setTool('compass')},
    {n:'İletki', ic:'prot',    fn:()=>setTool('prot')},
    {n:'Lazer',  ic:'laser',   fn:()=>setTool('laser')},
    {n:'Sayfa',  ic:'page',    fn:()=>ringSub('page')},
    {n:'Temizle',ic:'wipe',    fn:()=>wipeBoard()},
  ],
  shapes:()=>RING_SHAPES,
  page:()=>[
    {n:'Yeni Sayfa',ic:'pgAdd',   fn:()=>$('#pgAdd').click()},
    {n:'Önceki',    ic:'pgPrev',  fn:()=>gotoPage(cur-1)},
    {n:'Sonraki',   ic:'pgNext',  fn:()=>gotoPage(cur+1)},
    {n:'Sığdır',    ic:'fit',     fn:()=>fitSmart()},
    {n:'Yer İmi',   ic:'bookmark',fn:()=>toggleBookmark()},
  ],
};
const RING_META={
  root:['Geri Al / Yinele',null], pens:['Kalemler','root'], cpens:['Pro Kalem Seti','pens'],
  colors:['Renk','pens'], tools:['Araçlar','pens'], shapes:['Şekiller','root'], page:['Sayfa','tools'],
};
/* ---------- YAPRAK GEOMETRİSİ ----------
   Yaprak, kalın-yuvarlak uçlu bir konturla şişirilerek elde edilir:
   poligon rc kadar İÇERİ çizilir, stroke-linejoin:round ile rc kadar
   dışarı şişer → köşeler kendiliğinden yuvarlanır. Böylece her köşe için
   ayrı yay hesabı yapmaya gerek kalmaz ve kenar kusursuz pürüzsüz olur. */
function petalPath(cx,cy,a0,a1,rIn,rOut,rc){
  const P=(r,a)=>[cx+Math.cos(a)*r, cy+Math.sin(a)*r];
  const ri=rIn+rc, ro=rOut-rc;
  const da=Math.asin(Math.min(.999,rc/Math.max(ri,1)));   // içte açısal pay
  const db=Math.asin(Math.min(.999,rc/Math.max(ro,1)));   // dışta açısal pay
  const o0=a0+db, o1=a1-db, i0=a0+da, i1=a1-da;
  const d=[];
  const N=10;
  for(let k=0;k<=N;k++){const a=o0+(o1-o0)*k/N;const[x,y]=P(ro,a);d.push((k?'L':'M')+x.toFixed(2)+' '+y.toFixed(2))}
  for(let k=N;k>=0;k--){const a=i0+(i1-i0)*k/N;const[x,y]=P(ri,a);d.push('L'+x.toFixed(2)+' '+y.toFixed(2))}
  d.push('Z');
  return d.join(' ');
}
function ringSub(kind){
  const items=(RING_SUB[kind]||(()=>RING))();
  ringMode=kind;
  fillRing(items,(RING_META[kind]||['',null])[0]);
  ringOpen=true;ringHot=-1;gring.classList.add('on');markRingHot();
}
function ringBack(){
  const par=(RING_META[ringMode]||[])[1];
  if(!par)return closeRing(false);
  if(par==='root'){ringMode='root';fillRing(RING,RING_META.root[0]);ringOpen=true;ringHot=-1;gring.classList.add('on');markRingHot();return}
  ringSub(par);
}
function fillRing(items,title){
  gring.querySelectorAll('.gwheel').forEach(x=>x.remove());
  ringItems=items;
  const N=items.length;
  const R=N<=5?194:(N<=6?198:(N>9?208:200));
  const R0=Math.round(R*(N<=6?.435:.335));
  ringR0=R0;ringR=R;
  const rc=N<=6?22:14;
  const wrap=document.createElement('div');wrap.className='gwheel'+(N<=5?' five':'');
  wrap.style.width=wrap.style.height=(R*2)+'px';
  wrap.style.margin=(-R)+'px 0 0 '+(-R)+'px';
  const NS='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(NS,'svg');
  svg.setAttribute('viewBox','0 0 '+(R*2)+' '+(R*2));
  svg.setAttribute('width',R*2);svg.setAttribute('height',R*2);
  svg.setAttribute('class','gpie');
  const seg=Math.PI*2/N, gap=(N<=6?0.072:0.05);
  items.forEach((it,i)=>{
    const mid=-Math.PI/2+i*seg, a0=mid-seg/2+gap, a1=mid+seg/2-gap;
    const d=petalPath(R,R,a0,a1,R0,R,rc);
    const edge=document.createElementNS(NS,'path');
    edge.setAttribute('d',d);edge.setAttribute('class','gedge');
    edge.setAttribute('stroke-width',(rc*2+2.4).toFixed(1));
    svg.appendChild(edge);
    const body=document.createElementNS(NS,'path');
    body.setAttribute('d',d);body.setAttribute('class','gwedge');body.dataset.i=i;
    body.setAttribute('stroke-width',(rc*2).toFixed(1));
    body.addEventListener('click',ev=>{ev.stopPropagation();ringHot=i;closeRing(true)});
    svg.appendChild(body);
  });
  /* göbek: geri al / yinele */
  const hubR=R0-9;
  const hubEdge=document.createElementNS(NS,'circle');
  hubEdge.setAttribute('cx',R);hubEdge.setAttribute('cy',R);hubEdge.setAttribute('r',hubR);
  hubEdge.setAttribute('class','ghubedge');svg.appendChild(hubEdge);
  const hub=document.createElementNS(NS,'circle');
  hub.setAttribute('cx',R);hub.setAttribute('cy',R);hub.setAttribute('r',hubR-1.4);
  hub.setAttribute('class','ghub');svg.appendChild(hub);
  wrap.appendChild(svg);
  /* göbek içeriği */
  const ctr=document.createElement('div');ctr.className='ghubtx';
  ctr.style.left=R+'px';ctr.style.top=R+'px';ctr.style.width=(hubR*1.9)+'px';
  ctr.innerHTML='<div class="ghub-arrows"><button class="gu" title="Geri Al">'+ico('undo',26,2.2)+'</button>'+
    '<button class="gr" title="Yinele">'+ico('redo',26,2.2)+'</button></div>'+
    '<b></b><small></small>';
  ctr.querySelector('.gu').addEventListener('click',ev=>{ev.stopPropagation();ringHot=-2;closeRing(true)});
  ctr.querySelector('.gr').addEventListener('click',ev=>{ev.stopPropagation();ringHot=-3;closeRing(true)});
  wrap.appendChild(ctr);
  /* dilim içerikleri */
  items.forEach((it,i)=>{
    const mid=-Math.PI/2+i*seg, rr=(R0+R)/2+(N<=5?6:4);
    const d=document.createElement('div');d.className='gseg'+(it.dot?' dot':'')+(it.on&&it.on()?' sel':'');
    d.dataset.i=i;
    d.style.left=(R+Math.cos(mid)*rr)+'px';d.style.top=(R+Math.sin(mid)*rr)+'px';
    const ic=it.dot?('<i class="gdot" style="background:'+it.dot+'"></i>')
      :(it.shp?`<svg width="28" height="28" viewBox="0 0 100 100"><path d="${polysToPath(it.shp)}" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>`
      :(it.svg||RICON[it.ic]||''));
    d.innerHTML=ic+(it.n?'<span>'+it.n+'</span>':'');
    wrap.appendChild(d)});
  gring.appendChild(wrap);
}
function buildRing(){fillRing(RING,RING_META.root[0]);ringMode='root'}
/* geriye dönük adlar */
function morphRingToShapes(){ringSub('shapes')}
function morphRingToPens(){ringSub('pens')}
function openRing(x,y){buildRing();ringOpen=true;ringHot=-1;
  gring.style.left=clamp(x,196,innerWidth-196)+'px';
  gring.style.top=clamp(y,202,innerHeight-202)+'px';
  gring.classList.add('on');markRingHot()}
function closeRing(run){
  const h=ringHot,items=ringItems;ringHot=-1;
  gring.classList.remove('on');ringOpen=false;ringMode='root';
  if(!run)return;
  if(h===-2){undo();return}
  if(h===-3){redo();return}
  if(h>=0&&items[h]&&items[h].fn)items[h].fn();
}
/* ÖLÜ BÖLGE: halka imlecin üstünde açılır. Kıpırdamadan bırakınca
   yanlışlıkla geri alma olmasın diye merkezdeki 34 px hiçbir şey yapmaz. */
const RING_DEAD=34;
function ringMove(e){if(!ringOpen)return;
  const gx=parseFloat(gring.style.left),gy=parseFloat(gring.style.top);
  const dx=e.clientX-gx,dy=e.clientY-gy,d=Math.hypot(dx,dy);
  if(d<RING_DEAD)ringHot=-1;                       // ölü merkez → vazgeç
  else if(d<ringR0)ringHot=dx<0?-2:-3;             // göbek: sol geri al · sağ yinele
  else if(d>ringR+78)ringHot=-1;                   // halkanın çok dışı → vazgeç
  else{let a=Math.atan2(dy,dx)+Math.PI/2;if(a<0)a+=Math.PI*2;
    ringHot=Math.round(a/(Math.PI*2)*ringItems.length)%ringItems.length}
  markRingHot()}
function markRingHot(){
  $$('#gring .gseg').forEach(b=>b.classList.toggle('hot',+b.dataset.i===ringHot));
  $$('#gring .gwedge').forEach(w=>w.classList.toggle('hot',+w.dataset.i===ringHot));
  $$('#gring .gedge').forEach((w,i)=>w.classList.toggle('hot',i===ringHot));
  const tx=gring.querySelector('.ghubtx');if(!tx)return;
  tx.classList.toggle('u-hot',ringHot===-2);
  tx.classList.toggle('r-hot',ringHot===-3);
  const it=ringHot>=0?ringItems[ringHot]:null;
  const par=(RING_META[ringMode]||[])[1];
  const b=tx.querySelector('b'),s=tx.querySelector('small');
  if(ringHot===-2){b.textContent='Geri Al';s.textContent='bırak';}
  else if(ringHot===-3){b.textContent='Yinele';s.textContent='bırak';}
  else if(it){b.textContent=it.n||it.hint||it.dot||'';s.textContent=it.n?'':(it.dot||'');}
  else{b.textContent=ringMode==='root'?'Geri Al / Yinele':(RING_META[ringMode]||['',''])[0];
       s.textContent=par?'◀ geri':'sola/sağa kaydır';}
  tx.classList.toggle('acc',!!it);
}
function rightPress(e){
  hideMiniBar();
  rightState={x:e.clientX,y:e.clientY,pen:e.pointerType==='pen',timer:null};
  if(S.ring)rightState.timer=setTimeout(()=>{if(rightState)openRing(rightState.x,rightState.y)},180);
}
function rightRelease(e){
  const st=rightState;rightState=null;if(!st)return;
  clearTimeout(st.timer);
  if(ringOpen){closeRing(true);return}
  if(st.pen){swapPen();return}                 // stylus yan tuşu: önceki kaleme dön
  showMiniBar(e.clientX,e.clientY);            // fare kısa sağ tık: mini araç çubuğu
}
const RING_STAY=k=>k!=='root';                 // alt çarklar bırakınca kapanmaz
stage.addEventListener('contextmenu',e=>e.preventDefault());
/* HALKA AÇIKKEN OLAYLAR SAHNEYE ULAŞMAZ
   #gring gövdenin doğrudan çocuğudur ve sahnenin ÜSTÜNDE durur. Halka
   açılınca imleç halkanın kendi diliminin üstünde kalır; pointerup yalnız
   #stage'e bağlı olduğu için bırakma olayı hiç ulaşmıyor, rightRelease
   çalışmıyor ve seçilen dilim UYGULANMIYORDU — halka açılıyor, ışıyor,
   ama hiçbir şey olmuyordu. Hareket ve bırakma artık pencere düzeyinde,
   yakalama evresinde dinlenir; sahnedeki eski yol da duruyor ve
   rightRelease ilk çağrıda durumu sıfırladığı için ikinci çağrı
   zararsızdır. */
window.addEventListener('pointermove',e=>{
  if(ringOpen&&(rightState||RING_STAY(ringMode)))ringMove(e);
},{capture:true});
window.addEventListener('pointerup',e=>{if(rightState)rightRelease(e)},{capture:true});
window.addEventListener('pointercancel',e=>{if(rightState)rightRelease(e)},{capture:true});
window.addEventListener('pointerdown',e=>{
  if(ringOpen&&RING_STAY(ringMode)){
    e.preventDefault();e.stopPropagation();
    if(e.button===0)closeRing(true);else closeRing(false);
  }
},{capture:true});
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&ringOpen)closeRing(false)});
window.addEventListener('keydown',e=>{
  if(e.key!=='F11'||e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey)return;
  const a=document.activeElement;
  if(a&&(a.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)))return;
  if(typeof recAction!=='undefined'&&recAction)return;   // kısayol atanıyor
  e.preventDefault();tamEkranAc();
},true);

/* ============================================================
   AKILLI KALEM GEÇİŞİ (PDF #10) — X tuşu / stylus yan tuşu
============================================================ */
function swapPen(){
  const PENS=['smart','ball','fountain','pencil','hl','rgb'];
  if(!PENS.includes(prevPen))prevPen='ball';
  const target=prevPen;
  setTool(target);
  toast('Kalem: '+(TOOLNAMES[target]||target));
}

/* ============================================================
   KOMUT PALETİ + EVRENSEL ARAMA (PDF #7-8) — Ctrl+K
   Komutlar · araçlar · temalar · sayfa adları · sayfa içi metinler
============================================================ */
const palWrap=$('#palWrap'),palInp=$('#palInp'),palList=$('#palList');
let palIdx=0,palItems=[];
function PAL_CMDS(){return[
 {t:'Yeni sayfa',sec:'Eylem',fn:()=>$('#pgAdd').click()},
 {t:'Sayfayı çoğalt',sec:'Eylem',fn:()=>dupPage(cur)},
 {t:'PDF / Görsel içe aktar',sec:'Eylem',fn:()=>$('#importBtn').click()},
 {t:'Dışa aktar — PNG · PDF · .notis',sec:'Eylem',fn:()=>openDlg(expDlg)},
 {t:'Rastgele renge geç',k:(KEYMAP.randColor||'').toUpperCase(),sec:'Eylem',fn:()=>randPenColor()},
 {t:'Boş tahta ↔ son çalışmaya dön',k:(KEYMAP.boardSwap||'').toUpperCase(),sec:'Eylem',fn:()=>boardSwap()},
 {t:'Panel gizle döngüsü',k:(KEYMAP.panelCycle||'').toUpperCase(),sec:'Eylem',fn:()=>panelCycle()},
 {t:'Siyah kaleme geç',k:(KEYMAP.blackPen||'').toUpperCase(),sec:'Eylem',fn:()=>blackPen()},
 {t:'Karanlık mod — tüm uygulama',k:(KEYMAP.darkMode||'').toUpperCase(),sec:'Eylem',fn:()=>toggleDark()},
 {t:'Çalışma alanına sığdır',k:(KEYMAP.fit||'').toUpperCase(),sec:'Eylem',fn:()=>fitSmart()},
 {t:'Çözüm modu — soruyu taşı',k:(KEYMAP.solve||'').toUpperCase(),sec:'Eylem',fn:solveClick},
 {t:'Tahtayı temizle',sec:'Eylem',fn:wipeBoard},
 {t:'Sayfa işlemini geri al (sil / döndür)',sec:'Düzen',fn:()=>{if(pgUndo())toast('Geri alındı ✔');else toast.error('Geri alınacak sayfa işlemi yok')}},
 {t:'Yer imi ekle / kaldır',k:'CTRL+B',sec:'Gezinme',fn:()=>toggleBookmark()},
 {t:'Sonraki yer imi',k:'ALT+↓',sec:'Gezinme',fn:()=>gotoBookmark(1)},
 {t:'Önceki yer imi',k:'ALT+↑',sec:'Gezinme',fn:()=>gotoBookmark(-1)},
 {t:'Sayfaya git…',k:'CTRL+ALT+G',sec:'Gezinme',fn:()=>gotoPageAsk()},
 {t:'En öne getir',k:'CTRL+SHIFT+]',sec:'Düzen',fn:()=>zOrder('front')},
 {t:'En arkaya gönder',k:'CTRL+SHIFT+[',sec:'Düzen',fn:()=>zOrder('back')},
 {t:'Bir öne al',k:'CTRL+]',sec:'Düzen',fn:()=>zOrder('up')},
 {t:'Bir arkaya al',k:'CTRL+[',sec:'Düzen',fn:()=>zOrder('down')},
 {t:'Grubu çöz',k:'CTRL+SHIFT+G',sec:'Düzen',fn:()=>ungroupSelection()},
 {t:'Kurtarma — takılı durumları sıfırla',k:'CTRL+ALT+R',sec:'Eylem',fn:()=>{const f=notisRecover('manual');if(!f.length)toast('Her şey yolunda — sıfırlanacak takılı durum yok ✔')}},
 {t:'Paneli aç/kapat — Sayfalar · Katmanlar',sec:'Eylem',fn:()=>$('#sideBtn').click()},
 {t:'Önceki kaleme dön',k:'X',sec:'Eylem',fn:swapPen},
 {t:'Ayarlar',sec:'Eylem',fn:()=>openSettings()},
 ...(window.GIZLI?Object.entries(GIZLI.AD).filter(q=>q[0]!=='h').map(([k,t])=>({t,k:'ALT+'+k.toUpperCase(),sec:'Gizli',fn:()=>GIZLI.is(k)})):[]),
 {t:'Klavye kısayolları',k:'?',sec:'Eylem',fn:()=>openSettings('keys')},
 {t:'Şekiller & Semboller',k:(KEYMAP.shapes||'').toUpperCase(),sec:'Araç',fn:()=>toggleShapePop()},
 {t:'Seçim aracı',k:(KEYMAP.select||'').toUpperCase(),sec:'Araç',fn:()=>setTool('select')},
 {t:'Akıllı kalem',k:(KEYMAP.smart||'').toUpperCase(),sec:'Araç',fn:()=>setTool('smart')},
 {t:'Tükenmez kalem',k:(KEYMAP.ball||'').toUpperCase(),sec:'Araç',fn:()=>setTool('ball')},
 {t:'Dolma kalem',k:(KEYMAP.fountain||'').toUpperCase(),sec:'Araç',fn:()=>setTool('fountain')},
 {t:'Kurşun kalem',k:(KEYMAP.pencil||'').toUpperCase(),sec:'Araç',fn:()=>setTool('pencil')},
 {t:'Fosforlu kalem',k:(KEYMAP.hl||'').toUpperCase(),sec:'Araç',fn:()=>setTool('hl')},
 {t:'Akıllı silgi',k:(KEYMAP.eraser||'').toUpperCase(),sec:'Araç',fn:()=>setTool('eraser')},
 {t:'Metin',k:(KEYMAP.text||'').toUpperCase(),sec:'Araç',fn:()=>setTool('text')},
 {t:'Akıllı cetvel',k:(KEYMAP.line||'').toUpperCase(),sec:'Araç',fn:()=>setTool('line')},
 {t:'Dijital pergel',k:(KEYMAP.compass||'').toUpperCase(),sec:'Araç',fn:()=>setTool('compass')},
 {t:'Lazer işaretçi',sec:'Araç',fn:()=>setTool('laser')},
 ...THEMES.map(([id,n])=>({t:'Tema: '+n,sec:'Tema',fn:()=>{document.documentElement.dataset.theme=id;renderThemes()}})),
]}
function palSearchDoc(q){
  const out=[];
  doc.pages.forEach((p,i)=>{
    if(sade(p.name).includes(q))
      out.push({t:p.name,sub:'Sayfaya git · '+(i+1),sec:'Sayfalar',fn:()=>gotoPage(i)});
    p.layers.forEach(l=>l.objects.forEach(o=>{
      if(o.type==='text'&&out.length<26&&sade(o.text).includes(q)){
        const s=o.text.replace(/\n/g,' ');
        out.push({t:'\u201C'+(s.length>46?s.slice(0,46)+'…':s)+'\u201D',sub:p.name+' · Sayfa '+(i+1),sec:'Metinler',
          fn:()=>{gotoPage(i);selection=[o];setTool('select');redraw();renderSelInfo()}});
      }}));
  });
  return out;
}
function palRender(){
  const q=sade(palInp.value.trim());
  let items=PAL_CMDS();
  if(q)items=items.filter(c=>sadeAra(c.t).includes(q)).concat(palSearchDoc(q));
  const bol=[...new Set(items.map(c=>c.sec||''))];                       // her başlık bir kez
  palItems=items.map((c,i)=>[bol.indexOf(c.sec||''),i,c]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(x=>x[2]).slice(0,160);
  palIdx=clamp(palIdx,0,Math.max(0,palItems.length-1));
  palList.innerHTML='';let lastSec='';
  palItems.forEach((c,i)=>{
    if(c.sec&&c.sec!==lastSec){lastSec=c.sec;const h=document.createElement('div');h.className='psec';h.textContent=c.sec;palList.appendChild(h)}
    const b=document.createElement('button');b.className='pitem'+(i===palIdx?' sel':'');
    b.innerHTML=`<span class="pi"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg></span><span style="min-width:0"><div style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(c.t)}</div>${c.sub?`<div class="psub">${esc(c.sub)}</div>`:''}</span>${c.k?`<span class="pk">${c.k}</span>`:''}`;
    b.addEventListener('click',()=>palRun(i));
    b.addEventListener('pointerenter',()=>{palIdx=i;palList.querySelectorAll('.pitem').forEach((x,j)=>x.classList.toggle('sel',j===i))});
    palList.appendChild(b)});
  if(!palItems.length)palList.innerHTML='<div style="padding:18px;text-align:center;color:var(--mut);font-size:12px;font-weight:700">Sonuç bulunamadı</div>';
  const sel=palList.querySelector('.pitem.sel');if(sel)sel.scrollIntoView({block:'nearest'});
}
function palRun(i){const c=palItems[i];closePalette();if(c)c.fn()}
function openPalette(){try{window.proKapat&&proKapat.transient();window.dispatchEvent(new Event('notis:menukapat'))}catch(_){}palWrap.classList.add('on');palInp.value='';palIdx=0;palRender();setTimeout(()=>palInp.focus(),30)}
function closePalette(){palWrap.classList.remove('on')}
palInp.addEventListener('input',()=>{palIdx=0;palRender()});
palInp.addEventListener('keydown',e=>{
  if(e.key==='ArrowDown'){e.preventDefault();palIdx=Math.min(palIdx+1,palItems.length-1);palRender()}
  else if(e.key==='ArrowUp'){e.preventDefault();palIdx=Math.max(palIdx-1,0);palRender()}
  else if(e.key==='Enter'){e.preventDefault();palRun(palIdx)}
  else if(e.key==='Escape'){e.preventDefault();closePalette()}
  e.stopPropagation();
});
palWrap.addEventListener('pointerdown',e=>{if(e.target===palWrap)closePalette()});
$('#palBtn').addEventListener('click',openPalette);

/* ============================================================
   OPSİYONLAR — motorlar (hepsi kapalı başlar, ayarlardan açılır)
============================================================ */
/* --- Odaklı Yazım Modu: kalem değince arayüz kenara çekilir --- */
let fwT=null,azBase=null,azRaf=0,azOutT=null;
function fwEnter(){if(!S.focusWrite)return;clearTimeout(fwT);document.body.classList.add('fwrite')}
function fwLeave(){if(!document.body.classList.contains('fwrite'))return;clearTimeout(fwT);
  fwT=setTimeout(()=>document.body.classList.remove('fwrite'),650)} // vuruşlar arasında titremesin

/* --- Otomatik Odak Zoom: yazarken kamera hafif yaklaşır, bitince döner --- */
function azTo(to,dur,done){cancelAnimationFrame(azRaf);const f={...view},t0=performance.now();
  const step=()=>{const t=clamp((performance.now()-t0)/dur,0,1),e2=1-Math.pow(1-t,3);
    view.x=f.x+(to.x-f.x)*e2;view.y=f.y+(to.y-f.y)*e2;view.s=f.s+(to.s-f.s)*e2;
    $('#zoomLbl').textContent=Math.round(view.s*100)+'%';redraw();drawOverlay();
    if(t<1)azRaf=requestAnimationFrame(step);else done&&done()};
  azRaf=requestAnimationFrame(step)}
function azIn(e){if(!S.autoZoom||presenting)return;clearTimeout(azOutT);if(azBase)return;
  azBase={...view};const r=stage.getBoundingClientRect(),cx=e.clientX-r.left,cy=e.clientY-r.top,k=1.07;
  azTo({s:view.s*k,x:cx-(cx-view.x)*k,y:cy-(cy-view.y)*k},300)}
function azOut(){if(!azBase)return;clearTimeout(azOutT);
  azOutT=setTimeout(()=>{if(!azBase)return;const b=azBase;azBase=null;azTo(b,420)},600)}
function azCancel(){cancelAnimationFrame(azRaf);clearTimeout(azOutT);azBase=null}

/* --- Pen DNA: en çok kullanılan araç+renk+kalınlık+opaklık öğrenilir --- */
let DNA={},dnaSaveT=null;
try{DNA=JSON.parse(localStorage.getItem('notis_dna')||'{}')}catch{}
function dnaRecord(o){if(!S.penDNA||!o||!['smart','ball','fountain','pencil','hl'].includes(o.tool))return;
  const k=o.tool+'|'+o.color+'|'+o.size+'|'+o.opacity;DNA[k]=(DNA[k]||0)+1;
  if(!dnaSaveT)dnaSaveT=setTimeout(()=>{dnaSaveT=null;try{lsSet('notis_dna',JSON.stringify(DNA))}catch{}},1200)}
function dnaApply(announce){const e=Object.entries(DNA).sort((a,b)=>b[1]-a[1])[0];
  if(!e||e[1]<12){if(announce)toast('Pen DNA öğreniyor — biraz daha çiz, imzanı tanıyacak 🧬');return}
  const[t,c2,s,op]=e[0].split('|');setTool(t);penColor=c2;penSize=+s;penOp=+op;
  $('#sizeRng').value=penSize;$('#sizeOut').textContent=penSize;
  $('#opRng').value=Math.round(penOp*100);$('#opOut').textContent=Math.round(penOp*100);
  buildSwatches();toast('Pen DNA: imza kalemin hazır 🧬')}

/* --- Memory Canvas: yazılan metinleri hatırlar, tekrarında önerir --- */
let MEMTX=[],memSug=null;
try{MEMTX=JSON.parse(localStorage.getItem('notis_memtx')||'[]')}catch{}
const memHint=document.createElement('div');memHint.id='memHint';document.body.appendChild(memHint);
function memStore(t){if(!S.memCanvas)return;t=t.trim();if(t.length<4)return;
  MEMTX=MEMTX.filter(x=>x!==t);MEMTX.unshift(t);if(MEMTX.length>300)MEMTX.length=300;
  try{lsSet('notis_memtx',JSON.stringify(MEMTX))}catch{}}
function memCheck(){
  if(!S.memCanvas)return memHide();
  const v=textEdit.value.trim().toLowerCase();
  if(v.length<3)return memHide();
  const hit=MEMTX.find(t=>t.toLowerCase().startsWith(v)&&t.toLowerCase()!==v);
  if(!hit)return memHide();
  memSug=hit;
  memHint.innerHTML='💭 <b>Bunu daha önce kullanmıştın</b><span class="mt">'+hit.replace(/</g,'&lt;').slice(0,64)+'</span>';
  const r=textEdit.getBoundingClientRect();
  memHint.style.display='flex';
  memHint.style.left=clamp(r.left,8,innerWidth-360)+'px';memHint.style.top=(r.bottom+8)+'px';
}
function memHide(){memHint.style.display='none';memSug=null}
memHint.addEventListener('pointerdown',e=>{e.preventDefault();
  if(memSug){textEdit.value=memSug;textEdit.dispatchEvent(new Event('input'))}
  memHide();textEdit.focus()});
textEdit.addEventListener('input',memCheck);
textEdit.addEventListener('keydown',e=>{if(e.key==='Escape')memHide()});

/* --- Çark Kalemleri (özel): yalnızca hareket halkasındaki kalem çarkında yaşarlar ---
   Fable 5 kalibrasyonu · 1920×1080 @ %125 Windows ölçeği referans alınmıştır.
   stab = ipli sabitleyici yarıçapı (ekran pikseline ölçeklenir), predict = yetişme kuyruğu (ms/px). */
const CPV=3; // kalibrasyon sürümü — eski kayıtlı değerler geri yüklenmez (v3: 10 kalemlik yeni set)
/* ============================================================
   BRUSH ENGINE ÇEKİRDEĞİ — motor sabitleri (spesifikasyon)
   Aktif kullanılanlar: minWidth/maxWidth (render sınırı),
   pressureCurve & velocityCurve (tepki eğrileri),
   smoothingIterations (geçiş tavanı), velocityFiltering (oneEuro EMA),
   strokeInterpolation (catmull ≈ ikinci derece orta-nokta eğrisi).
============================================================ */
const ENGINE_DEFAULTS={
 minWidth:0.35, maxWidth:18, pressureCurve:1.65, velocityCurve:0.72,
 smoothingIterations:3, catmullRom:true, adaptiveSampling:true,
 adaptivePrediction:true, adaptivePressure:true, gpuInterpolation:true,
 bezierCorrection:true, edgeAntialiasing:true, subPixelRendering:true,
 floatingPointPrecision:true, pressureFiltering:"kalman",
 velocityFiltering:"oneEuro", strokeInterpolation:"catmull", quality:"ultra"};
/* 10 çark kalemi — verilen varsayılanlarla. Alan haritası:
   width=size · op=opacity · stab=stabilizer · predict=prediction(ms) ·
   taperS/E=start/endTaper · thin=thinning · tx=texture · gr=grain ·
   ns=noise · wet=wetness · sp=spacing · simP=simulatePressure */
const CPENS=[
 {n:'Akıllı Kalem',d:'⭐ Varsayılan — dengeli basınç+hız, doğal el yazısı hissi',color:'#000000',
  width:2.2,op:1,pressure:.30,velocity:.38,streamline:.84,smoothing:.78,stab:.62,predict:10,
  thin:.42,simP:true,taperS:6,taperE:10,tx:.02,ns:.01,gr:0,wet:.05,flow:.96,sp:.10,rot:'velocity'},
 {n:'Tükenmez',d:'Sabit ve net çizgi — hızlı not için ideal',
  width:2.2,op:1,pressure:.12,velocity:.10,streamline:.92,smoothing:.86,stab:.82,predict:5,
  thin:.08,simP:false,taperS:2,taperE:2,tx:0,ns:0,gr:0,wet:0,flow:1,sp:.05},
 {n:'Dolma',d:'Basınca duyarlı mürekkep — akışkan, ıslak uç',
  width:2.4,op:1,pressure:.65,velocity:.28,streamline:.80,smoothing:.70,stab:.55,predict:8,
  thin:.70,simP:true,taperS:12,taperE:16,tx:.05,ns:.02,gr:.04,wet:.30,flow:1,sp:.08},
 {n:'Kurşun',d:'Grafit dokusu — eskiz ve gölgeleme',
  width:2.2,op:.92,pressure:.32,velocity:.15,streamline:.72,smoothing:.60,stab:.45,predict:6,
  thin:.18,simP:true,taperS:0,taperE:0,tx:.40,ns:.18,gr:.42,wet:0,flow:.82,sp:.14},
 {n:'Fosforlu',d:'Yarı saydam vurgu — metin üstünde çarpar (multiply)',
  width:12,op:.28,pressure:0,velocity:0,streamline:.96,smoothing:.94,stab:.92,predict:4,
  thin:0,simP:false,taperS:0,taperE:0,tx:0,ns:0,gr:0,wet:0,flow:1,sp:.02,blend:'multiply'},
 {n:'Keçeli',d:'Dolgun keçe ucu — poster ve şema',
  width:4,op:1,pressure:.15,velocity:.12,streamline:.84,smoothing:.74,stab:.68,predict:5,
  thin:.10,simP:true,taperS:0,taperE:0,tx:.12,gr:.08,ns:.04,wet:.05,flow:.96,sp:.06},
 {n:'Teknik',d:'⭐ Mutlak sabit kalınlık — teknik çizim ve cetvel işi',
  width:1.6,op:1,pressure:0,velocity:0,streamline:.98,smoothing:.96,stab:.94,predict:2,
  thin:0,simP:false,taperS:0,taperE:0,tx:0,ns:0,gr:0,wet:0,flow:1,sp:.04},
 {n:'Kaligrafi',d:'45° keski ucu — yöne göre incelen zarif hat',
  width:4,op:1,pressure:.75,velocity:.35,streamline:.76,smoothing:.66,stab:.55,predict:8,
  thin:.78,simP:true,taperS:0,taperE:0,tx:.04,ns:0,gr:0,wet:.15,flow:1,sp:.06,rot:'angle'},
 {n:'Fırça',d:'Basınçla açılan kıl fırça — boya hissi',
  width:6,op:.95,pressure:.82,velocity:.30,streamline:.70,smoothing:.60,stab:.42,predict:8,
  thin:.85,simP:true,taperS:0,taperE:0,tx:.18,gr:.12,ns:.06,wet:.22,flow:.92,sp:.07},
 {n:'Air Brush',d:'Püskürtme sprey — yumuşak gölge ve hava',
  width:22,op:.10,pressure:.30,velocity:0,streamline:1,smoothing:1,stab:1,predict:2,
  thin:0,simP:true,taperS:0,taperE:0,tx:.50,gr:.32,ns:.42,wet:0,flow:.40,sp:.01,
  spray:true,sprayR:18,sprayD:.72},
];
/* (eski 3 kalemlik set kaldırıldı — 10 kalemlik yeni set yukarıda) */
function applyCPen(i){const p=CPENS[i];if(!p)return;
  setTool('smart');curCP=p;          // sıra önemli: setTool curCP'yi sıfırlar, sonra atarız
  penSize=p.width;penOp=p.op;
  if(p.color){penColor=p.color;if(typeof buildSwatches==='function')buildSwatches()}
  $('#sizeRng').value=penSize;$('#sizeOut').textContent=penSize;
  $('#opRng').value=Math.round(penOp*100);$('#opOut').textContent=Math.round(penOp*100);
  const tn=$('#toolName');if(tn)tn.textContent=p.n;
  toast(p.n+' aktif — çark kalemi')}
function renderCPenSet(){const box=$('#cpenSet');if(!box)return;box.innerHTML='';
  const F=[['width','Kalınlık','num',.5,40,.1],['op','Opaklık','pct'],
    ['pressure','Basınç etkisi','pct'],['velocity','Hız etkisi','pct'],
    ['streamline','Akıcılık','pct'],['smoothing','Yumuşatma','pct'],['stab','Titreme azaltma','pct'],
    ['thin','İncelme','pct'],['flow','Akış','pct'],
    ['taperS','Giriş incelmesi','num',0,30,1],['taperE','Çıkış incelmesi','num',0,30,1],
    ['tx','Doku','pct'],['gr','Tanecik','pct'],['ns','Pürüz','pct'],
    ['wet','Islaklık','pct'],['sp','Aralık','pct'],
    ['sprayR','Sprey yarıçapı','num',4,60,1],['sprayD','Sprey yoğunluğu','pct']];
  CPENS.forEach((p,pi)=>{
    const det=document.createElement('details');det.className='cp-kat';
    const sm=document.createElement('summary');const sn=document.createElement('b'),sd=document.createElement('span');sn.textContent=p.n;sd.textContent=String(p.d).replace(/^⭐\s*/,'');sm.append(sn,sd);
    const kr=document.createElement('div');kr.className='ay-kart';det.append(sm,kr);box.appendChild(det);
    for(const[key,lbl,kind,mn,mx,st]of F){
      if(!(key in p))continue;   // yalnız bu kalemin tanımladığı alanlar (ör. sprey alanları sadece Air Brush)
      const row=document.createElement('div');row.className='set-row';
      const left=document.createElement('div');left.innerHTML=`<div class="t">${lbl}</div>`;
      const val=document.createElement('div');val.className='d';left.appendChild(val);row.appendChild(left);
      let inp;
      if(kind==='pct'){
        inp=document.createElement('input');inp.type='range';inp.min=0;inp.max=100;inp.value=Math.round(p[key]*100);
        val.textContent='%'+inp.value;
        inp.addEventListener('input',()=>{p[key]=+inp.value/100;val.textContent='%'+inp.value;
          if(curCP===p&&key==='op'){penOp=p.op;$('#opRng').value=inp.value;$('#opOut').textContent=inp.value}
          saveOpts()});
      }else{
        inp=document.createElement('input');inp.type='number';inp.className='num';inp.min=mn;inp.max=mx;inp.step=st;inp.value=p[key];
        inp.addEventListener('change',()=>{p[key]=clamp(+inp.value||p[key],mn,mx);inp.value=p[key];
          if(curCP===p&&key==='width'){penSize=p.width;$('#sizeRng').value=penSize;$('#sizeOut').textContent=penSize}
          saveOpts()});
      }
      row.appendChild(inp);kr.appendChild(row);
    }
  });
}

/* --- Tahta Stilleri (opsiyon): sonsuz tahtanın zemini — varsayılan Klasik --- */
const BOARDS=[
 ['white','Beyaz','Saf beyaz — eklenen görseller ve ekran görüntüleriyle birebir uyum','#FFFFFF'],
 ['classic','Klasik','Orijinal krem tuval','#FBF8F0'],
 ['chalk','Kara Tahta','Yeşil tebeşir tahtası — klasik his, toz dokusu','#2C4A3B'],
 ['mathgrid','Matematik Tahtası','Koyu zemin, kareli ızgara — geometri ve grafik','#14171D'],
 ['dotnote','Noktalı Defter','Krem zemin, noktalı düzen — minimal ve sade','#F5F1E4'],
 ['linednote','Çizgili Defter','Sarı defter, kırmızı kenar — not ve yazı','#F7EFC8'],
 /* --- sonradan eklenen beş stil --- */
 ['blackboard','Siyah Tahta','Gerçek okul tahtası — derin siyah, hafif toz','#131313'],
 ['isometric','İzometrik','Üçgen ızgara — üç boyutlu çizim ve perspektif','#161A22'],
 ['engineer','Mühendislik','Açık mavi milimetrik kâğıt — teknik çizim','#F2F6FA'],
 ['music','Nota Kâğıdı','Beş çizgili porte — müzik ve ritim','#FBF7EC'],
 ['cornell','Cornell Not','İki sütun ve özet şeridi — ders notu düzeni','#FAF7F2'],
];
function boardBg(){const b=BOARDS.find(x=>x[0]===(S.board||'white'));return b?b[3]:'#FFFFFF'}
/* KÂĞIT RENGİ — tahtayla ASLA ayrışmaz
   Sayfa zemini dokuz ayrı yerde '#FBF8F0' olarak sabit yazılmıştı: ekranda,
   küçük resimlerde, PNG/SVG dışa aktarımında ve çözüm modunda. Tahta stili
   değiştiğinde bunlar olduğu gibi kalıyordu; beyaz bir görsel eklendiğinde
   krem zeminle arasındaki fark gözle görülüyordu. Artık hepsi tek kaynaktan
   beslenir: kâğıt, seçili tahtanın yüzeyidir. Böylece ekranda gördüğün ile
   dışa aktardığın da birebir aynı kalır. */
function kagitRengi(){return boardBg()}
/* FOSFORLU KARIŞIM KİPİ — denetim değil, sonuç.
   Çarpma (multiply) kâğıt üstü vurgunun doğal hâlidir: altındaki yazıyı
   örtmeden renklendirir. Ama KOYU tahtada çarpma koyuyu daha da koyu yapar,
   yani vurgu görünmez olur. Bunu kullanıcıya "karışım kipi" diye sormak
   yerine tahtanın parlaklığından çıkarıyoruz: açık zeminde çarpma, koyu
   zeminde ekran (screen) — her tahtada doğru olan tek davranış.
   Eşik 0.45 ölçülerek seçildi: 11 tahtanın en koyu AÇIĞI 0.933 (Çizgili
   Defter), en açık KOYUSU 0.261 (Kara Tahta) — arada kocaman bir boşluk
   var, eşik tam ortasında duruyor. Sonuç applyBoard içindeki elle yazılmış
   koyu listesiyle 11/11 örtüşüyor; farkı, yeni eklenen ya da özel renkli
   bir tahtada listeyi güncellemek gerekmemesi. */
function hlKarisim(){
  const h=String(boardBg()||'#FFFFFF').replace('#','');
  if(h.length<6)return 'multiply';
  const r=parseInt(h.slice(0,2),16)/255, g=parseInt(h.slice(2,4),16)/255, b=parseInt(h.slice(4,6),16)/255;
  return (0.2126*r+0.7152*g+0.0722*b)<0.45 ? 'screen' : 'multiply';
}
/* ALTTAKİ ZEMİNE GÖRE KARIŞIM — fotoğrafın üzerinde de doğru vurgu.
   hlKarisim yalnız TAHTA rengine bakar. Kâğıt üstünde bu doğrudur, ama
   yüklenen bir fotoğrafın üzerinde yanlıştır: koyu bir fotoğrafın üstünde
   çarpma vurguyu kirli bir karartmaya çevirir (ölçüldü: 43,58,92 →
   43,54,59 — yani daha da koyu). Bu yüzden karar, çizginin ALTINDAKİ
   gerçek piksellerden verilir.

   ÜÇ TASARIM KARARI:
   1) Okuma çizgi BAŞLARKEN bir kez yapılır, çizim döngüsünde değil. Kalem
      kalitesi ve kare süresi kullanıcının birinci önceliği; mürekkep
      hattına tek bir ek iş bile girmez.
   2) Tek getImageData çağrısı, uç boyutunda küçük bir kutu (en çok 65×65).
      Tek tek piksel okumak 9 ayrı GPU→CPU aktarımı demekti.
   3) HİSTEREZİS: tahtanın kendi kararı esas alınır, piksel kanıtı ancak
      AÇIKÇA tersini söylüyorsa karar değişir (açık tahtada <0.35, koyu
      tahtada >0.55). Böylece beyaz kâğıt üstündeki kalın el yazısı kararı
      yanlışlıkla çeviremez; gerçekten koyu bir fotoğraf ise çevirir.
      Ölçülen değerler: koyu lacivert fotoğraf 0.225, açık fotoğraf 0.949,
      beyaz kâğıt + mürekkep ≈0.9 — eşiklerin iki yanında da bol pay var.

   Karar çizginin üzerinde 'hb' olarak saklanır. Önizleme ile kayıt AYNI
   nesneyi paylaştığı için çizerken görülen ile kaydedilen birebir aynıdır;
   PNG/PDF/SVG dışa aktarımı da aynı kararı kullanır. Eski çizgilerde 'hb'
   yoktur, onlar hlKarisim'e düşer — yani görünümleri hiç değişmez. */
/* FOSFORLU ZEMİNE GÖRE, BÖLGE BÖLGE KARIŞIR
   Karışım tek bir noktadan — kalemin bastığı yerden — seçiliyordu. Koyu bir
   fotoğrafta başlayan çizgi "aydınlatan" kipi alıyor, fotoğraftan beyaz kâğıda
   çıktığı an o kip beyazda hiçbir şey değiştirmediği için GÖRÜNMEZ oluyordu.
   Artık çizginin altındaki her fotoğraf kendi içinde, kâğıt kendi içinde karar
   verir; sınır fotoğrafın kenarıdır. Karar çizimde verildiği için fotoğraf ya
   da çizgi taşınsa da, eski belgelerde de doğrudur. */
const _isik=new WeakMap();
function isikAgi(im){
  let g=_isik.get(im);if(g)return g;
  try{const c=document.createElement('canvas');c.width=c.height=24;const x=c.getContext('2d',{willReadFrequently:true});
    x.fillStyle='#fff';x.fillRect(0,0,24,24);x.imageSmoothingQuality='high';x.drawImage(im,0,0,24,24);
    const v=x.getImageData(0,0,24,24).data;g=new Float32Array(576);
    for(let i=0;i<576;i++)g[i]=(.2126*v[i*4]+.7152*v[i*4+1]+.0722*v[i*4+2])/255;
    _isik.set(im,g);return g}catch(_){return null}
}
function hlResimKip(im,P,pay){
  const g=im._img&&im._img.complete!==false&&(im._img.naturalWidth||im._img.width)?isikAgi(im._img):null;if(!g)return null;
  const cx=im.x+im.w/2,cy=im.y+im.h/2,co=Math.cos(-(im.rot||0)),si=Math.sin(-(im.rot||0));
  /* Yalnız noktalara değil, aralarındaki YOLA bakılır: "Düzleştir" çizgiyi iki uca indirir; ikisi de
     fotoğrafın dışındaysa fotoğraf hiç görülmüyor, vurgu koyu fotoğrafın altında kalmış gibi kararıyordu. */
  let t=0,k=0,az=1,cok=0;const ad=Math.max(1,P.length/90|0),pu=pay/im.w,pv=pay/im.h;
  const al=(u,v)=>{const l=g[Math.max(0,Math.min(23,v*24|0))*24+Math.max(0,Math.min(23,u*24|0))];t+=l;k++;if(l<az)az=l;if(l>cok)cok=l};
  let a=0,b=0;
  for(let i=0,son=P.length-1;i<=son;i=i<son?Math.min(son,i+ad):son+1){
    const dx=P[i].x-cx,dy=P[i].y-cy,u=(dx*co-dy*si)/im.w+.5,v=(dx*si+dy*co)/im.h+.5;
    if(i){ // parçanın fotoğrafın içinde kalan aralığı: [q0,q1]
      const du=u-a,dv=v-b;let q0=0,q1=1;
      for(const[d,alt,ust]of[[du,-pu-a,1+pu-a],[dv,-pv-b,1+pv-b]]){
        if(Math.abs(d)<1e-9){if(alt>0||ust<0)q1=-1}
        else{const m=alt/d,n=ust/d;q0=Math.max(q0,Math.min(m,n));q1=Math.min(q1,Math.max(m,n))}}
      if(q1>=q0){const n=Math.min(48,Math.ceil(Math.max(Math.abs(du),Math.abs(dv))*(q1-q0)*24));
        for(let r=0;r<n;r++){const f=q0+(q1-q0)*r/n;if(f>0)al(a+du*f,b+dv*f)}}
    }
    if(u>=-pu&&u<=1+pu&&v>=-pv&&v<=1+pv)al(u,v);
    a=u;b=v;
  }
  if(!k)return null;
  return az<.3&&cok>.62?'source-over':t/k<.42?'screen':'multiply';   // hem çok koyu hem çok açık: ikisinde de görünen düz boya
}
function resimde(im,q){const cx=im.x+im.w/2,cy=im.y+im.h/2,co=Math.cos(-(im.rot||0)),si=Math.sin(-(im.rot||0)),dx=q.x-cx,dy=q.y-cy;
  return Math.abs(dx*co-dy*si)<=im.w/2&&Math.abs(dx*si+dy*co)<=im.h/2}
/* → {t: kâğıttaki kip, r:[{im,m}] alttan üste, kipi farklı fotoğraflar} */
function hlBolge(o){
  const A=o._alt,P=o.points,fb=o.fx&&o.fx.b;
  if(!A||!A.length||!P||!P.length)return{t:fb||o.hb||hlKarisim(),r:[]};
  let t=fb||o.hb||hlKarisim();
  if(!fb&&A.some(im=>resimde(im,P[0])))t=A.pg&&A.pg.bgImg?hlResimKip({_img:A.pg.bgImg,x:0,y:0,w:A.pg.w,h:A.pg.h},P,0)||hlKarisim():hlKarisim();
  const r=[];for(const im of A){const m=hlResimKip(im,P,o.size*.6);if(m)r.push({im,m})}
  return r.every(q=>q.m===t)?{t,r:[]}:{t,r};
}
/* Gruplanmış fotoğraf da fotoğraftır: vurgu onun da altına inmez, rengine göre karışır */
function resimliMi(o){return o.type==='image'||(o.type==='group'&&o.children.some(resimliMi))}
function resimTopla(o,A){if(!o)return;if(o.type==='image')A.push(o);else if(o.type==='group')for(const q of o.children)resimTopla(q,A)}
/* Bir katmandaki vurguların altında kalan fotoğraflar (alt katmanlar dahil) */
function altResimler(l){
  let pg=null;for(const p of doc.pages)if(p.layers.includes(l)){pg=p;break}
  if(!pg&&typeof scratch!=='undefined'&&scratch&&scratch.page.layers.includes(l))pg=scratch.page;
  const A=[];if(pg)for(const k of pg.layers){if(k===l)break;if(k.visible)for(const o of k.objects)resimTopla(o,A)}
  A.pg=pg;return A;
}
function altBagla(l,L){
  let A=null;
  for(const o of L){if(!o)continue;
    if(resimliMi(o)){if(!A)A=altResimler(l);const y=A.slice();resimTopla(o,y);y.pg=A.pg;A=y}
    else if(o.tool==='hl'){if(!A)A=altResimler(l);o._alt=A}}
  return L;
}
function resimYolu(c,im,ek){const cx=im.x+im.w/2,cy=im.y+im.h/2,a=im.rot||0,co=Math.cos(a),si=Math.sin(a),w=im.w/2,h=im.h/2;
  [[-w,-h],[w,-h],[w,h],[-w,h]].forEach((q,i)=>c[i?'lineTo':'moveTo'](cx+q[0]*co-q[1]*si,cy+q[0]*si+q[1]*co));c.closePath()}
function hlBolgeCiz(c,o,z){
  const P=proInkPts(o),b=objBB(o),g=o.size*2+4,ic={...o,points:P,__ready:1,_canli:o._canli};
  const parca=[{im:null,m:z.t},...z.r];
  parca.forEach((q,i)=>{
    if(o._yal&&(q.m==='multiply')!==(o._yal==='multiply'))return;
    c.save();
    if(q.im){c.beginPath();resimYolu(c,q.im);c.clip()}
    for(let j=i+1;j<parca.length;j++){c.beginPath();c.rect(b.x0-g,b.y0-g,b.x1-b.x0+2*g,b.y1-b.y0+2*g);resimYolu(c,parca[j].im);c.clip('evenodd')}
    ic._kip=q.m;drawStroke(c,ic);c.restore();
  });
}
/* Ana tuvalden küçük bir parça okur. getImageData ana tuvale DOĞRUDAN sorulmaz: Chromium
   ikinci okumadan sonra o tuvali kalıcı olarak ekran kartından işlemciye alır, sonraki her
   çizim yavaşlar. Parça geçici küçük bir tuvale kopyalanıp oradan okunur; pikseller aynıdır. */
function tuvalOku(x,y,w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
  g.drawImage(cv,x,y,w,h,0,0,w,h);return g.getImageData(0,0,w,h).data}
function hlAltKarisim(e,size){
  const tahta=hlKarisim();
  /* Karanlık modda ekrandaki piksel, kâğıdın gerçek rengi değildir. */
  if(window.proDark&&proDark.active())return tahta;
  try{
    if(!e||typeof cv==='undefined'||!cv.width)return tahta;
    /* EKRAN konumu doğrudan olaydan okunur, view üzerinden HESAPLANMAZ.
       Çizgi noktaları SAYFA-YEREL koordinattadır: çok sayfalı bir belgede —
       yani içe aktarılmış her PDF'te — ikinci sayfanın y=0'ı belgenin
       y=0'ı değildir. view ile yapılan dönüşüm o yüzden yanlış yere düşüyordu;
       ölçüldü: 2. sayfada okuma kanvasın 2883 piksel DIŞINA taşıyor, karar
       sessizce tahtaya geri dönüyordu (koyu PDF sayfasında vurgu yine
       karartıyordu). Olayın kendi konumu sayfa ofsetini, yakınlaştırmayı ve
       aygıt piksel oranını zaten taşır. */
    const rc=cv.getBoundingClientRect();
    if(!rc.width||!rc.height)return tahta;
    const kx=cv.width/rc.width, ky=cv.height/rc.height;
    if(!isFinite(kx)||!isFinite(ky))return tahta;
    const cx=Math.round((e.clientX-rc.left)*kx), cy=Math.round((e.clientY-rc.top)*ky);
    const r=Math.max(3,Math.min(32,Math.round((size||12)*.5*(view.s||1)*kx)));
    const x0=Math.max(0,cx-r), y0=Math.max(0,cy-r);
    const x1=Math.min(cv.width,cx+r+1), y1=Math.min(cv.height,cy+r+1);
    if(x1<=x0||y1<=y0)return tahta;
    const d=tuvalOku(x0,y0,x1-x0,y1-y0);
    let top=0,say=0;
    for(let i=0;i<d.length;i+=4){
      if(d[i+3]===0)continue;
      top+=(0.2126*d[i]+0.7152*d[i+1]+0.0722*d[i+2])/255; say++;
    }
    if(!say)return tahta;
    const L=top/say;
    if(tahta==='multiply')return L<0.35?'screen':'multiply';
    return L>0.55?'multiply':'screen';
  }catch(_){ return tahta }
}
function drawBoardStyle(c,x0,y0,x1,y1){
  const st=S.board||'classic';if(st==='classic')return;
  c.save();c.lineWidth=1;
  const lines=(step,color,horiz,vert)=>{c.strokeStyle=color;c.beginPath();
    if(vert)for(let x=Math.floor(x0/step)*step;x<=x1;x+=step){c.moveTo(x,y0);c.lineTo(x,y1)}
    if(horiz)for(let y=Math.floor(y0/step)*step;y<=y1;y+=step){c.moveTo(x0,y);c.lineTo(x1,y)}
    c.stroke()};
  if(st==='chalk'){
    /* Tebeşir tozu: hücre koordinatından türetilen deterministik serpinti —
       her karede aynı yerde durur, kaydırınca doğal biçimde akar. */
    c.fillStyle='rgba(244,246,240,.05)';const cell=56;
    for(let gx=Math.floor(x0/cell)*cell;gx<=x1;gx+=cell)
      for(let gy=Math.floor(y0/cell)*cell;gy<=y1;gy+=cell){
        const hsh=(((gx*73856093)^(gy*19349663))>>>0);if(hsh%5)continue;
        c.beginPath();c.arc(gx+hsh%53,gy+hsh%37,(hsh%3)*.5+.45,0,7);c.fill()}
  }else if(st==='mathgrid'){
    lines(24,'rgba(150,170,205,.09)',true,true);
    lines(120,'rgba(150,170,205,.17)',true,true);
  }else if(st==='dotnote'){
    c.fillStyle='rgba(96,86,64,.30)';
    for(let x=Math.floor(x0/26)*26;x<=x1;x+=26)
      for(let y=Math.floor(y0/26)*26;y<=y1;y+=26){c.beginPath();c.arc(x,y,1.05,0,7);c.fill()}
  }else if(st==='linednote'){
    lines(34,'rgba(70,110,170,.22)',true,false);
    if(x0<=64&&64<=x1){c.strokeStyle='rgba(198,60,60,.5)';c.lineWidth=1.5;
      c.beginPath();c.moveTo(64,y0);c.lineTo(64,y1);c.stroke()}
  }else if(st==='blackboard'){
    /* Kara tahtanın tozu yeşil tahtadakinden daha ince ama daha sık: siyah
       zeminde tek tük nokta "toz" gibi değil "kir" gibi duruyordu. Hücre 44
       piksele indi ve karma süzgeci 3'e düştü — hücrelerin üçte biri toz
       taşıyor, yani 160 pikselkare bir alanda bile birkaç tanecik görünür. */
    c.fillStyle='rgba(236,238,235,.055)';const cel=44;
    for(let gx=Math.floor(x0/cel)*cel;gx<=x1;gx+=cel)
      for(let gy=Math.floor(y0/cel)*cel;gy<=y1;gy+=cel){
        const h=(((gx*83492791)^(gy*2971215073))>>>0);if(h%3)continue;
        c.beginPath();c.arc(gx+h%41,gy+h%37,((h>>>5)%3)*.42+.5,0,7);c.fill()}
  }else if(st==='isometric'){
    /* Üçgen ızgara: dikey çizgiler + ±30° iki eğik aile. Eğikler, görünen
       alanın köşelerinden geçecek kadar geniş bir aralıkta taranır. */
    const AD=34, tn=Math.tan(Math.PI/6);           // 30°
    c.strokeStyle='rgba(150,175,215,.10)';c.lineWidth=1;c.beginPath();
    for(let x=Math.floor(x0/AD)*AD;x<=x1;x+=AD){c.moveTo(x,y0);c.lineTo(x,y1)}
    const yay=AD/Math.cos(Math.PI/6);
    const b0=Math.floor((y0-x1*tn)/yay)*yay, b1=y1+x1*tn+yay;
    for(let b=b0;b<=b1;b+=yay){c.moveTo(x0,b+x0*tn);c.lineTo(x1,b+x1*tn);
      c.moveTo(x0,b-x0*tn);c.lineTo(x1,b-x1*tn)}
    c.stroke();
  }else if(st==='engineer'){
    lines(10,'rgba(70,130,180,.13)',true,true);   // milimetre
    lines(50,'rgba(70,130,180,.26)',true,true);   // yarım santim
    lines(100,'rgba(40,100,155,.40)',true,true);  // santim
  }else if(st==='music'){
    /* Porte: beş çizgi bir arada, porteler arası boşluk daha geniş. */
    const ARA=9, PORTE=ARA*4, BOSLUK=58, ADIM=PORTE+BOSLUK;
    c.strokeStyle='rgba(60,55,45,.45)';c.lineWidth=1;c.beginPath();
    for(let t=Math.floor(y0/ADIM)*ADIM;t<=y1+ADIM;t+=ADIM)
      for(let k=0;k<5;k++){const y=t+k*ARA;if(y<y0-2||y>y1+2)continue;
        c.moveTo(x0,y);c.lineTo(x1,y)}
    c.stroke();
  }else if(st==='cornell'){
    /* Cornell düzeni: solda ipucu sütunu, altta özet şeridi, ince satırlar. */
    lines(30,'rgba(120,110,95,.16)',true,false);
    c.strokeStyle='rgba(190,80,70,.55)';c.lineWidth=1.6;c.beginPath();
    if(x0<=210&&210<=x1){c.moveTo(210,y0);c.lineTo(210,y1)}
    const ALT=760;
    if(y0<=ALT&&ALT<=y1){c.moveTo(x0,ALT);c.lineTo(x1,ALT)}
    c.stroke();
  }
  c.restore()}
function applyBoard(id){
  const prev=S.board||'classic';S.board=id;
  const dark=x=>x==='chalk'||x==='mathgrid'||x==='blackboard'||x==='isometric';
  /* Zeki mürekkep: koyu tahtaya geçince varsayılan siyah kalem tebeşir beyazına döner (ve tersi) */
  if(dark(id)&&!dark(prev)&&penColor==='#111827'){penColor='#F3F2EA';buildSwatches()}
  if(!dark(id)&&dark(prev)&&penColor==='#F3F2EA'){penColor='#111827';buildSwatches()}
  renderBoards();saveOpts();redraw()}
function renderBoards(){const el=$('#boardGrid');if(!el)return;el.innerHTML='';
  const cur=S.board||'classic';
  const PREV={
   white:'background:#FFFFFF',
   classic:'background:#FBF8F0',
   chalk:'background:#2C4A3B;box-shadow:inset 0 0 0 3px #7A4F26,inset 0 0 0 4px #9A6B36',
   mathgrid:'background:#14171D;background-image:linear-gradient(rgba(150,170,205,.2) 1px,transparent 1px),linear-gradient(90deg,rgba(150,170,205,.2) 1px,transparent 1px);background-size:9px 9px',
   dotnote:'background:#F5F1E4;background-image:radial-gradient(rgba(96,86,64,.45) 1px,transparent 1.3px);background-size:8px 8px',
   linednote:'background:#F7EFC8;background-image:linear-gradient(rgba(70,110,170,.35) 1px,transparent 1px);background-size:100% 8px;border-left:3px solid rgba(198,60,60,.65)',
   blackboard:'background:#131313;box-shadow:inset 0 0 0 3px #6B4A2A,inset 0 0 0 4px #8A6436',
   /* Üçgen ızgara üç YİNELENEN degradeyle kurulur. Tek atımlı
      linear-gradient + background-size ile eğik aile görünmüyordu:
      döşeme karesi eğik çizgiyi kesiyor, geriye yalnız dikeyler kalıyordu. */
   isometric:'background:#161A22;background-image:'+
     'repeating-linear-gradient(60deg,rgba(150,175,215,.34) 0 1px,transparent 1px 11px),'+
     'repeating-linear-gradient(-60deg,rgba(150,175,215,.34) 0 1px,transparent 1px 11px),'+
     'repeating-linear-gradient(90deg,rgba(150,175,215,.34) 0 1px,transparent 1px 11px)',
   engineer:'background:#F2F6FA;background-image:linear-gradient(rgba(40,100,155,.45) 1px,transparent 1px),linear-gradient(90deg,rgba(40,100,155,.45) 1px,transparent 1px),linear-gradient(rgba(70,130,180,.22) 1px,transparent 1px),linear-gradient(90deg,rgba(70,130,180,.22) 1px,transparent 1px);background-size:16px 16px,16px 16px,4px 4px,4px 4px',
   /* Porte: beşli öbek + geniş boşluk. Eşit aralıklı yineleme "çizgili
      defter" gibi görünüyordu; duraklar tek tek yazılarak öbek kuruldu. */
   music:'background:#FBF7EC;background-image:linear-gradient(to bottom,'+
     'rgba(60,55,45,.62) 0 1px,transparent 1px 4px,rgba(60,55,45,.62) 4px 5px,'+
     'transparent 5px 8px,rgba(60,55,45,.62) 8px 9px,transparent 9px 12px,'+
     'rgba(60,55,45,.62) 12px 13px,transparent 13px 16px,rgba(60,55,45,.62) 16px 17px,'+
     'transparent 17px 30px);background-size:100% 30px',
   cornell:'background:#FAF7F2;background-image:linear-gradient(rgba(120,110,95,.28) 1px,transparent 1px);background-size:100% 7px;border-left:10px solid transparent;box-shadow:inset 11px 0 0 -10px rgba(190,80,70,.75)'};
  BOARDS.forEach(([id,n,d])=>{const b=document.createElement('button');
    b.className='brd'+(cur===id?' on':'');
    b.innerHTML='<span class="bprev" style="'+PREV[id]+'"></span><span class="bw"><span class="bt">'+n+'</span><span class="bd">'+d+'</span></span>';
    b.addEventListener('click',()=>applyBoard(id));el.appendChild(b)})}

/* --- Opsiyonlar + kalem varsayılanları: bağla ve kalıcı sakla --- */
const OPTKEYS={oSnap:'smartSnap',oFocusW:'focusWrite',oAutoZoom:'autoZoom',oLiving:'livingInk',oPenDNA:'penDNA',oMemCanvas:'memCanvas',oEdge:'edgeScroll'};
function saveOpts(){if(window.__sifirlaniyor)return;try{lsSet('notis_opts',JSON.stringify({
  smartSnap:S.smartSnap,focusWrite:S.focusWrite,autoZoom:S.autoZoom,livingInk:S.livingInk,
  penDNA:S.penDNA,memCanvas:S.memCanvas,compact:S.compact,edgeScroll:S.edgeScroll,esD:2,cornerUI:S.cornerUI,board:S.board,boardV:2,defColor:S.defColor,defOp:S.defOp,DEF,DEFV,CPV,
  S2:{...S},                                   // TÜM ayarlar — hiçbir ayar unutulmaz
  FAVS:favs,                                   // kalem profilleri (her açılışta sıfırlanıyordu)
  ERT:{...eraserTypes},                        // silgi neyi siler
  STICK:importedStickers.slice(0,40),          // içe aktarılan çıkartmalar
  LEFT:!!S.leftHanded,                         // solak düzeni
  KEYS:{...KEYMAP},keysV:3,                    // klavye kısayolları (keysV: geçiş damgası)
  theme:document.documentElement.dataset.theme||'',
  CP:CPENS.map(p=>({width:p.width,op:p.op,pressure:p.pressure,velocity:p.velocity,
    streamline:p.streamline,smoothing:p.smoothing,stab:p.stab,predict:p.predict,taperS:p.taperS,taperE:p.taperE}))}))}catch{}}
function loadOpts(){try{const o=JSON.parse(localStorage.getItem('notis_opts')||'null');if(!o)return;
  for(const k of['smartSnap','focusWrite','autoZoom','livingInk','penDNA','memCanvas','compact','cornerUI','board','defColor','defOp','inkQ'])
    if(o[k]!==undefined)S[k]=o[k];
  if(S.defColor==='#243B6B')S.defColor='#111827'; // eski varsayılan lacivert → siyah geçişi
  if(o.S2)for(const k in o.S2){if(k==='edgeScroll')continue;if(k in S)S[k]=o.S2[k]}  // genel ayar geri yüklemesi
  /* S2 GERİ YÜKLEMESİNDEN SONRA OLMALI: S2 bütün S alanlarını, board dahil,
     eski değeriyle geri yazar; geçiş ondan önce çalışsaydı etkisiz kalırdı.
     TAHTA FABRİKA AYARI: KREM → BEYAZ (tek seferlik)
     Tahtanın zemini '#FBF8F0' kremdi; beyaz bir görsel ya da ekran
     görüntüsü eklendiğinde aradaki fark gözle görülüyordu. Fabrika ayarı
     beyaz oldu, ama kayıt dosyasında bu anahtar zaten yazılı olduğu için
     yalnız varsayılanı değiştirmek mevcut kurulumlarda hiçbir şeyi
     değiştirmezdi. Palet şemasındaki desenin aynısı: sürüm damgası
     uyuşmuyorsa yeni varsayılan BİR KEZ uygulanır. Kullanıcı bundan sonra
     Klasik'e (ya da başka bir stile) dönerse tercihi kalıcı olur; damga
     kayıtlı kaldığı için bir daha üzerine yazılmaz. */
  if(o.boardV!==2){if(!o.board||o.board==='classic')S.board='white';}
  if(o.KEYS)for(const a in KEYDEF)if(a in o.KEYS)KEYMAP[a]=o.KEYS[a];                 // klavye kısayolları
  /* KISAYOL GEÇİŞİ — tek seferlik, KİŞİSEL ATAMALARA DOKUNMADAN
     Yeni standart atamalar yalnız varsayılanda değişti; kayıtlı ayarları olan
     bir kullanıcı eski tuşlarıyla kalırdı, yani değişikliği hiç görmezdi.
     Burada SADECE hâlâ eski VARSAYILANDA duran girdiler yeni varsayılana
     taşınır. Kullanıcı o tuşu kendisi değiştirdiyse tercihi korunur. */
  if(o.keysV!==3){
    const ESKI={hl:'h',shapes:'g',randColor:'r'};
    for(const a in ESKI){
      const simdi=(KEYMAP[a]||'').toLowerCase();
      if(!simdi||simdi===ESKI[a])KEYMAP[a]=KEYDEF[a];     // dokunulmamışsa taşı
    }
    /* El aracının hiç kısayolu yoktu; kullanıcının 'h'si boştaysa ona ver. */
    if(!KEYMAP.pan){
      const doluMu=Object.keys(KEYMAP).some(a=>a!=='pan'&&(KEYMAP[a]||'').toLowerCase()==='h');
      if(!doluMu)KEYMAP.pan=KEYDEF.pan;
    }
  }
  if(Array.isArray(o.FAVS)&&o.FAVS.length)favs=o.FAVS.slice(0,6);                     // kalem profilleri
  if(o.ERT)Object.assign(eraserTypes,o.ERT);                                          // silgi kapsamı
  if(Array.isArray(o.STICK))importedStickers=o.STICK.slice(0,40);                     // çıkartmalar
  if(o.LEFT!==undefined)S.leftHanded=!!o.LEFT;                                        // solak düzeni
  if(o.theme)document.documentElement.dataset.theme=normTheme(o.theme);               // tema (eski marka kimlikleri eşlenir)
  if(o.esD===2)S.edgeScroll=!!o.edgeScroll;   // yalnız yeni sürümde kaydedilen tercihi uygula (eski v19'un istem dışı 'açık' kaydı yok sayılır)
  if(o.DEF&&o.DEFV===DEFV)Object.assign(DEF,o.DEF);
  if(o.CP&&o.CPV===CPV)o.CP.forEach((c,i)=>{if(CPENS[i])Object.assign(CPENS[i],c)})
  /* KALDIRILAN ÖZELLİKLER — EN SONDA kapalıya sabitlenir
     Odaklı yazım, köşe kontrolleri, akıllı snap, otomatik odak zoom, Living
     Ink, Pen DNA, kenar oto-kaydırma, Pro Kalem Modu ve Memory Canvas
     arayüzden kaldırıldı. Daha önce açılmış olabilecekleri için kayıttan
     gelen değerleri yok sayıyoruz: görünmeyen bir anahtarın arkada çalışması,
     açıklanamayan davranışın en sık sebebidir. Bu satır bütün geri
     yüklemelerden SONRA gelmeli, yoksa aşağıdaki eski kayıtlar üzerine yazar. */
  for(const k of['focusWrite','cornerUI','smartSnap','autoZoom','livingInk',
                 'penDNA','edgeScroll','proPens','memCanvas'])S[k]=false;
  }catch{}}
for(const[id,key]of Object.entries(OPTKEYS)){
  /* Kaldırılan opsiyonların elemanı artık yok; bağlama atlanır. */
  const _n=$('#'+id); if(!_n)continue;
  _n.addEventListener('change',e=>{
  S[key]=e.target.checked;saveOpts();redraw();
  if(key==='focusWrite'&&!S.focusWrite){clearTimeout(fwT);document.body.classList.remove('fwrite')}
  if(key==='autoZoom'&&!S.autoZoom)azCancel();
  if(key==='memCanvas'&&!S.memCanvas)memHide();
  if(key==='penDNA'&&S.penDNA)dnaApply(true);
})}
function syncOptsUI(){
  for(const[id,key]of Object.entries(OPTKEYS)){const n=$('#'+id);if(n)n.checked=!!S[key]}
  {const l=$('#sLeft');if(l){l.checked=!!S.leftHanded;applyLeftHanded(!!S.leftHanded)}}
  {const c=$('#sCompact');if(c)c.checked=!!S.compact}
  {const c=$('#corner');if(c)c.style.display=S.cornerUI?'flex':'none';}
  $('#dColor').value=S.defColor||'#111827';
  $('#dOp').value=Math.round((S.defOp??1)*100);$('#dOpOut').textContent='%'+Math.round((S.defOp??1)*100);
  for(const[k,id]of Object.entries(DEFIDS))$(id).value=DEF[k];
}
$('#dColor').addEventListener('input',e=>{S.defColor=e.target.value;penColor=S.defColor;buildSwatches();saveOpts()});
$('#dOp').addEventListener('input',e=>{S.defOp=+e.target.value/100;penOp=S.defOp;
  $('#dOpOut').textContent='%'+e.target.value;$('#opRng').value=e.target.value;$('#opOut').textContent=e.target.value;saveOpts()});
/* Kompakt arayüz: solak düzeniyle uyumlu çalışır (satır genişliği birlikte hesaplanır) */
function applyCompact(){document.body.classList.toggle('compact',!!S.compact);
  if($('#sLeft').checked)document.body.style.gridTemplateColumns='1fr '+(S.compact?'46px':'58px')+' auto';
  resize()}
$('#sCompact').addEventListener('change',e=>{S.compact=e.target.checked;applyCompact();saveOpts()});
/* Fabrika değerleri — Sıfırla için parse anında dondurulur (loadOpts'tan önce) */
const FACTORY={
 S:{smartSnap:false,focusWrite:false,autoZoom:false,livingInk:false,penDNA:false,memCanvas:false,
    edgeScroll:false,compact:true,cornerUI:false,board:'white',defColor:'#111827',defOp:1},
 DEF:{...DEF},
 CP:CPENS.map(p=>({width:p.width,op:p.op,pressure:p.pressure,velocity:p.velocity,
   streamline:p.streamline,smoothing:p.smoothing,stab:p.stab,predict:p.predict,taperS:p.taperS,taperE:p.taperE}))};
$('#setSave').addEventListener('click',()=>{saveOpts();if(typeof savePK==='function')savePK();setDlg.close()});
$('#setReset').addEventListener('click',()=>{
  /* onay penceresi yok — direkt sıfırla */
  try{localStorage.removeItem('notis_opts')}catch{}
  Object.assign(S,FACTORY.S);Object.assign(DEF,FACTORY.DEF);
  FACTORY.CP.forEach((c,i)=>{if(CPENS[i])Object.assign(CPENS[i],c)});
  penColor=S.defColor;penOp=S.defOp;
  if(typeof pkFactoryReset==='function')pkFactoryReset();
  syncOptsUI();renderCPenSet();renderBoards();applyCompact();buildSwatches();
  document.body.classList.remove('fwrite');redraw()});


/* ============================================================
   KALEM STÜDYOSU v18 — kartlar, per-kalem ayarlar, canlı önizleme
   Foto uyarlaması: kalem kartları + Kalınlık / Basınç / Opaklık /
   Stabilizasyon / Akış / Uç Yapısı + çizilebilir canlı önizleme.
============================================================ */
const PK_STABV=[0,.15,.32,.55], PK_STABL=['Kapalı','Düşük','Orta','Yüksek'];
const PK_NIBL=['Sivri','İnce','Dolgun','Keski'];
const PK_META={
 smart:{n:'Akıllı Kalem',sub:()=>'Varsayılan',c:'#FFB454'},
 ball:{n:'Tükenmez',sub:()=>DEF.ball+' px',c:'#5B8CFF'},
 fountain:{n:'Dolma Kalem',sub:()=>DEF.fountain+' px',c:'#A78BFA'},
 pencil:{n:'Kurşun Kalem',sub:()=>'2B',c:'#B9C0CF'},
 hl:{n:'Fosforlu Kalem',sub:()=>'Yumuşak',c:'#2DD4BF'}};
/* Basınç varsayılanı SIFIR: beş ana kalem her yerde eşit kalınlıkta yazar, elin baskısı değişince
   çizgi oynamaz. İsteyen Ayarlar > Kalemler'den açar. Çark kalemleri (kaligrafi, fırça...) bundan
   etkilenmez: onların kalın-ince geçişi basınçtan gelir (bkz. pkPressK, basincVar). */
let PCFG={
 smart:{op:1,press:0,stab:3,flow:95,nib:0},
 ball:{op:1,press:0,stab:1,flow:100,nib:1},
 fountain:{op:1,press:0,stab:2,flow:90,nib:0},
 pencil:{op:.92,press:0,stab:1,flow:85,nib:2},
 hl:{op:.6,press:0,stab:2,flow:100,nib:3}};
let PKCUSTOM=[];        // özel kalemler: {id,name,base,color,size,op,press,stab,flow,nib}
let selPen='smart';     // kartlarda seçili kalem
let livePen='smart';    // strok motorunu besleyen kalem
const PK_FACTORY=JSON.parse(JSON.stringify(PCFG));
function pkCfg(id){return PCFG[id]||PKCUSTOM.find(x=>x.id===id)}
function pkBase(id){return PCFG[id]?id:((PKCUSTOM.find(x=>x.id===id)||{}).base||'ball')}
function pkSizeOf(id){return PCFG[id]?DEF[id]:((pkCfg(id)||{}).size??2.2)}
function pkSetSize(id,v){if(PCFG[id])DEF[id]=v;else{const c=pkCfg(id);if(c)c.size=v}}
function pkColorOf(id){return PK_META[id]?PK_META[id].c:((pkCfg(id)||{}).color||'#FFB454')}
function pkNameOf(id){return PK_META[id]?PK_META[id].n:((pkCfg(id)||{}).name||'Kalem')}
/* strok motoru bu üçünü okur */
function pkFlowK(){const c=pkCfg(livePen);return c?(c.flow??100)/100:1}
/* Uç inceltme uzunluğu (nokta cinsinden) — sivri uçta çizginin kaç nokta
   boyunca inceldiğini belirler. 6 fabrika değeridir (eski sabit davranış). */
function pkTaperK(){const c=pkCfg(livePen);return clamp((c&&c.tp!=null)?c.tp:6,1,40)}
/* Doku/tane — beş ana kalemde de çalışır. Sıfırsa hiç katman eklenmez,
   yani varsayılan davranış birebir eskisi gibidir. */
function pkFxOf(){const c=pkCfg(livePen);if(!c)return undefined;
  const t=clamp((c.tx??0)/100,0,1),g=clamp((c.gr??0)/100,0,1);
  if(t<=0&&g<=0)return undefined;
  return {t,g,n:t*.6,sd:(Math.random()*0x7fffffff)|0}}
const basincVar=()=>{if(curCP)return true;if(tool==='rgb')return false;const c=pkCfg(livePen);return !c||(c.press??80)>0};
function pkPressK(){if(curCP)return .8;if(tool==='rgb')return 0;const c=pkCfg(livePen);return c?(c.press??80)/100:.8}
function pkNibK(){const c=pkCfg(livePen);return (pkCfg(livePen)||{}).nib??1}
/* setTool bildirir: dahili kaleme geçilince stüdyo o kalemi izler */
function pkOnTool(t){
  if(!PCFG[t])return;
  livePen=t;selPen=t;
  const c=PCFG[t];
  S.pressure=(c.press??80)>0;S.stab=PK_STABV[c.stab??2]??S.stab;
  syncDrawSegs();
  if(setDlg&&setDlg.open){renderPenCards();syncPenUI();pkRender()}
}
function pkApply(id){
  const c=pkCfg(id);if(!c)return;
  const base=pkBase(id);
  setTool(base);            // motor + üst çubuk kuruldu
  selPen=id;livePen=id;
  if(!PCFG[id]&&c.color&&base!=='hl'){penColor=c.color;buildSwatches()}
  penSize=pkSizeOf(id);penOp=c.op??1;
  S.pressure=(c.press??80)>0;S.stab=PK_STABV[c.stab??2]??S.stab;
  $('#sizeRng').value=penSize;$('#sizeOut').textContent=penSize;
  $('#opRng').value=Math.round(penOp*100);$('#opOut').textContent=Math.round(penOp*100);
  renderPenCards();syncPenUI();pkRender();savePK();
}
/* --- kartlar --- */
const PK_STROKE='M14 36 C 26 8, 40 6, 48 21 S 64 46, 86 12';
function pkCardSVG(color){return '<svg class="strk" viewBox="0 0 100 50" fill="none" style="filter:drop-shadow(0 0 7px '+color+'99)">'
 +'<path d="'+PK_STROKE+'" stroke="'+color+'" stroke-width="4.4" stroke-linecap="round"/>'
 +'<path d="'+PK_STROKE+'" stroke="#fff" stroke-width="1.2" stroke-linecap="round" opacity=".28"/></svg>'}
function renderPenCards(){
  const el=$('#penCards');if(!el)return;el.innerHTML='';
  const chev='<span class="chev"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></span>';
  const mk=(id,name,sub,color,custom)=>{
    const b=document.createElement('div');b.className='pk-cd'+(selPen===id?' on':'');
    b.innerHTML=pkCardSVG(esc(color))+'<div class="nm">'+esc(name)+'</div><div class="sb">'+esc(sub)+'</div>'
      +(selPen===id?'<span class="chk">✓</span>':chev)
      +(custom?'<button class="del" title="Kalemi sil">✕</button>':'');
    b.addEventListener('click',e=>{if(e.target.closest('.del'))return;pkApply(id)});
    if(custom)b.querySelector('.del').addEventListener('click',e=>{e.stopPropagation();
      /* onay yok — direkt sil */
      PKCUSTOM=PKCUSTOM.filter(x=>x.id!==id);
      if(selPen===id){selPen='smart';livePen='smart'}
      renderPenCards();syncPenUI();pkRender();savePK()});
    el.appendChild(b)};
  for(const[id,m]of Object.entries(PK_META))mk(id,m.n,m.sub(),m.c);
  PKCUSTOM.forEach(cp=>mk(cp.id,cp.name,(PK_META[cp.base]||{}).n||'Özel',cp.color,true));
  const nb=document.createElement('div');nb.className='pk-cd new';
  nb.innerHTML='<span class="plus">+</span><div class="nm">Yeni Kalem</div><div class="sb">Seçiliden türet</div>';
  nb.addEventListener('click',async()=>{
    if(PKCUSTOM.length>=4)return toast.error('En fazla 4 özel kalem oluşturabilirsin. Yer açmak için bir kartın üzerine gelip ✕ ile sil.');
    const nm=await askText('Yeni kalem','Kendi kalem ayarlarını kaydet.','Kalemim');if(!nm)return;
    const s=pkCfg(selPen)||{};
    PKCUSTOM.push({id:'cp'+uid(),name:nm.slice(0,14),base:pkBase(selPen),color:penColor,
      size:pkSizeOf(selPen),op:s.op??1,press:s.press??80,stab:s.stab??2,flow:s.flow??95,nib:s.nib??1});
    pkApply(PKCUSTOM.at(-1).id)});
  el.appendChild(nb);
}
/* --- kontrolleri seçili kaleme eşitle --- */
function syncPenUI(){
  const c=pkCfg(selPen);if(!c||!$('#pkSize'))return;
  const sz=pkSizeOf(selPen);
  $('#pkSize').value=sz;$('#pkSizeOut').textContent=String(sz).replace('.',',')+' px';
  $('#pkPress').value=c.press??80;$('#pkPressOut').textContent='%'+(c.press??80);
  $('#pkOp').value=Math.round((c.op??1)*100);$('#pkOpOut').textContent='%'+Math.round((c.op??1)*100);
  $('#pkFlow').value=c.flow??95;$('#pkFlowOut').textContent='%'+(c.flow??95);
  $('#pkStabOut').textContent=PK_STABL[c.stab??2];
  $$('#pkStab button').forEach((b,i)=>b.classList.toggle('on',i===(c.stab??2)));
  {const t=$('#pkTx');if(t){t.value=c.tx??0;$('#pkTxOut').textContent='%'+(c.tx??0)}}
  {const t=$('#pkTp');if(t){t.value=c.tp??6;$('#pkTpOut').textContent=String(c.tp??6)}}
  $('#pkNibOut').textContent=PK_NIBL[c.nib??1];
  $$('#pkNibs .pk-nib').forEach((b,i)=>b.classList.toggle('on',i===(c.nib??1)));
  $('#pkCap').textContent=pkNameOf(selPen)+' ile yazı deneyimini test et — üzerine çizebilirsin';
}
/* --- kontrol bağlamaları --- */
function pkLiveSync(){ // seçili kalem aynı zamanda aktifse üst çubuğu da güncelle
  if(livePen!==selPen)return;const c=pkCfg(selPen);if(!c)return;
  penSize=pkSizeOf(selPen);penOp=c.op??1;
  $('#sizeRng').value=penSize;$('#sizeOut').textContent=penSize;
  $('#opRng').value=Math.round(penOp*100);$('#opOut').textContent=Math.round(penOp*100);
  S.pressure=(c.press??80)>0;S.stab=PK_STABV[c.stab??2]??S.stab;
  syncDrawSegs();
}
if($('#pkSize')){
  $('#pkSize').addEventListener('input',e=>{const v=Math.round(clamp(+e.target.value,.5,40)*10)/10;
    pkSetSize(selPen,v);$('#pkSizeOut').textContent=String(v).replace('.',',')+' px';
    pkLiveSync();renderPenCards();pkRender();savePK()});
  $('#pkPress').addEventListener('input',e=>{const c=pkCfg(selPen);c.press=+e.target.value;
    $('#pkPressOut').textContent='%'+c.press;pkLiveSync();pkRender();savePK()});
  $('#pkOp').addEventListener('input',e=>{const c=pkCfg(selPen);c.op=+e.target.value/100;
    $('#pkOpOut').textContent='%'+e.target.value;pkLiveSync();pkRender();savePK()});
  $('#pkFlow').addEventListener('input',e=>{const c=pkCfg(selPen);c.flow=+e.target.value;
    $('#pkFlowOut').textContent='%'+c.flow;pkRender();savePK()});
  {const t=$('#pkTx');if(t)t.addEventListener('input',e=>{const c=pkCfg(selPen);c.tx=+e.target.value;
    $('#pkTxOut').textContent='%'+c.tx;pkRender();savePK()});}
  {const t=$('#pkTp');if(t)t.addEventListener('input',e=>{const c=pkCfg(selPen);c.tp=+e.target.value;
    $('#pkTpOut').textContent=String(c.tp);pkRender();savePK()});}
  $$('#pkStab button').forEach((b,i)=>b.addEventListener('click',()=>{const c=pkCfg(selPen);c.stab=i;
    pkLiveSync();syncPenUI();pkRender();savePK()}));
  $$('#pkNibs .pk-nib').forEach((b,i)=>b.addEventListener('click',()=>{const c=pkCfg(selPen);c.nib=i;
    syncPenUI();pkRender();savePK()}));
  $$('.pk-step').forEach(b=>b.addEventListener('click',()=>{const t=$('#'+b.dataset.t);if(!t)return;
    const st=+t.step||1;t.value=(+t.value)+(+b.dataset.d)*st;t.dispatchEvent(new Event('input'))}));
  /* "Ek Ayarlar" katlanır sayfası kaldırıldı — içindeki her şey artık Kalem
     panelinin kendi yüzeyinde, açıkta duruyor. Bağ yine de güvenli bırakıldı. */
  {const m=$('#pkMore');if(m&&m.closest('.pk-extra'))m.addEventListener('click',()=>m.closest('.pk-extra').classList.toggle('open'));}
}
/* --- Canlı Önizleme: uygulamanın GERÇEK kalem motoruyla çizer —
       drawStroke + matisInk hattı; kurşun kalem dokusu, fosforlu, hepsi birebir --- */
const pkCvEl=$('#pkCv');const pkCtx=pkCvEl?pkCvEl.getContext('2d'):null;
let pkUser=[],pkLive=null;   // css-px ham noktalar
function pkSizeCv(){if(!pkCvEl)return;const r=pkCvEl.getBoundingClientRect();if(!r.width)return;
  pkCvEl.width=Math.round(r.width*DPR);pkCvEl.height=Math.round(r.height*DPR);pkRender()}
function pkDemoPts(w,h){const pts=[],N=84;
  for(let i=0;i<=N;i++){const t=i/N;
    pts.push({x:w*.11+t*w*.78,
      y:h*.52-Math.sin(t*Math.PI*1.85+.35)*h*.29*(1-t*.2),
      p:.32+.58*Math.sin(Math.min(1,t*1.06)*Math.PI),t:i*9})}
  return pts}
function pkBuildStroke(raw){
  const cfg=pkCfg(selPen)||{},base=pkBase(selPen);
  const o={type:'stroke',tool:base,color:pkColorOf(selPen),
    size:Math.max(.5,pkSizeOf(selPen))*(cfg.nib===2?1.15:1),
    opacity:(cfg.op??1)*((cfg.flow??100)/100),
    tp:clamp(cfg.tp!=null?cfg.tp:6,1,40),
    points:raw.map(pt=>({...pt}))};
  {const t=clamp((cfg.tx??0)/100,0,1),g=clamp((cfg.gr??0)/100,0,1);
   if(t>0||g>0)o.fx={t,g,n:t*.6,sd:7331};}   // önizlemede sabit seed: titremesin
  /* Önizleme tuvaldeki motorun kendisinden geçer: şeritte gördüğün, çizdiğindir. */
  if(o.points.length>1&&window.proSilk){o.__zz=1;o.__sb=PK_STABV[cfg.stab??2]??0;o.points=proSilk.iz(o,true);o.points=izUcu(o,o.points);o.iz=3;delete o.__iz;delete o.__zz;delete o.__sb}
  const k=clamp((cfg.press??80)/80,0,1.75);        // basınç hassasiyeti
  for(const pt of o.points)pt.p=.6+((pt.p??.6)-.6)*k;
  if(cfg.nib===3)for(const pt of o.points)pt.p=.62;// keski: sabit kalın hat
  if(cfg.nib===0){                                  // sivri: uçlarda incelt
    const pts=o.points,n=pts.length,T=Math.max(6,o.size*2.4);let acc=0;
    for(let i=0;i<n-1;i++){pts[i].p*=clamp(acc/T,.12,1);acc+=Math.hypot(pts[i+1].x-pts[i].x,pts[i+1].y-pts[i].y);if(acc>=T)break}
    acc=0;
    for(let i=n-1;i>0;i--){pts[i].p*=clamp(acc/T,.12,1);acc+=Math.hypot(pts[i].x-pts[i-1].x,pts[i].y-pts[i-1].y);if(acc>=T)break}}
  return o}
function pkRender(){
  if(!pkCtx||!pkCvEl.width)return;
  pkCtx.setTransform(1,0,0,1,0,0);pkCtx.clearRect(0,0,pkCvEl.width,pkCvEl.height);
  pkCtx.setTransform(DPR,0,0,DPR,0,0);
  const old=INK.z,oldq=INK.q;INK.z=1;INK.q=DPR;
  const W=pkCvEl.width/DPR,H=pkCvEl.height/DPR;
  if(!pkUser.length&&!pkLive)drawStroke(pkCtx,pkBuildStroke(pkDemoPts(W,H)));
  for(const s of pkUser)drawStroke(pkCtx,pkBuildStroke(s));
  if(pkLive)drawStroke(pkCtx,pkBuildStroke(pkLive));
  INK.z=old;INK.q=oldq}
if(pkCvEl){
  pkCvEl.addEventListener('pointerdown',e=>{e.preventDefault();
    try{pkCvEl.setPointerCapture(e.pointerId)}catch{}
    const r=pkCvEl.getBoundingClientRect();
    pkLive=[{x:e.clientX-r.left,y:e.clientY-r.top,p:e.pressure||.5,t:performance.now()}];
    const mv=ev=>{const rr=pkCvEl.getBoundingClientRect();
      const pt={x:ev.clientX-rr.left,y:ev.clientY-rr.top,p:ev.pressure||.5,t:performance.now()};
      const lp=pkLive.at(-1);if(Math.hypot(pt.x-lp.x,pt.y-lp.y)>.6)pkLive.push(pt);pkRender()};
    const up=()=>{pkCvEl.removeEventListener('pointermove',mv);window.removeEventListener('pointerup',up);
      if(pkLive&&pkLive.length>2){pkUser.push(pkLive);if(pkUser.length>14)pkUser.shift()}
      pkLive=null;pkRender()};
    pkCvEl.addEventListener('pointermove',mv);window.addEventListener('pointerup',up)});
  $('#pkClear').addEventListener('click',()=>{pkUser=[];pkLive=null;pkRender()});
  new ResizeObserver(()=>pkSizeCv()).observe(pkCvEl);
}
/* --- pane başlıkları --- */
const PANE_META={
 pens:['Kalem Ayarları','Kalınlık, renk, opaklık ve basınç — her kalem için ayrı.'],
 draw:['Çizim','Sabitleme, yumuşatma, hizalama, tahta zemini ve çizgi kalitesi.'],
 storage:['PDF ve Kayıt','Otomatik kayıt, kütüphane, dışa aktarma ve yedekleme.'],
 keys:['Klavye ve Kısayollar','Tuş atamaları ve sabit kombinasyonlar — tıkla, yeni tuşa bas.'],
 app:['Uygulama Ayarları','Dil, tema, düzen, karanlık mod, imleç, sunum ve bildirimler.']};
function updPaneHead(s){const m=PANE_META[s];if(!m)return;
  $('#paneT').textContent=m[0];$('#paneD').textContent=m[1];
  const t=$$('.set-tab').find(x=>x.dataset.s===s);
  $('#paneIco').innerHTML=t?t.querySelector('svg').outerHTML:''}
/* --- kalıcılık + fabrika --- */
function savePK(){try{lsSet('notis_pk1',JSON.stringify({PCFG,PKCUSTOM}))}catch{}}
function loadPK(){try{const o=JSON.parse(localStorage.getItem('notis_pk1')||'null');if(!o){localStorage.setItem('notis_bas0','1');return}
  if(o.PCFG)for(const k in PCFG)if(o.PCFG[k])Object.assign(PCFG[k],o.PCFG[k]);
  if(Array.isArray(o.PKCUSTOM))PKCUSTOM=o.PKCUSTOM.slice(0,4);
  /* Tek seferlik: kayıtlı eski basınç değerleri yeni varsayılana (sıfır) iner; sonra yapılan seçim kalıcıdır */
  if(!localStorage.getItem('notis_bas0')){for(const k of['smart','ball','fountain','pencil'])PCFG[k].press=0;S.pressure=false;localStorage.setItem('notis_bas0','1');savePK()}}catch{}}
function pkFactoryReset(){
  PCFG=JSON.parse(JSON.stringify(PK_FACTORY));PKCUSTOM=[];selPen='smart';livePen='smart';
  try{localStorage.removeItem('notis_pk1')}catch{}
  pkUser=[];pkLive=null;renderPenCards();syncPenUI();pkRender()}
/* v20 göçü — TEK SEFER: önceki sürümde izinsiz değişen kalem değerlerini at,
   v18 fabrika varsayılanlarına dön. Kullanıcının ÖZEL kalemleri (PKCUSTOM) korunur. */
try{if(!localStorage.getItem('notis_mig_v20')){
  const _o=JSON.parse(localStorage.getItem('notis_opts')||'null');
  if(_o){delete _o.DEF;delete _o.CP;delete _o.esD;delete _o.edgeScroll;localStorage.setItem('notis_opts',JSON.stringify(_o))}
  const _pk=JSON.parse(localStorage.getItem('notis_pk1')||'null');
  if(_pk){delete _pk.PCFG;localStorage.setItem('notis_pk1',JSON.stringify(_pk))}
  localStorage.setItem('notis_mig_v20','1')}}catch{}
loadPK();

/* ============================================================
   KÜTÜPHANE & DEPOLAMA — sessiz otomatik kayıt (IndexedDB)
   · Her çizim/sayfa/PDF/görsel çalışması arka planda loglanır
   · Hiçbir kayıt bildirimi gösterilmez
   · Çekmece → Kütüphane sekmesinden aç / temelli sil
============================================================ */
const LIB=(()=>{
  const DBN='notis_lib';let db=null,tmr=null,sessId=uid(),kind='board',lastJson='';
  /* EXE'de veriler tarayıcıya değil DİSKE yazılır (C:\Notis\Data) —
     yerel sunucunun /kv ve /lib uçları. Tarayıcıda IndexedDB kullanılır. */
  const SRV=!!window.__NOTIS_SRV;
  const api=async(u,body)=>{const r=await fetch(u,body!==undefined
    ?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:undefined);
    if(!r.ok)throw new Error(u+' '+r.status);return r.json()};
  const AS=()=>{try{return localStorage.getItem('notis_autosave')!=='0'}catch{return true}};
  /* VERİTABANI ERİŞİMİ — HİÇBİR ÇAĞRI SONSUZA KADAR ASKIDA KALAMAZ
     Eski hâlde iki delik vardı ve ikisi de "kütüphaneden PDF seçiyorum ama
     açılmıyor" şikâyetini birebir üretiyordu:
       1. İşlem iptal edilirse (kota dolması, bağlantı düşmesi) 'onabort'
          dinlenmediği için söz (promise) hiç sonuçlanmıyordu.
       2. Başka bir sekme/pencere sürüm yükseltmesi beklerken 'onblocked'
          dinlenmediği için açılış sonsuza kadar bekliyordu.
     openWork() ilk iş olarak 'await saveNow()' yaptığı için tek bir askıda
     söz, kütüphaneyi kalıcı olarak kilitliyordu. Artık her erişim zaman
     aşımlıdır ve bağlantı düşerse kendini yeniden kurar. */
  const DBTIMEOUT=5000;   // hiçbir depolama çağrısı bundan uzun bekletemez
  function withTimeout(p,ms,tag){
    return new Promise((res,rej)=>{
      let done=false;
      const t=setTimeout(()=>{if(!done){done=true;rej(new Error('zaman aşımı: '+tag))}},ms);
      p.then(v=>{if(!done){done=true;clearTimeout(t);res(v)}},
             e=>{if(!done){done=true;clearTimeout(t);rej(e)}});
    });
  }
  function open(){
    if(db)return Promise.resolve(db);
    return withTimeout(new Promise((res,rej)=>{
      let rq;
      try{rq=indexedDB.open(DBN,2)}catch(e){return rej(e)}
      rq.onupgradeneeded=()=>{const d=rq.result;
        if(!d.objectStoreNames.contains('meta'))d.createObjectStore('meta',{keyPath:'id'});
        if(!d.objectStoreNames.contains('data'))d.createObjectStore('data',{keyPath:'id'});
        if(!d.objectStoreNames.contains('bg'))d.createObjectStore('bg',{keyPath:'k'})};
      rq.onsuccess=()=>{
        db=rq.result;
        /* Bağlantı düşerse (tarayıcı depolamayı boşaltırsa, sürüm değişirse)
           önbelleği bırak — sonraki çağrı temiz bir bağlantı açar. */
        db.onclose=()=>{db=null};
        db.onversionchange=()=>{try{db.close()}catch(_){}db=null};
        res(db);
      };
      rq.onerror=()=>rej(rq.error||new Error('IndexedDB açılamadı'));
      rq.onblocked=()=>rej(new Error('IndexedDB engellendi'));
    }),DBTIMEOUT,'db-open').catch(e=>{db=null;throw e});
  }
  const tx=(st,mode,fn,sure)=>open().then(d=>withTimeout(new Promise((res,rej)=>{
    let t;
    try{t=d.transaction(st,mode)}catch(e){db=null;return rej(e)}
    let r;
    try{r=fn(t.objectStore(st))}catch(e){try{t.abort()}catch(_){}return rej(e)}
    t.oncomplete=()=>res(r&&'result'in r?r.result:undefined);
    t.onerror=()=>rej(t.error||new Error('işlem hatası'));
    t.onabort=()=>rej(t.error||new Error('işlem iptal edildi'));
  }),sure||DBTIMEOUT,'db-tx').catch(e=>{
    if(String(e&&e.message||'').indexOf('zaman aşımı')===0)db=null;   // takılı bağlantıyı bırak
    throw e;
  }));
  /* Sayfa görselleri ayrı depoda: anahtar = kayıt id + sayfa id.
     Aynı görsel yalnız bir kez yazılır (yazıldığı işaretlenir). */
  const bgWritten=new Map();                    // anahtar → yazılan içeriğin kendisi (örnekleyen imza benzer görselleri ayıramıyordu)
  /* İmza: uzunluk + baştan sona 256 örnek. Zemini değişen sayfa böylece
     yeniden yazılır; eskiden yalnız "yazıldı mı" diye bakılıyordu. */
  async function putPageBgs(id,pages){
    const yaz=[],on=id+'::';
    for(const k of [...bgWritten.keys()])if(!k.startsWith(on))bgWritten.delete(k);   // kapanan çalışmanın görselleri bellekte tutulmaz
    for(const p of pages||doc.pages){
      if(!p.bg||p.bg==='@keep'||pdfSanal(p))continue;
      const k=id+'::'+p.id;
      if(bgWritten.get(k)===p.bg)continue;
      yaz.push({k,d:p.bg});
    }
    if(!yaz.length)return;
    await tx('bg','readwrite',st=>{yaz.forEach(r=>st.put(r));return null});
    yaz.forEach(r=>bgWritten.set(r.k,r.d));
  }
  async function loadPageBgs(id,pages){
    let eksik=0;
    for(const p of pages){
      if(p.bg!=='@keep')continue;
      try{
        const r=await tx('bg','readonly',st=>st.get(id+'::'+p.id));
        if(r&&r.d){p.bg=r.d;bgWritten.set(id+'::'+p.id,r.d)}else{p.bg=null;eksik++}
      }catch(e){p.bg=null;eksik++}
    }
    return eksik;
  }
  async function delPageBgs(id){
    try{
      const all=await tx('bg','readonly',st=>st.getAllKeys());
      const mine=(all||[]).filter(k=>String(k).indexOf(id+'::')===0);
      if(mine.length)await tx('bg','readwrite',st=>{mine.forEach(k=>st.delete(k));return null});
      mine.forEach(k=>bgWritten.delete(k));
    }catch(e){}
  }
  /* GENEL AMAÇLI BLOB DEPOSU — sayfa görselleriyle aynı mağazayı kullanır.
     PDF'in KENDİSİNİ kayıtla birlikte saklamak için eklendi: böylece belge
     yeniden açıldığında sayfalar vektör kaynağından yeniden taranabiliyor
     (bkz. pro-pdfhd.js). Anahtar '<kayıt id>::__' ile başladığı için sayfa
     anahtarlarıyla çakışmaz ve delPageBgs kaydı silerken onu da siler. */
  async function putBlob(k,d){ try{ await tx('bg','readwrite',st=>{st.put({k,d});return null},180000); return true }catch(e){ console.warn('blob yazılamadı',e); return false } }
  async function getBlob(k){ try{ const r=await tx('bg','readonly',st=>st.get(k),60000); return r&&r.d||null }catch(e){ return null } }
  const hasContent=()=>doc.pages.some(p=>p.bg||p.layers.some(l=>l.objects.length))||doc.pages.length>1;
  function serialize(){return JSON.stringify({title:doc.title,cur,
    pages:doc.pages.map(p=>serializePage(p))},jsonSafe)}
  /* Kapak: ilk sayfa. Sonsuz tahtada sabit bir köşe değil, İÇERİĞİN kendisi;
     PDF'in ilk sayfası bellekte değilse null (eski kapak korunur). */
  function kapak(p,tahta){try{
    if(pdfSanal(p)&&!p.bgImg)return null;
    const c=document.createElement('canvas'),w=440;let kx=0,ky=0,kw=p.w,kh=p.h;
    if(tahta){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
      for(const l of p.layers)if(l.visible)for(const o of l.objects){const b=objBB(o);x0=Math.min(x0,b.x0);y0=Math.min(y0,b.y0);x1=Math.max(x1,b.x1);y1=Math.max(y1,b.y1)}
      if(x1>x0){const pay=Math.max(30,(x1-x0)*.06);kx=x0-pay;ky=y0-pay;kw=Math.max(300,x1-x0+2*pay);kh=Math.max(kw*.62,Math.min(kw*1.4,y1-y0+2*pay))}}
    c.width=w;c.height=Math.max(120,Math.min(660,Math.round(w*kh/kw)));
    const g=c.getContext('2d'),k=w/kw;g.imageSmoothingQuality='high'; // kapaktaki PDF yazısı kırılmasın
    const it=tahta?(function*(){g.setTransform(k,0,0,k,-kx*k,-ky*k);g.fillStyle=boardBg();g.fillRect(kx,ky,kw,c.height/k);
      if(p.bgImg&&p.bgImg.complete)drawPageBg(g,p,p.w,p.h);yield;yield* katmanAdim(g,p)})():sayfaAdim(g,p,k);
    const son=()=>c.toDataURL('image/jpeg',.8),r=parcali(it,k);
    return r===true?son():r.then(son,()=>'')}catch{return ''}}
  const thumb=()=>kapak(doc.pages[0],boardMode());
  /* KAYIT — anlık görüntü ilkesi
     Kimlik, sayfalar ve metin İLK beklemeden önce alınır. Eskiden kimlik
     yazma sırasında okunuyordu: kayıt sürerken yeni tahta ya da başka bir
     çalışma açılırsa eski çizim yeni kimlikle yazılıyor, son değişiklik
     eski çalışmaya hiç ulaşmıyordu. Yazmalar sıraya girer; ikinci çağrı
     süren yazmanın BİTMESİNİ bekler, kapanış kaydı bu yüzden yarım kalmaz. */
  let yazim=Promise.resolve(true),kayitliId='';     // kayitliId: bu oturumun kütüphanede kaydı var
  const otoKayit=()=>AS()&&!(kind==='board'&&localStorage.getItem('notis_board_save')==='0');   // varsayılan AÇIK: çizilen hiçbir şey kaybolmaz
  /* KAYIT METNİ PARÇALIDIR — her kayıtta bütün belge (1500 çizgi ve dört fotoğrafta 30 MB) baştan
     yazıya çevriliyor, uygulama yarım saniyeden uzun donuyordu. Çizginin noktaları ve fotoğrafın verisi
     bir kez çevrilir, sonra hazır parça kullanılır. Parça yalnız noktaların sayıları TEK TEK aynıysa
     geçerlidir: çizgi yerinde değişse de eski hâli kayda giremez. Metin JSON.stringify'ınkiyle aynıdır. */
  const _nokta=new WeakMap(),_kaynak=new WeakMap(),yaz=v=>JSON.stringify(v,jsonSafe);
  function noktaYaz(P){
    const n=P.length,e=_nokta.get(P);
    if(e&&e.n===n){const b=e.b;let i=0,k=0;
      for(;i<n;i++,k+=4){const q=P[i];if(q.x!==b[k]||q.y!==b[k+1]||(q.p===undefined?b[k+2]===b[k+2]:q.p!==b[k+2])||(q.t===undefined?b[k+3]===b[k+3]:q.t!==b[k+3]))break}
      if(i===n)return e.j}
    const j=yaz(P),b=new Float64Array(n*4);let k=0;
    for(const q of P){
      if(!q||typeof q!=='object')return j;
      for(const a in q)if(a!=='x'&&a!=='y'&&a!=='p'&&a!=='t')return j;
      if(!Number.isFinite(q.x)||!Number.isFinite(q.y)||(q.p!==undefined&&!Number.isFinite(q.p))||(q.t!==undefined&&!Number.isFinite(q.t)))return j;
      b[k++]=q.x;b[k++]=q.y;b[k++]=q.p===undefined?NaN:q.p;b[k++]=q.t===undefined?NaN:q.t}
    _nokta.set(P,{n,b,j});return j}
  function kaynakYaz(o){const e=_kaynak.get(o);if(e&&e.s===o.src)return e.j;const j=yaz(o.src);_kaynak.set(o,{s:o.src,j});return j}
  /* Açılan çalışmanın parçaları, o daha ekrana gelmeden dilim dilim hazırlanır */
  async function parcaHazirla(pages){let t=performance.now();
    const gez=async L=>{for(const o of L){if(o.children)await gez(o.children);if(o.points&&o.points.length>8)noktaYaz(o.points);if(typeof o.src==='string'&&o.src.length>512)kaynakYaz(o);
      if(performance.now()-t>9&&!document.hidden){await new Promise(r=>setTimeout(r,0));t=performance.now()}}};
    for(const p of pages)for(const l of p.layers)await gez(l.objects)}
  /* L: parçalar. Son parça büyüyen kısa metindir; hazır parça ayrı durur, böylece iki kayıt işaretçiyle kıyaslanır. */
  function ekle(L,s){L[L.length-1]+=s}
  function nesneYaz(L,o,ozel){
    if(!o||typeof o!=='object'||Array.isArray(o)||typeof o.toJSON==='function'){ekle(L,yaz(o)??'null');return}
    let b='{';
    for(const k in o){if(!Object.prototype.hasOwnProperty.call(o,k)||(k.charAt(0)==='_'&&k!=='_undo'&&k!=='_redo'))continue;const v=o[k];
      const oz=ozel&&Array.isArray(v)&&(k==='layers'||k==='objects'||k==='children'),nk=!oz&&k==='points'&&Array.isArray(v)&&v.length>8,ky=k==='src'&&typeof v==='string'&&v.length>512;
      if(!oz&&!nk&&!ky){const j=yaz(v);if(j!==undefined){ekle(L,b+JSON.stringify(k)+':'+j);b=','}continue}
      ekle(L,b+JSON.stringify(k)+':');b=',';
      if(oz){ekle(L,'[');v.forEach((q,i)=>{if(i)ekle(L,',');if(k!=='layers')L.push('');nesneYaz(L,q,1)});ekle(L,']')}
      else L.push(nk?noktaYaz(v):kaynakYaz(o),'')}
    ekle(L,b==='{'?'{}':'}')}
  function inceJson(c=cur){
    const t=yaz(doc.title),L=['{'+(t===undefined?'':'"title":'+t+',')+'"cur":',yaz(c)??'null',',"pages":['];
    doc.pages.forEach((p,i)=>{if(i)ekle(L,',');L.push('');nesneYaz(L,serializePage(p,true),1)});ekle(L,']}');return L}
  /* BÜYÜK KAYIT ARKA PLANDA YAZILIR — 30 MB'lık metni birleştirip depoya vermek tek başına 200 ms
     sürüyordu. İşçi parçaları tutar, her kayıtta yalnız DEĞİŞENLER gider; birleştirme ve yazma orada
     olur. Yazılan kayıt aynıdır. İşçi hata verir ya da susarsa kapatılır ve eski yoldan yazılır. */
  const ISCI=`const T=new Map();onmessage=e=>{const m=e.data;if(m.p){T.set(m.p,m.s);return}
    const bit=h=>postMessage({no:m.no,hata:h||''});let json;
    try{const kul=new Set();json=m.sira.map(q=>{if(typeof q==='string')return q;kul.add(q);if(!T.has(q))throw new Error('parça yok');return T.get(q)}).join('');for(const k of [...T.keys()])if(!kul.has(k))T.delete(k)}catch(x){return bit(String(x))}
    const q=indexedDB.open(m.db);q.onupgradeneeded=()=>{q.transaction.abort()};q.onerror=()=>bit('açılmadı');
    q.onsuccess=()=>{const d=q.result;d.onversionchange=()=>d.close();try{const t=d.transaction('data','readwrite');t.objectStore('data').put({id:m.id,json,thin:1});json=null;
      t.oncomplete=()=>{d.close();bit()};t.onabort=t.onerror=()=>{d.close();bit(String(t.error||'yazılamadı'))}}catch(x){d.close();bit(String(x))}}}`;
  let isci=null,isNo=0,parNo=0;const gitti=new Map();
  function isciKapat(){if(isci)isci.terminate();isci=null;gitti.clear()}
  async function isciYaz(id,L){
    try{
      if(!isci){const u=URL.createObjectURL(new Blob([ISCI],{type:'text/javascript'}));isci=new Worker(u);URL.revokeObjectURL(u)}
      const w=isci,no=++isNo,kul=new Set(),sira=[];let t=performance.now();
      for(const q of L){
        if(q.length<4000){sira.push(q);continue}
        let n=gitti.get(q);if(n===undefined){gitti.set(q,n=++parNo);w.postMessage({p:n,s:q});
          if(performance.now()-t>6&&!document.hidden){await new Promise(r=>setTimeout(r,0));t=performance.now()}}
        kul.add(n);sira.push(n)}
      for(const [q,n] of gitti)if(!kul.has(n))gitti.delete(q);
      await new Promise((r,x)=>{const s=setTimeout(()=>x(new Error('işçi yanıt vermedi')),30000);
        w.onerror=e=>{clearTimeout(s);x(new Error(e.message||'işçi'))};
        w.onmessage=e=>{if(e.data.no!==no)return;clearTimeout(s);e.data.hata?x(new Error(e.data.hata)):r()};
        w.postMessage({no,id,db:DBN,sira})});
      return true;
    }catch(e){console.warn('arka plan kaydı, eski yola dönülüyor:',e);isciKapat();return false}
  }
  async function metinKoy(id,L){let n=0;for(const q of L)n+=q.length;
    if(n>2.5e6&&typeof Worker==='function'){if(await isciYaz(id,L))return}else isciKapat();
    await tx('data','readwrite',s=>s.put({id,json:L.join(''),thin:1}))}
  /* sayfasiz: yalnız hangi sayfada durulduğu değiştiyse de aynı say */
  const ayniKayit=(a,b,sayfasiz)=>!!a&&!!b&&a.length===b.length&&a.every((q,i)=>q===b[i]||(sayfasiz&&i===1));
  /* Dönen söz: true = diskte, false = yazılamadı. elle = Ctrl+S (kayıt kapalıyken de yazar). */
  /* Belgede yalnız '@keep' yazdığı için zemin görselinin değiştiği JSON'dan anlaşılmaz */
  const zeminDegisti=(id,pages)=>!SRV&&pages.some(p=>p.bg&&p.bg!=='@keep'&&!pdfSanal(p)&&bgWritten.get(id+'::'+p.id)!==p.bg);
  function saveNow(elle){
    if(elle!==true&&!otoKayit())return Promise.resolve(true);
    if(elle===true)kayitUyT=0;
    /* Boş belge kütüphaneye girmez; ama ZATEN kayıtlı bir çalışma boşaltıldıysa
       o hâli yazılmalı, yoksa silinen çizimler yeniden açınca geri gelir. */
    if(!doc.pages.length||(!hasContent()&&kayitliId!==sessId))return Promise.resolve(true);
    let thin,meta,id=sessId,pages=doc.pages.slice();
    try{
      /* İNCE YAMA: sayfa görselleri ayrı depoda bir kez saklanır, belgede
         yalnız '@keep' durur; kayıt megabaytlardan kilobaytlara iner. */
      thin=inceJson();
      const zemin=zeminDegisti(id,pages);
      if(ayniKayit(thin,lastJson)&&!zemin)return yazim;
      var yalnizSayfa=!zemin&&!!lastJson&&kayitliId===id&&ayniKayit(thin,lastJson,true);   // yalnız sayfa çevrildi
      lastJson=thin;
      meta={id,title:doc.title||'Adsız Tahta',updatedAt:Date.now(),pages:pages.length,kind,thumb:null};var tahta=boardMode();
    }catch(e){console.warn('kütüphane kaydı:',e);kayitUyar(e);return Promise.resolve(false)}
    return yazim=yazim.then(async()=>{
      try{
        /* Kapak çizilirken belge beklemesin: çizimin kendisi diske ÖNCE yazılır. */
        const kapakBul=async()=>{let e=null;if(!SRV)try{e=await tx('meta','readonly',s=>s.get(id))}catch(_){}
          if(yalnizSayfa&&e&&e.updatedAt)meta.updatedAt=e.updatedAt;
          if(yalnizSayfa&&e&&e.thumb)meta.thumb=e.thumb;else{meta.thumb=await kapak(pages[0],tahta);if(meta.thumb===null)meta.thumb=e&&e.thumb||''}};
        if(SRV){await kapakBul();
          const r=await fetch('/lib/patch',{method:'POST',headers:{'Content-Type':'application/json'},
            body:JSON.stringify({meta,thinJson:thin.join('')})});
          if(!r.ok)throw new Error('patch '+r.status);
        }else{
          await putPageBgs(id,pages);                // değişen görselleri ayrı depoya yaz
          await metinKoy(id,thin);
          await kapakBul();
          await tx('meta','readwrite',s=>s.put(meta))}
        if(id===sessId)kayitliId=id;
        fillPane(); // depolama paneli açıksa sayıları tazele (sessiz)
        return true;
      }catch(e){
        if(lastJson===thin)lastJson='';              // yazılamadı: sonraki kayıt yeniden dener
        console.warn('kütüphane kaydı:',e);kayitUyar(e);return false}
    });
  }
  let kayitUyT=0;
  function kayitUyar(e){if(Date.now()-kayitUyT<60000)return;kayitUyT=Date.now();
    toast.kritik(/quota/i.test((e&&e.name||'')+(e&&e.message||''))?'Disk dolu, çalışma kaydedilemedi. Yer açıp yeniden dene.':'Çalışma kaydedilemedi. Birazdan yeniden denenecek.');
    setTimeout(()=>dirty(),5000)}
  /* GÜVENLİ GEÇİŞ — başka bir çalışmaya geçmeden ya da çıkmadan önce tek kapı.
     Açık yazı kutusu ve çözüm alanı kayda girer, sonra kayıt BEKLENİR. Yazılamadıysa
     ya da otomatik kayıt kapalıysa sorulur; false = kullanıcı vazgeçti. */
  async function guvenli(sorarken){
    try{commitText()}catch(_){}
    try{if(scratch)exitScratch()}catch(_){}
    clearTimeout(tmr);dirtyT0=0;try{await withTimeout(cozumYazim,5000,'cozum')}catch(_){}
    let ok=true;
    if(!otoKayit()){
      if(!doc.pages.some(p=>p.layers.some(l=>l.objects.length))&&kayitliId!==sessId)return true;
      if(ayniKayit(inceJson(),lastJson,true)&&!zeminDegisti(sessId,doc.pages))return true;
      sorarken&&sorarken();
      const c=await askConfirm({title:'Değişiklikler kaydedilsin mi?',body:'Otomatik kayıt kapalı. Kaydetmezsen bu çalışmadaki son değişiklikler kaybolur.',okText:'Kaydet',ucuncu:'Kaydetme'});
      if(!c)return false;if(c==='ucuncu')return true;
      ok=await saveNow(true);
    }else try{ok=await withTimeout(saveNow(),8000,'kayit')}catch(_){}
    if(ok!==false)return true;
    sorarken&&sorarken();
    return !!(await askConfirm({title:'Çalışma kaydedilemedi',body:'Diskte yer kalmamış olabilir. Devam edersen son değişiklikler kaybolur.',okText:'Yine de devam et',danger:true}));
  }
  async function elleKaydet(){
    try{commitText()}catch(_){}
    if(scratch)await saveSolveToLibrary(scratch.page,scratch);
    clearTimeout(tmr);dirtyT0=0;const ok=await saveNow(true);if(ok!==false)toast('Kaydedildi ✔');return ok}
  let dirtyT0=0,sonKirli=0,cozumT=0;
  function dirty(){if(!AS())return;sonKirli=Date.now();clearTimeout(tmr);
    if(!dirtyT0)dirtyT0=Date.now();
    tmr=setTimeout(()=>{
      /* PERFORMANS: kalem kâğıttayken / nesne sürüklenirken ağır serileştirme
         çalışmasın — kayıt, el kalkana kadar sessizce ertelenir (takılma yok).
         GÜVENLİK TAVANI: bir durum bayrağı askıda kalırsa erteleme sonsuza
         gitmesin; 10 saniye sonra kayıt HER HÂLÜKÂRDA yapılır (iş kaybı yok). */
      if((live||drag||pinch||panning)&&Date.now()-dirtyT0<10000){dirty();return}
      dirtyT0=0;saveNow();
      if(scratch&&Date.now()-cozumT>4000){cozumT=Date.now();saveSolveToLibrary(scratch.page,scratch)}   // çözüm, alandan çıkmadan da korunur
    },1200)}
  function fresh(id){try{if(window.proSlideExit)proSlideExit()}catch(_){}saveNow();clearTimeout(tmr);dirtyT0=0;acSira++;sessId=id||uid();kayitliId=id||'';kind='board';lastJson='';if(typeof bgqReset==='function')bgqReset()}
  function tag(k,name){kind=k;
    if(name&&(doc.title==='Adsız Tahta'||!doc.title))doc.title=name.replace(/\.(pdf|png|jpe?g|webp|gif)$/i,'');
    dirty()}
  const all=()=>SRV?api('/lib'):tx('meta','readonly',s=>s.getAll()).then(a=>(a||[]).sort((x,y)=>y.updatedAt-x.updatedAt));
  /* Kütüphaneden açma — SESSİZ BAŞARISIZLIK YOK.
     Bir okuma hata verirse veya zaman aşımına uğrarsa bağlantı tazelenip BİR
     kez daha denenir; yine olmazsa kullanıcı nedenini görür. Eskiden bu yol
     sessizce askıda kalabiliyordu: "kütüphaneden PDF seçiyorum, açılmıyor". */
  let acSira=0;                                   // art arda iki açma isteğinde yalnız sonuncusu geçerlidir
  async function openWork(id,sorma){
    const n=++acSira;
    if(!sorma&&!await guvenli())return false;
    if(n!==acSira)return false;
    try{return await openWorkOnce(id,n)}
    catch(e){
      console.warn('kütüphane açma 1. deneme:',e);
      db=null;                                   // bağlantıyı tazele
      try{return await openWorkOnce(id,n)}
      catch(e2){
        console.warn('kütüphane açma 2. deneme:',e2);
        toast.kritik('Kayıt açılamadı — depolama yanıt vermedi. Yeniden dene.');return false;
      }
    }
  }
  async function openWorkOnce(id,n){
    /* Yeni belge ÖNCE yerel değişkende okunur, doğrulanır, görselleri gelir;
       ekrandaki çalışmaya o âna kadar dokunulmaz. Eskiden 'doc' hemen, kimlik
       ise görseller yüklendikten sonra değişiyordu: arada çalışan otomatik
       kayıt yeni belgeyi eski çalışmanın üstüne yazıyordu. */
    let rec,meta,o=null;
    if(SRV){try{const r=await api('/lib/get?id='+encodeURIComponent(id));rec={json:r.json};meta=r.meta}catch{rec=null}}
    else{rec=await tx('data','readonly',s=>s.get(id));meta=await tx('meta','readonly',s=>s.get(id))}
    try{o=rec&&rec.json?JSON.parse(rec.json):null}catch(_){}
    if(!o||!Array.isArray(o.pages)){toast.kritik('Kayıt açılamadı — dosya bozuk ya da boş görünüyor.');return false}
    const yeni=o.pages.filter(p=>p&&typeof p==='object');
    if(!yeni.length){toast.kritik('Kayıt boş — içinde sayfa yok.');return false}
    yeni.forEach(p=>{sanitizePage(p);              // tembel: görünen sayfa gelince yüklenecek
      p.layers.forEach(l=>l.objects.forEach(hydrate))});
    /* İnce yama kaydı: sayfa görselleri ayrı depodan geri getirilir */
    if(yeni.some(p=>p.bg==='@keep')){
      const eksik=await loadPageBgs(id,yeni);
      if(eksik)toast.error(eksik+' sayfanın görseli bulunamadı — kayıt eksik olabilir.');
    }
    await parcaHazirla(yeni);
    if(n!==acSira)return false;                    // bu sırada başka bir çalışma istendi
    /* --- buradan sonuna kadar arada bekleme yok: belge ve kimlik birlikte değişir --- */
    try{if(window.proSlideExit)proSlideExit()}catch(_){}
    try{commitText()}catch(_){}
    if(scratch)exitScratch();
    saveNow();clearTimeout(tmr);dirtyT0=0;         // yükleme sürerken çizilenler de eski çalışmaya yazılır
    doc={title:o.title||'Adsız Tahta',pages:yeni};
    if(typeof bgqReset==='function')bgqReset();
    sessId=kayitliId=id;kind=(meta&&meta.kind)||'board';
    if(swapBoard&&swapBoard.id===id)swapBoard=null;   // bellekteki eski kopya, bunun üstüne yazılmasın
    if(meta&&!meta.thumb)setTimeout(()=>kapakTamamla(id),1500);
    /* Kayıtla birlikte saklanan PDF geri yüklenir: belge yeniden açıldığında
       da yakınlaştırma orijinal kalitede olur. PDF yoksa sessizce eldeki
       bitmap kullanılır. */
    try{ if(window.proPdfHD)proPdfHD.kayittanYukle(id) }catch(_){}
    /* Açılıştan hemen sonra gereksiz bir tam kayıt tetiklenmesin: karşılaştırma
       damgası artık her iki dalda da İNCE YAMA biçimindedir. */
    lastJson=inceJson(clamp(o.cur||0,0,doc.pages.length-1));
    selection=[];curLayerId=doc.pages[0].layers[0].id;
    /* Onarım bilerek lastJson damgasından SONRA: böylece belge damgadan
       farklı kalır, otomatik kayıt devreye girer ve bozuk kayıt diskte de
       düzelir. Damgadan önce yapılsaydı ekran düzelir ama kayıt bozuk
       kalır, her açılışta yeniden onarmak gerekirdi. */
    if(pagesTutarla())console.info('[notis] sonsuz bayrağı onarıldı — çok sayfalı kayıt');
    invalidateLayout();cur=clamp(o.cur||0,0,doc.pages.length-1);
    renderPages();renderLayers();gotoPage(cur);updUndoBtns();
    /* Panel açıkken sığdırma dar alana göre hesaplanıyordu; önce paneli kapat,
       tuval tam genişliğe ulaşınca sığdır — sağda boşluk kalmaz. */
    if(document.body.classList.contains('side-open'))$('#sideBtn').click();
    requestAnimationFrame(()=>{resize();fit()});
    toast('“'+doc.title+'” kütüphaneden açıldı — kaldığın yerden devam');
    return true;
  }
  /* Kapağı olmayan kayıt (içe aktarılan .notis) açıldığında kapağını alır. */
  async function kapakTamamla(id,n){try{if(id!==sessId)return;const t=await thumb();if(!t){if((n|0)<6)setTimeout(()=>kapakTamamla(id,(n|0)+1),2000);return}
    const e=await tx('meta','readonly',s=>s.get(id));if(e&&!e.thumb){e.thumb=t;await tx('meta','readwrite',s=>s.put(e))}}catch(_){}}
  /* Dış kayıt: mevcut belgeye dokunmadan doğrudan kütüphaneye yaz (PDF içe aktarımı) */
  async function saveExternal(title,pages,knd,fixedId,thumbOverride){
    const id=fixedId||uid();
    const json=JSON.stringify({title,cur:0,
      pages:pages.map(p=>serializePage(p))},jsonSafe);
    let th=thumbOverride||'';
    try{if(!th){const p=pages[0];const w=220,h=Math.max(80,Math.min(300,Math.round(w*p.h/p.w)));
      const c=document.createElement('canvas');c.width=w;c.height=h;
      const g=c.getContext('2d');g.fillStyle=kagitRengi();g.fillRect(0,0,w,h);
      if(!p.bg||String(p.bg).startsWith('pdf:'))throw 0;          // kapak, çalışma açılınca içeriğinden çizilir
      if(p.bgImg&&p.bgImg.complete)drawPageBg(g,p,w,h);
      else if(p.bg){const im=new Image();
        await new Promise(r=>{im.onload=r;im.onerror=r;im.src=p.bg});
        g.drawImage(im,0,0,w,h)}
      th=c.toDataURL('image/jpeg',.72)}}catch{}
    const meta={id,title:title||'PDF',updatedAt:Date.now(),pages:pages.length,kind:knd||'pdf',thumb:th};
    if(SRV)await api('/lib/put',{meta,json});
    else{await tx('data','readwrite',s=>s.put({id,json}));
      await tx('meta','readwrite',s=>s.put(meta))}
    renderLib();fillPane();
    return id;
  }
  async function rename(id,title){
    try{
      await yazim;
      const meta=SRV?null:await tx('meta','readonly',s=>s.get(id));
      if(meta){meta.title=title;await tx('meta','readwrite',s=>s.put(meta))}
      const rec=SRV?null:await tx('data','readonly',s=>s.get(id));
      if(rec&&rec.json){const o=JSON.parse(rec.json);o.title=title;
        await tx('data','readwrite',s=>s.put({id,json:JSON.stringify(o),thin:rec.thin}))}
      if(id===sessId)doc.title=title;
      renderLib();toast('“'+title+'” olarak yeniden adlandırıldı');
    }catch(e){toast.error('Yeniden adlandırılamadı: '+(e&&e.message||e))}
  }
  /* Yumuşak silme: kayıt bellekte tutulur, geri alma penceresi kapanınca silinir */
  const trash=new Map();
  /* Açık çalışma silinince ekranda da kalmaz: yerine temiz bir tahta gelir.
     Eskiden belge açık kalıyor, ilk çizgide yeni bir kimlikle geri kaydediliyordu. */
  function acikSilindi(){clearTimeout(tmr);dirtyT0=0;sessId=uid();kayitliId='';kind='board';lastJson='';
    if(typeof bgqReset==='function')bgqReset();bosTahta();clearTimeout(tmr);dirtyT0=0}
  async function softDelete(id,title){
    if(!toastOn()){
      const ok=await askConfirm({title:'“'+title+'” silinsin mi?',
        body:'Çalışma kütüphaneden silinecek. Bu işlem geri alınamaz.',
        okText:'Sil',danger:true});
      if(!ok)return;
    }
    const acikti=id===sessId;if(swapBoard&&swapBoard.id===id)swapBoard=null;
    try{
      if(acikti){clearTimeout(tmr);await saveNow()}
      await yazim;                                // süren yazma, silineni geri getirmesin
      const rec=SRV?null:await tx('data','readonly',s=>s.get(id));
      const meta=SRV?null:await tx('meta','readonly',s=>s.get(id));
      const bgs=[];
      if(!SRV){
        const keys=await tx('bg','readonly',st=>st.getAllKeys());
        for(const k of (keys||[]))if(String(k).indexOf(id+'::')===0){
          const r=await tx('bg','readonly',st=>st.get(k));if(r)bgs.push(r)}
      }
      trash.set(id,{rec,meta,bgs});
      await del(id,true);
      renderLib();
      const t=toastShow('“'+title+'” silindi',{action:'Geri al',ms:10000,
        onAction:async()=>{await restoreTrash(id);if(acikti)await openWork(id)}});
      setTimeout(()=>{trash.delete(id)},11000);
    }catch(e){toast.kritik('Silinemedi: '+(e&&e.message||e))}
  }
  async function restoreTrash(id){
    const t=trash.get(id);if(!t)return toast.error('Geri alma süresi doldu');
    trash.delete(id);
    try{
      if(t.rec)await tx('data','readwrite',s=>s.put(t.rec));
      if(t.meta)await tx('meta','readwrite',s=>s.put(t.meta));
      if(t.bgs&&t.bgs.length)await tx('bg','readwrite',st=>{t.bgs.forEach(r=>st.put(r));return null});
      renderLib();toast('Kayıt geri getirildi ✔');
    }catch(e){toast.kritik('Geri alınamadı: '+(e&&e.message||e))}
  }
  async function del(id,quiet){
    if(id===sessId)clearTimeout(tmr);await yazim;
    await delPageBgs(id);
    if(SRV)await api('/lib/del',{id});
    else{await tx('data','readwrite',s=>s.delete(id));
      await tx('meta','readwrite',s=>s.delete(id))}
    if(id===sessId)acikSilindi();
    renderLib();fillPane();
  }
  async function wipe(){
    clearTimeout(tmr);await yazim;
    if(SRV)await api('/lib/clear',{});
    else{await tx('data','readwrite',s=>s.clear());
      await tx('meta','readwrite',s=>s.clear());
      try{await tx('bg','readwrite',s=>s.clear())}catch(e){}
      bgWritten.clear()}
    acikSilindi();renderLib();fillPane();toast('Kütüphane temizlendi');
  }
  const BADGE={pdf:'PDF',image:'GÖRSEL',board:'TAHTA'};
  const fmtDate=t=>{const d=new Date(t),M=['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara'];
    return d.getDate()+' '+M[d.getMonth()]+' '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
  /* ARAMA · SIRALAMA · YENİDEN ADLANDIRMA (madde 81)
     Kayıtlar yalnız tarihe göre düz bir liste hâlinde basılıyordu; 200 kayıt
     biriktiğinde aradığını bulmak imkânsızdı, yeniden adlandırma bile yoktu. */
  let libQ='',libSort='date',libKind='all';
  let libView=(()=>{try{return localStorage.getItem('notis_lib_view')||'list'}catch(_){return 'list'}})();
  /* TARİH GRUPLARI — 200 kayıtta düz liste okunmuyordu */
  function dayStart(t){const d=new Date(t);d.setHours(0,0,0,0);return d.getTime()}
  function groupOf(t){
    const g=Math.floor((dayStart(Date.now())-dayStart(t))/864e5);
    if(g<=0)return 'Bugün'; if(g===1)return 'Dün';
    if(g<7)return 'Bu hafta'; if(g<31)return 'Bu ay';
    if(g<366)return 'Bu yıl'; return 'Daha eski';
  }
  const GORDER=['Bugün','Dün','Bu hafta','Bu ay','Bu yıl','Daha eski'];
  const KINDS=[['all','Tümü'],['pdf','PDF'],['image','Görsel'],['board','Tahta']];
  const KICON={
    pdf:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6.8A1.8 1.8 0 0 0 5 3.8v16.4A1.8 1.8 0 0 0 6.8 22h10.4a1.8 1.8 0 0 0 1.8-1.8V7z"/><path d="M14 2v5h5"/></svg>',
    image:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2.2"/><circle cx="8.6" cy="9.4" r="1.6"/><path d="m4 17 5-5 4 4 2.5-2.5L20 17"/></svg>',
    board:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/><path d="M7.5 12.5c2-3.5 3.5-3.5 5 0s3 2 4-1" opacity=".55"/></svg>'};
  function kindOf(m){const k=m.kind||'board';return KINDS.some(x=>x[0]===k)?k:'board'}
  const fmtAgo=t=>{
    const s2=Math.max(0,(Date.now()-t)/1000);
    if(s2<60)return 'az önce';
    if(s2<3600)return Math.floor(s2/60)+' dk önce';
    if(s2<86400)return Math.floor(s2/3600)+' sa önce';
    return fmtDate(t);
  };
  function libSearchMatch(m,q){
    if(!q)return true;
    const hay=((m.title||'')+' '+(BADGE[kindOf(m)]||'')).toLocaleLowerCase('tr');
    return hay.includes(q);
  }
  function setLibView(v){
    libView=v;
    try{localStorage.setItem('notis_lib_view',v)}catch(_){}
    const b=$('#libView');
    if(b){b.innerHTML=v==='list'
      ?'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h18M3 12h18M3 18h18"/></svg>'
      :'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="3" width="7.5" height="7.5" rx="1.6"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.6"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.6"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.6"/></svg>';
      b.title=v==='list'?'Kart görünümüne geç':'Liste görünümüne geç'}
    renderLib();
  }
  function renderKinds(counts){
    const el=$('#libKinds');if(!el)return;
    el.innerHTML='';
    for(const[k,n]of KINDS){
      const c=k==='all'?counts.all:(counts[k]||0);
      if(k!=='all'&&!c)continue;                       // olmayan türü gösterme
      const b=document.createElement('button');
      b.className='lk'+(libKind===k?' on':'');
      b.innerHTML=n+'<i>'+c+'</i>';
      b.addEventListener('click',()=>{libKind=k;renderLib()});
      el.appendChild(b);
    }
  }
  async function renderLib(){
    const el=$('#libList');if(!el)return;
    const raw=await all();
    const counts={all:raw.length};
    for(const m of raw){const k=kindOf(m);counts[k]=(counts[k]||0)+1}
    renderKinds(counts);

    const q=libQ.trim().toLocaleLowerCase('tr');
    let items=raw.filter(m=>(libKind==='all'||kindOf(m)===libKind)&&libSearchMatch(m,q));
    if(libSort==='name')items=items.slice().sort((a,b)=>(a.title||'').localeCompare(b.title||'','tr'));
    else if(libSort==='pages')items=items.slice().sort((a,b)=>(b.pages||0)-(a.pages||0));
    else items=items.slice().sort((a,b)=>b.updatedAt-a.updatedAt);

    $('#libCount').textContent=items.length?(items.length===counts.all?items.length+' kayıt':items.length+'/'+counts.all):'';
    $$('#libSort button').forEach(b=>b.classList.toggle('on',b.dataset.s===libSort));
    const cl=$('#libClear');if(cl)cl.classList.toggle('on',!!libQ);
    el.className=libView==='grid'?'lib-grid':'lib-list';
    el.innerHTML='';

    if(!items.length){
      el.className='';
      el.innerHTML='<div class="lib-empty">'+
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.2V5.4A1.4 1.4 0 0 1 5.4 4H10l1.8 2.4h6.8A1.4 1.4 0 0 1 20 7.8v11.4a1.4 1.4 0 0 1-1.4 1.4H5.4A1.4 1.4 0 0 1 4 19.2z"/></svg>'+
        '<b>'+(q||libKind!=='all'?'Eşleşen kayıt yok':'Henüz kayıt yok')+'</b>'+
        '<span>'+(q?'“'+esc(libQ)+'” aramasını değiştir ya da süzgeci kaldır.'
          :(libKind!=='all'?'Bu türde kayıt yok — “Tümü” ile hepsini gör.'
          :'Bir PDF veya görsel yükle; çalışmaların buraya sessizce kaydedilir.'))+'</span>'+
        ((q||libKind!=='all')?'<button class="lib-reset">Süzgeçleri temizle</button>':'')+
        '</div>';
      const rb=el.querySelector('.lib-reset');
      if(rb)rb.addEventListener('click',()=>{libQ='';libKind='all';const si=$('#libSearch');if(si)si.value='';renderLib()});
      return;
    }

    /* Tarih sıralamasındayken gruplara ayır; ad/sayfa sıralamasında ayırma
       (o sıralamalarda tarih başlıkları anlamsız olur) */
    const grouped=libSort==='date';
    const buckets=new Map();
    for(const m of items){
      const g=grouped?groupOf(m.updatedAt):'';
      if(!buckets.has(g))buckets.set(g,[]);
      buckets.get(g).push(m);
    }
    const order=grouped?GORDER.filter(g=>buckets.has(g)):[''];

    for(const g of order){
      if(grouped){
        const h=document.createElement('div');h.className='lib-gh';
        h.innerHTML='<span>'+g+'</span><i>'+buckets.get(g).length+'</i>';
        el.appendChild(h);
      }
      for(const m of buckets.get(g))el.appendChild(libCard(m));
    }
  }
  function libCard(m){
    const kind=kindOf(m),open=m.id===sessId;
    const card=document.createElement('div');
    card.className='lib-card'+(open?' open':'');
    card.title=(m.title||'Adsız')+' — açmak için dokun';
    const thumb=/^(data:image\/|blob:)/.test(m.thumb||'')
      ?'<img src="'+esc(m.thumb)+'" alt="" loading="lazy">'
      :'<div class="lc-ph">'+(KICON[kind]||KICON.board)+'</div>';
    /* Ayraç noktaları ayrı esnek öğe olunca satır sonunda asılı kalıyordu;
       ayraç yerine boşluk ritmi kullanılıyor. */
    /* Künye iki BELİRLİ satır: üstte tür + sayfa, altta zaman + çözünürlük.
       Tek satırda serbest sarınca her kart farklı yükseklikte çıkıyordu. */
    const satir1='<span>'+(+m.pages||1)+' sayfa</span>';
    const satir2='<span>'+fmtAgo(m.updatedAt)+'</span>'+
      (+m.res?'<b class="lc-res'+(m.res>=2000?'':' low')+'">'+(+m.res)+'p</b>':'');
    card.innerHTML=
      '<div class="lc-thumb">'+thumb+'<span class="lc-k">'+(KICON[kind]||KICON.board)+'</span></div>'+
      '<div class="lc-meta">'+
        '<div class="lc-t">'+esc(m.title||'Adsız')+'</div>'+
        '<div class="lc-d"><span class="lc-badge k-'+kind+'">'+(BADGE[kind]||'TAHTA')+'</span>'+satir1+'</div>'+
        '<div class="lc-d lc-d2">'+satir2+'</div>'+
        (open?'<div class="lc-now">şu an açık</div>':'')+
      '</div>'+
      '<div class="lc-act">'+
        '<button class="lc-ren" title="Yeniden adlandır"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg></button>'+
        '<button class="lc-del" title="Sil (geri alınabilir)"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg></button>'+
      '</div>';
    card.querySelector('.lc-ren').addEventListener('click',async e=>{e.stopPropagation();
      const v=await askText('Kaydı yeniden adlandır','',m.title||'Adsız');
      if(v==null||!String(v).trim())return;
      await rename(m.id,String(v).trim());});
    /* SİLME GERİ ALINABİLİR: kayıt önce bir kenara alınır, 10 saniyelik
       "Geri al" penceresi geçmeden gerçekten silinmez. */
    card.querySelector('.lc-del').addEventListener('click',async e=>{e.stopPropagation();
      await softDelete(m.id,m.title||'Adsız')});
    card.addEventListener('click',()=>openWork(m.id));
    return card;
  }
  async function fillPane(){
    const t=$('#stUsageT');if(!t||!setDlg.open)return;
    try{
      if(SRV){
        const u=await api('/usage');
        $('#stLibT').textContent=u.count+' kayıtlı çalışma';
        t.textContent=(u.bytes/1048576).toFixed(2)+' MB kullanılıyor · Disk deposu: '+(u.writable?'AKTİF ✓':'⚠ YAZILAMIYOR');
        $('#stUsageBar').style.width=Math.max(1.5,Math.min(100,u.bytes/1048576/500*100))+'%';
        $('#stUsageD').textContent='Konum: '+u.path+' — veriler diskte dosya olarak saklanır';
        return;
      }
      if(window.__NOTIS_EXE){ // exe'de ama sunucu yok: görünür uyarı
        t.textContent='⚠ Disk deposuna bağlanılamadı — kayıtlar kalıcı OLMAYABİLİR';
        $('#stUsageD').textContent='Lütfen uygulamayı yeniden başlat.';return}
      const est=await(navigator.storage&&navigator.storage.estimate?navigator.storage.estimate():null);
      const items=await all();
      $('#stLibT').textContent=items.length+' kayıtlı çalışma';
      if(est&&est.quota){
        const mb=x=>(x/1048576).toFixed(1);
        const pct=Math.min(100,est.usage/est.quota*100);
        t.textContent=mb(est.usage)+' MB kullanılıyor';
        $('#stUsageBar').style.width=Math.max(1.5,pct)+'%';
        $('#stUsageD').textContent='Toplam alan: '+(est.quota/1073741824).toFixed(1)+' GB · %'+pct.toFixed(1)+' dolu';
      }else t.textContent='Alan bilgisi bu tarayıcıda desteklenmiyor';
    }catch{t.textContent='Alan bilgisi alınamadı'}
  }
  let cikisOnay=false;
  async function exit(){
    if(!await guvenli())return;
    cikisOnay=true;setTimeout(()=>{cikisOnay=false},4000);
    {
      setDlg.close();
      if(window.notisExit){notisExit();return}   // EXE: pencereyi yerli yoldan kapat
      window.close();
      setTimeout(()=>toast('Her şey kaydedildi ✓ — pencereyi güvenle kapatabilirsin'),350);
    }
  }
  /* kapanışta son durumu mühürle (sessiz) */
  /* KAPANIŞTA KAYIT GARANTİSİ
     Go tarafı pencereyi kapatmadan önce 'notis:flush' olayını gönderip
     tamamlandı yanıtını bekler. beforeunload/pagehide WebView2'de native
     kapanışta çalışmayabildiği için asıl güvence budur. */
  (function(){
    const rt=window.runtime;
    if(!rt||!rt.EventsOn)return;
    rt.EventsOn('notis:flush',async()=>{
      const A=window.go&&window.go.main&&window.go.main.App;let ok=true;
      /* Soru sorulacaksa Go tarafının süresi durdurulur; vazgeçilirse pencere açık kalır. */
      try{ok=cikisOnay||await guvenli(()=>{try{A&&A.FlushHold&&A.FlushHold()}catch(_){}})}catch(e){console.warn('kapanış kaydı:',e)}
      try{A&&A.FlushComplete(!!ok)}catch(_){}
    });
  })();
  window.addEventListener('beforeunload',()=>{try{commitText();if(scratch)exitScratch()}catch(_){}clearTimeout(tmr);saveNow()});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){clearTimeout(tmr);saveNow();if(scratch)saveSolveToLibrary(scratch.page,scratch)}});
  window.addEventListener('pagehide',()=>{clearTimeout(tmr);saveNow()});
  /* ÇOĞALT — belge, görseller ve PDF kaynağıyla birlikte */
  async function cogalt(id){
    if(id===sessId){clearTimeout(tmr);await saveNow()}
    const rec=await tx('data','readonly',s=>s.get(id)),meta=await tx('meta','readonly',s=>s.get(id));
    if(!rec||!meta)throw new Error('kayıt bulunamadı');
    const nid=uid(),keys=(await tx('bg','readonly',s=>s.getAllKeys())||[]).filter(k=>String(k).startsWith(id+'::'));
    for(const k of keys){const r=await tx('bg','readonly',s=>s.get(k),60000);if(r)await tx('bg','readwrite',s=>{s.put({k:nid+String(k).slice(id.length),d:r.d});return null},180000)}
    await tx('data','readwrite',s=>s.put({...rec,id:nid}));
    await tx('meta','readwrite',s=>s.put({...meta,id:nid,title:(meta.title||'Adsız')+' (kopya)',updatedAt:Date.now()}));
    renderLib();return nid;
  }
  /* YEDEK — "NOTISYDK" + 4 bayt dizin uzunluğu + dizin (JSON) + gövdeler.
     PDF'ler ham bayt olarak girer; bütün kütüphane belleğe alınmaz. */
  async function yedekYap(ilerle){
    clearTimeout(tmr);await saveNow();
    const diz=[],par=[];let say=0;
    const metas=await tx('meta','readonly',s=>s.getAll()),dk=await tx('data','readonly',s=>s.getAllKeys()),bk=await tx('bg','readonly',s=>s.getAllKeys()),N=dk.length+bk.length;
    const ekle=(b,o)=>{par.push(b);diz.push({...o,n:b.size})};
    for(const k of dk){ekle(new Blob([JSON.stringify(await tx('data','readonly',s=>s.get(k)))]),{t:'data',k});ilerle&&ilerle(++say,N)}
    for(const k of bk){const r=await tx('bg','readonly',s=>s.get(k),60000);if(r&&r.d!=null)ekle(r.d instanceof Blob?r.d:new Blob([r.d]),{t:'bg',k,b:r.d instanceof Blob?1:0});ilerle&&ilerle(++say,N)}
    const ay={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^notis_/.test(k)&&k!=='notis_sess1')ay[k]=localStorage.getItem(k)}
    const bas=new TextEncoder().encode(JSON.stringify({v:1,at:Date.now(),metas,ay,diz})),u=new Uint8Array(4);new DataView(u.buffer).setUint32(0,bas.length);
    return{blob:new Blob(['NOTISYDK',u,bas,...par],{type:'application/octet-stream'}),kayit:metas.length};
  }
  async function yedekOku(f){
    if(await f.slice(0,8).text()!=='NOTISYDK')throw new Error('bu dosya bir Notis yedeği değil');
    const n=new DataView(await f.slice(8,12).arrayBuffer()).getUint32(0);
    let o;try{o=JSON.parse(await f.slice(12,12+n).text())}catch(_){throw new Error('yedek dosyası bozuk')}
    let y=12+n;for(const d of o.diz){d.y=y;y+=d.n}
    if(y!==f.size)throw new Error('yedek dosyası eksik ya da bozuk');
    return o;
  }
  /* Birleştirir: aynı kayıt varsa yeni olan kalır, hiçbir çalışma silinmez. */
  async function yedekYukle(f,o,ilerle){
    clearTimeout(tmr);await saveNow();              // açık çalışmanın son hâli yedektekinden yeniyse korunur
    const var_=new Map((await tx('meta','readonly',s=>s.getAll())).map(m=>[m.id,m.updatedAt||0]));
    const al=o.metas.filter(m=>!var_.has(m.id)||var_.get(m.id)<(m.updatedAt||0)),ids=new Set(al.map(m=>m.id));
    let i=0;const D=o.diz.filter(d=>ids.has(d.t==='data'?d.k:String(d.k).split('::')[0]));
    for(const d of D){
      const b=f.slice(d.y,d.y+d.n);
      if(d.t==='data'){const r=JSON.parse(await b.text());await tx('data','readwrite',s=>s.put(r))}
      else{const v=d.b?new Blob([await b.arrayBuffer()],{type:'application/pdf'}):await b.text();await tx('bg','readwrite',s=>{s.put({k:d.k,d:v});return null},180000);bgWritten.delete(d.k)}
      ilerle&&ilerle(++i,D.length);
    }
    for(const m of al)await tx('meta','readwrite',s=>s.put(m));
    const acik=ids.has(sessId);renderLib();fillPane();
    return{yeni:al.length,ayni:o.metas.length-al.length,acik};
  }
  return{guvenli,elleKaydet,cogalt,yedekYap,yedekOku,yedekYukle,softDelete,dirty,fresh,tag,renderLib,fillPane,wipe,exit,openWork,saveNow,saveExternal,all,rename,putBlob,getBlob,
    setQuery:(q)=>{libQ=q;renderLib()},setSort:(s2)=>{libSort=s2;renderLib()},
    setKind:(k)=>{libKind=k;renderLib()},setView:setLibView,view:()=>libView,
    currentId:()=>sessId};
})();
window.LIB=LIB;   // kancalar window.LIB üzerinden erişir — const window'a çıkmaz
/* Depolama paneli bağları */
$('#libRefresh').addEventListener('click',()=>LIB.renderLib());
{const q=$('#libSearch');
 if(q)q.addEventListener('input',()=>LIB.setQuery(q.value));
 $$('#libSort button').forEach(b=>b.addEventListener('click',()=>LIB.setSort(b.dataset.s)));
 const cl=$('#libClear');
 if(cl)cl.addEventListener('click',()=>{if(q)q.value='';LIB.setQuery('');if(q)q.focus()});
 const vw=$('#libView');
 if(vw)vw.addEventListener('click',()=>LIB.setView(LIB.view()==='list'?'grid':'list'));
 /* kaydedilmiş görünümü düğmeye yansıt (ilk açılışta) */
 if(vw)LIB.setView(LIB.view());}
/* Ayarlar › Depolama: kayıtların GERÇEK konumu (uydurma yol yerine) */
(function(){
  const el=()=>document.getElementById('stPath');
  const set=t=>{const e=el();if(e)e.textContent=t};
  const A=(window.go&&window.go.main&&window.go.main.App);
  if(A&&A.StoragePath)A.StoragePath().then(p=>set(p?('Konum: '+p):'Konum: uygulama veritabanı')).catch(()=>set('Konum: uygulama veritabanı'));
  else set('Konum: tarayıcı veritabanı (IndexedDB)');
})();
$('#stOpenLib').addEventListener('click',()=>{setDlg.close();
  if(!document.body.classList.contains('side-open'))$('#sideBtn').click();
  const t=$$('.stab').find(x=>x.dataset.p==='library');if(t)t.click()});
$('#stWipe').addEventListener('click',async()=>{
  const ok=await askConfirm({title:'Tüm kütüphaneyi temelli sil',
    body:tr('Bütün çalışmaların kalıcı olarak silinecek ve geri alınamayacak.')+'<br><br>'+tr('Onaylamak için aşağıya SİL yaz.'),
    confirmWord:'SİL',okText:'Temelli sil',danger:true});
  if(!ok)return;
  await LIB.wipe();
});
$('#exitApp').addEventListener('click',()=>LIB.exit());
/* Panel gizleme + kalite opsiyonları */
function applyPanels(refit){
  document.body.classList.toggle('hide-left',!!S.hideLeft);
  document.body.classList.toggle('hide-top',!!S.hideTop);
  /* Üç ayrı anahtar yerine tek segment: üçüncüsü ilk ikisinin VE'siydi ve
     F9 döngüsüyle çakışıyordu — hangisinin ne yaptığı belirsizdi. */
  {const st=panelStateIndex();
   $$('#oPanels button').forEach((b,i)=>b.classList.toggle('on',i===st));}
  resize();
  if(refit&&!boardMode())fit();               // PDF/sayfa yeni alana yeniden sığdırılır
}
/* TARAMA KATI — HER ZAMAN TAM SAYI
   Tuval eskiden ekran ölçeği ne olursa olsun 2 kat taranıyordu. %125 ölçekli
   bir Windows ekranında bu, 2.00 → 1.25 küçültmesi demek: tarayıcı kaynak
   piksellerin bir kısmını atlayarak örnekler ve pürüzsüz kenar düzensiz
   basamaklara dönüşür. Ölçüm (tükenmez, aygıt pikselinde kenar dalgası):
       ekran %100 → 0.033   %125 → 0.079   (2.4 kat kötü)
   Artık tampon, aygıt pikselinin tam katıdır (1, 2 ya da 3). Tam 2:1
   küçültmede her ekran pikseli dört örneğin ortalamasıdır; hiçbir örnek
   atlanmaz ve sonuç her ölçekte aynı temizliktedir. */
/* Netlik çizerken ASLA kendiliğinden düşmez: yavaş ölçülen üç çizgiden sonra kat iniyor, bütün
   yazılar oturum sonuna kadar pikselli kalıyordu. Hafif çizim isteyen Ayarlar'dan "Akıcı"yı seçer. */
function applyDPR(){
  const fz=window.devicePixelRatio||1;
  const q=S.inkQ??1;                         // 0 Akıcı · 1 Net (fabrika) · 2 Ultra
  let kat=q===0?1:(fz<2?2:1);
  if(q===2)kat=fz<1.2?3:2;
  if(S.oledUltra)kat=Math.max(kat,2);
  /* Piksel bütçesi: kat TAM SAYI kalarak düşer, araya kesirli oran girmez. */
  const butce=q===2?20e6:15.5e6;
  try{const r=stage.getBoundingClientRect(),px=Math.max(1,(r.width||1280)*(r.height||800))*fz*fz;
    while(kat>1&&px*kat*kat>butce)kat--;
  }catch(_){}
  DPR=fz*kat;
  resize();watchDPR();
}
/* Dört durum: 0 hepsi görünür · 1 sol gizli · 2 ÜST gizli · 3 ikisi gizli.
   Eskiden "üst gizli" diye bir seçenek yoktu; üst paneli tek başına
   gizlemenin yolu bulunmuyordu. */
const PANELSTATE=[[false,false],[true,false],[false,true],[true,true]];
$$('#oPanels button').forEach((b,i)=>b.addEventListener('click',()=>{
  const st=PANELSTATE[i]||PANELSTATE[0];
  S.hideLeft=st[0];S.hideTop=st[1];saveOpts();applyPanels(true)}));
function panelStateIndex(){
  const l=!!S.hideLeft,t=!!S.hideTop;
  for(let i=0;i<PANELSTATE.length;i++)if(PANELSTATE[i][0]===l&&PANELSTATE[i][1]===t)return i;
  return 0;
}
/* Katlanabilir klavye kısayolları — Gelişmiş paneli 19 kısayolla açılıyordu,
   uzman ayarları listenin çok altında kalıyordu. */
/* Klavye kısayolları artık kendi kategorisinde, katlanır kutu içinde değil —
   açıp kapamaya gerek yok, hepsi doğrudan görünür. Bağ güvenli bırakıldı. */
{const h=$('#keyFoldHead'),f=$('#keyFold');
 if(h&&f){h.addEventListener('click',()=>{f.classList.toggle('open');
   const n=$('#keyFoldN');if(n)n.textContent=$$('#keyList > *').length+' kısayol'});}}
/* Çizgi netliği — üç kademe. Onay kutusu yerine kademe, çünkü artık varsayılan
   zaten yüksek: "Net" fabrika ayarı, "Akıcı" zayıf donanım için geri çekilme,
   "Ultra" bir kademe daha yukarısı. */
const INKQ_LBL=['Akıcı — tarama ekran çözünürlüğünde (en hızlı)',
                'Net — mürekkep 2 kat çözünürlükte taranır (fabrika ayarı)',
                'Ultra — en yüksek tarama, aşırı yakınlaştırma için'];
function syncInkQ(){const el=$('#sInkQSeg');if(!el)return;
  $$('#sInkQSeg button').forEach((b,i)=>b.classList.toggle('on',i===(S.inkQ??1)))}
$$('#sInkQSeg button').forEach((b,i)=>b.addEventListener('click',()=>{
  S.inkQ=i;S.ultraInk=(i===2);saveOpts();syncInkQ();applyDPR();toast(INKQ_LBL[i])}));
/* Pro Kalem Modu anahtarı kaldırıldı. */
/* Panelleri geri getiren yüzen düğme kaldırıldı — işlev klavyeye taşındı
   (Ayarlar › Kısayollar › 'Panel gizle döngüsü', varsayılan F9). */
{const ur=$('#uiRestore');if(ur)ur.addEventListener('click',()=>{S.hideLeft=S.hideTop=false;saveOpts();applyPanels(true)});}
{const b=$('#oBoardSave');
 try{b.checked=localStorage.getItem('notis_board_save')!=='0'}catch{}
 b.addEventListener('change',()=>{try{localStorage.setItem('notis_board_save',b.checked?'1':'0')}catch{};if(b.checked)LIB.dirty()})}
{const c=$('#oAutosave');
 try{c.checked=localStorage.getItem('notis_autosave')!=='0'}catch{}
 c.addEventListener('change',()=>{try{localStorage.setItem('notis_autosave',c.checked?'1':'0')}catch{};if(c.checked)LIB.dirty()})}


/* ============================================================
   BAŞLAT — Excalidraw gibi boş sonsuz tahta
============================================================ */
function seedDoc(){
  const p=newPage('plain');p.name='Tahta';p.infinite=true;
  doc.pages=[p];curLayerId=p.layers[0].id;
}
function init(){
  loadOpts();
  /* Geri yüklenen ayarları kontrollere yansıt (kaydet-yükle döngüsü tam olsun) */
  try{
    /* Bu üçü artık Çizim panelinde segment denetimi (yumuşatma) ve
       Kalem panelinde kaleme özel (basınç, titreme) olarak yaşıyor. */
    syncDrawSegs();
    $('#sMini').checked=S.miniBar;$('#sRing').checked=S.ring;
    $('#sGrain').checked=S.grain;document.body.classList.toggle('nograin',!S.grain);
    syncSettingsUI();
    if(S.inkQ==null)S.inkQ=S.ultraInk?2:1;syncInkQ();{const e=$('#oProPens');if(e)e.checked=!!S.proPens}
    applyPanels(false);applyDPR();
  }catch(e){}
  if(S.defColor)penColor=S.defColor;
  if(S.defOp!=null)penOp=S.defOp;
  $('#opRng').value=Math.round(penOp*100);$('#opOut').textContent=Math.round(penOp*100);
  seedDoc();buildRail();buildSwatches();renderFavs();renderOpts();renderLayers();renderStickers();renderKeys();renderThemes();
  syncOptsUI();renderCPenSet();renderBoards();applyCompact();
  resize();fit();updUndoBtns();updCornerPg();
  /* OTOMATİK SIĞDIRMA: çalışma alanı boyutu değişince (pencere, tam ekran,
     panel aç/kapa) PDF/belge sayfası kenarlara yeniden oturur. Kullanıcı
     yakınlaştırdıysa (viewFitted=false) görünümüne dokunulmaz. */
  new ResizeObserver(()=>{resize();
    if(viewFitted&&!boardMode()&&!(window.proSlideActive&&window.proSlideActive()))fit();
  }).observe(stage);
  setTool('smart');
  if(S.penDNA)dnaApply(); // imza kalem: en çok kullanılan kombinasyon
  toast('Notis hazır — Ctrl+K: komut paleti · sağ tık basılı tut: hızlı araçlar');
}
/* ============================================================
   ÖZ-ONARIM (SELF-HEAL)
   ------------------------------------------------------------
   "Bir kez çalıştı, ikincisinde çalışmıyor; kapatıp açınca düzeliyor"
   hatalarının TAMAMI aynı kökten gelir: bir etkileşim yarıda kesilince
   (pencere odağı gidince, Alt+Tab, işaretçi olayı kaybolunca, bir istisna
   atılınca) geçici bir durum bayrağı AÇIK kalır ve o günden sonra ilgili
   yol hep erken çıkar. Örnekler:
     • recAction  → klavye kaydı askıda: TÜM kısayollar ölür (F9 dahil)
     • spaceHeld  → kalem kalıcı olarak "kaydırma" moduna düşer
     • pointers   → içinde hayalet işaretçi kalır, her dokunuş "iki parmak"
                    sanılır, çizim başlamaz
     • rightState → pointermove baştan döner, tuval tümüyle cevapsız kalır
     • ringOpen   → halka görünmeden açık kalır, tıklamalar yutulur
     • BGQ.busy   → sayfa görseli yükleyicisi tıkanır, PDF boş görünür
   notisRecover() bu bayrakların hepsini güvenle sıfırlar. Yarım kalan çizgi
   ATILMAZ, mühürlenir — hiçbir iş kaybı olmaz. Çağrı yerleri: pencere odak
   kaybı, sekme gizlenmesi, işaretçi iptali, bekçi zamanlayıcı ve Ctrl+Alt+R.
============================================================ */
function notisRecover(reason){
  const fixed=[];
  try{
    if(typeof recStop==='function'&&recStop())fixed.push('kısayol kaydı');
    if(live){try{sealOrphanLive(true)}catch(_){live=null}}
    if(pointers.size){pointers.clear();fixed.push('işaretçi')}
    if(pinch){pinch=null;fixed.push('iki parmak')}
    AVUC.kalem=null;if(window.OZEL)OZEL.iptal();
    if(panning){panning=false;fixed.push('kaydırma')}
    if(spaceHeld){spaceHeld=false;try{stage.style.cursor=tool==='pan'?'grab':'default'}catch(_){}fixed.push('boşluk tuşu')}
    if(rightState){rightState=null;fixed.push('sağ tuş')}
    if(ringOpen){try{closeRing(false)}catch(_){ringOpen=false;try{gring.classList.remove('on')}catch(_){}}fixed.push('araç halkası')}
    if(laserOn){laserOn=false;fixed.push('lazer')}
    if(scrollDetectLock){scrollDetectLock=false;fixed.push('sayfa algılama')}
    if(drag){drag=null;fixed.push('sürükleme')}
    if(solveDraft){solveDraft=null;fixed.push('çözüm çerçevesi')}
    if(lineDraft){lineDraft=null}
    if(compassDraft){compassDraft=null}
    strokePid=null;
    /* Tembel sayfa yükleyicisi tıkandıysa aç: kuyruk boş ama meşgul sayacı
       takılı kalmışsa hiçbir sayfa görseli bir daha yüklenmez. */
    if(BGQ.busy>0&&performance.now()-BGQ.t>12000){
      BGQ.busy=0;BGQ.t=performance.now();
      doc.pages.forEach(p=>{if(!p.bgImg)p._bgLoad=false});
      pumpBG();fixed.push('sayfa yükleyici');
    }
    /* Görünmeden açık kalmış bir kalıcı pencere tüm uygulamayı tıklanamaz
       yapar — boyutu sıfırsa kapat. */
    document.querySelectorAll('dialog[open]').forEach(d=>{
      const r=d.getBoundingClientRect();
      if(r.width<2||r.height<2){try{d.close()}catch(_){}fixed.push('takılı pencere')}
    });
    try{drawOverlay()}catch(_){}
  }catch(_){}
  if(fixed.length&&reason==='manual')toast('Kurtarma: '+fixed.join(' · ')+' sıfırlandı ✔');
  return fixed;
}
window.notisRecover=notisRecover;

/* ------------------------------------------------------------------------
   PENCERE KENDİLİĞİNDEN ÖNE FIRLAMASIN
   Windows/WebView2'de arka plandaki bir pencerede programatik odaklanma
   (element.focus()) pencereyi ÖNE ÇEKER. Uygulamada zamanlayıcıyla çalışan
   odak istekleri var (metin kutusu geri-odaklama döngüsü, komut paleti);
   kullanıcı Chrome'a geçtiği anda bunlardan biri tetiklenirse Notis penceresi
   kendiliğinden önüne fırlıyordu. Çözüm: pencere odakta değilken odak isteği
   ERTELENİR, odak geri geldiğinde uygulanır. Normal kullanımda hiçbir fark
   yoktur. (Not: yansıtılan bir web sayfası KENDİ kodundan odak çalarsa bunu
   engelleyemeyiz — o durumda web katmanını kapatmak gerekir.)
   ------------------------------------------------------------------------ */
(function(){
  const F=HTMLElement.prototype.focus;
  let pend=null;
  const appFocused=()=>{try{return !document.hidden&&document.hasFocus()}catch(_){return true}};
  HTMLElement.prototype.focus=function(){
    if(!appFocused()){pend=[this,arguments];return}
    return F.apply(this,arguments);
  };
  const flush=()=>{if(!pend)return;const p=pend;pend=null;
    try{if(p[0]&&p[0].isConnected)F.apply(p[0],p[1])}catch(_){}};
  window.addEventListener('focus',flush);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)flush()});
  /* Kullanıcı uygulamaya dokunduğu anda bekleyen odak isteği uygulanır —
     hasFocus() bazı pencere yöneticilerinde geç güncellenir, metin kutusu
     hiçbir koşulda odaksız kalmaz. */
  window.addEventListener('pointerdown',flush,true);
  window.addEventListener('keydown',flush,true);
})();
/* Metin kutusunun geri-odaklama döngüsü yalnız pencere ÖNDEYKEN çalışsın */
window.addEventListener('blur',()=>{try{if(textEdit&&textEdit.style.display==='block')commitText()}catch(_){}});

/* Beklenmedik bir istisna askıda durum bırakmasın: hata yakalanır, kaydedilir
   ve uygulama kendini toparlar. Böylece tek bir hata "artık hiçbir şey
   çalışmıyor" hâline dönüşemez. */
window.__notisErrors=[];
function noteErr(kind,msg){
  if(/^ResizeObserver loop/.test(msg))return;                 // tarayıcının zararsız ölçüm iletisi
  try{window.__notisErrors.push({t:new Date().toISOString(),kind,msg:String(msg).slice(0,300)});
    if(window.__notisErrors.length>50)window.__notisErrors.shift()}catch(_){}
  if(kind==='promise'&&(live||drag||pointers.size))return;    // arka plandaki bir hata süren çizgiyi kesmez
  setTimeout(()=>notisRecover('error'),0);
}
window.addEventListener('error',e=>noteErr('error',(e&&e.message)||'bilinmeyen'));
window.addEventListener('unhandledrejection',e=>noteErr('promise',(e&&e.reason&&e.reason.message)||e.reason||'bilinmeyen'));

/* Odak kaybı / sekme gizlenmesi: yarım kalan her etkileşim burada kapanır.
   Kullanıcı Alt+Tab ile Chrome'a geçip döndüğünde uygulama TAM çalışır. */
window.addEventListener('blur',()=>notisRecover('blur'));
document.addEventListener('visibilitychange',()=>{if(document.hidden)notisRecover('hidden')});
window.addEventListener('pointercancel',e=>{if(pointers.has(e.pointerId)||(rightState&&!pointers.size))notisRecover('cancel')},true);
/* Fare tüm düğmeleri bırakılmışken hâlâ "basılı" durum varsa temizle */
window.addEventListener('pointerup',e=>{if(e.buttons===0&&!pointers.size&&(rightState||panning))notisRecover('up')},true);

/* BEKÇİ: 2 saniyede bir tutarlılık denetimi. Hiçbir tuş/düğme basılı değilken
   askıda kalmış bir durum varsa sessizce sıfırlanır (kullanıcı fark etmez). */
setInterval(()=>{
  try{
    if(live||drag||pointers.size||rightState||panning||pinch){
      if(performance.now()-lastInputT>5000)notisRecover('watchdog');
    }
    if(scrollDetectLock&&performance.now()-lastInputT>3000)scrollDetectLock=false;
    if(recAction&&performance.now()-recStartT>10000)
      recStop('Kısayol kaydı zaman aşımına uğradı — kısayollar yeniden aktif');
    if(BGQ.busy>0&&BGQ.q.length===0&&performance.now()-BGQ.t>12000){
      BGQ.busy=0;doc.pages.forEach(p=>{if(!p.bgImg)p._bgLoad=false});pumpBG();
    }
  }catch(_){}
},2000);
/* Acil kurtarma kısayolu — hiçbir şey çalışmıyorsa tek hamlede toparlar */
window.addEventListener('keydown',e=>{
  if(e.ctrlKey&&e.altKey&&(e.key==='r'||e.key==='R')){e.preventDefault();e.stopPropagation();
    const f=notisRecover('manual');if(!f.length)toast('Her şey yolunda — sıfırlanacak takılı durum yok ✔')}
},true);

/* Ayarlar › Depolama'ya görünür bir "Onarım" satırı: kullanıcı kısayol
   ezberlemek zorunda kalmadan takılı durumları tek tıkla sıfırlayabilir. */
{const sp=$('#sp-storage');
 if(sp&&!sp.dataset.heal){sp.dataset.heal='1';
  const w=document.createElement('div');
  w.innerHTML='<div class="set-sec-t" style="margin-top:18px">Lisanslar ve Atıflar</div>'+
    '<div class="set-row"><div><div class="t">📄 Açık kaynak bileşenler</div>'+
    '<div class="d" id="thirdParty">Bu ürün, kendi lisansları altında dağıtılan açık kaynak bileşenler kullanır: '+
    '<b>pdf.js</b> (Apache-2.0, Mozilla) · <b>jsPDF</b> (MIT) · <b>Manrope</b>, <b>Sora</b> ve el yazısı fontu '+
    '(SIL Open Font License 1.1). Lisans metinleri uygulama paketindeki '+
    '<code>libs/THIRD_PARTY.md</code> dosyasında korunmuştur. Notis Pro tescilli bir yazılımdır; '+
    'kopyalanamaz ve dağıtılamaz.</div></div></div>'+
    '<div class="set-sec-t" style="margin-top:18px">Onarım</div>'+
    '<div class="set-row"><div><div class="t">🛟 Takılı durumları sıfırla</div>'+
    '<div class="d">Bir kısayol, panel ya da opsiyon aniden cevap vermez olursa uygulamayı kapatmadan buradan toparlayabilirsin. '+
    'Çizimlerine ve kayıtlarına <b>dokunmaz</b>; yalnız yarım kalmış etkileşimleri temizler. Kısayol: <b>Ctrl+Alt+R</b>.</div></div>'+
    '<button class="ghost" id="healBtn" type="button">Onar</button></div>'+
    '<div class="set-row"><div><div class="t">🧾 Son bildirimler</div><div class="d" id="healLog">Kayıt yok.</div>'+
    '<div class="d" style="margin-top:6px;opacity:.75">Ekran bildirimleri kapalıyken de her mesaj buraya yazılır.</div></div></div>';
  while(w.firstChild)sp.appendChild(w.firstChild);
  const log=()=>{const el=$('#healLog');if(!el)return;
    const e=(window.__notisLog||[]).concat(window.__notisErrors||[])
      .sort((a,b)=>a.t<b.t?-1:1);
    el.innerHTML=e.length?e.slice(-8).reverse()
      .map(x=>'<span style="opacity:.65">'+x.t.slice(11,19)+'</span> '+
        (x.kind==='hata'||x.kind==='error'||x.kind==='promise'?'⚠ ':'· ')+esc(x.msg)).join('<br>')
      :'Kayıt yok.'};
  $('#healBtn').addEventListener('click',()=>{const f=notisRecover('manual');
    if(!f.length)toast('Her şey yolunda — sıfırlanacak takılı durum yok ✔');log()});
  const st=$$('.set-tab').find(x=>x.dataset.s==='storage');if(st)st.addEventListener('click',log);
  window.__healLogRefresh=log;
  log();
 }}
buildPenHwSoon(10);
buildNotifySoon(10);
init();