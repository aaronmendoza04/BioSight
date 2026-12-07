import pypdf
r = pypdf.PdfReader('docs/BioSight_Appendix_H_Data_Dictionary.pdf')
print('pages', len(r.pages))
for i in [0, 1, len(r.pages)-1]:
    print('--- page', i+1, '---')
    print((r.pages[i].extract_text() or '')[:1200])
