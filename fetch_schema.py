import os, json, urllib.request, ssl
candidates = ['.env.local', '.env', '.env.development.local', '.env.production.local']
env = {}
for fn in candidates:
    if os.path.exists(fn):
        print('found', fn)
        for line in open(fn, encoding='utf-8', errors='ignore'):
            line=line.strip()
            if not line or line.startswith('#') or '=' not in line: continue
            k,v=line.split('=',1)
            env[k.strip()] = v.strip().strip('"').strip("'")
url = env.get('NEXT_PUBLIC_SUPABASE_URL')
key = env.get('NEXT_PUBLIC_SUPABASE_ANON_KEY') or env.get('SUPABASE_ANON_KEY')
print('url host:', url.split('//')[-1] if url else None)
print('key present:', bool(key))
if url and key:
    req = urllib.request.Request(url.rstrip('/') + '/rest/v1/', headers={
        'apikey': key,
        'Authorization': 'Bearer ' + key,
        'Accept': 'application/openapi+json'
    })
    try:
        with urllib.request.urlopen(req, timeout=30, context=ssl.create_default_context()) as r:
            data = r.read().decode('utf-8')
        open('supabase_openapi.json','w',encoding='utf-8').write(data)
        spec = json.loads(data)
        defs = spec.get('definitions') or spec.get('components',{}).get('schemas') or {}
        print('definitions:', len(defs))
        print(', '.join(sorted(defs.keys())))
    except Exception as e:
        print('fetch failed:', type(e).__name__, str(e)[:300])
