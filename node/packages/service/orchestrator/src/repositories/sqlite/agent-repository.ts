import { executeInsert, executeSelect } from "@tinqerjs/better-sqlite3-adapter";
import { schema, type SQLiteDatabase } from "shaman-db";
import type { Agent } from "../../types.js";
import type { IAgentRepository } from "../interfaces/agent-repository.js";

function mapRow(row: {
  id: string;
  tenant_id: string;
  name: string;
  description: string | null;
  email: string;
  created_at: number;
  updated_at: number;
}): Agent {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    name: row.name,
    ...(row.description !== null && row.description !== "" ? { description: row.description } : {}),
    email: row.email,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function createAgentRepository(db: SQLiteDatabase, tenantId: string): IAgentRepository {
  return {
    create: (input) => {
      executeInsert(
        db,
        schema,
        (q, p) =>
          q.insertInto("agent").values({
            id: p.id,
            tenant_id: p.tenantId,
            name: p.name,
            description: p.description ?? null,
            email: p.email,
            created_at: p.createdAt,
            updated_at: p.updatedAt,
          }),
        input
      );
      return Promise.resolve(input);
    },

    findById: (id) => {
      const rows = executeSelect(
        db,
        schema,
        (q, p) => q.from("agent").where((a) => a.id === p.id && a.tenant_id === p.tenantId),
        { id, tenantId }
      );
      return Promise.resolve(rows[0] !== undefined ? mapRow(rows[0]) : null);
    },

    findByEmail: (email) => {
      const rows = executeSelect(
        db,
        schema,
        (q, p) => q.from("agent").where((a) => a.email === p.email && a.tenant_id === p.tenantId),
        { email, tenantId }
      );
      return Promise.resolve(rows[0] !== undefined ? mapRow(rows[0]) : null);
    },

    list: () => {
      const rows = executeSelect(
        db,
        schema,
        (q, p) => q.from("agent").where((a) => a.tenant_id === p.tenantId),
        { tenantId }
      );
      return Promise.resolve(rows.map(mapRow));
    },
  };
}
