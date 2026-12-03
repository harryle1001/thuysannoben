# Bảng giá NET 19 sản phẩm Sơn Hà (Noben): giá lấy theo sản phẩm Thủy Sản Tím cùng nguyên liệu (gia-noi-bo.json),
# sản phẩm không có bản Tím trùng thì lấy bảng giá net Noben nhượng (catalog/gia.json). File nội bộ, không đưa lên git.
import json, sys
sys.stdout.reconfigure(encoding="utf-8")
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, PatternFill, Border, Side
from openpyxl.utils import get_column_letter
sp = json.load(open("nhan/san-pham-son-ha.json", encoding="utf-8"))["san_pham"]
tim = {p["slug"]: p for p in json.load(open("../../../Thuysantim/nhan/san-pham.json", encoding="utf-8"))["san_pham"]}
gia_tim = json.load(open("../../../Thuysantim/nhan/gia-noi-bo.json", encoding="utf-8"))["gia_net"]
gia_nb = json.load(open("catalog/gia.json", encoding="utf-8"))
# slug Noben → (slug Tím cùng nguyên liệu, ghi chú)
MAP = {
 "super-aqua-80": ("ben-bkc", ""), "vh-glubenco-pro": ("aqua-squick", "Tím 15% · Noben 20% Glutaraldehyde"),
 "ben-iq": ("vh-dio-99", ""), "de-zoo": ("ben-copper-500", ""), "pro-alga-new": ("super-cut-alga", ""),
 "edta-99": ("edta-99", ""), "bacpower": ("clear-12h", ""), "prawnzyme": ("rovazyme", ""),
 "super-yucca": ("vh-yucca-c", "Tím 3% · Noben 2% Saponin"), "bio-premix": ("mix-79", ""), "kia-c-tat": ("vita-c-tat-new", ""),
 "pro-aq": ("nb-biobest", ""), "prozym": ("prozym", ""), "aqua-biotic": ("biotic-99", "Tím 1×10⁹ · Noben 2×10⁹ cfu/lít"),
 "aminovit": ("amin-care", ""), "hepaliver-fs": ("liver-max", ""), "hepaplus": ("vh-liver-pro", ""),
 "premix-ora": (None, "Không có SP Tím cùng nguyên liệu → giá net Noben nhượng"), "mega-cid-new": ("davi-cid-liquid", ""),
}
wb = Workbook(); ws = wb.active; ws.title = "Giá NET"
GOLD, INK, CREAM = "C9962A", "25231D", "F6F1E6"
thin = Side(style="thin", color="D9CFB8")
ws["A1"] = "BẢNG GIÁ NET – 19 SẢN PHẨM NOBEN (DANH MỤC SƠN HÀ)"; ws["A1"].font = Font(bold=True, size=16, color=INK)
ws["A2"] = "Giá NET công ty giao (đồng, chưa gồm VAT nếu có). Giá lấy theo sản phẩm Thủy Sản Tím cùng nguyên liệu; cập nhật 03/12/2026 · TÀI LIỆU NỘI BỘ"
ws["A2"].font = Font(italic=True, size=10, color="6B6252")
head = ["STT", "Sản phẩm", "Nhóm", "Quy cách", "Số / thùng", "Giá NET (đ / đơn vị)", "Giá NET (đ / thùng)", "Giá theo SP Tím", "Ghi chú"]
ws.append([]); ws.append(head); hr = ws.max_row
for c in ws[hr]:
    c.font = Font(bold=True, color="FFFFFF"); c.fill = PatternFill("solid", fgColor=GOLD); c.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
NHOM = {"moi-truong": "Xử lý môi trường", "thuc-an": "Thức ăn bổ sung"}
thieu = []
for i, p in enumerate(sp, 1):
    s = p["slug"]; ts, note = MAP[s]
    if ts and ts in gia_tim: gia, nguon = gia_tim[ts], tim[ts]["ten"]
    elif s in gia_nb: gia, nguon = gia_nb[s][0], "—"
    else: gia, nguon = None, "—"; thieu.append(p["ten"])
    thung = tim[ts].get("so_moi_thung") if ts and ts in tim else None
    ws.append([i, p["ten"], NHOM.get(p["nhom"], ""), p["quy_cach"], thung, gia, None, nguon, note])
    r = ws.max_row
    ws.cell(r, 7).value = f"=IF(AND(ISNUMBER(E{r}),ISNUMBER(F{r})),E{r}*F{r},\"\")"
    for c in ws[r]:
        c.border = Border(top=thin, bottom=thin, left=thin, right=thin); c.alignment = Alignment(vertical="center", wrap_text=True)
        if i % 2 == 0: c.fill = PatternFill("solid", fgColor=CREAM)
    ws.cell(r, 2).font = Font(bold=True, color=INK)
    for col in (6, 7): ws.cell(r, col).number_format = '#,##0" đ"'
    for col in (1, 5): ws.cell(r, col).alignment = Alignment(horizontal="center", vertical="center")
for col, w in zip("ABCDEFGHI", [6, 20, 18, 13, 10, 18, 18, 18, 34]): ws.column_dimensions[col].width = w
ws.row_dimensions[hr].height = 32; ws.freeze_panes = ws.cell(hr + 1, 1)
ws.page_setup.orientation = "landscape"; ws.page_setup.fitToWidth = 1; ws.sheet_properties.pageSetUpPr.fitToPage = True
out = "sang/out-chuan/BANG-GIA-NET-NOBEN-19SP.xlsx"; wb.save(out)
print("ok", out, "| thiếu giá:", thieu or "không")
