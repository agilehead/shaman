#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"

cd "$ROOT_DIR"

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

TEST_ORCHESTRATOR=false
TEST_A2A=false
TEST_EMAIL=false
TEST_EXECUTOR=false

for arg in "$@"; do
  case $arg in
    --orchestrator)
      TEST_ORCHESTRATOR=true
      ;;
    --a2a)
      TEST_A2A=true
      ;;
    --email)
      TEST_EMAIL=true
      ;;
    --executor)
      TEST_EXECUTOR=true
      ;;
    *)
      ;;
  esac
done

# Default to all if none specified
if [[ "$TEST_ORCHESTRATOR" == false ]] && [[ "$TEST_A2A" == false ]] && [[ "$TEST_EMAIL" == false ]] && [[ "$TEST_EXECUTOR" == false ]]; then
  TEST_ORCHESTRATOR=true
  TEST_A2A=true
  TEST_EMAIL=true
  TEST_EXECUTOR=true
fi

run_tests() {
  local name="$1"
  local package_path="$2"

  echo -e "${GREEN}Running tests for ${name}...${NC}"

  if [ ! -f "$package_path/package.json" ]; then
    echo -e "${YELLOW}Package not found: ${package_path}, skipping...${NC}"
    return 0
  fi

  if node -e "process.exit(require('./$package_path/package.json').scripts?.test ? 0 : 1)" 2>/dev/null; then
    (cd "$package_path" && npm test)
  else
    echo -e "${YELLOW}No test script found for ${name}, skipping...${NC}"
  fi
}

echo "Running tests..."

run_tests "shaman-db" "node/packages/lib/shaman-db"

if [[ "$TEST_ORCHESTRATOR" == true ]]; then
  run_tests "orchestrator" "node/packages/service/orchestrator"
fi
if [[ "$TEST_A2A" == true ]]; then
  run_tests "a2a-gateway" "node/packages/service/a2a-gateway"
fi
if [[ "$TEST_EMAIL" == true ]]; then
  run_tests "email-ingress" "node/packages/service/email-ingress"
fi
if [[ "$TEST_EXECUTOR" == true ]]; then
  run_tests "executor-local" "node/packages/service/executor-local"
fi

echo -e "${GREEN}Tests completed.${NC}"
