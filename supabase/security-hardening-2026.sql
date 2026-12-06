-- =====================================================================
-- Chez Loulou — Durcissement sécurité & intégrité (2026)
-- À exécuter dans Supabase → SQL Editor, APRÈS tous les autres scripts :
--   schema/setup-all → admin-policies → reviews-loyalty → admin-media
--   → upgrade-2026 → notifications-2026 → seasons-events-2026
--   → analytics-2026 → CE FICHIER EN DERNIER.
--
-- ⚠️ Ne jamais rejouer schema.sql, setup-all.sql ou reviews-loyalty.sql
--    après ce fichier : ils rétablissent l'ancien trigger de fidélité.
--
-- Idempotent : peut être relancé sans risque (les contraintes sont
-- ajoutées seulement si elles n'existent pas encore).
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- 1. is_admin() : le rôle en base est l'UNIQUE source de vérité.
--    L'email (même officiel) ne donne plus jamais les droits admin.
-- ---------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------------
-- 2. Profils : impossible de s'auto-promouvoir admin ou de changer
--    son email de profil depuis le client.
-- ---------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_role_check'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_role_check
      check (role in ('admin', 'customer'))
      not valid;
  end if;
end $$;

create or replace function public.protect_profile_privileges()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  -- Clé service_role / SQL Editor : auth.uid() est null → opération serveur.
  if auth.uid() is null then
    return new;
  end if;

  -- Un administrateur authentifié peut gérer les rôles.
  if public.is_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.role is distinct from 'customer' then
      raise exception 'Un profil client doit avoir le rôle customer';
    end if;
  elsif tg_op = 'UPDATE' then
    if new.role is distinct from old.role then
      raise exception 'Modification du rôle interdite';
    end if;
    if new.email is distinct from old.email then
      raise exception 'Modification de l''email de profil interdite';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists protect_profile_privileges on public.profiles;
create trigger protect_profile_privileges
before insert or update on public.profiles
for each row execute function public.protect_profile_privileges();

-- Un client ne peut créer que son propre profil, avec le rôle customer.
drop policy if exists "profiles own insert" on public.profiles;
create policy "profiles own insert" on public.profiles
  for insert with check (auth.uid() = id and role = 'customer');

-- ---------------------------------------------------------------------
-- 3. Commandes : plus aucune insertion directe depuis le navigateur.
--    Les commandes sont créées uniquement par l'API serveur (clé service).
-- ---------------------------------------------------------------------
drop policy if exists "orders insert" on public.orders;
revoke insert on public.orders from anon, authenticated;

-- ---------------------------------------------------------------------
-- 4. Fidélité : les points sont crédités UNIQUEMENT au passage réel
--    à « Livrée » (jamais à l'INSERT, jamais deux fois).
-- ---------------------------------------------------------------------
-- L'unicité porte uniquement sur les GAINS (points > 0). Une déduction
-- de points liée à une commande (points < 0) ne doit pas empêcher de
-- gagner les points de cette même commande une fois livrée.
drop index if exists public.loyalty_transactions_order_unique;
create unique index loyalty_transactions_order_unique
  on public.loyalty_transactions (order_id)
  where order_id is not null and points > 0;

create or replace function public.award_loyalty_points()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  earned integer;
begin
  -- Sécurité : aucun point à la création de la commande.
  if tg_op <> 'UPDATE' then
    return new;
  end if;

  if new.user_id is null or new.status is distinct from 'Livrée' then
    return new;
  end if;

  if old.status = 'Livrée' then
    return new;
  end if;

  -- Déjà crédité pour cette commande : on ne double jamais le gain.
  if exists (
    select 1 from public.loyalty_transactions
    where order_id = new.id and points > 0
  ) then
    return new;
  end if;

  earned := floor(new.total::numeric / 1000)::integer;
  if earned <= 0 then
    return new;
  end if;

  insert into public.loyalty_transactions (id, user_id, order_id, points, reason)
  values ('ltx-' || gen_random_uuid()::text, new.user_id, new.id, earned, 'Commande livrée ' || new.id);

  insert into public.loyalty_accounts (user_id, points, lifetime_points, updated_at)
  values (new.user_id, earned, earned, now())
  on conflict (user_id) do update
    set points = public.loyalty_accounts.points + excluded.points,
        lifetime_points = public.loyalty_accounts.lifetime_points + excluded.lifetime_points,
        updated_at = now();

  return new;
end;
$$;

drop trigger if exists orders_award_loyalty on public.orders;
create trigger orders_award_loyalty
after update of status on public.orders
for each row execute function public.award_loyalty_points();

-- Déduction des points : accepte désormais l'order_id pour tracer et
-- empêcher une double utilisation sur la même commande.
drop function if exists public.redeem_loyalty_points(integer, text);

create or replace function public.redeem_loyalty_points(
  p_points integer,
  p_reason text default 'Récompense',
  p_order_id text default null
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  available integer;
begin
  if auth.uid() is null or p_points is null or p_points <= 0 then
    return false;
  end if;

  if p_order_id is not null and exists (
    select 1 from public.loyalty_transactions
    where order_id = p_order_id and points < 0
  ) then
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

  insert into public.loyalty_transactions (id, user_id, order_id, points, reason)
  values (
    'ltx-' || gen_random_uuid()::text,
    auth.uid(),
    p_order_id,
    -p_points,
    coalesce(p_reason, 'Récompense')
  );

  return true;
end;
$$;

revoke all on function public.redeem_loyalty_points(integer, text, text) from public;
grant execute on function public.redeem_loyalty_points(integer, text, text) to authenticated;

-- ---------------------------------------------------------------------
-- 5. Stock atomique : décrémentation sans course, restauration sur
--    annulation/remboursement.
--    Retour de decrement_product_stock :
--      >= 0 : nouveau stock
--      -1   : produit absent du miroir Supabase
--      -2   : stock insuffisant
-- ---------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'products_stock_nonnegative'
      and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_stock_nonnegative check (stock >= 0) not valid;
  end if;
end $$;

create or replace function public.decrement_product_stock(
  p_id text,
  p_slug text default null,
  p_qty integer default 0
)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  target_id text;
  new_stock integer;
begin
  if p_qty is null or p_qty <= 0 then
    return -2;
  end if;

  select id into target_id
  from public.products
  where id = p_id
     or (p_slug is not null and p_slug <> '' and slug = p_slug)
  order by (id = p_id) desc
  limit 1;

  if target_id is null then
    return -1;
  end if;

  update public.products
  set stock = stock - p_qty
  where id = target_id
    and stock >= p_qty
  returning stock into new_stock;

  if new_stock is null then
    return -2;
  end if;

  return new_stock;
end;
$$;

revoke all on function public.decrement_product_stock(text, text, integer) from public;
grant execute on function public.decrement_product_stock(text, text, integer) to service_role;

create or replace function public.restore_product_stock(
  p_id text,
  p_slug text default null,
  p_qty integer default 0
)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  target_id text;
  new_stock integer;
begin
  if p_qty is null or p_qty <= 0 then
    return -1;
  end if;

  select id into target_id
  from public.products
  where id = p_id
     or (p_slug is not null and p_slug <> '' and slug = p_slug)
  order by (id = p_id) desc
  limit 1;

  if target_id is null then
    return -1;
  end if;

  update public.products
  set stock = stock + p_qty
  where id = target_id
  returning stock into new_stock;

  return coalesce(new_stock, -1);
end;
$$;

revoke all on function public.restore_product_stock(text, text, integer) from public;
grant execute on function public.restore_product_stock(text, text, integer) to service_role;

create or replace function public.restore_order_stock()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  it jsonb;
  qty integer;
begin
  if new.status not in ('Annulée', 'Remboursée') then
    return new;
  end if;

  if old.status in ('Annulée', 'Remboursée') then
    return new;
  end if;

  for it in select * from jsonb_array_elements(coalesce(new.items, '[]'::jsonb)) loop
    qty := coalesce((it->>'qty')::int, 0);
    if qty > 0 and coalesce(it->>'id', '') <> '' then
      update public.products
      set stock = stock + qty
      where id = it->>'id';

      -- Repli sur le slug si l'id est un identifiant Medusa non miroité.
      if not found and coalesce(it->>'slug', '') <> '' then
        update public.products
        set stock = stock + qty
        where slug = it->>'slug';
      end if;
    end if;
  end loop;

  return new;
end;
$$;

drop trigger if exists orders_restore_stock on public.orders;
create trigger orders_restore_stock
after update of status on public.orders
for each row execute function public.restore_order_stock();

-- ---------------------------------------------------------------------
-- 6. Contraintes d'intégrité des commandes.
--    NOT VALID = appliquées aux nouvelles écritures sans bloquer sur
--    d'éventuelles anciennes données. Validez plus tard si besoin.
-- ---------------------------------------------------------------------
-- Rééquilibrage préalable : les anciennes commandes dont l'avance et le
-- solde ne totalisent pas le montant total bloqueraient sinon toute
-- modification ultérieure (le NOT VALID reste appliqué aux UPDATE).
update public.orders
set advance = greatest(0, least(advance, total))
where advance < 0 or advance > total;

update public.orders
set remaining = greatest(0, total - advance)
where advance + remaining is distinct from total;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'orders_amounts_nonnegative'
      and conrelid = 'public.orders'::regclass
  ) then
    alter table public.orders
      add constraint orders_amounts_nonnegative
      check (subtotal >= 0 and shipping >= 0 and discount >= 0 and total >= 0 and advance >= 0 and remaining >= 0)
      not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'orders_amounts_consistent'
      and conrelid = 'public.orders'::regclass
  ) then
    alter table public.orders
      add constraint orders_amounts_consistent
      check (advance + remaining = total)
      not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'orders_status_check'
      and conrelid = 'public.orders'::regclass
  ) then
    alter table public.orders
      add constraint orders_status_check
      check (status in (
        'En attente d''avance', 'Avance reçue', 'En préparation',
        'Expédiée', 'Livrée', 'Annulée', 'Retour demandé', 'Remboursée'
      ))
      not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'orders_payment_status_check'
      and conrelid = 'public.orders'::regclass
  ) then
    alter table public.orders
      add constraint orders_payment_status_check
      check (payment_status in ('En attente d''avance', 'Avance reçue', 'Payée', 'Remboursée'))
      not valid;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 7. Avis : achat livré obligatoire + une seule note par produit.
