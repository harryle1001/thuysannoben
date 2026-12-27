// Bộ nhãn "Sang" Noben: 5 concept mới cho chai 1 lít (nhãn quấn 161,8 × 100 mm, φ).
// Giữ chất nhãn Noben đang bán (logo hình thoi, con tôm, tên to, viền sọc, "Chỉ dùng trong nuôi trồng thủy sản")
// nhưng sang hơn: nền đậm + nhũ vàng, khoảng trắng theo φ, chữ to rõ cho bà con.
//   node sang/build.js                    → cả 5 mẫu
//   node sang/build.js --chi s1           → một mẫu
// Ra sang/out/<mã>-<slug>.pdf (có tràn lề 3 mm, đưa nhà in), .png (đúng khổ, dùng dựng 3D), .html (sửa chữ).
// Nội dung lấy nguyên văn từ nhan/san-pham-son-ha.json (theo hồ sơ TCCS).
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
// Tôm khắc nét kiểu ép kim (Gemini Neon, tách thành mặt nạ trong suốt), tô nhũ vàng bằng CSS.
// Hạt giấy vẽ tay: một ô nhỏ lặp lại (nhẹ file in; lớp nhiễu SVG cũ bị trình duyệt biến thành ảnh lớn mỗi mặt nhãn).
const HAT_GIAY = 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, 'anh-tom', 'hat-giay.png')).toString('base64');
const TOM_MASK = 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, 'anh-tom', 'tom-khac-mask.png')).toString('base64');

const DIR = __dirname;
// --kieu icon: bỏ hình tôm lớn, thay bằng hàng biểu tượng nhỏ (Tôm · Cá · cách dùng) → sang/out-icon/
const KIEU = (process.argv.includes('--kieu') ? process.argv[process.argv.indexOf('--kieu') + 1] : 'khac');
// --kieu ghibli: bố cục biểu tượng + bảng màu 60-30-10 kiểu phim Ghibli → sang/out-ghibli/
const ICONS = KIEU === 'icon' || KIEU === 'ghibli' || KIEU === 'ghibli2' || KIEU === 'chuan';
const OUT = process.env.OUT_DIR ? path.resolve(process.env.OUT_DIR) : path.join(DIR, { icon: 'out-icon', ghibli: 'out-ghibli', ghibli2: 'out-ghibli2', chuan: 'out-chuan' }[KIEU] || 'out');
const args = process.argv.slice(2);
const opt = (f) => { const i = args.indexOf(f); return i > -1 ? args[i + 1] : null; };

const PHI = 1.61803;
// Khổ nhãn (mm): mặc định chai 1 lít 61,8 + 2 × 50 = 161,8 × 100; chai 500 ml: LABEL_H=80 SIDE_W=55; túi: FRONT_W theo khổ túi (tui.js truyền vào).
const H = +process.env.LABEL_H || 100, FRONT = +process.env.FRONT_W || +(H / PHI).toFixed(1), SIDE = +process.env.SIDE_W || 50, W = +(FRONT + 2 * SIDE).toFixed(1), BLEED = 3;
const A = (k) => +(H / PHI ** k).toFixed(2); // bậc φ: A(4)=14,59 · A(5)=9,02 · A(6)=5,57 · A(7)=3,44 · A(8)=2,13

const data = JSON.parse(fs.readFileSync(path.join(DIR, '..', 'nhan', 'san-pham-son-ha.json'), 'utf8'));
const LOGO = fs.readFileSync(path.join(DIR, '..', '..', '..', 'public', 'images', 'brand', 'logo-noben.svg'), 'utf8').replace(/^[\s\S]*?<svg /, '<svg ');
const CR = `<svg viewBox="0 0 100 100"><path d="M47 13A37 37 0 1 0 47 87" fill="none" stroke="currentColor" stroke-width="12"/><path d="M55 13A37 37 0 0 1 86 56" fill="none" stroke="currentColor" stroke-width="12"/><path d="M53 48L94 92H72L53 70Z" fill="currentColor"/></svg>`;

