"""Ảnh Shopee 2 mặt (vuông 2000 px, căn khung φ: sang/khung_phi.py; nhãn chai phóng 2/φ, đặt giữa thân) cho 19 sản phẩm Noben:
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


def ban(script, args, out, env):
    """Dựng 2 bản cùng góc máy (thường + nền trong suốt) rồi căn khung φ."""
    a = out.replace('.jpg', '')
    for suf, e in (('', {}), ('-a', {'ALPHA': '1'})):
        node(script, *args, '--out', f'{TMP}/{os.path.basename(a)}{suf}.png', '--w', '2600', '--h', '2600', env={**env, **e})
    b = f'{TMP}/{os.path.basename(a)}'
    subprocess.run(['python3', 'sang/khung_phi.py', b + '.png', b + '-a.png', out], check=True)


def lam(job):
    so, TEN, kieu = job
    slug = TEN.lower()
    d = f'{RA}/{so}-{TEN}'; os.makedirs(d, exist_ok=True)
    tr, sa = f'{d}/1-{slug}-mat-truoc.jpg', f'{d}/2-{slug}-mat-sau.jpg'
    if kieu == 'chai':
        k500 = kt.get(slug, {}).get('kieu') == 'chai500'
        nhan = f'{O}/chai-500ml/{slug}.png' if k500 else f'{O}/{slug}.png'
        env = {'NHAN': '1.236', 'ZOOM': '1.2', **({'CHAI500': '1'} if k500 else {})}
        ban('noben3d.js', ['--labels', nhan, '--shot', 'front'], tr, env)
        ban('noben3d.js', ['--labels', nhan, '--shot', 'sau'], sa, env)
    else:
        w, h = kt[slug]['w'], kt[slug]['h']
        for m, out in (('truoc', tr), ('sau', sa)):
            tex = f'{TMP}/{slug}-{m}-tex.png'
            subprocess.run(['python3', 'sang/tui_tex.py', f'{O}/tui/{slug}-{m}.png', str(w), str(h), tex], check=True, stdout=subprocess.DEVNULL)
            ban('pouch3d.js', ['--items', f'{tex}:{w}:{h}', '--shot', 'single'], out, {'SILVER': '1', 'ZOOM': '1.2'})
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
