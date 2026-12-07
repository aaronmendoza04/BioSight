import json, re
pages = json.load(open('pdf_pages_new.json', encoding='utf-8'))
print('=== TABLE / FIGURE CAPTIONS ===')
for i,t in pages:
    for ln in t.splitlines():
        s=ln.strip()
        if re.match(r'^(Table|Figure)\s*\d+', s):
            print(f'p{i:03d}: {s[:130]}')