// 5 concept: màu theo tỷ lệ φ (nền chính 61,8% · màu phụ 38,2% · nhũ vàng điểm nhấn).
const CONCEPTS = {
  s1: { ten: 'Đỏ Vang Ép Kim', slug: 'super-aqua-80', serif: true, tom: 'the',
    bg: 'radial-gradient(120% 80% at 50% 38%, #9b1426 0%, #6e0b1a 61.8%, #3f0610 100%)', ink: '#fff', gold: '#d6b46a', sub: '#f3dfb3',
    side: '#fbf6ec', head: '#7d0f1f', text: '#2a1a16', rule: '#d6b46a', band: ['#7d0f1f', '#d6b46a', '#14306e'] },
  s2: { ten: 'Xanh Hoàng Gia', slug: 'hepaliver-fs', serif: false, tom: 'the',
    bg: 'linear-gradient(160deg, #13357a 0%, #0b2257 61.8%, #061535 100%)', ink: '#fff', gold: '#d9b766', sub: '#cfe0ff',
    side: '#f7f8fc', head: '#0b2257', text: '#1a2236', rule: '#c9a85c', band: ['#0b2257', '#d9b766', '#b8152b'] },
  s3: { ten: 'Trắng Ngọc Trai', slug: 'aminovit', serif: false, light: true, tom: 'su',
    bg: 'linear-gradient(180deg, #fffdf8 0%, #f7efdf 100%)', ink: '#9a1325', gold: '#b8924a', sub: '#5b4636',
    side: '#fffdf8', head: '#9a1325', text: '#2b211b', rule: '#b8924a', band: ['#9a1325', '#b8924a', '#14306e'] },
  s4: { ten: 'Ngọc Lục Bảo', slug: 'aqua-biotic', serif: true, tom: 'the',
    bg: 'radial-gradient(130% 90% at 30% 20%, #126652 0%, #0b4a3c 61.8%, #052a22 100%)', ink: '#fff', gold: '#dcc07a', sub: '#cfeee2',
    side: '#f6faf7', head: '#0b4a3c', text: '#17261f', rule: '#c4a660', band: ['#0b4a3c', '#dcc07a', '#9a1325'] },
  s5: { ten: 'Đen Vàng Kim', slug: 'ben-iq', serif: true, tom: 'the',
    bg: 'radial-gradient(110% 80% at 50% 35%, #2a2622 0%, #16130f 61.8%, #0a0907 100%)', ink: '#f4e6c3', gold: '#cfa955', sub: '#e9d6a8',
    side: '#f8f4ea', head: '#1c1813', text: '#231e17', rule: '#cfa955', band: ['#1c1813', '#cfa955', '#a3121f'] },
};
// Bảng màu 60-30-10 kiểu phim Ghibli (màu thiên nhiên dịu, giấy kem vẽ tay):
// 60% chủ đạo = nền hai mặt bên · 30% phụ = mặt trước · 10% nhấn = khung, biểu tượng, tiêu đề phụ, sọc viền.
const gb = (sec, hi, lo) => `radial-gradient(120% 75% at 50% 30%, ${hi} 0%, ${sec} 55%, ${lo} 100%)`;
const GHIBLI = {
  s1: { ic: 'tem', ten: 'Đồng Cỏ Mùa Hạ', slug: 'super-aqua-80', serif: true,
    bg: gb('#5d8a4e', '#7aa463', '#3f6636'), ink: '#fbf5e4', gold: '#f0b847', sub: '#e9f0d6',
    side: '#f6efdc', head: '#3f6636', text: '#2e2a1f', rule: '#e0a43a', band: ['#5d8a4e', '#f0b847', '#5d8a4e'] },
  s2: { ic: 'rang', ten: 'Bầu Trời Xanh', slug: 'hepaliver-fs', serif: false,
    bg: gb('#4a82b0', '#6aa2cc', '#30608c'), ink: '#ffffff', gold: '#f2c14e', sub: '#e2eef8',
    side: '#f1f4ef', head: '#30608c', text: '#1f2a33', rule: '#e5573a', band: ['#4a82b0', '#e5573a', '#4a82b0'] },
  s3: { ic: 'gach', ten: 'Hoàng Hôn Biển', slug: 'aminovit', serif: false,
    bg: gb('#c4664a', '#d9866a', '#9c4a34'), ink: '#fff6ea', gold: '#ffd889', sub: '#fbe3d4',
    side: '#f8ecdb', head: '#9c4a34', text: '#33241c', rule: '#2f5d7c', band: ['#c4664a', '#2f5d7c', '#c4664a'] },
  s4: { ic: 'vom', ten: 'Rừng Sâu', slug: 'aqua-biotic', serif: true,
    bg: gb('#2f5e50', '#447a69', '#1f4238'), ink: '#f5f1e3', gold: '#f2c14e', sub: '#d8ece2',
    side: '#eef1e4', head: '#1f4238', text: '#1d2a24', rule: '#e0a43a', band: ['#2f5e50', '#f2c14e', '#2f5e50'] },
  s5: { ic: 'sao', ten: 'Đêm Đầy Sao', slug: 'ben-iq', serif: true,
    bg: gb('#2b3d63', '#3f5684', '#1b2847'), ink: '#fbf3dc', gold: '#f4d35e', sub: '#dfe5f3',
    side: '#f3efe5', head: '#1b2847', text: '#22242c', rule: '#f4d35e', band: ['#2b3d63', '#f4d35e', '#2b3d63'] },
};
// --kieu chuan: bộ chuẩn đồng bộ theo mẫu SUPER AQUA 80 — cùng bố cục, chữ serif, 3 con tem có biểu tượng; chỉ khác màu.
// Bộ chuẩn 19 sản phẩm: màu 60-30-10 theo nhóm sản phẩm (cùng nhóm cùng màu); 5 mẫu đã duyệt giữ màu riêng.
const gp = (ten, sec, hi, lo, head, side, gold = '#f2c14e', ink = '#fbf5e4', sub = '#eef0e2', text = '#25231d', rule = gold) =>
  ({ ten, bg: gb(sec, hi, lo), ink, gold, sub, side, head, text, rule, band: [sec, gold, sec] });
