"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Category, Product, formatPrice } from "@/data/catalog";
import { useProducts } from "@/context/ProductsContext";
import { useStore } from "@/context/StoreContext";
import { supabase } from "@/lib/supabase";
import { medusaAdminUrl } from "@/lib/medusa";
import { loyaltyTier, site } from "@/lib/site";

const tabs = ["Vue d'ensemble", "Produits", "Commandes", "Avis", "Fidélité", "Clientes", "Marketing", "IA"] as const;
const adminEmails = ["roxanneloulou37@gmail.com", "pacmanghoster@gmail.com"];
const orderStatuses = ["En attente d'avance", "Avance reçue", "En préparation", "Expédiée", "Livrée", "Annulée", "Retour demandé", "Remboursée"] as const;

type Draft = {
  id: string;
  name: string;
  category: Category;
  subcategory: string;
  price: string;
  oldPrice: string;
  stock: string;
  colors: string;
  sizes: string;
  occasion: string;
  material: string;
  description: string;
  image: string;
  isNew: boolean;
  isTrending: boolean;
  isFeatured: boolean;
  active: boolean;
};

type DisplayOrder = {
  id: string;
  date: string;
  total: number;
  advance: number;
  remaining: number;
  payment: string;
  status: string;
  customer: string;
  phone: string;
  email: string;
  commune: string;
  itemsCount: number;
  itemsSummary: string;
};

type AdminReview = {
  id: string;
  productId: string;
  customerName: string;
  rating: number;
  comment: string;
  photoUrl: string | null;
  status: string;
  createdAt: string;
};

type LoyaltyAccount = {
  userId: string;
  email: string;
  points: number;
  lifetimePoints: number;
  updatedAt: string;
};

function emptyDraft(): Draft {
  return {
    id: `prd-${Date.now()}`,
    name: "",
    category: "Chaussures",
    subcategory: "Escarpins",
    price: "",
    oldPrice: "",
    stock: "10",
    colors: "Noir",
    sizes: "36,37,38,39,40,41",
    occasion: "Quotidien",
    material: "Simili cuir",
    description: "",
    image: "",
    isNew: true,
    isTrending: false,
    isFeatured: false,
    active: true,
  };
}

function splitList(value: string): string[] {
  return value.split(",").map(v => v.trim()).filter(Boolean);
}
function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "produit";
}

