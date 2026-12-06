import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mon compte",
  robots: { index: false, follow: false, nocache: true },
  alternates: { canonical: "/compte" },
};

export default function CompteLayout({ children }: { children: React.ReactNode }) {
  return children;
}
