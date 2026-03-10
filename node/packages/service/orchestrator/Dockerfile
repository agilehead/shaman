# Build stage
FROM node:24-alpine AS builder

# Install build dependencies for native modules (better-sqlite3)
RUN apk add --no-cache bash python3 py3-setuptools make g++

WORKDIR /app

# Copy package files for npm workspace install FIRST (for better caching)
COPY package*.json ./
COPY node/packages/lib/logger/package*.json ./node/packages/lib/logger/
COPY node/packages/lib/shaman-db/package*.json ./node/packages/lib/shaman-db/
COPY node/packages/lib/test-utils/package*.json ./node/packages/lib/test-utils/
COPY node/packages/service/orchestrator/package*.json ./node/packages/service/orchestrator/
COPY node/packages/service/a2a-gateway/package*.json ./node/packages/service/a2a-gateway/
COPY node/packages/service/email-ingress/package*.json ./node/packages/service/email-ingress/
COPY node/packages/service/executor-local/package*.json ./node/packages/service/executor-local/

# Copy scripts needed for npm postinstall hook (setup-hooks.sh)
COPY scripts/ ./scripts/

# Install dependencies BEFORE copying source (so npm install is cached unless package.json changes)
RUN npm install

# Copy remaining source files AFTER npm install
COPY tsconfig.base.json ./
COPY node/ ./node/
COPY database/ ./database/
COPY knexfile.shaman.js ./

# Build the application
RUN chmod +x scripts/build.sh && \
    ./scripts/build.sh --no-format

# Migrations stage - runs migrations and exits
FROM node:24-alpine AS migrations

RUN apk add --no-cache bash

WORKDIR /app

COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/database/ ./database/
COPY --from=builder /app/knexfile.shaman.js ./

RUN mkdir -p /app/data

CMD ["./node_modules/.bin/knex", "migrate:latest", "--knexfile", "./knexfile.shaman.js", "--env", "production"]

# Development stage
FROM node:24-alpine AS development

RUN apk add --no-cache bash

WORKDIR /app

COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/node/ ./node/
COPY --from=builder /app/database/ ./database/
COPY --from=builder /app/scripts/ ./scripts/
COPY --from=builder /app/knexfile.shaman.js ./
COPY --from=builder /app/tsconfig.base.json ./

RUN mkdir -p /app/data

EXPOSE 4010

CMD ["npm", "run", "dev", "-w", "node/packages/service/orchestrator"]

# Production stage
FROM node:24-alpine AS production

RUN apk add --no-cache bash

WORKDIR /app

# Service package
COPY --from=builder /app/node/packages/service/orchestrator/dist ./node/packages/service/orchestrator/dist
COPY --from=builder /app/node/packages/service/orchestrator/package*.json ./node/packages/service/orchestrator/

# Lib packages (dependencies)
COPY --from=builder /app/node/packages/lib/shaman-db/dist ./node/packages/lib/shaman-db/dist
COPY --from=builder /app/node/packages/lib/shaman-db/package*.json ./node/packages/lib/shaman-db/
COPY --from=builder /app/node/packages/lib/logger/dist ./node/packages/lib/logger/dist
COPY --from=builder /app/node/packages/lib/logger/package*.json ./node/packages/lib/logger/

# Root workspace
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/node/packages/lib/shaman-db/node_modules ./node/packages/lib/shaman-db/node_modules
COPY --from=builder /app/node/packages/service/orchestrator/node_modules ./node/packages/service/orchestrator/node_modules
COPY --from=builder /app/database ./database
COPY --from=builder /app/knexfile.shaman.js ./

COPY scripts/docker-entrypoint-orchestrator.sh ./docker-entrypoint.sh
RUN chmod +x docker-entrypoint.sh

RUN mkdir -p /app/data /app/logs

EXPOSE 4010

ENV NODE_ENV=production \
    SHAMAN_SERVER_PORT=4010 \
    LOG_LEVEL=info

HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
    CMD node -e "require('http').get('http://localhost:' + (process.env.SHAMAN_SERVER_PORT || 4010) + '/health', (res) => process.exit(res.statusCode === 200 ? 0 : 1))"

ENTRYPOINT ["./docker-entrypoint.sh"]

