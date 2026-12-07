import json, re
pages = json.load(open('pdf_pages.json', encoding='utf-8'))
print('=== ALL FIGURE MENTIONS ===')
for i,t in pages:
    for ln in t.splitlines():
        if re.search(r'\bFigure\s*\d+', ln):
            print(f'p{i:03d}: {ln.strip()[:180]}')
print('\n=== ALL TABLE MENTIONS ===')
for i,t in pages:
    for ln in t.splitlines():
        if re.search(r'\bTable\s*\d+', ln):
            print(f'p{i:03d}: {ln.strip()[:180]}')
