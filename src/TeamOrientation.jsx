import React from "react";
import { ArrowDown, ArrowUpRight, Compass, Waves, Trees, House, Moon, ShieldCheck, Eye, HeartHandshake, Footprints, Sparkles } from "lucide-react";
import "./team-orientation.css";

const photos = {
  hero: "https://images.unsplash.com/photo-1510414842594-a61c69b5ae57?auto=format&fit=crop&w=2000&q=88",
  forest: "https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1200&q=88",
  ocean: "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1200&q=88",
  village: "https://images.unsplash.com/photo-1516026672322-bc52d61a55d5?auto=format&fit=crop&w=1200&q=88",
  moon: "https://images.unsplash.com/photo-1532693322450-2cb5c511067d?auto=format&fit=crop&w=1600&q=88",
  boat: "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1600&q=88",
  dinner: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=88"
};

const principles = [
  ["01", "Less Instruction, More Experience", "Sedikit instruksi, lebih banyak pengalaman. Tim menyiapkan ruang dan konteks, lalu membiarkan peserta mengalami perjalanan."],
  ["02", "Presence over Performance", "Tidak perlu menunjukkan bahwa kita sedang menikmati perjalanan. Hadir sepenuhnya lebih penting daripada terlihat sedang mindful."],
  ["03", "Space over Schedule", "Jadwal menyediakan ruang, bukan memenuhi setiap menit. Waktu jeda adalah bagian dari desain perjalanan."],
  ["04", "Connection over Documentation", "Hubungan dan pengalaman lebih penting daripada dokumentasi. Kamera boleh digunakan, tetapi tidak harus mengambil alih momen."],
  ["05", "Meaning without Imposition", "Makna boleh ditemukan, tetapi tidak dipaksakan. Setiap peserta berhak membawa pulang pemaknaannya sendiri."]
];

const programs = [
  { icon: Waves, name: "SABA LAUT", subtitle: "OCEAN ESCAPE", image: photos.ocean, text: "Menjelajahi pesisir dan pulau-pulau. Mengalami kehidupan laut, mengenal masyarakat pesisir, menikmati suasana pantai, dan membangun koneksi dengan alam bahari.", tags: "OCEAN · ISLAND · COASTAL LIFE" },
  { icon: Trees, name: "SABA GUNUNG", subtitle: "FOREST ESCAPE", image: photos.forest, text: "Menjelajahi kawasan pegunungan dan hutan. Menikmati lanskap alam, jalur trekking, udara pegunungan, serta pengalaman lebih dekat dengan lingkungan alami.", tags: "MOUNTAIN · FOREST · NATURE" },
  { icon: House, name: "SABA LEMBUR", subtitle: "VILLAGE ESCAPE", image: photos.village, text: "Mengenal kehidupan desa dan masyarakat lokal. Berinteraksi dengan warga, mengenal tradisi, menikmati kuliner, dan mengalami keseharian kehidupan setempat.", tags: "VILLAGE · CULTURE · HUMAN CONNECTION" }
];

const differences = [
  ["Mengejar destinasi", "Menikmati perjalanan"],
  ["Mengejar banyak aktivitas", "Memberi ruang untuk mengalami"],
  ["Mengabadikan setiap momen", "Sesekali menikmati tanpa kamera"],
  ["Mengisi setiap waktu", "Memberi ruang jeda"],
  ["Mengunjungi tempat", "Mengenal lingkungan dan kehidupan lokal"],
  ["Mengumpulkan pengalaman", "Menghayati pengalaman"]
];

function Eyebrow({ children }) { return <div className="to-eyebrow">{children}</div>; }
function SectionHeading({ number, eyebrow, title, children }) {
  const headingLines = title.split("<br/>");
  return <div className="to-section-heading"><div><Eyebrow>{number} / {eyebrow}</Eyebrow><h2>{headingLines.map((line, index) => <React.Fragment key={index}>{index > 0 && <br />}{line}</React.Fragment>)}</h2></div>{children && <p>{children}</p>}</div>;
}

