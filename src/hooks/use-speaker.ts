import { useCallback, useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api-client";
import type { InterviewerId } from "@/lib/interview";

export type SpeakerState = "idle" | "loading" | "playing";

/** Reads interviewer messages aloud. Each message is generated once and replayed from memory. */
export function useSpeaker(voice: InterviewerId, onError: () => void) {
  const [state, setState] = useState<SpeakerState>("idle");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cache = useRef(new Map<string, string>());
  const run = useRef(0);

  const stop = useCallback(() => {
    run.current += 1;
    audioRef.current?.pause();
    audioRef.current = null;
    setState("idle");
  }, []);

  const speak = useCallback(
    async (id: string, text: string) => {
      stop();
      const mine = run.current;
      setState("loading");
      try {
        let url = cache.current.get(id);
        if (!url) {
          const response = await apiFetch("/api/speak", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: text.slice(0, 1200), voice }),
          });
          url = URL.createObjectURL(await response.blob());
          cache.current.set(id, url);
        }
        if (mine !== run.current) return;
        const audio = new Audio(url);
        audioRef.current = audio;
        audio.onended = () => {
          if (mine === run.current) setState("idle");
        };
        await audio.play();
        if (mine === run.current) setState("playing");
      } catch {
        if (mine === run.current) {
          setState("idle");
          onError();
        }
      }
    },
    [stop, voice, onError],
  );

  useEffect(() => {
    const urls = cache.current;
    return () => {
      run.current += 1;
      audioRef.current?.pause();
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  return { state, speak, stop };
}
