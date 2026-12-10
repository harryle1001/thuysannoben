"""Dán decal nhãn lên ẢNH THẬT túi trơn (ảnh Flow), theo φ.
  python3 sang/dan_decal_anh.py anh_tui.png art.png out.jpg --tui x0,y0,x1,y1 --mat x0,y0,x1,y1 [--zip y0,y1]
--tui: khung túi trên ảnh gốc; --mat: vùng mặt phẳng dưới zip, trong mép hàn; --zip: dải zip cần xóa.
Decal chiếm 1/φ diện tích vùng mặt, đặt giữa; khung vuông 2000 px, túi cao 1/√φ khung, trên:dưới = 1:φ.
Decal phẳng: chỉ nhận ánh sáng chung (mờ rộng), không in nếp nhăn.
"""
import sys, argparse
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
PHI = 1.61803
ap = argparse.ArgumentParser(); ap.add_argument('anh'); ap.add_argument('art'); ap.add_argument('out')
ap.add_argument('--tui'); ap.add_argument('--mat'); ap.add_argument('--zip', default=''); ap.add_argument('--xoa-zip', action='store_true'); ap.add_argument('--S', type=int, default=2000)
a = ap.parse_args()
T = [int(v) for v in a.tui.split(',')]; M = [int(v) for v in a.mat.split(',')]
im = np.asarray(Image.open(a.anh).convert('RGB')).astype(np.float32)
H0, W0, _ = im.shape
if a.zip and a.xoa_zip:  # nội suy dọc từng cột qua dải zip, thêm hạt nhiễu nhẹ lấy từ vùng dưới
    z0, z1 = [int(v) for v in a.zip.split(',')]
    x0, x1 = T[0] + 2, T[2] - 2
    top, bot = im[z0 - 2, x0:x1], im[z1 + 2, x0:x1]
    tex = im[z1 + 4:z1 + 4 + (z1 - z0), x0:x1] - im[z1 + 4:z1 + 4 + (z1 - z0), x0:x1].mean(0)
    for i, y in enumerate(range(z0 - 1, z1 + 2)):
        t = (y - (z0 - 2)) / ((z1 + 2) - (z0 - 2))
        im[y, x0:x1] = top * (1 - t) + bot * t + tex[min(i, len(tex) - 1)] * 0.6
