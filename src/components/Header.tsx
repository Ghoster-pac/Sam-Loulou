"use client";
import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/context/StoreContext";
import { useRouter } from "next/navigation";
import { useAdmin } from "@/lib/admin";
import { site } from "@/lib/site";
import { PromoBar } from "@/components/PromoBar";
import { NotificationBell } from "@/components/NotificationBell";

export function Header() {
  const { cartCount, wishlist, user } = useStore();
  const { isAdmin } = useAdmin();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const router = useRouter();
  const submit = (e: React.FormEvent) => { e.preventDefault(); if (q.trim()) { router.push(`/catalogue?q=${encodeURIComponent(q.trim())}`); setOpen(false); } };

  return (
    <header className="sticky top-0 z-50 bg-[#fffaf7]/92 backdrop-blur border-b border-[var(--line)]">
      <PromoBar />
      <div className="container-shell py-4 flex items-center justify-between gap-4">
        <button
          className="md:hidden text-2xl"
          onClick={() => setOpen(v=>!v)}
          aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
          aria-expanded={open}
          aria-controls="menu-mobile"
        >
          {open ? "✕" : "☰"}
        </button>
        <Link href="/" className="flex flex-col leading-none">
          <span className="title-display text-3xl sm:text-4xl font-semibold text-[var(--bordeaux)]">{site.name}</span>
          <span className="text-[10px] tracking-[.25em] uppercase text-[var(--muted)]">Boutique féminine</span>
        </Link>
        <nav aria-label="Navigation principale" className="hidden md:flex items-center gap-6 text-sm font-medium">
          <Link href="/catalogue" className="hover:text-[var(--rose-deep)]">Catalogue</Link>
          <Link href="/catalogue?promo=1" className="hover:text-[var(--rose-deep)]">Promotions</Link>
          <Link href="/a-propos" className="hover:text-[var(--rose-deep)]">La maison</Link>
          <Link href="/contact" className="hover:text-[var(--rose-deep)]">Contact</Link>
          {isAdmin && <Link href="/admin" className="hover:text-[var(--rose-deep)]">Administration</Link>}
        </nav>
        <div className="flex items-center gap-3 sm:gap-4">
          <form onSubmit={submit} role="search" aria-label="Rechercher dans la boutique" className="hidden lg:block">
            <input value={q} onChange={e=>setQ(e.target.value)} className="input !py-2 !px-4 w-56 text-sm" placeholder="Rechercher..." aria-label="Rechercher un article" />
          </form>
          <Link href="/favoris" className="relative text-sm font-medium" aria-label={`Favoris, ${wishlist.length} article(s)`}>♡<span className="sr-only">Favoris</span>{wishlist.length>0 && <span aria-hidden="true" className="absolute -top-2 -right-2 bg-[var(--rose-deep)] text-white text-[10px] w-5 h-5 rounded-full grid place-items-center">{wishlist.length}</span>}</Link>
          <NotificationBell />
          <Link href="/compte" className="text-sm font-medium">{user ? "Compte" : "Connexion"}</Link>
          <Link href="/panier" className="relative btn-primary !py-2 !px-4 text-sm" aria-label={`Panier, ${cartCount} article(s)`}>Panier {cartCount>0 && <span aria-hidden="true" className="ml-1 bg-white/20 rounded-full px-2 py-0.5 text-xs">{cartCount}</span>}</Link>
        </div>
      </div>
      {open && (
        <div id="menu-mobile" className="md:hidden border-t border-[var(--line)] bg-white px-4 py-4 space-y-3">
          <form onSubmit={submit} role="search" aria-label="Rechercher dans la boutique" className="py-1">
            <input value={q} onChange={e=>setQ(e.target.value)} className="input" placeholder="Rechercher un article..." aria-label="Rechercher un article" />
          </form>
          {[
            ["/catalogue","Catalogue"],
            ["/catalogue?promo=1","Promotions"],["/a-propos","La maison"],["/contact","Contact"],
            ["/guide-des-tailles","Guide des tailles"],["/faq","FAQ"],["/favoris","Favoris"],["/compte","Mon compte"],
            ...(isAdmin ? [["/admin","Administration"]] : [])
          ].map(([href,label]) => <Link key={href} href={href} onClick={()=>setOpen(false)} className="block py-2 border-b border-[var(--line)]">{label}</Link>)}
        </div>
      )}
    </header>
  );
}
