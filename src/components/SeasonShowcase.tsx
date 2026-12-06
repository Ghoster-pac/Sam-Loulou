"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { seasonThemeClass } from "@/lib/season-themes";

type Season = {
  name: string;
  emoji: string;
  banner: string;
  promoCode: string | null;
  discountPercent: number;
  theme: string;
};

type Payload = {
  active: Season | null;
  upcoming: { season: Season; days: number } | null;
};

export function SeasonShowcase() {
  const [payload, setPayload] = useState<Payload | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/seasons")
      .then((response) => response.json())
      .then((data: Payload) => {
        if (!cancelled) setPayload(data);
      })
      .catch(() => {
        if (!cancelled) setPayload(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const active = payload?.active;
  const upcoming = payload?.upcoming;
  const season = active || upcoming?.season;

  // Réserve la hauteur pendant le chargement pour éviter un décalage visuel.
  if (!payload) {
    return (
      <section className="container-shell pt-6" aria-hidden="true">
        <div className="h-36 sm:h-32 rounded-2xl bg-[var(--bg-soft)] animate-pulse" />
      </section>
    );
  }

  if (!season) return null;

  const isUpcoming = !active && Boolean(upcoming);
  const themeClass = seasonThemeClass(season.theme);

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
    <section className="container-shell pt-6">
      <div className={`relative overflow-hidden rounded-2xl px-5 py-6 text-white shadow-sm sm:px-8 ${themeClass}`}>
        <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[.2em] text-white/80">
              {isUpcoming ? "Prochain rendez-vous" : "Offre du moment"}
            </p>
            <h2 className="title-display mt-1 text-2xl sm:text-3xl">
              <span className="mr-2">{season.emoji}</span>
              {season.name}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-white/90">
              {isUpcoming && upcoming
                ? `Dans ${upcoming.days} jour${upcoming.days > 1 ? "s" : ""} — préparez votre look avec la sélection Chez Loulou.`
                : season.banner}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            {!isUpcoming && season.promoCode && (
              <button
                type="button"
                onClick={() => void copyCode()}
                className="rounded-full border border-white/60 bg-white/15 px-4 py-2 font-mono text-xs font-bold tracking-wide backdrop-blur hover:bg-white/25 sm:text-sm"
                title="Copier le code promo"
              >
                {copied ? "Code copié !" : `${season.promoCode} · -${season.discountPercent}%`}
              </button>
            )}
            <Link
              href={isUpcoming ? "/catalogue?sort=new" : "/catalogue?promo=1"}
              className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-[#3b2430] hover:bg-white/90"
            >
              {isUpcoming ? "Voir les nouveautés" : "Profiter de l'offre"}
            </Link>
          </div>
        </div>
        <div className="pointer-events-none absolute -right-12 -top-20 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
      </div>
    </section>
  );
}
