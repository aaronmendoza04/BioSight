import pypdf
r = pypdf.PdfReader('docs/BioSight_Appendix_H_Data_Dictionary.pdf')
print('pages', len(r.pages))
