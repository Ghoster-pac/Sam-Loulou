"use client";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Category, Product, products as fallbackProducts } from "@/data/catalog";
import { supabase } from "@/lib/supabase";
import { fetchMedusaCatalog } from "@/lib/medusa-catalog";
import { isMedusaConfigured } from "@/lib/medusa";

type ProductInput = Omit<Product, "currency" | "rating" | "reviews"> & {
  currency?: "XOF";
  rating?: number;
  reviews?: number;
};

type ProductsCtx = {
  products: Product[];
  allProducts: Product[];
  loading: boolean;
  source: "local" | "supabase" | "medusa";
  error: string | null;
  refresh: () => Promise<void>;
  saveProduct: (product: ProductInput) => Promise<{ error?: string }>;
  archiveProduct: (id: string, active: boolean) => Promise<{ error?: string }>;
  deleteProduct: (id: string) => Promise<{ error?: string }>;
};

const Ctx = createContext<ProductsCtx | null>(null);

const MEDUSA_EDIT_ERROR =
  "Catalogue géré par Medusa. Modifiez les produits depuis Medusa Admin.";

function str(v: unknown, fallback = ""): string {
  return v === null || v === undefined ? fallback : String(v);
}
function num(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}
function arr(v: unknown): string[] {
  return Array.isArray(v) ? v.map(x => String(x)) : [];
}
function bool(v: unknown): boolean {
  return v === true || v === "true" || v === 1;
}

function rowToProduct(r: Record<string, unknown>): Product {
  const category = str(r.category) === "Chaussures" ? "Chaussures" : "Sacs & Accessoires";
  return {
    id: str(r.id),
    slug: str(r.slug),
    name: str(r.name),
    category: category as Category,
    subcategory: str(r.subcategory),
    price: num(r.price),
    oldPrice: r.old_price === null || r.old_price === undefined ? null : num(r.old_price),
    currency: "XOF",
    rating: num(r.rating, 4.5),
    reviews: num(r.reviews),
    stock: num(r.stock),
    colors: arr(r.colors),
    sizes: arr(r.sizes),
    occasion: arr(r.occasion),
    material: str(r.material),
    description: str(r.description),
    images: arr(r.images),
    isNew: bool(r.is_new),
    isTrending: bool(r.is_trending),
    isFeatured: bool(r.is_featured),
    active: r.active === undefined ? true : bool(r.active),
  };
}

function productToRow(p: ProductInput, active: boolean) {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    category: p.category,
    subcategory: p.subcategory,
    price: num(p.price),
    old_price: p.oldPrice === null || p.oldPrice === undefined ? null : num(p.oldPrice),
    currency: "XOF",
    rating: num(p.rating, 4.5),
    reviews: num(p.reviews),
    stock: num(p.stock),
    colors: p.colors || [],
    sizes: p.sizes || [],
    occasion: p.occasion || [],
    material: p.material || "",
    description: p.description || "",
    images: p.images || [],
    is_new: Boolean(p.isNew),
    is_trending: Boolean(p.isTrending),
    is_featured: Boolean(p.isFeatured),
    active,
  };
}

export function ProductsProvider({ children }: { children: React.ReactNode }) {
  const [allProducts, setAllProducts] = useState<Product[]>(fallbackProducts);
  const [loading, setLoading] = useState(false);
  const [source, setSource] = useState<"local" | "supabase" | "medusa">("local");
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!isMedusaConfigured && !supabase) {
      setSource("local");
      setError(null);
      return;
    }
    setLoading(true);

    // 1. Medusa est prioritaire quand il est configuré et répond.
    if (isMedusaConfigured) {
      try {
        const medusaProducts = await fetchMedusaCatalog();
        if (medusaProducts.length) {
          setAllProducts(medusaProducts);
          setSource("medusa");
          setError(null);
          setLoading(false);
          return;
        }
      } catch {
        // Silencieux : on retombe sur Supabase puis le catalogue local.
      }
    }

    // 2. Repli Supabase.
    if (supabase) {
      try {
        const { data, error: fetchError } = await supabase
          .from("products")
          .select("*")
          .order("created_at", { ascending: false });
        if (fetchError) throw fetchError;
        if (Array.isArray(data) && data.length) {
          setAllProducts(data.map(row => rowToProduct(row as Record<string, unknown>)));
          setSource("supabase");
          setError(null);
          setLoading(false);
          return;
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "Impossible de charger les produits Supabase");
      }
    }

    // 3. Repli catalogue local.
    setAllProducts(fallbackProducts);
    setSource("local");
    setLoading(false);
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const products = useMemo(
    () => allProducts.filter(p => p.active !== false),
    [allProducts]
  );

  const medusaManaged = source === "medusa";

  const saveProduct = useCallback(async (product: ProductInput) => {
    if (medusaManaged) return { error: MEDUSA_EDIT_ERROR };
    if (!supabase) return { error: "Supabase non configuré" };
    const { error: saveError } = await supabase
      .from("products")
      .upsert(productToRow(product, product.active !== false), { onConflict: "id" });
    if (saveError) return { error: saveError.message };
    await refresh();
    return {};
  }, [refresh, medusaManaged]);

  const archiveProduct = useCallback(async (id: string, active: boolean) => {
    if (medusaManaged) return { error: MEDUSA_EDIT_ERROR };
    if (!supabase) return { error: "Supabase non configuré" };
    const { error: updateError } = await supabase
      .from("products")
      .update({ active })
      .eq("id", id);
    if (updateError) return { error: updateError.message };
    await refresh();
    return {};
  }, [refresh, medusaManaged]);

  const deleteProduct = useCallback(async (id: string) => {
    if (medusaManaged) return { error: MEDUSA_EDIT_ERROR };
    if (!supabase) return { error: "Supabase non configuré" };
    const { error: deleteError } = await supabase
      .from("products")
      .delete()
      .eq("id", id);
    if (deleteError) return { error: deleteError.message };
    await refresh();
    return {};
  }, [refresh, medusaManaged]);

  const value = useMemo(() => ({
    products,
    allProducts,
    loading,
    source,
    error,
    refresh,
    saveProduct,
    archiveProduct,
    deleteProduct,
  }), [products, allProducts, loading, source, error, refresh, saveProduct, archiveProduct, deleteProduct]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useProducts() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useProducts must be used within ProductsProvider");
  return ctx;
}
