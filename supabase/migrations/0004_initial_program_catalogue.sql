-- BABAGI V2.0 — initial program catalogue
-- Idempotent: existing program rows and translations are left untouched.
-- All programs remain draft until BABAGI reviews and publishes them.

insert into public.programs
  (slug, name, tagline, description, program_type, is_flagship, status)
values
  ('full-moon-escape', 'Full Moon Escape',
   'Satu perjalanan mindful setiap bulan',
   'Program utama BABAGI: satu perjalanan setiap bulan mengikuti momentum bulan purnama, dengan pilihan lanskap yang menyesuaikan musim dan kondisi perjalanan.',
   'flagship', true, 'draft'),
  ('saba-laut', 'SABA Laut',
   'Pengalaman perjalanan pesisir dan kepulauan',
   'Pengalaman perjalanan di kawasan pesisir dan pulau, dengan ritme yang disesuaikan kondisi alam dan laut.',
   'experience_family', false, 'draft'),
  ('saba-gunung', 'SABA Gunung',
   'Pengalaman perjalanan pegunungan',
   'Pengalaman menjelajah lanskap pegunungan dengan ruang untuk berjalan, berhenti, mengamati, dan menikmati alam tanpa terburu-buru.',
   'experience_family', false, 'draft'),
  ('saba-lembur', 'SABA Lembur',
   'Pengalaman lokal dan komunitas',
   'Perjalanan untuk mengenal tempat melalui cerita, budaya, dan kehidupan masyarakat lokal.',
   'experience_family', false, 'draft')
on conflict (slug) do nothing;

insert into public.program_translations
  (program_id, locale, name, tagline, description)
select p.id, t.locale, t.name, t.tagline, t.description
from public.programs p
join (values
  ('full-moon-escape','id','Full Moon Escape','Satu perjalanan mindful setiap bulan','Program utama BABAGI yang mengikuti momentum bulan purnama. Pilihan lanskap menyesuaikan musim dan kondisi perjalanan.'),
  ('full-moon-escape','en','Full Moon Escape','One mindful journey each month','BABAGI’s flagship experience, guided by the full moon. The landscape is selected according to season and travel conditions.'),
  ('saba-laut','id','SABA Laut','Pengalaman perjalanan pesisir dan kepulauan','Pengalaman perjalanan di kawasan pesisir dan pulau, dengan ritme yang menyesuaikan kondisi alam dan laut.'),
  ('saba-laut','en','SABA Laut','Coastal and island experiences','Coastal and island journeys paced around the natural conditions of the sea.'),
  ('saba-gunung','id','SABA Gunung','Pengalaman perjalanan pegunungan','Menjelajah lanskap pegunungan dengan ruang untuk berjalan, berhenti, mengamati, dan menikmati alam tanpa terburu-buru.'),
  ('saba-gunung','en','SABA Gunung','Mountain experiences','Explore mountain landscapes with time to walk, pause, observe, and enjoy nature without rushing.'),
  ('saba-lembur','id','SABA Lembur','Pengalaman lokal dan komunitas','Mengenal tempat melalui cerita, budaya, dan kehidupan masyarakat lokal.'),
  ('saba-lembur','en','SABA Lembur','Local and community experiences','Get to know a place through local stories, culture, and everyday community life.')
) as t(slug,locale,name,tagline,description) on p.slug=t.slug
on conflict (program_id, locale) do nothing;
