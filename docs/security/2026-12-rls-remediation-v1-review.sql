-- BABAGI RLS Remediation V1
-- REVIEW / ISOLATED-TEST ONLY. DO NOT RUN ON PRODUCTION.
-- Scope: policy and trigger-function definitions only.
-- No tables, columns, enums, indexes, or data are created/changed.
-- This script intentionally ROLLS BACK at the end. It is a rehearsal draft,
-- not a production deployment script.
--
-- Access model:
--   Owner / legacy admin: global access.
--   Trip Manager: global trip-management access.
--   Operator Trip: operational access only to assigned trips.
--   Trip Leader / Travel Companion: assigned-trip access according to
--       existing read/operations permissions.
--   Editor: content permissions remain unchanged.
--
-- Important: test against a disposable/isolated clone first. RLS policy
-- definitions alone cannot prove the complete UI workflow works.

begin;

-- Remove legacy permissive policies before creating scoped replacements.
-- PostgreSQL combines permissive policies with OR; leaving any of these in
-- place would preserve the older global/editor/operator access paths.
drop policy if exists "Admins and editors read bookings" on public.bookings;
drop policy if exists "Admins and editors manage bookings" on public.bookings;
drop policy if exists "Admin and Operator read bookings" on public.bookings;
drop policy if exists "Admin manages bookings" on public.bookings;
drop policy if exists "Operator updates booking workflow" on public.bookings;

drop policy if exists "Admins and editors read bookings" on public.participants;
drop policy if exists "Admins and editors manage participants" on public.participants;
drop policy if exists "Admin and Operator read participants" on public.participants;
drop policy if exists "Admin manages participants" on public.participants;
drop policy if exists "Authorized users manage assigned participants" on public.participants;

drop policy if exists "Admins and editors read bookings" on public.payments;
drop policy if exists "Admins and editors manage payments" on public.payments;
drop policy if exists "Admin and Operator read payments" on public.payments;
drop policy if exists "Admin manages payments" on public.payments;

drop policy if exists "Editors manage trips" on public.trip_schedules;
drop policy if exists "Admin and Operator manage trips" on public.trip_schedules;
drop policy if exists "Editors manage trip destination links" on public.trip_schedule_destinations;
drop policy if exists "Admin and Operator manage trip destination links" on public.trip_schedule_destinations;



-- 1) Bookings: assigned-trip scope for operational users.
drop policy if exists "Authorized users insert bookings" on public.bookings;
create policy "Authorized users insert bookings"
on public.bookings for insert to authenticated
with check (
  public.current_user_is_owner()
  or exists (
    select 1 from public.profiles p
    join public.cms_roles r on r.id = p.primary_role_id
    where p.id = auth.uid() and p.account_status = 'active'
      and r.role_key = 'trip_manager'
  )
  or (
    public.current_user_has_permission('bookings.manage')
    and public.current_user_assigned_to_trip(trip_schedule_id)
  )
);

drop policy if exists "Authorized users read assigned bookings" on public.bookings;
create policy "Authorized users read assigned bookings"
on public.bookings for select to authenticated
using (
  public.current_user_is_owner()
  or exists (
    select 1 from public.profiles p
    join public.cms_roles r on r.id = p.primary_role_id
    where p.id = auth.uid() and p.account_status = 'active'
      and r.role_key = 'trip_manager'
  )
  or (
    public.current_user_has_permission('bookings.read_assigned')
    and public.current_user_assigned_to_trip(trip_schedule_id)
  )
);

drop policy if exists "Authorized users update assigned bookings" on public.bookings;
create policy "Authorized users update assigned bookings"
on public.bookings for update to authenticated
using (
  public.current_user_is_owner()
  or exists (
    select 1 from public.profiles p
    join public.cms_roles r on r.id = p.primary_role_id
    where p.id = auth.uid() and p.account_status = 'active'
      and r.role_key = 'trip_manager'
  )
  or (
    public.current_user_has_permission('bookings.manage')
    and public.current_user_assigned_to_trip(trip_schedule_id)
  )
)
with check (
  public.current_user_is_owner()
  or exists (
    select 1 from public.profiles p
    join public.cms_roles r on r.id = p.primary_role_id
    where p.id = auth.uid() and p.account_status = 'active'
      and r.role_key = 'trip_manager'
  )
  or (
    public.current_user_has_permission('bookings.manage')
    and public.current_user_assigned_to_trip(trip_schedule_id)
  )
);

