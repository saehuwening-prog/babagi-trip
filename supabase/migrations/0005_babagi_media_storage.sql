-- BABAGI CMS media storage
-- Run once in Supabase SQL Editor. Creates a public image bucket for trip/article covers.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('babagi-media', 'babagi-media', true, 8388608, array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view BABAGI media" on storage.objects;
create policy "Public can view BABAGI media"
on storage.objects for select
using (bucket_id = 'babagi-media');

drop policy if exists "CMS editors upload BABAGI media" on storage.objects;
create policy "CMS editors upload BABAGI media"
on storage.objects for insert to authenticated
with check (bucket_id = 'babagi-media' and public.current_user_can_edit_content());

drop policy if exists "CMS editors update BABAGI media" on storage.objects;
create policy "CMS editors update BABAGI media"
on storage.objects for update to authenticated
using (bucket_id = 'babagi-media' and public.current_user_can_edit_content())
with check (bucket_id = 'babagi-media' and public.current_user_can_edit_content());

drop policy if exists "CMS editors delete BABAGI media" on storage.objects;
create policy "CMS editors delete BABAGI media"
on storage.objects for delete to authenticated
using (bucket_id = 'babagi-media' and public.current_user_can_edit_content());
