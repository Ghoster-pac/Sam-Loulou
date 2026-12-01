"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export type AdminUser = { id: string; email: string; name: string };

type AdminState = {
  loading: boolean;
  user: AdminUser | null;
  isAdmin: boolean;
};

/**
 * Vérifie la session Supabase puis le rôle administrateur côté base
 * (fonction `is_admin()`), jamais à partir d'une liste d'emails embarquée
 * dans le bundle client.
 */
export function useAdmin() {
  const [state, setState] = useState<AdminState>(() =>
    supabase
      ? { loading: true, user: null, isAdmin: false }
      : { loading: false, user: null, isAdmin: false }
  );

  const evaluate = useCallback(async (sessionUser: { id: string; email?: string | null; user_metadata?: Record<string, unknown> } | null | undefined) => {
    if (!sessionUser) {
      setState({ loading: false, user: null, isAdmin: false });
      return;
    }
    const baseUser: AdminUser = {
      id: sessionUser.id,
      email: sessionUser.email || "",
      name: String(sessionUser.user_metadata?.full_name || sessionUser.email?.split("@")[0] || "Administratrice"),
    };
    if (!supabase) {
      setState({ loading: false, user: baseUser, isAdmin: false });
      return;
    }
    try {
      const { data, error } = await supabase.rpc("is_admin");
      setState({ loading: false, user: baseUser, isAdmin: !error && data === true });
    } catch {
      setState({ loading: false, user: baseUser, isAdmin: false });
    }
  }, []);

  useEffect(() => {
    let active = true;
    if (!supabase) return;
    void supabase.auth.getSession().then(({ data }) => {
      if (active) void evaluate(data.session?.user ?? null);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) void evaluate(session?.user ?? null);
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [evaluate]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) return { error: "Supabase n'est pas configuré." };
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    return error ? { error: translateAuthError(error.message) } : {};
  }, []);

  const signOut = useCallback(async () => {
    if (supabase) await supabase.auth.signOut();
    setState({ loading: false, user: null, isAdmin: false });
  }, []);

  return { ...state, signIn, signOut };
}

function translateAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "Email ou mot de passe incorrect.";
  if (m.includes("email not confirmed")) return "Confirmez votre email avant de vous connecter.";
  if (m.includes("too many requests")) return "Trop de tentatives. Réessayez dans quelques minutes.";
  return message;
}

/** Appel authentifié vers les routes d'administration. */
export async function adminFetch<T = unknown>(path: string, init: RequestInit = {}): Promise<{ data?: T; error?: string }> {
  if (!supabase) return { error: "Supabase n'est pas configuré." };
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) return { error: "Session expirée, reconnectez-vous." };
  try {
    const res = await fetch(path, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init.headers || {}),
        Authorization: `Bearer ${token}`,
      },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return { error: (json as { error?: string }).error || `Erreur ${res.status}` };
    return { data: json as T };
  } catch {
    return { error: "Connexion au serveur impossible. Vérifiez votre réseau." };
  }
}
