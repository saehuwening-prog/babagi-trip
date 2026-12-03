import React from "react";
import { ArrowRight, ArrowUpRight, CalendarDays, MapPin, Waves, BriefcaseBusiness, MoonStar, Compass, Heart, Wind } from "lucide-react";
import "./ocean-escape.css";

const photos = {
  hero: "https://images.unsplash.com/photo-1510414842594-a61c69b5ae57?auto=format&fit=crop&w=2200&q=90",
  office: "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1200&q=85",
  ocean: "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1400&q=88",
  island: "https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&w=1400&q=88",
  boat: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1400&q=88"
};

const problems = [
  { n: "01", title: "Kerjaan seperti nggak ada ujungnya.", text: "Meeting, deadline, revisi, target. Satu selesai, muncul tiga pekerjaan baru. Bahkan setelah laptop ditutup, pikiran masih sibuk menyusun to-do list besok.", icon: BriefcaseBusiness },
  { n: "02", title: "Weekend cuma jadi waktu untuk memulihkan tenaga.", text: "Sabtu dipakai untuk tidur dan mengejar urusan yang tertunda. Minggu sore, rasa cemas menghadapi Senin mulai datang lagi.", icon: MoonStar },
  { n: "03", title: "Selalu terhubung, tapi jarang benar-benar hadir.", text: "Notifikasi terus masuk. Waktu bersama teman terasa sambil lalu. Bahkan saat libur, tangan masih refleks mencari ponsel.", icon: Heart }
];

const moments = [
  { title: "Explore", text: "Jelajahi Pulau Biawak dan Pulau Gosong, nikmati lanskap pesisir dari dekat." },
  { title: "Connect", text: "Berkenalan, berbagi cerita, dan menikmati perjalanan bersama teman-teman baru." },
  { title: "Discover", text: "Beri ruang untuk pengalaman baru, jauh dari pola hari yang itu-itu saja." },
  { title: "Reflect", text: "Nikmati jeda, dengarkan diri sendiri, dan pulang dengan perspektif yang lebih segar." }
];

