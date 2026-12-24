import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { ArrowRight, ArrowUpRight, Menu, X, MapPin, CalendarDays, Clock3, Users, Check, ChevronDown, Instagram, MessageCircle, Compass, Share2 } from "lucide-react";
import "./styles.css";
import { supabase } from "./lib/supabase";
import Admin from "./Admin";
import ResetPassword from "./ResetPassword";
import OceanEscapeLanding from "./OceanEscapeLanding";
import OceanProgramLanding from "./OceanProgramLanding";
import BabagiLanding from "./BabagiLanding";

const trips = [
  {
    slug: "ocean-escape", category: "laut", program: "SABA Laut", title: "Ocean Escape",
    location: "Pulau Biawak & Pulau Gosong, Indramayu", date: "5–6 Desember 2026",
    duration: "2 Hari 1 Malam", price: 777000, status: "Jadwal tersedia",
    image: "https://images.unsplash.com/photo-1510414842594-a61c69b5ae57?auto=format&fit=crop&w=1400&q=88",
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
    image: "https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=1400&q=88",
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
    image: "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1400&q=88",
    short: "Mengenal tempat melalui cerita, budaya, dan kehidupan masyarakat lokal.",
    description: "Perjalanan untuk mengenal sebuah tempat dari dekat. Bukan hanya datang dan melihat, tetapi membuka ruang untuk mendengar cerita, memahami keseharian, dan berjumpa dengan masyarakat lokal.",
    highlights: ["Cerita dan budaya lokal", "Perjumpaan komunitas", "Kuliner dan keseharian", "Pengalaman berbasis tempat"],
    itinerary: [["Rangkaian perjalanan", "Destinasi, agenda, dan aktivitas akan diumumkan bersama jadwal resmi."]],
    includes: ["Detail fasilitas diumumkan pada saat trip dibuka"],
    excludes: ["Akan diinformasikan pada detail program"]
  }
];


const LanguageContext = React.createContext({lang:"id",setLang:()=>{}});
function useLanguage(){return React.useContext(LanguageContext);}
const uiEN = {"Beranda":"Home","Mulai Perjalanan":"Start Your Journey","Kenali Full Moon Escape":"Discover Full Moon Escape","Kenali perjalanan":"Discover the experience","Tentang BABAGI":"About BABAGI","Satu perjalanan mindful setiap bulan, mengikuti momentum bulan purnama. Menemukan ruang untuk terhubung dengan alam, tempat, dan diri sendiri.":"One mindful journey every month, inspired by the full moon. Make room to reconnect with nature, places, and yourself.","Satu perjalanan setiap bulan, mengikuti momentum bulan purnama. Menikmati alam dengan ritme yang lebih seimbang—di laut, gunung, atau ruang-ruang lokal yang dipilih dengan cermat.":"One journey each month, guided by the full moon. Experience nature at a balanced pace—by the sea, in the mountains, or in thoughtfully selected local places.","Lihat perjalanan berikutnya":"Explore upcoming journeys","Tiga lanskap, tiga karakter perjalanan. Temukan pengalaman yang paling dekat dengan suasana yang sedang kamu cari.":"Three landscapes, three distinct ways to travel. Find the experience that matches the feeling you are looking for.","Perjalanan pilihan BABAGI. Temukan jadwal yang cocok dan bergabung bersama teman perjalanan baru.":"A selection of BABAGI journeys. Find a date that works for you and meet fellow travellers.","Lihat semua trip":"View all trips","Jelajahi Journal":"Explore the Journal","Catatan destinasi, alam, budaya, dan cara menikmati perjalanan dengan lebih sadar.":"Stories about destinations, nature, culture, and more mindful ways to travel.","Tidak harus pergi jauh untuk menemukan sesuatu yang berarti.":"You don't have to travel far to find something meaningful.","Kami memberi ruang bagi perjalanan yang terencana, pengalaman yang terasa, dan perjumpaan yang tumbuh dengan alami.":"We make room for thoughtful journeys, meaningful experiences, and connections that grow naturally.","Setiap program BABAGI dirancang dengan pengalaman yang terintegrasi. Aktivitas tidak dipaksakan; peserta tetap punya ruang untuk menikmati perjalanan dengan caranya masing-masing.":"Every BABAGI program is designed as an integrated experience. Activities are never forced; everyone has room to enjoy the journey in their own way.","Temukan program":"Explore our programs","Perjalanan berikutnya dimulai dari sini.":"Your next journey starts here.","Punya pertanyaan atau ingin bergabung dengan salah satu perjalanan BABAGI?":"Have a question or want to join a BABAGI journey?","Tanya & booking":"Enquire & book","Pilih perjalanan yang sesuai dengan waktumu. Setiap trip BABAGI dirancang untuk memberi pengalaman yang lebih dari sekadar destinasi.":"Choose a journey that fits your schedule. Every BABAGI trip is designed to offer more than just a destination.","Semua trip":"All trips","Lihat detail":"View details","Mulai dari":"Starting from","Segera hadir":"Coming soon","Jadwal tersedia":"Scheduled","Kembali ke Open Trip":"Back to Upcoming Trips","Tentang perjalanan":"About the journey","Ruang untuk mengalami lebih banyak.":"Room to experience more.","Destinasi":"Destination","Tanggal":"Date","Durasi":"Duration","Yang akan kamu alami":"What you'll experience","Rangkaian perjalanan":"Itinerary","Termasuk":"Included","Tidak termasuk":"Not included","per peserta":"per person","Mulai perjalananmu.":"Start your journey.","Isi informasi berikut. Tim BABAGI akan membantu menjawab pertanyaan dan memberikan informasi lebih lanjut tentang perjalanan pilihanmu.":"Fill in the details below. The BABAGI team will help answer your questions and share more information about your chosen journey.","Booking belum dianggap terkonfirmasi sampai tim BABAGI memberikan konfirmasi jadwal, ketersediaan seat, dan instruksi booking fee.":"Your booking is not confirmed until the BABAGI team confirms the schedule, seat availability, and booking-fee instructions.","Nama lengkap":"Full name","Nomor WhatsApp":"WhatsApp number","Pilih perjalanan":"Choose a journey","Tanggal perjalanan":"Travel date","Jumlah peserta":"Number of travellers","Lanjutkan via WhatsApp":"Continue on WhatsApp","Dengan mengirim form ini, kamu akan diarahkan ke WhatsApp untuk melanjutkan percakapan dengan BABAGI.":"By submitting this form, you'll be redirected to WhatsApp to continue your conversation with BABAGI.","Masukkan nama":"Enter your name","peserta":"travellers","Baca artikel":"Read article","Kembali ke Journal":"Back to Journal","Catatan perjalanan, panduan destinasi, alam, budaya, dan inspirasi untuk menjelajah dengan lebih sadar.":"Travel stories, destination guides, nature, culture, and inspiration for more mindful exploration.","Artikel contoh ini merupakan konten awal frontend. Pengelolaan artikel dan metadata SEO akan dipindahkan ke CMS setelah Supabase terhubung.":"These sample articles are starter content. Article publishing and SEO metadata will be managed through the CMS once Supabase is connected.","Temukan perjalanan BABAGI":"Discover BABAGI journeys","Kontak & Booking":"Contact & Booking","Jeda kecil untuk menikmati laut, pulau, dan kebersamaan.":"A little pause to enjoy the sea, islands, and time together.","Dua hari untuk menikmati lanskap Pulau Biawak dan Pulau Gosong. Perjalanan ini dirancang sebagai ruang untuk menepi sejenak, menikmati alam pesisir, dan membangun perjumpaan yang hangat.":"Two days to experience Pulau Biawak and Pulau Gosong. A chance to slow down, enjoy the coast, and share warm moments together.","Menjelajah Pulau Biawak":"Explore Pulau Biawak","Menikmati Pulau Gosong":"Discover Pulau Gosong","Perjalanan perahu nelayan":"A local fishing-boat crossing","Waktu santai dan kebersamaan":"Time to unwind and connect","Berjalan lebih pelan, menghirup udara segar, dan menyatu dengan alam.":"Slow down, breathe in the fresh air, and reconnect with nature.","Pengalaman menjelajah lanskap pegunungan dengan ritme yang seimbang. Ada ruang untuk berjalan, berhenti, mengamati, dan menikmati alam tanpa terburu-buru.":"Explore mountain landscapes at a balanced pace, with time to walk, pause, observe, and enjoy nature without rushing.","Mengenal tempat melalui cerita, budaya, dan kehidupan masyarakat lokal.":"Discover places through local stories, culture, and everyday life.","Perjalanan untuk mengenal sebuah tempat dari dekat. Bukan hanya datang dan melihat, tetapi membuka ruang untuk mendengar cerita, memahami keseharian, dan berjumpa dengan masyarakat lokal.":"Get to know a place more closely. Go beyond seeing the sights: listen to stories, understand everyday life, and connect with local communities.","Menikmati perjalanan laut dengan ritme yang lebih pelan":"Enjoying the coast at a slower pace","Perspektif BABAGI tentang memberi ruang untuk menikmati lanskap pesisir.":"BABAGI's perspective on making room to enjoy coastal landscapes.","Perjalanan bukan hanya tentang destinasi":"A journey is about more than the destination","Mengapa pengalaman, ritme, dan kehadiran menjadi bagian dari perjalanan.":"Why experience, pace, and presence matter on a journey.","Mengenal tempat melalui cerita masyarakat lokal":"Getting to know a place through local stories","Melihat perjalanan sebagai kesempatan untuk terhubung dengan kehidupan setempat.":"Seeing travel as an opportunity to connect with local life."};
const tripEN = {"ocean-escape":{"location":"Pulau Biawak & Pulau Gosong, Indramayu","date":"5–6 December 2026","duration":"2 Days 1 Night","status":"Scheduled","short":"A little pause to enjoy the sea, islands, and time together.","description":"Two days to experience Pulau Biawak and Pulau Gosong. A chance to slow down, enjoy the coast, and share warm moments together.","highlights":["Explore Pulau Biawak","Discover Pulau Gosong","A local fishing-boat crossing","Time to unwind and connect"],"itinerary":[["Day 1","Gather in Bandung and travel to Indramayu. Cross to Pulau Biawak, explore the island, then enjoy dinner and rest."],["Day 2","Enjoy the morning. Visit Pulau Gosong depending on sea conditions, return to the mainland, and travel home."]],"includes":["Transport from the designated departure point","Return boat crossing","Accommodation as specified in the package","Meals as listed in the itinerary","BABAGI trip companion"],"excludes":["Personal expenses","Meals outside the package","Additional costs caused by circumstances beyond the organiser's control"]},"mountain-stillness":{"location":"West Java","date":"Schedule to be announced","duration":"Program dependent","status":"Coming soon","short":"Slow down, breathe in the fresh air, and reconnect with nature.","description":"Explore mountain landscapes at a balanced pace, with time to walk, pause, observe, and enjoy nature without rushing.","highlights":["Nature exploration","Nature Blending","Quiet moments and reflection","Shared experiences"],"itinerary":[["Journey outline","Route, duration, and activities will be announced with the official schedule."]],"includes":["Facilities will be announced when the trip opens"],"excludes":["Details to be announced"]},"stories-of-lembur":{"location":"Selected local destinations","date":"Schedule to be announced","duration":"Program dependent","status":"Coming soon","short":"Discover places through local stories, culture, and everyday life.","description":"Get to know a place more closely. Go beyond seeing the sights: listen to stories, understand everyday life, and connect with local communities.","highlights":["Local stories and culture","Community encounters","Food and everyday life","Place-based experiences"],"itinerary":[["Journey outline","Destination, agenda, and activities will be announced with the official schedule."]],"includes":["Facilities will be announced when the trip opens"],"excludes":["Details to be announced"]}};
function localizedText(source,key,fallback,lang="id") {
  const read=value=>typeof value==="string"?value:value?.content;
  const base=read(source?.[key]);
  const english=read(source?.[key+"_en"]) || read(source?.[key]?.content_en) || read(source?.[key]?.english);
  return lang==="en" ? (english || fallback || base) : (base || fallback);
}
function tx(lang,value){return lang==="en"?(uiEN[value]||value):value;}
function localTrip(trip,lang){
  if(lang!=="en") return trip;
  const dynamic={
    title:trip.title_en, program:trip.program_en, location:trip.location_en, date:trip.date_en, duration:trip.duration_en,
    short:trip.short_en, description:trip.description_en, status:trip.status_en,
    highlights:trip.highlights_en, itinerary:trip.itinerary_en,
    includes:trip.includes_en, excludes:trip.excludes_en
  };
  return {...trip,...(tripEN[trip.slug]||{}),...Object.fromEntries(Object.entries(dynamic).filter(([,value])=>value!==undefined && value!==null && value!==""))};
}

const money = (n,lang="id") => new Intl.NumberFormat(lang==="en"?"en-US":"id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);

function scheduleToTrip(item) {
  const product = item.trip_products || {};
  const program = product.programs || {};
  const programSlug = String((program.slug || "")+" "+(program.program_type || "")+" "+(program.name || "")).toLowerCase();
  const category = programSlug.includes("laut") || programSlug.includes("sea") ? "laut" : programSlug.includes("gunung") || programSlug.includes("mountain") ? "gunung" : programSlug.includes("lembur") || programSlug.includes("local") ? "lembur" : "semua";
  const itinerarySource = Array.isArray(product.itinerary) && product.itinerary.length ? product.itinerary : item.itinerary;
  const itinerary = Array.isArray(itinerarySource) ? itinerarySource.map((entry,index) => Array.isArray(entry) ? [entry[0] || `Agenda ${index+1}`,entry[1] || ""] : [entry.day || entry.title || `Agenda ${index+1}`,entry.description || entry.detail || ""]) : [];
  const formatDate = value => value ? new Date(value+"T00:00:00").toLocaleDateString("id-ID",{day:"numeric",month:"long",year:"numeric"}) : "";
  const start = formatDate(item.start_date), end = formatDate(item.end_date);
  const date = start ? (end && end!==start ? start+" – "+end : start) : "Tanggal menyusul";
  const formatDateEN = value => value ? new Date(value+"T00:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric"}) : "";
  const startEN = formatDateEN(item.start_date), endEN = formatDateEN(item.end_date);
  const dateEN = startEN ? (endEN && endEN!==startEN ? startEN+" – "+endEN : startEN) : "Date to be confirmed";
  const statusLabel = item.status === "full" ? "Kuota penuh" : item.status === "closed" ? "Pendaftaran ditutup" : item.status === "cancelled" ? "Dibatalkan" : item.status === "completed" ? "Selesai" : "Jadwal tersedia";
  const highlights = Array.isArray(product.highlights) && product.highlights.length ? product.highlights : itinerary.map(entry=>entry[0]).filter(Boolean);
  return {
    id:item.id, slug:product.slug || item.slug, category, program:program.name || "BABAGI Trip", program_en:program.name_en,
    title:product.title || item.title, title_en:product.title_en || item.title_en,
    location:item.meeting_point || product.meeting_point || "Lokasi / meeting point menyusul", location_en:item.meeting_point_en || product.meeting_point_en, date, date_en:dateEN,
    duration:item.duration_label || "Durasi menyusul", duration_en:item.duration_label_en, price:Number(item.price_per_person || 0), bookingFee:Number(item.booking_fee_per_person || 0), startDate:item.start_date, endDate:item.end_date,
    status:statusLabel, status_en:item.status_label_en, image:product.thumbnail_image_url || item.thumbnail_image_url || product.hero_image_url || item.hero_image_url || program.cover_image_url || "",
    heroImage:product.hero_image_url || item.hero_image_url || product.thumbnail_image_url || program.cover_image_url || "",
    short:product.short_description || item.short_description || "", short_en:product.short_description_en || item.short_description_en, description:product.description || product.short_description || item.short_description || "", description_en:product.description_en || product.short_description_en || item.short_description_en,
    highlights, highlights_en:product.highlights_en || item.highlights_en, itinerary, itinerary_en:product.itinerary_en || item.itinerary_en,
    includes:Array.isArray(product.inclusions) && product.inclusions.length ? product.inclusions : Array.isArray(item.inclusions)?item.inclusions:[], includes_en:product.inclusions_en || item.inclusions_en,
    excludes:Array.isArray(product.exclusions) && product.exclusions.length ? product.exclusions : Array.isArray(item.exclusions)?item.exclusions:[], excludes_en:product.exclusions_en || item.exclusions_en
  };
}

