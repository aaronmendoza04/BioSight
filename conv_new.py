from PIL import Image
for f in ['figs_new/p066_1.jp2']:
    im=Image.open(f).convert('RGB'); out=f[:-4]+'.png'; im.save(out); print(out, im.size)
