import React, { useState } from "react";
import { ArrowUpRight, ArrowRight, MapPin, CalendarDays, Clock3, Waves } from "lucide-react";
import "./ocean-escape.css";

const photos = {
  hero: "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=2400&q=92",
  island: "https://upload.wikimedia.org/wikipedia/commons/7/7d/Biawak_2019-09-09_Sentinel_2_SR.jpg",
  boat: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1400&q=90",
  coast: "https://images.unsplash.com/photo-1510414842594-a61c69b5ae57?auto=format&fit=crop&w=1400&q=90",
  sea: "https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=1400&q=90",
  biawak: "https://upload.wikimedia.org/wikipedia/commons/7/7d/Biawak_2019-09-09_Sentinel_2_SR.jpg"
};

const copy = {
  id: {
    nav: "PESAN TEMPAT", eyebrow: "SEJENAK MENJAUH, LEBIH DEKAT DENGAN BIRU",
    line1: "KELUAR DARI", line2: "RUTINITAS.", line3: "MASUK KE", line4: "LAUT.",
    coverA: "Tinggalkan riuhnya.", coverB: "Temukan birumu.",
    index: "PULAU BIAWAK — INDONESIA", side: "CATATAN UNTUK DIRI SENDIRI / 001",
    overline: "SUDAH KE MANA-MANA, KECUALI KE SINI.",
    manifestoA: "Terlalu banyak tab terbuka.", manifestoB: "Terlalu sedikit cakrawala.",
    closeA: "Tutup laptop.", closeB: "Buka cakrawala.",
    find: "01 — TEMUKAN PULAU", flow: "02 — IKUTI ALURNYA", stay: "03 — NIKMATI MOMEN",
    noA: "TANPA DAFTAR.", noB: "TANPA TERBURU-BURU.",
    story: "Hanya laut, cerita, dan sedikit lebih banyak kehidupan.",
    chapter: "BAB BERIKUTNYA", discover: "JELAJAHI PERJALANAN",
    brief: "RINGKASAN PERJALANAN", when: "TANGGAL", where: "LOKASI",
    duration: "DURASI", departure: "KEBERANGKATAN", from: "HARGA MULAI DARI",
    person: "/ ORANG", book: "SAYA IKUT — PESAN TEMPAT",
    note: "Kuota dan konfirmasi keberangkatan mengikuti informasi terbaru dari tim BABAGI.",
    call: "WAKTUNYA UNTUK DIRI SENDIRI", join: "IKUT OCEAN ESCAPE",
    last: "Jangan hanya", last2: "melihat", last3: "laut.", lastp: "Jadilah bagian dari birunya.",
    credit: "Citra satelit Kepulauan Biawak: Sentinel-2 / Copernicus, diolah oleh RXerself · CC BY-SA 3.0 IGO."
  },
  en: {
    nav: "BOOK YOUR SEAT", eyebrow: "A LITTLE ESCAPE, A LOT OF BLUE",
    line1: "OUT OF", line2: "OFFICE.", line3: "INTO THE", line4: "OCEAN.",
    coverA: "Leave the noise.", coverB: "Find your blue.",
    index: "BIAWAK ISLAND — INDONESIA", side: "A NOTE TO YOURSELF / 001",
    overline: "YOU HAVE BEEN EVERYWHERE, EXCEPT HERE.",
    manifestoA: "Too many tabs open.", manifestoB: "Not enough horizons.",
    closeA: "Close the laptop.", closeB: "Open the sea.",
    find: "01 — FIND YOUR ISLAND", flow: "02 — GO WITH THE FLOW", stay: "03 — STAY FOR THE MOMENT",
    noA: "NO CHECKLISTS.", noB: "NO RUSHING.",
    story: "Just sea, stories, and a little more life.",
    chapter: "THE NEXT CHAPTER", discover: "DISCOVER THE TRIP",
    brief: "YOUR ESCAPE, IN BRIEF", when: "WHEN", where: "WHERE",
    duration: "DURATION", departure: "DEPARTURE", from: "YOUR SEAT STARTS FROM",
    person: "/ PERSON", book: "I'M IN — BOOK MY SEAT",
    note: "Availability and departure confirmation are subject to the latest update from the BABAGI team.",
    call: "YOUR TIME IS NOW", join: "JOIN OCEAN ESCAPE",
    last: "Don't just", last2: "scroll", last3: "the ocean.", lastp: "Be where the blue is.",
    credit: "Biawak Islands satellite image: Sentinel-2 / Copernicus, processed by RXerself · CC BY-SA 3.0 IGO."
  }
};

