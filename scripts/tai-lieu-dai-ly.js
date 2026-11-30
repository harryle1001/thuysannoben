// Tài liệu tuyển đại lý Noben (PDF A4) dựng từ dữ liệu web: content/company.json, danh mục sản phẩm đang hiện.
// Chạy: node scripts/tai-lieu-dai-ly.js  → public/tai-lieu/tai-lieu-tuyen-dai-ly-noben.pdf (+ .html để xem, sửa)
// Không ghi số chiết khấu, giá: phần này phòng kinh doanh gửi riêng khi gọi lại.
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const qrcode = require('qrcode-generator');
const c = require('../src/content');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'public', 'tai-lieu');
fs.mkdirSync(OUT, { recursive: true });
const co = c.company;
const YEAR = new Date().getFullYear();
const URL_DL = 'https://thuysannoben.com/tuyen-dai-ly';
const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const plain = (s) => esc(String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim());
const short = (t) => { const x = plain(t); return x.length <= 72 ? x : x.slice(0, 73).replace(/\s+\S*$/, '').replace(/[,.;:\s]+$/, '') + '…'; };
const file = (rel) => 'file://' + path.join(ROOT, 'public', rel);

const qr = (() => {
  const q = qrcode(0, 'M');
  q.addData(URL_DL);
  q.make();
  return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
})();

const products = c.products;
const groups = c.categories
  .map((cat) => ({ cat, list: products.filter((p) => p.category === cat.slug) }))
  .filter((g) => g.list.length);

const benefits = [
  ['Giá gốc từ nhà máy', 'Noben trực tiếp sản xuất tại Củ Chi, không qua trung gian. Đại lý nhập đúng giá nhà máy, biên lợi nhuận rõ ràng.'],
  [`Một nguồn hàng, đủ ${products.length} sản phẩm`, 'Vi sinh, khoáng, thức ăn bổ sung, sản phẩm gan ruột, gây màu nước, diệt ốc. Nhập một nơi, đủ hàng cho cả vụ nuôi.'],
  ['Kỹ thuật viên đồng hành', 'Đội kỹ thuật hỗ trợ đại lý tư vấn cho bà con tại ao, xử lý ca khó và hướng dẫn phác đồ theo từng giai đoạn nuôi.'],
  ['Dễ bán, dễ tạo niềm tin', 'Nhà máy ISO 9001:2015, sản phẩm thức ăn bổ sung hợp quy VinaCert, nhãn đầy đủ thành phần, liều dùng, hạn dùng.'],
  ['Có tên trên bản đồ đại lý', 'Cửa hàng được đưa lên hệ thống đại lý của thuysannoben.com kèm địa chỉ, số điện thoại, nút chỉ đường.'],
  ['Chiết khấu theo sản lượng', 'Mức chiết khấu và thưởng doanh số theo sản lượng nhập, trao đổi trực tiếp khi Noben gọi lại.'],
];
const conditions = [
  'Có cửa hàng hoặc điểm bán thuốc, vật tư thủy sản tại vùng nuôi tôm, cá.',
  'Am hiểu hoặc sẵn sàng học kỹ thuật nuôi để tư vấn đúng cho bà con.',
  'Kinh doanh uy tín, bán đúng hàng chính hãng, đúng hướng dẫn trên nhãn.',
  'Kỹ thuật viên, trang trại lớn muốn mở điểm bán cũng được chào đón.',
];
const steps = [
  ['Đăng ký', 'Để lại họ tên, số điện thoại và khu vực tại thuysannoben.com/tuyen-dai-ly hoặc gọi hotline.'],
  ['Noben gọi tư vấn', 'Phòng kinh doanh gọi lại trong giờ làm việc, gửi bảng giá đại lý, chính sách và danh mục sản phẩm.'],
  ['Thỏa thuận hợp tác', 'Thống nhất khu vực, sản lượng, chiết khấu và phương thức giao hàng, thanh toán.'],
  ['Nhập hàng và bán', 'Noben giao hàng toàn quốc, đưa cửa hàng lên bản đồ đại lý và hỗ trợ kỹ thuật suốt quá trình kinh doanh.'],
];
const extras = [
  ['Quản trị website', 'Website có người cập nhật sản phẩm, bài viết, thông tin liên hệ.'],
  ['Thiết kế nhãn, ấn phẩm', 'Nhãn đủ nội dung theo quy định, tờ rơi, catalogue dễ đọc với bà con.'],
  ['Đóng gói quy cách riêng', 'Chai, gói, bao theo quy cách khách vùng mình quen dùng.'],
  ['Gia công nhãn riêng (OEM)', 'Sản phẩm mang thương hiệu riêng mà không phải dựng nhà máy.'],
];
const faq = [
  ['Mở đại lý Noben cần vốn bao nhiêu?', 'Không có mức cố định. Noben tư vấn danh mục nhập hàng ban đầu phù hợp quy mô cửa hàng và vùng nuôi, có thể bắt đầu với nhóm bán chạy rồi mở rộng dần.'],
  ['Noben có giao hàng cho tỉnh xa không?', 'Có. Noben giao hàng toàn quốc từ nhà máy tại Củ Chi, TP.HCM qua nhà xe và đơn vị vận chuyển.'],
  ['Chưa có cửa hàng có làm đại lý được không?', 'Kỹ thuật viên, trang trại lớn hoặc người am hiểu nghề nuôi muốn mở điểm bán đều có thể đăng ký; Noben sẽ trao đổi hình thức hợp tác phù hợp.'],
];

