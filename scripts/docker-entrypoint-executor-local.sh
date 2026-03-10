#!/bin/bash
set -e

echo "Starting Shaman Executor (Local)..."

cd /app/node/packages/service/executor-local

echo "Starting server on port ${EXECUTOR_SERVER_PORT:-4013}..."
exec node dist/bin/server.js

