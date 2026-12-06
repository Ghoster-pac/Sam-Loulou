import "server-only";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { formatPrice } from "@/data/catalog";
import { site } from "@/lib/site";

export type ReceiptItem = {
  name?: string;
  price?: number;
  qty?: number;
  size?: string;
  color?: string;
};

export type ReceiptOrder = {
  id: string;
  createdAt?: string | null;
  customerName?: string;
  customerEmail?: string | null;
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
  paymentStatus?: string;
  status?: string;
  promoCode?: string | null;
  items?: ReceiptItem[];
};

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN = 48;

/** pdf-lib (WinAnsi) ne sait pas encoder toutes les espaces Unicode ni les emojis. */
function safe(value: unknown): string {
  return String(value ?? "")
    .replace(/[\u202f\u00a0\u2009\u2007]/g, " ")
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/[^\x20-\x7E\u00A0-\u00FF]/g, "");
}

function dateFr(value?: string | null): string {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return safe(new Date().toLocaleDateString("fr-FR"));
  return safe(
    date.toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  );
}

function wrap(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const words = safe(text).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [""];
}

function drawLine(
  page: PDFPage,
  text: string,
  x: number,
  y: number,
  font: PDFFont,
  size: number,
  color = rgb(0.23, 0.14, 0.19)
) {
  page.drawText(safe(text), { x, y, size, font, color });
}

function drawRight(
  page: PDFPage,
  text: string,
  right: number,
  y: number,
  font: PDFFont,
  size: number,
  color = rgb(0.23, 0.14, 0.19)
) {
  const value = safe(text);
  page.drawText(value, {
    x: right - font.widthOfTextAtSize(value, size),
    y,
    size,
    font,
    color,
  });
}

