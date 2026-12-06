import "server-only";
import { randomUUID } from "crypto";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import type { Product } from "@/data/catalog";
import { deliveryZones, site } from "@/lib/site";
import { fetchMedusaServerProducts, getServerProducts } from "@/lib/products-server";
import { getSeasons } from "@/lib/seasons-server";
import { resolvePromo } from "@/lib/promos";
import { setMedusaStock } from "@/lib/medusa-admin";
import { sendOrderEmails, type OrderEmailItem } from "@/lib/order-email";
import { notifyOrderCreated } from "@/lib/notifications";

export type RequestedItem = {
  id?: string;
  slug?: string;
  name?: string;
  qty?: number;
  size?: string;
  color?: string;
};

export type OrderCustomer = {
  name?: string;
  phone?: string;
  email?: string;
  city?: string;
  commune?: string;
  address?: string;
};

export type OrderInput = {
  payment?: string;
  promoCode?: string;
  loyaltyPoints?: number;
  customer?: OrderCustomer;
  items?: RequestedItem[];
};

export type OrderItem = {
  id: string;
  name: string;
  price: number;
  qty: number;
  size: string;
  color: string;
  image?: string;
};

export type CreatedOrder = {
  id: string;
  date: string;
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
  advance: number;
  remaining: number;
  status: string;
  payment: string;
  promoCode?: string;
  items: OrderItem[];
  customer: Required<Pick<OrderCustomer, "name" | "phone" | "city" | "commune" | "address">> & { email?: string };
  emailSent: boolean;
};

export type OrderResponse =
  | { ok: true; order: CreatedOrder; warning?: string }
  | { ok: false; status: number; error: string };

function cleanText(value: unknown, max = 240): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function digits(value: unknown): string {
  return cleanText(value, 40).replace(/[^\d+ ]/g, "").trim();
}

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function serviceClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

function userClient(token: string): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return null;
  return createClient(url, anon, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
}

export async function actionUser(request: Request, client: SupabaseClient): Promise<{ user: User | null; token: string }> {
  const header = request.headers.get("authorization") || "";
  const token = header.replace(/^Bearer\s+/i, "").trim();
  if (!token) return { user: null, token: "" };
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) return { user: null, token: "" };
  return { user: data.user, token };
}

function findProduct(catalog: Product[], item: RequestedItem): Product | null {
  const id = cleanText(item.id, 80);
  const slug = cleanText(item.slug, 120);
  const name = normalize(cleanText(item.name, 160));

  return (
    (id ? catalog.find((product) => product.id === id) : undefined) ||
    (slug ? catalog.find((product) => product.slug === slug) : undefined) ||
    (name ? catalog.find((product) => normalize(product.name) === name) : undefined) ||
    null
  );
}

async function freshCatalog(): Promise<Product[]> {
  try {
    const medusa = await fetchMedusaServerProducts(500);
    if (medusa.length) return medusa;
  } catch {
    // Repli ci-dessous.
  }
  try {
    return await getServerProducts();
  } catch {
    return [];
  }
}

