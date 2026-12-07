-- ============================================================
-- BioSight Realtime activation
-- Run once in Supabase Studio → SQL Editor.
--
-- This enables Postgres change events for the tables used by the
-- app. It does NOT change any data and it does NOT bypass RLS.
-- Realtime still respects the existing Row Level Security policies.
--
-- The frontend must also subscribe to the tables it needs. Use:
--   src/hooks/useRealtimeRefresh.js
-- ============================================================

do $$
declare
  target_table text;
  target_tables text[] := array[
    'class_chat_messages',
    'notifications',
    'sightings',
    'post_likes',
    'post_comments',
    'reported_comments',
    'classes',
    'class_enrollments',
    'class_modules',
    'class_materials',
    'user_progress',
    'profiles',
    'species_expert_badges',
    'species_lesson_progress',
    'species_lessons',
    'community_events',
    'event_volunteers',
    'lessons',
    'modules',
    'quizzes',
    'system_settings',
    'stairway_students',
    'student_profiles'
  ];
begin
  if not exists (
    select 1 from pg_publication where pubname = 'supabase_realtime'
  ) then
    raise notice 'supabase_realtime publication was not found. Enable Realtime in Supabase first.';
    return;
  end if;

  foreach target_table in array target_tables loop
    if to_regclass(format('public.%I', target_table)) is null then
      raise notice 'Skipping missing table: public.%', target_table;
      continue;
    end if;

    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = target_table
    ) then
      execute format(
        'alter publication supabase_realtime add table public.%I',
        target_table
      );
      raise notice 'Enabled Realtime for public.%', target_table;
    else
      raise notice 'Realtime already enabled for public.%', target_table;
    end if;
  end loop;
end;
$$;

-- Refresh the PostgREST/Realtime metadata cache.
notify pgrst, 'reload schema';

-- Verify what is enabled:
-- select schemaname, tablename
-- from pg_publication_tables
-- where pubname = 'supabase_realtime'
-- order by tablename;