const PAL = {
  ...Object.fromEntries(Object.entries(GHIBLI).map(([k, v]) => [k, v])),
  'ao-sen': gp('Ao Sen', '#3f8a86', '#5aa6a1', '#2a6663', '#2a6663', '#eef3ee'),
  'da-nui': gp('Đá Núi', '#5b6b7a', '#76879a', '#3f4c59', '#3f4c59', '#f1f1eb'),
  'suong-som': gp('Sương Sớm', '#3d7b8f', '#5a98ac', '#285968', '#285968', '#eff3f2'),
  'co-lau': gp('Cỏ Lau', '#6f7a3a', '#8a9650', '#4f5828', '#4f5828', '#f4f1e2'),
  'dat-nau': gp('Đất Nâu', '#8a5a3c', '#a8754f', '#653f28', '#653f28', '#f6efe3'),
  'cam-chin': gp('Cam Chín', '#c47628', '#da9244', '#99581a', '#99581a', '#f8efe0', '#ffe39a', undefined, undefined, undefined, '#c9962a'),
  'lua-chin': gp('Lúa Chín', '#9c7f2a', '#b89a40', '#735d1c', '#735d1c', '#f7f1df', '#fff0b8', undefined, undefined, undefined, '#b8862a'),
  'man-chin': gp('Mận Chín', '#7d3f5e', '#9a5878', '#5a2a42', '#5a2a42', '#f6eef0'),
};
const PAL_SP = { 'super-aqua-80': 's1', 'hepaliver-fs': 's2', 'aminovit': 's3', 'aqua-biotic': 's4', 'ben-iq': 's5' };
const PAL_LOAI = { 'sat-trung': 's5', gan: 's2', 'dinh-duong': 's3', 'loi-khuan': 's4', 'xu-ly-tao': 'ao-sen', 'nam-ky-sinh': 'ao-sen', 'kim-loai': 'da-nui', 'vi-sinh': 'suong-som', 'khi-doc': 'co-lau', khoang: 'dat-nau', vitamin: 'cam-chin', men: 'lua-chin', acid: 'man-chin' };
const palOf = (p) => PAL[PAL_SP[p.slug] || PAL_LOAI[p.loai] || 's5'];
const SET = KIEU === 'chuan' ? Object.fromEntries(Object.entries(GHIBLI).map(([k, v]) => [k, { ...v, ic: 'tem', serif: true }])) : KIEU.startsWith('ghibli') ? GHIBLI : CONCEPTS;
// Biểu tượng nét mảnh (khung 24), cùng bộ với nhãn mẫu T.
const IC = {
  tom: '<path d="M17 5.5c-5.5 0-9.5 3.4-9.5 8.3 0 3.3 2.4 5.7 5.7 5.7"/><path d="M13.2 19.5l-3.4 2.6M13.2 19.5l.6 3"/><path d="M10.4 9.5l2.4 2.6M8.6 12.6l3.2 1.4M8.6 16l3.2-.4"/><path d="M17 5.5c2.2-.9 4.4-.6 5.8.6M17 5.5c.6-1.9 2.6-3.4 5.2-3.4"/><circle cx="16.4" cy="8.2" r=".9" fill="currentColor" stroke="none"/>',
  ca: '<path d="M2.8 12c3.4-5.6 10.6-6.2 15.4 0-4.8 6.2-12 5.6-15.4 0z"/><path d="M18.2 12l3.8-3.8v7.6z"/><path d="M9.6 7.6c.8 1.4 1.2 2.9 1.2 4.4s-.4 3-1.2 4.4"/><circle cx="6.6" cy="11" r=".9" fill="currentColor" stroke="none"/>',
  'tat-ao': '<path d="M12 3.5c2.4 3 3.6 5 3.6 6.8a3.6 3.6 0 01-7.2 0c0-1.8 1.2-3.8 3.6-6.8z"/><path d="M3 18.5c1.5-1.3 3-1.3 4.5 0s3 1.3 4.5 0 3-1.3 4.5 0 3 1.3 4.5 0"/>',
  'tron-an': '<path d="M4 12h16a8 8 0 01-16 0z"/><circle cx="9" cy="8.5" r="1.2"/><circle cx="13" cy="7" r="1.2"/><circle cx="15.5" cy="9.5" r="1.2"/>',
};
// Biểu tượng đặc (dùng cho tem, ruy-băng, ô gạch) — mỗi mẫu một cách trình bày, không lặp một kiểu.
const ICS = {
  tom: '<g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M17 5.5c-5.5 0-9.5 3.4-9.5 8.3 0 3.3 2.4 5.7 5.7 5.7"/><path d="M13.2 19.5l-3.4 2.6M13.2 19.5l.6 3"/><path d="M17 5.5c2.2-.9 4.4-.6 5.8.6M17 5.5c.6-1.9 2.6-3.4 5.2-3.4"/></g><path d="M10.4 9.5l2.4 2.6M8.6 12.6l3.2 1.4M8.6 16l3.2-.4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',
  ca: '<path d="M2.4 12c3.6-6 11-6.6 16 0-5 6.6-12.4 6-16 0z" fill="currentColor"/><path d="M17.6 12l4.4-4.4v8.8z" fill="currentColor"/><circle cx="6.8" cy="11" r="1.1" fill="var(--hole,#fff)"/>',
  'tat-ao': '<path d="M12 2.6c2.8 3.4 4.2 5.7 4.2 7.8a4.2 4.2 0 01-8.4 0c0-2.1 1.4-4.4 4.2-7.8z" fill="currentColor"/><path d="M2.6 18.6c1.6-1.4 3.2-1.4 4.7 0s3.1 1.4 4.7 0 3.2-1.4 4.7 0 3.1 1.4 4.7 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  'tron-an': '<path d="M3.4 11.5h17.2a8.6 8.6 0 01-17.2 0z" fill="currentColor"/><circle cx="8.8" cy="7.8" r="1.7" fill="currentColor"/><circle cx="13" cy="5.8" r="1.7" fill="currentColor"/><circle cx="15.8" cy="8.8" r="1.5" fill="currentColor"/>',
};
// Bộ biểu tượng riêng của Noben (Gemini): 'icon-mem' = mềm mại, hiền (mặc định) · 'icon' = khắc dấu linocut. Đổi bằng --bo-icon icon
const BO_ICON = process.argv.includes('--bo-icon') ? process.argv[process.argv.indexOf('--bo-icon') + 1] : 'icon-mem';
// — khác bộ nét mảnh của Thủy Sản Tím.
const ICON_NB = Object.fromEntries(['tom', 'ca', 'tat-ao', 'tron-an'].map((k) => [k, 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, 'anh-tom', BO_ICON, k + '.png')).toString('base64')]));
const icSolid = (k) => `<svg viewBox="0 0 24 24">${ICS[k]}</svg>`;
// Tem răng cưa (đường viền 24 răng)
const TEM = (() => { const n = 24, pts = []; for (let i = 0; i < n * 2; i++) { const a = Math.PI * i / n, r = i % 2 ? 46 : 50; pts.push(`${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`); } return `<svg viewBox="0 0 100 100" class="tem-bg"><polygon points="${pts.join(' ')}" fill="currentColor"/><circle cx="50" cy="50" r="39" fill="none" stroke="var(--hole)" stroke-width="1.6" stroke-dasharray="2.2 2.6"/></svg>`; })();
function iconBlock(p, c) {
  const items = [['tom', 'Tôm'], ['ca', 'Cá'], [p.cach_dung, CACH[p.cach_dung] || '']];
  const st = KIEU === 'ghibli2' || KIEU === 'chuan' ? c.ic : 'tron';
  if (st === 'tem') return `<div class="icons ic-tem">${items.map(([k, t]) => `<div class="ic"><i>${TEM}<b style="-webkit-mask-image:url(${ICON_NB[k]});mask-image:url(${ICON_NB[k]})"></b></i><span>${esc(t)}</span></div>`).join('')}</div>`;
  if (st === 'rang') return `<div class="icons ic-rang"><div class="rib">${items.map(([k, t]) => `<span class="it"><i>${icSolid(k)}</i>${esc(t)}</span>`).join('<em>✦</em>')}</div></div>`;
  if (st === 'gach') return `<div class="icons ic-gach">${items.map(([k, t]) => `<div class="ic"><i>${icSolid(k)}</i><span>${esc(t)}</span></div>`).join('')}</div>`;
  if (st === 'vom') return `<div class="icons ic-vom">${items.map(([k, t]) => `<div class="ic"><i>${icSvg(k)}</i><span>${esc(t)}</span></div>`).join('')}</div>`;
  if (st === 'sao') return `<div class="icons ic-sao"><svg class="chom" viewBox="0 0 100 30" preserveAspectRatio="none"><path d="M10 22 Q30 4 50 14 T90 22" fill="none" stroke="currentColor" stroke-width=".5" stroke-dasharray="1 2.2"/></svg>${items.map(([k, t], i) => `<div class="ic s${i}"><i>${icSvg(k)}<u></u><u></u><u></u></i><span>${esc(t)}</span></div>`).join('')}</div>`;
  return `<div class="icons">${items.map(([k, t]) => `<div class="ic"><i>${icSvg(k)}</i><span>${esc(t)}</span></div>`).join('<b class="sep"></b>')}</div>`;
}
const icSvg = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg>`;
const LOAI = { 'sat-trung': 'Sát trùng nước', gan: 'Chức năng gan', 'dinh-duong': 'Bổ sung protein', 'loi-khuan': 'Lợi khuẩn tiêu hóa', 'vi-sinh': 'Vi sinh xử lý nước', 'khi-doc': 'Hấp thu khí độc', khoang: 'Khoáng chất', 'xu-ly-tao': 'Xử lý tảo', 'nam-ky-sinh': 'Nấm · ký sinh trùng', 'kim-loai': 'Khử kim loại nặng', vitamin: 'Vitamin C · khoáng', men: 'Men tiêu hóa', acid: 'Acid hữu cơ' };
const CACH = { 'tat-ao': 'Tạt ao', 'tron-an': 'Trộn ăn' };

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const SUP = { '⁰': 0, '¹': 1, '²': 2, '³': 3, '⁴': 4, '⁵': 5, '⁶': 6, '⁷': 7, '⁸': 8, '⁹': 9 };
const rich = (s) => esc(s).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (m) => `<sup>${[...m].map((c) => SUP[c]).join('')}</sup>`);
// Dòng có "Nhãn: nội dung" → in đậm phần nhãn.
const lead = (s) => { const m = /^([^:]{3,60}):\s*(.+)$/.exec(s); return m ? `<b>${rich(m[1])}:</b> ${rich(m[2])}` : rich(s); };

function fontFaces() {
  const F = path.join(DIR, '..', 'nhan', 'fonts');
  const VI = 'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB';
  const LA = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
  const face = (fam, file, w, st, range) => `@font-face{font-family:'${fam}';src:url(data:font/woff2;base64,${fs.readFileSync(path.join(F, file)).toString('base64')}) format('woff2');font-weight:${w};font-style:${st};unicode-range:${range}}`;
  const out = [];
  for (const [sub, r] of [['latin', LA], ['vietnamese', VI]]) {
    for (const w of [600, 700]) out.push(face('Cormorant', `cormorant-garamond-${sub}-${w}-normal.woff2`, w, 'normal', r));
    out.push(face('Cormorant', `cormorant-garamond-${sub}-500-italic.woff2`, 500, 'italic', r));
    for (const [fam, file] of [['Playfair', 'playfair-display'], ['Fraunces', 'fraunces']]) out.push(face(fam, `${file}-${sub}-700-normal.woff2`, 700, 'normal', r));
    for (const w of [400, 500, 600, 700]) out.push(face('BVP', `be-vietnam-pro-${sub}-${w}-normal.woff2`, w, 'normal', r));
  }
  return out.join('\n');
}

// Viền sọc 3 màu (kế thừa dải sọc đỏ – xanh trên nhãn Noben đang bán), mảnh và tinh hơn.
const bands = (c, pos) => `<div class="band ${pos}"><i style="background:${c.band[0]}"></i><i style="background:${c.band[1]}"></i><i style="background:${c.band[2]}"></i></div>`;

// Huy hiệu "Vi sinh công nghệ cao" (anh chốt 10/12): hoa văn tần số vũ trụ (hoa sự sống 7 vòng + 2 vòng sóng cộng hưởng),
// chữ chạy vòng; đặt góc dưới phải trong khung, ngang dòng khối lượng. Chỉ SP có Bacillus.
const VI_SINH = (p) => p.thanh_phan.some((t) => /bacillus/i.test(t));
function badgeViSinh(c0) {
  const ink = (String(c0.bg).match(/#[0-9a-f]{6}/gi) || ['#1d2a3a']).slice(-2)[0]; // tông đậm của nền nhãn
  const f = (v) => v.toFixed(2), C = 50;
  const r0 = 50 / PHI ** 3; // vòng hoa sự sống
  const hoa = [[0, 0], ...[0, 1, 2, 3, 4, 5].map((i) => [r0 * Math.cos(i * Math.PI / 3), r0 * Math.sin(i * Math.PI / 3)])]
    .map(([x, y]) => `<circle cx="${f(C + x)}" cy="${f(C + y)}" r="${f(r0)}"/>`).join('');
  const song = (R, a, n) => { const pts = []; for (let i = 0; i <= 360; i += 2) { const t = i * Math.PI / 180, r = R + a * Math.sin(n * t); pts.push(`${f(C + r * Math.cos(t))},${f(C + r * Math.sin(t))}`); } return `<polyline points="${pts.join(' ')}"/>`; };
  const Rt = 50 / PHI ** 0.45; // vòng chữ
  return `<svg class="vs-badge" viewBox="0 0 100 100" aria-label="Vi sinh công nghệ cao">
  <defs><path id="vs-vong" d="M${f(C - Rt)} ${C} a${f(Rt)} ${f(Rt)} 0 1 1 ${f(2 * Rt)} 0 a${f(Rt)} ${f(Rt)} 0 1 1 ${f(-2 * Rt)} 0"/></defs>
  <circle cx="50" cy="50" r="50" fill="var(--gold)"/>
  <circle cx="50" cy="50" r="${f(50 - 50 / PHI ** 6)}" fill="none" stroke="${ink}" stroke-width=".8"/>
  <text font-family="BVP" font-weight="700" font-size="${f(50 / PHI ** 3.1)}" letter-spacing="1.1" fill="${ink}"><textPath href="#vs-vong" startOffset="0" textLength="${f(2 * Math.PI * Rt * 0.985)}" lengthAdjust="spacing">VI SINH ✦ CÔNG NGHỆ CAO ✦</textPath></text>
  <circle cx="50" cy="50" r="${f(50 / PHI ** 0.95)}" fill="none" stroke="${ink}" stroke-width="1"/>
  <g fill="none" stroke="${ink}" stroke-width=".9">${song(50 / PHI ** 1.15, 50 / PHI ** 6.5, 13)}${song(50 / PHI ** 1.45, 50 / PHI ** 7, 8)}${hoa}<circle cx="50" cy="50" r="${f(2 * r0)}"/></g>
  <circle cx="50" cy="50" r="${f(50 / PHI ** 6)}" fill="${ink}"/>
