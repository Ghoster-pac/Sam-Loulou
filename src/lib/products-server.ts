import "server-only";
import { products as localProducts, type Category, type Product } from "@/data/catalog";

/**
 * Accès catalogue côté serveur (sitemap, métadonnées produit, commandes).
 * Medusa reste la source prioritaire, avec un timeout court pour ne jamais
 * bloquer le rendu quand Render est à froid.
 */

const backend = (process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "").replace(/\/+$/, "");
const publishableKey = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || "";
const TIMEOUT_MS = Number(process.env.CATALOG_TIMEOUT_MS ?? 4000) || 4000;
const TTL_MS = 60_000;

type RawProduct = Record<string, unknown>;

let cache: { at: number; items: Product[] } | null = null;

function text(value: unknown, fallback = ""): string {
  return value === null || value === undefined ? fallback : String(value);
}

function list(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((item) => String(item)).filter(Boolean);
  if (typeof value === "string") return value.split(",").map((item) => item.trim()).filter(Boolean);
  return [];
}

function num(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function bool(value: unknown): boolean {
  return value === true || value === "true" || value === 1 || value === "1";
}

function mapProduct(raw: RawProduct): Product {
  const metadata = (raw.metadata || {}) as Record<string, unknown>;
  const variants = Array.isArray(raw.variants) ? raw.variants as RawProduct[] : [];
  const options = Array.isArray(raw.options) ? raw.options as RawProduct[] : [];

  const colors = list(metadata.colors);
  const sizes = list(metadata.sizes);

  if (!colors.length || !sizes.length) {
    for (const option of options) {
      const title = text(option.title).toLowerCase();
      const values = (Array.isArray(option.values) ? option.values as RawProduct[] : [])
        .map((value) => text(value.value))
        .filter(Boolean);
      if (!colors.length && (title.includes("couleur") || title.includes("color"))) colors.push(...values);
      if (!sizes.length && (title.includes("taille") || title.includes("pointure") || title.includes("size"))) sizes.push(...values);
    }
  }

  const variantPrices = variants
    .flatMap((variant) => Array.isArray(variant.prices) ? variant.prices as RawProduct[] : [])
    .filter((price) => text(price.currency_code).toLowerCase() === "xof")
    .map((price) => num(price.amount))
    .filter((amount) => amount > 0);

  // Les produits du back-office sont créés avec `manage_inventory: false` et le
  // stock réel est stocké dans `metadata.stock`. Medusa renvoie malgré tout
  // `inventory_quantity: 0` pour ces variantes : on ne doit donc l'utiliser que
  // pour les variantes qui gèrent réellement leur inventaire.
  const managedInventory = variants
    .filter((variant) => variant.manage_inventory !== false)
    .map((variant) => (typeof variant.inventory_quantity === "number" ? variant.inventory_quantity : null))
    .filter((value): value is number => value !== null);
  const hasMetadataStock =
    metadata.stock !== null && metadata.stock !== undefined && metadata.stock !== "";
  const stock = hasMetadataStock
    ? Math.max(0, Math.round(num(metadata.stock)))
    : managedInventory.reduce((sum, value) => sum + value, 0);

  const images = (Array.isArray(raw.images) ? raw.images as RawProduct[] : [])
    .map((image) => text(image.url))
    .filter(Boolean);
  if (!images.length && raw.thumbnail) images.push(text(raw.thumbnail));

  const category: Category = text(metadata.category) === "Chaussures" ? "Chaussures" : "Sacs & Accessoires";

  return {
    id: text(raw.id),
    slug: text(raw.handle) || text(raw.id),
    name: text(raw.title),
    category,
    subcategory: text(metadata.subcategory),
    price: variantPrices.length ? Math.min(...variantPrices) : num(metadata.price),
    oldPrice: metadata.old_price === null || metadata.old_price === undefined ? null : num(metadata.old_price) || null,
    currency: "XOF",
    rating: num(metadata.rating, 4.5),
    reviews: num(metadata.reviews),
    stock,
    colors: Array.from(new Set(colors)),
    sizes: Array.from(new Set(sizes)),
    occasion: list(metadata.occasion),
    material: text(raw.material) || text(metadata.material),
    description: text(raw.description),
    images,
    isNew: bool(metadata.is_new),
    isTrending: bool(metadata.is_trending),
    isFeatured: bool(metadata.is_featured),
    active: raw.status ? text(raw.status) === "published" : true,
  };
}

export async function fetchMedusaServerProducts(limit = 300): Promise<Product[]> {
  if (!backend || !publishableKey) return [];

  const fields = "*metadata,+status,+handle,+thumbnail,*images,*options,*variants";
  const url = `${backend}/store/products?limit=${limit}&fields=${encodeURIComponent(fields)}`;
  const response = await fetch(url, {
    headers: { "x-publishable-api-key": publishableKey },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  if (!response.ok) return [];

  const json = await response.json().catch(() => ({})) as { products?: RawProduct[] };
  return (json.products || [])
    .map(mapProduct)
    .filter((product) => product.active !== false && product.id);
}

/** Horloge monotone (compatible prérendu, contrairement à Date.now). */
function monotonicNow(): number {
  return typeof performance !== "undefined" && typeof performance.now === "function"
    ? performance.now()
    : 0;
}

/** Catalogue serveur (Medusa → catalogue local), mis en cache 60 s. */
export async function getServerProducts(): Promise<Product[]> {
  const now = monotonicNow();
  if (cache && now - cache.at < TTL_MS) return cache.items;

  let items: Product[] = [];
  try {
    items = await fetchMedusaServerProducts();
  } catch {
    // Medusa indisponible : on utilise le catalogue local.
  }
  if (!items.length) items = localProducts;

  cache = { at: monotonicNow(), items };
  return items;
}

export async function getServerProductBySlug(slug: string): Promise<Product | null> {
  const decoded = decodeURIComponent(slug);
  const items = await getServerProducts();
  return items.find((product) => product.slug === slug || product.slug === decoded) ?? null;
}
