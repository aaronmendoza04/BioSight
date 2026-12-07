import json
pages = dict(json.load(open('pdf_pages.json', encoding='utf-8')))
for n in [7, 65]:
    print('\n========== PAGE', n, '==========')
    print(pages[n][:3500])
