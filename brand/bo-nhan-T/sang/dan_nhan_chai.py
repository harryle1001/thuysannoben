"""Quấn nhãn lên ẢNH THẬT chai trơn (ảnh Flow), chiếu trụ, theo φ.
  python3 sang/dan_nhan_chai.py anh.png nhan.png out_truoc.jpg out_sau.jpg --than 297,421 --doc 142,341 --hop 290,38,430,374 --R 43 --mm 161.8,100 --mat 61.8,50
--than: mép trái/phải thân chai; --doc: đoạn thân thẳng (nhãn đặt giữa đoạn này); --hop: khung chai (gồm nắp, đáy);
--R: bán kính chai (mm); --mm: khổ nhãn in (mm); --mat: bề rộng mặt trước, mặt bên của nhãn (mm).
Nhãn phóng 2/φ (giữ tỉ lệ φ:1). Mặt sau = 2 chai đứng thẳng cạnh nhau, mỗi chai quay đúng tâm 1 mặt thông tin.
"""
import argparse
import numpy as np
from PIL import Image, ImageFilter
PHI = 1.61803
ap = argparse.ArgumentParser()
for k in ('anh', 'nhan', 'tr', 'sa'): ap.add_argument(k)
ap.add_argument('--than'); ap.add_argument('--doc'); ap.add_argument('--hop'); ap.add_argument('--R', type=float)
ap.add_argument('--mm'); ap.add_argument('--mat'); ap.add_argument('--phong', type=float, default=2 / PHI); ap.add_argument('--S', type=int, default=2000)
a = ap.parse_args()
X0, X1 = map(int, a.than.split(',')); Y0, Y1 = map(int, a.doc.split(',')); B = list(map(int, a.hop.split(',')))
LW, LH = [float(v) * a.phong for v in a.mm.split(',')]; FR, SD = [float(v) * a.phong for v in a.mat.split(',')]
img = np.asarray(Image.open(a.anh).convert('RGB')).astype(np.float32)
H0, W0, _ = img.shape
# phóng ảnh gốc 4 lần để dán nhãn nét hơn
UP = 4
big = np.asarray(Image.fromarray(img.astype(np.uint8)).resize((W0 * UP, H0 * UP), Image.LANCZOS)).astype(np.float32)
x0, x1, y0, y1 = X0 * UP, X1 * UP, Y0 * UP, Y1 * UP
cx, Rp = (x0 + x1) / 2, (x1 - x0) / 2
lab = np.asarray(Image.open(a.nhan).convert('RGB')).astype(np.float32)
# nhãn quấn kín chu vi, không hở chỗ trắng (anh dặn 10/12): nối dài nền 2 mép ngoài cho tới khi 2 đầu gặp nhau ở lưng chai
CV = 2 * np.pi * a.R
if CV > LW:
    padp = int(round((CV - LW) / 2 / LW * lab.shape[1])) + 2
    e = max(2, lab.shape[1] // 100)
    lab = np.concatenate([np.repeat(lab[:, e:e + 1], padp, 1), lab, np.repeat(lab[:, -e - 1:-e], padp, 1)], 1)
    LW = CV + 4 * LW / lab.shape[1]
lh_, lw_ = lab.shape[:2]
lh = LH / (2 * a.R) * (x1 - x0); ly0 = (y0 + y1) / 2 - lh / 2


def quan(base, lech, chi=None):
    out = base.copy()
    lum = base.mean(2)
    for xi in range(int(cx - Rp) + 1, int(cx + Rp)):
        sx = (xi + 0.5 - cx) / Rp
        if abs(sx) >= 1: continue
        th = np.arcsin(sx)
        s = a.R * th + lech                        # mm theo chu vi, 0 = tâm mặt trước
        u = (s + LW / 2) / LW
        if not 0 <= u < 1: continue
        if chi is not None and not chi[0] <= s <= chi[1]: continue
        col = lab[:, min(lw_ - 1, int(u * lw_))]
        bow = 0.012 * lh * np.cos(th)              # mép nhãn cong nhẹ theo góc nhìn
        ys = np.arange(int(ly0 - 4), int(ly0 + lh + 8))
        v = (ys - ly0 - bow) / lh
        ok = (v >= 0) & (v < 1)
        ys, v = ys[ok], v[ok]
        c = col[(v * lh_).astype(int)]
        ref = np.percentile(lum[int(y0):int(y1), int(cx - Rp * 0.3):int(cx + Rp * 0.3)], 92)
        sh = np.clip(lum[ys, xi] / ref, 0, 1.04)[:, None]
        al = min(1, (1 - abs(sx)) * 30)            # mép chai: mềm
        out[ys, xi] = out[ys, xi] * (1 - al) + (c * sh ** 0.9) * al
    return out


def khung(arr, box, out):
    th = box[3] - box[1]; c = max(th / (1 - 1 / PHI ** 5), (box[2] - box[0]) / (1 - 1 / PHI ** 4))  # gần kín khung
    L = (box[0] + box[2]) / 2 - c / 2; T = box[1] - (c - th) / (1 + PHI)
    pad = int(c)
    p = np.pad(arr, ((pad, pad), (pad, pad), (0, 0)), mode='edge')
    im = Image.fromarray(p.clip(0, 255).astype(np.uint8)).crop((int(L + pad), int(T + pad), int(L + pad + c), int(T + pad + c)))
    im.resize((a.S, a.S), Image.LANCZOS).save(out, quality=92, optimize=True, progressive=True)


bx = [v * UP for v in B]
khung(quan(big, 0), bx, a.tr)
# mặt sau: xóa chai khỏi nền (nội suy ngang), dán 2 chai cạnh nhau
lx, rx = bx[0] - 14 * UP, bx[2] + 40 * UP
bg = big.copy(); t = np.linspace(0, 1, rx - lx)[None, :, None]
bg[:, lx:rx] = big[:, lx - 1:lx] * (1 - t) + big[:, rx:rx + 1] * t
d = np.abs(big - bg).max(2)
mm = np.zeros(d.shape, np.uint8)
for y in range(bx[1], bx[3] + 1):  # mỗi hàng: tô kín giữa mép trái và mép phải của chai
    xs = np.where(d[y, bx[0] - 2 * UP:bx[2] + 2 * UP] > 3)[0]
    if len(xs) > 1: mm[y, bx[0] - 2 * UP + xs[0]:bx[0] - 2 * UP + xs[-1] + 1] = 255
m = np.asarray(Image.fromarray(mm).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.5))).astype(np.float32)[..., None] / 255
lech = (FR / 2 + SD) - a.R * 1.1  # xoay thêm: mép ngoài mặt thông tin nằm sát mép chai (anh dặn 10/12)
gap = int((x1 - x0) * 1.3 / 2)
sau = bg.copy()
# bóng đổ mềm dưới mỗi chai
from PIL import ImageDraw
for dx in (-gap, gap):
    o = Image.new('L', (big.shape[1], big.shape[0]), 0)
    ImageDraw.Draw(o).ellipse((x0 + dx - Rp * 0.1, bx[3] - 10 * UP, x1 + dx + Rp * 0.5, bx[3] + 6 * UP), fill=90)
    o = np.asarray(o.filter(ImageFilter.GaussianBlur(8 * UP))).astype(np.float32)[..., None] / 255
    sau = sau * (1 - o * 0.5)
# mỗi chai quay đúng tâm 1 mặt thông tin vào giữa
for dx, le, chi in ((-gap, -lech, (-FR / 2 - SD, -FR / 2)), (gap, lech, (FR / 2, FR / 2 + SD))):
    q = quan(big, le)  # nhãn quấn trọn: mép thấy phần mặt trước cong theo thân (anh dặn 10/12)
    sau = sau * (1 - np.roll(m, dx, 1)) + np.roll(q, dx, 1) * np.roll(m, dx, 1)
khung(sau, [bx[0] - gap, bx[1], bx[2] + gap, bx[3]], a.sa)
print('ok', a.tr, a.sa)
