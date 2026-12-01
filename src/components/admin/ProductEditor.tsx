"use client";

import { useMemo, useState } from "react";
import type { Category, Product } from "@/data/catalog";
import { formatPrice } from "@/data/catalog";
import { adminFetch } from "@/lib/admin";
import { supabase } from "@/lib/supabase";
import { useProducts } from "@/context/ProductsContext";

const BUCKET = "products";

type Props = {
  product: Product | null;
  onClose: () => void;
  onSaved: () => void;
};

type FormState = {
  name: string;
  category: Category;
  subcategory: string;
  price: string;
  oldPrice: string;
  stock: string;
  colors: string;
  sizes: string;
  occasion: string;
  material: string;
  description: string;
  images: string[];
  isNew: boolean;
  isTrending: boolean;
  isFeatured: boolean;
  active: boolean;
};

function initialState(product: Product | null): FormState {
  return {
    name: product?.name || "",
    category: product?.category || "Chaussures",
    subcategory: product?.subcategory || "",
    price: product ? String(product.price) : "",
    oldPrice: product?.oldPrice ? String(product.oldPrice) : "",
    stock: product ? String(product.stock) : "0",
    colors: product?.colors.join(", ") || "",
    sizes: product?.sizes.join(", ") || "",
    occasion: product?.occasion.join(", ") || "",
    material: product?.material || "",
    description: product?.description || "",
    images: product?.images?.filter(Boolean) || [],
    isNew: product?.isNew ?? true,
    isTrending: product?.isTrending ?? false,
    isFeatured: product?.isFeatured ?? false,
    active: product?.active !== false,
  };
}

function splitList(value: string): string[] {
  return value.split(",").map((item) => item.trim()).filter(Boolean);
}

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || `produit-${Date.now().toString(36)}`;
}

async function compressImage(file: File): Promise<Blob> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Lecture de l'image impossible."));
    reader.readAsDataURL(file);
  });

  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Image illisible."));
    img.src = dataUrl;
  });

  const maxSide = 1400;
  const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return file;
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);

  return new Promise((resolve) => {
    canvas.toBlob(
      (blob) => resolve(blob || file),
      "image/jpeg",
      0.82
    );
  });
}

