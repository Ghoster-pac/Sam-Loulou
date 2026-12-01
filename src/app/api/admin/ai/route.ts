import { callAi, getAiConfig, getAiProviderReport } from "@/lib/ai";
import { requireAdmin } from "@/lib/admin-server";


function keyHint(key: string): string {
  if (!key) return "non renseignée";
  if (key.length <= 8) return "••••••••";
  return `${key.slice(0, 3)}••••${key.slice(-4)}`;
}

export async function GET(request: Request) {
  const guard = await requireAdmin(request);
  if (!guard.ok) {
    return Response.json({ error: guard.error }, { status: guard.status });
  }

  const config = getAiConfig();
  const providers = getAiProviderReport();

  return Response.json({
    configured: providers.some(provider => provider.configured),
    provider: config.provider,
    label: config.label,
    model: config.model,
    baseUrl: config.baseUrl,
    keyHint: keyHint(config.apiKey),
    providerCount: providers.filter(provider => provider.configured).length,
    providers,
    env: {
      baseUrl: process.env.AI_BASE_URL ? "AI_BASE_URL" : process.env.OPENAI_BASE_URL ? "OPENAI_BASE_URL" : "valeur par défaut",
      apiKey: process.env.AI_API_KEY ? "AI_API_KEY" : process.env.OPENAI_API_KEY ? "OPENAI_API_KEY" : "non renseignée",
      model: process.env.AI_MODEL ? "AI_MODEL" : process.env.OPENAI_MODEL ? "OPENAI_MODEL" : "valeur par défaut",
      order: process.env.AI_PROVIDER_ORDER || "gemini,groq,cloudflare",
    },
  });
}

export async function POST(request: Request) {
  const guard = await requireAdmin(request);
  if (!guard.ok) {
    return Response.json({ error: guard.error }, { status: guard.status });
  }

  const providers = getAiProviderReport();
  if (!providers.some(provider => provider.configured)) {
    return Response.json(
      {
        ok: false,
        error:
          "Ajoutez au moins une clé : GEMINI_API_KEY, GROQ_API_KEY ou CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID.",
        attempts: [],
      },
      { status: 400 }
    );
  }

  const startedAt = Date.now();
  const result = await callAi(
    [
      { role: "system", content: "Tu es un test de connexion. Réponds uniquement par OK." },
      { role: "user", content: "Test de connexion." },
    ],
    { maxTokens: 8, temperature: 0, timeoutMs: 15000 }
  );

  return Response.json({
    ok: result.ok,
    provider: result.provider,
    model: result.model,
    latencyMs: Date.now() - startedAt,
    answer: result.ok ? result.text.slice(0, 80) : null,
    error: result.ok ? null : result.error,
    attempts: result.attempts,
  });
}
