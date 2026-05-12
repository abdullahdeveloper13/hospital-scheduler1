-- 002_seed.sql
insert into public.hospitals (id, name, address, city, latitude, longitude)
values
  ('6f4bcf9d-d8ec-4d96-ae77-3d3f6f5d1da0', 'City Care Hospital', '12 Health Ave', 'Lahore', 31.5204, 74.3587),
  ('d6ce9ad9-cbab-4f5f-aa42-b9683b4f0520', 'Metro Medical Center', '45 Wellness Street', 'Karachi', 24.8607, 67.0011)
on conflict (id) do nothing;
