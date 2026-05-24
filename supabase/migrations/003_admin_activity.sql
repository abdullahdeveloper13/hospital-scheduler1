-- Admin roles, activity tracking, and profile automation.

alter type public.user_role add value if not exists 'superadmin';

alter table public.users
  add column if not exists email text,
  add column if not exists last_sign_in_at timestamptz;

create table if not exists public.user_activity (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references public.users(id) on delete cascade,
  action text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_users_role_created on public.users (role, created_at desc);
create index if not exists idx_user_activity_created on public.user_activity (created_at desc);
create index if not exists idx_user_activity_user_created on public.user_activity (user_id, created_at desc);

alter table public.user_activity enable row level security;

create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.users where id = auth.uid()
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_user_role() in ('admin', 'superadmin'), false)
$$;

create or replace function public.is_superadmin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_user_role() = 'superadmin', false)
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role public.user_role;
begin
  requested_role :=
    case
      when new.email = 'ah9343807@gmail.com' then 'superadmin'::public.user_role
      when new.raw_user_meta_data->>'role' = 'doctor' then 'doctor'::public.user_role
      else 'patient'::public.user_role
    end;

  insert into public.users (id, email, full_name, role, avatar_url, last_sign_in_at)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    requested_role,
    new.raw_user_meta_data->>'avatar_url',
    new.last_sign_in_at
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = excluded.full_name,
        role = case
          when excluded.email = 'ah9343807@gmail.com' then 'superadmin'::public.user_role
          else public.users.role
        end,
        avatar_url = excluded.avatar_url,
        last_sign_in_at = excluded.last_sign_in_at,
        updated_at = now();

  insert into public.user_activity (user_id, action)
  values (new.id, 'signed_up')
  on conflict do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.handle_auth_user_updated()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.users
  set email = new.email,
      last_sign_in_at = new.last_sign_in_at,
      updated_at = now()
  where id = new.id;

  return new;
end;
$$;

drop trigger if exists on_auth_user_updated on auth.users;
create trigger on_auth_user_updated
after update on auth.users
for each row execute function public.handle_auth_user_updated();

create or replace function public.prevent_client_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.role is distinct from new.role and auth.role() <> 'service_role' then
    raise exception 'Only server-side admin actions can change user roles';
  end if;

  return new;
end;
$$;

drop trigger if exists prevent_client_role_change on public.users;
create trigger prevent_client_role_change
before update on public.users
for each row execute function public.prevent_client_role_change();

drop policy if exists "users_self_select" on public.users;
drop policy if exists "users_self_update" on public.users;

create policy "users_role_aware_select" on public.users
for select using (
  auth.uid() = id
  or public.is_superadmin()
  or (public.current_user_role() = 'admin' and role in ('patient', 'doctor'))
);

create policy "users_self_update" on public.users
for update using (auth.uid() = id)
with check (auth.uid() = id);

create policy "user_activity_role_aware_select" on public.user_activity
for select using (
  public.is_superadmin()
  or (
    public.current_user_role() = 'admin'
    and exists (
      select 1 from public.users u
      where u.id = user_activity.user_id
        and u.role in ('patient', 'doctor')
    )
  )
);

create policy "user_activity_self_insert" on public.user_activity
for insert with check (auth.uid() = user_id or public.is_admin());

drop policy if exists "appointments_participants_select" on public.appointments;
create policy "appointments_participants_select" on public.appointments
for select using (
  patient_id = auth.uid() or
  doctor_id in (select d.id from public.doctors d where d.user_id = auth.uid()) or
  public.is_admin()
);

drop policy if exists "appointments_participants_update" on public.appointments;
create policy "appointments_participants_update" on public.appointments
for update using (
  patient_id = auth.uid() or
  doctor_id in (select d.id from public.doctors d where d.user_id = auth.uid()) or
  public.is_admin()
);
