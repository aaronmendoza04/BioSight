import json
pages = dict(json.load(open('pdf_pages.json', encoding='utf-8')))
for n in [5,6,22,23,24,25,26,40,41,45,47,54,55,56,57,58,59,60,61,84,85,86,87,88,89,91,92,93,94,95]:
    print('\n========== PAGE', n, '==========')
    print(pages[n][:4000])
