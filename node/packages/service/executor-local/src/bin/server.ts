#!/usr/bin/env node

import express from "express";
import { config as dotenvConfig } from "dotenv";
import { logger } from "logger";

dotenvConfig();

import { config } from "../config.js";

function startServer(): void {
  const app = express();

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  // Placeholder: this will poll orchestrator for QUEUED runs and execute them via a backend adapter.
  setInterval(() => {
    logger.debug("executor tick", { orchestrator: config.orchestrator.graphqlUrl });
  }, config.pollIntervalMs);

  const { host, port } = config.server;
  app.listen(port, host, () => {
    logger.info(`Executor (local) running at http://${host}:${String(port)}`);
  });
}

startServer();
