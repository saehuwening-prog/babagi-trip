import React, { useEffect, useMemo, useState } from "react";
import { supabase } from "./lib/supabase";
import { Plus, Save, Eye, ChevronDown, ChevronUp, Trash2, UploadCloud, ArrowLeft, RefreshCw } from "lucide-react";
import TripDetailDashboard from "./TripDetailDashboard";

const blankSchedule = () => ({
  id: null, start_date: "", end_date: "", duration_label: "", meeting_point: "",
  price_per_person: 0, booking_fee_per_person: 0, quota: 15, price_unit: "per_person",
  departure_status: "not_confirmed", booking_hold_minutes: 120,
  booking_cutoff_days: 1, booking_cutoff_time: "18:00"
});
const blankProduct = () => ({
  id: null, program_id: "", trip_type: "open_trip", title: "", slug: "",
  meeting_point: "", short_description: "", description: "",
  thumbnail_image_url: "", hero_image_url: "", gallery: [],
  itinerary: [], highlights: [], inclusions: [], exclusions: [],
  seo_title: "", seo_description: "", publication_status: "draft",
  schedules: [blankSchedule()]
});
const slugify = value => String(value || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const money = value => new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(Number(value || 0));
const parseMoney = value => Number(String(value ?? "").replace(/[^0-9]/g, "")) || 0;
const parseLines = value => String(value || "").split("\n").map(x => x.trim()).filter(Boolean);
const cleanText = value => String(value ?? "").trim();

const sections = [
  ["identity", "01", "Identitas Trip", "Program induk, jenis perjalanan, judul, dan URL trip."],
  ["schedule", "02", "Jadwal & Kapasitas", "Satu trip dapat memiliki beberapa jadwal keberangkatan."],
  ["price", "03", "Harga & Booking", "Harga, booking fee, seat hold, dan batas pendaftaran."],
  ["description", "04", "Deskripsi & Visual", "Ringkasan, deskripsi lengkap, dan foto trip."],
  ["experience", "05", "Detail Pengalaman", "Highlight, itinerary, fasilitas termasuk dan tidak termasuk."],
  ["seo", "06", "SEO & Publikasi", "Metadata pencarian dan status penyimpanan trip."]
];

export default function NewTripCMS({ user, onBack, onSaved, onManageTeam }) {
  const recoveryKey = `babagi-new-trip-recovery:${user?.id || "anonymous"}`;
  const [hasRecovery] = useState(() => {
    try {
      return Boolean(JSON.parse(window.localStorage.getItem(recoveryKey) || "null")?.form);
    } catch {
      return false;
    }
  });
  const [programs, setPrograms] = useState([]);
  const [programForm, setProgramForm] = useState(null);
  const [programBusy, setProgramBusy] = useState(false);
  const [products, setProducts] = useState([]);
  const [scheduleRows, setScheduleRows] = useState([]);
  const [form, setForm] = useState(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(recoveryKey) || "null");
      return saved?.form ? { ...blankProduct(), ...saved.form } : blankProduct();
    } catch {
      return blankProduct();
    }
  });
  const [expanded, setExpanded] = useState("identity");
  const [busy, setBusy] = useState(false);
  const [publishingScheduleId, setPublishingScheduleId] = useState(null);
  const [uploading, setUploading] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(hasRecovery ? "Isian sebelumnya berhasil dipulihkan dari penyimpanan browser. Periksa kembali sebelum menyimpan." : "");
  const [listLoading, setListLoading] = useState(true);
  const [listMode, setListMode] = useState(true);
  const [selectedSchedule, setSelectedSchedule] = useState(null);
  const [managementTab, setManagementTab] = useState("schedules");
  const [slugTouched, setSlugTouched] = useState(false);

  const completion = useMemo(() => ({
    identity: Boolean(form.program_id && cleanText(form.title) && cleanText(form.slug)),
    schedule: form.schedules.some(s => s.start_date && s.end_date),
    price: form.schedules.some(s => Number(s.price_per_person) > 0),
    description: Boolean(form.thumbnail_image_url),
    experience: form.itinerary.length > 0,
    seo: true
  }), [form]);

  async function loadData() {
    setListLoading(true); setError("");
    const [programResult, productResult, scheduleResult] = await Promise.all([
      supabase.from("programs").select("id,name,slug,tagline,description,program_type,is_flagship,status").order("name"),
      supabase.from("trip_products").select("*,programs(name)").order("updated_at", { ascending: false }),
      supabase.from("trip_schedules").select("id,title,start_date,end_date,price_per_person,booking_fee_per_person,quota,status,trip_product_id,updated_at").order("updated_at", { ascending: false })
    ]);
    if (programResult.error) setError(programResult.error.message);
    else setPrograms(programResult.data || []);
    if (productResult.error) setError(productResult.error.message);
    else setProducts(productResult.data || []);
    if (scheduleResult.error) setError(scheduleResult.error.message);
    else setScheduleRows(scheduleResult.data || []);
    setListLoading(false);
  }

  useEffect(() => { loadData(); }, []);

  // Keep an in-progress form recoverable if the browser reloads or the tab is closed.
  // This is browser-only storage; it does not write anything to Supabase.
  useEffect(() => {
    try {
      if (listMode) {
        window.localStorage.removeItem(recoveryKey);
        return;
      }
      window.localStorage.setItem(recoveryKey, JSON.stringify({
        form,
        slugTouched,
        savedAt: new Date().toISOString()
      }));
    } catch (storageError) {
      console.warn("New Trip recovery storage is unavailable:", storageError);
    }
  }, [form, slugTouched, listMode, recoveryKey]);

  function update(key, value) {
    setForm(current => ({ ...current, [key]: value }));
  }
  function updateSchedule(index, key, value) {
    setForm(current => ({ ...current, schedules: current.schedules.map((s, i) => i === index ? { ...s, [key]: value } : s) }));
  }
  function addSchedule() {
    setForm(current => ({ ...current, schedules: [...current.schedules, blankSchedule()] }));
    setExpanded("schedule");
  }
  async function removeSchedule(index) {
    if (form.schedules.length === 1) return;
    const target = form.schedules[index];
    if (target.id) {
      if (!window.confirm("Hapus jadwal keberangkatan ini?")) return;
      setBusy(true); setError("");
      const { error: deleteError } = await supabase.from("trip_schedules").delete().eq("id", target.id);
      if (deleteError) { setError(deleteError.message); setBusy(false); return; }
      setBusy(false);
    }
    setForm(current => ({ ...current, schedules: current.schedules.filter((_, i) => i !== index) }));
  }
  function resetForm() {
    setForm(blankProduct()); setSlugTouched(false); setListMode(false);
    setExpanded("identity"); setError(""); setNotice("");
  }

  async function editProduct(product) {
    setBusy(true); setError(""); setNotice("");
    try {
      const [productResult, scheduleResult] = await Promise.all([
        supabase.from("trip_products").select("*").eq("id", product.id).single(),
        supabase.from("trip_schedules").select("*").eq("trip_product_id", product.id).order("start_date", { ascending: true })
      ]);
      if (productResult.error) throw productResult.error;
      if (scheduleResult.error) throw scheduleResult.error;
      const p = productResult.data;
      setForm({
        ...blankProduct(), ...p,
        schedules: (scheduleResult.data || []).map(s => ({
          id: s.id, start_date: s.start_date || "", end_date: s.end_date || "",
          duration_label: s.duration_label || "", meeting_point: s.meeting_point || "",
          price_per_person: Number(s.price_per_person || 0),
          booking_fee_per_person: Number(s.booking_fee_per_person || 0),
          quota: Number(s.quota || 0), price_unit: s.price_unit || "per_person",
          departure_status: s.departure_status || "not_confirmed", status: s.status || "draft",
          booking_hold_minutes: Number(s.booking_hold_minutes || 120),
          booking_cutoff_days: Number(s.booking_cutoff_days ?? 1),
          booking_cutoff_time: s.booking_cutoff_time || "18:00"
        }))
      });
      setSlugTouched(true); setListMode(false); setExpanded("identity");
    } catch (e) { setError(e.message || "Data trip gagal dimuat."); }
    finally { setBusy(false); }
  }

  async function uploadImage(file, field, galleryIndex = null) {
    if (!file) return;
    if (!file.type.startsWith("image/")) { setError("File harus berupa gambar."); return; }
    if (file.size > 8 * 1024 * 1024) { setError("Ukuran gambar maksimal 8 MB."); return; }
    setUploading(field); setError(""); setNotice("");
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `trip-products/${Date.now()}-${crypto.randomUUID()}.${ext}`;
      const { error: uploadError } = await supabase.storage.from("babagi-media").upload(path, file, { cacheControl: "3600", upsert: false });
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from("babagi-media").getPublicUrl(path);
      if (field === "gallery") update("gallery", [...form.gallery, data.publicUrl]);
      else update(field, data.publicUrl);
      setNotice("Foto berhasil diunggah.");
    } catch (e) { setError(e.message || "Foto gagal diunggah."); }
    finally { setUploading(""); }
  }

  function validateDraft() {
    if (!form.program_id) throw new Error("Pilih program induk terlebih dahulu.");
    if (!cleanText(form.title)) throw new Error("Judul trip wajib diisi.");
    if (!cleanText(form.slug)) throw new Error("Slug trip wajib diisi.");
    if (!form.thumbnail_image_url) throw new Error("Thumbnail katalog wajib diunggah sebelum menyimpan trip.");
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(form.slug)) throw new Error("Slug hanya boleh huruf kecil, angka, dan tanda hubung.");

    for (const [i, s] of form.schedules.entries()) {
      if (s.end_date && s.start_date && s.end_date < s.start_date) throw new Error(`Tanggal selesai jadwal ${i + 1} tidak boleh sebelum tanggal mulai.`);
      if (Number(s.booking_fee_per_person) > Number(s.price_per_person)) throw new Error(`Booking fee jadwal ${i + 1} tidak boleh melebihi harga.`);
    }
  }

  async function saveDraft(event) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    let createdId = form.id;
    try {
      validateDraft();
      const productPayload = {
        program_id: form.program_id, trip_type: form.trip_type, title: cleanText(form.title),
        slug: cleanText(form.slug), meeting_point: cleanText(form.meeting_point) || null,
        short_description: cleanText(form.short_description) || null,
        description: cleanText(form.description) || null,
        thumbnail_image_url: form.thumbnail_image_url || null,
        hero_image_url: form.hero_image_url || null,
        gallery: form.gallery, itinerary: form.itinerary, highlights: form.highlights,
        inclusions: form.inclusions, exclusions: form.exclusions,
        seo_title: cleanText(form.seo_title) || null, seo_description: cleanText(form.seo_description) || null,
        publication_status: form.id ? (form.publication_status || "draft") : "draft"
      };
      if (form.id) {
        const { error: updateError } = await supabase.from("trip_products").update(productPayload).eq("id", form.id);
        if (updateError) throw updateError;
      } else {
        const { data, error: insertError } = await supabase.from("trip_products").insert(productPayload).select("id").single();
        if (insertError) throw insertError;
        createdId = data.id;
      }

      const schedulePayload = form.schedules.map((s, index) => ({
        ...(s.id ? { id: s.id } : {}),
        trip_product_id: createdId,
        slug: s.id ? undefined : `${form.slug}-${index + 1}-${crypto.randomUUID().slice(0, 6)}`,
        title: cleanText(form.title), start_date: s.start_date || null, end_date: s.end_date || null,
        meeting_point: cleanText(s.meeting_point) || cleanText(form.meeting_point) || null,
        duration_label: cleanText(s.duration_label) || null,
        price_per_person: Number(s.price_per_person || 0),
        booking_fee_per_person: Number(s.booking_fee_per_person || 0),
        quota: Number(s.quota || 0), status: s.id ? (s.status || "draft") : "draft",
        short_description: cleanText(form.short_description) || null,
        itinerary: form.itinerary, inclusions: form.inclusions, exclusions: form.exclusions,
        thumbnail_image_url: form.thumbnail_image_url || null,
        hero_image_url: form.hero_image_url || null,
        price_unit: s.price_unit, departure_status: s.departure_status,
        booking_hold_minutes: Number(s.booking_hold_minutes || 120),
        booking_cutoff_days: Number(s.booking_cutoff_days ?? 1),
        booking_cutoff_time: s.booking_cutoff_time || null
      }));
      // Update existing schedule rows individually so their public identifiers remain stable.
      for (let i = 0; i < form.schedules.length; i++) {
        const item = schedulePayload[i];
        const { id, ...payload } = item;
        const result = form.schedules[i].id
          ? await supabase.from("trip_schedules").update(payload).eq("id", form.schedules[i].id)
          : await supabase.from("trip_schedules").insert(payload);
        if (result.error) throw result.error;
      }

      const { data: versionRows, error: versionReadError } = await supabase
        .from("trip_product_versions").select("version_number").eq("trip_product_id", createdId).order("version_number", { ascending: false }).limit(1);
      if (versionReadError) throw versionReadError;
      const versionNumber = Number(versionRows?.[0]?.version_number || 0) + 1;
      const snapshot = { ...productPayload, schedules: schedulePayload.map(({ id, ...s }) => s) };
      const { data: version, error: versionError } = await supabase.from("trip_product_versions")
        .insert({ trip_product_id: createdId, version_number: versionNumber, version_kind: "working", snapshot, created_by: user.id })
        .select("id").single();
      if (versionError) throw versionError;
      const { error: pointerError } = await supabase.from("trip_products").update({ working_version_id: version.id }).eq("id", createdId);
      if (pointerError) throw pointerError;

      // Draft berhasil disimpan: bersihkan pemulihan browser dan kembali ke daftar trip.
      // Jangan biarkan form lama muncul lagi saat halaman New Trip dibuka berikutnya.
      try { window.localStorage.removeItem(recoveryKey); } catch (storageError) {
        console.warn("New Trip recovery cleanup failed:", storageError);
      }
      setForm(blankProduct());
      setSlugTouched(false);
      setNotice("");
      await loadData();
      setListMode(true);
      onSaved?.();
    } catch (e) {
      setError(e.message || "Trip gagal disimpan.");
    } finally { setBusy(false); }
  }

  async function toggleSchedulePublication(schedule) {
    const product = scheduleProduct(schedule);
    if (!product) {
      setError("Jadwal ini belum terhubung dengan produk trip. Hubungkan ke produk terlebih dahulu.");
      return;
    }

    const isPublished = schedule.status === "published";
    setPublishingScheduleId(schedule.id);
    setError("");
    setNotice("");

    try {
      if (isPublished) {
        const confirmed = window.confirm("Tarik jadwal ini dari website? Calon peserta tidak lagi dapat melihat atau memesan jadwal ini.");
        if (!confirmed) return;
        const { error: scheduleError } = await supabase.from("trip_schedules").update({ status: "draft" }).eq("id", schedule.id);
        if (scheduleError) throw scheduleError;

        const { data: remaining, error: remainingError } = await supabase
          .from("trip_schedules").select("id").eq("trip_product_id", product.id).eq("status", "published").limit(1);
        if (remainingError) throw remainingError;
        if (!remaining?.length) {
          const { error: productError } = await supabase.from("trip_products")
            .update({ publication_status: "draft" }).eq("id", product.id);
          if (productError) throw productError;
        }
        setNotice("Jadwal berhasil ditarik dari website.");
      } else {
        const missing = [];
        if (!product.programs?.name && !product.program_id) missing.push("program induk");
        if (!product.title?.trim()) missing.push("judul trip");
        if (!product.slug?.trim()) missing.push("slug trip");
        if (!(product.short_description || product.description || "").trim()) missing.push("deskripsi trip");
        if (!(product.thumbnail_image_url || product.hero_image_url)) missing.push("foto utama");
        if (!Array.isArray(product.itinerary) || !product.itinerary.length) missing.push("itinerary");
        if (!schedule.start_date || !schedule.end_date) missing.push("tanggal keberangkatan");
        if (Number(schedule.price_per_person) <= 0) missing.push("harga per peserta");
        if (Number(schedule.quota) <= 0) missing.push("kuota");
        if (!(schedule.meeting_point || product.meeting_point || "").trim()) missing.push("titik kumpul");
        if (missing.length) {
          throw new Error("Belum bisa dipublikasikan. Lengkapi: " + missing.join(", ") + ".");
        }

        const confirmed = window.confirm("Publikasikan jadwal ini ke website BABAGI sekarang?");
        if (!confirmed) return;
        const { error: productError } = await supabase.from("trip_products")
          .update({ publication_status: "published" }).eq("id", product.id);
        if (productError) throw productError;
        const { error: scheduleError } = await supabase.from("trip_schedules")
          .update({ status: "published" }).eq("id", schedule.id);
        if (scheduleError) {
          await supabase.from("trip_products").update({ publication_status: "draft" }).eq("id", product.id);
          throw scheduleError;
        }
        setNotice("Trip berhasil dipublikasikan dan siap ditampilkan di website.");
      }
      await loadData();
      onSaved?.();
    } catch (e) {
      setError(e.message || "Status publikasi gagal diperbarui.");
    } finally {
      setPublishingScheduleId(null);
    }
  }

  function updateList() { loadData(); }

  function startProgramCreate() {
    setProgramForm({ id: null, name: "", slug: "", tagline: "", description: "", program_type: "experience_family", is_flagship: false, status: "draft" });
    setError("");
  }

  function startProgramEdit(program) {
    setProgramForm({ ...program });
    setError("");
  }

  async function updateProgramStatus(program, nextStatus) {
    if (!program?.id || !["draft", "published", "archived"].includes(nextStatus)) return;
    const labels = { draft: "Draft", published: "Published", archived: "Cancel / Arsip" };
    if (!window.confirm(`Ubah status program “${program.name}” menjadi ${labels[nextStatus]}?`)) {
      await loadData();
      return;
    }
    setProgramBusy(true);
    setError("");
    try {
      if (nextStatus === "published" && program.is_flagship) {
        const { error: resetError } = await supabase.from("programs").update({ is_flagship: false }).eq("is_flagship", true).neq("id", program.id);
        if (resetError) throw resetError;
      }
      const { error: updateError } = await supabase.from("programs").update({ status: nextStatus }).eq("id", program.id);
      if (updateError) throw updateError;
      await loadData();
    } catch (err) {
      setError(err.message || "Status program gagal diperbarui.");
      await loadData();
    } finally {
      setProgramBusy(false);
    }
  }

  async function saveProgram(event) {
    event.preventDefault();
    if (!cleanText(programForm?.name) || !cleanText(programForm?.slug)) {
      setError("Nama dan slug program wajib diisi.");
      return;
    }
    setProgramBusy(true);
    setError("");
    try {
      const payload = {
        name: cleanText(programForm.name),
        slug: slugify(programForm.slug),
        tagline: cleanText(programForm.tagline) || null,
        description: cleanText(programForm.description) || null,
        program_type: programForm.program_type,
        is_flagship: Boolean(programForm.is_flagship),
        status: programForm.status
      };
      if (payload.is_flagship) {
        const { error: resetError } = await supabase.from("programs").update({ is_flagship: false }).eq("is_flagship", true);
        if (resetError) throw resetError;
      }
      const query = programForm.id
        ? supabase.from("programs").update(payload).eq("id", programForm.id)
        : supabase.from("programs").insert(payload);
      const { error: saveError } = await query;
      if (saveError) throw saveError;
      setProgramForm(null);
      await loadData();
    } catch (err) {
      setError(err.message || "Program gagal disimpan.");
    } finally {
      setProgramBusy(false);
    }
  }


  const now = new Date();
  const todayKey = [now.getFullYear(),String(now.getMonth()+1).padStart(2,"0"),String(now.getDate()).padStart(2,"0")].join("-");
  const [calendarMonth,setCalendarMonth] = useState(() => new Date(now.getFullYear(),now.getMonth(),1));
  const [selectedCalendarDate,setSelectedCalendarDate] = useState(todayKey);
  const monthStart = new Date(calendarMonth.getFullYear(),calendarMonth.getMonth(),1);
  const monthDays = new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()+1,0).getDate();
  const scheduleCoversDate = (item,key) => Boolean(item.start_date && item.start_date<=key && (item.end_date || item.start_date)>=key);
  const upcomingSchedules = [...scheduleRows].filter(x=>x.start_date && x.start_date>=todayKey && !["cancelled","completed"].includes(x.status)).sort((a,b)=>a.start_date.localeCompare(b.start_date));
  const publishedUpcomingCount = upcomingSchedules.filter(x=>x.status==="published").length;
  const draftUpcomingCount = upcomingSchedules.filter(x=>x.status==="draft").length;
  const pastUnclosedSchedules = scheduleRows.filter(x=>x.end_date && x.end_date<todayKey && !["cancelled","completed"].includes(x.status));
  const scheduleProduct = item => products.find(p=>p.id===item.trip_product_id);
  const calendarSchedules = scheduleRows.filter(x=>scheduleCoversDate(x,selectedCalendarDate));
  const calendarTripDates = new Set(Array.from({length:monthDays},(_,i)=>[calendarMonth.getFullYear(),String(calendarMonth.getMonth()+1).padStart(2,"0"),String(i+1).padStart(2,"0")].join("-")).filter(key=>scheduleRows.some(x=>scheduleCoversDate(x,key))));

  if (selectedSchedule) return <TripDetailDashboard schedule={selectedSchedule} product={scheduleProduct(selectedSchedule)} onBack={()=>setSelectedSchedule(null)} onEdit={p=>{setSelectedSchedule(null);if(p)editProduct(p);}} />;

  if (listMode) return <div className="admin-content new-trip-cms nt-management-dashboard">
    <div className="nt-management-toolbar">
      <p>Kelola program, produk trip, dan jadwal keberangkatan dari satu ruang kerja.</p>
      <div className="nt-management-actions">
        <button type="button" className="admin-action" onClick={updateList} disabled={listLoading}><RefreshCw size={15}/> Refresh</button>
        <button type="button" className="admin-action nt-create-program" onClick={()=>{setManagementTab("programs");startProgramCreate();}}><Plus size={15}/> Tambah Program</button>
        <button type="button" className="admin-primary compact" onClick={resetForm}><Plus size={16}/> Buat Trip</button>
      </div>
    </div>
    {error && <div className="admin-alert">{error}</div>}
    {hasRecovery && <div className="admin-notice nt-recovery-banner"><span>Ada isian New Trip yang belum disimpan dari sesi sebelumnya.</span><button type="button" className="admin-action" onClick={()=>{setListMode(false);setNotice("Isian sebelumnya dipulihkan. Periksa kembali sebelum menyimpan.");}}>Pulihkan isian</button></div>}
    <div className="nt-management-layout">
      <div className="nt-management-main">
        <div className="nt-dashboard-stats">
          <div className="nt-dashboard-stat"><span>Total Program</span><strong>{programs.length}</strong><small>Program BABAGI</small></div>
          <div className="nt-dashboard-stat"><span>Total Produk Trip</span><strong>{products.length}</strong><small>Open Trip & Private Trip</small></div>
          <div className="nt-dashboard-stat"><span>Trip Published</span><strong>{products.filter(p=>p.publication_status==="published").length}</strong><small>Tampil di website</small></div>
          <div className="nt-dashboard-stat"><span>Jadwal Mendatang</span><strong>{upcomingSchedules.length}</strong><small>{publishedUpcomingCount} tayang · {draftUpcomingCount} draft</small></div>
        </div>
        <div className="nt-management-tabs" role="tablist" aria-label="Area manajemen trip">
          <button type="button" className={managementTab==="schedules"?"active":""} onClick={()=>setManagementTab("schedules")}>Jadwal Trip</button>
          <button type="button" className={managementTab==="products"?"active":""} onClick={()=>setManagementTab("products")}>Produk Trip</button>
          <button type="button" className={managementTab==="programs"?"active":""} onClick={()=>setManagementTab("programs")}>Program BABAGI</button>
        </div>
        {managementTab==="schedules" && (
        <section className="nt-management-section nt-schedules-panel">
          <div className="nt-dashboard-section-head"><div><span className="nt-section-eyebrow">DEPARTURE SCHEDULES</span><h3 className="nt-list-section-title">Jadwal Keberangkatan</h3><p>Jadwal terhubung maupun jadwal lama tetap dipertahankan.</p></div><span className="nt-dashboard-count">{scheduleRows.length} jadwal</span></div>
          <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Trip</th><th>Tanggal</th><th>Harga / Peserta</th><th>Kuota</th><th>Status</th><th>Aksi</th></tr></thead><tbody>
            {scheduleRows.map(x=><tr key={x.id}><td><strong>{x.title || scheduleProduct(x)?.title || "Trip lama"}</strong></td><td>{x.start_date || "—"}{x.end_date?" – "+x.end_date:""}{x.end_date && x.end_date<todayKey && !["cancelled","completed"].includes(x.status) && <small className="nt-schedule-date-warning">Tanggal lewat · periksa status</small>}</td><td>Rp {money(x.price_per_person)}</td><td>{x.quota ?? "—"}</td><td><span className="admin-status">{x.status || "draft"}</span></td><td><div className="nt-schedule-actions"><button className="admin-action" onClick={()=>setSelectedSchedule(x)}>Detail</button> {scheduleProduct(x) && <><button className="admin-action" onClick={()=>editProduct(scheduleProduct(x))} disabled={busy || Boolean(publishingScheduleId)}>Edit</button><button type="button" className={x.status==="published"?"admin-action danger":"admin-primary compact"} onClick={()=>toggleSchedulePublication(x)} disabled={Boolean(publishingScheduleId)} title={x.status==="published"?"Tarik jadwal dari website":"Publikasikan jadwal ke website"}>{publishingScheduleId===x.id?"Memproses…":x.status==="published"?"Tarik":"Publikasikan"}</button></>}</div></td></tr>)}
            {!scheduleRows.length && <tr><td colSpan="6" className="admin-empty">Belum ada jadwal keberangkatan.</td></tr>}
          </tbody></table></div>
        </section>
        )}
        {managementTab==="products" && (
        <section className="nt-management-section nt-products-panel">
          <div className="nt-dashboard-section-head"><div><span className="nt-section-eyebrow">TRIP COLLECTION</span><h3 className="nt-list-section-title">Produk Trip</h3><p>Produk dan pengalaman yang dikelola BABAGI.</p></div><span className="nt-dashboard-count">{products.length} produk</span></div>
          {listLoading ? <p>Memuat produk trip…</p> : <div className="nt-product-cards">{products.map(p=><article className="nt-product-card" key={p.id}>
            <div className="nt-product-image">{p.thumbnail_image_url || p.hero_image_url ? <img src={p.thumbnail_image_url || p.hero_image_url} alt={p.title}/> : <div><span>Foto trip belum tersedia</span></div>}<span className={"admin-status status-"+p.publication_status}>{p.publication_status==="published"?"Tayang":"Draft"}</span></div>
            <div className="nt-product-info"><small>{p.programs?.name || (p.trip_type==="private_trip"?"Private Trip":"Open Trip")}</small><strong>{p.title}</strong><div><span>{p.trip_type==="private_trip"?"Private Trip":"Open Trip"}</span><button className="admin-action" onClick={()=>editProduct(p)} disabled={busy}>{p.publication_status==="draft"?"Edit":"Lihat"}</button></div></div>
          </article>)}</div>}
        </section>
        )}
        {managementTab==="programs" && (
        <section className="nt-management-section nt-program-panel">
          <div className="nt-dashboard-section-head"><div><span className="nt-section-eyebrow">EXPERIENCE PROGRAMS</span><h3 className="nt-list-section-title">Program BABAGI</h3><p>Program induk untuk setiap pengalaman perjalanan.</p></div><button className="admin-primary compact" onClick={startProgramCreate}><Plus size={15}/> Tambah Program</button></div>
          {programForm && <form className="admin-editor nt-program-editor" onSubmit={saveProgram}>
            <div className="admin-editor-head"><h3>{programForm.id ? "Edit Program" : "Program Baru"}</h3><button type="button" className="admin-action" onClick={()=>setProgramForm(null)}>Tutup</button></div>
            <div className="nt-grid">
              <label className="nt-field">Nama Program<input value={programForm.name} onChange={e=>setProgramForm(p=>({...p,name:e.target.value,slug:p.id?p.slug:slugify(e.target.value)}))} required/></label>
              <label className="nt-field">Slug Program<input value={programForm.slug} onChange={e=>setProgramForm(p=>({...p,slug:slugify(e.target.value)}))} required/></label>
              <label className="nt-field">Tagline<input value={programForm.tagline || ""} onChange={e=>setProgramForm(p=>({...p,tagline:e.target.value}))}/></label>
              <label className="nt-field">Tipe Program<select value={programForm.program_type} onChange={e=>setProgramForm(p=>({...p,program_type:e.target.value}))}><option value="experience_family">Experience Family</option><option value="open_trip">Open Trip</option><option value="private_trip">Private Trip</option><option value="other">Lainnya</option></select></label>
              <label className="nt-field nt-wide">Deskripsi<textarea rows="3" value={programForm.description || ""} onChange={e=>setProgramForm(p=>({...p,description:e.target.value}))}/></label>
              <label className="nt-field">Status publikasi<select value={programForm.status} onChange={e=>setProgramForm(p=>({...p,status:e.target.value}))}><option value="draft">Draft — belum ditayangkan</option><option value="published">Published — tayang</option><option value="archived">Cancel — arsip</option></select><small>Pilih Published untuk menayangkan program. Setelah itu klik tombol Publikasikan Program di bawah.</small></label>
              <label className="nt-field nt-checkbox"><input type="checkbox" checked={Boolean(programForm.is_flagship)} onChange={e=>setProgramForm(p=>({...p,is_flagship:e.target.checked}))}/> Program utama (Flagship)</label>
            </div>
            <div className="nt-form-actions nt-program-actions"><button type="button" className="admin-action" onClick={()=>setProgramForm(null)}>Batal</button><button type="submit" className="admin-primary compact" disabled={programBusy}>{programBusy?"Memproses…":programForm.status==="published"?"Publikasikan Program":programForm.status==="archived"?"Simpan sebagai Cancel":"Simpan Draft"}</button></div>
          </form>}
          <div className="nt-program-grid">{programs.map(p=><article className="nt-program-card" key={p.id}><div><strong>{p.name}</strong><small>{p.tagline || "Experience Program"}</small></div><span className={"admin-status status-"+p.status}>{p.status==="published"?"Tayang":p.status==="archived"?"Dibatalkan":"Draft"}</span><button className="admin-action" onClick={()=>startProgramEdit(p)}>Edit</button><label className="nt-program-status-control"><span>Ubah status</span><select aria-label={"Status program "+p.name} value={p.status} disabled={programBusy} onChange={e=>updateProgramStatus(p,e.target.value)}><option value="archived">Cancel</option><option value="draft">Draft</option><option value="published">Published</option></select></label></article>)}</div>
        </section>
        )}
      </div>
      <aside className="nt-management-aside">
        <section className="nt-management-widget nt-calendar-widget">
          <div className="nt-widget-heading"><span>TRIP CALENDAR</span><h3>Kalender perjalanan</h3></div>
          <div className="nt-calendar-month"><button type="button" aria-label="Bulan sebelumnya" onClick={()=>setCalendarMonth(m=>new Date(m.getFullYear(),m.getMonth()-1,1))}>‹</button><strong>{calendarMonth.toLocaleDateString("id-ID",{month:"long",year:"numeric"})}</strong><button type="button" aria-label="Bulan berikutnya" onClick={()=>setCalendarMonth(m=>new Date(m.getFullYear(),m.getMonth()+1,1))}>›</button></div>
          <div className="nt-calendar-grid">{["Min","Sen","Sel","Rab","Kam","Jum","Sab"].map(d=><span key={d}>{d}</span>)}
            {Array.from({length:monthStart.getDay()},(_,i)=><i key={"blank"+i}/>)}
            {Array.from({length:monthDays},(_,i)=>{const key=calendarMonth.getFullYear()+"-"+String(calendarMonth.getMonth()+1).padStart(2,"0")+"-"+String(i+1).padStart(2,"0");const active=calendarTripDates.has(key);return <button type="button" key={key} className={(key===selectedCalendarDate?"selected ":"")+(key===todayKey?"today ":"")+(active?"has-trip":"")} onClick={()=>setSelectedCalendarDate(key)}>{i+1}{active&&<i/>}</button>;})}
          </div>
          <div className="nt-calendar-detail"><strong>{new Date(selectedCalendarDate+"T00:00:00").toLocaleDateString("id-ID",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</strong>{calendarSchedules.length?calendarSchedules.map(x=><div key={x.id}><b>{x.title || scheduleProduct(x)?.title || "Trip"}</b><small>{x.status==="published"?"Tayang":x.status==="draft"?"Draft":x.status || "draft"}{x.end_date && x.end_date<todayKey?" · Tanggal lewat":""}</small></div>):<small>Tidak ada jadwal pada tanggal ini.</small>}</div>
          <div className="nt-calendar-legend"><span><i className="published"/> Tayang</span><span><i className="draft"/> Draft / lainnya</span></div><button className="nt-calendar-today" type="button" onClick={()=>{const current=new Date();setCalendarMonth(new Date(current.getFullYear(),current.getMonth(),1));setSelectedCalendarDate(todayKey);}}>Kembali ke hari ini</button>
        </section>
        <section className="nt-management-widget nt-upcoming-widget">
          <div className="nt-widget-heading"><span>UPCOMING</span><h3>Trip mendatang</h3></div>
          {upcomingSchedules.slice(0,5).map(x=>{const p=scheduleProduct(x);return <article className="nt-upcoming-card" key={x.id}><div className="nt-upcoming-image">{x.thumbnail_image_url || p?.thumbnail_image_url || p?.hero_image_url ? <img src={x.thumbnail_image_url || p?.thumbnail_image_url || p?.hero_image_url} alt={x.title || p?.title}/> : <span>Trip</span>}</div><div><small>{x.start_date}{x.end_date && x.end_date!==x.start_date?" – "+x.end_date:""}</small><strong>{x.title || p?.title || "Trip"}</strong><em>{x.status==="published"?"Tayang":x.status==="draft"?"Draft":x.status || "Draft"}</em></div></article>;})}
          {!upcomingSchedules.length&&<p className="nt-widget-empty">Belum ada trip mendatang.</p>}{pastUnclosedSchedules.length>0&&<p className="nt-widget-warning">{pastUnclosedSchedules.length} jadwal sudah lewat dan masih berstatus aktif. Periksa lalu tutup jadwal yang selesai.</p>}
        </section>
      </aside>
    </div>
    <p className="admin-hint">Semua pembuatan dan pengeditan trip dilakukan di halaman ini. Data jadwal lama tetap ditampilkan dan dipertahankan.</p>
  </div>;

  const field = (label, key, type = "text", required = false, hint = "") => <label className="nt-field">{label}{hint && <small>{hint}</small>}{type === "textarea" ? <textarea rows="4" value={form[key] || ""} onChange={e=>update(key,e.target.value)} required={required}/> : <input type={type} value={form[key] ?? ""} onChange={e=>update(key,e.target.value)} required={required}/>}</label>;
  const imageField = (label, key, required = false) => <div className="nt-field"><label>{label}{required && <span> · Wajib</span>}</label>{form[key] && <img className="nt-image-preview" src={form[key]} alt={label}/>}<input type="url" placeholder="URL gambar" value={form[key] || ""} onChange={e=>update(key,e.target.value)} required={required}/><label className="nt-upload"><UploadCloud size={16}/>{uploading===key?"Mengunggah…":"Pilih & unggah foto"}<input type="file" accept="image/*" onChange={e=>uploadImage(e.target.files?.[0],key)} disabled={Boolean(uploading)||busy}/></label></div>;
  const sectionContent = {
    identity: <div className="nt-grid">
      <label className="nt-field">Jenis Trip<select value={form.trip_type} onChange={e=>update("trip_type",e.target.value)}><option value="open_trip">Open Trip</option><option value="private_trip">Private Trip</option></select></label>
      <label className="nt-field">Program Induk<select value={form.program_id} onChange={e=>update("program_id",e.target.value)} required><option value="">Pilih program BABAGI</option>{programs.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label className="nt-field">Judul Trip<input value={form.title} onChange={e=>{const title=e.target.value;setForm(current=>({...current,title,slug:slugTouched?current.slug:slugify(title)}));}} required/><small>Judul yang tampil pada katalog dan halaman detail.</small></label>
      <label className="nt-field">Slug / URL Trip<input value={form.slug} onChange={e=>{setSlugTouched(true);update("slug",slugify(e.target.value));}} required/><small>URL dibuat otomatis dari judul. Jika diubah manual, judul tidak akan menimpanya.</small></label>
      {form.trip_type === "open_trip" && field("Meeting Point Utama","meeting_point","text",false,"Wajib dipenuhi sebelum Open Trip dipublikasikan.")}
    </div>,
    schedule: <div className="nt-schedules">{form.schedules.map((s,index)=><div className="nt-schedule-card" key={s.id || index}>
      <div className="nt-schedule-head"><strong>Jadwal {index+1}</strong>{form.schedules.length>1 && <button type="button" className="admin-action danger" onClick={()=>removeSchedule(index)}><Trash2 size={14}/> Hapus jadwal</button>}</div>
      <div className="nt-grid">
        <label className="nt-field">Tanggal Mulai<input type="date" value={s.start_date} onChange={e=>updateSchedule(index,"start_date",e.target.value)}/></label>
        <label className="nt-field">Tanggal Selesai<input type="date" value={s.end_date} min={s.start_date || undefined} onChange={e=>updateSchedule(index,"end_date",e.target.value)}/></label>
        <label className="nt-field">Durasi<input value={s.duration_label} placeholder="Contoh: 2 Hari 1 Malam" onChange={e=>updateSchedule(index,"duration_label",e.target.value)}/></label>
        <label className="nt-field">Meeting Point Jadwal<input value={s.meeting_point} placeholder="Kosongkan untuk memakai meeting point utama" onChange={e=>updateSchedule(index,"meeting_point",e.target.value)}/></label>
      </div>
    </div>)}<button type="button" className="admin-action" onClick={addSchedule}><Plus size={15}/> Tambah jadwal keberangkatan</button></div>,
    price: <div className="nt-schedules">{form.schedules.map((s,index)=><div className="nt-schedule-card" key={s.id || index}><strong>Harga & Booking · Jadwal {index+1}</strong><div className="nt-grid">
      <label className="nt-field">Model Harga<select value={s.price_unit} onChange={e=>updateSchedule(index,"price_unit",e.target.value)}><option value="per_person">Per peserta</option><option value="per_group">Per grup / paket</option></select></label>
      <label className="nt-field">Harga (IDR)<input type="text" inputMode="numeric" value={money(s.price_per_person)} placeholder="Contoh: 777.000" onChange={e=>updateSchedule(index,"price_per_person",parseMoney(e.target.value))}/></label>
      <label className="nt-field">Booking Fee (IDR)<input type="text" inputMode="numeric" value={money(s.booking_fee_per_person)} placeholder="Contoh: 100.000" onChange={e=>updateSchedule(index,"booking_fee_per_person",parseMoney(e.target.value))}/></label>
      <label className="nt-field">Kuota peserta / grup<input type="number" min="0" value={s.quota} onChange={e=>updateSchedule(index,"quota",Number(e.target.value))}/></label>
      <label className="nt-field">Status Keberangkatan<select value={s.departure_status} onChange={e=>updateSchedule(index,"departure_status",e.target.value)}><option value="not_confirmed">Belum dikonfirmasi</option><option value="confirmed">Dikonfirmasi</option><option value="cancelled">Dibatalkan</option></select></label>
      <label className="nt-field">Seat Hold (menit)<input type="number" min="1" max="10080" value={s.booking_hold_minutes} onChange={e=>updateSchedule(index,"booking_hold_minutes",Number(e.target.value))}/></label>
      <label className="nt-field">Batas Booking (H-berapa hari)<input type="number" min="0" max="30" value={s.booking_cutoff_days} onChange={e=>updateSchedule(index,"booking_cutoff_days",Number(e.target.value))}/></label>
      <label className="nt-field">Jam Tutup Booking<input type="time" value={s.booking_cutoff_time} onChange={e=>updateSchedule(index,"booking_cutoff_time",e.target.value)}/></label>
    </div></div>)}</div>,
    description: <div className="nt-grid">
      {field("Deskripsi Singkat","short_description","textarea",false,"Ringkasan untuk kartu katalog trip.")}
      {field("Deskripsi Lengkap","description","textarea",false,"Cerita dan gambaran lengkap pengalaman trip.")}
      {imageField("Thumbnail Katalog","thumbnail_image_url",true)}
      {imageField("Hero Halaman Detail","hero_image_url")}
      <div className="nt-field nt-gallery"><label>Galeri Foto</label><div className="nt-gallery-grid">{form.gallery.map((url,index)=><div key={url+index}><img src={url} alt={`Galeri ${index+1}`}/><button type="button" onClick={()=>update("gallery",form.gallery.filter((_,i)=>i!==index))}>Hapus</button></div>)}</div><label className="nt-upload"><UploadCloud size={16}/>{uploading==="gallery"?"Mengunggah…":"Tambah foto galeri"}<input type="file" accept="image/*" onChange={e=>uploadImage(e.target.files?.[0],"gallery")} disabled={Boolean(uploading)||busy}/></label></div>
    </div>,
    experience: <div className="nt-grid">
      <label className="nt-field nt-wide">Highlights <small>Satu poin per baris.</small><textarea rows="4" value={form.highlights.join("\n")} onChange={e=>update("highlights",parseLines(e.target.value))}/></label>
      <label className="nt-field nt-wide">Itinerary <small>Satu agenda per baris. Format: Hari / Waktu | Judul agenda | Deskripsi singkat.</small><textarea rows="7" value={form.itinerary.map(x=>[x.day||"",x.title||"",x.description||""].join(" | ")).join("\n")} onChange={e=>update("itinerary",parseLines(e.target.value).map(line=>{const [day="",title="",description=""]=line.split("|").map(x=>x.trim());return {day,title,description};}))}/></label>
      <label className="nt-field">Termasuk <small>Satu item per baris.</small><textarea rows="5" value={form.inclusions.join("\n")} onChange={e=>update("inclusions",parseLines(e.target.value))}/></label>
      <label className="nt-field">Tidak Termasuk <small>Satu item per baris.</small><textarea rows="5" value={form.exclusions.join("\n")} onChange={e=>update("exclusions",parseLines(e.target.value))}/></label>
    </div>,
    seo: <div className="nt-grid">
      {field("SEO Title","seo_title","text",false,"Opsional. Kosongkan untuk memakai judul trip.")}
      {field("SEO Description","seo_description","textarea",false,"Opsional.")}
      <div className="nt-publish-note"><strong>Status penyimpanan: DRAFT</strong><p>Simpan Draft menyimpan perubahan tanpa menayangkan konten. Untuk menayangkan trip, buka Daftar Trip lalu gunakan aksi publikasi pada jadwal yang sudah memenuhi seluruh persyaratan. Periksa kembali tampilan publik setelah publikasi.</p></div>
    </div>
  };

  return <div className="admin-content new-trip-cms">
    <div className="admin-content-head"><div><h2>{form.id ? "Edit New Trip" : "New Trip"}</h2><p>Enam bagian pengelolaan trip BABAGI. Data tersimpan sebagai Draft.</p></div><button type="button" className="admin-action" onClick={()=>{setListMode(true);setError("");setNotice("");loadData();}}>Daftar Trip</button></div>
    {error && <div className="admin-alert">{error}</div>}{notice && <div className="admin-notice">{notice}</div>}
    <form onSubmit={saveDraft}>
      <div className="nt-form-meta"><span className="admin-status">DRAFT</span><span>{form.id ? "Trip tersimpan · perubahan belum dipublikasikan" : "Trip baru · belum disimpan"}</span></div>
      {sections.map(([key,number,title,description])=><section className="nt-section" key={key}>
        <button type="button" className="nt-section-toggle" onClick={()=>setExpanded(expanded===key?"":key)}>
          <span className="nt-section-number">{number}</span><span className="nt-section-copy"><strong>{title}</strong><small>{description}</small></span>
          <span className={completion[key]?"nt-complete":"nt-incomplete"}>{completion[key]?"Lengkap":"Belum lengkap"}</span>{expanded===key?<ChevronUp size={18}/>:<ChevronDown size={18}/>}
        </button>
        {expanded===key && <div className="nt-section-body">{sectionContent[key]}</div>}
      </section>)}
      <div className="nt-form-actions"><button type="button" className="admin-action" onClick={()=>{setListMode(true);loadData();}}>Batal</button><button type="submit" className="admin-primary" disabled={busy||Boolean(uploading)}><Save size={16}/>{busy?"Menyimpan…":"Simpan Draft"}</button></div>
    </form>
  </div>;
}
