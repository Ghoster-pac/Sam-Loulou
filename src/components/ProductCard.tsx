"use client";
import Link from "next/link";
import { Product, formatPrice } from "@/data/catalog";
import { useStore } from "@/context/StoreContext";
import { imageSrc } from "@/lib/images";

export function ProductCard({ product }: { product: Product }) {
  const { toggleWishlist, wishlist, addToCart } = useStore();
  const liked = wishlist.includes(product.id);
  const img = imageSrc(product.images?.[0]);
  return (
    <div className="card-surface overflow-hidden group">
      <div className="relative aspect-[4/5] bg-[var(--bg-soft)] overflow-hidden">
        <Link href={`/produit/${product.slug}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img} alt={product.name} className="w-full h-full object-cover group-hover:scale-[1.03] transition duration-500" loading="lazy" />
        </Link>
        <div className="absolute top-3 left-3 flex flex-col gap-2">
          {product.isNew && <span className="badge bg-white text-[var(--bordeaux)]">Nouveau</span>}
          {product.oldPrice && <span className="badge bg-[var(--rose-deep)] text-white">Promo</span>}
        </div>
        <button onClick={() => toggleWishlist(product.id)} aria-label="Favori" className="absolute top-3 right-3 w-10 h-10 rounded-full bg-white/90 grid place-items-center shadow">
          <span className={liked ? "text-[var(--rose-deep)]" : "text-[var(--muted)]"}>{liked ? "♥" : "♡"}</span>
        </button>
      </div>
      <div className="p-4">
        <div className="text-xs uppercase tracking-[.15em] text-[var(--muted)]">{product.subcategory}</div>
        <Link href={`/produit/${product.slug}`} className="block mt-1 font-semibold leading-snug hover:text-[var(--rose-deep)]">{product.name}</Link>
        <div className="mt-2 flex items-center gap-2">
          <span className="font-bold text-[var(--bordeaux)]">{formatPrice(product.price)}</span>
          {product.oldPrice && <span className="text-sm text-[var(--muted)] line-through">{formatPrice(product.oldPrice)}</span>}
        </div>
        <div className="mt-2 text-xs text-[var(--muted)]">★ {product.rating} ({product.reviews} avis) • Stock {product.stock}</div>
        <button onClick={() => addToCart(product, product.sizes[0], product.colors[0], 1)} className="btn-primary w-full mt-4 !py-2.5 text-sm">Ajouter au panier</button>
      </div>
    </div>
  );
}
