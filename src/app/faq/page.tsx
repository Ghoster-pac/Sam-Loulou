import type { Metadata } from "next";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Questions fréquentes",
  description:
    "Paiement Mobile Money, livraison à Abidjan, délais, retours et contact : toutes les réponses aux questions fréquentes de Chez Loulou.",
  alternates: { canonical: "/faq" },
};

const faqs = [
  ["Quels moyens de paiement acceptez-vous ?", `Nous acceptons MTN Mobile Money, Moov Money et Orange Money. Une avance de ${site.advancePaymentPercent}% est demandée pour confirmer la commande, le reste est payable à la livraison.`],
  ["Quels sont les délais de livraison ?", "24h, 48h ou 72h selon votre commune/zone à Abidjan et en Côte d'Ivoire."],
  ["Quels sont les frais de livraison ?", `Les frais varient selon la commune. La livraison est offerte dès ${site.freeShippingFrom.toLocaleString("fr-FR")} FCFA d'achat.`],
  ["Comment utiliser le code promo ?", "Entrez votre code au checkout pour bénéficier de la réduction. Les offres actives du moment sont affichées dans le bandeau en haut du site et directement sur la page de commande."],
  ["Puis-je retourner un article ?", `Oui, selon notre politique de retours. Délai indiqué : ${site.returnWindowDays} jours après réception. Contactez-nous sur WhatsApp.`],
  ["Comment vous contacter ?", `WhatsApp : ${site.whatsapp} / ${site.whatsapp2}. Email : ${site.email}. Adresse : ${site.address}, ${site.city}.`],
];

export default function FAQPage() {
  return (
    <div className="container-shell section-pad max-w-4xl">
      <div className="eyebrow">Aide</div>
      <h1 className="title-display text-5xl mt-2 mb-8">Questions fréquentes</h1>
      <div className="space-y-4">
        {faqs.map(([q, a]) => (
          <details key={q} className="card-surface p-6 group">
            <summary className="font-semibold cursor-pointer list-none flex justify-between gap-4"><span>{q}</span><span className="text-[var(--rose-deep)]">+</span></summary>
            <p className="mt-3 text-[var(--muted)] leading-7">{a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
