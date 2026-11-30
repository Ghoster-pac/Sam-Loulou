export const site = {
  name: "Chez Loulou",
  legalName: "Chez Loulou",
  tagline: "Élégance, Luxe et Mode à Bas Prix",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://cheloulou2.vercel.app",
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "0501089777",
  whatsapp2: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER_2 || "0140977723",
  email: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "roxanneloulou37@gmail.com",
  email2: process.env.NEXT_PUBLIC_SUPPORT_EMAIL_2 || "pacmanghoster@gmail.com",
  address: "Cocody",
  city: "Abidjan",
  country: "Côte d'Ivoire",
  hours: "24h/24, 7j/7",
  currency: "XOF",
  freeShippingFrom: 30000,
  advancePaymentPercent: 30,
  mobileMoneyNumber1: process.env.NEXT_PUBLIC_MOBILE_MONEY_NUMBER_1 || "014097723",
  mobileMoneyNumber2: process.env.NEXT_PUBLIC_MOBILE_MONEY_NUMBER_2 || "0501089777",
  returnWindowHours: 7, // tel qu'indiqué; à confirmer si "7 jours"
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
];
