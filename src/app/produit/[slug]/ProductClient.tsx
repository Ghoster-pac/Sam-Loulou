"use client";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import { formatPrice } from "@/data/catalog";
import { useProducts } from "@/context/ProductsContext";
import { useStore } from "@/context/StoreContext";
import { ProductCard } from "@/components/ProductCard";
import { supabase } from "@/lib/supabase";
import { productImage } from "@/lib/images";

type Review = {
  id: string;
  customer_name: string;
  rating: number;
  comment: string;
  photo_url: string | null;
  created_at: string;
  status: string;
};

function safePhoto(url?: string | null): string {
  if (!url) return "";
  return url.startsWith("http://") || url.startsWith("https://") || url.startsWith("/") ? url : "";
}

export default function ProductClient() {
  const params = useParams<{ slug: string }>();
  const { products } = useProducts();
  const product = products.find(p => p.slug === params.slug);
  const { addToCart, toggleWishlist, wishlist, user } = useStore();
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [qty, setQty] = useState(1);
  const [msg, setMsg] = useState("");
  const [reviews, setReviews] = useState<Review[]>([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [reviewMsg, setReviewMsg] = useState("");
  const [savingReview, setSavingReview] = useState(false);

  const productId = product?.id || "";

  useEffect(() => {
    if (!productId || !supabase) return;
    supabase
      .from("reviews")
      .select("id,customer_name,rating,comment,photo_url,created_at,status")
      .eq("product_id", productId)
      .eq("status", "Approuvé")
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (Array.isArray(data)) setReviews(data as Review[]);
      });
  }, [productId]);

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product || !user || !supabase || !comment.trim()) return;
    setSavingReview(true);
    setReviewMsg("");
    const { error } = await supabase.from("reviews").insert({
      id: `rev-${crypto.randomUUID()}`,
      product_id: product.id,
      product_name: product.name,
      user_id: user.id,
      customer_name: user.name,
      rating,
      comment: comment.trim(),
      photo_url: photoUrl.trim() || null,
      status: "En attente",
    });
    setSavingReview(false);
    if (error) {
      setReviewMsg(`Erreur: ${error.message}`);
      return;
    }
    setComment("");
    setPhotoUrl("");
    setReviewMsg("Merci ! Votre avis est en attente de vérification avant publication.");
  };

  if (!product) return <div className="container-shell section-pad"><h1 className="title-display text-4xl">Produit introuvable</h1><Link href="/catalogue" className="btn-primary mt-6">Retour au catalogue</Link></div>;

  const selectedSize = size || product.sizes[0];
  const selectedColor = color || product.colors[0];
  const liked = wishlist.includes(product.id);
  const outOfStock = product.stock <= 0;
  const maxQty = Math.max(1, product.stock);
  const safeQty = Math.min(qty, maxQty);
  const similar = products.filter(p => p.category === product.category && p.id !== product.id).slice(0, 4);
  const average = reviews.length ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0;

  return (
    <div className="container-shell section-pad">
      <div className="grid lg:grid-cols-2 gap-10">
        <div className="card-surface overflow-hidden bg-[var(--bg-soft)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={productImage(product.images?.[0])} alt={product.name} className="w-full h-full object-cover aspect-[4/5]" decoding="async" fetchPriority="high" />
        </div>
        <div>
          <div className="eyebrow">{product.category} • {product.subcategory}</div>
          <h1 className="title-display text-4xl sm:text-5xl mt-2">{product.name}</h1>
          <div className="mt-4 flex items-center gap-3">
            <span className="text-3xl font-bold text-[var(--bordeaux)]">{formatPrice(product.price)}</span>
            {product.oldPrice && <span className="text-lg text-[var(--muted)] line-through">{formatPrice(product.oldPrice)}</span>}
          </div>
          <div className="mt-2 text-sm text-[var(--muted)]">★ {product.rating} ({product.reviews} avis) • {outOfStock ? <strong className="text-[var(--bordeaux)]">Rupture de stock</strong> : `En stock (${product.stock})`} • {product.material}</div>
          <p className="mt-6 text-[var(--muted)] leading-8">{product.description}</p>

          <div className="mt-6">
            <div className="font-semibold mb-2">Couleur</div>
            <div className="flex flex-wrap gap-2">{product.colors.map(c => <button key={c} onClick={()=>setColor(c)} aria-pressed={selectedColor===c} className={`px-4 py-2 rounded-full border ${selectedColor===c?"bg-[var(--bordeaux)] text-white border-[var(--bordeaux)]":"border-[var(--line)]"}`}>{c}</button>)}</div>
          </div>
          <div className="mt-5">
            <div className="font-semibold mb-2">Taille / Pointure</div>
            <div className="flex flex-wrap gap-2">{product.sizes.map(s => <button key={s} onClick={()=>setSize(s)} aria-pressed={selectedSize===s} className={`px-4 py-2 rounded-full border ${selectedSize===s?"bg-[var(--bordeaux)] text-white border-[var(--bordeaux)]":"border-[var(--line)]"}`}>{s}</button>)}</div>
          </div>
          <div className="mt-5 flex items-center gap-3">
            <div className="font-semibold">Quantité</div>
            <div className="flex items-center border border-[var(--line)] rounded-full overflow-hidden">
              <button className="px-4 py-2 disabled:opacity-40" aria-label="Diminuer la quantité" disabled={outOfStock || safeQty <= 1} onClick={()=>setQty(q=>Math.max(1,q-1))}>-</button>
              <span className="px-4">{safeQty}</span>
              <button className="px-4 py-2 disabled:opacity-40" aria-label="Augmenter la quantité" disabled={outOfStock || safeQty >= maxQty} onClick={()=>setQty(q=>Math.min(maxQty,q+1))}>+</button>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <button className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed" disabled={outOfStock} onClick={()=>{addToCart(product,selectedSize,selectedColor,safeQty); setMsg("Ajouté au panier !");}}>{outOfStock ? "Rupture de stock" : "Ajouter au panier"}</button>
            {outOfStock ? (
              <span className="btn-secondary opacity-50 cursor-not-allowed" aria-disabled="true">Acheter maintenant</span>
            ) : (
              <Link href="/checkout" onClick={()=>addToCart(product,selectedSize,selectedColor,safeQty)} className="btn-secondary">Acheter maintenant</Link>
            )}
            <button className="btn-secondary" aria-pressed={liked} onClick={()=>toggleWishlist(product.id)}>{liked?"♥ Favori":"♡ Ajouter aux favoris"}</button>
          </div>
          {msg && <div className="mt-3 text-sm text-green-700" role="status" aria-live="polite">{msg}</div>}

          <div className="mt-8 grid sm:grid-cols-2 gap-4 text-sm">
            <div className="card-surface p-4"><div className="font-semibold">Livraison</div><div className="text-[var(--muted)] mt-1">24h à 72h en Côte d&apos;Ivoire. Frais calculés au checkout.</div></div>
            <div className="card-surface p-4"><div className="font-semibold">Paiement</div><div className="text-[var(--muted)] mt-1">Mobile Money : MTN, Moov et Orange Money.</div></div>
          </div>
        </div>
      </div>

      <section className="mt-16">
        <div className="flex flex-wrap justify-between items-end gap-4">
          <div>
            <div className="eyebrow">Avis vérifiés</div>
            <h2 className="title-display text-4xl mt-2">Ce qu&apos;en pensent nos clientes</h2>
          </div>
          {reviews.length > 0 && <div className="text-sm font-semibold text-[var(--bordeaux)]">★ {average.toFixed(1)} / 5 • {reviews.length} avis</div>}
        </div>

        {reviews.length === 0 ? (
          <p className="text-[var(--muted)] mt-6">Aucun avis publié pour le moment. Soyez la première à donner votre avis !</p>
        ) : (
          <div className="grid md:grid-cols-2 gap-4 mt-6">
            {reviews.map(r => (
              <div key={r.id} className="card-surface p-5">
                <div className="flex justify-between gap-3">
                  <div className="font-semibold">{r.customer_name}</div>
                  <div className="text-[var(--rose-deep)]">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</div>
                </div>
                <p className="text-sm text-[var(--muted)] mt-3 leading-6">{r.comment}</p>
                {safePhoto(r.photo_url) && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={safePhoto(r.photo_url)} alt="Photo envoyée par la cliente" className="mt-3 w-24 h-24 object-cover rounded-xl border border-[var(--line)]" />
                )}
                <div className="text-xs text-[var(--muted)] mt-3">{new Date(r.created_at).toLocaleDateString("fr-FR")}</div>
              </div>
            ))}
          </div>
        )}

        {user ? (
          <form onSubmit={submitReview} className="card-surface p-6 mt-6 max-w-2xl space-y-4">
            <h3 className="font-semibold text-lg">Donner mon avis</h3>
            <div className="flex items-center gap-2 text-sm">
              <span>Note :</span>
              {[1,2,3,4,5].map(n => (
                <button type="button" key={n} onClick={()=>setRating(n)} aria-label={`Donner ${n} étoile${n > 1 ? "s" : ""}`} aria-pressed={rating === n} className={`text-2xl ${rating >= n ? "text-[var(--rose-deep)]" : "text-[var(--line)]"}`}>★</button>
              ))}
            </div>
            <textarea className="input min-h-[100px]" aria-label="Votre avis sur ce produit" placeholder="Votre avis sur ce produit..." value={comment} onChange={e=>setComment(e.target.value)} required />
            <input className="input" aria-label="Lien photo facultatif" placeholder="Lien photo (facultatif)" value={photoUrl} onChange={e=>setPhotoUrl(e.target.value)} />
            <button className="btn-primary" disabled={savingReview}>{savingReview ? "Envoi..." : "Envoyer mon avis"}</button>
            {reviewMsg && <div className="text-sm text-green-700">{reviewMsg}</div>}
            <div className="text-xs text-[var(--muted)]">Votre avis sera publié après vérification par la boutique.</div>
          </form>
        ) : (
          <div className="card-surface p-6 mt-6 text-sm text-[var(--muted)]">
            <Link href="/compte" className="text-[var(--bordeaux)] font-semibold underline">Connectez-vous</Link> pour laisser un avis avec photo.
          </div>
        )}
      </section>

      <section className="mt-16">
        <div className="eyebrow">Complétez votre look</div>
        <h2 className="title-display text-4xl mt-2 mb-8">Articles similaires</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">{similar.map(p => <ProductCard key={p.id} product={p} />)}</div>
      </section>
    </div>
  );
}
