import React from "react";
import { ArrowRight, MapPin, CalendarDays, Clock3, Waves, Compass, Camera, Heart, ShieldCheck, Utensils, Anchor, Check, X } from "lucide-react";
import "./ocean-escape.css";

const defaultPhotos = {
  hero: "https://www.palmshorizons.com/images/blog/snorkeling-top-spots-philippines.webp",
  biawak: "https://www.etendues-sauvages.com/app/uploads/2024/09/02seychelles_blue_safari_alphonse_island_024.jpg",
  gosong: "https://images.pexels.com/photos/36709209/pexels-photo-36709209.jpeg?auto=compress&cs=tinysrgb&w=1600",
  sea: "https://www.palmshorizons.com/_next/image?q=75&url=%2Fimages%2Fblog%2Fsnorkeling-top-spots-philippines.webp&w=3840"
};

const photos = { hero: null, biawak: null, gosong: null, sea: null };

function SectionLabel({ children }) {
  return <span className="oe-section-label">{children}</span>;
}

export default function OceanEscapeLanding({ go, websiteTrips = [], lang = "id", siteContent = [] }) {
  const isEN = lang === "en";
  const cms = Object.fromEntries(siteContent.filter(item=>item.page==="ocean_escape").map(item=>[item.content_key,item]));
  const cmsText = (key, fallback) => { const row=cms[key + (isEN ? "_en" : "")] || cms[key]; return row?.content || fallback; };
  const cmsImage = (key, fallback) => cms[key]?.image_url || fallback;
  Object.assign(photos, { hero: cmsImage("hero_image",defaultPhotos.hero), biawak: cmsImage("biawak_image",defaultPhotos.biawak), gosong: cmsImage("gosong_image",defaultPhotos.gosong), sea: cmsImage("sea_image",defaultPhotos.sea) });
  const defaultCopy = isEN ? {
    kicker:"A LITTLE TIME FOR YOURSELF", tagline:"Take a pause. Return to yourself.",
    intro:"Two days to enjoy the sea, explore the islands, and make room for yourself.",
    location:"Pulau Biawak & Pulau Gosong · Indramayu", date:"5–6 December 2026", duration:"2 Days 1 Night · Departing from Bandung",
    priceUnit:"/ person", book:"VIEW & BOOK THIS TRIP", caption:"LEAVE THE NOISE. FIND THE BLUE.",
    pauseLabel:"TAKE A BREATH", pauseTitle:"The days can feel full.", pauseEm:"Make room for yourself.",
    pauseText:"You do not have to be everywhere, all the time. Step away from your routine for a while and enjoy a moment without rushing.",
    experienceLabel:"THE EXPERIENCE", experienceTitle:"More than changing places.", experienceEm:"Experience the sea.",
    experienceText:"Explore two islands, each with its own character. Enjoy ocean activities, discover life beneath the surface, and take home new stories.",
    snorkeling:"Snorkeling", snorkelingDesc:"Discover the world beneath the sea",
    freediving:"Freediving", freedivingDesc:"Experience the underwater world",
    island:"Island exploration", islandDesc:"Explore Pulau Biawak & Gosong",
    mindful:"Mindful moment", mindfulDesc:"Make a little room for yourself",
    illustrative:"Illustrative photography, not actual location documentation.",
    journey:"THE JOURNEY · 2 DAYS 1 NIGHT", journeyTitle:"Two days to", journeyEm:"slow down.",
    day1:"DAY 01", day2:"DAY 02", biawak:"Pulau Biawak", gosong:"Pulau Gosong",
    day1Text:"Travel from Bandung to Indramayu, then cross over to Pulau Biawak.",
    day1Items:["Depart from Bandung for Indramayu","Boat crossing to Pulau Biawak","Explore Pulau Biawak","Return to the lodging and rest"],
    day2Text:"In the morning, head to Pulau Gosong to enjoy the sea and discover underwater life.",
    day2Items:["Sea activities for around 2–3 hours","Snorkeling, freediving, and exploration","Discover marine life and coral reefs","Return to the lodging, freshen up, check out, and cross back","Travel back to Bandung"],
    packageLabel:"TRIP PACKAGE", packageTitle:"Everything you need", packageEm:"to know.",
    packageUnit:"PACKAGE / PERSON", included:"Included in the package", excluded:"Not included",
    includes:["Round-trip transport between Bandung and Indramayu","Return fishing-boat crossing","One-night accommodation"],
    excludes:["Personal food and drinks","Equipment rental and optional activity services","Additional activity documentation"],
    provision:"Participants bring their own food and drinks.",
    addonsLabel:"MAKE IT YOUR OWN", addonsTitle:"Choose your", addonsEm:"extra experiences.",
    addonsText:"Optional activities. Prices are subject to local vendor offers and are paid separately to the vendor.",
    snorkelingDoc:"Snorkeling documentation", snorkelingDocText:"Underwater photo and video documentation, including one edited video.",
    freediveDoc:"Freediving documentation", freediveDocText:"Photo and video documentation while freediving, including one edited video.",
    paddling:"Additional paddling", paddlingText:"Paddle board, drone documentation, one edited video, four photos, a one-minute paddling video, and life vest.",
    vendorNote:"BABAGI does not add a markup to these optional services. Payments go directly to local vendors.",
    oceanCare:"RESPECT THE OCEAN", oceanCareTitle:"Enjoying the ocean also means", oceanCareEm:"learning to protect it.",
    oceanCareText:"Some massive coral species grow only around 1 cm each year. The beauty we enjoy today takes years to grow.",
    coralRule:"Do not touch, step on, or take coral.",
    localLabel:"EAT LOCAL, SUPPORT LOCAL", localTitle:"A journey that helps", localEm:"support the local economy.",
    localText:"While on the island, participants can buy food or fresh fish directly from local residents and fishermen, subject to daily availability and prices. A simple way to support the local economy.",
    faqLabel:"GOOD TO KNOW", faqTitle:"Before", faqEm:"you go.",
    faq1:"Do I need to know how to swim?", faq1a:"No. Water activities are accompanied by experienced vendor instructors. Participants must follow the instructors’ guidance and all safety requirements.",
    faq2:"Is activity equipment available?", faq2a:"Equipment rental is available through the vendor. Fees follow the vendor’s rates.",
    faq3:"Are meals and drinks included?", faq3a:"No. Participants bring their own provisions. Food or fresh fish may also be purchased from local residents, subject to availability.",
    faq4:"What if weather conditions are unsafe?", faq4a:"If BABAGI cancels the trip due to bad weather or unsafe sea conditions, all payments received by BABAGI will be refunded in full.",
    faq5:"What is the participant cancellation policy?", faq5a:"A booking fee of Rp250,000 per person applies. Cancellation 7 days or more before departure: 100% refund; 6 to 4 days: 50%; 3 to 2 days: 25%.",
    finalTitle:"Leave the noise.", finalEm:"Find the blue.", finalBook:"BOOK YOUR SEAT"
  } : {
    kicker:"A LITTLE TIME FOR YOURSELF", tagline:"Pergi sejenak. Pulang ke diri.",
    intro:"Dua hari menikmati laut, menjelajahi pulau, dan memberi ruang untuk diri sendiri.",
    location:"Pulau Biawak & Pulau Gosong · Indramayu", date:"5–6 Desember 2026", duration:"2 Hari 1 Malam · Start Bandung",
    priceUnit:"/ orang", book:"LIHAT & BOOKING TRIP", caption:"LEAVE THE NOISE. FIND THE BLUE.",
    pauseLabel:"TAKE A BREATH", pauseTitle:"Hari-hari terasa penuh.", pauseEm:"Sisakan waktu untuk dirimu.",
    pauseText:"Kamu boleh tidak selalu ada. Sesekali, tinggalkan rutinitas sebentar dan nikmati waktu tanpa terburu-buru.",
    experienceLabel:"THE EXPERIENCE", experienceTitle:"Bukan cuma pindah tempat.", experienceEm:"Rasakan pengalaman laut.",
    experienceText:"Jelajahi dua pulau dengan suasana yang berbeda. Nikmati aktivitas laut, temukan kehidupan bawah air, dan bawa pulang cerita baru.",
    snorkeling:"Snorkeling", snorkelingDesc:"Menikmati dunia bawah laut", freediving:"Freediving", freedivingDesc:"Mengenal pengalaman menyelam",
    island:"Island exploration", islandDesc:"Menjelajahi Pulau Biawak & Gosong", mindful:"Mindful moment", mindfulDesc:"Memberi jeda untuk diri sendiri",
    illustrative:"Foto ilustrasi, bukan dokumentasi aktual lokasi.",
    journey:"THE JOURNEY · 2 DAYS 1 NIGHT", journeyTitle:"Dua hari untuk", journeyEm:"menikmati jeda.",
    day1:"DAY 01", day2:"DAY 02", biawak:"Pulau Biawak", gosong:"Pulau Gosong",
    day1Text:"Perjalanan dimulai dari Bandung menuju Indramayu, lalu menyeberang menuju Pulau Biawak.",
    day1Items:["Berangkat dari Bandung menuju Indramayu","Penyeberangan menuju Pulau Biawak","Eksplorasi Pulau Biawak","Kembali ke mess / penginapan dan beristirahat"],
    day2Text:"Pagi hari menuju Pulau Gosong untuk menikmati aktivitas laut dan mengenal kehidupan bawah air.",
    day2Items:["Aktivitas laut sekitar 2–3 jam","Snorkeling, freediving, dan eksplorasi","Mengenal kehidupan laut dan terumbu karang","Kembali ke mess, bersih-bersih, checkout, lalu menyeberang kembali","Perjalanan pulang menuju Bandung"],
    packageLabel:"TRIP PACKAGE", packageTitle:"Semua yang perlu", packageEm:"kamu ketahui.",
    packageUnit:"PAKET / ORANG", included:"Termasuk dalam paket", excluded:"Belum termasuk",
    includes:["Transport Bandung–Indramayu pulang-pergi","Perahu nelayan untuk penyeberangan pulang-pergi","Akomodasi 1 malam"],
    excludes:["Makan dan minum pribadi","Sewa perlengkapan dan layanan aktivitas tambahan","Dokumentasi aktivitas tambahan"],
    provision:"Peserta membawa bekal makanan dan minuman masing-masing.",
    addonsLabel:"MAKE IT YOUR OWN", addonsTitle:"Pilih pengalaman", addonsEm:"tambahanmu.",
    addonsText:"Aktivitas tambahan bersifat opsional. Harga mengikuti penawaran vendor lokal dan dibayarkan terpisah langsung kepada vendor.",
    snorkelingDoc:"Dokumentasi snorkeling", snorkelingDocText:"Dokumentasi foto dan video bawah air, termasuk 1 video edit.",
    freediveDoc:"Dokumentasi freediving", freediveDocText:"Dokumentasi foto dan video saat freediving, termasuk 1 video edit.",
    paddling:"Additional paddling", paddlingText:"Paddle board, dokumentasi drone, 1 video edit, 4 foto, video paddling 1 menit, dan life vest.",
    vendorNote:"Tidak ada markup BABAGI pada layanan tambahan ini. Pembayaran layanan masuk kepada vendor lokal.",
    oceanCare:"RESPECT THE OCEAN", oceanCareTitle:"Menikmati laut juga berarti", oceanCareEm:"belajar menjaganya.",
    oceanCareText:"Sebagian jenis karang masif hanya tumbuh sekitar 1 cm dalam setahun. Keindahan yang kita nikmati hari ini membutuhkan waktu bertahun-tahun untuk tumbuh.",
    coralRule:"Jangan menyentuh, menginjak, atau mengambil karang.",
    localLabel:"EAT LOCAL, SUPPORT LOCAL", localTitle:"Perjalanan yang ikut", localEm:"menggerakkan ekonomi lokal.",
    localText:"Selama di pulau, peserta dapat membeli makanan atau ikan segar langsung dari masyarakat dan nelayan setempat, sesuai ketersediaan dan harga hari itu. Pilihan sederhana untuk ikut mendukung ekonomi lokal.",
    faqLabel:"GOOD TO KNOW", faqTitle:"Sebelum", faqEm:"berangkat.",
    faq1:"Apakah harus bisa berenang?", faq1a:"Tidak. Aktivitas air didampingi instruktur vendor berpengalaman. Peserta wajib mengikuti arahan instruktur dan seluruh ketentuan keselamatan.",
    faq2:"Apakah perlengkapan aktivitas tersedia?", faq2a:"Perlengkapan dapat disewa melalui vendor dengan biaya sesuai tarif vendor.",
    faq3:"Apakah makan dan minum termasuk?", faq3a:"Tidak. Peserta membawa bekal masing-masing. Makanan atau ikan segar juga dapat dibeli dari warga setempat sesuai ketersediaan.",
    faq4:"Bagaimana jika cuaca tidak aman?", faq4a:"Jika BABAGI membatalkan perjalanan karena cuaca buruk atau kondisi laut tidak aman, seluruh pembayaran yang diterima BABAGI akan dikembalikan 100%.",
    faq5:"{copy.faq5}", faq5a:"Booking Fee Rp250.000/orang. Pembatalan H-7 atau lebih awal: refund 100%; H-6 sampai H-4: 50%; H-3 sampai H-2: 25%.",
    finalTitle:"LEAVE THE NOISE.", finalEm:"FIND THE BLUE.", finalBook:"BOOK YOUR SEAT"
  };
  const copy = Object.fromEntries(Object.entries(defaultCopy).map(([key,value])=>[key,Array.isArray(value)?value.map((item,i)=>cmsText(key+"_"+(i+1),item)):cmsText(key,value)]));
  const trip = websiteTrips.find(item => item.slug === "ocean-escape");
  const formatPrice = value => `Rp${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(Number(value || 0))}`;
  const dateLabel = trip ? (isEN ? trip.date_en || trip.date : trip.date) : (isEN ? "Upcoming date to be announced" : "Jadwal berikutnya akan diumumkan");
  const durationLabel = trip ? (isEN ? trip.duration_en || trip.duration : trip.duration) : (isEN ? "Duration to be announced" : "Durasi menyusul");
  const locationLabel = trip ? (isEN ? trip.location_en || trip.location : trip.location) : copy.location;
  const priceLabel = trip?.price > 0 ? formatPrice(trip.price) : (isEN ? "Price to be announced" : "Harga menyusul");
  const bookingFeeLabel = trip?.bookingFee > 0
    ? `Booking fee ${formatPrice(trip.bookingFee)} / ${isEN ? "person" : "orang"}`
    : (isEN ? "Booking fee details will be shown during registration." : "Informasi booking fee tersedia saat pendaftaran.");
  const startBooking = () => { if (trip?.id) go("booking", trip.id); };

  return (
    <main className="ocean-campaign oe-page">
      <section className="oe-hero" style={{ backgroundImage: `linear-gradient(90deg, rgba(0,65,91,.48), rgba(0,65,91,.04)), url("${photos.hero}")` }}>
        <div className="oe-hero-content">
          <span className="oe-kicker">{copy.kicker}</span>
          <h1>OCEAN<br/><i>ESCAPE.</i></h1>
          <p className="oe-hero-line">{copy.tagline}</p>
          <p className="oe-hero-intro">{copy.intro}</p>
          <div className="oe-hero-meta">
            <span><MapPin size={15}/> {locationLabel}</span>
            <span><CalendarDays size={15}/> {dateLabel}</span>
            <span><Clock3 size={15}/> {durationLabel}</span>
          </div>
          <div className="oe-hero-price">{priceLabel} <small>{copy.priceUnit}</small></div>
          <button className="oe-primary-cta" onClick={startBooking} disabled={!trip?.id}>{trip?.id ? copy.book : (isEN ? "TRIP NOT YET AVAILABLE" : "JADWAL BELUM TERSEDIA")} <ArrowRight size={17}/></button>
        </div>
        <span className="oe-hero-caption">{copy.caption}</span>
      </section>

      <section className="oe-pause">
        <SectionLabel>{copy.pauseLabel}</SectionLabel>
        <h2>{copy.pauseTitle}<br/><i>{copy.pauseEm}</i></h2>
        <p>{copy.pauseText}</p>
      </section>

      <section className="oe-experience">
        <div className="oe-experience-copy">
          <SectionLabel>{copy.experienceLabel}</SectionLabel>
          <h2>{copy.experienceTitle}<br/><i>{copy.experienceEm}</i></h2>
          <p>{copy.experienceText}</p>
          <div className="oe-feature-grid">
            <div><Waves/><strong>{copy.snorkeling}</strong><small>{copy.snorkelingDesc}</small></div>
            <div><Compass/><strong>{copy.freediving}</strong><small>{copy.freedivingDesc}</small></div>
            <div><Anchor/><strong>{copy.island}</strong><small>{copy.islandDesc}</small></div>
            <div><Heart/><strong>{copy.mindful}</strong><small>{copy.mindfulDesc}</small></div>
          </div>
        </div>
        <div className="oe-destinations">
          <figure><img src={photos.biawak} alt="Foto ilustrasi lanskap pulau dan laut"/><figcaption><b>01</b><span>PULAU BIAWAK</span></figcaption></figure>
          <figure><img src={photos.gosong} alt="Foto ilustrasi perairan dan pulau kecil"/><figcaption><b>02</b><span>PULAU GOSONG</span></figcaption></figure>
          <small className="oe-photo-note">{copy.illustrative}</small>
        </div>
      </section>

      <section className="oe-itinerary">
        <div className="oe-section-heading">
          <SectionLabel>{copy.journey}</SectionLabel>
          <h2>{copy.journeyTitle}<br/><i>{copy.journeyEm}</i></h2>
        </div>
        <div className="oe-day-grid">
          <article className="oe-day-card">
            <span className="oe-day-number">{copy.day1}</span>
            <h3>{copy.biawak}</h3>
            <p>{copy.day1Text}</p>
            <ul>
              {copy.day1Items.map(item=><li key={item}>{item}</li>)}
            </ul>
          </article>
          <article className="oe-day-card oe-day-card-dark">
            <span className="oe-day-number">{copy.day2}</span>
            <h3>{copy.gosong}</h3>
            <p>{copy.day2Text}</p>
            <ul>
              {copy.day2Items.map(item=><li key={item}>{item}</li>)}
            </ul>
          </article>
        </div>
      </section>

      <section className="oe-package">
        <div className="oe-package-top">
          <div><SectionLabel>{copy.packageLabel}</SectionLabel><h2>{copy.packageTitle}<br/><i>{copy.packageEm}</i></h2></div>
          <div className="oe-package-price"><small>{copy.packageUnit}</small><strong>{priceLabel}</strong><span>2 hari 1 malam</span></div>
        </div>
        <div className="oe-inclusion-grid">
          <div className="oe-inclusion">
            <h3><Check/> {copy.included}</h3>
            <ul>{copy.includes.map(item=><li key={item}>{item}</li>)}</ul>
          </div>
          <div className="oe-exclusion">
            <h3><X/> {copy.excluded}</h3>
            <ul>{copy.excludes.map(item=><li key={item}>{item}</li>)}</ul>
          </div>
        </div>
        <p className="oe-provision"><Utensils size={18}/> {copy.provision}</p>
      </section>

      <section className="oe-addons">
        <div className="oe-addon-heading">
          <SectionLabel>{copy.addonsLabel}</SectionLabel>
          <h2>{copy.addonsTitle}<br/><i>{copy.addonsEm}</i></h2>
          <p>{copy.addonsText}</p>
        </div>
        <div className="oe-addon-list">
          <article><div className="oe-addon-icon"><Camera/></div><div><h3>{copy.snorkelingDoc}</h3><p>{copy.snorkelingDocText}</p></div><strong>Rp150.000<small>{copy.priceUnit}</small></strong></article>
          <article><div className="oe-addon-icon"><Waves/></div><div><h3>{copy.freediveDoc}</h3><p>{copy.freediveDocText}</p></div><strong>Rp185.000<small>/ orang</small></strong></article>
          <article><div className="oe-addon-icon"><Compass/></div><div><h3>{copy.paddling}</h3><p>{copy.paddlingText}</p></div><strong>Rp180.000<small>/ orang</small></strong></article>
        </div>
        <p className="oe-vendor-note">{copy.vendorNote}</p>
      </section>

      <section className="oe-ocean-care" style={{ backgroundImage: `linear-gradient(90deg,rgba(0,65,88,.62),rgba(0,65,88,.18)),url("${photos.sea}")` }}>
        <div className="oe-ocean-care-inner">
          <SectionLabel>{copy.oceanCare}</SectionLabel>
          <h2>{copy.oceanCareTitle}<br/><i>{copy.oceanCareEm}</i></h2>
          <p>{copy.oceanCareText}</p>
          <strong>{copy.coralRule}</strong>
        </div>
      </section>

      <section className="oe-local">
        <div><SectionLabel>{copy.localLabel}</SectionLabel><h2>{copy.localTitle}<br/><i>{copy.localEm}</i></h2></div>
        <p>{copy.localText}</p>
      </section>

      <section className="oe-faq">
        <div className="oe-faq-heading"><SectionLabel>{copy.faqLabel}</SectionLabel><h2>{copy.faqTitle}<br/><i>{copy.faqEm}</i></h2></div>
        <div className="oe-faq-list">
          <details><summary>{copy.faq1}</summary><p>{copy.faq1a}</p></details>
          <details><summary>{copy.faq2}</summary><p>{copy.faq2a}</p></details>
          <details><summary>{copy.faq3}</summary><p>{copy.faq3a}</p></details>
          <details><summary>{copy.faq4}</summary><p>{copy.faq4a}</p></details>
          <details><summary>{copy.faq5}</summary><p>{isEN?"Booking fee: Rp250,000 per person. Cancellation 7 days or more before departure: 100% refund (Rp250,000); 6 to 4 days: 50% (Rp125,000); 3 to 2 days: 25% (Rp62,500); one day before departure or on departure day: non-refundable.":"Booking Fee Rp250.000/orang. Pembatalan H-7 atau lebih awal: refund 100% (Rp250.000); H-6 sampai H-4: 50% (Rp125.000); H-3 sampai H-2: 25% (Rp62.500); H-1 atau hari keberangkatan: tidak ada refund."}</p></details>
        </div>
      </section>

      <section className="oe-final" style={{ backgroundImage: `linear-gradient(90deg,rgba(0,65,88,.56),rgba(0,65,88,.12)),url("${photos.hero}")` }}>
        <div className="oe-final-copy">
          <SectionLabel>{isEN?"YOUR TIME, YOUR OCEAN":"WAKTUMU, LAUTMU"}</SectionLabel>
          <h2>{isEN?"If you need a pause,":"Kalau memang butuh jeda,"}<br/><i>{isEN?"perhaps this is the time.":"mungkin ini waktunya."}</i></h2>
          <div className="oe-final-meta">{dateLabel} <span/> {durationLabel} <span/> {isEN?"DEPARTURE BANDUNG":"START BANDUNG"}</div>
          <div className="oe-final-price">{priceLabel} <small>{copy.priceUnit}</small></div>
          <p className="oe-booking-fee">{bookingFeeLabel}</p>
          <button className="oe-primary-cta" onClick={startBooking} disabled={!trip?.id}>{trip?.id ? (isEN?"BOOK OCEAN ESCAPE":"BOOKING OCEAN ESCAPE") : (isEN ? "TRIP NOT YET AVAILABLE" : "JADWAL BELUM TERSEDIA")} <ArrowRight size={17}/></button>
          <small className="oe-booking-note">{isEN?"Registration continues through the BABAGI booking system.":"Pendaftaran dilanjutkan melalui sistem booking BABAGI."}</small>
        </div>
        <div className="oe-final-footer"><span>BABAGI · MINDFUL TRIP</span><span>PERGI SEJENAK. PULANG KE DIRI.</span></div>
      </section>
      <div className="oe-mobile-book"><span>{priceLabel} <small>/ orang</small></span><button onClick={startBooking} disabled={!trip?.id}>{isEN ? "BOOK" : "BOOKING"} <ArrowRight size={16}/></button></div>
    </main>
  );
}
