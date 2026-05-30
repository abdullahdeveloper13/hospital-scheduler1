-- Repair profile/activity sync for auth users.
-- This re-establishes the trigger path and backfills missing public rows.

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
      when new.raw_user_meta_data->>'role' = 'admin' then 'admin'::public.user_role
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
          else excluded.role
        end,
        avatar_url = excluded.avatar_url,
        last_sign_in_at = excluded.last_sign_in_at,
        updated_at = now();

  insert into public.user_activity (user_id, action, metadata)
  values (new.id, 'signed_up', jsonb_build_object('source', 'auth_trigger'))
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

insert into public.users (id, email, full_name, role, avatar_url, last_sign_in_at, created_at, updated_at)
select
  au.id,
  lower(au.email),
  coalesce(au.raw_user_meta_data->>'full_name', split_part(au.email, '@', 1)),
  case
    when lower(au.email) = 'ah9343807@gmail.com' then 'superadmin'::public.user_role
    when au.raw_user_meta_data->>'role' = 'doctor' then 'doctor'::public.user_role
    when au.raw_user_meta_data->>'role' = 'admin' then 'admin'::public.user_role
    else 'patient'::public.user_role
  end,
  au.raw_user_meta_data->>'avatar_url',
  au.last_sign_in_at,
  au.created_at,
  now()
from auth.users au
left join public.users pu on pu.id = au.id
where pu.id is null;

insert into public.user_activity (user_id, action, metadata)
select
  au.id,
  'signed_up',
  jsonb_build_object('source', 'backfill')
from auth.users au
left join public.user_activity ua on ua.user_id = au.id and ua.action = 'signed_up'
where ua.id is null;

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
