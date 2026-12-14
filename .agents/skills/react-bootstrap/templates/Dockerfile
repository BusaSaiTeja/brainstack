# syntax=docker/dockerfile:1.7
FROM node:24-alpine AS builder
WORKDIR /app
ARG APP_BASE_PATH=/
ENV APP_BASE_PATH=${APP_BASE_PATH}
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci
COPY . .
RUN npm run check

FROM nginxinc/nginx-unprivileged:alpine AS runner
ARG APP_BASE_PATH=/
ENV APP_BASE_PATH=${APP_BASE_PATH}
USER root
RUN apk add --no-cache jq \
    && mkdir -p /etc/app /tmp/client_temp /tmp/proxy_temp /tmp/fastcgi_temp /tmp/uwsgi_temp /tmp/scgi_temp \
    && chown -R nginx:nginx /etc/app /tmp/client_temp /tmp/proxy_temp /tmp/fastcgi_temp /tmp/uwsgi_temp /tmp/scgi_temp
COPY --chown=nginx:nginx docker/nginx.conf.template /etc/app/nginx.conf.template
COPY --chown=nginx:nginx docker/entrypoint.sh /usr/local/bin/app-entrypoint
COPY --from=builder --chown=nginx:nginx /app/dist/ /usr/share/nginx/html${APP_BASE_PATH}
RUN chmod 0555 /usr/local/bin/app-entrypoint
USER nginx
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
ENTRYPOINT ["/usr/local/bin/app-entrypoint"]
CMD ["nginx", "-g", "daemon off;", "-c", "/tmp/app-nginx.conf"]
