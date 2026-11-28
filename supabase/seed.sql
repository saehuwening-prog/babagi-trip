-- Optional initial content records for BABAGI.
-- Keep these as drafts until copy, schedule, pricing, and imagery are approved.

insert into public.programs (slug, name, tagline, description, program_type, is_flagship, status)
values
  ('full-moon-escape', 'Full Moon Escape', 'A monthly mindful journey', 'Program utama BABAGI: satu perjalanan setiap bulan mengikuti momentum bulan purnama, dengan pilihan lanskap yang menyesuaikan musim dan kondisi perjalanan.', 'flagship', true, 'draft'),
  ('saba-laut', 'SABA Laut', 'Coastal experiences', 'Pengalaman perjalanan di kawasan pesisir dan pulau.', 'experience_family', false, 'draft'),
  ('saba-gunung', 'SABA Gunung', 'Mountain experiences', 'Pengalaman perjalanan di kawasan pegunungan.', 'experience_family', false, 'draft'),
  ('saba-lembur', 'SABA Lembur', 'Local and community experiences', 'Pengalaman perjalanan yang mengenal cerita, budaya, dan kehidupan masyarakat lokal.', 'experience_family', false, 'draft')
on conflict (slug) do nothing;
