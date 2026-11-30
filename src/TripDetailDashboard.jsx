import React, { useEffect, useMemo, useState } from "react";
import { supabase } from "./lib/supabase";
import { ArrowLeft, RefreshCw, Users, ClipboardCheck, CreditCard, FileText, UserRound, Pencil, CalendarDays } from "lucide-react";

const money = value => new Intl.NumberFormat("id-ID",{maximumFractionDigits:0}).format(Number(value||0));
const dateLabel = value => value ? new Date(value+"T00:00:00").toLocaleDateString("id-ID",{day:"numeric",month:"long",year:"numeric"}) : "Belum diatur";
const roleLabel = value => ({trip_leader:"Trip Leader",operator_trip:"Operator Trip",trip_coordinator:"Trip Coordinator",travel_companion:"Teman Perjalanan",mindful_facilitator:"Mindful Facilitator",trip_manager:"Trip Manager"}[value] || value || "Peran belum ditentukan");

export default function TripDetailDashboard({schedule, product, onBack, onEdit}) {
  const [loading,setLoading]=useState(true);
  const [refreshing,setRefreshing]=useState(false);
  const [error,setError]=useState("");
  const [dataWarnings,setDataWarnings]=useState({});
  const [checklist,setChecklist]=useState([]);
  const [assignments,setAssignments]=useState([]);
  const [profiles,setProfiles]=useState({});
  const [bookings,setBookings]=useState([]);
  const [participants,setParticipants]=useState([]);
  const [payments,setPayments]=useState([]);
  const [operations,setOperations]=useState(null);
  const [report,setReport]=useState(null);
  const [notes,setNotes]=useState([]);
  const [tab,setTab]=useState("overview");

  const load=async()=>{
    setRefreshing(true);setError("");
    try{
      const [c,a,b,o,r,n]=await Promise.all([
        supabase.from("trip_checklist_items").select("*").eq("trip_schedule_id",schedule.id).order("sort_order"),
        supabase.from("cms_trip_assignments").select("*").eq("trip_schedule_id",schedule.id).order("assigned_at"),
        supabase.from("bookings").select("*").eq("trip_schedule_id",schedule.id).order("created_at"),
        supabase.from("trip_operations").select("*").eq("trip_schedule_id",schedule.id).maybeSingle(),
        supabase.from("trip_post_reports").select("*").eq("trip_schedule_id",schedule.id).maybeSingle(),
        supabase.from("trip_leader_notes").select("*").eq("trip_schedule_id",schedule.id).order("created_at",{ascending:false})
      ]);
      for(const x of [c,a,b,o,r,n])if(x.error)throw x.error;
      setChecklist(c.data||[]);setAssignments(a.data||[]);setBookings(b.data||[]);setOperations(o.data|      const bookingIds=(b.data||[]).filter(x=>x.booking_status!=="cancelled").map(x=>x.id);
      if(bookingIds.length){
        const p=await supabase.from("participants").select("id,booking_id,full_name,phone,email").in("booking_id",bookingIds);
        if(p.error){setParticipants([]);setDataWarnings(old=>({...old,participants:"Akses manifest peserta dibatasi oleh izin akun."}));}
        else{setParticipants(p.data||[]);setDataWarnings(old=>({...old,participants:""}));}
        const pe=await supabase.from("payments").select("id,booking_id,payment_type,amount,verified_at").in("booking_id",bookingIds);
        if(pe.error){setPayments([]);setDataWarnings(old=>({...old,payments:"Ringkasan pembayaran tidak tersedia untuk role akun ini."}));}
        else{setPayments(pe.data||[]);setDataWarnings(old=>({...old,payments:""}));}
      }else{setParticipants([]);setPayments([]);}
      // Profile directory is intentionally optional: profile RLS may hide other team members.
      const profileIds=(a.data||[]).map(x=>x.profile_id).filter(Boolean);
      if(profileIds.length){
        const pr=await supabase.from("profiles").select("id,full_name").in("id",profileIds);
        if(pr.error){setProfiles({});setDataWarnings(old=>({...old,team:"Nama anggota tim disembunyikan oleh izin direktori akun."}));}
        else{setProfiles(Object.fromEntries((pr.data||[]).map(x=>[x.id,x])));setDataWarnings(old=>({...old,team:""}));}
      }else setProfiles({});
[]).map(x=>[x.id,x])));
      }else setProfiles({});
    }catch(e){setError(e.message||"Data operasional trip gagal dimuat.");}
    finally{setLoading(false);setRefreshing(false);}
  };
  useEffect(()=>{load();},[schedule.id]);
  const done=checklist.filter(x=>x.is_completed).length;
  const checklistPct=checklist.length?Math.round(done/checklist.length*100):0;
  const quota=Number(schedule.quota||0);
  const participantCount=participants.length;
  const remaining=Math.max(0,quota-participantCount);
  const teamRoles=["trip_leader","operator_trip","travel_companion","trip_manager"];
  const roleCoverage=teamRoles.filter(role=>assignments.some(a=>a.assignment_role===role)).length;
  const teamPct=Math.round(roleCoverage/teamRoles.length*100);
  const verifiedPaid=payments.filter(p=>p.verified_at&&p.payment_type!=="refund").reduce((sum,p)=>sum+Number(p.amount||0),0)-payments.filter(p=>p.verified_at&&p.payment_type==="refund").reduce((sum,p)=>sum+Number(p.amount||0),0);
  const confirmed=bookings.filter(b=>b.booking_status==="confirmed").length;
  const reportComplete=Boolean(report?.summary || report?.actual_participant_count!=null);
  const kpi=useMemo(()=>[
    {label:"Kesiapan checklist",value:checklistPct,detail:checklist.length?done+" dari "+checklist.length+" item selesai":"Checklist belum tersedia"},
    {label:"Kelengkapan peran tim",value:teamPct,detail:roleCoverage+" dari "+teamRoles.length+" peran terisi"},
    {label:"Administrasi peserta",value:bookings.length?Math.min(100,Math.round(participants.length/Math.max(1,bookings.reduce((s,b)=>s+Number(b.participant_count||0),0))*100)):0,detail:participants.length+" data peserta dari "+bookings.length+" booking"},
    {label:"Laporan pasca-trip",value:reportComplete?100:0,detail:reportComplete?"Laporan sudah mulai diisi":"Laporan belum diisi"}
  ],[checklistPct,done,checklist.length,teamPct,roleCoverage,bookings,participants,reportComplete]);
  const toggleChecklist=async(item,checked)=>{
    setError("");
    setChecklist(old=>old.map(x=>x.id===item.id?{...x,is_completed:checked}:x));
    const {error:e}=await supabase.from("trip_checklist_items").update({is_completed:checked,completed_by:checked?(await supabase.auth.getUser()).data.user?.id:null,completed_at:checked?new Date().toISOString():null}).eq("id",item.id);
    if(e){setChecklist(old=>old.map(x=>x.id===item.id?{...x,is_completed:!checked}:x));setError(e.message);}
  };
  const tabs=[["overview","Ringkasan"],["checklist","Checklist"],["team","Tim"],["participants","Peserta"],["kpi","KPI Operator"],["report","Laporan"]];
  return <div className="admin-content trip-detail-dashboard">
    <div className="admin-content-head">
      <div><span className="nt-page-eyebrow">TRIP OPERATIONS · DETAIL JADWAL</span><h2>{schedule.title||product?.title||"Detail Trip"}</h2><p>{dateLabel(schedule.start_date)}{schedule.end_date?" – "+dateLabel(schedule.end_date):""} · {schedule.meeting_point||product?.meeting_point||"Meeting point belum ditentukan"}</p></div>
      <div className="admin-top-actions"><button className="admin-action" onClick={onBack}><ArrowLeft size={15}/> Daftar Trip</button><button className="admin-action" onClick={load} disabled={refreshing}><RefreshCw size={15}/> Refresh</button><button className="admin-primary compact" onClick={()=>onEdit(product)} disabled={!product}><Pencil size={15}/> Edit Trip</button></div>
    </div>
    {error&&<div className="admin-alert">{error}</div>}
    {Object.values(dataWarnings).filter(Boolean).map((warning,i)=><div className="admin-alert" key={i}>{warning}</div>)}
    <div className="trip-detail-kpis">
      <div><span>Kuota tersisa</span><strong>{remaining}</strong><small>{participantCount} peserta terdaftar / {quota||"—"} kuota</small></div>
      <div><span>Progress checklist</span><strong>{checklistPct}%</strong><small>{done}/{checklist.length} item selesai</small></div>
      <div><span>Anggota tim</span><strong>{assignments.length}</strong><small>{roleCoverage}/{teamRoles.length} peran operasional terisi</small></div>
      <div><span>Booking terkonfirmasi</span><strong>{confirmed}</strong><small>{bookings.length} total booking</small></div>
    </div>
    <nav className="trip-detail-tabs">{tabs.map(([key,label])=><button key={key} type="button" className={tab===key?"active":""} onClick={()=>setTab(key)}>{label}</button>)}</nav>
    {loading?<div className="admin-empty-state">Memuat data operasional trip…</div>:<>
      {tab==="overview"&&<div className="trip-detail-grid">
        <section className="admin-panel"><h3><CalendarDays size={18}/> Status operasional</h3><strong className="trip-detail-status">{({persiapan:"Persiapan",siap_berangkat:"Siap berangkat",berlangsung:"Berlangsung",selesai:"Selesai"})[operations?.operational_status]||"Persiapan"}</strong><p>Status ini dikelola melalui workspace operasional trip.</p><div className="trip-detail-progress-list">{kpi.map(x=><div key={x.label}><div><b>{x.label}</b><strong>{x.value}%</strong></div><div className="trip-quota-track"><i style={{width:x.value+"%"}}/></div><small>{x.detail}</small></div>)}</div></section>
        <section className="admin-panel"><h3><CreditCard size={18}/> Ringkasan keuangan</h3>{dataWarnings.payments&&<p>{dataWarnings.payments}</p>}<div className="trip-detail-money"><span>Harga per peserta</span><strong>Rp {money(schedule.price_per_person)}</strong></div><div className="trip-detail-money"><span>Booking fee per peserta</span><strong>Rp {money(schedule.booking_fee_per_person)}</strong></div><div className="trip-detail-money"><span>Pembayaran terverifikasi</span><strong>Rp {money(verifiedPaid)}</strong></div><div className="trip-detail-money"><span>Total tagihan booking</span><strong>Rp {money(bookings.reduce((s,b)=>s+Number(b.total_amount||0),0))}</strong></div></section>
      </div>}
      {tab==="checklist"&&<section className="admin-panel"><h3><ClipboardCheck size={18}/> Checklist kesiapan trip</h3>{checklist.length?checklist.map(item=><label className="trip-check-item" key={item.id}><input type="checkbox" checked={Boolean(item.is_completed)} onChange={e=>toggleChecklist(item,e.target.checked)}/><span><strong>{item.item_label}</strong><small>{item.category||"Operasional"}{item.completed_at?" · "+new Date(item.completed_at).toLocaleString("id-ID"):""}</small></span><em>{item.is_completed?"Selesai":"Belum selesai"}</em></label>):<p>Belum ada item checklist untuk jadwal ini.</p>}</section>}
      {tab==="team"&&<section className="admin-panel"><h3><Users size={18}/> Progress tim perjalanan</h3><p>{assignments.length} anggota ditugaskan pada jadwal ini.</p>{dataWarnings.team&&<p className="trip-detail-kpi-note">{dataWarnings.team}</p>}{teamRoles.map(role=>{const rows=assignments.filter(a=>a.assignment_role===role);return <div className="trip-detail-team-row" key={role}><strong>{roleLabel(role)}</strong><span>{rows.length?rows.map(a=>profiles[a.profile_id]?.full_name||"Anggota tim").join(", "):"Belum ditugaskan"}</span></div>;})}</section>}
      {tab==="participants"&&<section className="admin-panel"><h3><UserRound size={18}/> Manifest peserta ({participants.length})</h3>{dataWarnings.participants&&<p>{dataWarnings.participants}</p>}<div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Nama</th><th>Telepon</th><th>Email</th><th>Booking</th></tr></thead><tbody>{participants.map(p=><tr key={p.id}><td>{p.full_name}</td><td>{p.phone||"—"}</td><td>{p.email||"—"}</td><td>{bookings.find(b=>b.id===p.booking_id)?.booking_code||"—"}</td></tr>)}{!participants.length&&<tr><td colSpan="4">Belum ada peserta terdaftar.</td></tr>}</tbody></table></div></section>}
      {tab==="kpi"&&<section className="admin-panel"><h3><ClipboardCheck size={18}/> KPI Operator Trip</h3><p>Indikator ini menunjukkan progres yang tercatat pada sistem, bukan penilaian subjektif atau skor akhir individu.</p><div className="trip-detail-progress-list">{kpi.map(x=><div key={x.label}><div><b>{x.label}</b><strong>{x.value}%</strong></div><div className="trip-quota-track"><i style={{width:x.value+"%"}}/></div><small>{x.detail}</small></div>)}</div><div className="trip-detail-kpi-note"><b>Catatan evaluasi:</b> KPI individu Trip Leader akan ditampilkan setelah penugasan peran dan identitas pelaksana tercatat secara konsisten. Saat ini data yang ditampilkan adalah progres operasional jadwal.</div></section>}
      {tab==="report"&&<section className="admin-panel"><h3><FileText size={18}/> Laporan pasca-trip</h3>{report?<><p>{report.summary||"Ringkasan belum diisi."}</p><p><b>Peserta aktual:</b> {report.actual_participant_count??"Belum dicatat"}</p><p><b>Kendala:</b> {report.issues||"Tidak ada catatan kendala."}</p></>:<p>Laporan pasca-trip belum tersedia. Gunakan workspace operasional untuk mengisi laporan.</p>}{notes.length>0&&<><h4>Catatan Trip Leader</h4>{notes.map(n=><article className="trip-note-entry" key={n.id}><small>{new Date(n.created_at).toLocaleString("id-ID")}</small><p>{n.note_text}</p></article>)}</>}</section>}
    </>}
  </div>;
}
