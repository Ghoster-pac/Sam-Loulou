"use client";
import Link from "next/link";
import { formatPrice } from "@/data/catalog";
import { useProducts } from "@/context/ProductsContext";
import { ProductCard } from "@/components/ProductCard";
import { CampaignBanner } from "@/components/CampaignBanner";
import { imageSrc } from "@/lib/images";

export default function Home() {
  const { products } = useProducts();
  const nouveautes = products.filter(p => p.isNew).slice(0, 8);
  const tendances = products.filter(p => p.isTrending).slice(0, 8);
  const promos = products.filter(p => p.oldPrice).slice(0, 4);
  const hero = products[0];
  const heroImg = imageSrc(hero?.images?.[0]);
  const shoeImg = imageSrc(products.find(p=>p.category==="Chaussures")?.images?.[0]) || heroImg;
  const bagImg = imageSrc(products.find(p=>p.category==="Sacs & Accessoires")?.images?.[0]) || heroImg;

  return (
    <div>
      <section className="relative overflow-hidden bg-[linear-gradient(135deg,#fff8f4_0%,#f4e6de_45%,#efe0d4_100%)]">
        <div className="container-shell grid md:grid-cols-2 gap-10 items-center py-16 md:py-24">
          <div>
            <div className="eyebrow">Nouvelle collection • Côte d&apos;Ivoire</div>
            <h1 className="title-display text-5xl sm:text-6xl lg:text-7xl mt-4 text-[var(--bordeaux)]">
              L&apos;élégance au féminin, <span className="text-[var(--rose-deep)]">à prix doux</span>.
            </h1>
            <p className="mt-6 text-lg text-[var(--muted)] max-w-xl leading-8">
              Découvrez Chez Loulou : chaussures, sacs et accessoires sélectionnés pour sublimer chaque moment. Luxe, style et mode accessibles, avec paiement Mobile Money en Côte d&apos;Ivoire.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link href="/catalogue" className="btn-primary">Découvrir la boutique</Link>
              <Link href="/catalogue?promo=1" className="btn-secondary">Voir les promotions</Link>
            </div>
            <div className="mt-10 grid grid-cols-3 gap-4 max-w-lg">
              {[["88+","Articles"],["24-72h","Livraison CI"],["Mobile Money","Paiement facile"]].map(([a,b])=>(
                <div key={b} className="bg-white/70 border border-[var(--line)] rounded-2xl p-4">
                  <div className="font-bold text-lg text-[var(--bordeaux)]">{a}</div>
                  <div className="text-sm text-[var(--muted)]">{b}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="relative">
            <div className="absolute -inset-4 bg-[#d8a7a0]/20 rounded-[2rem] rotate-2" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={heroImg} alt="Chez LouLou collection" className="relative w-full aspect-[4/5] object-cover rounded-[2rem] shadow-2xl" />
            <div className="absolute bottom-5 left-5 right-5 bg-white/90 backdrop-blur rounded-2xl p-4 border border-[var(--line)]">
              <div className="text-sm text-[var(--muted)]">Sélection du moment</div>
              <div className="font-semibold">{hero?.name || "Sélection Chez Loulou"}</div>
              <div className="text-[var(--bordeaux)] font-bold">{formatPrice(hero?.price || 0)}</div>
            </div>
          </div>
        </div>
      </section>

      <CampaignBanner />

      <section className="container-shell py-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          ["Livraison rapide","Partout en Côte d'Ivoire"],
          ["Paiement Mobile Money","Orange, MTN, Wave"],
          ["Sélection tendance","Élégance & qualité"],
          ["Support réactif","WhatsApp & conseillère IA"],
        ].map(([t,d])=> (
          <div key={t} className="card-surface p-5"><div className="font-semibold">{t}</div><div className="text-sm text-[var(--muted)] mt-1">{d}</div></div>
        ))}
      </section>

      <section className="container-shell section-pad">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div><div className="eyebrow">Collections</div><h2 className="title-display text-4xl sm:text-5xl mt-2">Trouvez votre style</h2></div>
          <Link href="/catalogue" className="btn-secondary">Tout voir</Link>
        </div>
        <div className="grid md:grid-cols-2 gap-6">
          {[{title:"Chaussures",desc:"Escarpins, sandales, baskets, mocassins",img:shoeImg,href:"/catalogue?cat=Chaussures"},{title:"Sacs & Accessoires",desc:"Sacs à main, bandoulières, cabas, pochettes",img:bagImg,href:"/catalogue?cat=Sacs+%26+Accessoires"}].map(c=>(
            <Link key={c.title} href={c.href} className="group relative rounded-[1.5rem] overflow-hidden min-h-[340px] block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.img} alt={c.title} className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.03] transition duration-500" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#2b211d]/70 via-[#2b211d]/10 to-transparent" />
              <div className="absolute bottom-0 p-8 text-white">
                <div className="eyebrow !text-[#f0d8d2]">Collection</div>
                <h3 className="title-display text-4xl mt-2">{c.title}</h3>
                <p className="mt-2 text-white/85">{c.desc}</p>
                <span className="inline-block mt-4 border-b border-white/60 pb-1">Explorer</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="container-shell section-pad pt-0">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div><div className="eyebrow">Nouveautés</div><h2 className="title-display text-4xl sm:text-5xl mt-2">Les derniers arrivages</h2></div>
          <Link href="/catalogue?sort=new" className="btn-secondary">Voir plus</Link>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">{nouveautes.map(p => <ProductCard key={p.id} product={p} />)}</div>
      </section>

      <section className="bg-[var(--bg-soft)]">
        <div className="container-shell section-pad">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div><div className="eyebrow">Tendances</div><h2 className="title-display text-4xl sm:text-5xl mt-2">Les plus aimés</h2></div>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">{tendances.map(p => <ProductCard key={p.id} product={p} />)}</div>
        </div>
      </section>

      <section className="container-shell section-pad">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div><div className="eyebrow">Promotions</div><h2 className="title-display text-4xl sm:text-5xl mt-2">Offres du moment</h2></div>
          <Link href="/catalogue?promo=1" className="btn-secondary">Toutes les promos</Link>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">{promos.map(p => <ProductCard key={p.id} product={p} />)}</div>
      </section>

      <section className="container-shell pb-16">
        <div className="card-surface p-8 md:p-12 bg-[linear-gradient(135deg,#fff_0%,#f7efe8_100%)] grid md:grid-cols-2 gap-8 items-center">
          <div>
            <div className="eyebrow">Newsletter & Fidélité</div>
            <h2 className="title-display text-4xl mt-2">Rejoignez l&apos;univers Chez LouLou</h2>
            <p className="mt-4 text-[var(--muted)] leading-7">Recevez les nouveautés, offres exclusives et conseils mode. Programme fidélité bientôt disponible pour récompenser vos achats.</p>
          </div>
          <form className="flex flex-col sm:flex-row gap-3">
            <input className="input" placeholder="Votre adresse email" type="email" />
            <button type="button" className="btn-primary">S&apos;inscrire</button>
          </form>
        </div>
      </section>
    </div>
  );
}