-- 2) Invoices: assigned operators may read; only owner / Trip Manager
--    may directly create, change, or delete financial invoice records.
drop policy if exists "Authorized users manage invoices" on public.invoices;
create policy "Authorized users manage invoices"
on public.invoices for all to authenticated
using (
  public.current_user_is_owner()
  or exists (
    select 1 from public.profiles p
    join public.cms_roles r on r.id = p.primary_role_id
    where p.id = auth.uid() and p.account_status = 'active'
      and r.role_key = 'trip_manager'
  )
)
with check (
  public.current_user_is_owner()
  or exists (
    select 1 from public.profiles p
    join public.cms_roles r on r.id = p.primary_role_id
    where p.id = auth.uid() and p.account_status = 'active'
      and r.role_key = 'trip_manager'
  )
);

drop policy if exists "Authorized users read assigned invoices" on public.invoices;
create policy "Authorized users read assigned invoices"
on public.invoices for select to authenticated
using (
  public.current_user_is_owner()
  or exists (
    select 1 from public.profiles p
    join public.cms_roles r on r.id = p.primary_role_id
    where p.id = auth.uid() and p.account_status = 'active'
      and r.role_key = 'trip_manager'
  )
  or exists (
    select 1 from public.bookings b
    where b.id = invoices.booking_id
      and public.current_user_has_permission('bookings.read_assigned')
      and public.current_user_assigned_to_trip(b.trip_schedule_id)
  )
);

-- 3) Participants: preserve assigned manifest visibility. Direct participant
--    record mutation remains owner / Trip Manager only in V1.
drop policy if exists "Authorized users read assigned participants" on public.participants;
create policy "Authorized users read assigned participants"
on public.participants for select to authenticated
using (
  public.current_user_is_owner()
  or exists (
    select 1 from public.profiles p
    join public.cms_roles r on r.id = p.primary_role_id
    where p.id = auth.uid() and p.account_status = 'active'
      and r.role_key = 'trip_manager'
  )
  or exists (
    select 1 from public.bookings b
    where b.id = participants.booking_id
      and public.current_user_has_permission('participants.read_assigned')
      and public.current_user_assigned_to_trip(b.trip_schedule_id)
  )
);

drop policy if exists "Trip operations manage participants" on public.participants;
create policy "Trip operations manage participants"
on public.participants for all to authenticated
using (
  public.current_user_is_owner()
  or exists (
    select 1 from public.profiles p
    join public.cms_roles r on r.id = p.primary_role_id
    where p.id = auth.uid() and p.account_status = 'active'
      and r.role_key = 'trip_manager'
  )
)
with check (
  public.current_user_is_owner()
  or exists (
    select 1 from public.profiles p
    join public.cms_roles r on r.id = p.primary_role_id
    where p.id = auth.uid() and p.account_status = 'active'
      and r.role_key = 'trip_manager'
  )
);

-- 4) Payments: assigned-trip read only. Verification remains a distinct
--    permission, and the existing verification trigger remains attached.
drop policy if exists "Authorized users read assigned payments" on public.payments;
create policy "Authorized users read assigned payments"
on public.payments for select to authenticated
using (
  public.current_user_is_owner()
  or exists (
    select 1 from public.profiles p
    join public.cms_roles r on r.id = p.primary_role_id
    where p.id = auth.uid() and p.account_status = 'active'
      and r.role_key = 'trip_manager'
  )
  or (
    public.current_user_has_permission('payments.read')
    and exists (
      select 1 from public.bookings b
      where b.id = payments.booking_id
        and public.current_user_assigned_to_trip(b.trip_schedule_id)
    )
  )
);

drop policy if exists "Authorized users verify payments" on public.payments;
create policy "Authorized users verify payments"
on public.payments for update to authenticated
using (
  public.current_user_is_owner()
  or (
    public.current_user_has_permission('payments.verify')
    and exists (
      select 1 from public.bookings b
      where b.id = payments.booking_id
        and public.current_user_assigned_to_trip(b.trip_schedule_id)
    )
  )
)
with check (
  public.current_user_is_owner()
  or (
    public.current_user_has_permission('payments.verify')
    and exists (
      select 1 from public.bookings b
      where b.id = payments.booking_id
        and public.current_user_assigned_to_trip(b.trip_schedule_id)
    )
  )
);

