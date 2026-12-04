"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/context/StoreContext";
import { useNotifications } from "@/lib/use-notifications";

function timeAgo(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const diff = Date.now() - date.getTime();
  const minutes = Math.round(diff / 60_000);
  if (minutes < 1) return "à l'instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `il y a ${hours} h`;
  const days = Math.round(hours / 24);
  if (days < 7) return `il y a ${days} j`;
  return date.toLocaleDateString("fr-FR");
}

export function NotificationBell({ inverse = false }: { inverse?: boolean }) {
  const { user } = useStore();
  const { items, unread, enabled, refresh, markRead, markAllRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  if (!user) return null;

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((value) => !value);
          if (!open) void refresh();
        }}
        className={`relative text-sm font-medium ${inverse ? "text-white" : ""}`}
        aria-label="Notifications"
        aria-expanded={open}
      >
        <span aria-hidden>🔔</span>
        {unread > 0 && (
          <span className="absolute -top-2 -right-2 bg-[var(--rose-deep)] text-white text-[10px] min-w-5 h-5 px-1 rounded-full grid place-items-center">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-3 w-[min(92vw,360px)] rounded-2xl border border-[var(--line)] bg-white shadow-xl overflow-hidden z-50">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--line)]">
            <span className="font-semibold text-sm">Notifications</span>
            {unread > 0 && (
              <button type="button" onClick={() => void markAllRead()} className="text-xs text-[var(--rose-deep)] hover:underline">
                Tout marquer comme lu
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto">
            {!enabled ? (
              <p className="px-4 py-6 text-sm text-[var(--muted)]">
                Les notifications seront activées après la configuration de la base.
              </p>
            ) : items.length === 0 ? (
              <p className="px-4 py-6 text-sm text-[var(--muted)]">Aucune notification pour le moment.</p>
            ) : (
              items.map((item) => {
                const content = (
                  <div className={`px-4 py-3 border-b border-[var(--line)] last:border-0 ${item.readAt ? "" : "bg-[#fdf4ef]"}`}>
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-semibold leading-snug">{item.title}</p>
                      <span className="text-[10px] text-[var(--muted)] whitespace-nowrap">{timeAgo(item.createdAt)}</span>
                    </div>
                    {item.message && <p className="text-xs text-[var(--muted)] mt-1 leading-relaxed">{item.message}</p>}
                  </div>
                );
                const href = item.link || "/compte";
                return (
                  <Link
                    key={item.id}
                    href={href}
                    onClick={() => {
                      if (!item.readAt) void markRead(item.id);
                      setOpen(false);
                    }}
                    className="block hover:bg-[#fbf0ea] transition-colors"
                  >
                    {content}
                  </Link>
                );
              })
            )}
          </div>

          <Link
            href="/compte"
            onClick={() => setOpen(false)}
            className="block text-center text-xs font-medium py-3 border-t border-[var(--line)] text-[var(--rose-deep)] hover:bg-[#fbf0ea]"
          >
            Voir mon espace cliente
          </Link>
        </div>
      )}
    </div>
  );
}
