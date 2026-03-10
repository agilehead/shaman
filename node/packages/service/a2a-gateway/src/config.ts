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
    host: required("A2A_SERVER_HOST"),
    port: optionalInt("A2A_SERVER_PORT", 4011),
  },
  orchestrator: {
    graphqlUrl: required("A2A_ORCHESTRATOR_URL"),
  },
};
