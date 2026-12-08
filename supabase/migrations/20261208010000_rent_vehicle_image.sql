-- BABAGI Rent: optional managed vehicle photography
alter table public.rent_vehicles
  add column if not exists image_url text;

comment on column public.rent_vehicles.image_url is
  'Public URL of the vehicle photo managed from BABAGI CMS';
