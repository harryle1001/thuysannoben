# Sổ giám đốc — Noben

(Mục mới lên trên cùng. Script giữ 10 mục, phần cũ ở tinh-trang-cu.md.)

## 2026-12-28 — TUẦN 5
- 4 commit #61–64: PRO ALGA NEW đổi mã 02-068760, liều 100/50 g, Cu 500 ppm trên WEB (`content/products.json:262-297`) + ảnh sàn anh-san-11; #64 nhãn 18 SP theo "nhãn đang nộp Cục" (chỉ brand/, web/TCCS chưa đổi). Web 0,5 s, không khóa bí mật.
- CẦN SỬA: web PRO ALGA NEW theo nhãn nộp Cục, không theo tờ TCCS — vault CONG-TY-NOBEN không có mã 02-068760; Cu web lệch nhau: :279 = 500, còn :219, 1496, 1542, 2441, 2618 = 1.000 ppm.
- CẦN SỬA: nhãn DE-ZOO mới ghi "xử lý nội ngoại ký sinh trùng" (`brand/bo-nhan-T/nhan/san-pham-son-ha.json:134,138`). DE-ZOO mở lại trên web 21/11 chỉ vì TCCS 02:2020 ghi cắt tảo (`src/hidden.js:7`) → nếu công dụng mới được duyệt thì phải ẩn khỏi web/sàn.
- Chiến lược: giữ hạng 1 đại lý · 2 OEM · 3 sàn. Số liệu nền (hạn 15/12) và bảng giá OEM (hạn 31/12) chưa có.

## 2026-12-26 — NGÀY
- 1 commit #59: nhãn 4 dòng Cu (CuSO4.5H2O) 1.000 → 500 ppm (PRO ALGA NEW, DE-ZOO + 2 SP nhượng), zeolite viết liền, sửa rìa decal túi; file in PDF đã xuất lại. Chỉ `brand/`, không đụng web/HIDDEN, không khóa bí mật. Web 1,1 s.
- CẦN SỬA: nhãn lệch TCCS — chính commit ghi "Hồ sơ TCCS vẫn ghi min 1.000 ppm". Dòng: `brand/bo-nhan-T/nhan/san-pham-son-ha.json:140,177`, `san-pham-nhuong.json:258,293` (bản origin).
- Lệch 3 nơi: web `content/products.json:398,444,828,1630,1807` vẫn 1.000 ppm (khớp TCCS) ≠ nhãn mới 500. Chưa in decal tới khi hồ sơ TCCS/công bố sửa xong.
- Bản local đang ở b27d2d2, chưa pull #59. Tồn: PRO ALGA NEW mã 02-000889, MEGA CID NEW, BEN IQ/KIA C TẠT/HEPAPLUS chưa có tờ gốc; #58 email đơn chưa test thật.

## 2026-12-24 — NGÀY
- 4 commit mới #55–58: SEO 19 SP, landing giá sỉ, cửa hàng/giỏ/QR, email đơn hàng; web vẫn sống theo ngữ cảnh 1,2 s.
- CẦN SỬA: #55 đưa tiêu đề SEO cho PRO ALGA NEW, BEN IQ, KIA C TẠT, HEPAPLUS, MEGA CID NEW khi hồ sơ TCCS còn thiếu/lệch; tham chiếu `content/products.json:177-305,463-488,986-1010,3675-3710` và tồn cũ 12/12–14/12.
- CẦN SỬA: #58 đã thêm email vào đơn và trang quản trị, nhưng `src/orders.js:103` mới ghi email trong thư; không thấy lỗi an toàn hay khóa bí mật bị commit. Cần test đơn thật ở hosting sau khi anh kiểm tra cấu hình riêng.
- Giá bán #57 là dữ liệu thương mại, không phải nội dung TCCS; chưa có căn cứ để kết luận giá/quy cách mới sai. Danh sách HIDDEN vẫn giữ kháng sinh và trị ký sinh trùng.
- Không sửa code; còn 1 tệp ZIP chưa commit của anh, giữ nguyên.

