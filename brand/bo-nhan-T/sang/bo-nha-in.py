# Bộ đưa nhà in đầy đủ cho bộ nhãn đã chốt (out-chuan/GUI-NHA-IN):
#   1-FILE-IN/            19 PDF in + file gộp (giữ nguyên, có TrimBox/BleedBox)
#   2-TO-DUYET-MAU.pdf    mỗi sản phẩm 1 tờ A4: hình nhãn, khổ, tỷ lệ, ô ký duyệt khách hàng / nhà in
#   3-BANG-DAT-IN.xlsx    bảng đặt in: khổ, số mặt, chất liệu & gia công đề xuất, số lượng để trống
#   4-KIEM-TRA-FILE.txt   kiểm tra kỹ thuật từng PDF (khổ, tràn lề, phông nhúng, hệ màu, ảnh)
#   00-DOC-TRUOC.txt      ghi chú gửi nhà in
# Chạy: uv run --with pypdf --with reportlab --with openpyxl python sang/bo-nha-in.py [thư mục ra]
import io, os, json, re, shutil, sys, datetime
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
from pypdf import PdfReader, PdfWriter, Transformation, PageObject
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, PatternFill, Border, Side

HERE = Path(__file__).resolve().parent
BO = HERE.parent
SRC = HERE / "out-chuan" / "GUI-NHA-IN"
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE / "out-chuan" / "BO-NHA-IN"
OUT.mkdir(parents=True, exist_ok=True)
MM = 72 / 25.4
PHI = 1.61803
XANH = (0x14 / 255, 0x47 / 255, 0x9a / 255)
data = json.loads((BO / "nhan" / "san-pham-son-ha.json").read_text(encoding="utf-8"))
SP = {s["slug"]: s for s in data["san_pham"]}
SX = data["san_xuat"]
KT = json.loads((BO / "kich-thuoc.json").read_text(encoding="utf-8"))
_W = r"C:\Windows\Fonts"
_F = (_W + r"\arial.ttf", _W + r"\arialbd.ttf") if os.path.exists(_W) else ("/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf", "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf")
pdfmetrics.registerFont(TTFont("A", _F[0]))
pdfmetrics.registerFont(TTFont("AB", _F[1]))
ANH = Path(os.environ.get("ANH_SP", "/mnt/project-files/anh-shopee-noben/SHOPEE-NOBEN"))  # ảnh sản phẩm thật đã chốt
ngay = datetime.date.today().strftime("%d/%m/%Y")

files = sorted(f for f in SRC.glob("[0-9][0-9]-*.pdf") if not f.name.startswith("00-"))
ds = []
for f in files:
    m = re.match(r"(\d\d)-(.+)-(chai-1lit|chai-500ml|tui)-([\d.]+)x([\d.]+)mm\.pdf$", f.name)
    so, ten, loai, w, h = m[1], m[2], m[3], float(m[4]), float(m[5])
    sp = SP[ten.lower()]
    r = PdfReader(f)
    qc = re.sub(r"^(Chai|Gói)\s*", "", sp["quy_cach"]).replace(" ", "").replace("lít", "L")  # 1L, 500ml, 227g, 3kg
    kieu = "chai" if loai.startswith("chai") else ("bao" if qc in ("3kg", "5kg") else "decal")  # anh chốt 10/12: túi dán decal, không in toàn thân
    thu = ANH / f"{so}-{ten}_{qc}" / kieu
    anh = [thu / f"{sp['slug']}_{qc}_{kieu}_{m}.jpg" for m in ("truoc", "sau")]
    ds.append(dict(file=f, so=so, ten=sp["ten"], slug=sp["slug"], loai=loai, w=w, h=h, trang=len(r.pages), sp=sp, r=r, qc=qc, kieu=kieu,
                   anh=[a for a in anh if a.exists()], ten_in=f"{so}-{ten}_{qc}.pdf"))

# 1) file in
d1 = OUT / "1-FILE-IN"; d1.mkdir(exist_ok=True)
shutil.copy2(SRC / "00-TAT-CA-NHAN-NOBEN.pdf", d1 / "00-TAT-CA-NHAN-NOBEN.pdf")
for x in ds: shutil.copy2(x["file"], d1 / x["ten_in"])  # tên file kèm quy cách; khổ chốt sau nên không ghi mm
# 1b) ảnh sản phẩm thật để nhà in nhận biết
d5 = OUT / "5-ANH-SAN-PHAM-THAT"; d5.mkdir(exist_ok=True)
for x in ds:
    for a in x["anh"]: shutil.copy2(a, d5 / f"{x['so']}-{a.name}")

