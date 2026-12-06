"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Product } from "@/data/catalog";
import { formatPrice } from "@/data/catalog";
import { useAdmin, adminFetch, type AdminUser } from "@/lib/admin";
import { useProducts } from "@/context/ProductsContext";
import { deliveryZones, loyaltyTier, site } from "@/lib/site";
import {
  ISLAMIC_MONTHS,
  SEASON_RULE_OPTIONS,
  SEASON_THEME_OPTIONS,
  WEEKDAY_OPTIONS,
  seasonPeriod,
  type Season,
  type SeasonRuleType,
} from "@/lib/seasons";
import { supabase } from "@/lib/supabase";
import { NotificationBell } from "@/components/NotificationBell";
import { ProductEditor } from "./ProductEditor";

type Section =
  | "overview"
  | "products"
  | "stock"
  | "orders"
  | "payments"
  | "reviews"
  | "loyalty"
  | "customers"
  | "marketing"
  | "seasons"
  | "ai"
  | "settings";

export type AdminSection = Section;

const TABS: Array<{ id: Section; label: string; icon: string; href: string }> = [
  { id: "overview", label: "Vue d'ensemble", icon: "◈", href: "/admin" },
  { id: "products", label: "Produits", icon: "▣", href: "/admin/produits" },
  { id: "stock", label: "Stock", icon: "▤", href: "/admin/stock" },
  { id: "orders", label: "Commandes", icon: "▥", href: "/admin/commandes" },
  { id: "payments", label: "Paiements", icon: "◍", href: "/admin/paiements" },
  { id: "reviews", label: "Avis", icon: "★", href: "/admin/avis" },
  { id: "loyalty", label: "Fidélité", icon: "♡", href: "/admin/fidelite" },
  { id: "customers", label: "Clientes", icon: "☺", href: "/admin/clients" },
  { id: "marketing", label: "Marketing", icon: "✦", href: "/admin/marketing" },
  { id: "seasons", label: "Saisons", icon: "❋", href: "/admin/saisons" },
  { id: "ai", label: "IA", icon: "✧", href: "/admin/ia" },
  { id: "settings", label: "Paramètres", icon: "⚙", href: "/admin/parametres" },
];

const ORDER_STATUSES = [
  "En attente d'avance",
  "Avance reçue",
  "En préparation",
  "Expédiée",
  "Livrée",
  "Annulée",
  "Retour demandé",
  "Remboursée",
];

const PAYMENT_STATUSES = ["En attente d'avance", "Avance reçue", "Payée", "Remboursée"];
const REVIEW_STATUSES = ["En attente", "Approuvé", "Rejeté"];

type AdminOrder = {
  id: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  city: string;
  commune: string;
  address: string;
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
  advance: number;
  remaining: number;
  paymentMethod: string;
  promoCode: string | null;
  status: string;
  paymentStatus: string;
  items: Array<{ name?: string; qty?: number; price?: number; size?: string; color?: string }>;
  createdAt: string;
};

type AdminReview = {
  id: string;
  productId: string;
  productName: string;
  customerName: string;
  rating: number;
  comment: string;
  photoUrl: string | null;
  status: string;
  createdAt: string;
};

type AdminProfile = {
  id: string;
  email: string | null;
  name: string;
  phone: string | null;
  role: string;
};

type AdminLoyalty = {
  userId: string;
  name: string;
  email: string | null;
  points: number;
  lifetimePoints: number;
  updatedAt: string;
};

type AdminNewsletter = {
  id: string;
  email: string;
  source: string;
  active: boolean;
  createdAt: string;
};

type AdminData = {
  orders: AdminOrder[];
  reviews: AdminReview[];
  profiles: AdminProfile[];
  loyalty: AdminLoyalty[];
  newsletter: AdminNewsletter[];
  series: Array<{ date: string; orders: number; revenue: number }>;
  topProducts: Array<{ name: string; qty: number; revenue: number }>;
  topPages: Array<{ path: string; count: number }>;
  promos?: Array<{ code: string; percent: number; name: string; kind: string; emoji?: string }>;
  activeSeason?: { name: string; emoji: string; banner: string; promoCode: string | null; discountPercent: number } | null;
  stats: {
    ordersCount: number;
    revenue: number;
    pipelineRevenue: number;
    paidAdvance: number;
    pendingAdvance: number;
    todayOrders: number;
    todayRevenue: number;
    averageBasket: number;
    pendingReviews: number;
    approvedReviews: number;
    customers: number;
    loyaltyPoints: number;
    subscribers: number;
    visits7: number;
    visits30: number;
  };
};

type AiProviderStatus = {
  provider: string;
  label: string;
  model: string;
  baseUrl: string;
  configured: boolean;
  keyHint: string;
};

type AiStatus = {
  configured: boolean;
  provider: string;
  label: string;
  model: string;
  baseUrl: string;
  keyHint: string;
  providerCount: number;
  providers: AiProviderStatus[];
  env: { baseUrl: string; apiKey: string; model: string; order: string };
};

function formatDate(value: string): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
}

function whatsappLink(phone: string, message: string): string {
  const digits = phone.replace(/\D/g, "").replace(/^0+/, "");
  return `https://wa.me/225${digits}?text=${encodeURIComponent(message)}`;
}

function orderTone(status: string): string {
  if (status === "Livrée") return "bg-emerald-50 text-emerald-700 border-emerald-200";
  if (status === "Annulée" || status === "Remboursée") return "bg-rose-50 text-rose-700 border-rose-200";
  if (status === "Expédiée" || status === "En préparation") return "bg-amber-50 text-amber-700 border-amber-200";
  return "bg-[var(--bg-soft)] text-[var(--text)] border-[var(--line)]";
}

function paymentTone(status: string): string {
  if (status === "Payée") return "bg-emerald-50 text-emerald-700 border-emerald-200";
  if (status === "Remboursée") return "bg-rose-50 text-rose-700 border-rose-200";
  if (status === "Avance reçue") return "bg-amber-50 text-amber-700 border-amber-200";
  return "bg-[var(--bg-soft)] text-[var(--muted)] border-[var(--line)]";
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
        {label}
      </span>
      {children}
    </label>
  );
}

function StatCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="card-surface p-4">
      <p className="text-[11px] font-semibold uppercase tracking-[.14em] text-[var(--muted)]">{label}</p>
      <p className="title-display mt-2 text-2xl sm:text-3xl">{value}</p>
      {hint && <p className="mt-1 text-xs text-[var(--muted)]">{hint}</p>}
    </div>
  );
}

function Empty({ title, text }: { title: string; text: string }) {
  return (
    <div className="card-surface p-8 text-center">
      <p className="title-display text-2xl">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-sm text-[var(--muted)]">{text}</p>
    </div>
  );
}

