"use client";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import { formatPrice } from "@/data/catalog";
import { useProducts } from "@/context/ProductsContext";
import { useStore } from "@/context/StoreContext";
import { ProductCard } from "@/components/ProductCard";

export default function ProductClient() {
  const params = useParams<{ slug: string }>();
  const { products } = useProducts();
  const product = products.find(p => p.slug === params.slug);
  const { addToCart, toggleWishlist, wishlist } = useStore();
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [qty, setQty] = useState(1);
  const [msg, setMsg] = useState("");

  if (!product) return <div className="container-shell section-pad"><h1 className="title-display text-4xl">Produit introuvable</h1><Link href="/catalogue" className="btn-primary mt-6">Retour au catalogue</Link></div>;
  const selectedSize = size || product.sizes[0];
  const selectedColor = color || product.colors[0];
  const liked = wishlist.includes(product.id);
  const similar = products.filter(p => p.category === product.category && p.id !== product.id).slice(0, 4);

  return (
    <div className="container-shell section-pad">
      <div className="grid lg:grid-cols-2 gap-10">
        <div className="card-surface overflow-hidden bg-[var(--bg-soft)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={encodeURI(product.images?.[0] || "")} alt={product.name} className="w-full h-full object-cover aspect-[4/5]" />
        </div>
        <div>
          <div className="eyebrow">{product.category} • {product.subcategory}</div>
          <h1 className="title-display text-4xl sm:text-5xl mt-2">{product.name}</h1>
          <div className="mt-4 flex items-center gap-3">
            <span className="text-3xl font-bold text-[var(--bordeaux)]">{formatPrice(product.price)}</span>
            {product.oldPrice && <span className="text-lg text-[var(--muted)] line-through">{formatPrice(product.oldPrice)}</span>}
          </div>
          <div className="mt-2 text-sm text-[var(--muted)]">★ {product.rating} ({product.reviews} avis) • {product.stock > 0 ? `En stock (${product.stock})` : "Rupture de stock"} • {product.material}</div>
          <p className="mt-6 text-[var(--muted)] leading-8">{product.description}</p>

          <div className="mt-6">
            <div className="font-semibold mb-2">Couleur</div>
            <div className="flex flex-wrap gap-2">{product.colors.map(c => <button key={c} onClick={()=>setColor(c)} className={`px-4 py-2 rounded-full border ${selectedColor===c?"bg-[var(--bordeaux)] text-white border-[var(--bordeaux)]":"border-[var(--line)]"}`}>{c}</button>)}</div>
          </div>
          <div className="mt-5">
            <div className="font-semibold mb-2">Taille / Pointure</div>
            <div className="flex flex-wrap gap-2">{product.sizes.map(s => <button key={s} onClick={()=>setSize(s)} className={`px-4 py-2 rounded-full border ${selectedSize===s?"bg-[var(--bordeaux)] text-white border-[var(--bordeaux)]":"border-[var(--line)]"}`}>{s}</button>)}</div>
          </div>
          <div className="mt-5 flex items-center gap-3">
            <div className="font-semibold">Quantité</div>
            <div className="flex items-center border border-[var(--line)] rounded-full overflow-hidden">
              <button className="px-4 py-2" onClick={()=>setQty(q=>Math.max(1,q-1))}>-</button>
              <span className="px-4">{qty}</span>
              <button className="px-4 py-2" onClick={()=>setQty(q=>q+1)}>+</button>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <button className="btn-primary" onClick={()=>{addToCart(product,selectedSize,selectedColor,qty); setMsg("Ajouté au panier !");}}>Ajouter au panier</button>
            <Link href="/checkout" onClick={()=>addToCart(product,selectedSize,selectedColor,qty)} className="btn-secondary">Acheter maintenant</Link>
            <button className="btn-secondary" onClick={()=>toggleWishlist(product.id)}>{liked?"♥ Favori":"♡ Ajouter aux favoris"}</button>
          </div>
          {msg && <div className="mt-3 text-sm text-green-700">{msg}</div>}

          <div className="mt-8 grid sm:grid-cols-2 gap-4 text-sm">
            <div className="card-surface p-4"><div className="font-semibold">Livraison</div><div className="text-[var(--muted)] mt-1">24h à 72h en Côte d&apos;Ivoire. Frais calculés au checkout.</div></div>
            <div className="card-surface p-4"><div className="font-semibold">Paiement</div><div className="text-[var(--muted)] mt-1">Mobile Money (Orange, MTN, Wave), paiement sécurisé.</div></div>
          </div>
        </div>
      </div>

      <section className="mt-16">
        <div className="eyebrow">Complétez votre look</div>
        <h2 className="title-display text-4xl mt-2 mb-8">Articles similaires</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">{similar.map(p => <ProductCard key={p.id} product={p} />)}</div>
      </section>
    </div>
  );
}