# giữ nguyên mép hàn, zip, ánh kim; chỉ dịu nếp nhăn lớn trong vùng mặt dưới zip (anh dặn 10/12)
# giữ nguyên mép hàn, zip, ánh kim; chỉ dịu nhẹ nếp nhăn trong vùng mặt (anh chốt bản này 10/12, làm mịn hơn thì nhìn giả)
mk = Image.new('L', (W0, H0), 0); ImageDraw.Draw(mk).rectangle((M[0] + 3, M[1] + 3, M[2] - 3, M[3] - 3), fill=150)
mk = np.asarray(mk.filter(ImageFilter.GaussianBlur(6))).astype(np.float32)[..., None] / 255
mn = np.asarray(Image.fromarray(im.clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5))).astype(np.float32)
im = im * (1 - mk) + mn * mk
# khung vuông theo φ
th = T[3] - T[1]; c = th / (1 - 1 / PHI ** 5)  # sản phẩm gần kín khung (~91%)
L = (T[0] + T[2]) / 2 - c / 2; Tp = T[1] - (c - th) / (1 + PHI)
pad = 200
big = np.pad(im, ((pad, pad), (pad, pad), (0, 0)), mode='edge')
src = Image.fromarray(big.clip(0, 255).astype(np.uint8))
k = a.S / c
can = src.resize((round(src.width * k), round(src.height * k)), Image.LANCZOS)
ox, oy = round((L + pad) * k), round((Tp + pad) * k)
can = can.crop((ox, oy, ox + a.S, oy + a.S))
mx0, my0, mx1, my1 = [round((v - (L if i % 2 == 0 else Tp)) * k) for i, v in enumerate(M)]
# decal: bỏ dải xé trên/dưới của file in
art = Image.open(a.art).convert('RGB'); aw, ah = art.size
# cắt đúng vùng viền màu (bỏ dải xé), rồi bù viền trên/dưới cho bằng viền 2 bên để decal không trông tràn mép (anh góp ý 10/12)
A = np.asarray(art).astype(int); c0 = A[ah // 2, 8]; dif = lambda v: np.abs(v - c0).sum(-1) > 40
col = np.where(~dif(A[:, 8]))[0]; y0, y1 = col.min() + 2, col.max() - 1
sm = int(np.argmax(dif(A[ah // 2, 8:]))) + 8
xs = sm + 10; inn = np.where(dif(A[y0:y1, xs]))[0]; tm, bm = inn.min(), (y1 - y0) - inn.max()
A = A[y0:y1]; fill = np.array(c0, np.uint8)
A = np.concatenate([np.tile(fill, (max(0, sm - tm), aw, 1)), A.astype(np.uint8), np.tile(fill, (max(0, sm - bm), aw, 1))], 0)
art = Image.fromarray(A.astype(np.uint8)); aw, ah = art.size
fw, fh = mx1 - mx0, my1 - my0
# nhãn gần kín mặt túi (anh dặn 10/12): vừa khít vùng mặt, chừa lề 1/φ^6 (~5,6%)
k2 = (1 - 1 / PHI ** 6) * min(fw / art.width, fh / art.height)
dw, dh = round(art.width * k2), round(art.height * k2)
dx, dy = mx0 + (fw - dw) // 2, my0 + (fh - dh) // 2
dec = np.asarray(art.resize((dw, dh), Image.LANCZOS)).astype(np.float32)
# bóng sáng của túi dưới vùng decal: độ sáng tương đối, làm mềm
reg = np.asarray(can.crop((dx, dy, dx + dw, dy + dh)).convert('L').filter(ImageFilter.GaussianBlur(60))).astype(np.float32)
sh = reg / reg.mean()
dec = dec * (sh[..., None] ** 0.35)
hi = 0  # decal phẳng, không in nếp nhăn (anh dặn 10/12)
dec = np.clip(dec + hi, 0, 255)
r = round(dw * 0.025)
m = Image.new('L', (dw, dh), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, dw - 1, dh - 1), r, fill=255)
m = m.filter(ImageFilter.GaussianBlur(1))
# bóng mép decal rất nhẹ
shd = Image.new('L', can.size, 0); ImageDraw.Draw(shd).rounded_rectangle((dx, dy + 2, dx + dw, dy + dh + 4), r, fill=70)
shd = shd.filter(ImageFilter.GaussianBlur(5))
can = Image.composite(Image.new('RGB', can.size, (60, 64, 70)), can, shd)
# uốn decal theo thân túi phồng: thu hẹp dần về đáy, mép dưới võng nhẹ ở giữa
rgba = np.dstack([dec, np.asarray(m).astype(np.float32)])
E = round(dh * 0.03); oh = dh + E
yy, xx = np.mgrid[0:oh, 0:dw].astype(np.float32)
v = yy / dh
for _ in range(4):
    sv = 1 - 0.045 * np.clip(v, 0, 1) ** 2
    u = 0.5 + (xx - dw / 2) / (dw * sv)
    v = (yy - 0.022 * dh * (1 - (2 * u - 1) ** 2) * np.clip(v, 0, 1) ** 2) / dh
ui, vi = np.clip(u * dw, 0, dw - 1).astype(int), np.clip(v * dh, 0, dh - 1).astype(int)
w = rgba[vi, ui]; w[..., 3] *= ((u >= 0) & (u < 1) & (v >= 0) & (v < 1))
wi = Image.fromarray(w.clip(0, 255).astype(np.uint8), 'RGBA')
can.paste(wi.convert('RGB'), (dx, dy), wi.split()[-1])
can.save(a.out, quality=92, optimize=True, progressive=True)
print(a.out, 'decal', dw, dh, 'vùng mặt', fw, fh)
