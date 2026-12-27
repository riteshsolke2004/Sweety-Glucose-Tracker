FROM node:22-alpine

# OpenSSL is required by Prisma Client on Alpine Linux
RUN apk add --no-cache openssl

WORKDIR /app

# Install dependencies first for better layer caching
# Full install retains Prisma CLI so `prisma migrate deploy` and explicit `seed` work cleanly
COPY package.json package-lock.json ./
RUN npm ci

# Copy Prisma schema & migrations and generate Prisma Client
COPY prisma ./prisma
RUN npx prisma generate

# Copy application source
COPY src ./src

# Run as non-root user
RUN chown -R node:node /app
USER node

EXPOSE 5000

HEALTHCHECK --interval=10s --timeout=5s --start-period=15s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 5000) + '/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

# Apply committed migrations safely (never resets data), then start Express server
CMD ["sh", "-c", "npx prisma migrate deploy && exec node src/server.js"]
