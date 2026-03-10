import { executeInsert, executeSelect } from "@tinqerjs/better-sqlite3-adapter";
import { schema, type SQLiteDatabase } from "shaman-db";
import type { Run, RunSource, RunStatus } from "../../types.js";
import type { IRunRepository } from "../interfaces/run-repository.js";

function mapRow(row: {
  id: string;
  tenant_id: string;
  agent_id: string;
  agent_version_id: string;
  status: string;
  source: string;
  source_ref: string | null;
  input: string | null;
  created_by_user_id: string | null;
  created_at: number;
  started_at: number | null;
  finished_at: number | null;
  exit_code: number | null;
  error_message: string | null;
}): Run {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    agentId: row.agent_id,
    agentVersionId: row.agent_version_id,
    status: row.status as RunStatus,
    source: row.source as RunSource,
    ...(row.source_ref !== null && row.source_ref !== "" ? { sourceRef: row.source_ref } : {}),
    ...(row.input !== null && row.input !== "" ? { input: JSON.parse(row.input) as unknown } : {}),
    ...(row.created_by_user_id !== null && row.created_by_user_id !== ""
      ? { createdByUserId: row.created_by_user_id }
      : {}),
    createdAt: row.created_at,
    ...(row.started_at !== null ? { startedAt: row.started_at } : {}),
    ...(row.finished_at !== null ? { finishedAt: row.finished_at } : {}),
    ...(row.exit_code !== null ? { exitCode: row.exit_code } : {}),
    ...(row.error_message !== null && row.error_message !== ""
      ? { errorMessage: row.error_message }
      : {}),
  };
}

export function createRunRepository(db: SQLiteDatabase, tenantId: string): IRunRepository {
  return {
    create: (input) => {
      executeInsert(
        db,
        schema,
        (q, p) =>
          q.insertInto("run").values({
            id: p.id,
            tenant_id: p.tenantId,
            agent_id: p.agentId,
            agent_version_id: p.agentVersionId,
            status: p.status,
            source: p.source,
            source_ref: p.sourceRef ?? null,
            input: p.input !== undefined ? JSON.stringify(p.input) : null,
            created_by_user_id: p.createdByUserId ?? null,
            created_at: p.createdAt,
            started_at: p.startedAt ?? null,
            finished_at: p.finishedAt ?? null,
            exit_code: p.exitCode ?? null,
            error_message: p.errorMessage ?? null,
          }),
        input
      );
      return Promise.resolve(input);
    },

    findById: (id) => {
      const rows = executeSelect(
        db,
        schema,
        (q, p) => q.from("run").where((r) => r.id === p.id && r.tenant_id === p.tenantId),
        { id, tenantId }
      );
      return Promise.resolve(rows[0] !== undefined ? mapRow(rows[0]) : null);
    },

    list: (filter) => {
      const rows =
        filter?.agentId !== undefined
          ? executeSelect(
              db,
              schema,
              (q, p) =>
                q.from("run").where((r) => r.tenant_id === p.tenantId && r.agent_id === p.agentId),
              { tenantId, agentId: filter.agentId }
            )
          : executeSelect(
              db,
              schema,
              (q, p) => q.from("run").where((r) => r.tenant_id === p.tenantId),
              { tenantId }
            );
      return Promise.resolve(rows.map(mapRow));
    },
  };
}