export default function OceanEscapeLanding({ go, openTrip, websiteTrips = [] }) {
  const trip = websiteTrips.find(item => item.slug === "ocean-escape");
  const showTrip = () => trip ? openTrip(trip) : go("trips");
  const startBooking = () => trip?.id ? go("booking", trip.id) : go("trips");

  return <main className="ocean-campaign">
    <section className="oe-hero" style={{ backgroundImage: `linear-gradient(90deg,rgba(5,23,31,.72) 0%,rgba(5,23,31,.25) 58%,rgba(5,23,31,.08) 100%),url("${photos.hero}")` }}>
      <div className="oe-hero-inner">
        <span className="oe-kicker">BABAGI PRESENTS · MINDFUL TRIP</span>
        <h1>LEAVE THE NOISE.<br/><em>FIND THE BLUE.</em></h1>
        <p>Capek jadi orang yang harus selalu siap, selalu produktif, dan selalu baik-baik saja?</p>
        <p className="oe-hero-sub">Mungkin kamu nggak butuh motivasi baru. Kamu cuma butuh jeda.</p>
        <button className="oe-button oe-button-light" onClick={showTrip}>Temukan jedamu <ArrowRight size={17}/></button>
      </div>
      <div className="oe-hero-foot"><span>OCEAN ESCAPE</span><span>PULAU BIAWAK & PULAU GOSONG · 05—06 DES 2026</span></div>
    </section>

    <section className="oe-intro oe-wrap">
      <div className="oe-kicker oe-dark-kicker">LET'S BE HONEST</div>
      <div className="oe-intro-grid">
        <h2>Belakangan ini,<br/><em>kamu benar-benar hidup</em><br/>atau cuma menyelesaikan hari?</h2>
        <div><p>Bangun pagi, berangkat kerja, menghadapi target, pulang dengan kepala penuh. Besok diulang lagi.</p><p>Kamu mungkin menyebutnya tanggung jawab. Tapi jangan sampai seluruh waktumu habis untuk bertahan, sampai lupa menikmati hidup yang sedang dijalani.</p></div>
      </div>
    </section>

    <section className="oe-problem">
      <div className="oe-wrap oe-problem-layout">
        <div className="oe-problem-heading"><div className="oe-kicker">SOUNDS FAMILIAR?</div><h2>Kalau kamu relate dengan ini, mungkin kamu memang butuh <em>break.</em></h2><p>Bukan karena kamu kurang kuat. Ada kalanya kita perlu berhenti sebentar sebelum kembali melangkah.</p></div>
        <div className="oe-problem-list">{problems.map(({n,title,text,icon:Icon}) => <article className="oe-problem-item" key={n}><span className="oe-problem-number">{n}</span><div><h3>{title}</h3><p>{text}</p></div><Icon size={22} strokeWidth={1.4}/></article>)}</div>
      </div>
    </section>

    <section className="oe-agitate">
      <div className="oe-agitate-image"><img src={photos.office} alt="Suasana ruang kerja modern"/></div>
      <div className="oe-agitate-copy"><div className="oe-kicker">A LITTLE REMINDER</div><h2>Deadline bisa menunggu. <em>Hidupmu jangan terus ditunda.</em></h2><p>Kita sering bilang, “Nanti kalau kerjaan sudah lebih longgar.” Tapi pekerjaan selalu punya daftar berikutnya. Dan tanpa sadar, waktu untuk diri sendiri selalu jadi yang terakhir.</p><p>Jangan menunggu sampai benar-benar kehabisan tenaga untuk merasa pantas mengambil jeda.</p><span className="oe-quote">You deserve a break. Not because you're weak, but because you're human.</span></div>
    </section>

    <section className="oe-solution" style={{backgroundImage:`linear-gradient(180deg,rgba(8,35,45,.18),rgba(8,35,45,.88)),url("${photos.ocean}")`}}>
      <div className="oe-solution-content"><div className="oe-kicker">HERE'S YOUR SIGN</div><h2>Take a break.<br/><em>Take an Ocean Escape.</em></h2><p>Bayangkan suara ombak menggantikan notifikasi. Angin laut menggantikan pendingin ruangan. Dan untuk beberapa saat, kamu nggak perlu mengejar apa-apa.</p><p>Cukup hadir, menikmati perjalanan, dan membiarkan laut memberi ruang untuk bernapas.</p><button className="oe-button oe-button-light" onClick={showTrip}>Kenali Ocean Escape <ArrowRight size={17}/></button></div>
    </section>

    <section className="oe-experience oe-wrap">
      <div className="oe-experience-head"><div><div className="oe-kicker oe-dark-kicker">MORE THAN A GETAWAY</div><h2>Bukan cuma pergi.<br/><em>Tapi kembali terhubung.</em></h2></div><p>Ocean Escape dirancang sebagai mindful trip: perjalanan yang memberi ruang untuk menjelajah, berjumpa, dan menikmati momen tanpa harus terburu-buru.</p></div>
      <div className="oe-moments">{moments.map((item,index)=><article key={item.title}><span>0{index+1}</span><h3>{item.title}</h3><p>{item.text}</p></article>)}</div>
    </section>

    <section className="oe-destination">
      <div className="oe-destination-photo"><img src={photos.island} alt="Lanskap pulau dan laut tropis"/></div>
      <div className="oe-destination-copy"><div className="oe-kicker oe-dark-kicker">THE DESTINATION</div><h2>Pulau Biawak<br/><em>& Pulau Gosong</em></h2><p>Dua hari untuk menikmati lanskap laut dan pulau di pesisir Indramayu. Menjelajah, menikmati suasana, dan berbagi cerita sepanjang perjalanan.</p><div className="oe-destination-facts"><span><MapPin size={16}/> Indramayu, Jawa Barat</span><span><CalendarDays size={16}/> 5–6 Desember 2026</span><span><Waves size={16}/> 2 Hari 1 Malam</span></div><button className="oe-text-link" onClick={showTrip}>Lihat detail perjalanan <ArrowUpRight size={16}/></button></div>
    </section>

    <section className="oe-offer oe-wrap">
      <div className="oe-offer-card">
        <div><div className="oe-kicker">YOUR NEXT LITTLE ESCAPE</div><h2>OCEAN ESCAPE</h2><p>Pulau Biawak & Pulau Gosong · 5–6 Desember 2026</p></div>
        <div className="oe-offer-price"><span>INVESTASI PERJALANAN</span><strong>Rp777.000</strong><small>per orang</small><button className="oe-button oe-button-dark" onClick={startBooking}>Amankan seat <ArrowRight size={17}/></button></div>
      </div>
      <p className="oe-offer-note">Keberangkatan, ketersediaan seat, dan detail booking mengikuti konfirmasi jadwal dari tim BABAGI.</p>
    </section>

    <section className="oe-final" style={{backgroundImage:`linear-gradient(90deg,rgba(6,28,36,.78),rgba(6,28,36,.28)),url("${photos.boat}")`}}>
      <div className="oe-final-content"><div className="oe-kicker">YOUR TIME. YOUR JOURNEY.</div><h2>Kamu sudah cukup lama berlari.<br/><em>Sekarang, ambil jedamu.</em></h2><p>Tinggalkan sejenak kebisingan kota. Temukan kembali birunya laut.</p><button className="oe-button oe-button-light" onClick={startBooking}>Join Ocean Escape <ArrowRight size={17}/></button><span className="oe-final-brand">BABAGI · MINDFUL TRIP</span></div>
    </section>
  </main>;
}