export async function buildReceiptPdf(order: ReceiptOrder): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const maroon = rgb(0.478, 0.122, 0.239);
  const muted = rgb(0.486, 0.424, 0.455);
  const cream = rgb(0.996, 0.965, 0.949);

  const right = PAGE_WIDTH - MARGIN;
  const contentWidth = right - MARGIN;

  let page = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let y = PAGE_HEIGHT - MARGIN;

  function drawTableHeader() {
    page.drawRectangle({ x: MARGIN, y: y - 20, width: contentWidth, height: 22, color: cream });
    drawLine(page, "Article", MARGIN + 8, y - 14, bold, 9, maroon);
    drawRight(page, "Qte", MARGIN + contentWidth - 190, y - 14, bold, 9, maroon);
    drawRight(page, "Prix", MARGIN + contentWidth - 110, y - 14, bold, 9, maroon);
    drawRight(page, "Total", right - 8, y - 14, bold, 9, maroon);
    y -= 30;
  }

  /** Nouvelle page avec un en-tête compact et le rappel des colonnes. */
  function newPage() {
    page = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    y = PAGE_HEIGHT - MARGIN;
    page.drawRectangle({ x: MARGIN, y: y - 34, width: contentWidth, height: 40, color: cream });
    drawLine(page, site.name, MARGIN + 12, y - 12, bold, 14, maroon);
    drawRight(page, `Recu ${order.id}`, right - 12, y - 12, font, 9, muted);
    y -= 54;
    drawTableHeader();
  }

  // Bandeau d'en-tête (première page).
  page.drawRectangle({ x: MARGIN, y: y - 70, width: contentWidth, height: 86, color: cream });
  drawLine(page, site.name, MARGIN + 16, y - 4, bold, 24, maroon);
  drawLine(page, site.tagline, MARGIN + 16, y - 26, font, 10, muted);
  drawLine(page, `${site.address}, ${site.city} - ${site.country}`, MARGIN + 16, y - 42, font, 9, muted);
  drawLine(page, `WhatsApp ${site.whatsapp} / ${site.whatsapp2}`, MARGIN + 16, y - 56, font, 9, muted);
  drawRight(page, "RECU DE COMMANDE", right - 16, y - 8, bold, 12, maroon);
  drawRight(page, `N° ${order.id}`, right - 16, y - 26, font, 9);
  y -= 100;

  // Coordonnées cliente et informations.
  drawLine(page, "CLIENTE", MARGIN, y, bold, 10, maroon);
  drawLine(page, "COMMANDE", MARGIN + contentWidth / 2, y, bold, 10, maroon);
  y -= 16;
  const leftLines = [
    order.customerName || "Cliente",
    order.customerPhone || "",
    order.customerEmail || "",
    [order.commune, order.city].filter(Boolean).join(", "),
    order.address || "",
  ].filter(Boolean);
  const rightLines = [
    `Date : ${dateFr(order.createdAt)}`,
    `Statut : ${order.status || "En attente d'avance"}`,
    `Paiement : ${order.payment || ""}${order.paymentStatus ? ` (${order.paymentStatus})` : ""}`,
    order.promoCode ? `Code promo : ${order.promoCode}` : "",
  ].filter(Boolean);

  let leftY = y;
  for (const line of leftLines) {
    for (const piece of wrap(line, font, 9, contentWidth / 2 - 16)) {
      drawLine(page, piece, MARGIN, leftY, font, 9);
      leftY -= 13;
    }
  }
  let rightY = y;
  for (const line of rightLines) {
    for (const piece of wrap(line, font, 9, contentWidth / 2 - 16)) {
      drawLine(page, piece, MARGIN + contentWidth / 2, rightY, font, 9);
      rightY -= 13;
    }
  }
  y = Math.min(leftY, rightY) - 14;

  drawTableHeader();

  const items = Array.isArray(order.items) ? order.items : [];
  for (const item of items) {
    const details = [item.size ? `Taille ${item.size}` : "", item.color || ""].filter(Boolean).join(" - ");
    const nameLines = wrap(item.name || "Article", font, 9, contentWidth - 210);
    const qty = Number(item.qty) || 1;
    const price = Number(item.price) || 0;
    const rowHeight = nameLines.length * 12 + (details ? 11 : 4);

    // On change de page AVANT de dessiner : aucun article n'est omis.
    if (y - rowHeight < 220) {
      newPage();
    }

    let lineY = y;
    for (const nameLine of nameLines) {
      drawLine(page, nameLine, MARGIN + 8, lineY, font, 9);
      lineY -= 12;
    }
    if (details) {
      drawLine(page, details, MARGIN + 8, lineY + 1, font, 7.5, muted);
      lineY -= 11;
    }

    drawRight(page, String(qty), MARGIN + contentWidth - 190, y, font, 9);
    drawRight(page, formatPrice(price), MARGIN + contentWidth - 110, y, font, 9);
    drawRight(page, formatPrice(price * qty), right - 8, y, font, 9);
    y = lineY - 6;
  }

  // Totaux : on s'assure qu'ils tiennent sur la page courante.
  if (y < 220) {
    newPage();
  }

  y -= 6;
  page.drawLine({ start: { x: MARGIN, y }, end: { x: right, y }, thickness: 0.8, color: rgb(0.92, 0.85, 0.82) });
  y -= 18;
  const totalRows: Array<[string, number]> = [
    ["Sous-total", Number(order.subtotal) || 0],
    ["Livraison", Number(order.shipping) || 0],
    ["Reduction", -(Number(order.discount) || 0)],
  ];
  if (!Number(order.shipping)) totalRows.splice(1, 1);
  if (!Number(order.discount)) totalRows.splice(-1, 1);
  for (const [label, amount] of totalRows) {
    drawLine(page, label, MARGIN + contentWidth / 2 + 20, y, font, 9, muted);
    drawRight(page, formatPrice(amount), right - 8, y, font, 9);
    y -= 15;
  }
  drawLine(page, "TOTAL", MARGIN + contentWidth / 2 + 20, y, bold, 11, maroon);
  drawRight(page, formatPrice(Number(order.total) || 0), right - 8, y, bold, 11, maroon);
  y -= 24;
  drawLine(page, `Avance ${site.advancePaymentPercent}% a regler`, MARGIN + contentWidth / 2 + 20, y, font, 9, muted);
  drawRight(page, formatPrice(Number(order.advance) || 0), right - 8, y, font, 9);
  y -= 15;
  drawLine(page, "Reste a la livraison", MARGIN + contentWidth / 2 + 20, y, font, 9, muted);
  drawRight(page, formatPrice(Number(order.remaining) || 0), right - 8, y, font, 9);

  // Pied de page (dernière page).
  page.drawRectangle({ x: MARGIN, y: MARGIN + 50, width: contentWidth, height: 0.8, color: rgb(0.92, 0.85, 0.82) });
  drawLine(page, "Merci pour votre confiance.", MARGIN, MARGIN + 32, bold, 9, maroon);
  drawLine(
    page,
    `Retours acceptes sous ${site.returnWindowDays} jours. Service ${site.hours}.`,
    MARGIN,
    MARGIN + 16,
    font,
    8,
    muted
  );
  drawRight(page, `${site.email} - ${site.url}`, right, MARGIN + 16, font, 8, muted);

  // Numérotation sur toutes les pages.
  const pages = doc.getPages();
  pages.forEach((current, index) => {
    drawRight(current, `Page ${index + 1}/${pages.length}`, right, MARGIN + 32, font, 8, muted);
  });

  return doc.save();
}
