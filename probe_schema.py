import os, urllib.request, json
env={}
for line in open('.env.local', encoding='utf-8', errors='ignore'):
    line=line.strip()
    if line and not line.startswith('#') and '=' in line:
        k,v=line.split('=',1); env[k.strip()]=v.strip().strip('"').strip("'")
print('keys:', ', '.join(sorted(env.keys())))
url=env.get('NEXT_PUBLIC_SUPABASE_URL','').rstrip('/')
for name in ['NEXT_PUBLIC_SUPABASE_ANON_KEY','SUPABASE_ANON_KEY','NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY','SUPABASE_SERVICE_ROLE_KEY']:
    k=env.get(name)
    if not k: continue
    print(name, 'len', len(k), 'prefix', k[:14])
    for path in ['/rest/v1/', '/rest/v1/species?select=*&limit=1']:
        try:
            req=urllib.request.Request(url+path, headers={'apikey':k,'Authorization':'Bearer '+k})
            with urllib.request.urlopen(req, timeout=20) as r:
                body=r.read(300).decode('utf-8','replace')
            print('  OK', path, body[:120].replace('\n',' '))
        except Exception as e:
            print('  FAIL', path, type(e).__name__, str(e)[:120])
