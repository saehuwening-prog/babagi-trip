# BABAGI Platform V2.0 — Data Model

## Product direction
- Flagship program: **Full Moon Escape**.
- Supporting experience families: SABA Laut, SABA Gunung, SABA Lembur.
- Public acquisition: destination/program pages and SEO Journal.
- Operations: CMS, booking management, participant records, and payment tracking.

## Data entities
- `programs`: reusable program identity and publishing state.
- `destinations`: destination profiles, location, gallery, and SEO metadata.
- `trip_schedules`: dated departures, price, booking fee, quota, itinerary, inclusions, exclusions, and trip status.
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

## Status model
- Program: `draft`, `published`, `archived`.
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

## Deployment sequence
1. Create a Supabase project.
2. Open SQL Editor and run `supabase/migrations/0001_initial_schema.sql`.
3. Create the first Auth user and assign the admin role using the SQL above.
4. Configure only the Supabase project URL and anon/publishable key in Vercel environment variables.
5. Implement the admin UI and server-side booking Edge Function.
6. Test RLS with an anonymous visitor, editor, and admin before production booking is enabled.

## Not yet implemented
This migration defines the database foundation only. It does not itself create a live Supabase project, admin login, admin UI, booking API, payment gateway, or atomic seat reservation function.
