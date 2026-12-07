from docx import Document
d = Document('docs/BioSight_Appendix_H_Data_Dictionary.docx')
bad = [p.text for p in d.paragraphs if '\ufffd' in p.text]
print('replacement chars:', len(bad))
for p in d.paragraphs:
    if 'legacy stairway_students' in p.text:
        print('note:', p.text)
print('tables:', len(d.tables), 'rows:', sum(len(t.rows) for t in d.tables))
