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
    <section className="container-shell pt-8">
      <div className={`relative overflow-hidden rounded-[1.75rem] px-6 py-8 text-white shadow-lg sm:px-10 sm:py-10 ${themeClass}`}>
        <div className="relative z-10 grid gap-6 lg:grid-cols-[1.4fr_0.6fr] lg:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.2em] text-white/80">
              {isUpcoming ? "Prochain rendez-vous" : season.emoji === "☀️" ? "Sélection de saison" : "Offre du moment"}
            </p>
            <h2 className="title-display mt-2 text-3xl sm:text-4xl">
              <span className="mr-2">{season.emoji}</span>
              {season.name}
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-white/90 sm:text-base">
              {isUpcoming && upcoming
                ? `Dans ${upcoming.days} jour${upcoming.days > 1 ? "s" : ""} — préparez votre look avec la sélection Chez Loulou.`
                : season.banner}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {!isUpcoming && season.promoCode && (
                <button
                  type="button"
                  onClick={() => void copyCode()}
                  className="rounded-full border border-white/60 bg-white/15 px-4 py-2 font-mono text-sm font-bold tracking-wide backdrop-blur hover:bg-white/25"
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
              <Link href="/contact" className="text-sm font-semibold text-white/90 underline underline-offset-4">
                Besoin d&apos;un conseil ?
              </Link>
            </div>
          </div>
          <div className="hidden justify-self-end text-right lg:block">
            <p className="text-7xl leading-none opacity-90">{season.emoji}</p>
            <p className="mt-3 text-xs uppercase tracking-[.2em] text-white/70">Chez Loulou</p>
          </div>
        </div>
        <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-20 right-24 h-52 w-52 rounded-full bg-black/10 blur-2xl" />
      </div>
    </section>
  );
}
