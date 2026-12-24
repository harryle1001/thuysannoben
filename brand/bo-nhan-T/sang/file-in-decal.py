"""File in DECAL nhãn Noben cho nhà in (12/12/2026, tối ưu màu 13/12).
  python3 sang/file-in-decal.py <ra>/1-FILE-IN              bản in (chữ outline)
  SUA=1 python3 sang/file-in-decal.py <ra>/2-FILE-SUA-DUOC  bản sửa được (chữ còn là chữ, layer, SVG)
Nguồn: sang/out-decal (dựng IN_DECAL=1, xem lam-decal.sh); NGUON=out-chuan để dùng bộ chuẩn.
Lấy nhãn vector đã dựng (sang/out-chuan: chai 1 L, chai 500 ml, in-tui/), làm mỗi SP 1 PDF:
- khổ thành phẩm thật, tràn lề 3 mm, dấu xén, TrimBox/BleedBox;
- đường bế (dieline) màu pha "CutContour" (overprint) trên layer riêng, bo góc;
- CMYK, chữ chuyển outline (Ghostscript), ảnh giữ nguyên độ phân giải.
Túi/bao: decal mặt trước + mặt sau dán giữa túi (bỏ dải xé/dải hàn của file in toàn túi),
  rộng = min(W(1 - 2/φ⁶), mặt dán / tỉ lệ), mặt dán = H - φ(dải xé + đáy), viền vàng trên/dưới bằng viền 2 bên (như ảnh sàn anh đã duyệt).
Cần: pymupdf, ghostscript (gs).
"""
import sys, os, json, subprocess, shutil, datetime
NGAY = datetime.date.today().strftime("%d/%m/%Y")
import fitz

PHI = 1.61803
MM = 72 / 25.4
B = 3.0            # tràn lề (mm)
SL = 10.0          # vùng dấu xén quanh tràn lề (mm) ≈ φ⁵ bậc thang 6-10-16
R = 3.0            # bo góc đường bế (mm)
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OC = os.path.join(HERE, os.environ.get("NGUON", "out-decal"))  # out-decal: bản dựng IN_DECAL=1 (không bóng mềm)
OUT = sys.argv[1]
TMP = os.path.join(OUT, "_tmp"); os.makedirs(TMP, exist_ok=True)
SUA = os.environ.get("SUA") == "1"  # bản sửa được: chữ còn là chữ, layer riêng, kèm SVG
LY = {}          # layer (OCG) của trang đang dựng; rỗng = bản in outline
CHI_TK = False   # chỉ dựng lớp thiết kế (để xuất SVG)
VUNG = []        # vùng dọc (pt) của phần nhãn trên mỗi trang decal túi: chữ ngoài vùng (dải xé) bỏ khỏi SVG

CHI = set(filter(None, os.environ.get("CHI", "").split(",")))  # CHI=slug1,slug2: chỉ dựng vài SP, giữ số thứ tự
DATA = json.load(open(os.path.join(ROOT, "nhan", "san-pham-son-ha.json"), encoding="utf-8"))["san_pham"]
KT = json.load(open(os.path.join(ROOT, "kich-thuoc.json"), encoding="utf-8"))
FONT = next((f for f in ("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "C:/Windows/Fonts/arial.ttf",
             "/System/Library/Fonts/Supplemental/Arial.ttf") if os.path.exists(f)), None)  # chữ có dấu ở vùng ghi chú
QC = {"1 lít": "1L", "500 ml": "500ml", "227 g": "227g", "500 g": "500g", "3 kg": "3kg", "5 kg": "5kg"}


def px(doc_page, x_mm, y_mm):
    """màu RGB (0-1) tại điểm (mm, gốc trên-trái của trang nguồn)"""
    cs = fitz.csCMYK if SUA else fitz.csRGB  # nguồn bản sửa được đã là CMYK: lấy đúng CMYK
    pm = doc_page.get_pixmap(dpi=72, colorspace=cs, clip=fitz.Rect(x_mm * MM, y_mm * MM, x_mm * MM + 1, y_mm * MM + 1))
    return tuple(c / 255 for c in pm.pixel(0, 0))


