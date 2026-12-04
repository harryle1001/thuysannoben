# Gói gửi nhà in: lấy file gộp đã chốt, đặt TrimBox (khổ thành phẩm) + BleedBox (tràn lề 3 mm) cho từng trang,
# tách mỗi sản phẩm một file, bỏ sản phẩm còn thiếu thông tin ([ĐIỀN]). Chạy: uv run --with pypdf python sang/goi-nha-in.py <gộp.pdf> <thư mục ra>
import sys, re, os
sys.stdout.reconfigure(encoding="utf-8")
from pypdf import PdfReader, PdfWriter
from pypdf.generic import RectangleObject
src, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
r = PdfReader(src); MM = 72 / 25.4
items = [(o.title, r.get_destination_page_number(o)) for o in r.outline if not isinstance(o, list)]
items.append((None, len(r.pages)))
def nominal(title):
    m = re.search(r"(\d+)x(\d+)mm", title)
    if m: return float(m[1]), float(m[2])
    return (159.4, 80.0) if "500 ml" in title else (161.8, 100.0)
gop, gop_pages, bo, ds = PdfWriter(), 0, [], []
for (title, a), (_, b) in zip(items, items[1:]):
    pages = r.pages[a:b]
    name = title.split(" – ")[0]
    if any("[ĐIỀN]" in (p.extract_text() or "") for p in pages): bo.append(name); continue
    w, h = nominal(title); one = PdfWriter()
    for p in pages:
        mw, mh = float(p.mediabox.width) / MM, float(p.mediabox.height) / MM
        ix, iy = (mw - w) / 2, (mh - h) / 2
        p.trimbox = RectangleObject([ix * MM, iy * MM, (mw - ix) * MM, (mh - iy) * MM])
        bx, by = max(ix - 3, 0), max(iy - 3, 0)
        p.bleedbox = RectangleObject([bx * MM, by * MM, (mw - bx) * MM, (mh - by) * MM])
        one.add_page(p); gop.add_page(p)
    gop.add_outline_item(title=title, page_number=gop_pages); gop_pages += len(pages)
    slug = re.sub(r"[^A-Z0-9]+", "-", name.upper().replace("Ạ", "A")).strip("-")
    loai = "chai-500ml" if "500 ml" in title else ("tui" if "túi" in title else "chai-1lit")
    fn = f"{len(ds)+1:02d}-{slug}-{loai}-{w:g}x{h:g}mm.pdf"
    one.compress_identical_objects(remove_duplicates=True, remove_unreferenced=True)
    with open(os.path.join(out, fn), "wb") as f: one.write(f)
    ds.append((fn, title, len(pages), w, h))
gop.compress_identical_objects(remove_duplicates=True, remove_unreferenced=True)
with open(os.path.join(out, "00-TAT-CA-NHAN-NOBEN.pdf"), "wb") as f: gop.write(f)
print("đã đưa:", len(ds), "sản phẩm,", gop_pages, "trang | bỏ:", bo)
for d in ds: print(" ", d[0], "|", d[2], "trang")
