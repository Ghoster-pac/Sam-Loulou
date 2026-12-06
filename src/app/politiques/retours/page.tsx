import type { Metadata } from "next";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Retours & remboursements",
  description:
    "Politique de retours et remboursements Chez Loulou : délai de 7 jours, conditions et procédure en Côte d'Ivoire.",
  alternates: { canonical: "/politiques/retours" },
};

export default function RetoursPage() {
  return (
    <div className="container-shell section-pad max-w-4xl">
      <div className="eyebrow">Légal</div>
      <h1 className="title-display text-5xl mt-2 mb-8">Retours & remboursements</h1>
      <div className="card-surface p-8 space-y-6 text-[var(--muted)] leading-8">
        <section><h2 className="text-xl font-semibold text-[var(--text)] mb-2">Délai de retour</h2><p>Les demandes de retour/remboursement sont acceptées dans un délai de <strong>{site.returnWindowDays} jours</strong> après réception. Merci de nous contacter sur WhatsApp avant tout retour.</p></section>
        <section><h2 className="text-xl font-semibold text-[var(--text)] mb-2">Conditions</h2><p>Article non porté, non abîmé, dans son emballage d&apos;origine, avec preuve d&apos;achat. Les frais de retour peuvent s&apos;appliquer selon le motif.</p></section>
        <section><h2 className="text-xl font-semibold text-[var(--text)] mb-2">Remboursement</h2><p>Après vérification, le remboursement est effectué via le même canal Mobile Money ou selon accord. Le délai de traitement dépend du prestataire.</p></section>
        <section><h2 className="text-xl font-semibold text-[var(--text)] mb-2">Contact</h2><p>WhatsApp: {site.whatsapp} / {site.whatsapp2} — Email: {site.email}</p></section>
      </div>
    </div>
  );
}
