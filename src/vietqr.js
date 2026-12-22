'use strict';
// Mã VietQR (chuẩn EMVCo + NAPAS 247) tạo ngay trên máy chủ, không gửi thông tin đơn ra dịch vụ ngoài.
// Cấu trúc đối chiếu với thư viện nguồn mở vietnam-qr-pay (MIT); hình QR vẽ bằng qrcode-generator (MIT).
const zlib = require('zlib');
const qrcode = require('qrcode-generator');

const tlv = (id, value) => id + String(value.length).padStart(2, '0') + value;

// CRC-16/CCITT-FALSE, 4 ký tự hex cuối chuỗi EMVCo.
function crc16(str) {
  let crc = 0xffff;
  for (const byte of Buffer.from(str, 'ascii')) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function payload({ bin, account, amount, content }) {
  if (!/^\d{6}$/.test(bin) || !/^\d{6,19}$/.test(account)) throw new Error('VietQR: sai mã ngân hàng hoặc số tài khoản');
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error('VietQR: sai số tiền');
  if (!/^[A-Z0-9 ]{1,25}$/.test(content)) throw new Error('VietQR: nội dung chỉ gồm chữ hoa không dấu và số');
  const body =
    tlv('00', '01') +
    tlv('01', '12') + // mã dùng một lần, có sẵn số tiền
    tlv('38', tlv('00', 'A000000727') + tlv('01', tlv('00', bin) + tlv('01', account)) + tlv('02', 'QRIBFTTA')) +
    tlv('53', '704') +
    tlv('54', String(amount)) +
    tlv('58', 'VN') +
    tlv('62', tlv('08', content)) +
    '6304';
  return body + crc16(body);
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  let crc = 0xffffffff;
  for (const b of body) crc = CRC_TABLE[(crc ^ b) & 0xff] ^ (crc >>> 8);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE((crc ^ 0xffffffff) >>> 0, body.length + 4);
  return out;
}

// Ảnh PNG đen trắng, viền trắng 4 ô theo chuẩn QR để app ngân hàng đọc được cả khi chọn từ thư viện ảnh.
function png(text, scale = 16) {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const quiet = 4;
  const n = qr.getModuleCount();
  const size = (n + quiet * 2) * scale;
  const rows = [];
  for (let y = 0; y < n + quiet * 2; y++) {
    const row = Buffer.alloc(size + 1, 255);
    row[0] = 0; // bộ lọc PNG: none
    for (let x = 0; x < n; x++) {
      if (y >= quiet && y < n + quiet && qr.isDark(y - quiet, x)) row.fill(0, 1 + (x + quiet) * scale, 1 + (x + quiet + 1) * scale);
    }
    for (let i = 0; i < scale; i++) rows.push(row);
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0);
  head.writeUInt32BE(size, 4);
  head[8] = 8; // 8 bit, thang xám
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', head),
    chunk('IDAT', zlib.deflateSync(Buffer.concat(rows))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

module.exports = { payload, png, crc16 };
