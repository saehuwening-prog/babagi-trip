import React, { useEffect, useMemo, useState } from "react";
import { supabase } from "./lib/supabase";
import { ArrowLeft, RefreshCw, Users, ClipboardCheck, CreditCard, FileText, UserRound, Pencil, CalendarDays, UserPlus, Trash2, Plus } from "lucide-react";

const money = value => new Intl.NumberFormat("id-ID",{maximumFractionDigits:0}).format(Number(value||0));
const dateLabel = value => value ? new Date(value+"T00:00:00").toLocaleDateString("id-ID",{day:"numeric",month:"long",year:"numeric"}) : "Belum diatur";
const roleLabel = value => ({trip_leader:"Trip Leader",operator_trip:"Operator Trip",trip_coordinator:"Trip Coordinator",travel_companion:"Teman Perjalanan",mindful_facilitator:"Mindful Facilitator",trip_manager:"Trip Manager"}[value] || value || "Peran belum ditentukan");

export default function TripDetailDashboard({schedule,product,onBack,onEdit}) {
  const [loading,setLoading]=useState(true),[refreshing,setRefreshing]=useState(false);
  const [error,setError]=useState(""),[warnings,setWarnings]=useState({});
  const [checklist,setChecklist]=useState([]),[assignments,setAssignments]=useState([]);
  const [newChecklistLabel,setNewChecklistLabel]=useState(""),[newChecklistCategory,setNewChecklistCategory]=useState("operasional"),[checklistBusy,setChecklistBusy]=useState(false);
  const [profiles,setProfiles]=useState({}),[bookings,setBookings]=useState([]);
  const [participants,setParticipants]=useState([]),[payments,setPayments]=useState([]);
  const [operations,setOperations]=useState(null),[report,setReport]=useState(null),[notes,setNotes]=useState([]);
  const [tab,setTab]=useState("overview");
  const [teamMembers,setTeamMembers]=useState([]),[teamMemberId,setTeamMemberId]=useState(""),[teamRole,setTeamRole]=useState(""),[teamNotes,setTeamNotes]=useState(""),[teamBusy,setTeamBusy]=useState(false);
  const [noteText,setNoteText]=useState("");
  const [noteType,setNoteType]=useState("operasional");
  const [noteBusy,setNoteBusy]=useState(false);

  const load=async()=>{
    setRefreshing(true);setError("");setWarnings({});
    try {
      const results=await Promise.all([
        supabase.from("trip_checklist_items").select("*").eq("trip_schedule_id",schedule.id).order("sort_order"),
        supabase.from("cms_trip_assignments").select("*").eq("trip_schedule_id",schedule.id).order("assigned_at"),
        supabase.from("bookings").select("*").eq("trip_schedule_id",schedule.id).order("created_at"),
        supabase.from("trip_operations").select("*").eq("trip_schedule_id",schedule.id).maybeSingle(),
        supabase.from("trip_post_reports").select("*").eq("trip_schedule_id",schedule.id).maybeSingle(),
        supabase.from("trip_leader_notes").select("*").eq("trip_schedule_id",schedule.id).order("created_at",{ascending:false})
      ]);
      const [c,a,b,o,r,n]=results;
      for(const result of results) if(result.error) throw result.error;
      setChecklist(c.data||[]);setAssignments(a.data||[]);setBookings(b.data||[]);
      setOperations(o.data||null);setReport(r.data||null);setNotes(n.data||[]);

      const activeBookingIds=(b.data||[]).filter(x=>x.booking_status!=="cancelled").map(x=>x.id);
      if(activeBookingIds.length) {
        const [p,pe]=await Promise.all([
          supabase.from("participants").select("id,booking_id,full_name,phone,email").in("booking_id",activeBookingIds),
          supabase.from("payments").select("id,booking_id,payment_type,amount,verified_at").in("booking_id",activeBookingIds)
        ]);
        if(p.error){setParticipants([]);setWarnings(old=>({...old,participants:"Manifest peserta tidak dapat diakses oleh role akun ini."}));}
        else setParticipants(p.data||[]);
        if(pe.error){setPayments([]);setWarnings(old=>({...old,payments:"Ringkasan pembayaran tidak dapat diakses oleh role akun ini."}));}
        else setPayments(pe.data||[]);
      } else {setParticipants([]);setPayments([]);}

      const memberResult=await supabase.rpc("list_trip_assignable_members");
      if(memberResult.error){setTeamMembers([]);setProfiles({});setWarnings(old=>({...old,team:memberResult.error.message||"Daftar anggota internal tidak dapat diakses."}));}
      else {
        const members=memberResult.data||[];
        setTeamMembers(members);
        setProfiles(Object.fromEntries(members.map(x=>[x.profile_id,{id:x.profile_id,full_name:x.full_name,role_key:x.role_key,role_name:x.role_name}])));
        setWarnings(old=>({...old,team:""}));
        setTeamMemberId(current=>current||members.find(m=>!(a.data||[]).some(x=>x.profile_id===m.profile_id))?.profile_id||"");
      }
    } catch(e) {
      setError(e.message||"Data operasional trip gagal dimuat.");
    } finally {setLoading(false);setRefreshing(false);}
  };
  useEffect(()=>{load();},[schedule.id]);

  const done=checklist.filter(x=>x.is_completed).length;
  const checklistPct=checklist.length?Math.round(done/checklist.length*100):0;
  const quota=Number(schedule.quota||0),participantCount=participants.length;
  const remaining=Math.max(0,quota-participantCount);
  const teamRoles=["trip_leader","operator_trip","travel_companion","trip_manager"];
  const roleCoverage=teamRoles.filter(role=>assignments.some(a=>a.assignment_role===role)).length;
  const teamPct=Math.round(roleCoverage/teamRoles.length*100);
  const verifiedPaid=payments.filter(p=>p.verified_at&&p.payment_type!=="refund").reduce((sum,p)=>sum+Number(p.amount||0),0)-payments.filter(p=>p.verified_at&&p.payment_type==="refund").reduce((sum,p)=>sum+Number(p.amount||0),0);
  const confirmed=bookings.filter(b=>b.booking_status==="confirmed").length;
  const reportComplete=Boolean(report?.summary||report?.actual_participant_count!=null);
  const activeBookings=bookings.filter(b=>b.booking_status!=="cancelled");
  const expectedParticipants=activeBookings.reduce((sum,b)=>sum+Number(b.participant_count||0),0);
  const verifiedByBooking=payments.filter(p=>p.verified_at&&p.payment_type!=="refund").reduce((acc,p)=>({...acc,[p.booking_id]:(acc[p.booking_id]||0)+Number(p.amount||0)}),{});
  const feeReady=activeBookings.every(b=>(verifiedByBooking[b.id]||0)>=Number(b.booking_fee_amount||0));
  const manifestReady=participants.length===expectedParticipants;
  const requiredRoles=["trip_leader","operator_trip","travel_companion"];
  const missingRoles=requiredRoles.filter(role=>!assignments.some(a=>a.assignment_role===role));
  const readinessChecks=[
    {label:"Checklist operasional selesai",ok:checklist.length>0&&checklist.every(x=>x.is_completed),detail:checklist.length?done+" dari "+checklist.length+" tugas selesai":"Checklist belum tersedia"},
    {label:"Trip Leader, Operator Trip, Teman Perjalanan ditugaskan",ok:missingRoles.length===0,detail:missingRoles.length?"Belum ada: "+missingRoles.map(roleLabel).join(", "):"Semua peran inti sudah terisi"},
    {label:"Manifest peserta lengkap",ok:manifestReady,detail:participants.length+" dari "+expectedParticipants+" data peserta"},
    {label:"Booking fee setiap booking terverifikasi",ok:feeReady,detail:activeBookings.length?activeBookings.filter(b=>(verifiedByBooking[b.id]||0)<Number(b.booking_fee_amount||0)).length+" booking belum memenuhi booking fee":"Belum ada booking aktif"}
  ];
  const canDepart=readinessChecks.every(x=>x.ok);
  const updateOperationalStatus=async(nextStatus)=>{
    if(nextStatus==="siap_berangkat"&&!canDepart){setError("Trip belum memenuhi seluruh syarat kesiapan keberangkatan.");return;}
    setError("");
    const {data:userData}=await supabase.auth.getUser();
    const payload={trip_schedule_id:schedule.id,operational_status:nextStatus,updated_by:userData?.user?.id||null,updated_at:new Date().toISOString()};
    const {data,error:updateError}=await supabase.from("trip_operations").upsert(payload,{onConflict:"trip_schedule_id"}).select("*").single();
    if(updateError){setError(updateError.message||"Status operasional gagal diperbarui.");return;}
    setOperations(data);
  };
  const kpi=useMemo(()=>[
    {label:"Kesiapan checklist",value:checklistPct,detail:checklist.length?done+" dari "+checklist.length+" item selesai":"Checklist belum tersedia"},
    {label:"Kelengkapan peran tim",value:teamPct,detail:roleCoverage+" dari "+teamRoles.length+" peran terisi"},
    {label:"Administrasi peserta",value:bookings.length?Math.min(100,Math.round(participants.length/Math.max(1,bookings.filter(b=>b.booking_status!=="cancelled").reduce((s,b)=>s+Number(b.participant_count||0),0))*100)):0,detail:participants.length+" data peserta tercatat"},
    {label:"Laporan pasca-trip",value:reportComplete?100:0,detail:reportComplete?"Laporan sudah mulai diisi":"Laporan belum diisi"}
  ],[checklistPct,done,checklist.length,teamPct,roleCoverage,bookings,participants,reportComplete]);

  const memberActivity=useMemo(()=>assignments.map(assignment=>{
    const member=profiles[assignment.profile_id]||{};
    const completedItems=checklist.filter(item=>item.is_completed&&item.completed_by===assignment.profile_id);
    const authoredNotes=notes.filter(note=>note.author_id===assignment.profile_id);
    const latestDates=[...completedItems.map(item=>item.completed_at),...authoredNotes.map(note=>note.created_at)].filter(Boolean).sort();
    return { ...assignment, memberName:member.full_name||"Anggota tim", completedCount:completedItems.length, noteCount:authoredNotes.length, latestActivity:latestDates.at(-1)||null };
  }),[assignments,profiles,checklist,notes]);

  const addTeamMember=async()=>{
    if(!teamMemberId||!teamRole)return;
    if(assignments.some(x=>x.assignment_role==="trip_leader")&&teamRole==="trip_leader"){
      setError("Jadwal ini sudah memiliki Trip Leader. Hapus atau ubah penugasan lama terlebih dahulu.");return;
    }
    setTeamBusy(true);setError("");
    try{
      const {data:userData}=await supabase.auth.getUser();
      const {error:e}=await supabase.from("cms_trip_assignments").insert({
        trip_schedule_id:schedule.id,profile_id:teamMemberId,assignment_role:teamRole,
        assigned_by:userData?.user?.id||null,notes:teamNotes.trim()||null
      });
      if(e)throw e;
      setTeamNotes("");setTeamRole("");
      await load();
    }catch(e){setError(e.message||"Penugasan anggota gagal disimpan.");}
    finally{setTeamBusy(false);}
  };
  const removeTeamMember=async(row)=>{
    if(!window.confirm("Hapus penugasan anggota ini dari jadwal trip? Akun staf tidak akan dihapus."))return;
    setTeamBusy(true);setError("");
    try{
      const {error:e}=await supabase.from("cms_trip_assignments").delete().eq("id",row.id);
      if(e)throw e;
      await load();
    }catch(e){setError(e.message||"Penugasan gagal dihapus.");}
    finally{setTeamBusy(false);}
  };

  const saveOperationalNote=async()=>{
    const text=noteText.trim();
    if(!text)return;
    setNoteBusy(true);setError("");
    try{
      const {data:userData,error:userError}=await supabase.auth.getUser();
      if(userError)throw userError;
      const authorId=userData?.user?.id;
      if(!authorId)throw new Error("Sesi akun tidak ditemukan. Silakan masuk kembali.");
      const {error:insertError}=await supabase.from("trip_leader_notes").insert({
        trip_schedule_id:schedule.id,
        author_id:authorId,
        note_type:noteType,
        note_text:text
      });
      if(insertError)throw insertError;
      setNoteText("");
      await load();
    }catch(e){setError(e.message||"Catatan operasional gagal disimpan.");}
    finally{setNoteBusy(false);}
  };

  const addChecklistItem=async(e)=>{
    e.preventDefault();
    const label=newChecklistLabel.trim();
    if(!label)return;
    setChecklistBusy(true);setError("");
    try{
      const nextOrder=checklist.reduce((max,item)=>Math.max(max,Number(item.sort_order||0)),0)+10;
      const {data,error:insertError}=await supabase.from("trip_checklist_items").insert({
        trip_schedule_id:schedule.id,item_label:label,category:newChecklistCategory,sort_order:nextOrder
      }).select("*").single();
      if(insertError)throw insertError;
      setChecklist(old=>[...old,data].sort((a,b)=>Number(a.sort_order||0)-Number(b.sort_order||0)));
      setNewChecklistLabel("");
    }catch(e){setError(e.message||"Item checklist gagal ditambahkan.");}
    finally{setChecklistBusy(false);}
  };

  const toggleChecklist=async(item,checked)=>{
    setError("");
    const {data:userData}=await supabase.auth.getUser();
    const userId=userData?.user?.id;
    setChecklist(old=>old.map(x=>x.id===item.id?{...x,is_completed:checked,completed_by:checked?userId:null,completed_at:checked?new Date().toISOString():null}:x));
    const {error:e}=await supabase.from("trip_checklist_items").update({is_completed:checked,completed_by:checked?userId:null,completed_at:checked?new Date().toISOString():null}).eq("id",item.id);
    if(e){setChecklist(old=>old.map(x=>x.id===item.id?item:x));setError(e.message);}
  };

  const updateChecklistItem=async(item,patch)=>{
    setError("");
    const {data,error:updateError}=await supabase.from("trip_checklist_items").update(patch).eq("id",item.id).select("*").single();
    if(updateError){setError(updateError.message||"Tugas gagal diperbarui.");return;}
    setChecklist(old=>old.map(x=>x.id===item.id?data:x));
  };

  const tabs=[["overview","Ringkasan"],["checklist","Checklist"],["team","Tim"],["participants","Peserta"],["kpi","KPI Operator"],["report","Laporan"]];
  return <div className="admin-content trip-detail-dashboard">
    <div className="admin-content-head">
      <div><span className="nt-page-eyebrow">TRIP OPERATIONS · DETAIL JADWAL</span><h2>{schedule.title||product?.title||"Detail Trip"}</h2><p>{dateLabel(schedule.start_date)}{schedule.end_date?" – "+dateLabel(schedule.end_date):""} · {schedule.meeting_point||product?.meeting_point||"Meeting point belum ditentukan"}</p></div>
      <div className="admin-top-actions"><button className="admin-action" onClick={onBack}><ArrowLeft size={15}/> Daftar Trip</button><button className="admin-action" onClick={load} disabled={refreshing}><RefreshCw size={15}/> Refresh</button><button className="admin-primary compact" onClick={()=>onEdit(product)} disabled={!product}><Pencil size={15}/> Edit Trip</button></div>
    </div>
    {error&&<div className="admin-alert">{error}</div>}
    {Object.values(warnings).filter(Boolean).map((warning,i)=><div className="admin-alert" key={i}>{warning}</div>)}
    <div className="trip-detail-kpis">
      <div><span>Kuota tersisa</span><strong>{remaining}</strong><small>{participantCount} peserta terdaftar / {quota||"—"} kuota</small></div>
      <div><span>Progress checklist</span><strong>{checklistPct}%</strong><small>{done}/{checklist.length} item selesai</small></div>
      <div><span>Anggota tim</span><strong>{assignments.length}</strong><small>{roleCoverage}/{teamRoles.length} peran operasional terisi</small></div>
      <div><span>Booking terkonfirmasi</span><strong>{confirmed}</strong><small>{bookings.length} total booking</small></div>
    </div>
    <section className="trip-team-at-a-glance">
      <div className="trip-team-glance-heading"><div><h3><Users size={17}/> Tim yang bertugas</h3><span>{assignments.length} personel ditugaskan</span></div><button type="button" onClick={()=>setTab("team")}>Kelola Tim <span>→</span></button></div>
      <div className="trip-team-glance-grid">{teamRoles.map(role=>{const member=assignments.find(a=>a.assignment_role===role);return <div className="trip-team-glance-item" key={role}><small>{roleLabel(role)}</small><strong>{member?(profiles[member.profile_id]?.full_name||"Anggota tim"):"Belum ditugaskan"}</strong></div>;})}</div>
    </section>
        <nav className="trip-detail-tabs">{tabs.map(([key,label])=><button key={key} type="button" className={tab===key?"active":""} onClick={()=>setTab(key)}>{label}</button>)}</nav>
    {loading?<div className="admin-empty-state">Memuat data operasional trip…</div>:<>
      {tab==="overview"&&<div className="trip-detail-grid">
        <section className="admin-panel"><h3><CalendarDays size={18}/> Status & kesiapan keberangkatan</h3><strong className="trip-detail-status">{({persiapan:"Persiapan",siap_berangkat:"Siap berangkat",berlangsung:"Berlangsung",selesai:"Selesai"})[operations?.operational_status]||"Persiapan"}</strong><p>Trip hanya dapat dinyatakan siap berangkat setelah seluruh syarat di bawah terpenuhi.</p><div className="trip-readiness-list">{readinessChecks.map(item=><div className="trip-readiness-row" key={item.label}><span className={item.ok?"trip-readiness-ok":"trip-readiness-pending"}>{item.ok?"✓":"!"}</span><div><b>{item.label}</b><small>{item.detail}</small></div></div>)}</div>{operations?.operational_status!=="siap_berangkat"&&operations?.operational_status!=="berlangsung"&&operations?.operational_status!=="selesai"&&<button type="button" className="admin-primary compact" onClick={()=>updateOperationalStatus("siap_berangkat")} disabled={!canDepart}>Tandai Siap Berangkat</button>}{!canDepart&&<small className="trip-readiness-hint">Lengkapi seluruh persyaratan untuk mengaktifkan tombol.</small>}<div className="trip-detail-progress-list">{kpi.map(x=><div key={x.label}><div><b>{x.label}</b><strong>{x.value}%</strong></div><div className="trip-quota-track"><i style={{width:x.value+"%"}}/></div><small>{x.detail}</small></div>)}</div></section>
        <section className="admin-panel"><h3><CreditCard size={18}/> Ringkasan keuangan</h3>{warnings.payments&&<p>{warnings.payments}</p>}<div className="trip-detail-money"><span>Harga per peserta</span><strong>Rp {money(schedule.price_per_person)}</strong></div><div className="trip-detail-money"><span>Booking fee per peserta</span><strong>Rp {money(schedule.booking_fee_per_person)}</strong></div><div className="trip-detail-money"><span>Pembayaran terverifikasi</span><strong>Rp {money(verifiedPaid)}</strong></div><div className="trip-detail-money"><span>Total tagihan booking</span><strong>Rp {money(bookings.filter(b=>b.booking_status!=="cancelled").reduce((s,b)=>s+Number(b.total_amount||0),0))}</strong></div></section>
      </div>}
      {tab==="checklist"&&<section className="admin-panel"><div className="trip-checklist-heading"><div><h3><ClipboardCheck size={18}/> Checklist kesiapan trip</h3><p>{done} dari {checklist.length} tugas selesai · checklist standar otomatis tersedia untuk setiap jadwal</p></div><strong>{checklistPct}%</strong></div><form className="trip-checklist-add" onSubmit={addChecklistItem}><input value={newChecklistLabel} onChange={e=>setNewChecklistLabel(e.target.value)} placeholder="Tambah tugas khusus untuk trip ini…" required/><select value={newChecklistCategory} onChange={e=>setNewChecklistCategory(e.target.value)}><option value="operasional">Operasional</option><option value="vendor">Vendor</option><option value="transportasi">Transportasi</option><option value="tim">Tim</option><option value="peserta">Peserta</option><option value="keuangan">Keuangan</option><option value="perlengkapan">Perlengkapan</option><option value="komunikasi">Komunikasi</option><option value="keselamatan">Keselamatan</option></select><button className="admin-primary compact" disabled={checklistBusy||!newChecklistLabel.trim()}><Plus size={15}/>{checklistBusy?"Menambahkan…":"Tambah item"}</button></form>{checklist.length?checklist.map(item=><div className="trip-check-item trip-check-item-managed" key={item.id}><span className="trip-check-item-title"><strong>{item.item_label}</strong><small>{item.category||"Operasional"}{item.completed_at?" · Selesai "+new Date(item.completed_at).toLocaleString("id-ID"):""}</small></span><label className="trip-check-control"><small>Penanggung jawab</small><select value={item.assigned_to||""} onChange={e=>updateChecklistItem(item,{assigned_to:e.target.value||null})}><option value="">Belum ditugaskan</option>{assignments.map(a=><option key={a.profile_id} value={a.profile_id}>{profiles[a.profile_id]?.full_name||"Anggota tim"} · {roleLabel(a.assignment_role)}</option>)}</select></label><label className="trip-check-control"><small>Status tugas</small><select value={item.work_status|| (item.is_completed?"selesai":"belum_dimulai")} onChange={e=>updateChecklistItem(item,{work_status:e.target.value})}><option value="belum_dimulai">Belum dikerjakan</option><option value="sedang_dikerjakan">Sedang dikerjakan</option><option value="selesai">Selesai</option></select></label></div>):<p>Belum ada item checklist. Muat ulang jadwal untuk mengambil template standar.</p>}</section>}
      {tab==="team"&&<section className="admin-panel">
        <div className="trip-team-panel-head"><div><h3><Users size={18}/> Penugasan tim perjalanan</h3><p>{assignments.length} anggota ditugaskan pada jadwal ini. Akun staf dapat digunakan kembali di jadwal lain.</p></div></div>
        <div className="trip-team-assignment-form">
          <label>Anggota internal
            <select value={teamMemberId} onChange={e=>{const member=teamMembers.find(m=>m.profile_id===e.target.value);setTeamMemberId(e.target.value);setTeamRole(member?.role_key||"");}} disabled={teamBusy||!teamMembers.length}>
              <option value="">Pilih anggota staf</option>
              {teamMembers.filter(m=>!assignments.some(a=>a.profile_id===m.profile_id)).map(m=><option key={m.profile_id} value={m.profile_id}>{m.full_name} · {m.role_name}</option>)}
            </select>
          </label>
          <label>Peran dalam trip
            <select value={teamRole} onChange={e=>setTeamRole(e.target.value)} disabled={teamBusy}>
              <option value="">Pilih peran</option>
              {teamMembers.filter(m=>m.profile_id===teamMemberId&&teamRoles.includes(m.role_key)).map(m=><option key={m.role_key} value={m.role_key}>{roleLabel(m.role_key)}</option>)}
            </select>
          </label>
          <label className="trip-team-notes">Catatan (opsional)
            <input value={teamNotes} onChange={e=>setTeamNotes(e.target.value)} placeholder="Contoh: penanggung jawab rombongan 1"/>
          </label>
          <button className="admin-primary compact" type="button" onClick={addTeamMember} disabled={teamBusy||!teamMemberId||!teamRole}><UserPlus size={16}/> {teamBusy?"Menyimpan…":"Tambah Anggota"}</button>
        </div>
        {warnings.team&&<p className="trip-detail-kpi-note">{warnings.team}</p>}
        <div className="trip-team-assignment-list">
          {assignments.length?assignments.map(row=><div className="trip-team-assignment-row" key={row.id}>
            <div><strong>{profiles[row.profile_id]?.full_name||"Anggota tim"}</strong><span>{roleLabel(row.assignment_role)}</span>{row.notes&&<small>{row.notes}</small>}</div>
            <button className="admin-action" type="button" onClick={()=>removeTeamMember(row)} disabled={teamBusy}><Trash2 size={15}/> Hapus penugasan</button>
          </div>):<p>Belum ada anggota yang ditugaskan pada jadwal ini.</p>}
        </div>
        {!teamMembers.length&&!warnings.team&&<p className="trip-detail-kpi-note">Belum ada akun staf aktif dengan role yang dapat ditugaskan. Buat akun dan tetapkan role melalui menu Pengguna &amp; Role.</p>}
      </section>}
      {tab==="participants"&&<section className="admin-panel"><h3><UserRound size={18}/> Manifest peserta ({participants.length})</h3><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Nama peserta</th><th>Telepon pemesan</th><th>Email pemesan</th><th>Kode booking</th></tr></thead><tbody>{participants.map(p=>{const booking=bookings.find(b=>b.id===p.booking_id);return <tr key={p.id}><td>{p.full_name}</td><td>{booking?.booker_phone||p.phone||"—"}</td><td>{booking?.booker_email||p.email||"—"}</td><td>{booking?.booking_code||"—"}</td></tr>})}{!participants.length&&<tr><td colSpan="4">Belum ada peserta terdaftar.</td></tr>}</tbody></table></div></section>}
      {tab==="kpi"&&<section className="admin-panel"><h3><ClipboardCheck size={18}/> KPI & aktivitas tim</h3><p>Ringkasan progres jadwal dan aktivitas yang tercatat atas nama personel yang ditugaskan. Data ini bersifat faktual, bukan penilaian subjektif.</p><div className="trip-detail-progress-list">{kpi.map(x=><div key={x.label}><div><b>{x.label}</b><strong>{x.value}%</strong></div><div className="trip-quota-track"><i style={{width:x.value+"%"}}/></div><small>{x.detail}</small></div>)}</div><h4>Aktivitas per personel</h4>{memberActivity.length?<div className="trip-detail-table-wrap"><table><thead><tr><th>Personel</th><th>Peran</th><th>Checklist diselesaikan</th><th>Catatan dibuat</th><th>Aktivitas terakhir</th></tr></thead><tbody>{memberActivity.map(member=><tr key={member.id}><td><b>{member.memberName}</b></td><td>{roleLabel(member.assignment_role)}</td><td>{member.completedCount}</td><td>{member.noteCount}</td><td>{member.latestActivity?new Date(member.latestActivity).toLocaleString("id-ID"):"Belum ada aktivitas"}</td></tr>)}</tbody></table></div>:<p>Belum ada personel yang ditugaskan pada jadwal ini.</p>}<div className="trip-detail-kpi-note"><b>Catatan:</b> Aktivitas dihitung dari checklist yang diselesaikan dan catatan Trip Leader yang dibuat oleh akun personel terkait. Aktivitas yang belum dicatat atas akun masing-masing tidak masuk perhitungan.</div></section>}
      {tab==="report"&&<section className="admin-panel"><h3><FileText size={18}/> Laporan & catatan operasional</h3>
        <div className="trip-note-composer">
          <h4>Tambah catatan operasional</h4>
          <p>Catatan otomatis tersimpan atas nama akun yang sedang masuk.</p>
          <div className="trip-note-form-row">
            <label>Jenis catatan
              <select value={noteType} onChange={e=>setNoteType(e.target.value)} disabled={noteBusy}>
                <option value="operasional">Operasional</option><option value="peserta">Peserta</option><option value="insiden">Insiden</option><option value="vendor">Vendor</option><option value="transportasi">Transportasi</option>
              </select>
            </label>
            <label className="trip-note-text-label">Isi catatan
              <textarea value={noteText} onChange={e=>setNoteText(e.target.value)} placeholder="Tulis perkembangan, kendala, atau tindak lanjut di lapangan..." rows={3} disabled={noteBusy}/>
            </label>
            <button className="admin-primary compact" type="button" onClick={saveOperationalNote} disabled={noteBusy||!noteText.trim()}>{noteBusy?"Menyimpan…":"Simpan catatan"}</button>
          </div>
        </div>
        {report?<><h4>Ringkasan laporan pasca-trip</h4><p>{report.summary||"Ringkasan belum diisi."}</p><p><b>Peserta aktual:</b> {report.actual_participant_count??"Belum dicatat"}</p><p><b>Kendala:</b> {report.issues||"Tidak ada catatan kendala."}</p></>:<p>Laporan pasca-trip belum tersedia.</p>}
        <h4>Riwayat catatan ({notes.length})</h4>
        {notes.length?notes.map(n=><article className="trip-note-entry" key={n.id}><small>{profiles[n.author_id]?.full_name||"Personel"} · {({operasional:"Operasional",peserta:"Peserta",insiden:"Insiden",vendor:"Vendor",transportasi:"Transportasi"})[n.note_type]||"Catatan"} · {new Date(n.created_at).toLocaleString("id-ID")}</small><p>{n.note_text}</p></article>):<p>Belum ada catatan operasional untuk jadwal ini.</p>}
      </section>}
    </>}
  </div>;
}
