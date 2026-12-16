# Gộp toàn bộ file in bộ nhãn chuẩn Noben (19 SP Sơn Hà) thành 1 PDF, có mục lục (bookmark) theo sản phẩm.
import sys, json, glob, os
sys.stdout.reconfigure(encoding="utf-8")
from pypdf import PdfWriter, PdfReader
O = sys.argv[1]; out = sys.argv[2]
data = json.load(open(sys.argv[3], encoding="utf-8"))["san_pham"]
w = PdfWriter(); n = 0
def them(path, ten):
    global n
    r = PdfReader(path); start = n
    for pg in r.pages: w.add_page(pg); n += 1
    w.add_outline_item(ten, start)
for p in data:
    s, ten = p["slug"], p["ten"]
    if p["dang"] == "goi":
        f = glob.glob(os.path.join(O, "in-tui", "*", s + ".pdf"))
        them(f[0], f"{ten} – túi {os.path.basename(os.path.dirname(f[0]))[4:]} (2 trang: trước, sau)")
    elif "500" in p["the_tich"]:
        them(os.path.join(O, "chai-500ml", s + ".pdf"), f"{ten} – nhãn chai 500 ml")
    else:
        them(os.path.join(O, s + ".pdf"), f"{ten} – nhãn chai 1 lít")
w.add_metadata({"/Title": "Bộ nhãn Noben – 19 sản phẩm Sơn Hà (bộ chuẩn, 03/12/2026)"})
w.write(out); print("trang:", n, "→", out)
