export type PostgreSQLDatabase = { readonly __brand: "PostgreSQLDatabase" };

export function initPostgreSQLDatabase(): PostgreSQLDatabase {
  throw new Error("PostgreSQL support is not implemented yet");
}

export function closePostgreSQLDatabase(_db: PostgreSQLDatabase): void {
  throw new Error("PostgreSQL support is not implemented yet");
}
