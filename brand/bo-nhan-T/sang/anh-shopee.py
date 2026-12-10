"""Ảnh Shopee 2 mặt (vuông 2000 px) cho 19 sản phẩm Noben:
  chai: chai HDPE trắng, nhãn quấn quanh (chai 500 ml dùng dáng chai nhỏ)
  túi : túi zip nhôm bạc, decal nhãn dán giữa túi
Chạy trong brand/bo-nhan-T:  python3 sang/anh-shopee.py RA_DIR [loc-slug ...]
"""
import glob, json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

O = 'sang/out-chuan'
RA = sys.argv[1]
LOC = sys.argv[2:]
kt = {p['slug']: p for p in json.load(open('xoay-360/san-pham.json', encoding='utf-8'))}
TMP = '/tmp/anh-shopee'; os.makedirs(TMP, exist_ok=True)


def node(*a, env):
    subprocess.run(['node', *a], check=True, env={**os.environ, **env}, stdout=subprocess.DEVNULL)


def jpg(png, out):
    Image.open(png).convert('RGB').save(out, quality=90, optimize=True, progressive=True)


def lam(job):
    so, TEN, kieu = job
    slug = TEN.lower()
    d = f'{RA}/{so}-{TEN}'; os.makedirs(d, exist_ok=True)
    t = lambda s: f'{TMP}/{slug}-{s}.png'
    if kieu == 'chai':
        k500 = kt.get(slug, {}).get('kieu') == 'chai500'
        nhan = f'{O}/chai-500ml/{slug}.png' if k500 else f'{O}/{slug}.png'
        env = {'CHAI500': '1', 'ZOOM': '0.95'} if k500 else {'ZOOM': '0.86'}
        node('noben3d.js', '--labels', nhan, '--shot', 'front', '--out', t('tr'), '--w', '2000', '--h', '2000', env=env)
        node('noben3d.js', '--labels', nhan, '--shot', 'sau', '--out', t('sa'), '--w', '2000', '--h', '2000', env=env)
    else:
        w, h = kt[slug]['w'], kt[slug]['h']
        for m, s in (('truoc', 'tr'), ('sau', 'sa')):
            subprocess.run(['python3', 'sang/tui_tex.py', f'{O}/tui/{slug}-{m}.png', str(w), str(h), t(s + '-tex')], check=True, stdout=subprocess.DEVNULL)
            node('pouch3d.js', '--items', f"{t(s + '-tex')}:{w}:{h}", '--shot', 'single', '--out', t(s), '--w', '2000', '--h', '2000', env={'SILVER': '1', 'ZOOM': '0.92'})
    jpg(t('tr'), f'{d}/1-{slug}-mat-truoc.jpg')
    jpg(t('sa'), f'{d}/2-{slug}-mat-sau.jpg')
    print('xong', so, TEN, flush=True)


jobs = []
for pdf in sorted(glob.glob(f'{O}/GUI-NHA-IN/[0-9][0-9]-*.pdf')):
    m = re.match(r'(\d\d)-(.+?)-(chai|tui)-', os.path.basename(pdf))
    if not m or m.group(1) == '00':
        continue
    if LOC and m.group(2).lower() not in LOC:
        continue
    jobs.append(m.groups())
with ThreadPoolExecutor(3) as ex:
    list(ex.map(lam, jobs))
