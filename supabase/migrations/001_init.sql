-- 001_init.sql
-- Core schema for Hospital Scheduler using Supabase Postgres

create extension if not exists "uuid-ossp";

create type public.user_role as enum ('patient', 'doctor', 'admin');
create type public.appointment_status as enum ('pending', 'confirmed', 'completed', 'cancelled');
create type public.payment_status as enum ('pending', 'paid', 'failed', 'refunded');

create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role public.user_role not null default 'patient',
  phone text,
  avatar_url text,
  medical_history jsonb default '{}'::jsonb,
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

-- Prevent double-booking by doctor and patient at the same start time
create unique index if not exists uq_appointments_doctor_starts_at on public.appointments (doctor_id, starts_at)
where status in ('pending', 'confirmed');

create unique index if not exists uq_appointments_patient_starts_at on public.appointments (patient_id, starts_at)
where status in ('pending', 'confirmed');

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

-- Indexing for query performance
create index if not exists idx_doctors_specialization on public.doctors (specialization);
create index if not exists idx_appointments_patient on public.appointments (patient_id, starts_at desc);
create index if not exists idx_appointments_doctor on public.appointments (doctor_id, starts_at desc);
create index if not exists idx_messages_chat_created on public.messages (chat_id, created_at asc);
create index if not exists idx_notifications_user_created on public.notifications (user_id, created_at desc);

-- Booking transaction RPC to enforce consistency and readable API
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

-- RLS policies
create policy "users_self_select" on public.users
for select using (auth.uid() = id or exists (select 1 from public.users u where u.id = auth.uid() and u.role = 'admin'));

create policy "users_self_update" on public.users
for update using (auth.uid() = id);

create policy "hospitals_public_read" on public.hospitals
for select using (true);

create policy "doctors_public_read" on public.doctors
for select using (true);

create policy "availability_public_read" on public.doctor_availability
for select using (true);

create policy "appointments_participants_select" on public.appointments
for select using (
  patient_id = auth.uid() or
  doctor_id in (select d.id from public.doctors d where d.user_id = auth.uid()) or
  exists (select 1 from public.users u where u.id = auth.uid() and u.role = 'admin')
);

create policy "appointments_patient_insert" on public.appointments
for insert with check (patient_id = auth.uid());

create policy "appointments_participants_update" on public.appointments
for update using (
  patient_id = auth.uid() or
  doctor_id in (select d.id from public.doctors d where d.user_id = auth.uid()) or
  exists (select 1 from public.users u where u.id = auth.uid() and u.role = 'admin')
);

create policy "chats_participants_all" on public.chats
for all using (
  patient_id = auth.uid() or
  doctor_id in (select d.id from public.doctors d where d.user_id = auth.uid())
)
with check (
  patient_id = auth.uid() or
  doctor_id in (select d.id from public.doctors d where d.user_id = auth.uid())
);

create policy "messages_participants_all" on public.messages
for all using (
  exists (
    select 1 from public.chats c
    where c.id = messages.chat_id
      and (
        c.patient_id = auth.uid() or
        c.doctor_id in (select d.id from public.doctors d where d.user_id = auth.uid())
      )
  )
)
with check (
  exists (
    select 1 from public.chats c
    where c.id = messages.chat_id
      and (
        c.patient_id = auth.uid() or
        c.doctor_id in (select d.id from public.doctors d where d.user_id = auth.uid())
      )
  )
  and sender_id = auth.uid()
);

create policy "notifications_self_read" on public.notifications
for select using (user_id = auth.uid());

create policy "notifications_system_insert" on public.notifications
for insert with check (true);

create policy "reviews_public_read" on public.reviews
for select using (true);

create policy "reviews_patient_insert" on public.reviews
for insert with check (patient_id = auth.uid());

create policy "payments_participants_read" on public.payments
for select using (
  exists (
    select 1 from public.appointments a
    where a.id = payments.appointment_id
      and (
        a.patient_id = auth.uid() or
        a.doctor_id in (select d.id from public.doctors d where d.user_id = auth.uid())
      )
  )
);
