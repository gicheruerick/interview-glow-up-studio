import { createFileRoute } from "@tanstack/react-router";
import { generateSpeech } from "@lovable.dev/ai-gateway";
import { z } from "zod";
import { describeAiError, jsonError } from "@/lib/ai-errors.server";
import { getRequestUserId } from "@/lib/auth.server";
import { pcmToWav, rawPcmSampleRate } from "@/lib/audio.server";

const bodySchema = z.object({
  text: z.string().trim().min(1).max(1200),
  voice: z.enum(["female", "male"]),
});

const VOICES = { female: "Kore", male: "Charon" } as const;

// Reads one interviewer message aloud and returns the audio file.
export const Route = createFileRoute("/api/speak")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const parsed = bodySchema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return jsonError(400, "invalid");
        if (!(await getRequestUserId(request))) return jsonError(401, "invalid");
        try {
          const audio = await generateSpeech({
            model: "google/gemini-3.8-flash-tts",
            contents: [
              {
                role: "user",
                parts: [
                  {
                    text: `Say this as a warm, professional job interviewer at a natural pace: ${parsed.data.text}`,
                  },
                ],
              },
            ],
            generationConfig: {
              responseModalities: ["AUDIO"],
              speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICES[parsed.data.voice] } } },
            },
          });
          const bytes = new Uint8Array(await (await audio.blob()).arrayBuffer());
          const sampleRate = rawPcmSampleRate(audio.contentType);
          const payload = sampleRate ? pcmToWav(bytes, sampleRate) : bytes;
          return new Response(payload, {
            headers: {
              "Content-Type": sampleRate ? "audio/wav" : audio.contentType,
              "Cache-Control": "no-store",
            },
          });
        } catch (error) {
          const { status, code } = describeAiError(error, "speak");
          return jsonError(status, code);
        }
      },
    },
  },
});
