-- Chez Loulou — médias produits, paiements et rôles
-- Idempotent : peut être relancé sans risque.

-- 1) Suivi des paiements sur les commandes
alter table public.orders
  add column if not exists payment_status text not null default 'En attente d''avance';

-- 2) Profils automatiques pour chaque compte (inscription + comptes existants)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, full_name, email, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, ''), '@', 1)),
    new.email,
    new.raw_user_meta_data ->> 'phone',
    'customer'
  )
  on conflict (id) do update
    set email = coalesce(excluded.email, public.profiles.email),
        full_name = coalesce(public.profiles.full_name, excluded.full_name);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill des comptes déjà existants
insert into public.profiles (id, email, full_name, role)
select
  u.id,
  u.email,
  coalesce(u.raw_user_meta_data ->> 'full_name', split_part(coalesce(u.email, ''), '@', 1)),
  'customer'
from auth.users u
on conflict (id) do update
  set email = coalesce(excluded.email, public.profiles.email);

-- Les deux adresses officielles restent administratrices
update public.profiles
set role = 'admin'
where lower(coalesce(email, '')) in (
  'roxanneloulou37@gmail.com',
  'pacmanghoster@gmail.com'
);

-- 3) Bucket public pour les photos produits
insert into storage.buckets (id, name, public)
values ('products', 'products', true)
on conflict (id) do update set public = true;

-- 4) Politiques du bucket : lecture publique, écriture réservée aux admins
drop policy if exists "products media public read" on storage.objects;
create policy "products media public read" on storage.objects
  for select using (bucket_id = 'products');

drop policy if exists "products media admin insert" on storage.objects;
create policy "products media admin insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'products' and public.is_admin());

drop policy if exists "products media admin update" on storage.objects;
create policy "products media admin update" on storage.objects
  for update to authenticated
  using (bucket_id = 'products' and public.is_admin())
  with check (bucket_id = 'products' and public.is_admin());

drop policy if exists "products media admin delete" on storage.objects;
create policy "products media admin delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'products' and public.is_admin());

-- 5) Le staff peut lire tous les profils (gestion des accès)
drop policy if exists "profiles admin read" on public.profiles;
create policy "profiles admin read" on public.profiles
  for select using (public.is_admin());
