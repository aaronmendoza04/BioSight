-- ============================================================
-- BioSight Admin Console
-- Run this once in the Supabase SQL Editor.
--
-- What it does
--   1. Moves the admin role out of user-editable metadata and into
--      app_metadata, then makes is_admin_user() read the users table
--      (not the JWT) so existing sessions keep working.
--   2. Adds admin-only RPCs for role changes and suspensions.
--   3. Replaces get_all_users() with a locked-down version.
--   4. Adds an audit trail and an email log for the admin console.
--
-- Safe to re-run.
-- ============================================================


-- ------------------------------------------------------------
-- 1. Role storage
-- ------------------------------------------------------------

-- Backfill app_metadata.role from user_metadata for every account.
update auth.users u
set raw_app_meta_data =
      coalesce(u.raw_app_meta_data, '{}'::jsonb)
      || jsonb_build_object(
           'role',
           case
             when u.raw_user_meta_data ->> 'role' in ('admin', 'educator')
               then u.raw_user_meta_data ->> 'role'
             else coalesce(u.raw_app_meta_data ->> 'role', 'explorer')
           end
         )
where coalesce(u.raw_app_meta_data ->> 'role', '') = '';

-- Authoritative admin check. Reads the table, so it is immune to
-- stale JWTs and cannot be influenced by user_metadata.
create or replace function public.is_admin_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from auth.users u
    where u.id = auth.uid()
      and coalesce(u.raw_app_meta_data ->> 'role', '') = 'admin'
  );
$$;

revoke all on function public.is_admin_user() from anon, public;
grant execute on function public.is_admin_user() to authenticated;


-- New signups inherit their starting role from the signup payload. This keeps
-- the existing /admin/login bootstrap flow working now that the middleware
-- reads app_metadata instead of user_metadata.
--
-- Bootstrap only: anyone who can reach the admin signup form can create an
-- administrator. Replace this with an invite-only flow before public launch.
create or replace function public.sync_signup_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(new.raw_app_meta_data ->> 'role', '') = '' then
    new.raw_app_meta_data :=
      coalesce(new.raw_app_meta_data, '{}'::jsonb)
      || jsonb_build_object(
           'role',
           case
             when new.raw_user_meta_data ->> 'role' in ('admin', 'educator')
               then new.raw_user_meta_data ->> 'role'
             else 'explorer'
           end
         );
  end if;

  return new;
end;
$$;

drop trigger if exists sync_signup_role on auth.users;
create trigger sync_signup_role
  before insert on auth.users
  for each row execute function public.sync_signup_role();


-- ------------------------------------------------------------
-- 2. Admin actions
-- ------------------------------------------------------------

