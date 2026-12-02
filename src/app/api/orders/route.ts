import { NextResponse } from "next/server";
import { actionUser, createOrder, serviceClient, type OrderInput } from "@/lib/order-service";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";


const WINDOW_MS = 10 * 60_000;
const LIMIT = Number(process.env.ORDER_RATE_LIMIT ?? 12) || 12;

export async function POST(request: Request) {
  const ip = clientIp(request);
  const limited = checkRateLimit(`order:${ip}`, LIMIT, WINDOW_MS);
  if (!limited.allowed) {
    return NextResponse.json(
      { error: "Trop de commandes envoyées. Réessayez dans quelques minutes." },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSeconds) } }
    );
  }

  const admin = serviceClient();
  if (!admin) {
    return NextResponse.json({ error: "Service de commande indisponible." }, { status: 500 });
  }

  let body: OrderInput;
  try {
    body = (await request.json()) as OrderInput;
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  const { user, token } = await actionUser(request, admin);
  const result = await createOrder(body, user, token);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({
    ok: true,
    order: result.order,
    warning: result.warning,
  });
}
