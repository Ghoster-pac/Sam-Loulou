import { Suspense } from "react";
import ProductClient from "./ProductClient";

export default function ProductPage() {
  return <Suspense fallback={<div className="container-shell section-pad">Chargement...</div>}><ProductClient /></Suspense>;
}
