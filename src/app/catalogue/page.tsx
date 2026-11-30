import { Suspense } from "react";
import CatalogueClient from "./CatalogueClient";

export default function CataloguePage() {
  return <Suspense fallback={<div className="container-shell section-pad">Chargement du catalogue...</div>}><CatalogueClient /></Suspense>;
}
