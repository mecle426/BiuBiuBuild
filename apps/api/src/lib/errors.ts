export class AppError extends Error {
  status: number;
  code: string;

  constructor(code: string, message: string, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export function toStatus(code: string): number {
  switch (code) {
    case "ANON_REQUIRED":
      return 401;
    case "FORBIDDEN":
      return 403;
    case "NOT_FOUND":
      return 404;
    case "PROJECT_BUSY":
      return 409;
    case "RATE_LIMITED":
      return 429;
    case "LLM_FAILED":
      return 502;
    case "INTERNAL":
      return 500;
    default:
      return 400;
  }
}