function LoginGate({
  user,
  signIn,
  signOut,
}: {
  user: AdminUser | null;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [resetBusy, setResetBusy] = useState(false);
  const [resetMessage, setResetMessage] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Renseignez votre email et votre mot de passe.");
      return;
    }
    setBusy(true);
    try {
      const result = await signIn(email, password);
      if (result.error) setError(result.error);
    } finally {
      setBusy(false);
    }
  }

  async function forgotPassword() {
    setError("");
    setResetMessage("");
    if (!email.trim()) {
      setError("Indiquez d'abord votre email administrateur.");
      return;
    }
    if (!supabase) {
      setError("La réinitialisation n'est pas disponible pour le moment.");
      return;
    }
    setResetBusy(true);
    try {
      const origin = typeof window !== "undefined" ? window.location.origin : site.url;
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${origin}/compte?reset=1`,
      });
      setResetMessage(
        resetError
          ? resetError.message
          : "Si ce compte existe, un lien de réinitialisation vient d'être envoyé."
      );
    } finally {
      setResetBusy(false);
    }
  }

  return (
    <main className="container-shell flex min-h-[70vh] items-center justify-center py-10 sm:py-16">
      <div className="w-full max-w-md">
        <div className="text-center">
          <p className="eyebrow">Espace administration</p>
          <h1 className="title-display mt-2 text-4xl text-[var(--bordeaux)] sm:text-5xl">{site.name}</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">Accès réservé à l&apos;équipe de la boutique.</p>
        </div>

        <div className="card-surface mt-6 p-5 sm:p-7">
          {user && (
            <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              Ce compte n&apos;a pas les droits d&apos;administration.
              <button
                type="button"
                onClick={() => void signOut()}
                className="mt-2 block font-semibold underline"
              >
                Se déconnecter
              </button>
            </div>
          )}

          <form onSubmit={submit} className="space-y-3">
            <Field label="Email administrateur">
              <input
                type="email"
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="input"
                placeholder="votre@email.com"
              />
            </Field>
            <Field label="Mot de passe">
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="input"
                placeholder="••••••••"
              />
            </Field>
            {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
            {resetMessage && <p className="rounded-xl bg-[var(--bg-soft)] px-4 py-3 text-sm text-[var(--muted)]">{resetMessage}</p>}
            <button type="submit" disabled={busy} className="btn-primary w-full disabled:opacity-60">
              {busy ? "Connexion…" : "Se connecter"}
            </button>
          </form>

          <button
            type="button"
            onClick={() => void forgotPassword()}
            disabled={resetBusy}
            className="mt-3 block w-full text-center text-xs font-semibold text-[var(--bordeaux)] underline disabled:opacity-60"
          >
            {resetBusy ? "Envoi du lien…" : "Mot de passe oublié ?"}
          </button>

          <p className="mt-4 text-center text-xs leading-5 text-[var(--muted)]">
            Aucune donnée de gestion n&apos;est affichée avant authentification.
            <br />
            <Link href="/" className="font-semibold text-[var(--bordeaux)] underline">
              Retour à la boutique
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}

export function AdminApp({ section = "overview" }: { section?: AdminSection }) {
  const { loading, user, isAdmin, signIn, signOut } = useAdmin();

  if (loading) {
    return (
      <main className="container-shell flex min-h-[70vh] items-center justify-center py-16">
        <div className="card-surface w-full max-w-sm p-8 text-center">
          <p className="eyebrow">Administration</p>
          <p className="title-display mt-2 text-2xl">Vérification de l&apos;accès…</p>
          <div className="mx-auto mt-5 h-1.5 w-32 overflow-hidden rounded-full bg-[var(--bg-soft)]">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-[var(--rose-deep)]" />
          </div>
        </div>
      </main>
    );
  }

  if (!user || !isAdmin) {
    return <LoginGate user={user} signIn={signIn} signOut={signOut} />;
  }

  return <AdminDashboard user={user} signOut={signOut} section={section} />;
}

function AdminDashboard({ user, signOut, section }: { user: AdminUser; signOut: () => Promise<void>; section: Section }) {
  const router = useRouter();
  const { allProducts, source, refresh, saveProduct, archiveProduct, deleteProduct } = useProducts();
  const [data, setData] = useState<AdminData | null>(null);
  const [adminProducts, setAdminProducts] = useState<Product[] | null>(null);
  const [loadingData, setLoadingData] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [editor, setEditor] = useState<{ open: boolean; product: Product | null }>({
    open: false,
    product: null,
  });
  const [ai, setAi] = useState<AiStatus | null>(null);
  const [aiTesting, setAiTesting] = useState(false);
  const [aiTest, setAiTest] = useState("");

  const loadData = useCallback(async () => {
    setLoadingData(true);
    const result = await adminFetch<AdminData>("/api/admin/data");
    if (result.error) {
      setError(result.error);
    } else if (result.data) {
      setData(result.data);
      setError("");
    }
    setLoadingData(false);
  }, []);

  const loadAdminProducts = useCallback(async () => {
    if (source !== "medusa") {
      setAdminProducts(null);
      return;
    }
    const result = await adminFetch<{ products: Product[] }>("/api/admin/medusa/products");
    if (result.data?.products) {
      setAdminProducts(result.data.products);
    } else if (result.error) {
      setError(result.error);
    }
  }, [source]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadData(), 0);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadAdminProducts(), 0);
    return () => window.clearTimeout(timer);
  }, [loadAdminProducts]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const catalogProducts = adminProducts ?? allProducts;

  const productStats = useMemo(() => {
    const active = catalogProducts.filter((product) => product.active !== false);
    return {
      total: active.length,
      lowStock: active.filter((product) => product.stock <= 3).length,
      outOfStock: active.filter((product) => product.stock <= 0).length,
    };
  }, [catalogProducts]);

  const stats = data?.stats;

  async function refreshCatalog() {
    await refresh();
    if (source === "medusa") await loadAdminProducts();
  }

  async function setProductActive(product: Product, active: boolean) {
    setError("");
    if (source === "medusa") {
      const result = await adminFetch("/api/admin/medusa/products", {
        method: "POST",
        body: JSON.stringify({ action: "status", id: product.id, status: active ? "published" : "draft" }),
      });
      if (result.error) return setError(result.error);
    } else {
      const result = await archiveProduct(product.id, active);
      if (result.error) return setError(result.error);
    }
    await refreshCatalog();
    setToast(active ? "Produit publié." : "Produit dépublié.");
  }

  async function removeProduct(product: Product) {
    if (!window.confirm(`Supprimer définitivement « ${product.name} » ?`)) return;
    setError("");
    if (source === "medusa") {
      const result = await adminFetch("/api/admin/medusa/products", {
        method: "POST",
        body: JSON.stringify({ action: "delete", id: product.id }),
      });
      if (result.error) return setError(result.error);
    } else {
      const result = await deleteProduct(product.id);
      if (result.error) return setError(result.error);
    }
    await refreshCatalog();
    setToast("Produit supprimé.");
  }

  async function saveStock(product: Product, stock: number): Promise<{ error?: string }> {
    if (source === "medusa") {
      const result = await adminFetch("/api/admin/medusa/products", {
        method: "POST",
        body: JSON.stringify({ action: "stock", id: product.id, stock }),
      });
      if (result.error) return { error: result.error };
    } else {
      const result = await saveProduct({ ...product, stock });
      if (result.error) return { error: result.error };
    }
    await refreshCatalog();
    return {};
  }

  async function updateOrder(order: AdminOrder, field: "status" | "payment_status", value: string) {
    setError("");
    const result = await adminFetch<{ unchanged?: boolean }>("/api/admin/data", {
      method: "PATCH",
      body: JSON.stringify({ kind: "order", id: order.id, field, value }),
    });
    if (result.error) return setError(result.error);
    await loadData();
    setToast(result.data?.unchanged ? "Aucun changement à enregistrer." : "Commande mise à jour.");
  }

  async function updateReview(review: AdminReview, status: string) {
    setError("");
    const result = await adminFetch("/api/admin/data", {
      method: "PATCH",
      body: JSON.stringify({ kind: "review", id: review.id, value: status }),
    });
    if (result.error) return setError(result.error);
    await loadData();
    setToast(status === "Approuvé" ? "Avis approuvé et publié." : "Avis mis à jour.");
  }

  async function adjustLoyalty(account: AdminLoyalty, points: number) {
    if (!points) return;
    setError("");
    const result = await adminFetch("/api/admin/data", {
      method: "PATCH",
      body: JSON.stringify({
        kind: "loyalty",
        id: account.userId,
        points,
        reason: "Ajustement tableau de bord",
      }),
    });
    if (result.error) return setError(result.error);
    await loadData();
    setToast("Points fidélité ajustés.");
  }

  async function changeRole(profile: AdminProfile, role: "admin" | "customer") {
    if (role === "customer" && !window.confirm(`Retirer les droits d'administration à ${profile.email || profile.name} ?`)) {
      return;
    }
    setError("");
    const result = await adminFetch("/api/admin/profiles", {
      method: "PATCH",
      body: JSON.stringify({ id: profile.id, role }),
    });
    if (result.error) return setError(result.error);
    await loadData();
    setToast("Rôle mis à jour.");
  }

  const loadAi = useCallback(async () => {
    const result = await adminFetch<AiStatus>("/api/admin/ai");
    if (result.error) setError(result.error);
    if (result.data) setAi(result.data);
  }, []);

  useEffect(() => {
    if (section !== "ai" || ai) return;
    const timer = window.setTimeout(() => void loadAi(), 0);
    return () => window.clearTimeout(timer);
  }, [section, ai, loadAi]);

  async function testAi() {
    setAiTesting(true);
    setAiTest("");
    const result = await adminFetch<{
      ok: boolean;
      provider?: string;
      model?: string;
      latencyMs?: number;
      error?: string;
      attempts?: Array<{ label: string; error: string }>;
    }>(
      "/api/admin/ai",
      { method: "POST", body: JSON.stringify({}) }
    );
    setAiTesting(false);
    if (result.error) {
      setAiTest(result.error);
      return;
    }
    if (result.data?.ok) {
      const label = ai?.providers.find(p => p.provider === result.data?.provider)?.label;
      const tried = result.data.attempts?.length ?? 0;
      setAiTest(
        `Connexion réussie avec ${label || result.data.model || "le modèle"} en ${result.data.latencyMs || 0} ms` +
        (tried ? ` après ${tried} fournisseur(s) en échec.` : ".")
      );
    } else {
      const details = result.data?.attempts?.map(a => `${a.label} : ${a.error}`).join(" • ");
      setAiTest(details || result.data?.error || "Test IA impossible.");
    }
  }

  const goTo = useCallback((next: Section) => {
    const target = TABS.find((item) => item.id === next)?.href || "/admin";
    router.push(target);
  }, [router]);

  return (
    <main className="pb-16">
      <div className="bg-[var(--bordeaux)] text-white">
        <div className="container-shell py-4 sm:py-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-[.22em] text-white/70">Tableau de bord</p>
              <h1 className="title-display text-2xl sm:text-3xl">Administration Chez Loulou</h1>
              <p className="mt-1 text-xs text-white/75">
                Connectée en tant que {user.name} • {source === "medusa" ? "catalogue Medusa" : `catalogue ${source}`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <NotificationBell inverse />
              <Link href="/" className="rounded-full border border-white/35 px-3 py-2 text-xs font-semibold hover:bg-white/10">
                Voir la boutique
              </Link>
              <button
                type="button"
                onClick={() => void signOut()}
                className="rounded-full bg-white/15 px-3 py-2 text-xs font-semibold hover:bg-white/25"
              >
                Déconnexion
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="sticky top-0 z-30 border-b border-[var(--line)] bg-[#fffaf7]/95 backdrop-blur">
        <div className="container-shell py-2">
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {TABS.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                scroll={false}
                className={`shrink-0 rounded-full px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                  section === item.id
                    ? "bg-[var(--bordeaux)] text-white"
                    : "border border-[var(--line)] bg-white text-[var(--muted)] hover:text-[var(--text)]"
                }`}
              >
                <span className="mr-1 opacity-80">{item.icon}</span>
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="container-shell pt-5">
        {toast && (
          <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {toast}
          </div>
        )}
        {error && (
          <div className="mb-4 flex flex-col gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between">
            <span>{error}</span>
            <button type="button" onClick={() => setError("")} className="self-start font-semibold underline">
              Fermer
            </button>
          </div>
        )}

        {loadingData && !data && (
          <div className="card-surface p-8 text-center text-sm text-[var(--muted)]">Chargement des données…</div>
        )}

        {data && section === "overview" && (
          <Overview
            data={data}
            stats={stats}
            productStats={productStats}
            onGo={goTo}
            onNewProduct={() => setEditor({ open: true, product: null })}
          />
        )}

        {section === "products" && (
          <ProductsPanel
            products={catalogProducts}
            source={source}
            onNew={() => setEditor({ open: true, product: null })}
            onEdit={(product) => setEditor({ open: true, product })}
            onArchive={setProductActive}
            onDelete={removeProduct}
            onGoStock={() => goTo("stock")}
          />
        )}

        {section === "stock" && (
          <StockPanel
            products={catalogProducts}
            onSaveStock={saveStock}
            onToast={setToast}
            onError={setError}
          />
        )}

        {data && section === "orders" && (
          <OrdersPanel data={data} onUpdate={updateOrder} />
        )}

        {data && section === "payments" && (
          <PaymentsPanel data={data} onUpdate={updateOrder} />
        )}

        {data && section === "reviews" && (
          <ReviewsPanel data={data} onUpdate={updateReview} />
        )}

        {data && section === "loyalty" && (
          <LoyaltyPanel data={data} onAdjust={adjustLoyalty} />
        )}

        {data && section === "customers" && (
          <CustomersPanel data={data} onChangeRole={changeRole} />
        )}

        {data && section === "marketing" && <MarketingPanel data={data} />}

        {section === "seasons" && <SeasonsPanel onToast={setToast} onError={setError} />}

        {section === "ai" && (
          <AiPanel
            status={ai}
            testing={aiTesting}
            testMessage={aiTest}
            onReload={loadAi}
            onTest={testAi}
          />
        )}

        {data && section === "settings" && (
          <SettingsPanel data={data} user={user} source={source} />
        )}
      </div>

      {editor.open && (
        <ProductEditor
          product={editor.product}
          onClose={() => setEditor({ open: false, product: null })}
          onSaved={() => {
            void refreshCatalog();
            setToast(editor.product ? "Produit modifié." : "Produit publié.");
          }}
        />
      )}
    </main>
  );
}

function Overview({
  data,
  stats,
  productStats,
  onGo,
  onNewProduct,
}: {
  data: AdminData;
  stats: AdminData["stats"] | undefined;
  productStats: { total: number; lowStock: number; outOfStock: number };
  onGo: (tab: Section) => void;
  onNewProduct: () => void;
}) {
  const maxRevenue = Math.max(1, ...data.series.map((day) => day.revenue));
  const alerts = [
    productStats.outOfStock > 0
      ? { tone: "rose", label: `${productStats.outOfStock} produit(s) en rupture`, action: () => onGo("stock") }
      : null,
    productStats.lowStock > 0
      ? { tone: "amber", label: `${productStats.lowStock} produit(s) en stock faible`, action: () => onGo("stock") }
      : null,
    (stats?.pendingReviews ?? 0) > 0
      ? { tone: "amber", label: `${stats?.pendingReviews} avis à modérer`, action: () => onGo("reviews") }
      : null,
    (stats?.pendingAdvance ?? 0) > 0
      ? { tone: "default", label: `${formatPrice(stats?.pendingAdvance ?? 0)} à encaisser`, action: () => onGo("payments") }
      : null,
  ].filter((alert): alert is { tone: string; label: string; action: () => void } => alert !== null);

  return (
    <div className="space-y-5">
      <section>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">{new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "2-digit", month: "long", year: "numeric" })}</p>
            <h2 className="title-display text-3xl">Vue d&apos;ensemble</h2>
            <p className="mt-1 text-xs text-[var(--muted)]">Pilotez la boutique, les ventes et les saisons depuis un seul endroit.</p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={onNewProduct} className="btn-primary flex-1 sm:flex-none">
              + Nouveau produit
            </button>
            <button type="button" onClick={() => onGo("orders")} className="btn-secondary flex-1 sm:flex-none">
              Commandes
            </button>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Aujourd'hui" value={formatPrice(stats?.todayRevenue ?? 0)} hint={`${stats?.todayOrders ?? 0} commande(s) du jour`} />
        <StatCard label="CA livré" value={formatPrice(stats?.revenue ?? 0)} hint={`${stats?.ordersCount ?? 0} commande(s) au total`} />
        <StatCard label="Reste à encaisser" value={formatPrice(stats?.pendingAdvance ?? 0)} hint={`Avances reçues : ${formatPrice(stats?.paidAdvance ?? 0)}`} />
        <StatCard label="Panier moyen" value={formatPrice(stats?.averageBasket ?? 0)} hint="Toutes commandes confondues" />
      </section>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Produits actifs" value={String(productStats.total)} hint={`${productStats.lowStock} en stock faible`} />
        <StatCard label="Clientes" value={String(stats?.customers ?? 0)} hint={`${stats?.subscribers ?? 0} abonnée(s) newsletter`} />
        <StatCard label="Avis publiés" value={String(stats?.approvedReviews ?? 0)} hint={`${stats?.pendingReviews ?? 0} en attente`} />
        <StatCard label="Visites 7 jours" value={String(stats?.visits7 ?? 0)} hint={`${stats?.visits30 ?? 0} sur 30 jours`} />
      </section>

      {alerts.length > 0 && (
        <section className="card-surface p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-lg font-semibold">À traiter</h3>
            <span className="badge bg-[var(--bg-soft)] text-[var(--muted)]">{alerts.length}</span>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {alerts.map((alert) => (
              <button
                key={alert.label}
                type="button"
                onClick={alert.action}
                className={`flex items-center justify-between rounded-xl border px-3 py-3 text-left text-sm ${
                  alert.tone === "rose"
                    ? "border-rose-200 bg-rose-50 text-rose-800"
                    : alert.tone === "amber"
                      ? "border-amber-200 bg-amber-50 text-amber-800"
                      : "border-[var(--line)] bg-[var(--bg-soft)]"
                }`}
              >
                <span>{alert.label}</span>
                <span className="text-xs font-semibold underline">Traiter</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="card-surface p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-semibold">Activité des 14 derniers jours</h3>
            <p className="text-xs text-[var(--muted)]">Chiffre d&apos;affaires encaissé et commandes reçues.</p>
          </div>
          <button type="button" onClick={() => onGo("orders")} className="text-xs font-semibold text-[var(--bordeaux)] underline">
            Détail
          </button>
        </div>
        <div className="mt-4 flex h-36 items-end gap-1.5">
          {data.series.map((day) => {
            const height = Math.max(4, Math.round((day.revenue / maxRevenue) * 100));
            return (
              <div key={day.date} className="group flex min-w-0 flex-1 flex-col items-center justify-end gap-1" title={`${day.date} : ${formatPrice(day.revenue)} • ${day.orders} commande(s)`}>
                <div
                  className={`w-full rounded-t-md transition ${day.revenue > 0 ? "bg-[var(--bordeaux)]/80 group-hover:bg-[var(--bordeaux)]" : "bg-[var(--line)]"}`}
                  style={{ height: `${height}%` }}
                />
                <span className="hidden text-[9px] text-[var(--muted)] sm:block">{day.date.slice(8, 10)}</span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <div className="card-surface p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-lg font-semibold">Dernières commandes</h3>
            <button type="button" onClick={() => onGo("orders")} className="text-xs font-semibold text-[var(--bordeaux)] underline">
              Tout voir
            </button>
          </div>
          {data.orders.length === 0 ? (
            <p className="mt-4 text-sm text-[var(--muted)]">Aucune commande pour le moment.</p>
          ) : (
            <div className="mt-3 divide-y divide-[var(--line)]">
              {data.orders.slice(0, 5).map((order) => (
                <div key={order.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{order.customerName || "Cliente"}</p>
                    <p className="text-xs text-[var(--muted)]">{order.id} • {formatDate(order.createdAt)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold">{formatPrice(order.total)}</p>
                    <span className={`badge border ${orderTone(order.status)}`}>{order.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card-surface p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-lg font-semibold">Meilleures ventes</h3>
            <button type="button" onClick={() => onGo("products")} className="text-xs font-semibold text-[var(--bordeaux)] underline">
              Catalogue
            </button>
          </div>
          {data.topProducts.length === 0 ? (
            <p className="mt-4 text-sm text-[var(--muted)]">Les produits les plus vendus apparaîtront après les premières commandes.</p>
          ) : (
            <div className="mt-3 divide-y divide-[var(--line)]">
              {data.topProducts.map((product, index) => (
                <div key={product.name} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[var(--bg-soft)] text-xs font-semibold">{index + 1}</span>
                    <span className="truncate">{product.name}</span>
                  </div>
                  <span className="shrink-0 text-xs text-[var(--muted)]">{product.qty} vendu(s) • {formatPrice(product.revenue)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card-surface p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-lg font-semibold">Pages les plus vues</h3>
            <span className="badge bg-[var(--bg-soft)] text-[var(--muted)]">30 j</span>
          </div>
          {data.topPages.length === 0 ? (
            <p className="mt-4 text-sm text-[var(--muted)]">
              Les statistiques de visites apparaîtront dès les premières consultations du site.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-[var(--line)]">
              {data.topPages.map((page) => (
                <div key={page.path} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="truncate font-mono text-xs">{page.path === "/" ? "Accueil" : page.path}</span>
                  <span className="shrink-0 text-xs text-[var(--muted)]">{page.count} vue(s)</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <SeasonSummary onManage={() => onGo("seasons")} />

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <QuickCard title="Paiements" text={`${formatPrice(stats?.pendingAdvance ?? 0)} restent à encaisser.`} action="Suivre" onClick={() => onGo("payments")} />
        <QuickCard title="Avis clientes" text={`${stats?.pendingReviews ?? 0} avis attendent une modération.`} action="Modérer" onClick={() => onGo("reviews")} />
        <QuickCard title="Fidélité" text={`${stats?.loyaltyPoints ?? 0} points en circulation.`} action="Gérer" onClick={() => onGo("loyalty")} />
        <QuickCard title="Newsletter" text={`${stats?.subscribers ?? 0} abonnée(s) à relancer.`} action="Marketing" onClick={() => onGo("marketing")} />
      </section>
    </div>
  );
}

type SeasonRow = Season;

function SeasonSummary({ onManage }: { onManage: () => void }) {
  const [state, setState] = useState<{ active: SeasonRow | null; upcoming: { season: SeasonRow; days: number } | null } | null>(null);

  useEffect(() => {
    adminFetch<{ snapshot: { active: SeasonRow | null; upcoming: { season: SeasonRow; days: number } | null } }>("/api/admin/seasons")
      .then((result) => { if (result.data?.snapshot) setState(result.data.snapshot); })
      .catch(() => setState(null));
  }, []);

  return (
    <section className="card-surface p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="eyebrow">Saison en cours</p>
          {state?.active ? (
            <p className="mt-1 text-lg font-semibold">
              <span className="mr-1.5">{state.active.emoji}</span>
              {state.active.name}
              {state.active.manual && <span className="badge ml-2 bg-amber-100 text-amber-800">forcée</span>}
              {state.active.promoCode && <span className="badge ml-2 bg-[var(--bg-soft)] font-mono">{state.active.promoCode}</span>}
            </p>
          ) : (
            <p className="mt-1 text-sm text-[var(--muted)]">Aucune saison active — le bandeau automatique est masqué.</p>
          )}
          {state?.upcoming && (
            <p className="mt-1 text-xs text-[var(--muted)]">
              Prochaine : {state.upcoming.season.emoji} {state.upcoming.season.name} dans {state.upcoming.days} jour(s).
            </p>
          )}
        </div>
        <button type="button" onClick={onManage} className="btn-secondary !py-2 text-xs">
          Gérer les saisons
        </button>
      </div>
      {state?.active?.banner && <p className="mt-3 rounded-xl bg-[var(--bg-soft)] px-3 py-2 text-sm text-[var(--muted)]">{state.active.banner}</p>}
    </section>
  );
}

function QuickCard({ title, text, action, onClick }: { title: string; text: string; action: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="card-surface p-4 text-left transition hover:-translate-y-0.5">
      <p className="text-sm font-semibold">{title}</p>
      <p className="mt-1 text-xs leading-5 text-[var(--muted)]">{text}</p>
      <span className="mt-3 inline-block text-xs font-semibold text-[var(--bordeaux)] underline">{action}</span>
    </button>
  );
}

function ProductsPanel({
  products,
  source,
  onNew,
  onEdit,
  onArchive,
  onDelete,
  onGoStock,
}: {
  products: Product[];
  source: string;
  onNew: () => void;
  onEdit: (product: Product) => void;
  onArchive: (product: Product, active: boolean) => Promise<void>;
  onDelete: (product: Product) => Promise<void>;
  onGoStock: () => void;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Toutes");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((product) => {
      const matchesCategory = category === "Toutes" || product.category === category;
      const matchesQuery = !q || `${product.name} ${product.subcategory} ${product.colors.join(" ")}`.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [products, query, category]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Catalogue</p>
          <h2 className="title-display text-3xl">Produits</h2>
          <p className="mt-1 text-xs text-[var(--muted)]">
            {filtered.length} produit(s) • source : {source === "medusa" ? "Medusa" : source}
          </p>
        </div>
        <button type="button" onClick={onNew} className="btn-primary w-full sm:w-auto">+ Nouveau produit</button>
      </div>

      <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
        <input className="input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher un produit, une couleur…" />
        <select className="input sm:w-48" value={category} onChange={(event) => setCategory(event.target.value)}>
          <option>Toutes</option>
          <option>Chaussures</option>
          <option>Sacs &amp; Accessoires</option>
        </select>
        <button type="button" onClick={onGoStock} className="btn-secondary">Gérer le stock</button>
      </div>

      {filtered.length === 0 ? (
        <Empty title="Aucun produit" text="Modifiez la recherche ou ajoutez un nouveau produit avec ses photos." />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((product) => (
            <article key={product.id} className="card-surface overflow-hidden">
              <div className="flex gap-3 p-3">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[var(--bg-soft)]">
                  {product.images?.[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={product.images[0]} alt={product.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="grid h-full place-items-center text-xs text-[var(--muted)]">Sans photo</div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-sm font-semibold">{product.name}</p>
                  <p className="mt-0.5 text-xs text-[var(--muted)]">{product.category} · {product.subcategory || "—"}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-semibold">{formatPrice(product.price)}</span>
                    <span className={`badge ${product.stock <= 0 ? "bg-rose-100 text-rose-700" : product.stock <= 3 ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-700"}`}>
                      Stock {product.stock}
                    </span>
                    {product.active === false && <span className="badge bg-slate-100 text-slate-600">Brouillon</span>}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1.5 border-t border-[var(--line)] p-2">
                <button type="button" onClick={() => onEdit(product)} className="rounded-lg bg-[var(--bordeaux)] px-2 py-2 text-xs font-semibold text-white">
                  Modifier
                </button>
                <button type="button" onClick={() => void onArchive(product, product.active === false)} className="rounded-lg border border-[var(--line)] px-2 py-2 text-xs font-semibold">
                  {product.active === false ? "Publier" : "Dépublier"}
                </button>
                <Link href={`/produit/${product.slug}`} className="rounded-lg border border-[var(--line)] px-2 py-2 text-center text-xs font-semibold">
                  Voir la fiche
                </Link>
                <button type="button" onClick={() => void onDelete(product)} className="rounded-lg border border-red-200 px-2 py-2 text-xs font-semibold text-red-700">
                  Supprimer
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function StockPanel({
  products,
  onSaveStock,
  onToast,
  onError,
}: {
  products: Product[];
  onSaveStock: (product: Product, stock: number) => Promise<{ error?: string }>;
  onToast: (message: string) => void;
  onError: (message: string) => void;
}) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState("");

  const sorted = useMemo(
    () => [...products].sort((a, b) => a.stock - b.stock || a.name.localeCompare(b.name)),
    [products]
  );

  async function saveStock(product: Product) {
    const raw = drafts[product.id] ?? String(product.stock);
    const stock = Math.max(0, Math.round(Number(raw)));
    if (!Number.isFinite(stock)) {
      onError("Stock invalide.");
      return;
    }
    setSavingId(product.id);
    try {
      const result = await onSaveStock(product, stock);
      if (result.error) {
        onError(result.error);
        return;
      }
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[product.id];
        return next;
      });
      onToast("Stock mis à jour.");
    } finally {
      setSavingId("");
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="eyebrow">Inventaire</p>
        <h2 className="title-display text-3xl">Gestion du stock</h2>
        <p className="mt-1 text-xs text-[var(--muted)]">Les produits les plus proches de la rupture apparaissent en premier.</p>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <StatCard label="Produits" value={String(products.length)} />
        <StatCard label="≤ 3 unités" value={String(products.filter((p) => p.stock <= 3).length)} />
        <StatCard label="Ruptures" value={String(products.filter((p) => p.stock <= 0).length)} />
      </div>

      <div className="space-y-2">
        {sorted.map((product) => (
          <div key={product.id} className="card-surface flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-[var(--bg-soft)]">
                {product.images?.[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={product.images[0]} alt="" className="h-full w-full object-cover" />
                ) : null}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{product.name}</p>
                <p className="text-xs text-[var(--muted)]">{product.category} • {formatPrice(product.price)}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className={`badge ${product.stock <= 0 ? "bg-rose-100 text-rose-700" : product.stock <= 3 ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-700"}`}>
                {product.stock} en stock
              </span>
              <input
                inputMode="numeric"
                value={drafts[product.id] ?? String(product.stock)}
                onChange={(event) => setDrafts((prev) => ({ ...prev, [product.id]: event.target.value }))}
                className="input !w-24 !py-2 text-center"
                aria-label={`Stock de ${product.name}`}
              />
              <button
                type="button"
                onClick={() => void saveStock(product)}
                disabled={savingId === product.id}
                className="btn-primary !px-3 !py-2 text-xs disabled:opacity-60"
              >
                {savingId === product.id ? "…" : "Enregistrer"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function OrdersPanel({ data, onUpdate }: { data: AdminData; onUpdate: (order: AdminOrder, field: "status" | "payment_status", value: string) => Promise<void> }) {
  const [filter, setFilter] = useState("Toutes");
  const [pending, setPending] = useState("");
  const orders = data.orders.filter((order) => filter === "Toutes" || order.status === filter);

  async function handleUpdate(order: AdminOrder, field: "status" | "payment_status", value: string) {
    if (pending) return;
    if (field === "status" && (value === "Annulée" || value === "Remboursée")) {
      const label = value === "Annulée" ? "annuler" : "rembourser";
      if (!window.confirm(`Confirmer : ${label} la commande ${order.id} ?`)) return;
    }
    setPending(`${order.id}:${field}`);
    try {
      await onUpdate(order, field, value);
    } finally {
      setPending("");
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="eyebrow">Ventes</p>
        <h2 className="title-display text-3xl">Commandes</h2>
        <p className="mt-1 text-xs text-[var(--muted)]">{orders.length} commande(s) affichée(s) sur {data.orders.length}.</p>
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {["Toutes", ...ORDER_STATUSES].map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setFilter(status)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${
              filter === status ? "bg-[var(--bordeaux)] text-white" : "border border-[var(--line)] bg-white text-[var(--muted)]"
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      {orders.length === 0 ? (
        <Empty title="Aucune commande" text="Les commandes passées depuis le site apparaîtront ici avec leur avance et leur solde." />
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const paid = order.paymentStatus === "Avance reçue" || order.paymentStatus === "Payée";
            const busy = pending.startsWith(`${order.id}:`);
            return (
            <article key={order.id} className="card-surface p-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-sm font-semibold">{order.id}</p>
                  <p className="text-xs text-[var(--muted)]">{formatDate(order.createdAt)} • {order.city} / {order.commune}</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <span className={`badge border ${orderTone(order.status)}`}>{order.status}</span>
                  <span className={`badge border ${paymentTone(order.paymentStatus)}`}>{order.paymentStatus}</span>
                </div>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-[var(--bg-soft)] p-3 text-sm">
                  <p className="font-semibold">{order.customerName || "Cliente"}</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">{order.customerPhone || "Téléphone non renseigné"}</p>
                  <p className="text-xs text-[var(--muted)]">{order.address}</p>
                  {order.customerEmail && <p className="mt-1 text-xs text-[var(--muted)]">{order.customerEmail}</p>}
                  {order.customerPhone && (
                    <a
                      href={whatsappLink(order.customerPhone, `Bonjour ${order.customerName || ""}, nous vous contactons au sujet de votre commande ${order.id}.`)}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-block text-xs font-semibold text-[var(--bordeaux)] underline"
                    >
                      Contacter sur WhatsApp
                    </a>
                  )}
                </div>
                <div className="text-sm">
                  <div className="flex justify-between"><span className="text-[var(--muted)]">Sous-total</span><span>{formatPrice(order.subtotal)}</span></div>
                  <div className="flex justify-between"><span className="text-[var(--muted)]">Livraison</span><span>{formatPrice(order.shipping)}</span></div>
                  <div className="flex justify-between"><span className="text-[var(--muted)]">Remise</span><span>-{formatPrice(order.discount)}</span></div>
                  <div className="mt-1 flex justify-between border-t border-[var(--line)] pt-1 font-semibold"><span>Total</span><span>{formatPrice(order.total)}</span></div>
                  <div className="flex justify-between text-xs text-[var(--muted)]"><span>Avance</span><span>{formatPrice(order.advance)}</span></div>
                  <div className="flex justify-between text-xs text-[var(--muted)]"><span>Reste</span><span>{formatPrice(order.remaining)}</span></div>
                  <p className="mt-1 text-xs text-[var(--muted)]">Paiement : {order.paymentMethod || "—"}{order.promoCode ? ` • code ${order.promoCode}` : ""}</p>
                </div>
              </div>

              {order.items.length > 0 && (
                <div className="mt-3 space-y-1 border-t border-[var(--line)] pt-3">
                  {order.items.map((item, index) => (
                    <div key={`${order.id}-${index}`} className="flex justify-between gap-2 text-xs">
                      <span className="text-[var(--muted)]">{[item.name, item.size, item.color].filter(Boolean).join(" • ")} × {item.qty || 1}</span>
                      <span>{formatPrice((item.price || 0) * (item.qty || 1))}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleUpdate(order, "status", "Avance reçue")}
                  disabled={busy || order.status === "Avance reçue" || order.status === "En préparation" || order.status === "Expédiée" || order.status === "Livrée"}
                  className="rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
                >
                  {busy ? "…" : "✓ Valider"}
                </button>
                <button
                  type="button"
                  onClick={() => void handleUpdate(order, "status", "Expédiée")}
                  disabled={busy || !paid || order.status === "Expédiée" || order.status === "Livrée" || order.status === "Annulée"}
                  title={paid ? "Marquer la commande comme expédiée" : "Confirmez d'abord la réception de l'avance"}
                  className="rounded-full border border-[var(--line)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--text)] disabled:opacity-40"
                >
                  Expédier
                </button>
                <button
                  type="button"
                  onClick={() => void handleUpdate(order, "status", "Annulée")}
                  disabled={busy || order.status === "Annulée" || order.status === "Livrée"}
                  className="rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 disabled:opacity-40"
                >
                  ✕ Rejeter / Annuler
                </button>
              </div>

              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <Field label="Statut de la commande">
                  <select className="input !py-2 text-sm" value={order.status} disabled={busy} onChange={(event) => void handleUpdate(order, "status", event.target.value)}>
                    {ORDER_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                  </select>
                </Field>
                <Field label="Statut du paiement">
                  <select className="input !py-2 text-sm" value={order.paymentStatus} disabled={busy} onChange={(event) => void handleUpdate(order, "payment_status", event.target.value)}>
                    {PAYMENT_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                  </select>
                </Field>
              </div>
            </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

function PaymentsPanel({ data, onUpdate }: { data: AdminData; onUpdate: (order: AdminOrder, field: "status" | "payment_status", value: string) => Promise<void> }) {
  const byMethod = useMemo(() => {
    const map = new Map<string, { count: number; total: number }>();
    for (const order of data.orders) {
      const key = order.paymentMethod || "Non renseigné";
      const current = map.get(key) || { count: 0, total: 0 };
      map.set(key, { count: current.count + 1, total: current.total + order.total });
    }
    return Array.from(map.entries()).sort((a, b) => b[1].total - a[1].total);
  }, [data.orders]);

  const paid = data.orders.reduce((sum, order) => sum + order.advance, 0);
  const waiting = data.orders
    .filter((order) => !["Payée", "Remboursée"].includes(order.paymentStatus))
    .reduce((sum, order) => sum + order.remaining, 0);

  return (
    <div className="space-y-4">
      <div>
        <p className="eyebrow">Encaissements</p>
        <h2 className="title-display text-3xl">Paiements</h2>
        <p className="mt-1 text-xs text-[var(--muted)]">Avance de {site.advancePaymentPercent}% à la commande, reste à la livraison.</p>
      </div>

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <StatCard label="Avances reçues" value={formatPrice(paid)} />
        <StatCard label="Reste à encaisser" value={formatPrice(waiting)} />
        <StatCard label="Commandes" value={String(data.orders.length)} />
        <StatCard label="Panier moyen" value={formatPrice(data.orders.length ? Math.round(data.stats.revenue / data.orders.length) : 0)} />
      </div>

      <div className="card-surface p-4">
        <h3 className="text-lg font-semibold">Répartition par moyen de paiement</h3>
        {byMethod.length === 0 ? (
          <p className="mt-2 text-sm text-[var(--muted)]">Aucun paiement enregistré.</p>
        ) : (
          <div className="mt-3 divide-y divide-[var(--line)]">
            {byMethod.map(([method, values]) => (
              <div key={method} className="flex items-center justify-between py-2 text-sm">
                <span>{method}</span>
                <span className="text-[var(--muted)]">{values.count} commande(s) • {formatPrice(values.total)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-2">
        <h3 className="text-lg font-semibold">Suivi des soldes</h3>
        {data.orders.length === 0 ? (
          <Empty title="Aucun paiement" text="Les statuts de paiement des commandes apparaîtront ici." />
        ) : (
          data.orders.map((order) => (
            <div key={order.id} className="card-surface flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold">{order.id} • {order.customerName || "Cliente"}</p>
                <p className="text-xs text-[var(--muted)]">{order.paymentMethod || "—"} • reste {formatPrice(order.remaining)}</p>
              </div>
              <select className="input !py-2 text-sm sm:w-52" value={order.paymentStatus} onChange={(event) => void onUpdate(order, "payment_status", event.target.value)}>
                {PAYMENT_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
              </select>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function ReviewsPanel({ data, onUpdate }: { data: AdminData; onUpdate: (review: AdminReview, status: string) => Promise<void> }) {
  const [filter, setFilter] = useState("Tous");
  const reviews = data.reviews.filter((review) => filter === "Tous" || review.status === filter);

  return (
    <div className="space-y-4">
      <div>
        <p className="eyebrow">Modération</p>
        <h2 className="title-display text-3xl">Avis clientes</h2>
        <p className="mt-1 text-xs text-[var(--muted)]">Seuls les avis « Approuvé » sont publiés sur la boutique.</p>
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {["Tous", ...REVIEW_STATUSES].map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setFilter(status)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${
              filter === status ? "bg-[var(--bordeaux)] text-white" : "border border-[var(--line)] bg-white text-[var(--muted)]"
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      {reviews.length === 0 ? (
        <Empty title="Aucun avis" text="Les avis déposés par les clientes apparaîtront ici pour validation." />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {reviews.map((review) => (
            <article key={review.id} className="card-surface p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">{review.customerName || "Cliente"}</p>
                  <p className="text-xs text-[var(--muted)]">{review.productName}</p>
                </div>
                <span className={`badge border ${review.status === "Approuvé" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : review.status === "Rejeté" ? "border-rose-200 bg-rose-50 text-rose-700" : "border-amber-200 bg-amber-50 text-amber-800"}`}>
                  {review.status}
                </span>
              </div>
              <p className="mt-2 text-sm text-[var(--gold)]">{"★".repeat(review.rating)}{"☆".repeat(Math.max(0, 5 - review.rating))}</p>
              <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{review.comment}</p>
              {review.photoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={review.photoUrl} alt="Photo de l'avis" className="mt-3 h-28 w-full rounded-xl object-cover" />
              )}
              <div className="mt-3 flex gap-2">
                <button type="button" onClick={() => void onUpdate(review, "Approuvé")} className="flex-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white">
                  Approuver
                </button>
                <button type="button" onClick={() => void onUpdate(review, "Rejeté")} className="flex-1 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700">
                  Rejeter
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function LoyaltyPanel({ data, onAdjust }: { data: AdminData; onAdjust: (account: AdminLoyalty, points: number) => Promise<void> }) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  return (
    <div className="space-y-4">
      <div>
        <p className="eyebrow">Fidélité</p>
        <h2 className="title-display text-3xl">Programme fidélité</h2>
        <p className="mt-1 text-xs text-[var(--muted)]">1 point par tranche de 1 000 FCFA. Les points sont utilisables en réduction.</p>
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        {site.loyaltyRewards.map((reward) => (
          <div key={reward.points} className="card-surface p-4 text-center">
            <p className="text-2xl font-semibold text-[var(--bordeaux)]">{reward.points} pts</p>
            <p className="mt-1 text-sm text-[var(--muted)]">= {formatPrice(reward.amount)} de réduction</p>
          </div>
        ))}
      </div>

      <div className="card-surface overflow-hidden">
        <div className="border-b border-[var(--line)] px-4 py-3">
          <h3 className="text-lg font-semibold">Comptes fidélité</h3>
          <p className="text-xs text-[var(--muted)]">{data.loyalty.length} compte(s) • {data.stats.loyaltyPoints} points disponibles</p>
        </div>
        {data.loyalty.length === 0 ? (
          <p className="p-4 text-sm text-[var(--muted)]">Aucun compte fidélité pour le moment.</p>
        ) : (
          <div className="divide-y divide-[var(--line)]">
            {data.loyalty.map((account) => (
              <div key={account.userId} className="p-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold">{account.name} <span className="badge ml-1 bg-[var(--bg-soft)]">{loyaltyTier(account.lifetimePoints)}</span></p>
                    <p className="text-xs text-[var(--muted)]">{account.email || "Email non renseigné"}</p>
                  </div>
                  <div className="text-sm font-semibold">{account.points} pts</div>
                </div>
                <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
                  <input
                    inputMode="numeric"
                    className="input !py-2 sm:w-36"
                    placeholder="+/- points"
                    value={drafts[account.userId] ?? ""}
                    onChange={(event) => setDrafts((prev) => ({ ...prev, [account.userId]: event.target.value }))}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const points = Math.trunc(Number(drafts[account.userId] || 0));
                      void onAdjust(account, points);
                    }}
                    className="btn-secondary !py-2 text-xs"
                  >
                    Ajuster
                  </button>
                  <div className="flex gap-1.5">
                    <button type="button" onClick={() => void onAdjust(account, 50)} className="rounded-lg border border-[var(--line)] px-2 py-2 text-xs">+50</button>
                    <button type="button" onClick={() => void onAdjust(account, -50)} className="rounded-lg border border-[var(--line)] px-2 py-2 text-xs">-50</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function CustomersPanel({ data, onChangeRole }: { data: AdminData; onChangeRole: (profile: AdminProfile, role: "admin" | "customer") => Promise<void> }) {
  return (
    <div className="space-y-4">
      <div>
        <p className="eyebrow">Comptes</p>
        <h2 className="title-display text-3xl">Clientes & accès</h2>
        <p className="mt-1 text-xs text-[var(--muted)]">Un client connecté ne peut jamais ouvrir l&apos;administration.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {data.profiles.length === 0 ? (
          <div className="sm:col-span-2">
            <Empty title="Aucun compte" text="Les comptes créés depuis la page Mon compte apparaîtront ici." />
          </div>
        ) : (
          data.profiles.map((profile) => (
            <article key={profile.id} className="card-surface p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{profile.name}</p>
                  <p className="truncate text-xs text-[var(--muted)]">{profile.email || "Email non renseigné"}</p>
                  {profile.phone && <p className="text-xs text-[var(--muted)]">{profile.phone}</p>}
                </div>
                <span className={`badge ${profile.role === "admin" ? "bg-[var(--bordeaux)] text-white" : "bg-[var(--bg-soft)] text-[var(--muted)]"}`}>
                  {profile.role === "admin" ? "Admin" : "Cliente"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void onChangeRole(profile, profile.role === "admin" ? "customer" : "admin")}
                className="mt-3 w-full rounded-lg border border-[var(--line)] px-3 py-2 text-xs font-semibold"
              >
                {profile.role === "admin" ? "Retirer les droits admin" : "Promouvoir administratrice"}
              </button>
            </article>
          ))
        )}
      </div>
    </div>
  );
}

function MarketingPanel({ data }: { data: AdminData }) {
  const [copied, setCopied] = useState("");
  const promos = data.promos?.length
    ? data.promos
    : [{ code: site.promoLaunch.code, percent: site.promoLaunch.percent, name: "Offre de bienvenue", kind: "launch", emoji: "🎁" }];
  const promoCodes = promos.map((promo) => `${promo.code} (-${promo.percent}%)`).join(" • ");
  const promoMessage = `Bonjour ! Découvrez Chez Loulou : ${site.tagline}. Codes actifs : ${promoCodes}. Livraison Abidjan/CI, paiement Mobile Money. ${site.url}`;
  const emails = data.newsletter.map((subscriber) => subscriber.email).filter(Boolean);

  async function copy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      window.setTimeout(() => setCopied(""), 2000);
    } catch {
      setCopied("");
    }
  }

  function exportCsv() {
    const rows = ["email,source,active,inscription", ...data.newsletter.map((subscriber) =>
      [subscriber.email, subscriber.source, subscriber.active ? "oui" : "non", subscriber.createdAt].join(",")
    )];
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `newsletter-chez-loulou-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="eyebrow">Communication</p>
        <h2 className="title-display text-3xl">Marketing</h2>
        <p className="mt-1 text-xs text-[var(--muted)]">Newsletter, codes promo et outils prêts à partager sur WhatsApp.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Abonnées" value={String(data.stats.subscribers)} hint="Newsletter active" />
        <StatCard label="Collectées" value={String(data.newsletter.length)} hint="Depuis l'ouverture" />
        <StatCard label="Code de bienvenue" value={site.promoLaunch.code} hint={`-${site.promoLaunch.percent}%`} />
        <StatCard label="Code saisonnier" value={data.activeSeason?.promoCode || "Aucun"} hint={data.activeSeason ? `${data.activeSeason.emoji} ${data.activeSeason.name}` : "Voir l'onglet Saisons"} />
      </div>

      <div className="card-surface p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-lg font-semibold">Newsletter</h3>
            <p className="text-xs text-[var(--muted)]">{emails.length} adresse(s) collectée(s) sur le site.</p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => void copy(emails.join(", "), "emails")} disabled={!emails.length} className="btn-secondary !py-2 text-xs disabled:opacity-50">
              {copied === "emails" ? "Copié !" : "Copier les emails"}
            </button>
            <button type="button" onClick={exportCsv} disabled={!emails.length} className="btn-primary !py-2 text-xs disabled:opacity-50">
              Export CSV
            </button>
          </div>
        </div>
        {emails.length === 0 ? (
          <p className="mt-3 rounded-xl bg-[var(--bg-soft)] px-3 py-3 text-sm text-[var(--muted)]">
            Aucune inscription pour l&apos;instant. Le formulaire est actif sur la page d&apos;accueil.
          </p>
        ) : (
          <div className="mt-3 max-h-64 divide-y divide-[var(--line)] overflow-y-auto">
            {data.newsletter.slice(0, 100).map((subscriber) => (
              <div key={subscriber.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span className="truncate">{subscriber.email}</span>
                <span className="shrink-0 text-xs text-[var(--muted)]">{formatDate(subscriber.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="card-surface p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Codes actifs</p>
          <div className="mt-2 space-y-1.5">
            {promos.slice(0, 6).map((promo) => (
              <button
                key={promo.code}
                type="button"
                onClick={() => void copy(promo.code, `promo:${promo.code}`)}
                className="flex w-full items-center justify-between gap-2 rounded-xl bg-[var(--bg-soft)] px-3 py-2 text-left text-sm hover:bg-[var(--line)]"
              >
                <span className="font-mono font-semibold text-[var(--bordeaux)]">{promo.code}</span>
                <span className="text-xs text-[var(--muted)]">{copied === `promo:${promo.code}` ? "Copié !" : `-${promo.percent}%`}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="card-surface p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Message prêt à partager</p>
          <p className="mt-2 line-clamp-4 text-sm leading-6 text-[var(--muted)]">{promoMessage}</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => void copy(promoMessage, "message")} className="btn-secondary !py-2 text-xs">
              {copied === "message" ? "Copié !" : "Copier"}
            </button>
            <a href={whatsappLink(site.whatsapp, promoMessage)} target="_blank" rel="noreferrer" className="btn-primary !py-2 text-xs">
              WhatsApp
            </a>
          </div>
        </div>
      </div>

      <div className="card-surface p-4">
        <h3 className="text-lg font-semibold">Livraison & communes</h3>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {deliveryZones.map((zone) => (
            <div key={zone.name} className="flex items-center justify-between rounded-xl border border-[var(--line)] px-3 py-2 text-sm">
              <span>{zone.name}</span>
              <span className="text-[var(--muted)]">{formatPrice(zone.fee)} • {zone.delay}</span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-[var(--muted)]">Livraison offerte dès {formatPrice(site.freeShippingFrom)}.</p>
      </div>

      <div className="card-surface p-4">
        <h3 className="text-lg font-semibold">Contacts de la boutique</h3>
        <div className="mt-2 space-y-1 text-sm text-[var(--muted)]">
          <p>WhatsApp : {site.whatsapp} / {site.whatsapp2}</p>
          <p>Mobile Money : {site.mobileMoneyNumber1} / {site.mobileMoneyNumber2}</p>
          <p>{site.address}, {site.city} • {site.hours}</p>
        </div>
      </div>
    </div>
  );
}

function AiPanel({
  status,
  testing,
  testMessage,
  onReload,
  onTest,
}: {
  status: AiStatus | null;
  testing: boolean;
  testMessage: string;
  onReload: () => Promise<void>;
  onTest: () => Promise<void>;
}) {
  return (
    <div className="space-y-4">
      <div>
        <p className="eyebrow">Assistant</p>
        <h2 className="title-display text-3xl">Intelligence artificielle</h2>
        <p className="mt-1 text-xs text-[var(--muted)]">Connectez un fournisseur compatible OpenAI à la conseillère LouLou.</p>
      </div>

      <div className="card-surface p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold">
              État :{" "}
              <span className={status?.configured ? "text-emerald-700" : "text-amber-700"}>
                {status ? (status.configured ? "configuré" : "non configuré") : "chargement…"}
              </span>
            </p>
            {status && (
              <p className="mt-1 text-xs text-[var(--muted)]">
                Fournisseur : {status.provider} • Modèle : {status.model} • Clé : {status.keyHint}
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => void onReload()} className="btn-secondary !py-2 text-xs">Actualiser</button>
            <button type="button" onClick={() => void onTest()} disabled={testing || !status?.configured} className="btn-primary !py-2 text-xs disabled:opacity-50">
              {testing ? "Test…" : "Tester la connexion"}
            </button>
          </div>
        </div>
        {testMessage && (
          <p className="mt-3 rounded-xl bg-[var(--bg-soft)] px-3 py-2 text-sm text-[var(--muted)]">{testMessage}</p>
        )}
        {status && (
          <div className="mt-4 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
              Ordre de secours — {status.providerCount} configuré{status.providerCount > 1 ? "s" : ""} / {status.providers.length}
            </p>
            {status.providers.map((provider, index) => (
              <div
                key={`${provider.provider}-${provider.baseUrl}`}
                className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--line)] px-3 py-2 text-xs"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--bg-soft)] font-semibold">
                  {index + 1}
                </span>
                <span className="font-semibold">{provider.label}</span>
                <span
                  className={
                    provider.configured
                      ? "rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700"
                      : "rounded-full bg-amber-50 px-2 py-0.5 font-semibold text-amber-700"
                  }
                >
                  {provider.configured ? "prêt" : "clé manquante"}
                </span>
                <span className="w-full break-all text-[var(--muted)] sm:ml-auto sm:w-auto sm:text-right">
                  {provider.model}
                  {provider.keyHint !== "non renseignée" ? ` • ${provider.keyHint}` : ""}
                </span>
              </div>
            ))}
            <p className="text-[11px] leading-5 text-[var(--muted)]">
              Ordre lu depuis <code>AI_PROVIDER_ORDER</code> : {status.env.order}. Les clés restent côté serveur,
              elles ne sont jamais envoyées au navigateur.
            </p>
          </div>
        )}
      </div>

      <div className="card-surface p-4 sm:p-5">
        <h3 className="text-lg font-semibold">Cascade gratuite : Gemini → Groq → Cloudflare</h3>
        <p className="mt-1 text-xs leading-5 text-[var(--muted)]">
          Les trois services parlent le même protocole OpenAI. Si l&apos;un est saturé (erreur 429) ou tombe,
          LouLou essaie automatiquement le suivant, puis les réponses locales. Tu peux activer un seul,
          deux ou les trois fournisseurs : la cascade s&apos;adapte aux clés présentes.
        </p>

        <ol className="mt-3 space-y-2 text-sm leading-6 text-[var(--muted)]">
          <li><strong className="text-[var(--text)]">1.</strong> Crée une clé gratuite chez chaque fournisseur voulu (aucune carte bancaire).</li>
          <li><strong className="text-[var(--text)]">2.</strong> Colle les variables ci-dessous dans Vercel → Settings → Environment Variables (Production).</li>
          <li><strong className="text-[var(--text)]">3.</strong> Redéploie, puis clique sur « Tester la connexion ».</li>
        </ol>

        <pre className="mt-3 overflow-x-auto rounded-xl bg-[#2b211d] p-4 text-xs leading-6 text-[#f5ece6]">
{`# Ordre de la cascade (du plus prioritaire au secours)
AI_PROVIDER_ORDER=gemini,groq,cloudflare

# 1. Google Gemini — https://aistudio.google.com/apikey
GEMINI_API_KEY=AIza...
GEMINI_MODEL=gemini-3.5-flash-lite

# 2. Groq — https://console.groq.com/keys
GROQ_API_KEY=gsk_...
GROQ_MODEL=openai/gpt-oss-120b

# 3. Cloudflare Workers AI — https://dash.cloudflare.com
CLOUDFLARE_ACCOUNT_ID=...
CLOUDFLARE_API_TOKEN=...
CLOUDFLARE_MODEL=@cf/meta/llama-3.3-70b-instruct-fp8-fast`}
        </pre>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-xs">
            <thead className="text-[var(--muted)]">
              <tr>
                <th className="pb-2">Fournisseur</th>
                <th className="pb-2">Gratuit</th>
                <th className="pb-2">Modèle conseillé</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              <tr>
                <td className="py-2">Google Gemini</td>
                <td className="py-2">~15 req/min, ~1 500/jour</td>
                <td className="py-2">gemini-3.5-flash-lite</td>
              </tr>
              <tr>
                <td className="py-2">Groq</td>
                <td className="py-2">30 req/min, 1 000/jour</td>
                <td className="py-2">openai/gpt-oss-120b</td>
              </tr>
              <tr>
                <td className="py-2">Cloudflare Workers AI</td>
                <td className="py-2">10 000 neurons/jour</td>
                <td className="py-2">@cf/meta/llama-3.3-70b-instruct-fp8-fast</td>
              </tr>
            </tbody>
          </table>
        </div>

        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-3 text-xs leading-5 text-amber-800">
          <strong>OpenCode</strong> reste possible en secours manuel : renseigne <code>AI_BASE_URL=https://opencode.ai/inference/openai/v1</code>,
          <code>AI_API_KEY</code> et <code>AI_MODEL</code> (modèle payant ou Go, les modèles <code>-free</code> ne marchent que dans le client OpenCode).
          Si tu ajoutes cette configuration, retire l&apos;ancienne clé OpenAI : elle renvoie actuellement une erreur 429.
        </p>
      </div>

      <div className="card-surface p-4">
        <h3 className="text-lg font-semibold">Bon à savoir</h3>
        <ul className="mt-2 space-y-2 text-sm leading-6 text-[var(--muted)]">
          <li>• Le widget utilise le catalogue Medusa/Supabase actif et les informations de paiement de la boutique.</li>
          <li>• Un fournisseur en erreur 429 est mis en pause 5 minutes, un autre échec 1 minute, pour préserver les quotas.</li>
          <li>• Le chat est limité à 30 messages par tranche de 10 minutes et par adresse IP.</li>
          <li>• En cas d&apos;indisponibilité totale, le site bascule automatiquement sur les réponses locales prévues.</li>
          <li>• Les modèles et clés ne sont jamais exposés dans le navigateur.</li>
        </ul>
      </div>
    </div>
  );
}

const MONTHS = [
  "janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre",
];

type SeasonDraft = {
  id: string;
  name: string;
  emoji: string;
  banner: string;
  promoCode: string;
  discountPercent: number;
  theme: string;
  kind: "season" | "event";
  startRule: SeasonRuleType;
  startMonth: number;
  startDay: number;
  startWeekday: number;
  startNth: number;
  startOffset: number;
  startIslamicMonth: number;
  startIslamicDay: number;
  endRule: SeasonRuleType;
  endMonth: number;
  endDay: number;
  endWeekday: number;
  endNth: number;
  endOffset: number;
  endIslamicMonth: number;
  endIslamicDay: number;
  active: boolean;
  priority: number;
  manual: boolean;
};

type RuleValue = {
  rule: SeasonRuleType;
  month: number;
  day: number;
  weekday: number;
  nth: number;
  offset: number;
  islamicMonth: number;
  islamicDay: number;
};

function blankSeason(): SeasonDraft {
  const today = new Date();
  return {
    id: "",
    name: "",
    emoji: "✨",
    banner: "",
    promoCode: "",
    discountPercent: 10,
    theme: "custom",
    kind: "season",
    startRule: "fixed",
    startMonth: today.getMonth() + 1,
    startDay: today.getDate(),
    startWeekday: 0,
    startNth: 1,
    startOffset: 0,
    startIslamicMonth: 9,
    startIslamicDay: 1,
    endRule: "fixed",
    endMonth: today.getMonth() + 1,
    endDay: Math.min(28, today.getDate() + 7),
    endWeekday: 0,
    endNth: 1,
    endOffset: 0,
    endIslamicMonth: 9,
    endIslamicDay: 30,
    active: true,
    priority: 10,
    manual: false,
  };
}

function seasonPeriodLabel(season: SeasonRow): string {
  return seasonPeriod(season);
}

function RuleEditor({
  title,
  value,
  onChange,
}: {
  title: string;
  value: RuleValue;
  onChange: (value: RuleValue) => void;
}) {
  const set = (patch: Partial<RuleValue>) => onChange({ ...value, ...patch });

  return (
    <div className="rounded-2xl border border-[var(--line)] p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-sm font-semibold">{title}</p>
        <select
          className="input !w-auto !py-1.5 text-xs"
          value={value.rule}
          onChange={(event) => set({ rule: event.target.value as SeasonRuleType })}
        >
          {SEASON_RULE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
      </div>

      {value.rule === "fixed" && (
        <div className="grid grid-cols-2 gap-2">
          <Field label="Mois">
            <select className="input" value={value.month} onChange={(event) => set({ month: Number(event.target.value) })}>
              {MONTHS.map((month, index) => <option key={month} value={index + 1}>{month}</option>)}
            </select>
          </Field>
          <Field label="Jour">
            <input type="number" min={1} max={31} className="input" value={value.day} onChange={(event) => set({ day: Number(event.target.value) })} />
          </Field>
        </div>
      )}

      {(value.rule === "nth-weekday" || value.rule === "last-weekday") && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Field label="Mois">
            <select className="input" value={value.month} onChange={(event) => set({ month: Number(event.target.value) })}>
              {MONTHS.map((month, index) => <option key={month} value={index + 1}>{month}</option>)}
            </select>
          </Field>
          <Field label="Jour de la semaine">
            <select className="input" value={value.weekday} onChange={(event) => set({ weekday: Number(event.target.value) })}>
              {WEEKDAY_OPTIONS.map((day) => <option key={day.value} value={day.value}>{day.label}</option>)}
            </select>
          </Field>
          <Field label="Rang">
            <select
              className="input"
              value={value.rule === "last-weekday" ? -1 : value.nth}
              onChange={(event) => set({ nth: Number(event.target.value), rule: Number(event.target.value) === -1 ? "last-weekday" : "nth-weekday" })}
            >
              <option value={1}>1er</option>
              <option value={2}>2e</option>
              <option value={3}>3e</option>
              <option value={4}>4e</option>
              <option value={5}>5e</option>
              <option value={-1}>Dernier</option>
            </select>
          </Field>
          <Field label="Décalage (jours)">
            <input type="number" min={-120} max={120} className="input" value={value.offset} onChange={(event) => set({ offset: Number(event.target.value) })} />
          </Field>
        </div>
      )}

      {value.rule === "easter" && (
        <Field label="Décalage par rapport à Pâques (jours)">
          <input type="number" min={-120} max={120} className="input" value={value.offset} onChange={(event) => set({ offset: Number(event.target.value) })} />
          <p className="mt-1 text-[11px] text-[var(--muted)]">Exemple : Vendredi saint = -2, Ascension = +39, Pentecôte = +49.</p>
        </Field>
      )}

      {value.rule === "islamic" && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Field label="Mois lunaire">
            <select className="input" value={value.islamicMonth} onChange={(event) => set({ islamicMonth: Number(event.target.value) })}>
              {ISLAMIC_MONTHS.map((month, index) => <option key={month} value={index + 1}>{index + 1}. {month}</option>)}
            </select>
          </Field>
          <Field label="Jour">
            <input type="number" min={1} max={30} className="input" value={value.islamicDay} onChange={(event) => set({ islamicDay: Number(event.target.value) })} />
          </Field>
          <Field label="Décalage (jours)">
            <input type="number" min={-120} max={120} className="input" value={value.offset} onChange={(event) => set({ offset: Number(event.target.value) })} />
          </Field>
        </div>
      )}
    </div>
  );
}

function SeasonsPanel({ onToast, onError }: { onToast: (message: string) => void; onError: (message: string) => void }) {
  const [seasons, setSeasons] = useState<SeasonRow[]>([]);
  const [snapshot, setSnapshot] = useState<{ active: SeasonRow | null; upcoming: { season: SeasonRow; days: number } | null } | null>(null);
  const [draft, setDraft] = useState<SeasonDraft>(blankSeason);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const result = await adminFetch<{ seasons: SeasonRow[]; snapshot: { active: SeasonRow | null; upcoming: { season: SeasonRow; days: number } | null } }>("/api/admin/seasons");
    if (result.error) {
      onError(result.error);
    } else if (result.data) {
      setSeasons(result.data.seasons || []);
      setSnapshot(result.data.snapshot || null);
    }
    setLoading(false);
  }, [onError]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  function edit(season: SeasonRow) {
    setDraft({
      id: season.id,
      name: season.name,
      emoji: season.emoji,
      banner: season.banner,
      promoCode: season.promoCode || "",
      discountPercent: season.discountPercent,
      theme: season.theme,
      kind: season.kind,
      startRule: season.startRule,
      startMonth: season.startMonth,
      startDay: season.startDay,
      startWeekday: season.startWeekday,
      startNth: season.startNth,
      startOffset: season.startOffset,
      startIslamicMonth: season.startIslamicMonth,
      startIslamicDay: season.startIslamicDay,
      endRule: season.endRule,
      endMonth: season.endMonth,
      endDay: season.endDay,
      endWeekday: season.endWeekday,
      endNth: season.endNth,
      endOffset: season.endOffset,
      endIslamicMonth: season.endIslamicMonth,
      endIslamicDay: season.endIslamicDay,
      active: season.active,
      priority: season.priority,
      manual: season.manual,
    });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function save() {
    if (!draft.name.trim()) {
      onError("Le nom de la saison est obligatoire.");
      return;
    }
    setSaving(true);
    const result = await adminFetch<{ seasons: SeasonRow[] }>("/api/admin/seasons", {
      method: "POST",
      body: JSON.stringify(draft),
    });
    setSaving(false);
    if (result.error) {
      onError(result.error);
      return;
    }
    if (result.data?.seasons) setSeasons(result.data.seasons);
    setShowForm(false);
    setDraft(blankSeason());
    onToast(draft.id ? "Saison mise à jour." : "Saison créée.");
    void load();
  }

  async function toggle(season: SeasonRow, patch: { active?: boolean; manual?: boolean }) {
    const result = await adminFetch<{ seasons: SeasonRow[] }>("/api/admin/seasons", {
      method: "PATCH",
      body: JSON.stringify({ id: season.id, ...patch }),
    });
    if (result.error) {
      onError(result.error);
      return;
    }
    if (result.data?.seasons) setSeasons(result.data.seasons);
    onToast(patch.manual ? "Saison forcée manuellement." : "Saison mise à jour.");
    void load();
  }

  async function remove(season: SeasonRow) {
    if (!window.confirm(`Supprimer définitivement la saison « ${season.name} » ?`)) return;
    const result = await adminFetch<{ seasons: SeasonRow[] }>(`/api/admin/seasons?id=${encodeURIComponent(season.id)}`, {
      method: "DELETE",
    });
    if (result.error) {
      onError(result.error);
      return;
    }
    if (result.data?.seasons) setSeasons(result.data.seasons);
    onToast("Saison supprimée.");
    void load();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Calendrier commercial</p>
          <h2 className="title-display text-3xl">Saisons &amp; événements</h2>
          <p className="mt-1 text-xs text-[var(--muted)]">Le bandeau et la vitrine s&apos;adaptent automatiquement au calendrier (dates fixes, jours de semaine, Pâques, Ramadan, Aïd…). Vous pouvez aussi forcer une période manuellement.</p>
        </div>
        <button
          type="button"
          onClick={() => { setDraft(blankSeason()); setShowForm((value) => !value); }}
          className="btn-primary w-full sm:w-auto"
        >
          {showForm ? "Fermer le formulaire" : "+ Nouvelle saison"}
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="card-surface p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Saison active</p>
          {snapshot?.active ? (
            <p className="mt-2 text-lg font-semibold">
              <span className="mr-1.5">{snapshot.active.emoji}</span>
              {snapshot.active.name}
              {snapshot.active.manual && <span className="badge ml-2 bg-amber-100 text-amber-800">forcée</span>}
            </p>
          ) : (
            <p className="mt-2 text-sm text-[var(--muted)]">Aucune saison active.</p>
          )}
          {snapshot?.active?.promoCode && <p className="mt-1 text-xs text-[var(--muted)]">Code : {snapshot.active.promoCode} • -{snapshot.active.discountPercent}%</p>}
        </div>
        <div className="card-surface p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Prochaine saison</p>
          {snapshot?.upcoming ? (
            <p className="mt-2 text-sm">
              <span className="mr-1.5">{snapshot.upcoming.season.emoji}</span>
              <strong>{snapshot.upcoming.season.name}</strong> dans {snapshot.upcoming.days} jour(s)
            </p>
          ) : (
            <p className="mt-2 text-sm text-[var(--muted)]">Aucune saison à venir programmée.</p>
          )}
        </div>
      </div>

      {showForm && (
        <div className="card-surface space-y-3 p-4 sm:p-5">
          <h3 className="text-lg font-semibold">{draft.id ? "Modifier la saison" : "Créer une saison"}</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nom">
              <input className="input" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="Ex : Fête des pères" />
            </Field>
            <Field label="Emoji">
              <input className="input" value={draft.emoji} onChange={(event) => setDraft({ ...draft, emoji: event.target.value })} maxLength={8} />
            </Field>
          </div>
          <Field label="Texte du bandeau">
            <textarea className="input min-h-[80px]" value={draft.banner} onChange={(event) => setDraft({ ...draft, banner: event.target.value })} placeholder="Ex : Offrez-lui une tenue élégante pour la fête des pères." />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Type">
              <select className="input" value={draft.kind} onChange={(event) => setDraft({ ...draft, kind: event.target.value === "event" ? "event" : "season" })}>
                <option value="season">Saison</option>
                <option value="event">Événement</option>
              </select>
            </Field>
            <Field label="Code promo">
              <input className="input" value={draft.promoCode} onChange={(event) => setDraft({ ...draft, promoCode: event.target.value.toUpperCase() })} placeholder="PAPAS10" />
            </Field>
            <Field label="Réduction (%)">
              <input type="number" min={0} max={90} className="input" value={draft.discountPercent} onChange={(event) => setDraft({ ...draft, discountPercent: Number(event.target.value) })} />
            </Field>
            <Field label="Thème visuel">
              <select className="input" value={draft.theme} onChange={(event) => setDraft({ ...draft, theme: event.target.value })}>
                {SEASON_THEME_OPTIONS.map((theme) => <option key={theme.value} value={theme.value}>{theme.label}</option>)}
              </select>
            </Field>
          </div>

          <div className="grid gap-3 lg:grid-cols-2">
            <RuleEditor
              title="Début de la période"
              value={{
                rule: draft.startRule,
                month: draft.startMonth,
                day: draft.startDay,
                weekday: draft.startWeekday,
                nth: draft.startNth,
                offset: draft.startOffset,
                islamicMonth: draft.startIslamicMonth,
                islamicDay: draft.startIslamicDay,
              }}
              onChange={(value) => setDraft({
                ...draft,
                startRule: value.rule,
                startMonth: value.month,
                startDay: value.day,
                startWeekday: value.weekday,
                startNth: value.nth,
                startOffset: value.offset,
                startIslamicMonth: value.islamicMonth,
                startIslamicDay: value.islamicDay,
              })}
            />
            <RuleEditor
              title="Fin de la période"
              value={{
                rule: draft.endRule,
                month: draft.endMonth,
                day: draft.endDay,
                weekday: draft.endWeekday,
                nth: draft.endNth,
                offset: draft.endOffset,
                islamicMonth: draft.endIslamicMonth,
                islamicDay: draft.endIslamicDay,
              }}
              onChange={(value) => setDraft({
                ...draft,
                endRule: value.rule,
                endMonth: value.month,
                endDay: value.day,
                endWeekday: value.weekday,
                endNth: value.nth,
                endOffset: value.offset,
                endIslamicMonth: value.islamicMonth,
                endIslamicDay: value.islamicDay,
              })}
            />
          </div>
          <p className="rounded-xl bg-[var(--bg-soft)] px-3 py-2 text-xs leading-5 text-[var(--muted)]">
            Les dates se répètent automatiquement chaque année. Pour un événement d&apos;un seul jour, utilisez la même règle au début et à la fin.
            Ramadan et Aïd suivent le calendrier lunaire ; l&apos;administration peut toujours forcer la période exacte.
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Priorité">
              <input type="number" min={0} max={1000} className="input" value={draft.priority} onChange={(event) => setDraft({ ...draft, priority: Number(event.target.value) })} />
            </Field>
            <label className="flex items-center gap-2 self-end rounded-xl border border-[var(--line)] px-3 py-2 text-sm">
              <input type="checkbox" checked={draft.active} onChange={(event) => setDraft({ ...draft, active: event.target.checked })} />
              Saison activée
            </label>
            <label className="flex items-center gap-2 self-end rounded-xl border border-[var(--line)] px-3 py-2 text-sm">
              <input type="checkbox" checked={draft.manual} onChange={(event) => setDraft({ ...draft, manual: event.target.checked })} />
              Forcer dès maintenant
            </label>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => void save()} disabled={saving} className="btn-primary flex-1 disabled:opacity-60">
              {saving ? "Enregistrement…" : draft.id ? "Enregistrer les modifications" : "Créer la saison"}
            </button>
            <button type="button" onClick={() => { setShowForm(false); setDraft(blankSeason()); }} className="btn-secondary">Annuler</button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="card-surface p-8 text-center text-sm text-[var(--muted)]">Chargement des saisons…</div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {seasons.map((season) => (
            <article key={season.id} className={`card-surface p-4 ${season.manual ? "ring-2 ring-amber-300" : ""}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold"><span className="mr-1.5">{season.emoji}</span>{season.name}</p>
                  <p className="text-xs text-[var(--muted)]">{seasonPeriodLabel(season)} • priorité {season.priority}</p>
                </div>
                <span className={`badge ${season.active ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                  {season.active ? "Active" : "Inactive"}
                </span>
              </div>
              <p className="mt-2 line-clamp-3 text-xs leading-5 text-[var(--muted)]">{season.banner || "Aucun texte de bandeau."}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <span className="badge bg-[var(--bg-soft)]">{season.kind === "event" ? "Événement" : "Saison"}</span>
                {season.promoCode && <span className="badge bg-[var(--bg-soft)] font-mono">{season.promoCode}</span>}
                <span className="badge bg-[var(--bg-soft)]">-{season.discountPercent}%</span>
                {season.manual && <span className="badge bg-amber-100 text-amber-800">Forcée</span>}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-1.5">
                <button type="button" onClick={() => edit(season)} className="rounded-lg bg-[var(--bordeaux)] px-2 py-2 text-xs font-semibold text-white">Modifier</button>
                <button type="button" onClick={() => void toggle(season, { active: !season.active })} className="rounded-lg border border-[var(--line)] px-2 py-2 text-xs font-semibold">
                  {season.active ? "Désactiver" : "Activer"}
                </button>
                <button type="button" onClick={() => void toggle(season, { manual: !season.manual })} className="rounded-lg border border-[var(--line)] px-2 py-2 text-xs font-semibold">
                  {season.manual ? "Retirer le forçage" : "Forcer"}
                </button>
                <button type="button" onClick={() => void remove(season)} className="rounded-lg border border-red-200 px-2 py-2 text-xs font-semibold text-red-700">
                  Supprimer
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function SettingsPanel({ data, user, source }: { data: AdminData; user: AdminUser; source: string }) {
  const [resetState, setResetState] = useState("");
  const [resetting, setResetting] = useState(false);

  async function resetPassword() {
    if (!supabase) {
      setResetState("Supabase n'est pas configuré.");
      return;
    }
    setResetting(true);
    setResetState("");
    const origin = typeof window !== "undefined" ? window.location.origin : site.url;
    const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
      redirectTo: `${origin}/compte?reset=1`,
    });
    setResetting(false);
    setResetState(error ? error.message : "Un email de réinitialisation vient d'être envoyé.");
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="eyebrow">Configuration</p>
        <h2 className="title-display text-3xl">Paramètres</h2>
        <p className="mt-1 text-xs text-[var(--muted)]">Compte administrateur, catalogue et informations de la boutique.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="card-surface p-4">
          <h3 className="text-lg font-semibold">Compte administrateur</h3>
          <p className="mt-2 text-sm">{user.name}</p>
          <p className="text-xs text-[var(--muted)]">{user.email}</p>
          <button type="button" onClick={() => void resetPassword()} disabled={resetting} className="btn-secondary mt-3 w-full !py-2 text-xs disabled:opacity-60">
            {resetting ? "Envoi…" : "Recevoir un lien de réinitialisation"}
          </button>
          {resetState && <p className="mt-2 text-xs text-[var(--muted)]">{resetState}</p>}
        </div>
        <div className="card-surface p-4">
          <h3 className="text-lg font-semibold">Catalogue</h3>
          <p className="mt-2 text-sm">Source active : <strong>{source === "medusa" ? "Medusa" : source}</strong></p>
          <p className="mt-1 text-xs text-[var(--muted)]">Medusa reste la source prioritaire. Les produits, prix et stocks y sont gérés.</p>
          <Link href="/admin/produits" className="btn-secondary mt-3 block w-full !py-2 text-center text-xs">Gérer les produits</Link>
        </div>
      </div>

      <div className="card-surface p-4">
        <h3 className="text-lg font-semibold">Boutique</h3>
        <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
          <div className="rounded-xl bg-[var(--bg-soft)] px-3 py-2"><span className="text-[var(--muted)]">Nom :</span> {site.name}</div>
          <div className="rounded-xl bg-[var(--bg-soft)] px-3 py-2"><span className="text-[var(--muted)]">Slogan :</span> {site.tagline}</div>
          <div className="rounded-xl bg-[var(--bg-soft)] px-3 py-2"><span className="text-[var(--muted)]">WhatsApp :</span> {site.whatsapp} / {site.whatsapp2}</div>
          <div className="rounded-xl bg-[var(--bg-soft)] px-3 py-2"><span className="text-[var(--muted)]">Emails :</span> {site.email} / {site.email2}</div>
          <div className="rounded-xl bg-[var(--bg-soft)] px-3 py-2"><span className="text-[var(--muted)]">Adresse :</span> {site.address}, {site.city}</div>
          <div className="rounded-xl bg-[var(--bg-soft)] px-3 py-2"><span className="text-[var(--muted)]">Horaires :</span> {site.hours}</div>
        </div>
      </div>

      <div className="card-surface p-4">
        <h3 className="text-lg font-semibold">Règles commerciales</h3>
        <div className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
          <p>Avance à la commande : <strong>{site.advancePaymentPercent}%</strong></p>
          <p>Livraison offerte dès : <strong>{formatPrice(site.freeShippingFrom)}</strong></p>
          <p>Points fidélité : <strong>{site.loyaltyPointsPerThousand} pt / 1 000 FCFA</strong></p>
          <p>Récompenses : <strong>{site.loyaltyRewards.map((reward) => `${reward.points} pts = ${formatPrice(reward.amount)}`).join(" • ")}</strong></p>
        </div>
      </div>

      <div className="card-surface p-4">
        <h3 className="text-lg font-semibold">Activité</h3>
        <div className="mt-2 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
          <p><strong>{data.stats.ordersCount}</strong> commandes</p>
          <p><strong>{data.stats.customers}</strong> clientes</p>
          <p><strong>{data.stats.subscribers}</strong> abonnées</p>
          <p><strong>{data.stats.approvedReviews}</strong> avis publiés</p>
        </div>
      </div>
    </div>
  );
}