-- 5) Trip schedules and products: global editing is limited to owner / Trip
--    Manager. Operational roles can see their assigned unpublished schedule.
drop policy if exists "Authorized users manage trips" on public.trip_schedules;
create policy "Authorized users manage trips"
on public.trip_schedules for all to authenticated
using (
  public.current_user_is_owner()
  or exists (
    select 1 from public.profiles p
    join public.cms_roles r on r.id = p.primary_role_id
    where p.id = auth.uid() and p.account_status = 'active'
      and r.role_key = 'trip_manager'
  )
)
with check (
  public.current_user_is_owner()
  or exists (
    select 1 from public.profiles p
    join public.cms_roles r on r.id = p.primary_role_id
    where p.id = auth.uid() and p.account_status = 'active'
      and r.role_key = 'trip_manager'
  )
);

drop policy if exists "Public reads published trips" on public.trip_schedules;
create policy "Public reads published trips"
on public.trip_schedules for select to anon
using (status = 'published'::public.trip_status);
create policy "Authenticated reads published or assigned trips"
on public.trip_schedules for select to authenticated
using (
  status = 'published'::public.trip_status
  or public.current_user_is_owner()
  or exists (
    select 1 from public.profiles p
    join public.cms_roles r on r.id = p.primary_role_id
    where p.id = auth.uid() and p.account_status = 'active'
      and r.role_key = 'trip_manager'
  )
  or public.current_user_assigned_to_trip(id)
);

drop policy if exists "Authorized users manage trip products" on public.trip_products;
create policy "Authorized users manage trip products"
on public.trip_products for all to authenticated
using (
  public.current_user_is_owner()
  or exists (
    select 1 from public.profiles p
    join public.cms_roles r on r.id = p.primary_role_id
    where p.id = auth.uid() and p.account_status = 'active'
      and r.role_key = 'trip_manager'
  )
)
with check (
  public.current_user_is_owner()
  or exists (
    select 1 from public.profiles p
    join public.cms_roles r on r.id = p.primary_role_id
    where p.id = auth.uid() and p.account_status = 'active'
      and r.role_key = 'trip_manager'
  )
);

drop policy if exists "Public reads published trip products" on public.trip_products;
create policy "Public reads published trip products"
on public.trip_products for select to anon
using (publication_status = 'published');
create policy "Authenticated reads published trip products"
on public.trip_products for select to authenticated
using (
  publication_status = 'published'
  or public.current_user_is_owner()
  or exists (
    select 1 from public.profiles p
    join public.cms_roles r on r.id = p.primary_role_id
    where p.id = auth.uid() and p.account_status = 'active'
      and r.role_key = 'trip_manager'
  )
);

-- 6) Trip-to-destination links: same scope as the parent schedule.
drop policy if exists "Authorized users manage trip destination links" on public.trip_schedule_destinations;
create policy "Authorized users manage trip destination links"
on public.trip_schedule_destinations for all to authenticated
using (
  public.current_user_is_owner()
  or exists (
    select 1 from public.profiles p
    join public.cms_roles r on r.id = p.primary_role_id
    where p.id = auth.uid() and p.account_status = 'active'
      and r.role_key = 'trip_manager'
  )
)
with check (
  public.current_user_is_owner()
  or exists (
    select 1 from public.profiles p
    join public.cms_roles r on r.id = p.primary_role_id
    where p.id = auth.uid() and p.account_status = 'active'
      and r.role_key = 'trip_manager'
  )
);

drop policy if exists "Public reads published trip destination links" on public.trip_schedule_destinations;
create policy "Public reads published trip destination links"
on public.trip_schedule_destinations for select to anon
using (
  exists (
    select 1 from public.trip_schedules t
    where t.id = trip_schedule_destinations.trip_schedule_id
      and t.status = 'published'::public.trip_status
  )
);
create policy "Authenticated reads published or assigned trip destination links"
on public.trip_schedule_destinations for select to authenticated
using (
  exists (
    select 1 from public.trip_schedules t
    where t.id = trip_schedule_destinations.trip_schedule_id
      and t.status = 'published'::public.trip_status
  )
  or public.current_user_is_owner()
  or exists (
    select 1 from public.profiles p
    join public.cms_roles r on r.id = p.primary_role_id
    where p.id = auth.uid() and p.account_status = 'active'
      and r.role_key = 'trip_manager'
  )
  or public.current_user_assigned_to_trip(trip_schedule_id)
);

