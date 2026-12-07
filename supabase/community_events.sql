-- ============================================================
-- BioSight Community Events
-- Run once in Supabase Studio → SQL Editor.
--
-- Events are created by Admin only. Every signed-in user can
-- browse events and toggle their volunteer status (join/leave).
-- Event organizers can see the volunteer list through
-- event_volunteers.
-- ============================================================

create table if not exists public.community_events (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references auth.users(id) on delete cascade,
  organizer_name text,
  title text not null,
  description text,
  category text not null default 'Cleanup',
  location text,
  event_start timestamptz not null,
  event_end timestamptz,
  capacity int,
  created_at timestamptz not null default now(),
  constraint community_events_title_check check (char_length(btrim(title)) between 3 and 120),
  constraint community_events_description_check check (description is null or char_length(description) <= 2000),
  constraint community_events_category_check check (category in ('Cleanup', 'Monitoring', 'Planting', 'Education', 'Rescue', 'Other')),
  constraint community_events_capacity_check check (capacity is null or capacity >= 1)
);

create table if not exists public.event_volunteers (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.community_events(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  volunteer_name text,
  created_at timestamptz not null default now(),
  constraint event_volunteers_one_per_user unique (event_id, user_id)
);

create index if not exists community_events_event_start_idx
  on public.community_events (event_start desc);

create index if not exists event_volunteers_event_idx
  on public.event_volunteers (event_id, created_at);

create index if not exists event_volunteers_user_idx
  on public.event_volunteers (user_id, event_id);

create or replace function public.is_admin_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin',
    false
  );
$$;

create or replace function public.prepare_community_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in to create an event.';
  end if;

  if not public.is_admin_user() then
    raise exception 'Only admins can create community events.';
  end if;

  if new.organizer_id is null then
    new.organizer_id := auth.uid();
  end if;

  if new.organizer_id <> auth.uid() then
    raise exception 'You cannot create an event for another organizer.';
  end if;

  select coalesce(
           nullif(u.raw_user_meta_data ->> 'full_name', ''),
           nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
           'BioSight Admin'
         )
    into v_name
    from auth.users u
   where u.id = auth.uid();

  new.organizer_name := v_name;
  new.title := btrim(new.title);
  new.description := case when new.description is null then null else btrim(new.description) end;
  new.location := case when new.location is null then null else btrim(new.location) end;
  new.category := case when new.category is null or btrim(new.category) = '' then 'Other' else btrim(new.category) end;

  if new.event_end is not null and new.event_end < new.event_start then
    raise exception 'Event end time must be after the start time.';
  end if;

  return new;
end;
$$;

drop trigger if exists prepare_community_event on public.community_events;
create trigger prepare_community_event
  before insert or update on public.community_events
  for each row execute function public.prepare_community_event();

create or replace function public.prepare_event_volunteer()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
  v_capacity int;
  v_joined_count int;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in to volunteer.';
  end if;

  if new.user_id is null then
    new.user_id := auth.uid();
  end if;

  if new.user_id <> auth.uid() then
    raise exception 'You cannot volunteer as another user.';
  end if;

  select coalesce(
           nullif(u.raw_user_meta_data ->> 'full_name', ''),
           nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
           'Bio Explorer'
         )
    into v_name
    from auth.users u
   where u.id = auth.uid();

  new.volunteer_name := v_name;

  select capacity into v_capacity
    from public.community_events
   where id = new.event_id;

  if v_capacity is not null then
    select count(*)
      into v_joined_count
      from public.event_volunteers
     where event_id = new.event_id;

    if v_joined_count >= v_capacity then
      raise exception 'This event has reached its volunteer capacity.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists prepare_event_volunteer on public.event_volunteers;
create trigger prepare_event_volunteer
  before insert on public.event_volunteers
  for each row execute function public.prepare_event_volunteer();

alter table public.community_events enable row level security;
alter table public.event_volunteers enable row level security;

drop policy if exists "Everyone can view community events" on public.community_events;
create policy "Everyone can view community events"
  on public.community_events
  for select
  to authenticated
  using (true);

drop policy if exists "Admins can create community events" on public.community_events;
create policy "Admins can create community events"
  on public.community_events
  for insert
  to authenticated
  with check (public.is_admin_user() and organizer_id = auth.uid());

drop policy if exists "Organizers can update their community events" on public.community_events;
create policy "Organizers can update their community events"
  on public.community_events
  for update
  to authenticated
  using (organizer_id = auth.uid())
  with check (organizer_id = auth.uid());

drop policy if exists "Organizers can delete their community events" on public.community_events;
create policy "Organizers can delete their community events"
  on public.community_events
  for delete
  to authenticated
  using (organizer_id = auth.uid());

drop policy if exists "Users can view event volunteers" on public.event_volunteers;
create policy "Users can view event volunteers"
  on public.event_volunteers
  for select
  to authenticated
  using (true);

drop policy if exists "Signed-in users can volunteer" on public.event_volunteers;
create policy "Signed-in users can volunteer"
  on public.event_volunteers
  for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Users can remove their own volunteer signup" on public.event_volunteers;
create policy "Users can remove their own volunteer signup"
  on public.event_volunteers
  for delete
  to authenticated
  using (user_id = auth.uid());

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.community_events to authenticated;
grant select, insert, delete on public.event_volunteers to authenticated;
grant execute on function public.is_admin_user() to authenticated;

-- Enable Supabase Realtime so the community events list and volunteer
-- counts update live while the page is open.
do $$
begin
  if exists (
    select 1 from pg_publication where pubname = 'supabase_realtime'
  ) then
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'community_events'
    ) then
      execute 'alter publication supabase_realtime add table public.community_events';
    end if;

    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'event_volunteers'
    ) then
      execute 'alter publication supabase_realtime add table public.event_volunteers';
    end if;
  end if;
end;
$$;

notify pgrst, 'reload schema';
