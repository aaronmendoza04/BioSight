import pypdf
r = pypdf.PdfReader(r'public\BioFinal - Copy.pdf')
for i in range(len(r.pages)):
    p = r.pages[i]
    try:
        imgs = p.images
    except Exception as e:
        print(i+1, 'ERR', e); continue
    if imgs:
        print('page', i+1, [(im.name, len(im.data)) for im in imgs])
