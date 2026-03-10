#!/bin/bash
set -e

echo "Starting Shaman Orchestrator..."

cd /app/node/packages/service/orchestrator

echo "Starting server on port ${SHAMAN_SERVER_PORT:-4010}..."
exec node dist/bin/server.js

