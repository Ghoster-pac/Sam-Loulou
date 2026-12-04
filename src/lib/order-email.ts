import { formatPrice } from "@/data/catalog";
import { site } from "@/lib/site";

export type OrderEmailItem = {
  name?: string;
  price?: number;
  qty?: number;
  size?: string;
  color?: string;
};

export type OrderEmailPayload = {
  id?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  city?: string;
  commune?: string;
  address?: string;
  subtotal?: number;
  shipping?: number;
  discount?: number;
  total?: number;
  advance?: number;
  remaining?: number;
  payment?: string;
  status?: string;
  paymentStatus?: string;
  promoCode?: string;
  items?: OrderEmailItem[];
};

const ADMIN_FALLBACK = ["pacmanghoster@gmail.com", "roxanneloulou37@gmail.com"];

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

/** Adresses de la boutique qui reçoivent une copie de chaque commande. */
export function adminRecipients(): Array<{ email: string; name: string }> {
  const raw = process.env.ADMIN_EMAILS || "";
  const fromEnv = raw.split(",").map((value) => value.trim()).filter(Boolean);
  const list = fromEnv.length ? fromEnv : [site.email2 || site.email, ...ADMIN_FALLBACK];
  const unique = Array.from(new Set(list.map((email) => email.toLowerCase())));
  return unique.map((email) => ({ email, name: `Boutique ${site.name}` }));
}

function itemsHtml(order: OrderEmailPayload): string {
  const items = Array.isArray(order.items) ? order.items : [];
  if (!items.length) return "<li>Aucun article</li>";
  return items
    .map((item) => {
      const details = [
        item.size ? `taille ${esc(item.size)}` : "",
        item.color ? esc(item.color) : "",
      ].filter(Boolean).join(", ");
      return `<li>${esc(item.name)} × ${Number(item.qty) || 1} — ${formatPrice(Number(item.price) || 0)}${details ? ` <span style="color:#7c6c74">(${details})</span>` : ""}</li>`;
    })
    .join("");
}

function orderSummaryHtml(order: OrderEmailPayload): string {
  return `
    <table style="width:100%;border-collapse:collapse;margin:12px 0">
      <tr><td style="padding:4px 0;color:#7c6c74">Sous-total</td><td style="text-align:right">${formatPrice(Number(order.subtotal) || 0)}</td></tr>
      ${Number(order.shipping) ? `<tr><td style="padding:4px 0;color:#7c6c74">Livraison</td><td style="text-align:right">${formatPrice(Number(order.shipping) || 0)}</td></tr>` : ""}
      ${Number(order.discount) ? `<tr><td style="padding:4px 0;color:#7c6c74">Réduction</td><td style="text-align:right">-${formatPrice(Number(order.discount) || 0)}</td></tr>` : ""}
      <tr><td style="padding:8px 0;border-top:1px solid #ead9d0;font-weight:bold">Total</td><td style="padding:8px 0;border-top:1px solid #ead9d0;text-align:right;font-weight:bold">${formatPrice(Number(order.total) || 0)}</td></tr>
      <tr><td style="padding:4px 0;color:#7c6c74">Avance ${site.advancePaymentPercent}%</td><td style="text-align:right">${formatPrice(Number(order.advance) || 0)}</td></tr>
      <tr><td style="padding:4px 0;color:#7c6c74">Reste à la livraison</td><td style="text-align:right">${formatPrice(Number(order.remaining) || 0)}</td></tr>
    </table>`;
}

function shippingHtml(order: OrderEmailPayload): string {
  return `
    <p><strong>Livraison :</strong> ${esc(order.commune)}, ${esc(order.city)} — ${esc(order.address)}<br>
    <strong>Téléphone :</strong> ${esc(order.customerPhone)}${order.customerEmail ? `<br><strong>Email :</strong> ${esc(order.customerEmail)}` : ""}<br>
    <strong>Paiement :</strong> ${esc(order.payment)}${order.paymentStatus ? ` · ${esc(order.paymentStatus)}` : ""}</p>`;
}

