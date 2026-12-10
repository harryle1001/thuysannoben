"""In phủ toàn thân túi (full-print) lên ẢNH THẬT túi trơn: giữ bóng sáng, zip, mép hàn của ảnh.
  python3 sang/in_toan_tui.py anh_tui.png art.png out.jpg --tui x0,y0,x1,y1
Khung vuông 2000 px, túi cao ~91% khung (1 - 1/φ^5), trên:dưới = 1:φ.
"""
import argparse
import numpy as np
from PIL import Image, ImageFilter
PHI = 1.61803
ap = argparse.ArgumentParser(); ap.add_argument('anh'); ap.add_argument('art'); ap.add_argument('out')
ap.add_argument('--tui'); ap.add_argument('--S', type=int, default=2000)
a = ap.parse_args()
T = [int(v) for v in a.tui.split(',')]
src = Image.open(a.anh).convert('RGB')
th = T[3] - T[1]; c = th / (1 - 1 / PHI ** 5)
L = (T[0] + T[2]) / 2 - c / 2; Tp = T[1] - (c - th) / (1 + PHI)
k = a.S / c
big = np.asarray(src.resize((round(src.width * k), round(src.height * k)), Image.LANCZOS)).astype(np.float32)
pad = a.S
big = np.pad(big, ((pad, pad), (pad, pad), (0, 0)), mode='edge')
ox, oy = round(L * k) + pad, round(Tp * k) + pad
can = big[oy:oy + a.S, ox:ox + a.S].copy()
x0, y0, x1, y1 = [round((v - (L if i % 2 == 0 else Tp)) * k) for i, v in enumerate(T)]
# nền không túi: nội suy ngang theo hàng -> tách bóng túi
lx, rx = x0 - 40, x1 + 40
t = np.linspace(0, 1, rx - lx)[None, :, None]
bg = can[:, lx - 1:lx] * (1 - t) + can[:, rx:rx + 1] * t
d = np.abs(can[:, lx:rx] - bg).max(2)
mk = np.zeros(can.shape[:2], np.uint8)
for y in range(y0 - 10, y1 + 10):
    xs = np.where(d[y] > 6)[0]
    if len(xs) > 1: mk[y, lx + xs[0]:lx + xs[-1] + 1] = 255
# mép trơn: mỗi hàng lấy mép trái/phải rồi làm mượt theo chiều dọc (bỏ răng cưa)
rows = [y for y in range(mk.shape[0]) if mk[y].any()]
le = np.array([np.argmax(mk[y] > 0) for y in rows], float); ri = np.array([mk.shape[1] - np.argmax(mk[y][::-1] > 0) for y in rows], float)
def median_filter(x, n):
    p = np.pad(x, n // 2, mode='edge'); return np.array([np.median(p[i:i + n]) for i in range(len(x))])
def uniform_filter1d(x, n):
    p = np.pad(x, n // 2, mode='edge'); return np.convolve(p, np.ones(n) / n, 'valid')[:len(x)]
le = uniform_filter1d(median_filter(le, 31), 15); ri = uniform_filter1d(median_filter(ri, 31), 15)
mk[:] = 0
for y, l, r in zip(rows[6:-4], le[6:-4], ri[6:-4]): mk[y, int(l) + 3:int(r) - 3] = 255
mk = np.asarray(Image.fromarray(mk).filter(ImageFilter.GaussianBlur(1.6))).astype(np.float32) / 255
# hình in: phủ khung túi, thu hẹp nhẹ về đáy theo bụng túi
art = Image.open(a.art).convert('RGB')
W, H = x1 - x0, y1 - y0
art = np.asarray(art.resize((W, H), Image.LANCZOS)).astype(np.float32)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
v = yy / H; sv = 1 - 0.03 * v ** 3
u = 0.5 + (xx - W / 2) / (W * sv)
ui = np.clip(u * W, 0, W - 1).astype(int)
art = art[yy.astype(int), ui]
# bóng sáng của túi thật nhân lên hình in (mềm nhẹ), giữ ánh kim ở chỗ sáng
lum = np.asarray(Image.fromarray(can.clip(0, 255).astype(np.uint8)).convert('L').filter(ImageFilter.GaussianBlur(2))).astype(np.float32)
reg = lum[y0:y1, x0:x1]; m = mk[y0:y1, x0:x1]
ref = np.percentile(reg[m > 0.5], 70)
sh = np.clip(reg / ref, 0.35, 1.35)[..., None]
out = art * sh ** 0.75 + np.clip(sh - 1.08, 0, None) * 110
sub = can[y0:y1, x0:x1]
can[y0:y1, x0:x1] = sub * (1 - m[..., None]) + out * m[..., None]
Image.fromarray(can.clip(0, 255).astype(np.uint8)).save(a.out, quality=92, optimize=True, progressive=True)
print(a.out)
