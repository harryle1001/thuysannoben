#!/bin/bash
# Dựng lại TOÀN BỘ ảnh Shopee Noben 19 SP (bản chốt 10/12) từ nhãn trong sang/out-chuan, vào SHOPEE-NOBEN/<NN-TEN>_<qc>/.
# Chạy trong brand/bo-nhan-T sau lam-lai-chuan.sh + goi-nha-in.py. Bản cũ chuyển vào <SP>/_cu/<nhan>/, không xóa.
# Chai 1 L = ảnh thật Flow ArtGang; 500 ml = chai 3D thấp mập; túi 227 g/500 g = in toàn thân + dán decal; bao 3/5 kg = bao nhôm quai 3 lỗ.
set -e
D=${1:-/mnt/project-files/anh-shopee-noben/SHOPEE-NOBEN}; NHAN=${NHAN:-cu-$(date +%m%d-%H%M)}
O=sang/out-chuan; F=/mnt/project-files/anh-shopee-noben/flow-artgang; FT=/mnt/project-files/anh-shopee-noben/flow-tui-trang
BAO=/mnt/project-files/anh-shopee-noben/bao-mau/bao-quai-3-lo-anh-goc.jpg; T=/tmp/lam-shopee; rm -rf $T; mkdir -p $T
put() { # nguồn đích: bản cũ vào _cu
  if [ -f "$2" ]; then local c=$(dirname "$(dirname "$2")")/_cu/$NHAN; mkdir -p "$c"; mv "$2" "$c/"; fi
  mkdir -p "$(dirname "$2")"; cp "$1" "$2"; }
lam() { # so TEN slug qc loai
  local so=$1 TEN=$2 s=$3 qc=$4 P=$D/$1-$2_$4 q=$3_$4 t=$T/$3; mkdir -p $t
  case $5 in
  chai1) python3 sang/dan_nhan_chai.py $F/flow-chai-1l-v2.png $O/$s.png $t/truoc.jpg $t/sau.jpg --than 295,426 --doc 140,346 --hop 293,35,428,378 --R 43 --mm 161.8,100 --mat 61.8,50 >/dev/null
    for m in truoc sau; do put $t/$m.jpg $P/chai/${q}_chai_$m.jpg; done
    python3 sang/tach_nen.py $t/truoc.jpg $t/tn.png 22 1888 >/dev/null; put $t/tn.png $P/tach-nen/${q}_tach-nen_chai_truoc.png;;
  chai5) python3 sang/noi_nhan_kin.py $O/chai-500ml/$s.png $t/l.png 159.4 1 40.5 2 >/dev/null
    python3 -c "from PIL import Image;im=Image.open('$t/l.png');k=4000/im.width;im.resize((4000,round(im.height*k)),Image.LANCZOS).save('$t/l.png')"
    for sh in front sau; do m=truoc; [ $sh = sau ] && m=sau
      for al in 0 1; do CHAI500=2 WRAP=1 NHAN=1 NHANH=8.4 NHANY=4.75 ZOOM=1.2 ALPHA=$al node noben3d.js --labels $t/l.png --shot $sh --out $t/$sh-$al.png --w 2600 --h 2600 >/dev/null; done
      python3 sang/khung_phi.py $t/$sh-0.png $t/$sh-1.png $t/$m.jpg >/dev/null; put $t/$m.jpg $P/chai/${q}_chai_$m.jpg; done
    python3 -c "from PIL import Image;im=Image.open('$t/front-1.png');im.crop(im.getbbox()).save('$t/tn.png')"; put $t/tn.png $P/tach-nen/${q}_tach-nen_chai_truoc.png;;
  tui17|tui18) if [ $5 = tui17 ]; then A=$FT/flow-tui-test-crop.png; TB=245,47,475,360; MT=258,100,462,334; else A=$FT/flow-tui-18x26.png; TB=245,52,475,402; MT=258,112,462,373; fi
    for m in truoc sau; do
      python3 sang/in_toan_tui.py $A $O/tui/$s-$m.png $t/in-$m.jpg --tui $TB --nhan 0.5 >/dev/null; put $t/in-$m.jpg $P/in-toan-tui/${q}_in-toan-tui_$m.jpg
      python3 sang/dan_decal_anh.py $A $O/tui/$s-$m.png $t/de-$m.jpg --tui $TB --mat $MT >/dev/null; put $t/de-$m.jpg $P/decal/${q}_decal_$m.jpg
      python3 sang/tach_nen.py $t/in-$m.jpg $t/tn.png >/dev/null; put $t/tn.png $P/tach-nen/${q}_tach-nen_in-toan-tui_$m.png; done;;
  bao) for m in truoc sau; do python3 sang/bao_quai.py $BAO $O/tui/$s-$m.png $t/bao-$m.jpg >/dev/null
      put $t/bao-$m.jpg $P/bao/${q}_bao_$m.jpg; put $t/bao-$m-tach-nen.png $P/tach-nen/${q}_tach-nen_bao_$m.png; done;;
  esac
  # nhãn phẳng vuông 2000 px (anh-nhan-vuong.py, 1 SP)
  mkdir -p $t/src/$so-$TEN $t/nv/$so-$TEN; cp $O/ANH-SAN-PHAM/$so-$TEN/[345]-*.png $t/src/$so-$TEN/
  sed "s#SRC = 'sang/out-chuan/ANH-SAN-PHAM'#SRC = '$t/src'#" sang/anh-nhan-vuong.py > $t/anv.py; python3 $t/anv.py $t/nv >/dev/null
  put $t/nv/$so-$TEN/1-$s-nhan-mat-truoc.jpg $P/nhan-phang/${q}_nhan-phang_truoc.jpg
  put $t/nv/$so-$TEN/2-$s-nhan-mat-sau.jpg $P/nhan-phang/${q}_nhan-phang_sau.jpg
  put $t/nv/$so-$TEN/3-$s-nhan-trai-phang.jpg $P/nhan-phang/${q}_nhan-phang_trai-phang.jpg
  echo "xong $so $TEN $qc"; }
python3 sang/bo-anh-san-pham.py >/dev/null
for f in $O/GUI-NHA-IN/[0-9][0-9]-*.pdf; do b=$(basename $f); so=${b:0:2}; [ $so = 00 ] && continue
  TEN=$(echo ${b:3} | sed -E 's/-(chai|tui)-.*//'); s=$(echo $TEN | tr A-Z a-z); [ -n "$LOC" ] && [[ " $LOC " != *" $s "* ]] && continue
  P=$(ls -d $D/$so-${TEN}_* | head -1); qc=${P##*_}
  case $b in *-chai-500ml*) l=chai5;; *-chai-*) l=chai1;; *-tui-170x*) l=tui17;; *-tui-180x*) l=tui18;; *) l=bao;; esac
  lam $so $TEN $s $qc $l &
  while [ $(jobs -r | wc -l) -ge 4 ]; do sleep 1; done
done; wait
