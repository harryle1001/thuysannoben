'use strict';
// Loads the JSON content once at startup and builds lookup indexes.
// Edits made with the on-page editor are stored in overrides.json in the data folder and applied on top of /content.
const fs = require('fs');
const path = require('path');
const { sanitizeHtml, sanitizeText } = require('./sanitize');
const articles = require('./articles');

const dir = path.join(__dirname, '..', 'content');
const read = (name) => JSON.parse(fs.readFileSync(path.join(dir, `${name}.json`), 'utf8'));
const dataDir = require('./datadir');
const overridesFile = dataDir.file('overrides.json');

const company = read('company');
const categories = read('categories');
const HIDDEN = require('./hidden');

const productData = read('products');
const products = productData.filter((p) => !HIDDEN.has(p.slug));
// Hidden product slug -> its group, so old links can redirect somewhere useful.
const hiddenProducts = Object.fromEntries(productData.filter((p) => HIDDEN.has(p.slug)).map((p) => [p.slug, p.category]));
// Old posts whose content now lives in a fuller article (one page per topic, no duplicates
// competing in search). Their URLs redirect 301 to the article.
const MERGED = {
  'benh-ruot-do-tren-tom-va-cach-phong-ngua': 'benh-phan-trang-tren-tom-the',
  'benh-mem-vo-rot-cuc-thit': 'tom-mem-vo-cham-lot-nguyen-nhan-cach-xu-ly',
  'ky-thuat-chon-tom-giong-tot-ngay-tai-trai-tom-giong': 'cach-chon-tom-giong-the-tot-kiem-tra-pcr',
  'nuoi-tom-mua-mua-va-cach-khac-phuc': 'nuoi-tom-mua-mua-phong-soc-ph-do-kiem-tao-tan',
  // Bài cũ ghi CAPHOTE "nhập khẩu từ Thailand" và cách tạt ao không có trong hồ sơ TCCS 56:2020/NOBEN.
  'khoang-tang-trong-luong-khi-thu-hoach': 'caphote-khoang-tron-cung-vo-tom',
  'benh-dong-rong-hay-mang-bam': 'benh-dong-rong-sinh-vat-bam-tren-tom',
  // Posts promoting products no longer listed on the site.
  'su-dung-prazi-s-de-phong-va-tri-benh-teo-gan-tuy-phan-trang-trong-duong-ruot-tren-tom': 'benh-phan-trang-tren-tom-the',
  'diet-oc-dinh-oc-buou-vang-hen-trong-ao-nuoi-tom': 'quy-trinh-cai-tao-ao-chuan-bi-tha-tom-giong',
  'cach-su-dung-de-zoo-de-tieu-diet-cac-loai-nam-noi-ngoai-ky-sinh-trung-hen-trong-ao-nuoi-tom': 'tom-bi-nam-nam-dong-tien-ao-bat',
};
const illustrations = require('./illustrations');
const posts = [...read('posts').filter((p) => !MERGED[p.slug]), ...articles.load()].sort((a, b) => (a.date < b.date ? 1 : -1));
// ảnh minh họa trong bài (content/anh-minh-hoa.json)
for (const p of posts) p.body = illustrations.inject(p.body, p.slug, 'vi');
const solutions = read('giai-phap');
const policies = require('./policies');
// Policy pages: Markdown in content/chinh-sach/ (falls back to the old content/pages.json entries).
const pages = { ...read('pages'), ...policies.load() };
const symptoms = read('symptoms');
// Motion-graphic ads per product (motion/ → public/media/ads), shown on the product and landing pages.
const productVideos = read('product-videos');
// Mô hình 3D xoay được (WebGL) cho một số sản phẩm: { slug: { kind, mm, tex } }.
const models3d = read('model-3d');
// Protocol (phác đồ) and dealer films, keyed by landing slug ("dai-ly" = /tuyen-dai-ly).
const landingVideos = read('landing-videos');
// Giá bán lẻ của các sản phẩm đặt mua được ngay trên web: { chuyen_khoan, gia: { slug: đồng } }.
const shop = read('gia-ban');
const texts = {};

