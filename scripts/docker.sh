#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"

cd "$ROOT_DIR"

COMMAND="${1:-}"

case "$COMMAND" in
  build)
    shift || true
    exec "$ROOT_DIR/scripts/docker-build.sh" "${1:-production}" "${2:-all}"
    ;;
  up)
    exec docker compose -f "$ROOT_DIR/devenv/docker-compose.yml" up -d
    ;;
  down)
    exec docker compose -f "$ROOT_DIR/devenv/docker-compose.yml" down
    ;;
  logs)
    shift || true
    exec docker compose -f "$ROOT_DIR/devenv/docker-compose.yml" logs -f "${1:-}"
    ;;
  *)
    echo "Usage: ./dev.sh docker <build|up|down|logs> [options]"
    exit 1
    ;;
esac
