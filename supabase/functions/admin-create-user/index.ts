// BABAGI CMS secure user provisioning
// Required Supabase function secrets: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const respond = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return respond({ error: "Method tidak diizinkan." }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  // Use current Supabase named API keys. Legacy *_ANON_KEY and *_SERVICE_ROLE_KEY are deprecated.
  const publishableKeysRaw = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
  const secretKeysRaw = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (!supabaseUrl || !publishableKeysRaw || !secretKeysRaw) {
    console.error("CMS_CREATE_USER_KEYS_MISSING", {
      hasUrl: Boolean(supabaseUrl),
      hasPublishableKeys: Boolean(publishableKeysRaw),
      hasSecretKeys: Boolean(secretKeysRaw),
    });
    return respond({ error: "Konfigurasi API key Supabase belum lengkap di server." }, 500);
  }

  let publishableKey: string;
  let secretKey: string;
  try {
    publishableKey = JSON.parse(publishableKeysRaw).default;
    secretKey = JSON.parse(secretKeysRaw).default;
  } catch (error) {
    console.error("CMS_CREATE_USER_KEYS_PARSE_FAILED", error);
    return respond({ error: "Format API key Supabase tidak valid." }, 500);
  }
  if (!publishableKey || !secretKey) {
    return respond({ error: "Default publishable/secret API key Supabase tidak ditemukan." }, 500);
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return respond({ error: "Sesi admin tidak ditemukan." }, 401);

  const callerClient = createClient(supabaseUrl, publishableKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: callerData, error: callerError } = await callerClient.auth.getUser();
  if (callerError || !callerData.user) return respond({ error: "Sesi login tidak valid atau sudah berakhir." }, 401);

  const adminClient = createClient(supabaseUrl, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: actor, error: actorError } = await adminClient
    .from("profiles")
    .select("id,role,account_status,primary_role_id")
    .eq("id", callerData.user.id)
    .maybeSingle();
  if (actorError || !actor) {
    console.error("CMS_CREATE_USER_PROFILE_LOOKUP_FAILED", actorError?.message || "Profile not found", callerData.user.id);
    return respond({ error: "Profil pengguna tidak ditemukan atau gagal dibaca." }, 403);
  }

  // Every actor must have an active account, including legacy admins/owners.
  // Check status before evaluating any owner bypass.
  if (actor.account_status !== "active") {
    return respond({ error: "Akun Anda belum aktif." }, 403);
  }

  const { data: actorRole, error: actorRoleError } = actor.primary_role_id
    ? await adminClient.from("cms_roles").select("role_key").eq("id", actor.primary_role_id).maybeSingle()
    : { data: null, error: null };

  // Fail closed when a linked primary role cannot be resolved.
  if (actor.primary_role_id && actorRoleError) {
    console.error("CMS_CREATE_USER_ROLE_LOOKUP_FAILED", actorRoleError.message, actor.id);
    return respond({ error: "Jabatan akun tidak dapat diverifikasi. Silakan coba kembali." }, 403);
  }

  const isOwner = actor.role === "admin" || actorRole?.role_key === "owner";

  let canCreate = isOwner;
  if (!canCreate) {
    const { data: permissionGranted, error: permissionError } = await callerClient.rpc(
      "current_user_has_permission",
      { p_permission: "users.create" }
    );
    if (permissionError) {
      console.error("CMS_CREATE_USER_PERMISSION_CHECK_FAILED", permissionError.message);
    }
    canCreate = permissionGranted === true;
  }

  if (!canCreate) {
    console.error("CMS_CREATE_USER_FORBIDDEN", {
      actorId: actor.id,
      actorRole: actor.role,
      primaryRoleKey: actorRole?.role_key ?? null,
      roleLookupError: actorRoleError?.message ?? null,
    });
    return respond({ error: "Anda tidak memiliki izin membuat akun pengguna." }, 403);
  }

  const contentLength = Number(req.headers.get("content-length") || 0);
  if (contentLength > 16_384) return respond({ error: "Ukuran data formulir terlalu besar." }, 413);

  let input: { full_name?: string; email?: string; password?: string; role_key?: string };
  try { input = await req.json(); } catch { return respond({ error: "Data formulir tidak valid." }, 400); }
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return respond({ error: "Format data formulir tidak valid." }, 400);
  }

  const fullName = typeof input.full_name === "string" ? input.full_name.trim() : "";
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input.password === "string" ? input.password : "";
  const roleKey = typeof input.role_key === "string" ? input.role_key.trim() : "";

  if (fullName.length < 2 || fullName.length > 100) return respond({ error: "Nama lengkap harus 2–100 karakter." }, 400);
  if (email.length > 254 || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) return respond({ error: "Format email tidak valid." }, 400);
  if (password.length < 8 || password.length > 128) return respond({ error: "Password awal harus 8–128 karakter." }, 400);
  if (!["editor", "operator_trip"].includes(roleKey)) {
    return respond({ error: "Untuk tahap ini, hanya jabatan Editor Konten dan Operator Trip yang dapat dibuat dari formulir." }, 400);
  }

  const { data: role, error: roleError } = await adminClient
    .from("cms_roles").select("id,role_key,is_active").eq("role_key", roleKey).maybeSingle();
  if (roleError || !role || !role.is_active) return respond({ error: "Jabatan tidak ditemukan atau tidak aktif." }, 400);

  const { data: created, error: createError } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (createError || !created.user) {
    return respond({ error: createError?.message || "Supabase gagal membuat akun." }, 400);
  }

  const legacyRole = roleKey === "operator_trip" ? "operator_trip" : "editor";
  const { error: profileError } = await adminClient.from("profiles").upsert({
    id: created.user.id,
    full_name: fullName,
    role: legacyRole,
    account_status: "active",
    primary_role_id: role.id,
    approved_by: actor.id,
    approved_at: new Date().toISOString(),
    approval_notes: "Dibuat oleh admin melalui CMS BABAGI",
  }, { onConflict: "id" });

  if (profileError) {
    await adminClient.auth.admin.deleteUser(created.user.id);
    console.error("CMS_CREATE_USER_PROFILE_UPSERT_FAILED", profileError.message, created.user.id);
    return respond({ error: "Akun Auth gagal disinkronkan dengan profil CMS: " + profileError.message }, 500);
  }

  // Verify that the profile is persisted before reporting success to the CMS.
  const { data: verifiedProfile, error: verifyError } = await adminClient
    .from("profiles")
    .select("id,full_name,role,account_status,primary_role_id,created_at")
    .eq("id", created.user.id)
    .maybeSingle();
  if (verifyError || !verifiedProfile) {
    await adminClient.auth.admin.deleteUser(created.user.id);
    console.error("CMS_CREATE_USER_PROFILE_VERIFY_FAILED", verifyError?.message || "Profile row missing", created.user.id);
    return respond({ error: "Akun belum dapat ditampilkan karena profil CMS tidak berhasil diverifikasi. " + (verifyError?.message || "") }, 500);
  }

  const { error: auditError } = await adminClient.from("cms_audit_log").insert({
    actor_id: actor.id,
    target_user_id: created.user.id,
    action_key: "user.created",
    details: { email, role_key: roleKey, source: "cms" },
  });

  if (auditError) {
    await adminClient.auth.admin.deleteUser(created.user.id);
    console.error("CMS_CREATE_USER_AUDIT_FAILED", auditError.message, created.user.id);
    return respond({ error: "Akun tidak dapat diselesaikan karena pencatatan audit gagal." }, 500);
  }

  return respond({ success: true, user_id: created.user.id, email, role_key: roleKey, profile: verifiedProfile });
});
