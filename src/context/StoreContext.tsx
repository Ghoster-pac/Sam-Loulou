"use client";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Product } from "@/data/catalog";
import { supabase } from "@/lib/supabase";

export type CartItem = { product: Product; quantity: number; size: string; color: string };
export type OrderItem = {
  id?: string;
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
  placeOrder: (data: { payment: string; shipping: number; discount?: number; promoCode?: string; loyaltyPoints?: number; customer?: Order["customer"]; advancePercent?: number }) => Promise<Order | null>;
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

  useEffect(() => {
    try {
      const raw = localStorage.getItem("chezloulou-store");
      if (raw) {
        const p = JSON.parse(raw);
        setCart(p.cart || []); setWishlist(p.wishlist || []); setOrders(p.orders || []);
      }
    } catch {}
    if (supabase) {
      supabase.auth.getSession().then(({ data }) => {
        const u = data.session?.user;
        if (u) setUser({ id: u.id, email: u.email || "", name: (u.user_metadata?.full_name as string) || u.email?.split("@")[0] || "Cliente", phone: (u.user_metadata?.phone as string) });
      });
      supabase.auth.onAuthStateChange((_event, session) => {
        const u = session?.user;
        setUser(u ? { id: u.id, email: u.email || "", name: (u.user_metadata?.full_name as string) || u.email?.split("@")[0] || "Cliente", phone: (u.user_metadata?.phone as string) } : null);
      });
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem("chezloulou-store", JSON.stringify({ cart, wishlist, user, orders }));
  }, [cart, wishlist, user, orders, hydrated]);

  const refreshOrders = useCallback(async () => {
    if (!supabase || !user) return;
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    if (error || !Array.isArray(data)) return;
    const remote = data.map(r => rowToOrder(r as Record<string, unknown>));
    setOrders(prev => {
      const merged = new Map(prev.map(o => [o.id, o]));
      remote.forEach(o => merged.set(o.id, o));
      return Array.from(merged.values()).sort((a, b) => b.date.localeCompare(a.date));
    });
  }, [user]);

  useEffect(() => { void refreshOrders(); }, [refreshOrders]);

  const addToCart: StoreCtx["addToCart"] = (product, size, color, qty = 1) => {
    setCart(prev => {
      const k = key({ product, size, color });
      const found = prev.find(i => key(i) === k);
      if (found) return prev.map(i => key(i) === k ? { ...i, quantity: Math.min(99, i.quantity + qty) } : i);
      return [...prev, { product, size, color, quantity: qty }];
    });
  };
  const removeFromCart: StoreCtx["removeFromCart"] = (id, size, color) => setCart(prev => prev.filter(i => !(i.product.id === id && i.size === size && i.color === color)));
  const updateQty: StoreCtx["updateQty"] = (id, size, color, qty) => setCart(prev => prev.map(i => (i.product.id === id && i.size === size && i.color === color) ? { ...i, quantity: Math.max(1, qty) } : i));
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
  const logout = async () => { if (supabase) await supabase.auth.signOut(); setUser(null); };
  const placeOrder: StoreCtx["placeOrder"] = async (data) => {
    if (!cart.length) return null;
    const subtotal = cartTotal;
    const discount = data.discount || 0;
    const total = Math.max(0, subtotal - discount + data.shipping);
    const advancePercent = data.advancePercent ?? 30;
    const advance = Math.round(total * advancePercent / 100);
    const id = `CL-${Date.now().toString().slice(-8)}`;
    const order: Order = {
      id, date: new Date().toISOString(),
      subtotal, shipping: data.shipping, discount, total, advance, remaining: total - advance,
      status: "En attente d'avance",
      items: cart.map(i => ({ id: i.product.id, name: i.product.name, price: i.product.price, qty: i.quantity, size: i.size, color: i.color, image: i.product.images?.[0] })),
      payment: data.payment,
      customer: data.customer, promoCode: data.promoCode,
    };
    if (supabase) {
      const { error } = await supabase.from("orders").insert({
        id, user_id: user?.id || null,
        customer_name: data.customer?.name || user?.name || "",
        customer_phone: data.customer?.phone || user?.phone || "",
        customer_email: data.customer?.email || user?.email || null,
        city: data.customer?.city || "Abidjan",
        commune: data.customer?.commune || "Cocody",
        address: data.customer?.address || "",
        subtotal, shipping: data.shipping, discount, total, advance, remaining: total - advance,
        payment_method: data.payment, promo_code: data.promoCode || null, status: order.status,
        items: cart.map(i => ({ id: i.product.id, name: i.product.name, price: i.product.price, qty: i.quantity, size: i.size, color: i.color, image: i.product.images[0] })),
      });
      if (error) console.error("Erreur enregistrement commande Supabase:", error.message);
    }

    if (supabase && user && data.loyaltyPoints) {
      const { error: redeemError } = await supabase.rpc("redeem_loyalty_points", {
        p_points: data.loyaltyPoints,
        p_reason: `Commande ${id}`,
      });
      if (redeemError) console.error("Erreur utilisation points fidélité:", redeemError.message);
    }

    const customerEmail = data.customer?.email || user?.email || "";
    if (customerEmail) {
      void fetch("/api/order-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          customerName: data.customer?.name || user?.name || "Cliente",
          customerEmail,
          customerPhone: data.customer?.phone || user?.phone || "",
          city: data.customer?.city || "Abidjan",
          commune: data.customer?.commune || "Cocody",
          address: data.customer?.address || "",
          subtotal,
          shipping: data.shipping,
          discount,
          total,
          advance,
          remaining: total - advance,
          payment: data.payment,
          promoCode: data.promoCode || null,
          items: cart.map(i => ({ name: i.product.name, price: i.product.price, qty: i.quantity, size: i.size, color: i.color })),
        }),
      }).catch((e) => console.error("Erreur envoi email commande:", e));
    }

    setOrders(prev => [order, ...prev]);
    setCart([]);
    return order;
  };

  const value = useMemo(() => ({ cart, wishlist, user, orders, refreshOrders, addToCart, removeFromCart, updateQty, clearCart, toggleWishlist, cartCount, cartTotal, login, signup, logout, placeOrder }), [cart, wishlist, user, orders, refreshOrders, cartCount, cartTotal]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}
