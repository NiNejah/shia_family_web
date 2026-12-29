# Runs the built app. The source is in another repository.
FROM node:24-alpine AS packages
WORKDIR /app
COPY package.json package-lock.json ./
COPY manifests/shared/package.json shared/
COPY manifests/server/package.json server/
COPY manifests/web/package.json web/
RUN npm ci --omit=dev --workspace=server --no-audit --no-fund

FROM node:24-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=packages /app/node_modules ./node_modules
COPY manifests/server/package.json ./server/
COPY server ./server/dist
COPY web ./web
# A new volume takes its ownership from this folder, so the app can write to it.
RUN mkdir -p /data/media && chown -R node:node /data
USER node
EXPOSE 3000
CMD ["node", "server/dist/main.js"]
