-- =====================================================================
-- Chez Loulou — Notifications plateforme + reçus PDF
-- À exécuter dans Supabase → SQL Editor (une seule fois).
-- =====================================================================

-- 1) Table des notifications (clientes + administrateurs).
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  audience text not null default 'customer' check (audience in ('customer', 'admin')),
  order_id text references public.orders(id) on delete cascade,
  type text not null,
  title text not null,
  message text,
  link text,
  metadata jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_created_idx
  on public.notifications (user_id, created_at desc);

create index if not exists notifications_unread_idx
  on public.notifications (user_id, read_at)
  where read_at is null;

alter table public.notifications enable row level security;

-- Chaque utilisateur lit ses propres notifications.
drop policy if exists "notifications own read" on public.notifications;
create policy "notifications own read" on public.notifications
  for select using (auth.uid() = user_id);

-- Chaque utilisateur marque ses propres notifications comme lues.
drop policy if exists "notifications own update" on public.notifications;
create policy "notifications own update" on public.notifications
  for update using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Les insertions sont réservées au serveur (clé service_role, qui ignore la RLS).

-- 2) Traçabilité de l'envoi du reçu PDF.
alter table public.orders
  add column if not exists receipt_sent_at timestamptz;

-- 3) (Optionnel) Fin de la migration.
select 'notifications-2026 appliqué' as resultat;
