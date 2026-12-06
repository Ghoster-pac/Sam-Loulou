import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Panier",
  robots: { index: false, follow: false, nocache: true },
  alternates: { canonical: "/panier" },
};

export default function PanierLayout({ children }: { children: React.ReactNode }) {
  return children;
}
