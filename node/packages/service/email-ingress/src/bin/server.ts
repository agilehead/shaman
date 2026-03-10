#!/usr/bin/env node

import express from "express";
import cors from "cors";
import { config as dotenvConfig } from "dotenv";
import { logger } from "logger";

dotenvConfig();

import { config } from "../config.js";

function startServer(): void {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: "10mb" }));

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  // Placeholder: Postfix integration will forward raw MIME + attachments
  app.post("/ingest", (_req, res) => {
    res.status(501).json({ error: "not implemented" });
  });

  const { host, port } = config.server;
  app.listen(port, host, () => {
    logger.info(`Email Ingress running at http://${host}:${String(port)}`);
  });
}

startServer();
