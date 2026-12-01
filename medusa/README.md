# Backend Medusa — Chez Loulou

Catalogue Medusa v2 pour la boutique Chez Loulou. Le storefront Next.js lit
Medusa **en priorité** dès que `NEXT_PUBLIC_MEDUSA_BACKEND_URL` et
`NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` sont renseignés, puis retombe sur Supabase
puis sur le catalogue local.

## Prérequis

- Node.js `^20.19.0 || >=22.12.0` (testé avec Node `v20.19.2`)
- PostgreSQL (Supabase Postgres ou base dédiée)
- Redis optionnel (recommandé en production)

## Installation

```bash
cd medusa
cp .env.example .env
# Renseigner MEDUSA_DATABASE_URL, JWT_SECRET, COOKIE_SECRET,
# MEDUSA_BACKEND_URL et MEDUSA_STOREFRONT_URL
npm install
```

> `MEDUSA_STOREFRONT_URL` doit pointer vers l'URL publique du storefront AVANT
> le seed : les images produits sont enregistrées avec cette base d'URL.

### Réutiliser le Postgres Supabase

Pour éviter une base supplémentaire, isolez Medusa dans un schéma dédié :

```bash
# Connexion directe Supabase, ou session pooler si l'IPv6 n'est pas disponible.
MEDUSA_DATABASE_URL=postgresql://user:password@host:5432/postgres
MEDUSA_DATABASE_SCHEMA=medusa
```

Ainsi les tables Medusa vont dans le schéma `medusa` et les tables de la
boutique (`products`, `orders`, `reviews`…) restent intactes dans `public`.

> **Important** : utilisez le port `5432` (connexion directe ou **session
> pooler**), jamais le transaction pooler `6543` : les migrations et les verrous
> PostgreSQL ont besoin d'une session stable.
>
> `MEDUSA_DATABASE_SCHEMA` ne suffit pas à lui seul : MikroORM n'applique pas ce
> schéma au `search_path` des requêtes SQL brutes des migrations.
> `medusa-config.ts` ajoute donc `options=-c search_path=medusa,public` à la
> connexion, sinon les tables Medusa atterrissent dans `public` (exposé par
> PostgREST sur Supabase).

## Migrations

```bash
npm run migrate
```

## Seed du catalogue (88 produits)

```bash
npm run seed
```

Le script :

1. lit `../src/data/catalog.ts` (les 88 produits existants) ;
2. crée la région `Côte d'Ivoire` (`xof` / `ci`) si absente ;
3. récupère le canal `Default Sales Channel` et le profil d'expédition par défaut ;
4. crée les produits manquants (le seed est idempotent par `handle`).

## Lancer le backend

```bash
npm run dev     # développement, http://localhost:9000
npm run build
npm run start   # production
```

## Créer l'utilisateur admin

```bash
npx medusa user -e roxanneloulou37@gmail.com -p 'MotDePasseFort'
```

Admin : `http://localhost:9000/app`

## Créer la publishable API key

1. Ouvrir Medusa Admin → **Settings → Publishable API Keys**.
2. Créer une clé.
3. La **lier au canal `Default Sales Channel`** (étape indispensable : sans lien,
   le storefront reçoit zéro produit).
4. Copier la clé `pk_...` dans le `.env.local` du storefront :

```bash
NEXT_PUBLIC_MEDUSA_BACKEND_URL=http://localhost:9000
NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY=pk_...
```

## Déploiement

Le backend Medusa doit être déployé **séparément** du storefront Vercel
(Railway, Render, Fly.io, VPS, Medusa Cloud…). Vercel ne convient pas au serveur
Medusa long-running.

Un `Dockerfile` prêt à l'emploi est fourni dans ce dossier.

### Render (blueprint en un clic)

Le fichier `render.yaml` (à la racine du dépôt) déclare le service. Dans le
dashboard Render : **New → Blueprint → sélectionner le dépôt GitHub**. Render
demande alors `MEDUSA_DATABASE_URL` (session pooler Supabase, port `5432`),
génère `JWT_SECRET` et `COOKIE_SECRET`, et expose le service sur
`https://chez-loulou-medusa.onrender.com`.

La base étant déjà migrée et seedée, le premier déploiement n'a rien d'autre à
exécuter. Pour une future base vierge, lancer les migrations depuis un poste
connecté à la base (voir plus bas).

### Railway

Créer un service depuis le dépôt GitHub, puis :

- **Root Directory** : `medusa`
- **Build** : Dockerfile (`medusa/Dockerfile`)
- **Port** : `9000` (`$PORT` est pris en compte automatiquement)

Ajouter un volume n'est pas nécessaire (les images sont servies par le
storefront, pas stockées localement).

### Fly.io

Le fichier `fly.toml` est fourni dans ce dossier (région Paris `cdg`, 1 Go de RAM,
machine maintenue allumée). Depuis `medusa/` :

```bash
fly apps create chez-loulou-medusa   # si le nom est pris, en choisir un autre
fly secrets set \
  MEDUSA_DATABASE_URL='postgresql://...:5432/postgres' \
  JWT_SECRET="$(openssl rand -hex 32)" \
  COOKIE_SECRET="$(openssl rand -hex 32)"
fly deploy
```

L'application est ensuite disponible sur
`https://chez-loulou-medusa.fly.dev` (l'URL est détectée automatiquement via
`FLY_APP_NAME`). Vérifier avec :

```bash
curl https://chez-loulou-medusa.fly.dev/health
```

### Variables d'environnement à renseigner dans la plateforme

```bash
NODE_ENV=production
MEDUSA_DATABASE_URL=postgresql://...:5432/postgres   # session pooler Supabase
MEDUSA_DATABASE_SCHEMA=medusa
JWT_SECRET=...
COOKIE_SECRET=...
MEDUSA_BACKEND_URL=https://api.chez-loulou.com        # URL publique du backend
MEDUSA_STOREFRONT_URL=https://cheloulou2.vercel.app   # URL publique du storefront
```

Puis, une seule fois depuis un environnement connecté à la base :

```bash
npm run migrate
npm run seed
npx medusa user -e roxanneloulou37@gmail.com -p 'MotDePasseFort'
```

Après déploiement :

- `MEDUSA_BACKEND_URL` / `MEDUSA_STOREFRONT_URL` = URLs publiques ;
- CORS : `MEDUSA_STOREFRONT_URL` doit correspondre au domaine Vercel
  (`https://cheloulou2.vercel.app`) ;
- côté Vercel, renseigner `NEXT_PUBLIC_MEDUSA_BACKEND_URL`,
  `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` et éventuellement
  `NEXT_PUBLIC_MEDUSA_ADMIN_URL`, puis redéployer.

Tant que ces variables ne sont pas renseignées, la boutique continue de
fonctionner avec Supabase et le catalogue local.