# 2) tờ duyệt mẫu
def loai_vn(x):
    if x["kieu"] == "bao": return f"Decal dán bao nhôm {x['qc']} (bao hàn nhiệt, quai 3 lỗ)"
    return {"chai-1lit": "Nhãn quấn chai 1 lít", "chai-500ml": "Nhãn quấn chai 500 ml", "tui": f"Decal dán túi zip bạc {x['qc']}"}[x["loai"]]
out = PdfWriter()
AW, AH = A4
LE = 16 * MM  # lề theo thang φ
for x in ds:
    for i, p in enumerate(x["r"].pages):
        mw, mh = float(p.mediabox.width), float(p.mediabox.height)
        tb = p.trimbox
        vung_h = AH - 2 * LE - 68 * MM - 42 * MM
        cot_a = (AW - 2 * LE) / PHI ** 2 if x["anh"] else 0  # cột ảnh SP thật 38,2%
        vung_w = AW - 2 * LE - cot_a - (6 * MM if cot_a else 0)
        s = min(1.0, vung_w / mw, vung_h / mh)
        ox = AW - LE - vung_w + (vung_w - mw * s) / 2
        oy = LE + 42 * MM + (vung_h - mh * s) / 2
        trang = PageObject.create_blank_page(width=AW, height=AH)
        trang.merge_transformed_page(p, Transformation().scale(s).translate(ox, oy))
        b = io.BytesIO(); c = canvas.Canvas(b, pagesize=A4)
        # đầu trang
        c.setFillColorRGB(*XANH); c.rect(0, AH - 26 * MM, AW, 26 * MM, fill=1, stroke=0)
        c.setFillColorRGB(1, 1, 1); c.setFont("AB", 16); c.drawString(LE, AH - 12 * MM, "TỜ DUYỆT MẪU NHÃN – CÔNG TY TNHH NOBEN")
        c.setFont("A", 10); c.drawString(LE, AH - 19 * MM, f"Bản in thử nội bộ · {ngay} · không dùng để so màu (màu chuẩn theo bản in thử của nhà in)")
        c.setFillColorRGB(0.08, 0.13, 0.24)
        c.setFont("AB", 26); c.drawString(LE, AH - 40 * MM, f"{x['so']}. {x['ten']}")
        c.setFont("A", 10)
        dong = [f"{loai_vn(x)} · khổ tạm {x['w']:g} × {x['h']:g} mm (KÍCH THƯỚC CHỐT SAU) · tràn lề 3 mm",
                f"Trang {i + 1}/{x['trang']}" + (" (mặt trước)" if x["trang"] == 2 and i == 0 else " (mặt sau)" if x["trang"] == 2 else "") +
                f" · tỷ lệ in trên tờ này {s * 100:.0f}%" + (" (thu nhỏ — kích thước thật theo file in)" if s < 0.999 else " (kích thước thật)"),
                f"File in: 1-FILE-IN/{x['ten_in']}" + (f" · ảnh SP thật: 5-ANH-SAN-PHAM-THAT/" if x["anh"] else ""),
                f"Mã số: {x['sp']['ma_so']} · TCCS {x['sp']['tccs']} · Quy cách: {x['sp']['quy_cach']}"]
        for k, t in enumerate(dong): c.drawString(LE, AH - (48 + k * 5.2) * MM, t)
        # khung thành phẩm
        c.setStrokeColorRGB(0.85, 0, 0.55); c.setLineWidth(0.4); c.setDash(2, 2)
        c.rect(ox + float(tb.left) * s, oy + float(tb.bottom) * s, float(tb.width) * s, float(tb.height) * s)
        c.setDash()
        if x["anh"]:  # ảnh sản phẩm thật đã chốt, mặt tương ứng
            a = x["anh"][min(i, len(x["anh"]) - 1)]; ai = ImageReader(str(a)); iw, ih = ai.getSize(); k = min(cot_a / iw, vung_h / ih)
            ax, ay = LE, LE + 42 * MM + (vung_h - ih * k) / 2
            c.drawImage(ai, ax, ay, iw * k, ih * k)
            c.setFont("AB", 8); c.setFillColorRGB(0.08, 0.13, 0.24); c.drawString(ax, ay - 4 * MM, "Hình sản phẩm thật (để nhận biết)")
        c.setFont("A", 8); c.setFillColorRGB(0.85, 0, 0.55)
        c.drawString(ox, oy - 4 * MM, "Nét đứt hồng = đường xén thành phẩm (không in)")
        # ô ký duyệt
        c.setFillColorRGB(0.08, 0.13, 0.24); c.setStrokeColorRGB(0.6, 0.63, 0.7); c.setLineWidth(0.5)
        y0 = LE; hb = 32 * MM; bw = (AW - 2 * LE - 6 * MM) / 2
        for j, (tieu, muc) in enumerate([("KHÁCH HÀNG DUYỆT", ["□ Nội dung đúng hồ sơ", "□ Kích thước, khổ đúng", "□ Đồng ý in"]),
                                         ("NHÀ IN XÁC NHẬN", ["□ File in được, đủ tràn lề", "□ Đã gửi bản in thử màu", "□ Khuôn bế khớp khổ"])]):
            x0 = LE + j * (bw + 6 * MM)
            c.rect(x0, y0, bw, hb)
            c.setFont("AB", 10); c.drawString(x0 + 4 * MM, y0 + hb - 6 * MM, tieu)
            c.setFont("A", 9)
            for k, t in enumerate(muc): c.drawString(x0 + 4 * MM, y0 + hb - (12 + k * 5) * MM, t)
            c.drawString(x0 + bw * 0.55, y0 + hb - 12 * MM, "Ký tên:")
            c.drawString(x0 + bw * 0.55, y0 + 5 * MM, "Ngày: ……/……/……")
        c.save(); b.seek(0)
        trang.merge_page(PdfReader(b).pages[0])
        out.add_page(trang)
    out.add_outline_item(f"{x['so']}. {x['ten']}", len(out.pages) - x["trang"])
