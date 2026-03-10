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
  app.use(express.json({ limit: "1mb" }));

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  const { host, port } = config.server;
  app.listen(port, host, () => {
    logger.info(`A2A Gateway running at http://${host}:${String(port)}`);
  });
}

startServer();
