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


      <section className="to-section to-container" id="team-understanding">
        <SectionHeading number="07" eyebrow="WHAT EVERY TEAM MEMBER SHOULD UNDERSTAND" title="Three things we<br/>must understand." />
        <div className="to-understanding-list">
          <article><span>01</span><div><h3>Perjalanan adalah pengalaman, bukan sekadar perpindahan tempat.</h3><p>Destinasi memang penting, tetapi pengalaman peserta tidak berhenti pada destinasi.</p></div></article>
          <article><span>02</span><div><h3>Setiap detail perjalanan membentuk pengalaman.</h3><p>Cara menyambut peserta, suasana kendaraan, pemilihan waktu, interaksi dengan masyarakat lokal, makanan, jeda, hingga cara mengakhiri perjalanan semuanya merupakan bagian dari desain.</p></div></article>
          <article><span>03</span><div><h3>Pengalaman tidak boleh dipaksakan.</h3><p>Kita boleh menyediakan kesempatan, tetapi tidak menentukan apa yang harus dirasakan peserta. Peserta boleh tertawa, diam, menikmati keramaian, memilih menyendiri, atau sekadar menikmati pemandangan. Semuanya sah.</p></div></article>
        </div>
      </section>

      <section className="to-section to-container" id="roles">
        <SectionHeading number="08" eyebrow="UNDERSTANDING EACH ROLE" title="Different roles.<br/>One shared philosophy." />
        <p className="to-section-intro">Semua orang membawa filosofi yang sama, tetapi tanggung jawabnya berbeda. Kesadaran bukan hanya tugas Mindful Facilitator; seluruh tim menerapkannya dalam peran masing-masing.</p>
        <div className="to-role-grid">
          <article><Eyebrow>TRIP COORDINATOR</Eyebrow><h3>Menjaga keseluruhan perjalanan.</h3><p>Memastikan perjalanan berjalan sesuai desain dan memahami mengapa aktivitas ditempatkan pada waktu dan lokasi tertentu.</p><ul><li>Mengapa ada waktu bebas setelah perjalanan panjang?</li><li>Mengapa makan bersama tidak perlu diburu-buru?</li><li>Mengapa ada ruang kosong dalam itinerary?</li></ul><p className="to-role-note">Keputusan berangkat dari desain pengalaman, bukan sekadar mengisi jadwal.</p></article>
          <article><Eyebrow>MINDFUL FACILITATOR</Eyebrow><h3>Mendampingi, bukan menggurui.</h3><p>Bukan guru mindfulness atau motivator. Perannya membantu menghadirkan pengalaman dan menjaga ruang bagi peserta.</p><ul><li>Memberikan pengantar aktivitas secara sederhana.</li><li>Membantu peserta memperhatikan pengalaman.</li><li>Menjaga ruang agar tidak terganggu.</li><li>Mengajukan pertanyaan reflektif bila sesuai.</li><li>Tidak memaksakan kesimpulan.</li></ul></article>
          <article><Eyebrow>TEMAN PERJALANAN</Eyebrow><h3>Menjadi pendamping yang mudah didekati.</h3><p>Peka terhadap situasi dan kebutuhan peserta, membantu tanpa membuat peserta merasa diawasi atau diatur.</p></article>
          <article><Eyebrow>SUPPORTING TEAM</Eyebrow><h3>Menjaga kebutuhan teknis tetap terpenuhi.</h3><p>Memastikan dukungan logistik, transportasi, perlengkapan, konsumsi, dan kebutuhan operasional berjalan baik karena semua detail ikut membentuk pengalaman.</p></article>
        </div>
      </section>

      <section className="to-section to-difference" id="guiding">
        <div className="to-container">
          <SectionHeading number="09" eyebrow="HOW WE GUIDE AN EXPERIENCE" title="Experience first.<br/>Meaning follows." />
          <p className="to-section-intro">Empat tahapan ini merupakan alat desain internal tim, bukan urutan acara yang wajib diketahui peserta.</p>
          <div className="to-stage-grid">
            <article><span>01</span><h3>EXPERIENCE</h3><strong>Berikan pengalaman.</strong><p>Jangan memulai dengan teori. Ajak peserta melakukan sesuatu.</p></article>
            <article><span>02</span><h3>NOTICE</h3><strong>Berikan ruang untuk menyadari.</strong><p>Jangan terburu-buru mengisi suasana dengan instruksi.</p></article>
            <article><span>03</span><h3>REFLECT</h3><strong>Buka ruang refleksi.</strong><p>Bila tepat, ajukan pertanyaan sederhana. Tidak harus selalu ada sesi diskusi.</p></article>
            <article><span>04</span><h3>INTEGRATE</h3><strong>Biarkan pengalaman terbawa.</strong><p>Tidak perlu memberikan pesan moral di akhir setiap aktivitas.</p></article>
          </div>
        </div>
      </section>

      <section className="to-section to-container" id="communication">
        <SectionHeading number="10" eyebrow="LANGUAGE & COMMUNICATION" title="How BABAGI<br/>speaks." />
        <p className="to-section-intro">Karakter brand terasa melalui cara tim berbicara. Gunakan bahasa yang natural, hangat, tidak menggurui, dan tidak berlebihan memakai istilah spiritual.</p>
        <div className="to-language-table">
          <div className="to-language-head"><span>HINDARI</span><span>GUNAKAN</span></div>
          {[
            ["Sekarang kita belajar mindfulness.","Mari kita coba pengalaman sederhana."],
            ["Kalian harus menikmati momen ini.","Nikmati dengan cara masing-masing."],
            ["Jangan terlalu banyak berpikir.","Perhatikan apa yang sedang muncul."],
            ["Kalian harus merasa tenang.","Tidak ada perasaan tertentu yang harus dicapai."],
            ["Apa makna yang kalian dapatkan?","Apa yang paling kamu ingat dari pengalaman tadi?"],
            ["Jangan main HP terus.","Mari beri sedikit waktu untuk menikmati sekitar."]
          ].map(([a,b])=><div className="to-language-row" key={a}><span>{a}</span><strong>{b}</strong></div>)}
        </div>
      </section>

      <section className="to-section to-difference" id="experience-design">
        <div className="to-container">
          <SectionHeading number="11" eyebrow="DESIGNING A CONSCIOUS JOURNEY" title="A journey needs<br/>room to breathe." />
          <p className="to-section-intro">Itinerary bukan hanya daftar kegiatan. Setiap perjalanan perlu memiliki keseimbangan enam elemen. Tidak semuanya harus menjadi sesi khusus; banyak yang dapat hadir secara alami.</p>
          <div className="to-elements-grid">
            <article><span>01</span><h3>Exploration</h3><p>Mengenal tempat dan lingkungan.</p></article>
            <article><span>02</span><h3>Connection</h3><p>Membangun hubungan antarmanusia.</p></article>
            <article><span>03</span><h3>Sensory Experience</h3><p>Mengalami lingkungan melalui indra.</p></article>
            <article><span>04</span><h3>Personal Space</h3><p>Memberikan ruang untuk diri sendiri.</p></article>
            <article><span>05</span><h3>Reflection</h3><p>Memberi kesempatan mengingat dan memahami pengalaman.</p></article>
            <article><span>06</span><h3>Enjoyment</h3><p>Bersantai, tertawa, dan bersenang-senang.</p></article>
          </div>
          <div className="to-itinerary-compare">
            <div><Eyebrow>DESAIN PERJALANAN BIASA</Eyebrow><p>07.00 Sarapan → 08.00 Pantai → 09.00 Foto → 10.00 Snorkeling → 12.00 Makan siang → 13.00 Pulang.</p></div>
            <div><Eyebrow>PENDEKATAN BABAGI</Eyebrow><p>07.00 Sarapan bersama → 08.00 Menikmati pantai → 09.00 Eksplorasi laut → 11.00 Waktu bebas → 12.00 Makan bersama → 13.00 Menikmati perjalanan pulang.</p></div>
          </div>
          <p className="to-caption">Perbedaannya bukan pada banyak atau sedikitnya aktivitas, tetapi pada bagaimana ruang dan waktu dirancang.</p>
        </div>
      </section>

      <section className="to-section to-container" id="situations">
        <SectionHeading number="12" eyebrow="REAL SITUATIONS" title="Respond with care,<br/>not judgement." />
        <div className="to-situation-table">
          {[
            ["Peserta memilih menyendiri","Hormati, tetapi tetap pastikan kondisinya baik."],
            ["Peserta terlalu banyak menggunakan ponsel","Jangan langsung menegur atau menghakimi."],
            ["Peserta tidak tertarik pada aktivitas","Berikan alternatif yang aman."],
            ["Peserta menangis atau emosional","Hadir, dengarkan, jangan memaksa bercerita."],
            ["Peserta terlambat","Tangani secara profesional tanpa mempermalukan."],
            ["Cuaca mengubah itinerary","Beradaptasi tanpa kehilangan kualitas pengalaman."],
            ["Peserta terlalu aktif dan ramai","Tidak perlu membungkam suasana selama tetap aman dan menghormati orang lain."]
          ].map(([a,b])=><div key={a}><strong>{a}</strong><p>{b}</p></div>)}
        </div>
        <p className="to-safety-note"><ShieldCheck size={19}/> Kesadaran bukan alasan untuk mengabaikan keselamatan, ketepatan waktu, atau tanggung jawab operasional.</p>
      </section>

      <section className="to-section to-difference" id="team-rituals">
        <div className="to-container">
          <SectionHeading number="13" eyebrow="OUR TEAM RITUALS" title="Align. Observe.<br/>Learn together." />
          <div className="to-ritual-grid">
            <article><span> A </span><div><h3>Pre-Trip Alignment</h3><p>Sebelum keberangkatan, seluruh tim melakukan briefing singkat.</p><ul><li>Jadwal, pembagian tugas, transportasi, akomodasi, cuaca, keselamatan, vendor, dan kebutuhan peserta.</li><li>Apa pengalaman utama yang ingin kita hadirkan?</li><li>Bagian mana yang membutuhkan perhatian khusus?</li><li>Di mana kita memberikan ruang bebas?</li><li>Apa yang tidak boleh kita paksakan?</li></ul></div></article>
            <article><span> B </span><div><h3>During-Trip Awareness</h3><p>Selama perjalanan, tim tidak hanya menjalankan tugas, tetapi juga mengamati.</p><ul><li>Apakah peserta nyaman?</li><li>Apakah itinerary terlalu padat?</li><li>Apakah suasana perlu diberi jeda?</li><li>Apakah ada kebutuhan yang belum terlihat?</li><li>Apakah aktivitas masih relevan dengan kondisi aktual?</li></ul></div></article>
            <article><span> C </span><div><h3>Post-Trip Reflection</h3><p>Setelah perjalanan selesai, evaluasi bukan hanya soal apakah semua kegiatan terlaksana.</p><ul><li>Momen apa yang paling berkesan?</li><li>Kapan peserta terlihat paling menikmati perjalanan?</li><li>Bagian mana yang terasa terlalu dipaksakan?</li><li>Apakah ada kesempatan yang terlewat?</li><li>Apa yang perlu diperbaiki pada perjalanan berikutnya?</li></ul></div></article>
          </div>
        </div>
      </section>