function buildCustomerHtml(order: OrderEmailPayload, heading: string, intro: string): string {
  return `
    <div style="font-family:Arial,sans-serif;color:#3b2430;line-height:1.6;max-width:620px;margin:auto">
      <h2 style="color:#7a1f3d">${esc(heading)}</h2>
      <p>${intro}</p>
      ${orderSummaryHtml(order)}
      ${shippingHtml(order)}
      ${order.promoCode ? `<p><strong>Code promo :</strong> ${esc(order.promoCode)}</p>` : ""}
      <h3 style="margin-top:20px">Votre commande</h3>
      <ul>${itemsHtml(order)}</ul>
      <p>Pour toute question ou pour finaliser l'avance, contactez-nous sur WhatsApp :
      <strong>${esc(site.whatsapp)}</strong> / <strong>${esc(site.whatsapp2)}</strong>.</p>
      <p style="font-size:12px;color:#7c6c74">${esc(site.tagline)} — ${esc(site.address)}, ${esc(site.city)}. Ouvert ${esc(site.hours)}.<br>
      ${esc(site.email)} · ${esc(site.email2)}</p>
    </div>`;
}

function buildAdminHtml(order: OrderEmailPayload, subject: string): string {
  return `
    <div style="font-family:Arial,sans-serif;color:#3b2430;line-height:1.6;max-width:640px;margin:auto">
      <h2 style="color:#7a1f3d">${esc(subject)}</h2>
      <p><strong>Commande :</strong> ${esc(order.id)}<br>
      <strong>Statut :</strong> ${esc(order.status || "En attente d'avance")}<br>
      <strong>Paiement :</strong> ${esc(order.paymentStatus || order.payment || "")}</p>
      <p><strong>Cliente :</strong> ${esc(order.customerName)}<br>
      <strong>Téléphone :</strong> ${esc(order.customerPhone)}<br>
      <strong>Email :</strong> ${esc(order.customerEmail || "Non fourni")}</p>
      ${orderSummaryHtml(order)}
      ${shippingHtml(order)}
      ${order.promoCode ? `<p><strong>Code promo :</strong> ${esc(order.promoCode)}</p>` : ""}
      <h3 style="margin-top:20px">Articles</h3>
      <ul>${itemsHtml(order)}</ul>
      <p style="font-size:12px;color:#7c6c74">Email automatique — ${esc(site.url)}</p>
    </div>`;
}

function buildText(order: OrderEmailPayload, heading: string, intro: string): string {
  const items = Array.isArray(order.items) ? order.items : [];
  return [
    heading,
    intro.replace(/<[^>]+>/g, ""),
    `Commande : ${order.id}`,
    `Statut : ${order.status || "En attente d'avance"}`,
    `Total : ${formatPrice(Number(order.total) || 0)}`,
    `Avance ${site.advancePaymentPercent}% : ${formatPrice(Number(order.advance) || 0)}`,
    `Reste à la livraison : ${formatPrice(Number(order.remaining) || 0)}`,
    `Paiement : ${order.payment || ""}${order.paymentStatus ? ` · ${order.paymentStatus}` : ""}`,
    `Mobile Money : ${site.mobileMoneyNumber1} / ${site.mobileMoneyNumber2}`,
    `Livraison : ${order.commune || ""}, ${order.city || ""} — ${order.address || ""}`,
    `Cliente : ${order.customerName || ""} · ${order.customerPhone || ""}${order.customerEmail ? ` · ${order.customerEmail}` : ""}`,
    order.promoCode ? `Code promo : ${order.promoCode}` : "",
    "Articles :",
    ...items.map(i => `- ${i.name || ""} × ${Number(i.qty) || 1} — ${formatPrice(Number(i.price) || 0)}`),
    `WhatsApp : ${site.whatsapp} / ${site.whatsapp2}`,
    `${site.tagline} — ${site.address}, ${site.city}. Ouvert ${site.hours}.`,
  ].filter(Boolean).join("\n");
}

type SendAttachment = { content: string; name: string };

type SendInput = {
  to: Array<{ email: string; name: string }>;
  subject: string;
  html: string;
  text: string;
  attachments?: SendAttachment[];
};

const RETRY_DELAYS_MS = [0, 400];

