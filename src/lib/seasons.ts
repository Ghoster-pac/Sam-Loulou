/**
 * Saisons commerciales : moteur commun au storefront, au checkout et à l'admin.
 * Les dates sont récurrentes chaque année (mois/jour), avec un mode « forcé »
 * piloté depuis le tableau de bord.
 */

export type Season = {
  id: string;
  name: string;
  emoji: string;
  banner: string;
  promoCode: string | null;
  discountPercent: number;
  theme: "default" | "noel" | "valentin" | "ete" | "rentree" | "black-friday" | "paques" | "ramadan" | "soldes" | "custom";
  startMonth: number;
  startDay: number;
  endMonth: number;
  endDay: number;
  active: boolean;
  priority: number;
  manual: boolean;
  updatedAt?: string;
};

export const DEFAULT_SEASONS: Season[] = [
  {
    id: "nouvel-an",
    name: "Nouvel An",
    emoji: "🎉",
    banner: "Bonne année ! Repartez du bon pied avec -10% sur la sélection.",
    promoCode: "NOUVELAN10",
    discountPercent: 10,
    theme: "noel",
    startMonth: 12,
    startDay: 30,
    endMonth: 1,
    endDay: 7,
    active: true,
    priority: 60,
    manual: false,
  },
  {
    id: "saint-valentin",
    name: "Saint-Valentin",
    emoji: "💝",
    banner: "Saint-Valentin : offrez-lui une tenue qui fait battre le cœur. -10% avec AMOUR10.",
    promoCode: "AMOUR10",
    discountPercent: 10,
    theme: "valentin",
    startMonth: 2,
    startDay: 5,
    endMonth: 2,
    endDay: 16,
    active: true,
    priority: 55,
    manual: false,
  },
  {
    id: "soldes",
    name: "Soldes",
    emoji: "🏷️",
    banner: "Soldes Chez Loulou : les prix baissent, le style reste.",
    promoCode: "SOLDES15",
    discountPercent: 15,
    theme: "soldes",
    startMonth: 1,
    startDay: 8,
    endMonth: 2,
    endDay: 4,
    active: true,
    priority: 20,
    manual: false,
  },
  {
    id: "ramadan",
    name: "Ramadan & Aïd",
    emoji: "🌙",
    banner: "Préparez l'Aïd avec élégance : sélection spéciale et -10% avec AID10.",
    promoCode: "AID10",
    discountPercent: 10,
    theme: "ramadan",
    startMonth: 2,
    startDay: 17,
    endMonth: 3,
    endDay: 20,
    active: false,
    priority: 50,
    manual: false,
  },
  {
    id: "paques",
    name: "Pâques",
    emoji: "🐣",
    banner: "Pâques : des couleurs douces et des prix légers.",
    promoCode: "PAQUES10",
    discountPercent: 10,
    theme: "paques",
    startMonth: 3,
    startDay: 15,
    endMonth: 4,
    endDay: 25,
    active: true,
    priority: 30,
    manual: false,
  },
  {
    id: "fete-meres",
    name: "Fête des mères",
    emoji: "💐",
    banner: "Pour toutes les mamans : une sélection tendre et élégante.",
    promoCode: "MAMAN10",
    discountPercent: 10,
    theme: "custom",
    startMonth: 5,
    startDay: 20,
    endMonth: 6,
    endDay: 10,
    active: true,
    priority: 35,
    manual: false,
  },
  {
    id: "ete",
    name: "Été",
    emoji: "☀️",
    banner: "Été : sandales, sacs et couleurs lumineuses. -10% avec ETE10.",
    promoCode: "ETE10",
    discountPercent: 10,
    theme: "ete",
    startMonth: 6,
    startDay: 15,
    endMonth: 8,
    endDay: 31,
    active: true,
    priority: 25,
    manual: false,
  },
  {
    id: "rentree",
    name: "Rentrée",
    emoji: "🎒",
    banner: "Rentrée : un look neuf pour une nouvelle année.",
    promoCode: "RENTREE10",
    discountPercent: 10,
    theme: "rentree",
    startMonth: 8,
    startDay: 15,
    endMonth: 9,
    endDay: 20,
    active: true,
    priority: 25,
    manual: false,
  },
  {
    id: "halloween",
    name: "Halloween",
    emoji: "🎃",
    banner: "Halloween : sortez votre côté audacieux.",
    promoCode: "HALLOWEEN10",
    discountPercent: 10,
    theme: "custom",
    startMonth: 10,
    startDay: 20,
    endMonth: 10,
    endDay: 31,
    active: true,
    priority: 30,
    manual: false,
  },
  {
    id: "black-friday",
    name: "Black Friday",
    emoji: "🖤",
    banner: "Black Friday : jusqu'à -30% sur la sélection. Code BLACK30.",
    promoCode: "BLACK30",
    discountPercent: 30,
    theme: "black-friday",
    startMonth: 11,
    startDay: 20,
    endMonth: 11,
    endDay: 30,
    active: true,
    priority: 70,
    manual: false,
  },
  {
    id: "noel",
    name: "Fêtes de fin d'année",
    emoji: "🎄",
    banner: "Noël Chez Loulou : brillez pour les fêtes. -15% avec NOEL15.",
    promoCode: "NOEL15",
    discountPercent: 15,
    theme: "noel",
    startMonth: 12,
    startDay: 1,
    endMonth: 12,
    endDay: 29,
    active: true,
    priority: 65,
    manual: false,
  },
];

