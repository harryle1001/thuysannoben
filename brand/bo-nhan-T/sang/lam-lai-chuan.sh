#!/usr/bin/env bash
# Dựng lại BỘ NHÃN CHUẨN Noben (đã chốt 03/12/2026) cho cả 19 sản phẩm Sơn Hà:
# chai 1 lít, chai 500 ml (MEGA CID NEW), 8 túi bột (ảnh + file in PDF), ảnh 3D.
set -euo pipefail
cd "$(dirname "$0")/.."
[ -d "D:/ai-cache/ms-playwright" ] && export PLAYWRIGHT_BROWSERS_PATH="D:\ai-cache\ms-playwright" || true
O=sang/out-chuan
DPI=600 node sang/build.js --kieu chuan
LABEL_H=80 SIDE_W=55 OUT_DIR=$O/chai-500ml DPI=600 node sang/build.js --kieu chuan --chi mega-cid-new
TUI_OUT=$O/tui BUILDER=sang/build.js BUILDER_ARGS="--kieu chuan" TUI_COMPAT=1 MAU_JSON=$O/mau.json DPI=600 node tui.js
TUI_OUT=$O/tui IN_OUT=$O/in-tui MAU_JSON=$O/mau.json node tui-in.js
node noben3d.js --labels "$O/super-aqua-80.png,$O/vh-glubenco-pro.png,$O/de-zoo.png,$O/super-yucca.png,$O/aqua-biotic.png" --out $O/00-chai-3d-a.png --shot line --w 3840 --h 2160
node noben3d.js --labels "$O/aminovit.png,$O/hepaliver-fs.png,$O/hepaplus.png,$O/premix-ora.png,$O/ben-iq.png" --out $O/00-chai-3d-b.png --shot line --w 3840 --h 2160
T=$O/tui; node pouch3d.js --items "$T/bacpower-truoc.png:17:22,$T/pro-alga-new-truoc.png:17:22,$T/pro-aq-truoc.png:18:26,$T/edta-99-truoc.png:31:39,$T/kia-c-tat-truoc.png:31:39" --out $O/00-tui-3d.png --w 3840 --h 2160
echo "Xong → $O (chai 1 lít: <slug>.pdf · 500 ml: chai-500ml/ · túi: tui/ + in-tui/)"
uv run --with pypdf python sang/gop-pdf.py sang/out-chuan sang/out-chuan/NHAN-NOBEN-19SP-SON-HA.pdf nhan/san-pham-son-ha.json
uv run --with pypdf python sang/nen-pdf.py sang/out-chuan/NHAN-NOBEN-19SP-SON-HA.pdf sang/out-chuan/nen-thu.pdf && mv -f sang/out-chuan/nen-thu.pdf sang/out-chuan/NHAN-NOBEN-19SP-SON-HA.pdf
