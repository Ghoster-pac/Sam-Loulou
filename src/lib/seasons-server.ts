import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  DEFAULT_SEASONS,
  getActiveSeason,
  getUpcomingSeason,
  seasonFromRow,
  sortSeasons,
  type Season,
} from "@/lib/seasons";
import { allActivePromos, type Promo } from "@/lib/promos";

const TTL_MS = 30_000;
let cache: { at: number; seasons: Season[] } | null = null;

function supabaseUrl(): string {
  return process.env.NEXT_PUBLIC_SUPABASE_URL || "";
}

function serviceKey(): string {
  return process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
}

export function seasonsClient(): SupabaseClient | null {
  const url = supabaseUrl();
  const key = serviceKey();
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Toutes les saisons (actives ou non), avec repli local si la base ne répond pas. */
export async function getSeasons(force = false): Promise<Season[]> {
  if (!force && cache && Date.now() - cache.at < TTL_MS) return cache.seasons;

  const client = seasonsClient();
  if (client) {
    try {
      const { data, error } = await client
        .from("seasons")
        .select("*")
        .order("priority", { ascending: false })
        .abortSignal(AbortSignal.timeout(3500));
      if (!error && Array.isArray(data) && data.length) {
        const rows = data as Array<Record<string, unknown>>;
        const migrated = rows.some((row) => Object.prototype.hasOwnProperty.call(row, "start_rule"));

        let seasons: Season[];
        if (migrated) {
          seasons = sortSeasons(rows.map(seasonFromRow));
        } else {
          // Base pas encore migrée : on utilise le calendrier complet par défaut
          // en conservant les réglages actif / forcé / priorité déjà enregistrés.
          const overrides = new Map(rows.map((row) => [String(row.id), row]));
          seasons = sortSeasons(
            DEFAULT_SEASONS.map((season) => {
              const row = overrides.get(season.id);
              if (!row) return season;
              return {
                ...season,
                active: row.active !== false,
                manual: row.manual === true,
                priority: Number(row.priority) || season.priority,
              };
            })
          );
        }

        cache = { at: Date.now(), seasons };
        return seasons;
      }
    } catch {
      // Repli sur les saisons par défaut.
    }
  }

  cache = { at: Date.now(), seasons: DEFAULT_SEASONS };
  return DEFAULT_SEASONS;
}

export type SeasonSnapshot = {
  now: string;
  seasons: Season[];
  active: Season | null;
  upcoming: { season: Season; days: number; start: string } | null;
  promoCode: string | null;
  discountPercent: number;
  promos: Promo[];
};

export async function getSeasonSnapshot(force = false): Promise<SeasonSnapshot> {
  const seasons = await getSeasons(force);
  const now = new Date();
  const active = getActiveSeason(seasons, now);
  const upcoming = getUpcomingSeason(seasons, now);

  return {
    now: now.toISOString(),
    seasons,
    active,
    upcoming: upcoming
      ? { season: upcoming.season, days: upcoming.days, start: upcoming.start.toISOString() }
      : null,
    promoCode: active?.promoCode ?? null,
    discountPercent: active?.discountPercent ?? 0,
    promos: allActivePromos(seasons, now),
  };
}
