import type { AgentVersion } from "../../types.js";

export type CreateAgentVersionInput = AgentVersion;

export type IAgentVersionRepository = {
  create(input: CreateAgentVersionInput): Promise<AgentVersion>;
  findById(id: string): Promise<AgentVersion | null>;
  listByAgentId(agentId: string): Promise<AgentVersion[]>;
};