-- ---------------------------------------------------------------------
create or replace function public.has_delivered_product(p_product_id text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.orders o
    where o.user_id = auth.uid()
      and o.status = 'Livrée'
      and exists (
        select 1
        from jsonb_array_elements(coalesce(o.items, '[]'::jsonb)) it
        where it->>'id' = p_product_id
      )
  );
$$;

revoke all on function public.has_delivered_product(text) from public;
grant execute on function public.has_delivered_product(text) to authenticated;

drop policy if exists "reviews own insert" on public.reviews;
create policy "reviews own insert" on public.reviews
  for insert with check (
    auth.uid() = user_id
    and status = 'En attente'
    and public.has_delivered_product(product_id)
  );

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'reviews_comment_len'
      and conrelid = 'public.reviews'::regclass
  ) then
    alter table public.reviews
      add constraint reviews_comment_len
      check (char_length(coalesce(comment, '')) <= 2000)
      not valid;
  end if;
end $$;

-- Nettoyage préalable des doublons historiques : on conserve l'avis le
-- plus ancien de chaque paire (user_id, product_id). Sans cela, la
-- création de l'index unique échouerait et bloquerait toute la migration.
delete from public.reviews r
using public.reviews keep
where r.user_id = keep.user_id
  and r.product_id = keep.product_id
  and (
    r.created_at > keep.created_at
    or (r.created_at = keep.created_at and r.id > keep.id)
  );

