"use client";
import { useMemo, useState } from "react";
import { products, formatPrice } from "@/data/catalog";
import { useStore } from "@/context/StoreContext";

const tabs = ["Vue d'ensemble","Produits","Commandes","Clientes","Marketing","IA"] as const;

export default function AdminPage() {
  const { orders } = useStore();
  const [tab, setTab] = useState<typeof tabs[number]>("Vue d'ensemble");
  const stats = useMemo(() => {
    const revenue = orders.reduce((s,o)=>s+o.total,0);
    const stockAlerts = products.filter(p=>p.stock < 5).length;
    return { revenue, orders: orders.length, customers: new Set(orders.map(o=>o.id)).size || (orders.length?1:0), avg: orders.length?Math.round(revenue/orders.length):0, stockAlerts };
  }, [orders]);

  return (
    <div className="container-shell section-pad">
      <div className="flex flex-wrap justify-between gap-4 items-end mb-8">
        <div><div className="eyebrow">Administration</div><h1 className="title-display text-5xl mt-2">Tableau de bord Chez LouLou</h1><p className="text-[var(--muted)] mt-2">Gestion boutique, commandes, stocks, marketing et IA.</p></div>
        <div className="badge bg-[#fff0e8] text-[var(--bordeaux)]">Mode démo local</div>
      </div>
      <div className="flex flex-wrap gap-2 mb-6">
        {tabs.map(t => <button key={t} onClick={()=>setTab(t)} className={`px-4 py-2 rounded-full border text-sm ${tab===t?"bg-[var(--bordeaux)] text-white border-[var(--bordeaux)]":"border-[var(--line)] bg-white"}`}>{t}</button>)}
      </div>

      {tab === "Vue d'ensemble" && (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 xl:grid-cols-5 gap-4">
            {[["Chiffre d'affaires", formatPrice(stats.revenue)],["Commandes", String(stats.orders)],["Clientes", String(stats.customers)],["Panier moyen", formatPrice(stats.avg)],["Alertes stock", String(stats.stockAlerts)]].map(([k,v])=> (
              <div key={k} className="card-surface p-5"><div className="text-sm text-[var(--muted)]">{k}</div><div className="text-2xl font-bold mt-1">{v}</div></div>
            ))}
          </div>
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="card-surface p-6"><h2 className="font-semibold text-xl mb-4">Produits les plus vendus (démo)</h2><div className="space-y-3">{products.slice(0,5).map(p=><div key={p.id} className="flex justify-between text-sm border-b border-[var(--line)] pb-2"><span>{p.name}</span><span>{p.reviews} ventes</span></div>)}</div></div>
            <div className="card-surface p-6"><h2 className="font-semibold text-xl mb-4">Alertes</h2><div className="space-y-2 text-sm">{products.filter(p=>p.stock<5).slice(0,6).map(p=><div key={p.id} className="p-3 bg-[#fff8f5] rounded-xl border border-[var(--line)]">Stock faible: <strong>{p.name}</strong> ({p.stock})</div>)}{products.filter(p=>p.stock<5).length===0 && <div className="text-[var(--muted)]">Aucune alerte stock.</div>}</div></div>
          </div>
        </div>
      )}

      {tab === "Produits" && (
        <div className="card-surface p-6 overflow-auto">
          <div className="flex justify-between mb-4"><h2 className="font-semibold text-xl">Gestion des produits ({products.length})</h2><button className="btn-primary !py-2 !px-4 text-sm">+ Ajouter produit</button></div>
          <table className="w-full text-sm min-w-[700px]"><thead><tr className="text-left text-[var(--muted)] border-b border-[var(--line)]"><th className="py-2">Produit</th><th>Catégorie</th><th>Prix</th><th>Stock</th><th>Statut</th></tr></thead>
            <tbody>{products.slice(0,20).map(p=><tr key={p.id} className="border-b border-[var(--line)]"><td className="py-3 font-medium">{p.name}</td><td>{p.category}</td><td>{formatPrice(p.price)}</td><td>{p.stock}</td><td>{p.stock>0?"Actif":"Rupture"}</td></tr>)}</tbody>
          </table>
          <p className="text-xs text-[var(--muted)] mt-4">Affichage démo des 20 premiers produits. En production: CRUD complet, variantes, médias, publication programmée.</p>
        </div>
      )}

      {tab === "Commandes" && (
        <div className="card-surface p-6">
          <h2 className="font-semibold text-xl mb-4">Commandes</h2>
          {orders.length===0 ? <p className="text-[var(--muted)]">Aucune commande enregistrée dans cette session démo. Passez une commande depuis la boutique pour la voir ici.</p> : (
            <div className="space-y-3">{orders.map(o=><div key={o.id} className="border border-[var(--line)] rounded-xl p-4 flex justify-between gap-4"><div><div className="font-medium">{o.id}</div><div className="text-sm text-[var(--muted)]">{new Date(o.date).toLocaleString('fr-FR')} • {o.payment}</div></div><div className="text-right"><div className="font-bold">{formatPrice(o.total)}</div><div className="text-sm text-green-700">{o.status}</div></div></div>)}</div>
          )}
        </div>
      )}

      {tab === "Clientes" && (
        <div className="card-surface p-6">
          <h2 className="font-semibold text-xl mb-4">Clientes</h2>
          <p className="text-[var(--muted)]">Module prêt pour intégration: profils, historique, segmentation, fidélité, consentements marketing, réclamations. En démo locale, les comptes sont stockés dans le navigateur.</p>
        </div>
      )}

      {tab === "Marketing" && (
        <div className="grid md:grid-cols-2 gap-6">
          {["Bannières & collections","Codes promo","Newsletter & campagnes","Relance panier abandonné","Notifications push","Réseaux sociaux"].map(x=> (
            <div key={x} className="card-surface p-6"><h3 className="font-semibold text-lg">{x}</h3><p className="text-sm text-[var(--muted)] mt-2">Module à connecter aux services (Brevo/Resend, n8n, Meta, WhatsApp Business). Interface de gestion prête à étendre.</p><button className="btn-secondary mt-4 !py-2 !px-4 text-sm">Configurer</button></div>
          ))}
        </div>
      )}

      {tab === "IA" && (
        <div className="grid md:grid-cols-2 gap-6">
          <div className="card-surface p-6"><h3 className="font-semibold text-lg">Conseillère virtuelle</h3><p className="text-sm text-[var(--muted)] mt-2">Widget chat actif sur le storefront (démo locale). Production: connecter OpenAI API, catalogue embeddings, règles métier, escalade humaine.</p></div>
          <div className="card-surface p-6"><h3 className="font-semibold text-lg">Assistant admin</h3><p className="text-sm text-[var(--muted)] mt-2">Prévu: requêtes analytiques, propositions de promos, résumés ventes. Toute action sensible nécessite validation humaine.</p></div>
          <div className="card-surface p-6"><h3 className="font-semibold text-lg">Prévisions stock</h3><p className="text-sm text-[var(--muted)] mt-2">Prévu: analyse ventes, saisonnalité, alertes réapprovisionnement, recommandations par variante.</p></div>
          <div className="card-surface p-6"><h3 className="font-semibold text-lg">Recherche intelligente</h3><p className="text-sm text-[var(--muted)] mt-2">Prévu: recherche langage naturel et recherche par image avec Meilisearch + embeddings/vector DB.</p></div>
        </div>
      )}
    </div>
  );
}
