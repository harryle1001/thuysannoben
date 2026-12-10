#!/bin/bash
# Chai thật (ảnh Flow ArtGang 10/12) quấn nhãn cho 11 chai. Nhãn phóng 2/φ, chừa viền trắng trên/dưới.
F=/mnt/project-files/anh-shopee-noben/flow-artgang; RA=${1:-/mnt/project-files/anh-shopee-noben/chai-anh-that}; O=sang/out-chuan
for f in $O/GUI-NHA-IN/[0-9][0-9]-*-chai-*.pdf; do b=$(basename $f); so=${b:0:2}; T=$(echo ${b:3} | sed -E 's/-chai-.*//'); s=$(echo $T | tr A-Z a-z); d=$RA/$so-$T; mkdir -p $d
  if [[ $b == *500ml* ]]; then python3 sang/dan_nhan_chai.py $F/flow-chai-1l-v2.png $O/chai-500ml/$s.png $d/1-$s-chai-that-mat-truoc.jpg $d/2-$s-chai-that-mat-sau.jpg --than 295,426 --doc 140,346 --hop 293,35,428,378 --R 43 --mm 159.4,80 --mat 49.4,55 --phong 1.545  # anh chốt 10/12: 500 ml dùng chung dáng chai thật, nhãn phóng cho cao bằng nhãn 1 L
  else python3 sang/dan_nhan_chai.py $F/flow-chai-1l-v2.png $O/$s.png $d/1-$s-chai-that-mat-truoc.jpg $d/2-$s-chai-that-mat-sau.jpg --than 295,426 --doc 140,346 --hop 293,35,428,378 --R 43 --mm 161.8,100 --mat 61.8,50; fi >/dev/null &
  while [ $(jobs -r | wc -l) -ge 4 ]; do sleep 1; done
done; wait
