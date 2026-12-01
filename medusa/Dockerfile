# Backend Medusa — Chez Loulou
# Build: docker build -t chez-loulou-medusa ./medusa
# Run:   docker run -p 9000:9000 --env-file .env chez-loulou-medusa

FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM node:22-bookworm-slim AS build
WORKDIR /app
ENV NODE_ENV=development
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund
# Le build production (backend + admin) est servi depuis .medusa/server.
COPY --from=build /app/.medusa/server ./.medusa/server
EXPOSE 9000
# `medusa start` doit tourner depuis .medusa/server pour trouver l'admin buildé.
CMD ["sh", "-c", "cd .medusa/server && node ../../node_modules/@medusajs/cli/cli.js start"]
