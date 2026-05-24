-- Run this after creating/verifying the Auth user:
-- email: ah9343807@gmail.com
-- password: Abdullah@123

-- Development shortcut: mark the seeded superadmin email as confirmed.
-- In production, prefer clicking the Supabase confirmation email instead.
update auth.users
set email_confirmed_at = coalesce(email_confirmed_at, now()),
    updated_at = now()
where lower(email) = 'ah9343807@gmail.com';

insert into public.users (id, email, full_name, role, updated_at)
select
  au.id,
  lower(au.email),
  'Abdullah',
  'superadmin'::public.user_role,
  now()
from auth.users au
where lower(au.email) = 'ah9343807@gmail.com'
on conflict (id) do update
  set email = excluded.email,
      full_name = excluded.full_name,
      role = 'superadmin'::public.user_role,
      updated_at = now();

insert into public.admins (id, email, full_name, role, updated_at)
select
  u.id,
  u.email,
  u.full_name,
  u.role,
  now()
from public.users u
where lower(u.email) = 'ah9343807@gmail.com'
on conflict (id) do update
  set email = excluded.email,
      full_name = excluded.full_name,
      role = 'superadmin'::public.user_role,
      updated_at = now();

insert into public.user_activity (user_id, action, metadata)
select
  u.id,
  'superadmin_seeded',
  '{"source":"seed_superadmin.sql"}'::jsonb
from public.users u
where lower(u.email) = 'ah9343807@gmail.com';
