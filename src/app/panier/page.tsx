"use client";
import Link from "next/link";
import { useStore } from "@/context/StoreContext";
import { formatPrice } from "@/data/catalog";
import { productImage } from "@/lib/images";
import { deliveryZones, shippingFor, site } from "@/lib/site";

export default function PanierPage() {
  const { cart, removeFromCart, updateQty, cartTotal } = useStore();
  // Aperçu : le tarif exact dépend de la commune choisie au checkout.
  const preview = shippingFor(cartTotal, deliveryZones[0].name, "Abidjan");
  const shipping = preview.fee;
  const total = cartTotal + shipping;
  return (
    <div className="container-shell section-pad">
      <div className="eyebrow">Panier</div>
      <h1 className="title-display text-5xl mt-2 mb-8">Votre panier</h1>
      {cart.length === 0 ? (
        <div className="card-surface p-10 text-center"><p className="text-[var(--muted)] mb-4">Votre panier est vide.</p><Link href="/catalogue" className="btn-primary">Découvrir les articles</Link></div>
      ) : (
        <div className="grid lg:grid-cols-[1fr_360px] gap-8">
          <div className="space-y-4">
            {cart.map(item => (
              <div key={`${item.product.id}-${item.size}-${item.color}`} className="card-surface p-4 flex gap-4 items-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={productImage(item.product.images[0])} alt={item.product.name} className="w-24 h-28 object-cover rounded-xl bg-[var(--bg-soft)]" decoding="async" />
                <div className="flex-1">
                  <div className="font-semibold">{item.product.name}</div>
                  <div className="text-sm text-[var(--muted)]">{item.color} / {item.size}</div>
                  <div className="text-[var(--bordeaux)] font-bold mt-1">{formatPrice(item.product.price)}</div>
                  <div className="mt-2 flex items-center gap-2">
                    <button className="px-3 py-1 border rounded-full" aria-label={`Diminuer la quantité de ${item.product.name}`} onClick={()=>updateQty(item.product.id,item.size,item.color,item.quantity-1)}>-</button>
                    <span aria-label={`Quantité : ${item.quantity}`}>{item.quantity}</span>
                    <button className="px-3 py-1 border rounded-full" aria-label={`Augmenter la quantité de ${item.product.name}`} onClick={()=>updateQty(item.product.id,item.size,item.color,item.quantity+1)}>+</button>
                    <button className="ml-3 text-sm text-red-600" onClick={()=>removeFromCart(item.product.id,item.size,item.color)}>Supprimer</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="card-surface p-6 h-fit">
            <h2 className="font-semibold text-xl mb-4">Résumé</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span>Sous-total</span><span>{formatPrice(cartTotal)}</span></div>
              <div className="flex justify-between"><span>Livraison</span><span>{shipping===0?"Offerte":`dès ${formatPrice(shipping)}`}</span></div>
              <div className="flex justify-between font-bold text-base pt-2 border-t border-[var(--line)]"><span>Total estimé</span><span>{formatPrice(total)}</span></div>
            </div>
            <Link href="/checkout" className="btn-primary w-full mt-6">Passer la commande</Link>
            <p className="text-xs text-[var(--muted)] mt-3">
              Livraison offerte dès {formatPrice(site.freeShippingFrom)}. Frais exacts calculés selon votre commune à l&apos;étape suivante.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
