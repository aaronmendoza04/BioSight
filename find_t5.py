import json
pages = json.load(open('pdf_pages.json', encoding='utf-8'))
for term in ['Questionnaire',' questionnaire','Evaluation Instrument','Likert','respondents will','4 3 2 1','Functional Suitability']:
    print('\n###', term)
    for i,t in pages:
        if term.lower() in t.lower():
            for ln in t.splitlines():
                if term.lower() in ln.lower():
                    print(f'p{i:03d}: {ln.strip()[:150]}')