const MONTH_NAMES = [
  "janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre",
];

export function isSeasonActive(season: Season, date = new Date()): boolean {
  if (!season.active) return false;
  const current = (date.getMonth() + 1) * 100 + date.getDate();
  const start = season.startMonth * 100 + season.startDay;
  const end = season.endMonth * 100 + season.endDay;

  if (start <= end) return current >= start && current <= end;
  // Passage d'année : 30 déc → 7 jan.
  return current >= start || current <= end;
}

export function getActiveSeason(seasons: Season[], date = new Date()): Season | null {
  const eligible = seasons.filter(season => season.active);
  const forced = eligible.find(season => season.manual);
  if (forced) return forced;

  return eligible
    .filter(season => isSeasonActive(season, date))
    .sort((a, b) => b.priority - a.priority)[0] ?? null;
}

export function getUpcomingSeason(seasons: Season[], date = new Date()): { season: Season; days: number; start: Date } | null {
  const candidates = seasons
    .filter(season => season.active && !season.manual && !isSeasonActive(season, date))
    .map(season => {
      const start = new Date(date.getFullYear(), season.startMonth - 1, season.startDay);
      if (start.getTime() <= date.getTime()) start.setFullYear(start.getFullYear() + 1);
      const days = Math.ceil((start.getTime() - date.getTime()) / 86_400_000);
      return { season, days, start };
    })
    .sort((a, b) => a.days - b.days);

  return candidates[0] ?? null;
}

export function seasonPeriod(season: Season): string {
  return `${season.startDay} ${MONTH_NAMES[season.startMonth - 1]} → ${season.endDay} ${MONTH_NAMES[season.endMonth - 1]}`;
}

export function seasonFromRow(row: Record<string, unknown>): Season {
  return {
    id: String(row.id ?? ""),
    name: String(row.name ?? "Saison"),
    emoji: String(row.emoji ?? "✨"),
    banner: String(row.banner ?? ""),
    promoCode: row.promo_code ? String(row.promo_code) : null,
    discountPercent: Number(row.discount_percent) || 0,
    theme: String(row.theme ?? "custom") as Season["theme"],
    startMonth: Number(row.start_month) || 1,
    startDay: Number(row.start_day) || 1,
    endMonth: Number(row.end_month) || 12,
    endDay: Number(row.end_day) || 31,
    active: row.active !== false,
    priority: Number(row.priority) || 0,
    manual: row.manual === true,
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

export function sortSeasons(seasons: Season[]): Season[] {
  return [...seasons].sort((a, b) => b.priority - a.priority || a.name.localeCompare(b.name, "fr"));
}

export function promoPercentForCode(seasons: Season[], code: string, date = new Date()): number {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return 0;

  const season = seasons.find(
    candidate =>
      candidate.promoCode?.toUpperCase() === normalized &&
      candidate.active &&
      (isSeasonActive(candidate, date) || candidate.manual)
  );
  return season?.discountPercent ?? 0;
}
