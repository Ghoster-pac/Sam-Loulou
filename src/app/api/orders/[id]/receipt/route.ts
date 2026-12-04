import { NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { buildReceiptPdf, type ReceiptOrder } from "@/lib/receipt";
import { adminEmailList } from "@/lib/admin-server";

function serviceClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

function toReceiptOrder(row: Record<string, unknown>): ReceiptOrder {
  return {
    id: String(row.id ?? ""),
    createdAt: row.created_at ? String(row.created_at) : null,
    customerName: String(row.customer_name ?? ""),
    customerEmail: row.customer_email ? String(row.customer_email) : null,
    customerPhone: String(row.customer_phone ?? ""),
    city: String(row.city ?? ""),
    commune: String(row.commune ?? ""),
    address: String(row.address ?? ""),
    subtotal: Number(row.subtotal) || 0,
    shipping: Number(row.shipping) || 0,
    discount: Number(row.discount) || 0,
    total: Number(row.total) || 0,
    advance: Number(row.advance) || 0,
    remaining: Number(row.remaining) || 0,
    payment: String(row.payment_method ?? ""),
    paymentStatus: row.payment_status ? String(row.payment_status) : "",
    status: String(row.status ?? ""),
    promoCode: row.promo_code ? String(row.promo_code) : null,
    items: Array.isArray(row.items) ? (row.items as ReceiptOrder["items"]) : [],
  };
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const client = serviceClient();
  if (!client) return NextResponse.json({ error: "Service non configuré." }, { status: 500 });

  const { id } = await context.params;
  const orderId = String(id || "").trim();
  if (!orderId) return NextResponse.json({ error: "Commande introuvable." }, { status: 400 });

  const token = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return NextResponse.json({ error: "Authentification requise." }, { status: 401 });

  const { data: auth, error: authError } = await client.auth.getUser(token);
  const user = authError ? null : auth.user;
  if (!user) return NextResponse.json({ error: "Authentification requise." }, { status: 401 });

  const { data: order, error } = await client.from("orders").select("*").eq("id", orderId).maybeSingle();
  if (error || !order) return NextResponse.json({ error: "Commande introuvable." }, { status: 404 });

  const isOwner = order.user_id && String(order.user_id) === user.id;
  const isAdmin =
    (user.email && adminEmailList().includes(user.email.toLowerCase())) ||
    String((order as { user_id?: string }).user_id || "") === user.id;

  let allowed = Boolean(isOwner) || Boolean(isAdmin);
  if (!allowed) {
    // Dernier contrôle : rôle admin en base.
    const { data: profile } = await client
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    allowed = profile?.role === "admin";
  }
  if (!allowed) return NextResponse.json({ error: "Accès refusé." }, { status: 403 });

  const pdf = await buildReceiptPdf(toReceiptOrder(order as Record<string, unknown>));
  return new NextResponse(Buffer.from(pdf), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="recu-${orderId}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
