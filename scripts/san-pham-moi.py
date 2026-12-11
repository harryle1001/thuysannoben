#!/usr/bin/env python3
"""Đưa 19 sản phẩm bộ nhãn mới lên web (12/2026).
Đọc nội dung nhãn đã duyệt (brand/bo-nhan-T/nhan/san-pham-son-ha.json), ảnh bao bì tách nền + nhãn phẳng
(thư mục SHOPEE-NOBEN) và banner nền thiên nhiên (thư mục ban-19), xuất webp vào public/images/products/
rồi cập nhật content/products.json: sản phẩm có sẵn thì thay nội dung + ảnh, chưa có thì thêm; gắn isNew.
Chạy: python3 scripts/san-pham-moi.py <thư-mục-SHOPEE-NOBEN> <thư-mục-ban-19>
"""
import json, sys, glob, os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'images', 'products')
SM = os.path.join(OUT, 'sm')
# Kích thước lấy từ thang φ của repo (src/phi.js: BREAKPOINT 680/1100, ảnh nhỏ 360 như scripts/make-small.py)
FULL, MID, SMALL, CARD_H = 1100, 680, 360, 1009
Q = 80

shopee, banners = sys.argv[1], sys.argv[2]
label = json.load(open(os.path.join(ROOT, 'brand/bo-nhan-T/nhan/san-pham-son-ha.json')))['san_pham']
prods = json.load(open(os.path.join(ROOT, 'content/products.json')))
by = {p['slug']: p for p in prods}

WEB_SLUG = {'prozym': 'prozyme', 'mega-cid-new': 'mega-cid'}
# Sản phẩm chưa có trên web: nhóm + vấn đề ao lấy theo sản phẩm cùng công dụng.
NEW_LIKE = {'vh-glubenco-pro': ('sinh-hoc', 'super-aqua-80'), 'pro-alga-new': ('sinh-hoc', 'super-cut-algae'),
            'hepaplus': ('thuc-an-bo-sung', 'hepaliver-fs'), 'premix-ora': ('khoang-chat', 'caphote')}

def save(im, name, w=None, h=None):
    im = im.copy()
    if w: im.thumbnail((w, 10**5), Image.LANCZOS)
    if h: im.thumbnail((10**5, h), Image.LANCZOS)
    im.save(name, 'WEBP', quality=Q, method=6)
    return im.size

def one(pattern):
    f = sorted(glob.glob(pattern))
    return f[0] if f else None

order = []
for x in label:
    ls = x['slug']; slug = WEB_SLUG.get(ls, ls)
    d = one(f"{shopee}/*/tach-nen/{ls}_*truoc.png")
    nh = one(f"{shopee}/*/nhan-phang/{ls}_*nhan-phang_truoc.jpg")
    bn = one(f"{banners}/*_{ls}_*.jpg")
    assert d and nh and bn, (ls, d, nh, bn)
    imgs = []
    # ảnh bao bì: cắt sát phần trong suốt, cao 1009 như ảnh sản phẩm cũ
    pk = Image.open(d); pk = pk.crop(pk.getbbox())
    w, h = save(pk, f"{OUT}/{slug}-moi.webp", h=CARD_H)
    if w > SMALL * 1.1: save(pk, f"{SM}/{slug}-moi.webp", w=SMALL)
    imgs.append({'src': f"/images/products/{slug}-moi.webp", 'w': w, 'h': h})
    w, h = save(Image.open(nh).convert('RGB'), f"{OUT}/{slug}-nhan.webp", w=FULL)
    save(Image.open(nh).convert('RGB'), f"{SM}/{slug}-nhan.webp", w=SMALL)
    imgs.append({'src': f"/images/products/{slug}-nhan.webp", 'w': w, 'h': h})
    b = Image.open(bn).convert('RGB')
    w, h = save(b, f"{OUT}/{slug}-banner.webp", w=FULL)
    save(b, f"{OUT}/{slug}-banner-{MID}.webp", w=MID)
    save(b, f"{SM}/{slug}-banner.webp", w=SMALL)
    banner = {'src': f"/images/products/{slug}-banner.webp", 'w': w, 'h': h,
              'mid': f"/images/products/{slug}-banner-{MID}.webp", 'sm': f"/images/products/sm/{slug}-banner.webp"}

    p = by.get(slug)
    if not p:
        cat, like = NEW_LIKE[slug]
        p = {'slug': slug, 'category': cat, 'symptoms': list(by[like]['symptoms']), 'symscore': dict(by[like]['symscore']), 'old_url': ''}
        prods.append(p); by[slug] = p
    p.update({
        'name': x['ten'], 'tagline': x['phu_de'], 'uses': x['cong_dung'], 'dose': x['huong_dan'],
        'composition': x['thanh_phan'], 'packaging': x['quy_cach'], 'images': imgs, 'banner': banner, 'isNew': True,
        'registration': {'code': x['ma_so'], 'tccs': x['tccs'], 'shelfLife': x['hsd']},
    })
    order.append(slug)

# 19 sản phẩm mới lên đầu danh sách (đầu mỗi nhóm), giữ thứ tự bộ nhãn
rest = [p for p in prods if p['slug'] not in order]
prods = [by[s] for s in order] + rest
KEYS = ['slug', 'name', 'tagline', 'category', 'symptoms', 'symscore', 'uses', 'dose', 'composition', 'packaging', 'images', 'old_url', 'registration', 'banner', 'isNew']
prods = [{k: p[k] for k in KEYS if k in p} | {k: v for k, v in p.items() if k not in KEYS} for p in prods]
json.dump(prods, open(os.path.join(ROOT, 'content/products.json'), 'w'), ensure_ascii=False, indent=2)
open(os.path.join(ROOT, 'content/products.json'), 'a').write('\n')
print('xong', len(order), 'sản phẩm;', len(prods), 'tổng')
