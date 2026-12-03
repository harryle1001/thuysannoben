import sys
sys.stdout.reconfigure(encoding="utf-8")
import pypdfium2 as pdfium
pdf = pdfium.PdfDocument(sys.argv[1]); outdir = sys.argv[2]
for i in range(len(pdf)):
    pg = pdf[i]; w, h = pg.get_size()
    print(i + 1, f"{w/72*25.4:.1f} x {h/72*25.4:.1f} mm", len(pg.get_textpage().get_text_range()), "ký tự")
    pg.render(scale=0.9).to_pil().save(f"{outdir}/p{i+1:02d}.png")
