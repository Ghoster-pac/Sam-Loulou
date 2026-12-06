"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/context/StoreContext";
import { formatPrice } from "@/data/catalog";
import { site, deliveryZones, shippingFor } from "@/lib/site";
import { supabase } from "@/lib/supabase";

type SeasonPromo = { code: string; percent: number; name: string; kind?: string; emoji?: string };

export default function CheckoutPage() {
  const { cart, cartTotal, placeOrder, user } = useStore();
  const router = useRouter();
  const [payment, setPayment] = useState("MTN Mobile Money");
  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState(user?.email || "");
  const [city, setCity] = useState("Abidjan");
  const [commune, setCommune] = useState<string>(deliveryZones[0].name);
  const [address, setAddress] = useState("");
  const [promo, setPromo] = useState("");
  const [promoMsg, setPromoMsg] = useState("");
  const [pointsBalance, setPointsBalance] = useState(0);
  const [rewardPoints, setRewardPoints] = useState(0);
  const [seasonsPromos, setSeasonsPromos] = useState<SeasonPromo[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [orderError, setOrderError] = useState("");

  useEffect(() => {
    if (!supabase || !user) {
      const timer = window.setTimeout(() => setPointsBalance(0), 0);
      return () => window.clearTimeout(timer);
    }
    supabase
      .from("loyalty_accounts")
      .select("points")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => setPointsBalance(Number(data?.points) || 0));
  }, [user]);

  useEffect(() => {
    fetch("/api/seasons")
      .then((res) => res.json())
      .then((data: { promos?: SeasonPromo[] }) => {
        const promos = (data.promos || [])
          .filter((promo) => promo.code && (promo.percent || 0) > 0)
          .map((promo) => ({
            code: String(promo.code).toUpperCase(),
            percent: Number(promo.percent) || 0,
            name: String(promo.name || "Offre"),
            kind: promo.kind,
            emoji: promo.emoji,
          }));
        setSeasonsPromos(promos);
      })
      .catch(() => setSeasonsPromos([]));
  }, []);

  const { zone, fee: shipping } = shippingFor(cartTotal, commune, city);

  const promoPercent = useMemo(() => {
    const code = promo.trim().toUpperCase();
    if (!code) return 0;
    const found = seasonsPromos.find((candidate) => candidate.code === code);
    if (found) return found.percent;
    return code === site.promoLaunch.code.toUpperCase() ? site.promoLaunch.percent : 0;
  }, [promo, seasonsPromos]);

  const promoDiscount = Math.round(cartTotal * promoPercent / 100);
  const reward = site.loyaltyRewards.find(r => r.points === rewardPoints);
  const loyaltyDiscount = Math.min(reward?.amount || 0, cartTotal - promoDiscount);
  const discount = promoDiscount + loyaltyDiscount;
  const total = Math.max(0, cartTotal - discount + shipping);
  const advance = Math.round(total * site.advancePaymentPercent / 100);
  const remaining = total - advance;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setOrderError("");
    setSubmitting(true);
    try {
      const result = await placeOrder({
        payment,
        promoCode: promoPercent > 0 ? promo.trim().toUpperCase() : undefined,
        loyaltyPoints: rewardPoints,
        customer: { name, phone, email, city, commune, address },
      });
      if (!result.order) {
        setOrderError(result.error || "Impossible de finaliser la commande. Réessayez.");
        return;
      }
      const order = result.order;
      const msg = encodeURIComponent(`Bonjour Chez Loulou, j'ai passé la commande ${order.id}. Total: ${formatPrice(order.total)}. Avance ${site.advancePaymentPercent}%: ${formatPrice(order.advance)}. Paiement: ${order.payment}. Commune: ${commune}.`);
      window.open(`https://wa.me/225${site.whatsapp.replace(/^0/, "")}?text=${msg}`, "_blank");
      router.push(`/compte?order=${order.id}${result.warning ? "&warning=1" : ""}`);
    } finally {
      setSubmitting(false);
    }
  };

  if (!cart.length) return <div className="container-shell section-pad"><h1 className="title-display text-4xl">Checkout</h1><p className="mt-4 text-[var(--muted)]">Votre panier est vide.</p></div>;

  return (
    <div className="container-shell section-pad">
      <div className="eyebrow">Paiement sécurisé</div>
      <h1 className="title-display text-5xl mt-2 mb-8">Finaliser la commande</h1>
      <div className="grid lg:grid-cols-[1fr_400px] gap-8">
        <form onSubmit={submit} className="card-surface p-6 space-y-4">
          <h2 className="font-semibold text-xl">Informations de livraison</h2>
          <input className="input" aria-label="Nom complet" placeholder="Nom complet" value={name} onChange={e=>setName(e.target.value)} required />
          <input className="input" aria-label="Téléphone Mobile Money" placeholder="Téléphone Mobile Money" type="tel" inputMode="tel" value={phone} onChange={e=>setPhone(e.target.value)} required />
          <input className="input" aria-label="Email pour la confirmation" placeholder="Email pour la confirmation" type="email" value={email} onChange={e=>setEmail(e.target.value)} required />
          <div className="grid sm:grid-cols-2 gap-4">
            <input className="input" aria-label="Ville" placeholder="Ville" value={city} onChange={e=>setCity(e.target.value)} required />
            <select className="input" aria-label="Commune de livraison" value={commune} onChange={e=>setCommune(e.target.value)}>
              {deliveryZones.map(z => <option key={z.name} value={z.name}>{z.name} - {formatPrice(z.fee)} ({z.delay})</option>)}
            </select>
          </div>
          <input className="input" aria-label="Adresse ou point de repère" placeholder="Adresse / Point de repère" value={address} onChange={e=>setAddress(e.target.value)} required />

          <h2 className="font-semibold text-xl pt-4">Code promo</h2>
          <div className="flex gap-2">
            <input className="input" aria-label="Code promo" placeholder="Code promo" value={promo} onChange={e=>{setPromo(e.target.value);setPromoMsg("");}} />
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setPromoMsg(promoPercent ? `Code ${promo.trim().toUpperCase()} appliqué : -${promoPercent}%` : "Code invalide ou expiré")}
            >
              Appliquer
            </button>
          </div>
          {promoMsg && <div className={`text-sm ${promoPercent ? "text-green-700" : "text-red-600"}`}>{promoMsg}</div>}
          {seasonsPromos.length > 0 && (
            <p className="text-xs text-[var(--muted)]">
              Codes actifs : {seasonsPromos.map((promo) => `${promo.code} (-${promo.percent}%)`).join(" • ")}
            </p>
          )}

          <h2 className="font-semibold text-xl pt-4">Points fidélité</h2>
          {user ? (
            <div className="space-y-2">
              <div className="text-sm text-[var(--muted)]">Solde : {pointsBalance} points</div>
              <select className="input" aria-label="Points fidélité à utiliser" value={rewardPoints} onChange={e=>setRewardPoints(Number(e.target.value))}>
                <option value={0}>N&apos;utiliser aucun point</option>
                {site.loyaltyRewards.map(r => (
                  <option key={r.points} value={r.points} disabled={r.points > pointsBalance}>
                    {r.points} pts = -{formatPrice(r.amount)}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="text-sm text-[var(--muted)]">Connectez-vous pour utiliser vos points fidélité.</div>
          )}

          <h2 className="font-semibold text-xl pt-4">Moyen de paiement</h2>
          {["MTN Mobile Money","Moov Money","Orange Money"].map(m => (
            <label key={m} className={`flex items-center gap-3 p-4 border rounded-xl cursor-pointer ${payment===m?"border-[var(--rose-deep)] bg-[var(--bg-soft)]":"border-[var(--line)]"}`}>
              <input type="radio" name="payment" checked={payment===m} onChange={()=>setPayment(m)} /> <span>{m}</span>
            </label>
          ))}
          <div className="bg-[#fff8e8] border border-[#ecdca8] rounded-xl p-4 text-sm text-[#6a5618] space-y-1">
            <div><strong>Condition de paiement :</strong> payer d&apos;abord <strong>{site.advancePaymentPercent}% d&apos;avance</strong> ({formatPrice(advance)}) pour confirmer la commande. Le reste ({formatPrice(remaining)}) est payable à la livraison/réception.</div>
            <div>Numéros Mobile Money: {site.mobileMoneyNumber1} / {site.mobileMoneyNumber2}. Après confirmation, vous serez redirigé vers WhatsApp pour finaliser le paiement.</div>
          </div>
          {orderError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {orderError}
            </div>
          )}
          <button className="btn-primary w-full !py-4 disabled:opacity-60" disabled={submitting}>
            {submitting ? "Enregistrement en cours…" : `Confirmer la commande - Avance ${formatPrice(advance)}`}
          </button>
          <p className="text-xs text-[var(--muted)]">Les prix, le stock et le total sont vérifiés côté serveur avant l&apos;enregistrement.</p>
        </form>

        <div className="card-surface p-6 h-fit">
          <h2 className="font-semibold text-xl mb-4">Résumé</h2>
          <div className="space-y-3 text-sm">
            {cart.map(i => <div key={`${i.product.id}-${i.size}-${i.color}`} className="flex justify-between gap-4"><span>{i.product.name} × {i.quantity}</span><span>{formatPrice(i.product.price*i.quantity)}</span></div>)}
            <div className="border-t border-[var(--line)] pt-3 flex justify-between"><span>Sous-total</span><span>{formatPrice(cartTotal)}</span></div>
            <div className="flex justify-between"><span>Livraison ({zone.name}, {zone.delay})</span><span>{shipping===0?"Offerte":formatPrice(shipping)}</span></div>
            <div className="flex justify-between text-green-700"><span>Réduction {promoDiscount ? `(${promo.trim().toUpperCase()})` : ""}{loyaltyDiscount ? " (points fidélité)" : ""}</span><span>-{formatPrice(discount)}</span></div>
            <div className="flex justify-between font-bold text-base border-t border-[var(--line)] pt-3"><span>Total</span><span>{formatPrice(total)}</span></div>
            <div className="flex justify-between text-[var(--bordeaux)] font-semibold"><span>Avance {site.advancePaymentPercent}%</span><span>{formatPrice(advance)}</span></div>
            <div className="flex justify-between"><span>Reste à payer</span><span>{formatPrice(remaining)}</span></div>
          </div>
          <p className="text-xs text-[var(--muted)] mt-4">Livraison gratuite dès {formatPrice(site.freeShippingFrom)}. Délais: 24h, 48h, 72h selon zone.</p>
        </div>
      </div>
    </div>
  );
}
