import React, { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { ArrowRight, ArrowUpRight, Menu, X, MapPin, CalendarDays, Clock3, Users, Check, ChevronDown, Instagram, MessageCircle, Compass } from "lucide-react";
import "./styles.css";

const trips = [
  {
    slug: "ocean-escape", category: "laut", program: "SABA Laut", title: "Ocean Escape",
    location: "Pulau Biawak & Pulau Gosong, Indramayu", date: "5–6 Desember 2026",
    duration: "2 Hari 1 Malam", price: 777000, status: "Jadwal tersedia",
    image: "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1400&q=85",
    short: "Jeda kecil untuk menikmati laut, pulau, dan kebersamaan.",
    description: "Dua hari untuk menikmati lanskap Pulau Biawak dan Pulau Gosong. Perjalanan ini dirancang sebagai ruang untuk menepi sejenak, menikmati alam pesisir, dan membangun perjumpaan yang hangat.",
    highlights: ["Menjelajah Pulau Biawak", "Menikmati Pulau Gosong", "Perjalanan perahu nelayan", "Waktu santai dan kebersamaan"],
    itinerary: [
      ["Hari 1", "Berkumpul di Bandung, perjalanan menuju Indramayu, menyeberang menuju Pulau Biawak, menikmati kawasan pulau, makan malam dan istirahat."],
      ["Hari 2", "Menikmati suasana pagi, perjalanan menuju Pulau Gosong menyesuaikan kondisi laut, kembali ke daratan dan perjalanan pulang."]
    ],
    includes: ["Transportasi sesuai titik keberangkatan yang ditetapkan", "Perahu penyeberangan PP", "Akomodasi sesuai paket", "Makan sesuai itinerary", "Pendamping perjalanan BABAGI"],
    excludes: ["Pengeluaran pribadi", "Makan di luar fasilitas paket", "Biaya tambahan akibat kondisi di luar kendali penyelenggara"]
  },
  {
    slug: "mountain-stillness", category: "gunung", program: "SABA Gunung", title: "Mountain Stillness",
    location: "Jawa Barat", date: "Jadwal menyusul", duration: "Disesuaikan program",
    price: null, status: "Segera hadir",
    image: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1400&q=85",
    short: "Berjalan lebih pelan, menghirup udara segar, dan menyatu dengan alam.",
    description: "Pengalaman menjelajah lanskap pegunungan dengan ritme yang seimbang. Ada ruang untuk berjalan, berhenti, mengamati, dan menikmati alam tanpa terburu-buru.",
    highlights: ["Jelajah alam", "Nature Blending", "Waktu hening dan refleksi", "Kebersamaan kelompok"],
    itinerary: [["Rangkaian perjalanan", "Rute, durasi, dan aktivitas akan diumumkan bersama jadwal resmi."]],
    includes: ["Detail fasilitas diumumkan pada saat trip dibuka"],
    excludes: ["Akan diinformasikan pada detail program"]
  },
  {
    slug: "stories-of-lembur", category: "lembur", program: "SABA Lembur", title: "Stories of Lembur",
    location: "Destinasi lokal pilihan", date: "Jadwal menyusul", duration: "Disesuaikan program",
    price: null, status: "Segera hadir",
    image: "https://images.unsplash.com/photo-1518005020951-eccb494ad742?auto=format&fit=crop&w=1400&q=85",
    short: "Mengenal tempat melalui cerita, budaya, dan kehidupan masyarakat lokal.",
    description: "Perjalanan untuk mengenal sebuah tempat dari dekat. Bukan hanya datang dan melihat, tetapi membuka ruang untuk mendengar cerita, memahami keseharian, dan berjumpa dengan masyarakat lokal.",
    highlights: ["Cerita dan budaya lokal", "Perjumpaan komunitas", "Kuliner dan keseharian", "Pengalaman berbasis tempat"],
    itinerary: [["Rangkaian perjalanan", "Destinasi, agenda, dan aktivitas akan diumumkan bersama jadwal resmi."]],
    includes: ["Detail fasilitas diumumkan pada saat trip dibuka"],
    excludes: ["Akan diinformasikan pada detail program"]
  }
];

const money = (n) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);
function App() {
  const [page, setPage] = useState("home");
  const [journalArticle, setJournalArticle] = useState(null);
  const [selected, setSelected] = useState(trips[0]);
  const [filter, setFilter] = useState("semua");
  const [menuOpen, setMenuOpen] = useState(false);
  const [bookingName, setBookingName] = useState("");
  const [bookingPhone, setBookingPhone] = useState("");
  const [bookingTrip, setBookingTrip] = useState("Ocean Escape");
  const [bookingCount, setBookingCount] = useState("1");
  const [bookingDate, setBookingDate] = useState("5–6 Desember 2026");

  const visibleTrips = useMemo(() => filter === "semua" ? trips : trips.filter(t => t.category === filter), [filter]);
  const go = (target) => { setPage(target); setMenuOpen(false); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const openTrip = (trip) => { setSelected(trip); setPage("detail"); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const wa = (message) => {
    const number = "628XXXXXXXXXX"; // Ganti dengan nomor WhatsApp resmi BABAGI.
    if (number.includes("X")) { alert("Nomor WhatsApp resmi BABAGI belum diatur. Ganti variabel number di src/main.jsx."); return; }
    window.open(`https://wa.me/${number}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
  };
  const submitBooking = (e) => {
    e.preventDefault();
    wa(`Halo BABAGI, saya ${bookingName}. Nomor WhatsApp: ${bookingPhone}. Saya ingin bertanya/booking ${bookingTrip}, tanggal ${bookingDate}, untuk ${bookingCount} peserta. Mohon informasi selanjutnya.`);
  };

  return <div>
    <header className={`site-header ${page === "home" ? "on-hero" : "on-light"}`}>
      <div className="container nav">
        <button className="wordmark" onClick={() => go("home")} aria-label="BABAGI Mindful Trip — Beranda"><img src="/logo-babagi-dark.svg" alt="BABAGI" /></button>
        <nav className={menuOpen ? "nav-links open" : "nav-links"}>
          <button onClick={() => go("home")}>Beranda</button>
          <button onClick={() => { go("home"); setTimeout(() => document.getElementById("full-moon-escape")?.scrollIntoView({behavior:"smooth"}), 80); }}>Full Moon Escape</button>
          <button onClick={() => go("trips")}>Upcoming Trip</button>
          <button onClick={() => go("journal")}>Journal</button>
          <button onClick={() => { go("home"); setTimeout(() => document.getElementById("approach")?.scrollIntoView({behavior:"smooth"}), 80); }}>Our Approach</button>
          <button className="nav-cta" onClick={() => go("booking")}>Mulai Perjalanan <ArrowUpRight size={14}/></button>
        </nav>
        <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu">{menuOpen ? <X/> : <Menu/>}</button>
      </div>
    </header>

    {page === "home" && <Home go={go} openTrip={openTrip}/>}
    {page === "journal" && <JournalPage go={go} openArticle={(article) => {setJournalArticle(article);go("article");}}/>}
    {page === "article" && journalArticle && <JournalArticle article={journalArticle} go={go}/>}
    {page === "trips" && <TripListing filter={filter} setFilter={setFilter} visibleTrips={visibleTrips} openTrip={openTrip} go={go}/>}
    {page === "detail" && <TripDetail trip={selected} go={go}/>}
    {page === "booking" && <BookingForm {...{bookingName,setBookingName,bookingPhone,setBookingPhone,bookingTrip,setBookingTrip,bookingCount,setBookingCount,bookingDate,setBookingDate,submitBooking}}/>}

    <Footer go={go}/>
  </div>;
}

function HeaderSpace(){ return <div className="header-space"/>; }
function Home({go,openTrip}) {
  return <>
    <section className="hero">
      <div className="container hero-content"><div className="eyebrow light">BABAGI flagship experience</div><h1>Full Moon<br/>Escape.</h1><p>Satu perjalanan mindful setiap bulan, mengikuti momentum bulan purnama. Menemukan ruang untuk terhubung dengan alam, tempat, dan diri sendiri.</p><button className="button light-button" onClick={() => document.getElementById("full-moon-escape")?.scrollIntoView({behavior:"smooth"})}>Kenali Full Moon Escape <ArrowRight size={16}/></button></div>
      <div className="hero-caption">GO BEYOND THE DESTINATION — BABAGI</div>
    </section>
    <section className="intro container section-pad"><div><div className="eyebrow">Tentang BABAGI</div><h2>Melangkah keluar.<br/>Kembali lebih utuh.</h2><span className="serif-note">Mindful Trip Operator</span></div><p className="intro-text">BABAGI merancang perjalanan dengan ritme yang lebih seimbang. Ada waktu untuk menjelajah, menikmati tempat, mengenal cerita lokal, dan memberi ruang bagi diri untuk hadir sepenuhnya. Setiap perjalanan kami susun dengan perhatian pada pengalaman, bukan sekadar daftar destinasi.</p></section>
    <section className="photo-mosaic container" aria-label="Suasana perjalanan BABAGI"><div className="mosaic-copy"><div className="eyebrow">Moments along the way</div><h2>Tempat baru.<br/>Rasa yang berbeda.</h2><p>Ruang untuk menikmati lanskap, bertemu cerita, dan hadir sepenuhnya dalam setiap perjalanan.</p></div><figure className="mosaic-large"><img src="https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1500&q=90" alt="Danau dan pegunungan di pagi hari"/><figcaption>Find your own rhythm</figcaption></figure><figure className="mosaic-small mosaic-top"><img src="https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=900&q=85" alt="Ombak dan pesisir"/><figcaption>Meet the ocean</figcaption></figure><figure className="mosaic-small mosaic-bottom"><img src="https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?auto=format&fit=crop&w=900&q=85" alt="Perkampungan dan kehidupan lokal"/><figcaption>Connect with places</figcaption></figure></section>
    <section className="full-moon-feature" id="full-moon-escape"><div className="full-moon-image"><img src="https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=2000&q=90" alt="Lanskap alam dalam cahaya senja"/></div><div className="full-moon-content"><div className="eyebrow light">BABAGI flagship experience</div><span className="moon-kicker">A monthly mindful journey</span><h2>Full Moon<br/><em>Escape</em></h2><p>Satu perjalanan setiap bulan, mengikuti momentum bulan purnama. Menikmati alam dengan ritme yang lebih seimbang—di laut, gunung, atau ruang-ruang lokal yang dipilih dengan cermat.</p><div className="moon-actions"><button className="button light-button" onClick={()=>go("trips")}>Lihat perjalanan berikutnya <ArrowRight size={16}/></button><span>One journey. A deeper connection.</span></div></div></section>
    <section className="program-section section-pad" id="program"><div className="container"><SectionHeading eyebrow="Supporting experience families" title="Explore the landscapes" description="Tiga lanskap, tiga karakter perjalanan. Temukan pengalaman yang paling dekat dengan suasana yang sedang kamu cari."/><div className="program-grid">
      <ProgramCard name="SABA Laut" sub="Coastal escape" desc="Menepi sejenak, menyapa laut, dan menikmati kehidupan pesisir." image="https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1000&q=85" onClick={()=>go("trips")}/>
      <ProgramCard name="SABA Gunung" sub="Mountain retreat" desc="Berjalan lebih pelan, menghirup udara segar, dan menyatu dengan alam." image="https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1000&q=85" onClick={()=>go("trips")}/>
      <ProgramCard name="SABA Lembur" sub="Local connection" desc="Mengenal tempat melalui cerita, budaya, dan kehidupan masyarakat lokal." image="https://images.unsplash.com/photo-1518005020951-eccb494ad742?auto=format&fit=crop&w=1000&q=85" onClick={()=>go("trips")}/>
    </div></div></section>
    <section className="section-pad container"><SectionHeading eyebrow="Find your next journey" title="Open Trip" description="Perjalanan pilihan BABAGI. Temukan jadwal yang cocok dan bergabung bersama teman perjalanan baru." action={<button className="text-link" onClick={()=>go("trips")}>Lihat semua trip <ArrowUpRight size={14}/></button>}/><div className="trip-grid">{trips.map(t=><TripCard key={t.slug} trip={t} onClick={()=>openTrip(t)}/>)}</div></section>
    <section className="journal-preview section-pad"><div className="container"><SectionHeading eyebrow="BABAGI Journal" title="Stories for the mindful traveller" description="Catatan destinasi, alam, budaya, dan cara menikmati perjalanan dengan lebih sadar." action={<button className="text-link" onClick={()=>go("journal")}>Jelajahi Journal <ArrowUpRight size={14}/></button>}/><div className="journal-teasers"><article><img src="https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=900&q=85" alt="Lanskap laut"/><span>DESTINASI & ALAM</span><h3>Menikmati perjalanan laut dengan ritme yang lebih pelan</h3><p>Perspektif BABAGI tentang memberi ruang untuk menikmati lanskap pesisir.</p><button onClick={()=>go("journal")}>Baca Journal <ArrowRight size={14}/></button></article><article><img src="https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=900&q=85" alt="Danau dan pegunungan"/><span>MINDFUL TRIP</span><h3>Perjalanan bukan hanya tentang destinasi</h3><p>Mengapa pengalaman, ritme, dan kehadiran menjadi bagian dari perjalanan.</p><button onClick={()=>go("journal")}>Baca Journal <ArrowRight size={14}/></button></article><article><img src="https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?auto=format&fit=crop&w=900&q=85" alt="Lanskap pedesaan"/><span>BUDAYA & LOKAL</span><h3>Mengenal tempat melalui cerita masyarakat lokal</h3><p>Melihat perjalanan sebagai kesempatan untuk terhubung dengan kehidupan setempat.</p><button onClick={()=>go("journal")}>Baca Journal <ArrowRight size={14}/></button></article></div></div></section>
    <section className="manifesto"><div className="container"><div className="eyebrow light">The BABAGI way</div><h2>“Tidak harus pergi jauh untuk menemukan sesuatu yang berarti.”</h2><p>Kami memberi ruang bagi perjalanan yang terencana, pengalaman yang terasa, dan perjumpaan yang tumbuh dengan alami.</p></div></section>
    <section className="experience section-pad container" id="approach"><div className="experience-image"><img src="https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&w=1200&q=85" alt="Suasana alam"/></div><div><div className="eyebrow">More than a destination</div><h2>A journey with intention.</h2><p>Setiap program BABAGI dirancang dengan pengalaman yang terintegrasi. Aktivitas tidak dipaksakan; peserta tetap punya ruang untuk menikmati perjalanan dengan caranya masing-masing.</p><div className="approach-list">{["Nature Blending","Local Connection","Mindful Moments","Shared Experience"].map((x,i)=><div key={x}><span>0{i+1}</span>{x}</div>)}</div><button className="button dark-button" onClick={()=>go("trips")}>Temukan program <ArrowRight size={16}/></button></div></section>
    <section className="booking-banner"><div className="container booking-banner-inner"><div><div className="eyebrow">Let's plan your journey</div><h2>Perjalanan berikutnya dimulai dari sini.</h2><p>Punya pertanyaan atau ingin bergabung dengan salah satu perjalanan BABAGI?</p></div><button className="button dark-button" onClick={()=>go("booking")}>Tanya & booking <ArrowUpRight size={16}/></button></div></section>
  </>;
}
function SectionHeading({eyebrow,title,description,action}) { return <div className="section-heading"><div><div className="eyebrow">{eyebrow}</div><h2>{title}</h2></div><div className="heading-side"><p>{description}</p>{action}</div></div>; }
function ProgramCard({name,sub,desc,image,onClick}) { return <button className="program-card" onClick={onClick}><img src={image} alt={name}/><div className="program-overlay"><span>{sub}</span><h3>{name}</h3><p>{desc}</p></div></button>; }
function TripCard({trip,onClick}) { return <article className="trip-card"><button className="trip-photo" onClick={onClick}><img src={trip.image} alt={trip.title}/><span>{trip.program}</span></button><div className="trip-card-body"><div className="trip-meta"><span><MapPin size={12}/>{trip.location.split(",")[0]}</span><span>{trip.duration}</span></div><h3>{trip.title}</h3><p>{trip.short}</p><div className="trip-card-foot"><div className="price"><small>{trip.price ? "Mulai dari" : trip.status}</small><strong>{trip.price ? money(trip.price) : "Segera hadir"}</strong></div><button className="detail-link" onClick={onClick}>Lihat detail <ArrowUpRight size={14}/></button></div></div></article>; }
function TripListing({filter,setFilter,visibleTrips,openTrip,go}) {
  const filters=[["semua","Semua trip"],["laut","SABA Laut"],["gunung","SABA Gunung"],["lembur","SABA Lembur"]];
  return <><HeaderSpace/><main className="container listing-page section-pad"><nav className="breadcrumb" aria-label="Breadcrumb"><button onClick={() => go("home")}><span aria-hidden="true">⌂</span> Beranda</button><span aria-hidden="true">/</span><span>Open Trip</span></nav><div className="eyebrow">Find your next journey</div><h1 className="page-title">Open Trip</h1><p className="page-lead">Pilih perjalanan yang sesuai dengan waktumu. Setiap trip BABAGI dirancang untuk memberi pengalaman yang lebih dari sekadar destinasi.</p><div className="filters">{filters.map(([v,l])=><button key={v} className={filter===v?"filter active":"filter"} onClick={()=>setFilter(v)}>{l}</button>)}</div><div className="trip-grid">{visibleTrips.map(t=><TripCard key={t.slug} trip={t} onClick={()=>openTrip(t)}/>)}</div></main></>;
}
function TripDetail({trip,go}) {
  return <><HeaderSpace/><main className="container detail-page"><button className="back-link" onClick={()=>go("trips")}>← Kembali ke Open Trip</button><div className="detail-hero"><img src={trip.image} alt={trip.title}/><div className="detail-hero-label"><span>{trip.program}</span><h1>{trip.title}</h1><p>{trip.short}</p></div></div><div className="detail-gallery">{(trip.slug==="ocean-escape" ? ["https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1000&q=85","https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&w=1000&q=85","https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1000&q=85"] : trip.slug==="mountain-stillness" ? ["https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1000&q=85","https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1000&q=85","https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&w=1000&q=85"] : ["https://images.unsplash.com/photo-1518005020951-eccb494ad742?auto=format&fit=crop&w=1000&q=85","https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?auto=format&fit=crop&w=1000&q=85","https://images.unsplash.com/photo-1516026672322-bc52d61a55d5?auto=format&fit=crop&w=1000&q=85"]).map((src,i)=><img key={src} src={src} alt={trip.title+" — suasana "+(i+1)}/>)}</div><div className="detail-layout"><div className="detail-main"><div className="eyebrow">Tentang perjalanan</div><h2>Ruang untuk mengalami lebih banyak.</h2><p className="body-copy">{trip.description}</p><div className="detail-facts"><div><MapPin/><small>Destinasi</small><strong>{trip.location}</strong></div><div><CalendarDays/><small>Tanggal</small><strong>{trip.date}</strong></div><div><Clock3/><small>Durasi</small><strong>{trip.duration}</strong></div></div><h2>Yang akan kamu alami</h2><ul className="check-list">{trip.highlights.map(x=><li key={x}><Check size={16}/>{x}</li>)}</ul><h2>Rangkaian perjalanan</h2><div className="itinerary">{trip.itinerary.map(([day,desc])=><div key={day}><span>{day}</span><p>{desc}</p></div>)}</div><div className="two-lists"><div><h3>Termasuk</h3><ul>{trip.includes.map(x=><li key={x}>{x}</li>)}</ul></div><div><h3>Tidak termasuk</h3><ul>{trip.excludes.map(x=><li key={x}>{x}</li>)}</ul></div></div></div><aside className="booking-card"><div className="eyebrow">Trip information</div><div className="aside-price">{trip.price?money(trip.price):"Segera hadir"}{trip.price&&<small> / peserta</small>}</div><p>{trip.status}</p><div className="aside-rule"/><div className="aside-row"><CalendarDays size={16}/><span>{trip.date}</span></div><div className="aside-row"><Clock3 size={16}/><span>{trip.duration}</span></div><button className="button dark-button full" onClick={()=>go("booking")}>Tanya & booking <ArrowUpRight size={16}/></button><small className="aside-note">Ketersediaan seat dan detail pembayaran dikonfirmasi oleh tim BABAGI.</small></aside></div></main></>;
}
function BookingForm({bookingName,setBookingName,bookingPhone,setBookingPhone,bookingTrip,setBookingTrip,bookingCount,setBookingCount,bookingDate,setBookingDate,submitBooking}) {
  return <><HeaderSpace/><main className="container booking-page section-pad"><div className="booking-intro"><div className="eyebrow">Let's plan your journey</div><h1 className="page-title">Mulai perjalananmu.</h1><p className="page-lead">Isi informasi berikut. Tim BABAGI akan membantu menjawab pertanyaan dan memberikan informasi lebih lanjut tentang perjalanan pilihanmu.</p><div className="booking-note"><Compass/><p>Booking belum dianggap terkonfirmasi sampai tim BABAGI memberikan konfirmasi jadwal, ketersediaan seat, dan instruksi booking fee.</p></div></div><form className="booking-form" onSubmit={submitBooking}><label>Nama lengkap<input value={bookingName} onChange={e=>setBookingName(e.target.value)} required placeholder="Masukkan nama"/></label><label>Nomor WhatsApp<input value={bookingPhone} onChange={e=>setBookingPhone(e.target.value)} required type="tel" placeholder="08xxxxxxxxxx"/></label><label>Pilih perjalanan<select value={bookingTrip} onChange={e=>setBookingTrip(e.target.value)}>{trips.map(t=><option key={t.slug}>{t.title}</option>)}<option>Belum menentukan</option></select></label><label>Tanggal perjalanan<input value={bookingDate} onChange={e=>setBookingDate(e.target.value)} placeholder="Tanggal atau jadwal pilihan"/></label><label>Jumlah peserta<select value={bookingCount} onChange={e=>setBookingCount(e.target.value)}>{[1,2,3,4,5,6,7,8,9,10].map(n=><option key={n} value={n}>{n} peserta</option>)}</select></label><button className="button dark-button full" type="submit">Lanjutkan via WhatsApp <MessageCircle size={16}/></button><small>Dengan mengirim form ini, kamu akan diarahkan ke WhatsApp untuk melanjutkan percakapan dengan BABAGI.</small></form></main></>;
}

const journalSeed = [
 {slug:"perjalanan-laut-dengan-ritme-lebih-pelan",category:"Destinasi & Alam",title:"Menikmati perjalanan laut dengan ritme yang lebih pelan",excerpt:"Perspektif BABAGI tentang memberi ruang untuk menikmati lanskap pesisir.",image:"https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1200&q=85",body:"Perjalanan laut memberi kesempatan untuk memperhatikan hal-hal sederhana: perubahan cahaya, suara ombak, dan cara kita hadir di sebuah tempat. Dalam pendekatan mindful trip, perjalanan tidak harus dipenuhi agenda. Ruang jeda juga menjadi bagian dari pengalaman."},
 {slug:"perjalanan-bukan-hanya-tentang-destinasi",category:"Mindful Trip",title:"Perjalanan bukan hanya tentang destinasi",excerpt:"Mengapa pengalaman, ritme, dan kehadiran menjadi bagian dari perjalanan.",image:"https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1200&q=85",body:"Destinasi adalah bagian dari perjalanan, tetapi bukan satu-satunya hal yang membentuk pengalaman. Cara kita bergerak, berinteraksi, dan memberi perhatian pada lingkungan ikut menentukan makna perjalanan."},
 {slug:"mengenal-tempat-melalui-cerita-lokal",category:"Budaya & Lokal",title:"Mengenal tempat melalui cerita masyarakat lokal",excerpt:"Melihat perjalanan sebagai kesempatan untuk terhubung dengan kehidupan setempat.",image:"https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?auto=format&fit=crop&w=1200&q=85",body:"Sebuah tempat tidak hanya terdiri dari pemandangan. Ada cerita, kebiasaan, dan kehidupan masyarakat yang membentuk karakternya. Mengunjungi tempat dengan rasa ingin tahu dan sikap hormat membuka ruang perjumpaan yang lebih bermakna."}
];
function JournalPage({go,openArticle}) {
 return <><HeaderSpace/><main className="container journal-page section-pad"><nav className="breadcrumb"><button onClick={()=>go("home")}>⌂ Beranda</button><span>/</span><span>Journal</span></nav><div className="eyebrow">Stories, places & mindful journeys</div><h1 className="page-title">BABAGI Journal</h1><p className="page-lead">Catatan perjalanan, panduan destinasi, alam, budaya, dan inspirasi untuk menjelajah dengan lebih sadar.</p><div className="journal-list">{journalSeed.map(a=><article className="journal-row" key={a.slug}><img src={a.image} alt={a.title}/><div><span>{a.category}</span><h2>{a.title}</h2><p>{a.excerpt}</p><button className="text-link" onClick={()=>openArticle(a)}>Baca artikel <ArrowRight size={14}/></button></div></article>)}</div><p className="journal-note">Artikel contoh ini merupakan konten awal frontend. Pengelolaan artikel dan metadata SEO akan dipindahkan ke CMS setelah Supabase terhubung.</p></main></>;
}
function JournalArticle({article,go}) {
 return <><HeaderSpace/><main className="container journal-article section-pad"><button className="back-link" onClick={()=>go("journal")}>← Kembali ke Journal</button><div className="eyebrow">{article.category}</div><h1 className="page-title">{article.title}</h1><p className="page-lead">{article.excerpt}</p><img className="article-cover" src={article.image} alt={article.title}/><div className="article-body"><p>{article.body}</p><p>BABAGI percaya perjalanan yang baik memberi ruang untuk mengenal tempat, menghargai lingkungan, dan terhubung dengan pengalaman secara lebih utuh.</p></div><button className="text-link" onClick={()=>go("trips")}>Temukan perjalanan BABAGI <ArrowRight size={14}/></button></main></>;
}

function Footer({go}) { return <footer><div className="container"><div className="footer-top"><div><button className="footer-brand" onClick={()=>go("home")}><img src="/logo-babagi-white.svg" alt="BABAGI Mindful Trip"/></button><p>Perjalanan yang lebih dari sekadar berpindah tempat. Explore mindfully, connect meaningfully.</p></div><div className="footer-nav"><button onClick={()=>go("home")}>Beranda</button><button onClick={()=>go("trips")}>Open Trip</button><button onClick={()=>go("booking")}>Kontak & Booking</button></div></div><div className="footer-bottom"><span>© 2026 BABAGI Mindful Trip</span><span>Made for meaningful journeys.</span></div></div></footer>; }

createRoot(document.getElementById("root")).render(<App/>);