export default function AdminPage() {
  const { products, allProducts, loading, source, error, saveProduct, archiveProduct, deleteProduct } = useProducts();
  const { user, orders, refreshOrders } = useStore();
  const medusaManaged = source === "medusa";
  const [tab, setTab] = useState<typeof tabs[number]>("Vue d'ensemble");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [productQuery, setProductQuery] = useState("");
  const [remoteOrders, setRemoteOrders] = useState<DisplayOrder[]>([]);
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [reviewStatus, setReviewStatus] = useState<"En attente" | "Approuvé" | "Rejeté" | "Tous">("En attente");
  const [loyaltyAccounts, setLoyaltyAccounts] = useState<LoyaltyAccount[]>([]);
  const [loyaltyAdjust, setLoyaltyAdjust] = useState<Record<string, string>>({});

  const canEdit = Boolean(user && adminEmails.includes(user.email.toLowerCase()));

  const loadOrders = useCallback(async () => {
    if (!supabase || !canEdit) return;
    const { data, error: fetchError } = await supabase
      .from("orders")
      .select("id,created_at,total,advance,remaining,payment_method,status,customer_name,customer_phone,customer_email,commune,items")
      .order("created_at", { ascending: false });
    if (fetchError) {
      setMsg(`Erreur chargement commandes: ${fetchError.message}`);
      return;
    }
    if (Array.isArray(data)) {
      setRemoteOrders(data.map(o => {
        const items = Array.isArray(o.items) ? o.items as Array<{ name?: string; qty?: number }> : [];
        return {
          id: String(o.id),
          date: String(o.created_at),
          total: Number(o.total) || 0,
          advance: Number(o.advance) || 0,
          remaining: Number(o.remaining) || 0,
          payment: String(o.payment_method || ""),
          status: String(o.status || ""),
          customer: String(o.customer_name || ""),
          phone: String(o.customer_phone || ""),
          email: String(o.customer_email || ""),
          commune: String(o.commune || ""),
          itemsCount: items.length,
          itemsSummary: items.slice(0, 3).map(i => `${i.name || "Article"} ×${i.qty || 1}`).join(", "),
        };
      }));
    }
  }, [canEdit]);

  useEffect(() => { void loadOrders(); }, [loadOrders]);

  const loadReviews = useCallback(async () => {
    if (!supabase || !canEdit) return;
    const { data, error: fetchError } = await supabase
      .from("reviews")
      .select("id,product_id,customer_name,rating,comment,photo_url,status,created_at")
      .order("created_at", { ascending: false });
    if (fetchError) {
      setMsg(`Erreur chargement avis: ${fetchError.message}`);
      return;
    }
    setReviews((data || []).map(r => ({
      id: String(r.id),
      productId: String(r.product_id),
      customerName: String(r.customer_name || "Cliente"),
      rating: Number(r.rating) || 0,
      comment: String(r.comment || ""),
      photoUrl: r.photo_url ? String(r.photo_url) : null,
      status: String(r.status || "En attente"),
      createdAt: String(r.created_at || ""),
    })));
  }, [canEdit]);

  const loadLoyalty = useCallback(async () => {
    if (!supabase || !canEdit) return;
    const { data, error: fetchError } = await supabase
      .from("loyalty_accounts")
      .select("user_id,points,lifetime_points,updated_at")
      .order("points", { ascending: false });
    if (fetchError) {
      setMsg(`Erreur chargement fidélité: ${fetchError.message}`);
      return;
    }
    const rows = data || [];
    const ids = rows.map(r => String(r.user_id));
    const emailById: Record<string, string> = {};
    if (ids.length) {
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id,email,full_name")
        .in("id", ids);
      (profiles || []).forEach(p => {
        emailById[String(p.id)] = String(p.email || p.full_name || "");
      });
    }
    setLoyaltyAccounts(rows.map(r => {
      const userId = String(r.user_id);
      return {
        userId,
        email: emailById[userId] || `Compte ${userId.slice(0, 8)}`,
        points: Number(r.points) || 0,
        lifetimePoints: Number(r.lifetime_points) || 0,
        updatedAt: String(r.updated_at || ""),
      };
    }));
  }, [canEdit]);

  useEffect(() => {
    void loadReviews();
    void loadLoyalty();
  }, [loadReviews, loadLoyalty]);

  const displayOrders: DisplayOrder[] = useMemo(() => {
    if (remoteOrders.length) return remoteOrders;
    return orders.map(o => ({
      id: o.id,
      date: o.date,
      total: o.total,
      advance: o.advance,
      remaining: o.remaining,
      payment: o.payment,
      status: o.status,
      customer: o.customer?.name || "Cliente",
      phone: o.customer?.phone || "",
      email: o.customer?.email || "",
      commune: o.customer?.commune || "",
      itemsCount: o.items?.length || 0,
      itemsSummary: (o.items || []).slice(0, 3).map(i => `${i.name} ×${i.qty}`).join(", "),
    }));
  }, [remoteOrders, orders]);

  const stats = useMemo(() => {
    const revenue = displayOrders.reduce((s, o) => s + o.total, 0);
    const customers = new Set(displayOrders.map(o => o.customer || o.id)).size;
    return {
      revenue,
      orders: displayOrders.length,
      customers,
      avg: displayOrders.length ? Math.round(revenue / displayOrders.length) : 0,
      stockAlerts: products.filter(p => p.stock < 5).length,
      pendingReviews: reviews.filter(r => r.status === "En attente").length,
    };
  }, [displayOrders, products, reviews]);

  const visibleProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    if (!q) return allProducts;
    return allProducts.filter(p =>
      [p.name, p.category, p.subcategory, p.material, ...p.colors].join(" ").toLowerCase().includes(q)
    );
  }, [allProducts, productQuery]);

  const filteredReviews = useMemo(() => {
    if (reviewStatus === "Tous") return reviews;
    return reviews.filter(r => r.status === reviewStatus);
  }, [reviews, reviewStatus]);

  const openEdit = (p: Product) => {
    setMsg("");
    setDraft({
      id: p.id,
      name: p.name,
      category: p.category,
      subcategory: p.subcategory,
      price: String(p.price),
      oldPrice: p.oldPrice ? String(p.oldPrice) : "",
      stock: String(p.stock),
      colors: p.colors.join(", "),
      sizes: p.sizes.join(", "),
      occasion: p.occasion.join(", "),
      material: p.material,
      description: p.description,
      image: p.images?.[0] || "",
      isNew: p.isNew,
      isTrending: p.isTrending,
      isFeatured: p.isFeatured,
      active: p.active !== false,
    });
  };

  const handleSave = async () => {
    if (!draft) return;
    if (!canEdit) { setMsg("Connectez-vous avec un compte administrateur pour modifier les produits."); return; }
    setBusy(true);
    setMsg("");
    const existing = allProducts.find(p => p.id === draft.id);
    const product: Product = {
      id: draft.id,
      slug: existing?.slug || `${slugify(draft.name)}-${draft.id.slice(-4)}`,
      name: draft.name,
      category: draft.category,
      subcategory: draft.subcategory,
      price: Number(draft.price) || 0,
      oldPrice: draft.oldPrice ? Number(draft.oldPrice) : null,
      currency: "XOF",
      rating: existing?.rating ?? 4.5,
      reviews: existing?.reviews ?? 0,
      stock: Number(draft.stock) || 0,
      colors: splitList(draft.colors),
      sizes: splitList(draft.sizes),
      occasion: splitList(draft.occasion),
      material: draft.material,
      description: draft.description,
      images: draft.image ? [draft.image] : existing?.images || [],
      isNew: draft.isNew,
      isTrending: draft.isTrending,
      isFeatured: draft.isFeatured,
      active: draft.active,
    };
    const result = await saveProduct(product);
    setBusy(false);
    if (result.error) { setMsg(`Erreur: ${result.error}`); return; }
    setMsg("Produit enregistré avec succès.");
    setDraft(null);
  };

  const handleArchive = async (p: Product) => {
    if (!canEdit) { setMsg("Connectez-vous avec un compte administrateur."); return; }
    const result = await archiveProduct(p.id, p.active === false);
    setMsg(result.error ? `Erreur: ${result.error}` : (p.active === false ? "Produit réactivé." : "Produit archivé."));
  };

  const handleDelete = async (p: Product) => {
    if (!canEdit) { setMsg("Connectez-vous avec un compte administrateur."); return; }
    if (!window.confirm(`Supprimer définitivement « ${p.name} » ?`)) return;
    const result = await deleteProduct(p.id);
    setMsg(result.error ? `Erreur: ${result.error}` : "Produit supprimé.");
  };

  const handleOrderStatus = async (id: string, status: string) => {
    if (!canEdit || !supabase) return;
    setBusy(true);
    const { error: updateError } = await supabase
      .from("orders")
      .update({ status })
      .eq("id", id);
    setBusy(false);
    if (updateError) {
      setMsg(`Erreur mise à jour statut: ${updateError.message}`);
      return;
    }
    setRemoteOrders(prev => prev.map(o => o.id === id ? { ...o, status } : o));
    void refreshOrders();
    setMsg("Statut de la commande mis à jour.");
  };

  const updateReview = async (id: string, status: "Approuvé" | "Rejeté") => {
    if (!canEdit || !supabase) return;
    setBusy(true);
    const { error: updateError } = await supabase
      .from("reviews")
      .update({ status })
      .eq("id", id);
    setBusy(false);
    if (updateError) {
      setMsg(`Erreur mise à jour avis: ${updateError.message}`);
      return;
    }
    setReviews(prev => prev.map(r => r.id === id ? { ...r, status } : r));
    setMsg(status === "Approuvé" ? "Avis publié sur la fiche produit." : "Avis rejeté.");
  };

  const deleteReview = async (id: string) => {
    if (!canEdit || !supabase || !window.confirm("Supprimer définitivement cet avis ?")) return;
    setBusy(true);
    const { error: deleteError } = await supabase.from("reviews").delete().eq("id", id);
    setBusy(false);
    if (deleteError) {
      setMsg(`Erreur suppression avis: ${deleteError.message}`);
      return;
    }
    setReviews(prev => prev.filter(r => r.id !== id));
    setMsg("Avis supprimé.");
  };

  const adjustPoints = async (userId: string) => {
    if (!canEdit || !supabase) return;
    const points = Number(loyaltyAdjust[userId]);
    if (!points) { setMsg("Saisissez un nombre de points (positif ou négatif)."); return; }
    setBusy(true);
    const { error: rpcError } = await supabase.rpc("adjust_loyalty_points", {
      p_user_id: userId,
      p_points: points,
      p_reason: "Ajustement admin",
    });
    setBusy(false);
    if (rpcError) {
      setMsg(`Erreur ajustement fidélité: ${rpcError.message}`);
      return;
    }
    setLoyaltyAdjust(prev => ({ ...prev, [userId]: "" }));
    setMsg(`${points > 0 ? `${points} points ajoutés` : `${Math.abs(points)} points retirés`}.`);
    void loadLoyalty();
  };

  return (
    <div className="container-shell section-pad">
      <div className="flex flex-wrap justify-between gap-4 items-end mb-8">
        <div>
          <div className="eyebrow">Administration</div>
          <h1 className="title-display text-5xl mt-2">Tableau de bord Chez Loulou</h1>
          <p className="text-[var(--muted)] mt-2">Gestion boutique, commandes, stocks, marketing et IA.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="badge bg-[#fff0e8] text-[var(--bordeaux)]">Source: {source === "medusa" ? "Medusa" : source === "supabase" ? "Supabase" : "Données locales"}</div>
          {source === "medusa" && medusaAdminUrl && (
            <a className="badge bg-[var(--bordeaux)] text-white" href={medusaAdminUrl} target="_blank" rel="noopener noreferrer">
              Ouvrir Medusa Admin ↗
            </a>
          )}
          {loading && <div className="badge bg-[#f3efe9] text-[var(--muted)]">Chargement...</div>}
        </div>
      </div>

      {error && <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>}
      {!canEdit && (
        <div className="mb-6 p-4 rounded-xl bg-[#fff8e8] border border-[#ecdca8] text-sm text-[#6a5618]">
          Connectez-vous avec <strong>roxanneloulou37@gmail.com</strong> ou <strong>pacmanghoster@gmail.com</strong> pour modifier les produits et voir toutes les commandes.
        </div>
      )}
      {msg && <div className="mb-6 p-4 rounded-xl bg-[#f6f2ee] border border-[var(--line)] text-sm">{msg}</div>}

      <div className="flex flex-wrap gap-2 mb-6">
        {tabs.map(t => <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-full border text-sm ${tab === t ? "bg-[var(--bordeaux)] text-white border-[var(--bordeaux)]" : "border-[var(--line)] bg-white"}`}>{t}</button>)}
      </div>

      {tab === "Vue d'ensemble" && (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 xl:grid-cols-6 gap-4">
            {[
              ["Chiffre d'affaires", formatPrice(stats.revenue)],
              ["Commandes", String(stats.orders)],
              ["Clientes", String(stats.customers)],
              ["Panier moyen", formatPrice(stats.avg)],
              ["Alertes stock", String(stats.stockAlerts)],
              ["Avis à modérer", String(stats.pendingReviews)],
            ].map(([k, v]) => (
              <div key={k} className="card-surface p-5"><div className="text-sm text-[var(--muted)]">{k}</div><div className="text-2xl font-bold mt-1">{v}</div></div>
            ))}
          </div>
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="card-surface p-6">
              <h2 className="font-semibold text-xl mb-4">Produits mis en avant</h2>
              <div className="space-y-3">{products.filter(p => p.isFeatured).slice(0, 5).map(p => <div key={p.id} className="flex justify-between text-sm border-b border-[var(--line)] pb-2"><span>{p.name}</span><span>{formatPrice(p.price)}</span></div>)}</div>
            </div>
            <div className="card-surface p-6">
              <h2 className="font-semibold text-xl mb-4">Alertes stock</h2>
              <div className="space-y-2 text-sm">
                {products.filter(p => p.stock < 5).slice(0, 6).map(p => <div key={p.id} className="p-3 bg-[#fff8f5] rounded-xl border border-[var(--line)]">Stock faible: <strong>{p.name}</strong> ({p.stock})</div>)}
                {products.filter(p => p.stock < 5).length === 0 && <div className="text-[var(--muted)]">Aucune alerte stock.</div>}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "Produits" && (
        <div className="space-y-6">
          {medusaManaged && (
            <div className="card-surface p-5 border-l-4 border-[var(--bordeaux)] text-sm">
              <p className="font-medium mb-1">Catalogue géré par Medusa</p>
              <p className="text-[var(--muted)]">
                Les produits sont administrés depuis Medusa Admin. Le CRUD intégré est désactivé pour éviter les conflits de synchronisation.
              </p>
              {medusaAdminUrl && (
                <a className="btn-primary !py-2 !px-4 text-sm inline-block mt-3" href={medusaAdminUrl} target="_blank" rel="noopener noreferrer">
                  Ouvrir Medusa Admin ↗
                </a>
              )}
            </div>
          )}
          {draft && !medusaManaged && (
            <div className="card-surface p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="font-semibold text-xl">{allProducts.some(p => p.id === draft.id) ? "Modifier le produit" : "Nouveau produit"}</h2>
                <button className="btn-secondary !py-2 !px-4 text-sm" onClick={() => setDraft(null)}>Fermer</button>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <label className="space-y-1"><span className="text-sm text-[var(--muted)]">Nom</span><input className="input" value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} /></label>
                <label className="space-y-1"><span className="text-sm text-[var(--muted)]">Catégorie</span><select className="input" value={draft.category} onChange={e => setDraft({ ...draft, category: e.target.value as Category })}><option>Chaussures</option><option>Sacs & Accessoires</option></select></label>
                <label className="space-y-1"><span className="text-sm text-[var(--muted)]">Sous-catégorie</span><input className="input" value={draft.subcategory} onChange={e => setDraft({ ...draft, subcategory: e.target.value })} /></label>
                <label className="space-y-1"><span className="text-sm text-[var(--muted)]">Matière</span><input className="input" value={draft.material} onChange={e => setDraft({ ...draft, material: e.target.value })} /></label>
                <label className="space-y-1"><span className="text-sm text-[var(--muted)]">Prix FCFA</span><input className="input" type="number" value={draft.price} onChange={e => setDraft({ ...draft, price: e.target.value })} /></label>
                <label className="space-y-1"><span className="text-sm text-[var(--muted)]">Ancien prix / promo</span><input className="input" type="number" value={draft.oldPrice} onChange={e => setDraft({ ...draft, oldPrice: e.target.value })} /></label>
                <label className="space-y-1"><span className="text-sm text-[var(--muted)]">Stock</span><input className="input" type="number" value={draft.stock} onChange={e => setDraft({ ...draft, stock: e.target.value })} /></label>
                <label className="space-y-1"><span className="text-sm text-[var(--muted)]">Image (chemin ou URL)</span><input className="input" value={draft.image} onChange={e => setDraft({ ...draft, image: e.target.value })} placeholder="/products/chaussures/..." /></label>
                <label className="space-y-1 md:col-span-2"><span className="text-sm text-[var(--muted)]">Couleurs (séparées par des virgules)</span><input className="input" value={draft.colors} onChange={e => setDraft({ ...draft, colors: e.target.value })} /></label>
                <label className="space-y-1 md:col-span-2"><span className="text-sm text-[var(--muted)]">Tailles / pointures</span><input className="input" value={draft.sizes} onChange={e => setDraft({ ...draft, sizes: e.target.value })} /></label>
                <label className="space-y-1 md:col-span-2"><span className="text-sm text-[var(--muted)]">Occasions</span><input className="input" value={draft.occasion} onChange={e => setDraft({ ...draft, occasion: e.target.value })} /></label>
                <label className="space-y-1 md:col-span-2"><span className="text-sm text-[var(--muted)]">Description</span><textarea className="input min-h-[100px]" value={draft.description} onChange={e => setDraft({ ...draft, description: e.target.value })} /></label>
              </div>
              <div className="flex flex-wrap gap-5 mt-4 text-sm">
                <label className="flex gap-2 items-center"><input type="checkbox" checked={draft.isNew} onChange={e => setDraft({ ...draft, isNew: e.target.checked })} /> Nouveau</label>
                <label className="flex gap-2 items-center"><input type="checkbox" checked={draft.isTrending} onChange={e => setDraft({ ...draft, isTrending: e.target.checked })} /> Tendance</label>
                <label className="flex gap-2 items-center"><input type="checkbox" checked={draft.isFeatured} onChange={e => setDraft({ ...draft, isFeatured: e.target.checked })} /> Mise en avant</label>
                <label className="flex gap-2 items-center"><input type="checkbox" checked={draft.active} onChange={e => setDraft({ ...draft, active: e.target.checked })} /> Actif</label>
              </div>
              <div className="mt-6">
                <button className="btn-primary" onClick={handleSave} disabled={busy}>{busy ? "Enregistrement..." : "Enregistrer le produit"}</button>
              </div>
            </div>
          )}

          <div className="card-surface p-6">
            <div className="flex flex-wrap justify-between gap-3 mb-4">
              <h2 className="font-semibold text-xl">Produits ({visibleProducts.length})</h2>
              <div className="flex gap-2">
                <input className="input w-56" placeholder="Rechercher..." value={productQuery} onChange={e => setProductQuery(e.target.value)} />
                {!medusaManaged && (
                  <button className="btn-primary !py-2 !px-4 text-sm" onClick={() => { setMsg(""); setDraft(emptyDraft()); }}>+ Ajouter produit</button>
                )}
              </div>
            </div>
            <div className="max-h-[560px] overflow-auto">
              <table className="w-full text-sm min-w-[820px]">
                <thead className="sticky top-0 bg-white"><tr className="text-left text-[var(--muted)] border-b border-[var(--line)]"><th className="py-2">Produit</th><th>Catégorie</th><th>Prix</th><th>Stock</th><th>Statut</th><th>Actions</th></tr></thead>
                <tbody>
                  {visibleProducts.map(p => (
                    <tr key={p.id} className="border-b border-[var(--line)]">
                      <td className="py-3 font-medium">{p.name}</td>
                      <td>{p.subcategory}</td>
                      <td>{formatPrice(p.price)}</td>
                      <td>{p.stock}</td>
                      <td>{p.active === false ? "Archivé" : (p.stock > 0 ? "Actif" : "Rupture")}</td>
                      <td className="space-y-1">
                        {medusaManaged ? (
                          medusaAdminUrl ? (
                            <a className="text-[var(--bordeaux)] hover:underline" href={medusaAdminUrl} target="_blank" rel="noopener noreferrer">Gérer dans Medusa ↗</a>
                          ) : (
                            <span className="text-[var(--muted)]">Géré via Medusa</span>
                          )
                        ) : (
                          <div className="flex gap-2">
                            <button className="text-[var(--bordeaux)] hover:underline" onClick={() => openEdit(p)}>Modifier</button>
                            <button className="text-[var(--muted)] hover:underline" onClick={() => handleArchive(p)}>{p.active === false ? "Réactiver" : "Archiver"}</button>
                            <button className="text-red-600 hover:underline" onClick={() => handleDelete(p)}>Supprimer</button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === "Commandes" && (
        <div className="card-surface p-6">
          <div className="flex flex-wrap justify-between gap-3 mb-4">
            <h2 className="font-semibold text-xl">Commandes ({displayOrders.length})</h2>
            <button className="btn-secondary !py-2 !px-4 text-sm" onClick={() => void loadOrders()}>Actualiser</button>
          </div>
          {displayOrders.length === 0 ? (
            <p className="text-[var(--muted)]">Aucune commande enregistrée. Passez une commande depuis la boutique pour la voir ici.</p>
          ) : (
            <div className="space-y-3">
              {displayOrders.map(o => (
                <div key={o.id} className="border border-[var(--line)] rounded-xl p-4">
                  <div className="flex flex-wrap justify-between gap-4">
                    <div>
                      <div className="font-medium">{o.id} • {o.customer}</div>
                      <div className="text-sm text-[var(--muted)]">{new Date(o.date).toLocaleString("fr-FR")} • {o.payment} • {o.commune}</div>
                      <div className="text-xs text-[var(--muted)] mt-1">
                        {[o.phone && `Tél: ${o.phone}`, o.email && `Email: ${o.email}`, `${o.itemsCount} article(s)`].filter(Boolean).join(" • ")}
                      </div>
                      {o.itemsSummary && <div className="text-xs text-[var(--muted)] mt-1">{o.itemsSummary}</div>}
                      <div className="text-xs text-[var(--muted)] mt-1">Avance {formatPrice(o.advance)} • Reste {formatPrice(o.remaining)}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold">{formatPrice(o.total)}</div>
                      {canEdit ? (
                        <select
                          className="input mt-2 !py-1 text-xs"
                          value={o.status}
                          onChange={e => void handleOrderStatus(o.id, e.target.value)}
                          disabled={busy}
                        >
                          {!(orderStatuses as readonly string[]).includes(o.status) && <option value={o.status}>{o.status}</option>}
                          {orderStatuses.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                      ) : (
                        <div className="text-sm text-green-700">{o.status}</div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "Avis" && (
        <div className="card-surface p-6">
          <div className="flex flex-wrap justify-between gap-3 mb-4">
            <h2 className="font-semibold text-xl">Avis clients ({filteredReviews.length})</h2>
            <div className="flex gap-2">
              <select
                className="input !py-2 text-sm"
                value={reviewStatus}
                onChange={e => setReviewStatus(e.target.value as typeof reviewStatus)}
              >
                <option value="En attente">En attente</option>
                <option value="Approuvé">Approuvés</option>
                <option value="Rejeté">Rejetés</option>
                <option value="Tous">Tous</option>
              </select>
              <button className="btn-secondary !py-2 !px-4 text-sm" onClick={() => void loadReviews()}>Actualiser</button>
            </div>
          </div>
          {filteredReviews.length === 0 ? (
            <p className="text-[var(--muted)]">Aucun avis dans cette catégorie.</p>
          ) : (
            <div className="space-y-3">
              {filteredReviews.map(r => {
                const photo = r.photoUrl && /^(https?:\/\/|\/)/.test(r.photoUrl) ? r.photoUrl : "";
                const productName = allProducts.find(p => p.id === r.productId)?.name || r.productId;
                return (
                  <div key={r.id} className="border border-[var(--line)] rounded-xl p-4">
                    <div className="flex flex-wrap justify-between gap-3">
                      <div>
                        <div className="font-medium">{r.customerName}</div>
                        <div className="text-xs text-[var(--muted)] mt-1">
                          {productName} • {new Date(r.createdAt).toLocaleDateString("fr-FR")}
                        </div>
                        <div className="text-[var(--rose-deep)] text-sm mt-1">
                          {"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}
                        </div>
                      </div>
                      <span className={`badge h-fit ${r.status === "Approuvé" ? "bg-green-50 text-green-700" : r.status === "Rejeté" ? "bg-red-50 text-red-700" : "bg-[#fff8e8] text-[#6a5618]"}`}>{r.status}</span>
                    </div>
                    <p className="text-sm text-[var(--muted)] mt-3 leading-6">{r.comment}</p>
                    {photo && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={photo} alt="Photo envoyée par la cliente" className="mt-3 w-24 h-24 object-cover rounded-xl border border-[var(--line)]" />
                    )}
                    <div className="flex flex-wrap gap-2 mt-4">
                      <button
                        className="btn-primary !py-2 !px-4 text-xs"
                        onClick={() => void updateReview(r.id, "Approuvé")}
                        disabled={busy || r.status === "Approuvé"}
                      >
                        Approuver
                      </button>
                      <button
                        className="btn-secondary !py-2 !px-4 text-xs"
                        onClick={() => void updateReview(r.id, "Rejeté")}
                        disabled={busy || r.status === "Rejeté"}
                      >
                        Rejeter
                      </button>
                      <button
                        className="text-red-600 hover:underline text-xs px-2"
                        onClick={() => void deleteReview(r.id)}
                        disabled={busy}
                      >
                        Supprimer
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === "Fidélité" && (
        <div className="space-y-6">
          <div className="card-surface p-6">
            <div className="eyebrow">Programme fidélité</div>
            <h2 className="font-semibold text-xl mt-2">Récompenses actives</h2>
            <p className="text-sm text-[var(--muted)] mt-2">
              1 point gagné par tranche de 1 000 FCFA commandée. Niveaux : Bronze, Argent, Or, Platine.
            </p>
            <div className="grid sm:grid-cols-3 gap-4 mt-4">
              {site.loyaltyRewards.map(r => (
                <div key={r.points} className="border border-[var(--line)] rounded-xl p-4">
                  <div className="text-2xl font-bold text-[var(--bordeaux)]">{r.points} pts</div>
                  <div className="text-sm text-[var(--muted)] mt-1">= {formatPrice(r.amount)} de réduction</div>
                </div>
              ))}
            </div>
          </div>

          <div className="card-surface p-6">
            <div className="flex flex-wrap justify-between gap-3 mb-4">
              <h2 className="font-semibold text-xl">Comptes clientes ({loyaltyAccounts.length})</h2>
              <button className="btn-secondary !py-2 !px-4 text-sm" onClick={() => void loadLoyalty()}>Actualiser</button>
            </div>
            {loyaltyAccounts.length === 0 ? (
              <p className="text-[var(--muted)]">Aucun compte fidélité pour le moment. Les points sont créés automatiquement après la première commande d&apos;une cliente connectée.</p>
            ) : (
              <div className="space-y-3">
                {loyaltyAccounts.map(a => (
                  <div key={a.userId} className="border border-[var(--line)] rounded-xl p-4 flex flex-wrap justify-between gap-4">
                    <div>
                      <div className="font-medium">{a.email}</div>
                      <div className="text-sm text-[var(--muted)] mt-1">
                        {a.points} pts disponibles • {a.lifetimePoints} pts cumulés • Niveau {loyaltyTier(a.lifetimePoints)}
                      </div>
                      <div className="text-xs text-[var(--muted)] mt-1">
                        Mis à jour le {new Date(a.updatedAt).toLocaleDateString("fr-FR")}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        className="input w-28 !py-1 text-xs"
                        type="number"
                        placeholder="+/- pts"
                        value={loyaltyAdjust[a.userId] || ""}
                        onChange={e => setLoyaltyAdjust(prev => ({ ...prev, [a.userId]: e.target.value }))}
                      />
                      <button
                        className="btn-secondary !py-2 !px-4 text-xs"
                        onClick={() => void adjustPoints(a.userId)}
                        disabled={busy}
                      >
                        Ajuster
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "Clientes" && (
        <div className="card-surface p-6">
          <h2 className="font-semibold text-xl mb-4">Clientes</h2>
          <p className="text-[var(--muted)]">Comptes gérés par Supabase Auth. Les clientes peuvent s’inscrire, se connecter, voir leurs commandes, leurs favoris et leur programme fidélité. Segmentation avancée et réclamations restent à connecter.</p>
        </div>
      )}

      {tab === "Marketing" && (
        <div className="grid md:grid-cols-2 gap-6">
          {["Bannières & collections", "Codes promo", "Newsletter & campagnes", "Relance panier abandonné", "Notifications push", "Réseaux sociaux"].map(x => (
            <div key={x} className="card-surface p-6"><h3 className="font-semibold text-lg">{x}</h3><p className="text-sm text-[var(--muted)] mt-2">Module à connecter aux services (Brevo, n8n, Meta, WhatsApp Business). Interface de gestion prête à étendre.</p><button className="btn-secondary mt-4 !py-2 !px-4 text-sm">Configurer</button></div>
          ))}
        </div>
      )}

      {tab === "IA" && (
        <div className="grid md:grid-cols-2 gap-6">
          <div className="card-surface p-6"><h3 className="font-semibold text-lg">Conseillère virtuelle</h3><p className="text-sm text-[var(--muted)] mt-2">Widget chat actif sur le storefront. Il utilise désormais le catalogue Supabase pour proposer des articles.</p></div>
          <div className="card-surface p-6"><h3 className="font-semibold text-lg">Assistant admin</h3><p className="text-sm text-[var(--muted)] mt-2">Prévu: requêtes analytiques, propositions de promos, résumés ventes. Validation humaine obligatoire.</p></div>
          <div className="card-surface p-6"><h3 className="font-semibold text-lg">Prévisions stock</h3><p className="text-sm text-[var(--muted)] mt-2">Prévu: analyse ventes, saisonnalité, alertes réapprovisionnement, recommandations par variante.</p></div>
          <div className="card-surface p-6"><h3 className="font-semibold text-lg">Recherche intelligente</h3><p className="text-sm text-[var(--muted)] mt-2">Recherche textuelle active; recherche sémantique et par image à brancher ensuite.</p></div>
        </div>
      )}
    </div>
  );
}
