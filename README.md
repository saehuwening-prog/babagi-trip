# BABAGI Mindful Trip — V2

## Menjalankan project
1. Install Node.js (disarankan Node 20 atau lebih baru).
2. Ekstrak folder project.
3. Buka terminal pada folder project.
4. Jalankan:
   ```bash
   npm install
   npm run dev
   ```
5. Buka alamat lokal yang ditampilkan Vite.

## Build production
```bash
npm run build
npm run preview
```

## Konfigurasi wajib sebelum publikasi
- Buka `src/main.jsx`.
- Cari `const number = "628XXXXXXXXXX";`
- Ganti dengan nomor WhatsApp resmi BABAGI dalam format internasional tanpa tanda `+`.
- Periksa kembali harga, jadwal, fasilitas, dan itinerary di array `trips`.
- Ganti foto demo Unsplash dengan foto resmi BABAGI.

## Catatan
Ini adalah frontend React + Vite. Belum ada database, autentikasi, CMS, atau dashboard admin. Booking saat ini diteruskan ke WhatsApp setelah nomor resmi diisi.
