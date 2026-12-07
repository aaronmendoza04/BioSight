import pypdfium2 as pdfium
pdf = pdfium.PdfDocument('docs/BioSight_Appendix_H_Data_Dictionary.pdf')
for i in [0,1,3,8]:
    page = pdf[i]
    bitmap = page.render(scale=150/72)
    image = bitmap.to_pil()
    out = f'docs/appendix_h_page_{i+1}.png'
    image.save(out)
    print(out, image.size)
