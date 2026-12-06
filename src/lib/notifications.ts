import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { formatPrice } from "@/data/catalog";

export type NotificationRow = {
  user_id: string;
  audience: "customer" | "admin";
  order_id?: string | null;
  type: string;
  title: string;
  message?: string;
  link?: string;
  metadata?: Record<string, unknown>;
};

export type NotifiableOrder = {
  id: string;
  userId?: string | null;
  customerName?: string;
  customerEmail?: string | null;
  city?: string;
  commune?: string;
  total?: number;
  advance?: number;
  remaining?: number;
  status?: string;
};

let adminCache: { at: number; ids: string[] } | null = null;
const ADMIN_CACHE_MS = 5 * 60_000;

function errorMessage(error: unknown): string {
  if (!error || typeof error !== "object") return "";
  return String((error as { message?: string }).message || "");
}

export function isMissingNotificationTable(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const code = String((error as { code?: string }).code || "");
  const message = errorMessage(error);
  return code === "42P01" || /relation .*notifications.* does not exist/i.test(message);
}

/**
 * Identifiants des comptes administrateurs : uniquement les profils
 * `role = admin`. Un email officiel non promu en base ne reçoit donc
 * jamais les notifications contenant des données clientes.
 */
export async function getAdminUserIds(client: SupabaseClient): Promise<string[]> {
  if (adminCache && Date.now() - adminCache.at < ADMIN_CACHE_MS) return adminCache.ids;

  const ids = new Set<string>();

  try {
    const { data } = await client.from("profiles").select("id,role").eq("role", "admin");
    for (const row of data || []) {
      if (row?.id) ids.add(String(row.id));
    }
  } catch {
    // Table profils indisponible : aucune notification admin.
  }

  const list = Array.from(ids);
  adminCache = { at: Date.now(), ids: list };
  return list;
}

async function insertNotifications(
  client: SupabaseClient,
  rows: NotificationRow[]
): Promise<boolean> {
  if (!rows.length) return false;
  try {
    const { error } = await client.from("notifications").insert(rows);
    if (error) {
      if (!isMissingNotificationTable(error)) {
        console.warn("[notifications] insertion impossible:", error.message);
      }
      return false;
    }
    return true;
  } catch (error) {
    console.warn("[notifications]", errorMessage(error) || "erreur inconnue");
    return false;
  }
}

/** Confirmation cliente + alerte administrateur à la création d'une commande. */
export async function notifyOrderCreated(
  client: SupabaseClient,
  order: NotifiableOrder
): Promise<boolean> {
  const rows: NotificationRow[] = [];
  const total = Number(order.total) || 0;
  const advance = Number(order.advance) || 0;

  if (order.userId) {
    rows.push({
      user_id: order.userId,
      audience: "customer",
      order_id: order.id,
      type: "order_created",
      title: `Commande ${order.id} confirmée`,
      message: `Nous avons bien reçu votre commande de ${formatPrice(total)}. Avance de ${formatPrice(advance)} à régler pour la valider.`,
      link: `/compte?order=${encodeURIComponent(order.id)}`,
      metadata: { total, advance, status: order.status || "En attente d'avance" },
    });
  }

  const admins = await getAdminUserIds(client);
  const who = order.customerName || "Cliente";
  const where = [order.commune, order.city].filter(Boolean).join(", ");
  for (const adminId of admins) {
    rows.push({
      user_id: adminId,
      audience: "admin",
      order_id: order.id,
      type: "order_created",
      title: `Nouvelle commande ${order.id}`,
      message: `${who} • ${formatPrice(total)}${where ? ` • ${where}` : ""}. À vérifier et valider.`,
      link: "/admin/commandes",
      metadata: { orderId: order.id, total, customerName: who, customerEmail: order.customerEmail || null },
    });
  }

  return insertNotifications(client, rows);
}

const STATUS_MESSAGES: Record<string, string> = {
  "Avance reçue": "Votre avance a été confirmée : votre commande est validée et passe en préparation.",
  "En préparation": "Votre commande est en préparation dans notre atelier.",
  "Expédiée": "Bonne nouvelle : votre commande vient d'être expédiée.",
  "Livrée": "Votre commande a été livrée. Merci pour votre confiance !",
  "Annulée": "Votre commande a été annulée. Contactez-nous sur WhatsApp pour toute question.",
  "Retour demandé": "Votre demande de retour a bien été enregistrée.",
  "Remboursée": "Votre remboursement a été traité.",
};

/** Notifie la cliente lorsqu'une commande change de statut. */
export async function notifyOrderStatus(
  client: SupabaseClient,
  order: NotifiableOrder,
  status: string
): Promise<boolean> {
  if (!order.userId) return false;
  return insertNotifications(client, [
    {
      user_id: order.userId,
      audience: "customer",
      order_id: order.id,
      type: "order_status",
      title: `Commande ${order.id} : ${status}`,
      message: STATUS_MESSAGES[status] || `Le statut de votre commande est maintenant : ${status}.`,
      link: `/compte?order=${encodeURIComponent(order.id)}`,
      metadata: { status },
    },
  ]);
}

/** Notifie la cliente que son reçu PDF est disponible sur la plateforme. */
export async function notifyOrderReceipt(
  client: SupabaseClient,
  order: NotifiableOrder
): Promise<boolean> {
  if (!order.userId) return false;
  return insertNotifications(client, [
    {
      user_id: order.userId,
      audience: "customer",
      order_id: order.id,
      type: "order_receipt",
      title: `Reçu disponible — ${order.id}`,
      message: "Votre commande a été validée. Votre reçu PDF est prêt à être téléchargé.",
      link: `/compte?order=${encodeURIComponent(order.id)}&receipt=1`,
      metadata: { total: Number(order.total) || 0, receipt: true },
    },
  ]);
}
