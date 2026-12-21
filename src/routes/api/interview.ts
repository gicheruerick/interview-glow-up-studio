import { createFileRoute } from "@tanstack/react-router";
import { describeAiError, jsonError } from "@/lib/ai-errors.server";
import { getRequestUserId } from "@/lib/auth.server";
import { interviewRequestSchema } from "@/lib/interview";
import { openInterviewerStream } from "@/lib/interview.server";

// Streams the interviewer's next message as newline-delimited JSON:
// {"t":"delta","d":"..."} for text, then {"t":"done"} or {"t":"error","c":"<code>"}.
export const Route = createFileRoute("/api/interview")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!(await getRequestUserId(request))) return jsonError(401, "invalid");
        const parsed = interviewRequestSchema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return jsonError(400, "invalid");

        let stream: Awaited<ReturnType<typeof openInterviewerStream>>;
        try {
          stream = await openInterviewerStream(parsed.data);
        } catch (error) {
          const { status, code } = describeAiError(error, "interview");
          return jsonError(status, code);
        }

        const encoder = new TextEncoder();
        const line = (value: unknown) => encoder.encode(`${JSON.stringify(value)}\n`);
        const body = new ReadableStream<Uint8Array>({
          async start(controller) {
            try {
              for await (const event of stream) {
                if (event.type === "response.output_text.delta") {
                  controller.enqueue(line({ t: "delta", d: event.delta }));
                }
              }
              controller.enqueue(line({ t: "done" }));
            } catch (error) {
              controller.enqueue(line({ t: "error", c: describeAiError(error, "interview-stream").code }));
            } finally {
              controller.close();
            }
          },
        });

        return new Response(body, {
          headers: {
            "Content-Type": "application/x-ndjson; charset=utf-8",
            "Cache-Control": "no-store",
          },
        });
      },
    },
  },
});
