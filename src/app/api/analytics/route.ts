import { NextResponse } from "next/server";
import { serviceClient } from "@/lib/order-service";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";

const WINDOW_MS = 10 * 60_000;
const LIMIT = Number(process.env.ANALYTICS_RATE_LIMIT ?? 120) || 120;

const BOT_PATTERN = /bot|crawler|spider|preview|headless|monitor/i;

function cleanPath(value: unknown): string {
  if (typeof value !== "string") return "";
  const path = value.trim().slice(0, 240);
  if (!path.startsWith("/")) return "";
  if (!/^\/[A-Za-z0-9\-._~!$&'()*+,;=:@%/?#]*$/.test(path)) return "";
  return path;
}

function cleanReferrer(value: unknown): string {
  if (typeof value !== "string") return "";
  try {
    const url = new URL(value);
    return `${url.origin}${url.pathname}`.slice(0, 240);
  } catch {
    return "";
  }
}

export async function POST(request: Request) {
  const userAgent = request.headers.get("user-agent") || "";
  if (!userAgent || BOT_PATTERN.test(userAgent)) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  const ip = clientIp(request);
  const limited = checkRateLimit(`analytics:${ip}`, LIMIT, WINDOW_MS);
  if (!limited.allowed) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  const body = await request.json().catch(() => ({})) as { path?: string; referrer?: string };
  const path = cleanPath(body.path);
  if (!path || path.startsWith("/admin") || path.startsWith("/api")) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  const admin = serviceClient();
  if (!admin) return NextResponse.json({ ok: true, skipped: true });

  // Mesure d'audience best-effort : une erreur ne doit jamais gêner la visite.
  await admin
    .from("page_views")
    .insert({ path, referrer: cleanReferrer(body.referrer) || null })
    .then(() => null, () => null);

  return NextResponse.json({ ok: true });
}
