import { getSeasonSnapshot, getSeasons } from "@/lib/seasons-server";
import { requireAdmin } from "@/lib/admin-server";
import type { Season, SeasonRuleType } from "@/lib/seasons";


const THEMES = new Set([
  "default",
  "noel",
  "valentin",
  "ete",
  "rentree",
  "black-friday",
  "paques",
  "ramadan",
  "soldes",
  "printemps",
  "automne",
  "hiver",
  "femme",
  "travail",
  "national",
  "halloween",
  "sylvestre",
  "custom",
]);

const RULES = new Set(["fixed", "nth-weekday", "last-weekday", "easter", "islamic"]);

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function int(value: unknown, fallback: number, min: number, max: number): number {
  const parsed = Math.round(Number(value));
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(min, Math.min(max, parsed));
}

function text(value: unknown, max = 200): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function rule(value: unknown, fallback: SeasonRuleType): SeasonRuleType {
  const raw = String(value ?? "");
  return RULES.has(raw) ? (raw as SeasonRuleType) : fallback;
}

export async function GET(request: Request) {
  const guard = await requireAdmin(request);
  if (!guard.ok) return Response.json({ error: guard.error }, { status: guard.status });

  const [seasons, snapshot] = await Promise.all([getSeasons(true), getSeasonSnapshot(true)]);
  return Response.json({ seasons, snapshot });
}

export async function POST(request: Request) {
  const guard = await requireAdmin(request);
  if (!guard.ok) return Response.json({ error: guard.error }, { status: guard.status });

  const body = await request.json().catch(() => ({})) as Record<string, unknown>;
  const name = text(body.name, 80);
  if (!name) return Response.json({ error: "Le nom de la saison est obligatoire." }, { status: 400 });

  const id = slugify(text(body.id, 60) || name) || `saison-${Date.now()}`;
  const theme = THEMES.has(String(body.theme)) ? String(body.theme) : "custom";

  const season: Omit<Season, "updatedAt"> = {
    id,
    name,
    emoji: text(body.emoji, 8) || "✨",
    banner: text(body.banner, 300),
    promoCode: text(body.promoCode, 40).toUpperCase() || null,
    discountPercent: int(body.discountPercent, 0, 0, 90),
    theme: theme as Season["theme"],
    kind: body.kind === "event" ? "event" : "season",
    startRule: rule(body.startRule, "fixed"),
    startMonth: int(body.startMonth, 1, 1, 12),
    startDay: int(body.startDay, 1, 1, 31),
    startWeekday: int(body.startWeekday, 0, 0, 6),
    startNth: int(body.startNth, 1, -1, 5),
    startOffset: int(body.startOffset, 0, -120, 120),
    startIslamicMonth: int(body.startIslamicMonth, 9, 1, 12),
    startIslamicDay: int(body.startIslamicDay, 1, 1, 30),
    endRule: rule(body.endRule, "fixed"),
    endMonth: int(body.endMonth, 12, 1, 12),
    endDay: int(body.endDay, 31, 1, 31),
    endWeekday: int(body.endWeekday, 0, 0, 6),
    endNth: int(body.endNth, 1, -1, 5),
    endOffset: int(body.endOffset, 0, -120, 120),
    endIslamicMonth: int(body.endIslamicMonth, 9, 1, 12),
    endIslamicDay: int(body.endIslamicDay, 30, 1, 30),
    active: body.active !== false,
    priority: int(body.priority, 0, 0, 1000),
    manual: body.manual === true,
  };

  // Une seule saison peut être forcée manuellement à la fois.
  if (season.manual) {
    await guard.admin.from("seasons").update({ manual: false }).neq("id", id).eq("manual", true);
  }

  const { error } = await guard.admin.from("seasons").upsert(
    {
      id: season.id,
      name: season.name,
      emoji: season.emoji,
      banner: season.banner,
      promo_code: season.promoCode,
      discount_percent: season.discountPercent,
      theme: season.theme,
      kind: season.kind,
      start_rule: season.startRule,
      start_month: season.startMonth,
      start_day: season.startDay,
      start_weekday: season.startWeekday,
      start_nth: season.startNth,
      start_offset: season.startOffset,
      start_islamic_month: season.startIslamicMonth,
      start_islamic_day: season.startIslamicDay,
      end_rule: season.endRule,
      end_month: season.endMonth,
      end_day: season.endDay,
      end_weekday: season.endWeekday,
      end_nth: season.endNth,
      end_offset: season.endOffset,
      end_islamic_month: season.endIslamicMonth,
      end_islamic_day: season.endIslamicDay,
      active: season.active,
      priority: season.priority,
      manual: season.manual,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" }
  );

  if (error) {
    const message = /start_rule|start_weekday|start_islamic|end_rule|kind/i.test(error.message)
      ? "La base doit être mise à niveau : exécutez supabase/seasons-events-2026.sql dans Supabase, puis réessayez."
      : "Impossible d'enregistrer la saison.";
    return Response.json({ error: message }, { status: 500 });
  }

  const seasons = await getSeasons(true);
  return Response.json({ ok: true, season: seasons.find((item) => item.id === id) || season, seasons });
}

export async function PATCH(request: Request) {
  const guard = await requireAdmin(request);
  if (!guard.ok) return Response.json({ error: guard.error }, { status: guard.status });

  const body = await request.json().catch(() => ({})) as Record<string, unknown>;
  const id = text(body.id, 60);
  if (!id) return Response.json({ error: "Identifiant manquant." }, { status: 400 });

  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (typeof body.active === "boolean") patch.active = body.active;
  if (typeof body.manual === "boolean") patch.manual = body.manual;
  if (Object.keys(patch).length === 1) {
    return Response.json({ error: "Aucune modification fournie." }, { status: 400 });
  }

  // Une seule saison peut être forcée manuellement à la fois.
  if (patch.manual === true) {
    await guard.admin.from("seasons").update({ manual: false }).neq("id", id).eq("manual", true);
  }

  const { error } = await guard.admin.from("seasons").update(patch).eq("id", id);
  if (error) return Response.json({ error: "Mise à jour impossible." }, { status: 500 });

  return Response.json({ ok: true, seasons: await getSeasons(true) });
}

export async function DELETE(request: Request) {
  const guard = await requireAdmin(request);
  if (!guard.ok) return Response.json({ error: guard.error }, { status: guard.status });

  const { searchParams } = new URL(request.url);
  const id = text(searchParams.get("id"), 60);
  if (!id) return Response.json({ error: "Identifiant manquant." }, { status: 400 });

  const { error } = await guard.admin.from("seasons").delete().eq("id", id);
  if (error) return Response.json({ error: "Suppression impossible." }, { status: 500 });

  return Response.json({ ok: true, seasons: await getSeasons(true) });
}
