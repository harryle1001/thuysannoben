"""Bao nhôm hàn nhiệt có dải quai 3 lỗ (không zip), dáng theo ảnh anh gửi 10/12 (IMG_4809), dán decal nhãn Noben phủ giữa thân.
python3 sang/bao_quai.py anh_bao.jpg nhan.png out.jpg [--vang]
φ: bao chiếm 1-1/φ⁵ (~91%) chiều cao khung, lề trên:dưới 1:φ; decal gần kín thân bao, canh giữa, lề đều 1/φ⁶."""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
PHI = 1.61803; S = 2000
src, art_p, out = sys.argv[1:4]; VANG = '--vang' in sys.argv
im = Image.open(src).convert('RGB'); A = np.asarray(im).astype(np.float32)
# 1. khuôn bao (đo trên ảnh 2016x1512), lỗ quai
poly = [(540, 90), (1268, 74), (1396, 78), (1398, 300), (1393, 1300), (1380, 1308), (560, 1310), (547, 1295), (548, 300), (538, 290)]
mk = Image.new('L', im.size, 0); d = ImageDraw.Draw(mk); d.polygon(poly, fill=255)
for cx, cy in [(878, 196), (993, 229), (1105, 191)]: d.ellipse((cx - 37, cy - 37, cx + 37, cy + 37), fill=0)
mk = mk.filter(ImageFilter.GaussianBlur(1.5))
# 2. xóa nhãn cũ: nội suy ngang qua vùng nhãn cũ rồi lấy bóng sáng mờ để làm độ sáng dưới decal
L0, T0, R0, B0 = 690, 430, 1245, 1124
bag = A.copy()
for y in range(T0, B0):
    l, r = A[y, L0 - 12:L0 - 4].mean(0), A[y, R0 + 4:R0 + 12].mean(0)
    t = np.linspace(0, 1, R0 - L0)[:, None]; bag[y, L0:R0] = l * (1 - t) + r * t
