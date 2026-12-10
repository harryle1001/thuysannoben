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
# mép túi thật là đường cong êm: khớp đa thức bậc 2 (bỏ 10% trên/dưới) để viền in không lượn sóng
ra = np.array(rows, float); n = len(ra); sel = slice(int(n * 0.1), int(n * 0.9))
le = np.polyval(np.polyfit(ra[sel], le[sel], 2), ra); ri = np.polyval(np.polyfit(ra[sel], ri[sel], 2), ra)
mk[:] = 0
# bo tròn 4 góc túi (anh dặn 10/12): bán kính ~ 1/φ^5 bề rộng túi
R0 = (ri.mean() - le.mean()) / PHI ** 5; t0, t1 = rows[6], rows[-5]
for y, l, r in zip(rows[6:-4], le[6:-4], ri[6:-4]):
    dy = min(y - t0, t1 - y)
    ins = R0 - np.sqrt(max(0, R0 ** 2 - (R0 - dy) ** 2)) if dy < R0 else 0
    mk[y, int(l + 3 + ins):int(r - 3 - ins)] = 255
mk = np.asarray(Image.fromarray(mk).filter(ImageFilter.GaussianBlur(1.6))).astype(np.float32) / 255
# hình in bám đúng dáng túi: mỗi hàng trải từ mép trái tới mép phải thật của túi; trên/dưới theo đỉnh/đáy túi
art = np.asarray(Image.open(a.art).convert('RGB')).astype(np.float32)
art = art[:int(art.shape[0] * 0.963)]  # bỏ dải màu đậm ở đáy file in (anh dặn 10/12)
AH, AW = art.shape[:2]
r0, r1 = rows[6], rows[-5]
out = np.zeros_like(can)
for y, l, r in zip(rows[6:-4], le[6:-4], ri[6:-4]):
    xs = np.arange(int(l), int(r) + 1)
    u = (xs - l) / max(1, r - l); v = (y - r0) / (r1 - r0)
    out[y, xs] = art[min(AH - 1, int(v * AH)), np.clip((u * AW).astype(int), 0, AW - 1)]
# bóng sáng của túi thật nhân lên hình in: làm mềm cho bớt nhăn (anh dặn 10/12)
# bề mặt gần phẳng (anh dặn 10/12 "vẫn nhăn"): chỉ giữ ánh sáng chung rất mềm + mép phồng nhẹ
lum = np.asarray(Image.fromarray(can.clip(0, 255).astype(np.uint8)).convert('L').filter(ImageFilter.GaussianBlur(60))).astype(np.float32)
ref = np.percentile(lum[mk > 0.5], 70)
sh = np.clip(lum / ref, 0.6, 1.2) ** 0.4
eg = np.asarray(Image.fromarray((mk * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(26))).astype(np.float32) / 255
sh = (sh * (0.8 + 0.2 * eg))[..., None]
out = out * sh
can = can * (1 - mk[..., None]) + out * mk[..., None]
Image.fromarray(can.clip(0, 255).astype(np.uint8)).save(a.out, quality=92, optimize=True, progressive=True)
print(a.out)
