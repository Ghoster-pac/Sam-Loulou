"use client";
import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useStore } from "@/context/StoreContext";
import { formatPrice } from "@/data/catalog";
import { loyaltyTier, site } from "@/lib/site";
import { supabase } from "@/lib/supabase";
import { useNotifications } from "@/lib/use-notifications";
import { FeaturedCarousel } from "@/components/FeaturedCarousel";
import Link from "next/link";

type LoyaltyAccount = { points: number; lifetimePoints: number; updatedAt: string };
type LoyaltyTransaction = { id: string; points: number; reason: string; createdAt: string };

function CompteInner() {
  const { user, login, signup, logout, orders, refreshOrders } = useStore();
  const sp = useSearchParams();
  const router = useRouter();
  const newOrder = sp.get("order");
  const orderWarning = sp.get("warning") === "1";
  const resetRequested = sp.get("reset") === "1";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [mode, setMode] = useState<"login"|"signup">("login");
  const [err, setErr] = useState("");
  const [signedUp, setSignedUp] = useState(false);
  const confirmed = sp.get("confirmed") === "1";
  const [loyalty, setLoyalty] = useState<LoyaltyAccount | null>(null);
  const [loyaltyHistory, setLoyaltyHistory] = useState<LoyaltyTransaction[]>([]);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resetBusy, setResetBusy] = useState(false);
  const [resetError, setResetError] = useState("");
  const [resetMessage, setResetMessage] = useState("");
  const [requestBusy, setRequestBusy] = useState(false);
  const [requestMessage, setRequestMessage] = useState("");
  const [receiptBusy, setReceiptBusy] = useState("");
  const [receiptError, setReceiptError] = useState("");
  const {
    items: notifications,
    unread: unreadNotifications,
    enabled: notificationsEnabled,
    markRead,
    markAllRead,
  } = useNotifications();

  useEffect(() => { void refreshOrders(); }, [refreshOrders]);

  async function downloadReceipt(orderId: string) {
    if (!supabase) return;
    setReceiptError("");
    setReceiptBusy(orderId);
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) {
        setReceiptError("Reconnectez-vous pour télécharger votre reçu.");
        return;
      }
      const response = await fetch(`/api/orders/${encodeURIComponent(orderId)}/receipt`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (!response.ok) {
        setReceiptError("Le reçu n'est pas encore disponible. Réessayez dans un instant.");
        return;
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `recu-${orderId}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      setReceiptError("Téléchargement impossible pour le moment.");
    } finally {
      setReceiptBusy("");
    }
  }

  useEffect(() => {
    if (!supabase || !user) return;
    let cancelled = false;
    void Promise.all([
      supabase
        .from("loyalty_accounts")
        .select("points,lifetime_points,updated_at")
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("loyalty_transactions")
        .select("id,points,reason,created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(10),
    ]).then(([accountResult, historyResult]) => {
      if (cancelled) return;
      if (accountResult.data) {
        setLoyalty({
          points: Number(accountResult.data.points) || 0,
          lifetimePoints: Number(accountResult.data.lifetime_points) || 0,
          updatedAt: String(accountResult.data.updated_at || ""),
        });
      }
      setLoyaltyHistory((historyResult.data || []).map(t => ({
        id: String(t.id),
        points: Number(t.points) || 0,
        reason: String(t.reason || ""),
        createdAt: String(t.created_at || ""),
      })));
    });
    return () => { cancelled = true; };
  }, [user]);

  async function updatePassword(event: React.FormEvent) {
    event.preventDefault();
    setResetError("");
    setResetMessage("");
    if (newPassword.length < 6) {
      setResetError("Le nouveau mot de passe doit contenir au moins 6 caractères.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setResetError("Les deux mots de passe ne correspondent pas.");
      return;
    }
    if (!supabase) {
      setResetError("La réinitialisation n'est pas disponible pour le moment.");
      return;
    }
    setResetBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        setResetError("Lien expiré ou invalide. Demandez un nouvel email de réinitialisation.");
        return;
      }
      setResetMessage("Mot de passe mis à jour. Vous pouvez maintenant vous connecter.");
      setNewPassword("");
      setConfirmPassword("");
      router.replace("/compte");
    } finally {
      setResetBusy(false);
    }
  }

  async function requestPasswordReset() {
    setErr("");
    setRequestMessage("");
    if (!email.trim()) {
      setErr("Indiquez votre email pour recevoir le lien de réinitialisation.");
      return;
    }
    if (!supabase) {
      setErr("La réinitialisation n'est pas disponible pour le moment.");
      return;
    }
    setRequestBusy(true);
    try {
      const origin = typeof window !== "undefined" ? window.location.origin : "https://cheloulou2.vercel.app";
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${origin}/compte?reset=1`,
      });
      if (error) {
        setErr(error.message);
      } else {
        setRequestMessage("Si ce compte existe, un email de réinitialisation vient d'être envoyé.");
      }
    } finally {
      setRequestBusy(false);
    }
  }

  const resetPanel = (resetRequested || resetMessage) ? (
    <div className="card-surface p-6 space-y-4">
      <div>
        <div className="eyebrow">Sécurité du compte</div>
        <h2 className="title-display mt-1 text-3xl">Nouveau mot de passe</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Choisissez un mot de passe d&apos;au moins 6 caractères. Il remplacera votre ancien mot de passe.
        </p>
      </div>
      {resetMessage && (
        <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{resetMessage}</div>
      )}
      {resetError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{resetError}</div>
      )}
      <form onSubmit={updatePassword} className="space-y-3">
        <input
          className="input"
          type="password"
          placeholder="Nouveau mot de passe"
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
          minLength={6}
          required
        />
        <input
          className="input"
          type="password"
          placeholder="Confirmer le nouveau mot de passe"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          minLength={6}
          required
        />
        <button className="btn-primary w-full disabled:opacity-60" disabled={resetBusy}>
          {resetBusy ? "Mise à jour…" : "Mettre à jour mon mot de passe"}
        </button>
      </form>
      <button
        type="button"
        onClick={() => router.replace("/compte")}
        className="text-xs font-semibold text-[var(--bordeaux)] underline"
      >
        Retour à la connexion
      </button>
    </div>
  ) : null;

  if (!user) {
    if (resetPanel) {
      return (
        <div className="container-shell section-pad max-w-2xl">
          <div className="eyebrow">Espace cliente</div>
          <h1 className="title-display text-5xl mt-2 mb-6">Réinitialisation</h1>
          {resetPanel}
        </div>
      );
    }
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
          {requestMessage && <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{requestMessage}</div>}
          <button className="btn-primary w-full">{mode==="login"?"Se connecter":"Créer mon compte"}</button>
          <button
            type="button"
            onClick={() => void requestPasswordReset()}
            disabled={requestBusy}
            className="block w-full text-center text-xs font-semibold text-[var(--bordeaux)] underline disabled:opacity-60"
          >
            {requestBusy ? "Envoi du lien…" : "Mot de passe oublié ?"}
          </button>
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
      {resetPanel && <div className="mb-6">{resetPanel}</div>}
      {confirmed && <div className="mb-6 p-4 rounded-xl bg-green-50 border border-green-200 text-green-800">Email confirmé avec succès. Bienvenue chez Chez Loulou ✨</div>}
      {newOrder && (() => {
        const createdOrder = orders.find((order) => order.id === newOrder);
        const status = createdOrder?.status || "En attente d'avance";
        const awaitingAdvance = /attente/i.test(status) || /avance/i.test(status);
        return (
          <div className="mb-6 p-4 rounded-xl bg-[#fff8e8] border border-[#ecdca8] text-sm text-[#6a5618]">
            <div className="font-semibold">Commande {newOrder} enregistrée — statut : {status}.</div>
            <p className="mt-1">
              {awaitingAdvance
                ? `Pour lancer la préparation, réglez l'avance de ${site.advancePaymentPercent}% par Mobile Money puis envoyez la preuve sur WhatsApp. Le solde sera payable à la livraison.`
                : "Vous recevrez une notification à chaque étape de la commande."}
              {orderWarning ? " Notre équipe vérifie la disponibilité avant validation." : ""}
            </p>
            <div className="mt-2 font-medium">Numéros Mobile Money : {site.mobileMoneyNumber1} / {site.mobileMoneyNumber2}</div>
          </div>
        );
      })()}
      <section className="mb-8">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
          <div>
            <div className="eyebrow">Sélection</div>
            <h2 className="title-display text-3xl mt-1">Articles mis en avant</h2>
          </div>
          <Link href="/catalogue" className="text-sm font-semibold text-[var(--bordeaux)] underline">
            Voir tout le catalogue
          </Link>
        </div>
        <FeaturedCarousel />
      </section>
      <div className="grid md:grid-cols-3 gap-4 mb-8">
        {[
          ["Commandes", String(orders.length)],
          ["Fidélité", `${loyalty?.points || 0} pts`],
          ["Niveau", loyalty ? loyaltyTier(loyalty.lifetimePoints) : "Bronze"],
        ].map(([k,v])=> <div key={k} className="card-surface p-5"><div className="text-sm text-[var(--muted)]">{k}</div><div className="text-2xl font-bold mt-1">{v}</div></div>)}
      </div>
      <div className="card-surface p-6 mb-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="font-semibold text-xl">
            Mes notifications {unreadNotifications > 0 && <span className="ml-2 badge bg-[var(--rose-deep)] text-white">{unreadNotifications}</span>}
          </h2>
          {unreadNotifications > 0 && (
            <button type="button" onClick={() => void markAllRead()} className="text-xs font-semibold text-[var(--bordeaux)] underline">
              Tout marquer comme lu
            </button>
          )}
        </div>
        {!notificationsEnabled ? (
          <p className="text-sm text-[var(--muted)]">Les notifications seront disponibles dès la configuration de la base.</p>
        ) : notifications.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">Aucune notification pour le moment.</p>
        ) : (
          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            {notifications.slice(0, 12).map((item) => (
              <div
                key={item.id}
                className={`rounded-xl border border-[var(--line)] p-3 ${item.readAt ? "" : "bg-[#fdf4ef]"}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="text-sm font-semibold">{item.title}</p>
                  <span className="text-[10px] text-[var(--muted)]">
                    {new Date(item.createdAt).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}
                  </span>
                </div>
                {item.message && <p className="text-xs text-[var(--muted)] mt-1 leading-relaxed">{item.message}</p>}
                <div className="flex flex-wrap gap-3 mt-2">
                  {item.link && (
                    <Link
                      href={item.link}
                      onClick={() => { if (!item.readAt) void markRead(item.id); }}
                      className="text-xs font-semibold text-[var(--bordeaux)] underline"
                    >
                      Voir le détail
                    </Link>
                  )}
                  {item.type === "order_receipt" && item.orderId && (
                    <button
                      type="button"
                      onClick={() => void downloadReceipt(item.orderId as string)}
                      disabled={receiptBusy === item.orderId}
                      className="text-xs font-semibold text-[var(--bordeaux)] underline disabled:opacity-60"
                    >
                      {receiptBusy === item.orderId ? "Préparation…" : "Télécharger le reçu PDF"}
                    </button>
                  )}
                  {!item.readAt && (
                    <button type="button" onClick={() => void markRead(item.id)} className="text-xs text-[var(--muted)] underline">
                      Marquer comme lu
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        {receiptError && <p className="mt-3 text-xs text-red-600">{receiptError}</p>}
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
                  {/Avance reçue|En préparation|Expédiée|Livrée/.test(o.status) && (
                    <button
                      type="button"
                      onClick={() => void downloadReceipt(o.id)}
                      disabled={receiptBusy === o.id}
                      className="mt-3 text-xs font-semibold text-[var(--bordeaux)] underline disabled:opacity-60"
                    >
                      {receiptBusy === o.id ? "Préparation du reçu…" : "Télécharger mon reçu PDF"}
                    </button>
                  )}
                </div>
              );
            })}</div>
          )}
        </div>
        <div className="card-surface p-6">
          <h2 className="font-semibold text-xl mb-4">Services</h2>
          <div className="space-y-3 text-sm">
            <Link href="/favoris" className="block p-3 border border-[var(--line)] rounded-xl hover:bg-[var(--bg-soft)]">Mes favoris / Wishlist</Link>
            <Link href="/guide-des-tailles" className="block p-3 border border-[var(--line)] rounded-xl hover:bg-[var(--bg-soft)]">Guide des tailles</Link>
            <Link href="/politiques/retours" className="block p-3 border border-[var(--line)] rounded-xl hover:bg-[var(--bg-soft)]">Retours & remboursements</Link>
            <Link href="/contact" className="block p-3 border border-[var(--line)] rounded-xl hover:bg-[var(--bg-soft)]">Contacter la boutique</Link>
          </div>
        </div>
      </div>

      <div className="card-surface p-6 mt-6">
        <div className="eyebrow">Avantages clientes</div>
        <h2 className="font-semibold text-xl mt-2 mb-4">Mon programme fidélité</h2>
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="border border-[var(--line)] rounded-xl p-4">
            <div className="text-sm text-[var(--muted)]">Points disponibles</div>
            <div className="text-2xl font-bold text-[var(--bordeaux)] mt-1">{loyalty?.points || 0} pts</div>
          </div>
          <div className="border border-[var(--line)] rounded-xl p-4">
            <div className="text-sm text-[var(--muted)]">Points cumulés</div>
            <div className="text-2xl font-bold mt-1">{loyalty?.lifetimePoints || 0} pts</div>
          </div>
          <div className="border border-[var(--line)] rounded-xl p-4">
            <div className="text-sm text-[var(--muted)]">Niveau</div>
            <div className="text-2xl font-bold mt-1">{loyalty ? loyaltyTier(loyalty.lifetimePoints) : "Bronze"}</div>
          </div>
        </div>
        <p className="text-sm text-[var(--muted)] mt-4">
          Vous gagnez 1 point par tranche de 1 000 FCFA commandée. Utilisez vos points directement au moment du paiement.
        </p>
        <div className="grid sm:grid-cols-3 gap-4 mt-4">
          {site.loyaltyRewards.map(r => (
            <div key={r.points} className="bg-[var(--bg-soft)] rounded-xl p-4">
              <div className="font-semibold">{r.points} pts</div>
              <div className="text-sm text-[var(--muted)] mt-1">= {formatPrice(r.amount)} de réduction</div>
            </div>
          ))}
        </div>
        <h3 className="font-semibold mt-6 mb-3">Historique des points</h3>
        {loyaltyHistory.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">Aucun mouvement pour le moment. Vos premiers points apparaîtront après votre première commande.</p>
        ) : (
          <div className="space-y-2">
            {loyaltyHistory.map(t => (
              <div key={t.id} className="flex flex-wrap justify-between gap-3 border border-[var(--line)] rounded-xl p-3 text-sm">
                <div>
                  <div className="font-medium">{t.reason || "Mouvement fidélité"}</div>
                  <div className="text-xs text-[var(--muted)] mt-1">{new Date(t.createdAt).toLocaleDateString("fr-FR")}</div>
                </div>
                <div className={t.points >= 0 ? "text-green-700 font-semibold" : "text-red-600 font-semibold"}>
                  {t.points >= 0 ? "+" : ""}{t.points} pts
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ComptePage() {
  return <Suspense fallback={<div className="container-shell section-pad">Chargement...</div>}><CompteInner /></Suspense>;
}
