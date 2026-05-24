-- Run this whole file in Supabase SQL Editor for a fresh Hospital Scheduler database.
-- It creates tables, roles, activity logs, RLS policies, auth triggers, and seed hospitals.

create extension if not exists "uuid-ossp";

do $$
begin
  if not exists (select 1 from pg_type where typname = 'user_role') then
    create type public.user_role as enum ('patient', 'doctor', 'admin', 'superadmin');
  end if;

  if not exists (select 1 from pg_type where typname = 'appointment_status') then
    create type public.appointment_status as enum ('pending', 'confirmed', 'completed', 'cancelled');
  end if;

  if not exists (select 1 from pg_type where typname = 'payment_status') then
    create type public.payment_status as enum ('pending', 'paid', 'failed', 'refunded');
  end if;
end $$;

alter type public.user_role add value if not exists 'superadmin';

create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique,
  full_name text not null,
  role public.user_role not null default 'patient',
  phone text,
  avatar_url text,
  medical_history jsonb default '{}'::jsonb,
  last_sign_in_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.hospitals (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  address text not null,
  city text not null,
  latitude double precision,
  longitude double precision,
  created_at timestamptz not null default now()
);
create unique index if not exists uq_hospitals_name on public.hospitals (name);

create table if not exists public.doctors (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null unique references public.users(id) on delete cascade,
  hospital_id uuid not null references public.hospitals(id) on delete restrict,
  specialization text not null,
  experience_years int not null default 0,
  qualifications text[] not null default '{}',
  consultation_fee numeric(10, 2) not null default 0,
  rating numeric(2,1) not null default 0,
  review_count int not null default 0,
  doctor_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.doctor_availability (
  id uuid primary key default uuid_generate_v4(),
  doctor_id uuid not null references public.doctors(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  is_available boolean not null default true,
  created_at timestamptz not null default now(),
  constraint availability_window_check check (ends_at > starts_at)
);

create table if not exists public.appointments (
  id uuid primary key default uuid_generate_v4(),
  patient_id uuid not null references public.users(id) on delete restrict,
  doctor_id uuid not null references public.doctors(id) on delete restrict,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status public.appointment_status not null default 'pending',
  notes text,
  payment_status public.payment_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint appointment_window_check check (ends_at > starts_at)
);

create table if not exists public.chats (
  id uuid primary key default uuid_generate_v4(),
  patient_id uuid not null references public.users(id) on delete cascade,
  doctor_id uuid not null references public.doctors(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (patient_id, doctor_id)
);

create table if not exists public.messages (
  id uuid primary key default uuid_generate_v4(),
  chat_id uuid not null references public.chats(id) on delete cascade,
  sender_id uuid not null references public.users(id) on delete cascade,
  content text not null,
  image_url text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.users(id) on delete cascade,
  title text not null,
  body text not null,
  type text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default uuid_generate_v4(),
  patient_id uuid not null references public.users(id) on delete cascade,
  doctor_id uuid not null references public.doctors(id) on delete cascade,
  appointment_id uuid not null unique references public.appointments(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default uuid_generate_v4(),
  appointment_id uuid not null references public.appointments(id) on delete cascade,
  amount numeric(10, 2) not null,
  stripe_payment_intent_id text,
  status public.payment_status not null default 'pending',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.user_activity (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references public.users(id) on delete cascade,
  action text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.activity_logs (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references public.users(id) on delete set null,
  actor_role public.user_role,
  action text not null,
  entity_type text,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.admins (
  id uuid primary key references public.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  role public.user_role not null check (role in ('admin', 'superadmin')),
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.doctor_consultation_schedule (
  id uuid primary key default uuid_generate_v4(),
  doctor_id uuid not null references public.doctors(id) on delete cascade,
  consultation_days text[] not null default '{}',
  consultation_time text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.doctor_requests (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.users(id) on delete cascade,
  doctor_id uuid not null references public.doctors(id) on delete cascade,
  question text not null,
  answer text,
  status text not null default 'pending' check (status in ('pending', 'sent', 'answered')),
  rating int check (rating between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  answered_at timestamptz
);

create table if not exists public.help_tickets (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.users(id) on delete cascade,
  subject text not null,
  message text not null,
  answer text,
  status text not null default 'open' check (status in ('open', 'answered', 'closed')),
  answered_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  answered_at timestamptz
);

create table if not exists public.disease_categories (
  id uuid primary key default uuid_generate_v4(),
  name text not null unique,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.diseases (
  id uuid primary key default uuid_generate_v4(),
  category_id uuid not null references public.disease_categories(id) on delete cascade,
  name text not null,
  symptoms text[] not null default '{}',
  description text not null,
  recommended_specialization text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.reviews_ratings (
  id uuid primary key default uuid_generate_v4(),
  request_id uuid not null unique references public.doctor_requests(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  doctor_id uuid not null references public.doctors(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists uq_appointments_doctor_starts_at on public.appointments (doctor_id, starts_at)
where status in ('pending', 'confirmed');
create unique index if not exists uq_appointments_patient_starts_at on public.appointments (patient_id, starts_at)
where status in ('pending', 'confirmed');
create index if not exists idx_doctors_specialization on public.doctors (specialization);
create index if not exists idx_appointments_patient on public.appointments (patient_id, starts_at desc);
create index if not exists idx_appointments_doctor on public.appointments (doctor_id, starts_at desc);
create index if not exists idx_messages_chat_created on public.messages (chat_id, created_at asc);
create index if not exists idx_notifications_user_created on public.notifications (user_id, created_at desc);
create index if not exists idx_users_role_created on public.users (role, created_at desc);
create index if not exists idx_user_activity_created on public.user_activity (created_at desc);
create index if not exists idx_user_activity_user_created on public.user_activity (user_id, created_at desc);
create index if not exists idx_admins_role_created on public.admins (role, created_at desc);
create index if not exists idx_activity_logs_created on public.activity_logs (created_at desc);
create index if not exists idx_activity_logs_role_created on public.activity_logs (actor_role, created_at desc);
create index if not exists idx_doctor_requests_user_created on public.doctor_requests (user_id, created_at desc);
create index if not exists idx_doctor_requests_doctor_created on public.doctor_requests (doctor_id, created_at desc);
create index if not exists idx_doctor_requests_status on public.doctor_requests (status);
create index if not exists idx_help_tickets_status_created on public.help_tickets (status, created_at desc);
create index if not exists idx_diseases_category on public.diseases (category_id);
create index if not exists idx_diseases_specialization on public.diseases (recommended_specialization);
create index if not exists idx_reviews_ratings_doctor on public.reviews_ratings (doctor_id);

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
      when lower(new.email) = 'ah9343807@gmail.com' then 'superadmin'::public.user_role
      when new.raw_user_meta_data->>'role' = 'doctor' then 'doctor'::public.user_role
      else 'patient'::public.user_role
    end;

  insert into public.users (id, email, full_name, role, avatar_url, last_sign_in_at)
  values (
    new.id,
    lower(new.email),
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
  values (new.id, 'signed_up');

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
  set email = lower(new.email),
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

create or replace function public.sync_admin_record()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role in ('admin', 'superadmin') then
    insert into public.admins (id, email, full_name, role, updated_at)
    values (new.id, new.email, new.full_name, new.role, now())
    on conflict (id) do update
      set email = excluded.email,
          full_name = excluded.full_name,
          role = excluded.role,
          updated_at = now();
  else
    delete from public.admins where id = new.id;
  end if;

  return new;
end;
$$;

drop trigger if exists sync_admin_record on public.users;
create trigger sync_admin_record
after insert or update of email, full_name, role on public.users
for each row execute function public.sync_admin_record();

create or replace function public.book_appointment(
  patient_id uuid,
  doctor_id uuid,
  starts_at timestamptz,
  ends_at timestamptz,
  notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_appointment_id uuid;
begin
  insert into public.appointments (patient_id, doctor_id, starts_at, ends_at, notes, status)
  values (book_appointment.patient_id, book_appointment.doctor_id, book_appointment.starts_at, book_appointment.ends_at, book_appointment.notes, 'pending')
  returning id into new_appointment_id;

  update public.doctor_availability
  set is_available = false
  where doctor_availability.doctor_id = book_appointment.doctor_id
    and doctor_availability.starts_at = book_appointment.starts_at
    and doctor_availability.ends_at = book_appointment.ends_at
    and is_available = true;

  if not found then
    raise exception 'Selected slot is no longer available';
  end if;

  return new_appointment_id;
exception
  when unique_violation then
    raise exception 'Slot already booked';
end;
$$;

create or replace function public.refresh_doctor_rating(target_doctor_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.doctors
  set rating = coalesce((
        select round(avg(rating)::numeric, 1)
        from public.reviews_ratings
        where doctor_id = target_doctor_id
      ), 0),
      review_count = (
        select count(*)
        from public.reviews_ratings
        where doctor_id = target_doctor_id
      )
  where id = target_doctor_id;
end;
$$;

alter table public.users enable row level security;
alter table public.hospitals enable row level security;
alter table public.doctors enable row level security;
alter table public.doctor_availability enable row level security;
alter table public.appointments enable row level security;
alter table public.chats enable row level security;
alter table public.messages enable row level security;
alter table public.notifications enable row level security;
alter table public.reviews enable row level security;
alter table public.payments enable row level security;
alter table public.user_activity enable row level security;
alter table public.admins enable row level security;
alter table public.activity_logs enable row level security;
alter table public.doctor_consultation_schedule enable row level security;
alter table public.doctor_requests enable row level security;
alter table public.help_tickets enable row level security;
alter table public.disease_categories enable row level security;
alter table public.diseases enable row level security;
alter table public.reviews_ratings enable row level security;

drop policy if exists "users_role_aware_select" on public.users;
create policy "users_role_aware_select" on public.users
for select using (
  auth.uid() = id
  or public.is_superadmin()
  or (public.current_user_role() = 'admin' and role in ('patient', 'doctor'))
);

drop policy if exists "users_self_update" on public.users;
create policy "users_self_update" on public.users
for update using (auth.uid() = id)
with check (auth.uid() = id);

drop policy if exists "hospitals_public_read" on public.hospitals;
create policy "hospitals_public_read" on public.hospitals for select using (true);

drop policy if exists "hospitals_authenticated_insert" on public.hospitals;
create policy "hospitals_authenticated_insert" on public.hospitals
for insert with check (auth.uid() is not null);

drop policy if exists "doctors_public_read" on public.doctors;
create policy "doctors_public_read" on public.doctors for select using (true);

drop policy if exists "doctors_doctor_insert" on public.doctors;
create policy "doctors_doctor_insert" on public.doctors
for insert with check (user_id = auth.uid() or public.is_admin());

drop policy if exists "doctors_doctor_update" on public.doctors;
create policy "doctors_doctor_update" on public.doctors
for update using (user_id = auth.uid() or public.is_admin())
with check (user_id = auth.uid() or public.is_admin());

drop policy if exists "doctors_admin_delete" on public.doctors;
create policy "doctors_admin_delete" on public.doctors
for delete using (public.is_admin());

drop policy if exists "availability_public_read" on public.doctor_availability;
create policy "availability_public_read" on public.doctor_availability for select using (true);

drop policy if exists "appointments_participants_select" on public.appointments;
create policy "appointments_participants_select" on public.appointments
for select using (
  patient_id = auth.uid()
  or doctor_id in (select d.id from public.doctors d where d.user_id = auth.uid())
  or public.is_admin()
);

drop policy if exists "appointments_patient_insert" on public.appointments;
create policy "appointments_patient_insert" on public.appointments
for insert with check (patient_id = auth.uid());

drop policy if exists "appointments_participants_update" on public.appointments;
create policy "appointments_participants_update" on public.appointments
for update using (
  patient_id = auth.uid()
  or doctor_id in (select d.id from public.doctors d where d.user_id = auth.uid())
  or public.is_admin()
);

drop policy if exists "chats_participants_all" on public.chats;
create policy "chats_participants_all" on public.chats
for all using (
  patient_id = auth.uid()
  or doctor_id in (select d.id from public.doctors d where d.user_id = auth.uid())
)
with check (
  patient_id = auth.uid()
  or doctor_id in (select d.id from public.doctors d where d.user_id = auth.uid())
);

drop policy if exists "messages_participants_all" on public.messages;
create policy "messages_participants_all" on public.messages
for all using (
  exists (
    select 1 from public.chats c
    where c.id = messages.chat_id
      and (
        c.patient_id = auth.uid()
        or c.doctor_id in (select d.id from public.doctors d where d.user_id = auth.uid())
      )
  )
)
with check (
  exists (
    select 1 from public.chats c
    where c.id = messages.chat_id
      and (
        c.patient_id = auth.uid()
        or c.doctor_id in (select d.id from public.doctors d where d.user_id = auth.uid())
      )
  )
  and sender_id = auth.uid()
);

drop policy if exists "notifications_self_read" on public.notifications;
create policy "notifications_self_read" on public.notifications
for select using (user_id = auth.uid());

drop policy if exists "notifications_system_insert" on public.notifications;
create policy "notifications_system_insert" on public.notifications
for insert with check (true);

drop policy if exists "reviews_public_read" on public.reviews;
create policy "reviews_public_read" on public.reviews for select using (true);

drop policy if exists "reviews_patient_insert" on public.reviews;
create policy "reviews_patient_insert" on public.reviews
for insert with check (patient_id = auth.uid());

drop policy if exists "payments_participants_read" on public.payments;
create policy "payments_participants_read" on public.payments
for select using (
  exists (
    select 1 from public.appointments a
    where a.id = payments.appointment_id
      and (
        a.patient_id = auth.uid()
        or a.doctor_id in (select d.id from public.doctors d where d.user_id = auth.uid())
      )
  )
);

drop policy if exists "user_activity_role_aware_select" on public.user_activity;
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

drop policy if exists "user_activity_self_insert" on public.user_activity;
create policy "user_activity_self_insert" on public.user_activity
for insert with check (auth.uid() = user_id or public.is_admin());

drop policy if exists "activity_logs_role_aware_select" on public.activity_logs;
create policy "activity_logs_role_aware_select" on public.activity_logs
for select using (
  public.is_superadmin()
  or (
    public.current_user_role() = 'admin'
    and actor_role in ('patient', 'doctor')
  )
);

drop policy if exists "activity_logs_authenticated_insert" on public.activity_logs;
create policy "activity_logs_authenticated_insert" on public.activity_logs
for insert with check (auth.uid() = user_id or public.is_admin());

drop policy if exists "doctor_schedule_public_read" on public.doctor_consultation_schedule;
create policy "doctor_schedule_public_read" on public.doctor_consultation_schedule
for select using (true);

drop policy if exists "doctor_schedule_doctor_insert" on public.doctor_consultation_schedule;
create policy "doctor_schedule_doctor_insert" on public.doctor_consultation_schedule
for insert with check (
  exists (select 1 from public.doctors d where d.id = doctor_consultation_schedule.doctor_id and d.user_id = auth.uid())
);

drop policy if exists "doctor_requests_participants_select" on public.doctor_requests;
create policy "doctor_requests_participants_select" on public.doctor_requests
for select using (
  user_id = auth.uid()
  or doctor_id in (select d.id from public.doctors d where d.user_id = auth.uid())
  or public.is_admin()
);

drop policy if exists "doctor_requests_user_insert" on public.doctor_requests;
create policy "doctor_requests_user_insert" on public.doctor_requests
for insert with check (user_id = auth.uid());

drop policy if exists "doctor_requests_participants_update" on public.doctor_requests;
create policy "doctor_requests_participants_update" on public.doctor_requests
for update using (
  user_id = auth.uid()
  or doctor_id in (select d.id from public.doctors d where d.user_id = auth.uid())
  or public.is_admin()
);

drop policy if exists "help_tickets_participants_select" on public.help_tickets;
create policy "help_tickets_participants_select" on public.help_tickets
for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists "help_tickets_user_insert" on public.help_tickets;
create policy "help_tickets_user_insert" on public.help_tickets
for insert with check (user_id = auth.uid());

drop policy if exists "help_tickets_admin_update" on public.help_tickets;
create policy "help_tickets_admin_update" on public.help_tickets
for update using (public.is_admin());

drop policy if exists "disease_categories_public_read" on public.disease_categories;
create policy "disease_categories_public_read" on public.disease_categories
for select using (true);

drop policy if exists "diseases_public_read" on public.diseases;
create policy "diseases_public_read" on public.diseases
for select using (true);

drop policy if exists "reviews_ratings_participants_select" on public.reviews_ratings;
create policy "reviews_ratings_participants_select" on public.reviews_ratings
for select using (
  user_id = auth.uid()
  or doctor_id in (select d.id from public.doctors d where d.user_id = auth.uid())
  or public.is_admin()
);

drop policy if exists "reviews_ratings_user_upsert" on public.reviews_ratings;
create policy "reviews_ratings_user_upsert" on public.reviews_ratings
for all using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "admins_superadmin_select" on public.admins;
create policy "admins_superadmin_select" on public.admins
for select using (public.is_superadmin());

drop policy if exists "admins_service_insert" on public.admins;
create policy "admins_service_insert" on public.admins
for insert with check (auth.role() = 'service_role');

drop policy if exists "admins_service_update" on public.admins;
create policy "admins_service_update" on public.admins
for update using (auth.role() = 'service_role')
with check (auth.role() = 'service_role');

insert into public.hospitals (id, name, address, city, latitude, longitude)
values
  ('6f4bcf9d-d8ec-4d96-ae77-3d3f6f5d1da0', 'City Care Hospital', '12 Health Ave', 'Lahore', 31.5204, 74.3587),
  ('d6ce9ad9-cbab-4f5f-aa42-b9683b4f0520', 'Metro Medical Center', '45 Wellness Street', 'Karachi', 24.8607, 67.0011)
on conflict (id) do nothing;

insert into public.admins (id, email, full_name, role, updated_at)
select id, email, full_name, role, now()
from public.users
where role in ('admin', 'superadmin')
on conflict (id) do update
  set email = excluded.email,
      full_name = excluded.full_name,
      role = excluded.role,
      updated_at = now();

with categories(name, description) as (
  values
    ('Skin Diseases', 'Skin conditions, allergies, infections, and rashes.'),
    ('Heart Diseases', 'Cardiac symptoms, blood pressure, and heart health.'),
    ('Dental Diseases', 'Teeth, gums, oral hygiene, and dental pain.')
)
insert into public.disease_categories (name, description)
select name, description from categories
on conflict (name) do update set description = excluded.description;

insert into public.diseases (category_id, name, symptoms, description, recommended_specialization)
select dc.id, disease.name, disease.symptoms, disease.description, disease.specialization
from (
  values
    ('Skin Diseases', 'Acne', array['Pimples', 'Redness', 'Oily skin'], 'A common inflammatory skin condition affecting hair follicles.', 'Dermatology'),
    ('Skin Diseases', 'Eczema', array['Itching', 'Dry skin', 'Rash'], 'A chronic skin condition that causes irritated and itchy patches.', 'Dermatology'),
    ('Heart Diseases', 'Hypertension', array['Headache', 'Dizziness', 'Chest pressure'], 'High blood pressure that needs monitoring and medical guidance.', 'Cardiology'),
    ('Heart Diseases', 'Angina', array['Chest pain', 'Shortness of breath', 'Fatigue'], 'Chest discomfort that may indicate reduced blood flow to the heart.', 'Cardiology'),
    ('Dental Diseases', 'Cavities', array['Toothache', 'Sensitivity', 'Visible holes'], 'Tooth decay caused by bacterial plaque and enamel damage.', 'Dentistry'),
    ('Dental Diseases', 'Gum Disease', array['Bleeding gums', 'Swelling', 'Bad breath'], 'Inflammation or infection around the gums and supporting tissue.', 'Dentistry')
) as disease(category_name, name, symptoms, description, specialization)
join public.disease_categories dc on dc.name = disease.category_name
where not exists (
  select 1 from public.diseases d where d.name = disease.name and d.category_id = dc.id
);
