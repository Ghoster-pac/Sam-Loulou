-- Chez Loulou — saisons & événements dynamiques 2026
-- À exécuter dans Supabase (SQL Editor) ou via psql.
-- Idempotent : peut être relancé sans risque.
--
-- Chaque période est décrite par une règle récurrente :
--   fixed        : date fixe (mois / jour)
--   nth-weekday  : n-ième jour de semaine d'un mois
--   last-weekday : dernier jour de semaine d'un mois
--   easter       : décalage autour de Pâques (jours)
--   islamic      : calendrier lunaire (mois / jour hégirien)

-- ---------------------------------------------------------------------------
-- 1. Nouvelles colonnes de règles
-- ---------------------------------------------------------------------------
alter table public.seasons add column if not exists kind text not null default 'season';

alter table public.seasons add column if not exists start_rule text not null default 'fixed';
alter table public.seasons add column if not exists start_weekday integer not null default 0;
alter table public.seasons add column if not exists start_nth integer not null default 1;
alter table public.seasons add column if not exists start_offset integer not null default 0;
alter table public.seasons add column if not exists start_islamic_month integer not null default 9;
alter table public.seasons add column if not exists start_islamic_day integer not null default 1;

alter table public.seasons add column if not exists end_rule text not null default 'fixed';
alter table public.seasons add column if not exists end_weekday integer not null default 0;
alter table public.seasons add column if not exists end_nth integer not null default 1;
alter table public.seasons add column if not exists end_offset integer not null default 0;
alter table public.seasons add column if not exists end_islamic_month integer not null default 9;
alter table public.seasons add column if not exists end_islamic_day integer not null default 30;

