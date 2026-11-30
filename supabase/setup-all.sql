-- Chez Loulou — Supabase schema
create extension if not exists "pgcrypto";

create table if not exists public.products (
  id text primary key,
  slug text unique not null,
  name text not null,
  category text not null,
  subcategory text not null,
  price integer not null,
  old_price integer,
  currency text not null default 'XOF',
  rating numeric(2,1) not null default 0,
  reviews integer not null default 0,
  stock integer not null default 0,
  colors text[] not null default '{}',
  sizes text[] not null default '{}',
  occasion text[] not null default '{}',
  material text not null default '',
  description text not null default '',
  images text[] not null default '{}',
  is_new boolean not null default false,
  is_trending boolean not null default false,
  is_featured boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id text primary key,
  user_id uuid references auth.users(id) on delete set null,
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  city text not null,
  commune text not null,
  address text not null,
  subtotal integer not null,
  shipping integer not null default 0,
  discount integer not null default 0,
  total integer not null,
  advance integer not null,
  remaining integer not null,
  payment_method text not null,
  promo_code text,
  status text not null default 'En attente d''avance',
  items jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  email text,
  role text not null default 'customer',
  created_at timestamptz not null default now()
);

alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.profiles enable row level security;

-- Admin = profile with role 'admin' OR one of the two official Chez Loulou emails.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(
    (select true from public.profiles where id = auth.uid() and role = 'admin'),
    lower(coalesce(auth.jwt() ->> 'email', '')) in (
      'roxanneloulou37@gmail.com',
      'pacmanghoster@gmail.com'
    )
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- Products: public sees only active products; admin sees and manages all.
drop policy if exists "products public read" on public.products;
create policy "products public read" on public.products for select using (active = true);

drop policy if exists "products admin read" on public.products;
create policy "products admin read" on public.products for select using (public.is_admin());

drop policy if exists "products admin insert" on public.products;
create policy "products admin insert" on public.products for insert with check (public.is_admin());

drop policy if exists "products admin update" on public.products;
create policy "products admin update" on public.products for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "products admin delete" on public.products;
create policy "products admin delete" on public.products for delete using (public.is_admin());

-- Orders: customers see their own orders; admin sees all and can update status.
drop policy if exists "orders own read" on public.orders;
create policy "orders own read" on public.orders for select using (auth.uid() = user_id);

drop policy if exists "orders admin read" on public.orders;
create policy "orders admin read" on public.orders for select using (public.is_admin());

drop policy if exists "orders insert" on public.orders;
create policy "orders insert" on public.orders for insert with check (
  user_id is null or auth.uid() = user_id
);

drop policy if exists "orders admin update" on public.orders;
create policy "orders admin update" on public.orders for update using (public.is_admin()) with check (public.is_admin());

-- Profiles: customers manage only their own profile.
drop policy if exists "profiles own read" on public.profiles;
create policy "profiles own read" on public.profiles for select using (auth.uid() = id);

drop policy if exists "profiles own insert" on public.profiles;
create policy "profiles own insert" on public.profiles for insert with check (auth.uid() = id);

drop policy if exists "profiles own update" on public.profiles;
create policy "profiles own update" on public.profiles for update using (auth.uid() = id);
-- Chez Loulou — catalogue initial (88 produits)
insert into public.products (
id, slug, name, category, subcategory, price, old_price, currency, rating, reviews, stock, colors, sizes, occasion, material, description, images, is_new, is_trending, is_featured, active
) values
('prd-001', 'escarpin-l-gance-nude', 'Escarpin Élégance Nude', 'Chaussures', 'Escarpins', 12000, 17000, 'XOF', 4.2, 5, 3, '{"Nude","Beige"}', '{"36","37","38","39","40","41"}', '{"Quotidien","Soirée"}', 'Cuir synthétique', 'Escarpin Élégance Nude — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.', '{"/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.30 AM.jpeg"}', true, true, true, true),
('prd-002', 'sandale-royale-dor-e', 'Sandale Royale Dorée', 'Chaussures', 'Sandales', 14500, null, 'XOF', 4.3, 8, 5, '{"Noir"}', '{"36","37","38","39","40","41"}', '{"Travail","Cérémonie"}', 'Daim', 'Sandale Royale Dorée — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.', '{"/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.31 AM (1).jpeg"}', true, false, false, true),
('prd-003', 'talons-cristal-noir', 'Talons Cristal Noir', 'Chaussures', 'Talons', 17000, null, 'XOF', 4.4, 11, 7, '{"Doré","Champagne"}', '{"36","37","38","39","40","41"}', '{"Soirée","Week-end"}', 'Simili cuir', 'Talons Cristal Noir — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.', '{"/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.31 AM (2).jpeg"}', true, false, false, true),
('prd-004', 'baskets-chic-blanche', 'Baskets Chic Blanche', 'Chaussures', 'Baskets', 19500, null, 'XOF', 4.5, 14, 9, '{"Blanc","Crème"}', '{"36","37","38","39","40","41"}', '{"Cérémonie","Quotidien"}', 'Tissu premium', 'Baskets Chic Blanche — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.', '{"/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.31 AM (3).jpeg"}', true, true, false, true),
('prd-005', 'mocassin-velours-beige', 'Mocassin Velours Beige', 'Chaussures', 'Mocassins', 22000, 27000, 'XOF', 4.6, 17, 11, '{"Rose","Rose poudré"}', '{"36","37","38","39","40","41"}', '{"Week-end","Travail"}', 'Cuir synthétique', 'Mocassin Velours Beige — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.', '{"/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.31 AM (4).jpeg"}', true, false, false, true),
('prd-006', 'sandale-plage-rose', 'Sandale Plage Rose', 'Chaussures', 'Escarpins', 24500, null, 'XOF', 4.7, 20, 13, '{"Rouge","Bordeaux"}', '{"36","37","38","39","40","41"}', '{"Quotidien","Soirée"}', 'Daim', 'Sandale Plage Rose — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.', '{"/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.31 AM.jpeg"}', true, false, true, true),
('prd-007', 'escarpin-soir-e-rouge', 'Escarpin Soirée Rouge', 'Chaussures', 'Sandales', 27000, null, 'XOF', 4.8, 23, 15, '{"Taupe","Camel"}', '{"36","37","38","39","40","41"}', '{"Travail","Cérémonie"}', 'Simili cuir', 'Escarpin Soirée Rouge — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.', '{"/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.32 AM (1).jpeg"}', true, true, false, true),
('prd-008', 'talons-perle-champagne', 'Talons Perle Champagne', 'Chaussures', 'Talons', 12000, null, 'XOF', 4.9, 26, 17, '{"Argent"}', '{"36","37","38","39","40","41"}', '{"Soirée","Week-end"}', 'Tissu premium', 'Talons Perle Champagne — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.', '{"/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.32 AM (2).jpeg"}', true, false, false, true),
('prd-009', 'baskets-urban-luxe', 'Baskets Urban Luxe', 'Chaussures', 'Baskets', 14500, 19500, 'XOF', 4.2, 29, 19, '{"Nude","Beige"}', '{"36","37","38","39","40","41"}', '{"Cérémonie","Quotidien"}', 'Cuir synthétique', 'Baskets Urban Luxe — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.', '{"/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.32 AM (3).jpeg"}', false, false, false, true),
('prd-010', 'mocassin-classique-noir', 'Mocassin Classique Noir', 'Chaussures', 'Mocassins', 17000, null, 'XOF', 4.3, 32, 3, '{"Noir"}', '{"36","37","38","39","40","41"}', '{"Week-end","Travail"}', 'Daim', 'Mocassin Classique Noir — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.', '{"/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.32 AM (4).jpeg"}', false, true, false, true),
('prd-011', 'sandale-diamant-argent', 'Sandale Diamant Argent', 'Chaussures', 'Escarpins', 19500, null, 'XOF', 4.4, 35, 5, '{"Doré","Champagne"}', '{"36","37","38","39","40","41"}', '{"Quotidien","Soirée"}', 'Simili cuir', 'Sandale Diamant Argent — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.', '{"/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.32 AM.jpeg"}', false, false, true, true),
('prd-012', 'escarpin-bureau-beige', 'Escarpin Bureau Beige', 'Chaussures', 'Sandales', 22000, null, 'XOF', 4.5, 38, 7, '{"Blanc","Crème"}', '{"36","37","38","39","40","41"}', '{"Travail","Cérémonie"}', 'Tissu premium', 'Escarpin Bureau Beige — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.', '{"/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.33 AM (1).jpeg"}', false, false, false, true),
('prd-013', 'talons-velours-bordeaux', 'Talons Velours Bordeaux', 'Chaussures', 'Talons', 24500, 29500, 'XOF', 4.6, 41, 9, '{"Rose","Rose poudré"}', '{"36","37","38","39","40","41"}', '{"Soirée","Week-end"}', 'Cuir synthétique', 'Talons Velours Bordeaux — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.', '{"/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.33 AM (2).jpeg"}', false, true, false, true),
('prd-014', 'baskets-comfort-rose', 'Baskets Comfort Rose', 'Chaussures', 'Baskets', 27000, null, 'XOF', 4.7, 44, 11, '{"Rouge","Bordeaux"}', '{"36","37","38","39","40","41"}', '{"Cérémonie","Quotidien"}', 'Daim', 'Baskets Comfort Rose — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.', '{"/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.33 AM (3).jpeg"}', false, false, false, true),
('prd-015', 'sandale-toile-dor-e', 'Sandale Étoile Dorée', 'Chaussures', 'Mocassins', 12000, null, 'XOF', 4.8, 47, 13, '{"Taupe","Camel"}', '{"36","37","38","39","40","41"}', '{"Week-end","Travail"}', 'Simili cuir', 'Sandale Étoile Dorée — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.', '{"/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.33 AM (4).jpeg"}', false, false, false, true),
('prd-016', 'mocassin-soft-taupe', 'Mocassin Soft Taupe', 'Chaussures', 'Escarpins', 14500, null, 'XOF', 4.9, 50, 15, '{"Argent"}', '{"36","37","38","39","40","41"}', '{"Quotidien","Soirée"}', 'Tissu premium', 'Mocassin Soft Taupe — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.', '{"/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.33 AM (5).jpeg"}', false, true, true, true),
('prd-017', 'escarpin-satin-noir', 'Escarpin Satin Noir', 'Chaussures', 'Sandales', 17000, 22000, 'XOF', 4.2, 6, 17, '{"Nude","Beige"}', '{"36","37","38","39","40","41"}', '{"Travail","Cérémonie"}', 'Cuir synthétique', 'Escarpin Satin Noir — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.', '{"/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.33 AM.jpeg"}', false, false, false, true),
('prd-018', 'talons-glamour-nude', 'Talons Glamour Nude', 'Chaussures', 'Talons', 19500, null, 'XOF', 4.3, 9, 19, '{"Noir"}', '{"36","37","38","39","40","41"}', '{"Soirée","Week-end"}', 'Daim', 'Talons Glamour Nude — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.', '{"/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.34 AM (1).jpeg"}', false, false, false, true),
('prd-019', 'baskets-mode-cr-me', 'Baskets Mode Crème', 'Chaussures', 'Baskets', 22000, null, 'XOF', 4.4, 12, 3, '{"Doré","Champagne"}', '{"36","37","38","39","40","41"}', '{"Cérémonie","Quotidien"}', 'Simili cuir', 'Baskets Mode Crème — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.', '{"/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.34 AM (2).jpeg"}', false, true, false, true),
('prd-020', 'sandale-f-te-champagne', 'Sandale Fête Champagne', 'Chaussures', 'Mocassins', 24500, null, 'XOF', 4.5, 15, 5, '{"Blanc","Crème"}', '{"36","37","38","39","40","41"}', '{"Week-end","Travail"}', 'Tissu premium', 'Sandale Fête Champagne — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.', '{"/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.34 AM (3).jpeg"}', false, false, false, true),
('prd-021', 'mocassin-l-gant-camel', 'Mocassin Élégant Camel', 'Chaussures', 'Escarpins', 27000, 32000, 'XOF', 4.6, 18, 7, '{"Rose","Rose poudré"}', '{"36","37","38","39","40","41"}', '{"Quotidien","Soirée"}', 'Cuir synthétique', 'Mocassin Élégant Camel — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.', '{"/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.34 AM (4).jpeg"}', false, false, true, true),
('prd-022', 'escarpin-pointu-rouge', 'Escarpin Pointu Rouge', 'Chaussures', 'Sandales', 12000, null, 'XOF', 4.7, 21, 9, '{"Rouge","Bordeaux"}', '{"36","37","38","39","40","41"}', '{"Travail","Cérémonie"}', 'Daim', 'Escarpin Pointu Rouge — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.', '{"/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.34 AM.jpeg"}', false, true, false, true),
('prd-023', 'talons-carr-s-beige', 'Talons Carrés Beige', 'Chaussures', 'Talons', 14500, null, 'XOF', 4.8, 24, 11, '{"Taupe","Camel"}', '{"36","37","38","39","40","41"}', '{"Soirée","Week-end"}', 'Simili cuir', 'Talons Carrés Beige — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.', '{"/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.35 AM (1).jpeg"}', false, false, false, true),
('prd-024', 'baskets-street-rose', 'Baskets Street Rose', 'Chaussures', 'Baskets', 17000, null, 'XOF', 4.9, 27, 13, '{"Argent"}', '{"36","37","38","39","40","41"}', '{"Cérémonie","Quotidien"}', 'Tissu premium', 'Baskets Street Rose — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.', '{"/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.35 AM (2).jpeg"}', false, false, false, true),
('prd-025', 'sandale-chic-noir', 'Sandale Chic Noir', 'Chaussures', 'Mocassins', 19500, 24500, 'XOF', 4.2, 30, 15, '{"Nude","Beige"}', '{"36","37","38","39","40","41"}', '{"Week-end","Travail"}', 'Cuir synthétique', 'Sandale Chic Noir — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.', '{"/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.35 AM (3).jpeg"}', false, true, false, true),
('prd-026', 'escarpin-prestige-dor', 'Escarpin Prestige Doré', 'Chaussures', 'Escarpins', 22000, null, 'XOF', 4.3, 33, 17, '{"Noir"}', '{"36","37","38","39","40","41"}', '{"Quotidien","Soirée"}', 'Daim', 'Escarpin Prestige Doré — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.', '{"/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.35 AM (4).jpeg"}', false, false, true, true),
('prd-027', 'talons-fins-bordeaux', 'Talons Fins Bordeaux', 'Chaussures', 'Sandales', 24500, null, 'XOF', 4.4, 36, 19, '{"Doré","Champagne"}', '{"36","37","38","39","40","41"}', '{"Travail","Cérémonie"}', 'Simili cuir', 'Talons Fins Bordeaux — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.', '{"/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.35 AM (5).jpeg"}', false, false, false, true),
('prd-028', 'mocassin-doux-blanc', 'Mocassin Doux Blanc', 'Chaussures', 'Talons', 27000, null, 'XOF', 4.5, 39, 3, '{"Blanc","Crème"}', '{"36","37","38","39","40","41"}', '{"Soirée","Week-end"}', 'Tissu premium', 'Mocassin Doux Blanc — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.', '{"/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.35 AM.jpeg"}', false, true, false, true),
('prd-029', 'sandale-luxe-nude', 'Sandale Luxe Nude', 'Chaussures', 'Baskets', 12000, 17000, 'XOF', 4.6, 42, 5, '{"Rose","Rose poudré"}', '{"36","37","38","39","40","41"}', '{"Cérémonie","Quotidien"}', 'Cuir synthétique', 'Sandale Luxe Nude — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.', '{"/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.36 AM (1).jpeg"}', false, false, false, true),
('prd-030', 'escarpin-moderne-taupe', 'Escarpin Moderne Taupe', 'Chaussures', 'Mocassins', 14500, null, 'XOF', 4.7, 45, 7, '{"Rouge","Bordeaux"}', '{"36","37","38","39","40","41"}', '{"Week-end","Travail"}', 'Daim', 'Escarpin Moderne Taupe — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.', '{"/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.36 AM (2).jpeg"}', false, false, false, true),
('prd-031', 'talons-soir-e-argent', 'Talons Soirée Argent', 'Chaussures', 'Escarpins', 17000, null, 'XOF', 4.8, 48, 9, '{"Taupe","Camel"}', '{"36","37","38","39","40","41"}', '{"Quotidien","Soirée"}', 'Simili cuir', 'Talons Soirée Argent — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.', '{"/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.36 AM (3).jpeg"}', false, true, true, true),
('prd-032', 'baskets-trend-beige', 'Baskets Trend Beige', 'Chaussures', 'Sandales', 19500, null, 'XOF', 4.9, 51, 11, '{"Argent"}', '{"36","37","38","39","40","41"}', '{"Travail","Cérémonie"}', 'Tissu premium', 'Baskets Trend Beige — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.', '{"/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.36 AM (4).jpeg"}', false, false, false, true),
('prd-033', 'sandale-haute-rose', 'Sandale Haute Rose', 'Chaussures', 'Talons', 22000, 27000, 'XOF', 4.2, 7, 13, '{"Nude","Beige"}', '{"36","37","38","39","40","41"}', '{"Soirée","Week-end"}', 'Cuir synthétique', 'Sandale Haute Rose — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.', '{"/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.36 AM.jpeg"}', false, false, false, true),
('prd-034', 'escarpin-classique-noir', 'Escarpin Classique Noir', 'Chaussures', 'Baskets', 24500, null, 'XOF', 4.3, 10, 15, '{"Noir"}', '{"36","37","38","39","40","41"}', '{"Cérémonie","Quotidien"}', 'Daim', 'Escarpin Classique Noir — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.', '{"/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.37 AM.jpeg"}', false, true, false, true),
('prd-035', 'sac-main-signature-beige-35', 'Sac à Main Signature Beige', 'Sacs & Accessoires', 'Sacs à main', 10000, 14000, 'XOF', 4.1, 4, 2, '{"Beige","Nude"}', '{"Unique"}', '{"Quotidien","Travail"}', 'Simili cuir', 'Sac à Main Signature Beige — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.11.59 AM (1).jpeg"}', true, true, true, true),
('prd-036', 'sac-bandouli-re-rose-poudr-36', 'Sac Bandoulière Rose Poudré', 'Sacs & Accessoires', 'Sacs bandoulière', 12500, null, 'XOF', 4.2, 6, 5, '{"Noir"}', '{"Unique"}', '{"Travail","Soirée"}', 'Cuir vegan', 'Sac Bandoulière Rose Poudré — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.11.59 AM.jpeg"}', true, false, false, true),
('prd-037', 'cabas-l-gant-noir-37', 'Cabas Élégant Noir', 'Sacs & Accessoires', 'Cabas', 15000, null, 'XOF', 4.3, 8, 8, '{"Rose poudré"}', '{"Unique"}', '{"Soirée","Cérémonie"}', 'Tissu texturé', 'Cabas Élégant Noir — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.00 AM (1).jpeg"}', true, false, false, true),
('prd-038', 'mini-sac-soir-e-dor-38', 'Mini Sac Soirée Doré', 'Sacs & Accessoires', 'Pochettes', 17500, null, 'XOF', 4.4, 10, 11, '{"Doré"}', '{"Unique"}', '{"Cérémonie","Week-end"}', 'Synthétique premium', 'Mini Sac Soirée Doré — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.00 AM (2).jpeg"}', true, false, false, true),
('prd-039', 'sac-paule-velours-bordeaux-39', 'Sac Épaule Velours Bordeaux', 'Sacs & Accessoires', 'Mini sacs', 20000, null, 'XOF', 4.5, 12, 14, '{"Bordeaux"}', '{"Unique"}', '{"Week-end","Quotidien"}', 'Simili cuir', 'Sac Épaule Velours Bordeaux — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.00 AM.jpeg"}', true, true, false, true),
('prd-040', 'sac-dos-chic-nude-40', 'Sac à Dos Chic Nude', 'Sacs & Accessoires', 'Sacs à main', 22500, 26500, 'XOF', 4.6, 14, 17, '{"Blanc","Crème"}', '{"Unique"}', '{"Quotidien","Travail"}', 'Cuir vegan', 'Sac à Dos Chic Nude — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.01 AM (1).jpeg"}', true, false, false, true),
('prd-041', 'sac-cabas-luxe-champagne-41', 'Sac Cabas Luxe Champagne', 'Sacs & Accessoires', 'Sacs bandoulière', 25000, null, 'XOF', 4.7, 16, 4, '{"Camel","Taupe"}', '{"Unique"}', '{"Travail","Soirée"}', 'Tissu texturé', 'Sac Cabas Luxe Champagne — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.01 AM (2).jpeg"}', true, false, true, true),
('prd-042', 'pochette-soir-e-argent-42', 'Pochette Soirée Argent', 'Sacs & Accessoires', 'Cabas', 10000, null, 'XOF', 4.8, 18, 7, '{"Champagne"}', '{"Unique"}', '{"Soirée","Cérémonie"}', 'Synthétique premium', 'Pochette Soirée Argent — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.01 AM.jpeg"}', true, false, false, true),
('prd-043', 'sac-bandouli-re-classique-camel-43', 'Sac Bandoulière Classique Camel', 'Sacs & Accessoires', 'Pochettes', 12500, null, 'XOF', 4.9, 20, 10, '{"Beige","Nude"}', '{"Unique"}', '{"Cérémonie","Week-end"}', 'Simili cuir', 'Sac Bandoulière Classique Camel — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.02 AM.jpeg"}', true, true, false, true),
('prd-044', 'sac-main-perle-blanc-44', 'Sac à Main Perle Blanc', 'Sacs & Accessoires', 'Mini sacs', 15000, null, 'XOF', 4.1, 22, 13, '{"Noir"}', '{"Unique"}', '{"Week-end","Quotidien"}', 'Cuir vegan', 'Sac à Main Perle Blanc — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.03 AM (1).jpeg"}', true, false, false, true),
('prd-045', 'mini-sac-tendance-rose-45', 'Mini Sac Tendance Rose', 'Sacs & Accessoires', 'Sacs à main', 17500, 21500, 'XOF', 4.2, 24, 16, '{"Rose poudré"}', '{"Unique"}', '{"Quotidien","Travail"}', 'Tissu texturé', 'Mini Sac Tendance Rose — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.03 AM (2).jpeg"}', false, false, false, true),
('prd-046', 'sac-paule-premium-noir-46', 'Sac Épaule Premium Noir', 'Sacs & Accessoires', 'Sacs bandoulière', 20000, null, 'XOF', 4.3, 26, 3, '{"Doré"}', '{"Unique"}', '{"Travail","Soirée"}', 'Synthétique premium', 'Sac Épaule Premium Noir — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.03 AM.jpeg"}', false, false, false, true),
('prd-047', 'cabas-mode-beige-47', 'Cabas Mode Beige', 'Sacs & Accessoires', 'Cabas', 22500, null, 'XOF', 4.4, 28, 6, '{"Bordeaux"}', '{"Unique"}', '{"Soirée","Cérémonie"}', 'Simili cuir', 'Cabas Mode Beige — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.04 AM (1).jpeg"}', false, true, true, true),
('prd-048', 'sac-bandouli-re-or-48', 'Sac Bandoulière Or', 'Sacs & Accessoires', 'Pochettes', 25000, null, 'XOF', 4.5, 30, 9, '{"Blanc","Crème"}', '{"Unique"}', '{"Cérémonie","Week-end"}', 'Cuir vegan', 'Sac Bandoulière Or — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.04 AM (2).jpeg"}', false, false, false, true),
('prd-049', 'pochette-glamour-bordeaux-49', 'Pochette Glamour Bordeaux', 'Sacs & Accessoires', 'Mini sacs', 10000, null, 'XOF', 4.6, 32, 12, '{"Camel","Taupe"}', '{"Unique"}', '{"Week-end","Quotidien"}', 'Tissu texturé', 'Pochette Glamour Bordeaux — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.04 AM (3).jpeg"}', false, false, false, true),
('prd-050', 'sac-main-structur-taupe-50', 'Sac à Main Structuré Taupe', 'Sacs & Accessoires', 'Sacs à main', 12500, 16500, 'XOF', 4.7, 34, 15, '{"Champagne"}', '{"Unique"}', '{"Quotidien","Travail"}', 'Synthétique premium', 'Sac à Main Structuré Taupe — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.04 AM (4).jpeg"}', false, false, false, true),
('prd-051', 'sac-paule-soft-nude-51', 'Sac Épaule Soft Nude', 'Sacs & Accessoires', 'Sacs bandoulière', 15000, null, 'XOF', 4.8, 36, 2, '{"Beige","Nude"}', '{"Unique"}', '{"Travail","Soirée"}', 'Simili cuir', 'Sac Épaule Soft Nude — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.04 AM.jpeg"}', false, true, false, true),
('prd-052', 'mini-sac-luxe-noir-52', 'Mini Sac Luxe Noir', 'Sacs & Accessoires', 'Cabas', 17500, null, 'XOF', 4.9, 38, 5, '{"Noir"}', '{"Unique"}', '{"Soirée","Cérémonie"}', 'Cuir vegan', 'Mini Sac Luxe Noir — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.05 AM (1).jpeg"}', false, false, false, true),
('prd-053', 'cabas-shopping-cr-me-53', 'Cabas Shopping Crème', 'Sacs & Accessoires', 'Pochettes', 20000, null, 'XOF', 4.1, 40, 8, '{"Rose poudré"}', '{"Unique"}', '{"Cérémonie","Week-end"}', 'Tissu texturé', 'Cabas Shopping Crème — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.05 AM (2).jpeg"}', false, false, true, true),
('prd-054', 'sac-bandouli-re-l-gance-rose-54', 'Sac Bandoulière Élégance Rose', 'Sacs & Accessoires', 'Mini sacs', 22500, null, 'XOF', 4.2, 42, 11, '{"Doré"}', '{"Unique"}', '{"Week-end","Quotidien"}', 'Synthétique premium', 'Sac Bandoulière Élégance Rose — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.05 AM (3).jpeg"}', false, false, false, true),
('prd-055', 'pochette-cristal-dor-55', 'Pochette Cristal Doré', 'Sacs & Accessoires', 'Sacs à main', 25000, 29000, 'XOF', 4.3, 5, 14, '{"Bordeaux"}', '{"Unique"}', '{"Quotidien","Travail"}', 'Simili cuir', 'Pochette Cristal Doré — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.05 AM (4).jpeg"}', false, true, false, true),
('prd-056', 'sac-main-city-beige-56', 'Sac à Main City Beige', 'Sacs & Accessoires', 'Sacs bandoulière', 10000, null, 'XOF', 4.4, 7, 17, '{"Blanc","Crème"}', '{"Unique"}', '{"Travail","Soirée"}', 'Cuir vegan', 'Sac à Main City Beige — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.05 AM.jpeg"}', false, false, false, true),
('prd-057', 'sac-paule-chic-champagne-57', 'Sac Épaule Chic Champagne', 'Sacs & Accessoires', 'Cabas', 12500, null, 'XOF', 4.5, 9, 4, '{"Camel","Taupe"}', '{"Unique"}', '{"Soirée","Cérémonie"}', 'Tissu texturé', 'Sac Épaule Chic Champagne — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.06 AM (1).jpeg"}', false, false, false, true),
('prd-058', 'mini-sac-urban-camel-58', 'Mini Sac Urban Camel', 'Sacs & Accessoires', 'Pochettes', 15000, null, 'XOF', 4.6, 11, 7, '{"Champagne"}', '{"Unique"}', '{"Cérémonie","Week-end"}', 'Synthétique premium', 'Mini Sac Urban Camel — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.06 AM (2).jpeg"}', false, false, false, true),
('prd-059', 'sac-cabas-premium-noir-59', 'Sac Cabas Premium Noir', 'Sacs & Accessoires', 'Mini sacs', 17500, null, 'XOF', 4.7, 13, 10, '{"Beige","Nude"}', '{"Unique"}', '{"Week-end","Quotidien"}', 'Simili cuir', 'Sac Cabas Premium Noir — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.06 AM (3).jpeg"}', false, true, true, true),
('prd-060', 'sac-bandouli-re-finesse-nude-60', 'Sac Bandoulière Finesse Nude', 'Sacs & Accessoires', 'Sacs à main', 20000, 24000, 'XOF', 4.8, 15, 13, '{"Noir"}', '{"Unique"}', '{"Quotidien","Travail"}', 'Cuir vegan', 'Sac Bandoulière Finesse Nude — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.06 AM (4).jpeg"}', false, false, false, true),
('prd-061', 'pochette-prestige-argent-61', 'Pochette Prestige Argent', 'Sacs & Accessoires', 'Sacs bandoulière', 22500, null, 'XOF', 4.9, 17, 16, '{"Rose poudré"}', '{"Unique"}', '{"Travail","Soirée"}', 'Tissu texturé', 'Pochette Prestige Argent — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.06 AM.jpeg"}', false, false, false, true),
('prd-062', 'sac-main-romance-rose-62', 'Sac à Main Romance Rose', 'Sacs & Accessoires', 'Cabas', 25000, null, 'XOF', 4.1, 19, 3, '{"Doré"}', '{"Unique"}', '{"Soirée","Cérémonie"}', 'Synthétique premium', 'Sac à Main Romance Rose — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.07 AM (1).jpeg"}', false, false, false, true),
('prd-063', 'sac-paule-moderne-taupe-63', 'Sac Épaule Moderne Taupe', 'Sacs & Accessoires', 'Pochettes', 10000, null, 'XOF', 4.2, 21, 6, '{"Bordeaux"}', '{"Unique"}', '{"Cérémonie","Week-end"}', 'Simili cuir', 'Sac Épaule Moderne Taupe — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.07 AM (2).jpeg"}', false, true, false, true),
('prd-064', 'mini-sac-soir-e-bordeaux-64', 'Mini Sac Soirée Bordeaux', 'Sacs & Accessoires', 'Mini sacs', 12500, null, 'XOF', 4.3, 23, 9, '{"Blanc","Crème"}', '{"Unique"}', '{"Week-end","Quotidien"}', 'Cuir vegan', 'Mini Sac Soirée Bordeaux — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.07 AM (3).jpeg"}', false, false, false, true),
('prd-065', 'cabas-raffin-blanc-65', 'Cabas Raffiné Blanc', 'Sacs & Accessoires', 'Sacs à main', 15000, 19000, 'XOF', 4.4, 25, 12, '{"Camel","Taupe"}', '{"Unique"}', '{"Quotidien","Travail"}', 'Tissu texturé', 'Cabas Raffiné Blanc — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.07 AM (4).jpeg"}', false, false, true, true),
('prd-066', 'sac-bandouli-re-daily-beige-66', 'Sac Bandoulière Daily Beige', 'Sacs & Accessoires', 'Sacs bandoulière', 17500, null, 'XOF', 4.5, 27, 15, '{"Champagne"}', '{"Unique"}', '{"Travail","Soirée"}', 'Synthétique premium', 'Sac Bandoulière Daily Beige — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.07 AM (5).jpeg"}', false, false, false, true),
('prd-067', 'pochette-l-gante-noir-67', 'Pochette Élégante Noir', 'Sacs & Accessoires', 'Cabas', 20000, null, 'XOF', 4.6, 29, 2, '{"Beige","Nude"}', '{"Unique"}', '{"Soirée","Cérémonie"}', 'Simili cuir', 'Pochette Élégante Noir — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.07 AM.jpeg"}', false, true, false, true),
('prd-068', 'sac-main-aura-dor-68', 'Sac à Main Aura Doré', 'Sacs & Accessoires', 'Pochettes', 22500, null, 'XOF', 4.7, 31, 5, '{"Noir"}', '{"Unique"}', '{"Cérémonie","Week-end"}', 'Cuir vegan', 'Sac à Main Aura Doré — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.08 AM (1).jpeg"}', false, false, false, true),
('prd-069', 'sac-paule-confort-rose-69', 'Sac Épaule Confort Rose', 'Sacs & Accessoires', 'Mini sacs', 25000, null, 'XOF', 4.8, 33, 8, '{"Rose poudré"}', '{"Unique"}', '{"Week-end","Quotidien"}', 'Tissu texturé', 'Sac Épaule Confort Rose — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.08 AM (2).jpeg"}', false, false, false, true),
('prd-070', 'mini-sac-charme-champagne-70', 'Mini Sac Charme Champagne', 'Sacs & Accessoires', 'Sacs à main', 10000, 14000, 'XOF', 4.9, 35, 11, '{"Doré"}', '{"Unique"}', '{"Quotidien","Travail"}', 'Synthétique premium', 'Mini Sac Charme Champagne — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.08 AM (3).jpeg"}', false, false, false, true),
('prd-071', 'cabas-signature-camel-71', 'Cabas Signature Camel', 'Sacs & Accessoires', 'Sacs bandoulière', 12500, null, 'XOF', 4.1, 37, 14, '{"Bordeaux"}', '{"Unique"}', '{"Travail","Soirée"}', 'Simili cuir', 'Cabas Signature Camel — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.08 AM (4).jpeg"}', false, true, true, true),
('prd-072', 'sac-bandouli-re-trend-nude-72', 'Sac Bandoulière Trend Nude', 'Sacs & Accessoires', 'Cabas', 15000, null, 'XOF', 4.2, 39, 17, '{"Blanc","Crème"}', '{"Unique"}', '{"Soirée","Cérémonie"}', 'Cuir vegan', 'Sac Bandoulière Trend Nude — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.08 AM.jpeg"}', false, false, false, true),
('prd-073', 'pochette-lux-beige-73', 'Pochette Lux Beige', 'Sacs & Accessoires', 'Pochettes', 17500, null, 'XOF', 4.3, 41, 4, '{"Camel","Taupe"}', '{"Unique"}', '{"Cérémonie","Week-end"}', 'Tissu texturé', 'Pochette Lux Beige — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.09 AM (1).jpeg"}', false, false, false, true),
('prd-074', 'sac-main-velvet-bordeaux-74', 'Sac à Main Velvet Bordeaux', 'Sacs & Accessoires', 'Mini sacs', 20000, null, 'XOF', 4.4, 4, 7, '{"Champagne"}', '{"Unique"}', '{"Week-end","Quotidien"}', 'Synthétique premium', 'Sac à Main Velvet Bordeaux — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.09 AM (2).jpeg"}', false, false, false, true),
('prd-075', 'sac-paule-icon-noir-75', 'Sac Épaule Icon Noir', 'Sacs & Accessoires', 'Sacs à main', 22500, 26500, 'XOF', 4.5, 6, 10, '{"Beige","Nude"}', '{"Unique"}', '{"Quotidien","Travail"}', 'Simili cuir', 'Sac Épaule Icon Noir — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.09 AM (3).jpeg"}', false, true, false, true),
('prd-076', 'mini-sac-bijou-argent-76', 'Mini Sac Bijou Argent', 'Sacs & Accessoires', 'Sacs bandoulière', 25000, null, 'XOF', 4.6, 8, 13, '{"Noir"}', '{"Unique"}', '{"Travail","Soirée"}', 'Cuir vegan', 'Mini Sac Bijou Argent — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.09 AM (4).jpeg"}', false, false, false, true),
('prd-077', 'cabas-douceur-rose-77', 'Cabas Douceur Rose', 'Sacs & Accessoires', 'Cabas', 10000, null, 'XOF', 4.7, 10, 16, '{"Rose poudré"}', '{"Unique"}', '{"Soirée","Cérémonie"}', 'Tissu texturé', 'Cabas Douceur Rose — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.09 AM.jpeg"}', false, false, true, true),
('prd-078', 'sac-bandouli-re-star-taupe-78', 'Sac Bandoulière Star Taupe', 'Sacs & Accessoires', 'Pochettes', 12500, null, 'XOF', 4.8, 12, 3, '{"Doré"}', '{"Unique"}', '{"Cérémonie","Week-end"}', 'Synthétique premium', 'Sac Bandoulière Star Taupe — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.10 AM (1).jpeg"}', false, false, false, true),
('prd-079', 'pochette-nude-chic-79', 'Pochette Nude Chic', 'Sacs & Accessoires', 'Mini sacs', 15000, null, 'XOF', 4.9, 14, 6, '{"Bordeaux"}', '{"Unique"}', '{"Week-end","Quotidien"}', 'Simili cuir', 'Pochette Nude Chic — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.10 AM (2).jpeg"}', false, true, false, true),
('prd-080', 'sac-main-majest-cr-me-80', 'Sac à Main Majesté Crème', 'Sacs & Accessoires', 'Sacs à main', 17500, 21500, 'XOF', 4.1, 16, 9, '{"Blanc","Crème"}', '{"Unique"}', '{"Quotidien","Travail"}', 'Cuir vegan', 'Sac à Main Majesté Crème — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.10 AM (3).jpeg"}', false, false, false, true),
('prd-081', 'sac-paule-glow-dor-81', 'Sac Épaule Glow Doré', 'Sacs & Accessoires', 'Sacs bandoulière', 20000, null, 'XOF', 4.2, 18, 12, '{"Camel","Taupe"}', '{"Unique"}', '{"Travail","Soirée"}', 'Tissu texturé', 'Sac Épaule Glow Doré — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.10 AM (4).jpeg"}', false, false, false, true),
('prd-082', 'mini-sac-pearl-blanc-82', 'Mini Sac Pearl Blanc', 'Sacs & Accessoires', 'Cabas', 22500, null, 'XOF', 4.3, 20, 15, '{"Champagne"}', '{"Unique"}', '{"Soirée","Cérémonie"}', 'Synthétique premium', 'Mini Sac Pearl Blanc — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.10 AM.jpeg"}', false, false, false, true),
('prd-083', 'cabas-urban-beige-83', 'Cabas Urban Beige', 'Sacs & Accessoires', 'Pochettes', 25000, null, 'XOF', 4.4, 22, 2, '{"Beige","Nude"}', '{"Unique"}', '{"Cérémonie","Week-end"}', 'Simili cuir', 'Cabas Urban Beige — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.11 AM (1).jpeg"}', false, true, true, true),
('prd-084', 'sac-bandouli-re-bloom-rose-84', 'Sac Bandoulière Bloom Rose', 'Sacs & Accessoires', 'Mini sacs', 10000, null, 'XOF', 4.5, 24, 5, '{"Noir"}', '{"Unique"}', '{"Week-end","Quotidien"}', 'Cuir vegan', 'Sac Bandoulière Bloom Rose — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.11 AM (2).jpeg"}', false, false, false, true),
('prd-085', 'pochette-classique-noir-85', 'Pochette Classique Noir', 'Sacs & Accessoires', 'Sacs à main', 12500, 16500, 'XOF', 4.6, 26, 8, '{"Rose poudré"}', '{"Unique"}', '{"Quotidien","Travail"}', 'Tissu texturé', 'Pochette Classique Noir — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.11 AM (3).jpeg"}', false, false, false, true),
('prd-086', 'sac-main-lise-champagne-86', 'Sac à Main Élise Champagne', 'Sacs & Accessoires', 'Sacs bandoulière', 15000, null, 'XOF', 4.7, 28, 11, '{"Doré"}', '{"Unique"}', '{"Travail","Soirée"}', 'Synthétique premium', 'Sac à Main Élise Champagne — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.11 AM (4).jpeg"}', false, false, false, true),
('prd-087', 'sac-paule-nova-camel-87', 'Sac Épaule Nova Camel', 'Sacs & Accessoires', 'Cabas', 17500, null, 'XOF', 4.8, 30, 14, '{"Bordeaux"}', '{"Unique"}', '{"Soirée","Cérémonie"}', 'Simili cuir', 'Sac Épaule Nova Camel — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.11 AM (5).jpeg"}', false, true, false, true),
('prd-088', 'mini-sac-diva-bordeaux-88', 'Mini Sac Diva Bordeaux', 'Sacs & Accessoires', 'Pochettes', 20000, null, 'XOF', 4.9, 32, 17, '{"Blanc","Crème"}', '{"Unique"}', '{"Cérémonie","Week-end"}', 'Cuir vegan', 'Mini Sac Diva Bordeaux — l''accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.', '{"/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.11 AM.jpeg"}', false, false, false, true)
on conflict (id) do nothing;

-- Chez Loulou — Avis vérifiés + programme fidélité
-- Run this in Supabase SQL Editor after admin-policies.sql.
-- Idempotent: safe to run multiple times.

create extension if not exists "pgcrypto";

-- Admin helper (kept here so this file can be run independently).
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(
    (select true from public.profiles where id = auth.uid() and role = 'admin'),
    lower(coalesce(auth.jwt() ->> 'email', '')) in (
      'roxanneloulou37@gmail.com',
      'pacmanghoster@gmail.com'
    )
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------------- Avis clients ----------------
create table if not exists public.reviews (
  id text primary key,
  product_id text not null references public.products(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  customer_name text not null,
  rating integer not null check (rating between 1 and 5),
  comment text not null,
  photo_url text,
  status text not null default 'En attente' check (status in ('En attente', 'Approuvé', 'Rejeté')),
  created_at timestamptz not null default now()
);

create index if not exists reviews_product_status_idx on public.reviews (product_id, status);

alter table public.reviews enable row level security;

drop policy if exists "reviews public approved read" on public.reviews;
create policy "reviews public approved read" on public.reviews
  for select using (status = 'Approuvé');

drop policy if exists "reviews own read" on public.reviews;
create policy "reviews own read" on public.reviews
  for select using (auth.uid() = user_id);

drop policy if exists "reviews own insert" on public.reviews;
create policy "reviews own insert" on public.reviews
  for insert with check (auth.uid() = user_id and status = 'En attente');

drop policy if exists "reviews admin read" on public.reviews;
create policy "reviews admin read" on public.reviews
  for select using (public.is_admin());

drop policy if exists "reviews admin update" on public.reviews;
create policy "reviews admin update" on public.reviews
  for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "reviews admin delete" on public.reviews;
create policy "reviews admin delete" on public.reviews
  for delete using (public.is_admin());

-- ---------------- Fidélité ----------------
create table if not exists public.loyalty_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  points integer not null default 0,
  lifetime_points integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.loyalty_transactions (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  order_id text references public.orders(id) on delete set null,
  points integer not null,
  reason text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists loyalty_transactions_user_idx on public.loyalty_transactions (user_id, created_at);

alter table public.loyalty_accounts enable row level security;
alter table public.loyalty_transactions enable row level security;

drop policy if exists "loyalty own read" on public.loyalty_accounts;
create policy "loyalty own read" on public.loyalty_accounts
  for select using (auth.uid() = user_id);

drop policy if exists "loyalty admin read" on public.loyalty_accounts;
create policy "loyalty admin read" on public.loyalty_accounts
  for select using (public.is_admin());

drop policy if exists "loyalty admin update" on public.loyalty_accounts;
create policy "loyalty admin update" on public.loyalty_accounts
  for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "loyalty transactions own read" on public.loyalty_transactions;
create policy "loyalty transactions own read" on public.loyalty_transactions
  for select using (auth.uid() = user_id);

drop policy if exists "loyalty transactions admin read" on public.loyalty_transactions;
create policy "loyalty transactions admin read" on public.loyalty_transactions
  for select using (public.is_admin());

-- Admin can map loyalty accounts to customer emails in the dashboard.
drop policy if exists "profiles admin read" on public.profiles;
create policy "profiles admin read" on public.profiles
  for select using (public.is_admin());

-- 1 point gagné par tranche de 1 000 FCFA commandée.
create or replace function public.award_loyalty_points()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  earned integer := floor(new.total::numeric / 1000)::integer;
begin
  if new.user_id is null or earned <= 0 then
    return new;
  end if;

  insert into public.loyalty_accounts (user_id, points, lifetime_points, updated_at)
  values (new.user_id, earned, earned, now())
  on conflict (user_id) do update
    set points = public.loyalty_accounts.points + excluded.points,
        lifetime_points = public.loyalty_accounts.lifetime_points + excluded.lifetime_points,
        updated_at = now();

  insert into public.loyalty_transactions (id, user_id, order_id, points, reason)
  values ('ltx-' || gen_random_uuid()::text, new.user_id, new.id, earned, 'Commande ' || new.id);

  return new;
end;
$$;

drop trigger if exists orders_award_loyalty on public.orders;
create trigger orders_award_loyalty
after insert on public.orders
for each row execute function public.award_loyalty_points();

-- Déduction atomique des points utilisés en checkout.
create or replace function public.redeem_loyalty_points(p_points integer, p_reason text default 'Récompense')
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  available integer;
begin
  if p_points is null or p_points <= 0 then
    return false;
  end if;

  select points into available
  from public.loyalty_accounts
  where user_id = auth.uid()
  for update;

  if available is null or available < p_points then
    return false;
  end if;

  update public.loyalty_accounts
  set points = points - p_points, updated_at = now()
  where user_id = auth.uid();

  insert into public.loyalty_transactions (id, user_id, points, reason)
  values ('ltx-' || gen_random_uuid()::text, auth.uid(), -p_points, coalesce(p_reason, 'Récompense'));

  return true;
end;
$$;

revoke all on function public.redeem_loyalty_points(integer, text) from public;
grant execute on function public.redeem_loyalty_points(integer, text) to authenticated;

-- Ajustement manuel réservé à l'admin.
create or replace function public.adjust_loyalty_points(p_user_id uuid, p_points integer, p_reason text default 'Ajustement admin')
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_admin() or p_points is null or p_points = 0 then
    return false;
  end if;

  insert into public.loyalty_accounts (user_id, points, lifetime_points, updated_at)
  values (p_user_id, greatest(p_points, 0), greatest(p_points, 0), now())
  on conflict (user_id) do update
    set points = greatest(public.loyalty_accounts.points + p_points, 0),
        lifetime_points = public.loyalty_accounts.lifetime_points + greatest(p_points, 0),
        updated_at = now();

  insert into public.loyalty_transactions (id, user_id, points, reason)
  values ('ltx-' || gen_random_uuid()::text, p_user_id, p_points, coalesce(p_reason, 'Ajustement admin'));

  return true;
end;
$$;

revoke all on function public.adjust_loyalty_points(uuid, integer, text) from public;
grant execute on function public.adjust_loyalty_points(uuid, integer, text) to authenticated;
