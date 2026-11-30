"use client";
import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useStore } from "@/context/StoreContext";
import { formatPrice } from "@/data/catalog";
import Link from "next/link";

function CompteInner() {
  const { user, login, signup, logout, orders, refreshOrders } = useStore();
  const sp = useSearchParams();
  const newOrder = sp.get("order");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [mode, setMode] = useState<"login"|"signup">("login");
  const [err, setErr] = useState("");
  const [signedUp, setSignedUp] = useState(false);
  const confirmed = sp.get("confirmed") === "1";

  useEffect(() => { void refreshOrders(); }, [refreshOrders]);

  if (!user) {
    return (
      <div className="container-shell section-pad max-w-2xl">
        <div className="eyebrow">Espace cliente</div>
        <h1 className="title-display text-5xl mt-2 mb-6">Connexion / Inscription</h1>
        {confirmed && <div className="mb-4 p-4 rounded-xl bg-green-50 border border-green-200 text-green-800 text-sm">Votre email est confirmé. Connectez-vous pour accéder à votre espace cliente.</div>}
        {signedUp && <div className="mb-4 p-4 rounded-xl bg-[#fff8e8] border border-[#ecdca8] text-sm text-[#6a5618]">Un email de confirmation vous a été envoyé. Cliquez sur le lien dans l’email pour activer votre compte.</div>}
        <form className="card-surface p-6 space-y-4" onSubmit={async e=>{
          e.preventDefault();
          setErr("");
          setSignedUp(false);
          const r = mode === "login" ? await login(email, password) : await signup(email, password, name);
          if (r.error) setErr(r.error);
          else if (mode === "signup") setSignedUp(true);
        }}>
          <div className="flex gap-2">
            <button type="button" className={`px-4 py-2 rounded-full border ${mode==="login"?"bg-[var(--bordeaux)] text-white":""}`} onClick={()=>setMode("login")}>Connexion</button>
            <button type="button" className={`px-4 py-2 rounded-full border ${mode==="signup"?"bg-[var(--bordeaux)] text-white":""}`} onClick={()=>setMode("signup")}>Inscription</button>
          </div>
          {mode === "signup" && <input className="input" placeholder="Nom complet" value={name} onChange={e=>setName(e.target.value)} required />}
          <input className="input" placeholder="Email" type="email" value={email} onChange={e=>setEmail(e.target.value)} required />
          <input className="input" placeholder="Mot de passe" type="password" value={password} onChange={e=>setPassword(e.target.value)} required minLength={6} />
          {err && <div className="text-sm text-red-600">{err}</div>}
          <button className="btn-primary w-full">{mode==="login"?"Se connecter":"Créer mon compte"}</button>
        </form>
      </div>
    );
  }

  return (
    <div className="container-shell section-pad">
      <div className="flex flex-wrap justify-between gap-4 items-end mb-8">
        <div><div className="eyebrow">Mon compte</div><h1 className="title-display text-5xl mt-2">Bonjour, {user.name}</h1><p className="text-[var(--muted)]">{user.email}</p></div>
        <button onClick={async()=>{await logout();}} className="btn-secondary">Se déconnecter</button>
      </div>
      {confirmed && <div className="mb-6 p-4 rounded-xl bg-green-50 border border-green-200 text-green-800">Email confirmé avec succès. Bienvenue chez Chez Loulou ✨</div>}
      {newOrder && <div className="mb-6 p-4 rounded-xl bg-green-50 border border-green-200 text-green-800">Commande {newOrder} confirmée ! Vous recevrez une notification de suivi.</div>}
      <div className="grid md:grid-cols-3 gap-4 mb-8">
        {[["Commandes", String(orders.length)], ["Fidélité", "0 pts"], ["Statut", "Membre"]].map(([k,v])=> <div key={k} className="card-surface p-5"><div className="text-sm text-[var(--muted)]">{k}</div><div className="text-2xl font-bold mt-1">{v}</div></div>)}
      </div>
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card-surface p-6">
          <h2 className="font-semibold text-xl mb-4">Historique des commandes</h2>
          {orders.length===0 ? <p className="text-[var(--muted)]">Aucune commande pour le moment.</p> : (
            <div className="space-y-3">{orders.map(o => {
              const tone = /Livrée|Avance reçue|Expédiée/.test(o.status)
                ? "bg-green-50 text-green-700"
                : /Annulée|Remboursée|Retour/.test(o.status)
                  ? "bg-red-50 text-red-700"
                  : "bg-[#fff8e8] text-[#6a5618]";
              return (
                <div key={o.id} className="border border-[var(--line)] rounded-xl p-4">
                  <div className="flex justify-between font-medium"><span>{o.id}</span><span>{formatPrice(o.total)}</span></div>
                  <div className="text-sm text-[var(--muted)]">{new Date(o.date).toLocaleDateString('fr-FR')} • {o.payment}</div>
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <span className={`px-3 py-1 rounded-full text-xs ${tone}`}>{o.status}</span>
                    <span className="text-xs text-[var(--muted)]">{o.items?.length || 0} article(s)</span>
                  </div>
                  {o.items?.length > 0 && (
                    <div className="text-xs text-[var(--muted)] mt-2">{o.items.slice(0, 3).map(i => `${i.name} ×${i.qty}`).join(", ")}</div>
                  )}
                  <div className="text-xs text-[var(--muted)] mt-2">Avance {formatPrice(o.advance)} • Reste {formatPrice(o.remaining)}</div>
                </div>
              );
            })}</div>
          )}
        </div>
        <div className="card-surface p-6">
          <h2 className="font-semibold text-xl mb-4">Services</h2>
          <div className="space-y-3 text-sm">
            <Link href="/favoris" className="block p-3 border border-[var(--line)] rounded-xl hover:bg-[var(--bg-soft)]">Mes favoris / Wishlist</Link>
            <div className="p-3 border border-[var(--line)] rounded-xl">Adresses enregistrées (à configurer)</div>
            <div className="p-3 border border-[var(--line)] rounded-xl">Notifications & préférences marketing</div>
            <div className="p-3 border border-[var(--line)] rounded-xl">Retours & remboursements</div>
            <div className="p-3 border border-[var(--line)] rounded-xl">Programme fidélité — bientôt disponible</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ComptePage() {
  return <Suspense fallback={<div className="container-shell section-pad">Chargement...</div>}><CompteInner /></Suspense>;
}
