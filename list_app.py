import os
for root, dirs, files in os.walk('src/app'):
    dirs[:] = [d for d in dirs if d not in ('node_modules','.next')]
    if 'page.js' in files:
        print(os.path.join(root, 'page.js'))
print('--- actions ---')
for root, dirs, files in os.walk('src/app/actions'):
    for f in files:
        print(os.path.join(root, f))
print('--- utils ---')
for f in sorted(os.listdir('src/utils')):
    print(os.path.join('src/utils', f))
