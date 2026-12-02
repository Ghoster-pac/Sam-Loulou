import type { Metadata } from "next";
import "./globals.css";
import { StoreProvider } from "@/context/StoreContext";
import { ProductsProvider } from "@/context/ProductsContext";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ChatWidget } from "@/components/ChatWidget";
import { SeasonBanner } from "@/components/SeasonBanner";

export const metadata: Metadata = {
  title: "Chez Loulou | Élégance, Luxe et Mode à Bas Prix",
  description: "Boutique e-commerce féminine en Côte d'Ivoire : chaussures, sacs et accessoires. Élégance, luxe et mode à bas prix.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body className="antialiased">
        <ProductsProvider>
          <StoreProvider>
            <SeasonBanner />
            <Header />
            <main>{children}</main>
            <Footer />
            <ChatWidget />
          </StoreProvider>
        </ProductsProvider>
      </body>
    </html>
  );
}