create unique index if not exists reviews_one_per_product
  on public.reviews (user_id, product_id);

-- ---------------------------------------------------------------------
-- 8. Newsletter : plus d'insertion publique, plus de réactivation
--    silencieuse d'une adresse désinscrite.
--    (Tolérant si upgrade-2026.sql n'a pas encore créé la table.)
-- ---------------------------------------------------------------------
do $$
begin
  if to_regclass('public.newsletter_subscribers') is not null then
    alter table public.newsletter_subscribers
      add column if not exists unsubscribe_token uuid not null default gen_random_uuid();

    drop policy if exists "newsletter public insert" on public.newsletter_subscribers;
    revoke insert on public.newsletter_subscribers from anon, authenticated;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 9. Mesure d'audience : insertion serveur uniquement.
--    (Tolérant si analytics-2026.sql n'a pas encore été appliqué.)
-- ---------------------------------------------------------------------
do $$
begin
  if to_regclass('public.page_views') is not null then
    drop policy if exists "page_views public insert" on public.page_views;
    revoke insert on public.page_views from anon, authenticated;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 10. Rappel administrateurs : après cette migration, seul
--     profiles.role = 'admin' donne les droits. Vérifiez que les comptes
--     officiels ont bien ce rôle AVANT le déploiement :
--
--     select id, email, role from public.profiles
--     where lower(email) in ('roxanneloulou37@gmail.com','pacmanghoster@gmail.com');
--
--     update public.profiles set role = 'admin'
--     where lower(email) = 'roxanneloulou37@gmail.com';   -- etc.
-- ---------------------------------------------------------------------

-- ---------------------------------------------------------------------
-- 11. Fin de la migration.
-- ---------------------------------------------------------------------
notify pgrst, 'reload schema';
select 'security-hardening-2026 appliqué' as resultat;
