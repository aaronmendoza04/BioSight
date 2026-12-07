import os, re, json
root = 'src'
tables = {}
for dirpath, _, files in os.walk(root):
    for fn in files:
        if not fn.endswith(('.js', '.jsx')):
            continue
        p = os.path.join(dirpath, fn)
        try:
            text = open(p, encoding='utf-8', errors='ignore').read()
        except Exception:
            continue
        for m in re.finditer(r"\.from\(\s*['\"]([a-zA-Z0-9_]+)['\"]\s*\)", text):
            tables.setdefault(m.group(1), set())
        for m in re.finditer(r"\.select\(\s*['\"]([^'\"]+)['\"]", text):
            tbls = re.findall(r"\.from\(\s*['\"]([a-zA-Z0-9_]+)['\"]", text[:m.start()])
            tbl = tbls[-1] if tbls else '?'
            tables.setdefault(tbl, set()).update(re.findall(r"[a-zA-Z_][a-zA-Z0-9_]*", m.group(1)))
        for m in re.finditer(r"\.(?:eq|neq|gt|gte|lt|lte|like|ilike|is|in|order|update|insert|upsert)\(\s*['\"]([a-zA-Z0-9_]+)['\"]", text):
            tbls = re.findall(r"\.from\(\s*['\"]([a-zA-Z0-9_]+)['\"]", text[:m.start()])
            tbl = tbls[-1] if tbls else '?'
            tables.setdefault(tbl, set()).add(m.group(1))
for t in sorted(tables):
    cols = sorted(c for c in tables[t] if c not in ('id','select','from','eq','order','limit','single','maybeSingle','count','asc','desc','csv','json'))
    print(f'{t}: {", ".join(cols)}')
