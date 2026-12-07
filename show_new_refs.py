import json
pages = dict(json.load(open('pdf_pages_new.json', encoding='utf-8')))
for n in range(99, 105):
    print('\n========== PAGE', n, '==========')
    print(pages[n][:5000])