-- Public translations must not invoke authenticated helper functions
-- under the anon database role. Keep the editor bypass for authenticated users.
drop policy if exists "Public read translations for published trips" on public.trip_schedule_translations;
create policy "Public read translations for published trips"
on public.trip_schedule_translations for select to anon
using (
  exists (
    select 1 from public.trip_schedules t
    where t.id = trip_schedule_translations.trip_schedule_id
      and t.status = 'published'::public.trip_status
  )
);
create policy "Authenticated read translations for published trips or editors"
on public.trip_schedule_translations for select to authenticated
using (
  exists (
    select 1 from public.trip_schedules t
    where t.id = trip_schedule_translations.trip_schedule_id
      and t.status = 'published'::public.trip_status
  )
  or public.current_user_can_edit_content()
);

-- 7) Operational workspace tables: retain assigned-trip read/write access.
drop policy if exists "Trip checklist read scoped" on public.trip_checklist_items;
create policy "Trip checklist read scoped"
on public.trip_checklist_items for select to authenticated
using (
  public.current_user_is_owner()
  or exists (
    select 1 from public.profiles p
    join public.cms_roles r on r.id = p.primary_role_id
    where p.id = auth.uid() and p.account_status = 'active'
      and r.role_key = 'trip_manager'
  )
  or public.current_user_assigned_to_trip(trip_schedule_id)
);

drop policy if exists "Trip checklist update scoped" on public.trip_checklist_items;
create policy "Trip checklist update scoped"
on public.trip_checklist_items for all to authenticated
using (
  public.current_user_is_owner()
  or exists (
    select 1 from public.profiles p
    join public.cms_roles r on r.id = p.primary_role_id
    where p.id = auth.uid() and p.account_status = 'active'
      and r.role_key = 'trip_manager'
  )
  or (
    public.current_user_assigned_to_trip(trip_schedule_id)
    and public.current_user_has_permission('trips.read_assigned')
  )
)
with check (
  public.current_user_is_owner()
  or exists (
    select 1 from public.profiles p
    join public.cms_roles r on r.id = p.primary_role_id
    where p.id = auth.uid() and p.account_status = 'active'
      and r.role_key = 'trip_manager'
  )
  or (
    public.current_user_assigned_to_trip(trip_schedule_id)
    and public.current_user_has_permission('trips.read_assigned')
  )
);

drop policy if exists "Trip operations manage scoped" on public.trip_operations;
create policy "Trip operations manage scoped"
on public.trip_operations for all to authenticated
using (
  public.current_user_is_owner()
  or exists (
    select 1 from public.profiles p
    join public.cms_roles r on r.id = p.primary_role_id
    where p.id = auth.uid() and p.account_status = 'active'
      and r.role_key = 'trip_manager'
  )
  or (
    public.current_user_assigned_to_trip(trip_schedule_id)
    and public.current_user_has_permission('trips.read_assigned')
  )
)
with check (
  public.current_user_is_owner()
  or exists (
    select 1 from public.profiles p
    join public.cms_roles r on r.id = p.primary_role_id
    where p.id = auth.uid() and p.account_status = 'active'
      and r.role_key = 'trip_manager'
  )
  or (
    public.current_user_assigned_to_trip(trip_schedule_id)
    and public.current_user_has_permission('trips.read_assigned')
  )
);

-- 8) Trip leader notes: author-bound insert/delete within assigned trip.
drop policy if exists "Trip notes read scoped" on public.trip_leader_notes;
create policy "Trip notes read scoped"
on public.trip_leader_notes for select to authenticated
using (
  public.current_user_is_owner()
  or exists (
    select 1 from public.profiles p
    join public.cms_roles r on r.id = p.primary_role_id
    where p.id = auth.uid() and p.account_status = 'active'
      and r.role_key = 'trip_manager'
  )
  or public.current_user_assigned_to_trip(trip_schedule_id)
);

drop policy if exists "Trip notes insert scoped" on public.trip_leader_notes;
create policy "Trip notes insert scoped"
on public.trip_leader_notes for insert to authenticated
with check (
  author_id = auth.uid()
  and (
    public.current_user_is_owner()
    or exists (
      select 1 from public.profiles p
      join public.cms_roles r on r.id = p.primary_role_id
      where p.id = auth.uid() and p.account_status = 'active'
        and r.role_key = 'trip_manager'
    )
    or public.current_user_assigned_to_trip(trip_schedule_id)
  )
);

