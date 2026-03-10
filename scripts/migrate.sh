#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"

cd "$ROOT_DIR"

# Load .env file
if [[ -f ".env" ]]; then
  set -a
  source .env
  set +a
else
  echo "Error: .env file not found. Copy .env.example to .env and configure it."
  exit 1
fi

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

KNEX="./node_modules/.bin/knex"

ACTION="latest"
MIGRATION_NAME=""

while [[ $# -gt 0 ]]; do
  case $1 in
    --rollback)
      ACTION="rollback"
      shift
      ;;
    --make)
      ACTION="make"
      MIGRATION_NAME="${2:-}"
      shift 2 || { echo -e "${RED}Error: Migration name required${NC}"; exit 1; }
      ;;
    --status)
      ACTION="status"
      shift
      ;;
    *)
      echo -e "${RED}Unknown option: $1${NC}"
      exit 1
      ;;
  esac
done

KNEXFILE="./knexfile.shaman.js"
MIGRATIONS_DIR="./database/shaman/sqlite/migrations"

if [[ -n "${SHAMAN_DATA_DIR:-}" ]] && [[ ! -d "$SHAMAN_DATA_DIR" ]]; then
  echo -e "${YELLOW}Creating data directory: $SHAMAN_DATA_DIR${NC}"
  mkdir -p "$SHAMAN_DATA_DIR"
fi

echo -e "${GREEN}Running migrations for shaman...${NC}"

case "$ACTION" in
  rollback)
    NODE_ENV=${NODE_ENV:-development} $KNEX migrate:rollback --knexfile "$KNEXFILE" --env ${NODE_ENV:-development}
    ;;
  make)
    $KNEX migrate:make "$MIGRATION_NAME" --knexfile "$KNEXFILE" --env development --migrations-directory "$MIGRATIONS_DIR"
    ;;
  status)
    NODE_ENV=${NODE_ENV:-development} $KNEX migrate:status --knexfile "$KNEXFILE" --env ${NODE_ENV:-development}
    ;;
  latest)
    NODE_ENV=${NODE_ENV:-development} $KNEX migrate:latest --knexfile "$KNEXFILE" --env ${NODE_ENV:-development}
    ;;
esac
