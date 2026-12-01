import { requireAdmin } from "@/lib/admin-server";


type ProductInput = {
  id?: string;
  slug?: string;
  name: string;
  category: string;
  subcategory?: string;
  price: number;
  oldPrice?: number | null;
  stock: number;
  colors?: string[];
  sizes?: string[];
  occasion?: string[];
  material?: string;
  description?: string;
  images?: string[];
  isNew?: boolean;
  isTrending?: boolean;
  isFeatured?: boolean;
  active?: boolean;
};

type MedusaProduct = {
  id: string;
  handle?: string;
  title?: string;
  status?: string;
  metadata?: Record<string, unknown>;
  variants?: Array<{ id: string }>;
};

const SALES_CHANNEL_ID =
  process.env.MEDUSA_SALES_CHANNEL_ID || "sc_01M8QF6R0DN8MQJH1DMZTZNCB5";
const SHIPPING_PROFILE_ID =
  process.env.MEDUSA_SHIPPING_PROFILE_ID || "sp_01M8QF5MD8MYAK2AEYME3MERV1";

function text(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value.trim() : fallback;
}

function num(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function list(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === "string") {
    return value.split(",").map((item) => item.trim()).filter(Boolean);
  }
  return [];
}

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "produit";
}

function medusaBaseUrl(): string {
  const url = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "";
  if (!url) throw new Error("NEXT_PUBLIC_MEDUSA_BACKEND_URL n'est pas configuré.");
  return url.replace(/\/+$/, "");
}

function medusaHeaders(): Record<string, string> {
  const raw = (process.env.MEDUSA_ADMIN_TOKEN || "").trim().replace(/:$/, "");
  if (!raw) {
    throw new Error(
      "MEDUSA_ADMIN_TOKEN manquant : ajoutez la clé API secrète Medusa dans les variables d'environnement."
    );
  }
  const basic = Buffer.from(`${raw}:`).toString("base64");
  return { Authorization: `Basic ${basic}`, "Content-Type": "application/json" };
}

async function medusaFetch<T = Record<string, unknown>>(
  path: string,
  init: RequestInit = {}
): Promise<{ ok: boolean; status: number; data: T }> {
  const res = await fetch(`${medusaBaseUrl()}${path}`, {
    ...init,
    headers: { ...medusaHeaders(), ...(init.headers || {}) },
    cache: "no-store",
    signal: AbortSignal.timeout(45000),
  });
  const data = await res.json().catch(() => ({})) as T;
  return { ok: res.ok, status: res.status, data };
}

function errorMessage(data: Record<string, unknown>, status: number): string {
  return String(data.message || data.error || `Medusa a répondu ${status}`);
}

async function getProduct(id: string): Promise<MedusaProduct> {
  const result = await medusaFetch<{ product?: MedusaProduct; message?: string }>(
    `/admin/products/${encodeURIComponent(id)}?fields=+metadata,+variants,+status,+handle,+thumbnail,+images`
  );
  if (!result.ok || !result.data.product) {
    throw new Error(errorMessage(result.data as Record<string, unknown>, result.status));
  }
  return result.data.product;
}

async function uniqueHandle(desired: string): Promise<string> {
  const base = slugify(desired);
  let candidate = base;
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const result = await medusaFetch<{ count?: number }>(
      `/admin/products?handle=${encodeURIComponent(candidate)}&limit=1&fields=id`
    );
    if ((result.data.count || 0) === 0) return candidate;
    candidate = `${base}-${attempt + 2}`;
  }
  return `${base}-${Date.now().toString(36)}`;
}

function buildMetadata(input: ProductInput): Record<string, unknown> {
  return {
    category: text(input.category) || "Sacs & Accessoires",
    subcategory: text(input.subcategory),
    price: num(input.price),
    stock: Math.max(0, Math.round(num(input.stock))),
    old_price: input.oldPrice === null || input.oldPrice === undefined ? null : num(input.oldPrice),
    colors: list(input.colors),
    sizes: list(input.sizes),
    occasion: list(input.occasion),
    material: text(input.material),
    is_new: Boolean(input.isNew),
    is_trending: Boolean(input.isTrending),
    is_featured: Boolean(input.isFeatured),
  };
}

