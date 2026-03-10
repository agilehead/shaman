export type AgentDbRow = {
  id: string;
  tenant_id: string;
  name: string;
  description: string | null;
  email: string;
  created_at: number;
  updated_at: number;
};

export type AgentVersionDbRow = {
  id: string;
  tenant_id: string;
  agent_id: string;
  version: string;
  dockerfile: string;
  job_spec: string;
  created_at: number;
};

export type RunDbRow = {
  id: string;
  tenant_id: string;
  agent_id: string;
  agent_version_id: string;
  status: string;
  source: string;
  source_ref: string | null;
  input: string | null;
  created_by_user_id: string | null;
  created_at: number;
  started_at: number | null;
  finished_at: number | null;
  exit_code: number | null;
  error_message: string | null;
};

export type ArtifactDbRow = {
  id: string;
  tenant_id: string;
  run_id: string;
  name: string;
  path: string;
  content_type: string | null;
  size_bytes: number | null;
  created_at: number;
};
