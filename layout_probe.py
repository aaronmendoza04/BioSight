import pypdf
r = pypdf.PdfReader(r'public\BioFinal - Copy.pdf')
for n in [54, 88, 89]:
    p = r.pages[n-1]
    print('\n=== PAGE', n, 'size', p.mediabox, '===')
    parts=[]
    def vt(text, cm, tm, font, size):
        if text.strip():
            parts.append((round(tm[5],1), round(tm[4],1), text.strip()[:70]))
    p.extract_text(visitor_text=vt)
    for y,x,t in parts[:80]:
        print(f'y={y:7.1f} x={x:6.1f} {t}')
