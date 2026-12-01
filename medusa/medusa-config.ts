import { loadEnv, defineConfig } from "@medusajs/framework/utils";

loadEnv(process.env.NODE_ENV || "development", process.cwd());

const backendUrl =
  process.env.MEDUSA_BACKEND_URL ||
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ||
  // Render / Fly exposent automatiquement l'URL publique du service.
  process.env.RENDER_EXTERNAL_URL ||
  (process.env.FLY_APP_NAME
    ? `https://${process.env.FLY_APP_NAME}.fly.dev`
    : undefined) ||
  "http://localhost:9000";

const storefrontUrl =
  process.env.MEDUSA_STOREFRONT_URL ||
  process.env.NEXT_PUBLIC_SITE_URL ||
  "http://localhost:3000";

// Medusa attend une liste d'origines séparées par des virgules.
const corsOrigins = Array.from(
  new Set([storefrontUrl, "http://localhost:3000"].filter(Boolean))
).join(",");

// MikroORM n'applique pas `databaseSchema` au `search_path` des requêtes SQL
// brutes des migrations. On force donc le search_path via l'option de connexion
// `options` de PostgreSQL, sinon les tables Medusa atterrissent dans `public`
// (exposé par PostgREST sur Supabase).
const databaseUrl =
  process.env.MEDUSA_DATABASE_URL || process.env.DATABASE_URL;
const databaseSchema = process.env.MEDUSA_DATABASE_SCHEMA;
const isLocalDatabase =
  !databaseUrl ||
  /localhost|127\.0\.0\.1|sslmode=(disable|false)|ssl_mode=(disable|false)/i.test(
    databaseUrl
  );
const databaseDriverOptions = databaseSchema
  ? {
      connection: {
        ...(isLocalDatabase ? {} : { ssl: { rejectUnauthorized: false } }),
        options: `-c search_path=${databaseSchema},public`,
      },
    }
  : undefined;

module.exports = defineConfig({
  projectConfig: {
    databaseUrl,
    ...(databaseSchema ? { databaseSchema } : {}),
    ...(databaseDriverOptions ? { databaseDriverOptions } : {}),
    ...(process.env.REDIS_URL ? { redisUrl: process.env.REDIS_URL } : {}),
    http: {
      storeCors: corsOrigins,
      adminCors: corsOrigins,
      authCors: corsOrigins,
      jwtSecret: process.env.JWT_SECRET || "chez-loulou-change-me-jwt",
      cookieSecret:
        process.env.COOKIE_SECRET || "chez-loulou-change-me-cookie",
    },
  },
  admin: {
    backendUrl,
    storefrontUrl,
    disable: process.env.MEDUSA_ADMIN_DISABLE === "true",
  },
});
