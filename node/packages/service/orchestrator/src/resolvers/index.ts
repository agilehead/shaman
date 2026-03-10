import type { GQLResolvers } from "../generated/graphql.js";
import { scalarResolvers } from "./scalars.js";
import { v4 as uuidv4 } from "uuid";

export const resolvers: GQLResolvers = {
  ...scalarResolvers,

  Query: {
    health: () => "ok",

    agents: async (_parent, _args, ctx) => {
      return ctx.repos.agent.list();
    },

    agent: async (_parent, args, ctx) => {
      return ctx.repos.agent.findById(args.id);
    },

    runs: async (_parent, args, ctx) => {
      return ctx.repos.run.list({ agentId: args.agentId ?? undefined });
    },
  },

  Mutation: {
    createAgent: async (_parent, args, ctx) => {
      const now = Date.now();
      return ctx.repos.agent.create({
        id: args.input.id,
        tenantId: ctx.tenantId,
        name: args.input.name,
        description: args.input.description ?? undefined,
        email: args.input.email,
        createdAt: now,
        updatedAt: now,
      });
    },

    createAgentVersion: async (_parent, args, ctx) => {
      const now = Date.now();
      return ctx.repos.agentVersion.create({
        id: uuidv4(),
        tenantId: ctx.tenantId,
        agentId: args.input.agentId,
        version: args.input.version,
        dockerfile: args.input.dockerfile,
        jobSpec: args.input.jobSpec,
        createdAt: now,
      });
    },

    createRun: async (_parent, args, ctx) => {
      const now = Date.now();
      return ctx.repos.run.create({
        id: uuidv4(),
        tenantId: ctx.tenantId,
        agentId: args.input.agentId,
        agentVersionId: args.input.agentVersionId,
        status: "QUEUED",
        source: args.input.source,
        input: args.input.input ?? undefined,
        createdByUserId: ctx.user?.userId,
        createdAt: now,
      });
    },
  },
};
