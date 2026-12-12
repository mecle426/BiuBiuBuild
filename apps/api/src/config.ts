import "dotenv/config";

function required(name: string, fallback?: string): string {
  const v = process.env[name] ?? fallback;
  if (!v) throw new Error(`Missing env ${name}`);
  return v;
}

export const config = {
  port: Number(process.env.PORT ?? 3001),
  corsOrigin: required("CORS_ORIGIN", "http://localhost:5173"),
  databaseUrl: required("DATABASE_URL"),
  openaiApiKey: process.env.OPENAI_API_KEY ?? "",
  openaiBaseUrl: process.env.OPENAI_BASE_URL ?? "https://api.deepseek.com/v1",
  openaiModel: process.env.OPENAI_MODEL ?? "deepseek-chat",
  llmTimeoutMs: Number(process.env.LLM_TIMEOUT_MS ?? 60000),
  generateRateLimitPerMin: Number(process.env.GENERATE_RATE_LIMIT_PER_MIN ?? 10),
};
