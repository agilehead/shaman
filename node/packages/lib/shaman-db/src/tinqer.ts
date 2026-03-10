import { initSQLiteDatabase, type SQLiteDatabase } from "./tinqer-sqlite.js";
import { initPostgreSQLDatabase, type PostgreSQLDatabase } from "./tinqer-pg.js";

export type DatabaseConfig =
  | { type: "sqlite"; sqlite: { dbPath: string } }
  | {
      type: "postgres";
      postgres: {
        host: string;
        port: number;
        database: string;
        user: string;
        password: string;
      };
    };

export type ShamanDatabaseHandle = SQLiteDatabase | PostgreSQLDatabase;

export function initShamanDatabase(config: DatabaseConfig): ShamanDatabaseHandle {
  if (config.type === "sqlite") {
    return initSQLiteDatabase(config.sqlite.dbPath);
  }
  return initPostgreSQLDatabase();
}
