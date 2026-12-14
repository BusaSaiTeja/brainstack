# syntax=docker/dockerfile:1.7
#
# Release image for the Next.js node-server hosting mode (authored, not container-verified).
# Precondition: next.config sets output: 'standalone', and scripts.start runs
# "node .next/standalone/server.js" (react-verify's mode-scripts check enforces both).
# The runner runs as the unprivileged 'nextjs' user on port 3000.
# Node version: one owner, .nvmrc (24). Keep every FROM line equal to it.
# Server-only secrets arrive as runtime environment variables; never as NEXT_PUBLIC_* values.
# For the static-export mode use Dockerfile.nextjs-static instead.

# -----------------------------------------------------------------------------
# Stage 1: Dependencies
# -----------------------------------------------------------------------------
FROM node:24-alpine AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --prefer-offline

# -----------------------------------------------------------------------------
# Stage 2: Builder
# -----------------------------------------------------------------------------
FROM node:24-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production

RUN npm run build

# -----------------------------------------------------------------------------
# Stage 3: Verifier (tests in the release dependency chain)
# -----------------------------------------------------------------------------
FROM builder AS verifier
RUN npm run test

# -----------------------------------------------------------------------------
# Stage 4: Runner (Unprivileged Node)
# -----------------------------------------------------------------------------
FROM node:24-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

RUN apk add --no-cache curl \
    && addgroup --system --gid 1001 nodejs \
    && adduser --system --uid 1001 nextjs

# Copy from the verifier, not the builder: a failed test stage blocks the image.
# The standalone output traces only the server files it needs.
COPY --from=verifier /app/public ./public
COPY --from=verifier --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=verifier --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD curl --fail --silent http://127.0.0.1:3000/healthz || exit 1

CMD ["node", "server.js"]
