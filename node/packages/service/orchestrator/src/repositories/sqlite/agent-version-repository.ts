import { executeInsert, executeSelect } from "@tinqerjs/better-sqlite3-adapter";
import { schema, type SQLiteDatabase } from "shaman-db";
import type { AgentVersion } from "../../types.js";
import type { IAgentVersionRepository } from "../interfaces/agent-version-repository.js";

function mapRow(row: {
  id: string;
  tenant_id: string;
  agent_id: string;
  version: string;
  dockerfile: string;
  job_spec: string;
  created_at: number;
}): AgentVersion {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    agentId: row.agent_id,
    version: row.version,
    dockerfile: row.dockerfile,
    jobSpec: JSON.parse(row.job_spec) as unknown,
    createdAt: row.created_at,
  };
}

export function createAgentVersionRepository(
  db: SQLiteDatabase,
  tenantId: string
): IAgentVersionRepository {
  return {
    create: (input) => {
      executeInsert(
        db,
        schema,
        (q, p) =>
          q.insertInto("agent_version").values({
            id: p.id,
            tenant_id: p.tenantId,
            agent_id: p.agentId,
            version: p.version,
            dockerfile: p.dockerfile,
            job_spec: JSON.stringify(p.jobSpec),
            created_at: p.createdAt,
          }),
        input
      );
      return Promise.resolve(input);
    },

    findById: (id) => {
      const rows = executeSelect(
        db,
        schema,
        (q, p) => q.from("agent_version").where((v) => v.id === p.id && v.tenant_id === p.tenantId),
        { id, tenantId }
      );
      return Promise.resolve(rows[0] !== undefined ? mapRow(rows[0]) : null);
    },

    listByAgentId: (agentId) => {
      const rows = executeSelect(
        db,
        schema,
        (q, p) =>
          q
            .from("agent_version")
            .where((v) => v.agent_id === p.agentId && v.tenant_id === p.tenantId),
        { agentId, tenantId }
      );
      return Promise.resolve(rows.map(mapRow));
    },
  };
}
