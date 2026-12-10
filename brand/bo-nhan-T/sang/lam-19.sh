#!/bin/bash
# Ảnh Shopee 19 SP Noben (anh duyệt 10/12): túi 2 kiểu (in toàn thân + decal giữa), chai 3D dáng chai thật. Chạy trong brand/bo-nhan-T.
# φ: SP ~91% khung (1-1/φ⁵), lề trên:dưới 1:φ; nhãn chai quấn kín chu vi, viền trắng 3 mm.
set -e
RA=${1:-/mnt/project-files/anh-shopee-noben/19-san-pham}; F=/mnt/project-files/anh-shopee-noben/flow-tui-trang; O=sang/out-chuan; T=/tmp/lam19; mkdir -p $T
tui() { # so TEN slug co
  local d=$RA/$1-$2; mkdir -p $d
  case $4 in
    17) A=$F/flow-tui-test-crop.png; TB=245,47,475,360; MT=258,100,462,334;;
    31) A=$F/flow-tui-31x39-b.png; TB=240,41,481,366; MT=253,94,468,340;;
    18) A=$F/flow-tui-18x26.png; TB=245,52,475,402; MT=258,112,462,373;;
  esac
  local nh=0.5  # anh chê còn nhăn (10/12): mọi túi in toàn thân bớt nhăn như BACPOWER
  for m in truoc sau; do n=1; [ $m = sau ] && n=2
    python3 sang/in_toan_tui.py $A $O/tui/$3-$m.png $d/$n-$3-in-toan-tui-mat-$m.jpg --tui $TB --nhan $nh >/dev/null
    python3 sang/dan_decal_anh.py $A $O/tui/$3-$m.png $d/$((n+2))-$3-decal-mat-$m.jpg --tui $TB --mat $MT >/dev/null
  done; echo xong $1 $2; }
chai() { # so TEN slug 1|5
  local d=$RA/$1-$2; mkdir -p $d
  if [ $4 = 5 ]; then python3 sang/noi_nhan_kin.py $O/chai-500ml/$3.png $T/$3.png 159.4 1.619 43.12 3 >/dev/null; E="NHAN=1.295 NHANH=13.55 NHANY=8.425"  # anh duyệt: 500 ml cùng dáng chai thật, nhãn phóng φ cho cao bằng nhãn 1 L
  else python3 sang/noi_nhan_kin.py $O/$3.png $T/$3.png 161.8 1.295 43.12 3 >/dev/null; E="NHAN=1.295 NHANH=13.55 NHANY=8.425"; fi
  for s in front sau; do n=1; m=truoc; [ $s = sau ] && n=2 && m=sau
    for al in 0 1; do env $E WRAP=1 ZOOM=1.2 ALPHA=$al node noben3d.js --labels $T/$3.png --shot $s --out $T/$3-$s-$al.png --w 2600 --h 2600 >/dev/null; done
    python3 sang/khung_phi.py $T/$3-$s-0.png $T/$3-$s-1.png $d/$n-$3-mat-$m.jpg >/dev/null
  done; echo xong $1 $2; }
for f in $O/GUI-NHA-IN/[0-9][0-9]-*.pdf; do b=$(basename $f); so=${b:0:2}; [ $so = 00 ] && continue
  r=${b:3}; TEN=$(echo $r | sed -E 's/-(chai|tui)-.*//'); slug=$(echo $TEN | tr A-Z a-z)
  [ -n "$LOC" ] && [[ " $LOC " != *" $slug "* ]] && continue
  case $r in *-tui-170x*) tui $so $TEN $slug 17;; *-tui-310x*) tui $so $TEN $slug 31;; *-tui-180x*) tui $so $TEN $slug 18;;
    *-chai-500ml*) chai $so $TEN $slug 5 & ;; *) chai $so $TEN $slug 1 & ;; esac
  while [ $(jobs -r | wc -l) -ge 3 ]; do sleep 1; done
done; wait
