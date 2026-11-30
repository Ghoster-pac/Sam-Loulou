"use client";
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Product } from "@/data/catalog";

export type CartItem = { product: Product; quantity: number; size: string; color: string };
type User = { name: string; email: string; phone?: string } | null;
export type Order = {
  id: string; date: string; subtotal: number; shipping: number; discount: number; total: number;
  advance: number; remaining: number; status: string; items: CartItem[]; payment: string;
  customer?: { name: string; phone: string; city: string; commune: string; address: string };
  promoCode?: string;
};

type StoreCtx = {
  cart: CartItem[];
  wishlist: string[];
  user: User;
  orders: Order[];
  addToCart: (product: Product, size: string, color: string, qty?: number) => void;
  removeFromCart: (id: string, size: string, color: string) => void;
  updateQty: (id: string, size: string, color: string, qty: number) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  cartCount: number;
  cartTotal: number;
  login: (email: string, name?: string) => void;
  logout: () => void;
  placeOrder: (data: { payment: string; shipping: number; discount?: number; promoCode?: string; customer?: Order["customer"]; advancePercent?: number }) => Order | null;
};

const Ctx = createContext<StoreCtx | null>(null);
const key = (i: { product: Product; size: string; color: string }) => `${i.product.id}|${i.size}|${i.color}`;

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
        setCart(p.cart || []); setWishlist(p.wishlist || []); setUser(p.user || null); setOrders(p.orders || []);
      }
    } catch {}
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem("chezloulou-store", JSON.stringify({ cart, wishlist, user, orders }));
  }, [cart, wishlist, user, orders, hydrated]);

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
  const login = (email: string, name?: string) => setUser({ email, name: name || email.split("@")[0] });
  const logout = () => setUser(null);
  const placeOrder: StoreCtx["placeOrder"] = (data) => {
    if (!cart.length) return null;
    const subtotal = cartTotal;
    const discount = data.discount || 0;
    const total = Math.max(0, subtotal - discount + data.shipping);
    const advancePercent = data.advancePercent ?? 30;
    const advance = Math.round(total * advancePercent / 100);
    const order: Order = {
      id: `CL-${Date.now().toString().slice(-8)}`, date: new Date().toISOString(),
      subtotal, shipping: data.shipping, discount, total, advance, remaining: total - advance,
      status: "En attente d'avance", items: cart, payment: data.payment,
      customer: data.customer, promoCode: data.promoCode,
    };
    setOrders(prev => [order, ...prev]);
    setCart([]);
    return order;
  };

  const value = useMemo(() => ({ cart, wishlist, user, orders, addToCart, removeFromCart, updateQty, clearCart, toggleWishlist, cartCount, cartTotal, login, logout, placeOrder }), [cart, wishlist, user, orders, cartCount, cartTotal]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}
