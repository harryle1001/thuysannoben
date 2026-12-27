# Bộ nhãn mẫu T (Noben)

Khung dựng nhãn, túi bột, ảnh 3D, catalogue và trang xoay 360° cho 19 sản phẩm theo danh mục Sơn Hà.
Mọi thứ dựng từ dữ liệu, nên khi đổi thông tin chỉ sửa dữ liệu rồi chạy lại, không vẽ lại.

## Sửa thông tin

| Muốn đổi | Sửa ở |
|---|---|
| Tên, thành phần, công dụng, liều dùng, quy cách, mã số, TCCS, hạn dùng | `nhan/san-pham-son-ha.json` (theo hồ sơ TCCS; 13 SP theo nhãn đang nộp Cục từ 27/12, xem `_ghi_chu`) |
| Thêm hoặc bớt sản phẩm | thêm hoặc xóa một mục trong `nhan/san-pham-son-ha.json` |
| Màu, tên loại, biểu tượng loại | `MAU_LOAI`, `LOAI`, `LOAI_CUM`, `TYPE_ICON` trong `nhan/build.js` |
| Mã VinaCert dưới dấu hợp quy | `VINACERT_CODE` trong `nhan/build.js` |
| Giá nhập (giá sỉ = giá nhập, giá lẻ = 3 × giá nhập) | `catalog/gia.json` |
| Kích thước túi, chai | `kich-thuoc.json` |

## Chạy lại

```bash
bash brand/bo-nhan-T/lam-lai.sh
```

Ra: nhãn chai in PDF có tràn lề và dấu xén (`nhan/out/*.pdf`, chai 500 ml ở `nhan/out500/`), file in túi theo từng khổ (`out/in/tui-<ngang>x<cao>mm/*.pdf`, 2 trang: mặt trước, mặt sau), ảnh mặt trước và mặt sau túi (`out/tui/`), ảnh dán và danh sách cho trang xoay (`xoay-360/`).

```bash
bash brand/bo-nhan-T/lam-lai.sh --3d
```

Thêm ảnh 3D tĩnh (`out/3d/`) và catalogue PDF (`out/CATALOGUE-NOBEN-2026.pdf`).

Cần Node 20+, Playwright (Chromium) và Python 3 có Pillow. Thư mục `out/`, `nhan/out/`, `nhan/out500/` là sản phẩm dựng ra, không lưu vào kho.

## Trang xoay 360°

Trên web: https://thuysannoben.com/xoay-360 (route `/xoay-360`, dữ liệu `public/xoay-360-3d/`). `xuat-360.py` ghi thẳng vào `public/xoay-360-3d/`, gộp bộ Sơn Hà và bộ nhượng, chỉ lấy sản phẩm đang hiện trên web và không còn chỗ `[ĐIỀN]`. Chạy `WEB=0 python3 xuat-360.py` để xuất bản nội bộ đủ sản phẩm vào `xoay-360/`.


`xoay-360/index.html`: kéo để xoay một vòng, nút Mặt trước, Mặt sau, Tự xoay, cuộn hoặc chụm hai ngón để phóng to.
Chai dựng bằng three.js với nhãn quấn đúng khổ in (1 lít: 161,8 × 100 mm; 500 ml: 159,4 × 80 mm). Túi có mặt sau in thành phần, công dụng, hướng dẫn sử dụng lấy từ hai mặt bên của nhãn.
Mở trên máy: phục vụ thư mục `xoay-360/` qua một máy chủ web bất kỳ (trang tải `san-pham.json` và ảnh trong `tex/`).

## Ghi chú

- Kích thước bao bì thật nằm trong `kich-thuoc.json` (túi 227/250 g: 17 × 22 cm; 500 g: 18 × 26 cm; 3 kg và 5 kg: 31 × 39 cm; chai 1 lít Ø86 × 238 mm; chai 500 ml Ø79 × 165 mm). Đổi khổ thì sửa file này rồi chạy lại.
- Dấu hợp quy CR là bản vẽ lại để xem; bản in dùng file gốc của VinaCert.
- PRO ALGA NEW: mã số tiếp nhận 02-068760 (tiếp nhận 25/12/2026), liều và công dụng theo nhãn đã nộp Cục (chốt 27/12/2026).

## Bộ 14 sản phẩm Noben nhượng (giá net)

Dữ liệu `nhan/san-pham-nhuong.json`, giá `catalog/gia-nhuong.json` (danh mục 15SP Noben nhượng, giá net công ty giao; US LACTO không có hồ sơ TCCS nên không đưa vào). Dựng vào `out/nhuong/`:

```bash
cd brand/bo-nhan-T
DATA=nhan/san-pham-nhuong.json OUT_DIR=out/nhuong/nhan node nhan/build.js --concept t
DATA=nhan/san-pham-nhuong.json TUI_OUT=out/nhuong/tui node tui.js
DATA=nhan/san-pham-nhuong.json GIA=catalog/gia-nhuong.json OUT_ROOT=out/nhuong node catalog/build.js
```

Catalogue lấy ảnh 3D trong `out/nhuong/3d/` (dựng bằng `noben3d.js` cho chai, `pouch3d.js` cho túi); chưa có thì dùng mặt trước phẳng.

## File in sửa được

Mọi file in là PDF vector, chữ còn là chữ (phông Be Vietnam Pro nhúng sẵn), mở và sửa được bằng Illustrator, CorelDRAW, Affinity, Inkscape. Cạnh mỗi PDF có file `.html` cùng tên: mở bằng trình duyệt, sửa chữ rồi in ra PDF. Sửa lâu dài thì sửa dữ liệu rồi chạy lại `lam-lai.sh`.

