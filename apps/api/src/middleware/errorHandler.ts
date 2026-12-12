import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { AppError, toStatus } from "../lib/errors.js";

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    return res.status(err.status || toStatus(err.code)).json({
      code: err.code,
      message: err.message,
    });
  }

  if (err instanceof ZodError) {
    return res.status(400).json({
      code: "BAD_REQUEST",
      message: err.errors.map((e) => e.message).join("; ") || "参数非法",
    });
  }

  console.error(err);
  return res.status(500).json({
    code: "INTERNAL",
    message: "服务器错误",
  });
}