function App() {
  const [lang,setLang] = useState(() => new URLSearchParams(window.location.search).get("lang")==="en" ? "en" : "id");
  const switchLanguage = () => { const next=lang==="id"?"en":"id"; setLang(next); const url=new URL(window.location.href); if(next==="en") url.searchParams.set("lang","en"); else url.searchParams.delete("lang"); window.history.pushState({}, "", url); document.documentElement.lang=next; document.title=next==="en"?"Full Moon Escape — BABAGI Mindful Trip":"Full Moon Escape — BABAGI Mindful Trip"; };
  useEffect(() => { document.documentElement.lang=lang; },[lang]);
  const resolveRoute = () => {
    const rawPath = window.location.pathname || "/";
    const normalizedPath = rawPath.length > 1 && rawPath.endsWith("/") ? rawPath.slice(0, -1) : rawPath;
    const path = normalizedPath.toLowerCase();
    // CMS entry: support /admin, /admin/, and future nested admin URLs.
    if (path === "/reset-password") return { page: "reset-password" };
    if (path === "/admin" || path.startsWith("/admin/") || new URLSearchParams(window.location.search).get("admin") === "1") return { page: "admin" };
    if (path === "/full-moon-escape") return { page: "fullmoon" };
    if (path === "/ocean-escape") return { page: "ocean-campaign" };
    if (path === "/program/ocean-escape") return { page: "program-ocean" };
    if (path === "/forest-escape") return { page: "program-forest" };
    if (path === "/nature-escape" || path === "/village-escape") return { page: "program-nature" };
    if (path === "/open-trip") return { page: "trips" };
    if (path.startsWith("/open-trip/")) return { page: "detail", slug: path.slice("/open-trip/".length) };
    if (path === "/jalur-babagi") return { page: "rent" };
    if (path === "/jalur-babagi/ajukan-perjalanan") return { page: "rent-request" };
    if (path === "/journal") return { page: "journal" };
    if (path.startsWith("/journal/")) return { page: "article", slug: path.slice("/journal/".length) };
    if (path === "/booking") return { page: "booking", scheduleId: new URLSearchParams(window.location.search).get("schedule") || "" };
    if (path.startsWith("/invoice/")) return { page: "invoice", token: path.slice("/invoice/".length) };
    if (path === "/about") return { page: "home", section: "approach" };
    return { page: "home" };
  };
  const initialRoute = resolveRoute();
  const [route, setRoute] = useState(initialRoute);
  const [page, setPage] = useState(initialRoute.page);
  useEffect(() => { if (initialRoute.section) setTimeout(() => document.getElementById(initialRoute.section)?.scrollIntoView({ behavior: "smooth" }), 150); }, []);
  const [journalArticle, setJournalArticle] = useState(() => {
    const article = initialRoute.page === "article" ? journalSeed.find(a => a.slug === initialRoute.slug) : null;
    return article ? (lang === "en" ? { ...article, ...article.en } : article) : null;
  });
  const [selected, setSelected] = useState(() => trips.find(t => t.slug === initialRoute.slug) || trips[0]);
  const [filter, setFilter] = useState("semua");
  const [menuOpen, setMenuOpen] = useState(false);
  const [bookingName, setBookingName] = useState("");
  const [bookingEmail, setBookingEmail] = useState("");
  const [bookingPhone, setBookingPhone] = useState("");
  const [bookingTrip, setBookingTrip] = useState(() => initialRoute.scheduleId || "");
  const [publishedSchedules, setPublishedSchedules] = useState([]);
  const [rentVehicles, setRentVehicles] = useState([]);
  const [siteContent, setSiteContent] = useState([]);
  const [publishedArticles, setPublishedArticles] = useState([]);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingResult, setBookingResult] = useState(null);
  const [bookingReview, setBookingReview] = useState(null);
  const [bookingCount, setBookingCount] = useState("1");
  const [bookingDate, setBookingDate] = useState("5–6 Desember 2026");
  const [bookingParticipantNames, setBookingParticipantNames] = useState([""]);

  useEffect(() => {
    let active = true;
    async function loadPublicContent() { if (!supabase) return; const { data } = await supabase.from("site_content").select("page,content_key,label,content,image_url").eq("status","published"); if (active && data) setSiteContent(data); }
    loadPublicContent();
    async function loadPublicArticles() { if (!supabase) return; const { data, error } = await supabase.from("articles").select("id,slug,title,excerpt,body_markdown,cover_image_url,category,seo_title,seo_description,published_at,created_at").eq("status","published").order("published_at",{ascending:false,nullsFirst:false}).order("created_at",{ascending:false}); if (active && !error) setPublishedArticles(data || []); }
    loadPublicArticles();
    async function loadPublicSchedules() {
      if (!supabase) return;
      const today = new Date();
      const todayKey = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}-${String(today.getDate()).padStart(2,"0")}`;
      const { data, error } = await supabase
        .from("trip_schedules")
        .select("*,trip_products!trip_schedules_trip_product_id_fkey!inner(id,title,slug,trip_type,meeting_point,short_description,description,thumbnail_image_url,hero_image_url,highlights,itinerary,inclusions,exclusions,programs!trip_products_program_id_fkey(name,slug,program_type,cover_image_url))")
        .eq("status", "published")
        .eq("trip_products.publication_status", "published")
        .gte("start_date", todayKey)
        .order("start_date", { ascending: true });
      if (error) {
        console.error("BABAGI public trip refresh failed:", error);
        return;
      }
      if (active) setPublishedSchedules(data || []);
    }
    loadPublicSchedules();

    // Refresh public trip data whenever a visitor returns to the website.
    // This makes newly published trips visible without requiring a hard reload.
    const refreshVisibleTrips = () => {
      if (document.visibilityState === "visible") loadPublicSchedules();
    };
    window.addEventListener("focus", refreshVisibleTrips);
    document.addEventListener("visibilitychange", refreshVisibleTrips);

    // Keep an already-open website in sync with CMS publication changes.
    const publicationChannel = supabase
      .channel("babagi-public-trip-publication")
      .on("postgres_changes", { event: "*", schema: "public", table: "trip_schedules" }, loadPublicSchedules)
      .on("postgres_changes", { event: "*", schema: "public", table: "trip_products" }, loadPublicSchedules)
      .subscribe();
    async function loadRentVehicles() {
      if (!supabase) return;
      const { data, error } = await supabase.from("rent_vehicles").select("id,region,vehicle_name,capacity,price_per_day,min_days,inclusions").eq("is_active", true).order("region").order("price_per_day");
      if (active && !error) setRentVehicles(data || []);
    }
    loadRentVehicles();
    return () => {
      active = false;
      window.removeEventListener("focus", refreshVisibleTrips);
      document.removeEventListener("visibilitychange", refreshVisibleTrips);
      supabase?.removeChannel(publicationChannel);
    };
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const next = resolveRoute();
      setRoute(next); setPage(next.page);
      if (next.page === "booking") setBookingTrip(next.scheduleId || "");
      if (next.slug) {
        const trip = trips.find(t => t.slug === next.slug);
        if (trip) setSelected(trip);
        const article = journalSeed.find(a => a.slug === next.slug);
        setJournalArticle(article ? (lang === "en" ? { ...article, ...article.en } : article) : null);
      } else if (next.page !== "article") {
        setJournalArticle(null);
      }
      setMenuOpen(false);
      document.querySelectorAll(".nav-group[open]").forEach(item => item.removeAttribute("open"));
      if (next.section) setTimeout(() => document.getElementById(next.section)?.scrollIntoView({ behavior: "smooth" }), 150);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [lang]);
  useEffect(() => {
    if (route.page !== "article" || !route.slug || !publishedArticles.length) return;
    const found = publishedArticles.find(a => a.slug === route.slug);
    if (found) setJournalArticle({ ...found, image: found.cover_image_url, body: found.body_markdown });
  }, [route.page, route.slug, publishedArticles]);
  const websiteTrips = useMemo(() => publishedSchedules.map(scheduleToTrip), [publishedSchedules]);
  const visibleTrips = useMemo(() => filter === "semua" ? websiteTrips : websiteTrips.filter(t => t.category === filter), [filter,websiteTrips]);
  useEffect(() => {
    const trip = route.page === "detail" ? websiteTrips.find(item => item.slug === route.slug) : null;
    const titleByPage = {
      home: lang==="en" ? "Meaningful Journeys" : "Perjalanan Bermakna",
      fullmoon: "Full Moon Escape",
      "ocean-campaign": "Ocean Escape",
      "program-ocean": "Ocean Escape Program",
      "program-forest": "Forest Escape",
      "program-nature": "Village Escape",
      trips: lang==="en" ? "Upcoming Trips" : "Jadwal Trip",
      detail: trip?.title || (lang==="en" ? "Trip Details" : "Detail Perjalanan"),
      rent: lang==="en" ? "Transportation" : "Transportasi",
      "rent-request": lang==="en" ? "Request a Journey" : "Ajukan Perjalanan",
      journal: "Journal",
      article: journalArticle?.seo_title || journalArticle?.title || "Journal",
      booking: lang==="en" ? "Booking" : "Pendaftaran",
      invoice: "Invoice"
    };
    const descriptionByPage = {
      home: lang==="en" ? "Mindful trips by BABAGI. Explore nature, local places, and meaningful connections at a balanced pace." : "BABAGI merancang mindful trip dengan ritme seimbang untuk menikmati alam, mengenal tempat, dan membangun perjumpaan bermakna.",
      fullmoon: lang==="en" ? "Discover Full Moon Escape, BABAGI's signature monthly mindful journey." : "Kenali Full Moon Escape, perjalanan mindful bulanan khas BABAGI.",
      "ocean-campaign": lang==="en" ? "Explore Ocean Escape by BABAGI and discover the next coastal journey." : "Jelajahi Ocean Escape bersama BABAGI dan temukan perjalanan pesisir berikutnya.",
      "program-ocean": lang==="en" ? "Discover Ocean Escape, BABAGI’s mindful coastal and island journey." : "Kenali Ocean Escape, program perjalanan pesisir dan kepulauan dari BABAGI.",
      "program-forest": lang==="en" ? "Explore Forest Escape, BABAGI's mindful mountain and forest journey." : "Jelajahi Forest Escape, perjalanan mindful BABAGI di lanskap hutan dan pegunungan.",
      "program-nature": lang==="en" ? "Discover Village Escape, BABAGI mindful journey through village life, culture, and local stories." : "Kenali Village Escape, perjalanan mindful BABAGI untuk mengenal kehidupan desa, budaya, dan cerita lokal.",
      trips: lang==="en" ? "Browse published BABAGI trip schedules and find a journey to join." : "Lihat jadwal perjalanan BABAGI yang tersedia dan temukan trip untuk diikuti.",
      detail: trip?.description || trip?.short || "",
      rent: lang==="en" ? "Explore transportation services and vehicle options with driver from Jalur BABAGI." : "Lihat layanan transportasi dan pilihan kendaraan dengan driver dari Jalur BABAGI.",
      "rent-request": lang==="en" ? "Send a journey request to Jalur BABAGI." : "Ajukan kebutuhan perjalanan dan transportasi kepada tim Jalur BABAGI.",
      journal: lang==="en" ? "Stories, destination guides, nature, and mindful travel from BABAGI." : "Cerita perjalanan, panduan destinasi, alam, dan mindful trip dari BABAGI.",
      article: journalArticle?.seo_description || journalArticle?.excerpt || "",
      booking: lang==="en" ? "Register for an upcoming BABAGI trip." : "Daftarkan diri untuk mengikuti perjalanan BABAGI.",
      invoice: lang==="en" ? "View your BABAGI booking invoice." : "Lihat invoice booking perjalanan BABAGI."
    };
    document.title = `${titleByPage[route.page] || "BABAGI"} — BABAGI Mindful Trip`;
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) { meta = document.createElement("meta"); meta.name = "description"; document.head.appendChild(meta); }
    meta.setAttribute("content", descriptionByPage[route.page] || descriptionByPage.home);
  },[lang,route.page,route.slug,journalArticle,websiteTrips]);
  const paths = { home: "/", fullmoon: "/full-moon-escape", "ocean-campaign": "/ocean-escape", "program-ocean": "/program/ocean-escape", "program-forest": "/forest-escape", "program-nature": "/village-escape", trips: "/open-trip", rent: "/jalur-babagi", "rent-request": "/jalur-babagi/ajukan-perjalanan", journal: "/journal", booking: "/booking", admin: "/admin" };
  const go = (target, scheduleId = "") => {
    const nextPath = paths[target] || "/";
    const nextUrl = new URL(nextPath, window.location.origin);
    if (lang === "en") nextUrl.searchParams.set("lang", "en");
    if (target === "booking" && scheduleId) nextUrl.searchParams.set("schedule", scheduleId);
    if (target === "booking") setBookingTrip(scheduleId || "");
    if (window.location.pathname + window.location.search !== nextUrl.pathname + nextUrl.search) window.history.pushState({}, "", nextUrl);
    setRoute(target === "booking" ? { page: target, scheduleId: scheduleId || "" } : { page: target }); setPage(target); setMenuOpen(false);
    document.querySelectorAll(".nav-group[open]").forEach(item => item.removeAttribute("open"));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const openTrip = (trip) => {
    setSelected(trip); setRoute({ page: "detail", slug: trip.slug }); setPage("detail");
    const detailUrl = new URL("/open-trip/" + trip.slug, window.location.origin);
    if (lang === "en") detailUrl.searchParams.set("lang", "en");
    window.history.pushState({}, "", detailUrl);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const wa = (message) => {
    const configuredNumber = siteContent.find(item => item.page === "jalur" && item.content_key === "jalur_whatsapp_number")?.content || import.meta.env.VITE_BABAGI_WHATSAPP || "";
    const number = String(configuredNumber).replace(/\D/g, "");
    if (!number) { alert("Nomor WhatsApp BABAGI belum diatur. Tambahkan konten jalur_whatsapp_number di CMS atau VITE_BABAGI_WHATSAPP di Vercel."); return; }
    window.open(`https://wa.me/${number}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
  };
  const submitBooking = (e) => {
    e.preventDefault();
    const participantNames = bookingParticipantNames.map(name => name.trim());
    if (participantNames.length !== Number(bookingCount)) {
      alert(`Isi tepat ${bookingCount} nama peserta, satu nama per baris.`);
      return;
    }
    if (!supabase) { alert("Layanan pendaftaran sedang tidak tersedia. Silakan coba kembali nanti."); return; }
    if (!bookingTrip) { alert("Pilih jadwal perjalanan yang tersedia."); return; }
    const schedule = publishedSchedules.find(item => item.id === bookingTrip);
    if (!schedule) { alert("Jadwal tidak lagi tersedia. Muat ulang halaman dan pilih jadwal lain."); return; }
    setBookingResult(null);
    setBookingReview({
      name: bookingName.trim(),
      email: bookingEmail.trim(),
      phone: bookingPhone.trim(),
      tripId: bookingTrip,
      title: schedule.trip_products?.title || schedule.title,
      startDate: schedule.start_date,
      endDate: schedule.end_date,
      names: participantNames,
      count: participantNames.length,
      unitPrice: Number(schedule.price_per_person || 0),
      unitFee: Number(schedule.booking_fee_per_person || 0),
      total: Number(schedule.price_per_person || 0) * participantNames.length,
      fee: Number(schedule.booking_fee_per_person || 0) * participantNames.length
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const confirmBooking = async () => {
    if (!bookingReview || !supabase) return;
    setBookingSubmitting(true);
    const { data: bookingCode, error: bookingError } = await supabase.rpc("create_public_booking", {
      p_trip_schedule_id: bookingReview.tripId,
      p_booker_name: bookingReview.name,
      p_booker_email: bookingReview.email,
      p_booker_phone: bookingReview.phone,
      p_participant_names: bookingReview.names
    });
    setBookingSubmitting(false);
    if (bookingError) { alert(bookingError.message || "Pendaftaran belum berhasil disimpan."); return; }
    const { data: invoiceToken, error: invoiceError } = await supabase.rpc("get_public_invoice_by_booking", {
      p_booking_code: bookingCode,
      p_booker_email: bookingReview.email
    });
    setBookingReview(null);
    setBookingName(""); setBookingEmail(""); setBookingPhone(""); setBookingCount("1"); setBookingParticipantNames([""]);
    if (invoiceError || !invoiceToken) {
      setBookingResult({ ...bookingReview, code: bookingCode });
      alert("Booking tersimpan, tetapi invoice belum dapat dibuka. Simpan kode booking: " + bookingCode);
      return;
    }
    const invoiceUrl = new URL("/invoice/" + invoiceToken, window.location.origin);
    if (lang === "en") invoiceUrl.searchParams.set("lang", "en");
    window.history.pushState({}, "", invoiceUrl);
    setRoute({ page: "invoice", token: invoiceToken });
    setPage("invoice");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (page === "reset-password") return <ResetPassword />;
  if (page === "admin") return <Admin />;

  return <LanguageContext.Provider value={{lang,setLang}}><div lang={lang}>
    <header className={`site-header ${page === "home" || page === "ocean-campaign" ? "on-hero" : "on-light"}`} style={page === "home" ? { display: "none" } : undefined}>
      <div className="container nav">
        <button className="wordmark" onClick={() => go("home")} aria-label="BABAGI Mindful Trip — Beranda"><img src="/logo-babagi-dark.svg" alt="BABAGI" /></button>
        <nav className={menuOpen ? "nav-links open" : "nav-links"} aria-label="Navigasi utama">
          <details className="nav-group">
            <summary onClick={event => { const current=event.currentTarget.parentElement; document.querySelectorAll(".nav-group").forEach(group => { if (group !== current) group.removeAttribute("open"); }); }}>{lang==="en"?"Journeys":"Perjalanan"} <ChevronDown size={13}/></summary>
            <div className="nav-dropdown">
              <button onClick={() => go("fullmoon")}>Full Moon Escape</button>
              <button onClick={() => go("program-ocean")}>Ocean Escape</button>
              <button onClick={() => go("program-forest")}>Forest Escape</button>
              <button onClick={() => go("program-nature")}>Nature Escape</button>
              <div className="nav-dropdown-divider" aria-hidden="true"/>
              <button className="nav-schedule-link" onClick={() => go("trips")}>{lang==="en"?"View all trip schedules":"Jadwal Trip"} <ArrowUpRight size={13}/></button>
            </div>
          </details>
          <details className="nav-group">
            <summary onClick={event => { const current=event.currentTarget.parentElement; document.querySelectorAll(".nav-group").forEach(group => { if (group !== current) group.removeAttribute("open"); }); }}>Jalur BABAGI <ChevronDown size={13}/></summary>
            <div className="nav-dropdown">
              <button onClick={() => go("rent")}>{lang==="en"?"Transportation":"Transportasi"}</button>
              <button onClick={() => go("rent-request")}>{lang==="en"?"Request a Journey":"Ajukan Perjalanan"}</button>
            </div>
          </details>
          <details className="nav-group">
            <summary onClick={event => { const current=event.currentTarget.parentElement; document.querySelectorAll(".nav-group").forEach(group => { if (group !== current) group.removeAttribute("open"); }); }}>{lang==="en"?"About":"Tentang"} <ChevronDown size={13}/></summary>
            <div className="nav-dropdown">
              <button onClick={() => { go("home"); setTimeout(() => document.getElementById("approach")?.scrollIntoView({behavior:"smooth"}), 100); }}>{lang==="en"?"About BABAGI":"Tentang BABAGI"}</button>
              <button onClick={() => go("journal")}>Journal</button>
            </div>
          </details>
          <button className="nav-cta" onClick={() => go("booking")}>{lang==="en"?"Start Your Journey":"Mulai Perjalanan"} <ArrowUpRight size={14}/></button>
        </nav>
        <button className="lang-toggle" onClick={switchLanguage} aria-label="Switch language">{lang==="id"?"EN":"ID"}</button>
        <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu">{menuOpen ? <X/> : <Menu/>}</button>
      </div>
    </header>

    {page === "home" && <BabagiLanding go={go} siteContent={siteContent}/>}
    {page === "fullmoon" && <FullMoonPage go={go} openTrip={openTrip} websiteTrips={websiteTrips} siteContent={siteContent}/>}
    {page === "ocean-campaign" && <OceanEscapeLanding go={go} openTrip={openTrip} websiteTrips={websiteTrips} lang={lang}/> }
    {page === "program-ocean" && <OceanProgramLanding go={go} openTrip={openTrip} websiteTrips={websiteTrips} lang={lang}/> }
    {page === "program-forest" && <ProgramLanding type="forest" websiteTrips={websiteTrips} openTrip={openTrip} go={go}/>}
    {page === "program-nature" && <ProgramLanding type="nature" websiteTrips={websiteTrips} openTrip={openTrip} go={go}/>} 
    {page === "journal" && <JournalPage go={go} articles={publishedArticles} siteContent={siteContent} openArticle={(article) => {setJournalArticle(article);setRoute({page:"article",slug:article.slug});setPage("article");const articleUrl=new URL("/journal/"+article.slug,window.location.origin);if(lang==="en")articleUrl.searchParams.set("lang","en");window.history.pushState({},"",articleUrl);window.scrollTo({top:0,behavior:"smooth"});}}/>}
    {page === "article" && journalArticle && <JournalArticle article={journalArticle} go={go}/>}
    {page === "rent" && <RentPage vehicles={rentVehicles} wa={wa} go={go} siteContent={siteContent} mode="transport"/>}
    {page === "rent-request" && <RentPage vehicles={rentVehicles} wa={wa} go={go} siteContent={siteContent} mode="request"/>}
    {page === "trips" && <TripListing filter={filter} setFilter={setFilter} visibleTrips={visibleTrips} openTrip={openTrip} go={go} siteContent={siteContent}/>}
    {page === "detail" && <TripDetail trip={localTrip(websiteTrips.find(t=>t.slug===route.slug) || selected,lang)} go={go}/>}
    {page === "invoice" && <PublicInvoicePage token={route.token}/> }
    {page === "booking" && <BookingForm lang={lang} siteContent={siteContent} {...{bookingName,setBookingName,bookingEmail,setBookingEmail,bookingPhone,setBookingPhone,bookingTrip,setBookingTrip,bookingCount,setBookingCount,bookingParticipantNames,setBookingParticipantNames,submitBooking,confirmBooking,publishedSchedules,bookingSubmitting,bookingResult,bookingReview,setBookingReview}}/>}

    {page !== "home" && <Footer go={go}/>}
  </div></LanguageContext.Provider>;
}

function HeaderSpace(){ return <div className="header-space"/>; }
function Home({go,openTrip,siteContent=[],websiteTrips=[]}) {
  const {lang}=useLanguage();
  const content = Object.fromEntries(siteContent.filter(item=>item.page==="home").map(item=>[item.content_key,item]));
  const editable = (key,fallback) => localizedText(content,key,fallback,lang);
  const image = (key,fallback) => content[key]?.image_url || fallback;
  const heroTargets = ["fullmoon","ocean-campaign","trips","rent","rent-request","booking"];
  const heroCtaTarget = heroTargets.includes(content.home_hero_cta_target?.content) ? content.home_hero_cta_target.content : "trips";
  return <>
    <section className="hero" id="home-hero" style={content.home_hero_image?.image_url ? {backgroundImage:`linear-gradient(90deg,rgba(0,0,0,.48),rgba(0,0,0,.08)),url("${content.home_hero_image.image_url}")`} : undefined}>
      <div className="container hero-content"><div className="eyebrow light">{editable("home_hero_eyebrow",lang==="en"?"BABAGI MINDFUL TRIP":"BABAGI MINDFUL TRIP")}</div><h1>{editable("home_hero_title",lang==="en"?"A more meaningful journey.":"Perjalanan yang lebih bermakna.")}</h1><p>{editable("home_hero_description",lang==="en"?"One mindful journey every month, guided by nature’s rhythm and the spaces we choose to explore.":"Satu perjalanan mindful setiap bulan, mengikuti momentum alam dan ruang yang kita pilih untuk dijelajahi.")}</p><button className="button light-button" onClick={() => go(heroCtaTarget)}>{editable("home_hero_cta_label",lang==="en"?"Explore upcoming journeys":"Lihat perjalanan berikutnya")} <ArrowRight size={16}/></button></div>
      <div className="hero-caption">GO BEYOND THE DESTINATION — BABAGI</div>
    </section>
    <section className="intro container section-pad"><div><div className="eyebrow">{tx(lang,"Tentang BABAGI")}</div><h2>{lang==="en"?"Step outside.": "Melangkah keluar."}<br/>{lang==="en"?"Return more whole.":"Kembali lebih utuh."}</h2><span className="serif-note">Mindful Trip Operator</span></div><p className="intro-text">{editable("home_intro_description",lang==="en"?"BABAGI designs journeys with a more balanced rhythm. There is time to explore, enjoy each place, discover local stories, and make room to be fully present. Every journey is shaped around the experience, not simply a list of destinations.":"BABAGI merancang perjalanan dengan ritme yang lebih seimbang. Ada waktu untuk menjelajah, menikmati tempat, mengenal cerita lokal, dan memberi ruang bagi diri untuk hadir sepenuhnya. Setiap perjalanan kami susun dengan perhatian pada pengalaman, bukan sekadar daftar destinasi.")}</p></section>
    <section className="photo-mosaic container" aria-label={lang==="en"?"BABAGI journey moments":"Suasana perjalanan BABAGI"}><div className="mosaic-copy"><div className="eyebrow">{lang==="en"?"Moments along the way":"Momen di sepanjang perjalanan"}</div><h2>{lang==="en"?"New places.":"Tempat baru."}<br/>{lang==="en"?"A different feeling.":"Rasa yang berbeda."}</h2><p>{lang==="en"?"Room to enjoy landscapes, discover stories, and be fully present along the way.":"Ruang untuk menikmati lanskap, bertemu cerita, dan hadir sepenuhnya dalam setiap perjalanan."}</p></div><figure className="mosaic-large"><img src={image("home_mosaic_large_image","https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=1400&q=88")} alt="Danau dan pegunungan di pagi hari"/><figcaption>{lang==="en"?"Find your own rhythm":"Temukan ritmemu sendiri"}</figcaption></figure><figure className="mosaic-small mosaic-top"><img src={image("home_mosaic_top_image","https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=1400&q=88")} alt="Ombak dan pesisir"/><figcaption>{lang==="en"?"Meet the ocean":"Berjumpa dengan laut"}</figcaption></figure><figure className="mosaic-small mosaic-bottom"><img src={image("home_mosaic_bottom_image","https://images.unsplash.com/photo-1530789253388-582c481c54b0?auto=format&fit=crop&w=1400&q=88")} alt="Perkampungan dan kehidupan lokal"/><figcaption>{lang==="en"?"Connect with places":"Terhubung dengan tempat"}</figcaption></figure></section>
    <section className="program-section section-pad" id="program"><div className="container"><SectionHeading eyebrow={editable("home_program_eyebrow",lang==="en"?"Supporting experience families":"Ragam pengalaman perjalanan")} title={editable("home_program_title",lang==="en"?"Explore the landscapes":"Jelajahi ragam lanskap")} description={editable("home_program_description",lang==="en"?"Three landscapes, three distinct ways to travel. Find the experience that matches the feeling you are looking for.":"Tiga lanskap, tiga karakter perjalanan. Temukan pengalaman yang paling dekat dengan suasana yang sedang kamu cari.")}/><div className="program-grid">
      <ProgramCard name="SABA Laut" sub="Coastal escape" desc={lang==="en"?"Slow down, meet the sea, and enjoy coastal life.":"Menepi sejenak, menyapa laut, dan menikmati kehidupan pesisir."} image={image("home_program_sea_image","https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&w=1400&q=88")} onClick={()=>go("trips")}/>
      <ProgramCard name="SABA Gunung" sub="Mountain retreat" desc={lang==="en"?"Walk at an easier pace, breathe fresh air, and reconnect with nature.":"Berjalan lebih pelan, menghirup udara segar, dan menyatu dengan alam."} image={image("home_program_mountain_image","https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1400&q=88")} onClick={()=>go("trips")}/>
      <ProgramCard name="SABA Lembur" sub="Local connection" desc={lang==="en"?"Discover places through local stories, culture, and everyday life.":"Mengenal tempat melalui cerita, budaya, dan kehidupan masyarakat lokal."} image={image("home_program_lembur_image","https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&w=1400&q=88")} onClick={()=>go("trips")}/>
    </div></div></section>
    <section className="section-pad container"><SectionHeading eyebrow={editable("home_trip_eyebrow",lang==="en"?"Find your next journey":"Temukan perjalanan berikutnya")} title={editable("home_trip_title",lang==="en"?"Open Trips":"Open Trip")} description="" action={<button className="text-link" onClick={()=>go("trips")}>{tx(lang,"Lihat semua trip")} <ArrowUpRight size={14}/></button>}/><div className="trip-grid">{websiteTrips.slice(0,3).map(t=><TripCard key={t.id} trip={localTrip(t,lang)} onClick={()=>openTrip(t)}/>)}</div></section>
    <section className="journal-preview section-pad"><div className="container"><SectionHeading eyebrow={editable("home_journal_eyebrow","BABAGI Journal")} title={editable("home_journal_title",lang==="en"?"Stories for the mindful traveller":"Cerita untuk perjalanan yang lebih sadar")} description={editable("home_journal_description",lang==="en"?"Notes on destinations, nature, culture, and travelling with greater awareness.":"Catatan destinasi, alam, budaya, dan cara menikmati perjalanan dengan lebih sadar.")} action={<button className="text-link" onClick={()=>go("journal")}>{tx(lang,"Jelajahi Journal")} <ArrowUpRight size={14}/></button>}/><div className="journal-teasers"><article><img src="https://images.unsplash.com/photo-1510414842594-a61c69b5ae57?auto=format&fit=crop&w=1400&q=88" alt="Lanskap laut"/><span>{lang==="en"?"DESTINATIONS & NATURE":"DESTINASI & ALAM"}</span><h3>{lang==="en"?"Enjoying the sea at a slower pace":"Menikmati perjalanan laut dengan ritme yang lebih pelan"}</h3><p>{lang==="en"?"BABAGI’s perspective on making room to enjoy the coastal landscape.":"Perspektif BABAGI tentang memberi ruang untuk menikmati lanskap pesisir."}</p><button onClick={()=>go("journal")}>{lang==="en"?"Read story":"Baca artikel"} <ArrowRight size={14}/></button></article><article><img src="https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=1400&q=88" alt="Danau dan pegunungan"/><span>MINDFUL TRIP</span><h3>{lang==="en"?"A journey is about more than the destination":"Perjalanan bukan hanya tentang destinasi"}</h3><p>{lang==="en"?"Why experience, rhythm, and presence matter along the way.":"Mengapa pengalaman, ritme, dan kehadiran menjadi bagian dari perjalanan."}</p><button onClick={()=>go("journal")}>{lang==="en"?"Read Journal":"Baca Journal"} <ArrowRight size={14}/></button></article><article><img src="https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1400&q=88" alt="Lanskap pedesaan"/><span>{lang==="en"?"CULTURE & LOCAL LIFE":"BUDAYA & LOKAL"}</span><h3>{lang==="en"?"Discovering places through local stories":"Mengenal tempat melalui cerita masyarakat lokal"}</h3><p>{lang==="en"?"Seeing travel as an opportunity to connect with local life.":"Melihat perjalanan sebagai kesempatan untuk terhubung dengan kehidupan setempat."}</p><button onClick={()=>go("journal")}>{lang==="en"?"Read Journal":"Baca Journal"} <ArrowRight size={14}/></button></article></div></div></section>
    <section className="manifesto"><div className="container"><div className="eyebrow light">{lang==="en"?"The BABAGI way":"Cara BABAGI melangkah"}</div><h2>“{editable("home_manifesto_title",lang==="en"?"You do not have to travel far to find something meaningful.":"Tidak harus pergi jauh untuk menemukan sesuatu yang berarti.")}”</h2><p>{editable("home_manifesto_description",lang==="en"?"We make room for thoughtful journeys, meaningful experiences, and connections that grow naturally.":"Kami memberi ruang bagi perjalanan yang terencana, pengalaman yang terasa, dan perjumpaan yang tumbuh dengan alami.")}</p></div></section>
    <section className="experience section-pad container" id="approach"><div className="experience-image"><img src={image("home_approach_image","https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=1400&q=88")} alt="Suasana alam"/></div><div><div className="eyebrow">{lang==="en"?"More than a destination":"Lebih dari sekadar destinasi"}</div><h2>{editable("home_approach_title",lang==="en"?"A journey with intention.":"Perjalanan dengan kesadaran.")}</h2><p>{editable("home_approach_description",lang==="en"?"Every BABAGI programme is designed as a connected experience. Activities are never forced; each traveller has room to experience the journey in their own way.":"Setiap program BABAGI dirancang dengan pengalaman yang terintegrasi. Aktivitas tidak dipaksakan; peserta tetap punya ruang untuk menikmati perjalanan dengan caranya masing-masing.")}</p><div className="approach-list">{["Nature Blending","Local Connection","Mindful Moments","Shared Experience"].map((x,i)=><div key={x}><span>0{i+1}</span>{x}</div>)}</div><button className="button dark-button" onClick={()=>go("trips")}>{lang==="en"?"Explore our journeys":"Temukan program"} <ArrowRight size={16}/></button></div></section>
    <section className="booking-banner"><div className="container booking-banner-inner"><div><div className="eyebrow">{lang==="en"?"Let’s plan your journey":"Rencanakan perjalananmu"}</div><h2>{editable("home_booking_title",lang==="en"?"Your next journey starts here.":"Perjalanan berikutnya dimulai dari sini.")}</h2><p>{editable("home_booking_description",lang==="en"?"Have a question or want to join a BABAGI journey?":"Punya pertanyaan atau ingin bergabung dengan salah satu perjalanan BABAGI?")}</p></div><button className="button dark-button" onClick={()=>go("booking",websiteTrips[0]?.id || "")}>{lang==="en"?"Enquire & book":"Tanya & booking"} <ArrowUpRight size={16}/></button></div></section>
  </>;
}
function FullMoonPage({go,siteContent=[],websiteTrips=[],openTrip}) {
  const {lang}=useLanguage();
  const isEN=lang==="en";
  const content = Object.fromEntries(siteContent.filter(item=>item.page==="fullmoon").map(item=>[item.content_key,item]));
  const editable = (key,fallback) => localizedText(content,key,fallback,lang);
  const image = (key,fallback) => content[key]?.image_url || fallback;
  return <>
    <HeaderSpace/>
    <main className="fullmoon-page">
      <section className="fullmoon-hero">
        <img src={image("fullmoon_hero_image","https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=2000&q=90")} alt="Lanskap alam dalam cahaya senja"/>
        <div className="fullmoon-hero-shade"/>
        <div className="container fullmoon-hero-content">
          <div className="eyebrow light">BABAGI SIGNATURE JOURNEY</div>
          <h1>{editable("fullmoon_hero_title","Full Moon Escape.")}</h1>
          <p>{editable("fullmoon_hero_description",isEN?"One mindful trip each month, guided by the full moon. A moment to slow down, reconnect with nature, and experience a place more deeply.":"Satu Mindful Trip setiap bulan, mengikuti momentum bulan purnama. Waktu untuk melambat, terhubung kembali dengan alam, dan mengalami sebuah tempat dengan lebih utuh.")}</p>
          <button className="button light-button" onClick={()=>go("trips")}>{isEN?"Explore upcoming trips":"Lihat jadwal perjalanan"} <ArrowRight size={16}/></button>
        </div>
        <span className="fullmoon-hero-caption">A MOMENT TO PAUSE · A JOURNEY TO RECONNECT</span>
      </section>
      <section className="container fullmoon-intro section-pad">
        <div><div className="eyebrow">{isEN?"THE IDEA":"GAGASAN"}</div><h2>{editable("fullmoon_intro_title",isEN?"Follow the moon. Find your rhythm.":"Mengikuti bulan. Menemukan ritme.")}</h2></div>
        <div><p>{editable("fullmoon_intro_description",isEN?"Full Moon Escape is BABAGI’s signature monthly journey. The full moon becomes a moment to step away from routine, make room for reflection, and enjoy the natural world at a more balanced pace.":"Full Moon Escape adalah perjalanan bulanan khas BABAGI. Momentum bulan purnama menjadi penanda untuk sejenak keluar dari rutinitas, memberi ruang untuk refleksi, dan menikmati alam dengan ritme yang lebih seimbang.")}</p><p>{editable("fullmoon_intro_description_2",isEN?"Each edition may take a different form and landscape, while keeping the same intention: a thoughtful journey with room to experience, not rush.":"Setiap edisi dapat hadir dengan lanskap dan pengalaman yang berbeda, dengan niat yang sama: perjalanan yang direncanakan dengan baik, memberi ruang untuk mengalami, bukan terburu-buru.")}</p></div>
      </section>
      <section className="fullmoon-landscapes section-pad"><div className="container"><div className="eyebrow">{isEN?"THREE LANDSCAPES":"TIGA LANSKAP"}</div><h2>{editable("fullmoon_landscape_title",isEN?"One journey. Different ways to reconnect.":"Satu perjalanan. Tiga cara untuk terhubung kembali.")}</h2><div className="fullmoon-landscape-grid">
        <article><img src={image("fullmoon_sea_image","https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&w=1000&q=85")} alt="Lanskap laut"/><div><span>01 · SABA LAUT</span><h3>{isEN?"The Sea":"Laut"}</h3><p>{isEN?"Feel the coastal rhythm, enjoy the open horizon, and make space to pause.":"Menikmati ritme pesisir, bentang cakrawala, dan waktu untuk berhenti sejenak."}</p></div></article>
        <article><img src={image("fullmoon_mountain_image","https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=1000&q=85")} alt="Lanskap pegunungan"/><div><span>02 · SABA GUNUNG</span><h3>{isEN?"The Mountains":"Gunung"}</h3><p>{isEN?"Walk, breathe, and reconnect with nature at an unhurried pace.":"Berjalan, menghirup udara segar, dan menyatu dengan alam tanpa terburu-buru."}</p></div></article>
        <article><img src={image("fullmoon_lembur_image","https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&w=1000&q=85")} alt="Lanskap perdesaan"/><div><span>03 · SABA LEMBUR</span><h3>{isEN?"The Local":"Lembur"}</h3><p>{isEN?"Discover local stories, culture, and everyday life through meaningful encounters.":"Mengenal cerita lokal, budaya, dan keseharian melalui perjumpaan yang bermakna."}</p></div></article>
      </div></div></section>
      <section className="container fullmoon-practice section-pad"><div className="fullmoon-practice-image"><img src={image("fullmoon_practice_image","https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=1200&q=88")} alt="Cahaya pagi di alam"/></div><div><div className="eyebrow">{isEN?"BABAGI EXPERIENCE":"PENGALAMAN BABAGI"}</div><h2>{editable("fullmoon_practice_title",isEN?"Be present along the way.":"Hadir dalam setiap perjalanan.")}</h2><p>{editable("fullmoon_practice_description",isEN?"The journey is not only about reaching a destination. It is also about how we experience the place, the people, and the moments in between.":"Perjalanan bukan hanya tentang tiba di destinasi. Perjalanan juga tentang bagaimana kita mengalami tempat, berjumpa dengan orang-orang, dan memberi perhatian pada momen-momen di antaranya.")}</p><ul><li>Nature Blending</li><li>Mindful Moments</li><li>Local Connection</li><li>Shared Experience</li></ul></div></section>
      <section className="container section-pad fullmoon-intro">
        <div><div className="eyebrow">{isEN?"NYAWANG BULAN":"NYAWANG BULAN"}</div><h2>{isEN?"A time to gather beneath the full moon.":"Ruang untuk berkumpul di bawah purnama."}</h2></div>
        <div><p>{isEN?"Across parts of the Sundanese cultural landscape, Nyawang Bulan is remembered as a way of appreciating the full moon through gathering, prayer, arts, and cultural practices. Full Moon Escape takes inspiration from this spirit of pause and togetherness, while respecting the distinct traditions of each place.":"Dalam sebagian khazanah budaya Sunda, Nyawang Bulan dikenal sebagai cara menikmati dan menghormati momen purnama melalui kebersamaan, doa, kesenian, dan laku budaya. Full Moon Escape mengambil inspirasi dari semangat jeda dan kebersamaan tersebut, dengan tetap menghormati tradisi khas setiap tempat."}</p><p>{isEN?"The program does not prescribe a belief or promise a special effect from moonlight. It offers a thoughtful setting to notice the night sky, the natural surroundings, and the experience of being together.":"Program ini tidak menetapkan keyakinan tertentu atau menjanjikan pengaruh khusus dari cahaya bulan. BABAGI menyiapkan ruang untuk mengamati langit malam, lingkungan alam, dan pengalaman berada bersama."}</p></div>
      </section>
      <section className="fullmoon-landscapes section-pad"><div className="container"><div className="eyebrow">{isEN?"THE MONTHLY RHYTHM":"RITME PERJALANAN BULANAN"}</div><h2>{isEN?"One full moon. One considered journey.":"Satu purnama. Satu perjalanan yang terencana."}</h2><div className="fullmoon-landscape-grid">
        <article><img src="https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=1000&q=85" alt="Bulan purnama di langit malam"/><div><span>01 · NOTICE</span><h3>{isEN?"Observe":"Mengamati"}</h3><p>{isEN?"Make time to notice the moon, the night sky, and the changing atmosphere of the destination.":"Meluangkan waktu untuk mengamati bulan, langit malam, dan suasana alam di destinasi."}</p></div></article>
        <article><img src="https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=1000&q=85" alt="Cahaya alam menjelang pagi"/><div><span>02 · EXPERIENCE</span><h3>{isEN?"Be present":"Mengalami"}</h3><p>{isEN?"Enjoy the selected landscape through activities suited to the place, weather, and group.":"Menikmati lanskap pilihan melalui aktivitas yang sesuai dengan tempat, cuaca, dan kondisi kelompok."}</p></div></article>
        <article><img src="https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1000&q=85" alt="Lanskap danau dan pegunungan"/><div><span>03 · REFLECT</span><h3>{isEN?"Remember":"Merefleksikan"}</h3><p>{isEN?"Keep a personal note of the moments, encounters, and details that matter to you.":"Menyimpan catatan personal tentang momen, perjumpaan, dan hal-hal yang terasa berarti."}</p></div></article>
      </div></div></section>
      <section className="container section-pad program-activities">
        <div className="eyebrow">{isEN?"POSSIBLE EXPERIENCES":"PENGALAMAN YANG DAPAT DIHADIRKAN"}</div>
        <h2>{isEN?"A night shaped by its place.":"Malam yang mengikuti karakter tempat."}</h2>
        <p className="program-section-lead">{isEN?"Activities are selected for each edition. Moon visibility, weather, access, safety, and local guidance shape the final plan.":"Aktivitas dipilih untuk setiap edisi. Visibilitas bulan, cuaca, akses, keselamatan, dan arahan lokal menjadi pertimbangan dalam penyusunan program."}</p>
        <div className="program-activity-grid">
          <article><span>01</span><h3>Moon Observation</h3><p>{isEN?"Observe the full moon when sky and weather conditions allow.":"Mengamati bulan purnama ketika kondisi langit dan cuaca memungkinkan."}</p></article>
          <article><span>02</span><h3>Nature Blending</h3><p>{isEN?"Experience the surrounding landscape through the senses and at a comfortable pace.":"Mengalami lanskap sekitar melalui pancaindra dengan ritme yang nyaman."}</p></article>
          <article><span>03</span><h3>Silent Moment</h3><p>{isEN?"A voluntary pause to enjoy the atmosphere without pressure to speak or share.":"Jeda sukarela untuk menikmati suasana tanpa tuntutan berbicara atau berbagi cerita."}</p></article>
          <article><span>04</span><h3>Local Connection</h3><p>{isEN?"Meet local hosts and learn about the place with respect for local customs.":"Berjumpa dengan tuan rumah lokal dan mengenal tempat dengan menghormati adat setempat."}</p></article>
          <article><span>05</span><h3>Journey Journal</h3><p>{isEN?"Record personal observations and reflections in your own way.":"Mencatat pengamatan dan refleksi personal dengan cara masing-masing."}</p></article>
          <article><span>06</span><h3>Shared Experience</h3><p>{isEN?"Share the journey while respecting each participant's personal space.":"Berbagi perjalanan dengan tetap menghormati ruang personal setiap peserta."}</p></article>
        </div>
      </section>
      <section className="container section-pad program-trip-list">
        <div className="program-trip-heading"><div><div className="eyebrow">{isEN?"UPCOMING FULL MOON JOURNEYS":"OPEN TRIP FULLMOON"}</div><h2>{isEN?"Join the next edition.":"Ikuti edisi berikutnya."}</h2><p>{isEN?"Only trips specifically published as Full Moon Escape appear here.":"Hanya trip yang secara khusus dipublikasikan sebagai Full Moon Escape yang ditampilkan di sini."}</p></div><button className="button dark-button" onClick={()=>go("trips")}>{isEN?"View all Open Trips":"Lihat semua Open Trip"} <ArrowRight size={16}/></button></div>
        {websiteTrips.filter(item=>/full.?moon/i.test(String(item.program||"")+" "+String(item.slug||"")+" "+String(item.title||""))).length ? <div className="trip-grid">{websiteTrips.filter(item=>/full.?moon/i.test(String(item.program||"")+" "+String(item.slug||"")+" "+String(item.title||""))).map(item=><TripCard key={item.id} trip={localTrip(item,lang)} onClick={()=>openTrip(item)}/>)}</div> : <div className="program-landing-empty"><h3>{isEN?"The next edition is being prepared.":"Edisi berikutnya sedang disiapkan."}</h3><p>{isEN?"No Full Moon Escape schedule has been published yet. Check the Open Trip catalogue for other available journeys.":"Belum ada jadwal Full Moon Escape yang dipublikasikan. Kunjungi katalog Open Trip untuk melihat perjalanan lain yang tersedia."}</p><button className="text-link" onClick={()=>go("trips")}>{isEN?"Browse Open Trips":"Jelajahi Open Trip"} <ArrowUpRight size={15}/></button></div>}
      </section>
      <section className="fullmoon-cta"><div className="container"><div className="eyebrow light">{isEN?"YOUR NEXT FULL MOON JOURNEY":"PERJALANAN FULL MOON BERIKUTNYA"}</div><h2>{editable("fullmoon_cta_title",isEN?"Make room for a different kind of journey.":"Beri ruang untuk perjalanan yang berbeda.")}</h2><p>{editable("fullmoon_cta_description",isEN?"See the upcoming BABAGI journeys and find the next moment to join.":"Lihat jadwal perjalanan BABAGI berikutnya dan temukan momen untuk bergabung.")}</p><button className="button light-button" onClick={()=>go("trips")}>{isEN?"See upcoming trips":"Lihat jadwal trip"} <ArrowRight size={16}/></button></div></section>
    </main>
  </>;
}

function ProgramLanding({type,websiteTrips=[],openTrip,go}) {
  const {lang}=useLanguage();
  const isForest=type==="forest";
  const config=isForest ? {
    title:"Forest Escape", family:"FOREST · MOUNTAIN · WATERFALL", category:"gunung",
    eyebrow:lang==="en"?"A JOURNEY INTO THE FOREST":"PERJALANAN MENJELAJAH HUTAN",
    headline:lang==="en"?"Find your rhythm among the trees.":"Temukan ritmemu di antara pepohonan.",
    description:lang==="en"?"A journey through forest trails and mountain landscapes. Walk, pause, notice the details, and enjoy the natural world at your own pace.":"Perjalanan menyusuri jalur hutan dan lanskap pegunungan. Berjalan, berhenti, memperhatikan hal-hal sederhana, dan menikmati alam dengan ritme masing-masing.",
    image:"https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=2200&q=90",
    intro:lang==="en"?"Forest Escape brings together outdoor exploration and unhurried moments in nature. Each destination shapes the journey: its trail, landscape, weather, ecology, and local guidance.":"Forest Escape memadukan penjelajahan alam terbuka dengan momen-momen yang memberi ruang untuk menikmati lingkungan. Setiap destinasi membentuk perjalanan melalui karakter jalur, lanskap, cuaca, ekologi, dan pendamping lokal.",
    activities:lang==="en"?[
      ["Hiking Journey","Explore selected trails with a route and pace suited to the destination and group."],
      ["Grounding","Reconnect with the natural environment through simple contact with the earth, trees, water, and surrounding textures."],
      ["Forest Bathing","Spend unhurried time in the forest and notice its atmosphere through sight, sound, scent, and touch."],
      ["Silent Moment","A short, optional pause to enjoy the surroundings without needing to speak or perform."],
      ["Nature Blending","Enjoy being in nature without turning every moment into an instruction or an activity."],
      ["Journey Journal","A personal space to record moments, observations, and reflections in your own words."]
    ]:[
      ["Hiking Journey","Menjelajahi jalur pilihan dengan rute dan ritme yang disesuaikan dengan destinasi serta kondisi kelompok."],
      ["Grounding","Mengenali kembali lingkungan melalui kontak sederhana dengan tanah, pepohonan, air, dan tekstur alam sekitar."],
      ["Forest Bathing","Meluangkan waktu di hutan dan menikmati suasananya melalui penglihatan, pendengaran, penciuman, dan sentuhan."],
      ["Silent Moment","Jeda singkat yang bersifat pilihan untuk menikmati lingkungan tanpa harus berbicara atau melakukan sesuatu."],
      ["Nature Blending","Menikmati keberadaan di alam tanpa mengubah setiap momen menjadi instruksi atau aktivitas."],
      ["Journey Journal","Ruang personal untuk mencatat momen, pengamatan, dan refleksi dengan kata-kata sendiri."]
    ],
    note:lang==="en"?"The team provides a short context when useful, then allows participants to experience the place freely. The journal may offer optional prompts; sharing remains personal and voluntary.":"Tim memberikan pengantar singkat bila diperlukan, lalu memberi ruang bagi peserta untuk mengalami tempat secara bebas. Jurnal dapat menyediakan pemantik opsional; pengalaman dan cerita tetap menjadi milik pribadi peserta."
  } : {
    title:"Village Escape", family:"VILLAGE · CULTURE · LOCAL LIFE", category:"lembur",
    eyebrow:lang==="en"?"A JOURNEY INTO LOCAL LIFE":"PERJALANAN MENGENAL KEHIDUPAN LOKAL",
    headline:lang==="en"?"Discover the stories of a place.":"Temukan cerita di balik kehidupan desa.",
    description:lang==="en"?"A closer look at village life through landscapes, architecture, local wisdom, culture, food, and everyday stories.":"Mengenal kehidupan desa melalui lanskap, arsitektur, kearifan lokal, budaya, kuliner, dan cerita keseharian masyarakat.",
    image:"https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=2200&q=90",
    intro:lang==="en"?"Village Escape invites you to experience a place through the rhythm of everyday life. Walk through its landscape, learn the stories behind local traditions and architecture, taste local food, and meet people with respect for their time, culture, and way of life.":"Village Escape mengajak peserta mengenal sebuah tempat melalui kehidupan sehari-hari. Menyusuri lanskap, memahami cerita di balik tradisi dan arsitektur, mencicipi kuliner lokal, serta berjumpa dengan masyarakat dengan menghormati waktu, budaya, dan cara hidup mereka.",
    activities:lang==="en"?[
      ["Village Walk","Explore village paths, landscapes, and everyday spaces with local guidance."],
      ["Local Wisdom","Discover knowledge, customs, and practices that have grown from the relationship between people and their environment."],
      ["Cultural Discovery","Learn about local traditions, arts, architecture, and stories in their proper context."],
      ["Local Culinary","Taste regional food and learn about ingredients, preparation, and the stories behind local dishes."],
      ["Human Connection","Meet local residents through respectful, natural interaction. Participation and conversation are never forced."],
      ["Journey Journal","Keep personal notes about places, encounters, and details that stay with you."]
    ]:[
      ["Village Walk","Menyusuri jalan desa, lanskap, dan ruang keseharian bersama pendamping lokal."],
      ["Local Wisdom","Mengenal pengetahuan, adat, dan praktik yang tumbuh dari hubungan masyarakat dengan lingkungannya."],
      ["Cultural Discovery","Memahami tradisi, kesenian, arsitektur, dan cerita lokal sesuai konteksnya."],
      ["Local Culinary","Mencicipi kuliner daerah serta mengenal bahan, proses, dan cerita di balik hidangan setempat."],
      ["Human Connection","Berjumpa dengan masyarakat melalui interaksi yang alami dan saling menghormati. Percakapan tidak dipaksakan."],
      ["Journey Journal","Menyimpan catatan personal tentang tempat, perjumpaan, dan hal-hal kecil yang membekas."]
    ],
    note:lang==="en"?"BABAGI is a guest in each destination. We follow local guidance, respect community boundaries, and choose experiences with the people who know the place. This is not a volunteer placement or a staged cultural performance.":"BABAGI hadir sebagai tamu di setiap destinasi. Kami mengikuti arahan lokal, menghormati batas komunitas, dan memilih pengalaman bersama pihak yang memahami tempat tersebut. Program ini bukan penempatan relawan atau pertunjukan budaya yang dibuat-buat."

  };
  const matches=websiteTrips.filter(item=>item.category===config.category);
  return <><HeaderSpace/><main className="program-landing">
    <section className="program-landing-hero" style={{backgroundImage:`linear-gradient(90deg,rgba(12,23,17,.78),rgba(12,23,17,.16)),url("${config.image}")`}}>
      <div className="container program-hero-inner">
        <div className="eyebrow light">BABAGI PROGRAM · {config.eyebrow}</div>
        <h1>{config.title}</h1><h2>{config.headline}</h2>
        <p>{config.description}</p>
        <button className="button light-button" onClick={()=>go("trips")}>{lang==="en"?"See available journeys":"Lihat perjalanan yang tersedia"} <ArrowRight size={16}/></button>
      </div>
      <span className="program-hero-caption">MINDFUL TRIP · MEANINGFUL JOURNEY</span>
    </section>
    <section className="container section-pad program-story">
      <div className="program-story-heading"><div className="eyebrow">{lang==="en"?"THE PROGRAM":"TENTANG PROGRAM"}</div><h2>{lang==="en"?"More than reaching the trail.":"Bukan sekadar mencapai tujuan."}</h2></div>
      <div className="program-story-copy"><p>{config.intro}</p><p>{config.note}</p><strong>#temanBerbagi</strong></div>
    </section>
    {<>
      <section className="program-field">
        <div className="container program-field-grid">
          <div><div className="eyebrow light">{isForest?(lang==="en"?"THE LANDSCAPE":"KARAKTER LANSKAP"):(lang==="en"?"THE VILLAGE":"KARAKTER DESA")}</div><h2>{isForest?(lang==="en"?"Every forest has its own character.":"Setiap hutan memiliki karakternya sendiri."):(lang==="en"?"Every village has its own story.":"Setiap desa memiliki ceritanya sendiri.")}</h2><p>{isForest?(lang==="en"?"Trail length, terrain, elevation, vegetation, weather, access, and local rules are assessed for each destination. The final route and activity plan follow field conditions and the capability of the group.":"Panjang jalur, medan, elevasi, vegetasi, cuaca, akses, dan aturan kawasan diperhatikan pada setiap destinasi. Rute dan aktivitas final mengikuti kondisi lapangan serta kemampuan kelompok."):(lang==="en"?"Each village has its own landscape, customs, architecture, and community protocols. The visit is shaped with local hosts and follows their guidance, availability, and boundaries.":"Setiap desa memiliki lanskap, adat, arsitektur, dan tata cara komunitas yang berbeda. Kunjungan disusun bersama tuan rumah lokal serta mengikuti arahan, ketersediaan, dan batas yang mereka tetapkan.")}</p></div>
          <div className="program-field-image"><img src={isForest?"https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=1400&q=88":"https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=1400&q=88"} alt={isForest?"Jalur di antara pepohonan hutan":"Lanskap permukiman desa"}/></div>
        </div>
      </section>
      <section className="container section-pad program-activities">
        <div className="eyebrow">{isForest?(lang==="en"?"EXPERIENCES ALONG THE WAY":"PENGALAMAN DI SEPANJANG PERJALANAN"):(lang==="en"?"EXPERIENCES IN THE VILLAGE":"PENGALAMAN DI KEHIDUPAN DESA")}</div>
        <h2>{isForest?(lang==="en"?"Walk. Pause. Notice.":"Berjalan. Berhenti. Menyadari."):(lang==="en"?"Meet. Learn. Connect.":"Berjumpa. Mengenal. Terhubung.")}</h2>
        <p className="program-section-lead">{isForest?(lang==="en"?"Activities are adapted to the destination. Not every journey needs every activity, and participation is never forced.":"Aktivitas disesuaikan dengan destinasi. Tidak setiap perjalanan harus memuat semua aktivitas, dan peserta tidak diwajibkan mengikuti pengalaman tertentu."):(lang==="en"?"Experiences are selected with local hosts and adapted to community preferences. We visit as guests, not as observers entitled to access every part of local life.":"Pengalaman dipilih bersama tuan rumah lokal dan disesuaikan dengan kesediaan komunitas. Kita datang sebagai tamu, bukan sebagai pengunjung yang merasa berhak mengakses seluruh bagian kehidupan warga.")}</p>
        <div className="program-activity-grid">{config.activities.map(([title,description],i)=><article key={title}><span>0{i+1}</span><h3>{title}</h3><p>{description}</p></article>)}</div>
      </section>
      <section className="program-journal-band"><div className="container program-journal-inner"><div><div className="eyebrow light">{isForest?(lang==="en"?"YOUR OWN EXPERIENCE":"PENGALAMAN MILIKMU"):(lang==="en"?"A RESPECTFUL VISIT":"BERTAMU DENGAN HORMAT")}</div><h2>{isForest?(lang==="en"?"The moment is yours. The meaning is yours.":"Momennya milikmu. Maknanya milikmu."):(lang==="en"?"A place is more than a destination.":"Desa bukan sekadar destinasi.")}</h2><p>{isForest?(lang==="en"?"BABAGI creates the space and shares the context. You are free to enjoy the journey in your own way. The Journey Journal offers optional prompts to help you keep what matters to you.":"BABAGI menyiapkan ruang dan membagikan konteks. Peserta bebas menikmati perjalanan dengan caranya sendiri. Journey Journal menyediakan pemantik opsional untuk menyimpan hal-hal yang terasa penting."):(lang==="en"?"We follow local hosts, respect privacy, and let encounters happen naturally. The Journey Journal is a personal space for memories and reflections; it is never a report about the people we meet.":"Kami mengikuti arahan tuan rumah, menghormati privasi, dan membiarkan perjumpaan berlangsung alami. Journey Journal menjadi ruang personal untuk menyimpan kenangan dan refleksi, bukan laporan tentang orang-orang yang ditemui.")}</p></div><img src={isForest?"https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&w=1200&q=88":"https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=88"} alt={isForest?"Cahaya matahari di antara pepohonan":"Hamparan lanskap pedesaan"}/></div></section>
    </>}
    <section className="container section-pad program-trip-list">
      <div className="program-trip-heading"><div><div className="eyebrow">{lang==="en"?"UPCOMING JOURNEYS":"OPEN TRIP"}</div><h2>{lang==="en"?"Find a journey to join.":"Temukan perjalanan untuk diikuti."}</h2><p>{lang==="en"?"This page introduces the program. Published dates, destinations, prices, and booking details are listed separately in Open Trip.":"Halaman ini memperkenalkan program. Jadwal, destinasi, harga, dan informasi booking ditampilkan terpisah di katalog Open Trip."}</p></div><button className="button dark-button" onClick={()=>go("trips")}>{lang==="en"?"View all Open Trips":"Lihat semua Open Trip"} <ArrowRight size={16}/></button></div>
      {matches.length ? <div className="trip-grid">{matches.map(item=><TripCard key={item.id} trip={localTrip(item,lang)} onClick={()=>openTrip(item)}/>)}</div> : <div className="program-landing-empty"><h3>{lang==="en"?"New journeys are being prepared.":"Perjalanan berikutnya sedang disiapkan."}</h3><p>{lang==="en"?"There are no published schedules for this program yet. Explore other available journeys in Open Trip.":"Belum ada jadwal yang dipublikasikan untuk program ini. Lihat perjalanan lain yang sudah tersedia di Open Trip."}</p><button className="text-link" onClick={()=>go("trips")}>{lang==="en"?"Browse Open Trips":"Jelajahi Open Trip"} <ArrowUpRight size={15}/></button></div>}
    </section>
  </main></>;
}

function SectionHeading({eyebrow,title,description,action}) { return <div className="section-heading"><div><div className="eyebrow">{eyebrow}</div><h2>{title}</h2></div><div className="heading-side">{description ? <p>{description}</p> : null}{action}</div></div>; }
function ProgramCard({name,sub,desc,image,onClick}) { return <button className="program-card" onClick={onClick}><img src={image} alt={name}/><div className="program-overlay"><span>{sub}</span><h3>{name}</h3><p>{desc}</p></div></button>; }
function TripCard({trip,onClick}) { const {lang}=useLanguage(); return <article className="trip-card"><button className="trip-photo" onClick={onClick} aria-label={tx(lang,"Lihat detail")+" — "+trip.title}><img src={trip.image || trip.heroImage} alt={trip.title} loading="lazy"/><span>{trip.program}</span></button><div className="trip-card-body"><div className="trip-meta"><span><MapPin size={12}/>{trip.location.split(",")[0]}</span><span>{trip.duration}</span></div><h3>{trip.title}</h3><div className="trip-card-date"><CalendarDays size={13}/><span>{trip.date}</span></div><div className="trip-card-foot"><div className="price"><small>{trip.price ? tx(lang,"Mulai dari") : trip.status}</small><strong>{trip.price ? money(trip.price,lang) : tx(lang,"Segera hadir")}</strong></div><button className="detail-link" onClick={onClick}>{tx(lang,"Lihat detail")} <ArrowUpRight size={14}/></button></div></div></article>; }

const jalurVehiclePhotos = [
  { match: /hiace premio/i, src: "https://cdn.antaranews.com/cache/1200x800/2023/07/17/Hiace-Premio-Car-Hiace-Premio.jpg", label: "Toyota Hiace Premio" },
  { match: /hiace commuter/i, src: "https://www.megarentcar.com/images/cars/hiace_premio.png", label: "Toyota Hiace (ilustrasi tipe Premio)" }
];
function JalurVehiclePhoto({name}) {
  const photo = jalurVehiclePhotos.find(item => item.match.test(name));
  if (!photo) return <div className="jalur-vehicle-photo jalur-vehicle-placeholder"><span>JALUR BABAGI</span><strong>{name}</strong><small>Foto kendaraan menyusul</small></div>;
  return <div className="jalur-vehicle-photo"><img src={photo.src} alt={"Foto referensi "+photo.label} loading="lazy" onError={event=>{event.currentTarget.style.display="none";event.currentTarget.parentElement.classList.add("jalur-vehicle-placeholder");}}/><span className="jalur-photo-label">Foto referensi kendaraan</span></div>;
}
function RentPage({vehicles,wa,go,siteContent=[],mode="transport"}) {
  const content=Object.fromEntries(siteContent.filter(x=>x.page==="jalur").map(x=>[x.content_key,x]));
  const editable=(key,fallback)=>localizedText(content,key,fallback,lang);
  const media=(key,fallback)=>content[key]?.image_url || fallback;
  const {lang}=useLanguage();
  const regions=[...new Set(vehicles.map(v=>v.region))];
  const [region,setRegion]=useState("Bandung");
  const [passengers,setPassengers]=useState("1");
  const [days,setDays]=useState("1");
  const [origin,setOrigin]=useState("Bandung");
  const [destination,setDestination]=useState("");
  const [travelDate,setTravelDate]=useState("");
  const [serviceType,setServiceType]=useState("shared");
  const current=vehicles.filter(v=>v.region===region && v.capacity>=Math.max(1,Number(passengers)||1));
  const fmt=value=>"Rp "+new Intl.NumberFormat("id-ID",{maximumFractionDigits:0}).format(Number(value||0));
  const chosenDays=Math.max(1,Number(days)||1);
  return <><HeaderSpace/><main className="rent-page">
    <section className="rent-hero" style={{backgroundImage:`linear-gradient(90deg,rgba(12,22,17,.84),rgba(12,22,17,.28)),url("${media("jalur_hero_image","https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=2000&q=85")}")`}}><div className="container rent-hero-inner"><div className="eyebrow light">BABAGI TRANSPORTATION</div><h1>{editable("jalur_hero_title","JALUR BABAGI")}</h1><p>{editable("jalur_hero_description",lang==="en"?"A vehicle with a driver to your meeting point, or wherever your journey takes you.":"Transportasi dengan driver dari titik jemput menuju meeting point perjalanan, atau ke tujuan lain.")}</p><span className="rent-hero-note">{editable("jalur_hero_caption","A smoother way to get there.")}</span></div></section>
    <section className="container rent-content section-pad">
      <div className="rent-intro"><div><div className="eyebrow">{lang==="en"?"TRAVEL TOGETHER":"BERANGKAT BERSAMA"}</div><h2>{editable("jalur_intro_title",lang==="en"?"The journey begins before you arrive.":"Perjalanan dimulai sebelum tiba di tujuan.")}</h2></div><p>{editable("jalur_intro_description",lang==="en"?"JALUR BABAGI provides passenger transport from your pick-up point to trip meeting points, intercity routes, and destinations of your choice. Choose a shared journey or request a private vehicle with a driver.":"JALUR BABAGI melayani transportasi penumpang dari titik jemput ke meeting point, perjalanan antarkota, dan tujuan pilihan pelanggan. Pilih perjalanan kolektif berbasis kuota atau ajukan perjalanan privat dengan kendaraan beserta driver.")}</p></div>
      {mode==="request" && <div className="jalur-request-panel">
        <div className="eyebrow">{lang==="en"?"PLAN YOUR JOURNEY":"RENCANAKAN PERJALANAN"}</div>
        <div className="jalur-service-switch"><button type="button" className={serviceType==="shared"?"active":""} onClick={()=>setServiceType("shared")}>{lang==="en"?"Join a shared trip":"Gabung perjalanan / kuota"}</button><button type="button" className={serviceType==="private"?"active":""} onClick={()=>setServiceType("private")}>{lang==="en"?"Private journey":"Perjalanan privat"}</button></div>
        <div className="rent-controls">
          <label>{lang==="en"?"Pick-up point":"Dari titik jemput"}<input value={origin} onChange={e=>setOrigin(e.target.value)} placeholder={lang==="en"?"e.g. Bandung":"Contoh: Bandung"}/></label>
          <label>{lang==="en"?"Destination / meeting point":"Ke tujuan / meeting point"}<input value={destination} onChange={e=>setDestination(e.target.value)} placeholder={lang==="en"?"e.g. Karangsong Harbour":"Contoh: Pelabuhan Karangsong"}/></label>
          <label>{lang==="en"?"Travel date":"Tanggal perjalanan"}<input type="date" value={travelDate} onChange={e=>setTravelDate(e.target.value)}/></label>
          <label>{lang==="en"?"Rate region":"Wilayah tarif"}<select value={region} onChange={e=>setRegion(e.target.value)}>{regions.map(r=><option key={r}>{r}</option>)}</select></label>
          <label>{lang==="en"?"Passengers":"Jumlah penumpang"}<input type="number" min="1" value={passengers} onChange={e=>setPassengers(e.target.value)}/></label>
          <label>{lang==="en"?"Duration (days)":"Durasi (hari)"}<input type="number" min="1" value={days} onChange={e=>setDays(e.target.value)}/></label>
        </div>
        <p className="jalur-request-note">{serviceType==="shared"?(lang==="en"?"Shared trips are scheduled once the minimum group size is reached. If the quota is not met, our team will share schedule options or alternatives.":"Perjalanan kolektif dijadwalkan setelah kuota minimum terpenuhi. Jika kuota belum terpenuhi, tim akan menginformasikan pilihan jadwal atau alternatif."):(lang==="en"?"Private journeys use one vehicle with a driver for your group. The final quote depends on route and duration.":"Perjalanan privat menggunakan satu kendaraan beserta driver untuk rombongan pemesan. Harga akhir dikonfirmasi berdasarkan rute dan durasi.")}</p>
      </div>}
      <div className="rent-rate-heading"><div><div className="eyebrow">{lang==="en"?"VEHICLE COLLECTION":"PILIHAN KENDARAAN"}</div><h2>{lang==="en"?"Choose your vehicle":"Pilih kendaraanmu"}</h2></div><div className="rent-rate-tools">{mode==="transport" && <label className="rent-region-filter">{lang==="en"?"Rate region":"Wilayah tarif"}<select value={region} onChange={e=>setRegion(e.target.value)}>{regions.map(r=><option key={r} value={r}>{r}</option>)}</select></label>}<p>{lang==="en"?"Reference rate per day":"Tarif referensi per hari"} · {region}</p></div></div>
      <div className="rent-vehicle-grid">{current.map(v=><article className="rent-vehicle-card" key={v.id}><JalurVehiclePhoto name={v.vehicle_name}/><div className="rent-vehicle-top"><span>{lang==="en"?"WITH DRIVER":"DENGAN DRIVER"}</span><Users size={18}/></div><h3>{v.vehicle_name}</h3><p className="rent-capacity"><Users size={15}/> {lang==="en"?"Up to":"Hingga"} {v.capacity} {lang==="en"?"passengers":"penumpang"}</p><div className="rent-price">{fmt(v.price_per_day)}<small> / {lang==="en"?"day":"hari"}</small></div><p className="rent-minimum">{lang==="en"?"Minimum":"Minimal"} {v.min_days} {lang==="en"?"days":"hari"}</p><p className="rent-total">{lang==="en"?"Estimate":"Estimasi"} {Math.max(chosenDays,v.min_days)} {lang==="en"?"days":"hari"} <strong>{fmt(v.price_per_day*Math.max(chosenDays,v.min_days))}</strong></p><button className="button rent-inquire" onClick={()=>mode==="transport"?go("rent-request"):wa("Halo BABAGI, saya ingin mengajukan perjalanan JALUR BABAGI. Jenis layanan: "+(serviceType==="shared"?"Gabung perjalanan / kuota":"Perjalanan privat")+". Dari: "+origin+". Tujuan: "+destination+". Tanggal: "+(travelDate||"Belum ditentukan")+". Wilayah tarif: "+region+". Kendaraan: "+v.vehicle_name+". Jumlah penumpang: "+passengers+". Durasi: "+Math.max(chosenDays,v.min_days)+" hari. Mohon konfirmasi rute, kuota, dan penawaran harga.")}>{mode==="transport"?(lang==="en"?"Request a journey":"Ajukan perjalanan"):(lang==="en"?"Check availability":"Tanyakan ketersediaan")} <ArrowRight size={15}/></button></article>)}</div>
      {!current.length&&<div className="rent-empty">{lang==="en"?"Vehicle listings for this region are being updated.":"Daftar kendaraan untuk wilayah ini sedang diperbarui."}</div>}
      <div className="rent-policy"><div className="eyebrow">{lang==="en"?"SERVICE NOTES":"CATATAN LAYANAN"}</div><h3>{lang==="en"?"Departure after the minimum quota is met.":"Berangkat setelah kuota terpenuhi."}</h3><p>{lang==="en"?"The rates shown are daily vehicle reference rates, not final prices for every route. The final quote depends on pick-up point, destination, date, duration, and service type. Vehicle availability, route, duration, costs, and departure are confirmed by the BABAGI team before a booking is approved.":"Harga di atas merupakan tarif referensi armada per hari, bukan harga final untuk semua rute. Penawaran akhir dikonfirmasi berdasarkan titik jemput, tujuan, tanggal, durasi, dan jenis layanan. Ketersediaan kendaraan, rute, durasi, detail biaya, dan keberangkatan tetap dikonfirmasi oleh tim BABAGI sebelum pemesanan disetujui."}</p><p><strong>{lang==="en"?"Included:":"Termasuk:"}</strong> {current[0]?.inclusions || (lang==="en"?"Vehicle and driver. Facilities depend on the rate region.":"Kendaraan dan driver. Detail fasilitas mengikuti wilayah tarif.")}</p><small>{lang==="en"?"Final rates depend on route, date, duration, vehicle availability, and confirmation from the JALUR BABAGI team.":"Tarif final mengikuti rute, tanggal, durasi, ketersediaan armada, dan konfirmasi tim JALUR BABAGI."}</small></div>
    </section>
  </main></>;
}

function TripListing({filter,setFilter,visibleTrips,openTrip,go,siteContent=[]}) {
  const {lang}=useLanguage();
  const pageContent=Object.fromEntries(siteContent.filter(item=>item.page==="open_trip").map(item=>[item.content_key,item]));
  const editable=(key,fallback)=>localizedText(pageContent,key,fallback,lang);
  const filters=[["semua",tx(lang,"Semua trip")],["laut","SABA Laut"],["gunung","SABA Gunung"],["lembur","SABA Lembur"]];
  return <><HeaderSpace/><main className="container listing-page section-pad"><nav className="breadcrumb" aria-label="Breadcrumb"><button onClick={() => go("home")}><span aria-hidden="true">⌂</span> {tx(lang,"Beranda")}</button><span aria-hidden="true">/</span><span>Open Trip</span></nav><div className="eyebrow">{lang==="en"?"Find your next journey":"Temukan perjalanan berikutnya"}</div><h1 className="page-title">{editable("open_trip_title",tx(lang,"Open Trip"))}</h1><p className="page-lead">{editable("open_trip_description",tx(lang,"Pilih perjalanan yang sesuai dengan waktumu. Setiap trip BABAGI dirancang untuk memberi pengalaman yang lebih dari sekadar destinasi."))}</p>{pageContent.open_trip_hero_image?.image_url && <img className="article-cover" src={pageContent.open_trip_hero_image.image_url} alt="Open Trip BABAGI"/>}<div className="filters">{filters.map(([v,l])=><button key={v} className={filter===v?"filter active":"filter"} onClick={()=>setFilter(v)}>{l}</button>)}</div><div className="trip-grid">{visibleTrips.map(t=><TripCard key={t.id} trip={localTrip(t,lang)} onClick={()=>openTrip(t)}/>)}</div>{!visibleTrips.length && <p className="page-lead">{lang==="en"?"No trips have been published yet. Please check again soon.":"Belum ada jadwal trip yang dipublikasikan. Silakan cek kembali dalam waktu dekat."}</p>}</main></>;
}
function TripDetail({trip,go}) {
  const {lang}=useLanguage();
  const viewTrip=localTrip(trip,lang);
  return <><HeaderSpace/><main className="container detail-page"><button className="back-link" onClick={()=>go("trips")}>← Kembali ke Open Trip</button><div className="detail-hero"><img src={viewTrip.heroImage || viewTrip.image} alt={viewTrip.title}/><div className="detail-hero-label"><span>{viewTrip.program}</span><h1>{viewTrip.title}</h1><p>{viewTrip.short}</p></div></div><div className="detail-gallery">{(viewTrip.slug==="ocean-escape" ? ["https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=1400&q=88","https://images.unsplash.com/photo-1530789253388-582c481c54b0?auto=format&fit=crop&w=1400&q=88","https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=1400&q=88"] : viewTrip.slug==="mountain-stillness" ? ["https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&w=1400&q=88","https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1400&q=88","https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&w=1400&q=88"] : ["https://images.unsplash.com/photo-1510414842594-a61c69b5ae57?auto=format&fit=crop&w=1400&q=88","https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=1400&q=88","https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1400&q=88"]).map((src,i)=><img key={src} src={src} alt={viewTrip.title+" — suasana "+(i+1)}/>)}</div><div className="detail-layout"><div className="detail-main"><div className="eyebrow">{tx(lang,"Tentang perjalanan")}</div><h2>{tx(lang,"Ruang untuk mengalami lebih banyak.")}</h2><p className="body-copy">{viewTrip.description}</p><div className="detail-facts"><div><MapPin/><small>{tx(lang,"Destinasi")}</small><strong>{viewTrip.location}</strong></div><div><CalendarDays/><small>{tx(lang,"Tanggal")}</small><strong>{viewTrip.date}</strong></div><div><Clock3/><small>{tx(lang,"Durasi")}</small><strong>{viewTrip.duration}</strong></div></div><h2>{tx(lang,"Yang akan kamu alami")}</h2><ul className="check-list">{viewTrip.highlights.map(x=><li key={x}><Check size={16}/>{x}</li>)}</ul><h2>{tx(lang,"Rangkaian perjalanan")}</h2><div className="itinerary">{viewTrip.itinerary.map(([day,desc])=><div key={day}><span>{day}</span><p>{desc}</p></div>)}</div><div className="two-lists"><div><h3>{tx(lang,"Termasuk")}</h3><ul>{viewTrip.includes.map(x=><li key={x}>{x}</li>)}</ul></div><div><h3>{tx(lang,"Tidak termasuk")}</h3><ul>{viewTrip.excludes.map(x=><li key={x}>{x}</li>)}</ul></div></div></div><aside className="booking-card"><div className="eyebrow">{lang==="en"?"Trip information":"Informasi perjalanan"}</div><div className="aside-price">{viewTrip.price?money(viewTrip.price,lang):tx(lang,"Segera hadir")}{viewTrip.price&&<small> / {tx(lang,"per peserta")}</small>}</div><p>{viewTrip.status}</p><div className="aside-rule"/><div className="aside-row"><CalendarDays size={16}/><span>{viewTrip.date}</span></div><div className="aside-row"><Clock3 size={16}/><span>{viewTrip.duration}</span></div><button className="button dark-button full" onClick={()=>go("booking",viewTrip.id)}>{tx(lang,"Tanya & booking")} <ArrowUpRight size={16}/></button><small className="aside-note">{tx(lang,"Ketersediaan seat dan detail pembayaran dikonfirmasi oleh tim BABAGI.")}</small></aside></div></main></>;
}
function BookingForm({siteContent=[],bookingName,setBookingName,bookingEmail,setBookingEmail,bookingPhone,setBookingPhone,bookingTrip,setBookingTrip,bookingCount,setBookingCount,bookingParticipantNames,setBookingParticipantNames,submitBooking,confirmBooking,publishedSchedules,bookingSubmitting,bookingResult,bookingReview,setBookingReview}) {
  const {lang}=useLanguage();
  const selectedSchedule = publishedSchedules.find(item => item.id === bookingTrip);
  const pageContent=Object.fromEntries(siteContent.filter(x=>x.page==="booking").map(x=>[x.content_key,x.content]));
  const editable=(key,fallback)=>localizedText(pageContent,key,fallback,lang);
  return <><HeaderSpace/><main className="container booking-page section-pad">
    <div className="booking-intro"><div className="eyebrow">{lang==="en"?"Let’s plan your journey":"Rencanakan perjalananmu"}</div><h1 className="page-title">{editable("booking_title",tx(lang,"Mulai perjalananmu."))}</h1><p className="page-lead">{editable("booking_description",lang==="en"?"Choose an available trip and enter the details of the person booking and each traveller.":"Pilih jadwal yang tersedia, lalu isi data pemesan dan nama setiap peserta.")}</p><div className="booking-note"><Compass/><p>{lang==="en"?"Your seat is not confirmed until BABAGI verifies availability and sends booking-fee instructions.":"Pendaftaran akan tercatat setelah formulir dikirim. Seat dikonfirmasi setelah tim BABAGI memverifikasi ketersediaan dan pembayaran booking fee."}</p></div></div>
    {bookingReview && <section className="booking-review" aria-live="polite">
      <div className="eyebrow">{lang==="en"?"Review your registration":"Periksa pendaftaranmu"}</div>
      <h2>{lang==="en"?"Review your registration":"Periksa kembali pendaftaran"}</h2>
      <p className="review-intro">{lang==="en"?"Please check the traveller details and payment summary before confirming.":"Pastikan data pemesan, peserta, dan rincian biaya sudah benar sebelum konfirmasi."}</p>
      <div className="review-section"><span>{lang==="en"?"BOOKER":"DATA PEMESAN"}</span><strong>{bookingReview.name}</strong><p>{bookingReview.email}</p><p>{bookingReview.phone}</p></div>
      <div className="review-section"><span>{lang==="en"?"TRIP":"PERJALANAN"}</span><strong>{bookingReview.title}</strong><p>{bookingReview.startDate ? new Date(bookingReview.startDate+"T00:00:00").toLocaleDateString(lang==="en"?"en-GB":"id-ID") : "Tanggal menyusul"}{bookingReview.endDate ? " – "+new Date(bookingReview.endDate+"T00:00:00").toLocaleDateString(lang==="en"?"en-GB":"id-ID") : ""}</p></div>
      <div className="review-section"><span>{lang==="en"?"TRAVELLERS":"DAFTAR PESERTA"} · {bookingReview.count}</span>{bookingReview.names.map((name,index)=><p className="review-person" key={index}>{index+1}. {name}</p>)}</div>
      <div className="review-costs"><div><span>{lang==="en"?"Trip price":"Harga perjalanan"} ({bookingReview.count} × {money(bookingReview.unitPrice,lang)})</span><strong>{money(bookingReview.total,lang)}</strong></div><div><span>{lang==="en"?"Booking fee to pay now":"Booking fee yang perlu dibayar"} ({bookingReview.count} × {money(bookingReview.unitFee,lang)})</span><strong>{money(bookingReview.fee,lang)}</strong></div><div className="review-total"><span>{lang==="en"?"Total trip value":"Total nilai perjalanan"}</span><strong>{money(bookingReview.total,lang)}</strong></div></div>
      <p className="review-disclaimer">{lang==="en"?"This is a review only. Your booking will be recorded after you confirm. Payment instructions will be shown after registration is saved.":"Ini adalah ringkasan untuk diperiksa. Pendaftaran baru akan dicatat setelah kamu menekan konfirmasi. Instruksi pembayaran akan diberikan setelah pendaftaran tersimpan."}</p>
      <div className="review-actions"><button type="button" className="button outline-button" onClick={()=>setBookingReview(null)}>{lang==="en"?"Edit details":"Kembali & perbaiki"}</button><button type="button" className="button dark-button" onClick={confirmBooking} disabled={bookingSubmitting}>{bookingSubmitting?(lang==="en"?"Saving…":"Menyimpan…"):(lang==="en"?"Confirm registration":"Konfirmasi pendaftaran")} <ArrowRight size={16}/></button></div>
    </section>}
    {bookingResult && <div className="booking-note booking-success" role="status"><Check/><div><strong>{lang==="en"?"Registration received":"Pendaftaran berhasil diterima"}</strong><p>{lang==="en"?"Your booking code":"Kode booking"}: <strong>{bookingResult.code}</strong><br/>{bookingResult.title} · {bookingResult.count} {lang==="en"?"traveller(s)":"peserta"}<br/>{lang==="en"?"Booking fee due":"Booking fee yang perlu dibayar"}: {money(bookingResult.fee,lang)}<br/>{lang==="en"?"Please keep this booking code for payment confirmation.":"Simpan kode booking ini untuk konfirmasi pembayaran."}</p><button type="button" className="text-link booking-new-registration" onClick={()=>setBookingResult(null)}>{lang==="en"?"Make another registration":"Buat pendaftaran baru"} <ArrowRight size={14}/></button></div></div>}
    {!bookingReview && <form className="booking-form" onSubmit={submitBooking}>
      <label>{tx(lang,"Nama lengkap")}<input value={bookingName} onChange={e=>setBookingName(e.target.value)} required placeholder={tx(lang,"Masukkan nama")}/></label>
      <label>{lang==="en"?"Email address":"Alamat email"}<input type="email" value={bookingEmail} onChange={e=>setBookingEmail(e.target.value)} required placeholder={lang==="en"?"name@example.com":"nama@email.com"}/></label>
      <label>{tx(lang,"Nomor WhatsApp")}<input value={bookingPhone} onChange={e=>setBookingPhone(e.target.value)} required type="tel" placeholder="08xxxxxxxxxx"/></label>
      <label>{tx(lang,"Pilih perjalanan")}<select value={bookingTrip} onChange={e=>setBookingTrip(e.target.value)} required><option value="">{lang==="en"?"Select an available trip":"Pilih jadwal yang tersedia"}</option>{publishedSchedules.map(item=><option key={item.id} value={item.id}>{item.trip_products?.title || item.title} · {item.start_date ? new Date(item.start_date+"T00:00:00").toLocaleDateString(lang==="en"?"en-GB":"id-ID") : (lang==="en"?"Date to be confirmed":"Tanggal menyusul")}</option>)}</select></label>
      {selectedSchedule && <div className="booking-schedule-summary"><strong>{selectedSchedule.trip_products?.title || selectedSchedule.title}</strong><span>{money(selectedSchedule.price_per_person,lang)} / {lang==="en"?"person":"peserta"}</span><span>Booking fee: {money(selectedSchedule.booking_fee_per_person,lang)} / {lang==="en"?"person":"peserta"}</span><span>{lang==="en"?"Quota":"Kuota"}: {selectedSchedule.quota}</span></div>}
      <label>{tx(lang,"Jumlah peserta")}<select value={bookingCount} onChange={e=>{const count=Number(e.target.value);setBookingCount(String(count));setBookingParticipantNames(current=>Array.from({length:count},(_,i)=>current[i]||""));}}>{[1,2,3,4,5,6,7,8,9,10].map(n=><option key={n} value={n}>{n} {lang==="en"?(n===1?"traveller":"travellers"):"peserta"}</option>)}</select></label>
      <div className="booking-field participant-field"><label>{lang==="en"?"Participant full names":"Nama lengkap setiap peserta"}</label><p className="field-hint">{lang==="en"?"Enter one full name in each field.":"Isi satu nama lengkap pada setiap kolom."}</p><div className="participant-name-list">{bookingParticipantNames.map((name,index)=><div className="participant-name-row" key={index}><span className="participant-number">{index+1}</span><input aria-label={(lang==="en"?"Traveller ":"Peserta ")+(index+1)} value={name} onChange={e=>setBookingParticipantNames(current=>current.map((value,i)=>i===index?e.target.value:value))} placeholder={(lang==="en"?"Full name of traveller ":"Nama lengkap peserta ")+(index+1)} required/>{bookingParticipantNames.length>1&&<button type="button" className="participant-remove" onClick={()=>{setBookingParticipantNames(current=>current.filter((_,i)=>i!==index));setBookingCount(String(bookingParticipantNames.length-1));}} aria-label={lang==="en"?"Remove traveller":"Hapus peserta"}>×</button>}</div>)}</div>{bookingParticipantNames.length<10&&<button type="button" className="participant-add" onClick={()=>{setBookingParticipantNames(current=>[...current,""]);setBookingCount(String(bookingParticipantNames.length+1));}}>+ {lang==="en"?"Add traveller":"Tambah peserta"}</button>}</div>
      <button className="button dark-button full" type="submit" disabled={bookingSubmitting || !publishedSchedules.length}>{bookingSubmitting?(lang==="en"?"Submitting…":"Mengirim pendaftaran…"):(lang==="en"?"Submit booking":"Kirim pendaftaran")} <ArrowRight size={16}/></button>
      {!publishedSchedules.length && <small>{lang==="en"?"No trips are currently open for booking. Please check again soon.":"Belum ada jadwal yang dibuka untuk pendaftaran. Silakan cek kembali setelah jadwal dipublikasikan."}</small>}
      <small>{lang==="en"?"Your information is used only to process this booking.":"Data yang kamu kirim digunakan untuk memproses pendaftaran perjalanan ini."}</small>
    </form>}
  </main></>;
}

function PublicInvoicePage({token}) {
  const {lang}=useLanguage();
  const [invoice,setInvoice]=useState(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [paymentChoice,setPaymentChoice]=useState("booking_fee");
  useEffect(()=>{
    let active=true;
    async function load(){
      if(!supabase || !token){setError(lang==="en"?"Invoice link is invalid.":"Tautan invoice tidak valid.");setLoading(false);return;}
      const {data,error:loadError}=await supabase.rpc("get_public_invoice_by_token",{p_public_token:token});
      if(!active)return;
      if(loadError || !data){setError(lang==="en"?"Invoice could not be found. Please contact BABAGI.":"Invoice tidak ditemukan. Silakan hubungi tim BABAGI.");}
      else setInvoice(data);
      setLoading(false);
    }
    load();
    return ()=>{active=false;};
  },[token,lang]);
  const amountDue=invoice ? Math.max(Number(invoice.total_amount||0)-Number(invoice.paid_amount||0),0) : 0;
  const bookingFee=Math.min(Math.max(Number(invoice?.booking_fee_amount||0)-Number(invoice?.paid_amount||0),0),amountDue);
  const selectedAmount=paymentChoice==="full_payment"?amountDue:bookingFee;
  const dateLabel=value=>value?new Date(value+"T00:00:00").toLocaleDateString(lang==="en"?"en-GB":"id-ID",{day:"numeric",month:"long",year:"numeric"}):(lang==="en"?"To be confirmed":"Menunggu konfirmasi");
  if(loading)return <><HeaderSpace/><main className="container section-pad invoice-page"><p>{lang==="en"?"Loading invoice…":"Memuat invoice…"}</p></main></>;
  if(error)return <><HeaderSpace/><main className="container section-pad invoice-page"><div className="invoice-panel"><h1>{lang==="en"?"Invoice unavailable":"Invoice tidak tersedia"}</h1><p>{error}</p><a className="text-link" href="/booking">{lang==="en"?"Back to booking":"Kembali ke booking"} <ArrowRight size={14}/></a></div></main></>;
  return <><HeaderSpace/><main className="container section-pad invoice-page">
    <div className="invoice-heading"><div><div className="eyebrow">BABAGI · {lang==="en"?"PAYMENT SUMMARY":"RINGKASAN PEMBAYARAN"}</div><h1 className="page-title">{lang==="en"?"Your invoice":"Invoice perjalananmu"}</h1><p>{lang==="en"?"Your booking has been recorded. Review the invoice and choose how you would like to pay.":"Pendaftaran berhasil dicatat. Periksa rincian tagihan dan pilih jenis pembayaran."}</p></div><span className="invoice-status">{invoice.invoice_status==="paid"?(lang==="en"?"Paid":"Lunas"):(lang==="en"?"Awaiting payment":"Menunggu pembayaran")}</span></div>
    <section className="invoice-panel">
      <div className="invoice-meta"><div><span>{lang==="en"?"INVOICE NUMBER":"NOMOR INVOICE"}</span><strong>{invoice.invoice_number}</strong></div><div><span>{lang==="en"?"BOOKING CODE":"KODE BOOKING"}</span><strong>{invoice.booking_code}</strong></div><div><span>{lang==="en"?"ISSUED":"DITERBITKAN"}</span><strong>{new Date(invoice.issued_at).toLocaleDateString(lang==="en"?"en-GB":"id-ID")}</strong></div></div>
      <div className="invoice-divider"/>
      <div className="invoice-trip"><span>{lang==="en"?"TRIP":"PERJALANAN"}</span><h2>{invoice.trip_title}</h2><p>{dateLabel(invoice.start_date)}{invoice.end_date?" – "+dateLabel(invoice.end_date):""}</p><p>{invoice.participant_count} {lang==="en"?"traveller(s)":"peserta"}</p></div>
      <div className="invoice-trip"><span>{lang==="en"?"BOOKER":"PEMESAN"}</span><strong>{invoice.booker_name}</strong><p>{invoice.booker_email} · {invoice.booker_phone}</p><div className="invoice-participants">{(invoice.participants||[]).map((person,index)=><p key={index}>{index+1}. {person.full_name}</p>)}</div></div>
      <div className="invoice-divider"/>
      <div className="invoice-amounts"><div><span>{lang==="en"?"Trip value":"Nilai perjalanan"} ({invoice.participant_count} × {money(invoice.unit_price,lang)})</span><strong>{money(invoice.total_amount,lang)}</strong></div><div><span>{lang==="en"?"Paid":"Sudah dibayar"}</span><strong>{money(invoice.paid_amount,lang)}</strong></div><div className="invoice-grand-total"><span>{lang==="en"?"Outstanding amount":"Sisa tagihan"}</span><strong>{money(amountDue,lang)}</strong></div></div>
    </section>
    {amountDue>0&&<section className="invoice-payment">
      <div className="eyebrow">{lang==="en"?"PAYMENT OPTION":"PILIHAN PEMBAYARAN"}</div><h2>{lang==="en"?"Choose your payment":"Pilih pembayaran"}</h2>
      <button type="button" className={paymentChoice==="booking_fee"?"invoice-choice selected":"invoice-choice"} onClick={()=>setPaymentChoice("booking_fee")}><span><strong>{lang==="en"?"Booking Fee":"Booking Fee"}</strong><small>{lang==="en"?"Secure your registration":"Amankan pendaftaranmu"}</small></span><strong>{money(bookingFee,lang)}</strong><span className="invoice-radio">{paymentChoice==="booking_fee"?"●":"○"}</span></button>
      <button type="button" className={paymentChoice==="full_payment"?"invoice-choice selected":"invoice-choice"} onClick={()=>setPaymentChoice("full_payment")}><span><strong>{lang==="en"?"Full Payment":"Full Payment"}</strong><small>{lang==="en"?"Pay the full outstanding amount":"Lunasi seluruh tagihan"}</small></span><strong>{money(amountDue,lang)}</strong><span className="invoice-radio">{paymentChoice==="full_payment"?"●":"○"}</span></button>
      <div className="invoice-pay-total"><span>{lang==="en"?"Selected payment amount":"Nominal pembayaran dipilih"}</span><strong>{money(selectedAmount,lang)}</strong></div>
      <button type="button" className="button dark-button full" disabled>{lang==="en"?"Payment gateway coming soon":"Payment gateway akan segera tersedia"} <ArrowRight size={16}/></button>
      <p className="invoice-gateway-note">{lang==="en"?"Online payment is being prepared. No payment will be processed on this page yet.":"Integrasi pembayaran online sedang disiapkan. Belum ada transaksi yang diproses melalui halaman ini."}</p>
    </section>}
    {amountDue<=0&&<div className="invoice-paid-note">{lang==="en"?"This invoice has been fully paid. Thank you.":"Invoice ini sudah lunas. Terima kasih."}</div>}
  </main></>;
}

const journalSeed = [
 {slug:"perjalanan-laut-dengan-ritme-lebih-pelan",category:"Destinasi & Alam",title:"Menikmati perjalanan laut dengan ritme yang lebih pelan",excerpt:"Perspektif BABAGI tentang memberi ruang untuk menikmati lanskap pesisir.",image:"https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=1400&q=88",body:"Perjalanan laut memberi kesempatan untuk memperhatikan hal-hal sederhana: perubahan cahaya, suara ombak, dan cara kita hadir di sebuah tempat. Dalam pendekatan mindful trip, perjalanan tidak harus dipenuhi agenda. Ruang jeda juga menjadi bagian dari pengalaman.",en:{category:"Destinations & Nature",title:"Enjoying the coast at a slower pace",excerpt:"BABAGI’s perspective on making room to enjoy coastal landscapes.",body:"A journey by the sea invites us to notice simple things: changing light, the sound of waves, and the way we show up in a place. A mindful trip does not need to be packed with activities. Pauses are part of the experience, too."}},
 {slug:"perjalanan-bukan-hanya-tentang-destinasi",category:"Mindful Trip",title:"Perjalanan bukan hanya tentang destinasi",excerpt:"Mengapa pengalaman, ritme, dan kehadiran menjadi bagian dari perjalanan.",image:"https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=1400&q=88",body:"Destinasi adalah bagian dari perjalanan, tetapi bukan satu-satunya hal yang membentuk pengalaman. Cara kita bergerak, berinteraksi, dan memberi perhatian pada lingkungan ikut menentukan makna perjalanan.",en:{category:"Mindful Trip",title:"A journey is about more than the destination",excerpt:"Why experience, pace, and presence matter on a journey.",body:"A destination is part of a journey, but it is not the only thing that shapes the experience. The way we move, interact, and pay attention to our surroundings also gives a journey its meaning."}},
 {slug:"mengenal-tempat-melalui-cerita-lokal",category:"Budaya & Lokal",title:"Mengenal tempat melalui cerita masyarakat lokal",excerpt:"Melihat perjalanan sebagai kesempatan untuk terhubung dengan kehidupan setempat.",image:"https://images.unsplash.com/photo-1530789253388-582c481c54b0?auto=format&fit=crop&w=1400&q=88",body:"Sebuah tempat tidak hanya terdiri dari pemandangan. Ada cerita, kebiasaan, dan kehidupan masyarakat yang membentuk karakternya. Mengunjungi tempat dengan rasa ingin tahu dan sikap hormat membuka ruang perjumpaan yang lebih bermakna.",en:{category:"Culture & Local Life",title:"Getting to know a place through local stories",excerpt:"Seeing travel as an opportunity to connect with local life.",body:"A place is more than its scenery. Stories, customs, and everyday life shape its character. Visiting with curiosity and respect creates room for more meaningful encounters."}}
];
function JournalPage({go,openArticle,articles=[],siteContent=[]}) {
  const {lang}=useLanguage();
  const pageContent=Object.fromEntries(siteContent.filter(x=>x.page==="journal").map(x=>[x.content_key,x]));
  const editable=(key,fallback)=>localizedText(pageContent,key,fallback,lang);
  const image=(key)=>pageContent[key]?.image_url;
  const items=articles.length?articles.map(a=>({...a,title:lang==="en"?(a.title_en||a.title):a.title,category:lang==="en"?(a.category_en||a.category):a.category,excerpt:lang==="en"?(a.excerpt_en||a.excerpt):a.excerpt,image:a.cover_image_url,body:lang==="en"?(a.body_markdown_en||a.body_markdown):a.body_markdown})):journalSeed.map(a=>lang==="en"?{...a,...a.en}:a);
  const share=async(article)=>{const url=window.location.origin+"/journal/"+article.slug;const data={title:article.title,text:article.excerpt||article.title,url};try{if(navigator.share)await navigator.share(data);else{await navigator.clipboard.writeText(url);alert("Tautan artikel berhasil disalin.");}}catch(err){if(err?.name!=="AbortError"){try{await navigator.clipboard.writeText(url);alert("Tautan artikel berhasil disalin.");}catch{window.prompt("Salin tautan artikel:",url);}}}};
  return <><HeaderSpace/><main className="container journal-page section-pad"><nav className="breadcrumb"><button onClick={()=>go("home")}>⌂ {tx(lang,"Beranda")}</button><span>/</span><span>Journal</span></nav><div className="eyebrow">{lang==="en"?"Stories, places & mindful journeys":"Cerita, tempat, dan mindful trip"}</div><h1 className="page-title">{editable("journal_title","BABAGI Journal")}</h1><p className="page-lead">{editable("journal_description",tx(lang,"Catatan perjalanan, panduan destinasi, alam, budaya, dan inspirasi untuk menjelajah dengan lebih sadar."))}</p>{image("journal_hero_image")&&<img className="article-cover" src={image("journal_hero_image")} alt="BABAGI Journal"/>}<div className="journal-list">{items.map(a=>{const article={...a};return <article className="journal-row" key={a.id||a.slug}><img src={a.image} alt={a.title}/><div><span>{a.category}</span><h2>{a.title}</h2><p>{a.excerpt}</p><button className="text-link" onClick={()=>openArticle(article)}>{tx(lang,"Baca artikel")} <ArrowRight size={14}/></button><button type="button" className="text-link" onClick={()=>share(article)}><Share2 size={14}/> {lang==="en"?"Share":"Bagikan"}</button></div></article>})}</div></main></>;
}
function JournalArticle({article,go}) {
  const {lang}=useLanguage();
  const displayArticle=lang==="en"?{...article,...(article.en||{}),title:article.title_en||article.en?.title||article.title,category:article.category_en||article.en?.category||article.category,excerpt:article.excerpt_en||article.en?.excerpt||article.excerpt,body:article.body_markdown_en||article.en?.body||article.body}:article;
  const share=async()=>{const url=window.location.href;const data={title:article.title,text:article.excerpt||article.title,url};try{if(navigator.share)await navigator.share(data);else{await navigator.clipboard.writeText(url);alert("Tautan artikel berhasil disalin.");}}catch(err){if(err?.name!=="AbortError"){try{await navigator.clipboard.writeText(url);alert("Tautan artikel berhasil disalin.");}catch{window.prompt("Salin tautan artikel:",url);}}}};
  return <><HeaderSpace/><main className="container journal-article section-pad"><button className="back-link" onClick={()=>go("journal")}>← {lang==="en"?"Back to Journal":"Kembali ke Journal"}</button><div className="eyebrow">{displayArticle.category}</div><h1 className="page-title">{displayArticle.title}</h1><p className="page-lead">{displayArticle.excerpt}</p><img className="article-cover" src={displayArticle.image || displayArticle.cover_image_url} alt={displayArticle.title}/><div className="article-body"><p>{displayArticle.body}</p></div><button type="button" className="text-link" onClick={share}><Share2 size={15}/> {lang==="en"?"Share article":"Bagikan artikel"}</button><button className="text-link" onClick={()=>go("trips")}>{lang==="en"?"Discover BABAGI journeys":"Temukan perjalanan BABAGI"} <ArrowRight size={14}/></button></main></>;
}

function Footer({go}) { const {lang}=useLanguage(); return <footer><div className="container"><div className="footer-top"><div><button className="footer-brand" onClick={()=>go("home")}><img src="/logo-babagi-white.svg" alt="BABAGI Mindful Trip"/></button><p>{lang==="en"?"More than moving from one place to another. Explore mindfully, connect meaningfully.":"Perjalanan yang lebih dari sekadar berpindah tempat. Explore mindfully, connect meaningfully."}</p></div><div className="footer-nav"><button onClick={()=>go("home")}>{tx(lang,"Beranda")}</button><button onClick={()=>go("trips")}>Open Trip</button><button onClick={()=>go("booking")}>{tx(lang,"Kontak & Booking")}</button></div></div><div className="footer-bottom"><span>© 2026 BABAGI Mindful Trip</span><span>{lang==="en"?"Made for meaningful journeys.":"Dirancang untuk perjalanan yang bermakna."} <button className="footer-admin-link" onClick={()=>window.location.href="/?admin=1"}>Admin</button></span></div></div></footer>; }

createRoot(document.getElementById("root")).render(<App/>);