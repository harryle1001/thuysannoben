# Sổ giám đốc — Noben

(Mục mới lên trên cùng. Script giữ 10 mục, phần cũ ở tinh-trang-cu.md.)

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

## 2026-12-04 — NGÀY
- 6 commit tự lưu: chỉ `brand/bo-nhan-T/` (bộ nhãn 19 SP Sơn Hà, ~520 ảnh/PDF), không đụng src/content web → web ĐẠT, không thấy khóa bí mật.
- CẦN SỬA (nhãn, chưa in): `brand/bo-nhan-T/nhan/san-pham-son-ha.json:92` BEN IQ, `:393` KIA C TẠT, `:680` MEGA CID NEW lấy thành phần theo SP Thủy Sản Tím; kho TCCS Noben chưa có tờ gốc (MEGA CID NEW đánh dấu lệch ở `38 TCCS-TA tccs/Doi chieu bao gia - TCCS.html:205`).
- HEPAPLUS `:606` đổi tên + liều 3-5 ml/kg theo CSDL — cần tờ TCCS 90:2021 xác nhận.
- Repo phình: ảnh gốc 3-4 MB/ảnh trong `brand/bo-nhan-T/sang/` — nên chuyển ra ngoài repo web.
- Web chạy 1,6 s. Tồn: ảnh bìa tên prazi ở 2 bài; lệch năm TCCS 2020/2021.

## 2026-12-03 — NGÀY
- 20 commit: +6 bài kiến thức (sản phẩm gợi ý không dính HIDDEN), 62 bài bỏ SP ẩn, SORBEST sửa theo TCCS (web+EN+nhãn), EN bỏ "treat" cho bệnh, chlorine 30 ppm/7 ngày theo Cục TS&KN, tốc độ/CLS, nút gọi nổi → ĐẠT. Không thấy khóa bí mật.
- Web chạy 1,2 s (01/12: 4,3 s).
- Còn tồn: ảnh bìa tên `su-dung-prazi-s-...` ở `content/kien-thuc/benh-hoai-tu-gan-tuy-nhp-tren-tom.md:9`, `gan-tuy-tom-cau-tao-chuc-nang-cach-kiem-tra.md:9`; lệch năm TCCS 2020/2021 chờ anh.

## 2026-12-01 — THÁNG 1
- Commit dad2f6c: PDF tuyển đại lý 6 trang; lấy `c.products` (đã lọc HIDDEN), không ghi giá/chiết khấu → ĐẠT. Web chạy 4,3 s (chậm hơn 3,2 s).
- Còn tồn: ảnh bìa tên prazi ở 2 bài kiến thức; lệch năm TCCS 2020/2021 chưa giải.
- Viết định hướng 12 tháng + 3 mục tiêu quý (12/2026–2/2027) trong chien-luoc.md.

## 2026-11-30 — TUẦN 1
- 5 commit: sửa tên/mã/số TCCS theo CSDL Cục Thủy sản; +15 bài kiến thức, SEO mô tả. Web chạy 3,2 s.
- Lệch: TCCS AQUALAC-FS/PRO AQ/BIOZYME 2021 (web, CSDL) vs 86:2020 (`38 TCCS-TA tccs/Doi chieu bao gia - TCCS.html:73`) → chờ anh.
- Ảnh bìa tên `su-dung-prazi-s-...` (sản phẩm ẩn) vẫn dùng ở `content/kien-thuc/benh-hoai-tu-gan-tuy-nhp-tren-tom.md:9`, `gan-tuy-tom-cau-tao-chuc-nang-cach-kiem-tra.md:9`.
- Xếp hạng phương án: 1 đại lý mùa bệnh · 2 OEM · 3 trực tiếp. Chưa có số doanh thu thật.