async function sendBrevo(input: SendInput): Promise<boolean> {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) return false;

  const sender = parseSender(process.env.EMAIL_FROM);
  let lastError: unknown = null;

  for (const delay of RETRY_DELAYS_MS) {
    if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
    try {
      const response = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "api-key": apiKey, "Content-Type": "application/json" },
        body: JSON.stringify({
          sender,
          to: input.to,
          subject: input.subject,
          htmlContent: input.html,
          textContent: input.text,
          ...(input.attachments?.length ? { attachment: input.attachments } : {}),
        }),
        signal: AbortSignal.timeout(20000),
      });
      if (response.ok) return true;
      lastError = new Error(await response.text());
    } catch (error) {
      lastError = error;
    }
  }

  if (lastError) {
    console.warn("[order-email] Échec d'envoi Brevo:", lastError instanceof Error ? lastError.message : lastError);
  }
  return false;
}

/**
 * Envoie la confirmation à la cliente et une copie à la boutique.
 * La copie admin part même si la cliente n'a pas laissé d'email.
 * Ne bloque jamais la commande : les erreurs sont seulement comptées.
 */
export async function sendOrderEmails(
  order: OrderEmailPayload
): Promise<{ sent: number; failed: number; skipped?: boolean }> {
  if (!process.env.BREVO_API_KEY) return { sent: 0, failed: 0, skipped: true };

  const tasks: Array<Promise<boolean>> = [];

  if (order.customerEmail) {
    tasks.push(
      sendBrevo({
        to: [{ email: order.customerEmail, name: order.customerName || "Cliente" }],
        subject: `Commande ${order.id} confirmée — ${site.name}`,
        html: buildCustomerHtml(
          order,
          `Merci ${order.customerName || "chère cliente"} !`,
          `Votre commande <strong>${esc(order.id)}</strong> est bien enregistrée chez ${esc(site.name)}.`
        ),
        text: buildText(
          order,
          `Merci ${order.customerName || "chère cliente"} !`,
          `Votre commande ${order.id} est bien enregistrée chez ${site.name}.`
        ),
      })
    );
  }

  const admins = adminRecipients();
  if (admins.length) {
    tasks.push(
      sendBrevo({
        to: admins,
        subject: `Nouvelle commande ${order.id} — ${site.name}`,
        html: buildAdminHtml(order, "Nouvelle commande reçue"),
        text: buildText(order, "Nouvelle commande reçue", `Une nouvelle commande a été passée sur ${site.name}.`),
      })
    );
  }

  const results = await Promise.allSettled(tasks);
  return {
    sent: results.filter(r => r.status === "fulfilled" && r.value).length,
    failed: results.filter(r => r.status === "rejected" || (r.status === "fulfilled" && !r.value)).length,
  };
}

const STATUS_INTRO: Record<string, string> = {
  "Avance reçue": "Nous avons bien reçu votre avance. Votre commande passe en préparation.",
  "En préparation": "Votre commande est en préparation dans notre atelier.",
  "Expédiée": "Bonne nouvelle : votre commande est en route vers vous.",
  "Livrée": "Votre commande a été livrée. Merci pour votre confiance !",
  "Annulée": "Votre commande a été annulée. Contactez-nous si vous avez la moindre question.",
  "Retour demandé": "Nous avons bien enregistré votre demande de retour.",
  "Remboursée": "Votre remboursement a été traité.",
};

/**
 * Prévient la cliente (et copie la boutique) lorsqu'une commande change de statut.
 */