function buildVariants(
  input: ProductInput,
  handle: string,
  colors: string[],
  sizes: string[]
): Array<Record<string, unknown>> {
  const price = Math.max(0, Math.round(num(input.price)));
  const skuBase = handle.toUpperCase().slice(0, 26);
  const fallback = !colors.length && !sizes.length;
  const colorValues = colors.length ? colors : [""];
  const sizeValues = sizes.length ? sizes : [""];
  const variants: Array<Record<string, unknown>> = [];

  for (const color of colorValues) {
    for (const size of sizeValues) {
      if (variants.length >= 60) break;
      const options: Record<string, string> = {};
      if (fallback) options.Modèle = "Standard";
      if (color) options.Couleur = color;
      if (size) options.Taille = size;
      variants.push({
        title: [color, size].filter(Boolean).join(" / ") || "Par défaut",
        sku: `${skuBase}-${variants.length + 1}`,
        manage_inventory: false,
        allow_backorder: true,
        options,
        prices: [{ currency_code: "xof", amount: price }],
      });
    }
  }

  return variants;
}

function optionValues(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (typeof item === "string") return item;
      if (item && typeof item === "object" && "value" in item) return String((item as { value?: unknown }).value || "");
      return "";
    })
    .filter(Boolean);
}

function mapAdminProduct(product: Record<string, unknown>): Record<string, unknown> {
  const metadata = (product.metadata || {}) as Record<string, unknown>;
  const variants = Array.isArray(product.variants) ? product.variants as Array<Record<string, unknown>> : [];
  const variantPrice = variants
    .flatMap((variant) => Array.isArray(variant.prices) ? variant.prices as Array<Record<string, unknown>> : [])
    .find((price) => String(price.currency_code || "").toLowerCase() === "xof");
  const images = (Array.isArray(product.images) ? product.images as Array<Record<string, unknown>> : [])
    .map((image) => text(image.url))
    .filter(Boolean);
  const thumbnail = text(product.thumbnail);
  if (!images.length && thumbnail) images.push(thumbnail);

  const options = Array.isArray(product.options) ? product.options as Array<Record<string, unknown>> : [];
  const colors = list(metadata.colors);
  const sizes = list(metadata.sizes);
  if (!colors.length || !sizes.length) {
    for (const option of options) {
      const title = text(option.title).toLowerCase();
      const values = optionValues(option.values);
      if (!colors.length && (title.includes("couleur") || title.includes("color"))) colors.push(...values);
      if (!sizes.length && (title.includes("taille") || title.includes("pointure") || title.includes("size"))) sizes.push(...values);
    }
  }

  const oldPrice = metadata.old_price;
  return {
    id: text(product.id),
    slug: text(product.handle) || text(product.id),
    name: text(product.title),
    category: text(metadata.category) === "Chaussures" ? "Chaussures" : "Sacs & Accessoires",
    subcategory: text(metadata.subcategory),
    price: num(metadata.price, num(variantPrice?.amount, 0)),
    oldPrice: oldPrice === null || oldPrice === undefined ? null : num(oldPrice, 0) || null,
    currency: "XOF",
    rating: num(metadata.rating, 4.5),
    reviews: num(metadata.reviews, 0),
    stock: num(metadata.stock, 0),
    colors: Array.from(new Set(colors)),
    sizes: Array.from(new Set(sizes)),
    occasion: list(metadata.occasion),
    material: text(product.material) || text(metadata.material),
    description: text(product.description),
    images,
    isNew: Boolean(metadata.is_new),
    isTrending: Boolean(metadata.is_trending),
    isFeatured: Boolean(metadata.is_featured),
    active: text(product.status) !== "draft",
  };
}

export async function GET(request: Request) {
  const guard = await requireAdmin(request);
  if (!guard.ok) {
    return Response.json({ error: guard.error }, { status: guard.status });
  }

  try {
    const result = await medusaFetch<{ products?: Array<Record<string, unknown>>; message?: string }>(
      "/admin/products?limit=300&fields=+metadata,+variants,+status,+handle,+thumbnail,+images,*options"
    );
    if (!result.ok) {
      return Response.json(
        { error: errorMessage(result.data as Record<string, unknown>, result.status) },
        { status: 502 }
      );
    }
    return Response.json({
      products: (result.data.products || []).map(mapAdminProduct),
    });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Erreur Medusa." },
      { status: 502 }
    );
  }
}