export default function TeamOrientation() {
  return <div className="team-orientation">
    <header className="to-header">
      <a className="to-brand" href="#top" aria-label="BABAGI Team Orientation">BABAGI<span>TEAM ORIENTATION</span></a>
      <nav aria-label="Navigasi panduan">
        <a href="#philosophy">Philosophy</a><a href="#difference">Our Difference</a><a href="#programs">Programs</a><a href="#practice">In Practice</a>
      </nav>
      <a className="to-header-tag" href="#closing">INTERNAL GUIDE <ArrowUpRight size={14}/></a>
    </header>

    <main id="top">
      <section className="to-hero">
        <div className="to-hero-image" style={{backgroundImage:`linear-gradient(90deg,rgba(20,25,20,.78),rgba(20,25,20,.12)),url("${photos.hero}")`}} />
        <div className="to-hero-content">
          <Eyebrow>TEAM ORIENTATION / BAB 01</Eyebrow>
          <h1>OUR<br/><em>PHILOSOPHY.</em></h1>
          <p className="to-hero-statement">BABAGI tidak perlu menjual mindfulness. BABAGI perlu menghadirkan pengalaman yang membuat orang menyadari sesuatu tanpa merasa sedang diajari.</p>
          <a className="to-scroll-link" href="#intro">EXPLORE OUR PHILOSOPHY <ArrowDown size={15}/></a>
        </div>
        <div className="to-hero-index">01 — 08 <span>AWareness through experience</span></div>
      </section>

      <section className="to-intro to-container" id="intro">
        <Eyebrow>THE IDEA BEHIND BABAGI</Eyebrow>
        <div className="to-intro-grid"><h2>A journey is more<br/>than a destination.</h2><div><p className="to-lead">Ada perbedaan antara apa yang BABAGI lakukan di belakang layar dan apa yang peserta rasakan selama perjalanan.</p><p>Kami merancang perjalanan dengan pendekatan yang sadar, tetapi peserta tidak harus merasa sedang mengikuti kelas atau latihan mindfulness. Mereka cukup menikmati perjalanan, bertemu orang baru, mengenal tempat, merasakan alam, dan mungkin menemukan sesuatu tentang dirinya sendiri.</p></div></div>
      </section>

      <section className="to-section to-container" id="philosophy">
        <SectionHeading number="01" eyebrow="TWO LAYERS OF BABAGI" title="One philosophy.<br/>Two perspectives." />
        <div className="to-layer-grid">
          <article className="to-layer-card to-layer-dark"><span>INTERNAL — TEAM PHILOSOPHY</span><h3>Awareness<br/>through Experience</h3><p>Tim memahami kesadaran, pancaindra, tubuh, pikiran, emosi, dan cara mendampingi pengalaman peserta.</p><div className="to-layer-mark"><Eye size={25}/><span>HOW WE DESIGN</span></div></article>
          <article className="to-layer-card"><span>EXTERNAL — PARTICIPANT EXPERIENCE</span><h3>Meaningful<br/>Journey</h3><p>Peserta menikmati perjalanan, bertemu orang baru, mengenal tempat, merasakan alam, dan mungkin menemukan sesuatu tentang dirinya sendiri.</p><div className="to-layer-mark"><Footprints size={25}/><span>WHAT THEY EXPERIENCE</span></div></article>
        </div>
        <div className="to-notice"><Sparkles size={18}/><p><strong>Peserta tidak harus tahu bahwa mereka sedang mengikuti latihan kesadaran.</strong> Mereka cukup mengalami hal-hal sederhana yang sering terlewat dalam perjalanan biasa.</p></div>
        <div className="to-moments-grid">
          <figure><img src={photos.forest} alt="Jalur hutan yang tenang"/><figcaption>Berjalan di hutan tanpa terburu-buru.</figcaption></figure>
          <figure><img src={photos.ocean} alt="Ombak dan laut"/><figcaption>Mendengarkan suara laut tanpa distraksi.</figcaption></figure>
          <figure><img src={photos.dinner} alt="Makan bersama"/><figcaption>Menikmati makanan dan percakapan bersama.</figcaption></figure>
          <figure><img src={photos.moon} alt="Senja dan langit malam"/><figcaption>Menikmati senja tanpa harus mengabadikannya.</figcaption></figure>
        </div>
        <p className="to-caption">Hal-hal sederhana, tetapi pengalaman yang sering terlewat dalam perjalanan biasa.</p>
      </section>

      <section className="to-section to-difference" id="difference">
        <div className="to-container"><SectionHeading number="02" eyebrow="WHAT MAKES BABAGI DIFFERENT" title="A different way<br/>to experience travel." >Ini bukan berarti trip lain buruk. BABAGI hanya memilih ritme dan perhatian yang berbeda dalam merancang perjalanan.</SectionHeading>
          <div className="to-compare"><div className="to-compare-head"><span>TRIP KONVENSIONAL</span><span>PENDEKATAN BABAGI</span></div>{differences.map(([a,b])=><div className="to-compare-row" key={a}><span>{a}</span><strong>{b}</strong></div>)}</div>
          <div className="to-note-quote">BABAGI tetap bisa menyenangkan, spontan, penuh tawa, eksplorasi, dan interaksi sosial.<br/><strong>Kesadaran bukan berarti harus selalu diam.</strong></div>
        </div>
      </section>

      <section className="to-section to-container" id="design">
        <SectionHeading number="03" eyebrow="EXPERIENCE DESIGN PHILOSOPHY" title="Five principles<br/>we bring into a journey." />
        <div className="to-principles">{principles.map(([n,title,desc])=><article key={n}><span>{n}</span><div><h3>{title}</h3><p>{desc}</p></div><ArrowUpRight size={17}/></article>)}</div>
      </section>

      <section className="to-programs" id="programs">
        <div className="to-container"><SectionHeading number="04" eyebrow="OUR PROGRAMS" title="Different places.<br/>Different experiences." >Satu filosofi yang sama, hadir melalui karakter lingkungan dan pengalaman yang berbeda.</SectionHeading>
          <div className="to-program-grid">{programs.map(({icon:Icon,name,subtitle,image,text,tags})=><article className="to-program-card" key={name}><div className="to-program-image"><img src={image} alt={name}/><span><Icon size={19}/></span></div><div className="to-program-copy"><Eyebrow>{subtitle}</Eyebrow><h3>{name}</h3><p>{text}</p><small>{tags}</small></div></article>)}</div>
          <article className="to-fullmoon-card"><img src={photos.moon} alt="Bulan purnama di langit malam"/><div><Eyebrow>SPECIAL THEMATIC PROGRAM</Eyebrow><h3>FULL MOON<br/><em>ESCAPE.</em></h3><p>Program perjalanan khusus yang mengikuti momen bulan purnama. Terinspirasi dari tradisi <i>Nyawang Bulan</i>, mengajak peserta menikmati suasana alam, malam, kebersamaan, dan ruang jeda dari rutinitas.</p><p>Program ini dapat mengambil latar laut, gunung, maupun desa sesuai kondisi alam dan konsep perjalanan yang dipilih.</p><small>MOONLIGHT · NATURE · SHARED MOMENTS</small></div></article>
          <p className="to-program-footnote">SABA Laut, SABA Gunung, dan SABA Lembur membedakan karakter lingkungan perjalanan. Full Moon Escape membedakan pengalaman berdasarkan momentum dan suasana bulan purnama.</p>
        </div>
      </section>

      <section className="to-section to-container" id="practice">
        <SectionHeading number="05" eyebrow="FROM PHILOSOPHY TO PRACTICE" title="A simple example:<br/>SABA Laut." >Di balik desain perjalanan, tim memahami tujuan dari setiap ruang dan pengalaman yang disediakan.</SectionHeading>
        <div className="to-practice-grid"><img src={photos.boat} alt="Lanskap laut dan perahu nelayan"/><div><Eyebrow>NOT A MINDFULNESS CLASS</Eyebrow><h3>Tidak perlu ada sesi berjudul <i>Sensory Awareness.</i></h3><p>Cukup:</p><ul><li>Berikan waktu menikmati laut.</li><li>Jangan penuhi suasana dengan instruksi.</li><li>Sediakan kesempatan berinteraksi dengan nelayan lokal.</li><li>Biarkan peserta menikmati makan malam bersama.</li><li>Sisakan waktu tanpa agenda.</li></ul></div></div>
        <div className="to-practice-bottom"><HeartHandshake size={23}/><p>Peserta merasakan perbedaannya, meskipun tidak selalu bisa menjelaskan apa yang membuat perjalanan itu berbeda.</p></div>
      </section>

      <section className="to-team">
        <div className="to-container to-team-grid"><div><Eyebrow>06 / OUR TEAM</Eyebrow><h2>One team.<br/><em>Shared understanding.</em></h2><p>Setiap anggota tim memiliki peran yang berbeda, tetapi membawa nilai dan filosofi yang sama dalam mendampingi perjalanan.</p></div><div className="to-team-values">{[["BE PRESENT","Hadir dan terlibat."],["BE OBSERVANT","Peka terhadap peserta, situasi, dan lingkungan."],["BE RESPECTFUL","Menghargai ruang, pilihan, dan perbedaan."],["BE SUPPORTIVE","Membantu tanpa mengambil alih."],["BE AUTHENTIC","Bekerja dengan tulus dan bertanggung jawab."]].map(([a,b],i)=><div key={a}><span>0{i+1}</span><div><strong>{a}</strong><p>{b}</p></div></div>)}</div></div>
      </section>

      <section className="to-ethics to-container">
        <div><Eyebrow>07 / OUR ETHICS & COMMITMENT</Eyebrow><h2>Care is part<br/>of the experience.</h2></div>
        <div className="to-ethics-copy"><p>Kesadaran tidak boleh menjadi alasan untuk mengabaikan tanggung jawab operasional. Keselamatan, kenyamanan, privasi, dan pilihan pribadi peserta selalu menjadi prioritas.</p><div className="to-ethics-list"><span><ShieldCheck size={18}/> Keselamatan dan kenyamanan</span><span><HeartHandshake size={18}/> Menghormati pilihan dan batas pribadi</span><span><Eye size={18}/> Menjaga privasi dan persetujuan dokumentasi</span><span><Compass size={18}/> Menghormati masyarakat lokal dan alam</span></div></div>
      </section>
    </main>

    <footer className="to-footer" id="closing"><div className="to-container"><Eyebrow>BABAGI · MINDFUL TRIP</Eyebrow><h2>Let Experience<br/><em>Speak.</em></h2><p>Kita membangun perjalanan dengan desain yang sadar, sehingga pengalaman itu berbicara sendiri.</p><div className="to-footer-bottom"><span>TEAM ORIENTATION / BAB 01</span><span>DESIGN WITH AWARENESS.</span><a href="#top">BACK TO TOP ↑</a></div></div></footer>
  </div>;
}