def khung(doc, w, h):
    """trang mới: thành phẩm w×h mm, tràn lề B, vùng dấu xén SL. Trả về page, rect thành phẩm (pt)."""
    pw, ph = w + 2 * (B + SL), h + 2 * (B + SL)
    pg = doc.new_page(width=pw * MM, height=ph * MM)
    trim = fitz.Rect((B + SL) * MM, (B + SL) * MM, (B + SL + w) * MM, (B + SL + h) * MM)
    return pg, trim


def dau_xen(pg, trim, chu):
    if CHI_TK: return
    oc = LY.get("xen", 0)
    reg = (1, 1, 1, 1)  # màu registration
    g = B * MM; L = (SL - 2) * MM
    for x in (trim.x0, trim.x1):
        for y0, y1 in ((trim.y0 - g - L, trim.y0 - g), (trim.y1 + g, trim.y1 + g + L)):
            pg.draw_line((x, y0), (x, y1), color=reg, width=0.25, oc=oc)
    for y in (trim.y0, trim.y1):
        for x0, x1 in ((trim.x0 - g - L, trim.x0 - g), (trim.x1 + g, trim.x1 + g + L)):
            pg.draw_line((x0, y), (x1, y), color=reg, width=0.25, oc=oc)
    pg.insert_text((trim.x0, trim.y1 + g + L + 1.5 * MM), chu, fontsize=6, color=(0, 0, 0, 1), oc=oc,
                   **({"fontfile": FONT, "fontname": "ghichu"} if FONT else {}))


def dat_chai(doc, src, w, h, chu):
    s = fitz.open(src)
    pg, trim = khung(doc, w, h)
    pg.show_pdf_page(trim + (-B * MM, -B * MM, B * MM, B * MM), s, 0, oc=LY.get("tk", 0))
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
        if not CHI_TK: pg.draw_rect(trim + (-B * MM, -B * MM, B * MM, B * MM), color=None, fill=nen, oc=LY.get("nen", 0))
        # thụt vùng cắt vào HT mm: bỏ sợi màu của dải xé/dải hàn và mép tràn lề nguồn dính ở rìa vùng cắt
        HT = 0.3; NG = B - 3 * HT
        clip = fitz.Rect((tx0 - NG * f) * MM, (ty0 + (SEAL + HT) * f) * MM, (tx1 + NG * f) * MM, (ty0 + (H - BOT - HT) * f) * MM)
        ah = CH * sc; y0 = (h - ah) / 2
        dst = fitz.Rect(trim.x0 - NG * sc * MM, trim.y0 + (y0 + HT * sc) * MM, trim.x1 + NG * sc * MM, trim.y0 + (y0 + ah - HT * sc) * MM)
        pg.show_pdf_page(dst, s, i, clip=clip, oc=LY.get("tk", 0)); VUNG.append((dst.y0, dst.y1))
        dau_xen(pg, trim, f"{chu} · decal mặt {mat}")
    return [(w, h), (w, h)]


def ghostscript(a, b):
    subprocess.run(["gs", "-q", "-dBATCH", "-dNOPAUSE", "-dSAFER", "-sDEVICE=pdfwrite", "-dCompatibilityLevel=1.6",
                    "-dNoOutputFonts", "-dMaxShadingBitmapSize=64000000", "-sColorConversionStrategy=CMYK", "-dProcessColorModel=/DeviceCMYK",
                    "-dAutoRotatePages=/None", "-dDownsampleColorImages=false", "-dDownsampleGrayImages=false",
                    "-dDownsampleMonoImages=false", "-dPDFSETTINGS=/prepress",
                    f"-sOutputFile={b}", "-c", JPEG_MAX, "-f", a], check=True)


