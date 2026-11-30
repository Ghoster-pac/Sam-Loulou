export type Campaign = {
  id: string;
  name: string;
  type: "seasonal" | "black_friday" | "flash" | "launch";
  active: boolean;
  start: string; // ISO date
  end: string;   // ISO date
  discountPercent: number;
  banner: string;
  code?: string;
};

export const campaigns: Campaign[] = [
  {
    id: "launch",
    name: "Offre de lancement",
    type: "launch",
    active: true,
    start: "2026-01-01",
    end: "2026-12-31",
    discountPercent: 10,
    banner: "Bienvenue chez Chez Loulou ! Utilisez le code B1NV3NU3 pour -10%.",
    code: "B1NV3NU3",
  },
  {
    id: "black-friday",
    name: "Black Friday",
    type: "black_friday",
    active: true,
    start: "2026-11-27",
    end: "2026-11-30",
    discountPercent: 30,
    banner: "Black Friday Chez Loulou : jusqu'à -30% sur une sélection chaussures & sacs !",
  },
  {
    id: "seasonal-fetes",
    name: "Saison des Fêtes",
    type: "seasonal",
    active: true,
    start: "2026-12-01",
    end: "2026-12-31",
    discountPercent: 15,
    banner: "Saison des Fêtes : offres spéciales pour sublimer vos looks de fin d'année.",
  },
];

export function getActiveCampaigns(date = new Date()) {
  const t = date.getTime();
  return campaigns.filter(c => c.active && t >= new Date(c.start).getTime() && t <= new Date(c.end + "T23:59:59").getTime());
}