const phones = [co.hotline, ...(co.phones || [])].filter((v, i, a) => v && a.indexOf(v) === i);
const footer = (n) => `<footer class="pf"><span>${esc(co.legal)} · Tài liệu tuyển đại lý ${YEAR}</span><span>${n}</span></footer>`;

const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>Tài liệu tuyển đại lý Noben ${YEAR}</title>
<style>
@font-face{font-family:BVP;font-weight:400;src:url(${file('fonts/be-vietnam-pro-vietnamese-400-normal.woff2')}) format('woff2');unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB}
@font-face{font-family:BVP;font-weight:400;src:url(${file('fonts/be-vietnam-pro-latin-400-normal.woff2')}) format('woff2')}
@font-face{font-family:BVP;font-weight:600;src:url(${file('fonts/be-vietnam-pro-vietnamese-600-normal.woff2')}) format('woff2');unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB}
@font-face{font-family:BVP;font-weight:600;src:url(${file('fonts/be-vietnam-pro-latin-600-normal.woff2')}) format('woff2')}
@font-face{font-family:PF;src:url(${file('fonts/playfair-display-vietnamese-wght-normal.woff2')}) format('woff2');font-weight:400 900;unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB}
@font-face{font-family:PF;src:url(${file('fonts/playfair-display-latin-wght-normal.woff2')}) format('woff2');font-weight:400 900}
:root{--phi:1.61803;--ink:#0b2347;--sun:#ffc20e;--text:#13213a;--muted:#4a5b78;--line:#d6deea;--paper:#f4f7fb;
 --s1:6px;--s2:10px;--s3:16px;--s4:26px;--s5:42px;--s6:68px}
