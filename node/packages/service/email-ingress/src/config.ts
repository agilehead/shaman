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
    host: required("EMAIL_INGRESS_HOST"),
    port: optionalInt("EMAIL_INGRESS_PORT", 4012),
  },
  orchestrator: {
    graphqlUrl: required("EMAIL_INGRESS_ORCHESTRATOR_URL"),
  },
};
