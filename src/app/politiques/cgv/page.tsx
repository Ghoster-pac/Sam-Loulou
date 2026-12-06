import type { Metadata } from "next";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Conditions Générales de Vente",
  description:
    "Conditions de vente Chez Loulou : produits, prix, paiement Mobile Money avec avance, livraison et retours en Côte d'Ivoire.",
  alternates: { canonical: "/politiques/cgv" },
};

export default function CGVPage() {
  return (
    <div className="container-shell section-pad max-w-4xl">
      <div className="eyebrow">Légal</div>
      <h1 className="title-display text-5xl mt-2 mb-8">Conditions Générales de Vente</h1>
      <div className="card-surface p-8 space-y-6 text-[var(--muted)] leading-8">
        <p><strong className="text-[var(--text)]">{site.legalName}</strong>, {site.address}, {site.city}, {site.country}. Contact: {site.email} / {site.whatsapp}.</p>
        <section><h2 className="text-xl font-semibold text-[var(--text)] mb-2">1. Produits</h2><p>Chez Loulou propose des chaussures, sacs et accessoires féminins. Les photos sont illustratives; de légères variations peuvent exister.</p></section>
        <section><h2 className="text-xl font-semibold text-[var(--text)] mb-2">2. Prix</h2><p>Les prix sont affichés en FCFA (XOF). Les promotions et codes promo sont applicables selon conditions en vigueur.</p></section>
        <section><h2 className="text-xl font-semibold text-[var(--text)] mb-2">3. Commande & paiement</h2><p>Paiement Mobile Money accepté: MTN, Moov, Orange. Une avance de <strong>{site.advancePaymentPercent}%</strong> est requise avant confirmation/traitement. Le solde est payable à la livraison/réception selon accord.</p></section>
        <section><h2 className="text-xl font-semibold text-[var(--text)] mb-2">4. Livraison</h2><p>Livraison à Abidjan et intérieur de Côte d&apos;Ivoire. Délais indicatifs: 24h, 48h, 72h selon zone. Livraison gratuite dès {site.freeShippingFrom.toLocaleString('fr-FR')} FCFA.</p></section>
        <section><h2 className="text-xl font-semibold text-[var(--text)] mb-2">5. Retours</h2><p>Voir la politique de retours et remboursements. Délai annoncé : {site.returnWindowDays} jours après réception.</p></section>
      </div>
    </div>
  );
}