</svg>`;
}

function front(p, c) {
  const tp = p.thanh_phan[0].split(/:\s*/);
  const active = `${tp[0].replace(/\s*\(min\)\s*/i, ' ').trim()} ${tp[1] || ''}`.trim();
  // Tên ≥ 3 chữ: xuống dòng sau chữ đầu (SUPER / AQUA 80), không để chữ số lẻ một dòng.
  const w = p.ten.split(/\s+/);
  const name = (w.length >= 3 ? esc(w[0]) + '<br>' + esc(w.slice(1).join(' ')) : esc(p.ten)).replace(/\s*-\s*/g, '‑');
  return `<section class="front">
  <div class="frame"></div>
  <div class="top">
    <div class="logo">${LOGO}</div>
    <div class="cert"><span>ISO 9001:2015</span><i class="dot"></i><span class="cr">${CR}VINACERT</span></div>
  </div>
  <div class="cat"><i></i><span>${esc(LOAI[p.loai] || '')}</span><i></i></div>
  <h1 class="name">${name}</h1>
  <div class="active${active.length > 26 ? ' dai' : ''}">${rich(active)}</div>
  ${ICONS ? iconBlock(p, c) : '<div class="tom"><div class="art"></div></div>'}
  <div class="bottom">
    <div class="foot">
      ${ICONS ? '' : `<div class="use">${esc(CACH[p.cach_dung] || '')}</div>`}
      ${VI_SINH(p) ? badgeViSinh(c) : ''}<div class="vol"><small>${p.dang === 'chai' ? 'Thể tích thực' : 'Khối lượng tịnh'}</small><b>${esc(p.the_tich)}</b></div>
    </div>
    <div class="only">Chỉ dùng trong nuôi trồng thủy sản</div>
  </div>