## Bộ "Sang" (5 concept mới, 03/12/2026)

`node sang/build.js` (hoặc `--chi s1`): 5 nhãn chai 1 lít giữ chất nhãn Noben đang bán (logo thoi, con tôm, tên to, sọc viền) nhưng nền đậm + nhũ vàng. s1 Đỏ Vang Ép Kim (SUPER AQUA 80), s2 Xanh Hoàng Gia (HEPALIVER-FS), s3 Trắng Ngọc Trai (AMINOVIT), s4 Ngọc Lục Bảo (AQUA BIOTIC), s5 Đen Vàng Kim (BEN IQ). Đổi sản phẩm cho một concept: sửa `slug` trong `CONCEPTS`. Hình tôm khắc nét kiểu ép kim (Gemini Neon, gốc `sang/anh-tom-gemini/tom-khac-goc.png`) → mặt nạ `sang/anh-tom/tom-khac-mask.png`, tô nhũ vàng bằng CSS; ảnh tôm chụp thật bị chê "nhìn ghê", không dùng, tách nền bằng `node sang/tach-nen.mjs` → `sang/anh-tom/tom-<the|su>-cat.png`; chọn con tôm cho từng concept ở trường `tom`. (`sang/tom.js` là con tôm nét vẽ cũ, không dùng nữa.) Ra `sang/out/` (PDF tràn lề 3 mm, PNG đúng khổ, HTML sửa chữ); ảnh 3D: `node noben3d.js --labels sang/out/s1-….png,… --shot line`.

Biến thể (03/12): `node sang/build.js --kieu icon` → `sang/out-icon/` (bỏ hình tôm lớn, thay bằng 3 biểu tượng nhỏ Tôm · Cá · cách dùng, tên to hơn); `--kieu ghibli` → `sang/out-ghibli/` (bố cục biểu tượng + bảng màu 60-30-10 kiểu Ghibli: 60% giấy kem mặt bên, 30% màu thiên nhiên mặt trước, 10% màu nhấn; hạt giấy vẽ tay nhẹ). Bảng màu ở `GHIBLI` trong `sang/build.js`.
`--kieu ghibli2` → `sang/out-ghibli2/`: màu Ghibli + mỗi mẫu một kiểu biểu tượng riêng (tem răng cưa, ruy-băng, ô gạch khắc gỗ, cửa vòm, chòm sao) — trường `ic` trong `GHIBLI`, hàm `iconBlock`.
**Bộ CHUẨN (anh chọn 03/12):** `node sang/build.js --kieu chuan` → `sang/out-chuan/`: theo mẫu SUPER AQUA 80 — chữ tên serif, 3 con tem răng cưa có biểu tượng (Tôm · Cá · cách dùng) cố định ở 62% chiều cao, màu Ghibli 60-30-10 khác nhau theo sản phẩm. Mọi nhãn mới làm theo bộ này.
Biểu tượng trong tem: bộ riêng Noben kiểu khắc dấu linocut (Gemini, gốc `sang/anh-tom-gemini/icon-goc.png`, mặt nạ `sang/anh-tom/icon/*.png`) — KHÔNG dùng bộ nét mảnh của Thủy Sản Tím.
Bộ biểu tượng mặc định giờ là `icon-mem` (mềm mại, hiền — Gemini, gốc `sang/anh-tom-gemini/icon-mem-goc.png`); bản khắc dấu: `--bo-icon icon` (lưu ở `sang/out-chuan-khacdau/`).
Tỷ lệ màu bộ chuẩn (đo điểm ảnh bằng `sang/work/do-mau.py` + `do-ca-bo.cjs`): kem ~57–58% · màu chính ~31–32% · vàng ~10,6–11,2%. Khổ nhãn giữ φ: mặt bên 2×50 mm (61,8%) · mặt trước 61,8 mm (38,2%); dải vàng mép mặt trước 5,57 mm, sọc viền 2,13 mm (bậc φ).

## BỘ NHÃN CHUẨN — ĐÃ CHỐT 03/12/2026
`bash sang/lam-lai-chuan.sh` dựng lại cả 19 sản phẩm Sơn Hà theo bộ chuẩn → `sang/out-chuan/`:
- Chai 1 lít: `<slug>.pdf` (in, tràn lề 3 mm), `.png`, `.html` (sửa chữ). 19 file (sản phẩm túi cũng có bản nhãn quấn để xem).
- Chai 500 ml (MEGA CID NEW, 159,4 × 80 mm): `chai-500ml/`.
- Túi bột theo khổ thật: ảnh `tui/<slug>-truoc|sau.png`, file in `in-tui/tui-<ngang>x<cao>mm/<slug>.pdf`.
- Màu theo nhóm (`PAL_LOAI` trong `sang/build.js`), 5 mẫu đã duyệt giữ màu riêng (`PAL_SP`); màu dùng cho mép túi ở `mau.json`.
- **Một file in duy nhất:** `sang/out-chuan/NHAN-NOBEN-19SP-SON-HA.pdf` (27 trang, có mục lục theo sản phẩm).
- Mặt sau: Lưu ý (tách từ HDSD), Bảo quản, Cảnh báo, "Chỉ dùng trong nuôi trồng thủy sản"; HDSD; Mã số tiếp nhận + TCCS; HSD, Quy cách; Sản phẩm của (công ty + địa chỉ ... Việt Nam); Sản xuất tại; Hotline + Website; Số lô / NSX / HSD.
