import json
pages = json.load(open('pdf_pages_new.json', encoding='utf-8'))
terms = ['Functional Sustainability','Functional Suitability','Operational Performance & Efficiency','Performance Efficiency','manage user accounts','review user accounts','manage users','Manage Users','role assignment','placeholder','Partner Organization','PARTNER ORGANIZATION','guest','stairway_students','LEGACY','Figure 10','Figure 12','Figure 13','Database Schema','volunteer','yielding','successfully combining','Table 5','Survey Questionnaire','November 1.','Gemini 2.5','Gemini 3']
for term in terms:
    hits=[]
    for i,t in pages:
        if term.lower() in t.lower():
            for ln in t.splitlines():
                if term.lower() in ln.lower():
                    hits.append((i,ln.strip()[:160]))
    print('\n###', term, f'({len(hits)})')
    for h in hits[:14]:
        print(f'  p{h[0]:03d}: {h[1]}')
