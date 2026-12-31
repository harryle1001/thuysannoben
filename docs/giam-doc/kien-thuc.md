# Sổ kiến thức — Noben

- 2026-12-28: Đổi công dụng trên nhãn có thể đổi luôn nhóm sản phẩm theo quy tắc web: DE-ZOO thêm "ký sinh trùng" → rơi vào nhóm phải ẩn (HIDDEN). Soát nhãn mới luôn grep các từ "ký sinh", "kháng sinh", "trị bệnh" rồi đối chiếu `src/hidden.js`. "Nhãn đang nộp Cục" chưa phải hồ sơ đã duyệt — chỉ lên web khi có tờ TCCS/tiếp nhận.

- 2026-12-26: Hạ hàm lượng hoạt chất (Cu 1.000 → 500 ppm) là thay đổi chỉ tiêu chất lượng đã công bố, không phải sửa chữ: thứ tự đúng là sửa hồ sơ TCCS/công bố trước → rồi mới in nhãn → rồi web. Làm ngược thì nhãn in ra lệch hồ sơ, đoàn kiểm tra lấy mẫu là vi phạm ghi nhãn. Soát nhãn luôn grep cùng số đó ở `content/products.json` để thấy lệch nhiều nơi.

- 2026-12-19: Commit SEO có thể thay đổi cách cắt mô tả và alt ảnh mà không thay dữ liệu TCCS; khi soát phải tách metadata khỏi nội dung sản phẩm, đồng thời kiểm số có dấu chấm như `1.000 ppm` và `CuSO4.5H2O` không bị cắt sai.

- 2026-11-30: Nội dung sản phẩm theo hồ sơ TCCS (từ 20/11/2026); sản phẩm kháng sinh/trị ký sinh trùng ẩn khỏi web.

- 2026-11-30: CSDL Cục Thủy sản và hồ sơ TCCS có thể lệch nhau (năm số TCCS) — luôn đối chiếu tờ TCCS gốc trước khi sửa web/nhãn. Tên file ảnh cũng là nội dung công khai: không để tên sản phẩm ẩn.

- 2026-12-01: Tài liệu bán hàng sinh từ `c.products` của content.js thì tự lọc sản phẩm ẩn — tài liệu mới nên luôn lấy từ đó, không chép tay danh mục. Không có mục tiêu số thì không chấm được tháng → đặt mục tiêu đo được ngay.

- 2026-12-03: Một lỗi liều/cách dùng nằm ở nhiều nơi cùng lúc (products.json, bản EN, labels.json, nhãn SVG — SORBEST 5 file). Soát lệch TCCS phải grep cả `content/en/` và `brand/`, không chỉ trang web. Bản EN: tránh "treat" bệnh tôm, dùng "supports recovery / helps control".

- 2026-12-04: "Cùng nguyên liệu" với hàng thương hiệu khác (Thủy Sản Tím) không thay được hồ sơ TCCS của Noben — nhãn mang tên + mã Noben thì thành phần phải khớp TCCS Noben. Lấy giá tham khảo thì được, lấy thành phần thì phải có tờ TCCS gốc. Ảnh nặng (3-4 MB/ảnh, ~500 file) nên để ngoài repo web.

- 2026-12-05: Lỗi nhãn chưa sửa sẽ "lây" sang mọi kênh sinh tự động (nhãn → ảnh 3D → banner Shopee/TikTok). Chặn ở nguồn: SP có cờ lệch TCCS thì script banner/listing phải bỏ qua cho đến khi có tờ gốc. Lên sàn thì nội dung là cam kết công khai — sai thành phần dễ bị báo cáo, gỡ gian hàng.

- 2026-12-10: Đổi số điện thoại phải đổi đồng loạt ở dữ liệu nguồn (company.json) + mọi view VN/EN/LP + llms.txt + chatbot — grep số cũ sau khi đổi. "Liều như sản phẩm khác" không phải căn cứ: mỗi mã tiếp nhận cần tờ TCCS riêng. Quy cách thùng cần theo dung tích (1 L/500 ml, 227/500 g), không gán một số cho cả nhóm "chai/gói".

- 2026-12-11: Chữ trang trí trên nhãn (huy hiệu, khẩu hiệu) cũng là công bố — "công nghệ cao", "số 1", "diệt" cần căn cứ (chứng nhận/TCCS). Soát nhãn phải đọc cả SVG/huy hiệu trong build.js, không chỉ file thành phần JSON.

- 2026-12-12: Bao bì mới dùng lại tên/mã cũ dễ kéo theo nội dung cũ: MEGA CID NEW mang liều+thành phần MEGA CID 62:2020; PRO ALGA NEW mượn mã của SUPER CUT ALGA. Soát SP mới: đối chiếu mã tiếp nhận với ho-so-san-pham/data.json và kiểm 2 SP không trùng mã.

- 2026-12-24: SEO và cửa hàng có thể mở doanh thu nhanh, nhưng tiêu đề SEO cũng là nội dung công khai; sản phẩm chưa chốt TCCS phải giữ trạng thái chờ, không biến từ khóa thành cam kết. Khi thêm trường đặt hàng, phải kiểm cả bản lưu đơn, email thông báo và trang quản trị — không chỉ form checkout.

## Thị trường
- Xuất khẩu tôm 9T/2026 ~3,7 tỷ USD, +11% (VASEP qua VOV); VN chịu áp lực giá (Vietnam Seafood Summit 11/11/2026, Tiền Phong). Giá tôm thẻ tháng 11/2026 theo size: vẫn chưa có số.
- Miền Nam 11–3 là mùa bệnh tôm (dự thảo KH PCDB 2026, Cục Thủy sản/Cà Mau, 3/2026) — giả thuyết nguồn, chưa mở bản gốc.
- Giá tôm thẻ miền Tây giảm sâu, nhà nuôi lỗ (Tuổi Trẻ, 4/8/2026). Chưa có bảng giá theo size tháng 11/2026.
- Mỹ ra kết luận cuối POR20 thuế chống bán phá giá tôm VN ngày 3/11/2026 (vnbusiness.vn); mức chung 25,76% (VCCI, 15/5/2026).
- QCVN 97:2025/BNNMT về hóa chất, chế phẩm xử lý môi trường hiệu lực 25/5/2026 (thuvienphapluat.vn) — cần soát nhãn theo QCVN này.
- Giá/khuyến mãi chế phẩm vi sinh đối thủ: chưa tìm được trên web.

- 2026-12-13: Lỗi TCCS không nằm yên ở một chỗ — sửa web chưa xong thì nhãn sai đã lan sang ảnh sàn (MEGA CID NEW "Propionic acid 10%" trên ảnh v8). Ảnh có in nhãn cũng là nội dung sản phẩm: chốt tờ TCCS + nhãn gốc TRƯỚC, rồi mới làm ảnh/banner hàng loạt; SP chưa chốt thì không đưa vào đợt ảnh.

- 2026-12-14: Tìm web tin ngành theo tuần gần như không ra giá tôm/dịch bệnh mới (báo đăng chậm, tóm tắt cũ dễ lẫn năm). Số giá tôm tuần phải lấy từ đại lý/thương lái mình — biến đại lý thành nguồn tin hằng tuần, vừa giữ quan hệ.

- 2027-01-01: Mục tiêu quý dựa vào số liệu chủ công ty phải tự cung cấp thì trượt cả 3 (12/2026). Mục tiêu đầu tiên phải là thói quen ghi số tối thiểu (sổ đơn tuần 5 cột), hạn ngắn 1–2 tuần; web/ảnh/SEO không thay được số bán hàng.
