import pypdf, os
r = pypdf.PdfReader(r'public\BioFinal - Copy.pdf')
os.makedirs('figures_extracted', exist_ok=True)
rows=[]
for i in range(len(r.pages)):
    p = r.pages[i]
    try:
        imgs = list(p.images)
    except Exception as e:
        continue
    for j, im in enumerate(imgs):
        ext = os.path.splitext(im.name)[1] or '.png'
        fn = f'figures_extracted/p{i+1:03d}_{j+1}{ext}'
        with open(fn, 'wb') as f:
            f.write(im.data)
        rows.append((i+1, j+1, im.name, len(im.data), fn))
for row in rows:
    print(row)
print('total', len(rows))
