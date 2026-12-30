# Gera o site e o serve com o nginx, que também repassa /api para o back (BACKEND_URL).
FROM node:24-alpine AS build
WORKDIR /build
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

# Esta variante do nginx já roda sem ser root e escuta na porta 8080
FROM nginxinc/nginx-unprivileged:1.29-alpine
# Usa o DNS do ambiente e procura o back de novo quando ele muda de IP (ex.: depois de uma atualização)
ENV NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1
ENV BACKEND_URL=http://back:8765
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY nginx/security-headers.conf /etc/nginx/security-headers.conf
COPY --from=build /build/dist /usr/share/nginx/html
EXPOSE 8080
