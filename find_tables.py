import json, re
pages = json.load(open('pdf_pages.json', encoding='utf-8'))
for i,t in pages:
    if 'Table 5' in t or 'Table 4' in t or 'Table 3' in t or 'Table 2' in t or 'Table 1' in t:
        for ln in t.splitlines():
            if re.search(r'Table\s*[1-5]\b', ln):
                print(f'p{i:03d}: {ln.strip()[:160]}')
