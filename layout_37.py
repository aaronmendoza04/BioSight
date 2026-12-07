import pypdf
r = pypdf.PdfReader(r'public\BioFinal - Copy.pdf')
for n in [37, 38]:
    p = r.pages[n-1]
    print('\n=== PAGE', n, '===')
    parts=[]
    def vt(text, cm, tm, font, size):
        if text.strip():
            parts.append((round(tm[5],1), round(tm[4],1), text.strip()[:60]))
    p.extract_text(visitor_text=vt)
    for y,x,t in parts:
        print(f'y={y:7.1f} x={x:6.1f} {t}')
