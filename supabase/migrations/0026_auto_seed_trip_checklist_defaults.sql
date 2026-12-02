-- Seed the standard BABAGI operational checklist for every new trip schedule.
create or replace function public.seed_trip_checklist_defaults()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.trip_checklist_items(trip_schedule_id,item_label,category,sort_order)
  values
    (new.id,'Konfirmasi vendor dan layanan','vendor',10),
    (new.id,'Transportasi dan titik kumpul terkonfirmasi','transportasi',20),
    (new.id,'Tim Trip Leader dan Teman Perjalanan ditugaskan','tim',30),
    (new.id,'Manifest peserta diperiksa','peserta',40),
    (new.id,'Pembayaran dan booking fee diperiksa','keuangan',50),
    (new.id,'Perlengkapan dan kebutuhan perjalanan siap','perlengkapan',60),
    (new.id,'Informasi keberangkatan dikirim ke peserta','komunikasi',70),
    (new.id,'Kontak darurat dan mitigasi risiko siap','keselamatan',80)
  on conflict (trip_schedule_id,item_label) do nothing;
  return new;
end;
$$;

drop trigger if exists trip_schedule_seed_checklist on public.trip_schedules;
create trigger trip_schedule_seed_checklist
after insert on public.trip_schedules
for each row execute function public.seed_trip_checklist_defaults();

-- Backfill any schedules created before this trigger was installed.
insert into public.trip_checklist_items(trip_schedule_id,item_label,category,sort_order)
select t.id,x.item_label,x.category,x.sort_order
from public.trip_schedules t
cross join (values
 ('Konfirmasi vendor dan layanan','vendor',10),
 ('Transportasi dan titik kumpul terkonfirmasi','transportasi',20),
 ('Tim Trip Leader dan Teman Perjalanan ditugaskan','tim',30),
 ('Manifest peserta diperiksa','peserta',40),
 ('Pembayaran dan booking fee diperiksa','keuangan',50),
 ('Perlengkapan dan kebutuhan perjalanan siap','perlengkapan',60),
 ('Informasi keberangkatan dikirim ke peserta','komunikasi',70),
 ('Kontak darurat dan mitigasi risiko siap','keselamatan',80)
) as x(item_label,category,sort_order)
on conflict (trip_schedule_id,item_label) do nothing;