export async function POST(request: Request) {
  const guard = await requireAdmin(request);
  if (!guard.ok) {
    return Response.json({ error: guard.error }, { status: guard.status });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Requête invalide." }, { status: 400 });
  }

  const action = text(body.action);
  const raw = (body.product && typeof body.product === "object" ? body.product : body) as Record<string, unknown>;

  try {
    if (action === "create") {
      const name = text(raw.name);
      if (!name) return Response.json({ error: "Le nom du produit est obligatoire." }, { status: 400 });

      const handle = await uniqueHandle(text(raw.slug) || name);
      const colors = list(raw.colors);
      const sizes = list(raw.sizes);
      const images = list(raw.images).filter((url) => /^https?:\/\//i.test(url));
      const options = [
        ...(colors.length ? [{ title: "Couleur", values: colors }] : []),
        ...(sizes.length ? [{ title: "Taille", values: sizes }] : []),
        ...(!colors.length && !sizes.length ? [{ title: "Modèle", values: ["Standard"] }] : []),
      ];

      const result = await medusaFetch<{ product?: MedusaProduct; message?: string }>(
        "/admin/products",
        {
          method: "POST",
          body: JSON.stringify({
            title: name,
            handle,
            status: raw.active === false ? "draft" : "published",
            description: text(raw.description),
            thumbnail: images[0] || undefined,
            images: images.map((url) => ({ url })),
            options,
            variants: buildVariants(raw as unknown as ProductInput, handle, colors, sizes),
            metadata: buildMetadata(raw as unknown as ProductInput),
            sales_channels: [{ id: SALES_CHANNEL_ID }],
            shipping_profile_id: SHIPPING_PROFILE_ID,
          }),
        }
      );

      if (!result.ok || !result.data.product) {
        return Response.json(
          { error: errorMessage(result.data as Record<string, unknown>, result.status) },
          { status: 502 }
        );
      }
      return Response.json({
        ok: true,
        id: result.data.product.id,
        handle: result.data.product.handle,
        action: "create",
      });
    }

    const id = text(raw.id) || text(body.id);
    if (!id) return Response.json({ error: "Identifiant produit manquant." }, { status: 400 });

    if (action === "delete") {
      const result = await medusaFetch<{ message?: string }>(`/admin/products/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!result.ok) {
        return Response.json(
          { error: errorMessage(result.data as Record<string, unknown>, result.status) },
          { status: 502 }
        );
      }
      return Response.json({ ok: true, id, action: "delete" });
    }

    if (action === "status") {
      const status = text(body.status) === "draft" ? "draft" : "published";
      const result = await medusaFetch<{ product?: MedusaProduct; message?: string }>(
        `/admin/products/${encodeURIComponent(id)}`,
        { method: "POST", body: JSON.stringify({ status }) }
      );
      if (!result.ok) {
        return Response.json(
          { error: errorMessage(result.data as Record<string, unknown>, result.status) },
          { status: 502 }
        );
      }
      return Response.json({ ok: true, id, status, action: "status" });
    }

    if (action === "stock") {
      const current = await getProduct(id);
      const stock = Math.max(0, Math.round(num(body.stock)));
      const metadata = { ...(current.metadata || {}), stock };
      const result = await medusaFetch<{ message?: string }>(
        `/admin/products/${encodeURIComponent(id)}`,
        { method: "POST", body: JSON.stringify({ metadata }) }
      );
      if (!result.ok) {
        return Response.json(
          { error: errorMessage(result.data as Record<string, unknown>, result.status) },
          { status: 502 }
        );
      }
      return Response.json({ ok: true, id, stock, action: "stock" });
    }

    if (action === "update") {
      const current = await getProduct(id);
      const images = list(raw.images).filter((url) => /^https?:\/\//i.test(url));
      const price = num(raw.price);
      const payload: Record<string, unknown> = {
        metadata: { ...(current.metadata || {}), ...buildMetadata(raw as unknown as ProductInput) },
      };
      if (text(raw.name)) payload.title = text(raw.name);
      if (raw.active !== undefined) payload.status = raw.active === false ? "draft" : "published";
      if (images.length) {
        payload.thumbnail = images[0];
        payload.images = images.map((url) => ({ url }));
      }
      if (price > 0 && Array.isArray(current.variants) && current.variants.length) {
        payload.variants = current.variants.map((variant) => ({
          id: variant.id,
          prices: [{ currency_code: "xof", amount: Math.round(price) }],
        }));
      }

      const result = await medusaFetch<{ product?: MedusaProduct; message?: string }>(
        `/admin/products/${encodeURIComponent(id)}`,
        { method: "POST", body: JSON.stringify(payload) }
      );
      if (!result.ok) {
        return Response.json(
          { error: errorMessage(result.data as Record<string, unknown>, result.status) },
          { status: 502 }
        );
      }
      return Response.json({
        ok: true,
        id,
        handle: current.handle,
        action: "update",
      });
    }

    return Response.json({ error: "Action inconnue." }, { status: 400 });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Erreur Medusa." },
      { status: 502 }
    );
  }
}
