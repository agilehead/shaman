import { join } from "path";

function required(name: string): string {
  const value = process.env[name];
  if (value === undefined || value === "") {
    console.error(`ERROR: Required environment variable ${name} is not set`);
    process.exit(1);
  }
  return value;
}

function optional(name: string, defaultValue: string): string {
  const value = process.env[name];
  return value !== undefined && value !== "" ? value : defaultValue;
}

function optionalInt(name: string, defaultValue: number): number {
  const value = process.env[name];
  return value !== undefined && value !== "" ? parseInt(value, 10) : defaultValue;
}

const isProduction = process.env.NODE_ENV === "production";
const isTest = process.env.NODE_ENV === "test";

const dbType = optional("SHAMAN_DB_TYPE", "sqlite") as "sqlite" | "postgres";

export const config = {
  isProduction,
  isTest,
  nodeEnv: optional("NODE_ENV", "development"),

  server: {
    host: required("SHAMAN_SERVER_HOST"),
    port: optionalInt("SHAMAN_SERVER_PORT", 4010),
    publicUrl: required("SHAMAN_PUBLIC_URL"),
    corsOrigins: (process.env.SHAMAN_CORS_ORIGINS ?? "")
      .split(",")
      .map((o) => o.trim())
      .filter(Boolean),
  },

  db: {
    type: dbType,
    dataDir: required("SHAMAN_DATA_DIR"),
    sqlite: {
      dbPath: join(required("SHAMAN_DATA_DIR"), "shaman.db"),
    },
    postgres:
      dbType === "postgres"
        ? {
            host: required("SHAMAN_PG_HOST"),
            port: optionalInt("SHAMAN_PG_PORT", 5432),
            database: required("SHAMAN_PG_DATABASE"),
            user: required("SHAMAN_PG_USER"),
            password: required("SHAMAN_PG_PASSWORD"),
          }
        : undefined,
  },

  artifacts: {
    dir: required("SHAMAN_ARTIFACTS_DIR"),
  },

  logging: {
    level: optional("LOG_LEVEL", "info"),
    fileDir: process.env.SHAMAN_LOG_FILE_DIR,
  },

  auth: {
    jwtSecret: required("PERSONA_JWT_SECRET"),
    cookieDomain: process.env.COOKIE_DOMAIN,
    rootUserEmails: (process.env.ROOT_USER_EMAILS ?? "")
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  },

  persona: {
    serviceUrl: required("PERSONA_URL"),
    internalSecret: required("PERSONA_INTERNAL_SECRET"),
  },

  permiso: {
    endpoint: required("PERMISO_URL"),
    apiKey: process.env.PERMISO_API_KEY,
  },
};

export type Config = typeof config;
