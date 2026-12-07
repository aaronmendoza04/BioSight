import os, urllib.request, json
env={}
for line in open('.env.local', encoding='utf-8', errors='ignore'):
    line=line.strip()
    if line and not line.startswith('#') and '=' in line:
        k,v=line.split('=',1); env[k.strip()]=v.strip().strip('"').strip("'")
url=env['NEXT_PUBLIC_SUPABASE_URL'].rstrip('/')
key=env['NEXT_PUBLIC_SUPABASE_ANON_KEY']
tables=['profiles','sightings','post_likes','post_comments','reported_comments','notifications','classes','class_enrollments','class_modules','class_materials','class_chat_messages','species_lessons','species_lesson_progress','species_expert_badges','modules','lessons','quizzes','user_progress','community_events','event_volunteers','species','system_settings','admin_audit_log','admin_email_log','student_profiles']
for t in tables:
    req=urllib.request.Request(f'{url}/rest/v1/{t}?select=*&limit=1', headers={'apikey':key,'Authorization':'Bearer '+key})
    try:
        with urllib.request.urlopen(req, timeout=25) as r:
            data=json.loads(r.read().decode('utf-8'))
        if isinstance(data, list) and data:
            print(f'{t}: ROWS keys={list(data[0].keys())}')
        else:
            print(f'{t}: EMPTY ({data})')
    except Exception as e:
        print(f'{t}: ERROR {type(e).__name__} {str(e)[:100]}')
