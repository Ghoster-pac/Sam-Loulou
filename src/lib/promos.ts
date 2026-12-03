import { site } from "@/lib/site";
import { isSeasonActive, type Season } from "@/lib/seasons";

export type Promo = {
  code: string;
  percent: number;
  name: string;
  kind: "launch" | "season";
  emoji?: string;
  theme?: string;
  seasonId?: string;
  endsAt?: string;
};

export const LAUNCH_PROMO: Promo = {
  code: site.promoLaunch.code.toUpperCase(),
  percent: site.promoLaunch.percent,
  name: "Offre de bienvenue",
  kind: "launch",
  emoji: "🎁",
  theme: "default",
};

/**
 * Toutes les offres réellement utilisables à une date donnée.
 * Une saison forcée manuellement est toujours considérée comme active.
 */
export function activeSeasonPromos(seasons: Season[], date = new Date()): Promo[] {
  return seasons
    .filter(
      (season) =>
        season.active &&
        Boolean(season.promoCode) &&
        season.discountPercent > 0 &&
        (season.manual || isSeasonActive(season, date))
    )
    .map((season) => ({
      code: String(season.promoCode).toUpperCase(),
      percent: season.discountPercent,
      name: season.name,
      kind: "season" as const,
      emoji: season.emoji,
      theme: season.theme,
      seasonId: season.id,
    }))
    .sort((a, b) => b.percent - a.percent);
}

export function allActivePromos(seasons: Season[], date = new Date()): Promo[] {
  const map = new Map<string, Promo>();
  map.set(LAUNCH_PROMO.code, LAUNCH_PROMO);
  for (const promo of activeSeasonPromos(seasons, date)) {
    const existing = map.get(promo.code);
    if (!existing || promo.percent > existing.percent) map.set(promo.code, promo);
  }
  return Array.from(map.values());
}

export function resolvePromo(
  code: string,
  seasons: Season[],
  date = new Date()
): Promo | null {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return null;
  return allActivePromos(seasons, date).find((promo) => promo.code === normalized) ?? null;
}

export function promoMessage(promos: Promo[]): string {
  if (!promos.length) return "";
  return promos.map((promo) => `${promo.code} (-${promo.percent}%)`).join(" • ");
}