drop policy if exists "Trip notes delete scoped" on public.trip_leader_notes;
create policy "Trip notes delete scoped"
on public.trip_leader_notes for delete to authenticated
using (
  public.current_user_is_owner()
  or (
    author_id = auth.uid()
    and (
      exists (
        select 1 from public.profiles p
        join public.cms_roles r on r.id = p.primary_role_id
        where p.id = auth.uid() and p.account_status = 'active'
          and r.role_key = 'trip_manager'
      )
      or public.current_user_assigned_to_trip(trip_schedule_id)
    )
  )
);

-- 9) Post-trip reports: assigned operators can create/update their report,
--    but cannot edit another user's report or another trip's report.
drop policy if exists "Trip reports read scoped" on public.trip_post_reports;
create policy "Trip reports read scoped"
on public.trip_post_reports for select to authenticated
using (
  public.current_user_is_owner()
  or exists (
    select 1 from public.profiles p
    join public.cms_roles r on r.id = p.primary_role_id
    where p.id = auth.uid() and p.account_status = 'active'
      and r.role_key = 'trip_manager'
  )
  or public.current_user_assigned_to_trip(trip_schedule_id)
);

drop policy if exists "Trip reports write scoped" on public.trip_post_reports;
create policy "Trip reports write scoped"
on public.trip_post_reports for all to authenticated
using (
  public.current_user_is_owner()
  or exists (
    select 1 from public.profiles p
    join public.cms_roles r on r.id = p.primary_role_id
    where p.id = auth.uid() and p.account_status = 'active'
      and r.role_key = 'trip_manager'
  )
  or (author_id = auth.uid() and public.current_user_assigned_to_trip(trip_schedule_id))
)
with check (
  public.current_user_is_owner()
  or exists (
    select 1 from public.profiles p
    join public.cms_roles r on r.id = p.primary_role_id
    where p.id = auth.uid() and p.account_status = 'active'
      and r.role_key = 'trip_manager'
  )
  or (author_id = auth.uid() and public.current_user_assigned_to_trip(trip_schedule_id))
);

-- 10) Team assignments: members can see their own/assigned team; only owner
--     and Trip Manager can add/remove team assignments.
drop policy if exists "Authorized users read trip assignments" on public.cms_trip_assignments;
create policy "Authorized users read trip assignments"
on public.cms_trip_assignments for select to authenticated
using (
  public.current_user_is_owner()
  or exists (
    select 1 from public.profiles p
    join public.cms_roles r on r.id = p.primary_role_id
    where p.id = auth.uid() and p.account_status = 'active'
      and r.role_key = 'trip_manager'
  )
  or profile_id = auth.uid()
  or public.current_user_assigned_to_trip(trip_schedule_id)
);

drop policy if exists "Trip managers manage assignments" on public.cms_trip_assignments;
create policy "Trip managers manage assignments"
on public.cms_trip_assignments for all to authenticated
using (
  public.current_user_is_owner()
  or exists (
    select 1 from public.profiles p
    join public.cms_roles r on r.id = p.primary_role_id
    where p.id = auth.uid() and p.account_status = 'active'
      and r.role_key = 'trip_manager'
  )
)
with check (
  public.current_user_is_owner()
  or exists (
    select 1 from public.profiles p
    join public.cms_roles r on r.id = p.primary_role_id
    where p.id = auth.uid() and p.account_status = 'active'
      and r.role_key = 'trip_manager'
  )
);

