import type { Metadata } from "next";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Politique de confidentialité",
  description:
    "Comment Chez Loulou collecte, utilise et protège vos données personnelles pour vos commandes et la livraison en Côte d'Ivoire.",
  alternates: { canonical: "/politiques/confidentialite" },
};

export default function ConfidentialitePage() {
  return (
    <div className="container-shell section-pad max-w-4xl">
      <div className="eyebrow">Légal</div>
      <h1 className="title-display text-5xl mt-2 mb-8">Politique de confidentialité</h1>
      <div className="card-surface p-8 space-y-6 text-[var(--muted)] leading-8">
        <p>{site.legalName} collecte les informations nécessaires au traitement des commandes: nom, téléphone, adresse, email, historique d&apos;achat.</p>
        <section><h2 className="text-xl font-semibold text-[var(--text)] mb-2">Utilisation</h2><p>Traitement commandes, livraison, support client, prévention fraude, communications marketing uniquement avec consentement.</p></section>
        <section><h2 className="text-xl font-semibold text-[var(--text)] mb-2">Partage</h2><p>Les données peuvent être partagées avec les prestataires techniques nécessaires (paiement, hébergement, email, livraison) uniquement pour l&apos;exécution du service.</p></section>
        <section><h2 className="text-xl font-semibold text-[var(--text)] mb-2">Mesure d&apos;audience</h2><p>Nous enregistrons uniquement les pages consultées et la provenance de la visite, sans cookie publicitaire ni identifiant personnel. Ces statistiques agrégées servent à améliorer la boutique et ne sont accessibles qu&apos;à l&apos;équipe d&apos;administration.</p></section>
        <section><h2 className="text-xl font-semibold text-[var(--text)] mb-2">Vos droits</h2><p>Vous pouvez demander accès, rectification ou suppression via {site.email} ou WhatsApp {site.whatsapp}.</p></section>
      </div>
    </div>
  );
}
