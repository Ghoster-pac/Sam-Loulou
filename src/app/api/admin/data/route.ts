import { randomUUID } from "crypto";
import { requireAdmin } from "@/lib/admin-server";
import { getSeasonSnapshot } from "@/lib/seasons-server";
import {
  sendOrderReceiptEmail,
  sendOrderStatusEmail,
  type OrderEmailPayload,
} from "@/lib/order-email";
import { buildReceiptPdf, type ReceiptOrder } from "@/lib/receipt";
import { notifyOrderReceipt, notifyOrderStatus } from "@/lib/notifications";
import { adjustMedusaStock } from "@/lib/medusa-admin";
import type { SupabaseClient } from "@supabase/supabase-js";

/** Statuts qui valident la commande et déclenchent l'émission du reçu PDF. */
const VALIDATED_STATUSES = new Set([
  "Avance reçue",
  "En préparation",
  "Expédiée",
  "Livrée",
]);


const ORDER_STATUSES = new Set([
  "En attente d'avance",
  "Avance reçue",
  "En préparation",
  "Expédiée",
  "Livrée",
  "Annulée",
  "Retour demandé",
  "Remboursée",
]);

const PAYMENT_STATUSES = new Set([
  "En attente d'avance",
  "Avance reçue",
  "Payée",
  "Remboursée",
]);

const REVIEW_STATUSES = new Set(["En attente", "Approuvé", "Rejeté"]);

/** Statuts de paiement qui autorisent la préparation et l'expédition. */
const CONFIRMED_PAYMENTS = new Set(["Avance reçue", "Payée"]);

function isPaymentConfirmed(row: Record<string, unknown>): boolean {
  return CONFIRMED_PAYMENTS.has(String(row.payment_status || ""));
}

type ProfileRow = {
  id: string;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  role: string;
};

function toEmailOrder(row: Record<string, unknown>): OrderEmailPayload {
  return {
    id: String(row.id ?? ""),
    customerName: String(row.customer_name ?? ""),
    customerEmail: row.customer_email ? String(row.customer_email) : undefined,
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
    status: String(row.status ?? ""),
    paymentStatus: String(row.payment_status ?? ""),
    promoCode: row.promo_code ? String(row.promo_code) : undefined,
    items: Array.isArray(row.items) ? (row.items as OrderEmailPayload["items"]) : [],
  };
}

function toReceiptOrder(row: Record<string, unknown>): ReceiptOrder {
  const base = toEmailOrder(row);
  return {
    ...base,
    id: base.id || String(row.id ?? ""),
    createdAt: row.created_at ? String(row.created_at) : null,
    items: base.items as ReceiptOrder["items"],
  };
}

/**
 * Émet le reçu PDF uniquement quand la commande est validée ET que le
 * paiement est confirmé. `receipt_sent_at` n'est écrit qu'après un envoi
 * réellement effectué (jamais si Brevo est absent ou échoue).
 */
async function issueReceiptIfEligible(
  admin: SupabaseClient,
  orderId: string,
  row: Record<string, unknown>
): Promise<void> {
  if (!VALIDATED_STATUSES.has(String(row.status || ""))) return;
  if (!isPaymentConfirmed(row)) return;
  if (row.receipt_sent_at) return;

  const emailOrder = toEmailOrder(row);
  const userId = row.user_id ? String(row.user_id) : null;

  try {
    const pdf = await buildReceiptPdf(toReceiptOrder(row));
    const base64 = Buffer.from(pdf).toString("base64");
    const result = await sendOrderReceiptEmail(emailOrder, base64);

    if (!result || result.skipped || result.sent === 0) {
      console.warn("[receipt] reçu non envoyé, receipt_sent_at conservé à null", result);
      return;
    }

    const { error } = await admin
      .from("orders")
      .update({ receipt_sent_at: new Date().toISOString() })
      .eq("id", orderId);
    if (error) {
      console.warn("[receipt] receipt_sent_at non enregistré:", error.message);
    }

    await notifyOrderReceipt(admin, {
      id: orderId,
      userId,
      total: Number(row.total) || 0,
      advance: Number(row.advance) || 0,
      remaining: Number(row.remaining) || 0,
      status: String(row.status || ""),
    });
  } catch (error) {
    console.warn(
      "[receipt] génération impossible:",
      error instanceof Error ? error.message : error
    );
  }
}

