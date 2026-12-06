"use client";

import { useState } from "react";

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "ok" | "error">("idle");
  const [message, setMessage] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!email.trim()) return;
    setState("sending");
    setMessage("");
    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source: "accueil" }),
      });
      const json = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) {
        setState("error");
        setMessage(json.error || "Inscription impossible. Réessayez.");
        return;
      }
      setState("ok");
      setMessage("Merci ! Vous êtes inscrite à la newsletter Chez Loulou.");
      setEmail("");
    } catch {
      setState("error");
      setMessage("Connexion impossible. Vérifiez votre réseau.");
    }
  }

  return (
    <form onSubmit={submit} className="space-y-2">
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          className="input"
          aria-label="Votre adresse email"
          placeholder="Votre adresse email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <button type="submit" disabled={state === "sending"} className="btn-primary disabled:opacity-60">
          {state === "sending" ? "Inscription…" : "S'inscrire"}
        </button>
      </div>
      {message && (
        <p role="status" aria-live="polite" className={`text-sm ${state === "ok" ? "text-green-700" : "text-red-600"}`}>{message}</p>
      )}
      <p className="text-[11px] leading-5 text-[var(--muted)]">
        Nouveautés, offres exclusives et conseils mode. Désinscription en un clic.
      </p>
    </form>
  );
}
