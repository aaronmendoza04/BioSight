import pypdf, pypdfium2 as pdfium
r = pypdf.PdfReader('docs/BioSight_Appendix_H_Data_Dictionary.pdf')
print('pages', len(r.pages))
pdf = pdfium.PdfDocument('docs/BioSight_Appendix_H_Data_Dictionary.pdf')
for i in [1,2]:
    image = pdf[i].render(scale=150/72).to_pil()
    out=f'docs/appendix_h_page_{i+1}.png'; image.save(out); print(out, image.size)
