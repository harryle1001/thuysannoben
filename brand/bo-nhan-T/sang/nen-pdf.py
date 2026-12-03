# Gộp đối tượng trùng (biểu tượng, phông, hạt giấy lặp lại ở mỗi trang) + nén luồng → PDF nhẹ, chất lượng in không đổi.
import sys
from pypdf import PdfWriter
w = PdfWriter(clone_from=sys.argv[1])
for pg in w.pages:
    pg.compress_content_streams(level=9)
w.compress_identical_objects(remove_duplicates=True, remove_unreferenced=True)
w.write(sys.argv[2])