/**
 * Rend le stock Medusa des articles d'une commande clôturée. Le trigger SQL
 * restaure déjà le miroir Supabase ; Medusa doit être remis à jour séparément
 * (produits miroités comme produits Medusa uniquement). Best-effort.
 */
async function restoreMedusaStock(items: unknown): Promise<void> {
  if (!Array.isArray(items)) return;
  await Promise.allSettled(
    items.map(async (raw) => {
      const item = raw as Record<string, unknown>;
      const id = String(item.id ?? "");
      const qty = Math.max(0, Math.floor(Number(item.qty) || 0));
      if (!id || qty <= 0) return;
      const ok = await adjustMedusaStock(id, qty);
      if (!ok && id.startsWith("prod_")) {
        console.warn("[stock] restauration Medusa impossible pour", id);
      }
    })
  );
}

/**
 * Prévient la cliente (email + plateforme) d'un vrai changement de statut.
 */
async function handleOrderStatusChange(
  admin: SupabaseClient,
  orderId: string,
  status: string
): Promise<void> {
  const { data: row } = await admin.from("orders").select("*").eq("id", orderId).maybeSingle();
  if (!row) return;

  const emailOrder = toEmailOrder(row as Record<string, unknown>);
  const userId = row.user_id ? String(row.user_id) : null;

  try {
    await sendOrderStatusEmail(emailOrder, status);
  } catch {
    // Email non bloquant.
  }

  try {
    await notifyOrderStatus(
      admin,
      {
        id: orderId,
        userId,
        total: Number(row.total) || 0,
        advance: Number(row.advance) || 0,
        remaining: Number(row.remaining) || 0,
        status,
      },
      status
    );
  } catch {
    // Notification plateforme non bloquante.
  }

  await issueReceiptIfEligible(admin, orderId, row as Record<string, unknown>);
}

