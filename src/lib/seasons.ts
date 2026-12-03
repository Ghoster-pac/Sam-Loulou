/**
 * Saisons & événements commerciaux : moteur commun au storefront, au checkout
 * et à l'administration.
 *
 * Chaque période peut être :
 *  - `fixed`        : un mois/jour fixe (ex. 8 mars) ;
 *  - `nth-weekday`  : le n-ième jour de semaine d'un mois (ex. 3e dimanche de juin) ;
 *  - `last-weekday` : le dernier jour de semaine d'un mois (ex. dernier dimanche de mai) ;
 *  - `easter`       : un décalage autour de Pâques (ex. Ascension = +39 jours) ;
 *  - `islamic`      : une date du calendrier lunaire (Ramadan, Aïd…).
 *
 * Les règles sont récurrentes chaque année ; un forçage manuel (`manual`)
 * permet à l'administration d'afficher une opération hors calendrier.
 */

export type SeasonRuleType = "fixed" | "nth-weekday" | "last-weekday" | "easter" | "islamic";

export type SeasonTheme =
  | "default"
  | "noel"
  | "valentin"
  | "ete"
  | "rentree"
  | "black-friday"
  | "paques"
  | "ramadan"
  | "soldes"
  | "printemps"
  | "automne"
  | "hiver"
  | "femme"
  | "travail"
  | "national"
  | "halloween"
  | "sylvestre"
  | "custom";

export type Season = {
  id: string;
  name: string;
  emoji: string;
  banner: string;
  promoCode: string | null;
  discountPercent: number;
  theme: SeasonTheme;
  kind: "season" | "event";
  startRule: SeasonRuleType;
  startMonth: number;
  startDay: number;
  startWeekday: number;
  startNth: number;
  startOffset: number;
  startIslamicMonth: number;
  startIslamicDay: number;
  endRule: SeasonRuleType;
  endMonth: number;
  endDay: number;
  endWeekday: number;
  endNth: number;
  endOffset: number;
  endIslamicMonth: number;
  endIslamicDay: number;
  active: boolean;
  priority: number;
  manual: boolean;
  updatedAt?: string;
};

export const SEASON_THEME_OPTIONS: Array<{ value: SeasonTheme; label: string }> = [
  { value: "default", label: "Classique" },
  { value: "noel", label: "Noël / Fêtes" },
  { value: "valentin", label: "Saint-Valentin" },
  { value: "ete", label: "Été" },
  { value: "printemps", label: "Printemps" },
  { value: "automne", label: "Automne" },
  { value: "hiver", label: "Hiver" },
  { value: "rentree", label: "Rentrée" },
  { value: "black-friday", label: "Black Friday" },
  { value: "paques", label: "Pâques" },
  { value: "ramadan", label: "Ramadan / Aïd" },
  { value: "soldes", label: "Soldes" },
  { value: "femme", label: "Journée de la femme" },
  { value: "travail", label: "Fête du travail" },
  { value: "national", label: "Fête nationale" },
  { value: "halloween", label: "Halloween" },
  { value: "sylvestre", label: "Saint-Sylvestre" },
  { value: "custom", label: "Personnalisée" },
];

export const SEASON_RULE_OPTIONS: Array<{ value: SeasonRuleType; label: string }> = [
  { value: "fixed", label: "Date fixe (mois / jour)" },
  { value: "nth-weekday", label: "N-ième jour de la semaine" },
  { value: "last-weekday", label: "Dernier jour de la semaine" },
  { value: "easter", label: "Autour de Pâques" },
  { value: "islamic", label: "Calendrier lunaire (Ramadan / Aïd)" },
];

export const WEEKDAY_OPTIONS = [
  { value: 0, label: "Dimanche" },
  { value: 1, label: "Lundi" },
  { value: 2, label: "Mardi" },
  { value: 3, label: "Mercredi" },
  { value: 4, label: "Jeudi" },
  { value: 5, label: "Vendredi" },
  { value: 6, label: "Samedi" },
];