lum = np.asarray(Image.fromarray(bag.clip(0, 255).astype(np.uint8)).convert('L').filter(ImageFilter.GaussianBlur(45))).astype(np.float32)
# 3. decal: nhãn mặt (bỏ dải xé, bù viền trên/dưới bằng viền 2 bên)
art = Image.open(art_p).convert('RGB'); aw, ah = art.size; Aa = np.asarray(art).astype(int)
c0 = Aa[ah // 2, 8]; dif = lambda v: np.abs(v - c0).sum(-1) > 40
col = np.where(~dif(Aa[:, 8]))[0]; y0, y1 = col.min() + 2, col.max() - 1
sm = int(np.argmax(dif(Aa[ah // 2, 8:]))) + 8; inn = np.where(dif(Aa[y0:y1, sm + 10]))[0]; tm, bm = inn.min(), (y1 - y0) - inn.max()
fill = np.array(c0, np.uint8); Aa = Aa[y0:y1].astype(np.uint8)
Aa = np.concatenate([np.tile(fill, (max(0, sm - tm), aw, 1)), Aa, np.tile(fill, (max(0, sm - bm), aw, 1))], 0)
art = Image.fromarray(Aa); aw, ah = art.size
# decal gần kín thân bao (anh chốt 10/12): canh giữa thân, chừa lề đều 1/φ⁶ bề rộng thân, không chạm mép hàn, không đè dải quai
BX0, BY0, BX1, BY1 = 600, 335, 1370, 1265  # thân bao trong mép hàn, dưới dải quai
mg = (BX1 - BX0) / PHI ** 6; fw, fh = BX1 - BX0 - 2 * mg, BY1 - BY0 - 2 * mg
k = min(fw / aw, fh / ah); dw, dh = round(aw * k), round(ah * k)
dx, dy = round((BX0 + BX1) / 2 - dw / 2), round((BY0 + BY1) / 2 - dh / 2)
dec = np.asarray(art.resize((dw, dh), Image.LANCZOS)).astype(np.float32)
# bóng sáng + nếp nhăn thật của ảnh phủ lên nhãn (như túi zip): lấy độ sáng ảnh gốc, chữ nhãn cũ được lấp bằng vùng sáng quanh
Lg = A.mean(2); sat = A.max(2) - A.min(2); txt = np.zeros_like(Lg, bool)  # chữ/hình nhãn cũ (không phải giấy trắng)
txt[T0:B0, L0:R0] = (Lg[T0:B0, L0:R0] < 222) | (sat[T0:B0, L0:R0] > 18)
txt = np.asarray(Image.fromarray((txt * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(15))) > 0
w = (~txt).astype(np.float32)
def _box(a, r, ax):
    a = np.moveaxis(a, ax, 0); p = np.concatenate([np.repeat(a[:1], r + 1, 0), a, np.repeat(a[-1:], r, 0)]); c = np.cumsum(p, 0)
    return np.moveaxis((c[2 * r + 1:] - c[:-2 * r - 1]) / (2 * r + 1), 0, ax)
def bl(a, r):  # mờ Gauss xấp xỉ: 3 lượt hộp tách trục
    a = a.astype(np.float64); k = max(1, int(r * 0.8))
    for _ in range(3): a = _box(_box(a, k, 0), k, 1)
    return a
Lp = np.where(txt, bl(Lg * w, 26) / np.maximum(bl(w, 26), 1e-3), Lg)  # giấy nhãn cũ, đã lấp chữ
Lb = bag.mean(2); Lf = Lg.copy(); e = 14; Lf[T0 - e:B0 + e, L0 - e:R0 + e] = Lb[T0 - e:B0 + e, L0 - e:R0 + e]  # bỏ hẳn nhãn cũ
det = Lf / np.maximum(bl(Lf, 40), 1)  # nếp nhăn, bóng gắt nhỏ của lá nhôm
inn = np.zeros_like(Lg); inn[T0 + 30:B0 - 30, L0 + 30:R0 - 30] = 1; inn = bl(inn, 24)  # chuyển mềm
det = det * (1 - inn) + bl(det, 10) * inn; det = 1 + (det - 1) * (1 - inn / PHI) / PHI  # nếp lá nhôm qua decal dịu đi, giữa nhãn mềm hơn
low = bl(Lb, 90); low = low / np.median(low[BY0:BY1, BX0:BX1])  # bóng sáng lớn (đã bỏ nhãn cũ)
D = det[dy:dy + dh, dx:dx + dw]; Lo = low[dy:dy + dh, dx:dx + dw]
D = bl(D, 2)  # decal dày hơn lá nhôm: nếp mềm hơn
dec = dec * np.clip(Lo, 0.7, 1.2)[..., None] ** 0.5 * np.clip(D, 0.82, 1.18)[..., None] ** 0.7
dec = np.clip(dec + np.clip(D - 1.08, 0, 0.12)[..., None] * 260, 0, 255)  # vệt bóng sáng của màng bóng decal
# nhôm bạc: khử màu gỗ/tường hắt lên bao, giữ ánh kim lạnh
g = bag.mean(2, keepdims=True); bag = g * 0.9 + bag * 0.1 + np.array([-2, 0, 4])
if VANG:  # bao vàng kim: đổi màu nhôm bạc sang vàng theo độ sáng
    l = bag.mean(2, keepdims=True) / 255
    dark, mid, hi = np.array([92, 62, 8]), np.array([212, 165, 52]), np.array([255, 240, 170])
    bag = np.where(l < 0.6, dark + (mid - dark) * (l / 0.6), mid + (hi - mid) * ((l - 0.6) / 0.4))
out_a = bag.copy(); m = Image.new('L', (dw, dh), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, dw - 1, dh - 1), round(dw * 0.02), fill=255)
m = np.asarray(m.filter(ImageFilter.GaussianBlur(1))).astype(np.float32)[..., None] / 255
out_a[dy:dy + dh, dx:dx + dw] = out_a[dy:dy + dh, dx:dx + dw] * (1 - m) + dec * m
# 4. đặt lên nền studio xám, khung vuông φ, bóng đổ mềm
bb = mk.getbbox(); cut = Image.fromarray(out_a.clip(0, 255).astype(np.uint8)); cut.putalpha(mk); cut = cut.crop(bb)
kk = S * (1 - 1 / PHI ** 5) / cut.height; cut = cut.resize((round(cut.width * kk), round(cut.height * kk)), Image.LANCZOS)
nen = Image.new('RGB', (S, S)); px = np.zeros((S, S, 3), np.float32)
yy = np.linspace(0, 1, S)[:, None]; v = 236 - 14 * yy ** PHI; px[..., 0] = v; px[..., 1] = v + 1; px[..., 2] = v + 4
nen = Image.fromarray(px.clip(0, 255).astype(np.uint8))
x = (S - cut.width) // 2; y = round((S - cut.height) / (1 + PHI))
shd = Image.new('L', (S, S), 0); ImageDraw.Draw(shd).ellipse((x + 20, y + cut.height - 30, x + cut.width - 20, y + cut.height + 40), fill=120)
nen.paste((80, 86, 96), mask=shd.filter(ImageFilter.GaussianBlur(30)))
nen.paste(cut, (x, y), cut); nen.save(out, quality=92)
if len(sys.argv) > 4 and sys.argv[4].endswith('.png'): pass
cut.save(out.rsplit('.', 1)[0] + '-tach-nen.png')
print(out)
