"use client";
import Link from "next/link";
import { site } from "@/lib/site";
import { useAdmin } from "@/lib/admin";

export function Footer() {
  const { isAdmin, loading } = useAdmin();
  const wa = `https://wa.me/225${site.whatsapp.replace(/^0/, "")}`;
  const wa2 = `https://wa.me/225${site.whatsapp2.replace(/^0/, "")}`;
  return (
    <footer className="bg-[#2b211d] text-[#f5ece6] mt-16">
      <div className="container-shell section-pad grid gap-10 md:grid-cols-4">
        <div>
          <div className="title-display text-4xl text-[#f0d8d2]">{site.name}</div>
          <p className="mt-4 text-sm text-[#d8cbc4] leading-7">{site.tagline}. Boutique féminine en Côte d&apos;Ivoire pour chaussures, sacs et accessoires tendance.</p>
          <p className="mt-3 text-xs text-[#c9bbb4]">{site.address}, {site.city} • {site.hours}</p>
        </div>
        <div>
          <h4 className="font-semibold mb-4">Boutique</h4>
          <div className="space-y-2 text-sm text-[#d8cbc4]">
            <Link href="/catalogue" className="block hover:text-white">Catalogue</Link>
            <Link href="/catalogue?cat=Chaussures" className="block hover:text-white">Chaussures</Link>
            <Link href="/catalogue?cat=Sacs+%26+Accessoires" className="block hover:text-white">Sacs & Accessoires</Link>
            <Link href="/catalogue?promo=1" className="block hover:text-white">Promotions</Link>
          </div>
        </div>
        <div>
          <h4 className="font-semibold mb-4">Aide</h4>
          <div className="space-y-2 text-sm text-[#d8cbc4]">
            <Link href="/compte" className="block hover:text-white">Mon compte</Link>
            <Link href="/faq" className="block hover:text-white">FAQ</Link>
            <Link href="/guide-des-tailles" className="block hover:text-white">Guide des tailles</Link>
            <Link href="/a-propos" className="block hover:text-white">La maison</Link>
            <Link href="/contact" className="block hover:text-white">Contact</Link>
            <Link href="/politiques/cgv" className="block hover:text-white">CGV</Link>
            <Link href="/politiques/confidentialite" className="block hover:text-white">Confidentialité</Link>
            <Link href="/politiques/retours" className="block hover:text-white">Retours & remboursements</Link>
          </div>
        </div>
        <div>
          <h4 className="font-semibold mb-4">Contact</h4>
          <div className="space-y-2 text-sm text-[#d8cbc4]">
            <a href={wa} className="block hover:text-white">WhatsApp: {site.whatsapp}</a>
            <a href={wa2} className="block hover:text-white">WhatsApp 2: {site.whatsapp2}</a>
            <a href={`mailto:${site.email}`} className="block hover:text-white">{site.email}</a>
            <a href={`mailto:${site.email2}`} className="block hover:text-white">{site.email2}</a>
            <p>{site.address}, {site.city}, {site.country}</p>
          </div>
        </div>
      </div>
      <div className="border-t border-[#4a3d38] py-5 text-center text-xs text-[#c9bbb4] px-4">
        © 2026 {site.legalName}. Tous droits réservés. • <Link href="/politiques/cgv" className="hover:text-white">CGV</Link> • <Link href="/politiques/confidentialite" className="hover:text-white">Confidentialité</Link> • <Link href="/politiques/retours" className="hover:text-white">Retours</Link>
        {!loading && isAdmin && (
          <>
            <span className="mx-2 text-[#6b5b53]">•</span>
            <Link href="/admin" className="text-[#a8978f] hover:text-white">Espace administration</Link>
          </>
        )}
      </div>
    </footer>
  );
}