export const ISLAMIC_MONTHS = [
  "Muharram", "Safar", "Rabi al-awwal", "Rabi al-thani", "Joumada al-oula",
  "Joumada al-akhira", "Rajab", "Chaabane", "Ramadan", "Chawwal",
  "Dhou al-qi'da", "Dhou al-hijja",
];

const MONTH_NAMES = [
  "janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre",
];

function ruleDate(
  rule: SeasonRuleType,
  year: number,
  month: number,
  day: number,
  weekday: number,
  nth: number,
  offset: number,
  islamicMonth: number,
  islamicDay: number
): Date | null {
  if (rule === "fixed") {
    const safeDay = Math.max(1, Math.min(31, day));
    return new Date(year, Math.max(0, Math.min(11, month - 1)), safeDay);
  }

  if (rule === "nth-weekday" || rule === "last-weekday") {
    const safeMonth = Math.max(0, Math.min(11, month - 1));
    const target = nth === -1 || rule === "last-weekday" ? -1 : Math.max(1, Math.min(5, nth));
    const first = new Date(year, safeMonth, 1);
    const firstWeekday = first.getDay();
    const delta = (weekday - firstWeekday + 7) % 7;
    let result: Date;
    if (target === -1) {
      const last = new Date(year, safeMonth + 1, 0);
      const back = (last.getDay() - weekday + 7) % 7;
      result = new Date(year, safeMonth, last.getDate() - back);
    } else {
      result = new Date(year, safeMonth, 1 + delta + (target - 1) * 7);
      if (result.getMonth() !== safeMonth) return null;
    }
    result.setDate(result.getDate() + (Number(offset) || 0));
    return result;
  }

  if (rule === "easter") {
    const easter = easterSunday(year);
    easter.setDate(easter.getDate() + (Number(offset) || 0));
    return easter;
  }

  if (rule === "islamic") {
    const date = islamicDateInGregorianYear(year, islamicMonth, islamicDay);
    if (!date) return null;
    date.setDate(date.getDate() + (Number(offset) || 0));
    return date;
  }

  return null;
}

export function easterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

/**
 * Conversion calendrier hégirien tabulaire → grégorien.
 * Précision d'environ ±1 jour : suffisant pour un calendrier commercial,
 * l'administration peut toujours forcer la période exacte.
 */
function islamicToJdn(year: number, month: number, day: number): number {
  return (
    Math.ceil((29.5 * (month - 1))) +
    (year - 1) * 354 +
    Math.floor((3 + 11 * year) / 30) +
    day +
    1948439 -
    1
  );
}

function jdnToGregorian(jdn: number): { year: number; month: number; day: number } {
  const l = jdn + 68569;
  const n = Math.floor((4 * l) / 146097);
  const l2 = l - Math.floor((146097 * n + 3) / 4);
  const i = Math.floor((4000 * (l2 + 1)) / 1461001);
  const l3 = l2 - Math.floor((1461 * i) / 4) + 31;
  const j = Math.floor((80 * l3) / 2447);
  const day = l3 - Math.floor((2447 * j) / 80);
  const l4 = Math.floor(j / 11);
  const month = j + 2 - 12 * l4;
  const year = 100 * (n - 49) + i + l4;
  return { year, month, day };
}

function islamicDateInGregorianYear(
  gregorianYear: number,
  islamicMonth: number,
  islamicDay: number
): Date | null {
  const safeMonth = Math.max(1, Math.min(12, islamicMonth || 1));
  const safeDay = Math.max(1, Math.min(30, islamicDay || 1));
  const estimate = Math.floor(((gregorianYear - 622) * 33) / 32) + 1;
  let best: Date | null = null;

  for (let hijriYear = estimate - 2; hijriYear <= estimate + 2; hijriYear += 1) {
    const parts = jdnToGregorian(islamicToJdn(hijriYear, safeMonth, safeDay));
    if (parts.year !== gregorianYear) continue;
    const date = new Date(parts.year, parts.month - 1, parts.day);
    if (!best || date.getTime() < best.getTime()) best = date;
  }

  return best;
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function endOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
}

