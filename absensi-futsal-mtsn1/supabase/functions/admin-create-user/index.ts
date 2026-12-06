// Supabase Edge Function: admin-create-user
// Deploy via Supabase Dashboard > Edge Functions or Supabase CLI.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status, headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function makeParticipantId(className: string) {
  const prefix = className.startsWith("7") ? "26" : className.startsWith("8") ? "25" : "24";
  const digits = crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000;
  return prefix + String(digits).padStart(6, "0");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return json({ error: "Unauthorized" }, 401);

  const url = Deno.env.get("SUPABASE_URL")!;
  const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const caller = createClient(url, anon, { global: { headers: { Authorization: authHeader } } });
  const adminDb = createClient(url, service);

  const { data: userData, error: userError } = await caller.auth.getUser();
  if (userError || !userData.user) return json({ error: "Invalid session" }, 401);

  const { data: callerProfile } = await adminDb.from("profiles")
    .select("role").eq("id", userData.user.id).single();
  if (callerProfile?.role !== "admin") return json({ error: "Admin only" }, 403);

  const body = await req.json().catch(() => ({}));
  const role = body.role;
  const full_name = String(body.full_name || "").trim();
  const password = String(body.password || "");
  if (!full_name || password.length < 8 || !["peserta", "pelatih"].includes(role))
    return json({ error: "Data tidak lengkap atau password kurang dari 8 karakter" }, 400);

  let email = "";
  let participant_id: string | null = null;
  let metadata: Record<string, string> = { full_name };

  if (role === "peserta") {
    const class_name = String(body.class_name || "");
    const position = String(body.position || "");
    if (!/^[789][A-H]$/.test(class_name) ||
        !["FLANK", "anchor", "pivot", "kiper"].includes(position))
      return json({ error: "Kelas atau posisi tidak valid" }, 400);
    participant_id = makeParticipantId(class_name);
    email = `${participant_id}@login.absensifutsal.id`;
    metadata = { full_name, participant_id, class_name, position };
  } else {
    email = String(body.email || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return json({ error: "Email pelatih tidak valid" }, 400);
  }

  const { data: created, error: createError } = await adminDb.auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: metadata,
  });
  if (createError || !created.user)
    return json({ error: createError?.message || "Gagal membuat akun" }, 400);

  if (role === "pelatih") {
    const { error: updateError } = await adminDb.from("profiles")
      .update({ role: "pelatih", full_name }).eq("id", created.user.id);
    if (updateError) {
      await adminDb.auth.admin.deleteUser(created.user.id);
      return json({ error: updateError.message }, 500);
    }
  }

  return json({ role, email, participant_id });
});
