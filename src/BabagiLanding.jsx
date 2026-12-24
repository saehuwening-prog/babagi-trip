import React, { useState } from "react";
import { ArrowRight, ArrowUpRight, Menu, X } from "lucide-react";
import "./BabagiLanding.css";

const programs = [
  { name:"Forest Escape", tag:"01 / LAND", target:"program-forest", image:"https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1200&q=85", alt:"Hutan untuk Forest Escape" },
  { name:"Ocean Escape", tag:"02 / SEA", target:"program-ocean", image:"https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1200&q=85", alt:"Laut untuk Ocean Escape" },
  { name:"Village Escape", tag:"03 / CULTURE", target:"program-nature", image:"https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=1200&q=85", alt:"Lanskap desa untuk Village Escape" },
  { name:"Fullmoon Escape", tag:"04 / MOON", target:"fullmoon", image:"https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=1200&q=85", alt:"Lanskap senja untuk Fullmoon Escape" }
];

export default function BabagiLanding({ go, siteContent = [] }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const contact = siteContent.find(item => item.page === "jalur" && item.content_key === "jalur_whatsapp_number")?.content || import.meta.env.VITE_BABAGI_WHATSAPP || "";
  const whatsapp = String(contact).replace(/\\D/g, "");
  const jump = id => { setMenuOpen(false); document.getElementById(id)?.scrollIntoView({behavior:"smooth"}); };
  const openWhatsApp = () => {
    if (!whatsapp) { go("booking"); return; }
    const message = "Halo BABAGI, saya ingin mengenal program dan jadwal perjalanan BABAGI.";
    window.open("https://wa.me/" + whatsapp + "?text=" + encodeURIComponent(message), "_blank", "noopener,noreferrer");
  };
  return <main className="babagi-landing">
    <section className="bl-hero" id="home">
      <img className="bl-hero-bg" src="https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=2400&q=90" alt="Danau di tengah lanskap pegunungan dan hutan"/>
      <header className="bl-nav">
        <button className="bl-logo" onClick={()=>window.scrollTo({top:0,behavior:"smooth"})} aria-label="BABAGI home"><img src="/logo-babagi-white.svg" alt="BABAGI — Mindful Trip"/></button>
        <nav className={menuOpen ? "bl-navlinks is-open" : "bl-navlinks"}>
          <button onClick={()=>jump("about")}>About</button><button onClick={()=>jump("approach")}>Our Approach</button><button onClick={()=>jump("programs")}>Programs</button><button onClick={()=>jump("journeys")}>Journal</button>
        </nav>
        <button className="bl-nav-action" onClick={()=>go("trips")}>Explore Open Trips <ArrowUpRight size={14}/></button>
        <button className="bl-menu" onClick={()=>setMenuOpen(v=>!v)} aria-label="Toggle navigation">{menuOpen?<X/>:<Menu/>}</button>
      </header>
      <aside className="bl-hero-card"><div className="bl-hero-card-media"><img src="https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=700&q=85" alt="Kanopi hutan"/><span>▶</span></div><div className="bl-hero-card-caption">Into the quiet <small>Discover</small></div></aside>
      <div className="bl-hero-bottom"><div><div className="bl-hero-kicker">BABAGI · MINDFUL TRIP · MEANINGFUL JOURNEY</div><h1>Leave the noise.<br/><em>Find your nature.</em></h1></div><div className="bl-hero-copy"><p>A meaningful journey begins when we make space to reconnect — with nature, local life, and ourselves.</p><button className="bl-pill-link" onClick={()=>jump("about")}>Discover BABAGI <b>↗</b></button></div></div>
    </section>
    <section className="bl-intro" id="about"><div className="bl-intro-title"><div className="bl-eyebrow">01 — THE SPIRIT OF BABAGI</div><h2><em>Rooted in nature.</em><br/>Designed for stillness.</h2></div><div className="bl-intro-copy">BABAGI membuka ruang untuk menikmati perjalanan dengan lebih sadar. Bukan sekadar berpindah tempat, tetapi hadir, terhubung, dan memberi makna pada setiap pengalaman.</div><div className="bl-intro-photo"><img src="https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=900&q=85" alt="Cahaya matahari menembus pepohonan hutan"/></div></section>
    <section className="bl-statement" id="approach"><div className="bl-statement-photo"><img src="https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=1300&q=90" alt="Cahaya pagi di perbukitan"/></div><div className="bl-statement-copy"><div className="bl-eyebrow">02 — OUR APPROACH</div><h2>Awareness<br/>through <em>experience.</em></h2><p>Set the Space. Explain the Context. Allow the Experience. Kami menyiapkan ruang dan konteks; setiap orang bebas menjalani pengalaman dengan caranya sendiri.</p><button className="bl-text-link" onClick={()=>jump("manifesto")}>The BABAGI way <span>↗</span></button></div></section>
    <section className="bl-programs" id="programs"><div className="bl-program-heading"><div><div className="bl-eyebrow">03 — EXPLORE OUR PROGRAMS</div><h2>Four landscapes.<br/>Many ways to connect.</h2></div><p>Temukan karakter perjalanan yang berbeda melalui alam, budaya, kebersamaan, dan momen refleksi.</p></div><div className="bl-program-grid">{programs.map(p=><button className="bl-program" key={p.name} onClick={()=>go(p.target)}><img src={p.image} alt={p.alt}/><span className="bl-program-info"><span>{p.name}</span><small>{p.tag}</small></span></button>)}</div></section>
    <section className="bl-manifesto" id="manifesto"><img src="https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=2200&q=90" alt="Pegunungan luas"/><div className="bl-manifesto-inner"><div className="bl-eyebrow">THE BABAGI PHILOSOPHY</div><h2>Not just a place to go.<br/>A space to become present.</h2><p>AWARENESS THROUGH EXPERIENCE</p></div></section>
    <section className="bl-open-trips" id="journeys"><div className="bl-open-trips-copy"><div className="bl-eyebrow">04 — THE NEXT JOURNEY</div><h2>Find a trip<br/>that speaks to you.</h2><p>Jelajahi perjalanan yang sedang dibuka. Setiap open trip memiliki cerita, ruang, dan pengalaman yang berbeda.</p><button className="bl-text-link" onClick={()=>go("trips")}>View all open trips <span>↗</span></button></div><button className="bl-trip-feature" onClick={()=>go("trips")}><img src="https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1400&q=90" alt="Perjalanan menyusuri alam"/><span>Explore what’s open ↗</span></button></section>
    <section className="bl-closing" id="contact"><div><div className="bl-eyebrow">05 — BEGIN WITH AWARENESS</div><h2>Make room<br/>for meaningful moments.</h2></div><button className="bl-pill-link dark" onClick={openWhatsApp}>Find your next trip <b>↗</b></button></section>
    <footer className="bl-footer"><img src="/logo-babagi-dark.svg" alt="BABAGI"/><span>Mindful Trip · Meaningful Journey</span><span>Bandung, West Java · Indonesia</span><span>© BABAGI</span></footer>
  </main>;
}
