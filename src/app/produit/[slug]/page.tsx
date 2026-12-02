import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductClient from "./ProductClient";
import { formatPrice } from "@/data/catalog";
import { getServerProductBySlug } from "@/lib/products-server";
import { site } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

function absoluteImage(image: string): string {
  if (!image) return `${site.url}/favicon.ico`;
  if (/^https?:\/\//i.test(image)) return image;
  return `${site.url}${image.startsWith("/") ? "" : "/"}${image}`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getServerProductBySlug(slug);

  if (!product) {
    return {
      title: "Produit introuvable",
      robots: { index: false, follow: false },
    };
  }

  const canonical = `${site.url}/produit/${encodeURIComponent(product.slug)}`;
  const description = (product.description || `${product.name} disponible chez ${site.name} à ${formatPrice(product.price)}. Livraison Abidjan et Côte d'Ivoire.`)
    .replace(/\s+/g, " ")
    .slice(0, 158);
  const images = product.images.length ? product.images.slice(0, 3).map(absoluteImage) : undefined;

  return {
    title: `${product.name} — ${formatPrice(product.price)}`,
    description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      url: canonical,
      siteName: site.name,
      title: `${product.name} | ${site.name}`,
      description,
      images,
      locale: "fr_CI",
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.name} | ${site.name}`,
      description,
      images,
    },
    other: {
      "product:price:amount": String(product.price),
      "product:price:currency": "XOF",
    },
  };
}

export default function ProductPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="container-shell section-pad">Chargement du produit…</div>}>
      <ProductBody params={params} />
    </Suspense>
  );
}

async function ProductBody({ params }: Props) {
  const { slug } = await params;
  const product = await getServerProductBySlug(slug);

  if (!product) notFound();

  const canonical = `${site.url}/produit/${encodeURIComponent(product.slug)}`;
  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: product.images.map(absoluteImage),
    sku: product.id,
    category: product.subcategory || product.category,
    brand: { "@type": "Brand", name: site.name },
    offers: {
      "@type": "Offer",
      url: canonical,
      priceCurrency: "XOF",
      price: product.price,
      availability:
        product.stock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      seller: { "@type": "Organization", name: site.name },
    },
    ...(product.reviews > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.rating,
            reviewCount: product.reviews,
          },
        }
      : {}),
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Accueil", item: site.url },
      { "@type": "ListItem", position: 2, name: "Catalogue", item: `${site.url}/catalogue` },
      { "@type": "ListItem", position: 3, name: product.name, item: canonical },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <ProductClient />
    </>
  );
}
