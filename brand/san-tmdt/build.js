// Banner Shopee (1200×1200) và TikTok (1080×1920) cho sản phẩm Noben đăng sàn.
// Ảnh sản phẩm: anh/<slug>.jpg (lấy từ máy tính PC, kho CONG-TY-NOBEN nhánh tự lưu, TAI-LIEU-KINH-DOANH/san-noben/anh).
// Công dụng lấy theo hồ sơ TCCS (brand/bo-nhan-T/nhan/san-pham-son-ha.json), bỏ mọi câu nói về bệnh/trị
// để đúng quy định Shopee (cấm sản phẩm giới thiệu là chữa hay phòng bệnh) và TikTok.
// Không ghi giá (giá theo thùng đã có bộ "banner-si-thung" bên PC). Không dùng chữ "thuốc".
// Tỷ lệ vàng: chữ 16·26·42·68·110, khoảng cách 10·16·26·42·68, chia vùng 61,8 / 38,2.
// Chạy: node brand/san-tmdt/build.js   → brand/san-tmdt/out/{shopee,tiktok}/
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const DIR = __dirname;
const ROOT = path.join(DIR, '..', '..');
const OUT = path.join(DIR, 'out');
const MIME = { '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const data = (f) => `data:${MIME[path.extname(f)]};base64,${fs.readFileSync(f).toString('base64')}`;
const pub = (p) => data(path.join(ROOT, 'public', p));
const sonha = JSON.parse(fs.readFileSync(path.join(ROOT, 'brand/bo-nhan-T/nhan/san-pham-son-ha.json'), 'utf8')).san_pham;
const listing = JSON.parse(fs.readFileSync(path.join(DIR, 'listings.json'), 'utf8')).items;
const BY = Object.fromEntries(sonha.map((x) => [x.slug, x]));
const LST = Object.fromEntries(listing.map((x) => [x.slug, x]));

// Nhóm và màu (theo bộ nhãn mẫu T)
const NHOM = {
  'super-yucca': ['Xử lý môi trường ao', '#2f6b4f'], 'edta-99': ['Xử lý môi trường ao', '#4f5d6b'],
  bacpower: ['Vi sinh xử lý đáy ao', '#1f6f78'], prawnzyme: ['Vi sinh xử lý đáy ao', '#1f6f78'],
  'bio-premix': ['Khoáng chất', '#33609a'], 'kia-c-tat': ['Vitamin tổng hợp', '#a8466a'],
  'pro-aq': ['Lợi khuẩn trộn thức ăn', '#9a6a1f'], prozym: ['Men tiêu hóa', '#9a6a1f'],
  'aqua-biotic': ['Lợi khuẩn trộn thức ăn', '#9a6a1f'], aminovit: ['Đạm, acid amin', '#b4532a'],
  'hepaliver-fs': ['Bổ sung vào thức ăn', '#5e3b6e'], 'vh-liver-pro': ['Bổ sung vào thức ăn', '#5e3b6e'],
  'premix-ora': ['Khoáng chất', '#33609a'],
};
// Ảnh: bộ nhãn mới (mẫu T) dựng 3D, cắt vuông trong anh-moi/. Không làm cho sản phẩm rủi ro trên sàn
// (BEN IQ, SUPER AQUA 80, VH-GLUBENCO PRO, DE-ZOO, PRO ALGA NEW) và sản phẩm nhãn còn [ĐIỀN] (PROZYM).
const PIC = (s) => path.join(DIR, 'anh-moi', s + '.jpg');
// Ghi đè câu công dụng: bỏ chữ "thuốc trừ sâu" (từ khóa cấm trên sàn), giữ nguyên ý theo TCCS.
const OVR = { 'edta-99': ['Khử kim loại nặng, hóa chất, phèn đáy tồn dư ở đáy ao', 'Giúp làm sạch nguồn nước ao nuôi'] };
const SLUGS = Object.keys(NHOM).filter((s) => fs.existsSync(PIC(s)));

const BAN = /(bệnh|trị|đen mang|phân trắng|đốm đen|hoại tử|chết|virus|thuốc|kháng sinh)/i;
const clean = (s) => s.replace(/\s+/g, ' ').replace(/\.{2,}|…/g, '').replace(/[\s.,;:]+$/, '').trim();
function loiIch(slug) {
  if (OVR[slug]) return OVR[slug];
  const src = (BY[slug] && BY[slug].cong_dung) || (LST[slug] && LST[slug].mo_ta) || [];
  const out = [];
  for (const line of src) for (const part of line.split(/\.\s+/)) {
    const t = clean(part);
    if (t && !BAN.test(t) && t.length <= 96 && !out.includes(t)) out.push(t);
  }
  return out.slice(0, 3);
}
const quyCach = (slug) => (LST[slug] && LST[slug].quy_cach) || (BY[slug] && BY[slug].quy_cach) || '';
const ten = (slug) => (BY[slug] && BY[slug].ten) || slug.toUpperCase();
const maSo = (slug) => (BY[slug] && BY[slug].ma_so) || (LST[slug] && LST[slug].ma_so) || '';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

const FONTS = `
@font-face{font-family:BVP;font-weight:400;src:url(${pub('fonts/be-vietnam-pro-vietnamese-400-normal.woff2')});unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9}
@font-face{font-family:BVP;font-weight:400;src:url(${pub('fonts/be-vietnam-pro-latin-400-normal.woff2')})}
@font-face{font-family:BVP;font-weight:600;src:url(${pub('fonts/be-vietnam-pro-vietnamese-600-normal.woff2')});unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9}
@font-face{font-family:BVP;font-weight:600;src:url(${pub('fonts/be-vietnam-pro-latin-600-normal.woff2')})}
@font-face{font-family:PF;font-weight:400 900;src:url(${pub('fonts/playfair-display-vietnamese-wght-normal.woff2')});unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9}
@font-face{font-family:PF;font-weight:400 900;src:url(${pub('fonts/playfair-display-latin-wght-normal.woff2')})}`;
const BASE = `${FONTS}*{margin:0;padding:0;box-sizing:border-box}body{font-family:BVP;color:#0b2347;-webkit-font-smoothing:antialiased}
.logo{display:flex;align-items:center;gap:10px;font-family:PF;font-weight:800;color:#0b2347}
.tag{display:inline-block;color:#fff;font-weight:600;letter-spacing:.06em;text-transform:uppercase;border-radius:999px}
.ul{list-style:none}.ul li{position:relative;line-height:1.45}
.ul li::before{content:"";position:absolute;left:0;top:.55em;width:.5em;height:.5em;transform:rotate(45deg);background:var(--c)}
.cert{display:flex;gap:10px;flex-wrap:wrap}.cert span{border:1.5px solid #c8d3e3;border-radius:8px;color:#4a5b78;font-weight:600}`;

const shopee = (s) => {
  const [nhom, c] = NHOM[s];
  return `<!doctype html><html><head><meta charset="utf-8"><style>${BASE}
body{width:1200px;height:1200px;background:#fbf8f2;--c:${c};position:relative;overflow:hidden}
.band{position:absolute;left:0;top:0;bottom:0;width:16px;background:var(--c)}
.pic{position:absolute;left:42px;top:110px;width:695px;height:900px;border-radius:26px;background:#e7e9ec;box-shadow:0 26px 68px -42px rgba(11,35,71,.45);display:flex;align-items:center;justify-content:center;overflow:hidden}
.pic img{width:100%;height:100%;object-fit:cover}
.logo{position:absolute;left:42px;top:34px;font-size:42px}.logo img{height:52px}
.txt{position:absolute;left:775px;top:110px;width:383px}
.tag{background:var(--c);font-size:16px;padding:8px 16px}
h1{font-family:PF;font-weight:800;font-size:68px;line-height:1.04;white-space:nowrap;margin:26px 0 16px;letter-spacing:-.01em}
.qc{font-size:26px;font-weight:600;color:var(--c);padding-bottom:26px;border-bottom:2px solid #e3e8f0;margin-bottom:26px}
.ul li{font-size:22px;padding-left:30px;margin-bottom:16px;color:#22334f}
.cert{position:absolute;left:775px;bottom:120px;width:383px}.cert span{font-size:16px;padding:6px 10px}
.ms{position:absolute;left:775px;bottom:82px;font-size:15px;color:#6a7891}
.foot{position:absolute;left:0;right:0;bottom:0;height:56px;background:#0b2347;color:#e8eef9;font-size:18px;display:flex;align-items:center;justify-content:center;gap:26px}
.foot b{color:#ffc20e;font-weight:600}
</style></head><body><div class="band"></div>
<div class="logo"><img src="${pub('images/brand/logo-noben.svg')}">NOBEN</div>
<div class="pic"><img src="${data(PIC(s))}"></div>
<div class="txt"><span class="tag">${esc(nhom)}</span><h1>${esc(ten(s))}</h1><div class="qc">${esc(quyCach(s))}</div>
<ul class="ul">${loiIch(s).map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>
<div class="cert"><span>Nhà máy ISO 9001:2015</span><span>Hàng chính hãng</span></div>
<div class="ms">${maSo(s) ? 'Mã số lưu hành ' + esc(maSo(s)) : ''}</div>
<div class="foot">Sản phẩm dùng trong nuôi trồng thủy sản <b>Công ty TNHH Noben</b></div>
<script>const h=document.querySelector('h1');let f=68;while(h.scrollWidth>h.clientWidth+1&&f>34){f-=2;h.style.fontSize=f+'px'}</script></body></html>`;
};

const tiktok = (s) => {
  const [nhom, c] = NHOM[s];
  return `<!doctype html><html><head><meta charset="utf-8"><style>${BASE}
body{width:1080px;height:1920px;background:linear-gradient(180deg,#fbf8f2 0%,#fbf8f2 61.8%,#0b2347 61.8%);--c:${c};position:relative;overflow:hidden}
.logo{position:absolute;left:68px;top:110px;font-size:42px}.logo img{height:56px}
.tag{position:absolute;right:68px;top:118px;background:var(--c);font-size:20px;padding:10px 20px}
.pic{position:absolute;left:68px;right:68px;top:220px;height:900px;border-radius:42px;background:#e7e9ec;box-shadow:0 42px 110px -68px rgba(11,35,71,.55);display:flex;align-items:center;justify-content:center;overflow:hidden}
.pic img{width:100%;height:100%;object-fit:cover}
.txt{position:absolute;left:68px;right:68px;top:1240px;color:#fff}
h1{font-family:PF;font-weight:800;font-size:96px;line-height:1;letter-spacing:-.01em}
.qc{font-size:42px;font-weight:600;color:#ffc20e;margin:16px 0 26px}
.ul li{font-size:30px;padding-left:42px;margin-bottom:16px;color:#e8eef9}
.ul li::before{background:#ffc20e}
.foot{position:absolute;left:68px;right:68px;bottom:178px;font-size:24px;color:#a9b9d6;display:flex;justify-content:space-between;border-top:1px solid rgba(255,255,255,.2);padding-top:26px}
</style></head><body>
<div class="logo"><img src="${pub('images/brand/logo-noben.svg')}">NOBEN</div><span class="tag">${esc(nhom)}</span>
<div class="pic"><img src="${data(PIC(s))}"></div>
<div class="txt"><h1 style="font-size:${ten(s).length > 12 ? 84 : 96}px">${esc(ten(s))}</h1><div class="qc">${esc(quyCach(s))}</div>
<ul class="ul">${loiIch(s).slice(0, 2).map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>
<div class="foot"><span>Dùng trong nuôi trồng thủy sản</span><span>Nhà máy ISO 9001:2015</span></div></body></html>`;
};

(async () => {
  for (const d of ['shopee', 'tiktok']) fs.mkdirSync(path.join(OUT, d), { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage();
  const only = process.argv[2];
  for (const s of SLUGS.filter((x) => !only || x.includes(only))) {
    for (const [kind, fn, w, h] of [['shopee', shopee, 1200, 1200], ['tiktok', tiktok, 1080, 1920]]) {
      await p.setViewportSize({ width: w, height: h });
      await p.setContent(fn(s), { waitUntil: 'load' });
      await p.evaluate(() => document.fonts.ready);
      await p.screenshot({ path: path.join(OUT, kind, `${s}-${w}x${h}.jpg`), type: 'jpeg', quality: 90 });
    }
    console.log(s, loiIch(s).length, 'ý');
  }
  await b.close();
})();