export async function sendOrderStatusEmail(
  order: OrderEmailPayload,
  status: string
): Promise<{ sent: number; failed: number; skipped?: boolean }> {
  if (!process.env.BREVO_API_KEY) return { sent: 0, failed: 0, skipped: true };

  const intro = STATUS_INTRO[status] || `Le statut de votre commande est maintenant : ${status}.`;
  const tasks: Array<Promise<boolean>> = [];

  if (order.customerEmail) {
    tasks.push(
      sendBrevo({
        to: [{ email: order.customerEmail, name: order.customerName || "Cliente" }],
        subject: `Commande ${order.id} : ${status} — ${site.name}`,
        html: buildCustomerHtml(order, `Votre commande : ${status}`, intro),
        text: buildText(order, `Votre commande : ${status}`, intro),
      })
    );
  }

  const admins = adminRecipients();
  if (admins.length) {
    tasks.push(
      sendBrevo({
        to: admins,
        subject: `Commande ${order.id} → ${status}`,
        html: buildAdminHtml(order, `Mise à jour : ${status}`),
        text: buildText(order, `Mise à jour : ${status}`, `La commande ${order.id} est passée au statut « ${status} ».`),
      })
    );
  }

  const results = await Promise.allSettled(tasks);
  return {
    sent: results.filter(r => r.status === "fulfilled" && r.value).length,
    failed: results.filter(r => r.status === "rejected" || (r.status === "fulfilled" && !r.value)).length,
  };
}

/**
 * Envoie le reçu PDF de la commande validée à la cliente, avec copie boutique.
 * `pdfBase64` provient de `buildReceiptPdf` (pdf-lib).
 */
export async function sendOrderReceiptEmail(
  order: OrderEmailPayload,
  pdfBase64: string
): Promise<{ sent: number; failed: number; skipped?: boolean }> {
  if (!process.env.BREVO_API_KEY) return { sent: 0, failed: 0, skipped: true };

  const fileName = `recu-${order.id || "commande"}.pdf`;
  const attachments: SendAttachment[] = [{ content: pdfBase64, name: fileName }];
  const tasks: Array<Promise<boolean>> = [];

  const intro =
    "Votre commande a été validée. Vous trouverez ci-joint votre reçu PDF officiel, également disponible dans votre espace cliente.";

  if (order.customerEmail) {
    tasks.push(
      sendBrevo({
        to: [{ email: order.customerEmail, name: order.customerName || "Cliente" }],
        subject: `Votre reçu ${order.id} — ${site.name}`,
        html: buildCustomerHtml(order, `Reçu de commande ${order.id}`, intro),
        text: buildText(order, `Reçu de commande ${order.id}`, intro),
        attachments,
      })
    );
  }

  const admins = adminRecipients();
  if (admins.length) {
    tasks.push(
      sendBrevo({
        to: admins,
        subject: `Reçu ${order.id} envoyé à la cliente`,
        html: buildAdminHtml(order, "Reçu de commande validée"),
        text: buildText(order, "Reçu de commande validée", `Le reçu PDF de la commande ${order.id} a été généré.`),
        attachments,
      })
    );
  }

  const results = await Promise.allSettled(tasks);
  return {
    sent: results.filter(r => r.status === "fulfilled" && r.value).length,
    failed: results.filter(r => r.status === "rejected" || (r.status === "fulfilled" && !r.value)).length,
  };
}

/** Email de bienvenue à la newsletter (best effort, jamais bloquant). */
export async function sendNewsletterWelcome(email: string): Promise<boolean> {
  if (!process.env.BREVO_API_KEY) return false;
  const promos = `${site.promoLaunch.code} (-${site.promoLaunch.percent}%)`;
  const html = `
    <div style="font-family:Arial,sans-serif;color:#3b2430;line-height:1.6;max-width:600px;margin:auto">
      <h2 style="color:#7a1f3d">Bienvenue chez ${esc(site.name)} ✨</h2>
      <p>Merci pour votre inscription. Vous recevrez nos nouveautés et offres exclusives.</p>
      <p>Pour fêter ça, profitez de <strong>${esc(promos)}</strong> sur votre prochaine commande.</p>
      <p><a href="${esc(site.url)}/catalogue" style="display:inline-block;background:#7a1f3d;color:#fff;padding:10px 18px;border-radius:999px;text-decoration:none">Découvrir la boutique</a></p>
      <p style="font-size:12px;color:#7c6c74">${esc(site.tagline)} — ${esc(site.address)}, ${esc(site.city)}. Ouvert ${esc(site.hours)}.</p>
    </div>`;
  return sendBrevo({
    to: [{ email, name: "Cliente" }],
    subject: `Bienvenue chez ${site.name}`,
    html,
    text: `Bienvenue chez ${site.name} ! Code ${promos}. ${site.url}/catalogue`,
  });
}
