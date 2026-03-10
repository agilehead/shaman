import Database from "better-sqlite3";
import { mkdirSync } from "fs";
import { dirname } from "path";
import { logger } from "logger";
import { schema } from "./tinqer-types.js";

export type SQLiteDatabase = Database.Database;

export function initSQLiteDatabase(dbPath: string): SQLiteDatabase {
  mkdirSync(dirname(dbPath), { recursive: true });

  const db = new Database(dbPath);
  db.pragma("foreign_keys = ON");
  db.pragma("journal_mode = WAL");

  logger.info(`SQLite database connected for Shaman at: ${dbPath}`);

  return db;
}

export function closeSQLiteDatabase(db: SQLiteDatabase): void {
  db.close();
  logger.info("SQLite database connection closed");
}

export { schema };
