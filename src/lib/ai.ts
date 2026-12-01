/**
 * Fournisseur IA compatible OpenAI.
 *
 * Variables acceptées (server-side uniquement) :
 *  - AI_BASE_URL  : URL de base du fournisseur (OpenAI, OpenRouter, Groq,
 *                   Gemini OpenAI-compat, Ollama, ou un proxy interne).
 *  - AI_API_KEY   : clé secrète du fournisseur (inutile pour Ollama local).
 *  - AI_MODEL     : identifiant du modèle.
 * Les variables OPENAI_* restent supportées pour compatibilité.
 */

export type AiProvider = "openai" | "openrouter" | "groq" | "gemini" | "ollama" | "custom";

export type AiConfig = {
  provider: AiProvider;
  baseUrl: string;
  chatUrl: string;
  model: string;
  apiKey: string;
  configured: boolean;
};

function detectProvider(baseUrl: string): AiProvider {
  const url = baseUrl.toLowerCase();
  if (url.includes("openrouter")) return "openrouter";
  if (url.includes("groq")) return "groq";
  if (url.includes("gemini") || url.includes("googleapis")) return "gemini";
  if (url.includes("ollama") || url.includes("localhost") || url.includes("127.0.0.1")) return "ollama";
  if (url.includes("api.openai.com")) return "openai";
  return "custom";
}

export function getAiConfig(): AiConfig {
  const baseUrl = (
    process.env.AI_BASE_URL ||
    process.env.OPENAI_BASE_URL ||
    "https://api.openai.com/v1"
  ).trim().replace(/\/+$/, "");

  const apiKey = (process.env.AI_API_KEY || process.env.OPENAI_API_KEY || "").trim();
  const model = (process.env.AI_MODEL || process.env.OPENAI_MODEL || "gpt-4.1-mini").trim();
  const provider = detectProvider(baseUrl);
  const chatUrl = baseUrl.endsWith("/chat/completions")
    ? baseUrl
    : `${baseUrl}/chat/completions`;

  return {
    provider,
    baseUrl,
    chatUrl,
    model,
    apiKey,
    configured: Boolean(apiKey) || provider === "ollama",
  };
}

export type AiMessage = { role: "system" | "user" | "assistant"; content: string };

export type AiResult =
  | { ok: true; text: string; provider: AiProvider; model: string }
  | { ok: false; error: string; provider: AiProvider; model: string };

/** Appel unique à un endpoint compatible chat/completions. */
export async function callAi(
  messages: AiMessage[],
  options: { maxTokens?: number; temperature?: number; timeoutMs?: number } = {}
): Promise<AiResult> {
  const config = getAiConfig();
  if (!config.configured) {
    return { ok: false, error: "Aucun fournisseur IA configuré.", provider: config.provider, model: config.model };
  }

  try {
    const response = await fetch(config.chatUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(config.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : {}),
      },
      body: JSON.stringify({
        model: config.model,
        messages,
        temperature: options.temperature ?? 0.7,
        max_tokens: options.maxTokens ?? 260,
      }),
      signal: AbortSignal.timeout(options.timeoutMs ?? 20000),
      cache: "no-store",
    });

    if (!response.ok) {
      return {
        ok: false,
        error: `Fournisseur IA indisponible (${response.status}).`,
        provider: config.provider,
        model: config.model,
      };
    }

    const json = await response.json() as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = json.choices?.[0]?.message?.content?.trim();
    if (!text) {
      return { ok: false, error: "Réponse IA vide.", provider: config.provider, model: config.model };
    }
    return { ok: true, text, provider: config.provider, model: config.model };
  } catch {
    return {
      ok: false,
      error: "Connexion au fournisseur IA impossible.",
      provider: config.provider,
      model: config.model,
    };
  }
}
