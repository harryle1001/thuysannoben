// Báo giá men vi sinh Noben (bộ nhãn mới mẫu T): ảnh, công dụng, thành phần (theo hồ sơ TCCS), giá sỉ, giá lẻ.
// Giá lẻ = 3 × giá nhập (giá net công ty giao), tính theo chai, gói.
// Giá sỉ = giá lẻ × số lượng một thùng (anh chủ dặn 07/12/2026): chai 20 chai/thùng, gói 30 gói/thùng (quy cách anh chốt 09/12/2026).
// Giá net lấy từ brand/san-tmdt/listings.json (bảng giá sàn bên máy tính làm, cột "net").
// Chạy: node brand/bao-gia/men-vi-sinh.js  → brand/bao-gia/out/BAO-GIA-MEN-VI-SINH-NOBEN.pdf (+ PNG từng trang)
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..', '..');
const OUT = process.env.OUT_DIR ? path.resolve(process.env.OUT_DIR) : path.join(__dirname, 'out');
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };
const data = (f) => `data:${MIME[path.extname(f)]};base64,${fs.readFileSync(f).toString('base64')}`;
const pub = (p) => data(path.join(ROOT, 'public', p));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const money = (n) => n.toLocaleString('de-DE');

const co = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/company.json'), 'utf8'));
const tccs = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(ROOT, 'brand/bo-nhan-T/nhan/san-pham-son-ha.json'), 'utf8')).san_pham.map((x) => [x.slug, x]));
const lst = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(ROOT, 'brand/san-tmdt/listings.json'), 'utf8')).items.map((x) => [x.slug, x]));

const NHOM = [
  ['Vi sinh xử lý nước, đáy ao (tạt ao)', '#1f6f78', ['bacpower', 'prawnzyme']],
  ['Lợi khuẩn, men tiêu hóa (trộn thức ăn)', '#9a6a1f', ['aqua-biotic', 'pro-aq', 'prozym']],
];
const DON_VI = { 'Chai 1 lít': 'chai', 'Gói 227 g': 'gói', 'Gói 500 g': 'gói' };
const THUNG = { chai: 20, 'gói': 30 };
const items = NHOM.flatMap(([nhom, mau, slugs]) => slugs.map((s) => {
  const t = tccs[s], net = lst[s].net;
  return { s, nhom, mau, ten: t.ten, qc: t.quy_cach, dv: DON_VI[t.quy_cach] || 'gói', ma: t.ma_so, tccs: t.tccs,
    cd: t.cong_dung.map((x) => x.replace(/[.\s]+$/, '')), tp: t.thanh_phan, le: net * 3, thung: THUNG[DON_VI[t.quy_cach] || 'gói'], si: net * 3 * THUNG[DON_VI[t.quy_cach] || 'gói'], img: path.join(ROOT, 'brand/san-tmdt/anh-moi', s + '.jpg') };
}));
// Báo giá riêng cho một khách: KHACH="anh Văn Lộc" GIAM=30 OUT_DIR=... node brand/bao-gia/men-vi-sinh.js
// (file khách riêng không lưu vào kho vì kho web công khai)
const KHACH = process.env.KHACH || '';
const GIAM = +process.env.GIAM || 0;
const today = new Date();
const ngay = `${String(today.getDate()).padStart(2, '0')}/${String(today.getMonth() + 1).padStart(2, '0')}/${today.getFullYear()}`;

const font = (w, sub) => `@font-face{font-family:BVP;font-weight:${w};src:url(${pub(`fonts/be-vietnam-pro-${sub}-${w}-normal.woff2`)})${sub === 'vietnamese' ? ';unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9' : ''}}`;
const FONTS = [400, 600].flatMap((w) => [font(w, 'vietnamese'), font(w, 'latin')]).join('') +
  `@font-face{font-family:PF;font-weight:400 900;src:url(${pub('fonts/playfair-display-vietnamese-wght-normal.woff2')});unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9}` +
  `@font-face{font-family:PF;font-weight:400 900;src:url(${pub('fonts/playfair-display-latin-wght-normal.woff2')})}`;

