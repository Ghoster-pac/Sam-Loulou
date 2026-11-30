"use client";
import { useEffect, useState } from "react";
import { campaigns, type Campaign } from "@/lib/promotions";

export function CampaignBanner() {
  const [active, setActive] = useState<Campaign[]>([]);
  useEffect(() => {
    const t = Date.now();
    setActive(campaigns.filter(c => c.active && t >= new Date(c.start).getTime() && t <= new Date(c.end + "T23:59:59").getTime()));
  }, []);
  if (!active.length) return null;
  return (
    <div className="container-shell mt-6 space-y-3">
      {active.map(c => (
        <div key={c.id} className="rounded-2xl px-5 py-4 border border-[var(--line)] bg-white flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs uppercase tracking-[.2em] text-[var(--rose-deep)] font-semibold">{c.type === "black_friday" ? "Black Friday" : c.type === "seasonal" ? "Saison" : "Offre"}</div>
            <div className="font-medium">{c.banner}</div>
          </div>
          <div className="badge bg-[var(--bordeaux)] text-white">-{c.discountPercent}%</div>
        </div>
      ))}
    </div>
  );
}
