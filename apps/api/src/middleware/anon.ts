import type { NextFunction, Request, Response } from "express";
import { AppError } from "../lib/errors.js";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function requireAnonId(req: Request): string {
  if (!req.anonId) {
    throw new AppError("ANON_REQUIRED", "缺少有效的 X-Anon-Id", 401);
  }
  return req.anonId;
}

export function anonRequired(req: Request, _res: Response, next: NextFunction) {
  const header = req.header("X-Anon-Id") || (req.query.anonId as string | undefined);
  if (!header || !UUID_RE.test(header)) {
    return next(new AppError("ANON_REQUIRED", "缺少有效的 X-Anon-Id", 401));
  }
  req.anonId = header;
  next();
}
