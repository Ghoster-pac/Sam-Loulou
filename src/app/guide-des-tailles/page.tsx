import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Guide des tailles",
  description:
    "Trouvez la bonne taille chez Chez Loulou : correspondances pointures EU et centimètres pour les chaussures, dimensions conseillées pour les sacs et accessoires. Conseil personnalisé sur WhatsApp.",
  alternates: { canonical: "/guide-des-tailles" },
};

const shoes = [
  { eu: "36", cm: "22,5 – 23,0", note: "Pied fin" },
  { eu: "37", cm: "23,0 – 23,5", note: "Standard" },
  { eu: "38", cm: "23,5 – 24,0", note: "Standard" },
  { eu: "39", cm: "24,0 – 24,8", note: "Standard" },
  { eu: "40", cm: "24,8 – 25,4", note: "Pied large : +1" },
  { eu: "41", cm: "25,4 – 26,0", note: "Pied large : +1" },
  { eu: "42", cm: "26,0 – 26,7", note: "Pied large : +1" },
];

const bags = [
  ["Mini sac / pochette", "Jusqu'à 20 cm", "Essentiels : téléphone, portefeuille, rouge à lèvres"],
  ["Petit sac", "20 – 27 cm", "Quotidien léger : téléphone, portefeuille, clés, lunettes"],
  ["Sac moyen", "27 – 34 cm", "Travail ou sortie : ajoutez une pochette et un carnet"],
  ["Grand cabas", "35 cm et +", "Journée complète, ordinateur 13\", tenue de rechange"],
];

function whatsapp(message: string) {
  return `https://wa.me/225${site.whatsapp.replace(/\D/g, "").replace(/^0/, "")}?text=${encodeURIComponent(message)}`;
}

export default function SizeGuidePage() {
  return (
    <div className="container-shell section-pad">
      <div className="max-w-3xl">
        <div className="eyebrow">Conseils</div>
        <h1 className="title-display mt-2 text-5xl text-[var(--bordeaux)] sm:text-6xl">
          Guide des tailles.
        </h1>
        <p className="mt-4 text-base leading-8 text-[var(--muted)]">
          Une pointure qui hésite entre deux tailles ? Un sac dont vous voulez vérifier le format ?
          Voici nos repères. En cas de doute, notre équipe vous conseille sur WhatsApp avant l&apos;achat.
        </p>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {[
          ["Mesurez le soir", "Le pied gonfle légèrement dans la journée. Mesurez toujours en fin de journée."],
          ["Ajoutez 0,5 cm", "Pour le confort, ajoutez environ 5 mm à la longueur de votre pied."],
          ["Pied large ?", "Prenez une taille au-dessus si vous hésitez, surtout pour les modèles fermés."],
        ].map(([title, text]) => (
          <div key={title} className="card-surface p-5">
            <p className="font-semibold text-[var(--bordeaux)]">{title}</p>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{text}</p>
          </div>
        ))}
      </div>

      <section className="mt-8 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="card-surface overflow-hidden">
          <div className="border-b border-[var(--line)] p-5">
            <h2 className="text-2xl font-semibold">Chaussures femme</h2>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Correspondances indicatives entre pointure européenne et longueur de pied.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] text-sm">
              <thead className="bg-[var(--bg-soft)] text-left text-xs uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3">Pointure EU</th>
                  <th className="px-4 py-3">Pied (cm)</th>
                  <th className="px-4 py-3">Conseil</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {shoes.map((row) => (
                  <tr key={row.eu}>
                    <td className="px-4 py-3 font-semibold">{row.eu}</td>
                    <td className="px-4 py-3 text-[var(--muted)]">{row.cm}</td>
                    <td className="px-4 py-3 text-[var(--muted)]">{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card-surface p-5">
          <h2 className="text-2xl font-semibold">Comment mesurer votre pied</h2>
          <ol className="mt-3 space-y-3 text-sm leading-6 text-[var(--muted)]">
            <li><strong className="text-[var(--text)]">1.</strong> Posez une feuille sur le sol, contre un mur.</li>
            <li><strong className="text-[var(--text)]">2.</strong> Tenez-vous debout, talon contre le mur.</li>
            <li><strong className="text-[var(--text)]">3.</strong> Marquez le bout du pied le plus long.</li>
            <li><strong className="text-[var(--text)]">4.</strong> Mesurez la distance en centimètres.</li>
            <li><strong className="text-[var(--text)]">5.</strong> Reportez la mesure dans le tableau et ajoutez 0,5 cm.</li>
          </ol>
          <div className="mt-4 rounded-xl bg-[var(--bg-soft)] p-4 text-xs leading-6 text-[var(--muted)]">
            Les modèles à bout pointu ou à talon haut peuvent tailler légèrement petit. En cas de doute,
            écrivez-nous avec la photo du modèle : nous vous répondons rapidement.
          </div>
        </div>
      </section>

      <section className="mt-8 card-surface overflow-hidden">
        <div className="border-b border-[var(--line)] p-5">
          <h2 className="text-2xl font-semibold">Sacs & accessoires</h2>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Dimensions extérieures approximatives, hors anses. Les formats varient selon les modèles.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead className="bg-[var(--bg-soft)] text-left text-xs uppercase tracking-wide text-[var(--muted)]">
              <tr>
                <th className="px-4 py-3">Format</th>
                <th className="px-4 py-3">Largeur</th>
                <th className="px-4 py-3">Idéal pour</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {bags.map(([format, width, use]) => (
                <tr key={format}>
                  <td className="px-4 py-3 font-semibold">{format}</td>
                  <td className="px-4 py-3 text-[var(--muted)]">{width}</td>
                  <td className="px-4 py-3 text-[var(--muted)]">{use}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-8 rounded-[2rem] bg-[var(--bordeaux)] px-6 py-10 text-center text-white sm:px-10">
        <h2 className="title-display text-3xl sm:text-4xl">Toujours hésitante ?</h2>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-white/80">
          Envoyez-nous le modèle qui vous plaît et votre pointure habituelle. Nous vous conseillons
          gratuitement, {site.hours.toLowerCase()}.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <a
            href={whatsapp("Bonjour Chez Loulou, j'ai besoin d'un conseil de taille.")}
            target="_blank"
            rel="noreferrer"
            className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-[var(--bordeaux)]"
          >
            Demander conseil
          </a>
          <Link href="/catalogue" className="rounded-full border border-white/40 px-6 py-3 text-sm font-semibold text-white">
            Retour au catalogue
          </Link>
        </div>
      </section>
    </div>
  );
}
