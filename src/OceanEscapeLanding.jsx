import React from "react";
import { ArrowRight, MapPin, CalendarDays, Clock3, Waves } from "lucide-react";
import "./ocean-escape.css";

const photos = {
  hero: "https://images.unsplash.com/photo-1738528418555-32ca3188255b?auto=format&fit=crop&w=2400&q=90",
  biawak: "https://images.unsplash.com/photo-1738528418555-32ca3188255b?auto=format&fit=crop&w=1400&q=88",
  gosong: "https://images.unsplash.com/photo-1781436331655-baa6dfc31903?auto=format&fit=crop&w=1400&q=88",
  closing: "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=2000&q=88"
};

export default function OceanEscapeLanding({ go, websiteTrips = [] }) {
  const trip = websiteTrips.find(item => item.slug === "ocean-escape");
  const startBooking = () => go("booking", trip?.id || "");

  return (
    <main className="ocean-campaign oe-pas">
      <section className="oe-hero" style={{ backgroundImage: `linear-gradient(90deg, rgba(3,24,34,.68) 0%, rgba(3,24,34,.2) 68%, rgba(3,24,34,.08) 100%), url("${photos.hero}")` }}>
        <div className="oe-hero-top">
          <a className="oe-brand" href="/">BABAGI<span>MINDFUL TRIP</span></a>
          <button className="oe-nav-book" onClick={startBooking}>BOOKING <ArrowRight size={15}/></button>
        </div>
        <div className="oe-hero-content">
          <span className="oe-kicker">BABAGI PRESENTS · A MINDFUL TRIP</span>
          <h1>OCEAN<br/><i>ESCAPE.</i></h1>
          <p className="oe-hero-line">Sejenak, lepaskan semuanya.</p>
          <div className="oe-hero-meta">
            <span><MapPin size={15}/> Pulau Biawak & Pulau Gosong</span>
            <span><CalendarDays size={15}/> 5–6 Desember 2026</span>
            <span><Clock3 size={15}/> 2 Hari 1 Malam</span>
          </div>
          <div className="oe-hero-price">Rp888.000 <small>/ orang</small></div>
          <button className="oe-primary-cta" onClick={startBooking}>JOIN THE JOURNEY <ArrowRight size={17}/></button>
        </div>
        <span className="oe-hero-caption">LEAVE THE NOISE. FIND THE BLUE.</span>
      </section>

      <section className="oe-problem">
        <div className="oe-problem-title">
          <span className="oe-kicker oe-dark-kicker">01 — PROBLEM</span>
          <h2>Selalu tersedia<br/>untuk semua orang.<br/><i>Kapan untuk dirimu sendiri?</i></h2>
        </div>
        <p>Pekerjaan, pesan, tanggung jawab. Hari-hari terasa penuh, bahkan ketika sebenarnya kita butuh jeda.</p>
      </section>

      <section className="oe-agitate" style={{ backgroundImage: `linear-gradient(90deg, rgba(3,31,42,.08), rgba(3,31,42,.82)), url("${photos.closing}")` }}>
        <div className="oe-agitate-copy">
          <span className="oe-kicker">02 — AGITATE</span>
          <h2>Kamu boleh<br/><i>tidak selalu ada.</i></h2>
          <p>Tidak semua hal harus diselesaikan hari ini.<br/>Sesekali, beri ruang untuk dirimu sendiri.</p>
        </div>
      </section>

      <section className="oe-solution">
        <div className="oe-solution-copy">
          <span className="oe-kicker oe-dark-kicker">03 — SOLUTION</span>
          <h2>Pergi sejenak.<br/><i>Pulang ke diri.</i></h2>
          <p>Dua hari menjelajahi Pulau Biawak dan Pulau Gosong. Menikmati laut, mengenal kehidupan bawah air, dan menemukan pengalaman baru.</p>
          <div className="oe-activities">
            <span><Waves size={17}/> Snorkeling</span>
            <span><Waves size={17}/> Free Diving</span>
            <span><MapPin size={17}/> Island Exploration</span>
          </div>
        </div>
        <div className="oe-destinations">
          <figure><img src={photos.biawak} alt="Lanskap pulau tropis dan laut biru"/><figcaption>PULAU BIAWAK</figcaption></figure>
          <figure><img src={photos.gosong} alt="Pulau kecil dengan perairan laut jernih"/><figcaption>PULAU GOSONG</figcaption></figure>
        </div>
      </section>

      <section className="oe-final" style={{ backgroundImage: `linear-gradient(90deg, rgba(3,25,35,.78), rgba(3,25,35,.2)), url("${photos.hero}")` }}>
        <div className="oe-final-copy">
          <span className="oe-kicker">04 — YOUR TIME</span>
          <h2>Mungkin ini jeda<br/><i>yang sedang kamu butuhkan.</i></h2>
          <div className="oe-final-meta">5–6 DESEMBER 2026 <span/> 2 HARI 1 MALAM <span/> START BANDUNG</div>
          <div className="oe-final-price">Rp888.000 <small>/ orang</small></div>
          <button className="oe-primary-cta" onClick={startBooking}>JOIN OCEAN ESCAPE <ArrowRight size={17}/></button>
          <small className="oe-booking-note">Booking melalui website resmi BABAGI.</small>
        </div>
        <div className="oe-final-footer"><span>BABAGI · MINDFUL TRIP</span><span>PERGI SEJENAK. PULANG KE DIRI.</span></div>
      </section>
      <div className="oe-mobile-book"><span>Rp888.000 <small>/ orang</small></span><button onClick={startBooking}>BOOKING <ArrowRight size={16}/></button></div>
    </main>
  );
}