out.compress_identical_objects(remove_duplicates=True, remove_unreferenced=True)
with open(OUT / "2-TO-DUYET-MAU.pdf", "wb") as f: out.write(f)

# 3) bảng đặt in
wb = Workbook(); ws = wb.active; ws.title = "Dat in"
ws.append([f"BẢNG ĐẶT IN NHÃN – {SX['ten']} · {ngay}"])
ws.append([f"Liên hệ: {SX['dien_thoai']} · MST {SX['mst']} · {SX['dia_chi']}"])
ws.append([])
cot = ["STT", "Sản phẩm", "Mã số", "Loại", "Quy cách", "Khổ thành phẩm (mm)", "Tràn lề (mm)", "Số mặt in", "Kích thước bao bì thật (mm)",
       "Chất liệu đề xuất", "Gia công đề xuất", "File in", "Ảnh SP thật", "Số lượng", "Ghi chú"]
ws.append(cot)
for x in ds:
    if x["loai"].startswith("chai"):
        dk = KT["chai"]["chai1l" if x["loai"] == "chai-1lit" else "chai500"]
        bb = f"Chai Ø{dk[0]} × cao {dk[1]}"
        cl = "Decal nhựa PP/BOPP trắng (chống nước, chống dầu)"
        gc = "In 4 màu, cán màng bóng/mờ, bế cuộn"
        mat = "1 (nhãn quấn)"
    elif x["kieu"] in ("bao", "decal"):
        bb = f"{'Bao nhôm quai 3 lỗ' if x['kieu'] == 'bao' else 'Túi zip bạc'} {x['qc']} có sẵn (chốt sau)"
        cl = "Decal nhựa PP/BOPP (chống nước, chống dầu)"
        gc = "In 4 màu, cán màng, bế theo khổ chốt sau"
        mat = "2 (decal trước + sau)"
    else:
        bb = f"Túi {x['w']:g} × {x['h']:g}"
        cl = "Màng ghép PET/PE (hoặc PET/MPET/PE nếu cần chắn sáng, ẩm)"
        gc = "In ống đồng, ghép màng, làm túi (zip nếu có)"
        mat = "2 (trước + sau)"
    ws.append([int(x["so"]), x["ten"], x["sp"]["ma_so"], loai_vn(x), x["sp"]["quy_cach"], f"{x['w']:g} × {x['h']:g} (tạm, chốt sau)", 3, mat, bb, cl, gc,
               x["ten_in"], ", ".join(f"{x['so']}-{a.name}" for a in x["anh"]), "", "Ô Số lô / NSX / HSD để trống: in phun sau"])
