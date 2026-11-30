import React, { useEffect, useState } from "react";
import { supabase } from "./lib/supabase";
import { LogIn, LockKeyhole } from "lucide-react";
import "./admin.css";

export default function ResetPassword() {
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!supabase) {
      setError("Layanan autentikasi belum dikonfigurasi.");
      return;
    }
    let active = true;
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "PASSWORD_RECOVERY" || session) setReady(true);
    });
    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return;
      if (sessionError) setError("Tautan pemulihan tidak valid atau sudah kedaluwarsa. Minta tautan baru dari halaman login.");
      else if (data.session) setReady(true);
      else setError("Sesi pemulihan tidak ditemukan. Minta tautan reset password yang baru dari halaman login.");
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (password.length < 8) {
      setError("Password minimal 8 karakter.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Konfirmasi password belum sama.");
      return;
    }
    setBusy(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) setError(updateError.message);
    else {
      await supabase.auth.signOut();
      setPassword("");
      setConfirmPassword("");
      setNotice("Password berhasil diperbarui. Silakan masuk kembali ke CMS menggunakan password baru.");
    }
    setBusy(false);
  }

  return <main className="admin-shell"><form className="admin-login" onSubmit={handleSubmit}>
    <a className="admin-back" href="/admin">← Kembali ke login CMS</a>
    <div className="admin-mark">BABAGI <span>CMS</span></div>
    <div className="admin-kicker">ACCOUNT RECOVERY</div>
    <h1>Password baru.</h1>
    <p>Buat password baru untuk akun CMS BABAGI. Gunakan minimal 8 karakter.</p>
    {error && <div className="admin-alert">{error}</div>}
    {notice && <div className="admin-notice">{notice}</div>}
    {!notice && <>
      <label>Password baru<input type="password" autoComplete="new-password" minLength={8} required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Minimal 8 karakter" disabled={!ready || busy}/></label>
      <label>Konfirmasi password<input type="password" autoComplete="new-password" minLength={8} required value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} placeholder="Ulangi password baru" disabled={!ready || busy}/></label>
      <button className="admin-primary" disabled={!ready || busy}><LockKeyhole size={16}/>{busy ? "Menyimpan…" : "Simpan password baru"}</button>
    </>}
    {notice && <a className="admin-primary" href="/admin"><LogIn size={16}/> Masuk CMS</a>}
  </form></main>;
}
