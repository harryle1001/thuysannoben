import sys
import pypdfium2 as pdfium
pdf = pdfium.PdfDocument(sys.argv[1])
for a in sys.argv[3:]:
    pdf[int(a) - 1].render(scale=3).to_pil().save(f"{sys.argv[2]}/z{int(a):02d}.png")