ws.append([])
ws.append(["Chất liệu, gia công là đề xuất — nhà in xác nhận theo máy và báo giá. Điền cột Số lượng trước khi gửi."])
day = Side(style="thin", color="B0B6C3")
for row in ws.iter_rows(min_row=4, max_row=4 + len(ds)):
    for c in row:
        c.border = Border(top=day, bottom=day, left=day, right=day); c.alignment = Alignment(wrap_text=True, vertical="top")
for c in ws[4]:
    c.font = Font(bold=True, color="FFFFFF"); c.fill = PatternFill("solid", fgColor="14479A")
ws["A1"].font = Font(bold=True, size=16)
for i, w in enumerate([6, 20, 12, 30, 12, 22, 9, 12, 24, 34, 34, 30, 48, 11, 30], 1):
    ws.column_dimensions[chr(64 + i)].width = w
ws.freeze_panes = "C5"
wb.save(OUT / "3-BANG-DAT-IN.xlsx")

# 4) kiểm tra file
def kiem(f):
    r = PdfReader(f); dong = []; phong = {}; mau = set(); anh = []
    for i, p in enumerate(r.pages):
        tb, bb = p.trimbox, p.bleedbox
        dong.append(f"   trang {i + 1}: khổ {float(tb.width) / MM:.1f} × {float(tb.height) / MM:.1f} mm, tràn lề "
                    f"{(float(tb.left) - float(bb.left)) / MM:.1f} mm, trang PDF {float(p.mediabox.width) / MM:.1f} × {float(p.mediabox.height) / MM:.1f} mm")
        res = p.get("/Resources") or {}
        def duyet(res, sau=0):
            res = res.get_object() if hasattr(res, "get_object") else res
            for k, v in (res.get("/Font") or {}).items():
                fo = v.get_object(); ten = str(fo.get("/BaseFont", k))
                fd = fo.get("/FontDescriptor")
                if fd is None and "/DescendantFonts" in fo: fd = fo["/DescendantFonts"][0].get_object().get("/FontDescriptor")
                fd = fd.get_object() if fd is not None else {}
                phong[ten] = any(x in fd for x in ("/FontFile", "/FontFile2", "/FontFile3"))
            for k, v in (res.get("/XObject") or {}).items():
                xo = v.get_object()
                if xo.get("/Subtype") == "/Image":
                    cs = xo.get("/ColorSpace"); cs = cs.get_object() if hasattr(cs, "get_object") else cs
                    mau.add(str(cs[0] if isinstance(cs, list) else cs)); anh.append((xo.get("/Width"), xo.get("/Height")))
                elif xo.get("/Subtype") == "/Form" and sau < 4 and "/Resources" in xo: duyet(xo["/Resources"], sau + 1)
        duyet(res)
    thieu = [k for k, v in phong.items() if not v]
    return dong, phong, thieu, mau, anh
bao = [f"KIỂM TRA FILE IN – NHÃN NOBEN · {ngay}", ""]
loi = 0
for x in ds:
    dong, phong, thieu, mau, anh = kiem(x["file"])
    tb = x["r"].pages[0].trimbox
    lech = abs(float(tb.width) / MM - x["w"]) > 0.6 or abs(float(tb.height) / MM - x["h"]) > 0.6
    ok = not thieu and not lech
    loi += not ok
    bao.append(f"{'ĐẠT ' if ok else 'LỖI '} {x['file'].name}")
    bao += dong
    bao.append(f"   phông: {len(phong)} ({'nhúng đủ' if not thieu else 'CHƯA NHÚNG: ' + ', '.join(thieu)}) · ảnh: {len(anh)}"
               + (f" (lớn nhất {max(a[0] for a in anh)}×{max(a[1] for a in anh)} px)" if anh else "") + f" · hệ màu ảnh: {', '.join(sorted(mau)) or '—'}")
    if lech: bao.append(f"   khổ trong PDF lệch khổ ghi trên tên file ({x['w']:g} × {x['h']:g} mm)")
    if x["sp"]["ma_so"].startswith("["): bao.append("   THIẾU mã số tiếp nhận")
    bao.append("")
bao += [f"Tổng: {len(ds)} file, {loi} file lỗi.",
        "Lưu ý chung: màu trong file là RGB → nhà in chuyển CMYK theo máy và gửi bản in thử (proof) trước khi chạy số lượng.",
        "Mã vạch EAN-13: chưa có trong dữ liệu sản phẩm (trống cả 19 SP) → nhãn chưa in mã vạch.",
        "PRO ALGA NEW: dòng Mã số tiếp nhận ghi 09:2026/NOBEN (trùng số TCCS) theo yêu cầu công ty 08/12/2026; Danh mục 101 SP chưa có mã số Cục cấp (ghi chú KT CHẤT LƯỢNG)."]
