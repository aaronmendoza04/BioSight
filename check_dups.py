import os, urllib.request, urllib.parse, json, collections
env={}
for line in open('.env.local', encoding='utf-8', errors='ignore'):
    line=line.strip()
    if line and not line.startswith('#') and '=' in line:
        k,v=line.split('=',1); env[k.strip()]=v.strip().strip('"').strip("'")
url=env['NEXT_PUBLIC_SUPABASE_URL'].rstrip('/'); key=env['NEXT_PUBLIC_SUPABASE_ANON_KEY']
def get(t, q):
    req=urllib.request.Request(f'{url}/rest/v1/{t}?{urllib.parse.urlencode(q)}', headers={'apikey':key,'Authorization':'Bearer '+key})
    with urllib.request.urlopen(req, timeout=25) as r:
        return json.loads(r.read().decode('utf-8'))
for t, cols in [('classes','code'), ('class_enrollments','class_id,user_id'), ('post_likes','post_id,user_id')]:
    rows=get(t, {'select':cols,'limit':'1000'})
    keys=[tuple(str(r.get(c)) for c in cols.split(',')) for r in rows]
    dup=[k for k,v in collections.Counter(keys).items() if v>1]
    print(t, 'rows', len(rows), 'duplicates', len(dup), dup[:3])
