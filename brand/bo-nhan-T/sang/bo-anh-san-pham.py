"""Bộ 5 ảnh cho từng sản phẩm (nhãn chuẩn Noben), mỗi sản phẩm một thư mục:
  1 · 3D mặt trước (chai hoặc túi)   2 · 3D mặt sau
  3 · nhãn mặt trước (phẳng)         4 · nhãn mặt sau (phẳng)
  5 · nhãn trải phẳng (chai: cả dải nhãn quấn; túi: hai mặt cạnh nhau)
Chạy trong brand/bo-nhan-T:
  uv run --with pillow python sang/bo-anh-san-pham.py [loc-slug]
Danh sách sản phẩm lấy theo thư mục gửi nhà in (sang/out-chuan/GUI-NHA-IN).
"""
import glob, json, os, re, subprocess, sys
from PIL import Image

O = 'sang/out-chuan'
RA = f'{O}/ANH-SAN-PHAM'
LOC = sys.argv[1] if len(sys.argv) > 1 else ''
kt = {p['slug']: p for p in json.load(open('xoay-360/san-pham.json', encoding='utf-8'))}
NEN = (231, 233, 236)  # cùng màu nền studio của ảnh 3D


def node(*a, env=None):
    subprocess.run(['node', *a], check=True, env={**os.environ, **(env or {})}, stdout=subprocess.DEVNULL)


def tren_nen(im):
    if im.mode in ('RGBA', 'LA'):
        bg = Image.new('RGB', im.size, NEN); bg.paste(im, mask=im.split()[-1]); return bg
    return im.convert('RGB')


for pdf in sorted(glob.glob(f'{O}/GUI-NHA-IN/[0-9][0-9]-*.pdf')):
    ten = os.path.basename(pdf)
    m = re.match(r'(\d\d)-(.+?)-(chai|tui)-', ten)
    if not m or m.group(1) == '00':
        continue
    so, TEN, kieu = m.groups()
    slug = TEN.lower()
    if LOC and LOC not in slug:
        continue
    d = f'{RA}/{so}-{TEN}'
    os.makedirs(d, exist_ok=True)
    f = lambda i, s: f'{d}/{i}-{slug}-{s}.png'
    if kieu == 'chai':
        k500 = kt.get(slug, {}).get('kieu') == 'chai500'
        nhan = f'{O}/chai-500ml/{slug}.png' if k500 else f'{O}/{slug}.png'
        env = {'CHAI500': '1'} if k500 else {}
        node('noben3d.js', '--labels', nhan, '--shot', 'front', '--out', f(1, '3d-mat-truoc'), '--w', '1500', '--h', '2000', env=env)
        node('noben3d.js', '--labels', nhan, '--shot', 'sau', '--out', f(2, '3d-mat-sau'), '--w', '2000', '--h', '2000', env=env)
        im = tren_nen(Image.open(nhan)); W, H = im.size
        side, front = (55, 49.4) if k500 else (50, 61.8)
        tong = 2 * side + front
        x1, x2 = round(W * side / tong), round(W * (side + front) / tong)
        im.crop((x1, 0, x2, H)).save(f(3, 'nhan-mat-truoc'))
        trai, phai = im.crop((0, 0, x1, H)), im.crop((x2, 0, W, H))
        sau = Image.new('RGB', (trai.width + phai.width, H), 'white')
        sau.paste(trai, (0, 0)); sau.paste(phai, (trai.width, 0)); sau.save(f(4, 'nhan-mat-sau'))
        im.save(f(5, 'nhan-trai-phang'))
    else:
        w, h = kt[slug]['w'], kt[slug]['h']
        tr, sa = f'{O}/tui/{slug}-truoc.png', f'{O}/tui/{slug}-sau.png'
        node('pouch3d.js', '--items', f'{tr}:{w}:{h}', '--shot', 'single', '--out', f(1, '3d-mat-truoc'), '--w', '1600', '--h', '2000')
        node('pouch3d.js', '--items', f'{sa}:{w}:{h}', '--shot', 'single', '--out', f(2, '3d-mat-sau'), '--w', '1600', '--h', '2000')
        a, b = tren_nen(Image.open(tr)), tren_nen(Image.open(sa))
        a.save(f(3, 'nhan-mat-truoc')); b.save(f(4, 'nhan-mat-sau'))
        g = 60
        c = Image.new('RGB', (a.width + b.width + 3 * g, max(a.height, b.height) + 2 * g), NEN)
        c.paste(a, (g, g)); c.paste(b, (a.width + 2 * g, g)); c.save(f(5, 'nhan-trai-phang'))
    print('xong', so, TEN, flush=True)
