import { site } from "@/lib/site";

/**
 * Bandeau d'information ultra-compact. Les offres saisonnières sont gérées
 * par `SeasonShowcase` pour éviter d'afficher deux fois le même message.
 */
export function PromoBar() {
  return (
    <div className="bg-[var(--bordeaux)] px-4 py-1.5 text-center text-[11px] text-white sm:text-xs">
      <span>Livraison Abidjan/CI</span>
      <span aria-hidden="true"> • </span>
      <span>Mobile Money MTN/Moov/Orange</span>
      <span className="hidden sm:inline">
        <span aria-hidden="true"> • </span>
        Offerte dès {site.freeShippingFrom.toLocaleString("fr-FR")} FCFA
      </span>
      <span className="hidden md:inline">
        <span aria-hidden="true"> • </span>
        {site.hours}
      </span>
    </div>
  );
}
