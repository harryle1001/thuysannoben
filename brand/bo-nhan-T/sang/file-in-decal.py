"""File in DECAL nhãn Noben cho nhà in (12/12/2026).
  python3 sang/file-in-decal.py <thư mục ra>
Lấy nhãn vector đã dựng (sang/out-chuan: chai 1 L, chai 500 ml, in-tui/), làm mỗi SP 1 PDF:
- khổ thành phẩm thật, tràn lề 3 mm, dấu xén, TrimBox/BleedBox;
- đường bế (dieline) màu pha "CutContour" (overprint) trên layer riêng, bo góc;
- CMYK, chữ chuyển outline (Ghostscript), ảnh giữ nguyên độ phân giải.
Túi/bao: decal mặt trước + mặt sau dán giữa túi (bỏ dải xé/dải hàn của file in toàn túi),
  rộng = min(W(1 - 2/φ⁶), mặt dán / tỉ lệ), mặt dán = H - φ(dải xé + đáy), viền vàng trên/dưới bằng viền 2 bên (như ảnh sàn anh đã duyệt).
Cần: pymupdf, ghostscript (gs).
"""
import sys, os, json, subprocess, shutil
import fitz

PHI = 1.61803
MM = 72 / 25.4
B = 3.0            # tràn lề (mm)
SL = 10.0          # vùng dấu xén quanh tràn lề (mm) ≈ φ⁵ bậc thang 6-10-16
R = 3.0            # bo góc đường bế (mm)
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OC = os.path.join(HERE, "out-chuan")
OUT = sys.argv[1]
TMP = os.path.join(OUT, "_tmp"); os.makedirs(TMP, exist_ok=True)

DATA = json.load(open(os.path.join(ROOT, "nhan", "san-pham-son-ha.json"), encoding="utf-8"))["san_pham"]
KT = json.load(open(os.path.join(ROOT, "kich-thuoc.json"), encoding="utf-8"))
FONT = next((f for f in ("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "C:/Windows/Fonts/arial.ttf",
             "/System/Library/Fonts/Supplemental/Arial.ttf") if os.path.exists(f)), None)  # chữ có dấu ở vùng ghi chú
QC = {"1 lít": "1L", "500 ml": "500ml", "227 g": "227g", "500 g": "500g", "3 kg": "3kg", "5 kg": "5kg"}


def px(doc_page, x_mm, y_mm):
    """màu RGB (0-1) tại điểm (mm, gốc trên-trái của trang nguồn)"""
    pm = doc_page.get_pixmap(dpi=72, clip=fitz.Rect(x_mm * MM, y_mm * MM, x_mm * MM + 1, y_mm * MM + 1))
    return tuple(c / 255 for c in pm.pixel(0, 0))


def khung(doc, w, h):
    """trang mới: thành phẩm w×h mm, tràn lề B, vùng dấu xén SL. Trả về page, rect thành phẩm (pt)."""
    pw, ph = w + 2 * (B + SL), h + 2 * (B + SL)
    pg = doc.new_page(width=pw * MM, height=ph * MM)
    trim = fitz.Rect((B + SL) * MM, (B + SL) * MM, (B + SL + w) * MM, (B + SL + h) * MM)
    return pg, trim


def dau_xen(pg, trim, chu):
    reg = (1, 1, 1, 1)  # màu registration
    g = B * MM; L = (SL - 2) * MM
    for x in (trim.x0, trim.x1):
        for y0, y1 in ((trim.y0 - g - L, trim.y0 - g), (trim.y1 + g, trim.y1 + g + L)):
            pg.draw_line((x, y0), (x, y1), color=reg, width=0.25)
    for y in (trim.y0, trim.y1):
        for x0, x1 in ((trim.x0 - g - L, trim.x0 - g), (trim.x1 + g, trim.x1 + g + L)):
            pg.draw_line((x0, y), (x1, y), color=reg, width=0.25)
    pg.insert_text((trim.x0, trim.y1 + g + L + 1.5 * MM), chu, fontsize=6, color=(0, 0, 0, 1),
                   **({"fontfile": FONT, "fontname": "ghichu"} if FONT else {}))


