import { NextResponse } from "next/server";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { isMissingNotificationTable } from "@/lib/notifications";

function serviceClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function currentUser(request: Request, client: SupabaseClient): Promise<User | null> {
  const token = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return null;
  const { data, error } = await client.auth.getUser(token);
  return error || !data.user ? null : data.user;
}

export async function GET(request: Request) {
  const client = serviceClient();
  if (!client) return NextResponse.json({ notifications: [], enabled: false });

  const user = await currentUser(request, client);
  if (!user) return NextResponse.json({ error: "Authentification requise." }, { status: 401 });

  const { data, error } = await client
    .from("notifications")
    .select("id,type,title,message,link,order_id,read_at,created_at,audience")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(40);

  if (error) {
    if (isMissingNotificationTable(error)) {
      return NextResponse.json({ notifications: [], enabled: false, migrationRequired: true });
    }
    return NextResponse.json({ error: "Impossible de charger les notifications." }, { status: 500 });
  }

  const notifications = (data || []).map((row) => ({
    id: String(row.id),
    type: String(row.type || ""),
    title: String(row.title || ""),
    message: String(row.message || ""),
    link: row.link ? String(row.link) : null,
    orderId: row.order_id ? String(row.order_id) : null,
    audience: String(row.audience || "customer"),
    readAt: row.read_at ? String(row.read_at) : null,
    createdAt: String(row.created_at || ""),
  }));

  return NextResponse.json({
    notifications,
    enabled: true,
    unread: notifications.filter((item) => !item.readAt).length,
  });
}

export async function PATCH(request: Request) {
  const client = serviceClient();
  if (!client) return NextResponse.json({ error: "Service non configuré." }, { status: 500 });

  const user = await currentUser(request, client);
  if (!user) return NextResponse.json({ error: "Authentification requise." }, { status: 401 });

  const body = await request.json().catch(() => ({})) as { id?: string; all?: boolean };
  const now = new Date().toISOString();

  let query = client
    .from("notifications")
    .update({ read_at: now })
    .eq("user_id", user.id)
    .is("read_at", null);

  if (!body.all) {
    const id = String(body.id || "").trim();
    if (!id) return NextResponse.json({ error: "Identifiant manquant." }, { status: 400 });
    query = query.eq("id", id);
  }

  const { error } = await query;
  if (error) {
    if (isMissingNotificationTable(error)) {
      return NextResponse.json({ ok: true, enabled: false });
    }
    return NextResponse.json({ error: "Mise à jour impossible." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
