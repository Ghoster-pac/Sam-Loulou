import Medusa from "@medusajs/js-sdk";

const backendUrl = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL;
const publishableKey = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY;

/**
 * Medusa est considéré comme configuré uniquement si l'URL backend ET la
 * publishable API key sont présentes. Sinon le storefront garde son
 * fonctionnement actuel (Supabase puis catalogue local).
 */
export const isMedusaConfigured = Boolean(backendUrl && publishableKey);

export const medusa = isMedusaConfigured
  ? new Medusa({
      baseUrl: backendUrl as string,
      publishableKey,
    })
  : null;

export const medusaAdminUrl =
  process.env.NEXT_PUBLIC_MEDUSA_ADMIN_URL ||
  (backendUrl ? `${backendUrl.replace(/\/$/, "")}/app` : null);

let cachedRegionId: string | null | undefined;

/**
 * Récupère (et met en cache) l'ID de la région Medusa pour obtenir des prix
 * calculés dans la devise de la boutique (XOF / Côte d'Ivoire).
 */
export async function getMedusaRegionId(): Promise<string | null> {
  if (!medusa) return null;
  if (cachedRegionId !== undefined) return cachedRegionId;
  try {
    const { regions } = await medusa.store.region.list({ limit: 1 });
    cachedRegionId = regions?.[0]?.id ?? null;
  } catch {
    cachedRegionId = null;
  }
  return cachedRegionId;
}
