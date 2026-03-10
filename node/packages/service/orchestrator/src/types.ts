export type Agent = {
  id: string;
  tenantId: string;
  name: string;
  description?: string;
  email: string;
  createdAt: number;
  updatedAt: number;
};

export type AgentVersion = {
  id: string;
  tenantId: string;
  agentId: string;
  version: string;
  dockerfile: string;
  jobSpec: unknown;
  createdAt: number;
};

export type RunStatus = "QUEUED" | "RUNNING" | "SUCCEEDED" | "FAILED" | "CANCELED";

export type RunSource = "A2A" | "EMAIL" | "API";

export type Run = {
  id: string;
  tenantId: string;
  agentId: string;
  agentVersionId: string;
  status: RunStatus;
  source: RunSource;
  sourceRef?: string;
  input?: unknown;
  createdByUserId?: string;
  createdAt: number;
  startedAt?: number;
  finishedAt?: number;
  exitCode?: number;
  errorMessage?: string;
};

export type AuthUser = {
  identityId: string;
  tenantId: string;
  userId?: string;
  email: string;
  roles: string[];
};
