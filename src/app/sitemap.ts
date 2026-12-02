import type { MetadataRoute } from "next";
import { site } from "@/lib/site";
import { getServerProducts } from "@/lib/products-server";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = site.url.replace(/\/+$/, "");
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${base}/catalogue`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/faq`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/a-propos`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/guide-tailles`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
    { url: `${base}/politiques/cgv`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/politiques/confidentialite`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/politiques/retours`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];

  let productRoutes: MetadataRoute.Sitemap = [];
  try {
    const products = await getServerProducts();
    productRoutes = products
      .filter((product) => product.active !== false && product.slug)
      .map((product) => ({
        url: `${base}/produit/${encodeURIComponent(product.slug)}`,
        lastModified: now,
        changeFrequency: "weekly" as const,
        priority: 0.8,
      }));
  } catch {
    productRoutes = [];
  }

  return [...staticRoutes, ...productRoutes];
}
