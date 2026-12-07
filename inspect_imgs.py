from PIL import Image, ImageDraw, ImageFont
import os, glob
files = sorted(glob.glob('figures_extracted/*'))
for f in files:
    if f.lower().endswith('.jp2'):
        im = Image.open(f).convert('RGB')
        out = f[:-4] + '.png'
        im.save(out)
        print('converted', f, '->', out, im.size)
    else:
        im = Image.open(f)
        print(f, im.size, im.mode)
