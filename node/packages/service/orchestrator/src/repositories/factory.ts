import { closeSQLiteDatabase, initSQLiteDatabase, type SQLiteDatabase } from "shaman-db";
import type { DatabaseConfig } from "shaman-db";
import { createSqliteRepositories } from "./sqlite/index.js";

export type Repositories = ReturnType<typeof createSqliteRepositories>;

let _db: SQLiteDatabase | null = null;

export function initializeRepositories(config: DatabaseConfig): void {
  if (config.type !== "sqlite") {
    throw new Error("Only sqlite is supported right now");
  }
  _db = initSQLiteDatabase(config.sqlite.dbPath);
}

export function createRequestRepositories(tenantId: string): Repositories {
  if (_db === null) {
    throw new Error("Database not initialized");
  }
  if (tenantId === "") {
    throw new Error("tenantId is required");
  }
  return createSqliteRepositories(_db, tenantId);
}

export function getHealthCheckDb(): SQLiteDatabase | null {
  return _db;
}

export function closeRepositories(): void {
  if (_db !== null) {
    closeSQLiteDatabase(_db);
    _db = null;
  }
}
