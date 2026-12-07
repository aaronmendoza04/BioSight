from docx import Document
d = Document('docs/BioSight_Appendix_H_Data_Dictionary.docx')
print('paragraphs', len(d.paragraphs))
print('tables', len(d.tables))
for i, t in enumerate(d.tables[:3], 1):
    print('table', i, 'rows', len(t.rows), 'cols', len(t.columns), 'header', [c.text for c in t.rows[0].cells])
print('first paras:')
for p in d.paragraphs[:12]:
    if p.text.strip(): print(repr(p.text[:130]))
