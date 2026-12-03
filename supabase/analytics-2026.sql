-- Chez Loulou — mesure d'audience interne (anonyme)
-- Aucune donnée personnelle : uniquement le chemin, la provenance et l'horodatage.

create table if not exists public.page_views (
  id bigint generated always as identity primary key,
  path text not null,
  referrer text,
  created_at timestamptz not null default now()
);

alter table public.page_views enable row level security;

drop policy if exists "page_views public insert" on public.page_views;
create policy "page_views public insert" on public.page_views
  for insert with check (true);

drop policy if exists "page_views admin read" on public.page_views;
create policy "page_views admin read" on public.page_views
  for select using (public.is_admin());

drop policy if exists "page_views admin delete" on public.page_views;
create policy "page_views admin delete" on public.page_views
  for delete using (public.is_admin());

create index if not exists page_views_created_idx on public.page_views (created_at desc);
create index if not exists page_views_path_idx on public.page_views (path, created_at desc);

notify pgrst, 'reload schema';
