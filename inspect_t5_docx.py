import zipfile, re, html
SRC = r'public\BioFinal.docx'
P_RE = re.compile(r'<w:p\b[^>]*>.*?</w:p>', re.S)
T_RE = re.compile(r'(<w:t\b[^>]*>)(.*?)(</w:t>)', re.S)
TBL_RE = re.compile(r'<w:tbl\b[^>]*>.*?</w:tbl>', re.S)
TR_RE = re.compile(r'<w:tr\b[^>]*>.*?</w:tr>', re.S)
TC_RE = re.compile(r'<w:tc\b[^>]*>.*?</w:tc>', re.S)
with zipfile.ZipFile(SRC) as z:
    xml = z.read('word/document.xml').decode('utf-8')
def ptext(p): return ''.join(html.unescape(m.group(2)) for m in T_RE.finditer(p))
def cells(tbl):
    rows=[]
    for rm in TR_RE.finditer(tbl):
        row=[]
        for cm in TC_RE.finditer(rm.group(0)):
            row.append(' | '.join(ptext(pm.group(0)) for pm in P_RE.finditer(cm.group(0))))
        rows.append(row)
    return rows
for i,m in enumerate(TBL_RE.finditer(xml),1):
    if i in (5,6):
        rows=cells(m.group(0))
        print('TABLE', i, 'rows', len(rows))
        for r in rows[:12]:
            print('   ', [c[:70] for c in r])
        pre = xml[max(0,m.start()-4000):m.start()]
        post = xml[m.end():m.end()+1500]
        print('  BEFORE:', [ptext(p) for p in P_RE.findall(pre)][-4:])
        print('  AFTER :', [ptext(p) for p in P_RE.findall(post)][:4])
