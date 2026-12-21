import { useCallback, useEffect, useRef, useState } from "react";

export type RecorderState = "idle" | "recording";
export type RecorderError = "unsupported" | "denied";

const MIME_TYPES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];

/** Records one spoken answer from the microphone. */
export function useRecorder() {
  const [state, setState] = useState<RecorderState>("idle");
  const [seconds, setSeconds] = useState(0);
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const chunks = useRef<Blob[]>([]);
  const timer = useRef<number | null>(null);

  const release = useCallback(() => {
    if (timer.current !== null) window.clearInterval(timer.current);
    timer.current = null;
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    recorder.current = null;
    setState("idle");
  }, []);

  const start = useCallback(async (): Promise<RecorderError | null> => {
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) return "unsupported";
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return "denied";
    }
    const mimeType = MIME_TYPES.find((type) => MediaRecorder.isTypeSupported(type));
    const instance = new MediaRecorder(stream.current, mimeType ? { mimeType } : {});
    chunks.current = [];
    instance.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.current.push(event.data);
    };
    recorder.current = instance;
    instance.start();
    setSeconds(0);
    setState("recording");
    timer.current = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return null;
  }, []);

  /** Stops and returns the recording, or null when nothing was being recorded. */
  const stop = useCallback((): Promise<Blob | null> => {
    const instance = recorder.current;
    if (!instance || instance.state === "inactive") {
      release();
      return Promise.resolve(null);
    }
    return new Promise((resolve) => {
      instance.onstop = () => {
        const blob = new Blob(chunks.current, { type: instance.mimeType || "audio/webm" });
        release();
        resolve(blob);
      };
      instance.stop();
    });
  }, [release]);

  const cancel = useCallback(() => {
    const instance = recorder.current;
    if (instance && instance.state !== "inactive") {
      instance.onstop = null;
      instance.stop();
    }
    release();
  }, [release]);

  useEffect(() => cancel, [cancel]);

  return { state, seconds, start, stop, cancel };
}
