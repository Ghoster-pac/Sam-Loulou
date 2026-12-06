/**
 * Les variables d'environnement peuvent contenir d'anciennes valeurs (ex.
 * « 014097723 ») déployées avant la correction. On normalise donc les numéros
 * à un format à 10 chiffres pour que la boutique affiche toujours le bon.
 */
const LEGACY_PHONE_FIXES: Record<string, string> = {
  "014097723": "0140977723",
};

function phone(value: string | undefined, fallback: string): string {
  let digits = (value || "").replace(/\D/g, "");
  if (digits.startsWith("225") && digits.length === 13) digits = digits.slice(3);
  const corrected = LEGACY_PHONE_FIXES[digits] || digits;
  return corrected.length === 10 ? corrected : fallback;
}

export const site = {
  name: "Chez Loulou",
  legalName: "Chez Loulou",
  tagline: "Élégance, Luxe et Mode à Bas Prix",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://cheloulou2.vercel.app",
  whatsapp: phone(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER, "0501089777"),
  whatsapp2: phone(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER_2, "0140977723"),
  email: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "roxanneloulou37@gmail.com",
  email2: process.env.NEXT_PUBLIC_SUPPORT_EMAIL_2 || "pacmanghoster@gmail.com",
  address: "Cocody",
  city: "Abidjan",
  country: "Côte d'Ivoire",
  hours: "24h/24, 7j/7",
  currency: "XOF",
  freeShippingFrom: 30000,
  advancePaymentPercent: 30,
  mobileMoneyNumber1: phone(process.env.NEXT_PUBLIC_MOBILE_MONEY_NUMBER_1, "0140977723"),
  mobileMoneyNumber2: phone(process.env.NEXT_PUBLIC_MOBILE_MONEY_NUMBER_2, "0501089777"),
  returnWindowDays: 7,
  promoLaunch: { code: "B1NV3NU3", percent: 10 },
  loyaltyPointsPerThousand: 1,
  loyaltyRewards: [
    { points: 50, amount: 1000 },
    { points: 100, amount: 2500 },
    { points: 250, amount: 7000 },
  ],
};

export function loyaltyTier(lifetimePoints: number): string {
  if (lifetimePoints >= 600) return "Platine";
  if (lifetimePoints >= 300) return "Or";
  if (lifetimePoints >= 100) return "Argent";
  return "Bronze";
}

export const deliveryZones = [
  { name: "Cocody", fee: 1000, delay: "24h" },
  { name: "Plateau", fee: 1000, delay: "24h" },
  { name: "Marcory", fee: 1500, delay: "24h" },
  { name: "Treichville", fee: 1500, delay: "24h" },
  { name: "Yopougon", fee: 2000, delay: "24h-48h" },
  { name: "Abobo", fee: 2000, delay: "24h-48h" },
  { name: "Adjamé", fee: 1500, delay: "24h" },
  { name: "Koumassi", fee: 1500, delay: "24h-48h" },
  { name: "Port-Bouët", fee: 2000, delay: "48h" },
  { name: "Bingerville", fee: 2500, delay: "48h" },
  { name: "Anyama", fee: 2500, delay: "48h" },
  { name: "Intérieur CI", fee: 5000, delay: "48h-72h" },
] as const;

export type DeliveryZone = (typeof deliveryZones)[number];

function normalizeZone(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * Retrouve la zone de livraison à partir de la commune et, à défaut, de la
 * ville. Utilisé côté serveur (création de commande) et côté client (panier,
 * checkout) afin que les frais soient toujours calculés de la même façon.
 */
export function resolveDeliveryZone(commune?: string | null, city?: string | null): DeliveryZone {
  const normalizedCommune = normalizeZone(commune || "");
  if (normalizedCommune) {
    const match = deliveryZones.find((zone) => normalizeZone(zone.name) === normalizedCommune);
    if (match) return match;
  }
  if (normalizeZone(city || "") && normalizeZone(city || "") !== "abidjan") {
    return deliveryZones.find((zone) => zone.name === "Intérieur CI") ?? deliveryZones[0];
  }
  return deliveryZones[0];
}

/**
 * Frais de livraison pour un sous-total et une destination donnés. La
 * livraison est offerte dès `site.freeShippingFrom` FCFA d'achat.
 */
export function shippingFor(
  subtotal: number,
  commune?: string | null,
  city?: string | null,
): { zone: DeliveryZone; fee: number; free: boolean } {
  const zone = resolveDeliveryZone(commune, city);
  const free = subtotal >= site.freeShippingFrom;
  return { zone, fee: free ? 0 : zone.fee, free };
}
