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
