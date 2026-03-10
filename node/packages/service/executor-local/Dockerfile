# Build stage
FROM node:24-alpine AS builder

RUN apk add --no-cache bash python3 py3-setuptools make g++

WORKDIR /app

COPY package*.json ./
COPY node/packages/lib/logger/package*.json ./node/packages/lib/logger/
COPY node/packages/lib/shaman-db/package*.json ./node/packages/lib/shaman-db/
COPY node/packages/lib/test-utils/package*.json ./node/packages/lib/test-utils/
COPY node/packages/service/orchestrator/package*.json ./node/packages/service/orchestrator/
COPY node/packages/service/a2a-gateway/package*.json ./node/packages/service/a2a-gateway/
COPY node/packages/service/email-ingress/package*.json ./node/packages/service/email-ingress/
COPY node/packages/service/executor-local/package*.json ./node/packages/service/executor-local/

COPY scripts/ ./scripts/

RUN npm install

COPY tsconfig.base.json ./
COPY node/ ./node/
COPY database/ ./database/
COPY knexfile.shaman.js ./

RUN chmod +x scripts/build.sh && \
    ./scripts/build.sh --no-format

# Development stage
FROM node:24-alpine AS development

RUN apk add --no-cache bash

WORKDIR /app

COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/node/ ./node/
COPY --from=builder /app/scripts/ ./scripts/
COPY --from=builder /app/tsconfig.base.json ./

EXPOSE 4013

CMD ["npm", "run", "dev", "-w", "node/packages/service/executor-local"]

# Production stage
FROM node:24-alpine AS production

RUN apk add --no-cache bash

WORKDIR /app

COPY --from=builder /app/node/packages/service/executor-local/dist ./node/packages/service/executor-local/dist
COPY --from=builder /app/node/packages/service/executor-local/package*.json ./node/packages/service/executor-local/

COPY --from=builder /app/node/packages/lib/logger/dist ./node/packages/lib/logger/dist
COPY --from=builder /app/node/packages/lib/logger/package*.json ./node/packages/lib/logger/

COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/node/packages/service/executor-local/node_modules ./node/packages/service/executor-local/node_modules

COPY scripts/docker-entrypoint-executor-local.sh ./docker-entrypoint.sh
RUN chmod +x docker-entrypoint.sh

EXPOSE 4013

ENV NODE_ENV=production \
    EXECUTOR_SERVER_PORT=4013 \
    LOG_LEVEL=info

HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
    CMD node -e "require('http').get('http://localhost:' + (process.env.EXECUTOR_SERVER_PORT || 4013) + '/health', (res) => process.exit(res.statusCode === 200 ? 0 : 1))"

ENTRYPOINT ["./docker-entrypoint.sh"]

