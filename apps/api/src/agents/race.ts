import { runBuilder } from "./builder.js";

export async function runRace(input: {
  prompt: string;
  plan: string;
  historyText: string;
  currentHtml: string;
}): Promise<[string, string]> {
  const [a, b] = await Promise.all([
    runBuilder({ ...input, styleSeed: "minimal" }),
    runBuilder({ ...input, styleSeed: "expressive" }),
  ]);
  return [a, b];
}
