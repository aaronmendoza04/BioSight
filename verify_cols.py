import os, urllib.request, urllib.parse, json
env={}
for line in open('.env.local', encoding='utf-8', errors='ignore'):
    line=line.strip()
    if line and not line.startswith('#') and '=' in line:
        k,v=line.split('=',1); env[k.strip()]=v.strip().strip('"').strip("'")
url=env['NEXT_PUBLIC_SUPABASE_URL'].rstrip('/'); key=env['NEXT_PUBLIC_SUPABASE_ANON_KEY']
tests={
 'notifications':'id,user_id,actor_name,type,message,post_id,is_read,created_at',
 'class_modules':'id,class_id,title,description,created_at',
 'class_materials':'id,module_id,type,title,content,created_at',
 'class_chat_messages':'id,class_id,sender_id,sender_name,sender_role,content,created_at',
 'species_lesson_progress':'id,user_id,species_lesson_id,is_completed,passed,best_score,total_questions,attempts,last_answers,completed_at,created_at,updated_at',
 'species_expert_badges':'id,user_id,species_lesson_id,species_name,badge_name,score,awarded_at',
 'community_events':'id,organizer_id,organizer_name,title,description,category,location,event_start,event_end,capacity,created_at',
 'event_volunteers':'id,event_id,user_id,volunteer_name,created_at',
 'profiles':'id,user_id,full_name,email,role',
 'classes':'id,name,code,educator_id,created_at,description',
 'sightings':'sighting_id,user_id,species_id,image_url,gps_latitude,gps_longitude,status,created_at,common_name,scientific_name,conservation_status,danger_level,user_name,confidence,danger_status,description,location,species_name,local_name,fun_fact_tagalog,caption,post_type',
 'species':'id,common_name,local_name,scientific_name,family,status,danger_level,image,created_at',
 'lessons':'id,module_id,title,content,category,author,status,views,created_at,type',
 'quizzes':'id,lesson_id,question,question_text,options,correct_answer,xp_reward,created_at',
 'user_progress':'id,user_id,lesson_id,is_completed,completed_at,high_score,saved_answers,material_id,score',
 'modules':'id,title,description,icon,"order",created_at',
}
for t,cols in tests.items():
    q=urllib.parse.urlencode({'select':cols,'limit':'1'})
    req=urllib.request.Request(f'{url}/rest/v1/{t}?{q}', headers={'apikey':key,'Authorization':'Bearer '+key})
    try:
        with urllib.request.urlopen(req, timeout=25) as r:
            r.read()
        print(f'{t}: OK  [{cols}]')
    except Exception as e:
        body=''
        try: body=e.read().decode('utf-8')[:240]
        except Exception: pass
        print(f'{t}: FAIL {body}')