export function seasonWindow(season: Season, year: number): { start: Date; end: Date } | null {
  const start = ruleDate(
    season.startRule,
    year,
    season.startMonth,
    season.startDay,
    season.startWeekday,
    season.startNth,
    season.startOffset,
    season.startIslamicMonth,
    season.startIslamicDay
  );
  if (!start) return null;

  let end = ruleDate(
    season.endRule,
    year,
    season.endMonth,
    season.endDay,
    season.endWeekday,
    season.endNth,
    season.endOffset,
    season.endIslamicMonth,
    season.endIslamicDay
  );
  if (!end) return null;

  // Passage d'année : 30 décembre → 7 janvier.
  if (end.getTime() < start.getTime()) {
    end = new Date(end.getFullYear() + 1, end.getMonth(), end.getDate());
  }

  return { start: startOfDay(start), end: endOfDay(end) };
}

export function isSeasonActive(season: Season, date = new Date()): boolean {
  if (!season.active) return false;
  const day = startOfDay(date);
  for (const year of [day.getFullYear() - 1, day.getFullYear(), day.getFullYear() + 1]) {
    const window = seasonWindow(season, year);
    if (!window) continue;
    if (day.getTime() >= window.start.getTime() && day.getTime() <= window.end.getTime()) return true;
  }
  return false;
}

export function getActiveSeason(seasons: Season[], date = new Date()): Season | null {
  const eligible = seasons.filter((season) => season.active);
  const forced = eligible.find((season) => season.manual);
  if (forced) return forced;

  return (
    eligible
      .filter((season) => isSeasonActive(season, date))
      .sort((a, b) => b.priority - a.priority)[0] ?? null
  );
}

export function getUpcomingSeason(
  seasons: Season[],
  date = new Date()
): { season: Season; days: number; start: Date } | null {
  const day = startOfDay(date);
  const candidates: Array<{ season: Season; days: number; start: Date }> = [];

  for (const season of seasons) {
    if (!season.active || season.manual) continue;
    if (isSeasonActive(season, day)) continue;

    let next: Date | null = null;
    for (let year = day.getFullYear() - 1; year <= day.getFullYear() + 2; year += 1) {
      const window = seasonWindow(season, year);
      if (!window) continue;
      if (window.start.getTime() > day.getTime()) {
        if (!next || window.start.getTime() < next.getTime()) next = window.start;
      }
    }
    if (!next) continue;
    const days = Math.max(1, Math.ceil((next.getTime() - day.getTime()) / 86_400_000));
    candidates.push({ season, days, start: next });
  }

  return candidates.sort((a, b) => a.days - b.days)[0] ?? null;
}

function ruleLabel(rule: SeasonRuleType, month: number, day: number, weekday: number, nth: number, offset: number, islamicMonth: number, islamicDay: number): string {
  const monthName = MONTH_NAMES[Math.max(0, Math.min(11, month - 1))];
  if (rule === "fixed") return `${day} ${monthName}`;
  if (rule === "nth-weekday" || rule === "last-weekday") {
    const weekdayName = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"][weekday] || "dimanche";
    const rank = rule === "last-weekday" || nth === -1 ? "dernier" : `${nth}e`;
    const suffix = offset ? ` ${offset > 0 ? "+" : ""}${offset} j` : "";
    return `${rank} ${weekdayName} de ${monthName}${suffix}`;
  }
  if (rule === "easter") {
    if (offset === 0) return "dimanche de Pâques";
    return `Pâques ${offset > 0 ? "+" : ""}${offset} j`;
  }
  if (rule === "islamic") {
    return `${islamicDay} ${ISLAMIC_MONTHS[Math.max(0, Math.min(11, islamicMonth - 1))]}`;
  }
  return `${day} ${monthName}`;
}

export function seasonPeriod(season: Season): string {
  const start = ruleLabel(
    season.startRule,
    season.startMonth,
    season.startDay,
    season.startWeekday,
    season.startNth,
    season.startOffset,
    season.startIslamicMonth,
    season.startIslamicDay
  );
  const end = ruleLabel(
    season.endRule,
    season.endMonth,
    season.endDay,
    season.endWeekday,
    season.endNth,
    season.endOffset,
    season.endIslamicMonth,
    season.endIslamicDay
  );
  return start === end ? start : `${start} → ${end}`;
}

