import type { MetadataRoute } from "next";
import { site } from "@/lib/site";
import { getServerProducts } from "@/lib/products-server";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = site.url.replace(/\/+$/, "");

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/catalogue`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/faq`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/contact`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/a-propos`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/guide-des-tailles`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${base}/politiques/cgv`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/politiques/confidentialite`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/politiques/retours`, changeFrequency: "yearly", priority: 0.3 },
  ];

  let productRoutes: MetadataRoute.Sitemap = [];
  try {
    const products = await getServerProducts();
    productRoutes = products
      .filter((product) => product.active !== false && product.slug)
      .map((product) => ({
        url: `${base}/produit/${encodeURIComponent(product.slug)}`,
        changeFrequency: "weekly" as const,
        priority: 0.8,
      }));
  } catch {
    productRoutes = [];
  }

  return [...staticRoutes, ...productRoutes];
}
