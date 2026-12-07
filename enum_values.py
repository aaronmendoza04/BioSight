import os, urllib.request, urllib.parse, json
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
print('reported statuses:', get('reported_comments', {'select':'status','limit':'20'}))
print('sighting statuses:', get('sightings', {'select':'status','limit':'30'}))
print('sighting danger:', get('sightings', {'select':'danger_level','limit':'30'}))
