import { NextResponse } from "next/server";
import { serviceClient } from "@/lib/order-service";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";
import { sendNewsletterWelcome } from "@/lib/order-email";


function validEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
}

export async function POST(request: Request) {
  const ip = clientIp(request);
  const limited = checkRateLimit(`newsletter:${ip}`, 8, 10 * 60_000);
  if (!limited.allowed) {
    return NextResponse.json(
      { error: "Trop de tentatives. Réessayez dans quelques minutes." },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSeconds) } }
    );
  }

  const body = await request.json().catch(() => ({})) as { email?: string; source?: string };
  const email = String(body.email || "").trim().toLowerCase();
  if (!validEmail(email)) {
    return NextResponse.json({ error: "Adresse email invalide." }, { status: 400 });
  }

  const admin = serviceClient();
  if (!admin) {
    return NextResponse.json({ error: "Inscription momentanément indisponible." }, { status: 503 });
  }

  const { data: existing } = await admin
    .from("newsletter_subscribers")
    .select("id,active")
    .eq("email", email)
    .maybeSingle();

  // Une adresse déjà connue n'est jamais réactivée silencieusement :
  // une désinscription doit rester effective sans double opt-in explicite.
  if (existing) {
    return NextResponse.json({ ok: true, active: existing.active !== false });
  }

  const { error } = await admin
    .from("newsletter_subscribers")
    .insert({ email, source: String(body.source || "site").slice(0, 40), active: true });

  if (error) {
    // Inscription concurrente : l'adresse existe déjà, on ne renvoie pas d'erreur.
    if ((error as { code?: string }).code === "23505") {
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: "Inscription impossible pour le moment." }, { status: 500 });
  }

  try {
    await sendNewsletterWelcome(email);
  } catch {
    // L'email de bienvenue ne doit pas bloquer l'inscription.
  }

  return NextResponse.json({ ok: true });
}