create or replace function public.admin_set_role(
  p_user_id uuid,
  p_role text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_email text;
  v_old_role text;
  v_admin_count integer;
begin
  if not public.is_admin_user() then
    raise exception 'Only administrators can change roles.'
      using errcode = '42501';
  end if;

  if p_role not in ('explorer', 'educator', 'admin') then
    raise exception 'Invalid role: %', p_role;
  end if;

  if p_user_id = v_actor then
    raise exception 'You cannot change your own role.';
  end if;

  select u.email,
         coalesce(u.raw_app_meta_data ->> 'role', 'explorer')
    into v_email, v_old_role
    from auth.users u
   where u.id = p_user_id;

  if not found then
    raise exception 'User not found.';
  end if;

  if v_old_role = 'admin' and p_role <> 'admin' then
    select count(*) into v_admin_count
      from auth.users
     where coalesce(raw_app_meta_data ->> 'role', '') = 'admin';

    if v_admin_count <= 1 then
      raise exception 'Cannot remove the last administrator.';
    end if;
  end if;

  update auth.users
     set raw_app_meta_data =
           coalesce(raw_app_meta_data, '{}'::jsonb)
           || jsonb_build_object('role', p_role),
         raw_user_meta_data =
           coalesce(raw_user_meta_data, '{}'::jsonb)
           || jsonb_build_object('role', p_role)
   where id = p_user_id;

  insert into public.admin_audit_log
    (actor_id, actor_email, action, target_id, target_email, details)
  values
    (v_actor, auth.jwt() ->> 'email', 'role_changed', p_user_id, v_email,
     jsonb_build_object('from', v_old_role, 'to', p_role));
end;
$$;

revoke all on function public.admin_set_role(uuid, text) from anon, public;
grant execute on function public.admin_set_role(uuid, text) to authenticated;


create or replace function public.admin_set_banned(
  p_user_id uuid,
  p_banned boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_email text;
begin
  if not public.is_admin_user() then
    raise exception 'Only administrators can suspend accounts.'
      using errcode = '42501';
  end if;

  if p_user_id = v_actor then
    raise exception 'You cannot suspend your own account.';
  end if;

  select u.email into v_email
    from auth.users u
   where u.id = p_user_id;

  if not found then
    raise exception 'User not found.';
  end if;

  update auth.users
     set banned_until =
           case when p_banned
                then now() + interval '100 years'
                else null
           end,
         raw_app_meta_data =
           coalesce(raw_app_meta_data, '{}'::jsonb)
           || jsonb_build_object('banned', p_banned)
   where id = p_user_id;

  insert into public.admin_audit_log
    (actor_id, actor_email, action, target_id, target_email, details)
  values
    (v_actor, auth.jwt() ->> 'email',
     case when p_banned then 'user_banned' else 'user_unbanned' end,
     p_user_id, v_email,
     jsonb_build_object('banned', p_banned));
end;
$$;

revoke all on function public.admin_set_banned(uuid, boolean) from anon, public;
grant execute on function public.admin_set_banned(uuid, boolean) to authenticated;


-- ------------------------------------------------------------
-- 3. Locked-down user directory
-- ------------------------------------------------------------

-- Drop every overload of the old function, including any created by hand in
-- the dashboard, so no anon-callable version survives this migration.
do $$
declare
  fn record;
begin
  for fn in
    select p.oid::regprocedure as signature
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'get_all_users'
  loop
    execute format('drop function %s', fn.signature);
  end loop;
end $$;

create function public.get_all_users()
returns table (
  id uuid,
  email text,
  role text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  banned_until timestamptz,
  email_confirmed_at timestamptz,
  metadata jsonb
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin_user() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  return query
    select u.id,
           u.email::text,
           coalesce(u.raw_app_meta_data ->> 'role', 'explorer'),
           u.created_at,
           u.last_sign_in_at,
           u.banned_until,
           u.email_confirmed_at,
           u.raw_user_meta_data
      from auth.users u
     order by
       case when coalesce(u.raw_app_meta_data ->> 'role', '') = 'admin'
            then 0 else 1 end,
       u.created_at desc;
end;
$$;

revoke all on function public.get_all_users() from anon, public;
grant execute on function public.get_all_users() to authenticated;


-- ------------------------------------------------------------
-- 4. Audit trail + email log
-- ------------------------------------------------------------

create table if not exists public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  actor_email text,
  action text not null,
  target_id uuid,
  target_email text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists admin_audit_log_created_idx
  on public.admin_audit_log (created_at desc);

alter table public.admin_audit_log enable row level security;

drop policy if exists "Admins read the audit trail" on public.admin_audit_log;
create policy "Admins read the audit trail"
  on public.admin_audit_log
  for select
  to authenticated
  using (public.is_admin_user());

revoke all on public.admin_audit_log from anon;
grant select on public.admin_audit_log to authenticated;


create table if not exists public.admin_email_log (
  id uuid primary key default gen_random_uuid(),
  sent_by uuid references auth.users(id) on delete set null,
  recipient text not null,
  subject text not null,
  template text not null default 'custom',
  provider text,
  status text not null default 'sent',
  error text,
  created_at timestamptz not null default now()
);

create index if not exists admin_email_log_created_idx
  on public.admin_email_log (created_at desc);

alter table public.admin_email_log enable row level security;

drop policy if exists "Admins read the email log" on public.admin_email_log;
create policy "Admins read the email log"
  on public.admin_email_log
  for select
  to authenticated
  using (public.is_admin_user());

drop policy if exists "Admins write the email log" on public.admin_email_log;
create policy "Admins write the email log"
  on public.admin_email_log
  for insert
  to authenticated
  with check (public.is_admin_user() and sent_by = auth.uid());

revoke all on public.admin_email_log from anon;
grant select, insert on public.admin_email_log to authenticated;
