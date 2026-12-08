import React from "react";
import { ArrowRight, MapPin, CalendarDays, Clock3, Waves, Compass, Camera, Heart, ShieldCheck, Utensils, Anchor, Check, X } from "lucide-react";
import "./ocean-escape.css";

const photos = {
  hero: "https://www.palmshorizons.com/_next/image?q=75&url=%2Fimages%2Fblog%2Fsnorkeling-top-spots-philippines.webp&w=3840",
  biawak: "https://www.etendues-sauvages.com/app/uploads/2024/09/02seychelles_blue_safari_alphonse_island_024.jpg",
  gosong: "https://images.pexels.com/photos/36709209/pexels-photo-36709209.jpeg?auto=compress&cs=tinysrgb&w=1600",
  sea: "https://www.palmshorizons.com/_next/image?q=75&url=%2Fimages%2Fblog%2Fsnorkeling-top-spots-philippines.webp&w=3840"
};

function SectionLabel({ children }) {
  return <span className="oe-section-label">{children}</span>;
}

export default function OceanEscapeLanding({ go, websiteTrips = [] }) {
  const trip = websiteTrips.find(item => item.slug === "ocean-escape");
  const startBooking = () => { if (trip?.id) go("booking", trip.id); };
  const formatIDR = value => new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(Number(value || 0));
  if (!trip) return <main className="ocean-campaign oe-page"><section className="oe-pause"><SectionLabel>OCEAN ESCAPE</SectionLabel><h2>Jadwal perjalanan<br/><i>belum tersedia.</i></h2><p>Informasi Ocean Escape akan ditampilkan kembali setelah jadwal dipublikasikan melalui CMS BABAGI.</p></section></main>;

  return (
    <main className="ocean-campaign oe-page">
      <section className="oe-hero" style={{ backgroundImage: `linear-gradient(90deg, rgba(0,65,91,.48), rgba(0,65,91,.04)), url("${photos.hero}")` }}>
        <div className="oe-hero-top">
          <a className="oe-brand" href="/">BABAGI<span>MINDFUL TRIP</span></a>
          <button className="oe-nav-book" onClick={startBooking}>BOOK YOUR SEAT <ArrowRight size={15}/></button>
        </div>
        <div className="oe-hero-content">
          <span className="oe-kicker">A LITTLE TIME FOR YOURSELF</span>
          <h1>OCEAN<br/><i>ESCAPE.</i></h1>
          <p className="oe-hero-line">Pergi sejenak. Pulang ke diri.</p>
          <p className="oe-hero-intro">Dua hari menikmati laut, menjelajahi pulau, dan memberi ruang untuk diri sendiri.</p>
          <div className="oe-hero-meta">
            <span><MapPin size={15}/> Pulau Biawak & Pulau Gosong · Indramayu</span>
            <span><CalendarDays size={15}/> {trip.date}</span>
            <span><Clock3 size={15}/> 2 Hari 1 Malam · Start Bandung</span>
          </div>
          <div className="oe-hero-price">Rp{formatIDR(trip.price)} <small>/ orang</small></div>
          <button className="oe-primary-cta" onClick={startBooking}>LIHAT & BOOKING TRIP <ArrowRight size={17}/></button>
        </div>
        <span className="oe-hero-caption">LEAVE THE NOISE. FIND THE BLUE.</span>
      </section>

      <section className="oe-pause">
        <SectionLabel>TAKE A BREATH</SectionLabel>
        <h2>Hari-hari terasa penuh.<br/><i>Sisakan waktu untuk dirimu.</i></h2>
        <p>Kamu boleh tidak selalu ada. Sesekali, tinggalkan rutinitas sebentar dan nikmati waktu tanpa terburu-buru.</p>
      </section>

      <section className="oe-experience">
        <div className="oe-experience-copy">
          <SectionLabel>THE EXPERIENCE</SectionLabel>
          <h2>Bukan cuma pindah tempat.<br/><i>Rasakan pengalaman laut.</i></h2>
          <p>Jelajahi dua pulau dengan suasana yang berbeda. Nikmati aktivitas laut, temukan kehidupan bawah air, dan bawa pulang cerita baru.</p>
          <div className="oe-feature-grid">
            <div><Waves/><strong>Snorkeling</strong><small>Menikmati dunia bawah laut</small></div>
            <div><Compass/><strong>Freediving</strong><small>Mengenal pengalaman menyelam</small></div>
            <div><Anchor/><strong>Island exploration</strong><small>Menjelajahi Pulau Biawak & Gosong</small></div>
            <div><Heart/><strong>Mindful moment</strong><small>Memberi jeda untuk diri sendiri</small></div>
          </div>
        </div>
        <div className="oe-destinations">
          <figure><img src={photos.biawak} alt="Foto ilustrasi lanskap pulau dan laut"/><figcaption><b>01</b><span>PULAU BIAWAK</span></figcaption></figure>
          <figure><img src={photos.gosong} alt="Foto ilustrasi perairan dan pulau kecil"/><figcaption><b>02</b><span>PULAU GOSONG</span></figcaption></figure>
          <small className="oe-photo-note">Foto ilustrasi, bukan dokumentasi aktual lokasi.</small>
        </div>
      </section>

      <section className="oe-itinerary">
        <div className="oe-section-heading">
          <SectionLabel>THE JOURNEY · 2 DAYS 1 NIGHT</SectionLabel>
          <h2>Dua hari untuk<br/><i>menikmati jeda.</i></h2>
        </div>
        <div className="oe-day-grid">
          <article className="oe-day-card">
            <span className="oe-day-number">DAY 01</span>
            <h3>Pulau Biawak</h3>
            <p>Perjalanan dimulai dari Bandung menuju Indramayu, lalu menyeberang menuju Pulau Biawak.</p>
            <ul>
              <li>Berangkat dari Bandung menuju Indramayu</li>
              <li>Penyeberangan menuju Pulau Biawak</li>
              <li>Eksplorasi Pulau Biawak</li>
              <li>Kembali ke mess / penginapan dan beristirahat</li>
            </ul>
          </article>
          <article className="oe-day-card oe-day-card-dark">
            <span className="oe-day-number">DAY 02</span>
            <h3>Pulau Gosong</h3>
            <p>Pagi hari menuju Pulau Gosong untuk menikmati aktivitas laut dan mengenal kehidupan bawah air.</p>
            <ul>
              <li>Aktivitas laut sekitar 2–3 jam</li>
              <li>Snorkeling, freediving, dan eksplorasi</li>
              <li>Mengenal kehidupan laut dan terumbu karang</li>
              <li>Kembali ke mess, bersih-bersih, checkout, lalu menyeberang kembali</li>
              <li>Perjalanan pulang menuju Bandung</li>
            </ul>
          </article>
        </div>
      </section>

      <section className="oe-package">
        <div className="oe-package-top">
          <div><SectionLabel>TRIP PACKAGE</SectionLabel><h2>Semua yang perlu<br/><i>kamu ketahui.</i></h2></div>
          <div className="oe-package-price"><small>PAKET / ORANG</small><strong>Rp{formatIDR(trip.price)}</strong><span>2 hari 1 malam</span></div>
        </div>
        <div className="oe-inclusion-grid">
          <div className="oe-inclusion">
            <h3><Check/> Termasuk dalam paket</h3>
            <ul><li>Transport Bandung–Indramayu pulang-pergi</li><li>Perahu nelayan untuk penyeberangan pulang-pergi</li><li>Akomodasi 1 malam</li></ul>
          </div>
          <div className="oe-exclusion">
            <h3><X/> Belum termasuk</h3>
            <ul><li>Makan dan minum pribadi</li><li>Sewa perlengkapan dan layanan aktivitas tambahan</li><li>Dokumentasi aktivitas tambahan</li></ul>
          </div>
        </div>
        <p className="oe-provision"><Utensils size={18}/> Peserta membawa bekal makanan dan minuman masing-masing.</p>
      </section>

      <section className="oe-addons">
        <div className="oe-addon-heading">
          <SectionLabel>MAKE IT YOUR OWN</SectionLabel>
          <h2>Pilih pengalaman<br/><i>tambahanmu.</i></h2>
          <p>Aktivitas tambahan bersifat opsional. Harga mengikuti penawaran vendor lokal dan dibayarkan terpisah langsung kepada vendor.</p>
        </div>
        <div className="oe-addon-list">
          <article><div className="oe-addon-icon"><Camera/></div><div><h3>Snorkeling Documentation</h3><p>Dokumentasi foto dan video bawah air, termasuk 1 video edit.</p></div><strong>Rp150.000<small>/ orang</small></strong></article>
          <article><div className="oe-addon-icon"><Waves/></div><div><h3>Freedive Documentation</h3><p>Dokumentasi foto dan video saat freediving, termasuk 1 video edit.</p></div><strong>Rp185.000<small>/ orang</small></strong></article>
          <article><div className="oe-addon-icon"><Compass/></div><div><h3>Additional Paddling</h3><p>Paddle board, dokumentasi drone, 1 video edit, 4 foto, video paddling 1 menit, dan life vest.</p></div><strong>Rp180.000<small>/ orang</small></strong></article>
        </div>
        <p className="oe-vendor-note">Tidak ada markup BABAGI pada layanan tambahan ini. Pembayaran layanan masuk kepada vendor lokal.</p>
      </section>

      <section className="oe-ocean-care" style={{ backgroundImage: `linear-gradient(90deg,rgba(0,65,88,.62),rgba(0,65,88,.18)),url("${photos.sea}")` }}>
        <div className="oe-ocean-care-inner">
          <SectionLabel>RESPECT THE OCEAN</SectionLabel>
          <h2>Menikmati laut juga berarti<br/><i>belajar menjaganya.</i></h2>
          <p>Sebagian jenis karang masif hanya tumbuh sekitar 1 cm dalam setahun. Keindahan yang kita nikmati hari ini membutuhkan waktu bertahun-tahun untuk tumbuh.</p>
          <strong>Jangan menyentuh, menginjak, atau mengambil karang.</strong>
        </div>
      </section>

      <section className="oe-local">
        <div><SectionLabel>EAT LOCAL, SUPPORT LOCAL</SectionLabel><h2>Perjalanan yang ikut<br/><i>menggerakkan ekonomi lokal.</i></h2></div>
        <p>Selama di pulau, peserta dapat membeli makanan atau ikan segar langsung dari masyarakat dan nelayan setempat, sesuai ketersediaan dan harga hari itu. Pilihan sederhana untuk ikut mendukung ekonomi lokal.</p>
      </section>

      <section className="oe-faq">
        <div className="oe-faq-heading"><SectionLabel>GOOD TO KNOW</SectionLabel><h2>Sebelum<br/><i>berangkat.</i></h2></div>
        <div className="oe-faq-list">
          <details><summary>Apakah harus bisa berenang untuk ikut?</summary><p>Tidak harus. Aktivitas air didampingi instruktur vendor berpengalaman. Peserta tetap wajib mengikuti arahan instruktur dan ketentuan keselamatan.</p></details>
          <details><summary>Apakah perlengkapan aktivitas tersedia?</summary><p>Sewa perlengkapan tersedia melalui vendor. Biaya mengikuti ketentuan vendor.</p></details>
          <details><summary>Apakah makan dan minum sudah termasuk?</summary><p>Belum termasuk. Peserta membawa bekal masing-masing. Peserta juga dapat membeli makanan atau ikan segar dari masyarakat setempat jika tersedia.</p></details>
          <details><summary>Bagaimana jika cuaca tidak memungkinkan?</summary><p>Jika BABAGI membatalkan perjalanan karena cuaca buruk atau kondisi laut tidak aman, seluruh pembayaran yang telah diterima BABAGI dikembalikan 100%.</p></details>
          <details><summary>Bagaimana ketentuan pembatalan oleh peserta?</summary><p>Booking Fee mengikuti nominal pada jadwal yang dipublikasikan. Ketentuan pembatalan mengikuti informasi resmi saat pendaftaran.</p></details>
        </div>
      </section>

      <section className="oe-final" style={{ backgroundImage: `linear-gradient(90deg,rgba(0,65,88,.56),rgba(0,65,88,.12)),url("${photos.hero}")` }}>
        <div className="oe-final-copy">
          <SectionLabel>YOUR TIME, YOUR OCEAN</SectionLabel>
          <h2>Kalau memang butuh jeda,<br/><i>mungkin ini waktunya.</i></h2>
          <div className="oe-final-meta">5–6 DESEMBER 2026 <span/> 2 HARI 1 MALAM <span/> START BANDUNG</div>
          <div className="oe-final-price">Rp{formatIDR(trip.price)} <small>/ orang</small></div>
          <p className="oe-booking-fee">Booking Fee Rp{formatIDR(trip.bookingFee)} / orang</p>
          <button className="oe-primary-cta" onClick={startBooking}>BOOK OCEAN ESCAPE <ArrowRight size={17}/></button>
          <small className="oe-booking-note">Pendaftaran dilanjutkan melalui sistem booking BABAGI.</small>
        </div>
        <div className="oe-final-footer"><span>BABAGI · MINDFUL TRIP</span><span>PERGI SEJENAK. PULANG KE DIRI.</span></div>
      </section>
      <div className="oe-mobile-book"><span>Rp{formatIDR(trip.price)} <small>/ orang</small></span><button onClick={startBooking}>BOOKING <ArrowRight size={16}/></button></div>
    </main>
  );
}
