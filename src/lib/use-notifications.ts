"use client";

import { useCallback, useEffect, useState } from "react";
import { useStore } from "@/context/StoreContext";
import { supabase } from "@/lib/supabase";

export type AppNotification = {
  id: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  orderId: string | null;
  audience: string;
  readAt: string | null;
  createdAt: string;
};

type Payload = {
  notifications?: AppNotification[];
  enabled?: boolean;
  error?: string;
};

async function authToken(): Promise<string> {
  if (!supabase) return "";
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token || "";
}

export function useNotifications(intervalMs = 30_000) {
  const { user } = useStore();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [enabled, setEnabled] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!supabase || !user) {
      setItems([]);
      return;
    }
    setLoading(true);
    try {
      const token = await authToken();
      if (!token) return;
      const response = await fetch("/api/notifications", {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      const json = (await response.json().catch(() => ({}))) as Payload;
      if (!response.ok) {
        setError(json.error || "Notifications indisponibles.");
        return;
      }
      setEnabled(json.enabled !== false);
      setItems(Array.isArray(json.notifications) ? json.notifications : []);
      setError("");
    } catch {
      setError("Connexion impossible.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    const initial = window.setTimeout(() => void load(), 0);
    const interval = window.setInterval(() => void load(), intervalMs);
    const onFocus = () => void load();
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [load, intervalMs]);

  const markRead = useCallback(async (id: string) => {
    const now = new Date().toISOString();
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, readAt: item.readAt || now } : item)));
    const token = await authToken();
    if (!token) return;
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ id }),
    }).catch(() => null);
  }, []);

  const markAllRead = useCallback(async () => {
    const now = new Date().toISOString();
    setItems((prev) => prev.map((item) => ({ ...item, readAt: item.readAt || now })));
    const token = await authToken();
    if (!token) return;
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ all: true }),
    }).catch(() => null);
  }, []);

  return {
    items,
    enabled,
    loading,
    error,
    unread: items.filter((item) => !item.readAt).length,
    refresh: load,
    markRead,
    markAllRead,
  };
}
