import pypdf, json, os, hashlib
src = r'public\BioFinal (1).pdf'
print('exists', os.path.exists(src), 'size', os.path.getsize(src))
r = pypdf.PdfReader(src)
print('pages', len(r.pages))
out=[]
for i,p in enumerate(r.pages,1):
    out.append((i, p.extract_text() or ''))
json.dump(out, open('pdf_pages_new.json','w',encoding='utf-8'), ensure_ascii=False, indent=1)
print('chars', sum(len(t) for _,t in out))
print('sha256', hashlib.sha256(open(src,'rb').read()).hexdigest())
