import json
pages = dict(json.load(open('pdf_pages_new.json', encoding='utf-8')))
for n in [7,25,37,38,52,53,54,55,56,57,58,59,60,61,62,66,69]:
    print('\n========== PAGE', n, '==========')
    print(pages[n][:3800])
