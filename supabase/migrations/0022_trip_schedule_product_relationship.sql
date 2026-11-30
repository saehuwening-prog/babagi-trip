-- BABAGI CMS V1.0 — canonical Product Trip -> Schedule relationship.
-- Migration 0022 was applied to Supabase project babagi-platform.
--
-- Canonical relationship:
--   programs -> trip_products -> trip_schedules
-- Booking remains schedule-level through bookings.trip_schedule_id.
--
-- trip_schedules.program_id is retained as a deprecated compatibility field.
-- It is derived from trip_schedules.trip_product_id and must not be treated
-- as the canonical schedule-to-program relationship.

DO $preflight$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.trip_schedules s
    LEFT JOIN public.trip_products p ON p.id = s.trip_product_id
    WHERE s.trip_product_id IS NULL OR p.id IS NULL
  ) THEN
    RAISE EXCEPTION 'Migration 0022 blocked: trip_schedules contains a missing or invalid trip_product_id';
  END IF;
END
$preflight$;

-- Product is the source of truth. Align the legacy compatibility field
-- before enforcing the canonical relationship.
UPDATE public.trip_schedules s
SET program_id = p.program_id
FROM public.trip_products p
WHERE p.id = s.trip_product_id
  AND s.program_id IS DISTINCT FROM p.program_id;

ALTER TABLE public.trip_schedules
  ALTER COLUMN trip_product_id SET NOT NULL;

-- Keep program_id temporarily for compatibility with older readers,
-- but always derive it from trip_product_id on schedule writes.
CREATE OR REPLACE FUNCTION public.sync_trip_schedule_program_compat()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $function$
BEGIN
  IF NEW.trip_product_id IS NULL THEN
    RAISE EXCEPTION 'trip_product_id is required for every trip schedule'
      USING ERRCODE = '23502';
  END IF;

  SELECT p.program_id
    INTO NEW.program_id
  FROM public.trip_products p
  WHERE p.id = NEW.trip_product_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'trip_product_id % does not reference an existing trip product', NEW.trip_product_id
      USING ERRCODE = '23503';
  END IF;

  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trip_schedules_sync_program_compat
  ON public.trip_schedules;

CREATE TRIGGER trip_schedules_sync_program_compat
BEFORE INSERT OR UPDATE ON public.trip_schedules
FOR EACH ROW
EXECUTE FUNCTION public.sync_trip_schedule_program_compat();

-- If a product is reassigned to another program, keep legacy schedule reads
-- synchronized in the same transaction.
CREATE OR REPLACE FUNCTION public.sync_trip_schedules_program_compat_from_product()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $function$
BEGIN
  IF NEW.program_id IS DISTINCT FROM OLD.program_id THEN
    UPDATE public.trip_schedules
    SET program_id = NEW.program_id
    WHERE trip_product_id = NEW.id
      AND program_id IS DISTINCT FROM NEW.program_id;
  END IF;

  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trip_products_sync_schedule_program_compat
  ON public.trip_products;

CREATE TRIGGER trip_products_sync_schedule_program_compat
AFTER UPDATE OF program_id ON public.trip_products
FOR EACH ROW
EXECUTE FUNCTION public.sync_trip_schedules_program_compat_from_product();

-- Enforce that the compatibility program_id belongs to the selected product.
-- Deferred validation allows the product-update trigger above to synchronize
-- its schedules before transaction commit.
ALTER TABLE public.trip_products
  ADD CONSTRAINT trip_products_id_program_id_key UNIQUE (id, program_id);

ALTER TABLE public.trip_schedules
  ADD CONSTRAINT trip_schedules_product_program_match_fkey
  FOREIGN KEY (trip_product_id, program_id)
  REFERENCES public.trip_products (id, program_id)
  ON DELETE RESTRICT
  DEFERRABLE INITIALLY DEFERRED;

COMMENT ON COLUMN public.trip_schedules.trip_product_id IS
  'Required canonical relationship to trip_products; source of truth for schedule product.';

COMMENT ON COLUMN public.trip_schedules.program_id IS
  'Legacy compatibility field. Automatically derived from trip_product_id; do not use as the canonical schedule relationship.';
