/**
 * Chaîne de fournisseurs IA compatibles OpenAI.
 *
 * Principe : on essaie les fournisseurs dans l'ordre de `AI_PROVIDER_ORDER`
 * (par défaut : gemini → groq → cloudflare) jusqu'à ce que l'un réponde.
 * Un fournisseur en échec est mis en pause quelques minutes pour ne pas
 * gaspiller le quota des suivants.
 *
 * Variables serveur (jamais exposées au navigateur) :
 *  - AI_PROVIDER_ORDER : ordre de la cascade, ex. "gemini,groq,cloudflare"
 *  - GEMINI_API_KEY / GEMINI_MODEL
 *  - GROQ_API_KEY / GROQ_MODEL
 *  - CLOUDFLARE_ACCOUNT_ID / CLOUDFLARE_API_TOKEN / CLOUDFLARE_MODEL
 *  - Compatibilité : AI_BASE_URL / AI_API_KEY / AI_MODEL (ou OPENAI_*)
 */

export type AiProvider =
  | "openai"
  | "openrouter"
  | "groq"
  | "gemini"
  | "cloudflare"
  | "ollama"
  | "custom";

export type AiConfig = {
  provider: AiProvider;
  label: string;
  baseUrl: string;
  chatUrl: string;
  model: string;
  apiKey: string;
  configured: boolean;
};

export type AiProviderReport = {
  provider: AiProvider;
  label: string;
  model: string;
  baseUrl: string;
  configured: boolean;
  keyHint: string;
};

export type AiMessage = { role: "system" | "user" | "assistant"; content: string };

export type AiAttempt = {
  provider: AiProvider;
  label: string;
  model: string;
  error: string;
};

export type AiResult =
  | { ok: true; text: string; provider: AiProvider; model: string; attempts: AiAttempt[] }
  | { ok: false; error: string; provider: AiProvider; model: string; attempts: AiAttempt[] };

const DEFAULT_ORDER: AiProvider[] = ["gemini", "groq", "cloudflare"];

const ALIASES: Record<string, AiProvider> = {
  gemini: "gemini",
  google: "gemini",
  "google-ai": "gemini",
  groq: "groq",
  cloudflare: "cloudflare",
  cf: "cloudflare",
  workers: "cloudflare",
  openai: "openai",
  openrouter: "openrouter",
  ollama: "ollama",
  custom: "custom",
};

function env(...names: string[]): string {
  for (const name of names) {
    const value = process.env[name];
    if (value && value.trim()) return value.trim();
  }
  return "";
}

function normalizeBaseUrl(value: string): string {
  return value.trim().replace(/\/+$/, "");
}

function detectProvider(baseUrl: string): AiProvider {
  const url = baseUrl.toLowerCase();
  if (url.includes("openrouter")) return "openrouter";
  if (url.includes("api.groq.com")) return "groq";
  if (url.includes("cloudflare.com")) return "cloudflare";
  if (url.includes("gemini") || url.includes("googleapis") || url.includes("generativelanguage")) return "gemini";
  if (url.includes("ollama") || url.includes("localhost") || url.includes("127.0.0.1")) return "ollama";
  if (url.includes("api.openai.com")) return "openai";
  return "custom";
}

function providerLabel(provider: AiProvider): string {
  switch (provider) {
    case "gemini":
      return "Google Gemini";
    case "groq":
      return "Groq";
    case "cloudflare":
      return "Cloudflare Workers AI";
    case "openrouter":
      return "OpenRouter";
    case "openai":
      return "OpenAI";
    case "ollama":
      return "Ollama local";
    default:
      return "Fournisseur personnalisé";
  }
}

function maskKey(key: string): string {
  if (!key) return "non renseignée";
  if (key.length <= 8) return "••••••••";
  return `${key.slice(0, 3)}••••${key.slice(-4)}`;
}

function buildConfig(
  provider: AiProvider,
  baseUrl: string,
  model: string,
  apiKey: string
): AiConfig {
  const cleanBase = normalizeBaseUrl(baseUrl);
  const chatUrl = cleanBase.endsWith("/chat/completions")
    ? cleanBase
    : `${cleanBase}/chat/completions`;
  return {
    provider,
    label: providerLabel(provider),
    baseUrl: cleanBase,
    chatUrl,
    model,
    apiKey,
    configured: Boolean(cleanBase) && (Boolean(apiKey) || provider === "ollama"),
  };
}

