#!/bin/bash
# Shaman development CLI
# Usage: ./dev.sh <command> [options]
# Run ./dev.sh help for available commands

set -e

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

cd "$ROOT_DIR"

# Load .env file if it exists
if [[ -f ".env" ]]; then
  set -a
  source .env
  set +a
fi

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

show_help() {
  echo -e "${BLUE}Shaman Development CLI${NC}"
  echo ""
  echo "Usage: ./dev.sh <command> [options]"
  echo ""
  echo "Scope flags: --orchestrator, --a2a, --email, --executor (default: all)"
  echo ""
  echo "Commands:"
  echo "  start [scope]                 Start dev servers"
  echo "  stop                          Stop all services"
  echo "  build [--clean] [--install] [--no-format]  Build the project"
  echo "  clean                         Clean build artifacts"
  echo ""
  echo "  lint [--fix]                  Lint code"
  echo "  format [--check]              Format code"
  echo ""
  echo "  migrate                       Run database migrations"
  echo "  migrate --rollback            Rollback last migration"
  echo "  migrate --make <name>         Create new migration"
  echo "  migrate --status              Show migration status"
  echo ""
  echo "  docker up                     Start devenv Docker Compose"
  echo "  docker down                   Stop devenv Docker Compose"
  echo "  docker logs [service]         Show Docker logs"
  echo ""
  echo "  test [scope]                  Run tests"
  echo ""
}

# Parse scope flags from arguments
parse_scope() {
  SCOPE_ORCHESTRATOR=false
  SCOPE_A2A=false
  SCOPE_EMAIL=false
  SCOPE_EXECUTOR=false

  for arg in "$@"; do
    case $arg in
      --orchestrator)
        SCOPE_ORCHESTRATOR=true
        ;;
      --a2a)
        SCOPE_A2A=true
        ;;
      --email)
        SCOPE_EMAIL=true
        ;;
      --executor)
        SCOPE_EXECUTOR=true
        ;;
      *)
        ;;
    esac
  done

  # Default to all if none specified
  if [[ "$SCOPE_ORCHESTRATOR" == false ]] && [[ "$SCOPE_A2A" == false ]] && [[ "$SCOPE_EMAIL" == false ]] && [[ "$SCOPE_EXECUTOR" == false ]]; then
    SCOPE_ORCHESTRATOR=true
    SCOPE_A2A=true
    SCOPE_EMAIL=true
    SCOPE_EXECUTOR=true
  fi
}

COMMAND="${1:-start}"

case "$COMMAND" in
  start)
    shift || true
    parse_scope "$@"
    exec "$ROOT_DIR/scripts/start.sh" \
      $([ "$SCOPE_ORCHESTRATOR" == true ] && echo "--orchestrator") \
      $([ "$SCOPE_A2A" == true ] && echo "--a2a") \
      $([ "$SCOPE_EMAIL" == true ] && echo "--email") \
      $([ "$SCOPE_EXECUTOR" == true ] && echo "--executor")
    ;;

  stop)
    exec "$ROOT_DIR/scripts/stop-all.sh"
    ;;

  build)
    shift
    exec "$ROOT_DIR/scripts/build.sh" "$@"
    ;;

  clean)
    exec "$ROOT_DIR/scripts/clean.sh"
    ;;

  lint)
    shift
    exec "$ROOT_DIR/scripts/lint-all.sh" "$@"
    ;;

  format)
    shift
    exec "$ROOT_DIR/scripts/format-all.sh" "$@"
    ;;

  migrate)
    shift
    exec "$ROOT_DIR/scripts/migrate.sh" "$@"
    ;;

  docker)
    shift
    exec "$ROOT_DIR/scripts/docker.sh" "$@"
    ;;

  test)
    shift
    parse_scope "$@"
    exec "$ROOT_DIR/scripts/test.sh" \
      $([ "$SCOPE_ORCHESTRATOR" == true ] && echo "--orchestrator") \
      $([ "$SCOPE_A2A" == true ] && echo "--a2a") \
      $([ "$SCOPE_EMAIL" == true ] && echo "--email") \
      $([ "$SCOPE_EXECUTOR" == true ] && echo "--executor")
    ;;

  help|--help|-h)
    show_help
    ;;

  *)
    echo -e "${RED}Unknown command: $COMMAND${NC}"
    echo ""
    show_help
    exit 1
    ;;
esac
