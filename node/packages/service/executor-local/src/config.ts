function required(name: string): string {
  const value = process.env[name];
  if (value === undefined || value === "") {
    console.error(`ERROR: Required environment variable ${name} is not set`);
    process.exit(1);
  }
  return value;
}

function optionalInt(name: string, defaultValue: number): number {
  const value = process.env[name];
  return value !== undefined && value !== "" ? parseInt(value, 10) : defaultValue;
}

export const config = {
  server: {
    host: required("EXECUTOR_SERVER_HOST"),
    port: optionalInt("EXECUTOR_SERVER_PORT", 4013),
  },
  orchestrator: {
    graphqlUrl: required("EXECUTOR_ORCHESTRATOR_URL"),
  },
  pollIntervalMs: optionalInt("EXECUTOR_POLL_INTERVAL_MS", 2000),
};
