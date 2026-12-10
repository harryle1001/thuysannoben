"""Tách nền xám studio khỏi ảnh SP (túi in toàn thân, chai ảnh thật) -> PNG trong suốt để ghép banner.
python3 sang/tach_nen.py in.jpg out.png [nguong]"""
import sys, numpy as np
from PIL import Image, ImageFilter
im = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float); H, W, _ = im.shape
th = float(sys.argv[3]) if len(sys.argv) > 3 else 22
day = int(sys.argv[4]) if len(sys.argv) > 4 else 0  # đáy SP đã biết (px), ảnh chai thật = 1888
L = im[:, :60].mean(1); R = im[:, -60:].mean(1); t = np.linspace(0, 1, W)[None, :, None]
d = np.abs(im - (L[:, None] * (1 - t) + R[:, None] * t)).max(2)
m = np.asarray(Image.fromarray(((d > th) * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(9))) > 0
# SP đối xứng: lấy mép trái (phía được chiếu sáng, tương phản rõ) rồi lật qua trục giữa -> bỏ được bóng đổ bên phải
le = np.full(H, -1); ri = np.full(H, -1)
for y in range(H):
    xs = np.where(m[y])[0]
    if len(xs) > 8: le[y], ri[y] = xs.min(), xs.max()
ok = le >= 0; ys = np.where(ok)[0]; band = ys[(ys > ys.min() + (ys.max() - ys.min()) * 0.3) & (ys < ys.min() + (ys.max() - ys.min()) * 0.6)]
cx = np.median((le[band] + ri[band]) / 2)
if day:  # chai: lấp chỗ mép mờ bằng nội suy, cắt đúng đáy chai (bỏ bóng sàn)
    hw = cx - le; body = np.median(hw[band]); y60 = ys.min() + (day - ys.min()) * 0.6
    ys = ys[(ys <= day) & ((ys < y60) | (hw[ys] >= 0.85 * body))]; yy = np.arange(ys.min(), day + 1); le = np.interp(yy, ys, le[ys]).round().astype(int); ys = yy
    y80 = ys.min() + (day - ys.min()) * 0.8; le = np.where(ys > y80, np.minimum(le, cx - body), le)  # thân dưới thẳng như thân giữa
    rr = (day - ys.min()) * 0.03  # bo tròn góc đáy chai
    dyb = np.clip(rr - (day - ys), 0, None); le = le + (rr - np.sqrt(np.clip(rr ** 2 - dyb ** 2, 0, None)))
    lef = dict(zip(ys, le)); last = day
else:
    lef = {y: le[y] for y in ys}; wid = np.where(ok, 2 * (cx - le), 0); last = np.where(wid > wid.max() * 0.6)[0].max()
out = np.zeros_like(m)
for y in ys:
    if y <= last + 1: out[y, int(lef[y]):int(round(2 * cx - lef[y])) + 1] = 1
a = Image.fromarray((out * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
o = Image.fromarray(im.astype(np.uint8)); o.putalpha(a); o.crop(a.getbbox()).save(sys.argv[2])