@page{size:A4;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:BVP,sans-serif;color:var(--text);font-size:10.5pt;line-height:1.618;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{width:210mm;height:297mm;position:relative;overflow:hidden;page-break-after:always;padding:20mm 18mm 22mm}
.page:last-child{page-break-after:auto}
h1,h2,h3{font-family:PF,serif;color:var(--ink);line-height:1.2;font-weight:800}
h2{font-size:26pt;margin-bottom:var(--s3)}
h3{font-size:13pt;margin-bottom:var(--s1)}
.eyebrow{font-size:8.5pt;letter-spacing:.14em;text-transform:uppercase;font-weight:600;color:#9a7300;margin-bottom:var(--s2)}
.lead{font-size:12pt;color:var(--muted);max-width:61.8%;margin-bottom:var(--s4)}
.pf{position:absolute;left:18mm;right:18mm;bottom:10mm;display:flex;justify-content:space-between;font-size:8pt;color:var(--muted);border-top:1px solid var(--line);padding-top:var(--s1)}
/* bìa */
.cover{padding:0;background:var(--ink);color:#fff}
.cover__img{position:absolute;inset:0 0 38.2% 0;background:url(${file('images/brand/banner-2.webp')}) center/cover}
.cover__img::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(11,35,71,.15),rgba(11,35,71,.95))}
.cover__logo{position:absolute;top:16mm;left:18mm;display:flex;align-items:center;gap:var(--s2);background:#fff;padding:var(--s2) var(--s3);border-radius:10px}
.cover__logo img{height:42px}
.cover__logo b{font-family:PF,serif;font-size:16pt;color:var(--ink)}
.cover__txt{position:absolute;left:18mm;right:18mm;bottom:24mm}
.cover__txt .eyebrow{color:var(--sun)}
.cover h1{color:#fff;font-size:42pt;max-width:85%;margin-bottom:var(--s3)}
.cover h1 em{font-style:normal;color:var(--sun)}
.cover p{font-size:13pt;color:#d6e0f2;max-width:61.8%}
.cover__bar{display:flex;gap:var(--s4);margin-top:var(--s4);padding-top:var(--s3);border-top:1px solid rgba(255,255,255,.25)}
.cover__bar div{font-size:9pt;color:#a9b9d6}.cover__bar b{display:block;font-family:PF,serif;font-size:20pt;color:#fff}
/* lưới */
.grid2{display:grid;grid-template-columns:61.8fr 38.2fr;gap:var(--s4)}
.cards{display:grid;grid-template-columns:1fr 1fr;gap:var(--s3)}
.card{border:1px solid var(--line);border-top:4px solid var(--sun);border-radius:10px;padding:var(--s3);background:#fff}
.card p{font-size:9.5pt;color:var(--muted)}
.card .n{font-family:PF,serif;font-weight:800;font-size:20pt;color:var(--sun);line-height:1}
.panel{background:var(--paper);border-radius:12px;padding:var(--s4)}
.ticks{list-style:none}.ticks li{padding-left:22px;position:relative;margin-bottom:var(--s2)}
.ticks li::before{content:"";position:absolute;left:0;top:6px;width:12px;height:7px;border-left:2.5px solid #1f7a4d;border-bottom:2.5px solid #1f7a4d;transform:rotate(-45deg)}
.quote{font-family:PF,serif;font-size:15pt;color:var(--ink);line-height:1.4;border-left:4px solid var(--sun);padding-left:var(--s3);margin:var(--s4) 0}
.steps{display:grid;grid-template-columns:repeat(4,1fr);gap:var(--s3);margin-bottom:var(--s5)}
.step{border-top:3px solid var(--ink);padding-top:var(--s2)}
.step p{font-size:9pt;color:var(--muted)}
/* danh mục */
.cat{margin-bottom:var(--s3);break-inside:avoid}
.cat h3{font-size:12pt;padding-bottom:4px;border-bottom:2px solid var(--sun);margin-bottom:var(--s1)}
.cat h3 small{font-family:BVP,sans-serif;font-weight:400;font-size:8.5pt;color:var(--muted)}
.plist{columns:2;column-gap:var(--s4);font-size:8.2pt;line-height:1.45}
.plist li{list-style:none;break-inside:avoid;margin-bottom:3px}
.plist b{color:var(--ink)}.plist span{color:var(--muted)}
.contact{display:grid;grid-template-columns:61.8fr 38.2fr;gap:var(--s4);background:var(--ink);color:#fff;border-radius:14px;padding:var(--s4);margin-top:var(--s4)}
.contact h3{color:#fff;font-size:18pt}.contact p{color:#d6e0f2;font-size:10pt}
.contact .big{font-family:PF,serif;font-size:24pt;color:var(--sun);font-weight:800;margin:var(--s1) 0}
.qr{background:#fff;border-radius:10px;padding:var(--s3);text-align:center;color:var(--ink);font-size:8.5pt}
.qr svg{width:100%;height:auto;display:block;margin-bottom:var(--s1)}
.faq dt{font-weight:600;color:var(--ink);margin-top:var(--s2)}.faq dd{color:var(--muted);font-size:9.5pt}
.note{font-size:8.5pt;color:var(--muted);margin-top:var(--s3)}
</style></head><body>

<section class="page cover">
  <div class="cover__img"></div>
  <div class="cover__logo"><img src="${file('images/brand/logo-noben.png')}" alt=""><b>NOBEN</b></div>
  <div class="cover__txt">
    <p class="eyebrow">Chương trình hợp tác đại lý ${YEAR}</p>
    <h1>Trở thành đại lý <em>thuốc thủy sản Noben</em></h1>
    <p>Nhập hàng trực tiếp từ nhà máy, đủ ${products.length} sản phẩm cho ao tôm, cá, có kỹ thuật viên đồng hành. Noben đang mở rộng đại lý tại các vùng nuôi trên cả nước.</p>
    <div class="cover__bar">
      <div><b>${esc(co.founded_years)}+</b>năm sản xuất</div>
      <div><b>${products.length}</b>sản phẩm</div>
      <div><b>ISO</b>9001:2015</div>
      <div><b>${esc(co.hotline)}</b>Hotline, Zalo</div>
    </div>
  </div>
</section>

<section class="page">
  <p class="eyebrow">Về Noben</p>
  <h2>Nhà sản xuất thuốc thủy sản hơn ${esc(co.founded_years)} năm</h2>
  <div class="grid2">
    <div>${(co.overview || []).map((t) => `<p style="margin-bottom:var(--s3)">${plain(t)}</p>`).join('')}
      <p class="quote">${plain(co.mission)}</p></div>
    <div class="panel"><h3>Giá trị cốt lõi</h3><ul class="ticks">${(co.values || []).map((v) => `<li>${plain(v)}</li>`).join('')}</ul>
      <h3 style="margin-top:var(--s4)">Tầm nhìn</h3><p style="font-size:9.5pt;color:var(--muted)">${plain(co.vision)}</p></div>
  </div>
  <h3 style="margin:var(--s5) 0 var(--s3)">Hỗ trợ thêm cho đại lý và đối tác</h3>
  <div class="cards">${extras.map(([t, d]) => `<div class="card"><h3>${esc(t)}</h3><p>${esc(d)}</p></div>`).join('')}</div>
  <p class="note">Phạm vi và chi phí của từng khoản hỗ trợ thêm được trao đổi cụ thể khi liên hệ.</p>
  ${footer(2)}
</section>

<section class="page">
  <p class="eyebrow">Quyền lợi đại lý</p>
  <h2>Vì sao chọn làm đại lý Noben</h2>
  <div class="cards" style="margin-bottom:var(--s5)">${benefits.map(([t, d], i) => `<div class="card"><span class="n">0${i + 1}</span><h3 style="margin-top:var(--s2)">${esc(t)}</h3><p>${esc(d)}</p></div>`).join('')}</div>
  <div class="grid2">
    <div><p class="eyebrow">Điều kiện hợp tác</p><h3 style="font-size:16pt;margin-bottom:var(--s3)">Noben tìm đại lý như thế nào</h3><ul class="ticks">${conditions.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>
    <div class="panel"><h3>Cần chuẩn bị khi liên hệ</h3><ul class="ticks" style="font-size:9.5pt"><li>Họ tên, số điện thoại, Zalo</li><li>Địa chỉ cửa hàng, vùng nuôi đang phục vụ</li><li>Nhóm sản phẩm đang bán chạy ở vùng mình</li></ul></div>
  </div>
  ${footer(3)}
</section>

<section class="page">
  <p class="eyebrow">Quy trình</p>
  <h2>4 bước trở thành đại lý</h2>
  <div class="steps">${steps.map(([t, d], i) => `<div class="step"><span class="eyebrow">Bước ${i + 1}</span><h3>${esc(t)}</h3><p>${esc(d)}</p></div>`).join('')}</div>
  <p class="eyebrow">Hỏi đáp</p>
  <h3 style="font-size:16pt">Câu hỏi thường gặp</h3>
  <dl class="faq">${faq.map(([q, a]) => `<dt>${esc(q)}</dt><dd>${esc(a)}</dd>`).join('')}</dl>
  <div class="contact">
    <div><h3>Đăng ký làm đại lý</h3>
      <p>Gọi hoặc nhắn Zalo phòng kinh doanh</p><p class="big">${esc(co.hotline)}</p>
      <p>Điện thoại: ${phones.slice(1).map(esc).join(' · ')}</p>
      <p>Email: ${esc(co.email)}</p>
      <p style="margin-top:var(--s2)">Nhà máy: ${esc(co.address)}</p>
      <p style="margin-top:var(--s2)">Web: thuysannoben.com/tuyen-dai-ly</p></div>
    <div class="qr">${qr}Quét mã để đăng ký online</div>
  </div>
  ${footer(4)}
</section>

${(() => {
  // danh mục sản phẩm: chia trang theo số dòng
  const pages = [];
  let cur = [];
  let rows = 0;
  for (const g of groups) {
    const r = Math.ceil(g.list.length / 2) * 1.6 + 3;
    if (rows + r > 40 && cur.length) { pages.push(cur); cur = []; rows = 0; }
    cur.push(g);
    rows += r;
  }
  if (cur.length) pages.push(cur);
  return pages
    .map((gs, i) => `<section class="page"><p class="eyebrow">Danh mục sản phẩm${pages.length > 1 ? ` (${i + 1}/${pages.length})` : ''}</p>${i === 0 ? `<h2>${products.length} sản phẩm Noben</h2>` : ''}
    ${gs.map((g) => `<div class="cat"><h3>${esc(g.cat.name)} <small>· ${g.list.length} sản phẩm</small></h3><ul class="plist">${g.list.map((p) => `<li><b>${esc(p.name)}</b> <span>${short(p.tagline)}</span></li>`).join('')}</ul></div>`).join('')}
    ${i === pages.length - 1 ? '<p class="note">Thành phần, liều dùng, quy cách từng sản phẩm theo hồ sơ công bố, xem tại thuysannoben.com/san-pham. Bảng giá đại lý gửi riêng khi Noben gọi lại.</p>' : ''}
    ${footer(5 + i)}</section>`)
    .join('');
})()}
</body></html>`;

(async () => {
  const htmlPath = path.join(OUT, 'tai-lieu-tuyen-dai-ly-noben.html');
  fs.writeFileSync(htmlPath, html);
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto('file://' + htmlPath, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await p.pdf({ path: path.join(OUT, 'tai-lieu-tuyen-dai-ly-noben.pdf'), format: 'A4', printBackground: true, preferCSSPageSize: true });
  await b.close();
  // bản HTML để lại chỉ dùng xem nội bộ; web chỉ phục vụ file PDF
  fs.unlinkSync(htmlPath);
  console.log('Đã xuất', path.relative(ROOT, path.join(OUT, 'tai-lieu-tuyen-dai-ly-noben.pdf')));
})();
