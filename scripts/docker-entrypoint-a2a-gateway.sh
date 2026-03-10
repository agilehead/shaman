#!/bin/bash
set -e

echo "Starting Shaman A2A Gateway..."

cd /app/node/packages/service/a2a-gateway

echo "Starting server on port ${A2A_SERVER_PORT:-4011}..."
exec node dist/bin/server.js

