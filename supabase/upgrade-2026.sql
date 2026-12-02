-- Chez Loulou — mise à niveau 2026
-- À exécuter dans Supabase (SQL Editor) ou via psql.
-- Idempotent : peut être relancé sans risque.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- 1. Avis : nom du produit au moment du dépôt (évite les IDs bruts en admin)
-- ---------------------------------------------------------------------------
alter table public.reviews add column if not exists product_name text;

update public.reviews r
set product_name = p.name
from public.products p
where r.product_name is null and r.product_id = p.id;

-- ---------------------------------------------------------------------------
-- 2. Saisons commerciales récurrentes (mois/jour), pilotables depuis l'admin
-- ---------------------------------------------------------------------------
create table if not exists public.seasons (
  id text primary key,
  name text not null,
  emoji text not null default '✨',
  banner text not null default '',
  promo_code text,
  discount_percent integer not null default 0 check (discount_percent between 0 and 90),
  theme text not null default 'custom',
  start_month integer not null check (start_month between 1 and 12),
  start_day integer not null check (start_day between 1 and 31),
  end_month integer not null check (end_month between 1 and 12),
  end_day integer not null check (end_day between 1 and 31),
  active boolean not null default true,
  priority integer not null default 0,
  manual boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.seasons enable row level security;

drop policy if exists "seasons public read" on public.seasons;
create policy "seasons public read" on public.seasons
  for select using (active = true);

drop policy if exists "seasons admin read" on public.seasons;
create policy "seasons admin read" on public.seasons
  for select using (public.is_admin());

drop policy if exists "seasons admin write" on public.seasons;
create policy "seasons admin write" on public.seasons
  for all using (public.is_admin()) with check (public.is_admin());

create or replace function public.touch_seasons_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists seasons_touch_updated_at on public.seasons;
create trigger seasons_touch_updated_at
before update on public.seasons
for each row execute function public.touch_seasons_updated_at();

insert into public.seasons
  (id, name, emoji, banner, promo_code, discount_percent, theme, start_month, start_day, end_month, end_day, active, priority, manual)
values
  ('nouvel-an', 'Nouvel An', '🎉', 'Bonne année ! Repartez du bon pied avec -10% sur la sélection.', 'NOUVELAN10', 10, 'noel', 12, 30, 1, 7, true, 60, false),
  ('saint-valentin', 'Saint-Valentin', '💝', 'Saint-Valentin : offrez-lui une tenue qui fait battre le cœur. -10% avec AMOUR10.', 'AMOUR10', 10, 'valentin', 2, 5, 2, 16, true, 55, false),
  ('soldes', 'Soldes', '🏷️', 'Soldes Chez Loulou : les prix baissent, le style reste.', 'SOLDES15', 15, 'soldes', 1, 8, 2, 4, true, 20, false),
  ('ramadan', 'Ramadan & Aïd', '🌙', 'Préparez l''Aïd avec élégance : sélection spéciale et -10% avec AID10.', 'AID10', 10, 'ramadan', 2, 17, 3, 20, false, 50, false),
  ('paques', 'Pâques', '🐣', 'Pâques : des couleurs douces et des prix légers.', 'PAQUES10', 10, 'paques', 3, 15, 4, 25, true, 30, false),
  ('fete-meres', 'Fête des mères', '💐', 'Pour toutes les mamans : une sélection tendre et élégante.', 'MAMAN10', 10, 'custom', 5, 20, 6, 10, true, 35, false),
  ('ete', 'Été', '☀️', 'Été : sandales, sacs et couleurs lumineuses. -10% avec ETE10.', 'ETE10', 10, 'ete', 6, 15, 8, 31, true, 25, false),
  ('rentree', 'Rentrée', '🎒', 'Rentrée : un look neuf pour une nouvelle année.', 'RENTREE10', 10, 'rentree', 8, 15, 9, 20, true, 25, false),
  ('halloween', 'Halloween', '🎃', 'Halloween : sortez votre côté audacieux.', 'HALLOWEEN10', 10, 'custom', 10, 20, 10, 31, true, 30, false),
  ('black-friday', 'Black Friday', '🖤', 'Black Friday : jusqu''à -30% sur la sélection. Code BLACK30.', 'BLACK30', 30, 'black-friday', 11, 20, 11, 30, true, 70, false),
  ('noel', 'Fêtes de fin d''année', '🎄', 'Noël Chez Loulou : brillez pour les fêtes. -15% avec NOEL15.', 'NOEL15', 15, 'noel', 12, 1, 12, 29, true, 65, false)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- 3. Newsletter (formulaire d'accueil + admin)
-- ---------------------------------------------------------------------------
create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  source text not null default 'site',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.newsletter_subscribers enable row level security;

drop policy if exists "newsletter public insert" on public.newsletter_subscribers;
create policy "newsletter public insert" on public.newsletter_subscribers
  for insert with check (true);

drop policy if exists "newsletter admin read" on public.newsletter_subscribers;
create policy "newsletter admin read" on public.newsletter_subscribers
  for select using (public.is_admin());

drop policy if exists "newsletter admin update" on public.newsletter_subscribers;
create policy "newsletter admin update" on public.newsletter_subscribers
  for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "newsletter admin delete" on public.newsletter_subscribers;
create policy "newsletter admin delete" on public.newsletter_subscribers
  for delete using (public.is_admin());

-- ---------------------------------------------------------------------------
-- 4. Fidélité : créditer les points à la livraison (et non à la commande)
-- ---------------------------------------------------------------------------
create unique index if not exists loyalty_transactions_order_unique
  on public.loyalty_transactions (order_id)
  where order_id is not null;

create or replace function public.award_loyalty_points()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  earned integer := floor(new.total::numeric / 1000)::integer;
  inserted boolean := false;
begin
  -- Les points sont acquis uniquement quand la commande est livrée.
  if new.user_id is null or earned <= 0 or new.status <> 'Livrée' then
    return new;
  end if;

  if tg_op = 'UPDATE' and old.status = 'Livrée' then
    return new;
  end if;

  insert into public.loyalty_transactions (id, user_id, order_id, points, reason)
  values ('ltx-' || gen_random_uuid()::text, new.user_id, new.id, earned, 'Commande livrée ' || new.id)
  on conflict (order_id) where order_id is not null do nothing;

  if found then
    inserted := true;
  end if;

  if inserted then
    insert into public.loyalty_accounts (user_id, points, lifetime_points, updated_at)
    values (new.user_id, earned, earned, now())
    on conflict (user_id) do update
      set points = public.loyalty_accounts.points + excluded.points,
          lifetime_points = public.loyalty_accounts.lifetime_points + excluded.lifetime_points,
          updated_at = now();
  end if;

  return new;
end;
$$;

drop trigger if exists orders_award_loyalty on public.orders;
create trigger orders_award_loyalty
after insert or update of status on public.orders
for each row execute function public.award_loyalty_points();

-- ---------------------------------------------------------------------------
-- 5. Index de performance pour le tableau de bord
-- ---------------------------------------------------------------------------
create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_status_idx on public.orders (status);
create index if not exists orders_user_idx on public.orders (user_id, created_at desc);
create index if not exists reviews_status_idx on public.reviews (status, created_at desc);
create index if not exists email_subscribers_created_idx on public.newsletter_subscribers (created_at desc);

notify pgrst, 'reload schema';
