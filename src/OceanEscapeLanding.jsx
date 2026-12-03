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
    nav: "PESAN TEMPAT", eyebrow: "UNTUK KAMU YANG SELALU BILANG: NANTI KALAU SUDAH SENGGANG.",
    line1: "SENIN—JUMAT", line2: "SELALU ON.", line3: "AKHIR PEKAN INI", line4: "GILIRANMU.",
    coverA: "Bukan kabur dari kerja.", coverB: "Cuma ingat hidup di luar kerja.",
    index: "PULAU BIAWAK — INDONESIA", side: "SEBUAH PENGINGAT / 001",
    overline: "KALENDER PENUH. WAKTU UNTUK DIRI SENDIRI?",
    manifestoA: "Bukan sekadar liburan.", manifestoB: "Berhenti jadi orang yang harus selalu ada.",
    closeA: "Balas nanti.", closeB: "Nikmati sekarang.",
    find: "01 — LIHAT LEBIH JAUH", flow: "02 — TINGGALKAN NOTIFIKASI", stay: "03 — HADIR SEPENUHNYA",
    noA: "TIDAK HARUS SELALU AVAILABLE.", noB: "TIDAK SEMUA PESAN HARUS DIBALAS.",
    story: "Sesekali, hadir saja untuk dirimu sendiri. Tidak untuk pekerjaan, tidak untuk tuntutan siapa pun.",
    chapter: "AMBIL JEDA YANG TERTUNDA", discover: "LIHAT RENCANA PERJALANAN",
    brief: "DETAIL PERJALANAN", when: "TANGGAL", where: "LOKASI",
    duration: "DURASI", departure: "KEBERANGKATAN", from: "MULAI DARI",
    person: "/ ORANG", book: "AKU MAU IKUT — PESAN TEMPAT",
    note: "Kuota dan konfirmasi keberangkatan mengikuti informasi terbaru dari tim BABAGI.",
    call: "KALI INI, PILIH DIRIMU", join: "AMBIL JATAH JEDAMU",
    last: "Biar email", last2: "menunggu", last3: "sebentar.", lastp: "Akhir pekan ini, waktunya kamu yang jadi prioritas.",
    credit: "Citra satelit Kepulauan Biawak: Sentinel-2 / Copernicus, diolah oleh RXerself · CC BY-SA 3.0 IGO."
  },
  en: {
    nav: "BOOK YOUR SEAT", eyebrow: "FOR THOSE WHO KEEP SAYING: MAYBE WHEN THINGS SLOW DOWN.",
    line1: "MONDAY TO FRIDAY", line2: "ALWAYS ON.", line3: "THIS WEEKEND", line4: "IS YOURS.",
    coverA: "Not running away from work.", coverB: "Just making room for life.",
    index: "BIAWAK ISLAND — INDONESIA", side: "A LITTLE REMINDER / 001",
    overline: "FULL CALENDAR. WHEN WAS YOUR LAST DAY OFF?",
    manifestoA: "More than a holiday.", manifestoB: "A moment to stop being everyone’s go-to person.",
    closeA: "Reply later.", closeB: "Be here now.",
    find: "01 — LOOK CLOSER", flow: "02 — LEAVE THE NOTIFICATIONS", stay: "03 — BE FULLY PRESENT",
    noA: "YOU DON’T HAVE TO BE ALWAYS ON.", noB: "NOT EVERY MESSAGE NEEDS A REPLY.",
    story: "Sometimes, just be there for yourself. Not for work. Not for everyone else’s expectations.",
    chapter: "TAKE THAT LONG-OVERDUE BREAK", discover: "EXPLORE THE ITINERARY",
    brief: "TRIP DETAILS", when: "DATE", where: "LOCATION",
    duration: "DURATION", departure: "DEPARTURE", from: "STARTING FROM",
    person: "/ PERSON", book: "COUNT ME IN — BOOK A SEAT",
    note: "Availability and departure confirmation are subject to the latest update from the BABAGI team.",
    call: "MAKE TIME FOR YOURSELF", join: "CLAIM YOUR TIME OFF",
    last: "Let your inbox", last2: "wait", last3: "a little.", lastp: "This weekend, make yourself the priority.",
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
      <div className="oe-trip-bottom"><p>{lang === "id" ? "48 jam jauh dari rutinitas. Dekat lagi dengan hal-hal yang bikin kamu merasa hidup." : "48 hours away from the routine. Closer to what makes you feel alive."}</p><button className="oe-outline-cta" onClick={showTrip}>{t.discover} <ArrowUpRight size={16}/></button></div>
    </section>

    <section className="oe-details">
      <div className="oe-details-image"><img src={photos.sea} alt={lang === "id" ? "Ombak laut biru" : "Blue ocean waves"}/><span>YOUR OUT OF OFFICE MOMENT.</span></div>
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