export function ProductEditor({ product, onClose, onSaved }: Props) {
  const { source, saveProduct } = useProducts();
  const [form, setForm] = useState<FormState>(() => initialState(product));
  const [urlInput, setUrlInput] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const editing = Boolean(product);

  const previewPrice = useMemo(() => Number(form.price) || 0, [form.price]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  async function uploadFiles(files: FileList | null) {
    if (!files || !files.length) return;
    if (!supabase) {
      setError("Supabase Storage n'est pas configuré sur ce site.");
      return;
    }
    setError("");
    setUploading(true);
    try {
      const uploaded: string[] = [];
      for (const file of Array.from(files)) {
        if (!file.type.startsWith("image/")) continue;
        const blob = await compressImage(file);
        const path = `catalogue/${Date.now()}-${Math.random().toString(36).slice(2, 9)}.jpg`;
        const { error: uploadError } = await supabase.storage
          .from(BUCKET)
          .upload(path, blob, { contentType: "image/jpeg", upsert: false, cacheControl: "31536000" });
        if (uploadError) throw new Error(uploadError.message);
        const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
        if (data.publicUrl) uploaded.push(data.publicUrl);
      }
      if (!uploaded.length) throw new Error("Aucune image valide sélectionnée.");
      set("images", [...form.images, ...uploaded]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Téléversement impossible.");
    } finally {
      setUploading(false);
    }
  }

  function addImageUrl() {
    const url = urlInput.trim();
    if (!/^https?:\/\//i.test(url)) {
      setError("L'adresse de l'image doit commencer par http:// ou https://.");
      return;
    }
    setError("");
    set("images", [...form.images, url]);
    setUrlInput("");
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");

    const name = form.name.trim();
    const price = Math.round(Number(form.price));
    const stock = Math.max(0, Math.round(Number(form.stock) || 0));
    const oldPrice = form.oldPrice.trim() ? Math.round(Number(form.oldPrice)) : null;

    if (!name) return setError("Le nom du produit est obligatoire.");
    if (!Number.isFinite(price) || price <= 0) return setError("Indiquez un prix de vente valide.");
    if (oldPrice !== null && (!Number.isFinite(oldPrice) || oldPrice <= price)) {
      return setError("L'ancien prix doit être supérieur au prix de vente.");
    }
    if (!form.images.length) return setError("Ajoutez au moins une photo du produit.");

    const slug = product?.slug || slugify(name);
    const payload = {
      id: product?.id || `prd-${Date.now().toString(36)}`,
      slug,
      name,
      category: form.category,
      subcategory: form.subcategory.trim(),
      price,
      oldPrice,
      currency: "XOF" as const,
      rating: product?.rating ?? 5,
      reviews: product?.reviews ?? 0,
      stock,
      colors: splitList(form.colors),
      sizes: splitList(form.sizes),
      occasion: splitList(form.occasion),
      material: form.material.trim(),
      description: form.description.trim(),
      images: form.images,
      isNew: form.isNew,
      isTrending: form.isTrending,
      isFeatured: form.isFeatured,
      active: form.active,
    };

    setSaving(true);
    try {
      let result: { error?: string } = {};
      if (source === "medusa") {
        result = await adminFetch("/api/admin/medusa/products", {
          method: "POST",
          body: JSON.stringify({
            action: editing ? "update" : "create",
            product: payload,
          }),
        });
      } else {
        result = await saveProduct(payload);
      }

      if (result.error) {
        setError(result.error);
        return;
      }
      onSaved();
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] bg-black/45 overflow-y-auto">
      <div className="min-h-full px-2 py-3 sm:px-6 sm:py-8">
        <form
          onSubmit={submit}
          className="mx-auto w-full max-w-3xl card-surface overflow-hidden"
        >
          <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-[var(--line)] bg-[#fffaf7]/95 px-4 py-3 backdrop-blur sm:px-6">
            <div>
              <p className="eyebrow">{editing ? "Modifier" : "Nouveau produit"}</p>
              <h2 className="title-display text-2xl sm:text-3xl">
                {form.name.trim() || "Fiche produit"}
              </h2>
              <p className="mt-1 text-xs text-[var(--muted)]">
                {source === "medusa" ? "Publication vers Medusa" : "Enregistrement Supabase / local"}
                {previewPrice > 0 ? ` • ${formatPrice(previewPrice)}` : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-[var(--line)] px-3 py-2 text-sm"
              aria-label="Fermer"
            >
              ✕
            </button>
          </div>

          <div className="space-y-5 p-4 sm:p-6">
            {error && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </p>
            )}

            <section className="space-y-3">
              <h3 className="text-sm font-semibold uppercase tracking-[.16em] text-[var(--muted)]">Photos</h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {form.images.map((image, index) => (
                  <div key={`${image}-${index}`} className="relative aspect-square overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--bg-soft)]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={image} alt={`Photo ${index + 1}`} className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => set("images", form.images.filter((_, i) => i !== index))}
                      className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-black/65 text-white"
                      aria-label="Supprimer cette photo"
                    >
                      ✕
                    </button>
                    {index === 0 && (
                      <span className="absolute bottom-1.5 left-1.5 rounded-full bg-[var(--bordeaux)] px-2 py-0.5 text-[10px] font-bold text-white">
                        Principale
                      </span>
                    )}
                  </div>
                ))}
                <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[var(--line)] bg-[var(--bg-soft)] px-3 text-center text-xs text-[var(--muted)]">
                  <span className="text-3xl leading-none">＋</span>
                  <span>{uploading ? "Téléversement…" : "Ajouter des photos"}</span>
                  <span className="text-[10px]">JPG, PNG, WebP</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={uploading}
                    onChange={(event) => {
                      void uploadFiles(event.target.files);
                      event.target.value = "";
                    }}
                    className="sr-only"
                  />
                </label>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  value={urlInput}
                  onChange={(event) => setUrlInput(event.target.value)}
                  className="input"
                  placeholder="Ou coller une adresse d'image https://…"
                />
                <button type="button" onClick={addImageUrl} className="btn-secondary whitespace-nowrap">
                  Ajouter l&apos;URL
                </button>
              </div>
            </section>

            <section className="grid gap-3 sm:grid-cols-2">
              <label className="sm:col-span-2">
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Nom du produit *</span>
                <input className="input" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Escarpin Élégance Nude" />
              </label>
              <label>
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Catégorie</span>
                <select className="input" value={form.category} onChange={(e) => set("category", e.target.value as Category)}>
                  <option value="Chaussures">Chaussures</option>
                  <option value="Sacs & Accessoires">Sacs &amp; Accessoires</option>
                </select>
              </label>
              <label>
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Sous-catégorie</span>
                <input className="input" value={form.subcategory} onChange={(e) => set("subcategory", e.target.value)} placeholder="Escarpins, Sacs à main…" />
              </label>
              <label>
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Prix (FCFA) *</span>
                <input className="input" inputMode="numeric" value={form.price} onChange={(e) => set("price", e.target.value)} placeholder="15000" />
              </label>
              <label>
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Ancien prix (facultatif)</span>
                <input className="input" inputMode="numeric" value={form.oldPrice} onChange={(e) => set("oldPrice", e.target.value)} placeholder="20000" />
              </label>
              <label>
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Stock</span>
                <input className="input" inputMode="numeric" value={form.stock} onChange={(e) => set("stock", e.target.value)} placeholder="10" />
              </label>
              <label>
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Matière</span>
                <input className="input" value={form.material} onChange={(e) => set("material", e.target.value)} placeholder="Cuir synthétique" />
              </label>
              <label>
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Couleurs (séparées par des virgules)</span>
                <input className="input" value={form.colors} onChange={(e) => set("colors", e.target.value)} placeholder="Nude, Noir, Beige" />
              </label>
              <label>
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Tailles / pointures</span>
                <input className="input" value={form.sizes} onChange={(e) => set("sizes", e.target.value)} placeholder="36, 37, 38, 39" />
              </label>
              <label className="sm:col-span-2">
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Occasions</span>
                <input className="input" value={form.occasion} onChange={(e) => set("occasion", e.target.value)} placeholder="Quotidien, Soirée, Cérémonie" />
              </label>
              <label className="sm:col-span-2">
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Description</span>
                <textarea className="input min-h-28" value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="Décrivez le produit, sa matière, ses finitions…" />
              </label>
            </section>

            <section className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {([
                ["isNew", "Nouveauté"],
                ["isTrending", "Tendance"],
                ["isFeatured", "Mise en avant"],
                ["active", "Publié"],
              ] as const).map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 rounded-xl border border-[var(--line)] bg-white px-3 py-3 text-sm">
                  <input
                    type="checkbox"
                    checked={form[key]}
                    onChange={(e) => set(key, e.target.checked)}
                    className="h-4 w-4 accent-[var(--bordeaux)]"
                  />
                  {label}
                </label>
              ))}
            </section>

            <div className="flex flex-col-reverse gap-2 border-t border-[var(--line)] pt-4 sm:flex-row sm:justify-end">
              <button type="button" onClick={onClose} className="btn-secondary">Annuler</button>
              <button type="submit" disabled={saving || uploading} className="btn-primary disabled:opacity-60">
                {saving ? "Enregistrement…" : editing ? "Enregistrer les modifications" : "Publier le produit"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
