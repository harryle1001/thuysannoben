# Quy tắc công ty: Tỷ lệ vàng φ = 1.61803
Áp dụng φ cho MỌI việc (web, game, thiết kế, nội dung, bố cục, số liệu):
- Typography: cỡ chữ theo thang φ (vd 10 → 16 → 26 → 42 → 68px); line-height ≈ 1.618.
- Spacing: thang khoảng cách φ (vd 6, 10, 16, 26, 42, 68, 110px).
- Layout: chia cột/vùng 61.8% / 38.2%; khung hình tỷ lệ 1.618:1.
- Màu/độ nhấn: phân bổ diện tích chính/phụ 61.8/38.2.
- Animation: thời lượng theo bậc φ (vd 162ms, 262ms, 424ms); easing tự nhiên.
- Game: kích thước UI, tỉ lệ màn chơi, đường cong độ khó/XP nhân φ mỗi cấp.
- Nội dung: cấu trúc ý chính ~61.8%, phần phụ ~38.2%.
Khai báo biến --phi: 1.61803 trong CSS/code để dùng thống nhất.

# Quy tắc nội dung sản phẩm: theo hồ sơ TCCS
Từ 20/11/2026, mọi nội dung về sản phẩm (thành phần, công dụng, liều dùng, hạn dùng, quy cách, mã số tiếp nhận) trên nhãn, web và tài liệu phải lấy đúng theo hồ sơ TCCS của công ty (kho `harryle1001/CONG-TY-NOBEN`, thư mục `TCCS- XỬ LÝ MÔI TRƯỜNG (62SP)`, `38 TCCS-TA tccs`, `TCCS-7-SAN-PHAM-MOI`). Khi hồ sơ TCCS khác với danh mục, web hay nhãn cũ thì theo TCCS và báo lại chỗ lệch. Sản phẩm chưa có hồ sơ TCCS thì không tự điền, hỏi lại.

# Quy cách thùng (anh chốt 09/12/2026, áp dụng cho Noben và Thủy Sản Tím)
- Chai 1 lít: 20 chai/thùng. Chai 500 ml: 30 chai/thùng.
- Gói/bao 227 g: 2 loại thùng, 30 gói hoặc 50 gói. Gói/bao 500 g: 30 gói/thùng.
- Bao 3 kg (EDTA): 10 bao/thùng. Bao 5 kg khoáng: 6 bao/thùng.
- Giá sỉ thùng = đơn giá thùng × số trong thùng. Quy cách khác chưa có ở đây thì hỏi lại.

# Lõi code φ (khóa cứng 10/12/2026)
- Hằng số và thang token dùng chung: `src/phi.js` (PHI, SPACE, TYPE, DURATION, BREAKPOINT, SPLIT, RATIO, step, split, xpForLevel). CSS: biến `--phi` và các thang trong `:root` của `public/css/main.css`.
- Code mới (server, script, ảnh, animation, game) lấy số từ thang này, không viết số tùy tiện. Không ghi chữ nhắc quy tắc lên trang khách.

# Tìm mã nguồn mở trước khi tự viết (anh chốt 17/12/2026, mọi phiên)
For unfamiliar or complex features, research existing open-source projects on GitHub before implementing. Compare their approaches, architecture, licenses, and trade-offs. Choose the most suitable solution for the current project instead of reinventing the wheel.
- Tính năng lạ/phức tạp: tìm 2–3 dự án GitHub, so cách làm, giấy phép (ưu tiên MIT/Apache/BSD), độ mới, số sao; chọn cái hợp nhất rồi mới viết.
- Đọc mã trước khi cài/chép; nguồn đáng ngờ thì hỏi anh. Ghi nguồn + giấy phép trong commit/PR.

# SEO (17/12/2026)
Định hướng SEO chung 3 công ty (chia từ khóa, kế hoạch bài, vai agent, cách audit): repo Obsidian-Vault `chung/seo-3-cty.md`. Sau mỗi đợt sửa web, chạy audit `cong-cu/seo-audit/crawl.py` trong vault.

# Phân việc rẻ cho OpenCode (anh chốt 18/12/2026, mọi phiên)
- Việc lặp/rẻ (dịch, nháp mô tả, đổi tên file, sửa code nhỏ, tóm tắt): giao OpenCode + XAH DeepSeek V4.1 Flash trên máy SEVERLAB qua `opencode-cli` ("giao OpenCode: <việc> trong <repo>"), Claude kiểm lại kết quả rồi mới dùng.
- Việc cần chuẩn (nhãn/TCCS, web khách thấy, quyết định, giá) giữ Claude, không giao OpenCode.