function resolveProvider(id: AiProvider): AiConfig {
  switch (id) {
    case "gemini":
      return buildConfig(
        "gemini",
        env("GEMINI_BASE_URL") || "https://generativelanguage.googleapis.com/v1beta/openai",
        env("GEMINI_MODEL") || "gemini-3.5-flash-lite",
        env("GEMINI_API_KEY", "GOOGLE_API_KEY", "GOOGLE_GENERATIVE_AI_API_KEY")
      );
    case "groq":
      return buildConfig(
        "groq",
        env("GROQ_BASE_URL") || "https://api.groq.com/openai/v1",
        env("GROQ_MODEL") || "openai/gpt-oss-120b",
        env("GROQ_API_KEY")
      );
    case "cloudflare": {
      const accountId = env("CLOUDFLARE_ACCOUNT_ID", "CF_ACCOUNT_ID");
      const explicitBase = env("CLOUDFLARE_BASE_URL", "CF_BASE_URL");
      const baseUrl = explicitBase || (accountId
        ? `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/v1`
        : "");
      return buildConfig(
        "cloudflare",
        baseUrl,
        env("CLOUDFLARE_MODEL", "CF_MODEL") || "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
        env("CLOUDFLARE_API_TOKEN", "CF_API_TOKEN")
      );
    }
    case "openrouter":
      return buildConfig(
        "openrouter",
        env("OPENROUTER_BASE_URL") || "https://openrouter.ai/api/v1",
        env("OPENROUTER_MODEL") || "deepseek/deepseek-v4.1-flash:free",
        env("OPENROUTER_API_KEY")
      );
    case "ollama":
      return buildConfig(
        "ollama",
        env("OLLAMA_BASE_URL") || "http://localhost:11434/v1",
        env("OLLAMA_MODEL") || "llama3.2",
        ""
      );
    default: {
      const baseUrl = normalizeBaseUrl(env("AI_BASE_URL", "OPENAI_BASE_URL") || "https://api.openai.com/v1");
      return buildConfig(
        detectProvider(baseUrl),
        baseUrl,
        env("AI_MODEL", "OPENAI_MODEL") || "gpt-4.1-mini",
        env("AI_API_KEY", "OPENAI_API_KEY")
      );
    }
  }
}

function parseOrder(): AiProvider[] {
  const raw = env("AI_PROVIDER_ORDER");
  if (!raw) return DEFAULT_ORDER;
  const parsed = raw
    .split(/[\s,;>+-]+/)
    .map(part => part.toLowerCase())
    .map(part => ALIASES[part])
    .filter((part): part is AiProvider => Boolean(part));
  const unique = Array.from(new Set(parsed));
  return unique.length ? unique : DEFAULT_ORDER;
}

/** Tous les fournisseurs de la cascade, configurés ou non. */
export function getAiProviderReport(): AiProviderReport[] {
  const order = parseOrder();
  const reports: AiProviderReport[] = [];
  const seen = new Set<string>();

  for (const id of order) {
    const config = resolveProvider(id);
    const signature = config.baseUrl ? `${config.baseUrl}|${config.model}` : `${id}|default`;
    if (seen.has(signature)) continue;
    seen.add(signature);
    reports.push({
      provider: config.provider,
      label: config.label,
      model: config.model,
      baseUrl: config.baseUrl,
      configured: config.configured,
      keyHint: maskKey(config.apiKey),
    });
  }

  // Ancienne configuration mono-fournisseur (AI_* / OPENAI_*).
  const legacyKey = env("AI_API_KEY", "OPENAI_API_KEY");
  const legacyBase = env("AI_BASE_URL", "OPENAI_BASE_URL");
  if (legacyKey || legacyBase) {
    const legacy = resolveProvider("custom");
    const signature = `${legacy.baseUrl}|${legacy.model}`;
    if (!seen.has(signature)) {
      reports.push({
        provider: legacy.provider,
        label: legacy.label,
        model: legacy.model,
        baseUrl: legacy.baseUrl,
        configured: legacy.configured,
        keyHint: maskKey(legacy.apiKey),
      });
    }
  }

  return reports;
}

