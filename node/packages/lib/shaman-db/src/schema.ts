// Database schema definition for Tinqer
// This provides type-safe queries with the Tinqer query builder

export type DatabaseSchema = {
  agent: {
    id: string;
    tenant_id: string;
    name: string;
    description: string | null;
    email: string;
    created_at: number;
    updated_at: number;
  };

  agent_version: {
    id: string;
    tenant_id: string;
    agent_id: string;
    version: string;
    dockerfile: string;
    job_spec: string;
    created_at: number;
  };

  run: {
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

  artifact: {
    id: string;
    tenant_id: string;
    run_id: string;
    name: string;
    path: string;
    content_type: string | null;
    size_bytes: number | null;
    created_at: number;
  };
};
