import type { Agent } from "../../types.js";

export type CreateAgentInput = Agent;

export type IAgentRepository = {
  create(input: CreateAgentInput): Promise<Agent>;
  findById(id: string): Promise<Agent | null>;
  findByEmail(email: string): Promise<Agent | null>;
  list(): Promise<Agent[]>;
};
