import fs from "fs";
import path from "path";
import { createProductsWorkflow, createRegionsWorkflow } from "@medusajs/medusa/core-flows";
import type { MedusaContainer } from "@medusajs/framework/types";
import type { CreateProductWorkflowInputDTO } from "@medusajs/framework/types";

/**
 * Seed Medusa avec le catalogue Chez Loulou.
 * Source: ../src/data/catalog.ts (88 produits).
 * Usage: npm run seed (depuis le dossier medusa/)
 */

type LocalProduct = {
  id: string;
  slug: string;
  name: string;
  category: string;
  subcategory: string;
  price: number;
  oldPrice: number | null;
  description: string;
  images: string[];
  stock: number;
  colors: string[];
  sizes: string[];
  material: string;
  occasion: string[];
  rating?: number;
  reviews?: number;
  isNew: boolean;
  isTrending: boolean;
  isFeatured: boolean;
};

function readLocalCatalog(): LocalProduct[] {
  // Medusa CLI exécute le script depuis medusa/ ; le catalogue est dans le dossier parent.
  const candidates = [
    path.resolve(process.cwd(), "../src/data/catalog.ts"),
    path.resolve(process.cwd(), "src/data/catalog.ts"),
  ];
  const file = candidates.find((candidate) => fs.existsSync(candidate));
  if (!file) {
    throw new Error(`Catalogue introuvable. Cherché: ${candidates.join(", ")}`);
  }

  const source = fs.readFileSync(file, "utf8");
  // Cibler le "= [" et non le "[]" de l'annotation TypeScript Product[].
  const marker = "export const products: Product[] = [";
  const start = source.indexOf(marker);
  if (start === -1) {
    throw new Error("Tableau products introuvable dans catalog.ts");
  }
  const arrayStart = start + marker.length - 1;
  let depth = 0;
  let end = -1;
  for (let i = arrayStart; i < source.length; i++) {
    const char = source[i];
    if (char === "[") depth += 1;
    if (char === "]") {
      depth -= 1;
      if (depth === 0) {
        end = i + 1;
        break;
      }
    }
  }
  if (end === -1) {
    throw new Error("Fin du tableau products introuvable dans catalog.ts");
  }

  // Le catalogue est déjà sérialisé en JSON valide (clés et chaînes entre doubles quotes).
  const products = JSON.parse(source.slice(arrayStart, end)) as LocalProduct[];
  if (!Array.isArray(products) || products.length === 0) {
    throw new Error("Catalogue vide ou invalide");
  }
  return products;
}

async function getOrCreateRegion(container: MedusaContainer, logger: any) {
  const regionModule = container.resolve("region") as any;
  const existing = await regionModule.listRegions({ currency_code: "xof" }, { take: 1 });
  if (existing.length) {
    logger.info(`Région XOF existante: ${existing[0].id}`);
    return existing[0];
  }

  const { result } = await createRegionsWorkflow(container).run({
    input: {
      regions: [
        {
          name: "Côte d'Ivoire",
          currency_code: "xof",
          countries: ["ci"],
        },
      ],
    },
  });
  logger.info(`Région créée: ${result[0].id}`);
  return result[0];
}

async function getDefaultSalesChannel(container: MedusaContainer, logger: any) {
  const salesChannelModule = container.resolve("sales_channel") as any;
  const channels = await salesChannelModule.listSalesChannels({ name: "Default Sales Channel" });
  if (!channels.length) {
    throw new Error("Canal de vente par défaut introuvable (vérifiez les migrations)");
  }
  logger.info(`Canal de vente: ${channels[0].id}`);
  return channels[0];
}

async function getDefaultShippingProfile(container: MedusaContainer, logger: any) {
  const query = container.resolve("query") as any;
  const { data } = await query.graph({
    entity: "shipping_profile",
    fields: ["id", "name"],
    filters: { name: "Default Shipping Profile" },
  });
  if (!data.length) {
    throw new Error("Profil d'expédition par défaut introuvable (vérifiez les migrations)");
  }
  logger.info(`Profil d'expédition: ${data[0].id}`);
  return data[0];
}