/** Fournisseurs réellement utilisables, dans l'ordre de la cascade. */
export function getAiCandidates(): AiConfig[] {
  const order = parseOrder();
  const candidates: AiConfig[] = [];
  const seen = new Set<string>();

  const push = (config: AiConfig) => {
    if (!config.configured) return;
    const signature = `${config.chatUrl}|${config.model}`;
    if (seen.has(signature)) return;
    seen.add(signature);
    candidates.push(config);
  };

  for (const id of order) push(resolveProvider(id));

  // Filet de sécurité : l'ancienne configuration reste utilisée si les
  // nouvelles clés ne sont pas encore renseignées.
  if (env("AI_API_KEY", "OPENAI_API_KEY") || env("AI_BASE_URL", "OPENAI_BASE_URL")) {
    push(resolveProvider("custom"));
  }

  return candidates;
}

/** Premier fournisseur de la cascade (ou configuration par défaut). */
export function getAiConfig(): AiConfig {
  return getAiCandidates()[0] ?? resolveProvider("custom");
}

/** Délai avant de réessayer un fournisseur en échec. */
const cooldowns = new Map<AiProvider, number>();
const COOLDOWN_RATE_LIMIT = 5 * 60_000;
const COOLDOWN_ERROR = 60_000;

type SingleResult =
  | { ok: true; text: string; provider: AiProvider; model: string; status: number }
  | { ok: false; error: string; provider: AiProvider; model: string; status: number };

function extractText(json: unknown): string {
  const choices = (json as { choices?: Array<{ message?: { content?: unknown } }> })?.choices;
  const raw = choices?.[0]?.message?.content;
  if (typeof raw === "string") return raw.trim();
  if (Array.isArray(raw)) {
    return raw
      .map(part => {
        if (typeof part === "string") return part;
        if (part && typeof part === "object" && "text" in part) return String(part.text ?? "");
        return "";
      })
      .join("")
      .trim();
  }
  return "";
}

async function callOne(
  config: AiConfig,
  messages: AiMessage[],
  options: { maxTokens?: number; temperature?: number },
  timeoutMs: number
): Promise<SingleResult> {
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
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });

    if (!response.ok) {
      return {
        ok: false,
        error: `${config.label} indisponible (${response.status}).`,
        provider: config.provider,
        model: config.model,
        status: response.status,
      };
    }

    const json = await response.json();
    const text = extractText(json);
    if (!text) {
      return {
        ok: false,
        error: `${config.label} a renvoyé une réponse vide.`,
        provider: config.provider,
        model: config.model,
        status: 200,
      };
    }
    return { ok: true, text, provider: config.provider, model: config.model, status: 200 };
  } catch {
    return {
      ok: false,
      error: `Connexion à ${config.label} impossible.`,
      provider: config.provider,
      model: config.model,
      status: 0,
    };
  }
}

/**
 * Essaie chaque fournisseur dans l'ordre jusqu'à obtenir une réponse.
 * Le budget total (`timeoutMs`, 20 s par défaut) est partagé entre les essais.
 */
export async function callAi(
  messages: AiMessage[],
  options: { maxTokens?: number; temperature?: number; timeoutMs?: number } = {}
): Promise<AiResult> {
  const candidates = getAiCandidates();
  if (!candidates.length) {
    return {
      ok: false,
      error: "Aucun fournisseur IA configuré.",
      provider: "custom",
      model: "—",
      attempts: [],
    };
  }

  const deadline = Date.now() + (options.timeoutMs ?? 20000);
  const now = Date.now();
  const ready = candidates.filter(config => (cooldowns.get(config.provider) ?? 0) <= now);
  // Si tout est en pause, on retente quand même : mieux vaut un 429 qu'un silence.
  const queue = ready.length ? ready : candidates;

  const attempts: AiAttempt[] = [];
  let last: SingleResult | null = null;

  for (const config of queue) {
    const remaining = deadline - Date.now();
    if (remaining < 2000 && attempts.length) break;

    const perAttempt = Math.max(2500, Math.min(8000, remaining));
    const result = await callOne(config, messages, options, perAttempt);
    if (result.ok) {
      return {
        ok: true,
        text: result.text,
        provider: result.provider,
        model: result.model,
        attempts,
      };
    }

    last = result;
    attempts.push({
      provider: config.provider,
      label: config.label,
      model: config.model,
      error: result.error,
    });
    cooldowns.set(
      config.provider,
      Date.now() + (result.status === 429 ? COOLDOWN_RATE_LIMIT : COOLDOWN_ERROR)
    );
  }

  return {
    ok: false,
    error: last?.error ?? "Aucun fournisseur IA n'a répondu.",
    provider: last?.provider ?? candidates[0].provider,
    model: last?.model ?? candidates[0].model,
    attempts,
  };
}
