import os, glob
for f in sorted(glob.glob('figs_new/*')):
    print(f, os.path.getsize(f))
