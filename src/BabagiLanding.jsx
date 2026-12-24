import React, { useState } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, Menu, X, Instagram, MessageCircle } from "lucide-react";
import "./BabagiLanding.css";

const programs = [
  {
    number: "01", target: "program-forest",
    name: "Forest Escape",
    line: "Into the Nature.",
    description: "Menjelajahi hutan, pegunungan, air terjun, dan lanskap alam daratan. Berjalan, berhenti, dan menikmati alam dengan ritme yang lebih seimbang.",
    image: "https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1500&q=88",
    tag: "FOREST · MOUNTAIN · WATERFALL"
  },
  {
    number: "02", target: "program-ocean",
    name: "Ocean Escape",
    line: "Find Your Blue.",
    description: "Mengenal laut, pantai, pulau, dan kehidupan pesisir. Menikmati lanskap biru sekaligus memahami cerita tempat dan masyarakat di sekitarnya.",
    image: "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1500&q=88",
    tag: "SEA · ISLAND · COASTAL LIFE"
  },
  {
    number: "03", target: "program-nature",
    name: "Village Escape",
    line: "Discover the Local Life.",
    description: "Menyusuri desa, mengenal budaya, tradisi, kearifan lokal, kuliner, dan kehidupan sehari-hari masyarakat dengan rasa hormat.",
    image: "https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=1500&q=88",
    tag: "VILLAGE · CULTURE · LOCAL LIFE"
  },
  {
    number: "04", target: "fullmoon",
    name: "Fullmoon Escape",
    line: "Under the Same Moon.",
    description: "Perjalanan yang mengambil momentum bulan purnama sebagai bagian dari pengalaman. Lokasi dan aktivitas mengikuti karakter tempat serta kondisi alam.",
    image: "https://images.unsplash.com/photo-1507400492013-162706c8c05e?auto=format&fit=crop&w=1500&q=88",
    tag: "FULL MOON · NIGHT · NATURE"
  }
];

const experiences = [
  ["01", "Nature Blending", "Menikmati dan berinteraksi dengan alam secara alami, tanpa tuntutan atau instruksi tertentu."],
  ["02", "Silent Journey", "Mengurangi percakapan yang tidak perlu selama perjalanan, sambil tetap memberi ruang untuk komunikasi yang dibutuhkan."],
  ["03", "Silent Moment", "A moment to simply be. Momen sederhana untuk menikmati tempat dan suasana."],
  ["04", "Local Interaction", "Mengenal kehidupan lokal melalui interaksi yang alami, saling menghormati, dan tidak dipaksakan."],
  ["05", "Time Capsule", "Meaningful contribution yang disesuaikan dengan kebutuhan lingkungan atau masyarakat setempat."],
  ["06", "Journey Journal", "Ruang personal untuk menyimpan cerita, momen, dan refleksi perjalanan. Maknanya sepenuhnya milik peserta."]
];

