-- 005_platform_upgrade.sql
-- Safe, idempotent upgrade that turns the original scheduler into the full
-- hospital / doctor / disease discovery platform.
--
-- Run this after supabase/full_schema.sql (recommended) or after 001-004.
-- It never drops existing data and only adds columns, tables, policies and
-- functions.

create extension if not exists "uuid-ossp";

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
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
alter type public.appointment_status add value if not exists 'rejected';

-- ---------------------------------------------------------------------------
-- Core tables (create only when a very old database is missing them)
-- ---------------------------------------------------------------------------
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

create table if not exists public.disease_categories (
  id uuid primary key default uuid_generate_v4(),
  name text not null unique,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.diseases (
  id uuid primary key default uuid_generate_v4(),
  category_id uuid references public.disease_categories(id) on delete set null,
  name text not null,
  symptoms text[] not null default '{}',
  description text not null default '',
  recommended_specialization text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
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

-- ---------------------------------------------------------------------------
-- Hospital + doctor + disease fields
-- ---------------------------------------------------------------------------
alter table public.users add column if not exists is_active boolean not null default true;

alter table public.hospitals
  add column if not exists description text,
  add column if not exists logo_url text,
  add column if not exists image_url text,
  add column if not exists phone text,
  add column if not exists email text,
  add column if not exists departments text[] not null default '{}',
  add column if not exists facilities text[] not null default '{}',
  add column if not exists operating_hours text,
  add column if not exists status text not null default 'active',
  add column if not exists is_published boolean not null default true,
  add column if not exists updated_at timestamptz not null default now();

alter table public.doctors
  add column if not exists bio text,
  add column if not exists languages text[] not null default '{}',
  add column if not exists department text,
  add column if not exists profile_photo_url text,
  add column if not exists is_active boolean not null default true,
  add column if not exists updated_at timestamptz not null default now();

alter table public.diseases
  add column if not exists disease_name text,
  add column if not exists category text,
  add column if not exists overview text,
  add column if not exists causes text,
  add column if not exists prevention text,
  add column if not exists treatments text,
  add column if not exists risk_factors text,
  add column if not exists body_system text,
  add column if not exists severity text,
  add column if not exists icd10_code text,
  add column if not exists source text,
  add column if not exists last_reviewed_at date,
  add column if not exists review_status text not null default 'pending_review',
  add column if not exists updated_at timestamptz not null default now();

update public.diseases d
set disease_name = coalesce(d.disease_name, d.name),
    category = coalesce(d.category, dc.name),
    updated_at = coalesce(d.updated_at, now())
from public.disease_categories dc
where dc.id = d.category_id
  and (d.disease_name is null or d.category is null);

update public.diseases
set disease_name = coalesce(disease_name, name),
    updated_at = coalesce(updated_at, now())
where disease_name is null;

create table if not exists public.doctor_consultation_schedule (
  id uuid primary key default uuid_generate_v4(),
  doctor_id uuid not null references public.doctors(id) on delete cascade,
  consultation_days text[] not null default '{}',
  consultation_time text not null,
  slot_minutes int not null default 30,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.doctor_consultation_schedule add column if not exists slot_minutes int not null default 30;

create table if not exists public.doctor_availability (
  id uuid primary key default uuid_generate_v4(),
  doctor_id uuid not null references public.doctors(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  is_available boolean not null default true,
  created_at timestamptz not null default now(),
  constraint availability_window_check check (ends_at > starts_at)
);

-- ---------------------------------------------------------------------------
-- Relational links
-- ---------------------------------------------------------------------------
create table if not exists public.hospital_specialties (
  id uuid primary key default uuid_generate_v4(),
  hospital_id uuid not null references public.hospitals(id) on delete cascade,
  specialization text not null,
  created_at timestamptz not null default now(),
  unique (hospital_id, specialization)
);

create table if not exists public.doctor_specializations (
  id uuid primary key default uuid_generate_v4(),
  doctor_id uuid not null references public.doctors(id) on delete cascade,
  specialization text not null,
  created_at timestamptz not null default now(),
  unique (doctor_id, specialization)
);

create table if not exists public.hospital_diseases (
  id uuid primary key default uuid_generate_v4(),
  hospital_id uuid not null references public.hospitals(id) on delete cascade,
  disease_id uuid not null references public.diseases(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (hospital_id, disease_id)
);

create table if not exists public.doctor_diseases (
  id uuid primary key default uuid_generate_v4(),
  doctor_id uuid not null references public.doctors(id) on delete cascade,
  disease_id uuid not null references public.diseases(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (doctor_id, disease_id)
);

create index if not exists idx_hospitals_city on public.hospitals (city);
create index if not exists idx_hospitals_published on public.hospitals (is_published);
create index if not exists idx_doctors_hospital on public.doctors (hospital_id);
create index if not exists idx_doctors_active on public.doctors (is_active);
create index if not exists idx_diseases_name on public.diseases (name);
create index if not exists idx_diseases_category_id on public.diseases (category_id);
create index if not exists idx_diseases_specialization on public.diseases (recommended_specialization);
create index if not exists idx_hospital_specialties_spec on public.hospital_specialties (specialization);
create index if not exists idx_doctor_specializations_spec on public.doctor_specializations (specialization);
create index if not exists idx_hospital_diseases_disease on public.hospital_diseases (disease_id);
create index if not exists idx_doctor_diseases_disease on public.doctor_diseases (disease_id);

-- ---------------------------------------------------------------------------
-- Helper functions
-- ---------------------------------------------------------------------------
create or replace function public.current_user_role()
returns public.user_role
language sql stable security definer set search_path = public
as $$
  select role from public.users where id = auth.uid()
$$;

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce(public.current_user_role() in ('admin', 'superadmin'), false)
$$;

create or replace function public.is_superadmin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce(public.current_user_role() = 'superadmin', false)
$$;

create or replace function public.notify_user(
  p_user_id uuid,
  p_title text,
  p_body text,
  p_type text default 'system'
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  caller uuid := auth.uid();
begin
  if caller is null then
    raise exception 'Not authenticated';
  end if;

  if p_user_id is null then
    return;
  end if;

  if p_user_id <> caller and not public.is_admin() then
    if not exists (
      select 1
      from public.chats c
      left join public.doctors d on d.id = c.doctor_id
      where (c.patient_id = caller and d.user_id = p_user_id)
         or (c.patient_id = p_user_id and d.user_id = caller)
    ) and not exists (
      select 1
      from public.appointments a
      left join public.doctors d on d.id = a.doctor_id
      where (a.patient_id = caller and d.user_id = p_user_id)
         or (a.patient_id = p_user_id and d.user_id = caller)
    ) then
      raise exception 'Not allowed to notify this user';
    end if;
  end if;

  insert into public.notifications (user_id, title, body, type)
  values (p_user_id, p_title, p_body, p_type);
end;
$$;

create or replace function public.request_appointment(
  p_doctor_id uuid,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_id uuid;
  v_patient uuid := auth.uid();
  v_doctor_user uuid;
  v_doctor_name text;
begin
  if v_patient is null then
    raise exception 'You must be signed in to book an appointment';
  end if;

  if not exists (select 1 from public.users where id = v_patient and role = 'patient' and coalesce(is_active, true)) then
    raise exception 'Only active patients can request appointments';
  end if;

  if p_starts_at <= now() then
    raise exception 'Appointments must be scheduled in the future';
  end if;

  if p_ends_at <= p_starts_at then
    raise exception 'Invalid appointment time window';
  end if;

  select d.user_id, coalesce(d.doctor_name, u.full_name)
  into v_doctor_user, v_doctor_name
  from public.doctors d
  join public.users u on u.id = d.user_id
  where d.id = p_doctor_id and coalesce(d.is_active, true);

  if v_doctor_user is null then
    raise exception 'This doctor is not currently accepting appointments';
  end if;

  insert into public.appointments (patient_id, doctor_id, starts_at, ends_at, notes, status)
  values (v_patient, p_doctor_id, p_starts_at, p_ends_at, p_notes, 'pending')
  returning id into new_id;

  perform public.notify_user(
    v_doctor_user,
    'New appointment request',
    'A patient requested an appointment on ' || to_char(p_starts_at, 'Mon DD, YYYY HH24:MI'),
    'appointment_request'
  );

  insert into public.activity_logs (user_id, actor_role, action, entity_type, entity_id, metadata)
  values (
    v_patient,
    'patient',
    'appointment_requested',
    'appointment',
    new_id,
    jsonb_build_object('doctor_id', p_doctor_id, 'starts_at', p_starts_at, 'doctor_name', v_doctor_name)
  );

  return new_id;
exception
  when unique_violation then
    raise exception 'This time slot has already been requested or booked';
end;
$$;

create or replace function public.set_appointment_status(
  p_appointment_id uuid,
  p_status public.appointment_status
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_appt public.appointments%rowtype;
  v_doctor_user uuid;
  v_caller uuid := auth.uid();
  v_caller_role public.user_role;
  v_is_patient boolean;
  v_is_doctor boolean;
  v_is_admin boolean;
begin
  if v_caller is null then
    raise exception 'Not authenticated';
  end if;

  select * into v_appt from public.appointments where id = p_appointment_id for update;
  if not found then
    raise exception 'Appointment not found';
  end if;

  select user_id into v_doctor_user from public.doctors where id = v_appt.doctor_id;
  select role into v_caller_role from public.users where id = v_caller;

  v_is_patient := v_appt.patient_id = v_caller;
  v_is_doctor := v_doctor_user = v_caller;
  v_is_admin := v_caller_role in ('admin', 'superadmin');

  if not (v_is_patient or v_is_doctor or v_is_admin) then
    raise exception 'You do not have access to this appointment';
  end if;

  if v_is_patient and not v_is_doctor and not v_is_admin and p_status <> 'cancelled' then
    raise exception 'Patients can only cancel appointments';
  end if;

  if v_appt.status::text in ('completed', 'cancelled', 'rejected') then
    raise exception 'This appointment can no longer be changed';
  end if;

  if v_appt.status = 'pending' and p_status::text not in ('confirmed', 'rejected', 'cancelled') then
    raise exception 'Invalid status transition';
  end if;

  if v_appt.status = 'confirmed' and p_status::text not in ('completed', 'cancelled') then
    raise exception 'Invalid status transition';
  end if;

  update public.appointments
  set status = p_status, updated_at = now()
  where id = p_appointment_id;

  if p_status = 'confirmed' then
    perform public.notify_user(v_appt.patient_id, 'Appointment confirmed', 'Your appointment was confirmed.', 'appointment_confirmed');
  elsif p_status::text = 'rejected' then
    perform public.notify_user(v_appt.patient_id, 'Appointment rejected', 'The doctor could not accept this appointment request.', 'appointment_rejected');
  elsif p_status = 'cancelled' then
    if v_is_patient then
      perform public.notify_user(v_doctor_user, 'Appointment cancelled', 'A patient cancelled an appointment.', 'appointment_cancelled');
    else
      perform public.notify_user(v_appt.patient_id, 'Appointment cancelled', 'Your appointment was cancelled.', 'appointment_cancelled');
    end if;
  elsif p_status = 'completed' then
    perform public.notify_user(v_appt.patient_id, 'Appointment completed', 'Your appointment was marked as completed.', 'appointment_completed');
  end if;

  insert into public.activity_logs (user_id, actor_role, action, entity_type, entity_id, metadata)
  values (
    v_caller,
    v_caller_role,
    'appointment_' || p_status::text,
    'appointment',
    p_appointment_id,
    jsonb_build_object('previous_status', v_appt.status, 'new_status', p_status)
  );
end;
$$;

create or replace function public.reschedule_appointment(
  p_appointment_id uuid,
  p_starts_at timestamptz,
  p_ends_at timestamptz
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_appt public.appointments%rowtype;
  v_doctor_user uuid;
  v_caller uuid := auth.uid();
begin
  if v_caller is null then
    raise exception 'Not authenticated';
  end if;

  select * into v_appt from public.appointments where id = p_appointment_id for update;
  if not found then
    raise exception 'Appointment not found';
  end if;

  if v_appt.patient_id <> v_caller and not public.is_admin() then
    raise exception 'Only the patient can reschedule this appointment';
  end if;

  if v_appt.status not in ('pending', 'confirmed') then
    raise exception 'Only pending or confirmed appointments can be rescheduled';
  end if;

  if p_starts_at <= now() then
    raise exception 'Appointments must be scheduled in the future';
  end if;

  if p_ends_at <= p_starts_at then
    raise exception 'Invalid appointment time window';
  end if;

  update public.appointments
  set starts_at = p_starts_at,
      ends_at = p_ends_at,
      status = 'pending',
      updated_at = now()
  where id = p_appointment_id;

  select user_id into v_doctor_user from public.doctors where id = v_appt.doctor_id;

  perform public.notify_user(
    v_doctor_user,
    'Appointment rescheduled',
    'A patient moved an appointment to ' || to_char(p_starts_at, 'Mon DD, YYYY HH24:MI'),
    'appointment_rescheduled'
  );

  insert into public.activity_logs (user_id, actor_role, action, entity_type, entity_id, metadata)
  values (
    v_caller,
    'patient',
    'appointment_rescheduled',
    'appointment',
    p_appointment_id,
    jsonb_build_object('starts_at', p_starts_at, 'ends_at', p_ends_at)
  );
exception
  when unique_violation then
    raise exception 'This time slot is already booked';
end;
$$;

grant execute on function public.request_appointment(uuid, timestamptz, timestamptz, text) to authenticated;
grant execute on function public.set_appointment_status(uuid, public.appointment_status) to authenticated;
grant execute on function public.reschedule_appointment(uuid, timestamptz, timestamptz) to authenticated;
grant execute on function public.notify_user(uuid, text, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table public.users enable row level security;
alter table public.hospitals enable row level security;
alter table public.doctors enable row level security;
alter table public.doctor_availability enable row level security;
alter table public.doctor_consultation_schedule enable row level security;
alter table public.appointments enable row level security;
alter table public.chats enable row level security;
alter table public.messages enable row level security;
alter table public.notifications enable row level security;
alter table public.disease_categories enable row level security;
alter table public.diseases enable row level security;
alter table public.hospital_specialties enable row level security;
alter table public.doctor_specializations enable row level security;
alter table public.hospital_diseases enable row level security;
alter table public.doctor_diseases enable row level security;
alter table public.activity_logs enable row level security;
alter table public.admins enable row level security;

-- users
drop policy if exists "users_admin_update" on public.users;
create policy "users_admin_update" on public.users
for update using (public.is_admin()) with check (public.is_admin());

-- hospitals
drop policy if exists "hospitals_authenticated_insert" on public.hospitals;
drop policy if exists "hospitals_admin_write" on public.hospitals;
create policy "hospitals_admin_write" on public.hospitals
for all using (public.is_admin()) with check (public.is_admin());

-- doctors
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

-- doctor schedule / availability
drop policy if exists "doctor_schedule_doctor_write" on public.doctor_consultation_schedule;
create policy "doctor_schedule_doctor_write" on public.doctor_consultation_schedule
for all using (
  exists (select 1 from public.doctors d where d.id = doctor_consultation_schedule.doctor_id and d.user_id = auth.uid())
  or public.is_admin()
)
with check (
  exists (select 1 from public.doctors d where d.id = doctor_consultation_schedule.doctor_id and d.user_id = auth.uid())
  or public.is_admin()
);

drop policy if exists "availability_doctor_write" on public.doctor_availability;
create policy "availability_doctor_write" on public.doctor_availability
for all using (
  exists (select 1 from public.doctors d where d.id = doctor_availability.doctor_id and d.user_id = auth.uid())
  or public.is_admin()
)
with check (
  exists (select 1 from public.doctors d where d.id = doctor_availability.doctor_id and d.user_id = auth.uid())
  or public.is_admin()
);

-- diseases
drop policy if exists "disease_categories_admin_write" on public.disease_categories;
create policy "disease_categories_admin_write" on public.disease_categories
for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "diseases_admin_write" on public.diseases;
create policy "diseases_admin_write" on public.diseases
for all using (public.is_admin()) with check (public.is_admin());

-- relational links
drop policy if exists "hospital_specialties_public_read" on public.hospital_specialties;
create policy "hospital_specialties_public_read" on public.hospital_specialties for select using (true);
drop policy if exists "hospital_specialties_admin_write" on public.hospital_specialties;
create policy "hospital_specialties_admin_write" on public.hospital_specialties
for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "doctor_specializations_public_read" on public.doctor_specializations;
create policy "doctor_specializations_public_read" on public.doctor_specializations for select using (true);
drop policy if exists "doctor_specializations_admin_write" on public.doctor_specializations;
create policy "doctor_specializations_admin_write" on public.doctor_specializations
for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "hospital_diseases_public_read" on public.hospital_diseases;
create policy "hospital_diseases_public_read" on public.hospital_diseases for select using (true);
drop policy if exists "hospital_diseases_admin_write" on public.hospital_diseases;
create policy "hospital_diseases_admin_write" on public.hospital_diseases
for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "doctor_diseases_public_read" on public.doctor_diseases;
create policy "doctor_diseases_public_read" on public.doctor_diseases for select using (true);
drop policy if exists "doctor_diseases_admin_write" on public.doctor_diseases;
create policy "doctor_diseases_admin_write" on public.doctor_diseases
for all using (public.is_admin()) with check (public.is_admin());

-- notifications: cross-user delivery goes through notify_user()
drop policy if exists "notifications_system_insert" on public.notifications;
drop policy if exists "notifications_self_insert" on public.notifications;
create policy "notifications_self_insert" on public.notifications
for insert with check (auth.uid() is not null and user_id = auth.uid());

drop policy if exists "notifications_self_update" on public.notifications;
create policy "notifications_self_update" on public.notifications
for update using (user_id = auth.uid()) with check (user_id = auth.uid());

-- activity logs: authenticated users may only write their own row
drop policy if exists "activity_logs_authenticated_insert" on public.activity_logs;
create policy "activity_logs_authenticated_insert" on public.activity_logs
for insert with check (auth.uid() = user_id or public.is_admin());

drop policy if exists "activity_logs_role_aware_select" on public.activity_logs;
create policy "activity_logs_role_aware_select" on public.activity_logs
for select using (public.is_admin());

-- admins
drop policy if exists "admins_superadmin_select" on public.admins;
create policy "admins_superadmin_select" on public.admins
for select using (public.is_superadmin());

-- ---------------------------------------------------------------------------
-- Disease categories + educational seed content
-- The seed content is general educational information only. It is deliberately
-- marked pending_review and cites the source organisation. It is not a
-- diagnosis, prescription or substitute for professional medical advice.
-- ---------------------------------------------------------------------------
insert into public.disease_categories (name, description)
values
  ('Cardiovascular Diseases', 'Conditions affecting the heart and blood vessels.'),
  ('Respiratory Diseases', 'Conditions affecting the lungs and airways.'),
  ('Neurological Disorders', 'Conditions affecting the brain, spine and nerves.'),
  ('Digestive System Diseases', 'Conditions affecting the digestive tract and related organs.'),
  ('Endocrine and Metabolic Disorders', 'Hormone and metabolism related conditions.'),
  ('Skin Diseases', 'Conditions affecting the skin, hair and nails.'),
  ('Kidney and Urinary Diseases', 'Conditions affecting the kidneys and urinary tract.'),
  ('Bone and Joint Diseases', 'Conditions affecting bones, joints and connective tissue.'),
  ('Infectious Diseases', 'Conditions caused by pathogens such as bacteria and viruses.'),
  ('Blood Disorders', 'Conditions affecting blood cells and clotting.'),
  ('Mental Health Conditions', 'Conditions affecting mood, thought and behaviour.'),
  ('Eye Diseases', 'Conditions affecting vision and the eyes.'),
  ('Ear, Nose and Throat Conditions', 'Conditions affecting the ears, nose, throat and sinuses.'),
  ('Women''s Health Conditions', 'Conditions specific to women''s reproductive health.'),
  ('Children''s Health Conditions', 'Common conditions affecting infants and children.'),
  ('Cancer and Related Conditions', 'Conditions involving abnormal cell growth.')
on conflict (name) do update set description = excluded.description;

with seed(category_name, name, symptoms, description, overview, causes, prevention, risk_factors, body_system, severity, icd10_code, specialization, source) as (
  values
    ('Cardiovascular Diseases', 'Hypertension', array['Often no symptoms', 'Headache', 'Dizziness', 'Nosebleeds in severe cases'],
      'A condition in which blood pressure is persistently higher than normal.',
      'Hypertension usually has no warning signs. It is detected through repeated blood pressure measurements and, if untreated, can damage the heart, brain, kidneys and eyes.',
      'The exact cause is often unknown. Contributing factors include genetics, diet, inactivity, alcohol and some medical conditions.',
      'Reduce excess salt, stay physically active, avoid tobacco, limit alcohol and have blood pressure checked regularly.',
      'Family history, older age, high salt intake, obesity, physical inactivity, alcohol use and stress.',
      'Cardiovascular', 'moderate', 'I10', 'Cardiology', 'WHO hypertension fact sheet'),
    ('Cardiovascular Diseases', 'Angina', array['Chest pain or pressure', 'Shortness of breath', 'Fatigue', 'Pain spreading to arm or jaw'],
      'Chest discomfort caused by reduced blood flow to the heart muscle.',
      'Angina is a symptom of coronary artery disease. It is often triggered by exertion or stress and relieved by rest. New or worsening chest pain needs urgent assessment.',
      'Narrowing of the coronary arteries, usually due to atherosclerosis.',
      'Avoid tobacco, manage blood pressure, cholesterol and diabetes, stay active and eat a balanced diet.',
      'Smoking, high blood pressure, high cholesterol, diabetes, older age and family history.',
      'Cardiovascular', 'high', 'I20', 'Cardiology', 'NHS Health A-Z'),
    ('Respiratory Diseases', 'Asthma', array['Wheezing', 'Cough', 'Chest tightness', 'Shortness of breath'],
      'A chronic condition in which the airways narrow and become inflamed.',
      'Asthma causes episodes of wheezing, coughing and breathlessness. Triggers vary and include allergens, cold air, exercise and infections. Severe attacks require emergency care.',
      'A combination of genetic and environmental factors affecting the airways.',
      'Avoid known triggers, take prescribed preventer medication as directed and have an action plan.',
      'Allergies, family history, smoke exposure, respiratory infections and air pollution.',
      'Respiratory', 'moderate', 'J45', 'Pulmonology', 'WHO asthma fact sheet'),
    ('Respiratory Diseases', 'Chronic obstructive pulmonary disease (COPD)', array['Persistent cough', 'Breathlessness', 'Wheezing', 'Frequent chest infections'],
      'A progressive lung disease that makes breathing difficult.',
      'COPD is characterised by long-term airflow limitation. It is commonly linked to tobacco smoke and worsens over time. Early diagnosis and smoking cessation improve outcomes.',
      'Long-term exposure to tobacco smoke, air pollution and occupational dusts or fumes.',
      'Do not smoke, avoid second-hand smoke and reduce exposure to lung irritants.',
      'Smoking, occupational exposure, air pollution and a rare genetic deficiency.',
      'Respiratory', 'high', 'J44', 'Pulmonology', 'WHO COPD fact sheet'),
    ('Neurological Disorders', 'Migraine', array['Throbbing headache', 'Nausea', 'Sensitivity to light or sound', 'Visual aura'],
      'A neurological condition causing recurrent moderate to severe headaches.',
      'Migraine attacks can last hours to days and are often accompanied by nausea and sensitivity to light or sound. Some people experience warning symptoms called aura.',
      'The exact cause is not fully understood; genetic and environmental factors contribute.',
      'Keep a symptom diary, maintain regular sleep and meals, manage stress and avoid personal triggers.',
      'Family history, stress, hormonal changes, sleep disruption and certain foods or stimuli.',
      'Neurological', 'moderate', 'G43', 'Neurology', 'NHS Health A-Z'),
    ('Neurological Disorders', 'Epilepsy', array['Seizures', 'Confusion after a seizure', 'Staring spells', 'Uncontrolled movements'],
      'A condition characterised by recurrent unprovoked seizures.',
      'Epilepsy results from abnormal electrical activity in the brain. Seizure types and severity vary. Diagnosis and treatment require specialist assessment.',
      'Brain injury, stroke, infection, genetic factors or unknown causes.',
      'Follow safety advice, take prescribed medication regularly and avoid known seizure triggers.',
      'Head injury, stroke, brain infection, family history and certain genetic conditions.',
      'Neurological', 'high', 'G40', 'Neurology', 'WHO epilepsy fact sheet'),
    ('Digestive System Diseases', 'Gastro-oesophageal reflux disease (GERD)', array['Heartburn', 'Regurgitation', 'Chest discomfort', 'Difficulty swallowing'],
      'A condition where stomach contents flow back into the oesophagus.',
      'GERD can cause persistent heartburn and irritation of the oesophagus. Persistent or severe symptoms should be assessed by a clinician.',
      'Weakness of the valve between the stomach and oesophagus, alongside diet and lifestyle factors.',
      'Eat smaller meals, avoid late meals, reduce alcohol and tobacco and manage weight.',
      'Obesity, pregnancy, smoking, alcohol and certain foods.',
      'Digestive', 'moderate', 'K21', 'Gastroenterology', 'NHS Health A-Z'),
    ('Digestive System Diseases', 'Peptic ulcer', array['Upper abdominal pain', 'Bloating', 'Nausea', 'Dark stools in bleeding cases'],
      'An open sore on the lining of the stomach or small intestine.',
      'Peptic ulcers may cause burning abdominal pain. Infection with H. pylori and use of certain pain medicines are common causes. Bleeding requires urgent care.',
      'H. pylori infection and long-term use of non-steroidal anti-inflammatory drugs.',
      'Avoid unnecessary NSAID use, limit alcohol and seek testing for persistent symptoms.',
      'H. pylori infection, NSAID use, smoking and excess alcohol.',
      'Digestive', 'high', 'K27', 'Gastroenterology', 'NHS Health A-Z'),
    ('Endocrine and Metabolic Disorders', 'Type 2 diabetes', array['Increased thirst', 'Frequent urination', 'Fatigue', 'Blurred vision', 'Slow healing'],
      'A chronic condition in which the body cannot use insulin effectively.',
      'Type 2 diabetes leads to high blood glucose. It is often detected through blood tests. Long-term control reduces the risk of complications affecting the heart, kidneys, eyes and nerves.',
      'Insulin resistance combined with genetic and lifestyle factors.',
      'Stay active, maintain a balanced diet, manage weight and attend recommended screening.',
      'Obesity, physical inactivity, family history, older age and gestational diabetes history.',
      'Endocrine', 'high', 'E11', 'Endocrinology', 'WHO diabetes fact sheet'),
    ('Endocrine and Metabolic Disorders', 'Hypothyroidism', array['Fatigue', 'Weight gain', 'Cold intolerance', 'Constipation', 'Dry skin'],
      'A condition in which the thyroid gland produces too little thyroid hormone.',
      'Hypothyroidism slows metabolism and can affect energy, mood and multiple body systems. It is diagnosed with blood tests and managed by a clinician.',
      'Autoimmune thyroid disease, thyroid surgery, radiation or iodine deficiency.',
      'There is no guaranteed prevention; seek assessment for persistent symptoms.',
      'Autoimmune disease, previous thyroid treatment, family history and certain medicines.',
      'Endocrine', 'moderate', 'E03', 'Endocrinology', 'NHS Health A-Z'),
    ('Skin Diseases', 'Eczema (atopic dermatitis)', array['Itching', 'Dry skin', 'Red or inflamed patches', 'Cracked skin'],
      'A chronic inflammatory skin condition causing itchy, dry patches.',
      'Eczema often runs in families with allergies or asthma. Flares can be triggered by irritants, stress and weather changes. Treatment is guided by a clinician.',
      'Genetic skin barrier differences combined with environmental triggers.',
      'Moisturise regularly, avoid harsh soaps and known irritants, and keep nails short.',
      'Family history of eczema, asthma or hay fever, dry skin and irritant exposure.',
      'Skin', 'low', 'L30', 'Dermatology', 'NHS Health A-Z'),
    ('Skin Diseases', 'Psoriasis', array['Scaly plaques', 'Itching', 'Dry cracked skin', 'Nail changes'],
      'A chronic immune-mediated condition that speeds up skin cell turnover.',
      'Psoriasis produces thickened, scaly plaques, commonly on elbows, knees and scalp. It can also affect joints. Assessment helps guide management.',
      'An immune system response combined with genetic and environmental triggers.',
      'Avoid known triggers, do not scratch plaques and use recommended skin care.',
      'Family history, stress, infections and certain medicines.',
      'Skin', 'moderate', 'L40', 'Dermatology', 'NHS Health A-Z'),
    ('Kidney and Urinary Diseases', 'Urinary tract infection (UTI)', array['Burning urination', 'Frequent urination', 'Lower abdominal discomfort', 'Cloudy urine'],
      'An infection affecting part of the urinary tract.',
      'UTIs are common and usually affect the bladder. Symptoms may include burning and urgency. Fever or flank pain can indicate a more serious infection needing prompt care.',
      'Bacteria entering the urinary tract, most commonly from the bowel.',
      'Stay hydrated, urinate when needed and follow hygiene advice.',
      'Female anatomy, sexual activity, urinary catheters, diabetes and urinary obstruction.',
      'Urinary', 'moderate', 'N39', 'Urology', 'NHS Health A-Z'),
    ('Kidney and Urinary Diseases', 'Kidney stones', array['Severe flank pain', 'Blood in urine', 'Nausea', 'Painful urination'],
      'Hard deposits that form in the kidneys and can block urine flow.',
      'Kidney stones can cause severe pain as they move through the urinary tract. Most pass with supportive care, but some require medical intervention.',
      'Concentration of urine and crystal-forming substances, influenced by diet, hydration and genetics.',
      'Drink enough water, follow a balanced diet and seek advice if stones recur.',
      'Dehydration, family history, obesity, certain diets and some medical conditions.',
      'Urinary', 'high', 'N20', 'Urology', 'NHS Health A-Z'),
    ('Bone and Joint Diseases', 'Osteoarthritis', array['Joint pain', 'Stiffness', 'Reduced movement', 'Swelling'],
      'A degenerative joint condition affecting cartilage and surrounding tissue.',
      'Osteoarthritis commonly affects knees, hips and hands. Symptoms often worsen with activity and improve with rest. Exercise and weight management can help.',
      'Cartilage breakdown influenced by age, injury, genetics and mechanical load.',
      'Stay active, maintain a healthy weight and protect joints from injury.',
      'Older age, obesity, previous joint injury and family history.',
      'Musculoskeletal', 'moderate', 'M19', 'Orthopedics', 'NHS Health A-Z'),
    ('Bone and Joint Diseases', 'Rheumatoid arthritis', array['Joint pain', 'Joint swelling', 'Morning stiffness', 'Fatigue'],
      'An autoimmune condition causing inflammation of the joints.',
      'Rheumatoid arthritis often affects joints symmetrically and can involve other organs. Early specialist assessment helps reduce long-term damage.',
      'An autoimmune response with genetic and environmental contributors.',
      'There is no proven way to prevent it; early assessment of persistent joint symptoms is important.',
      'Family history, smoking and female sex.',
      'Musculoskeletal', 'high', 'M06', 'Rheumatology', 'NHS Health A-Z'),
    ('Infectious Diseases', 'Influenza', array['Fever', 'Cough', 'Sore throat', 'Muscle aches', 'Fatigue'],
      'A viral infection affecting the respiratory system.',
      'Influenza spreads easily and can cause mild to severe illness. Most people recover, but some groups are at higher risk of complications.',
      'Influenza viruses spread through respiratory droplets and contact.',
      'Vaccination, hand hygiene, covering coughs and staying home when unwell.',
      'Older age, pregnancy, chronic disease and weakened immunity.',
      'Respiratory', 'moderate', 'J10', 'General Physician', 'WHO influenza fact sheet'),
    ('Infectious Diseases', 'Tuberculosis', array['Persistent cough', 'Fever', 'Night sweats', 'Weight loss', 'Fatigue'],
      'A bacterial infection that usually affects the lungs.',
      'Tuberculosis spreads through the air and requires prolonged treatment. It can be latent or active. Diagnosis and treatment are managed by public health services.',
      'Infection with Mycobacterium tuberculosis.',
      'Early diagnosis and completion of treatment prevent transmission; BCG vaccination is used in some settings.',
      'Close contact with an infectious person, weakened immunity, crowded living conditions and certain medical conditions.',
      'Respiratory', 'high', 'A15', 'Infectious Disease', 'WHO tuberculosis fact sheet'),
    ('Blood Disorders', 'Iron deficiency anaemia', array['Fatigue', 'Pale skin', 'Shortness of breath', 'Dizziness'],
      'A condition in which low iron reduces healthy red blood cells.',
      'Iron deficiency anaemia can cause tiredness and breathlessness. The underlying cause should be investigated, especially in adults.',
      'Blood loss, low dietary iron, poor absorption or increased iron needs.',
      'Eat iron-rich foods and seek advice about persistent fatigue or heavy periods.',
      'Heavy menstruation, pregnancy, gastrointestinal bleeding, poor diet and malabsorption.',
      'Hematologic', 'moderate', 'D50', 'Hematology', 'NHS Health A-Z'),
    ('Mental Health Conditions', 'Depression', array['Persistent low mood', 'Loss of interest', 'Sleep changes', 'Low energy', 'Difficulty concentrating'],
      'A common mental health condition affecting mood and daily functioning.',
      'Depression is more than temporary sadness. It can affect sleep, appetite, energy and concentration. Support is available and effective.',
      'A mix of biological, psychological and social factors.',
      'Stay connected, seek support early and maintain sleep, activity and routine where possible.',
      'Family history, stressful life events, chronic illness, isolation and substance use.',
      'Mental health', 'moderate', 'F32', 'Psychiatry', 'WHO depression fact sheet'),
    ('Mental Health Conditions', 'Anxiety disorders', array['Excessive worry', 'Restlessness', 'Rapid heartbeat', 'Difficulty concentrating', 'Sleep problems'],
      'Conditions involving persistent, excessive fear or worry.',
      'Anxiety disorders include generalised anxiety, panic and social anxiety. They can interfere with daily life but are treatable.',
      'A combination of genetic, psychological and environmental factors.',
      'Learn stress management, maintain routine and seek professional support when symptoms persist.',
      'Family history, trauma, chronic stress, substance use and certain medical conditions.',
      'Mental health', 'moderate', 'F41', 'Psychiatry', 'WHO mental health resources'),
    ('Eye Diseases', 'Conjunctivitis', array['Red eye', 'Discharge', 'Itching', 'Gritty sensation'],
      'Inflammation of the membrane covering the eye.',
      'Conjunctivitis can be viral, bacterial or allergic. Most cases are mild, but severe pain or vision changes need urgent assessment.',
      'Infection or allergy affecting the conjunctiva.',
      'Wash hands, avoid sharing towels and avoid touching the eyes.',
      'Contact with infected persons, allergens and irritants.',
      'Eye', 'low', 'H10', 'Ophthalmology', 'NHS Health A-Z'),
    ('Eye Diseases', 'Cataract', array['Cloudy vision', 'Glare', 'Difficulty seeing at night', 'Faded colours'],
      'Clouding of the lens of the eye that reduces vision.',
      'Cataracts usually develop slowly with age. Surgery can restore vision when daily activities are affected.',
      'Protein changes in the lens, most often related to ageing.',
      'Avoid smoking, protect eyes from UV light and manage diabetes.',
      'Older age, diabetes, smoking, eye injury and long-term steroid use.',
      'Eye', 'moderate', 'H25', 'Ophthalmology', 'NHS Health A-Z'),
    ('Ear, Nose and Throat Conditions', 'Otitis media', array['Ear pain', 'Fever', 'Reduced hearing', 'Irritability in children'],
      'An infection or inflammation of the middle ear.',
      'Otitis media is common in children and often follows a cold. Most cases settle, but persistent symptoms need assessment.',
      'Viral or bacterial infection behind the eardrum.',
      'Avoid smoke exposure, keep vaccinations up to date and treat colds appropriately.',
      'Young age, smoke exposure, recent respiratory infection and family history.',
      'ENT', 'moderate', 'H66', 'ENT', 'NHS Health A-Z'),
    ('Ear, Nose and Throat Conditions', 'Sinusitis', array['Facial pain', 'Nasal congestion', 'Headache', 'Reduced smell'],
      'Inflammation of the sinuses, often after a viral infection.',
      'Sinusitis can be acute or chronic. Symptoms include facial pressure and congestion. Persistent or severe symptoms should be reviewed.',
      'Viral or bacterial infection, allergies or structural factors.',
      'Treat colds, avoid smoke and manage allergies.',
      'Allergies, smoking, immune problems and nasal polyps.',
      'ENT', 'low', 'J01', 'ENT', 'NHS Health A-Z'),
    ('Women''s Health Conditions', 'Polycystic ovary syndrome (PCOS)', array['Irregular periods', 'Acne', 'Excess hair growth', 'Weight changes'],
      'A hormonal condition common in women of reproductive age.',
      'PCOS can affect ovulation, periods, skin and metabolism. Diagnosis and management are individualised.',
      'Hormonal imbalance involving androgens and insulin resistance.',
      'Maintain a healthy lifestyle and seek assessment for persistent menstrual or metabolic symptoms.',
      'Family history, insulin resistance and obesity.',
      'Reproductive', 'moderate', 'E28', 'Gynecology', 'NHS Health A-Z'),
    ('Women''s Health Conditions', 'Endometriosis', array['Pelvic pain', 'Painful periods', 'Pain during intercourse', 'Fatigue'],
      'A condition in which tissue similar to the uterine lining grows outside the uterus.',
      'Endometriosis can cause significant pelvic pain and may affect fertility. Diagnosis and treatment require specialist assessment.',
      'The exact cause is not fully understood; retrograde menstruation and immune factors are studied.',
      'There is no proven prevention; seek early assessment for persistent pelvic pain.',
      'Family history, early menarche, short menstrual cycles and nulliparity.',
      'Reproductive', 'high', 'N80', 'Gynecology', 'WHO endometriosis fact sheet'),
    ('Children''s Health Conditions', 'Common cold', array['Runny nose', 'Sneezing', 'Cough', 'Sore throat', 'Mild fever'],
      'A mild viral infection of the upper respiratory tract.',
      'The common cold usually resolves within one to two weeks. Children may need extra fluids and rest. Warning signs such as breathing difficulty need urgent care.',
      'Viral infection spread by droplets and contact.',
      'Hand hygiene, covering coughs and avoiding close contact when unwell.',
      'Young age, close contact with infected people and weakened immunity.',
      'Respiratory', 'low', 'J00', 'Pediatrics', 'NHS Health A-Z'),
    ('Children''s Health Conditions', 'Chickenpox', array['Itchy rash', 'Fever', 'Tiredness', 'Loss of appetite'],
      'A highly contagious viral infection causing an itchy rash.',
      'Chickenpox is usually mild in children but can be serious in certain groups. It spreads easily until the rash has crusted over.',
      'Varicella-zoster virus infection.',
      'Vaccination is available in some countries; keep infected children away from high-risk groups.',
      'Young age, lack of prior infection or vaccination and weakened immunity.',
      'Infectious', 'low', 'B01', 'Pediatrics', 'NHS Health A-Z'),
    ('Cancer and Related Conditions', 'Breast cancer', array['Lump in the breast', 'Skin changes', 'Nipple discharge', 'Breast shape change'],
      'A cancer that forms in the cells of the breast.',
      'Breast cancer is the most common cancer in women worldwide. Early detection through awareness and screening improves outcomes. Any new breast change should be assessed.',
      'Genetic mutations and hormonal and lifestyle factors contribute.',
      'Attend recommended screening, limit alcohol, stay active and maintain a healthy weight.',
      'Older age, family history, genetic mutations, alcohol use, obesity and hormone exposure.',
      'Oncology', 'high', 'C50', 'Oncology', 'WHO cancer fact sheet'),
    ('Cancer and Related Conditions', 'Colorectal cancer', array['Change in bowel habits', 'Blood in stool', 'Abdominal pain', 'Unexplained weight loss'],
      'A cancer affecting the colon or rectum.',
      'Colorectal cancer often develops from polyps. Screening can detect it early. Persistent bowel changes or bleeding should be assessed.',
      'Genetic and lifestyle factors affecting the lining of the colon and rectum.',
      'Participate in screening, stay active, eat a balanced diet and limit alcohol and processed meat.',
      'Older age, family history, inflammatory bowel disease, obesity, smoking and alcohol.',
      'Oncology', 'high', 'C18', 'Oncology', 'WHO cancer fact sheet')
)
insert into public.diseases (
  category_id, name, disease_name, category, symptoms, description, overview,
  causes, prevention, risk_factors, body_system, severity, icd10_code,
  recommended_specialization, source, review_status, last_reviewed_at
)
select
  dc.id, seed.name, seed.name, seed.category_name, seed.symptoms, seed.description,
  seed.overview, seed.causes, seed.prevention, seed.risk_factors, seed.body_system,
  seed.severity, seed.icd10_code, seed.specialization, seed.source,
  'pending_review', null
from seed
join public.disease_categories dc on dc.name = seed.category_name
where not exists (
  select 1 from public.diseases d
  where lower(d.name) = lower(seed.name) and d.category_id = dc.id
);

-- ---------------------------------------------------------------------------
-- Doctor self-onboarding
-- Allows a signed-in doctor to create their own hospital/doctor/schedule row
-- once, without granting general write access to the hospitals table.
-- ---------------------------------------------------------------------------
create or replace function public.onboard_doctor(
  p_hospital_name text,
  p_hospital_city text,
  p_specialization text,
  p_experience_years int default 0,
  p_qualifications text[] default '{}',
  p_consultation_fee numeric default 0,
  p_consultation_days text[] default '{}',
  p_consultation_time text default '09:00-13:00',
  p_bio text default null,
  p_languages text[] default '{}',
  p_department text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_role public.user_role;
  v_hospital uuid;
  v_doctor uuid;
begin
  if v_user is null then
    raise exception 'Not authenticated';
  end if;

  select role into v_role from public.users where id = v_user;
  if v_role <> 'doctor' then
    raise exception 'Only doctor accounts can complete doctor onboarding';
  end if;

  select id into v_doctor from public.doctors where user_id = v_user;
  if v_doctor is not null then
    return v_doctor;
  end if;

  if coalesce(trim(p_hospital_name), '') = '' or coalesce(trim(p_specialization), '') = '' then
    raise exception 'Hospital name and specialization are required';
  end if;

  select id into v_hospital from public.hospitals where lower(name) = lower(trim(p_hospital_name)) limit 1;

  if v_hospital is null then
    insert into public.hospitals (name, address, city, is_published)
    values (trim(p_hospital_name), 'Not provided', coalesce(nullif(trim(p_hospital_city), ''), 'Not provided'), true)
    returning id into v_hospital;
  end if;

  insert into public.doctors (
    user_id, hospital_id, doctor_name, specialization, department,
    experience_years, qualifications, languages, consultation_fee, bio
  )
  values (
    v_user, v_hospital,
    (select full_name from public.users where id = v_user),
    trim(p_specialization), coalesce(p_department, p_specialization),
    greatest(coalesce(p_experience_years, 0), 0),
    coalesce(p_qualifications, '{}'), coalesce(p_languages, '{}'),
    greatest(coalesce(p_consultation_fee, 0), 0), p_bio
  )
  returning id into v_doctor;

  insert into public.doctor_consultation_schedule (doctor_id, consultation_days, consultation_time)
  values (v_doctor, coalesce(p_consultation_days, '{}'), coalesce(p_consultation_time, '09:00-13:00'));

  return v_doctor;
end;
$$;

grant execute on function public.onboard_doctor(text, text, text, int, text[], numeric, text[], text, text, text[], text) to authenticated;

create unique index if not exists uq_doctor_schedule_doctor on public.doctor_consultation_schedule (doctor_id);
