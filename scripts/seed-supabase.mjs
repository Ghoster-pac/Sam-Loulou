import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY"); process.exit(1); }

const src = fs.readFileSync("src/data/catalog.ts", "utf8");
const m = src.match(/export const products: Product\[\] = (\[[\s\S]*?\]);/);
if (!m) { console.error("Cannot parse catalog"); process.exit(1); }
const products = JSON.parse(m[1]);
const rows = products.map(p => ({
  id: p.id, slug: p.slug, name: p.name, category: p.category, subcategory: p.subcategory,
  price: p.price, old_price: p.oldPrice, currency: "XOF", rating: p.rating, reviews: p.reviews,
  stock: p.stock, colors: p.colors, sizes: p.sizes, occasion: p.occasion, material: p.material,
  description: p.description, images: p.images, is_new: p.isNew, is_trending: p.isTrending,
  is_featured: p.isFeatured, active: true,
}));

const supabase = createClient(url, key, { auth: { persistSession: false } });
const { error } = await supabase.from("products").upsert(rows, { onConflict: "id" });
if (error) { console.error("Seed error:", error.message); process.exit(1); }
console.log(`Seeded ${rows.length} products`);