## 2026-12-19 — NGÀY
- 5 commit mới: #48–50 chỉ đổi CLAUDE.md/.claude/agents SEO; #52 sửa mô tả SEO, alt ảnh sản phẩm và cắt mô tả. Không đổi thành phần, công dụng, liều dùng, quy cách, mã số hay HIDDEN.
- Đối chiếu #52: giữ đúng số trong mô tả như `1.000 ppm`, `CuSO4.5H2O`; alt ảnh là metadata SEO, không phải nội dung TCCS. Không thấy khóa bí mật trong các file liên quan.
- Web đang chạy; chưa có lý do chặn phát hành từ 5 commit này. Tồn cũ vẫn giữ: PRO ALGA NEW `content/products.json:292`, MEGA CID NEW `:1077-1119`; KIA C TẠT, BEN IQ, HEPAPLUS chưa chốt hồ sơ.

## 2026-12-14 — TUẦN 3
- 5 commit: #40–41 decal 19 nhãn (chỉ brand/); #42–43 hotline web 0934 246 420 (origin đúng, web thật đúng; bản local nhánh claude/render-noben còn 0913 — chưa pull); #44 anh-san-9 (9 ảnh, trang web không dùng). Không SP HIDDEN, không khóa bí mật. Web 1,4 s.
- Rủi ro: anh-san-9 có BEN IQ, HEPAPLUS (chưa có tờ TCCS). Tồn: PRO ALGA NEW `content/products.json:292`, MEGA CID NEW `:1077-1119`.
- Chiến lược: giữ hạng 1 đại lý · 2 OEM · 3 đổi sang sàn TMĐT. Hạn số liệu nền 15/12 sắp trễ.

## 2026-12-13 — NGÀY
- 4 commit: #36 script xuất file in decal (`brand/bo-nhan-T/sang/file-in-decal.py`); #37 tệp xác minh Zalo Platform (`public/zalo_verifier…html`, mã xác minh công khai, không phải khóa bí mật); #38–39 ảnh sàn v8 `public/images/anh-san-8/` (40 ảnh, trang web không dùng tới). Không SP nào trong HIDDEN. Web chạy 1,3 s.
- CẦN SỬA (ảnh sàn, sắp đăng): `anh-san-8/mega-cid-new/mega-cid-new-5.jpg` nhãn ghi "ACID HỮU CƠ · Propionic acid 10%" — trái TCCS 01:2025 (nhóm khoáng-vitamin) như lệch 12/12; 9/40 ảnh thuộc 5 SP chưa chốt TCCS (BEN IQ, KIA C TẠT, MEGA CID NEW, PRO ALGA NEW, HEPAPLUS).
- `pro-alga-new-7.jpg` ghi "Cu (CuSO4.5H2O) 1.000 ppm" — mã 02-000889 vẫn trùng SUPER CUT ALGA, chưa xác nhận.
- Tồn: lỗi web PRO ALGA NEW `content/products.json:292`, MEGA CID NEW `:1077-1119` (12/12) chưa sửa.

## 2026-12-12 — NGÀY
- 7 commit: #30 đưa 19 SP bao bì mới lên web (thêm VH-GLUBENCO PRO, PRO ALGA NEW, HEPAPLUS, PREMIX ORA), link Shopee chân trang; #31–35 ~500 ảnh sàn (public/images/lazada, anh-san-3..7); thẻ Zalo. Không SP nào trong HIDDEN, không thấy khóa bí mật. Web chạy 1,2 s.
- CẦN SỬA (đang công khai): PRO ALGA NEW `content/products.json:292` mã 02-000889 trùng SUPER CUT ALGA (:2434) — hồ sơ: mã này là SUPER CUT ALGA TCCS 23:2020, liều 100 g/1.500 m³; web ghi 09:2026, 227 g/1.500 m³.
- CẦN SỬA: MEGA CID NEW `:1077-1119` (01-061789, TCCS 01:2025 nhóm khoáng-vitamin, liều 1-3 ml/kg) — web chép liều/thành phần acid của MEGA CID cũ 62:2020 và dòng :1093 "kết hợp để trị bệnh".
- Tồn: KIA C TẠT, BEN IQ, HEPAPLUS đã lên web dù chưa thấy tờ TCCS gốc; repo phình thêm ~500 ảnh sàn.

