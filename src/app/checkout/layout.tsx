import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Finaliser la commande",
  robots: { index: false, follow: false, nocache: true },
  alternates: { canonical: "/checkout" },
};

export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
