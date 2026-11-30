import { NextResponse } from "next/server";
import { formatPrice } from "@/data/catalog";
import { site } from "@/lib/site";

type OrderItem = {
  name?: string;
  price?: number;
  qty?: number;
  size?: string;
  color?: string;
};

type OrderEmailPayload = {
  id?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  city?: string;
  commune?: string;
  address?: string;
  total?: number;
  advance?: number;
  remaining?: number;
  payment?: string;
  promoCode?: string;
  items?: OrderItem[];
};

function esc(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[ch] as string));
}

function parseSender(raw?: string) {
  const value = raw || `${site.name} <${site.email}>`;
  const match = value.match(/<([^>]+)>/);
  const email = match?.[1] || value.trim();
  const name = match ? value.slice(0, match.index ?? 0).trim() : site.name;
  return { email: email || site.email, name: name || site.name };
}

function buildHtml(order: OrderEmailPayload): string {
  const items = Array.isArray(order.items) ? order.items : [];
  const itemsHtml = items.length
    ? items.map(i => `<li>${esc(i.name)} × ${Number(i.qty) || 1} — ${formatPrice(Number(i.price) || 0)}${i.size ? `, taille ${esc(i.size)}` : ""}${i.color ? `, ${esc(i.color)}` : ""}</li>`).join("")
    : "<li>Aucun article</li>";

  return `
    <div style="font-family:Arial,sans-serif;color:#3b2430;line-height:1.6">
      <h2 style="color:#7a1f3d">Merci ${esc(order.customerName || "chère cliente")} !</h2>
      <p>Votre commande <strong>${esc(order.id)}</strong> est bien enregistrée chez ${esc(site.name)}.</p>
      <p><strong>Total:</strong> ${formatPrice(Number(order.total) || 0)}<br>
      <strong>Avance ${site.advancePaymentPercent}% à payer:</strong> ${formatPrice(Number(order.advance) || 0)}<br>
      <strong>Reste à la livraison:</strong> ${formatPrice(Number(order.remaining) || 0)}</p>
      <p><strong>Paiement:</strong> ${esc(order.payment)}<br>
      <strong>Numéros Mobile Money:</strong> ${esc(site.mobileMoneyNumber1)} / ${esc(site.mobileMoneyNumber2)}<br>
      <strong>Livraison:</strong> ${esc(order.commune)}, ${esc(order.city)} — ${esc(order.address)}<br>
      <strong>Téléphone:</strong> ${esc(order.customerPhone)}</p>
      ${order.promoCode ? `<p><strong>Code promo:</strong> ${esc(order.promoCode)}</p>` : ""}
      <h3>Votre commande</h3>
      <ul>${itemsHtml}</ul>
      <p>Pour finaliser l'avance, contactez-nous sur WhatsApp: <strong>${esc(site.whatsapp)}</strong> / <strong>${esc(site.whatsapp2)}</strong>.</p>
      <p style="font-size:12px;color:#7c6c74">${esc(site.tagline)} — ${esc(site.address)}, ${esc(site.city)}. Ouvert ${esc(site.hours)}.</p>
    </div>
  `;
}

function buildText(order: OrderEmailPayload): string {
  const items = Array.isArray(order.items) ? order.items : [];
  return [
    `Merci ${order.customerName || "chère cliente"} !`,
    `Commande ${order.id} enregistrée chez ${site.name}.`,
    `Total: ${formatPrice(Number(order.total) || 0)}`,
    `Avance ${site.advancePaymentPercent}%: ${formatPrice(Number(order.advance) || 0)}`,
    `Reste à la livraison: ${formatPrice(Number(order.remaining) || 0)}`,
    `Paiement: ${order.payment}`,
    `Mobile Money: ${site.mobileMoneyNumber1} / ${site.mobileMoneyNumber2}`,
    `Livraison: ${order.commune}, ${order.city} — ${order.address}`,
    `Téléphone: ${order.customerPhone}`,
    order.promoCode ? `Code promo: ${order.promoCode}` : "",
    "Articles:",
    ...items.map(i => `- ${i.name || ""} × ${Number(i.qty) || 1} — ${formatPrice(Number(i.price) || 0)}`),
    `WhatsApp: ${site.whatsapp} / ${site.whatsapp2}`,
    `${site.tagline} — ${site.address}, ${site.city}. Ouvert ${site.hours}.`,
  ].filter(Boolean).join("\n");
}

export async function POST(request: Request) {
  const order = await request.json().catch(() => null) as OrderEmailPayload | null;

  if (!order?.id || !order?.customerEmail) {
    return NextResponse.json({ error: "Champs manquants" }, { status: 400 });
  }

  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) return NextResponse.json({ skipped: true }, { status: 200 });

  const sender = parseSender(process.env.EMAIL_FROM);
  const htmlContent = buildHtml(order);
  const textContent = buildText(order);

  const sendEmail = async (email: string, name: string, subject: string) => {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        sender,
        to: [{ email, name }],
        subject,
        htmlContent,
        textContent,
      }),
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) throw new Error(await res.text());
    return true;
  };

  const results = await Promise.allSettled([
    sendEmail(order.customerEmail, order.customerName || "Cliente", `Commande ${order.id} confirmée — ${site.name}`),
    sendEmail(site.email2 || site.email, `Admin ${site.name}`, `Nouvelle commande ${order.id} — ${site.name}`),
  ]);

  return NextResponse.json({
    sent: results.filter(r => r.status === "fulfilled").length,
    failed: results.filter(r => r.status === "rejected").length,
  });
}
