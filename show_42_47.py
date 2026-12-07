import json
pages = dict(json.load(open('pdf_pages.json', encoding='utf-8')))
for n in range(42, 48):
    print('\n========== PAGE', n, '==========')
    print(pages[n][:2600])