# ảnh JPEG chất lượng cao nhất, không lấy mẫu thưa màu (không vỡ hạt, không lem quanh chữ)
JPEG_MAX = ("<< /ColorImageDict << /QFactor 0.05 /Blend 1 /HSamples [1 1 1 1] /VSamples [1 1 1 1] >>"
            " /GrayImageDict << /QFactor 0.05 /Blend 1 /HSamples [1 1 1 1] /VSamples [1 1 1 1] >> >> setdistillerparams")


def gs_giu_chu(a):
    """CMYK nhưng giữ chữ là chữ (phông nhúng), cho bản sửa được"""
    b = os.path.join(TMP, "src-" + os.path.basename(os.path.dirname(a)) + "-" + os.path.basename(a))
    if not os.path.exists(b):
        subprocess.run(["gs", "-q", "-dBATCH", "-dNOPAUSE", "-dSAFER", "-sDEVICE=pdfwrite", "-dCompatibilityLevel=1.6",
                        "-dMaxShadingBitmapSize=64000000", "-sColorConversionStrategy=CMYK", "-dProcessColorModel=/DeviceCMYK",
                        "-dAutoRotatePages=/None", "-dDownsampleColorImages=false", "-dDownsampleGrayImages=false",
                        "-dDownsampleMonoImages=false", "-dPDFSETTINGS=/prepress",
                        f"-sOutputFile={b}", "-c", JPEG_MAX, "-f", a], check=True)
    return b


def rr_path(x0, y0, x1, y1, r):
    """bo góc, toạ độ PDF (gốc dưới-trái)"""
    c = r * 0.5523
    return (f"{x0 + r:.3f} {y0:.3f} m {x1 - r:.3f} {y0:.3f} l {x1 - r + c:.3f} {y0:.3f} {x1:.3f} {y0 + r - c:.3f} {x1:.3f} {y0 + r:.3f} c "
            f"{x1:.3f} {y1 - r:.3f} l {x1:.3f} {y1 - r + c:.3f} {x1 - r + c:.3f} {y1:.3f} {x1 - r:.3f} {y1:.3f} c "
            f"{x0 + r:.3f} {y1:.3f} l {x0 + r - c:.3f} {y1:.3f} {x0:.3f} {y1 - r + c:.3f} {x0:.3f} {y1 - r:.3f} c "
            f"{x0:.3f} {y0 + r:.3f} l {x0:.3f} {y0 + r - c:.3f} {x0 + r - c:.3f} {y0:.3f} {x0 + r:.3f} {y0:.3f} c h S")


def chinh_mau(d):
    """chuẩn màu in trên mọi luồng vẽ (không đụng ảnh):
    - trắng / trắng ngà nhạt (C+M+Y ≤ 14%, K 0) → 0 0 0 0: trắng là trắng nền decal, không lấm chấm mực
      (nền kem mặt bên ~20% giữ nguyên);
    - đen pha 4 màu (K ≥ 60%, C/M/Y ≥ 45%) → K 100%: chữ nhỏ không lem viền do lệch bản."""
    import re
    def mau(m):
        c, m_, y, k = (float(v) for v in m.group(1).split()); op = m.group(2)
        if k == 0 and c + m_ + y <= 0.14: return f"0 0 0 0 {op}"  # trắng ngà của chữ/nét (≤ 14%) → trắng nguyên bản
        if k >= 0.6 and min(c, m_, y) >= 0.45: return f"0 0 0 1 {op}"
        return m.group(0)
    def xam(m):
        v = float(m.group(1)); v = 1.0 if v >= 0.97 else v
        return f"{v:g} {m.group(2)}"
    for x in range(1, d.xref_length()):
        if not d.xref_is_stream(x): continue
        o = d.xref_object(x)
        if "/Image" in o or "FontFile" in o or "/Length1" in o or "/FunctionType" in o: continue
        try: c = d.xref_stream(x)
        except Exception: continue
        if not c: continue
        t = c.decode("latin1")
        t2 = re.sub(r"(?<![\d.\-])((?:[\d.]+ ){3}[\d.]+) ([kK])(?=\s)", mau, t)
        t2 = re.sub(r"(?<![\d.\-])([\d.]+) ([gG])(?=\s)", xam, t2)
        if t2 != t: d.update_stream(x, t2.encode("latin1"))