def dat_chai(doc, src, w, h, chu):
    s = fitz.open(src)
    pg, trim = khung(doc, w, h)
    pg.show_pdf_page(trim + (-B * MM, -B * MM, B * MM, B * MM), s, 0)
    dau_xen(pg, trim, chu)
    return [(w, h)]


def do_xen(sp):
    """đo khung thành phẩm thật từ dấu xén (Chrome thu nhỏ trang in túi ~3%). Trả về x0, y0, x1, y1 (mm)."""
    pm = sp.get_pixmap(dpi=254, colorspace=fitz.csGRAY)  # 10 px/mm
    den = lambda x, y: pm.pixel(x, y)[0] < 140
    xs = [x for x in range(pm.width) if den(x, 20)]
    ys = [y for y in range(pm.height) if den(20, y)]
    return (*_gom(xs), *_gom(ys))


def _gom(v):
    """nhóm điểm liền nhau, lấy tâm nhóm đầu và nhóm cuối (mm)"""
    nh = [[v[0]]]
    for a in v[1:]:
        (nh[-1].append(a) if a - nh[-1][-1] <= 2 else nh.append([a]))
    return sum(nh[0]) / len(nh[0]) / 10, sum(nh[-1]) / len(nh[-1]) / 10


def dat_tui(doc, src, W, H, chu):
    s = fitz.open(src)
    tx0, tx1, ty0, ty1 = do_xen(s[0])
    f = (ty1 - ty0) / H  # tỉ lệ thu của trang nguồn
    SEAL, BOT = H / PHI ** 5, H / PHI ** 7
    CH = H - SEAL - BOT; k = CH / 100; sm = 5.57 * k  # viền vàng mặt trước của nhãn, phóng theo k
    aspect = (CH + 2 * sm) / W
    hmat = H - PHI * (SEAL + BOT)  # mặt dán: dưới zip/dải hàn, trên đáy
    w = float(int(min(W * (1 - 2 / PHI ** 6), hmat / aspect)))
    h = float(round(w * aspect)); sc = w / W
    for i, mat in enumerate(("trước", "sau")):
        sp = s[i]
        nen = px(sp, tx0 + 1 * f, ty0 + (SEAL + CH / 2) * f) if i == 0 else px(sp, (tx0 + tx1) / 2, ty0 + (SEAL + 1) * f)
        pg, trim = khung(doc, w, h)
        pg.draw_rect(trim + (-B * MM, -B * MM, B * MM, B * MM), color=None, fill=nen)
        clip = fitz.Rect((tx0 - B * f) * MM, (ty0 + SEAL * f) * MM, (tx1 + B * f) * MM, (ty0 + (H - BOT) * f) * MM)
        ah = CH * sc; y0 = (h - ah) / 2
        dst = fitz.Rect(trim.x0 - B * sc * MM, trim.y0 + y0 * MM, trim.x1 + B * sc * MM, trim.y0 + (y0 + ah) * MM)
        pg.show_pdf_page(dst, s, i, clip=clip)
        dau_xen(pg, trim, f"{chu} · decal mặt {mat}")
    return [(w, h), (w, h)]


def ghostscript(a, b):
    subprocess.run(["gs", "-q", "-dBATCH", "-dNOPAUSE", "-dSAFER", "-sDEVICE=pdfwrite", "-dCompatibilityLevel=1.6",
                    "-dNoOutputFonts", "-dMaxShadingBitmapSize=64000000", "-sColorConversionStrategy=CMYK", "-dProcessColorModel=/DeviceCMYK",
                    "-dAutoRotatePages=/None", "-dDownsampleColorImages=false", "-dDownsampleGrayImages=false",
                    "-dDownsampleMonoImages=false", "-dPDFSETTINGS=/prepress",
                    f"-sOutputFile={b}", a], check=True)


