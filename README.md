# BABAGI Mindful Trip — Platform V2.0

Website publik BABAGI dengan **Full Moon Escape sebagai flagship program**, didukung halaman Upcoming Trip, destinasi, dan BABAGI Journal. Platform operasional dikembangkan bertahap melalui CMS, booking management, dan Supabase.

## Stack
- React + Vite
- Supabase PostgreSQL, Auth, dan Storage (database foundation disiapkan)
- Vercel deployment

## Menjalankan project lokal
```bash
npm install
npm run dev
``

Build production:
```bash
npm run build
npm run preview
``

## Database foundation
Schema awal berada di:
- `supabase/migrations/0001_initial_schema.sql`
- Dokumentasi: `docs/DATA_MODEL.md`

Untuk mengaktifkan database:
1. Buat project baru di Supabase.
2. Buka SQL Editor pada project tersebut.
3. Jalankan seluruh isi file migration di atas.
4. Buat user pertama melalui Supabase Authentication.
5. Ambil UUID user tersebut dan ikuti instruksi bootstrap admin di `docs/DATA_MODEL.md`.
6. Tambahkan `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` pada environment Vercel setelah integrasi client dibuat.

**Jangan pernah memasukkan Supabase service-role key ke frontend, repository, atau variabel yang diawali `VITE_`.**

## Status fitur
- [x] Website publik React + Vite
- [x] Navigasi lintas halaman
- [x] Full Moon Escape sebagai flagship section
- [x] BABAGI Journal frontend starter
- [x] Supabase initial relational schema dan RLS foundation
- [ ] Supabase project live dan credentials
- [ ] Admin authentication
- [ ] CMS programs, destinations, trip schedules, articles
- [ ] Booking API dengan validasi kuota atomik
- [ ] Booking management dan verifikasi pembayaran
- [ ] SEO publishing workflow dan sitemap

## Catatan konten
Artikel Journal yang tampil saat ini adalah starter content frontend, belum merupakan artikel SEO final yang sudah melalui editorial review. Data trip pada frontend juga masih contoh/statis sampai CMS terhubung. Periksa kembali tanggal, harga, fasilitas, dan kebijakan sebelum menerima booking publik.

Booking fee ditentukan sebagai nominal per peserta pada masing-masing jadwal. Booking fee hangus jika peserta membatalkan; sisa pembayaran ditagihkan setelah keberangkatan dikonfirmasi.