export default function OceanEscapeLanding({ go, openTrip, websiteTrips = [] }) {
  const [lang, setLang] = useState("id");
  const t = copy[lang];
  const trip = websiteTrips.find(item => item.slug === "ocean-escape");
  const showTrip = () => trip ? openTrip(trip) : go("trips");
  const startBooking = () => trip?.id ? go("booking", trip.id) : go("trips");

  return <main className="ocean-campaign oe-editorial" lang={lang}>
    <section className="oe-cover" style={{backgroundImage:`linear-gradient(180deg,rgba(3,24,34,.1) 20%,rgba(3,24,34,.72) 100%),url("${photos.hero}")`}}>
      <header className="oe-topbar"><a className="oe-wordmark" href="#top">BABAGI<span>®</span></a><span>MINDFUL TRIP / 2026</span><div className="oe-nav-actions"><div className="oe-language" aria-label="Choose language"><button className={lang === "id" ? "active" : ""} onClick={() => setLang("id")}>ID</button><span>/</span><button className={lang === "en" ? "active" : ""} onClick={() => setLang("en")}>EN</button></div><button onClick={startBooking}>{t.nav} <ArrowUpRight size={15}/></button></div></header>
      <div className="oe-cover-copy" id="top"><div className="oe-eyebrow"><span/> {t.eyebrow}</div><h1>{t.line1}<br/><i>{t.line2}</i><br/>{t.line3}<br/><i>{t.line4}</i></h1><div className="oe-cover-bottom"><p>{t.coverA}<br/><strong>{t.coverB}</strong></p><button className="oe-circle-cta" onClick={showTrip} aria-label="Explore Ocean Escape"><ArrowUpRight size={25}/></button></div></div>
      <div className="oe-cover-index"><span>01 / 04</span><span>{t.index}</span></div>
    </section>

    <section className="oe-manifesto oe-pad">
      <div className="oe-side-label">{t.side}</div>
      <div className="oe-manifesto-main"><p className="oe-overline">{t.overline}</p><h2>{t.manifestoA}<br/><i>{t.manifestoB}</i></h2><div className="oe-manifesto-foot"><span>{t.closeA}<br/>{t.closeB}</span><span className="oe-stamp">TAKE<br/>A BREAK<br/>↘</span></div></div>
    </section>

    <section className="oe-photo-story">
      <div className="oe-story-large"><img src={photos.island} alt={lang === "id" ? "Citra satelit gugusan Kepulauan Biawak" : "Satellite image of the Biawak Islands cluster"}/><span>{lang === "id" ? "01 — GUGUSAN KEPULAUAN BIAWAK" : "01 — BIAWAK ISLANDS CLUSTER"}</span></div>
      <div className="oe-story-small"><img src={photos.boat} alt={lang === "id" ? "Perahu di perairan tropis" : "Boat on tropical waters"}/><span>{t.flow}</span></div>
      <div className="oe-story-wide"><img src={photos.coast} alt={lang === "id" ? "Garis pantai tropis" : "Tropical coastline"}/><span>{t.stay}</span></div>
      <div className="oe-story-caption"><span>{t.noA}<br/>{t.noB}</span><p>{t.story}</p></div>
    </section>

    <section className="oe-trip-intro oe-pad">
      <div className="oe-trip-label"><span>{t.chapter}</span><span>02 / 04</span></div>
      <h2>OCEAN<br/><i>ESCAPE.</i></h2>
      <div className="oe-trip-bottom"><p>{lang === "id" ? "Dua hari. Satu jeda untuk kembali seimbang." : "Two days. One island state of mind."}</p><button className="oe-outline-cta" onClick={showTrip}>{t.discover} <ArrowUpRight size={16}/></button></div>
    </section>

    <section className="oe-details">
      <div className="oe-details-image"><img src={photos.sea} alt={lang === "id" ? "Ombak laut biru" : "Blue ocean waves"}/><span>THE BLUE IS CALLING.</span></div>
      <div className="oe-details-panel">
        <div className="oe-overline">{t.brief}</div>
        <h3>Pulau Biawak<br/><i>& Pulau Gosong</i></h3>
        <div className="oe-detail-row"><CalendarDays/><div><small>{t.when}</small><strong>05—06 DECEMBER 2026</strong></div></div>
        <div className="oe-detail-row"><MapPin/><div><small>{t.where}</small><strong>{lang === "id" ? "INDRAMAYU, JAWA BARAT" : "INDRAMAYU, WEST JAVA"}</strong></div></div>
        <div className="oe-detail-row"><Clock3/><div><small>{t.duration}</small><strong>{lang === "id" ? "2 HARI · 1 MALAM" : "2 DAYS · 1 NIGHT"}</strong></div></div>
        <div className="oe-detail-row"><Waves/><div><small>{t.departure}</small><strong>{lang === "id" ? "BANDUNG" : "BANDUNG"}</strong></div></div>
        <div className="oe-price"><span>{t.from}</span><strong>Rp888.000</strong><small>{t.person}</small></div>
        <button className="oe-book-button" onClick={startBooking}>{t.book} <ArrowRight size={18}/></button>
        <p className="oe-note">{t.note}</p>
      </div>
    </section>

    <section className="oe-last-call" style={{backgroundImage:`linear-gradient(90deg,rgba(4,24,34,.6),rgba(4,24,34,.05)),url("${photos.hero}")`}}>
      <div className="oe-last-inner"><span className="oe-overline">03 / 04 — {t.call}</span><h2>{t.last}<br/><i>{t.last2}</i><br/>{t.last3}</h2><p>{t.lastp}</p><button className="oe-book-button" onClick={startBooking}>{t.join} <ArrowRight size={18}/></button></div>
      <div className="oe-last-footer"><span>BABAGI® — MINDFUL TRIP</span><span>LEAVE THE NOISE. FIND THE BLUE.</span></div>
    </section>
    <footer className="oe-image-credit"><span>{t.credit}</span><a href="https://commons.wikimedia.org/wiki/File:Biawak_2019-09-09_Sentinel_2_SR.jpg" target="_blank" rel="noreferrer">IMAGE SOURCE / WIKIMEDIA COMMONS</a></footer>
  </main>;
}
