"use client";
import Link from "next/link";
import { useStore } from "@/context/StoreContext";
import { useProducts } from "@/context/ProductsContext";
import { ProductCard } from "@/components/ProductCard";

export default function FavorisPage() {
  const { wishlist } = useStore();
  const { products } = useProducts();
  const favs = products.filter(p => wishlist.includes(p.id));
  return (
    <div className="container-shell section-pad">
      <div className="eyebrow">Favoris</div>
      <h1 className="title-display text-5xl mt-2 mb-8">Votre wishlist</h1>
      {favs.length === 0 ? (
        <div className="card-surface p-10 text-center"><p className="text-[var(--muted)] mb-4">Vous n&apos;avez pas encore de favoris.</p><Link href="/catalogue" className="btn-primary">Explorer le catalogue</Link></div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">{favs.map(p => <ProductCard key={p.id} product={p} />)}</div>
      )}
    </div>
  );
}