export default function BabagiLanding({ go, siteContent = [] }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const contact = siteContent.find(item => item.page === "jalur" && item.content_key === "jalur_whatsapp_number")?.content
    || import.meta.env.VITE_BABAGI_WHATSAPP || "";
  const whatsapp = String(contact).replace(/\D/g, "");
  const jump = (id) => {
    setMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };
  const openWhatsApp = () => {
    if (!whatsapp) {
      go("booking");
      return;
    }
    const message = "Halo BABAGI, saya ingin mengenal program dan jadwal perjalanan BABAGI.";
    window.open("https://wa.me/" + whatsapp + "?text=" + encodeURIComponent(message), "_blank", "noopener,noreferrer");
  };

  return (
    <main className="babagi-landing">
      <header className="bl-header">
        <div className="bl-nav-wrap">
          <button className="bl-logo" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="BABAGI home">
            <img src="/logo-babagi-dark.svg" alt="BABAGI — Mindful Trip" />
          </button>
          <nav className={menuOpen ? "bl-nav is-open" : "bl-nav"} aria-label="Main navigation">
            <button onClick={() => jump("about")}>About</button>
            <button onClick={() => jump("programs")}>Programs</button>
            <button onClick={() => jump("experience")}>Our Approach</button>
            <button onClick={() => jump("contact")}>Contact</button>
            <button className="bl-nav-cta" onClick={() => { setMenuOpen(false); go("trips"); }}>Explore Trips <ArrowUpRight size={14}/></button>
          </nav>
          <button className="bl-menu" onClick={() => setMenuOpen(v => !v)} aria-label="Toggle navigation">{menuOpen ? <X/> : <Menu/>}</button>
        </div>
      </header>

      <section className="bl-hero">
        <div className="bl-hero-image" />
        <div className="bl-hero-shade" />
        <div className="bl-container bl-hero-inner">
          <div className="bl-kicker bl-kicker-light">BABAGI · MINDFUL TRIP</div>
          <h1>Leave the ordinary.<br/><em>Feel the journey.</em></h1>
          <p>Perjalanan untuk menjelajahi alam, mengenal kehidupan lokal, dan berbagi pengalaman dengan cara masing-masing.</p>
          <div className="bl-hero-actions">
            <button className="bl-button bl-button-light" onClick={() => jump("programs")}>Explore the Programs <ArrowRight size={16}/></button>
            <span>Mindful Trip · Meaningful Journey</span>
          </div>
        </div>
        <div className="bl-hero-bottom"><span>01 / 04</span><span>EXPLORE · CONNECT · DISCOVER</span><button onClick={() => jump("about")} aria-label="Scroll to About"><ArrowDown size={18}/></button></div>
        <aside className="bl-hero-feature" aria-label="BABAGI journey note"><img src="https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=420&q=85" alt="Lanskap danau dan pegunungan"/><div><span>THE BABAGI WAY</span><strong>Make room for the moment.</strong><small>Mindful Trip · Meaningful Journey</small></div></aside>
      </section>

      <section className="bl-about bl-section" id="about">
        <div className="bl-container bl-about-grid">
          <div>
            <div className="bl-kicker">01 — ABOUT BABAGI</div>
            <h2>More than a trip.<br/><em>A journey to share.</em></h2>
          </div>
          <div className="bl-about-copy">
            <p className="bl-lead">BABAGI adalah teman berbagi perjalanan dan pengalaman.</p>
            <p>Kami percaya setiap perjalanan memiliki cerita. Tentang tempat yang kita kunjungi, orang-orang yang kita temui, alam yang kita nikmati, dan momen sederhana yang mungkin akan terus kita ingat.</p>
            <p>Melalui konsep <strong>Awareness Through Experience</strong>, BABAGI menghadirkan ruang untuk mengalami perjalanan secara lebih sadar, dekat, dan bermakna.</p>
            <blockquote>Kami bukan hadir untuk mengubah siapa pun. Kami hadir untuk berbagi perjalanan, pengalaman, dan cerita. Karena setiap orang punya perjalanan dan maknanya sendiri.</blockquote>
            <span className="bl-hashtag">#temanBerbagi</span>
          </div>
        </div>
        <div className="bl-about-photo bl-container">
          <img src="https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=2200&q=88" alt="Lanskap alam danau dan pegunungan"/>
          <div><span>THE ART OF SLOWING DOWN</span><strong>Make room for the moment.</strong></div>
        </div>
      </section>

      <section className="bl-experience bl-section" id="experience">
        <div className="bl-container">
          <div className="bl-section-head bl-experience-head">
            <div><div className="bl-kicker">03 — OUR APPROACH</div><h2>Awareness through<br/><em>experience.</em></h2></div>
            <p>Set the Space. Explain the Context. Allow the Experience. BABAGI membuka ruang, memberi konteks, lalu membiarkan setiap orang mengalami perjalanan dengan caranya sendiri.</p>
          </div>
          <div className="bl-experience-layout">
            <div className="bl-experience-image">
              <img src="https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&w=1500&q=88" alt="Menikmati alam dalam perjalanan"/>
              <div className="bl-image-note">AWARENESS THROUGH EXPERIENCE</div>
            </div>
            <div className="bl-experience-list">
              {experiences.map(([number, title, description]) => (
                <article key={number}>
                  <span>{number}</span><div><h3>{title}</h3><p>{description}</p></div><ArrowUpRight size={17}/>
                </article>
              ))}
            </div>
          </div>
          <p className="bl-experience-note">Tidak ada pengalaman yang dipaksakan. Setiap orang bebas menikmati perjalanan dengan caranya sendiri, dengan tetap menghormati keselamatan, alam, dan sesama.</p>
        </div>
      </section>

      <section className="bl-programs bl-section" id="programs">
        <div className="bl-container">
          <div className="bl-section-head">
            <div><div className="bl-kicker">04 — OUR PROGRAMS</div><h2>Four escapes.<br/><em>One shared journey.</em></h2></div>
            <p>Empat karakter perjalanan BABAGI. Masing-masing memiliki lanskap, cerita, dan pengalaman yang berbeda.</p>
          </div>
          <div className="bl-program-grid">
            {programs.map(program => (
              <article className="bl-program-card" key={program.number}>
                <img src={program.image} alt={program.name}/>
                <div className="bl-program-shade"/>
                <div className="bl-program-copy">
                  <span className="bl-program-number">{program.number} / 04</span>
                  <small>{program.tag}</small>
                  <h3>{program.name}</h3>
                  <em>{program.line}</em>
                  <p>{program.description}</p>
                  <button onClick={() => go(program.target)}>Discover this escape <ArrowUpRight size={15}/></button>
                </div>
              </article>
            ))}
          </div>
          <div className="bl-program-foot"><span>FOUR WAYS TO EXPERIENCE THE WORLD</span><button onClick={() => go("trips")}>View upcoming trips <ArrowRight size={16}/></button></div>
        </div>
      </section>

      <section className="bl-manifesto">
        <div className="bl-manifesto-image"/>
        <div className="bl-manifesto-overlay"/>
        <div className="bl-container bl-manifesto-copy">
          <div className="bl-kicker bl-kicker-light">BABAGI — #TEMANBERBAGI</div>
          <h2>We share the journey.<br/><em>You own the meaning.</em></h2>
          <p>Satu perjalanan bersama. Cerita dan makna yang berbeda bagi setiap orang.</p>
        </div>
      </section>

      <section className="bl-contact bl-section" id="contact">
        <div className="bl-container bl-contact-inner">
          <div><div className="bl-kicker">05 — CONTACT US</div><h2>Your next journey<br/><em>starts here.</em></h2><p>Punya pertanyaan atau ingin bergabung dalam perjalanan BABAGI berikutnya? Mari berbagi perjalanan, pengalaman, dan cerita bersama.</p></div>
          <div className="bl-contact-card">
            <span>LET'S CONNECT</span>
            <h3>Ready to explore?</h3>
            <p>Hubungi tim BABAGI untuk informasi program dan jadwal perjalanan.</p>
            <button className="bl-button bl-button-dark" onClick={openWhatsApp}><MessageCircle size={16}/> Contact BABAGI <ArrowUpRight size={15}/></button>
            <button className="bl-contact-secondary" onClick={() => go("trips")}>View upcoming trips <ArrowRight size={15}/></button>
            <small>Mindful Trip · Meaningful Journey</small>
          </div>
        </div>
      </section>

      <footer className="bl-footer">
        <div className="bl-container">
          <div className="bl-footer-main">
            <img src="/logo-babagi-dark.svg" alt="BABAGI"/>
            <p>Mindful Trip · Meaningful Journey<br/>AWARENESS THROUGH EXPERIENCE</p>
            <div className="bl-footer-links"><button onClick={() => jump("about")}>About</button><button onClick={() => jump("programs")}>Programs</button><button onClick={() => jump("experience")}>Experience</button><button onClick={() => jump("contact")}>Contact</button></div>
          </div>
          <div className="bl-footer-bottom"><span>© {new Date().getFullYear()} BABAGI. All Rights Reserved.</span><span>#temanBerbagi</span></div>
        </div>
      </footer>
    </main>
  );
}
