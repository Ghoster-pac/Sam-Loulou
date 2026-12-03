import type { Metadata } from "next";
import Link from "next/link";
import { site, deliveryZones } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact & service clientes",
  description:
    "Contactez Chez Loulou sur WhatsApp, par email ou passez nous voir à Cocody, Abidjan. Ouvert 24h/24, 7j/7. Paiement Mobile Money et livraison partout en Côte d'Ivoire.",
  alternates: { canonical: "/contact" },
};

function whatsapp(phone: string, message: string) {
  return `https://wa.me/225${phone.replace(/\D/g, "").replace(/^0/, "")}?text=${encodeURIComponent(message)}`;
}

const HOURS = site.hours;

export default function ContactPage() {
  const localBusiness = {
    "@context": "https://schema.org",
    "@type": "Store",
    name: site.name,
    image: `${site.url}/icons/icon-512.png`,
    url: `${site.url}/contact`,
    telephone: site.whatsapp,
    email: site.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: site.address,
      addressLocality: site.city,
      addressCountry: "CI",
    },
    openingHours: "Mo-Su 00:00-23:59",
    priceRange: "FCFA",
    sameAs: [whatsapp(site.whatsapp, "Bonjour Chez Loulou !")],
  };

  return (
    <div className="container-shell section-pad">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusiness) }}
      />

      <div className="max-w-3xl">
        <div className="eyebrow">Service clientes</div>
        <h1 className="title-display mt-2 text-5xl text-[var(--bordeaux)] sm:text-6xl">
          Parlons de votre look.
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-8 text-[var(--muted)]">
          Une question sur une taille, un délai de livraison ou votre paiement Mobile Money ?
          Notre équipe répond sur WhatsApp {HOURS}, à Abidjan et partout en Côte d&apos;Ivoire.
        </p>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <a
          href={whatsapp(site.whatsapp, "Bonjour Chez Loulou, j'ai une question.")}
          target="_blank"
          rel="noreferrer"
          className="card-surface p-5 transition hover:-translate-y-0.5 hover:shadow-lg"
        >
          <p className="text-xs font-semibold uppercase tracking-[.16em] text-[var(--muted)]">WhatsApp principal</p>
          <p className="mt-2 text-lg font-semibold text-[var(--bordeaux)]">{site.whatsapp}</p>
          <p className="mt-1 text-xs text-[var(--muted)]">Réponse rapide, {HOURS}</p>
        </a>
        <a
          href={whatsapp(site.whatsapp2, "Bonjour Chez Loulou, j'ai une question.")}
          target="_blank"
          rel="noreferrer"
          className="card-surface p-5 transition hover:-translate-y-0.5 hover:shadow-lg"
        >
          <p className="text-xs font-semibold uppercase tracking-[.16em] text-[var(--muted)]">WhatsApp secondaire</p>
          <p className="mt-2 text-lg font-semibold text-[var(--bordeaux)]">{site.whatsapp2}</p>
          <p className="mt-1 text-xs text-[var(--muted)]">Commandes et suivi de livraison</p>
        </a>
        <a href={`mailto:${site.email}`} className="card-surface p-5 transition hover:-translate-y-0.5 hover:shadow-lg">
          <p className="text-xs font-semibold uppercase tracking-[.16em] text-[var(--muted)]">Email</p>
          <p className="mt-2 break-all text-sm font-semibold text-[var(--bordeaux)]">{site.email}</p>
          <p className="mt-1 break-all text-xs text-[var(--muted)]">{site.email2}</p>
        </a>
        <div className="card-surface p-5">
          <p className="text-xs font-semibold uppercase tracking-[.16em] text-[var(--muted)]">Boutique</p>
          <p className="mt-2 text-lg font-semibold text-[var(--bordeaux)]">{site.address}, {site.city}</p>
          <p className="mt-1 text-xs text-[var(--muted)]">{site.country} • {HOURS}</p>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="card-surface p-6">
          <h2 className="text-2xl font-semibold">Paiement Mobile Money</h2>
          <p className="mt-2 text-sm leading-7 text-[var(--muted)]">
            Nous acceptons MTN Mobile Money, Moov Money et Orange Money. Une avance de{" "}
            <strong>{site.advancePaymentPercent}%</strong> confirme votre commande ; le reste est réglé à la livraison.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl bg-[var(--bg-soft)] p-4">
              <p className="text-xs uppercase tracking-wide text-[var(--muted)]">Numéro 1</p>
              <p className="mt-1 font-semibold">{site.mobileMoneyNumber1}</p>
            </div>
            <div className="rounded-2xl bg-[var(--bg-soft)] p-4">
              <p className="text-xs uppercase tracking-wide text-[var(--muted)]">Numéro 2</p>
              <p className="mt-1 font-semibold">{site.mobileMoneyNumber2}</p>
            </div>
          </div>
          <p className="mt-4 rounded-xl border border-[#ecdca8] bg-[#fff8e8] px-4 py-3 text-xs leading-6 text-[#6a5618]">
            Après validation de votre commande, vous êtes redirigée vers WhatsApp avec le récapitulatif
            et le montant exact de l&apos;avance. Ne payez qu&apos;aux numéros officiels ci-dessus.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a
              href={whatsapp(site.whatsapp, `Bonjour Chez Loulou, je souhaite payer une commande par Mobile Money.`)}
              target="_blank"
              rel="noreferrer"
              className="btn-primary"
            >
              Payer sur WhatsApp
            </a>
            <Link href="/faq" className="btn-secondary">Lire la FAQ</Link>
          </div>
        </section>

        <section className="card-surface p-6">
          <h2 className="text-2xl font-semibold">Livraison & communes</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Livraison offerte dès {new Intl.NumberFormat("fr-FR").format(site.freeShippingFrom)} FCFA.
          </p>
          <div className="mt-4 max-h-80 divide-y divide-[var(--line)] overflow-y-auto pr-1 text-sm">
            {deliveryZones.map((zone) => (
              <div key={zone.name} className="flex items-center justify-between gap-3 py-2.5">
                <span>{zone.name}</span>
                <span className="text-right text-xs text-[var(--muted)]">
                  {new Intl.NumberFormat("fr-FR").format(zone.fee)} FCFA • {zone.delay}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="mt-8 rounded-[2rem] bg-[var(--bordeaux)] px-6 py-10 text-center text-white sm:px-10">
        <p className="text-xs uppercase tracking-[.24em] text-white/70">Une hésitation ?</p>
        <h2 className="title-display mt-2 text-3xl sm:text-4xl">Nous vous conseillons avec plaisir.</h2>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-white/80">
          Taille, couleur, disponibilité, suivi de commande : écrivez-nous, nous répondons {HOURS.toLowerCase()}.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <a
            href={whatsapp(site.whatsapp, "Bonjour Chez Loulou, pouvez-vous me conseiller ?")}
            target="_blank"
            rel="noreferrer"
            className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-[var(--bordeaux)]"
          >
            Discuter sur WhatsApp
          </a>
          <Link href="/catalogue" className="rounded-full border border-white/40 px-6 py-3 text-sm font-semibold text-white">
            Voir le catalogue
          </Link>
        </div>
      </section>
    </div>
  );
}
