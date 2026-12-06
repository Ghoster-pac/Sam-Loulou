"use client";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Product } from "@/data/catalog";
import { supabase } from "@/lib/supabase";

export type CartItem = { product: Product; quantity: number; size: string; color: string };
export type OrderItem = {
  id?: string;
  slug?: string;
  name: string;
  price: number;
  qty: number;
  size?: string;
  color?: string;
  image?: string;
};
type User = { id: string; name: string; email: string; phone?: string } | null;
export type Order = {
  id: string; date: string; subtotal: number; shipping: number; discount: number; total: number;
  advance: number; remaining: number; status: string; items: OrderItem[]; payment: string;
  customer?: { name: string; phone: string; city: string; commune: string; address: string; email?: string };
  promoCode?: string;
};

type PlaceOrderInput = {
  payment: string;
  shipping?: number;
  discount?: number;
  promoCode?: string;
  loyaltyPoints?: number;
  customer?: Order["customer"];
  advancePercent?: number;
};

type PlaceOrderResult = { order?: Order; error?: string; warning?: string };

type StoreCtx = {
  cart: CartItem[];
  wishlist: string[];
  user: User;
  orders: Order[];
  refreshOrders: () => Promise<void>;
  addToCart: (product: Product, size: string, color: string, qty?: number) => void;
  removeFromCart: (id: string, size: string, color: string) => void;
  updateQty: (id: string, size: string, color: string, qty: number) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  cartCount: number;
  cartTotal: number;
  login: (email: string, password: string) => Promise<{ error?: string }>;
  signup: (email: string, password: string, name: string) => Promise<{ error?: string }>;
  logout: () => void;
  placeOrder: (data: PlaceOrderInput) => Promise<PlaceOrderResult>;
};

const Ctx = createContext<StoreCtx | null>(null);
const key = (i: { product: Product; size: string; color: string }) => `${i.product.id}|${i.size}|${i.color}`;