def rr_path(x0, y0, x1, y1, r):
    """bo góc, toạ độ PDF (gốc dưới-trái)"""
    c = r * 0.5523
    return (f"{x0 + r:.3f} {y0:.3f} m {x1 - r:.3f} {y0:.3f} l {x1 - r + c:.3f} {y0:.3f} {x1:.3f} {y0 + r - c:.3f} {x1:.3f} {y0 + r:.3f} c "
            f"{x1:.3f} {y1 - r:.3f} l {x1:.3f} {y1 - r + c:.3f} {x1 - r + c:.3f} {y1:.3f} {x1 - r:.3f} {y1:.3f} c "
            f"{x0 + r:.3f} {y1:.3f} l {x0 + r - c:.3f} {y1:.3f} {x0:.3f} {y1 - r + c:.3f} {x0:.3f} {y1 - r:.3f} c "
            f"{x0:.3f} {y0 + r:.3f} l {x0:.3f} {y0 + r - c:.3f} {x0 + r - c:.3f} {y0:.3f} {x0 + r:.3f} {y0:.3f} c h S")


def them_duong_be(path_in, path_out, sizes):
    d = fitz.open(path_in)
    ocg = d.add_ocg("CutContour - duong be", on=True)
    fn = d.get_new_xref(); d.update_object(fn, "<</FunctionType 2/Domain[0 1]/C0[0 0 0 0]/C1[0 1 0 0]/N 1>>")
    cs = d.get_new_xref(); d.update_object(cs, f"[/Separation/CutContour/DeviceCMYK {fn} 0 R]")
    gs_ = d.get_new_xref(); d.update_object(gs_, "<</Type/ExtGState/OP true/op true/OPM 1>>")
    for pg, (w, h) in zip(d, sizes):
        H = pg.rect.height
        x0, x1 = (B + SL) * MM, (B + SL + w) * MM
        y1, y0 = H - (B + SL) * MM, H - (B + SL + h) * MM
        pg.set_mediabox(pg.rect)
        pg.set_bleedbox(fitz.Rect((SL) * MM, (SL) * MM, (2 * B + SL + w) * MM, (2 * B + SL + h) * MM))
        pg.set_trimbox(fitz.Rect(x0, (B + SL) * MM, x1, (B + SL + h) * MM))
        rk = d.xref_get_key(pg.xref, "Resources")
        rx = int(rk[1].split()[0]) if rk[0] == "xref" else None
        if rx is None:
            rx = d.get_new_xref(); d.update_object(rx, rk[1]); d.xref_set_key(pg.xref, "Resources", f"{rx} 0 R")
        for key, ten, ref in (("ColorSpace", "CSCut", cs), ("ExtGState", "GSCut", gs_), ("Properties", "OCCut", ocg)):
            t, v = d.xref_get_key(rx, key)
            if t == "xref": d.xref_set_key(int(v.split()[0]), ten, f"{ref} 0 R")
            elif t == "dict": d.xref_set_key(rx, f"{key}/{ten}", f"{ref} 0 R")
            else: d.xref_set_key(rx, key, f"<</{ten} {ref} 0 R>>")
        old = pg.get_contents()
        a = d.get_new_xref(); d.update_object(a, "<<>>"); d.update_stream(a, b"q\n")
        z = d.get_new_xref(); d.update_object(z, "<<>>")
        d.update_stream(z, ("\nQ\n/OC /OCCut BDC q /GSCut gs /CSCut CS 1 SCN 0.5 w " + rr_path(x0, y0, x1, y1, R * MM) + " Q EMC\n").encode())
        d.xref_set_key(pg.xref, "Contents", "[" + " ".join(f"{x} 0 R" for x in [a, *old, z]) + "]")
    d.save(path_out, garbage=3, deflate=True)


