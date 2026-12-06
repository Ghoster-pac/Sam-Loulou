"use client";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useProducts } from "@/context/ProductsContext";
import { ProductCard } from "@/components/ProductCard";

export default function CatalogueClient() {
  const sp = useSearchParams();
  const { products } = useProducts();
  const paramsString = sp.toString();
  const [syncedParams, setSyncedParams] = useState(paramsString);
  const [q, setQ] = useState(sp.get("q") || "");
  const [cat, setCat] = useState(sp.get("cat") || "");
  const [sub, setSub] = useState("");
  const [color, setColor] = useState("");
  const [size, setSize] = useState("");
  const [occasion, setOccasion] = useState("");
  const [promo, setPromo] = useState(sp.get("promo") === "1");
  const [sort, setSort] = useState(sp.get("sort") || "featured");
  const [maxPrice, setMaxPrice] = useState(50000);

  // Les liens de recherche du header modifient l'URL : on resynchronise les
  // filtres pendant le rendu plutôt que dans un effet (évite un rendu en cascade).
  if (syncedParams !== paramsString) {
    setSyncedParams(paramsString);
    setQ(sp.get("q") || "");
    setCat(sp.get("cat") || "");
    setPromo(sp.get("promo") === "1");
    setSort(sp.get("sort") || "featured");
  }

  const allSubcategories = useMemo(() => Array.from(new Set(products.map(p => p.subcategory))), [products]);
  const allColors = useMemo(() => Array.from(new Set(products.flatMap(p => p.colors))), [products]);
  const allSizes = useMemo(() => Array.from(new Set(products.flatMap(p => p.sizes))), [products]);
  const allOccasions = useMemo(() => Array.from(new Set(products.flatMap(p => p.occasion))), [products]);

  const filtered = useMemo(() => {
    let list = [...products];
    if (q) { const s = q.toLowerCase(); list = list.filter(p => [p.name,p.category,p.subcategory,p.material,...p.colors,...p.occasion].join(" ").toLowerCase().includes(s)); }
    if (cat) list = list.filter(p => p.category === cat);
    if (sub) list = list.filter(p => p.subcategory === sub);
    if (color) list = list.filter(p => p.colors.includes(color));
    if (size) list = list.filter(p => p.sizes.includes(size));
    if (occasion) list = list.filter(p => p.occasion.includes(occasion));
    if (promo) list = list.filter(p => p.oldPrice);
    list = list.filter(p => p.price <= maxPrice);
    if (sort === "price-asc") list.sort((a,b)=>a.price-b.price);
    if (sort === "price-desc") list.sort((a,b)=>b.price-a.price);
    if (sort === "new") list.sort((a,b)=>Number(b.isNew)-Number(a.isNew));
    if (sort === "popular") list.sort((a,b)=>b.reviews-a.reviews);
    return list;
  }, [q,cat,sub,color,size,occasion,promo,sort,maxPrice,products]);

  return (
    <div className="container-shell section-pad">
      <div className="mb-8">
        <div className="eyebrow">Catalogue</div>
        <h1 className="title-display text-5xl mt-2">Tous les articles</h1>
        <p className="text-[var(--muted)] mt-3">Chaussures, sacs et accessoires pour femmes — élégance, luxe et mode à bas prix.</p>
      </div>
      <div className="grid lg:grid-cols-[280px_1fr] gap-8">
        <aside className="card-surface p-5 h-fit lg:sticky lg:top-28 space-y-4">
          <input className="input" aria-label="Rechercher un article" placeholder="Rechercher..." value={q} onChange={e=>setQ(e.target.value)} />
          <select className="input" aria-label="Catégorie" value={cat} onChange={e=>setCat(e.target.value)}><option value="">Toutes catégories</option><option>Chaussures</option><option>Sacs & Accessoires</option></select>
          <select className="input" aria-label="Sous-catégorie" value={sub} onChange={e=>setSub(e.target.value)}><option value="">Toutes sous-catégories</option>{allSubcategories.map(s=><option key={s}>{s}</option>)}</select>
          <select className="input" aria-label="Couleur" value={color} onChange={e=>setColor(e.target.value)}><option value="">Toutes couleurs</option>{allColors.map(s=><option key={s}>{s}</option>)}</select>
          <select className="input" aria-label="Taille" value={size} onChange={e=>setSize(e.target.value)}><option value="">Toutes tailles</option>{allSizes.map(s=><option key={s}>{s}</option>)}</select>
          <select className="input" aria-label="Occasion" value={occasion} onChange={e=>setOccasion(e.target.value)}><option value="">Toutes occasions</option>{allOccasions.map(s=><option key={s}>{s}</option>)}</select>
          <div>
            <label htmlFor="prix-max" className="text-sm text-[var(--muted)]">Prix max: {new Intl.NumberFormat('fr-FR').format(maxPrice)} FCFA</label>
            <input id="prix-max" type="range" min={5000} max={50000} step={1000} value={maxPrice} onChange={e=>setMaxPrice(Number(e.target.value))} className="w-full" />
          </div>
          <label className="flex gap-2 items-center text-sm"><input type="checkbox" checked={promo} onChange={e=>setPromo(e.target.checked)} /> Promotions uniquement</label>
          <select className="input" aria-label="Trier les résultats" value={sort} onChange={e=>setSort(e.target.value)}>
            <option value="featured">Mise en avant</option><option value="new">Nouveautés</option><option value="popular">Popularité</option><option value="price-asc">Prix croissant</option><option value="price-desc">Prix décroissant</option>
          </select>
          <button className="btn-secondary w-full" onClick={()=>{setQ("");setCat("");setSub("");setColor("");setSize("");setOccasion("");setPromo(false);setSort("featured");setMaxPrice(50000);}}>Réinitialiser</button>
        </aside>
        <div>
          <div className="mb-4 text-sm text-[var(--muted)]" role="status" aria-live="polite">{filtered.length} article(s) trouvé(s)</div>
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-6">
            {filtered.map(p => <ProductCard key={p.id} product={p} />)}
          </div>
          {filtered.length === 0 && <div className="card-surface p-10 text-center text-[var(--muted)]">Aucun article ne correspond à vos filtres.</div>}
        </div>
      </div>
    </div>
  );
}
