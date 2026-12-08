import React, { useEffect, useState } from "react";
import { supabase, isSupabaseConfigured } from "./lib/supabase";
import { LogIn, LogOut, LayoutDashboard, CalendarDays, BookOpen, Layers, RefreshCw, Plus, X, ShieldCheck, UploadCloud, Users, CreditCard, ClipboardList, UserCog, CarFront, Globe, Menu, ChevronDown, Route, Truck, Wrench, Handshake, ClipboardCheck, History, Wallet, BarChart3 } from "lucide-react";
import "./admin.css";
import "./admin-typography.css";
import NewTripCMS from "./NewTripCMS";

const sections = [
  { id: "overview", label: "Ringkasan", icon: LayoutDashboard },
  { id: "jalur", label: "Dashboard Transportasi", icon: Route },
  { id: "website", label: "Konten Website", icon: LayoutDashboard },
  { id: "trips", label: "Manajemen Trip", icon: CalendarDays },
  { id: "articles", label: "Journal", icon: BookOpen },
  { id: "bookings", label: "Booking & Peserta", icon: ClipboardList },
  { id: "jalur", label: "JALUR BABAGI", icon: CarFront },
  { id: "rent", label: "Katalog Armada", icon: Truck },
  { id: "team", label: "Pengguna & Role", icon: UserCog, roles: ["admin"] },
];


const navGroups = [
  { id: "home", label: "UTAMA", items: ["overview"] },
  { id: "journey", label: "PERJALANAN", items: ["trips", "bookings"] },
  { id: "jalur", label: "JALUR BABAGI", items: ["jalur", "rent"] },
  { id: "content", label: "KONTEN", items: ["website", "articles"] },
  { id: "system", label: "SISTEM", items: ["team"] },
];

const emptyForms = {
  programs: { slug: "", name: "", tagline: "", description: "", program_type: "experience_family", is_flagship: false, status: "draft" },
  trips: { slug: "", title: "", start_date: "", end_date: "", meeting_point: "", duration_label: "", price_per_person: 0, booking_fee_per_person: 0, quota: 15, status: "draft", short_description: "", cover_image_url: "", thumbnail_image_url: "", hero_image_url: "", itinerary_text: "", inclusions_text: "", exclusions_text: "" },
  articles: { slug: "", title: "", excerpt: "", body_markdown: "", cover_image_url: "", category: "", status: "draft", seo_title: "", seo_description: "" },
  rent: { region: "Bandung", vehicle_name: "", capacity: 4, price_per_day: 0, min_days: 1, inclusions: "Mobil, driver, BBM, parkir, dan tol dalam kota", image_url: "", is_active: true },
  website: { page: "home", content_key: "", label: "", content: "", image_url: "", status: "published" },
  team: { full_name: "", role: "editor" },
};

const formatIDR = value => new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(Number(value || 0));
const dateKey = date => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
const parseLocalDate = value => value ? new Date(`${value}T00:00:00`) : null;
const formatShortDate = value => { const date=parseLocalDate(value); return date ? date.toLocaleDateString("id-ID",{day:"numeric",month:"short"}) : "Tanggal belum diatur"; };

const resources = {
  programs: { table: "programs", title: "Program", columns: ["name", "program_type", "status"], label: "name" },
  trips: { table: "trip_schedules", title: "Jadwal Trip", columns: ["title", "start_date", "end_date", "price_per_person", "booking_fee_per_person", "quota", "status"], label: "title" },
  articles: { table: "articles", title: "Journal", columns: ["title", "category", "status"], label: "title" },
  rent: { table: "rent_vehicles", title: "JALUR BABAGI", columns: ["region", "vehicle_name", "capacity", "price_per_day", "min_days", "image_url", "is_active"], label: "vehicle_name" },
  website: { table: "site_content", title: "Konten Website", columns: ["page", "label", "content_key", "status"], label: "label" },
  bookings: { table: "bookings", title: "Booking & Peserta", columns: ["booking_code", "booker_name", "participant_count", "booking_status", "payment_status"], label: "booking_code" },
  team: { table: "profiles", title: "Pengguna & Role", columns: ["full_name", "role", "account_status"], label: "full_name" },
};

