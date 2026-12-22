'use strict';
// Gửi email qua SMTP cấu hình trong biến môi trường (dùng cho form liên hệ và đơn hàng).
let transporter = null;
let current = 'chua-cau-hinh'; // hiện ở /healthz và trang quản trị, không kèm địa chỉ hay lỗi chi tiết
if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
  const nodemailer = require('nodemailer');
  const port = Number(process.env.SMTP_PORT || 465);
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  current = 'dang-kiem-tra';
  transporter.verify().then(
    () => { current = 'san-sang'; },
    (err) => { current = 'loi'; console.error('[mail] không đăng nhập được SMTP:', err.message); }
  );
}

const from = () => `"Website Noben" <${process.env.SMTP_USER}>`;

module.exports = { transporter, from, state: () => current };
