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
print('sightings numeric sample:', get('sightings', {'select':'sighting_id,confidence,gps_latitude,gps_longitude','limit':'3'}))
print('species enums:', get('species', {'select':'status,danger_level','limit':'12'}))
print('lessons enums:', get('lessons', {'select':'status,type,views','limit':'6'}))
print('user_progress sample:', get('user_progress', {'select':'is_completed,high_score,score','limit':'4'}))
print('profiles roles:', get('profiles', {'select':'role','limit':'30'}))
print('classes codes:', get('classes', {'select':'code','limit':'5'}))
