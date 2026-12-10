"""Texture túi bạc có decal ở giữa cho pouch3d.js (SILVER=1).
Alpha 255 = màng nhôm bạc, alpha 250 = decal giấy.
  python3 sang/tui_tex.py art.png w_cm h_cm out.png
"""
import sys
from PIL import Image, ImageDraw, ImageFilter

art, w, h, out = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
H = 3000; W = round(H * w / h)
BAC = (226, 229, 233)
tex = Image.new('RGBA', (W, H), BAC + (255,))
d = ImageDraw.Draw(tex)
# đường zip dưới mép hàn trên + vạch xé
zy = round(H * 0.115)
d.rectangle((0, zy, W, zy + round(H * 0.006)), fill=(176, 181, 187, 255))
d.rectangle((0, zy + round(H * 0.009), W, zy + round(H * 0.011)), fill=(222, 225, 229, 255))
# decal: bỏ dải xé trên/dưới của mẫu in, giữ khung nhãn
a = Image.open(art).convert('RGB')
aw, ah = a.size
a = a.crop((0, round(ah * 0.095), aw, round(ah * 0.955)))
# φ: decal chiếm 61,8% diện tích mặt túi (vùng dưới zip, trong mép hàn), đặt chính giữa vùng đó
PHI = 1.61803
fx0, fx1, fy0, fy1 = W * 0.035, W * 0.965, zy + H * 0.011, H * 0.97
dw = round(((fx1 - fx0) * (fy1 - fy0) / PHI * a.width / a.height) ** 0.5); dh = round(dw * a.height / a.width)
a = a.resize((dw, dh), Image.LANCZOS).convert('RGBA')
r = round(dw * 0.025)
m = Image.new('L', (dw, dh), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, dw - 1, dh - 1), r, fill=250)
a.putalpha(m)
x = (W - dw) // 2; y = round((fy0 + fy1) / 2 - dh / 2)
# bóng mép decal rất nhẹ trên màng bạc
sh = Image.new('RGBA', (W, H), (0, 0, 0, 0))
ImageDraw.Draw(sh).rounded_rectangle((x - 3, y + 2, x + dw + 3, y + dh + 6), r, fill=(120, 124, 130, 255))
sh = sh.filter(ImageFilter.GaussianBlur(6))
base = tex.copy(); base.alpha_composite(sh); base.putalpha(255)
base.paste(a, (x, y), a)  # paste with mask keeps decal alpha? no -> set below
px = base.load(); am = m.load()
for j in range(dh):
    for i in range(dw):
        if am[i, j]:
            p = px[x + i, y + j]; px[x + i, y + j] = (p[0], p[1], p[2], 250)
base.save(out)
print(out, base.size)
