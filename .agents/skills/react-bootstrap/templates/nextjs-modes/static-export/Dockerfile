# syntax=docker/dockerfile:1.7
#
# Release image for the Next.js static-export hosting mode (authored, not container-verified).
# Precondition: next.config sets output: 'export'; "npm run build" writes out/.
# No Node runtime ships: nginx serves out/ as the unprivileged 'nginx' user on port 8080.
# Do not use "next start" with this mode; react-verify's mode-scripts check rejects it.
# Node version: one owner, .nvmrc (24). Keep the FROM lines equal to it.
# A static export has no server: secrets and per-request data cannot exist in this image.

FROM node:24-alpine AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --prefer-offline
COPY . .
RUN npm run build && test -f out/index.html

FROM builder AS verifier
RUN npm run test

FROM nginxinc/nginx-unprivileged:alpine3.22 AS runner
USER root
RUN apk add --no-cache curl
COPY --chown=nginx:nginx nginx.nextjs-static.conf /etc/nginx/conf.d/default.conf
# From the verifier, not the builder: a failed test stage blocks the image.
COPY --from=verifier --chown=nginx:nginx /app/out/ /usr/share/nginx/html/
USER nginx
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl --fail --silent http://127.0.0.1:8080/healthz || exit 1
