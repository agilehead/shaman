# CLAUDE.md

This file provides guidance to Claude Code when working with the Shaman codebase.

## Non‑negotiables

- **No quick fixes**: fix root causes, not symptoms.
- **No destructive git operations**: never use `git push --force`, `git reset --hard`, `git clean -fd`, etc.
- **No production SSH** unless the user explicitly asks.
- **No weakening quality gates**: don’t add `eslint-disable`, `@ts-ignore`, or relax TypeScript strictness to “make it pass”.

## What Shaman Is

Shaman is a multi‑tenant **container job control‑plane**.

- Users register job definitions (“agents”) as **Dockerfile + JSON job spec** (inputs/outputs).
- Runs can be created via **API/A2A** or via **email ingress** (Postfix forwards MIME + attachments).
- Shaman schedules runs and delegates execution to pluggable **executor backends** (local reference; future ECS/Cloudflare adapters).

Shaman is intentionally **not** an “AI agent runner”: the execution target is **any container**; Shaman only handles orchestration.

## External Dependencies

- **Persona** (AuthN): Shaman trusts Persona-issued JWTs and uses the JWT `tenant` claim as `tenantId`.
- **Permiso** (AuthZ): permission checks are tenant-scoped; requests must include `x-tenant-id`.

## Repo Layout

- `node/packages/service/orchestrator/`: GraphQL control-plane API + SQLite repositories.
- `node/packages/service/a2a-gateway/`: A2A ingress (stub).
- `node/packages/service/email-ingress/`: email ingress HTTP shim (stub).
- `node/packages/service/executor-local/`: reference executor backend (stub).
- `node/packages/lib/shaman-db/`: Tinqer schema + database init (SQLite-first).
- `database/shaman/sqlite/migrations/`: Shaman DB migrations.

## Development Commands

Prefer the repo CLI:

- `./dev.sh start` / `./dev.sh stop`
- `./dev.sh build` (runs GraphQL codegen where applicable)
- `./dev.sh lint` / `./dev.sh format`
- `./dev.sh migrate --status|--rollback|--make <name>`
- `./scripts/docker-build.sh` (build service Docker images)

## Database & Migrations

- SQLite-first; keep repository interfaces (future Postgres option).
- Never edit existing migration files; add a new migration instead.
- Migrations are driven by `knexfile.shaman.js`.

## TypeScript / ESM Conventions

- Use ESM everywhere; imports must include the `.js` extension (NodeNext).
- Prefer `type` over `interface`.
- Prefer small functional modules over classes (exceptions allowed for small utilities).