ds = []
for n, p in enumerate(DATA, 1):
    qc = QC[p["the_tich"]]; slug = p["slug"]
    ten = p["ten"]; name = f"{n:02d}-{slug.upper()}_{qc}"
    doc = fitz.open()
    if qc == "1L":
        sizes = dat_chai(doc, os.path.join(OC, f"{slug}.pdf"), 161.8, 100, f"{ten} {qc} · nhãn quấn chai 1 L · 161,8 × 100 mm · tràn lề 3 mm")
        dan = "Chai HDPE 1 L (Ø86 × 238 mm), quấn thân"
    elif qc == "500ml":
        sizes = dat_chai(doc, os.path.join(OC, "chai-500ml", f"{slug}.pdf"), 159.4, 80, f"{ten} {qc} · nhãn quấn chai 500 ml · 159,4 × 80 mm · tràn lề 3 mm")
        dan = "Chai HDPE 500 ml (Ø79 × 165 mm), quấn thân"
    else:
        W, H = KT["tui"][p["the_tich"]]
        sizes = dat_tui(doc, os.path.join(OC, "in-tui", f"tui-{W}x{H}mm", f"{slug}.pdf"), W, H, f"{ten} {qc}")
        dan = (f"Túi zip bạc {W} × {H} mm, dán giữa mặt dưới zip" if qc in ("227g", "500g")
               else f"Bao nhôm hàn nhiệt {W} × {H} mm, dán giữa thân")
    w, h = sizes[0]
    fn = f"{name}_decal-{w:g}x{h:g}mm.pdf"
    a = os.path.join(TMP, "a.pdf"); b = os.path.join(TMP, "b.pdf")
    doc.save(a); ghostscript(a, b); them_duong_be(b, os.path.join(OUT, fn), sizes)
    ds.append(dict(stt=n, file=fn, ten=ten, qc=qc, dan=dan, w=w, h=h, mat=len(sizes)))
    print("ok", fn)
