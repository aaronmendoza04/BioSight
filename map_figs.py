import json, re
pages = json.load(open('pdf_pages.json', encoding='utf-8'))
for i, t in pages:
    for line in t.splitlines():
        s = line.strip()
        if re.match(r'^(Figure|Table)\s*\d+', s) or 'Figure ' in s and ('shows' in s or 'presents' in s or 'illustrates' in s):
            print(f'p{i:03d}: {s[:140]}')
