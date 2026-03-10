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
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

# Parse scope flags
START_ORCHESTRATOR=false
START_A2A=false
START_EMAIL=false
START_EXECUTOR=false

for arg in "$@"; do
  case $arg in
    --orchestrator)
      START_ORCHESTRATOR=true
      ;;
    --a2a)
      START_A2A=true
      ;;
    --email)
      START_EMAIL=true
      ;;
    --executor)
      START_EXECUTOR=true
      ;;
    *)
      ;;
  esac
done

# Default to all if none specified
if [[ "$START_ORCHESTRATOR" == false ]] && [[ "$START_A2A" == false ]] && [[ "$START_EMAIL" == false ]] && [[ "$START_EXECUTOR" == false ]]; then
  START_ORCHESTRATOR=true
  START_A2A=true
  START_EMAIL=true
  START_EXECUTOR=true
fi

# Function to kill processes on exit
cleanup() {
  trap - SIGINT SIGTERM
  echo -e "\n${YELLOW}Stopping services...${NC}"
  kill 0 2>/dev/null || true
  docker compose -f "$ROOT_DIR/devenv/docker-compose.yml" down 2>/dev/null || true
  exit 0
}

trap cleanup SIGINT SIGTERM

wait_for_url() {
  local url="$1"
  local name="$2"

  echo -n "Waiting for $name"
  local max_attempts=30
  local attempt=0
  while ! curl -s "$url" > /dev/null 2>&1; do
    attempt=$((attempt + 1))
    if [[ $attempt -ge $max_attempts ]]; then
      echo -e "\n${RED}Error: $name failed to start after ${max_attempts} attempts${NC}"
      return 1
    fi
    echo -n "."
    sleep 1
  done
  echo -e " ${GREEN}ready${NC}"
}

ensure_dir() {
  local path="$1"
  if [[ -n "$path" ]] && [[ ! -d "$path" ]]; then
    echo -e "${YELLOW}Creating directory: $path${NC}"
    mkdir -p "$path"
  fi
}

to_abs_path() {
  local path="$1"
  if [[ -n "$path" ]] && [[ ! "$path" = /* ]]; then
    echo "$ROOT_DIR/$path"
  else
    echo "$path"
  fi
}

# Convert relative paths to absolute so child processes behave consistently
export PERSONA_DATA_DIR="$(to_abs_path "${PERSONA_DATA_DIR:-}")"
export PERSONA_LOG_FILE_DIR="$(to_abs_path "${PERSONA_LOG_FILE_DIR:-}")"
export PERMISO_DATA_DIR="$(to_abs_path "${PERMISO_DATA_DIR:-}")"
export SHAMAN_DATA_DIR="$(to_abs_path "${SHAMAN_DATA_DIR:-}")"
export SHAMAN_ARTIFACTS_DIR="$(to_abs_path "${SHAMAN_ARTIFACTS_DIR:-}")"
export SHAMAN_LOG_FILE_DIR="$(to_abs_path "${SHAMAN_LOG_FILE_DIR:-}")"

# Ensure local directories exist
ensure_dir "$PERSONA_DATA_DIR"
ensure_dir "$PERSONA_LOG_FILE_DIR"
ensure_dir "$PERMISO_DATA_DIR"
ensure_dir "$SHAMAN_DATA_DIR"
ensure_dir "$SHAMAN_ARTIFACTS_DIR"
ensure_dir "$SHAMAN_LOG_FILE_DIR"

# Ensure Persona + Permiso are running (via Docker Compose)
PERSONA_PORT="${PERSONA_SERVER_PORT:-4005}"
PERMISO_PORT="${PERMISO_SERVER_PORT:-5001}"

if ! curl -s "http://localhost:$PERSONA_PORT/health" > /dev/null 2>&1 || ! curl -s "http://localhost:$PERMISO_PORT/health" > /dev/null 2>&1; then
  echo -e "${YELLOW}Persona/Permiso not running. Starting via Docker Compose...${NC}"
  docker compose -f "$ROOT_DIR/devenv/docker-compose.yml" up -d
fi

wait_for_url "http://localhost:$PERSONA_PORT/health" "Persona"
wait_for_url "http://localhost:$PERMISO_PORT/health" "Permiso"

# Run Shaman migrations
KNEX="$ROOT_DIR/node_modules/.bin/knex"
echo -e "${GREEN}Running Shaman migrations...${NC}"
NODE_ENV=${NODE_ENV:-development} $KNEX migrate:latest --knexfile "$ROOT_DIR/knexfile.shaman.js" --env ${NODE_ENV:-development}

PIDS=()

wait_for_server() {
  local port="$1"
  local name="$2"
  sleep 2
  if curl -s "http://localhost:$port/health" > /dev/null 2>&1; then
    return 0
  fi
  sleep 3
  if curl -s "http://localhost:$port/health" > /dev/null 2>&1; then
    return 0
  fi
  echo -e "${RED}$name failed to start on port $port${NC}"
  return 1
}

echo "Starting services..."

if [[ "$START_ORCHESTRATOR" == true ]]; then
  echo -e "${GREEN}Starting Orchestrator...${NC}"
  (cd node/packages/service/orchestrator && npm run dev) &
  ORCH_PID=$!
  PIDS+=($ORCH_PID)
  echo "Orchestrator starting with PID $ORCH_PID"
  if ! wait_for_server "${SHAMAN_SERVER_PORT:-4010}" "Orchestrator"; then
    kill "${PIDS[@]}" 2>/dev/null || true
    exit 1
  fi
fi

if [[ "$START_A2A" == true ]]; then
  echo -e "${GREEN}Starting A2A Gateway...${NC}"
  (cd node/packages/service/a2a-gateway && npm run dev) &
  A2A_PID=$!
  PIDS+=($A2A_PID)
  echo "A2A Gateway starting with PID $A2A_PID"
  if ! wait_for_server "${A2A_SERVER_PORT:-4011}" "A2A Gateway"; then
    kill "${PIDS[@]}" 2>/dev/null || true
    exit 1
  fi
fi

if [[ "$START_EMAIL" == true ]]; then
  echo -e "${GREEN}Starting Email Ingress...${NC}"
  (cd node/packages/service/email-ingress && npm run dev) &
  EMAIL_PID=$!
  PIDS+=($EMAIL_PID)
  echo "Email Ingress starting with PID $EMAIL_PID"
  if ! wait_for_server "${EMAIL_INGRESS_PORT:-4012}" "Email Ingress"; then
    kill "${PIDS[@]}" 2>/dev/null || true
    exit 1
  fi
fi

if [[ "$START_EXECUTOR" == true ]]; then
  echo -e "${GREEN}Starting Executor (Local)...${NC}"
  (cd node/packages/service/executor-local && npm run dev) &
  EXEC_PID=$!
  PIDS+=($EXEC_PID)
  echo "Executor starting with PID $EXEC_PID"
  if ! wait_for_server "${EXECUTOR_SERVER_PORT:-4013}" "Executor"; then
    kill "${PIDS[@]}" 2>/dev/null || true
    exit 1
  fi
fi

echo -e "${GREEN}All selected services started.${NC}"
echo -e "${YELLOW}Press Ctrl+C to stop.${NC}"

wait
