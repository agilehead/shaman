import type { Run } from "../../types.js";

export type CreateRunInput = Run;

export type ListRunsFilter = {
  agentId?: string;
};

export type IRunRepository = {
  create(input: CreateRunInput): Promise<Run>;
  findById(id: string): Promise<Run | null>;
  list(filter?: ListRunsFilter): Promise<Run[]>;
};