(OUT / "4-KIEM-TRA-FILE.txt").write_text("\n".join(bao), encoding="utf-8")

# 00) đọc trước
doc = f"""BỘ FILE IN NHÃN – {SX['ten']} ({ngay})
Liên hệ: {SX['dien_thoai']}

TRONG BỘ NÀY
1-FILE-IN/          {len(ds)} file in (mỗi sản phẩm 1 file) + 00-TAT-CA-NHAN-NOBEN.pdf (tất cả trong 1 file).
2-TO-DUYET-MAU.pdf  Mỗi trang nhãn 1 tờ A4 có ô ký duyệt. In ra, khách hàng và nhà in ký trước khi chạy số lượng.
3-BANG-DAT-IN.xlsx  Khổ, số mặt in, chất liệu và gia công đề xuất cho từng sản phẩm. Điền cột Số lượng.
4-KIEM-TRA-FILE.txt Kết quả kiểm tra kỹ thuật từng file (khổ, tràn lề, phông, ảnh).
5-ANH-SAN-PHAM-THAT/ Hình sản phẩm thật (chai, túi, bao) mặt trước/sau để nhà in dễ nhận biết.
00-LUOI-XEM-NHANH.jpg Lưới xem nhanh: hình sản phẩm + nhãn.

KÍCH THƯỚC: CHỐT SAU. Khổ trong file là khổ tạm, chưa chạy in. Bên tôi gửi khổ chốt kèm file sửa sau.
Tên file có quy cách: 1L, 500ml (chai) · 227g, 500g (túi zip bạc dán decal) · 3kg, 5kg (bao nhôm dán decal).

THÔNG SỐ FILE
- Khổ thành phẩm ghi trong tên file (rộng × cao, mm). Tràn lề 3 mm mỗi cạnh. TrimBox/BleedBox đã đặt trong PDF.
- Nhãn chai 1 lít 161,8 × 100 mm (chai Ø{KT['chai']['chai1l'][0]} × {KT['chai']['chai1l'][1]} mm); nhãn chai 500 ml 159,4 × 80 mm (chai Ø{KT['chai']['chai500'][0]} × {KT['chai']['chai500'][1]} mm).
- Túi/bao: trang 1 decal mặt trước, trang 2 decal mặt sau (khổ trong file là tạm, kích thước chốt sau).
- Chữ và hình vector, phông đã nhúng; nền vân giấy là ảnh 600 dpi.
- Màu: RGB. Nhờ nhà in chuyển CMYK theo máy, gửi bản in thử màu (proof) để duyệt.
- Ô "Số lô / NSX / HSD" để trống: in phun hoặc đóng dấu sau.

NHỜ NHÀ IN
1. Gửi bản vẽ khuôn bế thật của chai/túi nếu khác khổ trên, bên tôi chỉnh file.
2. Báo giá theo chất liệu đề xuất trong bảng đặt in (hoặc đề xuất chất liệu khác phù hợp hàng thủy sản: chống nước, chống dầu).
3. Gửi bản in thử màu trước khi in số lượng.
"""
(OUT / "00-DOC-TRUOC.txt").write_text(doc, encoding="utf-8")
# 00) lưới xem nhanh: ảnh SP thật + nhãn
from PIL import Image as PI, ImageDraw as PD, ImageFont as PF
o = 400; cot = 5; hang = -(-len(ds) // cot); lu = PI.new("RGB", (cot * o, hang * (o + 26)), "white"); dr = PD.Draw(lu)
try: ft = PF.truetype(_F[1], 16)
except Exception: ft = PF.load_default()
for n, x in enumerate(ds):
    gx, gy = (n % cot) * o, (n // cot) * (o + 26)
    if x["anh"]:
        im = PI.open(x["anh"][0]).convert("RGB"); im.thumbnail((o, o)); lu.paste(im, (gx + (o - im.width) // 2, gy))
    dr.text((gx + 6, gy + o + 4), f"{x['so']} {x['ten']} {x['qc']}", fill=(20, 33, 61), font=ft)
lu.save(OUT / "00-LUOI-XEM-NHANH.jpg", quality=86)
print(f"xong: {OUT} | {len(ds)} SP | tờ duyệt {len(out.pages)} trang | file lỗi {loi}")
