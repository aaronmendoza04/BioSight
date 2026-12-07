import json
pages = dict(json.load(open('pdf_pages.json', encoding='utf-8')))
for n in [33,34,35,36,37]:
    print('\n========== PAGE', n, '==========')
    print(pages[n][:4200])
