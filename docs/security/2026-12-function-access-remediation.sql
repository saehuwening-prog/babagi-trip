-- BABAGI Security Hardening — Phase 1A
-- REVIEW-ONLY SQL DRAFT. DO NOT RUN ON PRODUCTION YET.
-- Project: ziuwgvywkkrpowqbzmzp
-- Intended effect: remove inherited PUBLIC/anon execution from selected
-- SECURITY DEFINER functions while preserving intentional public API calls
-- and authenticated RLS/CMS helper calls.
--
-- Apply only after the complete dependency review and explicit approval.
-- Run as postgres in a transaction. Verify all assertions before COMMIT.

begin;

-- 1. Public booking and invoice APIs:
-- Keep anon/authenticated direct grants; remove inherited PUBLIC grant.
revoke execute on function public.create_public_booking(uuid,text,text,text,text[]) from public;
revoke execute on function public.get_public_invoice_by_booking(text,text) from public;
revoke execute on function public.get_public_invoice_by_token(uuid) from public;

grant execute on function public.create_public_booking(uuid,text,text,text,text[]) to anon, authenticated;
grant execute on function public.get_public_invoice_by_booking(text,text) to anon, authenticated;
grant execute on function public.get_public_invoice_by_token(uuid) to anon, authenticated;

-- 2. RLS/CMS helper functions:
-- Revoke PUBLIC and anon; explicitly preserve authenticated execution because
-- RLS policies and authenticated CMS requests depend on these helpers.
revoke execute on function public.current_user_assigned_to_trip(uuid) from public, anon;
revoke execute on function public.current_user_can_edit_content() from public, anon;
revoke execute on function public.current_user_can_operate_trips() from public, anon;
revoke execute on function public.current_user_has_permission(text) from public, anon;
revoke execute on function public.current_user_is_admin() from public, anon;
revoke execute on function public.current_user_is_owner() from public, anon;
revoke execute on function public.current_user_role() from public, anon;

grant execute on function public.current_user_assigned_to_trip(uuid) to authenticated;
grant execute on function public.current_user_can_edit_content() to authenticated;
grant execute on function public.current_user_can_operate_trips() to authenticated;
grant execute on function public.current_user_has_permission(text) to authenticated;
grant execute on function public.current_user_is_admin() to authenticated;
grant execute on function public.current_user_is_owner() to authenticated;
grant execute on function public.current_user_role() to authenticated;

-- 3. Trigger-only SECURITY DEFINER functions:
-- Remove direct API execution. Existing trigger bindings remain in place.
-- Do not drop or recreate triggers as part of this ACL-only operation.
revoke execute on function public.guard_cms_trip_assignment() from public, anon;
revoke execute on function public.guard_payment_verification_update() from public, anon;
revoke execute on function public.guard_scoped_booking_update() from public, anon;
revoke execute on function public.handle_new_cms_user() from public, anon;
revoke execute on function public.issue_booking_invoice() from public, anon;
revoke execute on function public.seed_trip_checklist_defaults() from public, anon;
revoke execute on function public.sync_invoice_payment_state() from public, anon;

-- 4. Additional privileged/non-public functions:
-- These were already not intended as anonymous APIs. Explicitly ensure anon
-- cannot execute them; preserve existing authenticated/service_role grants.
revoke execute on function public.assign_cms_user_role(uuid,text,text) from public, anon;
revoke execute on function public.expire_expired_booking_holds(uuid) from public, anon;
revoke execute on function public.list_trip_assignable_members() from public, anon;
revoke execute on function public.record_booking_payment(uuid,payment_type,payment_method,numeric,timestamp with time zone,text,text) from public, anon;
revoke execute on function public.review_cms_registration(uuid,text,text,text) from public, anon;
revoke execute on function public.set_cms_account_status(uuid,text,text) from public, anon;

-- Orphan trigger-returning function: no trigger attachment was found.
-- Revoke public/anon direct execution; investigate separately whether it
-- should be attached to a trigger. Do not create or attach a trigger here.
revoke execute on function public.guard_operator_booking_update() from public, anon;

-- 5. Mutable search_path finding:
-- set_updated_at is SECURITY INVOKER and its body only calls now() and sets
-- NEW.updated_at. pg_catalog contains now(); no application schema is needed.
alter function public.set_updated_at() set search_path = pg_catalog;

-- 6. Verification queries (inspect results before COMMIT).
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
 'assign_cms_user_role','expire_expired_booking_holds',
 'list_trip_assignable_members','record_booking_payment',
 'review_cms_registration','set_cms_account_status',
 'guard_operator_booking_update','set_updated_at'
)
order by p.proname;

-- Expected:
-- * Public API functions: anon=true, authenticated=true.
-- * CMS/RLS helpers: anon=false, authenticated=true.
-- * Authenticated CMS RPCs: anon=false, authenticated=true.
-- * Trigger-only functions: anon=false; authenticated=false unless explicitly
--   granted for a documented non-trigger dependency.
-- * expire_expired_booking_holds: anon=false, authenticated=false,
--   service_role=true.
-- * set_updated_at config includes search_path=pg_catalog.
--
-- If results differ, ROLLBACK and investigate. Do not commit by assumption.
-- After all expected results and application tests are confirmed:
-- COMMIT;
-- Otherwise:
-- ROLLBACK;

