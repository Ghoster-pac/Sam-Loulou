"use client";

import { useEffect, useState } from "react";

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

const THEMES: Record<string, string> = {
  noel: "bg-[linear-gradient(120deg,#7a1f3d,#b23a48,#c9a227)]",
  valentin: "bg-[linear-gradient(120deg,#8e1f46,#d4547a,#f2b8c6)]",
  ete: "bg-[linear-gradient(120deg,#b8741a,#e0a63c,#f3d9a4)] text-[#3b2a10]",
  rentree: "bg-[linear-gradient(120deg,#334b6b,#5d7fa6,#a9c1d9)]",
  "black-friday": "bg-[linear-gradient(120deg,#1c1a1a,#3a3333,#5a4c4c)]",
  paques: "bg-[linear-gradient(120deg,#4f7a55,#8db08f,#d9e6c9)] text-[#23331f]",
  ramadan: "bg-[linear-gradient(120deg,#1f4d4a,#2f7a72,#d4b46a)]",
  soldes: "bg-[linear-gradient(120deg,#8c2d2d,#c4563d,#e8b48c)] text-[#3a1d12]",
  default: "bg-[var(--bordeaux)]",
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

  const themeClass = THEMES[season.theme] || THEMES.default;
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
