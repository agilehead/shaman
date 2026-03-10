import type { Request, Response } from "express";
import type { Repositories } from "../repositories/factory.js";
import type { AuthUser } from "../types.js";

export type Context = {
  req: Request;
  res: Response;
  repos: Repositories;
  tenantId: string;
  user?: AuthUser;
};

export function createContext(params: {
  req: Request;
  res: Response;
  repos: Repositories;
  tenantId: string;
  user?: AuthUser;
}): Context {
  return {
    req: params.req,
    res: params.res,
    repos: params.repos,
    tenantId: params.tenantId,
    ...(params.user ? { user: params.user } : {}),
  };
}
