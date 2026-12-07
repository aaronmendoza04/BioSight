import pypdf, os, hashlib
old = r'public\BioFinal - Copy.pdf'
new = r'public\BioFinal (1).pdf'
for label, src, outdir in [('old',old,'figs_old'),('new',new,'figs_new')]:
    os.makedirs(outdir, exist_ok=True)
    r = pypdf.PdfReader(src)
    print(label, 'pages', len(r.pages))
    for i,p in enumerate(r.pages,1):
        try:
            imgs=list(p.images)
        except Exception:
            continue
        for j,im in enumerate(imgs):
            ext=os.path.splitext(im.name)[1] or '.png'
            fn=f'{outdir}/p{i:03d}_{j+1}{ext}'
            open(fn,'wb').write(im.data)
    print(label, 'images', len(os.listdir(outdir)))