</section>`;
}

const cau = (x) => { let t = String(x).trim().replace(/\.{3,}/g, '…').replace(/\s*[,;]+\s*\.?$/, '.').replace(/\.\s*,/g, '.').replace(/,\s*\./g, '.').replace(/(^|[^.])\.\.(?!\.)/g, '$1.'); if (!/[.…:!?]$/.test(t)) t += '.'; return t; };
// Địa chỉ trên nhãn luôn kết thúc bằng "Việt Nam".
const vn = (d) => (/việt nam\s*$/i.test(d) ? d : `${String(d).trim().replace(/[,.]\s*$/, '')}, Việt Nam`);
// Dòng "lưu ý" (Lưu ý, ngưng trước thu hoạch, thời hạn sử dụng, lắc đều, ủ sục khí…) tách sang mục Lưu ý ở mặt trái.
const LUU_Y = /^(lưu ý|ngưng sử dụng|thời hạn sử dụng|lắc đều|lắc kỹ|có thể ủ|không sử dụng)/i;
// Bản in decal (IN_DECAL=1): bỏ bóng đổ mềm (raster xám dưới chữ/logo, in ra bị nhòe quanh chữ trắng); chữ trắng sạch, nét gọn.
// Anh chốt 13/12: nền vùng thông tin/HDSD (mặt bên) TRẮNG tinh 0/0/0/0 cho cả bộ, bỏ vân giấy mặt bên; mặt trước giữ khối màu.
const IN_DECAL_CSS = '.name{text-shadow:none!important}.logo,.vs-badge{filter:none!important}:root{--side:#ffffff!important}.side{background:#ffffff!important}.side::after{display:none!important}';
const hdsd = (p) => p.huong_dan.filter((x) => !/tránh xa trẻ em|tầm tay trẻ em/i.test(x));
const luuY = (p) => hdsd(p).filter((x) => LUU_Y.test(x.trim())).map((x) => x.trim().replace(/^lưu ý\s*:\s*/i, ''));
function left(p) {
  const rows = p.thanh_phan.map((t) => t.replace(/1 lit/g, '1 lít')).map((t) => { const m = t.split(/:\s*(?=[^:]*$)/); return m.length > 1 ? `<div class="row"><span>${rich(m[0])}</span><b>${rich(m[1])}</b></div>` : `<div class="row one"><span>${rich(t)}</span></div>`; }).join('');
  return `<section class="side left"><div class="fit">
  <h2>Thành phần <em>(trong ${p.dang === 'chai' ? '1 lít' : '1 kg'})</em></h2><div class="tbl">${rows}</div>
  <h2>Công dụng</h2><ul>${p.cong_dung.map((s) => `<li>${lead(cau(s))}</li>`).join('')}</ul>
  </div>${cty(p)}</section>`;
}

// Khối công ty kiểu "nhà phân phối": logo + tên, địa chỉ, liên hệ, nơi phối trộn / san chiết và đóng gói.
function cty(p) {
  const sx = data.san_xuat;
  const dg = p.dang === 'chai' ? 'san chiết và đóng gói' : 'phối trộn và đóng gói';
  return `<div class="cty">
  <div class="cty-hd"><div class="cty-logo">${LOGO}</div><b class="cty-ten">${esc(sx.ten)}</b></div>
  <p><b>Địa chỉ:</b> ${esc(vn(sx.dia_chi))}</p>
  <p class="row"><span class="k"><b>Hotline:</b> ${esc([data.phan_phoi.hotline, data.phan_phoi.zalo].filter(Boolean).join(' - '))}</span><span class="k"><b>Website:</b> ${esc(data.phan_phoi.web)}</span>${p.email ? `<span class="k"><b>Email:</b> ${esc(p.email)}</span>` : ''}</p>
  <p><b>Sản phẩm được ${dg} tại:</b> ${esc(vn(sx.dia_chi))}</p>
  </div>`;
}

function right(p) {
  return `<section class="side right"><div class="fit">
  <h2>Hướng dẫn sử dụng</h2><ol>${hdsd(p).filter((x) => !LUU_Y.test(x.trim())).map((x) => `<li>${lead(cau(x))}</li>`).join('')}</ol>
  ${luuY(p).length ? `<h2>Lưu ý</h2><ul>${luuY(p).map((x) => `<li>${lead(cau(x))}</li>`).join('')}</ul>` : ''}
  <h2>Bảo quản</h2><p>${esc(cau(String(p.bao_quan).replace(/\s*Để xa tầm tay trẻ em\.?/i, '')))}</p>
  <p class="cb"><b>Cảnh báo:</b> Đậy kín sản phẩm sau khi sử dụng. Để xa tầm tay trẻ em.</p>
  </div><div class="legal">
  <p class="row ma"><span class="k"><b>Mã số tiếp nhận:</b> ${esc(p.ma_so)}</span><span class="k"><b>TCCS:</b> ${esc(p.tccs)}</span><span class="k"><b>Quy cách:</b> ${esc(p.quy_cach)}</span></p>
  <div class="rule"></div>
  <div class="lotlines"><p><b>Số lô:</b></p><p><b>NSX:</b></p><p><b>HSD:</b></p></div>
  </div></section>`;
}

function css(c) {
  // FONT_TEN: font chữ tên sản phẩm (Cormorant = giống Thủy Sản Tím; Playfair / Fraunces = riêng Noben).
  const nameFont = c.serif ? `${process.env.FONT_TEN || 'Cormorant'},'Times New Roman',serif` : 'BVP,sans-serif';
  return `${fontFaces()}
