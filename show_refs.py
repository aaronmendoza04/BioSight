import json
pages = dict(json.load(open('pdf_pages.json', encoding='utf-8')))
for n in range(96, 102):
    print('\n========== PAGE', n, '==========')
    print(pages[n][:6000])