\n      <section className="to-ethics to-container">
        <div><Eyebrow>14 / OUR ETHICS & COMMITMENT</Eyebrow><h2>Care is part<br/>of the experience.</h2></div>
        <div className="to-ethics-copy"><p>BABAGI merancang pengalaman, bukan memberikan terapi. Keselamatan, kenyamanan, privasi, dan pilihan pribadi peserta selalu menjadi prioritas. Tim tidak menjanjikan healing atau penyembuhan, tidak melakukan interpretasi psikologis, dan tidak memaksa peserta membuka cerita pribadi atau mengikuti aktivitas refleksi. Dokumentasi harus menghormati persetujuan peserta. Kita juga menghormati budaya dan masyarakat lokal serta mengutamakan keselamatan fisik dan emosional.</p><div className="to-ethics-list"><span><ShieldCheck size={18}/> Keselamatan dan kenyamanan</span><span><HeartHandshake size={18}/> Menghormati pilihan dan batas pribadi</span><span><Eye size={18}/> Menjaga privasi dan persetujuan dokumentasi</span><span><Compass size={18}/> Menghormati masyarakat lokal dan alam</span></div></div>
      </section>
    </main>

    <footer className="to-footer" id="closing"><div className="to-container"><Eyebrow>BABAGI · MINDFUL TRIP</Eyebrow><h2>Let Experience<br/><em>Speak.</em></h2><p>Kita membangun perjalanan dengan desain yang sadar, sehingga pengalaman itu berbicara sendiri.</p><div className="to-footer-bottom"><span>TEAM ORIENTATION / BAB 01</span><span>DESIGN WITH AWARENESS.</span><a href="#top">BACK TO TOP ↑</a></div></div></footer>
  </div>;
}
