import { describe, expect, it } from "vitest";
import { averageScore, interviewProgress, normalizeSetup } from "@/lib/interview";
import { pcmToWav, rawPcmSampleRate } from "@/lib/audio.server";

const turn = (role: "assistant" | "user") => ({ role });

describe("interviewProgress", () => {
  it("shows question 1 before anything is said", () => {
    expect(interviewProgress([], 5)).toMatchObject({ questionNumber: 1, answered: 0, allAnswered: false });
  });

  it("moves to the next question after each answer", () => {
    const p = interviewProgress([turn("assistant"), turn("user"), turn("assistant")], 5);
    expect(p).toMatchObject({ questionNumber: 2, answered: 1, allAnswered: false, closed: false });
  });

  it("is only closed once the interviewer has wrapped up after the last answer", () => {
    const three = [turn("assistant"), turn("user"), turn("assistant"), turn("user"), turn("assistant"), turn("user")];
    expect(interviewProgress(three, 3)).toMatchObject({ allAnswered: true, closed: false, questionNumber: 3 });
    expect(interviewProgress([...three, turn("assistant")], 3)).toMatchObject({ closed: true, questionNumber: 3 });
  });
});

describe("normalizeSetup", () => {
  it("needs a job to interview for", () => {
    expect(normalizeSetup({ role: " " })).toBeNull();
  });

  it("falls back to sensible choices for anything unrecognised", () => {
    expect(
      normalizeSetup({ role: "Nurse", focus: "nope", level: "x", count: 99, mode: "sing", who: "robot" }),
    ).toEqual({ role: "Nurse", focus: "mixed", level: "mid", count: 5, mode: "type", interviewer: "female" });
  });

  it("keeps valid choices", () => {
    expect(
      normalizeSetup({ role: "Chef", focus: "role", level: "lead", count: 8, mode: "speak", who: "male" }),
    ).toEqual({ role: "Chef", focus: "role", level: "lead", count: 8, mode: "speak", interviewer: "male" });
  });
});

describe("spoken audio", () => {
  it("recognises raw audio and its sample rate", () => {
    expect(rawPcmSampleRate("audio/L16;codec=pcm;rate=24000")).toBe(24000);
    expect(rawPcmSampleRate("audio/mpeg")).toBeNull();
  });

  it("adds a playable header in front of raw audio", () => {
    const wav = pcmToWav(new Uint8Array([1, 2, 3, 4]), 24000);
    expect(wav.byteLength).toBe(48);
    expect(new TextDecoder().decode(wav.slice(0, 4))).toBe("RIFF");
  });
});

describe("averageScore", () => {
  it("ignores interviews that have no score yet", () => {
    expect(averageScore([80, null, 61])).toBe(71);
    expect(averageScore([null])).toBeNull();
  });
});
