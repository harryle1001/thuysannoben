"""Xuất bộ nhãn dạng CHỈNH SỬA ĐƯỢC từ thư mục gửi nhà in.
uv run --with pymupdf python sang/xuat-chinh-sua.py <GUI-NHA-IN> <thu-muc-ra> <thu-muc-font>
- SVG/: mỗi trang một file SVG, chữ là chữ thật (sửa được), mở bằng Illustrator / CorelDRAW / Inkscape / Figma.
- PDF/: bản PDF vector, chữ thật — mở thẳng bằng Illustrator để sửa.
- FONT/: font đầy đủ (cài trước khi mở).
"""
import sys, re, glob, os, shutil
import fitz

src, out, fontdir = sys.argv[1:4]
MM = 25.4 / 72
FONTS = {  # (family PyMuPDF, bold) -> (PostScript, family, weight)
    ('Be Vietnam Pro', False): ('BeVietnamPro-Regular', 'Be Vietnam Pro', 400),
    ('Be Vietnam Pro', True): ('BeVietnamPro-Bold', 'Be Vietnam Pro', 700),
    ('Be Vietnam Pro Medium', False): ('BeVietnamPro-Medium', 'Be Vietnam Pro Medium', 500),
    ('Be Vietnam Pro SemiBold', True): ('BeVietnamPro-SemiBold', 'Be Vietnam Pro SemiBold', 600),
    ('Cormorant Garamond', True): ('CormorantGaramond-Bold', 'Cormorant Garamond', 700),
}
seen = set()


def fix_font(m):
    fam, bold = m.group(1), bool(m.group(2))
    k = FONTS.get((fam, bold))
    if not k:
        seen.add((fam, bold))
        return m.group(0)
    ps, f2, w = k
    return f'font-family="{ps}, \'{f2}\'" font-weight="{w}"'


for d in ('SVG', 'PDF', 'FONT'):
    os.makedirs(os.path.join(out, d), exist_ok=True)
n = 0
for pdf in sorted(glob.glob(os.path.join(src, '[0-9][0-9]-*.pdf'))):
    base = os.path.splitext(os.path.basename(pdf))[0]
    if base.startswith('00-'):  # file gộp: chỉ chép PDF, không tách SVG (trùng)
        shutil.copy2(pdf, os.path.join(out, 'PDF'))
        continue
    doc = fitz.open(pdf)
    for i, p in enumerate(doc):
        s = p.get_svg_image(text_as_path=False)
        s = re.sub(r'font-family="([^"]+)"( font-weight="bold")?', fix_font, s)
        w, h = p.rect.width, p.rect.height
        s = re.sub(r'<svg ([^>]*?)width="[^"]*" height="[^"]*"',
                   lambda m: f'<svg {m.group(1)}width="{w*MM:.2f}mm" height="{h*MM:.2f}mm"', s, count=1)
        tb = p.trimbox if p.trimbox != p.mediabox else None
        if tb:  # khung thành phẩm: lớp riêng (đường cắt), xoá/ẩn trước khi in
            x, y = tb.x0 - p.mediabox.x0, p.mediabox.y1 - tb.y1
            guide = (f'<g id="DUONG-CAT-thanh-pham">'
                     f'<rect x="{x:.3f}" y="{y:.3f}" width="{tb.width:.3f}" height="{tb.height:.3f}" '
                     f'fill="none" stroke="#ff00ff" stroke-width="0.3" stroke-dasharray="2 2"/></g>')
            s = s.replace('</svg>', guide + '</svg>')
        if len(doc) == 1:
            suf = ''
        elif len(doc) == 2:
            suf = '-mat-truoc' if i == 0 else '-mat-sau'
        else:
            suf = f'-trang{i + 1}'
        open(os.path.join(out, 'SVG', f'{base}{suf}.svg'), 'w', encoding='utf-8').write(s)
        n += 1
    shutil.copy2(pdf, os.path.join(out, 'PDF'))
for f in glob.glob(os.path.join(fontdir, '*')):
    shutil.copy2(f, os.path.join(out, 'FONT'))
print('svg', n, 'font la:', seen)