def them_duong_be(path_in, path_out, sizes):
    d = fitz.open(path_in)
    chinh_mau(d)
    ocg = d.add_ocg("3 CutContour - duong be" if SUA else "CutContour - duong be", on=True)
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


def _mat(t):
    """chuỗi transform SVG (matrix/translate/scale) → (a, b, c, d, e, f)"""
    import re
    m = (1, 0, 0, 1, 0, 0)
    for k, v in re.findall(r"(\w+)\(([^)]*)\)", t or ""):
        n = [float(x) for x in re.split(r"[ ,]+", v.strip()) if x]
        if k == "matrix": q = tuple(n)
        elif k == "translate": q = (1, 0, 0, 1, n[0], n[1] if len(n) > 1 else 0)
        elif k == "scale": q = (n[0], 0, 0, n[1] if len(n) > 1 else n[0], 0, 0)
        else: raise ValueError(k)
        m = _nhan(m, q)
    return m


def _nhan(m, q):
    a, b, c, d, e, f = m; A, B_, C, D, E, F = q
    return (a * A + c * B_, b * A + d * B_, a * C + c * D, b * C + d * D, a * E + c * F + e, b * E + d * F + f)


PHONG = {  # tên phông nhúng → tên cài trong máy (kèm thư mục FONT/)
    "BeVietnamPro-Regular": ("'Be Vietnam Pro'", "400"), "BeVietnamPro-Medium": ("'Be Vietnam Pro Medium', 'Be Vietnam Pro'", "500"),
    "BeVietnamPro-SemiBold": ("'Be Vietnam Pro SemiBold', 'Be Vietnam Pro'", "600"), "BeVietnamPro-Bold": ("'Be Vietnam Pro'", "700"),
    "CormorantGaramond-Bold": ("'Cormorant Garamond'", "700"), "LiberationSerif-Bold": ("'Liberation Serif'", "700"),
    "DejaVu": ("'DejaVu Sans'", "400")}


