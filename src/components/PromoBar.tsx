"use client";

import { useEffect, useState } from "react";
import { site } from "@/lib/site";

type ActiveSeason = {
  name: string;
  emoji: string;
  banner: string;
  promoCode: string | null;
  discountPercent: number;
};

type Payload = {
  active?: ActiveSeason | null;
};

export function PromoBar() {
  const [active, setActive] = useState<ActiveSeason | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/seasons")
      .then((response) => response.json())
      .then((data: Payload) => {
        if (!cancelled) setActive(data.active || null);
      })
      .catch(() => {
        if (!cancelled) setActive(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="bg-[var(--bordeaux)] px-4 py-2 text-center text-xs text-white sm:text-sm">
      {active ? (
        <>
          <span className="mr-1">{active.emoji}</span>
          <strong>{active.name}</strong>
          {active.promoCode ? (
            <>
              {" "}• Code <span className="font-mono font-bold">{active.promoCode}</span> -{active.discountPercent}%
            </>
          ) : (
            <> • {active.banner}</>
          )}
          {" "}• {site.hours}
        </>
      ) : (
        <>Livraison Abidjan/CI • Mobile Money (MTN, Moov, Orange) • Code {site.promoLaunch.code} -{site.promoLaunch.percent}% • {site.hours}</>
      )}
    </div>
  );
}
