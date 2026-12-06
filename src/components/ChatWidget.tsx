"use client";
import { useState } from "react";
import { formatPrice, Product } from "@/data/catalog";
import { useProducts } from "@/context/ProductsContext";
import { site } from "@/lib/site";

type Msg = { role: "user" | "assistant"; text: string };

function reply(input: string, products: Product[]): string {
  const q = input.toLowerCase();
  const matches = products.filter(p => q.split(/\s+/).some(w => w.length > 2 && (p.name.toLowerCase().includes(w) || p.category.toLowerCase().includes(w) || p.subcategory.toLowerCase().includes(w) || p.colors.join(" ").toLowerCase().includes(w)))).slice(0,3);
  if (q.includes("livraison")) return `Nous livrons à Abidjan et en Côte d'Ivoire. Délais : 24h, 48h ou 72h selon la commune/zone. Frais selon la commune, livraison offerte dès ${site.freeShippingFrom.toLocaleString("fr-FR")} FCFA. Souhaitez-vous voir nos nouveautés ?`;
  if (q.includes("paiement") || q.includes("mobile money") || q.includes("orange") || q.includes("mtn") || q.includes("moov")) return `Nous acceptons MTN Mobile Money, Moov Money et Orange Money. Une avance de ${site.advancePaymentPercent}% est demandée pour confirmer la commande, le reste est payable à la livraison/réception.`;
  if (q.includes("retour") || q.includes("rembourse")) return `Les retours/remboursements sont possibles dans un délai de ${site.returnWindowDays} jours après réception. Contactez le service client sur WhatsApp : ${site.whatsapp} / ${site.whatsapp2}.`;
  if (matches.length) return `Je vous recommande : ${matches.map(p => `${p.name} (${formatPrice(p.price)})`).join(", ")}. Voulez-vous que je vous propose des articles assortis ?`;
  return "Je suis l'assistante Chez LouLou ✨ Je peux vous aider à trouver des chaussures, sacs, vérifier la livraison, le paiement Mobile Money ou suivre une commande. Dites-moi ce que vous cherchez.";
}

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const { products } = useProducts();
  const [msgs, setMsgs] = useState<Msg[]>([{ role: "assistant", text: "Bonjour 👋 Je suis LouLou, votre conseillère mode. Que recherchez-vous aujourd'hui ?" }]);

  const send = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const text = input.trim();
    if (!text || sending) return;

    const history = msgs.slice(-6).map(m => ({ role: m.role, content: m.text }));
    setMsgs(prev => [...prev, { role: "user", text }]);
    setInput("");
    setSending(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history }),
      });
      const data = await res.json().catch(() => ({})) as { reply?: unknown };
      const answer = typeof data.reply === "string" && data.reply.trim()
        ? data.reply.trim()
        : reply(text, products);
      setMsgs(prev => [...prev, { role: "assistant", text: answer }]);
    } catch {
      setMsgs(prev => [...prev, { role: "assistant", text: reply(text, products) }]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-[60]">
      {open && (
        <div className="w-[min(360px,calc(100vw-2rem))] h-[480px] card-surface mb-3 flex flex-col overflow-hidden">
          <div className="bg-[var(--bordeaux)] text-white px-4 py-3 flex justify-between items-center">
            <div><div className="font-semibold">LouLou Assistante</div><div className="text-xs opacity-80">Conseillère 24h/24</div></div>
            <button onClick={() => setOpen(false)} aria-label="Fermer la messagerie" className="text-xl leading-none">×</button>
          </div>
          <div role="log" aria-live="polite" aria-label="Conversation avec LouLou" className="flex-1 overflow-auto p-4 space-y-3 bg-[#fffaf7]">
            {msgs.map((m, i) => (
              <div key={i} className={`max-w-[85%] px-3 py-2 rounded-2xl text-sm leading-6 ${m.role === "user" ? "ml-auto bg-[var(--bordeaux)] text-white" : "bg-white border border-[var(--line)]"}`}>{m.text}</div>
            ))}
            {sending && <div className="max-w-[85%] px-3 py-2 rounded-2xl text-sm bg-white border border-[var(--line)] text-[var(--muted)]">LouLou rédige…</div>}
          </div>
          <form onSubmit={send} className="p-3 border-t border-[var(--line)] bg-white flex gap-2">
            <input value={input} onChange={e=>setInput(e.target.value)} className="input !py-2 text-sm" aria-label="Votre message à LouLou" placeholder="Écrivez votre message..." />
            <button disabled={sending} className="btn-primary !py-2 !px-4 text-sm disabled:opacity-60">{sending ? "Envoi..." : "Envoyer"}</button>
          </form>
        </div>
      )}
      <button onClick={() => setOpen(v=>!v)} aria-expanded={open} aria-label={open ? "Fermer l'assistante" : "Ouvrir l'assistante"} className="btn-primary shadow-lg !px-5">
        {open ? "Fermer" : "💬 Conseillère IA"}
      </button>
    </div>
  );
}
