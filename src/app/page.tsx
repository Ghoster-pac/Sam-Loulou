"use client";
import Link from "next/link";
import { formatPrice } from "@/data/catalog";
import { useProducts } from "@/context/ProductsContext";
import { ProductCard } from "@/components/ProductCard";
import { NewsletterForm } from "@/components/NewsletterForm";
import { SeasonShowcase } from "@/components/SeasonShowcase";
import { productImage } from "@/lib/images";

export default function Home() {
  const { products } = useProducts();
  const hero = products[0];
  const heroImg = productImage(hero?.images?.[0]);
  const shoeImg = productImage(products.find(p => p.category === "Chaussures")?.images?.[0]) || heroImg;
  const bagImg = productImage(products.find(p => p.category === "Sacs & Accessoires")?.images?.[0]) || heroImg;

  // Une seule sélection : nouveautés, promos puis tendances, sans doublon.
  const pool = [
    ...products.filter(p => p.isNew),
    ...products.filter(p => p.oldPrice),
    ...products.filter(p => p.isTrending),
  ];
  const selection = Array.from(new Map(pool.map(p => [p.id, p])).values()).slice(0, 8);
  const articleCount = products.length ? `${products.length}` : "80+";

  return (
    <div>
      <section className="relative overflow-hidden bg-[linear-gradient(135deg,#fff8f4_0%,#f4e6de_45%,#efe0d4_100%)]">
        <div className="container-shell grid md:grid-cols-2 gap-10 items-center py-14 md:py-20">
          <div>
            <div className="eyebrow">Nouvelle collection • Côte d&apos;Ivoire</div>
            <h1 className="title-display text-5xl sm:text-6xl lg:text-7xl mt-4 text-[var(--bordeaux)]">
              L&apos;élégance au féminin, <span className="text-[var(--rose-deep)]">à prix doux</span>.
            </h1>
            <p className="mt-5 text-lg text-[var(--muted)] max-w-xl leading-8">
              Chaussures, sacs et accessoires sélectionnés pour sublimer chaque moment. Luxe, style et mode accessibles, avec paiement Mobile Money en Côte d&apos;Ivoire.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/catalogue" className="btn-primary">Découvrir la boutique</Link>
              <Link href="/catalogue?promo=1" className="btn-secondary">Voir les promotions</Link>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[var(--muted)]">
              <span><strong className="text-[var(--bordeaux)]">{articleCount}</strong> articles en ligne</span>
              <span aria-hidden="true">•</span>
              <span>Livraison 24–72h</span>
              <span aria-hidden="true">•</span>
              <span>Paiement Mobile Money</span>
            </div>
          </div>
          <div className="relative">
            <div className="absolute -inset-4 bg-[#d8a7a0]/20 rounded-[2rem] rotate-2" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={heroImg} alt={`Sélection ${hero?.name || "Chez Loulou"}`} className="relative w-full aspect-[4/5] object-cover rounded-[2rem] shadow-2xl" loading="eager" fetchPriority="high" decoding="async" />
            <div className="absolute bottom-5 left-5 right-5 bg-white/90 backdrop-blur rounded-2xl p-4 border border-[var(--line)]">
              <div className="text-sm text-[var(--muted)]">Sélection du moment</div>
              <div className="font-semibold">{hero?.name || "Sélection Chez Loulou"}</div>
              <div className="text-[var(--bordeaux)] font-bold">{formatPrice(hero?.price || 0)}</div>
            </div>
          </div>
        </div>
      </section>

      <SeasonShowcase />

      <section className="container-shell section-pad">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div><div className="eyebrow">Collections</div><h2 className="title-display text-4xl sm:text-5xl mt-2">Trouvez votre style</h2></div>
          <Link href="/catalogue" className="btn-secondary">Tout voir</Link>
        </div>
        <div className="grid md:grid-cols-2 gap-6">
          {[{title:"Chaussures",desc:"Escarpins, sandales, baskets, mocassins",img:shoeImg,href:"/catalogue?cat=Chaussures"},{title:"Sacs & Accessoires",desc:"Sacs à main, bandoulières, cabas, pochettes",img:bagImg,href:"/catalogue?cat=Sacs+%26+Accessoires"}].map(c=>(
            <Link key={c.title} href={c.href} className="group relative rounded-[1.5rem] overflow-hidden min-h-[260px] md:min-h-[300px] block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.img} alt={c.title} className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.03] transition duration-500" loading="lazy" decoding="async" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#2b211d]/70 via-[#2b211d]/10 to-transparent" />
              <div className="absolute bottom-0 p-6 md:p-8 text-white">
                <div className="eyebrow !text-[#f0d8d2]">Collection</div>
                <h3 className="title-display text-3xl md:text-4xl mt-2">{c.title}</h3>
                <p className="mt-2 text-sm md:text-base text-white/85">{c.desc}</p>
                <span className="inline-block mt-3 border-b border-white/60 pb-1">Explorer</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {selection.length > 0 && (
        <section className="container-shell section-pad pt-0">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div><div className="eyebrow">Nouveautés & offres</div><h2 className="title-display text-4xl sm:text-5xl mt-2">La sélection du moment</h2></div>
            <Link href="/catalogue" className="btn-secondary">Voir le catalogue</Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">{selection.map(p => <ProductCard key={p.id} product={p} />)}</div>
        </section>
      )}

      <section className="container-shell pb-16">
        <div className="card-surface p-6 md:p-10 bg-[linear-gradient(135deg,#fff_0%,#f7efe8_100%)] grid md:grid-cols-2 gap-8 items-center">
          <div>
            <div className="eyebrow">Newsletter & Fidélité</div>
            <h2 className="title-display text-3xl md:text-4xl mt-2">Rejoignez l&apos;univers Chez LouLou</h2>
            <p className="mt-3 text-[var(--muted)] leading-7">Recevez les nouveautés et offres exclusives. Cumulez des points fidélité à chaque commande livrée et transformez-les en réductions.</p>
          </div>
          <NewsletterForm />
        </div>
      </section>
    </div>
  );
}
