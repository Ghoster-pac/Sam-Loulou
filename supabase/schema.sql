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
