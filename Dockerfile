# Production image: PostgreSQL (prisma/postgres/schema.prisma). Node 24 is the active LTS;
# Debian (glibc) because Prisma's engines are built and tested for it. openssl gives
# Prisma the libssl it links against.
FROM node:24-bookworm-slim
RUN apt-get update -y \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app

# Dependencies first (cached while package files are unchanged). The build needs the
# dev tools (vite, esbuild); they are pruned once the build is done.
COPY package.json package-lock.json ./
COPY packages ./packages
COPY extensions/glintfox-pixel/package.json ./extensions/glintfox-pixel/package.json
RUN npm ci --ignore-scripts

COPY . .
RUN npx prisma generate --schema prisma/postgres/schema.prisma \
  && npm run build \
  && npm prune --omit=dev \
  && npm cache clean --force

ENV NODE_ENV=production
EXPOSE 3000
USER node
# Applies pending migrations, then serves the app.
CMD ["npm", "run", "docker-start"]
