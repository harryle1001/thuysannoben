#!/usr/bin/env bash
# Dựng bộ file in decal Noben cho nhà in: bash sang/lam-decal.sh <thư mục ra>
# 1) nhãn bản in (IN_DECAL=1: bỏ bóng mềm dưới chữ/logo) → sang/out-decal  2) bản in outline  3) bản sửa được + SVG
set -euo pipefail
cd "$(dirname "$0")/.."
RA=${1:?thư mục ra}; O=sang/out-decal; export IN_DECAL=1
OUT_DIR=$O DPI=600 node sang/build.js --kieu chuan
LABEL_H=80 SIDE_W=55 OUT_DIR=$O/chai-500ml DPI=600 node sang/build.js --kieu chuan --chi mega-cid-new
TUI_OUT=$O/tui BUILDER=sang/build.js BUILDER_ARGS="--kieu chuan" TUI_COMPAT=1 MAU_JSON=$O/mau.json DPI=600 OUT_DIR=$O node tui.js
TUI_OUT=$O/tui IN_OUT=$O/in-tui MAU_JSON=$O/mau.json node tui-in.js
python3 sang/file-in-decal.py "$RA/1-FILE-IN"
SUA=1 python3 sang/file-in-decal.py "$RA/2-FILE-SUA-DUOC"
