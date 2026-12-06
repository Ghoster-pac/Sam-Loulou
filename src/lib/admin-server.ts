import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";

const FALLBACK_ADMINS = ["roxanneloulou37@gmail.com", "pacmanghoster@gmail.com"];

export function adminEmailList(): string[] {
  const raw = process.env.ADMIN_EMAILS;
  const list = (raw ? raw.split(",") : FALLBACK_ADMINS)
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  return list.length ? list : FALLBACK_ADMINS;
}

export type AdminCheck =
  | { ok: true; user: User; admin: SupabaseClient }
  | { ok: false; status: number; error: string };

/**
 * Vérifie le jeton Supabase de la requête puis le rôle admin.
 * Utilise la clé service uniquement côté serveur (jamais exposée au client).
 */
export async function requireAdmin(request: Request): Promise<AdminCheck> {
  const header = request.headers.get("authorization") || "";
  const token = header.replace(/^Bearer\s+/i, "").trim();
  if (!token) return { ok: false, status: 401, error: "Authentification requise." };

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return { ok: false, status: 500, error: "Supabase (service) n'est pas configuré." };
  }

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return { ok: false, status: 401, error: "Session expirée, reconnectez-vous." };

  // Le rôle en base est l'unique source de vérité. L'email (même officiel)
  // ne suffit jamais : sinon un compte non vérifié pourrait devenir admin.
  const { data: profile } = await admin
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profile?.role === "admin") return { ok: true, user: data.user, admin };

  return { ok: false, status: 403, error: "Accès réservé aux administrateurs." };
}
