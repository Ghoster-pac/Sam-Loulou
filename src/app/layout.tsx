import type { Metadata, Viewport } from "next";
import "./globals.css";
import { StoreProvider } from "@/context/StoreContext";
import { ProductsProvider } from "@/context/ProductsContext";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ChatWidget } from "@/components/ChatWidget";
import { Suspense } from "react";
import { SeasonBanner } from "@/components/SeasonBanner";
import { AnalyticsTracker } from "@/components/AnalyticsTracker";
import { site } from "@/lib/site";

const description =
  "Boutique e-commerce féminine en Côte d'Ivoire : chaussures, sacs et accessoires. Élégance, luxe et mode à bas prix, paiement Mobile Money et livraison à Abidjan et partout en Côte d'Ivoire.";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} | ${site.tagline}`,
    template: `%s | ${site.name}`,
  },
  description,
  applicationName: site.name,
  generator: "Next.js",
  keywords: [
    "Chez Loulou",
    "boutique femme Abidjan",
    "chaussures femme Côte d'Ivoire",
    "sacs à main Abidjan",
    "mode féminine Cocody",
    "Mobile Money",
    "livraison Abidjan",
  ],
  authors: [{ name: site.name, url: site.url }],
  creator: site.name,
  publisher: site.name,
  category: "shopping",
  alternates: { canonical: "/" },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    title: site.name,
    statusBarStyle: "default",
  },
  formatDetection: { telephone: true, address: true, email: true },
  openGraph: {
    type: "website",
    locale: "fr_CI",
    url: site.url,
    siteName: site.name,
    title: `${site.name} | ${site.tagline}`,
    description,
    images: [{ url: "/icons/icon-512.png", width: 512, height: 512, alt: site.name }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${site.name} | ${site.tagline}`,
    description,
    images: ["/icons/icon-512.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fffaf7" },
    { media: "(prefers-color-scheme: dark)", color: "#7a1f3d" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body className="antialiased">
        <a href="#contenu" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[100] focus:bg-white focus:px-4 focus:py-2 focus:rounded-lg focus:text-[var(--bordeaux)] focus:shadow-lg">
          Aller au contenu principal
        </a>
        <ProductsProvider>
          <StoreProvider>
            <SeasonBanner />
            <Header />
            <main id="contenu">{children}</main>
            <Footer />
            <ChatWidget />
            <Suspense fallback={null}>
              <AnalyticsTracker />
            </Suspense>
          </StoreProvider>
        </ProductsProvider>
      </body>
    </html>
  );
}
