-- Chez Loulou — RLS admin policies
-- Run this in Supabase SQL Editor after setup-all.sql.
-- Idempotent: safe to run multiple times.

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
