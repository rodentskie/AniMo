import "server-only";
import { AnthropicBedrock } from "@anthropic-ai/bedrock-sdk";
import { z } from "zod";

const TIMEOUT_MS = 30_000;
const MAX_RETRIES = 1;

const bedrockEnvSchema = z.object({
  AWS_BEARER_TOKEN: z.string().trim().min(1),
  AWS_REGION: z.string().trim().min(1),
  BEDROCK_MODEL_ID: z.string().trim().min(1),
});

export interface Bedrock {
  client: AnthropicBedrock;
  model: string;
}

let cached: Bedrock | null = null;

// Created on first use. Null when it isn't configured, so only the chat is unavailable, not the app.
export function getBedrock(): Bedrock | null {
  if (cached) return cached;

  const parsed = bedrockEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const missing = parsed.error.issues.map((issue) => issue.path.join(".")).join(", ");
    console.warn(`Chat is unavailable. Missing or empty environment variables: ${missing}`);
    return null;
  }

  const { AWS_BEARER_TOKEN, AWS_REGION, BEDROCK_MODEL_ID } = parsed.data;
  cached = {
    // The SDK only reads AWS_BEARER_TOKEN_BEDROCK by itself, so the key is passed explicitly.
    client: new AnthropicBedrock({
      apiKey: AWS_BEARER_TOKEN,
      awsRegion: AWS_REGION,
      timeout: TIMEOUT_MS,
      maxRetries: MAX_RETRIES,
    }),
    model: BEDROCK_MODEL_ID,
  };
  return cached;
}