def xuat_svg(pdf, p, qc, name, w, h):
    """SVG mỗi mặt: lớp 1 nền tràn lề · 2 thiết kế · 3 chữ (còn là chữ) · 4 đường bế · 5 dấu xén"""
    from lxml import etree
    NS = "http://www.w3.org/2000/svg"; IK = "http://www.inkscape.org/namespaces/inkscape"
    d = fitz.open(pdf); og = {v["name"]: k for k, v in d.get_ocgs().items()}
    tk = [x for n, x in og.items() if n.startswith("2")]
    for i, pg in enumerate(d):
        d.set_layer(-1, on=list(og.values())); full = pg.get_pixmap(dpi=72)
        d.set_layer(-1, on=tk, off=[x for x in og.values() if x not in tk])
        root = etree.fromstring(pg.get_svg_image(text_as_path=False).encode())
        W_, H_ = pg.rect.width, pg.rect.height
        root.set("width", f"{W_ / MM:.2f}mm"); root.set("height", f"{H_ / MM:.2f}mm"); root.set("viewBox", f"0 0 {W_:.3f} {H_:.3f}")
        lop = lambda id_, ten: etree.Element(f"{{{NS}}}g", {"id": id_, f"{{{IK}}}groupmode": "layer", f"{{{IK}}}label": ten}, nsmap={None: NS, "inkscape": IK})
        L1, L2, L3, L4, L5 = (lop("1-nen-tran-le", "1 Nen tran le"), lop("2-thiet-ke", "2 Thiet ke"), lop("3-chu", "3 Chu"),
                              lop("4-CutContour", "4 CutContour (duong be)"), lop("5-dau-xen", "5 Dau xen"))
        # chữ: gom ra lớp riêng, giữ đúng vị trí bằng ma trận cộng dồn
        skip = {f"{{{NS}}}{t}" for t in ("defs", "clipPath", "mask", "pattern", "symbol")}
        for t in list(root.iter(f"{{{NS}}}text")):
            anc = list(t.iterancestors())
            if any(a.tag in skip for a in anc): continue
            m = (1, 0, 0, 1, 0, 0)
            for a in reversed(anc[:-1]): m = _nhan(m, _mat(a.get("transform")))
            m = _nhan(m, _mat(t.get("transform")))
            ts = t.find(f"{{{NS}}}tspan")
            if VUNG and ts is not None:
                y_ = float((ts.get("y") or "0").split()[0]); x_ = float((ts.get("x") or "0").split()[0])
                yy = m[1] * x_ + m[3] * y_ + m[5]
                if not VUNG[i][0] <= yy <= VUNG[i][1]: t.getparent().remove(t); continue
            ff = (t.get("font-family") or "").split("+")[-1]
            for key, (fam, wt) in PHONG.items():
                if ff.startswith(key): t.set("font-family", fam); t.set("font-weight", wt); break
            if "Cormorant" in t.get("font-family"): t.set("style", "font-variant-numeric:lining-nums;font-feature-settings:'lnum'")
            t.getparent().remove(t); t.set("transform", "matrix(" + " ".join(f"{v:.6g}" for v in m) + ")"); L3.append(t)
        for c in list(root):
            if c.tag != f"{{{NS}}}defs": root.remove(c); L2.append(c)
        x0 = y0 = (B + SL) * MM; x1, y1 = x0 + w * MM, y0 + h * MM
        hexc = "#%02x%02x%02x" % full.pixel(int((SL + 0.6) * MM), int((SL + B + h / 2) * MM))[:3]
        etree.SubElement(L1, f"{{{NS}}}rect", x=f"{x0 - B * MM:.3f}", y=f"{y0 - B * MM:.3f}", width=f"{(w + 2 * B) * MM:.3f}",
                         height=f"{(h + 2 * B) * MM:.3f}", fill=hexc)
        etree.SubElement(L4, f"{{{NS}}}rect", id="CutContour", x=f"{x0:.3f}", y=f"{y0:.3f}", width=f"{w * MM:.3f}", height=f"{h * MM:.3f}",
                         rx=f"{R * MM:.3f}", fill="none", stroke="#ec008c", **{"stroke-width": "0.5"})
        g = B * MM; Lm = (SL - 2) * MM
        for x in (x0, x1):
            for a_, b_ in ((y0 - g - Lm, y0 - g), (y1 + g, y1 + g + Lm)):
                etree.SubElement(L5, f"{{{NS}}}line", x1=f"{x:.3f}", y1=f"{a_:.3f}", x2=f"{x:.3f}", y2=f"{b_:.3f}", stroke="#000", **{"stroke-width": "0.25"})
        for y in (y0, y1):
            for a_, b_ in ((x0 - g - Lm, x0 - g), (x1 + g, x1 + g + Lm)):
                etree.SubElement(L5, f"{{{NS}}}line", x1=f"{a_:.3f}", y1=f"{y:.3f}", x2=f"{b_:.3f}", y2=f"{y:.3f}", stroke="#000", **{"stroke-width": "0.25"})
        for L_ in (L1, L2, L3, L4, L5): root.append(L_)
        mat = "" if len(d) == 1 else ("_mat-truoc" if i == 0 else "_mat-sau")
        os.makedirs(os.path.join(OUT, "SVG"), exist_ok=True)
        open(os.path.join(OUT, "SVG", f"{name}_decal-{w:g}x{h:g}mm{mat}.svg"), "wb").write(etree.tostring(root, xml_declaration=True, encoding="utf-8"))


