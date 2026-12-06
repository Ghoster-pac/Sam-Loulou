import { Suspense } from "react";
import type { Metadata } from "next";
import CatalogueClient from "./CatalogueClient";

export const metadata: Metadata = {
  title: "Catalogue",
  description:
    "Découvrez chaussures, sacs et accessoires féminins Chez Loulou : sélection tendance à petits prix, livraison à Abidjan et partout en Côte d'Ivoire.",
  alternates: { canonical: "/catalogue" },
  openGraph: {
    type: "website",
    url: "/catalogue",
    title: "Catalogue | Chez Loulou",
    description:
      "Chaussures, sacs et accessoires féminins à petits prix. Livraison rapide à Abidjan et en Côte d'Ivoire.",
  },
};

export default function CataloguePage() {
  return <Suspense fallback={<div className="container-shell section-pad">Chargement du catalogue...</div>}><CatalogueClient /></Suspense>;
}
