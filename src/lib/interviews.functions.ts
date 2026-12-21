import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Tables } from "@/integrations/supabase/types";
import { describeAiError } from "./ai-errors.server";
import {
  feedbackSchema,
  interviewRequestSchema,
  normalizeSetup,
  transcriptSchema,
  type AiErrorCode,
  type InterviewRecord,
  type InterviewSummary,
} from "./interview";
import { generateInterviewFeedback } from "./interview.server";

const SUMMARY_COLUMNS =
  "id, job_role, focus, level, question_count, answer_mode, interviewer, overall_score, verdict, created_at";

type SummaryRow = Pick<
  Tables<"interviews">,
  | "id"
  | "job_role"
  | "focus"
  | "level"
  | "question_count"
  | "answer_mode"
  | "interviewer"
  | "overall_score"
  | "verdict"
  | "created_at"
>;

function toSummary(row: SummaryRow): InterviewSummary {
  const setup = normalizeSetup({
    role: row.job_role,
    focus: row.focus,
    level: row.level,
    count: row.question_count,
    mode: row.answer_mode,
    who: row.interviewer,
  });
  return {
    id: row.id,
    role: row.job_role,
    focus: setup?.focus ?? "mixed",
    level: setup?.level ?? "mid",
    count: row.question_count,
    mode: setup?.mode ?? "type",
    interviewer: setup?.interviewer ?? "female",
    score: row.overall_score,
    verdict: row.verdict,
    createdAt: row.created_at,
  };
}

function toRecord(row: Tables<"interviews">): InterviewRecord {
  const transcript = transcriptSchema.safeParse(row.transcript);
  const feedback = feedbackSchema.safeParse(row.feedback);
  return {
    ...toSummary(row),
    transcript: transcript.success ? transcript.data : [],
    feedback: feedback.success ? feedback.data : null,
  };
}

export const listInterviews = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<InterviewSummary[]> => {
    const { data, error } = await context.supabase
      .from("interviews")
      .select(SUMMARY_COLUMNS)
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .order("id")
      .limit(200);
    if (error) throw new Error("Could not load your interviews");
    return data.map(toSummary);
  });

export const getInterview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<InterviewRecord | null> => {
    const { data: row, error } = await context.supabase
      .from("interviews")
      .select("*")
      .eq("id", data.id)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (error) throw new Error("Could not load this interview");
    return row ? toRecord(row) : null;
  });

type ScoreResult = { id: string; ok: true } | { id: string | null; ok: false; error: AiErrorCode };

/** Saves a finished interview, then writes its feedback. The interview stays saved if feedback fails. */
export const saveInterview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => interviewRequestSchema.parse(d))
  .handler(async ({ data, context }): Promise<ScoreResult> => {
    if (!data.messages.some((m) => m.role === "user")) return { id: null, ok: false, error: "failed" };
    const { data: row, error } = await context.supabase
      .from("interviews")
      .insert({
        user_id: context.userId,
        job_role: data.setup.role,
        focus: data.setup.focus,
        level: data.setup.level,
        question_count: data.setup.count,
        answer_mode: data.setup.mode,
        interviewer: data.setup.interviewer,
        transcript: data.messages,
      })
      .select("id")
      .single();
    if (error) {
      console.error("[interviews:save]", error.message);
      return { id: null, ok: false, error: "failed" };
    }
    try {
      const feedback = await generateInterviewFeedback(data);
      const { error: updateError } = await context.supabase
        .from("interviews")
        .update({ feedback, overall_score: feedback.overall_score, verdict: feedback.verdict })
        .eq("id", row.id)
        .eq("user_id", context.userId);
      if (updateError) {
        console.error("[interviews:score]", updateError.message);
        return { id: row.id, ok: false, error: "failed" };
      }
      return { id: row.id, ok: true };
    } catch (e) {
      return { id: row.id, ok: false, error: describeAiError(e, "feedback").code };
    }
  });

/** Writes feedback for a saved interview that doesn't have any yet. */
export const scoreInterview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<ScoreResult> => {
    const { data: row, error } = await context.supabase
      .from("interviews")
      .select("*")
      .eq("id", data.id)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (error || !row) return { id: data.id, ok: false, error: "failed" };
    const record = toRecord(row);
    if (record.feedback) return { id: row.id, ok: true };
    if (!record.transcript.some((m) => m.role === "user")) return { id: row.id, ok: false, error: "failed" };
    try {
      const feedback = await generateInterviewFeedback({
        setup: {
          role: record.role,
          focus: record.focus,
          level: record.level,
          count: Math.min(Math.max(record.count, 1), 8),
          mode: record.mode,
          interviewer: record.interviewer,
          jobDescription: "",
        },
        messages: record.transcript,
      });
      const { error: updateError } = await context.supabase
        .from("interviews")
        .update({ feedback, overall_score: feedback.overall_score, verdict: feedback.verdict })
        .eq("id", row.id)
        .eq("user_id", context.userId);
      if (updateError) return { id: row.id, ok: false, error: "failed" };
      return { id: row.id, ok: true };
    } catch (e) {
      return { id: row.id, ok: false, error: describeAiError(e, "feedback").code };
    }
  });

export const deleteInterview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<{ ok: boolean }> => {
    const { error } = await context.supabase
      .from("interviews")
      .delete()
      .eq("id", data.id)
      .eq("user_id", context.userId);
    return { ok: !error };
  });
