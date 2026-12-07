import json, re
pages = json.load(open('pdf_pages.json', encoding='utf-8'))
terms = ['UTAUT','ISO/IEC 25010','Functional Sustainability','Functional Suitability','Operational Performance','Performance Efficiency','Strongly Agree','volunteers and community members','students (40%)','manage user accounts','review user accounts','role and content moderation','Safe, Aggressive','danger level','Figure 10','Figure 12','Figure 13','Database Schema','Row Level Security']
for term in terms:
    hits=[]
    for i,t in pages:
        if term.lower() in t.lower():
            for ln in t.splitlines():
                if term.lower() in ln.lower():
                    hits.append((i, ln.strip()[:160]))
    print('\n###', term, '(', len(hits), ')')
    for h in hits[:12]:
        print(f'  p{h[0]:03d}: {h[1]}')
