# BABAGI bilingual content and SEO rules

BABAGI supports Indonesian (`id`) and English (`en`) as separate content locales.

## Protected names
Do not translate, localize, or rewrite these brand/program names:
- Full Moon Escape
- SABA Laut
- SABA Gunung
- SABA Lembur
- Nature Blending
- BABAGI

Translate the supporting descriptions, navigation, article body, itinerary, inclusions, exclusions, form labels, booking instructions, and SEO metadata. Destination proper names remain in their official/local form.

## SEO publishing
- Each language version needs its own localized title, excerpt, article body, SEO title, and SEO description.
- Use a locale-specific slug for each article translation.
- Publish reciprocal language links using `hreflang="id"` and `hreflang="en"`.
- Each localized URL should have a self-referencing canonical URL.
- Keep the same protected brand/program names in both languages.
- Do not publish an English page with Indonesian article body as a fallback. If a translation is not ready, keep that locale unpublished or clearly offer the other language.
- Generate sitemap entries for each published locale URL.

## Database
Run migrations in order:
1. `0001_initial_schema.sql`
2. `0002_bilingual_content.sql`

Migration 0002 creates separate translation records for programs, destinations, trip schedules, and Journal articles. This allows one content record to have Indonesian and English versions without duplicating operational booking data.

## Current frontend
The language toggle switches Indonesian and English copy in the React frontend. The current UI content is starter copy; the production SEO implementation still needs locale-specific public routes, canonical/hreflang tags, sitemap generation, and CMS translation fields connected to Supabase.
