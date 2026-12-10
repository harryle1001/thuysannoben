"""Căn khung ảnh vuông theo φ từ 2 bản dựng (thường + nền trong suốt cùng góc máy):
sản phẩm cao 1/√φ (78,6%) khung, rộng tối đa 1/φ^(1/3) (85,2%); khoảng trống trên : dưới = 38,2 : 61,8; giữa theo chiều ngang.
  python3 sang/khung_phi.py thuong.png alpha.png out.jpg [canh=2000]
"""
import sys
from PIL import Image
PHI = 1.61803
nor, alp, out = sys.argv[1:4]; S = int(sys.argv[4]) if len(sys.argv) > 4 else 2000
im = Image.open(nor).convert('RGB'); x0, y0, x1, y1 = Image.open(alp).split()[-1].point(lambda v: 255 if v > 24 else 0).getbbox()
w, h = x1 - x0, y1 - y0
k = min(S / PHI ** 0.5 / h, S / PHI ** (1 / 3) / w)          # pixel ra / pixel dựng
c = S / k                                                     # cạnh khung trên ảnh dựng
top = (c - h) / (1 + PHI)                                     # trên : dưới = 1 : φ
L, T = (x0 + x1) / 2 - c / 2, y0 - top
bg = im.getpixel((5, 5))
can = Image.new('RGB', (round(c), round(c)), bg); can.paste(im, (round(-L), round(-T)))
can.resize((S, S), Image.LANCZOS).save(out, quality=90, optimize=True, progressive=True)
