# Banner Shopee, TikTok – bộ nhãn mới (mẫu T)

- `out/shopee/<sp>-1200x1200.jpg`: ảnh vuông đăng Shopee (ảnh bìa, ảnh phụ), không ghi giá.
- `out/tiktok/<sp>-1080x1920.jpg`: ảnh dọc cho TikTok, TikTok Shop, Reels; chữ nằm trên vùng nút của ứng dụng.
- Ảnh sản phẩm: `anh-moi/` cắt từ ảnh 3D bộ nhãn mới (`brand/bo-nhan-T/out/3d/`).
- Công dụng lấy theo hồ sơ TCCS (`brand/bo-nhan-T/nhan/san-pham-son-ha.json`), tự bỏ câu nói về bệnh, "trị", "thuốc" để đúng quy định sàn.
- `listings.json`: quy cách, giá bán sàn do phiên máy tính (DESKTOP-NB55PD1) làm, lấy từ kho CONG-TY-NOBEN nhánh tự lưu `claude/nice-noether-bdxvbe`, `TAI-LIEU-KINH-DOANH/san-noben/`.
- Không làm: BEN IQ, SUPER AQUA 80, VH-GLUBENCO PRO, DE-ZOO, PRO ALGA NEW (hóa chất sát trùng, đồng sunfat: rủi ro bị gỡ trên Shopee theo bản tóm tắt chính sách sàn); PROZYM (nhãn còn [ĐIỀN] quy cách); MEGA CID NEW (chưa có ảnh 3D chai 500 ml).

Chạy lại: `node brand/san-tmdt/build.js` (một sản phẩm: `node brand/san-tmdt/build.js super-yucca`).