const card = (i) => `<article class="sp" style="--c:${i.mau}">
  <div class="pic"><img src="${data(i.img)}"></div>
  <div class="info">
    <p class="nhom">${esc(i.nhom)}</p>
    <h2>${esc(i.ten)}</h2>
    <p class="qc">${esc(i.qc)} · ${i.thung} ${i.dv}/thùng · Mã số ${esc(i.ma)} · TCCS ${esc(i.tccs)}</p>
    <h3>Công dụng</h3><ul>${i.cd.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    <h3>Thành phần</h3><ul class="tp">${i.tp.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
  </div>
  <div class="gia">
    <div><span>Giá lẻ</span><b>${money(i.le)}</b><em>đ/${i.dv}</em></div>
    <div class="le"><span>Giá sỉ · thùng ${i.thung} ${i.dv}</span><b>${money(i.si)}</b><em>đ/thùng</em></div>
    ${GIAM ? `<div class="giam"><span>Giảm ${GIAM}%</span><p class="tru">− ${money(Math.round(i.si * GIAM / 100))} đ</p><p class="con">Còn <b>${money(i.si - Math.round(i.si * GIAM / 100))}</b><em>đ/thùng</em></p></div>` : ''}
  </div>
</article>`;

const head = (n, tong) => `<header class="hd"><div class="logo"><img src="${pub('images/brand/logo-noben.svg')}"><div><b>CÔNG TY TNHH NOBEN</b><span>Nhà máy ISO 9001:2015 · ${esc(co.address)}</span></div></div>
<div class="r"><span>Trang ${n}/${tong}</span><span>Ngày ${ngay}</span></div></header>`;
const foot = `<footer class="ft"><span>Hotline, Zalo <b>${esc(co.hotline)}</b></span><span>${esc(co.email)}</span><span>thuysannoben.com</span></footer>`;

