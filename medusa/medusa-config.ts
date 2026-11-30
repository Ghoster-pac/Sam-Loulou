import { loadEnv, defineConfig } from "@medusajs/framework/utils";

loadEnv(process.env.NODE_ENV || "development", process.cwd());

const backendUrl =
  process.env.MEDUSA_BACKEND_URL ||
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ||
  "http://localhost:9000";

const storefrontUrl =
  process.env.MEDUSA_STOREFRONT_URL ||
  process.env.NEXT_PUBLIC_SITE_URL ||
  "http://localhost:3000";

module.exports = defineConfig({
  projectConfig: {
    databaseUrl: process.env.MEDUSA_DATABASE_URL || process.env.DATABASE_URL,
    ...(process.env.MEDUSA_DATABASE_SCHEMA
      ? { databaseSchema: process.env.MEDUSA_DATABASE_SCHEMA }
      : {}),
    ...(process.env.REDIS_URL ? { redisUrl: process.env.REDIS_URL } : {}),
    http: {
      storeCors: storefrontUrl,
      adminCors: storefrontUrl,
      authCors: storefrontUrl,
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
