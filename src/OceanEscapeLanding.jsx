import React from "react";
import { ArrowUpRight, ArrowRight, MapPin, CalendarDays, Clock3, Waves } from "lucide-react";
import "./ocean-escape.css";

const photos = {
  hero: "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=2400&q=92",
  island: "https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&w=1400&q=90",
  boat: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1400&q=90",
  coast: "https://images.unsplash.com/photo-1510414842594-a61c69b5ae57?auto=format&fit=crop&w=1400&q=90",
  sea: "https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=1400&q=90"
};

export default function OceanEscapeLanding({ go, openTrip, websiteTrips = [] }) {
  const trip = websiteTrips.find(item => item.slug === "ocean-escape");
  const showTrip = () => trip ? openTrip(trip) : go("trips");
  const startBooking = () => trip?.id ? go("booking", trip.id) : go("trips");

  return <main className="ocean-campaign oe-editorial">
    <section className="oe-cover" style={{backgroundImage:`linear-gradient(180deg,rgba(3,24,34,.1) 20%,rgba(3,24,34,.72) 100%),url("${photos.hero}")`}}>
      <header className="oe-topbar"><a className="oe-wordmark" href="#top">BABAGI<span>®</span></a><span>MINDFUL TRIP / 2026</span><button onClick={startBooking}>BOOK YOUR SEAT <ArrowUpRight size={15}/></button></header>
      <div className="oe-cover-copy" id="top"><div className="oe-eyebrow"><span/> A LITTLE ESCAPE, A LOT OF BLUE</div><h1>OUT OF<br/><i>OFFICE.</i><br/>INTO THE<br/><i>OCEAN.</i></h1><div className="oe-cover-bottom"><p>Leave the noise.<br/><strong>Find your blue.</strong></p><button className="oe-circle-cta" onClick={showTrip} aria-label="Explore Ocean Escape"><ArrowUpRight size={25}/></button></div></div>
      <div className="oe-cover-index"><span>01 / 04</span><span>PULAU BIAWAK — INDONESIA</span></div>
    </section>

    <section className="oe-manifesto oe-pad">
      <div className="oe-side-label">A NOTE TO YOURSELF / 001</div>
      <div className="oe-manifesto-main"><p className="oe-overline">YOU HAVE BEEN EVERYWHERE, EXCEPT HERE.</p><h2>Too many tabs open.<br/><i>Not enough horizons.</i></h2><div className="oe-manifesto-foot"><span>Close the laptop.<br/>Open the sea.</span><span className="oe-stamp">TAKE<br/>A BREAK<br/>↘</span></div></div>
    </section>

    <section className="oe-photo-story">
      <div className="oe-story-large"><img src={photos.island} alt="Pulau tropis dengan laut biru"/><span>01 — FIND YOUR ISLAND</span></div>
      <div className="oe-story-small"><img src={photos.boat} alt="Perjalanan menyusuri laut dengan perahu"/><span>02 — GO WITH THE FLOW</span></div>
      <div className="oe-story-wide"><img src={photos.coast} alt="Hamparan laut dan garis pantai"/><span>03 — STAY FOR THE MOMENT</span></div>
      <div className="oe-story-caption"><span>NO CHECKLISTS.<br/>NO RUSHING.</span><p>Just sea, stories<br/>and a little more life.</p></div>
    </section>

    <section className="oe-trip-intro oe-pad">
      <div className="oe-trip-label"><span>THE NEXT CHAPTER</span><span>02 / 04</span></div>
      <h2>OCEAN<br/><i>ESCAPE.</i></h2>
      <div className="oe-trip-bottom"><p>Two days. One island state of mind.</p><button className="oe-outline-cta" onClick={showTrip}>DISCOVER THE TRIP <ArrowUpRight size={16}/></button></div>
    </section>

    <section className="oe-details">
      <div className="oe-details-image"><img src={photos.sea} alt="Tekstur ombak laut biru"/><span>THE BLUE IS CALLING.</span></div>
      <div className="oe-details-panel">
        <div className="oe-overline">YOUR ESCAPE, IN BRIEF</div>
        <h3>Pulau Biawak<br/><i>& Pulau Gosong</i></h3>
        <div className="oe-detail-row"><CalendarDays/><div><small>WHEN</small><strong>05—06 DECEMBER 2026</strong></div></div>
        <div className="oe-detail-row"><MapPin/><div><small>WHERE</small><strong>INDRAMAYU, WEST JAVA</strong></div></div>
        <div className="oe-detail-row"><Clock3/><div><small>DURATION</small><strong>2 DAYS · 1 NIGHT</strong></div></div>
        <div className="oe-detail-row"><Waves/><div><small>DEPARTURE</small><strong>BANDUNG</strong></div></div>
        <div className="oe-price"><span>YOUR SEAT STARTS FROM</span><strong>Rp888.000</strong><small>/ PERSON</small></div>
        <button className="oe-book-button" onClick={startBooking}>I'M IN — BOOK MY SEAT <ArrowRight size={18}/></button>
        <p className="oe-note">Kuota dan konfirmasi keberangkatan mengikuti informasi terbaru dari tim BABAGI.</p>
      </div>
    </section>

    <section className="oe-last-call" style={{backgroundImage:`linear-gradient(90deg,rgba(4,24,34,.6),rgba(4,24,34,.05)),url("${photos.hero}")`}}>
      <div className="oe-last-inner"><span className="oe-overline">03 / 04 — YOUR TIME IS NOW</span><h2>DON'T JUST<br/><i>SCROLL</i><br/>THE OCEAN.</h2><p>Be where the blue is.</p><button className="oe-book-button" onClick={startBooking}>JOIN OCEAN ESCAPE <ArrowRight size={18}/></button></div>
      <div className="oe-last-footer"><span>BABAGI® — MINDFUL TRIP</span><span>LEAVE THE NOISE. FIND THE BLUE.</span></div>
    </section>
  </main>;
}