export function seasonFromRow(row: Record<string, unknown>): Season {
  return {
    id: String(row.id ?? ""),
    name: String(row.name ?? "Saison"),
    emoji: String(row.emoji ?? "✨"),
    banner: String(row.banner ?? ""),
    promoCode: row.promo_code ? String(row.promo_code) : null,
    discountPercent: Number(row.discount_percent) || 0,
    theme: (String(row.theme ?? "custom") as SeasonTheme),
    kind: row.kind === "event" ? "event" : "season",
    startRule: (String(row.start_rule ?? "fixed") as SeasonRuleType),
    startMonth: Number(row.start_month) || 1,
    startDay: Number(row.start_day) || 1,
    startWeekday: Number(row.start_weekday) || 0,
    startNth: Number(row.start_nth) || 1,
    startOffset: Number(row.start_offset) || 0,
    startIslamicMonth: Number(row.start_islamic_month) || 9,
    startIslamicDay: Number(row.start_islamic_day) || 1,
    endRule: (String(row.end_rule ?? "fixed") as SeasonRuleType),
    endMonth: Number(row.end_month) || 12,
    endDay: Number(row.end_day) || 31,
    endWeekday: Number(row.end_weekday) || 0,
    endNth: Number(row.end_nth) || 1,
    endOffset: Number(row.end_offset) || 0,
    endIslamicMonth: Number(row.end_islamic_month) || 9,
    endIslamicDay: Number(row.end_islamic_day) || 30,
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
    (candidate) =>
      candidate.promoCode?.toUpperCase() === normalized &&
      candidate.active &&
      (isSeasonActive(candidate, date) || candidate.manual)
  );
  return season?.discountPercent ?? 0;
}

type SeasonInput = Partial<Season> & Pick<Season, "id" | "name" | "emoji" | "banner">;

function makeSeason(input: SeasonInput): Season {
  return {
    promoCode: null,
    discountPercent: 0,
    theme: "custom",
    kind: "season",
    startRule: "fixed",
    startMonth: 1,
    startDay: 1,
    startWeekday: 0,
    startNth: 1,
    startOffset: 0,
    startIslamicMonth: 9,
    startIslamicDay: 1,
    endRule: "fixed",
    endMonth: 12,
    endDay: 31,
    endWeekday: 0,
    endNth: 1,
    endOffset: 0,
    endIslamicMonth: 9,
    endIslamicDay: 30,
    active: true,
    priority: 10,
    manual: false,
    ...input,
  };
}

/**
 * Calendrier par défaut. Il sert de repli quand Supabase n'est pas joignable
 * et de base de départ pour la migration SQL.
 */
