"use client";

import Link from "next/link";
import { useProducts } from "@/context/ProductsContext";
import { formatPrice, type Product } from "@/data/catalog";
import { productImage } from "@/lib/images";

function Slide({ product, hidden }: { product: Product; hidden?: boolean }) {
  return (
    <Link
      href={`/produit/${product.slug}`}
      aria-hidden={hidden || undefined}
      tabIndex={hidden ? -1 : undefined}
      className="group w-[190px] shrink-0 sm:w-[220px]"
    >
      <div className="relative aspect-[4/5] rounded-2xl overflow-hidden bg-[var(--bg-soft)] border border-[var(--line)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={productImage(product.images?.[0])}
          alt={product.name}
          className="w-full h-full object-cover transition duration-500 group-hover:scale-[1.04]"
          loading="lazy"
          decoding="async"
        />
        {product.oldPrice && (
          <span className="badge absolute top-3 left-3 bg-[var(--rose-deep)] text-white">Promo</span>
        )}
      </div>
      <div className="mt-3">
        <p className="text-sm font-semibold leading-snug line-clamp-2 group-hover:text-[var(--rose-deep)]">
          {product.name}
        </p>
        <p className="mt-1 text-sm font-bold text-[var(--bordeaux)]">{formatPrice(product.price)}</p>
      </div>
    </Link>
  );
}

export function FeaturedCarousel() {
  const { products } = useProducts();

  const featured = products.filter((product) => product.isFeatured);
  const pool = (featured.length ? featured : products.filter((product) => product.isTrending))
    .slice(0, 10);
  const items = pool.length ? pool : products.slice(0, 8);

  if (!items.length) return null;

  return (
    <div className="featured-marquee py-1">
      <div className="featured-track">
        {items.map((product) => (
          <Slide key={`a-${product.id}`} product={product} />
        ))}
        {items.map((product) => (
          <Slide key={`b-${product.id}`} product={product} hidden />
        ))}
      </div>
    </div>
  );
}