## 2026-12-11 — NGÀY
- 9 commit: trang /chung-nhan thêm 6 khung giấy gốc (ISO, 3 hợp quy, thử nghiệm HEPATOL-V/G7 — không SP nào trong HIDDEN); còn lại chỉ `brand/` (nhãn vi sinh "1 x 10⁹ cfu/kg", bỏ chữ Zalo, huy hiệu vi sinh, bộ nhà in, ảnh Shopee). Web ĐẠT, 1,3 s, không thấy khóa bí mật.
- CẦN SỬA (nhãn, trước in): huy hiệu "VI SINH ✦ CÔNG NGHỆ CAO" (`brand/bo-nhan-T/sang/build.js`, commit 4354514/e36fd97) — "công nghệ cao" là cụm từ có chứng nhận theo luật; không có trong TCCS → đổi chữ (vd "Vi sinh Bacillus").
- Tồn: PRO ALGA NEW chưa có tờ TCCS; báo giá thùng chưa tách 500 ml / 227 g-50; KIA C TẠT, BEN IQ, MEGA CID NEW, HEPAPLUS chờ tờ gốc.

## 2026-12-10 — NGÀY
- 20 commit: hotline đổi 0913 489 429 (Zalo/WhatsApp 0934 246 420), bỏ chatbot, link FB/TikTok, llms.txt, tiêu đề SEO, bài VinaCert 6 SP (không SP nào trong HIDDEN), lõi `src/phi.js`, nhãn BACPOWER/PRAWNZYME/PRO ALGA NEW, báo giá men vi sinh. Không sót hotline cũ, không thấy khóa bí mật → web ĐẠT, 0,7 s.
- CẦN SỬA (nhãn, chưa in): PRO ALGA NEW `brand/bo-nhan-T/nhan/san-pham-son-ha.json` lấy liều/công dụng "như SUPER CUT ALGA"; kho TCCS không có tờ PRO ALGA NEW/02-000889 → cần tờ gốc trước khi in.
- Báo giá `brand/bao-gia/men-vi-sinh.js:29` THUNG chai 20, gói 30 cố định: chai 500 ml (30/thùng), gói 227 g loại 50 gói chưa tách.
- Tồn: ảnh bìa tên prazi 2 bài; lệch năm TCCS 2020/2021; KIA C TẠT listing.

## 2026-12-05 — NGÀY
- 5 commit chỉ `brand/` (370 file, +163k dòng): ảnh 3D/JPG 18 SP, SVG chỉnh sửa, gói nhà in, banner Shopee/TikTok 12 SP (`brand/san-tmdt/`). Không đụng src/content → web ĐẠT, 0,6 s; không thấy khóa bí mật.
- CẦN SỬA trước khi đăng sàn: `brand/san-tmdt/listings.json:215` KIA C TẠT vẫn thành phần theo "VITA C TAT NEW" (Thủy Sản Tím, lệch nêu 04/12) + đã có banner `out/shopee/kia-c-tat-1200x1200.jpg`.
- Banner `vh-liver-pro-*` dùng tên cũ (đã đổi HEPAPLUS) — chờ tờ TCCS 90:2021. `listings.json:478` BEN IQ và `:293` PROZYM có trong listing dù README ghi "không làm".
- Repo phình thêm: PNG 4-7 MB/ảnh trong `sang/out-chuan/ANH-SAN-PHAM/`.
