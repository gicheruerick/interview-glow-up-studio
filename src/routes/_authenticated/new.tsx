import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Check } from "lucide-react";
import { useState, type FormEvent } from "react";
import { AppHeader } from "@/components/app-header";
import { INTERVIEWER_PORTRAITS } from "@/components/interviewer-portrait";
import { Segmented } from "@/components/segmented";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  ANSWER_MODES,
  EXPERIENCE_LEVELS,
  INTERVIEWERS,
  INTERVIEW_FOCUSES,
  JOB_DESCRIPTION_MAX,
  QUESTION_COUNTS,
  ROLE_MAX,
  type AnswerMode,
  type FocusId,
  type InterviewerId,
  type LevelId,
} from "@/lib/interview";
import { JOB_DESCRIPTION_KEY } from "@/lib/job-description";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/new")({
  head: () => ({
    meta: [
      { title: "New interview — prepme" },
      { name: "description", content: "Set up a mock interview for the job you want." },
      { property: "og:title", content: "New interview — prepme" },
      { property: "og:description", content: "Set up a mock interview for the job you want." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: NewInterview,
});

const SUGGESTIONS = ["Product Manager", "Registered Nurse", "Software Engineer", "Sales Representative", "Teacher", "Accountant"];
const COUNT_OPTIONS = QUESTION_COUNTS.map((n) => ({ id: String(n), label: `${n} questions` }));

function NewInterview() {
  const navigate = useNavigate();
  const [role, setRole] = useState("");
  const [roleError, setRoleError] = useState<string | null>(null);
  const [focus, setFocus] = useState<FocusId>("mixed");
  const [level, setLevel] = useState<LevelId>("mid");
  const [count, setCount] = useState("5");
  const [mode, setMode] = useState<AnswerMode>("speak");
  const [who, setWho] = useState<InterviewerId>("female");
  const [jobDescription, setJobDescription] = useState("");

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = role.trim();
    if (trimmed.length < 2) {
      setRoleError("Enter the job you're interviewing for.");
      return;
    }
    sessionStorage.setItem(JOB_DESCRIPTION_KEY, jobDescription.trim().slice(0, JOB_DESCRIPTION_MAX));
    void navigate({
      to: "/interview",
      search: { role: trimmed, focus, level, count: Number(count), mode, who },
    });
  }

  return (
    <div className="min-h-dvh">
      <AppHeader />
      <main className="mx-auto max-w-3xl px-5 py-10">
        <p className="eyebrow text-primary">New interview</p>
        <h1 className="mt-3 text-4xl font-medium sm:text-5xl">What are you interviewing for?</h1>

        <form onSubmit={handleSubmit} noValidate className="mt-10 grid gap-9">
          <div className="grid gap-2.5">
            <Label htmlFor="role" className="text-base">
              Job title
            </Label>
            <Input
              id="role"
              value={role}
              maxLength={ROLE_MAX}
              autoFocus
              autoComplete="off"
              placeholder="e.g. Marketing Manager"
              aria-invalid={roleError !== null}
              aria-describedby={roleError ? "role-error" : undefined}
              onChange={(e) => {
                setRole(e.target.value);
                setRoleError(null);
              }}
              className="h-12 bg-card text-base md:text-base"
            />
            {roleError && (
              <p id="role-error" className="text-sm text-destructive">
                {roleError}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => {
                    setRole(suggestion);
                    setRoleError(null);
                  }}
                  className="cursor-pointer rounded-full border border-border px-3 py-1 text-sm text-muted-foreground transition-colors hover:border-foreground hover:text-foreground focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>

          <fieldset className="grid gap-3">
            <legend className="text-base font-medium">Your interviewer</legend>
            <div className="mt-3 grid gap-4 sm:grid-cols-2" role="radiogroup" aria-label="Your interviewer">
              {INTERVIEWERS.map((person) => {
                const selected = who === person.id;
                return (
                  <button
                    key={person.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setWho(person.id)}
                    className={cn(
                      "group relative cursor-pointer overflow-hidden rounded-2xl border-2 text-left transition-colors focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40",
                      selected ? "border-primary" : "border-border hover:border-foreground/40",
                    )}
                  >
                    <img
                      src={INTERVIEWER_PORTRAITS[person.id]}
                      alt=""
                      width={1672}
                      height={941}
                      className="aspect-video w-full object-cover"
                    />
                    <span className="flex items-center justify-between gap-3 bg-card px-4 py-3">
                      <span>
                        <span className="block font-medium">{person.name}</span>
                        <span className="block text-sm text-muted-foreground">
                          {person.id === "female" ? "Female interviewer" : "Male interviewer"}
                        </span>
                      </span>
                      <span
                        className={cn(
                          "flex size-6 shrink-0 items-center justify-center rounded-full border",
                          selected ? "border-primary bg-primary text-primary-foreground" : "border-input",
                        )}
                      >
                        {selected && <Check className="size-3.5" />}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="grid gap-6 sm:grid-cols-2">
            <div className="grid gap-2.5">
              <Label className="text-base">Interview focus</Label>
              <Segmented label="Interview focus" value={focus} onChange={setFocus} options={INTERVIEW_FOCUSES} />
              <p className="text-sm text-muted-foreground">{INTERVIEW_FOCUSES.find((f) => f.id === focus)?.hint}</p>
            </div>
            <div className="grid content-start gap-2.5">
              <Label htmlFor="level" className="text-base">
                Your level
              </Label>
              <Select value={level} onValueChange={(v) => setLevel(EXPERIENCE_LEVELS.find((l) => l.id === v)?.id ?? "mid")}>
                <SelectTrigger id="level" className="h-11 bg-card">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EXPERIENCE_LEVELS.map((l) => (
                    <SelectItem key={l.id} value={l.id}>
                      {l.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2.5">
              <Label className="text-base">Length</Label>
              <Segmented label="Length" value={count} onChange={setCount} options={COUNT_OPTIONS} />
            </div>
            <div className="grid gap-2.5">
              <Label className="text-base">How you'll answer</Label>
              <Segmented label="How you'll answer" value={mode} onChange={setMode} options={ANSWER_MODES} />
              <p className="text-sm text-muted-foreground">
                {mode === "speak"
                  ? "The interviewer talks and you answer with your microphone. You can still type."
                  : "Questions appear as text and you type your answers. You can still switch to voice."}
              </p>
            </div>
          </div>

          <div className="grid gap-2.5">
            <Label htmlFor="jd" className="text-base">
              Job description <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <Textarea
              id="jd"
              value={jobDescription}
              maxLength={JOB_DESCRIPTION_MAX}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the job advert to get questions tailored to it."
              className="min-h-28 bg-card"
            />
          </div>

          <div>
            <Button type="submit" size="lg" className="h-12 px-6 text-base">
              Go to the interview room <ArrowRight />
            </Button>
          </div>
        </form>
      </main>
    </div>
  );
}
