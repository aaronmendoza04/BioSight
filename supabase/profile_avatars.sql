-- ============================================================
-- BioSight profile avatars for Community + Class Group Chat
-- Run this once in Supabase Studio -> SQL Editor.
--
-- No tables or columns are changed. This creates a safe,
-- read-only function that returns ONLY the public avatar fields
-- already stored in each user's auth metadata.
-- ============================================================

create or replace function public.get_user_avatars(user_ids uuid[])
returns table (
  id uuid,
  full_name text,
  avatar_url text,
  avatar_emoji text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    u.id,
    nullif(u.raw_user_meta_data ->> 'full_name', ''),
    nullif(u.raw_user_meta_data ->> 'avatar_url', ''),
    nullif(u.raw_user_meta_data ->> 'avatar_emoji', '')
  from auth.users u
  where u.id = any(user_ids);
$$;

-- Only signed-in users and the public site need to call it; nothing else.
revoke all on function public.get_user_avatars(uuid[]) from public;
grant execute on function public.get_user_avatars(uuid[]) to anon, authenticated;

notify pgrst, 'reload schema';
