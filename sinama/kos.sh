#!/bin/bash
# Notis Pro sınamaları. Kullanım: bash sinama/kos.sh            (hepsi, 3 eşzamanlı)
#                                 bash sinama/kos.sh "denetim3.js pdf"   (yalnız biri)
# Gerekenler: node, playwright, python3. Uygulamanın donmuş bir kopyası 8931'de sunulur.
cd "$(dirname "$0")" || exit 1
K=$(mktemp -d); L=$(mktemp -d); cp -a ../frontend/dist/. "$K/"
curl -s -o /dev/null http://127.0.0.1:8931/ && { echo "8931 numaralı kapı dolu, önce onu kapat."; exit 1; }
python3 -m http.server 8931 -d "$K" >/dev/null 2>&1 & SRV=$!
trap 'kill $SRV; rm -rf "$K"' EXIT; sleep 1
export L
t(){ local n=${1//[ \/,]/_}; timeout 280 node $1 > "$L/$n.txt" 2>&1; echo "$? $1 | $(grep -h 'geçti' "$L/$n.txt" | tail -1)"; }
export -f t
[ $# -gt 0 ] || set -- "denetim3.js veri" "denetim3.js arac" "denetim3.js arayuz" "denetim3.js kisayol" "denetim3.js gece" "denetim3.js pdf" "denetim3.js son" \
  "avuc.js 8931" "uc.js 8931" birakis.js "zemin.js 8931 smart,ball,hl" "zemin.js 8931 fountain,pencil,rgb" "zemin.js 8931 cp0,cp7,cp9" kalemkilit.js kalite.js "gorunen.js 8931 bos" "gorunen.js 8931 kesir" "gorunen.js 8931 yakin" "gorunen.js 8931 cark" "gorunen.js 8931 ozel" "yeni51.js A" "yeni51.js B" "yeni51.js C" yeni.js metinkutu.js kayit.js denetim2.js pdftest.js pdfvek.js "zorpdf.js gizli" \
  kalem.js imlec.js zoom.js vurgu.js vurgu2.js "vurgu3.js 8931" kaydirma.js kayitmetin.js "akici.js 8931 bosta,kaydet,yaz,yazDuraYaz,fosforlu,kaydir,yakinlas sinir" "akici.js 8931 silgi,secTasi,geriAl,kutuphane,ayarlar,sayfaPaneli sinir" "akici.js 8931 fotoEkle,calismaAc,pdfAc,pdfKaydir,pdfYaz,pdfYakinlas sinir" "birebir.js 8931 0" "birebir.js 8931 1" "birebir.js 8931 2" \
  "zor.js bos" "zor.js pdf" "zor.js sablon" "zor.js yakin" "zor.js karanlik" "zor.js kalabalik" \
  gizli.js isikkal.js simozel.js basinc.js "karehizi.js 8931 1" "karehizi.js 8931 1.1" "karehizi.js 8931 1.15" "birebir.js 8931 0 1.1" "birebir.js 8931 0 1.2" "simyuk.js 8931 canli" "simyuk.js 8931 neon" "simyuk.js 8931 kromatik" \
  "simetri.js 8931 dikey smart,ball,pencil,hl,rgb:canli,rgb:neon,rgb:tup" "simetri.js 8931 dikey rgb:akis,rgb:kromatik,rgb:cift,cp7,cp8,cp9,kesik" "simetri.js 8931 dort smart,hl,rgb:canli,rgb:neon,rgb:akis,cp8,kesik" "simetri.js 8931 12 smart,ball,hl,rgb:canli,rgb:neon" "simetri.js 8931 12 rgb:tup,rgb:akis,rgb:kromatik,rgb:cift,cp8,kesik"
printf "%s\n" "$@" | xargs -P3 -d '\n' -I{} bash -c 't "{}"'
echo "Ayrıntılar: $L"
