#!/bin/bash
# Build Docker containers for Shaman
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"

cd "$ROOT_DIR"

echo "Building Shaman Docker containers..."

# Default target is production, default service is all
TARGET="${1:-production}"
SERVICE="${2:-all}"

build_orchestrator() {
  local target="$1"
  case "$target" in
    production)
      echo "Building Orchestrator migrations image..."
      docker build \
        -f node/packages/service/orchestrator/Dockerfile \
        --target migrations \
        -t orchestrator-migrations:latest \
        .
      echo "Building Orchestrator production image..."
      docker build \
        -f node/packages/service/orchestrator/Dockerfile \
        --target production \
        -t orchestrator-server:production \
        -t orchestrator-server:latest \
        .
      ;;
    migrations)
      echo "Building Orchestrator migrations image only..."
      docker build \
        -f node/packages/service/orchestrator/Dockerfile \
        --target migrations \
        -t orchestrator-migrations:latest \
        .
      ;;
    development)
      echo "Building Orchestrator development image..."
      docker build \
        -f node/packages/service/orchestrator/Dockerfile \
        --target development \
        -t orchestrator-server:development \
        .
      ;;
  esac
}

build_a2a() {
  local target="$1"
  case "$target" in
    production)
      echo "Building A2A Gateway production image..."
      docker build \
        -f node/packages/service/a2a-gateway/Dockerfile \
        -t a2a-gateway:production \
        -t a2a-gateway:latest \
        .
      ;;
    development)
      echo "Building A2A Gateway development image..."
      docker build \
        -f node/packages/service/a2a-gateway/Dockerfile \
        -t a2a-gateway:development \
        .
      ;;
  esac
}

build_email_ingress() {
  local target="$1"
  case "$target" in
    production)
      echo "Building Email Ingress production image..."
      docker build \
        -f node/packages/service/email-ingress/Dockerfile \
        -t email-ingress:production \
        -t email-ingress:latest \
        .
      ;;
    development)
      echo "Building Email Ingress development image..."
      docker build \
        -f node/packages/service/email-ingress/Dockerfile \
        -t email-ingress:development \
        .
      ;;
  esac
}

build_executor_local() {
  local target="$1"
  case "$target" in
    production)
      echo "Building Executor (Local) production image..."
      docker build \
        -f node/packages/service/executor-local/Dockerfile \
        -t executor-local:production \
        -t executor-local:latest \
        .
      ;;
    development)
      echo "Building Executor (Local) development image..."
      docker build \
        -f node/packages/service/executor-local/Dockerfile \
        -t executor-local:development \
        .
      ;;
  esac
}

case "$TARGET" in
  production|prod|p)
    case "$SERVICE" in
      orchestrator|o)
        build_orchestrator production
        ;;
      a2a)
        build_a2a production
        ;;
      email)
        build_email_ingress production
        ;;
      executor)
        build_executor_local production
        ;;
      all|a)
        build_orchestrator production
        build_a2a production
        build_email_ingress production
        build_executor_local production
        ;;
      *)
        echo "Unknown service: $SERVICE"
        exit 1
        ;;
    esac
    ;;
  migrations|m)
    case "$SERVICE" in
      orchestrator|o)
        build_orchestrator migrations
        ;;
      all|a)
        build_orchestrator migrations
        ;;
      *)
        echo "Unknown service: $SERVICE"
        exit 1
        ;;
    esac
    ;;
  development|dev|d)
    case "$SERVICE" in
      orchestrator|o)
        build_orchestrator development
        ;;
      a2a)
        build_a2a development
        ;;
      email)
        build_email_ingress development
        ;;
      executor)
        build_executor_local development
        ;;
      all|a)
        build_orchestrator development
        build_a2a development
        build_email_ingress development
        build_executor_local development
        ;;
      *)
        echo "Unknown service: $SERVICE"
        exit 1
        ;;
    esac
    ;;
  all|a)
    echo "Building all images..."
    case "$SERVICE" in
      orchestrator|o)
        build_orchestrator migrations
        build_orchestrator development
        build_orchestrator production
        ;;
      a2a)
        build_a2a development
        build_a2a production
        ;;
      email)
        build_email_ingress development
        build_email_ingress production
        ;;
      executor)
        build_executor_local development
        build_executor_local production
        ;;
      all|a)
        build_orchestrator migrations
        build_orchestrator development
        build_orchestrator production
        build_a2a development
        build_a2a production
        build_email_ingress development
        build_email_ingress production
        build_executor_local development
        build_executor_local production
        ;;
      *)
        echo "Unknown service: $SERVICE"
        exit 1
        ;;
    esac
    ;;
  *)
    echo "Usage: $0 [production|migrations|development|all] [orchestrator|a2a|email|executor|all]"
    echo "  production (default) - Build migrations + production images"
    echo "  migrations          - Build migrations image only"
    echo "  development         - Build development image"
    echo "  all                 - Build all images"
    echo ""
    echo "  orchestrator        - Build orchestrator images only"
    echo "  a2a                 - Build A2A gateway images only"
    echo "  email               - Build email ingress images only"
    echo "  executor            - Build executor-local images only"
    echo "  all (default)       - Build all Shaman service images"
    echo ""
    echo "Note: Persona + Permiso are pulled from GHCR, not built locally"
    exit 1
    ;;
esac

echo "Docker build completed!"
echo ""
echo "Available images:"
docker images \
  --filter "reference=orchestrator-*" \
  --filter "reference=a2a-gateway*" \
  --filter "reference=email-ingress*" \
  --filter "reference=executor-local*" \
  --format "table {{.Repository}}\t{{.Tag}}\t{{.Size}}"
