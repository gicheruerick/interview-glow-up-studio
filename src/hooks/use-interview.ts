import { useCallback, useRef, useState } from "react";
import { ApiError, apiFetch } from "@/lib/api-client";
import type { AiErrorCode, InterviewMessage, InterviewSetup } from "@/lib/interview";

export type InterviewStatus = "ready" | "submitted" | "streaming" | "error";

const newId = () => crypto.randomUUID();

/** Runs the conversation: sends the transcript and streams the interviewer's next message. */
export function useInterview(setup: InterviewSetup, onInterviewerDone: (message: InterviewMessage) => void) {
  const [messages, setMessages] = useState<InterviewMessage[]>([]);
  const [status, setStatus] = useState<InterviewStatus>("ready");
  const [error, setError] = useState<AiErrorCode | null>(null);
  const messagesRef = useRef<InterviewMessage[]>([]);
  const busy = useRef(false);

  const commit = (next: InterviewMessage[]) => {
    messagesRef.current = next;
    setMessages(next);
  };

  const requestNext = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setError(null);
    setStatus("submitted");
    const history = messagesRef.current;
    const reply: InterviewMessage = { id: newId(), role: "assistant", content: "" };
    try {
      const response = await apiFetch("/api/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          setup,
          messages: history.map(({ role, content }) => ({ role, content })),
        }),
      });
      const reader = response.body?.getReader();
      if (!reader) throw new ApiError("failed");
      const decoder = new TextDecoder();
      let buffer = "";
      let finished = false;
      const handle = (line: string) => {
        if (!line.trim()) return;
        const event = JSON.parse(line) as { t: string; d?: string; c?: AiErrorCode };
        if (event.t === "delta" && event.d) {
          reply.content += event.d;
          setStatus("streaming");
          commit([...history, { ...reply }]);
        } else if (event.t === "error") {
          throw new ApiError(event.c ?? "failed");
        } else if (event.t === "done") {
          finished = true;
        }
      };
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        lines.forEach(handle);
      }
      handle(buffer);
      if (!finished || !reply.content.trim()) throw new ApiError("failed");
      const final = { ...reply, content: reply.content.trim() };
      commit([...history, final]);
      setStatus("ready");
      onInterviewerDone(final);
    } catch (e) {
      // Drop the half-written message so a retry asks for it again.
      commit(history);
      setError(e instanceof ApiError ? e.code : "failed");
      setStatus("error");
    } finally {
      busy.current = false;
    }
  }, [setup, onInterviewerDone]);

  const answer = useCallback(
    (text: string) => {
      const content = text.trim();
      if (!content || busy.current) return false;
      commit([...messagesRef.current, { id: newId(), role: "user", content }]);
      void requestNext();
      return true;
    },
    [requestNext],
  );

  return { messages, status, error, start: requestNext, retry: requestNext, answer };
}