function rowToOrder(r: Record<string, unknown>): Order {
  return {
    id: String(r.id ?? ""),
    date: String(r.created_at ?? ""),
    subtotal: Number(r.subtotal) || 0,
    shipping: Number(r.shipping) || 0,
    discount: Number(r.discount) || 0,
    total: Number(r.total) || 0,
    advance: Number(r.advance) || 0,
    remaining: Number(r.remaining) || 0,
    status: String(r.status ?? ""),
    items: Array.isArray(r.items) ? r.items as OrderItem[] : [],
    payment: String(r.payment_method ?? ""),
    customer: {
      name: String(r.customer_name ?? ""),
      phone: String(r.customer_phone ?? ""),
      email: r.customer_email ? String(r.customer_email) : undefined,
      city: String(r.city ?? ""),
      commune: String(r.commune ?? ""),
      address: String(r.address ?? ""),
    },
    promoCode: r.promo_code ? String(r.promo_code) : undefined,
  };
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [user, setUser] = useState<User>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const lastUserId = useRef<string | null>(null);

  useEffect(() => {
    const raw = typeof window !== "undefined" ? window.localStorage.getItem("chezloulou-store") : null;
    const timer = window.setTimeout(() => {
      try {
        if (raw) {
          const p = JSON.parse(raw);
          // Ne jamais restaurer user/orders depuis le stockage local :
          // ces données personnelles ne doivent pas survivre à la session.
          setCart(Array.isArray(p.cart) ? p.cart : []);
          setWishlist(Array.isArray(p.wishlist) ? p.wishlist : []);
        }
      } catch {
        // Stockage local illisible : on repart d'un panier vide.
      }
    }, 0);
    if (supabase) {
      supabase.auth.getSession().then(({ data }) => {
        const u = data.session?.user;
        if (u) {
          lastUserId.current = u.id;
          setUser({ id: u.id, email: u.email || "", name: (u.user_metadata?.full_name as string) || u.email?.split("@")[0] || "Cliente", phone: (u.user_metadata?.phone as string) });
        }
      });
      supabase.auth.onAuthStateChange((_event, session) => {
        const u = session?.user;
        const nextId = u?.id ?? null;
        // Changement de compte (connexion, déconnexion, autre cliente) :
        // on vide immédiatement les commandes du compte précédent.
        if (nextId !== lastUserId.current) setOrders([]);
        lastUserId.current = nextId;
        setUser(u ? { id: u.id, email: u.email || "", name: (u.user_metadata?.full_name as string) || u.email?.split("@")[0] || "Cliente", phone: (u.user_metadata?.phone as string) } : null);
      });
    }
    const hydratedTimer = window.setTimeout(() => setHydrated(true), 0);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(hydratedTimer);
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    // Seuls le panier et les favoris sont persistés. Aucune PII, aucune
    // commande : un autre utilisateur du même appareil ne peut rien voir.
    localStorage.setItem("chezloulou-store", JSON.stringify({ cart, wishlist }));
  }, [cart, wishlist, hydrated]);

  const refreshOrders = useCallback(async () => {
    if (!supabase || !user) return;
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    if (error || !Array.isArray(data)) return;
    const remote = data.map(r => rowToOrder(r as Record<string, unknown>));
    // Remplacement, pas fusion : on ne garde jamais les commandes d'un
    // autre compte ni un cache local obsolète.
    setOrders(remote);
  }, [user]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void refreshOrders(); }, 0);
    return () => window.clearTimeout(timer);
  }, [refreshOrders]);

  const addToCart: StoreCtx["addToCart"] = (product, size, color, qty = 1) => {
    const stock = Math.max(0, Math.floor(Number(product.stock) || 0));
    if (stock <= 0) return;
    const maxQty = Math.min(99, stock);
    setCart(prev => {
      const k = key({ product, size, color });
      const found = prev.find(i => key(i) === k);
      if (found) {
        return prev.map(i => key(i) === k
          ? { ...i, quantity: Math.min(maxQty, i.quantity + Math.max(1, qty)) }
          : i);
      }
      return [...prev, { product, size, color, quantity: Math.min(maxQty, Math.max(1, qty)) }];
    });
  };
  const removeFromCart: StoreCtx["removeFromCart"] = (id, size, color) => setCart(prev => prev.filter(i => !(i.product.id === id && i.size === size && i.color === color)));
  const updateQty: StoreCtx["updateQty"] = (id, size, color, qty) => setCart(prev => prev.map(i => {
    if (i.product.id !== id || i.size !== size || i.color !== color) return i;
    const stock = Math.max(0, Math.floor(Number(i.product.stock) || 0));
    const maxQty = Math.max(1, Math.min(99, stock));
    return { ...i, quantity: Math.min(maxQty, Math.max(1, qty)) };
  }));
  const clearCart = () => setCart([]);
  const toggleWishlist = (productId: string) => setWishlist(prev => prev.includes(productId) ? prev.filter(id => id !== productId) : [...prev, productId]);
  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);
  const cartTotal = cart.reduce((s, i) => s + i.product.price * i.quantity, 0);
  const login = async (email: string, password: string) => {
    if (!supabase) return { error: "Supabase non configuré" };
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return error ? { error: error.message } : {};
  };
  const signup = async (email: string, password: string, name: string) => {
    if (!supabase) return { error: "Supabase non configuré" };
    const origin = typeof window !== "undefined" ? window.location.origin : "https://cheloulou2.vercel.app";
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name },
        emailRedirectTo: `${origin}/compte?confirmed=1`,
      },
    });
    return error ? { error: error.message } : {};
  };
  const logout = async () => {
    if (supabase) await supabase.auth.signOut();
    setUser(null);
    setOrders([]);
    lastUserId.current = null;
    // Panier et favoris restent, mais aucune commande ni donnée personnelle.
    if (typeof window !== "undefined") {
      window.localStorage.setItem("chezloulou-store", JSON.stringify({ cart, wishlist }));
    }
  };

  const placeOrder = useCallback(async (data: PlaceOrderInput): Promise<PlaceOrderResult> => {
    if (!cart.length) return { error: "Votre panier est vide." };

    const payload = {
      payment: data.payment,
      promoCode: data.promoCode || undefined,
      loyaltyPoints: data.loyaltyPoints || 0,
      customer: data.customer,
      items: cart.map(i => ({
        id: i.product.id,
        slug: i.product.slug,
        name: i.product.name,
        qty: i.quantity,
        size: i.size,
        color: i.color,
      })),
    };

    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (supabase) {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (token) headers.Authorization = `Bearer ${token}`;
    }

    let response: Response;
    try {
      response = await fetch("/api/orders", {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });
    } catch {
      return { error: "Connexion au serveur impossible. Vérifiez votre réseau et réessayez." };
    }

    const json = await response.json().catch(() => ({})) as {
      error?: string;
      warning?: string;
      order?: {
        id: string;
        date: string;
        subtotal: number;
        shipping: number;
        discount: number;
        total: number;
        advance: number;
        remaining: number;
        status: string;
        payment: string;
        promoCode?: string;
        items: OrderItem[];
        customer: Order["customer"];
      };
    };

    if (!response.ok || !json.order) {
      return { error: json.error || "Impossible de finaliser la commande. Réessayez." };
    }

    const order: Order = {
      id: json.order.id,
      date: json.order.date,
      subtotal: json.order.subtotal,
      shipping: json.order.shipping,
      discount: json.order.discount,
      total: json.order.total,
      advance: json.order.advance,
      remaining: json.order.remaining,
      status: json.order.status,
      payment: json.order.payment,
      promoCode: json.order.promoCode,
      items: json.order.items,
      customer: json.order.customer,
    };

    setOrders(prev => [order, ...prev.filter(existing => existing.id !== order.id)]);
    setCart([]);
    return { order, warning: json.warning };
  }, [cart]);

  const value = useMemo(() => ({ cart, wishlist, user, orders, refreshOrders, addToCart, removeFromCart, updateQty, clearCart, toggleWishlist, cartCount, cartTotal, login, signup, logout, placeOrder }), [cart, wishlist, user, orders, refreshOrders, cartCount, cartTotal, placeOrder]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}
