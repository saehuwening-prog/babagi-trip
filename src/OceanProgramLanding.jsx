import React from "react";
import { ArrowRight, Waves, Anchor, Compass, Heart, ShieldCheck, Fish, Leaf } from "lucide-react";
import "./ocean-program.css";

export default function OceanProgramLanding({go,websiteTrips=[],openTrip,lang="id"}) {
  const en=lang==="en";
  const copy=en?{
    kicker:"SEA · ISLANDS · COASTAL LIFE",title:"Ocean Escape",line:"Find your rhythm by the sea.",
    intro:"A journey shaped by the coast, island landscapes, and the life beneath the water. Make room to explore, connect, and enjoy the ocean with care.",
    storyTitle:"More than a view of the sea.",story:"Ocean Escape invites you to experience coastal places beyond their postcard views. Discover island landscapes, learn about marine life, meet local people, and enjoy the changing rhythm of the shore.",
    careTitle:"Enjoy the ocean. Respect its life.",care:"The sea is a living ecosystem, not simply a backdrop for recreation. Every destination has its own conditions, local rules, and ecological sensitivities. We plan activities with respect for the place and guidance from competent local partners.",
    activities:[["Coastal exploration","Discover shorelines, island landscapes, and the character of each coastal destination."],["Island journey","Experience island life and explore the surroundings at a pace suited to the place."],["Marine discovery","When conditions and local partners allow, learn about the underwater world through responsible water activities."],["Local connection","Meet local residents and understand the relationship between people, livelihoods, and the sea."],["Mindful moments","Make room to pause, notice, and enjoy the ocean without rushing."],["Journey Journal","Keep personal notes and reflections through optional prompts in the BABAGI journal."]],
    principles:["Never touch, stand on, or take coral and other marine life.","Follow local guides, safety briefings, and designated activity areas.","Water activities depend on weather, currents, visibility, and participant readiness.","Leave no litter; bring waste back to the proper collection point."],
    journalTitle:"The ocean sets the scene.",journal:"BABAGI prepares the journey and shares useful context. Participants remain free to experience the place in their own way. The journal offers optional prompts; every story and reflection belongs to its writer.",
    listingTitle:"Find your next ocean journey.",listing:"This page introduces Ocean Escape. Published destinations, dates, prices, facilities, and booking details are listed separately in Open Trip.",
    cta:"Explore Open Trips",empty:"The next ocean journey is being prepared.",emptyText:"There are no published Ocean Escape schedules at the moment. Browse all Open Trips for other available journeys."
  }:{
    kicker:"LAUT · PULAU · KEHIDUPAN PESISIR",title:"Ocean Escape",line:"Temukan ritmemu di tepi laut.",
    intro:"Perjalanan yang dibentuk oleh lanskap pesisir, pulau, dan kehidupan di bawah permukaan air. Ada ruang untuk menjelajah, terhubung, dan menikmati laut dengan penuh kepedulian.",
    storyTitle:"Lebih dari sekadar memandang laut.",story:"Ocean Escape mengajak peserta mengalami kawasan pesisir lebih dekat, melampaui pemandangan yang biasa terlihat di foto. Mengenal lanskap pulau, kehidupan laut, masyarakat setempat, dan ritme pesisir yang terus berubah.",
    careTitle:"Menikmati laut. Menghormati kehidupan di dalamnya.",care:"Laut adalah ekosistem yang hidup, bukan sekadar latar rekreasi. Setiap destinasi memiliki kondisi, aturan lokal, dan kepekaan ekologis yang berbeda. Aktivitas dirancang dengan menghormati tempat serta mengikuti arahan mitra lokal yang kompeten.",
    activities:[["Coastal Exploration","Mengenal garis pantai, lanskap pulau, dan karakter setiap destinasi pesisir."],["Island Journey","Mengalami suasana pulau dan menjelajahi lingkungan sekitar dengan ritme yang sesuai."],["Marine Discovery","Jika kondisi dan mitra lokal memungkinkan, mengenal dunia bawah air melalui aktivitas laut yang bertanggung jawab."],["Local Connection","Berjumpa dengan masyarakat setempat dan mengenal hubungan antara kehidupan, mata pencaharian, dan laut."],["Mindful Moments","Memberi ruang untuk berhenti sejenak, memperhatikan sekitar, dan menikmati laut tanpa terburu-buru."],["Journey Journal","Menyimpan catatan dan refleksi personal melalui pemantik opsional dalam jurnal BABAGI."]],
    principles:["Tidak menyentuh, menginjak, atau mengambil karang dan biota laut.","Mengikuti pemandu lokal, briefing keselamatan, dan area aktivitas yang ditentukan.","Aktivitas air mengikuti cuaca, arus, jarak pandang, serta kesiapan peserta.","Tidak meninggalkan sampah; bawa kembali sampah ke titik pengelolaan yang sesuai."],
    journalTitle:"Laut menjadi ruang pengalaman.",journal:"BABAGI menyiapkan perjalanan dan membagikan konteks yang diperlukan. Peserta tetap bebas mengalami tempat dengan caranya sendiri. Jurnal menyediakan pemantik opsional; setiap cerita dan refleksi menjadi milik penulisnya.",
    listingTitle:"Temukan perjalanan laut berikutnya.",listing:"Halaman ini memperkenalkan Ocean Escape. Destinasi, tanggal, harga, fasilitas, dan informasi booking yang sudah dipublikasikan tersedia terpisah di Open Trip.",
    cta:"Jelajahi Open Trip",empty:"Perjalanan laut berikutnya sedang disiapkan.",emptyText:"Saat ini belum ada jadwal Ocean Escape yang dipublikasikan. Lihat seluruh Open Trip untuk menemukan perjalanan lain yang tersedia."
  };
  const trips=websiteTrips.filter(t=>t.category==="laut");
  const activities=[Waves,Anchor,Fish,Heart,Compass,Leaf];
  return <main className="ocean-program">
    <section className="op-hero">
      <div className="op-hero-image"/>
      <div className="op-hero-shade"/>
      <div className="op-container op-hero-copy"><span className="op-eyebrow">{copy.kicker} · BABAGI PROGRAM</span><h1>{copy.title}<i>.</i></h1><h2>{copy.line}</h2><p>{copy.intro}</p><button className="op-button" onClick={()=>go("trips")}>{copy.cta} <ArrowRight size={17}/></button></div>
      <span className="op-hero-foot">MINDFUL TRIP · MEANINGFUL JOURNEY</span>
    </section>
    <section className="op-container op-story"><div><span className="op-eyebrow">01 — THE IDEA</span><h2>{copy.storyTitle}</h2></div><p>{copy.story}</p></section>
    <section className="op-experiences"><div className="op-container"><span className="op-eyebrow">02 — THE EXPERIENCE</span><h2>{en?"Explore. Connect. Discover.":"Jelajahi. Terhubung. Kenali."}</h2><p className="op-lead">{en?"Each journey takes its character from the destination. Activities are selected with local partners and adapted to conditions, not imposed as a fixed checklist.":"Setiap perjalanan mengambil karakter dari destinasi. Aktivitas dipilih bersama mitra lokal dan disesuaikan dengan kondisi, bukan dipaksakan sebagai daftar kegiatan yang harus selalu ada."}</p><div className="op-grid">{copy.activities.map(([title,desc],i)=>{const Icon=activities[i];return <article key={title}><span>0{i+1}</span><Icon/><h3>{title}</h3><p>{desc}</p></article>;})}</div></div></section>
    <section className="op-care"><div className="op-container op-care-grid"><div><span className="op-eyebrow">03 — OCEAN CARE</span><h2>{copy.careTitle}</h2><p>{copy.care}</p></div><div className="op-care-list">{copy.principles.map((item,i)=><div key={item}><ShieldCheck/><p>{item}</p></div>)}</div></div></section>
    <section className="op-journal"><div className="op-container op-journal-grid"><img src="https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=1400&q=88" alt="Cahaya matahari menyentuh permukaan laut"/><div><span className="op-eyebrow">04 — YOUR EXPERIENCE</span><h2>{copy.journalTitle}</h2><p>{copy.journal}</p><strong>#temanBerbagi</strong></div></div></section>
    <section className="op-container op-trip-section"><div className="op-trip-heading"><div><span className="op-eyebrow">05 — OPEN TRIP</span><h2>{copy.listingTitle}</h2><p>{copy.listing}</p></div><button className="op-button op-button-dark" onClick={()=>go("trips")}>{copy.cta} <ArrowRight size={17}/></button></div>
      {trips.length?<div className="trip-grid">{trips.map(t=><article className="trip-card" key={t.id}><button className="trip-photo" onClick={()=>openTrip(t)}><img src={t.image||t.heroImage} alt={t.title}/><span>{t.program}</span></button><div className="trip-card-body"><h3>{t.title}</h3><p>{t.location}</p><div className="trip-card-date">{t.date}</div><button className="detail-link" onClick={()=>openTrip(t)}>{en?"View trip details":"Lihat detail trip"} <ArrowRight size={14}/></button></div></article>)}</div>:<div className="op-empty"><h3>{copy.empty}</h3><p>{copy.emptyText}</p><button className="op-text-link" onClick={()=>go("trips")}>{en?"Browse all Open Trips":"Lihat semua Open Trip"} <ArrowRight size={15}/></button></div>}
    </section>
  </main>;
}
