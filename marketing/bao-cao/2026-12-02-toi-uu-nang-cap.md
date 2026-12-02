# Báo cáo tối ưu tốc độ và nâng cấp trải nghiệm thuysannoben.com (02/12/2026)

## 1. Cách đo

- Công cụ: Lighthouse 12 (Chromium chạy ẩn), đo trên web thật thuysannoben.com, mỗi trang 2 chế độ: **điện thoại** (giả lập mạng 4G chậm, máy yếu) và **máy tính**.
- Trước: bản `9e0a692`. Sau: bản `64ad716`.
- Lưu ý: máy đo đặt ở nước ngoài, đi qua proxy, nên mỗi lần đo lệch nhau khoảng ±5 điểm. Số đáng tin nhất là **dung lượng tải**, **CLS** (độ nhảy bố cục) và **thời gian hiện phần lớn nhất (LCP)** ở bản máy tính.

## 2. Kết quả trước / sau

| Trang | Thiết bị | Điểm tốc độ | LCP | CLS | TBT | Dung lượng tải |
|---|---|---|---|---|---|---|
| Trang chủ | Điện thoại | 68 → **71** | 9,5 s → **4,2 s** | 0 → 0 | 80 → 150 ms | 1.616 → **839 KB** |
| Trang chủ | Máy tính | 79 → **83** | 2,3 → **1,8 s** | 0 → 0 | 0 → 0 ms | 1.960 → **1.097 KB** |
| /san-pham | Điện thoại | 81 → 82 | 4,4 → **3,9 s** | 0 → 0 | 160 → 230 ms | 922 → 923 KB |
| /san-pham | Máy tính | 88 → **90** | 1,9 → **1,6 s** | 0 → 0 | 0 → 0 ms | 1.433 → 1.434 KB |
| Sản phẩm AQUA BZ | Điện thoại | 85 → 82 | 4,1 → 4,3 s | 0 → 0 | 120 → 60 ms | 438 → **404 KB** |
| Sản phẩm AQUA BZ | Máy tính | 89 → 90 | 1,8 → **1,6 s** | 0,001 → 0,001 | 0 → 0 ms | 444 → **410 KB** |
| Bài viết lịch chăm sóc tôm | Điện thoại | 83 → 85 | 4,6 → **4,1 s** | 0 → 0 | 50 → 110 ms | 469 → 470 KB |
| Bài viết lịch chăm sóc tôm | Máy tính | 89 → 86 | 2,0 → **1,9 s** | 0 → 0 | 0 → 0 ms | 883 → 883 KB |
| /tuyen-dai-ly | Điện thoại | 89 → 84 | 3,5 → 4,1 s | 0 → 0 | 110 → 110 ms | 1.212 → **1.093 KB** |
| /tuyen-dai-ly | Máy tính | 86 → 87 | 2,1 → **1,8 s** | 0,007 → **0** | 0 → 20 ms | 1.208 → 1.224 KB |

Điểm truy cập (accessibility): trang chủ 93 → **97**, các trang khác giữ 96–97. Điểm "thực hành tốt": 100 ở mọi trang.

Tóm lại:
- **Trang chủ nhẹ đi gần một nửa** (bớt khoảng 0,8–0,9 MB mỗi lần mở), thời gian hiện hình chính trên điện thoại giảm từ 9,5 s xuống 4,2 s.
- Bản máy tính hiện nhanh hơn 0,1–0,5 s ở mọi trang.
- Một số ô điện thoại (AQUA BZ, tuyển đại lý) thấp hơn vài điểm: nằm trong mức lệch giữa các lần đo, không do thay đổi nào làm nặng thêm trang.

## 3. Đã làm

**Tốc độ**
1. **Nền "mặt trời Noben" vẽ sẵn từ máy chủ**: trước đây phần nền chờ JavaScript chạy xong mới vẽ, nên trình duyệt hiện chậm. Giờ nền có ngay trong HTML; các trang (trừ phần mở màn trang chủ) hiện luôn trạng thái mặt trời đã mọc, không còn chớp đổi.
2. **Ảnh giấy chứng nhận**: thêm bản nhỏ 480px cho băng chuyền (13 ảnh, tổng 1,9 MB → 0,57 MB), chỉ tải khi kéo tới. Bấm phóng to vẫn mở ảnh gốc rõ nét. Trang /chung-nhan tải sẵn 3 tờ đầu.
3. **Ảnh sản phẩm chính** dùng bản 360px khi khung hiển thị nhỏ (điện thoại), ảnh gốc khi cần. Ảnh vẫn là ảnh cũ có phông nền, không đổi hình.
4. **Phông chữ tiếng Việt** (Playfair, Be Vietnam Pro) được tải trước: tiêu đề bài viết không còn nhảy khi phông về (CLS bài viết ở máy tính lúc đo giữa chừng lên 0,15, nay về 0).
5. Bộ đệm (cache): kiểm tra lại, CSS/JS/phông 1 năm, ảnh và video 30 ngày, đã đúng, không cần sửa.

**Trải nghiệm cho bà con dùng điện thoại**
6. **Thêm nút Gọi hotline nổi** (màu xanh lá, 52×52 px, dễ bấm) cạnh nút Zalo, Messenger và trợ lý. Chỉ hiện trên điện thoại.
7. Khả năng truy cập: sửa nhãn đọc màn hình của logo cho khớp chữ hiển thị; băng chuyền chứng nhận đúng chuẩn danh sách.

Đã có sẵn và vẫn tốt: ô tìm thuốc/bệnh tôm ngay đầu trang, chế độ tối, nút Zalo/Messenger, bộ lọc sản phẩm theo nhóm và vấn đề ao nuôi.

Ảnh chụp trang sản phẩm trên điện thoại: [trước](anh/2026-12-02-dien-thoai-truoc.webp) · [sau](anh/2026-12-02-dien-thoai-sau.webp) (có thêm nút Gọi).

## 4. Còn lại, đề xuất làm tiếp

- **Google Analytics (gtag)** là đoạn mã nặng nhất còn lại (~75 KB không dùng tới, chặn máy 150–230 ms trên điện thoại yếu). Có thể cho tải sau khi trang hiện xong; cần chủ web đồng ý vì có thể mất một ít số liệu lượt xem rất ngắn.
- Trang chủ vẫn tính LCP theo hiệu ứng mặt trời mọc (cố ý chạy 2–9 s). Nếu muốn điểm cao hơn có thể rút ngắn phần mở màn, nhưng đổi cảm giác thiết kế nên chưa làm.
- Lighthouse báo vài lỗi tương phản chữ: đã kiểm tra, đây là báo nhầm do nền nhiều lớp (công cụ lấy nền xanh đậm phía sau thay vì lớp nền sáng thật). Chữ thật trên màn hình đủ tương phản ở cả chế độ sáng và tối.
- Danh mục /san-pham (73 sản phẩm, ~0,9 MB): có thể tải lười thêm các ảnh ở cuối trang.
