from docx import Document
d = Document('docs/BioSight_Appendix_H_Data_Dictionary.docx')
for p in d.paragraphs:
    if 'Logical reference' in p.text:
        print(repr(p.text))
        print([hex(ord(c)) for c in p.text if ord(c) > 127])
        break
