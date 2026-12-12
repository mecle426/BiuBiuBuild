import OpenAI from "openai";
import { config } from "../config.js";
import { AppError } from "../lib/errors.js";

let client: OpenAI | null = null;

function getClient(): OpenAI {
  if (!client) {
    client = new OpenAI({
      apiKey: config.openaiApiKey || "missing",
      baseURL: config.openaiBaseUrl,
    });
  }
  return client;
}

export function isLlmConfigured(): boolean {
  return Boolean(config.openaiApiKey && config.openaiApiKey !== "sk-xxx");
}

export async function chatCompletion(opts: {
  system: string;
  user: string;
  temperature?: number;
  maxTokens?: number;
}): Promise<string> {
  return chatCompletionStream({ ...opts });
}

export async function chatCompletionStream(opts: {
  system: string;
  user: string;
  temperature?: number;
  maxTokens?: number;
  onDelta?: (chunk: string, full: string) => void;
}): Promise<string> {
  if (!isLlmConfigured()) {
    throw new AppError("LLM_FAILED", "未配置有效的 OPENAI_API_KEY", 502);
  }

  const openai = getClient();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.llmTimeoutMs);

  try {
    const stream = await openai.chat.completions.create(
      {
        model: config.openaiModel,
        temperature: opts.temperature ?? 0.6,
        stream: true,
        ...(opts.maxTokens ? { max_tokens: opts.maxTokens } : {}),
        messages: [
          { role: "system", content: opts.system },
          { role: "user", content: opts.user },
        ],
      },
      { signal: controller.signal },
    );

    let full = "";
    for await (const part of stream) {
      const delta = part.choices[0]?.delta?.content || "";
      if (!delta) continue;
      full += delta;
      opts.onDelta?.(delta, full);
    }
    return full.trim();
  } catch (err) {
    const message = err instanceof Error ? err.message : "LLM 调用失败";
    throw new AppError("LLM_FAILED", message, 502);
  } finally {
    clearTimeout(timer);
  }
}