export const DEFAULT_SEASONS: Season[] = [
  makeSeason({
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
    priority: 60,
  }),
  makeSeason({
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
    priority: 55,
  }),
  makeSeason({
    id: "journee-femme",
    name: "Journée de la femme",
    emoji: "🌷",
    banner: "Le 8 mars, célébrez toutes les femmes avec une sélection pleine d'élégance.",
    promoCode: "FEMME10",
    discountPercent: 10,
    theme: "femme",
    kind: "event",
    startMonth: 3,
    startDay: 1,
    endMonth: 3,
    endDay: 10,
    priority: 45,
  }),
  makeSeason({
    id: "soldes",
    name: "Soldes d'hiver",
    emoji: "🏷️",
    banner: "Soldes Chez Loulou : les prix baissent, le style reste.",
    promoCode: "SOLDES15",
    discountPercent: 15,
    theme: "soldes",
    startMonth: 1,
    startDay: 8,
    endMonth: 2,
    endDay: 4,
    priority: 20,
  }),
  makeSeason({
    id: "ramadan",
    name: "Ramadan",
    emoji: "🌙",
    banner: "Ramadan : une sélection raffinée pour les soirées en famille.",
    promoCode: "RAMADAN10",
    discountPercent: 10,
    theme: "ramadan",
    startRule: "islamic",
    startIslamicMonth: 9,
    startIslamicDay: 1,
    endRule: "islamic",
    endIslamicMonth: 9,
    endIslamicDay: 30,
    startMonth: 2,
    startDay: 17,
    endMonth: 3,
    endDay: 20,
    active: false,
    priority: 50,
  }),
  makeSeason({
    id: "aid-fitr",
    name: "Aïd el-Fitr",
    emoji: "✨",
    banner: "Aïd el-Fitr : brillez pour la fête avec -10% avec AID10.",
    promoCode: "AID10",
    discountPercent: 10,
    theme: "ramadan",
    kind: "event",
    startRule: "islamic",
    startIslamicMonth: 10,
    startIslamicDay: 1,
    endRule: "islamic",
    endIslamicMonth: 10,
    endIslamicDay: 3,
    startMonth: 3,
    startDay: 20,
    endMonth: 3,
    endDay: 23,
    priority: 55,
  }),
  makeSeason({
    id: "aid-adha",
    name: "Aïd el-Adha",
    emoji: "🌙",
    banner: "Aïd el-Adha : une tenue d'exception pour un jour de partage.",
    promoCode: "AID10",
    discountPercent: 10,
    theme: "ramadan",
    kind: "event",
    startRule: "islamic",
    startIslamicMonth: 12,
    startIslamicDay: 9,
    endRule: "islamic",
    endIslamicMonth: 12,
    endIslamicDay: 13,
    startMonth: 5,
    startDay: 26,
    endMonth: 5,
    endDay: 30,
    priority: 55,
  }),
  makeSeason({
    id: "paques",
    name: "Pâques",
    emoji: "🐣",
    banner: "Pâques : des couleurs douces et des prix légers. -10% avec PAQUES10.",
    promoCode: "PAQUES10",
    discountPercent: 10,
    theme: "paques",
    startRule: "easter",
    startOffset: -7,
    endRule: "easter",
    endOffset: 7,
    startMonth: 3,
    startDay: 15,
    endMonth: 4,
    endDay: 25,
    priority: 30,
  }),
  makeSeason({
    id: "ascension",
    name: "Ascension",
    emoji: "🕊️",
    banner: "Ascension : un pont élégant pour prolonger le week-end.",
    promoCode: null,
    discountPercent: 0,
    theme: "printemps",
    kind: "event",
    startRule: "easter",
    startOffset: 38,
    endRule: "easter",
    endOffset: 40,
    startMonth: 5,
    startDay: 1,
    endMonth: 5,
    endDay: 31,
    priority: 28,
  }),
  makeSeason({
    id: "pentecote",
    name: "Pentecôte",
    emoji: "🌿",
    banner: "Pentecôte : le week-end parfait pour renouveler sa garde-robe.",
    promoCode: null,
    discountPercent: 0,
    theme: "printemps",
    kind: "event",
    startRule: "easter",
    startOffset: 48,
    endRule: "easter",
    endOffset: 50,
    startMonth: 5,
    startDay: 15,
    endMonth: 6,
    endDay: 15,
    priority: 28,
  }),
  makeSeason({
    id: "fete-travail",
    name: "Fête du Travail",
    emoji: "🌼",
    banner: "1er mai : offrez-vous une pause style bien méritée.",
    promoCode: null,
    discountPercent: 0,
    theme: "travail",
    kind: "event",
    startMonth: 5,
    startDay: 1,
    endMonth: 5,
    endDay: 1,
    priority: 18,
  }),
  makeSeason({
    id: "fete-meres",
    name: "Fête des mères",
    emoji: "💐",
    banner: "Pour toutes les mamans : une sélection tendre et élégante. -10% avec MAMAN10.",
    promoCode: "MAMAN10",
    discountPercent: 10,
    theme: "printemps",
    kind: "event",
    startRule: "last-weekday",
    startMonth: 5,
    startWeekday: 0,
    startNth: -1,
    endRule: "fixed",
    endMonth: 6,
    endDay: 5,
    startDay: 25,
    priority: 40,
  }),
  makeSeason({
    id: "fete-peres",
    name: "Fête des pères",
    emoji: "👔",
    banner: "Fête des pères : le cadeau qui a du style. -10% avec PAPA10.",
    promoCode: "PAPA10",
    discountPercent: 10,
    theme: "ete",
    kind: "event",
    startRule: "nth-weekday",
    startMonth: 6,
    startWeekday: 0,
    startNth: 3,
    endRule: "fixed",
    endMonth: 6,
    endDay: 30,
    startDay: 15,
    priority: 38,
  }),
  makeSeason({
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
    priority: 25,
  }),
  makeSeason({
    id: "soldes-ete",
    name: "Soldes d'été",
    emoji: "🏖️",
    banner: "Soldes d'été : les pièces phares à prix doux.",
    promoCode: "ETE15",
    discountPercent: 15,
    theme: "soldes",
    kind: "event",
    startMonth: 7,
    startDay: 1,
    endMonth: 7,
    endDay: 31,
    priority: 22,
  }),
  makeSeason({
    id: "fete-nationale",
    name: "Fête nationale",
    emoji: "🇨🇮",
    banner: "7 août : célébrez la Côte d'Ivoire avec élégance.",
    promoCode: "CI10",
    discountPercent: 10,
    theme: "national",
    kind: "event",
    startMonth: 8,
    startDay: 1,
    endMonth: 8,
    endDay: 10,
    priority: 32,
  }),
  makeSeason({
    id: "rentree",
    name: "Rentrée",
    emoji: "🎒",
    banner: "Rentrée : un look neuf pour une nouvelle année. -10% avec RENTREE10.",
    promoCode: "RENTREE10",
    discountPercent: 10,
    theme: "rentree",
    startMonth: 8,
    startDay: 15,
    endMonth: 9,
    endDay: 20,
    priority: 25,
  }),
  makeSeason({
    id: "halloween",
    name: "Halloween",
    emoji: "🎃",
    banner: "Halloween : sortez votre côté audacieux. -10% avec HALLOWEEN10.",
    promoCode: "HALLOWEEN10",
    discountPercent: 10,
    theme: "halloween",
    kind: "event",
    startMonth: 10,
    startDay: 20,
    endMonth: 10,
    endDay: 31,
    priority: 30,
  }),
  makeSeason({
    id: "toussaint",
    name: "Toussaint",
    emoji: "🕯️",
    banner: "Toussaint : des tons doux et intemporels pour se recueillir avec élégance.",
    promoCode: null,
    discountPercent: 0,
    theme: "automne",
    kind: "event",
    startMonth: 10,
    startDay: 28,
    endMonth: 11,
    endDay: 3,
    priority: 16,
  }),
  makeSeason({
    id: "black-friday",
    name: "Black Friday",
    emoji: "🖤",
    banner: "Black Friday : jusqu'à -30% sur la sélection. Code BLACK30.",
    promoCode: "BLACK30",
    discountPercent: 30,
    theme: "black-friday",
    startRule: "nth-weekday",
    startMonth: 11,
    startWeekday: 4,
    startNth: 4,
    startOffset: 1,
    endRule: "fixed",
    endMonth: 11,
    endDay: 30,
    startDay: 20,
    priority: 70,
  }),
  makeSeason({
    id: "cyber-monday",
    name: "Cyber Monday",
    emoji: "💻",
    banner: "Cyber Monday : prolongez les bonnes affaires en ligne. -20% avec CYBER20.",
    promoCode: "CYBER20",
    discountPercent: 20,
    theme: "black-friday",
    kind: "event",
    startRule: "nth-weekday",
    startMonth: 11,
    startWeekday: 4,
    startNth: 4,
    startOffset: 4,
    endRule: "fixed",
    endMonth: 12,
    endDay: 1,
    startDay: 25,
    priority: 68,
  }),
  makeSeason({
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
    priority: 65,
  }),
  makeSeason({
    id: "saint-sylvestre",
    name: "Saint-Sylvestre",
    emoji: "🥂",
    banner: "Saint-Sylvestre : l'élégance pour entrer dans la nouvelle année. -10% avec SYLVESTRE10.",
    promoCode: "SYLVESTRE10",
    discountPercent: 10,
    theme: "sylvestre",
    kind: "event",
    startMonth: 12,
    startDay: 30,
    endMonth: 12,
    endDay: 31,
    priority: 62,
  }),
];
