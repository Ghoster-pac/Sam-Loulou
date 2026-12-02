import { getSeasonSnapshot, getSeasons } from "@/lib/seasons-server";
import { requireAdmin } from "@/lib/admin-server";
import type { Season } from "@/lib/seasons";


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
  "custom",
]);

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
    startMonth: int(body.startMonth, 1, 1, 12),
    startDay: int(body.startDay, 1, 1, 31),
    endMonth: int(body.endMonth, 12, 1, 12),
    endDay: int(body.endDay, 31, 1, 31),
    active: body.active !== false,
    priority: int(body.priority, 0, 0, 1000),
    manual: body.manual === true,
  };

  const { error } = await guard.admin.from("seasons").upsert(
    {
      id: season.id,
      name: season.name,
      emoji: season.emoji,
      banner: season.banner,
      promo_code: season.promoCode,
      discount_percent: season.discountPercent,
      theme: season.theme,
      start_month: season.startMonth,
      start_day: season.startDay,
      end_month: season.endMonth,
      end_day: season.endDay,
      active: season.active,
      priority: season.priority,
      manual: season.manual,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" }
  );

  if (error) return Response.json({ error: "Impossible d'enregistrer la saison." }, { status: 500 });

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
