import os, urllib.request, urllib.parse
env={}
for line in open('.env.local', encoding='utf-8', errors='ignore'):
    line=line.strip()
    if line and not line.startswith('#') and '=' in line:
        k,v=line.split('=',1); env[k.strip()]=v.strip().strip('"').strip("'")
url=env['NEXT_PUBLIC_SUPABASE_URL'].rstrip('/'); key=env['NEXT_PUBLIC_SUPABASE_ANON_KEY']
for col in ['post_type','updated_at','verified_by','verified_at','admin_notes','rejection_reason']:
    q=urllib.parse.urlencode({'select':col,'limit':'1'})
    req=urllib.request.Request(f'{url}/rest/v1/sightings?{q}', headers={'apikey':key,'Authorization':'Bearer '+key})
    try:
        with urllib.request.urlopen(req, timeout=20) as r: r.read()
        print(f'sightings.{col}: OK')
    except Exception as e:
        body=''
        try: body=e.read().decode('utf-8')[:160]
        except Exception: pass
        print(f'sightings.{col}: FAIL {body}')
