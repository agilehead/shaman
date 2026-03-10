#!/usr/bin/env node

import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { ApolloServer } from "@apollo/server";
import { expressMiddleware } from "@as-integrations/express5";
import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { config as dotenvConfig } from "dotenv";
import jwt from "jsonwebtoken";

// Load environment variables FIRST
dotenvConfig();

import { config } from "../config.js";
import { logger } from "logger";
import { createContext, type Context } from "../context/index.js";
import { resolvers } from "../resolvers/index.js";
import {
  initializeRepositories,
  createRequestRepositories,
  getHealthCheckDb,
  closeRepositories,
} from "../repositories/factory.js";
import type { AuthUser } from "../types.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

type PersonaJWTPayload = {
  sub: string;
  tenant: string;
  userId?: string;
  email: string;
  roles: string[];
  sessionId: string;
  iat?: number;
  exp?: number;
};

function extractAccessToken(req: express.Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith("Bearer ") === true) {
    return authHeader.slice(7);
  }
  const cookies = req.cookies as Record<string, unknown> | undefined;
  if (cookies !== undefined) {
    const cookieToken = cookies.access_token;
    if (typeof cookieToken === "string" && cookieToken !== "") return cookieToken;
  }
  return null;
}

function verifyPersonaToken(token: string, jwtSecret: string): PersonaJWTPayload | null {
  try {
    return jwt.verify(token, jwtSecret) as PersonaJWTPayload;
  } catch {
    return null;
  }
}

async function startServer(): Promise<void> {
  try {
    logger.info("Starting Shaman Orchestrator", {
      nodeEnv: config.nodeEnv,
      host: config.server.host,
      port: config.server.port,
    });

    if (config.db.type !== "sqlite") {
      throw new Error("Only sqlite is supported right now");
    }

    initializeRepositories({ type: "sqlite", sqlite: { dbPath: config.db.sqlite.dbPath } });

    // Load GraphQL schema
    const schemaPath = join(__dirname, "../schema.graphql");
    const typeDefs = readFileSync(schemaPath, "utf-8");

    const server = new ApolloServer<Context>({
      typeDefs,
      resolvers,
      introspection: !config.isProduction,
      formatError: (formattedError, error) => {
        logger.error("GraphQL Error:", error, {
          message: formattedError.message,
          path: formattedError.path,
          extensions: formattedError.extensions,
        });
        return formattedError;
      },
    });

    await server.start();

    const app = express();

    if (config.isProduction) {
      app.set("trust proxy", 1);
    }

    app.use(
      cors({
        origin: [
          config.server.publicUrl,
          ...config.server.corsOrigins,
          // allow localhost tools
          "http://localhost:4010",
        ],
        credentials: true,
      })
    );

    app.use(express.json({ limit: "1mb" }));
    app.use(cookieParser());

    app.get("/health", (_req, res) => {
      try {
        const db = getHealthCheckDb();
        if (db) {
          db.prepare("SELECT 1 as ok").get();
        }
        res.json({ status: "ok" });
      } catch {
        res.status(503).json({ status: "error" });
      }
    });

    app.use(
      "/graphql",
      expressMiddleware(server, {
        context: ({ req, res }: { req: express.Request; res: express.Response }) => {
          const token = extractAccessToken(req);
          const payload =
            token !== null && token !== ""
              ? verifyPersonaToken(token, config.auth.jwtSecret)
              : null;

          if (payload === null) {
            // Public access is not allowed for now
            throw new Error("Authentication required");
          }

          const user: AuthUser = {
            identityId: payload.sub,
            tenantId: payload.tenant,
            ...(typeof payload.userId === "string" && payload.userId !== ""
              ? { userId: payload.userId }
              : {}),
            email: payload.email,
            roles: payload.roles,
          };

          const repos = createRequestRepositories(payload.tenant);

          return Promise.resolve(
            createContext({
              req,
              res,
              repos,
              tenantId: payload.tenant,
              user,
            })
          );
        },
      })
    );

    app.listen(config.server.port, config.server.host, () => {
      logger.info(
        `Orchestrator running at http://${config.server.host}:${String(config.server.port)}`
      );
      logger.info(
        `GraphQL endpoint: http://${config.server.host}:${String(config.server.port)}/graphql`
      );
    });

    const shutdown = (): void => {
      logger.info("Shutting down...");
      closeRepositories();
      process.exit(0);
    };

    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
  } catch (error) {
    logger.error("Failed to start server:", error);
    process.exit(1);
  }
}

void startServer();