os.environ.get("KEEP") or shutil.rmtree(TMP)
json.dump(ds, open(os.path.join(OUT, "_ds.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)

# ---------- gộp, kiểm tra, bảng đặt in, lưới xem nhanh ----------
import re
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from PIL import Image, ImageDraw, ImageFont

TOP = os.path.dirname(OUT)
gop = fitz.open()
for x in ds:
    gop.insert_pdf(fitz.open(os.path.join(OUT, x["file"])))
gop.save(os.path.join(OUT, "00-TAT-CA-DECAL-NOBEN-19SP.pdf"), garbage=3, deflate=True)

kt = ["KIỂM TRA KỸ THUẬT FILE IN DECAL (tự động)", ""]
for x in ds:
    f = os.path.join(OUT, x["file"]); d = fitz.open(f)
    fonts = subprocess.run(["pdffonts", f], capture_output=True, text=True).stdout.splitlines()[2:]
    im = subprocess.run(["pdfimages", "-list", f], capture_output=True, text=True).stdout.splitlines()[2:]
    ppi = min((int(l.split()[12]) for l in im), default=0); mau = sorted({l.split()[5] for l in im})
    cut = any("CutContour" in d.xref_object(i) for i in range(1, d.xref_length()))
    tb, bb = d[0].trimbox, d[0].bleedbox
    tw, th = tb.width / MM, tb.height / MM; bl = (bb.width - tb.width) / 2 / MM
    x["ppi"] = ppi
    kt.append(f"{x['file']}\n  {d.page_count} trang · thành phẩm {tw:.1f} × {th:.1f} mm · tràn lề {bl:.1f} mm · "
              f"phông còn lại: {len(fonts)} (0 = đã outline) · ảnh thấp nhất {ppi} ppi · màu ảnh: {', '.join(mau) or '-'} · "
              f"đường bế CutContour: {'có' if cut else 'THIẾU'}")
open(os.path.join(TOP, "4-KIEM-TRA-FILE.txt"), "w", encoding="utf-8").write("\n".join(kt) + "\n")

wb = Workbook(); ws = wb.active; ws.title = "Dat in decal"
hd = ["STT", "File in", "Sản phẩm", "Quy cách", "Dán lên", "Khổ thành phẩm (mm)", "Số mẫu decal / SP",
      "Bo góc", "Chất liệu đề xuất", "Gia công", "Số lượng / mẫu (anh điền)"]
ws.append(["BẢNG ĐẶT IN DECAL NHÃN – CÔNG TY TNHH NOBEN – 12/12/2026"]); ws.append([])
ws.append(hd)
for x in ds:
    chai = x["qc"] in ("1L", "500ml")
    ws.append([x["stt"], x["file"], x["ten"], x["qc"], x["dan"], f"{x['w']:g} × {x['h']:g}",
               "1 (nhãn quấn)" if chai else "2 (mặt trước + mặt sau)", f"R {R:g} mm",
               "Decal nhựa PP trắng sữa, keo dầu bám nhựa HDPE" if chai else "Decal nhựa PP trắng sữa, keo dầu bám màng nhôm/PET",
               "In 4 màu CMYK, cán màng mờ chống nước, bế theo đường CutContour", None])
th = Side(style="thin", color="999999")
for row in ws.iter_rows(min_row=3, max_row=ws.max_row):
    for c in row:
        c.border = Border(top=th, bottom=th, left=th, right=th); c.alignment = Alignment(vertical="center", wrap_text=True)
for c in ws[3]: c.font = Font(bold=True, color="FFFFFF"); c.fill = PatternFill("solid", fgColor="2F5E50")
for r in range(4, ws.max_row + 1): ws.cell(r, 11).fill = PatternFill("solid", fgColor="FFF2CC")
ws["A1"].font = Font(bold=True, size=14)
for col, wdt in zip("ABCDEFGHIJK", (6, 42, 18, 9, 34, 16, 16, 9, 34, 34, 16)): ws.column_dimensions[col].width = wdt
ws.append([]); ws.append(["Ghi chú: dán tay → in tờ; dán máy → in cuộn (báo nhà in lõi cuộn, chiều ra nhãn). Ô Số lô/NSX/HSD để trống, in phun sau."])
wb.save(os.path.join(TOP, "3-BANG-DAT-IN-DECAL.xlsx"))

# lưới xem nhanh: mặt trước mỗi decal, chia 5 cột, khoảng cách bậc φ (16/26 px)
TH = 260; G = 26; cells = []
fnt = ImageFont.truetype(FONT, 16) if FONT else ImageFont.load_default()
for x in ds:
    d = fitz.open(os.path.join(OUT, x["file"])); pg = d[0]
    pm = pg.get_pixmap(dpi=60, clip=pg.bleedbox); im = Image.frombytes("RGB", (pm.width, pm.height), pm.samples)
    im.thumbnail((TH * 1.618, TH)); cells.append((im, f"{x['stt']:02d} {x['ten']} {x['qc']} · {x['w']:g}×{x['h']:g} mm"))
cw = int(TH * 1.618); cols = 5; rows = (len(cells) + cols - 1) // cols
sheet = Image.new("RGB", (cols * (cw + G) + G, rows * (TH + 42 + G) + G + 42), "#f6f1e6")
dr = ImageDraw.Draw(sheet); dr.text((G, 12), "NOBEN – FILE IN DECAL 19 SP (12/12/2026) · đường hồng = đường bế", fill="#2f5e50", font=fnt)
for k, (im, t) in enumerate(cells):
    cx = G + (k % cols) * (cw + G); cy = 42 + G + (k // cols) * (TH + 42 + G)
    sheet.paste(im, (cx + (cw - im.width) // 2, cy + TH - im.height)); dr.text((cx, cy + TH + 10), t, fill="#222", font=fnt)
sheet.save(os.path.join(TOP, "00-LUOI-XEM-NHANH-DECAL.jpg"), quality=88)
print("gộp + kiểm tra + bảng đặt in + lưới: xong")
