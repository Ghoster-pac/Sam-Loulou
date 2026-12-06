import "server-only";

/** Helpers d'administration Medusa côté serveur (clé secrète jamais exposée). */

function baseUrl(): string {
  return (process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "").replace(/\/+$/, "");
}

function headers(): Record<string, string> {
  const raw = (process.env.MEDUSA_ADMIN_TOKEN || "").trim().replace(/:$/, "");
  if (!raw) throw new Error("MEDUSA_ADMIN_TOKEN manquant.");
  return {
    Authorization: `Basic ${Buffer.from(`${raw}:`).toString("base64")}`,
    "Content-Type": "application/json",
  };
}

export async function medusaAdminFetch<T = Record<string, unknown>>(
  path: string,
  init: RequestInit & { timeoutMs?: number } = {}
): Promise<{ ok: boolean; status: number; data: T }> {
  const url = baseUrl();
  if (!url) return { ok: false, status: 503, data: { message: "Medusa non configuré." } as T };
  const { timeoutMs = 10_000, ...rest } = init;
  try {
    const response = await fetch(`${url}${path}`, {
      ...rest,
      headers: { ...headers(), ...(rest.headers || {}) },
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    const data = (await response.json().catch(() => ({}))) as T;
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      data: { message: error instanceof Error ? error.message : "Medusa injoignable." } as T,
    };
  }
}

type AdminProduct = {
  id: string;
  metadata?: Record<string, unknown> | null;
};

/** Met à jour le stock Medusa stocké dans `metadata.stock`. Best-effort. */
export async function setMedusaStock(productId: string, stock: number): Promise<boolean> {
  if (!productId.startsWith("prod_")) return false;
  const clean = Math.max(0, Math.round(stock));
  const current = await medusaAdminFetch<{ product?: AdminProduct }>(
    `/admin/products/${encodeURIComponent(productId)}?fields=+metadata`,
    { timeoutMs: 8000 }
  );
  if (!current.ok || !current.data.product) return false;
  const metadata = { ...(current.data.product.metadata || {}), stock: clean };
  const updated = await medusaAdminFetch(
    `/admin/products/${encodeURIComponent(productId)}`,
    { method: "POST", body: JSON.stringify({ metadata }), timeoutMs: 8000 }
  );
  return updated.ok;
}

/**
 * Ajoute (ou retire) une quantité au stock Medusa. Utilisé pour rendre le
 * stock lors d'une annulation/remboursement. Ne touche pas aux produits dont
 * le stock n'est pas piloté par `metadata.stock`.
 */
export async function adjustMedusaStock(productId: string, delta: number): Promise<boolean> {
  if (!productId.startsWith("prod_")) return false;
  const amount = Math.round(delta);
  if (!amount) return false;
  const current = await medusaAdminFetch<{ product?: AdminProduct }>(
    `/admin/products/${encodeURIComponent(productId)}?fields=+metadata`,
    { timeoutMs: 8000 }
  );
  if (!current.ok || !current.data.product) return false;
  const metadata = current.data.product.metadata || {};
  if (metadata.stock === null || metadata.stock === undefined || metadata.stock === "") {
    return false;
  }
  const currentStock = Math.max(0, Math.round(Number(metadata.stock) || 0));
  return setMedusaStock(productId, currentStock + amount);
}