export async function createOrder(
  input: OrderInput,
  user: User | null,
  token: string
): Promise<OrderResponse> {
  const admin = serviceClient();
  if (!admin) {
    return { ok: false, status: 500, error: "Le service de commande n'est pas configuré." };
  }
  const db = admin;

  const customer = input.customer || {};
  const name = cleanText(customer.name, 120);
  const phone = digits(customer.phone);
  const email = cleanText(customer.email, 160).toLowerCase();
  const city = cleanText(customer.city, 80) || "Abidjan";
  const commune = cleanText(customer.commune, 80);
  const address = cleanText(customer.address, 300);
  const payment = cleanText(input.payment, 80);

  if (!name || !phone || !commune || !address) {
    return { ok: false, status: 400, error: "Renseignez votre nom, votre téléphone et votre adresse de livraison." };
  }
  if (phone.replace(/\D/g, "").length < 8) {
    return { ok: false, status: 400, error: "Numéro de téléphone invalide." };
  }
  if (!["MTN Mobile Money", "Moov Money", "Orange Money"].includes(payment)) {
    return { ok: false, status: 400, error: "Choisissez un moyen de paiement Mobile Money." };
  }

  // Ne jamais rattacher une commande invitée à un compte via un email saisi
  // librement : cela permettrait à n'importe qui de créer une commande dans
  // l'historique d'une autre personne. Les commandes invitées restent liées
  // uniquement par leur email de contact et leur numéro de suivi.
  const userId = user?.id ?? null;

  const requested = Array.isArray(input.items) ? input.items.slice(0, 60) : [];
  if (!requested.length) {
    return { ok: false, status: 400, error: "Votre panier est vide." };
  }

  const catalog = await freshCatalog();
  if (!catalog.length) {
    return { ok: false, status: 503, error: "Le catalogue est momentanément indisponible. Réessayez dans un instant." };
  }

  const items: OrderItem[] = [];
  for (const raw of requested) {
    const product = findProduct(catalog, raw);
    if (!product) {
      return { ok: false, status: 400, error: `Un article de votre panier n'est plus disponible (${cleanText(raw.name, 120) || "article"}).` };
    }
    const qty = Math.max(1, Math.min(99, Math.floor(Number(raw.qty) || 1)));
    if (product.stock <= 0) {
      return { ok: false, status: 409, error: `« ${product.name} » est en rupture de stock.` };
    }
    if (qty > product.stock) {
      return { ok: false, status: 409, error: `Il ne reste que ${product.stock} exemplaire(s) de « ${product.name} ».` };
    }
    items.push({
      id: product.id,
      name: product.name,
      price: product.price,
      qty,
      size: cleanText(raw.size, 30),
      color: cleanText(raw.color, 50),
      image: product.images?.[0],
    });
  }

  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  if (subtotal <= 0) {
    return { ok: false, status: 400, error: "Le total de la commande est invalide." };
  }

  const zone =
    deliveryZones.find((candidate) => normalize(candidate.name) === normalize(commune)) ||
    (normalize(city) !== "abidjan"
      ? deliveryZones.find((candidate) => candidate.name === "Intérieur CI")
      : deliveryZones[0]);
  const shipping = subtotal >= site.freeShippingFrom ? 0 : zone?.fee ?? 0;

  const promoCode = cleanText(input.promoCode, 40).toUpperCase();
  let promoPercent = 0;
  if (promoCode) {
    const seasons = await getSeasons();
    const promo = resolvePromo(promoCode, seasons);
    promoPercent = promo?.percent ?? 0;
    if (!promoPercent) {
      return { ok: false, status: 400, error: `Le code promo « ${promoCode} » n'est pas valide ou a expiré.` };
    }
  }
  const promoDiscount = Math.min(subtotal, Math.round((subtotal * promoPercent) / 100));

  const loyaltyPoints = Math.max(0, Math.floor(Number(input.loyaltyPoints) || 0));
  let loyaltyDiscount = 0;
  if (loyaltyPoints > 0) {
    if (!user) {
      return { ok: false, status: 401, error: "Connectez-vous pour utiliser vos points fidélité." };
    }
    const reward = site.loyaltyRewards.find((candidate) => candidate.points === loyaltyPoints);
    if (!reward) {
      return { ok: false, status: 400, error: "Récompense fidélité invalide." };
    }
    const { data: account } = await admin
      .from("loyalty_accounts")
      .select("points")
      .eq("user_id", user.id)
      .maybeSingle();
    if ((Number(account?.points) || 0) < loyaltyPoints) {
      return { ok: false, status: 400, error: "Votre solde de points est insuffisant." };
    }
    loyaltyDiscount = Math.min(reward.amount, subtotal - promoDiscount);
  }

  const discount = promoDiscount + loyaltyDiscount;
  const total = Math.max(0, subtotal - discount + shipping);
  const advance = Math.round((total * site.advancePaymentPercent) / 100);
  const remaining = total - advance;
  const id = `CL-${Date.now().toString(36).toUpperCase()}${randomUUID().slice(0, 4).toUpperCase()}`;
  const now = new Date().toISOString();

  // -------------------------------------------------------------------
  // Réservation du stock AVANT l'insertion de la commande.
  // Les lignes d'un même produit sont agrégées pour éviter de valider
  // deux fois la même quantité contre un stock lu une seule fois.
  // -------------------------------------------------------------------
  type ReservedLine = {
    id: string;
    slug: string;
    name: string;
    qty: number;
    snapshot: number;
    mode: "supabase" | "medusa" | "fallback";
  };

  const grouped = new Map<string, { id: string; slug: string; name: string; qty: number; snapshot: number }>();
  for (const item of items) {
    const product = findProduct(catalog, { id: item.id, name: item.name });
    if (!product) continue;
    const existing = grouped.get(product.id);
    if (existing) existing.qty += item.qty;
    else grouped.set(product.id, {
      id: product.id,
      slug: product.slug,
      name: product.name,
      qty: item.qty,
      snapshot: product.stock,
    });
  }

  const reserved: ReservedLine[] = [];

  async function compensateStock(): Promise<void> {
    await Promise.allSettled(
      reserved.map(async (line) => {
        if (line.mode !== "medusa") {
          const { error } = await db.rpc("restore_product_stock", {
            p_id: line.id,
            p_slug: line.slug,
            p_qty: line.qty,
          });
          if (error) {
            // Migration absente : repli sur la valeur d'origine.
            await db.from("products").update({ stock: line.snapshot }).or(`id.eq.${line.id},slug.eq.${line.slug}`);
          }
        }
        await setMedusaStock(line.id, line.snapshot);
      })
    );
  }

  async function reserveStock(): Promise<string | null> {
    for (const line of grouped.values()) {
      const { data, error } = await db.rpc("decrement_product_stock", {
        p_id: line.id,
        p_slug: line.slug,
        p_qty: line.qty,
      });

      if (error) {
        // RPC pas encore déployée : on conserve l'ancien comportement.
        const next = Math.max(0, line.snapshot - line.qty);
        await db.from("products").update({ stock: next }).or(`id.eq.${line.id},slug.eq.${line.slug}`);
        await setMedusaStock(line.id, next);
        reserved.push({ ...line, mode: "fallback" });
        continue;
      }

      const newStock = typeof data === "number" ? data : -1;

      if (newStock === -2) {
        await compensateStock();
        return `Il ne reste plus assez de « ${line.name} » en stock.`;
      }

      if (newStock >= 0) {
        reserved.push({ ...line, mode: "supabase" });
        await setMedusaStock(line.id, newStock);
        continue;
      }

      // -1 : produit absent du miroir Supabase (catalogue Medusa uniquement).
      const next = Math.max(0, line.snapshot - line.qty);
      reserved.push({ ...line, mode: "medusa" });
      await setMedusaStock(line.id, next);
    }
    return null;
  }

  const stockError = await reserveStock();
  if (stockError) {
    return { ok: false, status: 409, error: stockError };
  }

  const { error: insertError } = await admin.from("orders").insert({
    id,
    user_id: userId,
    customer_name: name,
    customer_phone: phone,
    customer_email: email || null,
    city,
    commune,
    address,
    subtotal,
    shipping,
    discount,
    total,
    advance,
    remaining,
    payment_method: payment,
    promo_code: promoCode || null,
    status: "En attente d'avance",
    payment_status: "En attente d'avance",
    items,
  });

  if (insertError) {
    await compensateStock();
    return { ok: false, status: 500, error: "Impossible d'enregistrer la commande. Réessayez ou contactez-nous sur WhatsApp." };
  }

  let warning: string | undefined;

  if (loyaltyPoints > 0 && token) {
    const asUser = userClient(token);
    let redeemed: boolean | null = null;
    let redeemError: unknown = null;

    if (asUser) {
      // Version durcie : trace l'order_id pour empêcher une double
      // utilisation. Si la migration n'est pas encore appliquée, on
      // retombe sur l'ancienne signature à deux arguments.
      const first = await asUser.rpc("redeem_loyalty_points", {
        p_points: loyaltyPoints,
        p_reason: `Commande ${id}`,
        p_order_id: id,
      });
      redeemed = first.data === true;
      redeemError = first.error;

      if (first.error) {
        const legacy = await asUser.rpc("redeem_loyalty_points", {
          p_points: loyaltyPoints,
          p_reason: `Commande ${id}`,
        });
        redeemed = legacy.data === true;
        redeemError = legacy.error;
      }
    }

    if (redeemError || redeemed !== true) {
      warning = "Vos points fidélité n'ont pas pu être déduits. Contactez-nous sur WhatsApp.";
    }
  }

  let emailSent = false;
  const emailItems: OrderEmailItem[] = items.map(({ name: itemName, price, qty, size, color }) => ({
    name: itemName,
    price,
    qty,
    size,
    color,
  }));
  try {
    const result = await sendOrderEmails({
      id,
      customerName: name,
      customerEmail: email,
      customerPhone: phone,
      city,
      commune,
      address,
      subtotal,
      shipping,
      discount,
      total,
      advance,
      remaining,
      payment,
      status: "En attente d'avance",
      paymentStatus: "En attente d'avance",
      promoCode: promoCode || undefined,
      items: emailItems,
    });
    emailSent = result.sent > 0;
  } catch {
    emailSent = false;
  }

  // Notification plateforme : confirmation cliente + alerte des administrateurs.
  try {
    await notifyOrderCreated(admin, {
      id,
      userId,
      customerName: name,
      customerEmail: email || null,
      city,
      commune,
      total,
      advance,
      remaining,
      status: "En attente d'avance",
    });
  } catch {
    // Une notification ne doit jamais faire échouer la commande.
  }

  return {
    ok: true,
    warning,
    order: {
      id,
      date: now,
      subtotal,
      shipping,
      discount,
      total,
      advance,
      remaining,
      status: "En attente d'avance",
      payment,
      promoCode: promoCode || undefined,
      items,
      customer: { name, phone, city, commune, address, email: email || undefined },
      emailSent,
    },
  };
}