def dung(p, qc, ten, SRC):
    """dựng 1 sản phẩm vào PDF mới (có layer nếu SUA). Trả về doc, sizes, dan."""
    slug = p["slug"]
    doc = fitz.open()
    if SUA:
        LY.clear(); LY.update(nen=doc.add_ocg("1 Nen tran le"), tk=doc.add_ocg("2 Thiet ke va chu"), xen=doc.add_ocg("4 Dau xen"))
    VUNG.clear()
    if qc == "1L":
        sizes = dat_chai(doc, SRC(os.path.join(OC, f"{slug}.pdf")), 161.8, 100, f"{ten} {qc} · nhãn quấn chai 1 L · 161,8 × 100 mm · tràn lề 3 mm")
        dan = "Chai HDPE 1 L (Ø86 × 238 mm), quấn thân"
    elif qc == "500ml":
        sizes = dat_chai(doc, SRC(os.path.join(OC, "chai-500ml", f"{slug}.pdf")), 159.4, 80, f"{ten} {qc} · nhãn quấn chai 500 ml · 159,4 × 80 mm · tràn lề 3 mm")
        dan = "Chai HDPE 500 ml (Ø79 × 165 mm), quấn thân"
    else:
        W, H = KT["tui"][p["the_tich"]]
        sizes = dat_tui(doc, SRC(os.path.join(OC, "in-tui", f"tui-{W}x{H}mm", f"{slug}.pdf")), W, H, f"{ten} {qc}")
        dan = (f"Túi zip bạc {W} × {H} mm, dán giữa mặt dưới zip" if qc in ("227g", "500g")
               else f"Bao nhôm hàn nhiệt {W} × {H} mm, dán giữa thân")
    return doc, sizes, dan


SRC = gs_giu_chu if SUA else (lambda a: a)
ds = []
for n, p in enumerate(DATA, 1):
    if CHI and p["slug"] not in CHI: continue
    qc = QC[p["the_tich"]]; slug = p["slug"]
    ten = p["ten"]; name = f"{n:02d}-{slug.upper()}_{qc}"
    doc, sizes, dan = dung(p, qc, ten, SRC)
    w, h = sizes[0]
    fn = f"{name}_decal-{w:g}x{h:g}mm{'_SUA-DUOC' if SUA else ''}.pdf"
    a = os.path.join(TMP, "a.pdf"); b = os.path.join(TMP, "b.pdf")
    if SUA:
        os.makedirs(os.path.join(OUT, "PDF"), exist_ok=True)
        doc.save(a); them_duong_be(a, os.path.join(OUT, "PDF", fn), sizes)
        d2, _, _ = dung(p, qc, ten, lambda a: a)  # SVG từ nguồn RGB: trình duyệt/Corel hiển thị ảnh CMYK sai
        d2.save(b); them_duong_be(b, a, sizes); xuat_svg(a, p, qc, name, w, h)
    else:
        doc.save(a); ghostscript(a, b); them_duong_be(b, os.path.join(OUT, fn), sizes)
    ds.append(dict(stt=n, file=fn, ten=ten, qc=qc, dan=dan, w=w, h=h, mat=len(sizes)))
    print("ok", fn)
os.environ.get("KEEP") or shutil.rmtree(TMP)
if SUA:
    sys.exit(0)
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
if len(ds) > 1: gop.save(os.path.join(OUT, f"00-TAT-CA-DECAL-NOBEN-{len(ds)}SP.pdf"), garbage=3, deflate=True)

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
ws.append([f"BẢNG ĐẶT IN DECAL NHÃN – CÔNG TY TNHH NOBEN – {NGAY}"]); ws.append([])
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
dr = ImageDraw.Draw(sheet); dr.text((G, 12), f"NOBEN – FILE IN DECAL {len(ds)} SP ({NGAY}) · đường hồng = đường bế", fill="#2f5e50", font=fnt)
for k, (im, t) in enumerate(cells):
    cx = G + (k % cols) * (cw + G); cy = 42 + G + (k // cols) * (TH + 42 + G)
    sheet.paste(im, (cx + (cw - im.width) // 2, cy + TH - im.height)); dr.text((cx, cy + TH + 10), t, fill="#222", font=fnt)
sheet.save(os.path.join(TOP, "00-LUOI-XEM-NHANH-DECAL.jpg"), quality=88)
print("gộp + kiểm tra + bảng đặt in + lưới: xong")
