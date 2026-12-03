import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/lib/site";
import { products } from "@/data/catalog";

export const metadata: Metadata = {
  title: "La maison Chez Loulou",
  description:
    "Découvrez Chez Loulou, la maison ivoirienne qui rend l'élégance accessible : chaussures, sacs et accessoires sélectionnés avec soin à Cocody, Abidjan.",
  alternates: { canonical: "/a-propos" },
};

const values = [
  {
    title: "L'élégance accessible",
    text: "Des pièces choisies pour leur allure, leur confort et leur qualité, à des prix pensés pour le quotidien des femmes ivoiriennes.",
    icon: "◆",
  },
  {
    title: "La sélection avant tout",
    text: "Chaque modèle est examiné : finitions, matière, tenue et style. Nous ne proposons que ce que nous porterions nous-mêmes.",
    icon: "✦",
  },
  {
    title: "Un service humain",
    text: "Conseil taille, aide au paiement Mobile Money, suivi de livraison : une vraie équipe vous accompagne avant et après l'achat.",
    icon: "♡",
  },
  {
    title: "La confiance",
    text: "Prix affichés, avance claire de 30 %, livraison suivie et retours encadrés. Aucune mauvaise surprise.",
    icon: "✓",
  },
];

export default function AboutPage() {
  const productCount = products.length || 80;

  return (
    <div className="pb-4">
      <section className="bg-[linear-gradient(135deg,#fff8f4_0%,#f4e6de_55%,#efe0d4_100%)]">
        <div className="container-shell grid items-center gap-10 py-14 md:grid-cols-[1.1fr_0.9fr] md:py-20">
          <div>
            <div className="eyebrow">Notre histoire</div>
            <h1 className="title-display mt-3 text-5xl text-[var(--bordeaux)] sm:text-6xl">
              Le luxe qui vous ressemble.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-8 text-[var(--muted)]">
              Chez Loulou est née d&apos;une conviction simple : l&apos;élégance ne devrait pas être
              un privilège. Depuis Cocody, nous réunissons chaussures, sacs et accessoires
              soigneusement sélectionnés pour accompagner les femmes dans leurs plus beaux jours —
              et dans les jours ordinaires aussi.
            </p>
            <p className="mt-4 max-w-xl text-base leading-8 text-[var(--muted)]">
              Notre promesse : la <strong>« {site.tagline} »</strong>. Un style affirmé, des
              matières agréables, un service attentionné et une livraison fiable partout en
              Côte d&apos;Ivoire.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/catalogue" className="btn-primary">Découvrir la collection</Link>
              <Link href="/contact" className="btn-secondary">Nous contacter</Link>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {[
              [`${productCount}+`, "pièces en ligne"],
              ["24-72h", "de livraison"],
              ["30%", "d'avance seulement"],
              ["24/7", "à votre écoute"],
            ].map(([value, label]) => (
              <div key={label} className="rounded-3xl border border-white/70 bg-white/80 p-6 shadow-sm">
                <p className="title-display text-4xl text-[var(--bordeaux)]">{value}</p>
                <p className="mt-2 text-sm text-[var(--muted)]">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-shell section-pad">
        <div className="max-w-2xl">
          <div className="eyebrow">Ce qui nous guide</div>
          <h2 className="title-display mt-2 text-4xl">Quatre engagements.</h2>
          <p className="mt-3 text-sm leading-7 text-[var(--muted)]">
            Derrière chaque commande, il y a une personne. Nous faisons en sorte que le style
            rime avec sérénité.
          </p>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {values.map((value) => (
            <article key={value.title} className="card-surface p-6">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-[var(--bg-soft)] text-lg text-[var(--bordeaux)]">
                {value.icon}
              </span>
              <h3 className="mt-4 text-xl font-semibold">{value.title}</h3>
              <p className="mt-2 text-sm leading-7 text-[var(--muted)]">{value.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="container-shell">
        <div className="grid gap-4 rounded-[2rem] bg-[var(--bg-soft)] p-6 sm:p-10 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <div className="eyebrow">Comment ça marche</div>
            <h2 className="title-display mt-2 text-3xl sm:text-4xl">Commander en toute simplicité.</h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {[
                ["01", "Choisissez", "Parcourez le catalogue, sélectionnez votre taille et votre couleur."],
                ["02", "Confirmez", "Renseignez votre commune, payez 30 % d'avance par Mobile Money."],
                ["03", "Recevez", "Nous préparons puis livrons votre commande en 24 à 72 h."],
              ].map(([step, title, text]) => (
                <div key={step}>
                  <p className="text-xs font-bold tracking-[.2em] text-[var(--rose-deep)]">{step}</p>
                  <p className="mt-2 font-semibold">{title}</p>
                  <p className="mt-1 text-sm leading-6 text-[var(--muted)]">{text}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-2xl bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-[.16em] text-[var(--muted)]">Une question ?</p>
            <p className="mt-2 text-lg font-semibold text-[var(--bordeaux)]">
              {site.whatsapp}
            </p>
            <p className="text-sm text-[var(--muted)]">{site.hours}</p>
            <Link href="/contact" className="btn-primary mt-4 block !py-2.5 text-center text-sm">
              Contacter la boutique
            </Link>
          </div>
        </div>
      </section>

      <section className="container-shell section-pad">
        <div className="mx-auto max-w-3xl text-center">
          <div className="eyebrow">La maison</div>
          <h2 className="title-display mt-2 text-4xl">Venez nous voir à Cocody.</h2>
          <p className="mt-3 text-sm leading-7 text-[var(--muted)]">
            {site.address}, {site.city}, {site.country}. Ouvert {site.hours.toLowerCase()}.
            Vous préférez commander à distance ? Le catalogue et WhatsApp sont disponibles à toute heure.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/catalogue" className="btn-primary">Voir les nouveautés</Link>
            <Link href="/contact" className="btn-secondary">Coordonnées & livraison</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
