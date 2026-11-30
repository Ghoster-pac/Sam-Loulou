import type { Metadata } from "next";
import "./globals.css";
import { StoreProvider } from "@/context/StoreContext";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ChatWidget } from "@/components/ChatWidget";

export const metadata: Metadata = {
  title: "Chez Loulou | Élégance, Luxe et Mode à Bas Prix",
  description: "Boutique e-commerce féminine en Côte d'Ivoire : chaussures, sacs et accessoires. Élégance, luxe et mode à bas prix.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body className="antialiased">
        <StoreProvider>
          <Header />
          <main>{children}</main>
          <Footer />
          <ChatWidget />
        </StoreProvider>
      </body>
    </html>
  );
}
