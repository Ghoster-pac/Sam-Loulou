import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${site.name} — ${site.tagline}`,
    short_name: site.name,
    description:
      "Boutique e-commerce féminine en Côte d'Ivoire : chaussures, sacs et accessoires. Élégance, luxe et mode à bas prix, livraison Abidjan et intérieur du pays.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#fffaf7",
    theme_color: "#7a1f3d",
    lang: "fr",
    dir: "ltr",
    categories: ["shopping", "lifestyle", "fashion"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      {
        name: "Catalogue",
        short_name: "Catalogue",
        description: "Parcourir toutes les nouveautés Chez Loulou",
        url: "/catalogue",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Mon panier",
        short_name: "Panier",
        description: "Finaliser ma commande",
        url: "/panier",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Nous contacter",
        short_name: "Contact",
        description: "WhatsApp, email et adresse de la boutique",
        url: "/contact",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
    ],
  };
}
