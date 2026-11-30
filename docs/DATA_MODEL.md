# BABAGI Platform V2.0 — Data Model

## Product direction
- Flagship program: **Full Moon Escape**.
- Supporting experience families: SABA Laut, SABA Gunung, SABA Lembur.
- Public acquisition: destination/program pages and SEO Journal.
- Operations: CMS, booking management, participant records, and payment tracking.

## Core content model

The trip catalogue uses a parent-child model:

- `programs`: reusable program identity and publishing state (for example, SABA Laut or SABA Gunung).
- `trip_products`: reusable trip product/content identity under one program. Holds the public-facing title, slug, trip type, meeting point, descriptions, images, highlights, itinerary, inclusions, exclusions, and publication state.
- `trip_schedules`: dated departures for a trip product. Holds departure dates, price, booking fee, quota, booking window, departure status, and schedule-specific operational details.
- `trip_schedules.trip_product_id` is the required relationship from a departure schedule to its product.
- `trip_products.program_id` identifies the program that owns the product.
- `trip_schedules.program_id` is a deprecated compatibility column during the transition. The authoritative program relationship is `trip_schedules.trip_product_id -> trip_products.program_id`. New Trip CMS does not write the deprecated schedule column.

Public trip discovery reads published schedules joined to their published trip product. The product supplies reusable public content; the schedule supplies departure-specific dates, price, booking fee, quota, and status. A booking must continue to reference the schedule ID, not the product ID.

## Other data entities
- `destinations`: destination profiles, location, gallery, and SEO metadata.
- `trip_schedule_destinations`: many-to-many relation between a scheduled trip and destinations.
- `articles`: SEO journal with slug, Markdown body, category, tags, canonical URL, and social metadata.
- `bookings`: booking contact, participant count, immutable price/booking-fee snapshots, booking state, and payment totals.
- `participants`: individual participant records under a booking.
- `payments`: booking fee, balance, and refund transactions with verification metadata.
- `profiles`: authenticated CMS users and roles.
- `site_settings`: controlled public configuration.

## Important operational rules
1. A booking is not confirmed merely because a form was submitted.
2. Booking status and payment status are separate fields.
3. Booking fee is configured per trip schedule; it is not assumed to be a percentage.
4. If a participant cancels, the booking fee is non-refundable under the current BABAGI policy.
5. The remaining balance is collected after departure is confirmed.
6. Price and booking-fee values are copied into the booking as snapshots so later price edits do not rewrite historical bookings.
7. Public clients cannot read participant, booking, or payment records.
8. Public booking creation must be implemented through a trusted server/Edge Function. That function must validate schedule status, date window, quota, participant count, and duplicate submissions, and reserve seats atomically.
9. A booking references `trip_schedule_id`; it must not be migrated to a product-level reference because the schedule is the actual departure being booked.

## Status model
- Program: `draft`, `published`, `archived`.
- Trip product publication: `draft`, `published`, `archived`.
- Trip schedule: `draft`, `published`, `full`, `closed`, `cancelled`, `completed`.
- Booking: `pending`, `awaiting_booking_fee`, `confirmed`, `cancelled`, `completed`.
- Payment: `unpaid`, `partial`, `paid`, `refunded`.

## Roles
- `admin`: manage all content, users, settings, bookings, participants, and payments.
- `editor`: manage programs, destinations, schedules, articles, and operational booking records.
- Public visitors: read published content only. No direct public read/write access to customer data.

## First administrator
After creating the first Supabase Auth user, set that user's profile role to `admin` using the SQL Editor in Supabase. Do not expose a service-role key in Vite environment variables.

```sql
insert into public.profiles (id, full_name, role)
values ('YOUR_AUTH_USER_UUID', 'BABAGI Admin', 'admin')
on conflict (id) do update set role = 'admin';
```

## Database migration sequence
Apply migration files in numeric order to the intended Supabase project. Migration `0022_trip_schedule_product_relationship.sql` enforces that every schedule has a valid trip product and checks that the legacy schedule program reference agrees with the product's program before enforcing the relationship.

Migration 0022 has been prepared and validated against the repaired data, but it must still be applied to the live Supabase project as a separately approved deployment step. Do not drop `trip_schedules.program_id` in this migration. Remove that compatibility column only in a later contract migration after all deployed consumers have stopped using it and production behavior has been verified.

## Deployment and verification sequence
1. Confirm the target Supabase project and take a recoverable backup before schema changes.
2. Apply pending migrations in numeric order, including migration 0022, only after reviewing the target project and approving the production change.
3. Verify there are no schedules with a null `trip_product_id` and no schedule/product program mismatches.
4. Verify the public catalogue only exposes published trip products and published schedules.
5. Verify a public booking still stores the selected `trip_schedule_id`, and that booking creation validates schedule availability and reserves quota atomically.
6. Test RLS with an anonymous visitor, editor, and admin before production booking is enabled.
7. Configure only the Supabase project URL and anon/publishable key in Vercel environment variables.

## Not yet implemented / deployment-dependent
This data model does not by itself prove that a live Supabase project has every migration applied, that admin login is enabled, or that booking creation and atomic seat reservation are production-ready. Verify those capabilities in the target environment before accepting live bookings.
