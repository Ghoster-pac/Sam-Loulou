import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Favoris",
  robots: { index: false, follow: false, nocache: true },
  alternates: { canonical: "/favoris" },
};

export default function FavorisLayout({ children }: { children: React.ReactNode }) {
  return children;
}
