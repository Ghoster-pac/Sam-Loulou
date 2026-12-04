import type { HttpTypes } from "@medusajs/types";
import type { Category, Product } from "@/data/catalog";
import { getMedusaRegionId, medusa } from "@/lib/medusa";

function text(value: unknown, fallback = ""): string {
  return value === null || value === undefined ? fallback : String(value);
}

function textArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((item) => String(item));
  return [];
}

function number(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function boolean(value: unknown): boolean {
  return value === true || value === "true" || value === 1 || value === "1";
}

function pickPrice(variants: HttpTypes.StoreProductVariant[]): number {
  const amounts = variants
    .map((variant) => variant.calculated_price?.calculated_amount)
    .filter((amount): amount is number => typeof amount === "number");
  return amounts.length ? Math.min(...amounts) : 0;
}

function pickStock(variants: HttpTypes.StoreProductVariant[]): number | null {
  // Ignore les variantes qui ne gèrent pas leur inventaire : Medusa renvoie
  // `inventory_quantity: 0` pour elles, ce qui provoquait de fausses ruptures.
  const managed = variants.filter(
    (variant) =>
      variant.manage_inventory !== false &&
      typeof variant.inventory_quantity === "number"
  );
  if (!managed.length) return null;
  return managed.reduce(
    (total, variant) => total + (variant.inventory_quantity ?? 0),
    0
  );
}

export function medusaProductToProduct(product: HttpTypes.StoreProduct): Product {
  const metadata = (product.metadata || {}) as Record<string, unknown>;
  const variants = product.variants || [];

  // Les métadonnées écrites par le back-office sont la source prioritaire :
  // elles évitent de dépendre de la structure des options/variantes Medusa.
  const colors = textArray(metadata.colors);
  const sizes = textArray(metadata.sizes);

  if (!colors.length || !sizes.length) {
    for (const option of product.options || []) {
      const title = text(option.title).toLowerCase();
      const values = (option.values || [])
        .map((value) => text(value.value))
        .filter(Boolean);
      if (!colors.length && (title.includes("couleur") || title.includes("color"))) {
        colors.push(...values);
      } else if (
        !sizes.length &&
        (title.includes("taille") ||
          title.includes("pointure") ||
          title.includes("size"))
      ) {
        sizes.push(...values);
      }
    }
  }

  const images = (product.images || [])
    .map((image) => text(image.url))
    .filter(Boolean);
  if (!images.length && product.thumbnail) images.push(product.thumbnail);

  const calculatedPrice = pickPrice(variants);
  const metadataPrice = number(metadata.price, 0);
  const price = calculatedPrice > 0 ? calculatedPrice : metadataPrice;

  const variantStock = pickStock(variants);
  const metadataStock = metadata.stock;
  const hasMetadataStock =
    metadataStock !== null && metadataStock !== undefined && metadataStock !== "";
  // `metadata.stock` est la source de vérité du back-office Chez Loulou.
  const stock = hasMetadataStock
    ? Math.max(0, Math.round(number(metadataStock, 0)))
    : (variantStock ?? 0);

  const oldPriceRaw = metadata.old_price;
  const oldPrice =
    oldPriceRaw === null || oldPriceRaw === undefined
      ? null
      : number(oldPriceRaw, 0) || null;

  const category: Category =
    text(metadata.category) === "Chaussures" ? "Chaussures" : "Sacs & Accessoires";

  return {
    id: product.id,
    slug: product.handle || product.id,
    name: product.title,
    category,
    subcategory: text(metadata.subcategory),
    price,
    oldPrice,
    currency: "XOF",
    rating: number(metadata.rating, 4.5),
    reviews: number(metadata.reviews, 0),
    stock,
    colors: Array.from(new Set(colors)),
    sizes: Array.from(new Set(sizes)),
    occasion: textArray(metadata.occasion),
    material: product.material || text(metadata.material),
    description: product.description || "",
    images,
    isNew: boolean(metadata.is_new),
    isTrending: boolean(metadata.is_trending),
    isFeatured: boolean(metadata.is_featured),
    // L'API store ne renvoie que des produits publiés : si `status` n'est pas
    // demandé/renvoyé, on considère le produit actif plutôt que de tout filtrer.
    active: product.status ? product.status === "published" : true,
  };
}

export async function fetchMedusaCatalog(limit = 200): Promise<Product[]> {
  if (!medusa) return [];

  const regionId = await getMedusaRegionId();
  const { products } = await medusa.store.product.list({
    limit,
    fields:
      "*variants.calculated_price,+variants.inventory_quantity,+metadata,+status",
    ...(regionId ? { region_id: regionId } : {}),
  });

  return (products || [])
    .map(medusaProductToProduct)
    .filter((product) => product.active !== false);
}
