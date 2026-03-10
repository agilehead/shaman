#!/bin/bash
set -e

echo "Starting Shaman Email Ingress..."

cd /app/node/packages/service/email-ingress

echo "Starting server on port ${EMAIL_INGRESS_PORT:-4012}..."
exec node dist/bin/server.js

