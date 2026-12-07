import pypdf, os, json
src = r'public\BioFinal - Copy.pdf'
r = pypdf.PdfReader(src)
print('pages', len(r.pages))
out = []
for i, p in enumerate(r.pages, 1):
    t = p.extract_text() or ''
    out.append((i, t))
with open('pdf_pages.json','w',encoding='utf-8') as f:
    json.dump(out, f, ensure_ascii=False, indent=1)
print('chars', sum(len(t) for _, t in out))
for i, t in out[:8]:
    print('--- PAGE', i, '---')
    print(t[:600])
