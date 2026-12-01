"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Product } from "@/data/catalog";
import { formatPrice } from "@/data/catalog";
import { useAdmin, adminFetch, type AdminUser } from "@/lib/admin";
import { useProducts } from "@/context/ProductsContext";
import { deliveryZones, loyaltyTier, site } from "@/lib/site";
import { ProductEditor } from "./ProductEditor";

type Tab =
  | "overview"
  | "products"
  | "stock"
  | "orders"
  | "payments"
  | "reviews"
  | "loyalty"
  | "customers"
  | "marketing"
  | "ai";

const TABS: Array<{ id: Tab; label: string; icon: string }> = [
  { id: "overview", label: "Vue d'ensemble", icon: "◈" },
  { id: "products", label: "Produits", icon: "▣" },
  { id: "stock", label: "Stock", icon: "▤" },
  { id: "orders", label: "Commandes", icon: "▥" },
  { id: "payments", label: "Paiements", icon: "◍" },
  { id: "reviews", label: "Avis", icon: "★" },
  { id: "loyalty", label: "Fidélité", icon: "♡" },
  { id: "customers", label: "Clientes", icon: "☺" },
  { id: "marketing", label: "Marketing", icon: "✦" },
  { id: "ai", label: "IA", icon: "✧" },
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

type AdminData = {
  orders: AdminOrder[];
  reviews: AdminReview[];
  profiles: AdminProfile[];
  loyalty: AdminLoyalty[];
  stats: {
    ordersCount: number;
    revenue: number;
    pendingAdvance: number;
    pendingReviews: number;
    approvedReviews: number;
    customers: number;
    loyaltyPoints: number;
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
            <button type="submit" disabled={busy} className="btn-primary w-full disabled:opacity-60">
              {busy ? "Connexion…" : "Se connecter"}
            </button>
          </form>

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

export function AdminApp() {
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

  return <AdminDashboard user={user} signOut={signOut} />;
}

function AdminDashboard({ user, signOut }: { user: AdminUser; signOut: () => Promise<void> }) {
  const { allProducts, source, refresh, saveProduct, archiveProduct, deleteProduct } = useProducts();
  const [tab, setTab] = useState<Tab>("overview");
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
    const result = await adminFetch("/api/admin/data", {
      method: "PATCH",
      body: JSON.stringify({ kind: "order", id: order.id, field, value }),
    });
    if (result.error) return setError(result.error);
    await loadData();
    setToast("Commande mise à jour.");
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
    if (tab !== "ai" || ai) return;
    const timer = window.setTimeout(() => void loadAi(), 0);
    return () => window.clearTimeout(timer);
  }, [tab, ai, loadAi]);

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
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`shrink-0 rounded-full px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                  tab === item.id
                    ? "bg-[var(--bordeaux)] text-white"
                    : "border border-[var(--line)] bg-white text-[var(--muted)] hover:text-[var(--text)]"
                }`}
              >
                <span className="mr-1 opacity-80">{item.icon}</span>
                {item.label}
              </button>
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

        {data && tab === "overview" && (
          <Overview
            data={data}
            stats={stats}
            productStats={productStats}
            onGo={setTab}
            onNewProduct={() => setEditor({ open: true, product: null })}
          />
        )}

        {tab === "products" && (
          <ProductsPanel
            products={catalogProducts}
            source={source}
            onNew={() => setEditor({ open: true, product: null })}
            onEdit={(product) => setEditor({ open: true, product })}
            onArchive={setProductActive}
            onDelete={removeProduct}
            onGoStock={() => setTab("stock")}
          />
        )}

        {tab === "stock" && (
          <StockPanel
            products={catalogProducts}
            onSaveStock={saveStock}
            onToast={setToast}
            onError={setError}
          />
        )}

        {data && tab === "orders" && (
          <OrdersPanel data={data} onUpdate={updateOrder} />
        )}

        {data && tab === "payments" && (
          <PaymentsPanel data={data} onUpdate={updateOrder} />
        )}

        {data && tab === "reviews" && (
          <ReviewsPanel data={data} onUpdate={updateReview} />
        )}

        {data && tab === "loyalty" && (
          <LoyaltyPanel data={data} onAdjust={adjustLoyalty} />
        )}

        {data && tab === "customers" && (
          <CustomersPanel data={data} onChangeRole={changeRole} />
        )}

        {tab === "marketing" && <MarketingPanel />}

        {tab === "ai" && (
          <AiPanel
            status={ai}
            testing={aiTesting}
            testMessage={aiTest}
            onReload={loadAi}
            onTest={testAi}
          />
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
  onGo: (tab: Tab) => void;
  onNewProduct: () => void;
}) {
  return (
    <div className="space-y-5">
      <section>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">Aujourd&apos;hui</p>
            <h2 className="title-display text-3xl">Vue d&apos;ensemble</h2>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={onNewProduct} className="btn-primary flex-1 sm:flex-none">
              + Ajouter un produit
            </button>
            <button type="button" onClick={() => onGo("orders")} className="btn-secondary flex-1 sm:flex-none">
              Commandes
            </button>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Produits actifs" value={String(productStats.total)} hint={`${productStats.lowStock} en stock faible`} />
        <StatCard label="Commandes" value={String(stats?.ordersCount ?? 0)} hint={`${formatPrice(stats?.revenue ?? 0)} de chiffre d'affaires`} />
        <StatCard label="Reste à encaisser" value={formatPrice(stats?.pendingAdvance ?? 0)} hint="Avances et soldes en attente" />
        <StatCard label="Avis en attente" value={String(stats?.pendingReviews ?? 0)} hint={`${stats?.approvedReviews ?? 0} avis publiés`} />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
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
              {data.orders.slice(0, 4).map((order) => (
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
            <h3 className="text-lg font-semibold">Stock à surveiller</h3>
            <button type="button" onClick={() => onGo("stock")} className="text-xs font-semibold text-[var(--bordeaux)] underline">
              Gérer le stock
            </button>
          </div>
          {productStats.lowStock === 0 ? (
            <p className="mt-4 text-sm text-emerald-700">Tous les produits ont un stock confortable.</p>
          ) : (
            <div className="mt-3 space-y-2">
              {data.orders.length === 0 && (
                <p className="text-xs text-[var(--muted)]">Astuce : ajustez le stock depuis l&apos;onglet Stock.</p>
              )}
              <button
                type="button"
                onClick={() => onGo("stock")}
                className="flex w-full items-center justify-between rounded-xl border border-[var(--line)] bg-[var(--bg-soft)] px-3 py-3 text-left"
              >
                <span className="text-sm">Produits à 3 unités ou moins</span>
                <span className="badge bg-amber-100 text-amber-800">{productStats.lowStock}</span>
              </button>
              <button
                type="button"
                onClick={() => onGo("stock")}
                className="flex w-full items-center justify-between rounded-xl border border-[var(--line)] bg-white px-3 py-3 text-left"
              >
                <span className="text-sm">Produits en rupture</span>
                <span className="badge bg-rose-100 text-rose-700">{productStats.outOfStock}</span>
              </button>
            </div>
          )}
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <QuickCard title="Paiements" text={`${formatPrice(stats?.pendingAdvance ?? 0)} restent à encaisser.`} action="Suivre les paiements" onClick={() => onGo("payments")} />
        <QuickCard title="Avis clientes" text={`${stats?.pendingReviews ?? 0} avis attendent une modération.`} action="Modérer les avis" onClick={() => onGo("reviews")} />
        <QuickCard title="Fidélité" text={`${stats?.loyaltyPoints ?? 0} points en circulation.`} action="Gérer la fidélité" onClick={() => onGo("loyalty")} />
      </section>
    </div>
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
  const orders = data.orders.filter((order) => filter === "Toutes" || order.status === filter);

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
          {orders.map((order) => (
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

              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <Field label="Statut de la commande">
                  <select className="input !py-2 text-sm" value={order.status} onChange={(event) => void onUpdate(order, "status", event.target.value)}>
                    {ORDER_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                  </select>
                </Field>
                <Field label="Statut du paiement">
                  <select className="input !py-2 text-sm" value={order.paymentStatus} onChange={(event) => void onUpdate(order, "payment_status", event.target.value)}>
                    {PAYMENT_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                  </select>
                </Field>
              </div>
            </article>
          ))}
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

function MarketingPanel() {
  const [copied, setCopied] = useState("");
  const promoMessage = `Bonjour ! Découvrez Chez Loulou : ${site.tagline}. Code ${site.promoLaunch.code} pour -${site.promoLaunch.percent}% sur votre première commande. Livraison Abidjan/CI, paiement Mobile Money. ${site.url}`;

  async function copy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      window.setTimeout(() => setCopied(""), 2000);
    } catch {
      setCopied("");
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="eyebrow">Communication</p>
        <h2 className="title-display text-3xl">Marketing</h2>
        <p className="mt-1 text-xs text-[var(--muted)]">Outils prêts à partager sur WhatsApp et les réseaux.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="card-surface p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Code promo actif</p>
          <p className="mt-2 text-3xl font-semibold text-[var(--bordeaux)]">{site.promoLaunch.code}</p>
          <p className="text-sm text-[var(--muted)]">-{site.promoLaunch.percent}% sur la commande</p>
          <button type="button" onClick={() => void copy(site.promoLaunch.code, "promo")} className="btn-secondary mt-3 w-full !py-2 text-xs">
            {copied === "promo" ? "Copié !" : "Copier le code"}
          </button>
        </div>
        <div className="card-surface p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Message de lancement</p>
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
