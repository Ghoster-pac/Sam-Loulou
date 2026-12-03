import { NextResponse } from "next/server";
import { products, formatPrice } from "@/data/catalog";
import { supabase } from "@/lib/supabase";
import { site } from "@/lib/site";
import { callAi, getAiCandidates } from "@/lib/ai";
import { fetchMedusaServerProducts } from "@/lib/products-server";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";
import { getSeasonSnapshot } from "@/lib/seasons-server";

const CHAT_WINDOW_MS = 10 * 60_000;
const CHAT_LIMIT = Number(process.env.CHAT_RATE_LIMIT ?? 30) || 30;
const CATALOG_TTL_MS = 5 * 60_000;

let catalogCache: { at: number; lines: string[] } | null = null;

type ChatMsg = { role: "user" | "assistant"; content: string };
type CatalogItem = {
  name: string;
  category: string;
  subcategory: string;
  price: number;
  oldPrice: number | null;
  colors: string[];
  sizes: string[];
};

function cleanHistory(value: unknown): ChatMsg[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((m): m is Record<string, unknown> => Boolean(m) && typeof m === "object")
    .filter(m => m.role === "user" || m.role === "assistant")
    .filter(m => typeof m.content === "string")
    .slice(-6)
    .map(m => ({ role: m.role as "user" | "assistant", content: String(m.content).slice(0, 600) }));
}

async function catalogLines(): Promise<string[]> {
  if (catalogCache && Date.now() - catalogCache.at < CATALOG_TTL_MS) {
    return catalogCache.lines;
  }

  let list: CatalogItem[] = products.slice(0, 40).map(p => ({
    name: p.name,
    category: p.category,
    subcategory: p.subcategory,
    price: p.price,
    oldPrice: p.oldPrice,
    colors: p.colors,
    sizes: p.sizes,
  }));

  // Medusa est la source prioritaire, avec un timeout court pour ne pas
  // bloquer la réponse quand le backend Render est à froid.
  try {
    const medusaProducts = await fetchMedusaServerProducts(40);
    if (medusaProducts.length) {
      list = medusaProducts.slice(0, 40).map(p => ({
        name: p.name,
        category: p.category,
        subcategory: p.subcategory,
        price: p.price,
        oldPrice: p.oldPrice,
        colors: p.colors,
        sizes: p.sizes,
      }));
    }
  } catch {
    // On garde le catalogue local si Medusa est momentanément indisponible.
  }

  if (supabase && list.length === products.slice(0, 40).length) {
    try {
      const { data, error } = await supabase
        .from("products")
        .select("name,category,subcategory,price,old_price,colors,sizes")
        .eq("active", true)
        .limit(40)
        .abortSignal(AbortSignal.timeout(2500));

      if (!error && Array.isArray(data) && data.length) {
        list = (data as Array<Record<string, unknown>>).map(r => ({
          name: String(r.name ?? ""),
          category: String(r.category ?? ""),
          subcategory: String(r.subcategory ?? ""),
          price: Number(r.price) || 0,
          oldPrice: r.old_price ? Number(r.old_price) : null,
          colors: Array.isArray(r.colors) ? r.colors.map(String) : [],
          sizes: Array.isArray(r.sizes) ? r.sizes.map(String) : [],
        }));
      }
    } catch {
      // Catalogue local conservé.
    }
  }

  const lines = list.map(p =>
    `- ${p.name} | ${p.category} / ${p.subcategory} | ${formatPrice(p.price)}` +
    `${p.oldPrice ? ` (au lieu de ${formatPrice(p.oldPrice)})` : ""}` +
    ` | couleurs: ${p.colors.join(", ") || "—"} | tailles: ${p.sizes.join(", ") || "—"}`
  );

  catalogCache = { at: Date.now(), lines };
  return lines;
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({})) as Record<string, unknown>;
  const message = typeof body.message === "string" ? body.message.trim().slice(0, 500) : "";

  if (!message) return NextResponse.json({ reply: null, source: "fallback" });

  const limit = checkRateLimit(`chat:${clientIp(request)}`, CHAT_LIMIT, CHAT_WINDOW_MS);
  if (!limit.allowed) {
    return NextResponse.json(
      { reply: null, source: "rate-limit", error: "Trop de messages, merci de patienter quelques minutes." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  try {
    if (!getAiCandidates().length) {
      return NextResponse.json({ reply: null, source: "fallback" });
    }

    const catalog = await catalogLines();
    const seasonSnapshot = await getSeasonSnapshot();
    const promoLine = seasonSnapshot.promos.length
      ? seasonSnapshot.promos.map((promo) => `${promo.code} (-${promo.percent}%, ${promo.name})`).join(", ")
      : `${site.promoLaunch.code} (-${site.promoLaunch.percent}%)`;

    const system = [
      `Vous êtes LouLou, conseillère mode de ${site.name}, à ${site.address}, ${site.city}, ${site.country}.`,
      `Slogan: ${site.tagline}. Ouvert ${site.hours}.`,
      `WhatsApp: ${site.whatsapp} / ${site.whatsapp2}. Emails: ${site.email} / ${site.email2}.`,
      `Paiement: MTN Mobile Money, Moov Money et Orange Money uniquement. Avance de ${site.advancePaymentPercent}% pour confirmer, reste à la livraison/réception.`,
      `Livraison en Côte d'Ivoire: 24h, 48h ou 72h selon la commune. Frais selon commune, offerte dès ${formatPrice(site.freeShippingFrom)}.`,
      `Codes promo réellement actifs aujourd'hui: ${promoLine}.`,
      seasonSnapshot.active
        ? `Événement en cours: ${seasonSnapshot.active.emoji} ${seasonSnapshot.active.name} — ${seasonSnapshot.active.banner}`
        : "Aucun événement saisonnier en cours.",
      "Répondez toujours en français, de façon courte, chaleureuse et utile.",
      "Recommandez au maximum 3 produits à partir du catalogue ci-dessous. N'inventez aucun produit, prix, stock ou moyen de paiement.",
      "Si vous ne savez pas, invitez la cliente à contacter le WhatsApp de la boutique.",
      "",
      "Catalogue actif:",
      ...catalog,
    ].join("\n");

    const result = await callAi(
      [
        { role: "system", content: system },
        ...cleanHistory(body.history),
        { role: "user", content: message },
      ],
      { maxTokens: 260, temperature: 0.7, timeoutMs: 20000 }
    );

    if (!result.ok) {
      return NextResponse.json({ reply: null, source: "fallback", error: result.error });
    }
    return NextResponse.json({ reply: result.text, source: result.provider });
  } catch {
    return NextResponse.json({ reply: null, source: "fallback", error: "IA indisponible" });
  }
}
