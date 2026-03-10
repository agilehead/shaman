import { config as dotenvConfig } from "dotenv";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

dotenvConfig();

const __dirname = dirname(fileURLToPath(import.meta.url));

// Determine database type from environment
const DB_TYPE = process.env.SHAMAN_DB_TYPE || "sqlite";

// Get data directory - required for SQLite
const DATA_DIR = process.env.SHAMAN_DATA_DIR;
if (DB_TYPE === "sqlite" && !DATA_DIR) {
  console.error("ERROR: SHAMAN_DATA_DIR environment variable is required for SQLite");
  process.exit(1);
}

const sqliteDbPath = DATA_DIR ? join(DATA_DIR, "shaman.db") : "";

// SQLite configurations
const sqliteConfig = {
  development: {
    client: "sqlite3",
    connection: {
      filename: sqliteDbPath,
    },
    migrations: {
      directory: join(__dirname, "database", "shaman", "sqlite", "migrations"),
    },
    useNullAsDefault: true,
  },

  test: {
    client: "sqlite3",
    connection: ":memory:",
    migrations: {
      directory: join(__dirname, "database", "shaman", "sqlite", "migrations"),
    },
    useNullAsDefault: true,
  },

  production: {
    client: "sqlite3",
    connection: {
      filename: sqliteDbPath,
    },
    migrations: {
      directory: join(__dirname, "database", "shaman", "sqlite", "migrations"),
    },
    useNullAsDefault: true,
    pool: {
      min: 2,
      max: 10,
    },
  },
};

// PostgreSQL configurations (for future use)
const postgresConfig = {
  development: {
    client: "pg",
    connection: {
      host: process.env.SHAMAN_PG_HOST || "localhost",
      port: parseInt(process.env.SHAMAN_PG_PORT || "5432"),
      database: process.env.SHAMAN_PG_DATABASE || "shaman_dev",
      user: process.env.SHAMAN_PG_USER || "shaman",
      password: process.env.SHAMAN_PG_PASSWORD || "shaman",
    },
    migrations: {
      directory: join(__dirname, "database", "postgres", "migrations"),
    },
    pool: {
      min: 2,
      max: 10,
    },
  },

  test: {
    client: "pg",
    connection: {
      host: process.env.SHAMAN_PG_HOST || "localhost",
      port: parseInt(process.env.SHAMAN_PG_PORT || "5432"),
      database: process.env.SHAMAN_PG_DATABASE || "shaman_test",
      user: process.env.SHAMAN_PG_USER || "shaman",
      password: process.env.SHAMAN_PG_PASSWORD || "shaman",
    },
    migrations: {
      directory: join(__dirname, "database", "postgres", "migrations"),
    },
    pool: {
      min: 2,
      max: 10,
    },
  },

  production: {
    client: "pg",
    connection: {
      host: process.env.SHAMAN_PG_HOST,
      port: parseInt(process.env.SHAMAN_PG_PORT || "5432"),
      database: process.env.SHAMAN_PG_DATABASE,
      user: process.env.SHAMAN_PG_USER,
      password: process.env.SHAMAN_PG_PASSWORD,
      ssl: process.env.SHAMAN_PG_SSL === "true" ? { rejectUnauthorized: false } : false,
    },
    migrations: {
      directory: join(__dirname, "database", "postgres", "migrations"),
    },
    pool: {
      min: 2,
      max: 10,
    },
  },
};

// Export the appropriate configuration based on DB_TYPE
const config = DB_TYPE === "postgres" ? postgresConfig : sqliteConfig;

export default config;