export default function Admin({ onExit }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [newUser, setNewUser] = useState({ full_name: "", email: "", password: "", role_key: "editor" });
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [authMode, setAuthMode] = useState("signin");
  const [roleChoices, setRoleChoices] = useState({});
  const [cmsRoles, setCmsRoles] = useState([]);
  const [cmsPermissions, setCmsPermissions] = useState([]);
  const [rolePermissionRows, setRolePermissionRows] = useState([]);
  const [selectedRoleId, setSelectedRoleId] = useState("");
  const [newRole, setNewRole] = useState({ role_key: "", role_name: "", description: "", parent_role_id: "", hierarchy_level: 20 });
  const [section, setSection] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [expandedNavGroups, setExpandedNavGroups] = useState({ overview: true, trip: true, reservation: true, content: true, operations: true, jalur: true, system: true });
  const [sectionHistory, setSectionHistory] = useState([]);
  const [rows, setRows] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [form, setForm] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [uploadingCover, setUploadingCover] = useState(false);
  const [activeBooking, setActiveBooking] = useState(null);
  const [bookingParticipants, setBookingParticipants] = useState([]);
  const [bookingPayments, setBookingPayments] = useState([]);
  const [detailBusy, setDetailBusy] = useState(false);
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [paymentForm, setPaymentForm] = useState({ payment_type: "booking_fee", payment_method: "bank_transfer", amount: "", reference_number: "" });
  const [dashboard, setDashboard] = useState({ programs: 0, trips: 0, articles: 0, bookings: 0, pending: 0, participants: 0, paid: 0, recentBookings: [], featuredTrips: [], featuredPrograms: [], featuredArticles: [] });
  const [calendarMonth, setCalendarMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(() => dateKey(new Date()));
  const [dashboardTripDetail, setDashboardTripDetail] = useState(null);
  const [dashboardTripTeam, setDashboardTripTeam] = useState([]);
  const [dashboardTripTeamLoading, setDashboardTripTeamLoading] = useState(false);

  useEffect(() => {
    let alive = true;
    async function loadDashboardTripTeam() {
      if (!dashboardTripDetail?.id) { setDashboardTripTeam([]); return; }
      setDashboardTripTeamLoading(true);
      const [assignments, members] = await Promise.all([
        supabase.from("cms_trip_assignments").select("id,profile_id,assignment_role").eq("trip_schedule_id", dashboardTripDetail.id),
        supabase.rpc("list_trip_assignable_members")
      ]);
      if (!alive) return;
      if (assignments.error) {
        setDashboardTripTeam([]);
      } else {
        const memberMap = new Map((members.data || []).map(member => [member.profile_id, member.full_name]));
        setDashboardTripTeam((assignments.data || []).map(item => ({
          ...item,
          full_name: memberMap.get(item.profile_id) || "Anggota tim"
        })));
      }
      setDashboardTripTeamLoading(false);
    }
    loadDashboardTripTeam();
    return () => { alive = false; };
  }, [dashboardTripDetail?.id]);
  const [bookingSearch, setBookingSearch] = useState("");
  const [bookingStatusFilter, setBookingStatusFilter] = useState("all");
  const [teamStatusFilter, setTeamStatusFilter] = useState("all");
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [tripAssignments, setTripAssignments] = useState([]);
  const [assignableMembers, setAssignableMembers] = useState([]);
  const [assignmentMemberId, setAssignmentMemberId] = useState("");
  const [assignmentBusy, setAssignmentBusy] = useState(false);
  const [tripOpsTab,setTripOpsTab]=useState("overview");
  const [tripOpsStatus,setTripOpsStatus]=useState("persiapan");
  const [tripChecklist,setTripChecklist]=useState([]);
  const [tripManifest,setTripManifest]=useState([]);
  const [tripBookings,setTripBookings]=useState([]);
  const [tripPayments,setTripPayments]=useState([]);
  const [tripNotes,setTripNotes]=useState([]);
  const [tripNoteText,setTripNoteText]=useState("");
  const [tripReportForm,setTripReportForm]=useState({actual_participant_count:0,summary:"",highlights:"",issues:"",recommendations:"",vendor_evaluation:""});
  const [tripOpsBusy,setTripOpsBusy]=useState(false);

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setProfile(null);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let active = true;
    async function loadProfile() {
      if (!session?.user) { setProfile(null); return; }
      const { data, error: profileError } = await supabase
        .from("profiles").select("id,full_name,role,account_status,primary_role_id").eq("id", session.user.id).maybeSingle();
      if (!active) return;
      if (profileError) setError(profileError.message);
      setProfile(data || null);
      if (data && data.account_status === "pending") setError("PENDING_APPROVAL");
      else if (data && ["rejected", "suspended"].includes(data.account_status)) setError(data.account_status === "rejected" ? "Pendaftaran akun belum disetujui." : "Akun CMS ini sedang dinonaktifkan.");
      else if (data && !["admin", "editor", "operator_trip"].includes(data.role)) setError("Akun ini belum memiliki akses CMS.");
    }
    loadProfile();
    return () => { active = false; };
  }, [session]);

  function navigateSection(target) {
    setSidebarOpen(false);
    if (!target || target === section) return;
    setSectionHistory(history => [...history, section]);
    setSection(target);
    setShowForm(false);
    setSelectedTrip(null);
    setError("");
    setNotice("");
  }

  function goBack() {
    const previous = sectionHistory[sectionHistory.length - 1] || "overview";
    setSectionHistory(history => history.slice(0, -1));
    setSection(previous);
    setShowForm(false);
    setSelectedTrip(null);
    setError("");
    setNotice("");
  }

  async function loadRows(target = section) {
    if (!session || !profile || (target === "team" ? profile.role !== "admin" : !["admin", "editor", "operator_trip"].includes(profile.role))) return;
    setBusy(true); setError("");
    try {
      const { data: programData, error: programError } = await supabase.from("programs").select("id,name,slug,status").order("created_at", { ascending: false });
      if (programError) throw programError;
      setPrograms(programData || []);
      if (target === "overview") {
        const results = await Promise.all([
          supabase.from("trip_schedules").select("id", { count: "exact", head: true }),
          supabase.from("articles").select("id", { count: "exact", head: true }),
          supabase.from("bookings").select("id", { count: "exact", head: true }),
          profile.role === "admin" ? supabase.from("profiles").select("id", { count: "exact", head: true }).eq("account_status", "pending") : Promise.resolve({ count: 0, data: [], error: null }),
          supabase.from("participants").select("id", { count: "exact", head: true }),
          supabase.from("payments").select("amount").not("verified_at", "is", null),
          supabase.from("bookings").select("id,booking_code,booker_name,total_amount,booking_status,created_at,trip_schedules(title)").order("created_at", { ascending: false }).limit(5),
          supabase.from("trip_schedules").select("*").order("start_date", { ascending: true }).limit(4),
          supabase.from("programs").select("id,name,slug,tagline,status,program_type,is_flagship").order("created_at", { ascending: false }).limit(4),
          supabase.from("articles").select("id,title,slug,excerpt,status,cover_image_url,category,created_at").order("created_at", { ascending: false }).limit(4)
        ]);
        setDashboard({
          programs: programData?.length || 0,
          trips: results[0].error ? 0 : results[0].count || 0,
          articles: results[1].error ? 0 : results[1].count || 0,
          bookings: results[2].error ? 0 : results[2].count || 0,
          pending: results[3].error ? 0 : results[3].count || 0,
          participants: results[4].error ? 0 : results[4].count || 0,
          paid: results[5].error ? 0 : (results[5].data || []).reduce((sum, item) => sum + Number(item.amount || 0), 0),
          recentBookings: results[6].error ? [] : results[6].data || [],
          featuredTrips: results[7].error ? [] : results[7].data || [],
          featuredPrograms: results[8].error ? [] : results[8].data || [],
          featuredArticles: results[9].error ? [] : results[9].data || []
        });
      } else {
        const config = resources[target];
        const selection = target === "bookings" ? "*,trip_schedules(title,start_date,end_date,meeting_point,departure_status)" : "*";
        const { data, error: queryError } = await supabase.from(config.table).select(selection).order("created_at", { ascending: false });
        if (queryError) throw queryError;
        if (target === "trips") {
          const bookingRes = await supabase.from("bookings").select("trip_schedule_id,participant_count,booking_status").in("booking_status", ["pending","awaiting_booking_fee","confirmed","completed"]);
          const occupancy = {};
          if (!bookingRes.error) (bookingRes.data || []).forEach(b=>{occupancy[b.trip_schedule_id]=(occupancy[b.trip_schedule_id]||0)+Number(b.participant_count||0);});
          setRows((data || []).map(trip=>({...trip,booked_count:occupancy[trip.id]||0})));
        } else setRows(data || []);
        if (target === "team") {
          const [rolesRes, permsRes, rolePermsRes] = await Promise.all([
            supabase.from("cms_roles").select("*").order("hierarchy_level", { ascending: false }),
            supabase.from("cms_permissions").select("*").order("module_key").order("action_key"),
            supabase.from("cms_role_permissions").select("role_id,permission_id,allowed")
          ]);
          if (rolesRes.error) throw rolesRes.error;
          if (permsRes.error) throw permsRes.error;
          if (rolePermsRes.error) throw rolePermsRes.error;
          setCmsRoles(rolesRes.data || []); setCmsPermissions(permsRes.data || []); setRolePermissionRows(rolePermsRes.data || []);
          if (!selectedRoleId && rolesRes.data?.length) setSelectedRoleId(rolesRes.data[0].id);
        }
      }
    } catch (err) { setError(err.message || "Gagal memuat data."); }
    finally { setBusy(false); }
  }

  useEffect(() => { if (profile && ["admin", "editor"].includes(profile.role) && section !== "trips" && section !== "jalur" && !section.startsWith("jalur-")) loadRows(section); }, [profile, section]);

  async function openBooking(row) {
    setActiveBooking(row); setDetailBusy(true); setError("");
    try {
      const [pr, pay] = await Promise.all([
        supabase.from("participants").select("*").eq("booking_id", row.id).order("created_at", { ascending: true }),
        supabase.from("payments").select("*").eq("booking_id", row.id).order("created_at", { ascending: false })
      ]);
      if (pr.error) throw pr.error;
      if (pay.error) throw pay.error;
      setBookingParticipants(pr.data || []); setBookingPayments(pay.data || []);
      const canPayBalance = row.booking_status === "confirmed" && row.trip_schedules?.departure_status === "confirmed";
      setPaymentForm(current => ({ ...current, payment_type: canPayBalance ? "balance" : "booking_fee", amount: canPayBalance ? String(row.balance_amount || "") : String(row.booking_fee_amount || "") }));
    } catch (err) { setError(err.message || "Detail booking gagal dimuat."); }
    finally { setDetailBusy(false); }
  }


  async function recordBookingPayment(event) {
    event.preventDefault();
    if (!activeBooking || !paymentForm.amount || Number(paymentForm.amount) <= 0) return;
    setPaymentBusy(true); setError(""); setNotice("");
    try {
      const { error: paymentError } = await supabase.rpc("record_booking_payment", {
        p_booking_id: activeBooking.id,
        p_payment_type: paymentForm.payment_type,
        p_payment_method: paymentForm.payment_method,
        p_amount: Number(paymentForm.amount),
        p_paid_at: new Date().toISOString(),
        p_reference_number: paymentForm.reference_number.trim() || null,
        p_proof_url: null
      });
      if (paymentError) throw paymentError;
      setNotice("Transaksi pembayaran berhasil dicatat dan menunggu verifikasi.");
      await openBooking(activeBooking);
      await loadRows("bookings");
    } catch (err) { setError(err.message || "Pembayaran gagal dicatat."); }
    finally { setPaymentBusy(false); }
  }

  async function verifyBookingPayment(payment) {
    if (!payment?.id || payment.verified_at) return;
    if (!window.confirm("Verifikasi pembayaran sebesar Rp " + formatIDR(payment.amount) + "?")) return;
    setPaymentBusy(true); setError(""); setNotice("");
    const { error: verifyError } = await supabase.from("payments").update({ verified_at: new Date().toISOString(), verified_by: session.user.id }).eq("id", payment.id).is("verified_at", null);
    if (verifyError) setError(verifyError.message);
    else { setNotice("Pembayaran berhasil diverifikasi."); await openBooking(activeBooking); await loadRows("bookings"); }
    setPaymentBusy(false);
  }

  async function openTripTeam(trip) {
    setSelectedTrip(trip); setTripOpsTab("team"); setAssignmentBusy(true); setError(""); setNotice("");
    try {
      const [assignmentRes, membersRes] = await Promise.all([
        supabase.from("cms_trip_assignments").select("id,profile_id,assignment_role,assigned_at,notes").eq("trip_schedule_id", trip.id).order("assigned_at", { ascending: true }),
        supabase.rpc("list_trip_assignable_members")
      ]);
      if (assignmentRes.error) throw assignmentRes.error;
      if (membersRes.error) throw membersRes.error;
      setTripAssignments(assignmentRes.data || []);
      setAssignableMembers(membersRes.data || []);
      const assigned = new Set((assignmentRes.data || []).map(x=>x.profile_id));
      setAssignmentMemberId((membersRes.data || []).find(x=>!assigned.has(x.profile_id))?.profile_id || "");
      await loadTripWorkspace(trip);
    } catch (err) { setError(err.message || "Tim trip gagal dimuat. Pastikan migration 0014 sudah dijalankan."); }
    finally { setAssignmentBusy(false); }
  }

  async function loadTripWorkspace(trip) {
    setTripOpsBusy(true); setError("");
    try {
      const results = await Promise.all([
        supabase.from("trip_operations").select("*").eq("trip_schedule_id",trip.id).maybeSingle(),
        supabase.from("trip_checklist_items").select("*").eq("trip_schedule_id",trip.id).order("sort_order"),
        supabase.from("bookings").select("*").eq("trip_schedule_id",trip.id).order("created_at"),
        supabase.from("trip_leader_notes").select("*").eq("trip_schedule_id",trip.id).order("created_at",{ascending:false})
      ]);
      results.forEach(x=>{if(x.error)throw x.error;});
      setTripOpsStatus(results[0].data?.operational_status || "persiapan");
      setTripChecklist(results[1].data || []); setTripBookings(results[2].data || []); setTripNotes(results[3].data || []);
      const ids=(results[2].data||[]).map(x=>x.id);
      if(ids.length){
        const [pays,people]=await Promise.all([supabase.from("payments").select("*").in("booking_id",ids),supabase.from("participants").select("*").in("booking_id",ids)]);
        if(pays.error)throw pays.error;if(people.error)throw people.error;
        setTripPayments(pays.data||[]);setTripManifest(people.data||[]);
      } else {setTripPayments([]);setTripManifest([]);}
      const report=await supabase.from("trip_post_reports").select("*").eq("trip_schedule_id",trip.id).maybeSingle();
      if(report.error)throw report.error;
      if(report.data)setTripReportForm({actual_participant_count:report.data.actual_participant_count||0,summary:report.data.summary||"",highlights:report.data.highlights||"",issues:report.data.issues||"",recommendations:report.data.recommendations||"",vendor_evaluation:report.data.vendor_evaluation||""});
    } catch(err){setError(err.message||"Gagal memuat Trip Operations. Jalankan migration 0015.");} finally{setTripOpsBusy(false);}
  }
  async function saveTripOpsStatus(value){
    const {error:e}=await supabase.from("trip_operations").upsert({trip_schedule_id:selectedTrip.id,operational_status:value,updated_by:session.user.id,updated_at:new Date().toISOString()});
    if(e)setError(e.message);else{setTripOpsStatus(value);setNotice("Status operasional diperbarui.");}
  }
  async function saveTripChecklist(item,checked){
    const {error:e}=await supabase.from("trip_checklist_items").update({is_completed:checked,completed_by:checked?session.user.id:null,completed_at:checked?new Date().toISOString():null}).eq("id",item.id);
    if(e)setError(e.message);else setTripChecklist(old=>old.map(x=>x.id===item.id?{...x,is_completed:checked}:x));
  }
  async function saveTripNote(event){
    event.preventDefault();if(!tripNoteText.trim())return;
    const {error:e}=await supabase.from("trip_leader_notes").insert({trip_schedule_id:selectedTrip.id,author_id:session.user.id,note_type:"operasional",note_text:tripNoteText.trim()});
    if(e)setError(e.message);else{setTripNoteText("");await loadTripWorkspace(selectedTrip);setNotice("Catatan tersimpan.");}
  }
  async function saveTripReport(event){
    event.preventDefault();
    const {error:e}=await supabase.from("trip_post_reports").upsert({trip_schedule_id:selectedTrip.id,author_id:session.user.id,...tripReportForm,actual_participant_count:Number(tripReportForm.actual_participant_count||0),updated_at:new Date().toISOString()},{onConflict:"trip_schedule_id"});
    if(e)setError(e.message);else setNotice("Laporan pasca-trip tersimpan.");
  }
  async function addTripAssignment(event) {
    event.preventDefault();
    const member=assignableMembers.find(x=>x.profile_id===assignmentMemberId);
    if (!selectedTrip || !member) return;
    setAssignmentBusy(true); setError(""); setNotice("");
    const { error: insertError } = await supabase.from("cms_trip_assignments").insert({
      trip_schedule_id:selectedTrip.id, profile_id:member.profile_id,
      assignment_role:member.role_key, assigned_by:session.user.id
    });
    if (insertError) setError(insertError.message);
    else { setNotice(member.full_name + " ditugaskan ke " + selectedTrip.title + "."); await openTripTeam(selectedTrip); }
    setAssignmentBusy(false);
  }

  async function removeTripAssignment(assignment) {
    const member=assignableMembers.find(x=>x.profile_id===assignment.profile_id);
    if (!window.confirm("Hapus penugasan " + (member?.full_name || "anggota ini") + " dari trip?")) return;
    setAssignmentBusy(true); setError(""); setNotice("");
    const { error: deleteError } = await supabase.from("cms_trip_assignments").delete().eq("id",assignment.id);
    if (deleteError) setError(deleteError.message);
    else { setNotice("Penugasan berhasil dihapus."); await openTripTeam(selectedTrip); }
    setAssignmentBusy(false);
  }

  async function signIn(event) {
    event.preventDefault(); setBusy(true); setError("");
    const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (authError) setError(authError.message);
    setBusy(false);
  }

  async function sendPasswordReset(event) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`
    });
    if (resetError) setError(resetError.message);
    else setNotice("Jika alamat email terdaftar, tautan pemulihan akan dikirim. Periksa inbox dan folder spam.");
    setBusy(false);
  }

  async function signUp(event) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    const { data, error: authError } = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { full_name: fullName.trim() } } });
    if (authError) setError(authError.message);
    else { setNotice(data.session ? "Pendaftaran diterima. Akun menunggu persetujuan Admin Office sebelum dapat digunakan." : "Pendaftaran diterima. Periksa email untuk konfirmasi, lalu tunggu persetujuan Admin Office."); setAuthMode("signin"); setPassword(""); }
    setBusy(false);
  }

  async function createCmsUser(event) {
    event.preventDefault();
    setBusy(true); setError(""); setNotice("");
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("admin-create-user", {
        body: {
          full_name: newUser.full_name.trim(),
          email: newUser.email.trim().toLowerCase(),
          password: newUser.password,
          role_key: newUser.role_key
        }
      });
      if (invokeError) {
        let detail = invokeError.message || "Layanan pembuatan akun gagal dipanggil.";
        try { const payload = await invokeError.context?.json?.(); if (payload?.error) detail = payload.error; } catch {}
        throw new Error(detail);
      }
      if (data?.error) throw new Error(data.error);
      if (!data?.success || !data?.user_id) throw new Error("Server belum mengonfirmasi pembuatan akun. Silakan refresh dan periksa kembali.");

      // Verify the new profile from the CMS directory before showing success.
      const { data: createdProfile, error: profileCheckError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", data.user_id)
        .maybeSingle();
      if (profileCheckError) throw new Error("Akun Auth dibuat, tetapi profil CMS gagal diverifikasi: " + profileCheckError.message);
      if (!createdProfile) throw new Error("Akun Auth sudah dibuat, tetapi profil belum terbaca di direktori CMS. Jangan buat ulang akun ini; periksa sinkronisasi profil.");

      const { data: directoryRows, error: directoryError } = await supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false });
      if (directoryError) throw new Error("Profil berhasil dibuat, tetapi direktori gagal dimuat: " + directoryError.message);
      const visibleRows = directoryRows || [];
      setRows(visibleRows.some(row => row.id === createdProfile.id)
        ? visibleRows
        : [createdProfile, ...visibleRows]);

      setNotice("Akun " + newUser.email.trim().toLowerCase() + " berhasil dibuat, profil terverifikasi, dan sudah ditambahkan ke direktori.");
      setNewUser({ full_name: "", email: "", password: "", role_key: "editor" });
      setShowCreateUser(false);
    } catch (err) {
      setError(err.message || "Akun gagal dibuat.");
    } finally {
      setBusy(false);
    }
  }

  async function createCmsRole(event) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    const key = newRole.role_key.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
    if (!key || !newRole.role_name.trim()) { setError("Kode dan nama jabatan wajib diisi."); setBusy(false); return; }
    const { data, error: insertError } = await supabase.from("cms_roles").insert({ role_key: key, role_name: newRole.role_name.trim(), description: newRole.description.trim() || null, parent_role_id: newRole.parent_role_id || null, hierarchy_level: Number(newRole.hierarchy_level || 0), is_system: false }).select().single();
    if (insertError) setError(insertError.message);
    else { setNotice("Jabatan baru berhasil dibuat."); setNewRole({ role_key: "", role_name: "", description: "", parent_role_id: "", hierarchy_level: 20 }); await loadRows("team"); setSelectedRoleId(data.id); }
    setBusy(false);
  }

  async function saveRolePermissions() {
    if (!selectedRoleId) return;
    setBusy(true); setError(""); setNotice("");
    const selected = rolePermissionRows.filter(x => x.role_id === selectedRoleId && x.allowed).map(x => x.permission_id);
    const { error: deleteError } = await supabase.from("cms_role_permissions").delete().eq("role_id", selectedRoleId);
    if (deleteError) { setError(deleteError.message); setBusy(false); return; }
    const payload = selected.map(permission_id => ({ role_id: selectedRoleId, permission_id, allowed: true }));
    let saveFailed = false;
    if (payload.length) { const { error: saveError } = await supabase.from("cms_role_permissions").insert(payload); if (saveError) { setError(saveError.message); saveFailed = true; } }
    if (!saveFailed) setNotice("Hak akses jabatan berhasil disimpan.");
    await loadRows("team"); setBusy(false);
  }

  function toggleRolePermission(permissionId, allowed) {
    setRolePermissionRows(current => [...current.filter(x => !(x.role_id === selectedRoleId && x.permission_id === permissionId)), ...(allowed ? [{ role_id: selectedRoleId, permission_id: permissionId, allowed: true }] : [])]);
  }

  async function reviewRegistration(row, decision) {
    const roleKey = roleChoices[row.id] || "editor";
    const label = decision === "approve" ? `setujui ${row.full_name} sebagai ${roleKey}` : `tolak pendaftaran ${row.full_name}`;
    if (!window.confirm(`Yakin ingin ${label}?`)) return;
    setBusy(true); setError(""); setNotice("");
    const { error: rpcError } = await supabase.rpc("review_cms_registration", { p_user_id: row.id, p_decision: decision, p_role_key: roleKey, p_notes: null });
    if (rpcError) setError(rpcError.message);
    else { setNotice(decision === "approve" ? "Akun berhasil disetujui dan role ditetapkan." : "Pendaftaran ditolak."); await loadRows("team"); }
    setBusy(false);
  }

  async function assignExistingUserRole(row) {
    const roleKey = roleChoices[row.id] || cmsRoles.find(r => r.id === row.primary_role_id)?.role_key;
    if (!roleKey) { setError("Pilih jabatan terlebih dahulu."); return; }
    setBusy(true); setError(""); setNotice("");
    const { error: rpcError } = await supabase.rpc("assign_cms_user_role", {
      p_user_id: row.id, p_role_key: roleKey, p_notes: "Perubahan jabatan melalui CMS"
    });
    if (rpcError) setError(rpcError.message);
    else {
      setNotice("Jabatan " + row.full_name + " berhasil diperbarui.");
      await loadRows("team");
    }
    setBusy(false);
  }

  async function changeAccountStatus(row, status) {
    if (!window.confirm(`${status === "suspended" ? "Nonaktifkan" : "Aktifkan kembali"} akun ${row.full_name}?`)) return;
    setBusy(true); setError(""); setNotice("");
    const { error: rpcError } = await supabase.rpc("set_cms_account_status", { p_user_id: row.id, p_status: status, p_notes: null });
    if (rpcError) setError(rpcError.message);
    else { setNotice("Status akun berhasil diperbarui."); await loadRows("team"); }
    setBusy(false);
  }

  async function signOut() {
    await supabase.auth.signOut();
    setSession(null); setProfile(null);
  }

  function startCreate(target) {
    setSection(target); setEditingId(null);
    setForm({ ...emptyForms[target] });
    setShowForm(true); setError(""); setNotice("");
  }

  function startEdit(target, row) {
    setSection(target); setEditingId(row.id);
    const editable = { ...emptyForms[target] };
    Object.keys(editable).forEach(key => { editable[key] = row[key] ?? editable[key]; });
    if (target === "trips") {
      editable.itinerary_text = Array.isArray(row.itinerary) ? row.itinerary.map(item => Array.isArray(item) ? item.join(" | ") : `${item.day || item.title || "Agenda"} | ${item.description || item.detail || ""}`).join("\n") : "";
      editable.inclusions_text = Array.isArray(row.inclusions) ? row.inclusions.join("\n") : "";
      editable.exclusions_text = Array.isArray(row.exclusions) ? row.exclusions.join("\n") : "";
    }
    setForm(editable); setShowForm(true); setError(""); setNotice("");
  }

  async function deleteRecord(row) {
    const label = row.title || row.name || row.slug || "data ini";
    if (!window.confirm("Hapus " + label + "? Tindakan ini tidak dapat dibatalkan.")) return;
    setBusy(true); setError(""); setNotice("");
    const { error: deleteError } = await supabase.from(resources[section].table).delete().eq("id", row.id);
    if (deleteError) setError(deleteError.message);
    else { setNotice("Data berhasil dihapus."); await loadRows(section); }
    setBusy(false);
  }

  async function saveRecord(event) {
    event.preventDefault();
    setBusy(true); setError(""); setNotice("");
    try {
      const payload = { ...form };
      if (section === "rent") ["capacity","price_per_day","min_days"].forEach(k => payload[k] = Number(payload[k] || 0));
      if (section === "website") { payload.content_key = payload.content_key.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, "_"); if (!payload.content_key) throw new Error("Kode konten wajib diisi."); }
      if (section === "team" && !editingId) throw new Error("Akun Auth harus dibuat terlebih dahulu. Di sini Admin hanya menetapkan nama dan role akun yang sudah terdaftar.");
      if (section === "trips") throw new Error("Pengelolaan jadwal dilakukan melalui Manajemen Trip. Gunakan New Trip CMS.");
      if (section === "programs" && payload.is_flagship) {
        const { error: resetError } = await supabase.from("programs").update({ is_flagship: false }).eq("is_flagship", true);
        if (resetError) throw resetError;
      }
      const table = resources[section].table;
      const saveQuery = editingId ? supabase.from(table).update(payload).eq("id", editingId) : supabase.from(table).insert(payload);
      const { error: saveError } = await saveQuery;
      if (saveError) throw saveError;
      setShowForm(false); setForm(null); setEditingId(null); setNotice(editingId ? "Perubahan berhasil disimpan." : "Data berhasil disimpan.");
      await loadRows(section);
    } catch (err) { setError(err.message || "Data gagal disimpan."); }
    finally { setBusy(false); }
  }

  async function uploadCover(file, fieldName = (section === "website" ? "image_url" : "cover_image_url")) {
    if (!file) return;
    if (!file.type.startsWith("image/")) { setError("Pilih file gambar."); return; }
    if (file.size > 8 * 1024 * 1024) { setError("Ukuran gambar maksimal 8 MB."); return; }
    setUploadingCover(true); setError(""); setNotice("");
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const folder = section === "website" ? "site-content" : section === "articles" ? "journal" : section === "rent" ? "rent-vehicles" : "trip-covers";
      const path = `${folder}/${Date.now()}-${crypto.randomUUID()}.${ext}`;
      const { error: uploadError } = await supabase.storage.from("babagi-media").upload(path, file, { cacheControl: "3600", upsert: false });
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from("babagi-media").getPublicUrl(path);
      setForm(current => ({ ...current, [fieldName]: data.publicUrl }));
      setNotice("Foto berhasil diunggah.");
    } catch (err) { setError(err.message || "Foto gagal diunggah."); }
    finally { setUploadingCover(false); }
  }

  async function changeStatus(row, status) {
    const table = resources[section].table;
    setBusy(true); setError(""); setNotice("");
    const { error: updateError } = await supabase.from(table).update({ status }).eq("id", row.id);
    if (updateError) setError(updateError.message);
    else { setNotice("Status berhasil diperbarui."); await loadRows(section); }
    setBusy(false);
  }

  async function changeVehicleActive(row, isActive) {
    setBusy(true); setError(""); setNotice("");
    const { error: updateError } = await supabase.from("rent_vehicles").update({ is_active: isActive }).eq("id", row.id);
    if (updateError) setError(updateError.message);
    else { setNotice("Status kendaraan berhasil diperbarui."); await loadRows("rent"); }
    setBusy(false);
  }

  async function publishDashboardItem(kind, row) {
    const tableByKind = { trips: "trip_schedules", programs: "programs", articles: "articles" };
    const table = tableByKind[kind];
    if (!table || !row?.id) return;
    setBusy(true); setError(""); setNotice("");
    const { error: updateError } = await supabase.from(table).update({ status: "published" }).eq("id", row.id);
    if (updateError) { setError(updateError.message || "Konten gagal dipublikasikan."); setBusy(false); return; }
    setNotice(`${kind === "trips" ? "Jadwal trip" : kind === "programs" ? "Program" : "Journal"} berhasil dipublikasikan ke website.`);
    await loadRows("overview");
    setBusy(false);
  }

  async function changeBookingStatus(row, booking_status) {
    setBusy(true); setError(""); setNotice("");
    const { error: updateError } = await supabase.from("bookings").update({ booking_status }).eq("id", row.id);
    if (updateError) setError(updateError.message);
    else {
      setNotice("Status booking berhasil diperbarui.");
      await loadRows("bookings");
      if (activeBooking?.id === row.id) setActiveBooking(current => ({ ...current, booking_status }));
    }
    setBusy(false);
  }

  const filteredBookings = rows.filter(row => { const q = bookingSearch.trim().toLowerCase(); const match = !q || [row.booking_code,row.booker_name,row.booker_email,row.booker_phone,row.trip_schedules?.title].some(value => String(value || "").toLowerCase().includes(q)); return match && (bookingStatusFilter === "all" || row.booking_status === bookingStatusFilter); });
  const filteredTeam = rows.filter(row => teamStatusFilter === "all" || row.account_status === teamStatusFilter);
  const authorized = profile && profile.account_status === "active" && ["admin", "editor", "operator_trip"].includes(profile.role);
  const roleLabel = ({ admin: "Admin", editor: "Editor Konten", operator_trip: "Operator Trip" })[profile?.role] || profile?.role;
  const canAccessSection = (target) => profile?.role === "admin"
    || (profile?.role === "editor" && ["website", "programs", "articles"].includes(target))
    || (profile?.role === "operator_trip" && ["programs", "trips", "bookings", "rent", "jalur"].includes(target));
  const canEditSection = (target) => profile?.role === "admin"
    || (profile?.role === "editor" && ["website", "programs", "articles"].includes(target))
    || (profile?.role === "operator_trip" && ["trips", "bookings", "rent", "jalur"].includes(target));

  if (!isSupabaseConfigured) return <main className="admin-shell"><div className="admin-login"><h1>CMS BABAGI</h1><p>Konfigurasi Supabase belum tersedia.</p></div></main>;
  if (loading || (session && !profile && !error)) return <main className="admin-shell"><div className="admin-login">Memeriksa sesi admin…</div></main>;
  if (!session) return <main className="admin-shell"><form className="admin-login" onSubmit={authMode === "signup" ? signUp : authMode === "forgot" ? sendPasswordReset : signIn}>
    <a className="admin-back" href="/">← Kembali ke website</a><div className="admin-mark">BABAGI <span>CMS</span></div>
    <div className="admin-kicker">CONTENT MANAGEMENT SYSTEM</div><h1>{authMode === "signup" ? "Daftar akun." : authMode === "forgot" ? "Pulihkan password." : "Selamat datang."}</h1><p>{authMode === "signup" ? "Buat akun CMS BABAGI. Akun baru hanya dapat digunakan setelah disetujui Admin Office." : authMode === "forgot" ? "Masukkan email akun CMS. Kami akan mengirim tautan untuk membuat password baru." : "Masuk untuk mengelola program, jadwal perjalanan, dan BABAGI Journal."}</p>
    {error && <div className="admin-alert">{error}</div>}{notice && <div className="admin-notice">{notice}</div>}
    {authMode === "signup" && <label>Nama lengkap<input type="text" autoComplete="name" required value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="Nama lengkap"/></label>}
    <label>Email<input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="admin@babagi.id"/></label>
    {authMode !== "forgot" && <label>Password<input type="password" autoComplete={authMode === "signup" ? "new-password" : "current-password"} required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password akun admin"/></label>}
    <button className="admin-primary" disabled={busy}><LogIn size={16}/>{busy?"Memproses…":authMode === "signup" ? "Daftar akun" : authMode === "forgot" ? "Kirim tautan pemulihan" : "Masuk CMS"}</button>
    {authMode === "forgot" ? <button type="button" className="admin-auth-switch" onClick={()=>{setAuthMode("signin");setError("");setNotice("");}}>Kembali ke login</button> : <><button type="button" className="admin-auth-switch" onClick={()=>{setAuthMode(authMode === "signup" ? "signin" : "signup");setError("");setNotice("");}}>{authMode === "signup" ? "Sudah punya akun? Masuk" : "Belum punya akun? Daftar di sini"}</button>{authMode === "signin" && <button type="button" className="admin-auth-switch" onClick={()=>{setAuthMode("forgot");setError("");setNotice("");}}>Lupa password?</button>}</>}
    {authMode === "signup" && <small>Pendaftaran terbuka, tetapi seluruh akun baru menunggu persetujuan Admin Office sebelum memperoleh akses CMS.</small>}
  </form></main>;
  if (!authorized) return <main className="admin-shell"><div className="admin-login"><div className="admin-mark">BABAGI <span>CMS</span></div><h1>{profile?.account_status === "pending" ? "Menunggu persetujuan." : "Akses belum tersedia."}</h1><p>{profile?.account_status === "pending" ? "Pendaftaran akun sudah tercatat. Admin Office akan meninjau dan menetapkan akses sebelum akun ini dapat masuk ke CMS." : error || "Akun ini belum memiliki akses CMS."}</p><button className="admin-primary" onClick={signOut}>Keluar</button></div></main>;

  return <main className={`admin-shell ${sidebarOpen ? "sidebar-open" : ""}`}>
    <aside className="admin-sidebar">
      <a className="admin-mark" href="/">BABAGI <span>CMS</span></a>
      <nav className="admin-sidebar-nav" aria-label="Navigasi CMS">
        {navGroups.map(group => {
          const visibleItems = group.items
            .map(id => sections.find(item => item.id === id))
            .filter(item => item && canAccessSection(item.id));
          if (!visibleItems.length) return null;
          const expanded = Boolean(expandedNavGroups[group.id]);
          return <div className="admin-nav-group" key={group.id}>
            <button type="button" className="admin-nav-group-toggle" aria-expanded={expanded} onClick={() => setExpandedNavGroups(current => ({ ...current, [group.id]: !current[group.id] }))}>
              <span>{group.label}</span><ChevronDown size={14} className={expanded ? "expanded" : ""}/>
            </button>
            {expanded && <div className="admin-nav-group-items">
              {visibleItems.map(item => <button type="button" key={item.id} className={section === item.id ? "active" : ""} onClick={() => navigateSection(item.id)}><item.icon size={17}/><span>{item.label}</span></button>)}
            </div>}
          </div>;
        })}
      </nav>
      <div className="admin-side-bottom"><ShieldCheck size={16}/><span>{profile.full_name || session.user.email}<small>{roleLabel}</small></span></div>
      <button type="button" className="admin-logout" onClick={signOut}><LogOut size={16}/>Keluar</button>
    </aside>
    <section className="admin-main">
      <header className="admin-topbar">
        <div className="admin-topbar-title">
          <button type="button" className="admin-mobile-menu" aria-label="Buka navigasi" onClick={() => setSidebarOpen(open => !open)}>{sidebarOpen ? <X size={20}/> : <Menu size={20}/>}</button>
          {section!=="overview" && <button type="button" className="admin-back-button" onClick={goBack}><span aria-hidden="true">←</span> Kembali</button>}
          <div><span>BABAGI / CMS</span><h1>{sections.find(x=>x.id===section)?.label}</h1></div>
        </div>
        <div className="admin-top-actions"><a href="/" target="_blank" rel="noreferrer">Lihat website ↗</a>{section!=="trips" && section!=="jalur" && !section.startsWith("jalur-") && <button onClick={()=>loadRows(section)} disabled={busy}><RefreshCw size={15}/> Refresh</button>}</div>
      </header>
      {error && <div className="admin-alert">{error}</div>}{notice && <div className="admin-notice">{notice}</div>}
      {section==="jalur" ? <div className="admin-content jalur-ops-dashboard">
        <div className="jalur-ops-heading"><div><span className="admin-kicker">FLEET & TRANSPORT OPERATIONS</span><h2>Pusat kendali transportasi</h2><p>Kelola kebutuhan perjalanan, ketersediaan armada internal dan rekanan dalam satu ruang kerja.</p></div><button type="button" className="admin-primary compact" onClick={()=>navigateSection("rent")}><CarFront size={16}/>Katalog armada</button></div>
        <div className="jalur-ops-kpis">
          <button type="button" onClick={()=>navigateSection("jalur-requests")}><span>Permintaan transport</span><strong>—</strong><small>Semua aktivitas</small></button>
          <button type="button" onClick={()=>navigateSection("jalur-assignments")}><span>Sudah dialokasikan</span><strong>—</strong><small>Internal dan rekanan</small></button>
          <button type="button" onClick={()=>navigateSection("jalur-requests")}><span>Butuh rekanan</span><strong>—</strong><small>Menunggu keputusan</small></button>
          <button type="button" onClick={()=>navigateSection("jalur-requests")}><span>Belum terpenuhi</span><strong>—</strong><small>Perlu tindak lanjut</small></button>
        </div>
        <section className="jalur-ops-section"><div className="jalur-ops-section-head"><div><span className="admin-kicker">WORKSPACE</span><h3>Operasional transportasi</h3></div><p>Satu kalender, banyak sumber permintaan.</p></div>
          <div className="jalur-ops-module-grid">
            <button type="button" onClick={()=>navigateSection("jalur-calendar")}><CalendarDays/><strong>Kalender Operasional</strong><small>Jadwal semua kendaraan keluar dan kembali</small></button>
            <button type="button" onClick={()=>navigateSection("jalur-requests")}><ClipboardList/><strong>Permintaan Transport</strong><small>Open Trip, City Tour, Charter, dan internal</small></button>
            <button type="button" onClick={()=>navigateSection("jalur-assignments")}><ClipboardCheck/><strong>Penugasan Armada</strong><small>Rekomendasi sistem dan keputusan operator</small></button>
            <button type="button" onClick={()=>navigateSection("rent")}><Truck/><strong>Katalog Armada</strong><small>Armada internal dan rekanan</small></button>
            <button type="button" onClick={()=>navigateSection("jalur-partners")}><Handshake/><strong>Rekanan / Vendor</strong><small>Data mitra dan layanan transportasi</small></button>
            <button type="button" onClick={()=>navigateSection("jalur-history")}><History/><strong>Riwayat Perjalanan</strong><small>Catatan kendaraan keluar dan kembali</small></button>
            <button type="button" onClick={()=>navigateSection("jalur-costs")}><Wallet/><strong>Biaya Operasional</strong><small>BBM, tol, parkir, dan uang jalan</small></button>
            <button type="button" onClick={()=>navigateSection("jalur-reports")}><BarChart3/><strong>Laporan & Utilisasi</strong><small>Penggunaan armada dan kebutuhan unit</small></button>
          </div>
        </section>
        <div className="jalur-ops-note"><Wrench size={17}/><span><strong>Baseline V1.0:</strong> Sistem merekomendasikan alokasi; operator menentukan keputusan akhir. Reservasi sementara dan konfirmasi penugasan akan mencegah double booking.</span></div>
      </div> : section.startsWith("jalur-") ? <div className="admin-content"><div className="admin-content-head"><div><h2>{({"jalur-calendar":"Kalender Operasional","jalur-requests":"Permintaan Transport","jalur-assignments":"Penugasan Armada","jalur-partners":"Rekanan / Vendor","jalur-history":"Riwayat Perjalanan","jalur-costs":"Biaya Operasional","jalur-reports":"Laporan & Utilisasi"})[section] || "Operasional JALUR BABAGI"}</h2><p>Modul ini disiapkan sebagai bagian dari JALUR BABAGI V1.0.</p></div><button type="button" className="admin-action" onClick={()=>navigateSection("jalur")}>← Dashboard JALUR</button></div><div className="jalur-ops-empty"><Route size={30}/><strong>Ruang kerja sedang disiapkan</strong><p>Struktur navigasi sudah tersedia. Tahap berikutnya adalah membangun alur data dan integrasi tanpa menduplikasi jadwal trip.</p></div></div> : section==="overview" ? <div className="admin-overview admin-overview-wide">
        <div className="admin-welcome"><div className="admin-kicker">BABAGI / OPERATION CONTROL</div><h2>Selamat bekerja, {profile.full_name || "Tim BABAGI"}.</h2><p>Pantau aktivitas perjalanan dan pemesanan dalam satu ruang kerja.</p><button className="admin-primary compact" onClick={()=>loadRows("overview")} disabled={busy}><RefreshCw size={15}/> Perbarui ringkasan</button></div>
        <div className="admin-overview-layout">
          <div className="admin-overview-main">
            <div className="admin-stat-grid admin-dashboard-stats">
              <div><span><CalendarDays size={15}/> Program</span><strong>{dashboard.programs}</strong><small>Program tersimpan</small></div>
              <button type="button" className="admin-dashboard-stat-link" onClick={()=>navigateSection("trips")} aria-label="Buka Manajemen Trip"><span><Layers size={15}/> Jadwal Trip</span><strong>{dashboard.trips}</strong><small>Total jadwal · Buka Manajemen Trip →</small></button>
              <div><span><ClipboardList size={15}/> Booking</span><strong>{dashboard.bookings}</strong><small>{dashboard.participants} peserta terdaftar</small></div>
              <div><span><ShieldCheck size={15}/> Menunggu Persetujuan</span><strong>{dashboard.pending}</strong><small>Akun CMS baru</small></div>
            </div>
            <section className="admin-panel admin-overview-bookings">
              <div className="admin-panel-head"><div><span>AKTIVITAS TERBARU</span><h3>Booking terbaru</h3></div><button className="admin-action" onClick={()=>navigateSection("bookings")}>Lihat semua →</button></div>
              {dashboard.recentBookings.length ? <div className="admin-recent-list">{dashboard.recentBookings.map(item=><div className="admin-recent-row" key={item.id}><div className="admin-recent-main"><strong>{item.booker_name || item.booking_code}</strong><small>{item.trip_schedules?.title || "Trip belum ditentukan"} · {item.booking_code}</small></div><div className="admin-recent-meta"><b>Rp {formatIDR(item.total_amount)}</b><small>{String(item.booking_status || "").replaceAll("_"," ")}</small></div></div>)}</div> : <div className="admin-empty-state"><strong>Belum ada booking</strong><span>Booking terbaru akan tampil di sini.</span></div>}
            </section>
            <section className="admin-panel admin-overview-trips">
              <div className="admin-panel-head"><div><span>DISCOVER BABAGI</span><h3>Trip & pengalaman</h3></div><button className="admin-action" onClick={()=>navigateSection("trips")}>Lihat semua →</button></div>
              {dashboard.featuredTrips.length ? <div className="admin-overview-trip-cards">{dashboard.featuredTrips.slice(0,3).map(item=><article className="admin-overview-trip-card" key={item.id} role="button" tabIndex={0} onClick={()=>setDashboardTripDetail(item)} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();setDashboardTripDetail(item);}}} aria-label={"Lihat detail "+item.title}>
                <div className="admin-overview-trip-image">{(item.thumbnail_image_url || item.cover_image_url) ? <img src={item.thumbnail_image_url || item.cover_image_url} alt={item.title}/> : <div><CalendarDays size={24}/><span>Foto trip belum tersedia</span></div>}<span className={`admin-status status-${item.status}`}>{item.status==="published"?"Tayang":item.status==="draft"?"Draft":item.status}</span></div>
                <div className="admin-overview-trip-info"><small>{formatShortDate(item.start_date)}{item.end_date ? ` – ${formatShortDate(item.end_date)}` : ""}</small><strong>{item.title}</strong><div><b>Rp {formatIDR(item.price_per_person)}</b><span>Kuota {item.quota || "—"}</span></div></div>
              </article>)}</div> : <div className="admin-empty-state"><strong>Belum ada jadwal</strong><span>Jadwal trip akan muncul di sini.</span></div>}
            </section>
            <section className="admin-panel admin-overview-programs">
              <div className="admin-panel-head"><div><span>EXPERIENCE PROGRAMS</span><h3>Program BABAGI</h3></div><button className="admin-action" onClick={()=>navigateSection("trips")}>Kelola →</button></div>
              <div className="admin-program-chips">{dashboard.featuredPrograms.map(item=><div key={item.id}><strong>{item.name}</strong><small>{item.tagline || "Program BABAGI"}</small><span className={`admin-status status-${item.status}`}>{item.status==="published"?"Tayang":"Draft"}</span></div>)}</div>
            </section>
          </div>
          <aside className="admin-overview-aside">
            <section className="admin-panel admin-calendar-panel">
              <div className="admin-panel-head"><div><span>TRIP CALENDAR</span><h3>Kalender perjalanan</h3></div></div>
              <div className="admin-calendar-month"><button type="button" aria-label="Bulan sebelumnya" onClick={()=>setCalendarMonth(m=>new Date(m.getFullYear(),m.getMonth()-1,1))}>‹</button><strong>{calendarMonth.toLocaleDateString("id-ID",{month:"long",year:"numeric"})}</strong><button type="button" aria-label="Bulan berikutnya" onClick={()=>setCalendarMonth(m=>new Date(m.getFullYear(),m.getMonth()+1,1))}>›</button></div>
              <div className="admin-calendar-grid">
                {["Min","Sen","Sel","Rab","Kam","Jum","Sab"].map(day=><span className="admin-calendar-weekday" key={day}>{day}</span>)}
                {Array.from({length:new Date(calendarMonth.getFullYear(),calendarMonth.getMonth(),1).getDay()},(_,i)=><span className="admin-calendar-blank" key={"blank-"+i}/>)}
                {Array.from({length:new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()+1,0).getDate()},(_,i)=>{const day=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth(),i+1);const key=dateKey(day);const hasTrip=dashboard.featuredTrips.some(t=>t.start_date===key || t.end_date===key);return <button type="button" key={key} className={`admin-calendar-day ${selectedCalendarDate===key?"selected":""} ${hasTrip?"has-trip":""} ${key===dateKey(new Date())?"today":""}`} onClick={()=>setSelectedCalendarDate(key)}>{i+1}{hasTrip&&<i/>}</button>;})}
              </div>
              <div className="admin-calendar-selected"><strong>{parseLocalDate(selectedCalendarDate)?.toLocaleDateString("id-ID",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</strong>
                {dashboard.featuredTrips.filter(t=>t.start_date===selectedCalendarDate || t.end_date===selectedCalendarDate).length ? dashboard.featuredTrips.filter(t=>t.start_date===selectedCalendarDate || t.end_date===selectedCalendarDate).map(t=><button type="button" key={t.id} onClick={()=>navigateSection("trips")}>{t.title}<span>Kelola →</span></button>) : <small>Tidak ada keberangkatan yang tercatat pada tanggal ini.</small>}
              </div>
              <button className="admin-calendar-today" type="button" onClick={()=>{const now=new Date();setCalendarMonth(new Date(now.getFullYear(),now.getMonth(),1));setSelectedCalendarDate(dateKey(now));}}>Kembali ke hari ini</button>
            </section>
            <section className="admin-panel admin-aside-upcoming">
              <div className="admin-panel-head"><div><span>UPCOMING</span><h3>Trip mendatang</h3></div><button className="admin-action" onClick={()=>navigateSection("trips")}>Semua</button></div>
              {dashboard.featuredTrips.slice(0,4).map(item=><button type="button" className="admin-aside-trip-card" key={item.id} onClick={()=>navigateSection("trips")}>
                <div className="admin-aside-trip-image">{(item.thumbnail_image_url || item.cover_image_url) ? <img src={item.thumbnail_image_url || item.cover_image_url} alt={item.title}/> : <CalendarDays size={18}/>}</div>
                <div className="admin-aside-trip-copy"><span>{formatShortDate(item.start_date)}{item.end_date ? ` – ${formatShortDate(item.end_date)}` : ""}</span><strong>{item.title}</strong><small>{item.status==="published"?"Tayang":item.status==="draft"?"Draft":item.status}</small></div>
              </button>)}
            </section>
            <section className="admin-panel admin-finance-panel">
              <div className="admin-panel-head"><div><span>FINANCE SNAPSHOT</span><h3>Ikhtisar</h3></div></div>
              <div className="admin-mini-metric"><span>Pembayaran terverifikasi</span><strong>Rp {formatIDR(dashboard.paid)}</strong></div>
              <div className="admin-mini-metric"><span>Total peserta</span><strong>{dashboard.participants}</strong></div>
              <div className="admin-mini-metric"><span>Artikel Journal</span><strong>{dashboard.articles}</strong></div>
            </section>
          </aside>
        </div>
        {dashboardTripDetail && <div className="admin-trip-detail-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setDashboardTripDetail(null);}}>
          <section className="admin-trip-detail-modal" role="dialog" aria-modal="true" aria-labelledby="dashboard-trip-detail-title">
            <div className="admin-trip-detail-head"><div><span>TRIP DETAIL</span><h2 id="dashboard-trip-detail-title">{dashboardTripDetail.title || "Detail Trip"}</h2></div><button type="button" aria-label="Tutup detail" onClick={()=>setDashboardTripDetail(null)}><X size={18}/></button></div>
            <div className="admin-trip-detail-hero">{(dashboardTripDetail.cover_image_url || dashboardTripDetail.thumbnail_image_url) ? <img src={dashboardTripDetail.cover_image_url || dashboardTripDetail.thumbnail_image_url} alt={dashboardTripDetail.title}/> : <div><CalendarDays size={28}/><span>Foto trip belum tersedia</span></div>}</div>
            <div className="admin-trip-detail-stats">
              <div><small>Tanggal keberangkatan</small><strong>{formatShortDate(dashboardTripDetail.start_date)}{dashboardTripDetail.end_date ? " – "+formatShortDate(dashboardTripDetail.end_date) : ""}</strong></div>
              <div><small>Harga per peserta</small><strong>Rp {formatIDR(dashboardTripDetail.price_per_person)}</strong></div>
              <div><small>Kuota</small><strong>{dashboardTripDetail.quota ?? "—"} peserta</strong></div>
              <div><small>Status</small><strong>{dashboardTripDetail.status==="published"?"Tayang":dashboardTripDetail.status==="draft"?"Draft":dashboardTripDetail.status || "Belum diatur"}</strong></div>
            </div>
            <section className="admin-trip-detail-team">
              <div className="admin-trip-detail-team-heading"><Users size={16}/><strong>Tim lapangan</strong></div>
              {dashboardTripTeamLoading ? <p>Memuat penugasan tim…</p> : <div className="admin-trip-detail-team-grid">
                {[
                  ["trip_leader","Trip Leader"],
                  ["operator_trip","Operator Trip"]
                ].map(([role,label]) => {
                  const member = dashboardTripTeam.find(item => item.assignment_role === role);
                  return <div key={role}><small>{label}</small><strong>{member?.full_name || "Belum ditugaskan"}</strong></div>;
                })}
              </div>}
            </section>
            <div className="admin-trip-detail-body">
              {dashboardTripDetail.meeting_point && <div><small>Titik kumpul</small><strong>{dashboardTripDetail.meeting_point}</strong></div>}
              {dashboardTripDetail.booking_fee_per_person != null && <div><small>Booking fee per peserta</small><strong>Rp {formatIDR(dashboardTripDetail.booking_fee_per_person)}</strong></div>}
              {(dashboardTripDetail.description || dashboardTripDetail.short_description) && <div className="admin-trip-detail-description"><small>Deskripsi</small><p>{dashboardTripDetail.short_description || dashboardTripDetail.description}</p></div>}
              {dashboardTripDetail.notes && <div className="admin-trip-detail-description"><small>Catatan</small><p>{dashboardTripDetail.notes}</p></div>}
            </div>
            <div className="admin-trip-detail-actions"><button type="button" className="admin-action" onClick={()=>setDashboardTripDetail(null)}>Tutup</button><button type="button" className="admin-primary compact" onClick={()=>{setDashboardTripDetail(null);navigateSection("trips");}}>Buka Manajemen Trip</button></div>
          </section>
        </div>}
        <p className="admin-hint">Data booking, peserta, dan pembayaran hanya dapat diakses oleh tim BABAGI yang memiliki izin CMS.</p>
      </div> : section==="trips" ? <NewTripCMS user={session.user} onBack={()=>navigateSection("overview")} onSaved={()=>{setNotice("Draft New Trip tersimpan.");}} onManageTeam={openTripTeam} /> : section==="bookings" ? <div className="admin-content">
        <div className="admin-content-head"><div><h2>Booking masuk</h2><p>{filteredBookings.length} dari {rows.length} booking · data privat</p></div><button className="admin-primary compact" onClick={()=>loadRows("bookings")} disabled={busy}><RefreshCw size={16}/>Muat ulang</button></div>
        <div className="admin-booking-kpis"><div><span>Total booking</span><strong>{rows.length}</strong></div><div><span>Menunggu</span><strong>{rows.filter(x=>["pending","awaiting_booking_fee"].includes(x.booking_status)).length}</strong></div><div><span>Terkonfirmasi</span><strong>{rows.filter(x=>x.booking_status==="confirmed").length}</strong></div><div><span>Nilai booking</span><strong>Rp {formatIDR(rows.reduce((sum,x)=>sum+Number(x.total_amount||0),0))}</strong></div></div><div className="admin-booking-toolbar"><input value={bookingSearch} onChange={e=>setBookingSearch(e.target.value)} placeholder="Cari kode, nama pemesan, WhatsApp, atau trip…"/><select value={bookingStatusFilter} onChange={e=>setBookingStatusFilter(e.target.value)}><option value="all">Semua status</option>{["pending","awaiting_booking_fee","confirmed","cancelled","completed"].map(v=><option key={v} value={v}>{v.replaceAll("_"," ")}</option>)}</select></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Kode booking</th><th>Pemesan</th><th>Perjalanan</th><th>Peserta</th><th>Total</th><th>Dibayar</th><th>Status</th><th>Aksi</th></tr></thead><tbody>
          {filteredBookings.map(row=><tr key={row.id}><td><strong>{row.booking_code}</strong><br/><small>{new Date(row.created_at).toLocaleString("id-ID")}</small></td><td>{row.booker_name}<br/><small>{row.booker_email || "Email belum tersedia"}</small><br/><small>{row.booker_phone}</small></td><td>{row.trip_schedules?.title || "Jadwal tidak tersedia"}<br/><small>{row.trip_schedules?.start_date || "Tanggal belum ditentukan"}</small></td><td>{row.participant_count}</td><td>{formatIDR(row.total_amount)}</td><td>{formatIDR(row.paid_amount)}</td><td><span className="admin-status">{row.booking_status} / {row.payment_status}</span></td><td className="admin-row-actions"><button type="button" className="admin-action" onClick={()=>openBooking(row)}>Detail</button><select aria-label="Ubah status booking" value={row.booking_status} onChange={e=>changeBookingStatus(row,e.target.value)}>{["pending","awaiting_booking_fee","confirmed","cancelled","completed"].map(v=><option key={v} value={v}>{v}</option>)}</select></td></tr>)}
          {!filteredBookings.length && <tr><td colSpan="8" className="admin-empty">{rows.length ? "Tidak ada booking yang sesuai filter." : "Belum ada booking masuk. Data akan tampil di sini setelah pengunjung menyelesaikan konfirmasi pendaftaran di website."}</td></tr>}
        </tbody></table></div>
        {activeBooking && <div className="booking-modal-backdrop" onClick={()=>setActiveBooking(null)}><section className="admin-editor booking-detail booking-detail-modal" role="dialog" aria-modal="true" aria-label={"Detail booking " + activeBooking.booking_code} onClick={event=>event.stopPropagation()}><div className="admin-editor-head"><div><h3>Booking {activeBooking.booking_code}</h3><p>{activeBooking.booker_name} · {activeBooking.booker_phone}</p></div><button type="button" onClick={()=>setActiveBooking(null)}><X size={18}/></button></div>
          <div className="admin-stat-grid"><div><span>Total tagihan</span><strong>Rp {formatIDR(activeBooking.total_amount)}</strong></div><div><span>Booking fee</span><strong>Rp {formatIDR(activeBooking.booking_fee_amount)}</strong></div><div><span>Sudah dibayar</span><strong>Rp {formatIDR(activeBooking.paid_amount)}</strong></div><div><span>Sisa pembayaran</span><strong>Rp {formatIDR(activeBooking.balance_amount)}</strong></div></div>
          <h4><Users size={17}/> Daftar peserta ({bookingParticipants.length})</h4>
          {detailBusy ? <p>Memuat data peserta…</p> : bookingParticipants.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Nama peserta</th><th>WhatsApp</th><th>Email</th><th>Kontak darurat</th></tr></thead><tbody>{bookingParticipants.map(p=><tr key={p.id}><td>{p.full_name}</td><td>{p.phone || "—"}</td><td>{p.email || "—"}</td><td>{p.emergency_contact_name || "—"} {p.emergency_contact_phone || ""}</td></tr>)}</tbody></table></div> : <p>Belum ada data nama peserta pada booking ini.</p>}
          <h4><CreditCard size={17}/> Riwayat pembayaran ({bookingPayments.length})</h4>
          {bookingPayments.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Tanggal</th><th>Jenis</th><th>Metode</th><th>Nominal</th><th>Verifikasi</th><th>Aksi</th></tr></thead><tbody>{bookingPayments.map(p=><tr key={p.id}><td>{p.paid_at ? new Date(p.paid_at).toLocaleDateString("id-ID") : "Belum dibayar"}</td><td>{p.payment_type}</td><td>{p.payment_method}</td><td>Rp {formatIDR(p.amount)}</td><td>{p.verified_at ? "Terverifikasi" : "Menunggu verifikasi"}</td><td>{!p.verified_at && <button type="button" className="admin-action" disabled={paymentBusy} onClick={()=>verifyBookingPayment(p)}>Verifikasi</button>}</td></tr>)}</tbody></table></div> : <p>Belum ada transaksi pembayaran tercatat.</p>}
          <form className="admin-editor" onSubmit={recordBookingPayment}>
            <h4>Catat pembayaran</h4>
            <div className="admin-form-grid">
              <label>Jenis pembayaran<select value={paymentForm.payment_type} onChange={e=>setPaymentForm({...paymentForm,payment_type:e.target.value})}><option value="booking_fee">Booking fee</option><option value="balance" disabled={activeBooking.trip_schedules?.departure_status !== "confirmed"}>Pelunasan (setelah keberangkatan dikonfirmasi)</option><option value="other">Pembayaran lain</option></select></label>
              <label>Metode<select value={paymentForm.payment_method} onChange={e=>setPaymentForm({...paymentForm,payment_method:e.target.value})}><option value="bank_transfer">Transfer bank</option><option value="qris">QRIS</option><option value="cash">Tunai</option><option value="other">Lainnya</option></select></label>
              <label>Nominal (Rp)<input type="number" min="1" step="1" required value={paymentForm.amount} onChange={e=>setPaymentForm({...paymentForm,amount:e.target.value})}/></label>
              <label>Nomor referensi / berita transfer<input value={paymentForm.reference_number} onChange={e=>setPaymentForm({...paymentForm,reference_number:e.target.value})} placeholder="Opsional"/></label>
            </div>
            <button className="admin-primary compact" disabled={paymentBusy}>{paymentBusy?"Memproses…":"Simpan transaksi"}</button>
            <small>Transaksi yang dicatat belum mengubah status lunas sampai diverifikasi. Pelunasan hanya dapat dicatat setelah status keberangkatan trip dikonfirmasi.</small>
          </form>
          {activeBooking.internal_notes && <p><strong>Catatan internal:</strong> {activeBooking.internal_notes}</p>}
        </section></div>}
      </div> : <div className="admin-content">
        <div className="admin-content-head"><div><h2>{resources[section].title}</h2><p>{rows.length} data tersimpan</p></div>{section==="trips" ? <button className="admin-primary compact" onClick={()=>navigateSection("new-trip")}><Plus size={16}/>Buat / Kelola di New Trip</button> : section!=="team" && canEditSection(section) && <button className="admin-primary compact" onClick={()=>startCreate(section)}><Plus size={16}/>Tambah {resources[section].title}</button>}</div>
        {section==="trips" && <div className="admin-hint"><strong>Pusat pengelolaan trip.</strong> Pembuatan dan perubahan identitas, jadwal keberangkatan, harga, foto, itinerary, serta detail trip dilakukan melalui <b>New Trip</b>. Halaman ini dipakai untuk memantau jadwal lama dan mengelola status operasional serta tim trip. Data jadwal yang sudah ada tetap dipertahankan.</div>}
        {section==="team" && <><div className="admin-team-summary"><div><span>Total anggota</span><strong>{rows.length}</strong></div><div><span>Menunggu</span><strong>{rows.filter(x=>x.account_status==="pending").length}</strong></div><div><span>Aktif</span><strong>{rows.filter(x=>x.account_status==="active").length}</strong></div><div><span>Nonaktif</span><strong>{rows.filter(x=>["suspended","rejected"].includes(x.account_status)).length}</strong></div></div><div className="admin-hint"><strong>Manajemen akses tim.</strong> Kelola jabatan, persetujuan akun, dan hak akses berdasarkan kebutuhan operasional BABAGI.</div><div className="admin-team-toolbar"><div><strong>Direktori anggota</strong><small>Kelola akun login, jabatan, dan status akses BABAGI</small></div><div className="admin-team-toolbar-actions"><button type="button" className="admin-action" onClick={()=>loadRows("team")} disabled={busy}><RefreshCw size={14}/> Muat ulang</button><button type="button" className="admin-primary compact" onClick={()=>{setShowCreateUser(v=>!v);setError("");setNotice("");}}><Plus size={16}/>{showCreateUser?"Tutup formulir":"Tambah anggota"}</button><select aria-label="Filter status anggota" value={teamStatusFilter} onChange={e=>setTeamStatusFilter(e.target.value)}><option value="all">Semua status</option><option value="pending">Menunggu</option><option value="active">Aktif</option><option value="suspended">Nonaktif</option><option value="rejected">Ditolak</option></select></div></div></>}
        {section==="team" && showCreateUser && <form className="admin-editor" onSubmit={createCmsUser}>
          <div className="admin-editor-head"><div><span className="admin-kicker">AKUN BARU BABAGI</span><h3>Tambah anggota tim</h3><p>Isi data login dan pilih jabatan awal. Akun akan diverifikasi sebelum ditampilkan sebagai anggota aktif.</p></div><button type="button" aria-label="Tutup formulir" onClick={()=>setShowCreateUser(false)}><X size={18}/></button></div>
          <label>Nama lengkap<input required autoComplete="name" value={newUser.full_name} onChange={e=>setNewUser({...newUser,full_name:e.target.value})} placeholder="Nama anggota tim"/></label>
          <label>Email login<input required type="email" autoComplete="off" value={newUser.email} onChange={e=>setNewUser({...newUser,email:e.target.value})} placeholder="nama@babagi.id"/></label>
          <label>Password awal<input required type="password" minLength={8} autoComplete="new-password" value={newUser.password} onChange={e=>setNewUser({...newUser,password:e.target.value})} placeholder="Minimal 8 karakter"/></label>
          <label>Jabatan<select value={newUser.role_key} onChange={e=>setNewUser({...newUser,role_key:e.target.value})}>{cmsRoles.filter(r=>["editor","operator_trip"].includes(r.role_key)).map(r=><option key={r.id} value={r.role_key}>{r.role_name}</option>)}</select></label>
          <p className="admin-hint">Untuk tahap pertama, pembuatan akun mendukung Editor Konten dan Operator Trip. Akun Owner tidak dapat dibuat dari formulir ini.</p>
          <button className="admin-primary" disabled={busy}><Plus size={16}/>{busy?"Membuat akun…":"Buat akun & aktifkan login"}</button>
        </form>}
        {section==="team" && <section className="admin-role-manager">
          <h3>Pengaturan jabatan & hak akses</h3>
          <p>Jabatan dapat ditambahkan dengan menentukan atasan dan tingkat hierarki. Hak akses di bawah ini merupakan katalog konfigurasi; pembatasan akses database tetap mengikuti kebijakan aktif.</p>
          <form className="admin-role-create" onSubmit={createCmsRole}>
            <label>Kode jabatan<input value={newRole.role_key} onChange={e=>setNewRole({...newRole,role_key:e.target.value})} placeholder="contoh: trip_coordinator" required/></label>
            <label>Nama jabatan<input value={newRole.role_name} onChange={e=>setNewRole({...newRole,role_name:e.target.value})} placeholder="Nama jabatan" required/></label>
            <label>Atasan<select value={newRole.parent_role_id} onChange={e=>setNewRole({...newRole,parent_role_id:e.target.value})}><option value="">Tidak ditentukan</option>{cmsRoles.map(r=><option key={r.id} value={r.id}>{r.role_name}</option>)}</select></label>
            <label>Tingkat hierarki<input type="number" value={newRole.hierarchy_level} onChange={e=>setNewRole({...newRole,hierarchy_level:e.target.value})}/></label>
            <label className="role-description">Deskripsi<input value={newRole.description} onChange={e=>setNewRole({...newRole,description:e.target.value})} placeholder="Tanggung jawab jabatan"/></label>
            <button className="admin-primary" disabled={busy}><Plus size={16}/>Tambah jabatan</button>
          </form>
          <div className="admin-role-permissions">
            <label>Pilih jabatan untuk mengatur hak akses<select value={selectedRoleId} onChange={e=>setSelectedRoleId(e.target.value)}>{cmsRoles.map(r=><option key={r.id} value={r.id}>{r.role_name}</option>)}</select></label>
            {cmsPermissions.length ? <div className="admin-permission-grid">{cmsPermissions.map(p=><label key={p.id}><input type="checkbox" checked={rolePermissionRows.some(x=>x.role_id===selectedRoleId && x.permission_id===p.id && x.allowed)} onChange={e=>toggleRolePermission(p.id,e.target.checked)}/><span><strong>{p.permission_key}</strong><small>{p.description || p.module_key}</small></span></label>)}</div> : <p>Daftar izin belum tersedia.</p>}
            <button type="button" className="admin-primary" disabled={busy || !selectedRoleId} onClick={saveRolePermissions}>Simpan hak akses</button>
          </div>
        </section>}{section==="website" && <div className="admin-hint"><strong>Panduan kode konten & bilingual:</strong> Untuk setiap teks Bahasa Inggris, buat record kedua pada halaman yang sama dengan kode konten berakhiran <code>_en</code> (contoh: <code>home_hero_description</code> dan <code>home_hero_description_en</code>). Isi teks Inggris pada record _en, lalu pastikan keduanya berstatus Published. Website akan memakai record _en saat pengunjung memilih English dan kembali ke teks utama saat memilih Bahasa Indonesia. Jika record _en belum dibuat, website sementara memakai teks utama. Home: home_hero_eyebrow, home_hero_title, home_hero_description, home_hero_image, home_hero_cta_label, home_hero_cta_target (fullmoon, ocean-campaign, trips, rent, rent-request, booking), home_intro_description, home_program_eyebrow, home_program_title, home_program_description, home_mosaic_large_image, home_mosaic_top_image, home_mosaic_bottom_image, home_program_sea_image, home_program_mountain_image, home_program_lembur_image, home_trip_eyebrow, home_trip_title, home_trip_description, home_journal_eyebrow, home_journal_title, home_journal_description, home_manifesto_title, home_manifesto_description, home_approach_title, home_approach_description, home_approach_image, home_booking_title, home_booking_description. Full Moon: fullmoon_hero_title, fullmoon_hero_description, fullmoon_intro_title, fullmoon_intro_description, fullmoon_landscape_title, fullmoon_practice_title, fullmoon_practice_description, fullmoon_cta_title, fullmoon_cta_description; gambar gunakan akhiran _image. Open Trip: open_trip_title, open_trip_description, open_trip_hero_image. JALUR: jalur_hero_title, jalur_hero_description, jalur_hero_caption, jalur_hero_image, jalur_intro_title, jalur_intro_description, jalur_whatsapp_number (nomor internasional tanpa tanda +). Booking: booking_title, booking_description. Journal: journal_title, journal_description, journal_hero_image. Halaman program: pilih Ocean Escape / Forest Escape / Nature Escape, lalu buat record hero_eyebrow, hero_title, hero_description, hero_image, intro_title, intro_description, schedule_eyebrow, schedule_title, schedule_description, cta_label. Untuk Ocean Escape, teks tambahan yang juga dapat diedit: kicker, tagline, intro, caption, pauseTitle, pauseText, experienceTitle, experienceText, journeyTitle, journeyEm, day1Text, day2Text, packageTitle, packageEm, addonsTitle, addonsText, oceanCareTitle, oceanCareText, localTitle, localText, faqTitle, faq1 sampai faq5 serta faq1a sampai faq5a. Foto Ocean Escape: hero_image, biawak_image, gosong_image, sea_image. Untuk teks English, tambahkan _en pada kode konten (misalnya hero_title_en). Gunakan image_url untuk record gambar. Isi kode konten persis, pilih halaman sesuai, lalu atur status Published. Untuk menghapus, gunakan tombol Hapus; konten publik akan hilang setelah data dimuat ulang.</div>}
        {showForm && section !== "trips" && <form className="admin-editor" onSubmit={saveRecord}><div className="admin-editor-head"><h3>{editingId ? "Edit" : "Tambah"} {resources[section].title}</h3><button type="button" onClick={()=>setShowForm(false)}><X size={18}/></button></div>
          {Object.entries(form).map(([key,value])=><label key={key}>{({page:"Halaman",content_key:"Kode konten (unik)",label:"Nama elemen",content:"Teks / isi konten",image_url:"Foto kendaraan",region:"Wilayah tarif",vehicle_name:"Jenis kendaraan",capacity:"Kapasitas penumpang",price_per_day:"Harga per hari (IDR)",min_days:"Minimal durasi (hari)",inclusions:"Termasuk / keterangan",is_active:"Tampilkan di website",slug:"Slug",name:"Nama program",tagline:"Tagline",description:"Deskripsi",program_type:"Tipe program",is_flagship:"Program utama",status:"Status",program_id:"Program induk",title:"Judul trip",start_date:"Tanggal mulai",end_date:"Tanggal selesai",meeting_point:"Meeting point",duration_label:"Durasi",price_per_person:"Harga per peserta (IDR)",booking_fee_per_person:"Booking fee per peserta (IDR)",quota:"Kuota peserta",short_description:"Deskripsi singkat",itinerary_text:"Itinerary — satu agenda per baris, format: Hari 1 | Deskripsi",inclusions_text:"Termasuk — satu item per baris",exclusions_text:"Tidak termasuk — satu item per baris",excerpt:"Ringkasan artikel",body_markdown:"Isi artikel (Markdown)",cover_image_url:"URL gambar cover",thumbnail_image_url:"Foto thumbnail Open Trip",hero_image_url:"Foto hero detail trip",category:"Kategori",seo_title:"SEO title",seo_description:"SEO description"})[key] || key}
            {key==="program_id" ? <select required value={value} onChange={e=>setForm({...form,[key]:e.target.value})}><option value="">Pilih program</option>{programs.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select>
            : key==="page" ? <select value={value} onChange={e=>setForm({...form,[key]:e.target.value})}>{["home","fullmoon","open_trip","jalur","ocean_escape","forest_escape","nature_escape","booking","journal","global"].map(v=><option key={v} value={v}>{v}</option>)}</select>
            : key==="role" ? <select value={value} onChange={e=>setForm({...form,[key]:e.target.value})}>{["admin","editor","operator_trip"].map(v=><option key={v} value={v}>{({admin:"Admin",editor:"Editor Konten",operator_trip:"Operator Trip"})[v]}</option>)}</select>
            : key==="status" ? <select value={value} onChange={e=>setForm({...form,[key]:e.target.value})}>{(section==="programs"?["draft","published","archived"]:section==="trips"?["draft","published","full","closed","cancelled","completed"]:["draft","published","archived"]).map(v=><option key={v}>{v}</option>)}</select>
            : key==="is_flagship" || key==="is_active" ? <input type="checkbox" checked={value} onChange={e=>setForm({...form,[key]:e.target.checked})}/>
            : key==="content" || key==="inclusions" || key==="description" || key==="short_description" || key==="itinerary_text" || key==="inclusions_text" || key==="exclusions_text" || key==="excerpt" || key==="body_markdown" || key==="seo_description" ? <textarea rows={key==="body_markdown"?7:3} value={value ?? ""} onChange={e=>setForm({...form,[key]:e.target.value})}/>
            : ["image_url","cover_image_url","thumbnail_image_url","hero_image_url"].includes(key) ? <div className="admin-upload-field"><input type="url" value={value ?? ""} placeholder="URL gambar atau unggah foto di bawah" onChange={e=>setForm({...form,[key]:e.target.value})}/><label className="admin-upload-button"><UploadCloud size={17}/>{uploadingCover?"Mengunggah foto…":"Pilih & unggah foto"}<input type="file" accept="image/*" disabled={uploadingCover || busy} onChange={e=>uploadCover(e.target.files?.[0],key)}/></label>{value && <img className="admin-cover-preview" src={value} alt="Pratinjau gambar"/>}<small>{key==="thumbnail_image_url"?"Foto khusus thumbnail kartu Open Trip.":key==="hero_image_url"?"Foto khusus hero halaman detail trip.":"Gambar yang tampil pada halaman terkait."}</small></div>
            : key==="price_per_day" || key==="price_per_person" || key==="booking_fee_per_person" ? <input type="text" inputMode="numeric" autoComplete="off" value={formatIDR(value)} placeholder="Contoh: 100.000" onChange={e=>{const digits=[...e.target.value].filter(char=>char>="0"&&char<="9").join("");setForm({...form,[key]:digits?Number(digits):0});}} required/>
            : <input type={key==="start_date"||key==="end_date"?"date":typeof value==="number"?"number":key==="region"?"text":"text"} min={typeof value==="number"?0:undefined} value={value ?? ""} required={["slug","name","title","vehicle_name","region","content_key","label"].includes(key)} onChange={e=>setForm({...form,[key]:typeof value==="number"?Number(e.target.value):e.target.value})}/>}
          </label>)}
          <button className="admin-primary" disabled={busy || !canEditSection(section)}>{busy?"Menyimpan…":"Simpan data"}</button>
        </form>}
        {section==="rent" ? <div className="rent-lookbook-grid">
          {rows.map(row=><article className="rent-lookbook-card" key={row.id}>
            <div className="rent-lookbook-photo">{row.image_url ? <img src={row.image_url} alt={row.vehicle_name}/> : <div className="rent-lookbook-placeholder"><CarFront size={34}/><span>Foto kendaraan belum diunggah</span></div>}<span className={`rent-lookbook-state ${row.is_active?"is-active":"is-inactive"}`}>{row.is_active?"Aktif":"Nonaktif"}</span></div>
            <div className="rent-lookbook-copy"><div className="rent-lookbook-meta"><span>{row.region}</span><span>{row.min_days || 1} hari minimum</span></div>
              <h3>{row.vehicle_name}</h3><p className="rent-lookbook-capacity">{row.capacity} penumpang</p>
              <strong className="rent-lookbook-price">Rp {formatIDR(row.price_per_day)} <small>/ hari</small></strong>
              <p className="rent-lookbook-inclusions">{row.inclusions || "Keterangan layanan belum diisi."}</p>
              <div className="rent-lookbook-actions"><button type="button" className="admin-action" onClick={()=>startEdit("rent",row)}>Edit kendaraan</button><button type="button" className="admin-action" onClick={()=>changeVehicleActive(row,!row.is_active)} disabled={busy}>{row.is_active?"Nonaktifkan":"Aktifkan"}</button><button type="button" className="admin-action danger" onClick={()=>deleteRecord(row)}>Hapus</button></div>
            </div>
          </article>)}
          {!rows.length && <div className="admin-empty-state"><strong>Belum ada kendaraan</strong><span>Tambahkan armada pertama untuk mulai membangun katalog.</span></div>}
        </div> :         <div className="admin-table-wrap"><table className="admin-table"><thead><tr>{resources[section].columns.map(c=><th key={c}>{c.replaceAll("_"," ")}</th>)}<th>Aksi</th></tr></thead><tbody>          {(section==="team" ? filteredTeam : rows).map(row=><tr key={row.id}>{resources[section].columns.map(c=><td key={c}>{c==="price_per_person"||c==="price_per_day"?new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(row[c]||0):c==="account_status"?<span className={`admin-status status-${row[c] || "unknown"}`}><i aria-hidden="true"/>{({pending:"Menunggu",active:"Aktif",suspended:"Nonaktif",rejected:"Ditolak"})[row[c]] || row[c] || "Belum diatur"}</span>:c==="role"?<span className={`admin-role-badge role-${cmsRoles.find(r=>r.id===row.primary_role_id)?.role_key || row.role || "unknown"}`}>{({owner:"Owner",admin:"Owner",office_admin:"Admin Office",trip_manager:"Trip Manager",editor:"Editor Konten",operator_trip:"Operator Trip",trip_leader:"Trip Leader",travel_companion:"Teman Perjalanan"})[cmsRoles.find(r=>r.id===row.primary_role_id)?.role_key || row.role] || cmsRoles.find(r=>r.id===row.primary_role_id)?.role_name || row.role || "Belum ditetapkan"}</span>:c==="image_url"?(row.image_url?<img src={row.image_url} alt={row.vehicle_name} style={{width:76,height:48,objectFit:"cover",borderRadius:6}}/>:<span className="admin-status">Belum ada foto</span>):c==="quota"?(<div className="trip-quota-cell"><strong>{row.booked_count || 0} / {row.quota || 0}</strong><div className="trip-quota-track"><i style={{width:`${Math.min(100,Number(row.quota)>0?(Number(row.booked_count||0)/Number(row.quota))*100:0)}%`}}/></div><small>{Math.max(0,Number(row.quota||0)-Number(row.booked_count||0))} kursi tersisa</small></div>):row[c] ?? "—"}</td>)}<td className="admin-row-actions">{section==="team" ? (row.account_status==="pending" ? <><select aria-label="Pilih jabatan pengguna" value={roleChoices[row.id] || "editor"} onChange={e=>setRoleChoices(current=>({...current,[row.id]:e.target.value}))}>{cmsRoles.filter(r=>r.role_key!=="owner" || profile.role==="admin").map(r=><option key={r.id} value={r.role_key}>{r.role_name}</option>)}</select><button type="button" className="admin-action" disabled={busy} onClick={()=>reviewRegistration(row,"approve")}>Setujui</button><button type="button" className="admin-action danger" disabled={busy} onClick={()=>reviewRegistration(row,"reject")}>Tolak</button></> : row.account_status==="active" && row.role!=="admin" ? <div className="admin-user-actions"><select aria-label="Jabatan pengguna" value={roleChoices[row.id] || cmsRoles.find(r=>r.id===row.primary_role_id)?.role_key || "editor"} onChange={e=>setRoleChoices(current=>({...current,[row.id]:e.target.value}))}>{cmsRoles.filter(r=>r.role_key!=="owner" || profile.role==="admin").map(r=><option key={r.id} value={r.role_key}>{r.role_name}</option>)}</select><button type="button" className="admin-action" disabled={busy || (roleChoices[row.id] || cmsRoles.find(r=>r.id===row.primary_role_id)?.role_key)===cmsRoles.find(r=>r.id===row.primary_role_id)?.role_key} onClick={()=>assignExistingUserRole(row)}>Simpan jabatan</button><button type="button" className="admin-action danger" disabled={busy} onClick={()=>changeAccountStatus(row,"suspended")}>Nonaktifkan</button></div> : row.account_status==="suspended" ? <button type="button" className="admin-action" disabled={busy} onClick={()=>changeAccountStatus(row,"active")}>Aktifkan</button> : <span>—</span>) : canEditSection(section) && <>{section!=="trips" && <button type="button" className="admin-action" onClick={()=>startEdit(section,row)}>Edit</button>}<select aria-label="Ubah status" value={row.status} onChange={e=>changeStatus(row,e.target.value)}>{(section==="trips"?["draft","published","full","closed","cancelled","completed"]:["draft","published","archived"]).map(v=><option key={v}>{v}</option>)}</select>{section==="trips" ? <button type="button" className="admin-action" onClick={()=>openTripTeam(row)}>Kelola tim</button> : <button type="button" className="admin-action danger" onClick={()=>deleteRecord(row)}>Hapus</button>}</>}</td></tr>)}          {!(section==="team" ? filteredTeam : rows).length && <tr><td colSpan={resources[section].columns.length+1} className="admin-empty">Belum ada data. Tambahkan data pertama melalui tombol di atas.</td></tr>}        </tbody></table></div>}

      </div>}
              {selectedTrip && <section className="admin-editor trip-team-panel">
  <div className="admin-editor-head"><div><span className="admin-kicker">TRIP OPERATIONS WORKSPACE</span><h3>{selectedTrip.title}</h3><p>{selectedTrip.start_date || "Tanggal belum diatur"} · {selectedTrip.meeting_point || "Meeting point belum diatur"}</p></div><button type="button" className="admin-action" onClick={()=>setSelectedTrip(null)}>Tutup</button></div>
  <div className="trip-ops-tabs">{[["overview","Ringkasan"],["checklist","Kesiapan"],["manifest","Manifest"],["finance","Booking & Pembayaran"],["notes","Catatan Trip Leader"],["report","Laporan pasca-trip"],["team","Tim"]].map(([key,label])=><button type="button" key={key} className={tripOpsTab===key?"active":""} onClick={()=>setTripOpsTab(key)}>{label}</button>)}</div>
  {tripOpsBusy && <p>Memuat data operasional…</p>}
  {tripOpsTab==="overview" && <div className="trip-ops-section">
    <div className="trip-ops-status-card"><div><span>STATUS OPERASIONAL</span><span className={"trip-status-badge status-"+tripOpsStatus}>{({persiapan:"Persiapan",siap_berangkat:"Siap berangkat",berlangsung:"Berlangsung",selesai:"Selesai"})[tripOpsStatus]}</span></div><select value={tripOpsStatus} onChange={e=>saveTripOpsStatus(e.target.value)}>{[["persiapan","Persiapan"],["siap_berangkat","Siap berangkat"],["berlangsung","Berlangsung"],["selesai","Selesai"]].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></div>
    <div className="trip-ops-metrics"><div><span>Booking</span><strong>{tripBookings.length}</strong></div><div><span>Peserta</span><strong>{tripManifest.length}</strong></div><div><span>Pembayaran terverifikasi</span><strong>Rp {formatIDR(tripPayments.filter(p=>p.verified_at).reduce((s,p)=>s+Number(p.amount||0),0))}</strong></div><div><span>Checklist</span><strong>{tripChecklist.filter(x=>x.is_completed).length}/{tripChecklist.length}</strong></div></div>
    <div className="trip-ops-progress"><strong>Kesiapan {tripChecklist.length?Math.round(tripChecklist.filter(x=>x.is_completed).length/tripChecklist.length*100):0}%</strong><div className="trip-quota-track"><i style={{width:(tripChecklist.length?tripChecklist.filter(x=>x.is_completed).length/tripChecklist.length*100:0)+"%"}}/></div></div>
  </div>}
  {tripOpsTab==="checklist" && <div className="trip-ops-section"><h4>Checklist kesiapan operasional</h4>{tripChecklist.map(item=><label className="trip-check-item" key={item.id}><input type="checkbox" checked={item.is_completed} onChange={e=>saveTripChecklist(item,e.target.checked)}/><span><strong>{item.item_label}</strong><small>{item.category}</small></span><em>{item.is_completed?"Selesai":"Belum selesai"}</em></label>)}</div>}
  {tripOpsTab==="manifest" && <div className="trip-ops-section"><div className="trip-manifest-heading"><div><h4>Manifest peserta · {tripManifest.length} orang</h4><p>Status peserta mengikuti status booking dan pembayaran yang tercatat di CMS.</p></div><div className="trip-manifest-legend"><span className="manifest-status manifest-book">BOOK</span><span className="manifest-status manifest-paid">PAID</span><span className="manifest-status manifest-cancel">CANCEL</span></div></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Nama peserta</th><th>Booking</th><th>Telepon pemesan</th><th>Email pemesan</th><th>Status</th><th>Kontak darurat</th></tr></thead><tbody>{tripManifest.map(p=>{const booking=tripBookings.find(b=>b.id===p.booking_id);const cancelled=["cancelled","canceled"].includes(String(booking?.booking_status||"").toLowerCase());const fullyPaid=String(booking?.payment_status||"").toLowerCase()==="paid"||(Number(booking?.total_amount||0)>0&&Number(booking?.paid_amount||0)>=Number(booking?.total_amount||0));const status=cancelled?"CANCEL":fullyPaid?"PAID":"BOOK";return <tr key={p.id}><td>{p.full_name}</td><td>{booking?.booking_code||"—"}</td><td>{p.phone||booking?.booker_phone||"—"}</td><td>{p.email||booking?.booker_email||"—"}</td><td><span className={"manifest-status "+(status==="CANCEL"?"manifest-cancel":status==="PAID"?"manifest-paid":"manifest-book")}>{status}</span></td><td>{p.emergency_contact_name||"—"} {p.emergency_contact_phone||""}</td></tr>})}{!tripManifest.length&&<tr><td colSpan="6" className="admin-empty">Belum ada peserta terdaftar.</td></tr>}</tbody></table></div></div>}
  {tripOpsTab==="finance" && <div className="trip-ops-section"><h4>Booking dan pembayaran</h4><div className="trip-ops-metrics"><div><span>Total tagihan</span><strong>Rp {formatIDR(tripBookings.reduce((s,b)=>s+Number(b.total_amount||0),0))}</strong></div><div><span>Dibayar terverifikasi</span><strong>Rp {formatIDR(tripPayments.filter(p=>p.verified_at).reduce((s,p)=>s+Number(p.amount||0),0))}</strong></div><div><span>Menunggu verifikasi</span><strong>{tripPayments.filter(p=>!p.verified_at).length}</strong></div><div><span>Booking terkonfirmasi</span><strong>{tripBookings.filter(b=>b.booking_status==="confirmed").length}</strong></div></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Kode</th><th>Pemesan</th><th>Status</th><th>Tagihan</th><th>Dibayar</th><th>Sisa</th></tr></thead><tbody>{tripBookings.map(b=><tr key={b.id}><td>{b.booking_code}</td><td>{b.booker_name}</td><td>{b.booking_status} · {b.payment_status}</td><td>Rp {formatIDR(b.total_amount)}</td><td>Rp {formatIDR(b.paid_amount)}</td><td>Rp {formatIDR(Math.max(0,Number(b.total_amount||0)-Number(b.paid_amount||0)))}</td></tr>)}{!tripBookings.length&&<tr><td colSpan="6" className="admin-empty">Belum ada booking.</td></tr>}</tbody></table></div></div>}
  {tripOpsTab==="notes" && <div className="trip-ops-section"><h4>Catatan Trip Leader</h4><form className="trip-note-form" onSubmit={saveTripNote}><textarea value={tripNoteText} onChange={e=>setTripNoteText(e.target.value)} placeholder="Catat kondisi lapangan, perubahan jadwal, kendala, atau informasi penting…" required/><button className="admin-primary compact">Simpan catatan</button></form>{tripNotes.map(n=><article className="trip-note-entry" key={n.id}><small>{n.note_type} · {new Date(n.created_at).toLocaleString("id-ID")}</small><p>{n.note_text}</p></article>)}{!tripNotes.length&&<p>Belum ada catatan.</p>}</div>}
  {tripOpsTab==="report" && <div className="trip-ops-section"><h4>Laporan pasca-trip</h4><form className="trip-report-form" onSubmit={saveTripReport}><label>Jumlah peserta aktual<input type="number" min="0" value={tripReportForm.actual_participant_count} onChange={e=>setTripReportForm({...tripReportForm,actual_participant_count:e.target.value})}/></label>{[["summary","Ringkasan perjalanan"],["highlights","Hal yang berjalan baik"],["issues","Kendala dan insiden"],["recommendations","Evaluasi dan rekomendasi"],["vendor_evaluation","Evaluasi vendor"]].map(([key,label])=><label key={key}>{label}<textarea value={tripReportForm[key]} onChange={e=>setTripReportForm({...tripReportForm,[key]:e.target.value})}/></label>)}<button className="admin-primary compact">Simpan laporan</button></form></div>}
  {tripOpsTab==="team" && <div className="trip-ops-section"><div className="trip-team-heading"><div><h4>Tim perjalanan</h4><p>Pilih akun aktif dengan jabatan operasional untuk ditugaskan ke trip ini.</p></div><button type="button" className="admin-action" disabled={assignmentBusy} onClick={()=>openTripTeam(selectedTrip)}><RefreshCw size={14}/> Muat ulang</button></div><form className="trip-assignment-form" onSubmit={addTripAssignment}><label>Anggota aktif<select value={assignmentMemberId} onChange={e=>setAssignmentMemberId(e.target.value)} disabled={assignmentBusy||!assignableMembers.some(m=>!tripAssignments.some(a=>a.profile_id===m.profile_id))}><option value="">Pilih anggota tim</option>{assignableMembers.filter(m=>!tripAssignments.some(a=>a.profile_id===m.profile_id)).map(m=><option key={m.profile_id} value={m.profile_id}>{m.full_name} · {m.role_name}</option>)}</select></label><button className="admin-primary compact" disabled={assignmentBusy||!assignmentMemberId}><Plus size={15}/>Tugaskan</button></form>{assignableMembers.length===0&&<div className="trip-team-empty"><strong>Belum ada anggota yang memenuhi syarat.</strong><p>Pastikan akun Trip Leader, Teman Perjalanan, Trip Manager, atau Operator Trip sudah disetujui dan berstatus Aktif di menu Pengguna & Role. Setelah itu klik Muat ulang.</p></div>}{tripAssignments.map(a=><div className="trip-assignment-row" key={a.id}><strong>{assignableMembers.find(m=>m.profile_id===a.profile_id)?.full_name||"Anggota tim"}</strong><span>{assignableMembers.find(m=>m.profile_id===a.profile_id)?.role_name||a.assignment_role}</span><button type="button" className="admin-action danger" disabled={assignmentBusy} onClick={()=>removeTripAssignment(a)}>Lepas</button></div>)}</div>}
</section>}

    </section>
  </main>;
}
