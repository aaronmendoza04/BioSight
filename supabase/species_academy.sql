-- ============================================================
-- BioSight Species Academy
-- Run this whole file once in Supabase Studio → SQL Editor.
-- It creates the global lesson cache, per-student progress,
-- and the Species Expert badge table with Row Level Security.
-- ============================================================

-- 1. Global cache: BioBot generates each species course only once.
create table if not exists public.species_lessons (
  id uuid primary key default gen_random_uuid(),
  species_key text not null unique,
  common_name text not null,
  scientific_name text,
  local_name text,
  conservation_status text,
  danger_level text,
  lesson_title text not null default 'A BioSight Field Course',
  subtitle text,
  overview text,
  reading_minutes integer not null default 8,
  sections jsonb not null default '[]'::jsonb,
  how_to_help jsonb not null default '[]'::jsonb,
  quiz jsonb not null default '[]'::jsonb,
  model text default 'gemini-2.5-flash',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint species_lessons_sections_array check (jsonb_typeof(sections) = 'array'),
  constraint species_lessons_help_array check (jsonb_typeof(how_to_help) = 'array'),
  constraint species_lessons_quiz_array check (jsonb_typeof(quiz) = 'array'),
  constraint species_lessons_reading_minutes_check check (reading_minutes between 1 and 60)
);

-- 2. Per-student progress. A passed quiz awards the Species Expert badge.
create table if not exists public.species_lesson_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  species_lesson_id uuid not null references public.species_lessons(id) on delete cascade,
  is_completed boolean not null default false,
  passed boolean not null default false,
  best_score integer not null default 0,
  total_questions integer not null default 3,
  attempts integer not null default 0,
  last_answers jsonb not null default '{}'::jsonb,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, species_lesson_id),
  constraint species_lesson_progress_score_check check (best_score >= 0),
  constraint species_lesson_progress_total_check check (total_questions >= 0),
  constraint species_lesson_progress_attempts_check check (attempts >= 0)
);

-- 3. Proof of learning: one Species Expert award per student per species.
create table if not exists public.species_expert_badges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  species_lesson_id uuid not null references public.species_lessons(id) on delete cascade,
  species_name text not null,
  badge_name text not null default 'Species Expert',
  score integer not null default 0,
  awarded_at timestamptz not null default timezone('utc', now()),
  unique (user_id, species_lesson_id)
);

-- 4. Helpful indexes for the Academy and profile queries.
create index if not exists species_lessons_created_at_idx
  on public.species_lessons (created_at desc);

create index if not exists species_lesson_progress_user_idx
  on public.species_lesson_progress (user_id);

create index if not exists species_expert_badges_user_idx
  on public.species_expert_badges (user_id);

-- 5. Keep updated_at fresh.
create or replace function public.touch_species_academy_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists set_species_lessons_updated_at on public.species_lessons;
create trigger set_species_lessons_updated_at
  before update on public.species_lessons
  for each row execute function public.touch_species_academy_updated_at();

drop trigger if exists set_species_lesson_progress_updated_at on public.species_lesson_progress;
create trigger set_species_lesson_progress_updated_at
  before update on public.species_lesson_progress
  for each row execute function public.touch_species_academy_updated_at();

-- Helper used by the badge RLS policy. SECURITY DEFINER lets the policy check
-- the student's progress row without exposing other students' progress.
create or replace function public.has_passed_species_lesson(p_species_lesson_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.species_lesson_progress p
    where p.user_id = auth.uid()
      and p.species_lesson_id = p_species_lesson_id
      and p.passed = true
  );
$$;

-- 6. Row Level Security.
alter table public.species_lessons enable row level security;
alter table public.species_lesson_progress enable row level security;
alter table public.species_expert_badges enable row level security;

-- Lessons are a public learning library. Any signed-in explorer may add a
-- newly generated course; only the global cache insert is allowed.
drop policy if exists "Species lessons are readable by everyone" on public.species_lessons;
create policy "Species lessons are readable by everyone"
  on public.species_lessons
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Signed-in explorers can cache a species lesson" on public.species_lessons;
create policy "Signed-in explorers can cache a species lesson"
  on public.species_lessons
  for insert
  to authenticated
  with check (auth.uid() is not null and common_name is not null);

-- Progress belongs only to the student who earned it.
drop policy if exists "Explorers can read their own species progress" on public.species_lesson_progress;
create policy "Explorers can read their own species progress"
  on public.species_lesson_progress
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Explorers can create their own species progress" on public.species_lesson_progress;
create policy "Explorers can create their own species progress"
  on public.species_lesson_progress
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Explorers can update their own species progress" on public.species_lesson_progress;
create policy "Explorers can update their own species progress"
  on public.species_lesson_progress
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Badges are private proof-of-learning records. A badge can only be created
-- after the matching progress row has passed.
drop policy if exists "Explorers can read their own Species Expert badges" on public.species_expert_badges;
create policy "Explorers can read their own Species Expert badges"
  on public.species_expert_badges
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Explorers can earn their own Species Expert badge" on public.species_expert_badges;
create policy "Explorers can earn their own Species Expert badge"
  on public.species_expert_badges
  for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and public.has_passed_species_lesson(species_lesson_id)
  );

drop policy if exists "Explorers can refresh their own Species Expert badge" on public.species_expert_badges;
create policy "Explorers can refresh their own Species Expert badge"
  on public.species_expert_badges
  for update
  to authenticated
  using (
    auth.uid() = user_id
    and public.has_passed_species_lesson(species_lesson_id)
  )
  with check (
    auth.uid() = user_id
    and public.has_passed_species_lesson(species_lesson_id)
  );

-- 7. API permissions.
grant usage on schema public to anon, authenticated;
grant execute on function public.has_passed_species_lesson(uuid) to authenticated;
grant select on public.species_lessons to anon, authenticated;
grant insert on public.species_lessons to authenticated;
grant select, insert, update, delete on public.species_lesson_progress to authenticated;
grant select, insert, update on public.species_expert_badges to authenticated;

-- Refresh Supabase's API schema cache so the new tables are available
-- immediately in the app.
notify pgrst, 'reload schema';