export async function GET(request: Request) {
  const guard = await requireAdmin(request);
  if (!guard.ok) {
    return Response.json({ error: guard.error }, { status: guard.status });
  }

  const admin = guard.admin;

  const [ordersResult, reviewsResult, profilesResult, loyaltyResult, productsResult, newsletterResult, pageViewsResult, seasonSnapshot] =
    await Promise.all([
      admin.from("orders").select("*").order("created_at", { ascending: false }).limit(300),
      admin.from("reviews").select("*").order("created_at", { ascending: false }).limit(200),
      admin.from("profiles").select("id,email,full_name,phone,role").order("created_at", { ascending: false }),
      admin.from("loyalty_accounts").select("user_id,points,lifetime_points,updated_at"),
      admin.from("products").select("id,name").limit(500),
      admin.from("newsletter_subscribers").select("id,email,source,active,created_at").order("created_at", { ascending: false }).limit(500),
      admin.from("page_views").select("path,created_at").order("created_at", { ascending: false }).limit(5000),
      getSeasonSnapshot(),
    ]);

  if (ordersResult.error) {
    return Response.json({ error: "Impossible de charger les commandes." }, { status: 500 });
  }

  const profiles = (profilesResult.data || []) as ProfileRow[];
  const profileById = new Map(profiles.map((profile) => [profile.id, profile]));
  const productNames = new Map(
    (productsResult.data || []).map((product) => [String(product.id), String(product.name)])
  );

  const orders = (ordersResult.data || []).map((order) => ({
    id: String(order.id),
    customerName: String(order.customer_name || ""),
    customerPhone: String(order.customer_phone || ""),
    customerEmail: order.customer_email ? String(order.customer_email) : null,
    city: String(order.city || ""),
    commune: String(order.commune || ""),
    address: String(order.address || ""),
    subtotal: Number(order.subtotal) || 0,
    shipping: Number(order.shipping) || 0,
    discount: Number(order.discount) || 0,
    total: Number(order.total) || 0,
    advance: Number(order.advance) || 0,
    remaining: Number(order.remaining) || 0,
    paymentMethod: String(order.payment_method || ""),
    promoCode: order.promo_code ? String(order.promo_code) : null,
    status: String(order.status || ""),
    paymentStatus: String(order.payment_status || "En attente d'avance"),
    items: Array.isArray(order.items) ? order.items : [],
    createdAt: String(order.created_at || ""),
  }));

  const reviews = (reviewsResult.data || []).map((review) => ({
    id: String(review.id),
    productId: String(review.product_id),
    productName:
      (review.product_name ? String(review.product_name) : "") ||
      productNames.get(String(review.product_id)) ||
      String(review.product_id),
    customerName: String(review.customer_name || ""),
    rating: Number(review.rating) || 0,
    comment: String(review.comment || ""),
    photoUrl: review.photo_url ? String(review.photo_url) : null,
    status: String(review.status || "En attente"),
    createdAt: String(review.created_at || ""),
  }));

  const loyalty = (loyaltyResult.data || []).map((account) => {
    const profile = profileById.get(String(account.user_id));
    return {
      userId: String(account.user_id),
      name: profile?.full_name || profile?.email?.split("@")[0] || "Cliente",
      email: profile?.email || null,
      points: Number(account.points) || 0,
      lifetimePoints: Number(account.lifetime_points) || 0,
      updatedAt: String(account.updated_at || ""),
    };
  });

  const newsletter = (newsletterResult.data || []).map((row) => ({
    id: String(row.id),
    email: String(row.email || ""),
    source: String(row.source || "site"),
    active: row.active !== false,
    createdAt: String(row.created_at || ""),
  }));

  const delivered = orders.filter((order) => order.status === "Livrée");
  const totalRevenue = delivered.reduce((sum, order) => sum + order.total, 0);
  const pipelineRevenue = orders
    .filter((order) => !["Annulée", "Remboursée"].includes(order.status))
    .reduce((sum, order) => sum + order.total, 0);
  const pendingAdvance = orders
    .filter((order) => !["Payée", "Remboursée"].includes(order.paymentStatus))
    .reduce((sum, order) => sum + order.remaining, 0);
  const paidAdvance = orders
    .filter((order) => ["Payée", "Avance reçue"].includes(order.paymentStatus))
    .reduce((sum, order) => sum + order.advance, 0);

  const todayKey = new Date().toISOString().slice(0, 10);
  const todayOrders = orders.filter((order) => order.createdAt.slice(0, 10) === todayKey);

  const series: Array<{ date: string; orders: number; revenue: number }> = [];
  for (let index = 13; index >= 0; index -= 1) {
    const day = new Date();
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() - index);
    const key = day.toISOString().slice(0, 10);
    const dayOrders = orders.filter((order) => order.createdAt.slice(0, 10) === key);
    series.push({
      date: key,
      orders: dayOrders.length,
      revenue: dayOrders.reduce((sum, order) => sum + order.total, 0),
    });
  }

  const topMap = new Map<string, { name: string; qty: number; revenue: number }>();
  for (const order of orders) {
    for (const item of order.items as Array<{ name?: string; qty?: number; price?: number }>) {
      const name = String(item.name || "").trim();
      if (!name) continue;
      const current = topMap.get(name) || { name, qty: 0, revenue: 0 };
      const qty = Number(item.qty) || 1;
      current.qty += qty;
      current.revenue += (Number(item.price) || 0) * qty;
      topMap.set(name, current);
    }
  }
  const topProducts = Array.from(topMap.values()).sort((a, b) => b.qty - a.qty).slice(0, 8);

  const now = new Date();
  const dayMs = 86_400_000;
  const views = (pageViewsResult.data || []).map((row) => ({
    path: String(row.path || "/"),
    createdAt: String(row.created_at || ""),
  }));
  const visits7 = views.filter((view) => {
    const created = new Date(view.createdAt).getTime();
    return Number.isFinite(created) && now.getTime() - created <= 7 * dayMs;
  }).length;
  const visits30 = views.filter((view) => {
    const created = new Date(view.createdAt).getTime();
    return Number.isFinite(created) && now.getTime() - created <= 30 * dayMs;
  }).length;
  const pageMap = new Map<string, number>();
  for (const view of views) {
    pageMap.set(view.path, (pageMap.get(view.path) || 0) + 1);
  }
  const topPages = Array.from(pageMap, ([path, count]) => ({ path, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  return Response.json({
    orders,
    reviews,
    profiles: profiles.map((profile) => ({
      id: profile.id,
      email: profile.email,
      name: profile.full_name || profile.email?.split("@")[0] || "Cliente",
      phone: profile.phone,
      role: profile.role,
    })),
    loyalty,
    newsletter,
    series,
    topProducts,
    topPages,
    promos: seasonSnapshot.promos,
    activeSeason: seasonSnapshot.active,
    stats: {
      ordersCount: orders.length,
      revenue: totalRevenue,
      pipelineRevenue,
      paidAdvance,
      pendingAdvance,
      todayOrders: todayOrders.length,
      todayRevenue: todayOrders.reduce((sum, order) => sum + order.total, 0),
      averageBasket: orders.length ? Math.round(pipelineRevenue / orders.length) : 0,
      pendingReviews: reviews.filter((review) => review.status === "En attente").length,
      approvedReviews: reviews.filter((review) => review.status === "Approuvé").length,
      customers: profiles.filter((profile) => profile.role !== "admin").length,
      loyaltyPoints: loyalty.reduce((sum, account) => sum + account.points, 0),
      subscribers: newsletter.filter((subscriber) => subscriber.active).length,
      visits7,
      visits30,
    },
  });
}

export async function PATCH(request: Request) {
  const guard = await requireAdmin(request);
  if (!guard.ok) {
    return Response.json({ error: guard.error }, { status: guard.status });
  }

  const body = await request.json().catch(() => ({})) as Record<string, unknown>;
  const kind = typeof body.kind === "string" ? body.kind : "";
  const id = typeof body.id === "string" ? body.id : "";
  const value = typeof body.value === "string" ? body.value : "";

  if (!id) return Response.json({ error: "Identifiant manquant." }, { status: 400 });

  if (kind === "order") {
    const field = typeof body.field === "string" ? body.field : "";

    if (field === "status" || field === "payment_status") {
      const { data: current, error: readError } = await guard.admin
        .from("orders")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (readError) return Response.json({ error: "Mise à jour impossible." }, { status: 500 });
      if (!current) return Response.json({ error: "Commande introuvable." }, { status: 404 });

      const currentStatus = String(current.status || "");
      const currentPayment = String(current.payment_status || "En attente d'avance");

      if (field === "status") {
        if (!ORDER_STATUSES.has(value)) {
          return Response.json({ error: "Statut de commande invalide." }, { status: 400 });
        }

        // Idempotence : un simple re-save ne renvoie ni email ni notification.
        if (currentStatus === value) {
          return Response.json({ ok: true, id, field, value, unchanged: true });
        }

        // Une commande annulée/remboursée a déjà restauré son stock :
        // la faire repartir en préparation provoquerait une survente.
        const terminal = (status: string) => status === "Annulée" || status === "Remboursée";
        if (terminal(currentStatus) && !terminal(value)) {
          return Response.json(
            { error: "Cette commande est clôturée. Créez une nouvelle commande si besoin." },
            { status: 409 }
          );
        }

        // Impossible de préparer/expédier/livrer sans avance confirmée.
        if (["En préparation", "Expédiée", "Livrée"].includes(value) && !isPaymentConfirmed(current)) {
          return Response.json(
            { error: "Confirmez d'abord la réception de l'avance avant de préparer ou expédier la commande." },
            { status: 409 }
          );
        }

        const patch: Record<string, unknown> = { status: value };
        // « Valider » vaut validation du statut ET du paiement.
        if (value === "Avance reçue" && !isPaymentConfirmed(current)) {
          patch.payment_status = "Avance reçue";
        }

        const { data: updated, error } = await guard.admin
          .from("orders")
          .update(patch)
          .eq("id", id)
          .eq("status", currentStatus)
          .select("id");

        if (error) return Response.json({ error: "Mise à jour impossible." }, { status: 500 });
        if (!updated || updated.length === 0) {
          // Une action concurrente a déjà modifié la commande.
          return Response.json({ ok: true, id, field, value, unchanged: true });
        }

        const closed = (status: string) => status === "Annulée" || status === "Remboursée";
        if (closed(value) && !closed(currentStatus)) {
          await restoreMedusaStock(current.items);
        }

        await handleOrderStatusChange(guard.admin, id, value);
        return Response.json({
          ok: true,
          id,
          field,
          value,
          paymentStatus: patch.payment_status ?? currentPayment,
        });
      }

      if (!PAYMENT_STATUSES.has(value)) {
        return Response.json({ error: "Statut de paiement invalide." }, { status: 400 });
      }
      if (currentPayment === value) {
        return Response.json({ ok: true, id, field, value, unchanged: true });
      }

      const confirmsPayment = CONFIRMED_PAYMENTS.has(value);
      const patch: Record<string, unknown> = { payment_status: value };
      // Une avance confirmée vaut validation de la commande si elle était
      // encore en attente d'avance.
      const escalatesStatus = confirmsPayment && currentStatus === "En attente d'avance";
      if (escalatesStatus) patch.status = "Avance reçue";

      const { data: updated, error } = await guard.admin
        .from("orders")
        .update(patch)
        .eq("id", id)
        .eq("payment_status", currentPayment)
        .select("id");

      if (error) return Response.json({ error: "Mise à jour impossible." }, { status: 500 });
      if (!updated || updated.length === 0) {
        return Response.json({ ok: true, id, field, value, unchanged: true });
      }

      if (escalatesStatus) {
        await handleOrderStatusChange(guard.admin, id, "Avance reçue");
      } else if (confirmsPayment) {
        // Paiement confirmé sur une commande déjà validée : retente le reçu.
        const { data: row } = await guard.admin.from("orders").select("*").eq("id", id).maybeSingle();
        if (row) await issueReceiptIfEligible(guard.admin, id, row as Record<string, unknown>);
      }

      return Response.json({ ok: true, id, field, value, status: patch.status });
    }

    return Response.json({ error: "Champ de commande invalide." }, { status: 400 });
  }

  if (kind === "review") {
    if (!REVIEW_STATUSES.has(value)) {
      return Response.json({ error: "Statut d'avis invalide." }, { status: 400 });
    }
    const { error } = await guard.admin.from("reviews").update({ status: value }).eq("id", id);
    if (error) return Response.json({ error: "Mise à jour impossible." }, { status: 500 });
    return Response.json({ ok: true, id, status: value });
  }

  if (kind === "loyalty") {
    const delta = Math.trunc(Number(body.points));
    if (!Number.isFinite(delta) || delta === 0 || Math.abs(delta) > 10000) {
      return Response.json({ error: "Ajustement de points invalide." }, { status: 400 });
    }

    const { data: account } = await guard.admin
      .from("loyalty_accounts")
      .select("points,lifetime_points")
      .eq("user_id", id)
      .maybeSingle();

    const currentPoints = Number(account?.points) || 0;
    const currentLifetime = Number(account?.lifetime_points) || 0;
    const nextPoints = Math.max(0, currentPoints + delta);
    const nextLifetime = Math.max(0, currentLifetime + Math.max(0, delta));

    const { error } = await guard.admin.from("loyalty_accounts").upsert(
      {
        user_id: id,
        points: nextPoints,
        lifetime_points: nextLifetime,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );
    if (error) return Response.json({ error: "Ajustement impossible." }, { status: 500 });

    await guard.admin.from("loyalty_transactions").insert({
      id: `ltx-${randomUUID()}`,
      user_id: id,
      points: delta,
      reason: typeof body.reason === "string" ? body.reason.slice(0, 120) : "Ajustement admin",
    });

    return Response.json({ ok: true, id, points: nextPoints });
  }

  return Response.json({ error: "Action inconnue." }, { status: 400 });
}