@page{size:${W + 2 * BLEED}mm ${H + 2 * BLEED}mm;margin:0}
:root{--phi:${PHI};--gold:${c.gold};--ink:${c.ink};--sub:${c.sub};--head:${c.head};--text:${c.text};--rule:${c.rule};--side:${c.side}}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${W + 2 * BLEED}mm;height:${H + 2 * BLEED}mm;background:var(--side);-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:BVP,sans-serif;color:var(--text);position:relative;overflow:hidden}
.sheet{position:absolute;left:0;top:0;width:${W + 2 * BLEED}mm;height:${H + 2 * BLEED}mm;display:flex}
body.trim .sheet{left:-${BLEED}mm;top:-${BLEED}mm}
body.trim{width:${W}mm;height:${H}mm}
.band{position:absolute;left:0;right:0;height:${A(7) + BLEED}mm;display:flex;flex-direction:column;z-index:3}
.band.t{top:0}.band.b{bottom:0;flex-direction:column-reverse}
.band i{display:block}.band i:nth-child(1){flex:${PHI * PHI}}.band i:nth-child(2){flex:.6}.band i:nth-child(3){flex:1}
/* mặt bên */
.side{position:relative;width:${SIDE + BLEED}mm;height:100%;padding:${BLEED + A(6)}mm ${A(7)}mm ${BLEED + A(6)}mm;display:flex;flex-direction:column;background:var(--side)}
.side.left{padding-left:${BLEED + A(6) - 1}mm}.side.right{padding-right:${BLEED + A(6) - 1}mm}
.fit{flex:1;overflow:hidden;font-size:var(--fs,2.1mm);line-height:1.42;padding-top:.45em}
h2{font-family:BVP;font-weight:700;font-size:1.08em;letter-spacing:.14em;text-transform:uppercase;color:var(--head);margin:.95em 0 .5em;display:flex;align-items:center;gap:1.6mm}
h2:first-child{margin-top:0}
h2::after{content:'';flex:1;height:.22mm;background:linear-gradient(90deg,var(--rule),transparent)}
h2 em{font-style:normal;font-weight:500;letter-spacing:0;text-transform:none;font-size:.86em;color:var(--text)}
ul,ol{list-style:none}
li{position:relative;padding-left:1.15em;margin-bottom:.38em}
ul li::before{content:'';position:absolute;left:.1em;top:.52em;width:.42em;height:.42em;transform:rotate(45deg);background:var(--rule)}
ol{counter-reset:n}ol li{counter-increment:n;padding-left:max(1.7em, 3.4mm)}
/* số thứ tự nằm giữa vòng tròn, vòng đủ rộng để nét không chạm chữ số (đơn vị em của chính số: 1,62 em ≈ 1,17 em chữ dòng) */
ol li::before{content:counter(n);position:absolute;left:0;top:.17em;width:max(1.62em, 2.6mm);height:max(1.62em, 2.6mm);aspect-ratio:1;flex:none;border-radius:50%;background:var(--head);color:#fff;font-size:max(.72em, 1.4mm);font-weight:700;display:flex;align-items:center;justify-content:center;line-height:1;font-variant-numeric:lining-nums tabular-nums;box-sizing:border-box;padding-top:.04em}
b{font-weight:700;color:var(--head)}
.tbl .row{display:flex;justify-content:space-between;gap:2mm;padding:.34em 0;border-bottom:.18mm solid color-mix(in srgb,var(--rule) 55%,transparent)}
.tbl .row b{white-space:nowrap}
.barcode{margin-top:${A(7)}mm;align-self:flex-start;width:${A(4) * 1.6}mm;height:${A(5)}mm;border:.25mm dashed var(--rule);display:flex;align-items:center;justify-content:center;font-size:1.62mm;letter-spacing:.16em;text-transform:uppercase;color:var(--text)}
.legal{font-size:1.85mm;line-height:1.42;margin-top:${A(8)}mm}
.legal .row{display:flex;flex-wrap:wrap;column-gap:${A(7)}mm}
.legal .k{white-space:nowrap}
.legal .rule{height:.3mm;background:var(--rule);margin:.2em 0 .55em}
.lotlines{margin-top:${A(8)}mm;display:flex;flex-direction:column;gap:.9mm}
.lotlines p{display:flex;align-items:flex-end;gap:1.2mm;margin:0}

.legal p{margin-bottom:.32em}
.lot{display:flex;gap:1.6mm;margin:.6em 0 .7em}
.lot span{flex:1;height:${A(6)}mm;border:.3mm solid var(--head);border-radius:.8mm;padding:.5mm 1mm;font-size:1.62mm;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--head)}
.mfr,.hot{font-size:1.75mm}
.only-sau{text-wrap:balance;margin-top:${A(8)}mm;padding-top:${A(8)}mm;border-top:.3mm solid var(--rule);font-size:1.95mm;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--text);line-height:1.5}
.cb{margin-top:.6em}
.cty{margin-top:${A(8)}mm;padding-top:${A(8)}mm;border-top:.3mm solid var(--rule);font-size:1.75mm;line-height:1.42}
.cty p{margin-bottom:.32em}.cty .row{display:flex;flex-wrap:wrap;column-gap:${A(7)}mm}
.side.right .legal{margin-top:${A(8)}mm}.side.right .lotlines{margin-top:${A(8)}mm;flex-direction:row;flex-wrap:wrap;row-gap:.9mm}.side.right .lotlines p{flex:1 0 50%}.side.right .lotlines p:first-child{flex-basis:100%}.cty .k{white-space:nowrap}
.cty-hd{display:flex;align-items:center;gap:1.6mm;margin-bottom:.6em}
.cty-logo{width:${A(6)}mm;height:${A(6)}mm;flex:none}.cty-logo svg{width:100%;height:100%}
.cty-ten{font-size:2.1mm;letter-spacing:.06em}
/* mặt trước */
.front{position:relative;width:${FRONT}mm;height:100%;background:${c.bg};color:var(--ink);display:flex;flex-direction:column;align-items:center;text-align:center;padding:${BLEED + A(6)}mm ${A(6)}mm ${BLEED + A(5)}mm;overflow:hidden}
${KIEU.startsWith('ghibli') || KIEU === 'chuan' ? `.front::after,.side::after{content:'';position:absolute;inset:0;pointer-events:none;opacity:.16;mix-blend-mode:multiply;background:url(${HAT_GIAY}) repeat;background-size:9mm 9mm}
.side{position:relative}.side>*{position:relative;z-index:1}` : ''}
.front::before{content:'';position:absolute;inset:0;background:radial-gradient(60% 40% at 50% 64%,${c.light ? 'rgba(184,146,74,.10)' : 'rgba(255,255,255,.07)'},transparent 70%);pointer-events:none}
.frame{position:absolute;left:${A(7)}mm;right:${A(7)}mm;top:${BLEED + A(6)}mm;bottom:${BLEED + A(6)}mm;border:.3mm solid var(--gold);outline:.15mm solid var(--gold);outline-offset:-1mm;opacity:.85;pointer-events:none}
.top{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;gap:1.2mm;margin-top:${A(8)}mm}
.vs-badge{position:absolute;z-index:3;right:${A(6)}mm;bottom:0;width:${A(5) * (FRONT >= 70 ? 1.15 : 1)}mm;height:${A(5) * (FRONT >= 70 ? 1.15 : 1)}mm;filter:drop-shadow(0 .3mm .5mm rgba(0,0,0,.3))}
.logo{width:${A(5) * 1.15}mm;height:${A(5) * 1.15}mm;filter:drop-shadow(0 .5mm .8mm rgba(0,0,0,.35))}
.logo svg{width:100%;height:100%}
.cert{display:flex;align-items:center;gap:1.4mm;font-size:1.62mm;font-weight:600;letter-spacing:.14em;color:var(--sub)}
.cert .dot{width:.8mm;height:.8mm;border-radius:50%;background:var(--gold)}
.cert .cr{display:inline-flex;align-items:center;gap:.7mm}.cert .cr svg{width:2.4mm;height:2.4mm;color:var(--gold)}
.cat{position:relative;z-index:2;display:flex;align-items:center;gap:1.6mm;margin-top:${A(7)}mm;font-size:1.85mm;font-weight:600;letter-spacing:.26em;text-transform:uppercase;color:var(--gold);white-space:nowrap}
.cat i{width:${A(6)}mm;height:.25mm;background:var(--gold)}
.name{position:relative;z-index:2;font-family:${nameFont};font-weight:700;font-size:var(--nfs,10mm);line-height:.98;letter-spacing:${c.serif ? '.01em' : '-.01em'};margin-top:${A(8)}mm;max-width:100%;color:var(--ink);${c.light ? '' : 'text-shadow:0 .4mm 1.2mm rgba(0,0,0,.35);'}}
.active{position:relative;z-index:2;margin-top:${A(7)}mm;padding:.9mm ${A(7)}mm;border:.25mm solid var(--gold);border-radius:5mm;font-size:2.1mm;font-weight:600;color:var(--gold);white-space:nowrap;max-width:${FRONT - 2 * A(6)}mm;line-height:1.3}
.active.dai{white-space:normal;text-wrap:balance;font-size:1.85mm;border-radius:2.6mm}
.tom{position:relative;z-index:1;flex:1;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;margin:${A(8)}mm -${A(7)}mm ${A(8)}mm;}
.tom::before{content:'';position:absolute;left:10%;right:10%;top:10%;bottom:4%;border-radius:50%;background:radial-gradient(closest-side,${c.light ? 'rgba(184,146,74,.14)' : 'rgba(255,236,190,.10)'},transparent);z-index:-1}
.tom .art{height:100%;aspect-ratio:1600/1198;max-width:${FRONT - 2 * A(6)}mm;-webkit-mask:url(${TOM_MASK}) center/contain no-repeat;mask:url(${TOM_MASK}) center/contain no-repeat;background:${c.light ? 'linear-gradient(135deg,#7d0f1f 0%,#b5283a 38.2%,#7d0f1f 61.8%,#5a0915 100%)' : 'linear-gradient(135deg,#f7e7b0 0%,#c9a24e 30%,#fff3c8 47%,#b08a3e 61.8%,#e8cd84 82%,#a98436 100%)'}}
.bottom{position:relative;z-index:2;width:100%;margin-top:auto}
.icons{position:relative;z-index:2;margin:auto 0;display:flex;align-items:center;gap:${A(7)}mm}
.ic{display:flex;flex-direction:column;align-items:center;gap:1.4mm}
.ic i{width:${A(5) * 1.15}mm;height:${A(5) * 1.15}mm;border-radius:50%;border:.3mm solid var(--gold);display:flex;align-items:center;justify-content:center;color:var(--gold);box-shadow:inset 0 0 0 .8mm transparent,inset 0 0 0 .95mm color-mix(in srgb,var(--gold) 35%,transparent)}
.ic i svg{width:58%;height:58%}
.ic span{font-size:1.62mm;font-weight:600;letter-spacing:.2em;text-transform:uppercase;color:var(--gold)}
.icons .sep{width:.25mm;height:${A(6)}mm;background:linear-gradient(transparent,var(--gold),transparent);opacity:.7;margin-bottom:${A(7)}mm}
.foot:has(.vol:only-child){justify-content:center}
${KIEU === 'chuan' ? `/* 60-30-10: sọc trên dưới mỏng 1 bậc φ (2,13 mm), hai mép mặt trước là dải nhũ vàng 3,44 mm (bậc φ) → kem ≈60% · màu chính ≈30% · vàng ≈10% */
.band{height:${A(8) + BLEED}mm;left:${SIDE + BLEED}mm;right:${SIDE + BLEED}mm}
.band i:nth-child(1){flex:${PHI}}.band i:nth-child(2){background:var(--side)!important;flex:.35}.band i:nth-child(3){background:var(--gold)!important;flex:1}
h2{color:var(--text)!important}
.side b{color:var(--text)!important}
ol li::before{background:transparent!important;border:.22mm solid var(--rule);color:var(--text)!important}
.lot span{border-color:var(--rule)!important;color:var(--text)!important}
.front{border-left:${A(6)}mm solid var(--gold);border-right:${A(6)}mm solid var(--gold);padding-left:${A(7)}mm;padding-right:${A(7)}mm}
.frame{left:${A(8)}mm;right:${A(8)}mm}
.ic-tem{gap:${A(7)}mm}.ic-tem .ic i{width:${A(5) * 1.08}mm!important;height:${A(5) * 1.08}mm!important}
.only{letter-spacing:.12em!important;white-space:${FRONT >= 58 ? 'nowrap' : 'normal'};text-wrap:balance}
.ic span{letter-spacing:.14em}` : ''}
:root{--sec:${(c.bg.match(/#[0-9a-f]{6}/gi) || ['#000', '#000'])[1]};--hole:var(--sec)}
.ic-tem .tem-bg circle{stroke:var(--sec)}
/* tem răng cưa đặc */
.ic-tem{gap:${A(6)}mm}
${KIEU === 'chuan' ? `.ic-tem{position:absolute;left:0;right:0;top:${BLEED + H * 0.62}mm;margin:0;justify-content:center}` : ''}
.ic-tem .ic i{position:relative;width:${A(5) * 1.3}mm;height:${A(5) * 1.3}mm;border:0;box-shadow:none;color:var(--gold)}
.ic-tem .tem-bg{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-8deg)}
.ic-tem .ic i b{position:absolute;inset:19%;background:var(--sec);-webkit-mask-size:contain;mask-size:contain;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;-webkit-mask-position:center;mask-position:center}
.ic-tem .ic i b svg{width:100%;height:100%}
.ic-tem .ic:nth-child(2) .tem-bg{transform:rotate(6deg)}
/* ruy-băng ngang */
.ic-rang{width:calc(100% + ${2 * A(7)}mm)}
.ic-rang .rib{position:relative;width:100%;display:flex;align-items:center;justify-content:center;gap:1.6mm;padding:${A(8)}mm ${A(6)}mm;background:var(--gold);color:#1d2a3a;font-size:1.85mm;font-weight:700;letter-spacing:.16em;text-transform:uppercase;clip-path:polygon(0 0,100% 0,96% 50%,100% 100%,0 100%,4% 50%)}
.ic-rang .it{display:inline-flex;align-items:center;gap:1mm;white-space:nowrap}
.ic-rang .it i{width:${A(6)}mm;height:${A(6)}mm;display:inline-flex;--hole:var(--gold)}
.ic-rang .it i svg{width:100%;height:100%}
.ic-rang em{font-style:normal;font-size:1.4mm;opacity:.6}
/* ô gạch in khắc gỗ, bóng lệch */
.ic-gach{gap:${A(6)}mm}
.ic-gach .ic i{width:${A(5) * 1.1}mm;height:${A(5) * 1.1}mm;border:0;border-radius:1.4mm;background:var(--ink);color:${c.head};box-shadow:.9mm .9mm 0 var(--gold)}
.ic-gach .ic i svg{width:62%;height:62%;--hole:var(--ink)}
.ic-gach .ic:nth-child(2) i{transform:rotate(-4deg)}.ic-gach .ic:nth-child(3) i{transform:rotate(3deg)}
.ic-gach .ic span{color:var(--ink)}
/* cửa vòm thực vật */
.ic-vom{gap:${A(7)}mm}
.ic-vom .ic{position:relative;padding:${A(7)}mm ${A(8)}mm ${A(8)}mm;border:.3mm solid var(--gold);border-radius:${A(5)}mm ${A(5)}mm .6mm .6mm;gap:1.2mm}
.ic-vom .ic::before{content:'';position:absolute;inset:.8mm;border:.15mm solid color-mix(in srgb,var(--gold) 55%,transparent);border-radius:${A(5) - 0.8}mm ${A(5) - 0.8}mm .3mm .3mm}
.ic-vom .ic i{width:${A(6) * 1.15}mm;height:${A(6) * 1.15}mm;border:0;box-shadow:none}
.ic-vom .ic i svg{width:100%;height:100%}
.ic-vom .ic span{font-size:1.5mm}
/* chòm sao */
.ic-sao{position:relative;gap:${A(6)}mm;align-items:flex-start}
.ic-sao .chom{position:absolute;left:-4%;right:-4%;top:-${A(8)}mm;width:108%;height:${A(5) * 1.3}mm;color:var(--gold);opacity:.8}
.ic-sao .ic i{position:relative;width:${A(5)}mm;height:${A(5)}mm;border:0;box-shadow:none}
.ic-sao .ic i svg{width:80%;height:80%}
.ic-sao .ic.s1{margin-top:-${A(7)}mm}
.ic-sao .ic i u{position:absolute;width:.7mm;height:.7mm;border-radius:50%;background:var(--gold);box-shadow:0 0 1mm var(--gold)}
.ic-sao .ic i u:nth-of-type(1){top:-.6mm;right:.2mm}.ic-sao .ic i u:nth-of-type(2){bottom:.4mm;left:-.8mm;width:.45mm;height:.45mm}.ic-sao .ic i u:nth-of-type(3){top:40%;right:-1.2mm;width:.4mm;height:.4mm}
.foot{position:relative;width:100%;display:flex;align-items:flex-end;justify-content:space-between;padding:0 ${A(8)}mm}
.use{font-size:1.95mm;font-weight:700;letter-spacing:.2em;text-transform:uppercase;padding:1.1mm 2.2mm;border-radius:1mm;background:var(--gold);color:${c.light ? '#fff' : '#1b130c'}}
.vol{display:flex;align-items:baseline;gap:1.2mm;line-height:1}
.vol small{font-size:1.62mm;letter-spacing:.08em;color:var(--sub)}
.vol b{font-family:${nameFont};font-size:${A(6)}mm;font-weight:700;color:var(--ink)}
.name,.vol b{font-variant-numeric:lining-nums;font-feature-settings:'lnum' 1}
.legal .k{white-space:nowrap}
.only{text-align:center;margin-top:${A(8)}mm;font-size:1.62mm;font-weight:600;letter-spacing:.2em;text-transform:uppercase;color:var(--gold)}`;
}

function html(p, c) {
  return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>${esc(p.ten)} – ${esc(c.ten)}</title><style>${css(c)}${process.env.IN_DECAL === '1' ? IN_DECAL_CSS : ''}</style></head>
<body><div class="sheet bleed">${left(p)}${front(p, c)}${right(p)}${bands(c, 't')}${bands(c, 'b')}</div>
<script>
window.__doFit=()=>{
// Tên sản phẩm: to nhất có thể mà vừa bề ngang mặt trước (tối đa 2 dòng).
const n=document.querySelector('.name');let f=${(A(5) * (ICONS ? 1.2 : 0.9)).toFixed(2)};n.style.setProperty('--nfs',f+'mm');
while((n.scrollWidth>n.clientWidth+1||n.getBoundingClientRect().height>${(A(4) * 1.5).toFixed(2)}*3.78)&&f>5){f-=0.2;n.style.setProperty('--nfs',f+'mm')}
// Chữ mặt bên: lớn nhất có thể mà không tràn, không nhỏ hơn 1,62 mm (~4,6 pt).
const res=[];for(const el of document.querySelectorAll('.fit')){let s=2.45;el.style.setProperty('--fs',s+'mm');while(el.scrollHeight>el.clientHeight+1&&s>1.62){s-=0.05;el.style.setProperty('--fs',s+'mm')}res.push({s:+s.toFixed(2),over:el.scrollHeight>el.clientHeight+1})}
const act=document.querySelector('.active'),tem=document.querySelector('.ic-tem');if(act&&tem){const gap=()=>tem.getBoundingClientRect().top-act.getBoundingClientRect().bottom;while(gap()<2*3.78&&f>4){f-=0.2;n.style.setProperty('--nfs',f+'mm')}res.gapTem=+(gap()/3.78).toFixed(1)}
return {name:+f.toFixed(1),side:res,gap:res.gapTem};};
document.fonts.ready.then(()=>{window.__fit=window.__doFit()});
</script></body></html>`;
}

(async () => {
  const { chromium } = require('playwright');
  fs.mkdirSync(OUT, { recursive: true });
  const only = opt('--chi');
  const list = KIEU === 'chuan'
    ? data.san_pham.filter((p) => !only || only.split(',').includes(p.slug)).map((p) => [p.slug, { ...palOf(p), ic: 'tem', serif: true, slug: p.slug }])
    : Object.entries(SET).filter(([k]) => !only || only.split(',').includes(k));
  if (KIEU === 'chuan') fs.writeFileSync(path.join(OUT, 'mau.json'), JSON.stringify(Object.fromEntries(list.map(([k, c]) => [k, (c.bg.match(/#[0-9a-f]{6}/gi) || [])[1]])), null, 1));
  const browser = await chromium.launch();
  let bad = 0;
  for (const [code, c] of list) {
    const p = data.san_pham.find((x) => x.slug === c.slug);
    const base = path.join(OUT, KIEU === 'chuan' ? (process.env.TUI_COMPAT ? `${p.slug}-concept-t` : p.slug) : `${code}-${p.slug}`);
    fs.writeFileSync(base + '.html', html(p, c));
    const mm = 96 / 25.4;
    const page = await browser.newPage({ viewport: { width: Math.round((W + 2 * BLEED) * mm), height: Math.round((H + 2 * BLEED) * mm) }, deviceScaleFactor: (+process.env.DPI || 300) / 96 });
    await page.goto(pathToFileURL(base + '.html').href);
    await page.evaluate(() => document.fonts.ready);
    const fit = await page.evaluate(() => window.__doFit());
    await page.pdf({ path: base + '.pdf', preferCSSPageSize: true, printBackground: true });
    // PNG đúng khổ: cắt thẳng vùng trong đường xén (không đổi khung nhìn — đổi khung nhìn làm ảnh bị bóp ngang)
    await page.screenshot({ path: base + '.png', clip: { x: BLEED * mm, y: BLEED * mm, width: W * mm, height: H * mm } });
    await page.close();
    const over = fit.side.some((s) => s.over);
    if (over) bad++;
    console.log(`${over ? 'TRÀN' : 'ok  '} ${code} ${c.ten.padEnd(16)} ${p.ten.padEnd(14)} tên ${fit.name} mm · hở tem ${fit.gap ?? '-'} mm · chữ bên ${fit.side.map((s) => s.s).join(' / ')} mm`);
  }
  await browser.close();
  console.log(`${list.length} nhãn, ${bad} lỗi → ${path.relative(process.cwd(), OUT)}/`);
})();