-- 11) Booking trigger: do not let the broad trips.manage permission bypass
--     the assigned-trip operational column restrictions. Only owner / Trip
--     Manager gets the privileged bypass.
create or replace function public.guard_scoped_booking_update()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
begin
  if session_user = 'postgres' then
    return new;
  end if;

  if not public.current_user_is_owner()
     and not exists (
       select 1 from public.profiles p
       join public.cms_roles r on r.id = p.primary_role_id
       where p.id = auth.uid()
         and p.account_status = 'active'
         and r.role_key = 'trip_manager'
     ) then

    if pg_trigger_depth() > 1 then
      if (to_jsonb(new)-array[
        'booking_status','internal_notes','updated_at','paid_amount',
        'balance_amount','payment_status','hold_expires_at',
        'cancellation_reason','participant_count','total_amount',
        'booking_fee_amount'
      ]) is distinct from (to_jsonb(old)-array[
        'booking_status','internal_notes','updated_at','paid_amount',
        'balance_amount','payment_status','hold_expires_at',
        'cancellation_reason','participant_count','total_amount',
        'booking_fee_amount'
      ]) then
        raise exception 'Perubahan internal booking hanya boleh berasal dari trigger database yang terotorisasi.';
      end if;
    else
      if (to_jsonb(new)-array[
        'booking_status','internal_notes','cancellation_reason','updated_at','balance_amount'
      ]) is distinct from (to_jsonb(old)-array[
        'booking_status','internal_notes','cancellation_reason','updated_at','balance_amount'
      ]) then
        raise exception 'Anggota tim hanya boleh mengubah status booking dan catatan internal. Changed fields: %',
        (select array_agg(n.key order by n.key)
         from jsonb_each(to_jsonb(new)) n
         where n.value is distinct from (to_jsonb(old)->n.key));
      end if;
      if new.trip_schedule_id is distinct from old.trip_schedule_id then
        raise exception 'Trip pada booking tidak dapat diubah.';
      end if;
    end if;
  end if;

  return new;
end;
$function$;

-- 12) Fail the rehearsal if any known legacy permissive policy survived,
-- or if a required scoped replacement is missing.
do $rls_assert$
declare
  leftovers text;
  missing text;
begin
  select string_agg(tablename || '.' || policyname, ', ' order by tablename, policyname)
    into leftovers
  from pg_policies
  where schemaname = 'public'
    and (
      (tablename = 'bookings' and policyname in (
        'Admins and editors read bookings','Admins and editors manage bookings',
        'Admin and Operator read bookings','Admin manages bookings','Operator updates booking workflow'
      ))
      or (tablename = 'participants' and policyname in (
        'Admins and editors read bookings','Admins and editors manage participants',
        'Admin and Operator read participants','Admin manages participants',
        'Authorized users manage assigned participants'
      ))
      or (tablename = 'payments' and policyname in (
        'Admins and editors read bookings','Admins and editors manage payments',
        'Admin and Operator read payments','Admin manages payments'
      ))
      or (tablename = 'trip_schedules' and policyname in (
        'Editors manage trips','Admin and Operator manage trips'
      ))
      or (tablename = 'trip_schedule_destinations' and policyname in (
        'Editors manage trip destination links','Admin and Operator manage trip destination links'
      ))
    );

  if leftovers is not null then
    raise exception 'Legacy permissive policies remain: %', leftovers;
  end if;

  select string_agg(required.tablename || '.' || required.policyname, ', ')
    into missing
  from (values
    ('bookings','Authorized users read assigned bookings'),
    ('bookings','Authorized users update assigned bookings'),
    ('bookings','Authorized users insert bookings'),
    ('invoices','Authorized users read assigned invoices'),
    ('invoices','Authorized users manage invoices'),
    ('participants','Authorized users read assigned participants'),
    ('participants','Trip operations manage participants'),
    ('payments','Authorized users read assigned payments'),
    ('payments','Authorized users verify payments'),
    ('trip_schedules','Authorized users manage trips'),
    ('trip_schedules','Public reads published trips'),
    ('trip_schedule_destinations','Authorized users manage trip destination links'),
    ('trip_schedule_destinations','Public reads published trip destination links'),
    ('cms_trip_assignments','Authorized users read trip assignments'),
    ('cms_trip_assignments','Trip managers manage assignments'),
    ('trip_operations','Trip operations manage scoped'),
    ('trip_checklist_items','Trip checklist update scoped'),
    ('trip_leader_notes','Trip notes insert scoped'),
    ('trip_post_reports','Trip reports write scoped')
  ) as required(tablename, policyname)
  where not exists (
    select 1 from pg_policies p
    where p.schemaname = 'public'
      and p.tablename = required.tablename
      and p.policyname = required.policyname
  );

  if missing is not null then
    raise exception 'Required scoped policies missing: %', missing;
  end if;
end;
$rls_assert$;

-- 12) Review snapshot. This query must show the intended policy set.
select tablename, policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname='public'
  and tablename in (
    'bookings','invoices','participants','payments','trip_schedules',
    'trip_products','trip_schedule_destinations','trip_checklist_items',
    'trip_operations','trip_leader_notes','trip_post_reports','cms_trip_assignments'
  )
order by tablename, policyname;

-- This is deliberately a no-op rehearsal: all policy/function changes above
-- are rolled back. Do not remove this ROLLBACK in the review-only file.
rollback;
