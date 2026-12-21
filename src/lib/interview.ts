import { z } from "zod";

export const INTERVIEW_FOCUSES = [
  { id: "mixed", label: "Mixed", hint: "A bit of everything" },
  { id: "behavioral", label: "Behavioural", hint: "Past situations and how you handled them" },
  { id: "role", label: "Role skills", hint: "Knowledge and scenarios for this job" },
] as const;

export const EXPERIENCE_LEVELS = [
  { id: "entry", label: "Entry level" },
  { id: "mid", label: "Mid level" },
  { id: "senior", label: "Senior" },
  { id: "lead", label: "Lead / manager" },
] as const;

export const QUESTION_COUNTS = [3, 5, 8] as const;

export const ANSWER_MODES = [
  { id: "type", label: "Type" },
  { id: "speak", label: "Speak" },
] as const;

export const INTERVIEWERS = [
  { id: "female", name: "Maya", title: "Hiring manager" },
  { id: "male", name: "Daniel", title: "Hiring manager" },
] as const;

export type InterviewerId = (typeof INTERVIEWERS)[number]["id"];

export function interviewerInfo(id: InterviewerId) {
  return INTERVIEWERS.find((i) => i.id === id) ?? INTERVIEWERS[0];
}

export type FocusId = (typeof INTERVIEW_FOCUSES)[number]["id"];
export type LevelId = (typeof EXPERIENCE_LEVELS)[number]["id"];
export type AnswerMode = (typeof ANSWER_MODES)[number]["id"];

export const ROLE_MAX = 80;
export const JOB_DESCRIPTION_MAX = 4000;
export const ANSWER_MAX = 6000;

export interface InterviewSetup {
  role: string;
  focus: FocusId;
  level: LevelId;
  count: number;
  mode: AnswerMode;
  interviewer: InterviewerId;
  jobDescription: string;
}

export interface InterviewMessage {
  id: string;
  role: "assistant" | "user";
  content: string;
}

const focusIds = INTERVIEW_FOCUSES.map((f) => f.id) as [FocusId, ...FocusId[]];
const levelIds = EXPERIENCE_LEVELS.map((l) => l.id) as [LevelId, ...LevelId[]];

export const setupSchema = z.object({
  role: z.string().trim().min(2).max(ROLE_MAX),
  focus: z.enum(focusIds),
  level: z.enum(levelIds),
  count: z.number().int().min(1).max(8),
  mode: z.enum(["type", "speak"]),
  interviewer: z.enum(["female", "male"]),
  jobDescription: z.string().trim().max(JOB_DESCRIPTION_MAX),
});

export const transcriptSchema = z
  .array(
    z.object({
      role: z.enum(["assistant", "user"]),
      content: z.string().trim().min(1).max(ANSWER_MAX),
    }),
  )
  .max(24);

export const interviewRequestSchema = z.object({
  setup: setupSchema,
  messages: transcriptSchema,
});

export type InterviewRequest = z.infer<typeof interviewRequestSchema>;

/** Turns loose URL values into a setup the interview can run with. */
export function normalizeSetup(raw: {
  role?: string | undefined;
  focus?: string | undefined;
  level?: string | undefined;
  count?: number | undefined;
  mode?: string | undefined;
  who?: string | undefined;
}): Omit<InterviewSetup, "jobDescription"> | null {
  const role = (raw.role ?? "").trim().slice(0, ROLE_MAX);
  if (role.length < 2) return null;
  const focus = focusIds.find((id) => id === raw.focus) ?? "mixed";
  const level = levelIds.find((id) => id === raw.level) ?? "mid";
  const count = QUESTION_COUNTS.find((n) => n === raw.count) ?? 5;
  const mode: AnswerMode = raw.mode === "speak" ? "speak" : "type";
  const interviewer: InterviewerId = raw.who === "male" ? "male" : "female";
  return { role, focus, level, count, mode, interviewer };
}

/** Where the interview stands, worked out from the transcript alone. */
export function interviewProgress(
  messages: ReadonlyArray<Pick<InterviewMessage, "role">>,
  count: number,
) {
  const answered = messages.filter((m) => m.role === "user").length;
  const asked = messages.filter((m) => m.role === "assistant").length;
  const allAnswered = answered >= count;
  return {
    answered,
    /** 1-based number of the question on screen, capped at the total. */
    questionNumber: Math.min(Math.max(asked, 1), count),
    allAnswered,
    /** The interviewer has said goodbye after the last answer. */
    closed: allAnswered && asked > count,
  };
}

export const VERDICTS = ["Not ready yet", "Getting there", "Solid", "Strong", "Outstanding"] as const;

export const feedbackSchema = z.object({
  overall_score: z.number(),
  verdict: z.enum(VERDICTS),
  summary: z.string(),
  strengths: z.array(z.string()),
  improvements: z.array(z.string()),
  skills: z.object({
    communication: z.number(),
    relevance: z.number(),
    structure: z.number(),
    depth: z.number(),
  }),
  questions: z.array(
    z.object({
      question: z.string(),
      score: z.number(),
      what_worked: z.string(),
      went_wrong: z.string(),
      how_to_improve: z.string(),
      stronger_answer: z.string(),
    }),
  ),
});

export type Feedback = z.infer<typeof feedbackSchema>;

export type AiErrorCode = "credits" | "busy" | "failed";

export function aiErrorMessage(code: AiErrorCode): string {
  switch (code) {
    case "credits":
      return "The interviewer is unavailable right now because this site has run out of AI credits. Please try again later.";
    case "busy":
      return "The interviewer is handling a lot of people right now. Give it a moment and try again.";
    case "failed":
      return "Something went wrong reaching the interviewer. Your answers are safe — try again.";
  }
}

export function focusLabel(id: FocusId): string {
  return INTERVIEW_FOCUSES.find((f) => f.id === id)?.label ?? "Mixed";
}

export function levelLabel(id: LevelId): string {
  return EXPERIENCE_LEVELS.find((l) => l.id === id)?.label ?? "Mid level";
}

export interface InterviewSummary {
  id: string;
  role: string;
  focus: FocusId;
  level: LevelId;
  count: number;
  mode: AnswerMode;
  interviewer: InterviewerId;
  score: number | null;
  verdict: string | null;
  createdAt: string;
}

export interface InterviewRecord extends InterviewSummary {
  transcript: Array<{ role: "assistant" | "user"; content: string }>;
  feedback: Feedback | null;
}

/** Average of the scored interviews, or null when none has a score yet. */
export function averageScore(scores: ReadonlyArray<number | null>): number | null {
  const scored = scores.filter((s): s is number => s !== null);
  if (scored.length === 0) return null;
  return Math.round(scored.reduce((a, b) => a + b, 0) / scored.length);
}

export function scoreTone(score: number): "positive" | "caution" | "negative" {
  if (score >= 75) return "positive";
  if (score >= 50) return "caution";
  return "negative";
}
