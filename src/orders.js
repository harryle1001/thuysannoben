'use strict';
// Đơn hàng đặt trên web: giá và tổng tiền luôn tính ở máy chủ, lưu vào orders.jsonl trong thư mục dữ liệu
// (src/datadir.js) trước, rồi mới gửi email. Email lỗi thì đơn vẫn còn ở /quan-tri/don-hang.
const crypto = require('crypto');
const fs = require('fs');
const data = require('./datadir');
const mail = require('./mail');

const file = data.file('orders.jsonl');
const statusFile = data.file('order-status.json');
const STATUSES = ['Chờ xác nhận chuyển khoản', 'Chờ gọi xác nhận', 'Đã nhận tiền', 'Đang giao', 'Hoàn tất', 'Đã hủy'];
const PAY = { ck: 'Chuyển khoản mã QR', goi: 'Gọi xác nhận trước, chuyển khoản sau' };
const MAX_QTY = 999;

const vnd = (n) => `${Number(n).toLocaleString('vi-VN')}đ`;
const clean = (v, max) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max);
const firstStatus = (o) => (o.pay === 'ck' ? STATUSES[0] : STATUSES[1]);

// Số lượng gửi lên dạng sl_<slug>=n. Giá, tên, quy cách lấy từ dữ liệu của máy chủ, không nhận từ trình duyệt.
function validate(body, { products, canTransfer }) {
  const errors = {};
  const qty = {};
  const items = [];
  for (const p of products) {
    if (!p.price) continue;
    const raw = clean(body[`sl_${p.slug}`], 6);
    if (!raw || raw === '0') continue;
    const n = Number(raw);
    if (!Number.isInteger(n) || n < 1 || n > MAX_QTY) {
      errors.items = `Số lượng ${p.name} phải từ 1 đến ${MAX_QTY}. Mua nhiều hơn vui lòng gọi để có giá tốt.`;
      continue;
    }
    qty[p.slug] = n;
    items.push({ slug: p.slug, name: p.name, packaging: p.packaging || '', price: p.price, qty: n });
  }
  const order = {
    name: clean(body.name, 80),
    phone: clean(body.phone, 20),
    email: clean(body.email, 120),
    address: clean(body.address, 240),
    note: String(body.note || '').trim().slice(0, 1000),
    pay: body.pay === 'ck' && canTransfer ? 'ck' : 'goi',
    items,
    total: items.reduce((s, i) => s + i.price * i.qty, 0),
  };
  if (!items.length && !errors.items) errors.items = 'Chưa có sản phẩm nào. Chọn ít nhất 1 sản phẩm bên dưới.';
  // Trang mở từ trước khi đổi giá: báo khách xem lại, không âm thầm tính số khác.
  if (items.length && !errors.items && body.tong && Number(body.tong) !== order.total) errors.items = `Tổng tiền đã được cập nhật thành ${vnd(order.total)}. Kiểm tra lại rồi bấm đặt hàng.`;
  if (order.name.length < 2) errors.name = 'Nhập họ tên người nhận hàng.';
  if (!/^(0|84)\d{8,10}$/.test(order.phone.replace(/\D/g, ''))) errors.phone = 'Số điện thoại chưa đúng. Ví dụ: 0934 246 420.';
  if (order.email && !/^[^\s@<>,;:"]+@[^\s@<>,;:"]+\.[^\s@<>,;:"]+$/.test(order.email)) errors.email = 'Email chưa đúng. Có thể để trống.';
  if (order.address.length < 10) errors.address = 'Nhập địa chỉ đầy đủ: số nhà hoặc ấp, xã/phường, tỉnh/thành.';
  if (body.pay === 'ck' && !canTransfer) errors.pay = 'Chuyển khoản tạm thời chưa dùng được, Noben sẽ gọi xác nhận đơn.';
  if (body.dong_y !== '1') errors.dong_y = 'Đánh dấu đồng ý để đặt hàng.';
  return { order, qty, errors };
}

// Tối đa 5 đơn mỗi IP trong 10 phút.
const hits = new Map();
function throttled(ip) {
  const now = Date.now();
  for (const [k, v] of hits) if (now - v[v.length - 1] > 10 * 60 * 1000) hits.delete(k);
  const recent = (hits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 5;
}

// Mã đơn đi vào nội dung chuyển khoản: chỉ chữ hoa và số, bỏ các ký tự dễ nhầm (0/O, 1/I/L).
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
function newCode(date = new Date()) {
  const vn = new Date(date.getTime() + 7 * 3600 * 1000).toISOString();
  let tail = '';
  for (let i = 0; i < 5; i++) tail += ALPHABET[crypto.randomInt(ALPHABET.length)];
  return `NB${vn.slice(8, 10)}${vn.slice(5, 7)}${tail}`;
}

async function list() {
  let raw = '';
  try { raw = await fs.promises.readFile(file, 'utf8'); } catch (err) { if (err.code === 'ENOENT') return []; throw err; }
  const out = [];
  for (const line of raw.split('\n')) {
    if (!line) continue;
    try { out.push(JSON.parse(line)); } catch { /* bỏ qua dòng hỏng */ }
  }
  return out.reverse();
}
const find = async (code) => (/^NB[0-9A-Z]{9}$/.test(String(code)) ? (await list()).find((o) => o.code === code) || null : null);

function mailText(o, siteUrl) {
  return [
    `MÃ ĐƠN: ${o.code}`,
    `Thanh toán: ${PAY[o.pay]}`,
    ...(o.pay === 'ck' ? [`Đối chiếu ngân hàng: nội dung chuyển khoản "${o.code}", số tiền ${vnd(o.total)}. Web không tự biết tiền đã về.`] : []),
    '',
    'SẢN PHẨM',
    ...o.items.map((i, n) => `${n + 1}. ${i.name}${i.packaging ? ` (${i.packaging})` : ''} × ${i.qty} = ${vnd(i.price * i.qty)}`),
    `TỔNG TIỀN: ${vnd(o.total)} (đã gồm giao hàng, Noben chịu phí ship)`,
    '',
    'NGƯỜI NHẬN',
    `Họ tên: ${o.name}`,
    `Điện thoại: ${o.phone}`,
    `Email: ${o.email || '-'}`,
    `Địa chỉ: ${o.address}`,
    `Ghi chú: ${o.note || '-'}`,
    '',
    `Quản lý đơn: ${siteUrl}/quan-tri/don-hang`,
  ].join('\n');
}

async function notify(o, siteUrl) {
  if (!mail.transporter) return console.error(`[đơn hàng] ${o.code}: chưa cấu hình SMTP nên không gửi được email`);
  const count = o.items.reduce((s, i) => s + i.qty, 0);
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      await mail.transporter.sendMail({
        from: mail.from(),
        to: process.env.ORDER_MAIL_TO || process.env.MAIL_TO || process.env.SMTP_USER,
        subject: `[Đơn web] ${o.code} – ${vnd(o.total)} – ${count} sản phẩm – ${o.name}`,
        text: mailText(o, siteUrl),
      });
      return undefined;
    } catch (err) {
      console.error(`[đơn hàng] ${o.code}: gửi email lần ${attempt} lỗi: ${err.message}`);
      if (attempt < 3) await new Promise((r) => { setTimeout(r, attempt * 10000).unref(); });
    }
  }
  return undefined;
}

async function save(order, { ip, siteUrl }) {
  const used = new Set((await list()).map((o) => o.code));
  let code = newCode();
  while (used.has(code)) code = newCode();
  const record = { code, token: crypto.randomBytes(16).toString('hex'), ...order, at: new Date().toISOString(), ip };
  await data.appendLine(file, JSON.stringify(record));
  notify(record, siteUrl); // chạy nền, khách không phải chờ email
  return record;
}

async function statuses() {
  try { return JSON.parse(await fs.promises.readFile(statusFile, 'utf8')); } catch (err) { if (err.code === 'ENOENT') return {}; throw err; }
}
async function setStatus(code, status) {
  if (!STATUSES.includes(status) || !(await find(code))) return false;
  const all = await statuses();
  all[code] = status;
  await data.writeJson(statusFile, all);
  return true;
}

module.exports = { STATUSES, PAY, MAX_QTY, vnd, validate, throttled, save, list, find, statuses, setStatus, firstStatus, _test: { newCode, mailText } };
