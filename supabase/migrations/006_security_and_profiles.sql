-- ---------------------------------------------------------------------------
-- 006_security_and_profiles.sql
--
-- Hardens profile access and adds the RPCs used by the client.
--
-- Why this exists:
--   * `public.users` contains email, phone and medical_history. Authenticated
--     users only need public profile columns for doctor/appointment embeds.
--   * Owners still need their full profile, and admins need user management.
--     Both are exposed through SECURITY DEFINER RPCs instead of broad table
--     access.
--   * Doctor updates are restricted to profile columns so a doctor cannot
--     change their own rating, review count or hospital assignment.
--
-- Safe to run more than once.
-- ---------------------------------------------------------------------------

begin;

-- ---------------------------------------------------------------------------
-- Profile access for the signed-in user
-- ---------------------------------------------------------------------------
create or replace function public.get_my_profile()
returns table (
  id uuid,
  email text,
  full_name text,
  role public.user_role,
  phone text,
  avatar_url text,
  medical_history jsonb,
  is_active boolean,
  created_at timestamptz,
  updated_at timestamptz,
  last_sign_in_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    u.id,
    u.email,
    u.full_name,
    u.role,
    u.phone,
    u.avatar_url,
    u.medical_history,
    coalesce(u.is_active, true) as is_active,
    u.created_at,
    u.updated_at,
    u.last_sign_in_at
  from public.users u
  where u.id = auth.uid()
$$;

revoke all on function public.get_my_profile() from public;
grant execute on function public.get_my_profile() to authenticated;

-- ---------------------------------------------------------------------------
-- Admin user management
-- ---------------------------------------------------------------------------
create or replace function public.admin_list_users(
  p_role public.user_role default null,
  p_search text default null
)
returns table (
  id uuid,
  email text,
  full_name text,
  role public.user_role,
  phone text,
  avatar_url text,
  is_active boolean,
  created_at timestamptz,
  last_sign_in_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_search text := nullif(trim(coalesce(p_search, '')), '');
begin
  if not public.is_admin() then
    raise exception 'Only administrators can list users';
  end if;

  return query
  select
    u.id,
    u.email,
    u.full_name,
    u.role,
    u.phone,
    u.avatar_url,
    coalesce(u.is_active, true) as is_active,
    u.created_at,
    u.last_sign_in_at
  from public.users u
  where (p_role is null or u.role = p_role)
    and (
      v_search is null
      or u.full_name ilike '%' || v_search || '%'
      or u.email ilike '%' || v_search || '%'
      or u.phone ilike '%' || v_search || '%'
    )
  order by u.created_at desc
  limit 500;
end;
$$;

revoke all on function public.admin_list_users(public.user_role, text) from public;
grant execute on function public.admin_list_users(public.user_role, text) to authenticated;

create or replace function public.admin_set_user_active(
  p_user_id uuid,
  p_is_active boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_target_role public.user_role;
begin
  if not public.is_admin() then
    raise exception 'Only administrators can change account status';
  end if;

  if p_user_id is null then
    raise exception 'A user id is required';
  end if;

  if p_user_id = auth.uid() then
    raise exception 'You cannot change your own account status';
  end if;

  select role into v_target_role from public.users where id = p_user_id;
  if v_target_role is null then
    raise exception 'User not found';
  end if;

  if v_target_role = 'superadmin' and not public.is_superadmin() then
    raise exception 'Only a super administrator can change a super administrator';
  end if;

  update public.users
  set is_active = coalesce(p_is_active, true),
      updated_at = now()
  where id = p_user_id;
end;
$$;

revoke all on function public.admin_set_user_active(uuid, boolean) from public;
grant execute on function public.admin_set_user_active(uuid, boolean) to authenticated;

create or replace function public.admin_update_user(
  p_user_id uuid,
  p_full_name text default null,
  p_phone text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_target_role public.user_role;
begin
  if not public.is_admin() then
    raise exception 'Only administrators can update users';
  end if;

  if p_user_id is null then
    raise exception 'A user id is required';
  end if;

  select role into v_target_role from public.users where id = p_user_id;
  if v_target_role is null then
    raise exception 'User not found';
  end if;

  if v_target_role = 'superadmin' and not public.is_superadmin() then
    raise exception 'Only a super administrator can update a super administrator';
  end if;

  update public.users
  set full_name = coalesce(nullif(trim(p_full_name), ''), full_name),
      phone = nullif(trim(coalesce(p_phone, '')), ''),
      updated_at = now()
  where id = p_user_id;
end;
$$;

revoke all on function public.admin_update_user(uuid, text, text) from public;
grant execute on function public.admin_update_user(uuid, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Public profile reads (names/avatars for doctor, appointment and chat embeds)
-- ---------------------------------------------------------------------------
drop policy if exists "users_role_aware_select" on public.users;
drop policy if exists "users_public_profile_select" on public.users;
create policy "users_public_profile_select" on public.users
for select to authenticated
using (true);

-- Keep the existing self-update and admin-update policies. Column grants below
-- decide which columns each path can actually write.
drop policy if exists "users_self_update" on public.users;
create policy "users_self_update" on public.users
for update to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

drop policy if exists "users_admin_update" on public.users;
create policy "users_admin_update" on public.users
for update to authenticated
using (public.is_admin())
with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Column-level grants: profiles
-- ---------------------------------------------------------------------------
revoke all on public.users from anon;
revoke all on public.users from authenticated;

grant select (id, full_name, role, avatar_url, is_active, created_at, updated_at)
  on public.users to authenticated;

-- Owners may edit only safe profile columns. Email and role are managed by
-- Supabase Auth / the service role, and medical_history is not edited by the
-- current client.
grant update (full_name, phone, avatar_url, updated_at)
  on public.users to authenticated;

-- ---------------------------------------------------------------------------
-- Column-level grants: doctors
-- Doctors may edit professional profile columns, but not rating, review_count
-- or hospital assignment. Admins can still toggle is_active.
-- ---------------------------------------------------------------------------
revoke insert, update, delete on public.doctors from anon;
revoke insert, update, delete on public.doctors from authenticated;
grant select on public.doctors to anon, authenticated;

grant update (
  specialization,
  experience_years,
  qualifications,
  consultation_fee,
  bio,
  languages,
  department,
  profile_photo_url,
  is_active,
  updated_at
) on public.doctors to authenticated;

-- ---------------------------------------------------------------------------
-- Admin oversight of conversations (counts and moderation)
-- ---------------------------------------------------------------------------
drop policy if exists "chats_admin_select" on public.chats;
create policy "chats_admin_select" on public.chats
for select to authenticated
using (public.is_admin());

drop policy if exists "messages_admin_select" on public.messages;
create policy "messages_admin_select" on public.messages
for select to authenticated
using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Doctors can maintain their own disease links (used by future profile tools).
-- ---------------------------------------------------------------------------
drop policy if exists "doctor_diseases_doctor_write" on public.doctor_diseases;
create policy "doctor_diseases_doctor_write" on public.doctor_diseases
for all to authenticated
using (
  exists (
    select 1 from public.doctors d
    where d.id = doctor_diseases.doctor_id
      and d.user_id = auth.uid()
  )
  or public.is_admin()
)
with check (
  exists (
    select 1 from public.doctors d
    where d.id = doctor_diseases.doctor_id
      and d.user_id = auth.uid()
  )
  or public.is_admin()
);

-- ---------------------------------------------------------------------------
-- Helpful indexes for the new admin search path
-- ---------------------------------------------------------------------------
create index if not exists idx_users_full_name_lower on public.users (lower(full_name));
create index if not exists idx_users_created_at on public.users (created_at desc);

commit;
