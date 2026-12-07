-- ============================================================
-- BioSight Classroom Group Chat
-- Run this once in Supabase Studio → SQL Editor.
--
-- Membership is automatic:
--   • The class educator is a member.
--   • Every row in class_enrollments is a member.
--   • A new student is included as soon as they join the class.
-- No separate "add to chat" step is required.
-- ============================================================

create table if not exists public.class_chat_messages (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  sender_name text,
  sender_role text not null default 'student',
  content text not null,
  created_at timestamptz not null default now(),
  constraint class_chat_messages_role_check check (sender_role in ('educator', 'student')),
  constraint class_chat_messages_content_check check (char_length(btrim(content)) between 1 and 2000)
);

create index if not exists class_chat_messages_class_created_idx
  on public.class_chat_messages (class_id, created_at);

alter table public.class_chat_messages replica identity full;

-- Membership checks run with definer rights so students do not need broad
-- access to the classes or class_enrollments tables.
create or replace function public.is_class_member(p_class_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.classes c
    where c.id = p_class_id
      and c.educator_id = auth.uid()
  )
  or exists (
    select 1
    from public.class_enrollments e
    where e.class_id = p_class_id
      and e.user_id = auth.uid()
  );
$$;

create or replace function public.is_class_educator(p_class_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.classes c
    where c.id = p_class_id
      and c.educator_id = auth.uid()
  );
$$;

-- Fill sender identity from the authenticated user, not from client input.
create or replace function public.prepare_class_chat_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
  v_role text;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in to post in class chat.';
  end if;

  if new.sender_id is null then
    new.sender_id := auth.uid();
  end if;

  if new.sender_id <> auth.uid() then
    raise exception 'You cannot post as another user.';
  end if;

  if not public.is_class_member(new.class_id) then
    raise exception 'You are not a member of this class.';
  end if;

  select coalesce(
           nullif(u.raw_user_meta_data ->> 'full_name', ''),
           nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
           'Class member'
         )
    into v_name
    from auth.users u
   where u.id = auth.uid();

  select case
           when c.educator_id = auth.uid() then 'educator'
           else 'student'
         end
    into v_role
    from public.classes c
   where c.id = new.class_id;

  new.sender_name := v_name;
  new.sender_role := coalesce(v_role, 'student');
  new.content := btrim(new.content);

  return new;
end;
$$;

drop trigger if exists prepare_class_chat_message on public.class_chat_messages;
create trigger prepare_class_chat_message
  before insert on public.class_chat_messages
  for each row execute function public.prepare_class_chat_message();

alter table public.class_chat_messages enable row level security;

drop policy if exists "Class members can read the group chat" on public.class_chat_messages;
create policy "Class members can read the group chat"
  on public.class_chat_messages
  for select
  to authenticated
  using (public.is_class_member(class_id));

drop policy if exists "Class members can send group chat messages" on public.class_chat_messages;
create policy "Class members can send group chat messages"
  on public.class_chat_messages
  for insert
  to authenticated
  with check (
    sender_id = auth.uid()
    and public.is_class_member(class_id)
  );

drop policy if exists "Authors and teachers can delete class chat messages" on public.class_chat_messages;
create policy "Authors and teachers can delete class chat messages"
  on public.class_chat_messages
  for delete
  to authenticated
  using (
    sender_id = auth.uid()
    or public.is_class_educator(class_id)
  );

grant usage on schema public to authenticated;
grant select, insert, delete on public.class_chat_messages to authenticated;
grant execute on function public.is_class_member(uuid) to authenticated;
grant execute on function public.is_class_educator(uuid) to authenticated;

-- Enable Supabase Realtime for instant messages. The app also polls as a
-- fallback, so chat still works if Realtime is temporarily unavailable.
do $$
begin
  if exists (
    select 1 from pg_publication where pubname = 'supabase_realtime'
  ) and not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'class_chat_messages'
  ) then
    execute 'alter publication supabase_realtime add table public.class_chat_messages';
  end if;
end;
$$;

notify pgrst, 'reload schema';
