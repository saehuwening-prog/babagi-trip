-- BABAGI Security Hardening — Phase 1A rollback
-- REVIEW-ONLY. Run only if the matching ACL remediation was applied and
-- rollback is explicitly required. Execute as postgres.

begin;

-- Restore PUBLIC execution for helper functions that originally had it.
grant execute on function public.current_user_assigned_to_trip(uuid) to public;
grant execute on function public.current_user_can_edit_content() to public;
grant execute on function public.current_user_can_operate_trips() to public;
grant execute on function public.current_user_has_permission(text) to public;
grant execute on function public.current_user_is_admin() to public;
grant execute on function public.current_user_is_owner() to public;
grant execute on function public.current_user_role() to public;

-- Restore PUBLIC execution for trigger functions that originally had it.
grant execute on function public.guard_cms_trip_assignment() to public;
grant execute on function public.guard_payment_verification_update() to public;
grant execute on function public.guard_scoped_booking_update() to public;
grant execute on function public.handle_new_cms_user() to public;
grant execute on function public.issue_booking_invoice() to public;
grant execute on function public.seed_trip_checklist_defaults() to public;
grant execute on function public.sync_invoice_payment_state() to public;

-- Restore PUBLIC execution for the unattached trigger-returning function.
grant execute on function public.guard_operator_booking_update() to public;

-- Restore original unset search_path for set_updated_at.
alter function public.set_updated_at() reset search_path;

-- Public booking and invoice API functions had explicit anon/authenticated
-- grants before remediation; keep those grants. No PUBLIC grant is restored
-- because it was not present in the inspected original ACL.
-- Other privileged functions also had no PUBLIC grant in the inspected ACL.

-- Verify ACLs before commit; rollback if any unexpected state appears.
select p.proname, pg_get_function_identity_arguments(p.oid) as args,
       has_function_privilege('anon', p.oid, 'EXECUTE') as anon_exec,
       has_function_privilege('authenticated', p.oid, 'EXECUTE') as auth_exec,
       has_function_privilege('service_role', p.oid, 'EXECUTE') as service_exec,
       coalesce(array_to_string(p.proconfig, ', '), '(none)') as function_config
from pg_proc p
join pg_namespace n on n.oid=p.pronamespace
where n.nspname='public'
and p.proname in (
 'create_public_booking','get_public_invoice_by_booking','get_public_invoice_by_token',
 'current_user_assigned_to_trip','current_user_can_edit_content',
 'current_user_can_operate_trips','current_user_has_permission',
 'current_user_is_admin','current_user_is_owner','current_user_role',
 'guard_cms_trip_assignment','guard_payment_verification_update',
 'guard_scoped_booking_update','handle_new_cms_user','issue_booking_invoice',
 'seed_trip_checklist_defaults','sync_invoice_payment_state',
 'guard_operator_booking_update','set_updated_at'
)
order by p.proname;

-- COMMIT only after comparing to the original ACL inventory.
-- COMMIT;
-- Otherwise ROLLBACK;
