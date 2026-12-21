import { GatewayError, PaymentRequiredError, RateLimitError } from "@lovable.dev/ai-gateway";
import type { AiErrorCode } from "./interview";

export function describeAiError(error: unknown, where: string): { status: number; code: AiErrorCode } {
  if (error instanceof GatewayError) {
    console.error(`[ai:${where}]`, JSON.stringify(error.toJSON()));
    if (error instanceof PaymentRequiredError) return { status: 402, code: "credits" };
    if (error instanceof RateLimitError) return { status: 429, code: "busy" };
    return { status: 502, code: "failed" };
  }
  console.error(`[ai:${where}]`, error);
  return { status: 500, code: "failed" };
}

export function jsonError(status: number, code: AiErrorCode | "invalid") {
  return new Response(JSON.stringify({ error: code }), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}
