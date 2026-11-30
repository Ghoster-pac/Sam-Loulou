"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Category, Product, formatPrice } from "@/data/catalog";
import { useProducts } from "@/context/ProductsContext";
import { useStore } from "@/context/StoreContext";
import { supabase } from "@/lib/supabase";

const tabs = ["Vue d'ensemble", "Produits", "Commandes", "Clientes", "Marketing", "IA"] as const;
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
  const [tab, setTab] = useState<typeof tabs[number]>("Vue d'ensemble");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [productQuery, setProductQuery] = useState("");
  const [remoteOrders, setRemoteOrders] = useState<DisplayOrder[]>([]);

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
    };
  }, [displayOrders, products]);

  const visibleProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    if (!q) return allProducts;
    return allProducts.filter(p =>
      [p.name, p.category, p.subcategory, p.material, ...p.colors].join(" ").toLowerCase().includes(q)
    );
  }, [allProducts, productQuery]);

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

  return (
    <div className="container-shell section-pad">
      <div className="flex flex-wrap justify-between gap-4 items-end mb-8">
        <div>
          <div className="eyebrow">Administration</div>
          <h1 className="title-display text-5xl mt-2">Tableau de bord Chez Loulou</h1>
          <p className="text-[var(--muted)] mt-2">Gestion boutique, commandes, stocks, marketing et IA.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="badge bg-[#fff0e8] text-[var(--bordeaux)]">Source: {source === "supabase" ? "Supabase" : "Données locales"}</div>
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
          <div className="grid sm:grid-cols-2 xl:grid-cols-5 gap-4">
            {[
              ["Chiffre d'affaires", formatPrice(stats.revenue)],
              ["Commandes", String(stats.orders)],
              ["Clientes", String(stats.customers)],
              ["Panier moyen", formatPrice(stats.avg)],
              ["Alertes stock", String(stats.stockAlerts)],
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
          {draft && (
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
                <button className="btn-primary !py-2 !px-4 text-sm" onClick={() => { setMsg(""); setDraft(emptyDraft()); }}>+ Ajouter produit</button>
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
                        <div className="flex gap-2">
                          <button className="text-[var(--bordeaux)] hover:underline" onClick={() => openEdit(p)}>Modifier</button>
                          <button className="text-[var(--muted)] hover:underline" onClick={() => handleArchive(p)}>{p.active === false ? "Réactiver" : "Archiver"}</button>
                          <button className="text-red-600 hover:underline" onClick={() => handleDelete(p)}>Supprimer</button>
                        </div>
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

      {tab === "Clientes" && (
        <div className="card-surface p-6">
          <h2 className="font-semibold text-xl mb-4">Clientes</h2>
          <p className="text-[var(--muted)]">Comptes gérés par Supabase Auth. Les clientes peuvent s’inscrire, se connecter, voir leurs commandes et leurs favoris. Segmentation, fidélité et réclamations restent à connecter.</p>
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
