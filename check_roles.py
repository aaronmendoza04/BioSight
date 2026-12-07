import json
pages = json.load(open('pdf_pages.json', encoding='utf-8'))
terms = ['role management','user accounts','manage users','Manage Users','role and content','user role','user-directory','placeholder','not yet','future','limited to']
for term in terms:
    print('\n###', term)
    for i,t in pages:
        if term.lower() in t.lower():
            for ln in t.splitlines():
                if term.lower() in ln.lower():
                    print(f'p{i:03d}: {ln.strip()[:170]}')
