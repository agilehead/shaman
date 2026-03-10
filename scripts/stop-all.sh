#!/bin/bash

# Stop all Shaman services (local processes and docker containers)

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"

echo "Stopping all Shaman services..."

# Stop docker-compose services (devenv, devenv test, and production)
echo "Stopping Docker Compose services..."
if [ -f "$ROOT_DIR/devenv/docker-compose.yml" ]; then
  docker compose -f "$ROOT_DIR/devenv/docker-compose.yml" down 2>/dev/null || true
fi
if [ -f "$ROOT_DIR/devenv/docker-compose.test.yml" ]; then
  docker compose -f "$ROOT_DIR/devenv/docker-compose.test.yml" down 2>/dev/null || true
fi
if [ -f "$ROOT_DIR/production/docker-compose.yml" ]; then
  docker compose -f "$ROOT_DIR/production/docker-compose.yml" down 2>/dev/null || true
fi

# Kill any local node processes related to shaman services
echo "Stopping local Node.js processes..."
pkill -f "node.*orchestrator" 2>/dev/null || true
pkill -f "node.*a2a" 2>/dev/null || true
pkill -f "node.*email-ingress" 2>/dev/null || true
pkill -f "node.*executor-local" 2>/dev/null || true

# Free up common ports (Shaman: 4010-4013, Persona: 4005, Permiso: 5001)
echo "Freeing ports 4005, 5001, 4010, 4011, 4012, 4013..."
for port in 4005 5001 4010 4011 4012 4013; do
  lsof -ti:$port 2>/dev/null | xargs kill -9 2>/dev/null || true
done

# Wait for processes to terminate
sleep 2

echo "All Shaman services stopped"