-- Contraintes souples sur les nouvelles colonnes (ignore si déjà présentes)
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'seasons_kind_check') then
    alter table public.seasons
      add constraint seasons_kind_check check (kind in ('season', 'event'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'seasons_start_rule_check') then
    alter table public.seasons
      add constraint seasons_start_rule_check check (start_rule in ('fixed', 'nth-weekday', 'last-weekday', 'easter', 'islamic'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'seasons_end_rule_check') then
    alter table public.seasons
      add constraint seasons_end_rule_check check (end_rule in ('fixed', 'nth-weekday', 'last-weekday', 'easter', 'islamic'));
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- 2. Calendrier complet (upsert : met à jour les anciennes lignes)
-- ---------------------------------------------------------------------------
insert into public.seasons
  (id, name, emoji, banner, promo_code, discount_percent, theme, kind,
   start_rule, start_month, start_day, start_weekday, start_nth, start_offset, start_islamic_month, start_islamic_day,
   end_rule, end_month, end_day, end_weekday, end_nth, end_offset, end_islamic_month, end_islamic_day,
   active, priority, manual)
values
  ('nouvel-an', 'Nouvel An', '🎉', 'Bonne année ! Repartez du bon pied avec -10% sur la sélection.', 'NOUVELAN10', 10, 'noel', 'season',
   'fixed', 12, 30, 0, 1, 0, 9, 1,
   'fixed', 1, 7, 0, 1, 0, 9, 30,
   true, 60, false),

  ('saint-valentin', 'Saint-Valentin', '💝', 'Saint-Valentin : offrez-lui une tenue qui fait battre le cœur. -10% avec AMOUR10.', 'AMOUR10', 10, 'valentin', 'season',
   'fixed', 2, 5, 0, 1, 0, 9, 1,
   'fixed', 2, 16, 0, 1, 0, 9, 30,
   true, 55, false),

  ('journee-femme', 'Journée de la femme', '🌷', 'Le 8 mars, célébrez toutes les femmes avec une sélection pleine d''élégance.', 'FEMME10', 10, 'femme', 'event',
   'fixed', 3, 1, 0, 1, 0, 9, 1,
   'fixed', 3, 10, 0, 1, 0, 9, 30,
   true, 45, false),

  ('soldes', 'Soldes d''hiver', '🏷️', 'Soldes Chez Loulou : les prix baissent, le style reste.', 'SOLDES15', 15, 'soldes', 'season',
   'fixed', 1, 8, 0, 1, 0, 9, 1,
   'fixed', 2, 4, 0, 1, 0, 9, 30,
   true, 20, false),

  ('ramadan', 'Ramadan', '🌙', 'Ramadan : une sélection raffinée pour les soirées en famille.', 'RAMADAN10', 10, 'ramadan', 'season',
   'islamic', 2, 17, 0, 1, 0, 9, 1,
   'islamic', 3, 20, 0, 1, 0, 9, 30,
   false, 50, false),

  ('aid-fitr', 'Aïd el-Fitr', '✨', 'Aïd el-Fitr : brillez pour la fête avec -10% avec AID10.', 'AID10', 10, 'ramadan', 'event',
   'islamic', 3, 20, 0, 1, 0, 10, 1,
   'islamic', 3, 23, 0, 1, 0, 10, 3,
   true, 55, false),

  ('aid-adha', 'Aïd el-Adha', '🌙', 'Aïd el-Adha : une tenue d''exception pour un jour de partage.', 'AID10', 10, 'ramadan', 'event',
   'islamic', 5, 26, 0, 1, 0, 12, 9,
   'islamic', 5, 30, 0, 1, 0, 12, 13,
   true, 55, false),

  ('paques', 'Pâques', '🐣', 'Pâques : des couleurs douces et des prix légers. -10% avec PAQUES10.', 'PAQUES10', 10, 'paques', 'season',
   'easter', 3, 15, 0, 1, -7, 9, 1,
   'easter', 4, 25, 0, 1, 7, 9, 30,
   true, 30, false),

  ('ascension', 'Ascension', '🕊️', 'Ascension : un pont élégant pour prolonger le week-end.', null, 0, 'printemps', 'event',
   'easter', 5, 1, 0, 1, 38, 9, 1,
   'easter', 5, 31, 0, 1, 40, 9, 30,
   true, 28, false),

  ('pentecote', 'Pentecôte', '🌿', 'Pentecôte : le week-end parfait pour renouveler sa garde-robe.', null, 0, 'printemps', 'event',
   'easter', 5, 15, 0, 1, 48, 9, 1,
   'easter', 6, 15, 0, 1, 50, 9, 30,
   true, 28, false),

  ('fete-travail', 'Fête du Travail', '🌼', '1er mai : offrez-vous une pause style bien méritée.', null, 0, 'travail', 'event',
   'fixed', 5, 1, 0, 1, 0, 9, 1,
   'fixed', 5, 1, 0, 1, 0, 9, 30,
   true, 18, false),

  ('fete-meres', 'Fête des mères', '💐', 'Pour toutes les mamans : une sélection tendre et élégante. -10% avec MAMAN10.', 'MAMAN10', 10, 'printemps', 'event',
   'last-weekday', 5, 25, 0, -1, 0, 9, 1,
   'fixed', 6, 5, 0, 1, 0, 9, 30,
   true, 40, false),

  ('fete-peres', 'Fête des pères', '👔', 'Fête des pères : le cadeau qui a du style. -10% avec PAPA10.', 'PAPA10', 10, 'ete', 'event',
   'nth-weekday', 6, 15, 0, 3, 0, 9, 1,
   'fixed', 6, 30, 0, 1, 0, 9, 30,
   true, 38, false),

  ('ete', 'Été', '☀️', 'Été : sandales, sacs et couleurs lumineuses. -10% avec ETE10.', 'ETE10', 10, 'ete', 'season',
   'fixed', 6, 15, 0, 1, 0, 9, 1,
   'fixed', 8, 31, 0, 1, 0, 9, 30,
   true, 25, false),

  ('soldes-ete', 'Soldes d''été', '🏖️', 'Soldes d''été : les pièces phares à prix doux.', 'ETE15', 15, 'soldes', 'event',
   'fixed', 7, 1, 0, 1, 0, 9, 1,
   'fixed', 7, 31, 0, 1, 0, 9, 30,
   true, 22, false),

  ('fete-nationale', 'Fête nationale', '🇨🇮', '7 août : célébrez la Côte d''Ivoire avec élégance.', 'CI10', 10, 'national', 'event',
   'fixed', 8, 1, 0, 1, 0, 9, 1,
   'fixed', 8, 10, 0, 1, 0, 9, 30,
   true, 32, false),

  ('rentree', 'Rentrée', '🎒', 'Rentrée : un look neuf pour une nouvelle année. -10% avec RENTREE10.', 'RENTREE10', 10, 'rentree', 'season',
   'fixed', 8, 15, 0, 1, 0, 9, 1,
   'fixed', 9, 20, 0, 1, 0, 9, 30,
   true, 25, false),

  ('halloween', 'Halloween', '🎃', 'Halloween : sortez votre côté audacieux. -10% avec HALLOWEEN10.', 'HALLOWEEN10', 10, 'halloween', 'event',
   'fixed', 10, 20, 0, 1, 0, 9, 1,
   'fixed', 10, 31, 0, 1, 0, 9, 30,
   true, 30, false),

  ('toussaint', 'Toussaint', '🕯️', 'Toussaint : des tons doux et intemporels pour se recueillir avec élégance.', null, 0, 'automne', 'event',
   'fixed', 10, 28, 0, 1, 0, 9, 1,
   'fixed', 11, 3, 0, 1, 0, 9, 30,
   true, 16, false),

  ('black-friday', 'Black Friday', '🖤', 'Black Friday : jusqu''à -30% sur la sélection. Code BLACK30.', 'BLACK30', 30, 'black-friday', 'season',
   'nth-weekday', 11, 20, 4, 4, 1, 9, 1,
   'fixed', 11, 30, 0, 1, 0, 9, 30,
   true, 70, false),

  ('cyber-monday', 'Cyber Monday', '💻', 'Cyber Monday : prolongez les bonnes affaires en ligne. -20% avec CYBER20.', 'CYBER20', 20, 'black-friday', 'event',
   'nth-weekday', 11, 25, 4, 4, 4, 9, 1,
   'fixed', 12, 1, 0, 1, 0, 9, 30,
   true, 68, false),

  ('noel', 'Fêtes de fin d''année', '🎄', 'Noël Chez Loulou : brillez pour les fêtes. -15% avec NOEL15.', 'NOEL15', 15, 'noel', 'season',
   'fixed', 12, 1, 0, 1, 0, 9, 1,
   'fixed', 12, 29, 0, 1, 0, 9, 30,
   true, 65, false),

  ('saint-sylvestre', 'Saint-Sylvestre', '🥂', 'Saint-Sylvestre : l''élégance pour entrer dans la nouvelle année. -10% avec SYLVESTRE10.', 'SYLVESTRE10', 10, 'sylvestre', 'event',
   'fixed', 12, 30, 0, 1, 0, 9, 1,
   'fixed', 12, 31, 0, 1, 0, 9, 30,
   true, 62, false)
on conflict (id) do update set
  name = excluded.name,
  emoji = excluded.emoji,
  banner = excluded.banner,
  promo_code = excluded.promo_code,
  discount_percent = excluded.discount_percent,
  theme = excluded.theme,
  kind = excluded.kind,
  start_rule = excluded.start_rule,
  start_month = excluded.start_month,
  start_day = excluded.start_day,
  start_weekday = excluded.start_weekday,
  start_nth = excluded.start_nth,
  start_offset = excluded.start_offset,
  start_islamic_month = excluded.start_islamic_month,
  start_islamic_day = excluded.start_islamic_day,
  end_rule = excluded.end_rule,
  end_month = excluded.end_month,
  end_day = excluded.end_day,
  end_weekday = excluded.end_weekday,
  end_nth = excluded.end_nth,
  end_offset = excluded.end_offset,
  end_islamic_month = excluded.end_islamic_month,
  end_islamic_day = excluded.end_islamic_day,
  active = excluded.active,
  priority = excluded.priority,
  updated_at = now();

-- Une seule saison peut être forcée manuellement.
update public.seasons set manual = false where manual = true;

-- ---------------------------------------------------------------------------
-- 3. Index utile pour la lecture publique des saisons actives
-- ---------------------------------------------------------------------------
create index if not exists seasons_active_priority_idx
  on public.seasons (active, priority desc);
