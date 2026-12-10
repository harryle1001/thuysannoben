"""Thêm ảnh nhãn phẳng (mặt trước, mặt sau, trải phẳng) dạng vuông 2000 px vào bộ ảnh Shopee 19 SP.
φ: nhãn chiếm 1-1/φ³ (~76%) cạnh dài khung, tâm hơi cao (lề trên:dưới 1:φ), bóng đổ nhẹ."""
import glob, os, sys
from PIL import Image, ImageFilter
PHI = 1.61803; S = 2000
SRC = 'sang/out-chuan/ANH-SAN-PHAM'; RA = sys.argv[1]
nen = Image.new('RGB', (S, S)); px = nen.load()
for y in range(S):  # nền xám sáng chuyển nhẹ, cùng tông ảnh sản phẩm
    v = round(236 - 12 * (y / S) ** PHI)
    for x in range(S): px[x, y] = (v, v + 1, v + 4)
for d in sorted(glob.glob(f'{SRC}/[0-9][0-9]-*')):
    ra = f'{RA}/{os.path.basename(d)}'; n0 = len(glob.glob(f'{ra}/[0-9]-*.jpg'))
    for i, f in enumerate(sorted(glob.glob(f'{d}/[345]-*.png'))):
        im = Image.open(f).convert('RGBA'); k = S * (1 - 1 / PHI ** 3) / max(im.size)
        im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        x = (S - im.width) // 2; y = round((S - im.height) / (1 + PHI))
        c = nen.copy(); sh = Image.new('L', (S, S), 0); sh.paste(70, (x + 6, y + 16, x + im.width + 6, y + im.height + 16))
        c.paste((90, 96, 104), mask=sh.filter(ImageFilter.GaussianBlur(26))); c.paste(im, (x, y), im)
        ten = os.path.basename(f)[2:].replace('.png', '.jpg')
        c.save(f'{ra}/{n0 + i + 1}-{ten}', quality=90)
    print('xong', os.path.basename(d))