const categoryBySlug = Object.fromEntries(categories.map((c) => [c.slug, c]));
const categoryByOldSlug = Object.fromEntries(categories.map((c) => [c.old_slug, c]));
const symptomBySlug = Object.fromEntries(symptoms.map((s) => [s.slug, s]));
const productBySlug = Object.fromEntries(products.map((p) => [p.slug, p]));
const postBySlug = Object.fromEntries(posts.map((p) => [p.slug, p]));

// Plain-text search key without Vietnamese diacritics, so "phan trang" finds "phân trắng".
const fold = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();

// Width and height of a WebP file, read from its header (VP8X, VP8L or VP8).
function webpSize(file) {
  try {
    const b = Buffer.alloc(30);
    const fd = fs.openSync(file, 'r');
    fs.readSync(fd, b, 0, 30, 0);
    fs.closeSync(fd);
    const kind = b.toString('ascii', 12, 16);
    if (kind === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
    if (kind === 'VP8L') {
      const bits = b.readUInt32LE(21);
      return { w: 1 + (bits & 0x3fff), h: 1 + ((bits >> 14) & 0x3fff) };
    }
    if (kind === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
  } catch {
    /* missing file */
  }
  return null;
}
const cutoutDir = path.join(__dirname, '..', 'public', 'images', 'products-cutout');
// Đổi khi thay bộ ảnh bao bì (ảnh được cache 30 ngày trong public/.htaccess), để khách không thấy ảnh cũ.
const CUTOUT_V = '3d1';
// 02/12/2026: theo yêu cầu, web dùng lại ảnh sản phẩm cũ có phông nền (bản 15/11/2026, public/images/products/).
// Tắt ảnh tách nền, ảnh bao bì 3D và nhãn vẽ lại; đổi OLD_PHOTOS thành false để bật lại.
const OLD_PHOTOS = true;
const PHOTO_V = 'cu1'; // đổi khi thay ảnh để trình duyệt không dùng ảnh 4K đã lưu

function refreshProduct(p) {
  p.url = `/san-pham/${p.slug}`;
  p.categoryInfo = categoryBySlug[p.category];
  if (OLD_PHOTOS && !p._photoV) {
    p.images = p.images.map((i) => (/^\/images\/products\/[^?]+$/.test(i.src) ? { ...i, src: `${i.src}?v=${PHOTO_V}` } : i));
    p._photoV = true;
    p.cutout = null;
  }
  p.image = p.images[0] || null;
  // Package photo without the poster background (scripts/cutout-products.py); falls back to the poster.
  if (p.cutout === undefined) {
    const size = webpSize(path.join(cutoutDir, `${p.slug}.webp`));
    p.cutout = size ? { src: `/images/products-cutout/${p.slug}.webp?v=${CUTOUT_V}`, ...size } : null;
  }
  p.shot = p.cutout || p.image;
  p.model3d = OLD_PHOTOS ? null : models3d[p.slug] || null;
  // Nhãn phẳng vẽ lại nét (scripts/xuat-anh-web.py) cho nút xem nhãn; không có thì dùng ảnh chính.
  const lbl = webpSize(path.join(__dirname, '..', 'public', 'images', 'products-label', `${p.slug}.webp`));
  p.labelImg = lbl && !OLD_PHOTOS ? { src: `/images/products-label/${p.slug}.webp`, ...lbl } : null;
  p.video = productVideos[p.slug] || null;
  p.price = shop.gia[p.slug] || 0;
  p.search = fold([p.name, p.tagline, ...p.uses].join(' ').replace(/<[^>]+>/g, ' '));
}

const POST_SECTIONS = {
  'ky-thuat': { label: 'Kiến thức nuôi tôm', list: '/ky-thuat-nuoi' },
  'gia-cong': { label: 'Gia công', list: '/gia-cong' },
  'cong-ty': { label: 'Tin công ty', list: '/tin-tuc' },
  'chung-nhan': { label: 'Chứng nhận', list: '/chung-nhan' },
  'tin-tuc': { label: 'Tin tức', list: '/tin-tuc' },
};
// Knowledge topics shown as filters on /ky-thuat-nuoi and as their own SEO pages.
const TOPICS = [
  { slug: 'benh-tom', name: 'Bệnh tôm', blurb: 'Nhận biết sớm và xử lý các bệnh thường gặp trên tôm thẻ, tôm sú: phân trắng, gan tụy, đốm trắng, EHP, đen mang, cong thân.' },
  { slug: 'moi-truong', name: 'Môi trường ao', blurb: 'Quản lý pH, độ kiềm, oxy, khí độc, màu nước và tảo để ao nuôi luôn ổn định.' },
  { slug: 'ky-thuat', name: 'Kỹ thuật nuôi', blurb: 'Cải tạo ao, chọn giống, dùng vi sinh, nuôi ao bạt mật độ cao và lịch chăm sóc theo ngày tuổi.' },
  { slug: 'dinh-duong', name: 'Dinh dưỡng & thức ăn', blurb: 'Cho ăn đúng cách, giảm FCR, bổ sung khoáng, vitamin và men tiêu hóa cho tôm.' },
  { slug: 'san-pham', name: 'Sản phẩm nổi bật', blurb: 'Giới thiệu sản phẩm Noben: công dụng, thành phần, liều dùng theo hồ sơ tiêu chuẩn cơ sở và cách dùng đúng trong ao nuôi.' },
  { slug: 'tin-tuc', name: 'Tin tức thủy sản', blurb: 'Tin xuất khẩu tôm, cá tra, giá tôm nguyên liệu, thị trường, chính sách và tình hình vụ nuôi, có dẫn nguồn.' },
  { slug: 'dai-ly', name: 'Đại lý & gia công', blurb: 'Mở đại lý thuốc thủy sản, nhập hàng giá nhà máy, gia công theo nhãn riêng, đóng gói, thiết kế nhãn và bán hàng trên mạng.' },
];
const topicBySlug = Object.fromEntries(TOPICS.map((t) => [t.slug, t]));
// Topics for the articles that came from the old website.
const OLD_TOPICS = {
  'khoang-tang-trong-luong-khi-thu-hoach': 'dinh-duong',
  'nuoi-tom-mua-mua-va-cach-khac-phuc': 'moi-truong',
  'ky-thuat-chon-tom-giong-tot-ngay-tai-trai-tom-giong': 'ky-thuat',
};
const OLD_SYMPTOMS = {
  'benh-ruot-do-tren-tom-va-cach-phong-ngua': ['gan-ruot'],
  'su-dung-prazi-s-de-phong-va-tri-benh-teo-gan-tuy-phan-trang-trong-duong-ruot-tren-tom': ['gan-ruot'],
  'su-dung-thao-duoc-tu-nhien-an-toan-sinh-hoc-de-phong-va-tri-hieu-qua-benh-gan-chet-som-chet-tap-me': ['gan-ruot'],
  'benh-dom-den-tren-tom-the': ['mang-dom-den'],
  'benh-dong-rong-hay-mang-bam': ['mang-dom-den'],
  'benh-mem-vo-rot-cuc-thit': ['mem-vo'],
  'khoang-tang-trong-luong-khi-thu-hoach': ['mem-vo'],
  'nuoi-tom-mua-mua-va-cach-khac-phuc': ['oxy-stress', 'khi-doc'],
  'cach-su-dung-de-zoo-de-tieu-diet-cac-loai-nam-noi-ngoai-ky-sinh-trung-hen-trong-ao-nuoi-tom': ['sat-trung'],
};
const OLD_SEO_TITLES = {
  'su-dung-prazi-s-de-phong-va-tri-benh-teo-gan-tuy-phan-trang-trong-duong-ruot-tren-tom': 'Tẩy ký sinh trùng tôm, phòng gan, phân trắng bằng PRAZI S',
  'cach-su-dung-de-zoo-de-tieu-diet-cac-loai-nam-noi-ngoai-ky-sinh-trung-hen-trong-ao-nuoi-tom': 'Dùng DE ZOO diệt nấm, ký sinh trùng, hến trong ao tôm',
  'su-dung-thao-duoc-tu-nhien-an-toan-sinh-hoc-de-phong-va-tri-hieu-qua-benh-gan-chet-som-chet-tap-me': 'Trị bệnh gan, chết sớm, chết tấp mé trên tôm bằng thảo dược',
  'chuyen-tu-van-gia-cong-hang-thanh-pham-ban-thanh-pham-huong-dan-thu-tuc-cap-ma-so-hchq-san-pham': 'Tư vấn gia công, đăng ký lưu hành thuốc thủy sản – Noben',
  'khoang-tang-trong-luong-khi-thu-hoach': 'Khoáng tăng trọng khi thu hoạch, chống còi, trị mềm vỏ tôm',
  'mot-so-benh-thuong-gap-tren-tom-the': 'Các bệnh thường gặp trên tôm thẻ và cách phòng trị',
  'benh-dong-rong-hay-mang-bam': 'Bệnh đóng rong, mảng bám trên tôm: dấu hiệu và cách trị',
  'benh-dom-den-tren-tom-the': 'Bệnh đốm đen trên tôm thẻ: nguyên nhân và cách trị',
  'benh-mem-vo-rot-cuc-thit': 'Bệnh mềm vỏ, rớt cục thịt trên tôm thẻ và cách xử lý',
  'ky-thuat-chon-tom-giong-tot-ngay-tai-trai-tom-giong': 'Kỹ thuật chọn tôm giống tốt ngay tại trại giống',
};
for (const p of posts) {
  p.url = `/bai-viet/${p.slug}`;
  p.section = POST_SECTIONS[p.category] || POST_SECTIONS['tin-tuc'];
  if (p.category === 'ky-thuat') {
    p.topic = p.topic || OLD_TOPICS[p.slug] || 'benh-tom';
    p.topicInfo = topicBySlug[p.topic];
    p.symptoms = p.symptoms || OLD_SYMPTOMS[p.slug] || [];
  }
  // Old-site articles used bold paragraphs as headings: turn them into real headings.
  if (p.source !== 'md') p.body = p.body.replace(/<p>\s*<strong>([^<]{3,120})<\/strong>\s*:?\s*<\/p>/g, '<h3>$1</h3>');
  p.seoTitle = p.seoTitle || OLD_SEO_TITLES[p.slug] || p.title;
  p.description = p.description || p.excerpt;
  p.updated = p.updated || p.date;
  p.toc = p.toc || [];
  p.faq = p.faq || [];
  p.words = p.words || p.body.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  p.readingMinutes = p.readingMinutes || Math.max(1, Math.round(p.words / 200));
  const d = new Date(p.date + 'T00:00:00+07:00');
  p.dateLabel = d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' });
}

/* ---------- On-page editing ----------
   A key names one editable value, for example:
     company.hotline            company.values.2
     products.kalimix.tagline   products.kalimix.uses.0
     posts.<slug>.body          pages.<slug>.body
     categories.<slug>.blurb    texts.home-hero-title
   "rich" values keep simple formatting (bold, lists, superscript); "text" values are plain. */
const FIELDS = {
  // Tài khoản ngân hàng cố ý không cho sửa trên trang: mã QR thu tiền lấy từ content/company.json.
  company: { hotline: 'text', address: 'text', email: 'text', vision: 'text', mission: 'text', 'phones.*': 'text', 'values.*': 'text', 'overview.*': 'text', tax_id: 'text', reg_date: 'text', reg_place: 'text', representative: 'text', bct_url: 'text' },
  products: { name: 'text', tagline: 'text', packaging: 'text', 'uses.*': 'rich', 'dose.*': 'rich', 'composition.*': 'rich' },
  posts: { title: 'text', excerpt: 'text', body: 'rich' },
  categories: { name: 'text', blurb: 'text' },
  pages: { title: 'text', body: 'rich' },
};
const COLLECTIONS = { products: productBySlug, posts: postBySlug, categories: categoryBySlug, pages };

// Resolve a key to { obj, prop, type } or null when it is not an editable field.
function resolve(key) {
  if (typeof key !== 'string' || key.length > 200) return null;
  const parts = key.split('.');
  if (parts[0] === 'texts') return parts.length === 2 && /^[a-z0-9-]+$/.test(parts[1]) ? { obj: texts, prop: parts[1], type: 'text', create: true } : null;
  if (parts[0] === 'company') {
    const [, field, idx] = parts;
    const spec = FIELDS.company[idx === undefined ? field : `${field}.*`];
    if (!spec) return null;
    if (idx === undefined) return { obj: company, prop: field, type: spec };
    const arr = company[field];
    const i = Number(idx);
    return Array.isArray(arr) && Number.isInteger(i) && i >= 0 && i < arr.length ? { obj: arr, prop: i, type: spec } : null;
  }
  const coll = COLLECTIONS[parts[0]];
  if (!coll) return null;
  const [, slug, field, idx] = parts;
  const item = Object.prototype.hasOwnProperty.call(coll, slug) ? coll[slug] : null;
  if (!item) return null;
  const spec = FIELDS[parts[0]][idx === undefined ? field : `${field}.*`];
  if (!spec) return null;
  if (idx === undefined) return { obj: item, prop: field, type: spec, item, kind: parts[0] };
  const arr = item[field];
  const i = Number(idx);
  return Array.isArray(arr) && Number.isInteger(i) && i >= 0 && i < arr.length ? { obj: arr, prop: i, type: spec, item, kind: parts[0] } : null;
}

function clean(type, value) {
  return type === 'rich' ? sanitizeHtml(value).slice(0, 100000) : sanitizeText(value);
}

function applyOne(key, value) {
  const r = resolve(key);
  if (!r) return false;
  r.obj[r.prop] = clean(r.type, value);
  if (r.kind === 'products') refreshProduct(r.item);
  return true;
}

let overrides = {};
try {
  overrides = JSON.parse(fs.readFileSync(overridesFile, 'utf8'));
} catch {
  overrides = {};
}
for (const [k, v] of Object.entries(overrides)) applyOne(k, v);
for (const p of products) refreshProduct(p);

async function saveEdits(changes) {
  const applied = {};
  const rejected = [];
  for (const [key, value] of Object.entries(changes || {})) {
    if (applyOne(key, value)) {
      const r = resolve(key);
      applied[key] = r.obj[r.prop];
    } else rejected.push(key);
  }
  if (Object.keys(applied).length) {
    Object.assign(overrides, applied);
    await dataDir.writeJson(overridesFile, overrides, 2);
  }
  return { applied, rejected };
}

const getOverrides = () => ({ ...overrides });
const text = (key, fallback) => (Object.prototype.hasOwnProperty.call(texts, key) ? texts[key] : fallback);

// Solution landing pages (/giai-phap/<slug>): one per pond problem, with ranked products and articles.
for (const s of solutions) {
  s.url = `/giai-phap/${s.slug}`;
  s.symptomInfo = symptomBySlug[s.symptom];
  if (s.symptomInfo) s.symptomInfo.solution = s;
}
const solutionBySlug = Object.fromEntries(solutions.map((s) => [s.slug, s]));
const solutionProducts = (s) =>
  products.filter((p) => p.symptoms.includes(s.symptom)).sort((a, b) => (b.symscore[s.symptom] || 0) - (a.symscore[s.symptom] || 0));
const solutionArticles = (s) => {
  const picked = s.articles.map((slug) => postBySlug[slug]).filter(Boolean);
  const more = posts.filter((p) => p.category === 'ky-thuat' && !picked.includes(p) && (p.symptoms || []).includes(s.symptom));
  return [...picked, ...more].slice(0, 6);
};
const knowledge = () => posts.filter((p) => p.category === 'ky-thuat');
function relatedArticles(post, n = 3) {
  const score = (p) => (p.symptoms || []).filter((s) => (post.symptoms || []).includes(s)).length * 2 + (p.topic === post.topic ? 1 : 0) + (p.source === 'md' ? 0.5 : 0);
  return knowledge()
    .filter((p) => p !== post)
    .map((p) => [score(p), p])
    .sort((a, b) => b[0] - a[0] || (a[1].date < b[1].date ? 1 : -1))
    .slice(0, n)
    .map(([, p]) => p);
}
function articleProducts(post, n = 4) {
  const chosen = (post.productSlugs || []).map((s) => productBySlug[s]).filter(Boolean);
  return (chosen.length ? chosen : productsMentioned(post, n)).slice(0, n);
}
const articlesForProduct = (product, n = 3) =>
  knowledge()
    .filter((p) => (p.productSlugs || []).includes(product.slug) || productsMentioned(p, 30).includes(product))
    .slice(0, n);

// Hand-picked products for the home page, one per common pond problem.
const FEATURED = ['g7-phong-va-tri-benh-gan-chet-som', 'ben-iq', 'caphote', 'aqua-bac', 'oxy-99', 'sorbest', 'hepatic', 'aqualac-fs'];
const featured = FEATURED.map((s) => productBySlug[s]).filter(Boolean);
// Products shown in the 3D carousel on the home page: the featured ones plus one or two from every group.
const SHOWCASE = [...FEATURED, 'super-yucca', 'bio-edta', 'hepaliver-fs', 'grand-zeolite-zeo-hat-nhap-khau', 'aqua-c30'];
const showcase = SHOWCASE.map((s) => productBySlug[s]).filter(Boolean);

// Images that show the company itself (factory, team, certificates), taken from the old site's posts.
const gallery = {
  factory: (postBySlug['hinh-anh-cong-ty-noben'] || { gallery: [] }).gallery,
  team: (postBySlug['hinh-anh-cong-ty-tnhh-noben'] || { gallery: [] }).gallery,
  certificates: posts.filter((p) => p.category === 'chung-nhan').flatMap((p) => p.gallery),
};

function filterProducts({ category, symptom, q } = {}) {
  const needle = fold(q).trim();
  return products.filter(
    (p) =>
      (!category || p.category === category) &&
      (!symptom || p.symptoms.includes(symptom)) &&
      (!needle || needle.split(/\s+/).every((w) => p.search.includes(w)))
  );
}

// Every motion-graphic film in one list (home carousel, /video gallery, VideoObject schema, video sitemap).
const ORDER = ['sorbest', 'proticbest', 'super-yucca', 'top-weigh', 'g7-phong-va-tri-benh-gan-chet-som', 'caphote', 'aqualac-fs'];
const videos = [
  ...products.filter((p) => p.video).sort((a, b) => ORDER.indexOf(a.slug) - ORDER.indexOf(b.slug))
    .map((p) => ({ slug: p.slug, kind: 'product', name: `${p.name}: phim sản phẩm`, short: p.name, description: `${p.name}: ${p.tagline}. Sản xuất tại nhà máy Noben đạt ISO 9001:2015.`, url: p.url, ...p.video })),
  ...Object.entries(landingVideos).map(([slug, v]) => ({ slug, kind: v.kind || (slug === 'dai-ly' ? 'dealer' : 'protocol'), short: v.name, ...v })),
];

function relatedProducts(product, n = 4) {
  const score = (p) => p.symptoms.filter((s) => product.symptoms.includes(s)).length + (p.category === product.category ? 0.5 : 0);
  return products
    .filter((p) => p !== product)
    .map((p) => [score(p), p])
    .sort((a, b) => b[0] - a[0] || a[1].name.localeCompare(b[1].name))
    .slice(0, n)
    .map(([, p]) => p);
}

// Products mentioned by name inside an article, so readers can jump straight to them.
function productsMentioned(post, n = 4) {
  const t = fold(post.title + ' ' + post.body.replace(/<[^>]+>/g, ' '));
  return products.filter((p) => p.name.length > 3 && t.includes(fold(p.name))).slice(0, n);
}

module.exports = {
  MERGED,
  hiddenProducts,
  company,
  categories,
  products,
  posts,
  pages,
  symptoms,
  featured,
  showcase,
  gallery,
  categoryBySlug,
  categoryByOldSlug,
  symptomBySlug,
  productBySlug,
  postBySlug,
  filterProducts,
  relatedProducts,
  productsMentioned,
  landingVideos,
  shop,
  videos,
  fold,
  saveEdits,
  getOverrides,
  text,
  resolveField: resolve,
  TOPICS,
  topicBySlug,
  solutions,
  solutionBySlug,
  solutionProducts,
  solutionArticles,
  knowledge,
  relatedArticles,
  articleProducts,
  articlesForProduct,
};