const pages = [items.slice(0, 2), items.slice(2)];
const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><style>${FONTS}
@page{size:A4;margin:0}*{margin:0;padding:0;box-sizing:border-box}
body{font-family:BVP;color:#13213a;font-size:9.6pt;line-height:1.5;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{width:210mm;height:297mm;padding:12mm 14mm 16mm;position:relative;page-break-after:always;overflow:hidden}
.page:last-child{page-break-after:auto}
.hd{display:flex;justify-content:space-between;align-items:center;padding-bottom:3mm;border-bottom:2px solid #0b2347}
.logo{display:flex;gap:10px;align-items:center}.logo img{height:40px}.logo b{display:block;font-family:PF;font-size:14pt;color:#0b2347}.logo span{font-size:7.5pt;color:#4a5b78}
.r{text-align:right;font-size:8pt;color:#4a5b78;display:grid}
.title{margin:6mm 0 5mm}.title p{font-size:8pt;letter-spacing:.16em;text-transform:uppercase;color:#9a7300;font-weight:600}
.title h1{font-family:PF;font-size:26pt;color:#0b2347;line-height:1.15}.title span{font-size:9.6pt;color:#4a5b78}
.sp{display:grid;grid-template-columns:38mm 1fr 40mm;gap:4.5mm;padding:4mm 0;border-bottom:1px solid #d6deea;align-items:start}
.pic{width:38mm;height:38mm;border-radius:10px;overflow:hidden;background:#e7e9ec}.pic img{width:100%;height:100%;object-fit:cover}
.nhom{font-size:7pt;font-weight:600;text-transform:uppercase;letter-spacing:.08em;color:var(--c)}
h2{font-family:PF;font-size:17pt;color:#0b2347;line-height:1.1;margin:1mm 0}
.qc{font-size:7.6pt;color:#4a5b78;margin-bottom:2mm}
h3{font-size:7.6pt;text-transform:uppercase;letter-spacing:.06em;color:#0b2347;margin-top:1.6mm}
ul{list-style:none}li{position:relative;padding-left:3.4mm;font-size:8.2pt;line-height:1.4}
li::before{content:"";position:absolute;left:0;top:1.9mm;width:1.5mm;height:1.5mm;transform:rotate(45deg);background:var(--c)}
.tp li{color:#4a5b78}
.gia{display:grid;gap:2.5mm}.gia div{border:1.5px solid var(--c);border-radius:8px;padding:2.4mm 3mm;text-align:right}
.gia span{display:block;text-align:left;font-size:7.4pt;font-weight:600;text-transform:uppercase;letter-spacing:.06em;color:var(--c)}
.gia b{font-family:PF;font-size:13pt;color:#0b2347}.gia em{font-style:normal;font-size:7.4pt;color:#4a5b78;margin-left:1mm}
.gia .le{background:var(--c)}
.gia .giam{border:1.5px dashed #b4232c;background:#fff5f5}.gia .giam span{color:#b4232c}.gia .giam .tru{font-size:10pt;font-weight:600;color:#b4232c}.gia .giam .con{font-size:8pt;color:#4a5b78}.gia .giam .con b{font-size:13pt;color:#b4232c}.gia .le span,.gia .le b,.gia .le em{color:#fff}
.uu{margin-top:2.5mm;font-size:10pt;color:#0b2347}.uu b{color:#b4232c;font-size:11pt}
.note{margin-top:4mm;font-size:8pt;color:#4a5b78;background:#f4f7fb;border-radius:8px;padding:3.5mm 4mm}.note b{color:#0b2347}
.ft{position:absolute;left:14mm;right:14mm;bottom:8mm;display:flex;justify-content:space-between;font-size:8pt;color:#4a5b78;border-top:1px solid #d6deea;padding-top:2mm}.ft b{color:#0b2347}
</style></head><body>
${pages.map((ps, k) => `<section class="page">${head(k + 1, pages.length)}
${k === 0 ? `<div class="title"><p>${KHACH ? 'Báo giá gửi ' + esc(KHACH) : 'Báo giá'}</p><h1>Men vi sinh, lợi khuẩn Noben</h1><span>Vi sinh xử lý nước, đáy ao và lợi khuẩn, men tiêu hóa trộn thức ăn cho tôm, cá. Bộ nhãn mới 2026.</span></div>` : '<div style="height:6mm"></div>'}
${ps.map(card).join('')}
${k === pages.length - 1 ? `<div class="note"><b>Ghi chú.</b> Giá tính bằng đồng Việt Nam, chưa gồm phí vận chuyển. <b>Giá lẻ</b> tính theo từng chai, gói. <b>Giá sỉ</b> tính theo thùng: chai 1 lít 20 chai/thùng, gói 30 gói/thùng. Liều dùng, cách dùng theo hướng dẫn in trên nhãn từng sản phẩm. Giá có thể thay đổi, vui lòng liên hệ để xác nhận trước khi đặt hàng.${GIAM && KHACH ? `<p class="uu">Ưu đãi riêng: <b>giảm ${GIAM}%</b> trên giá báo trên cho ${esc(KHACH)}.</p>` : ''}</div>` : ''}
${foot}</section>`).join('')}
</body></html>`;

(async () => {
  const ten = KHACH ? 'BAO-GIA-GUI-' + KHACH.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'D').toUpperCase().replace(/[^A-Z0-9]+/g, '-') : 'BAO-GIA-MEN-VI-SINH-NOBEN';
  const f = path.join(OUT, ten);
  fs.writeFileSync(f + '.html', html);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 });
  await p.setContent(html, { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  await p.pdf({ path: f + '.pdf', format: 'A4', printBackground: true, preferCSSPageSize: true });
  const secs = await p.$$('.page');
  for (let k = 0; k < secs.length; k++) await secs[k].screenshot({ path: `${f}-trang-${k + 1}.png` });
  await b.close();
  console.log(items.map((i) => `${i.ten}: lẻ ${money(i.le)}/${i.dv} · sỉ thùng ${i.thung} = ${money(i.si)}`).join('\n'));
})();
