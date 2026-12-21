import { createFileRoute } from "@tanstack/react-router";
import { transcribeAudio } from "@lovable.dev/ai-gateway";
import { getRequestUserId } from "@/lib/auth.server";
import { describeAiError, jsonError } from "@/lib/ai-errors.server";

const MAX_BYTES = 20 * 1024 * 1024;

// Turns one recorded spoken answer into text.
export const Route = createFileRoute("/api/transcribe")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!(await getRequestUserId(request))) return jsonError(401, "invalid");
        const form = await request.formData().catch(() => null);
        const file = form?.get("audio");
        if (!(file instanceof Blob) || file.size < 1024 || file.size > MAX_BYTES) {
          return jsonError(400, "invalid");
        }
        if (!file.type.startsWith("audio/") && !file.type.startsWith("video/webm")) {
          return jsonError(400, "invalid");
        }
        try {
          const result = await transcribeAudio({ model: "openai/gpt-transcribe", file });
          const text = (typeof result === "string" ? result : result.text).trim();
          return new Response(JSON.stringify({ text }), {
            headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
          });
        } catch (error) {
          const { status, code } = describeAiError(error, "transcribe");
          return jsonError(status, code);
        }
      },
    },
  },
});