export default async function seedChezLoulou({
  container,
}: {
  container: MedusaContainer;
}) {
  const logger = container.resolve("logger") as any;
  const products = readLocalCatalog();
  logger.info(`Catalogue local chargé: ${products.length} produits`);

  const region = await getOrCreateRegion(container, logger);
  const salesChannel = await getDefaultSalesChannel(container, logger);
  const shippingProfile = await getDefaultShippingProfile(container, logger);

  const productModule = container.resolve("product") as any;
  const existing = await productModule.listProducts(
    { handle: products.map((product) => product.slug) },
    { fields: "id,handle", take: 500 }
  );
  const existingHandles = new Set(existing.map((product: any) => product.handle));
  const toCreate = products.filter((product) => !existingHandles.has(product.slug));

  if (!toCreate.length) {
    logger.info("Tous les produits existent déjà, seed ignoré.");
    return;
  }

  const storefrontUrl = process.env.MEDUSA_STOREFRONT_URL || "http://localhost:3000";

  const payload: CreateProductWorkflowInputDTO[] = toCreate.map((product) => {
    const options: Array<{ title: string; values: string[] }> = [];
    if (product.colors?.length) {
      options.push({ title: "Couleur", values: product.colors });
    }
    if (product.sizes?.length) {
      options.push({ title: "Taille", values: product.sizes });
    }

    const variants: Array<{ options: Record<string, string> }> = options.length
      ? options.reduce<Array<{ options: Record<string, string> }>>((acc, option) => {
          if (!acc.length) {
            return option.values.map((value) => ({ options: { [option.title]: value } }));
          }
          return acc.flatMap((variant) =>
            option.values.map((value) => ({
              options: { ...variant.options, [option.title]: value },
            }))
          );
        }, [])
      : [{ options: {} }];

    return {
      title: product.name,
      handle: product.slug,
      status: "published" as const,
      description: product.description,
      is_giftcard: false,
      discountable: true,
      shipping_profile_id: shippingProfile.id,
      sales_channels: [{ id: salesChannel.id }],
      images: (product.images || []).map((image) => {
        const pathname = image.startsWith("/") ? image : `/${image}`;
        const url = image.startsWith("http")
          ? image
          : `${storefrontUrl}${pathname.split("/").map(encodeURIComponent).join("/")}`;
        return { url };
      }),
      options,
      variants: variants.map((variant, index) => ({
        title:
          Object.values(variant.options || {}).join(" / ") ||
          product.name,
        sku: `${product.id}-${index + 1}`,
        // Le stock reste porté par les métadonnées (et Supabase) tant que les
        // niveaux d'inventaire Medusa ne sont pas configurés.
        manage_inventory: false,
        allow_backorder: true,
        options: variant.options,
        prices: [
          {
            currency_code: "xof",
            amount: Math.round(product.price),
          },
        ],
      })),
      metadata: {
        local_id: product.id,
        category: product.category,
        subcategory: product.subcategory,
        old_price: product.oldPrice,
        material: product.material,
        occasion: product.occasion,
        rating: product.rating,
        reviews: product.reviews,
        is_new: product.isNew,
        is_trending: product.isTrending,
        is_featured: product.isFeatured,
        stock: product.stock,
      },
    };
  });

  logger.info(`Création de ${payload.length} produits Medusa...`);

  const BATCH_SIZE = 25;
  for (let i = 0; i < payload.length; i += BATCH_SIZE) {
    const batch = payload.slice(i, i + BATCH_SIZE);
    const { result } = await createProductsWorkflow(container).run({
      input: { products: batch },
    });
    logger.info(`Lot ${Math.floor(i / BATCH_SIZE) + 1}: ${result.length} produits créés`);
  }

  logger.info(`Seed terminé: ${payload.length} produits créés, région ${region.currency_code}.`);
  logger.info("Prochaine étape: créer une publishable API key dans Admin et la lier au Default Sales Channel.");
}
