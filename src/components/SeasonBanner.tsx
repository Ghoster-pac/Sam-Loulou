"use client";

import { useEffect, useState } from "react";
import { seasonThemeClass } from "@/lib/season-themes";

type Season = {
  id: string;
  name: string;
  emoji: string;
  banner: string;
  promoCode: string | null;
  discountPercent: number;
  theme: string;
};

type SeasonPayload = {
  active: Season | null;
  upcoming: { season: Season; days: number } | null;
};

export function SeasonBanner() {
  const [payload, setPayload] = useState<SeasonPayload | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch("/api/seasons")
      .then((response) => response.json())
      .then((data: SeasonPayload) => setPayload(data))
      .catch(() => setPayload(null));
    try {
      const saved = sessionStorage.getItem("chezloulou-season-dismissed") === "1";
      const timer = window.setTimeout(() => setDismissed(saved), 0);
      return () => window.clearTimeout(timer);
    } catch {
      return undefined;
    }
  }, []);

  if (dismissed || !payload) return null;

  const current = payload.active;
  const upcoming = !current ? payload.upcoming : null;
  if (!current && !upcoming) return null;

  const season = current || upcoming?.season;
  if (!season) return null;

  const themeClass = seasonThemeClass(season.theme);
  const isUpcoming = !current && Boolean(upcoming);

  function close() {
    setDismissed(true);
    try {
      sessionStorage.setItem("chezloulou-season-dismissed", "1");
    } catch {
      // Stockage indisponible : fermeture pour la session seulement.
    }
  }

  async function copyCode() {
    if (!season?.promoCode) return;
    try {
      await navigator.clipboard.writeText(season.promoCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className={`relative text-white ${themeClass}`}>
      <div className="container-shell flex flex-col gap-2 py-2.5 pr-10 text-center text-xs sm:flex-row sm:items-center sm:justify-center sm:text-sm">
        <span className="font-semibold">
          <span className="mr-1.5">{season.emoji}</span>
          {isUpcoming && upcoming
            ? `${season.name} dans ${upcoming.days} jour${upcoming.days > 1 ? "s" : ""} — préparez votre look.`
            : season.banner}
        </span>
        {!isUpcoming && season.promoCode && (
          <button
            type="button"
            onClick={() => void copyCode()}
            className="mx-auto shrink-0 rounded-full border border-white/50 bg-white/15 px-3 py-1 font-mono text-[11px] font-bold tracking-wide hover:bg-white/25 sm:mx-0"
            title="Copier le code promo"
          >
            {copied ? "Copié !" : season.promoCode}
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={close}
        aria-label="Masquer le bandeau saisonnier"
        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-white/80 hover:bg-white/15 hover:text-white"
      >
        ✕
      </button>
    </div>
  );
}
