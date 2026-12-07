import json
pages = json.load(open('pdf_pages.json', encoding='utf-8'))
for term in ['ISO','software quality','Software Quality','evaluation model','theoretical']:
    print('\n###', term)
    for i,t in pages:
        if term.lower() in t.lower():
            for ln in t.splitlines():
                if term.lower() in ln.lower():
                    print(f'p{i:03d}: {ln.strip()[:170]}')
