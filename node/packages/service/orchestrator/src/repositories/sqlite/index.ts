import type { SQLiteDatabase } from "shaman-db";
import type { IAgentRepository } from "../interfaces/agent-repository.js";
import type { IAgentVersionRepository } from "../interfaces/agent-version-repository.js";
import type { IRunRepository } from "../interfaces/run-repository.js";
import { createAgentRepository } from "./agent-repository.js";
import { createAgentVersionRepository } from "./agent-version-repository.js";
import { createRunRepository } from "./run-repository.js";

export type SqliteRepositories = {
  agent: IAgentRepository;
  agentVersion: IAgentVersionRepository;
  run: IRunRepository;
};

export function createSqliteRepositories(db: SQLiteDatabase, tenantId: string): SqliteRepositories {
  return {
    agent: createAgentRepository(db, tenantId),
    agentVersion: createAgentVersionRepository(db, tenantId),
    run: createRunRepository(db, tenantId),
  };
}
