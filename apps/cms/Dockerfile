# Build from the repository root:
#   docker build -f apps/cms/Dockerfile -t next-payload-cms .
#
# Migrations are not run automatically. Before starting the container against a
# fresh database, run `pnpm --filter @repo/cms migrate` with the target
# DATABASE_URL (see the repository README).

FROM node:26.15.1-alpine AS base

RUN apk add --no-cache libc6-compat \
  && npm install --global --no-fund --no-audit pnpm@11.29.1

WORKDIR /app

FROM base AS deps

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/cms/package.json ./apps/cms/package.json
COPY apps/web/package.json ./apps/web/package.json
COPY packages/types/package.json ./packages/types/package.json
RUN pnpm install --frozen-lockfile --filter @repo/cms...

FROM base AS builder

COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/cms/node_modules ./apps/cms/node_modules
COPY . .

ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm --filter @repo/cms build

FROM node:26.15.1-alpine AS runner

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

WORKDIR /app/apps/cms

RUN addgroup -S -g 1001 nodejs \
  && adduser -S -u 1001 -G nodejs nextjs \
  && mkdir -p /app/apps/cms/media \
  && chown -R nextjs:nodejs /app/apps/cms

COPY --from=builder --chown=nextjs:nodejs /app/apps/cms/.next/standalone /app
COPY --from=builder --chown=nextjs:nodejs /app/apps/cms/.next/static /app/apps/cms/.next/static

USER nextjs

EXPOSE 3000
ENV HOSTNAME=0.0.0.0
ENV PORT=3000

CMD ["node", "server.js"]
