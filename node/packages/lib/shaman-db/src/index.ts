/**
 * shaman-db - Database connection and schema for Shaman orchestrator
 */

export type { DatabaseSchema } from "./schema.js";

export { initShamanDatabase, type DatabaseConfig, type ShamanDatabaseHandle } from "./tinqer.js";

export { initSQLiteDatabase, closeSQLiteDatabase, type SQLiteDatabase } from "./tinqer-sqlite.js";

export {
  initPostgreSQLDatabase,
  closePostgreSQLDatabase,
  type PostgreSQLDatabase,
} from "./tinqer-pg.js";

export { schema } from "./tinqer-types.js";

export type { AgentDbRow, AgentVersionDbRow, RunDbRow, ArtifactDbRow } from "./types/sqlite.js";
