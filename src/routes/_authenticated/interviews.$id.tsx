import { Link, createFileRoute, notFound, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, CheckCircle2, Lightbulb, Loader2, RotateCcw, Trash2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { AppHeader } from "@/components/app-header";
import { ScoreBadge, ScoreRing } from "@/components/score-ring";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { aiErrorMessage, focusLabel, interviewerInfo, levelLabel, type Feedback, type InterviewRecord } from "@/lib/interview";
import { deleteInterview, scoreInterview } from "@/lib/interviews.functions";
import { interviewQuery } from "@/lib/interviews.queries";

export const Route = createFileRoute("/_authenticated/interviews/$id")({
  head: () => ({
    meta: [
      { title: "Interview feedback — prepme" },
      { name: "description", content: "Your score, where each answer went wrong and how to improve it." },
      { property: "og:title", content: "Interview feedback — prepme" },
      { property: "og:description", content: "Your score, where each answer went wrong and how to improve it." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: async ({ context, params }) => {
    if (!/^[0-9a-f-]{36}$/i.test(params.id)) throw notFound();
    const interview = await context.queryClient.ensureQueryData(interviewQuery(params.id));
    if (!interview) throw notFound();
  },
  component: ReportPage,
  errorComponent: () => <Problem title="This interview couldn't be loaded" body="Refresh the page to try again." />,
  notFoundComponent: () => (
    <Problem title="Interview not found" body="It may have been deleted, or it belongs to a different account." />
  ),
});

function Problem({ title, body }: { title: string; body: string }) {
  return (
    <div className="min-h-dvh">
      <AppHeader />
      <main className="mx-auto max-w-xl px-5 py-20 text-center">
        <h1 className="text-3xl font-medium">{title}</h1>
        <p className="mt-3 text-muted-foreground">{body}</p>
        <Button asChild className="mt-6">
          <Link to="/dashboard">Back to my interviews</Link>
        </Button>
      </main>
    </div>
  );
}

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "long" });

const SKILLS: Array<{ key: keyof Feedback["skills"]; label: string }> = [
  { key: "communication", label: "Clear communication" },
  { key: "relevance", label: "Answering the question" },
  { key: "structure", label: "Structure" },
  { key: "depth", label: "Depth and examples" },
];

function ReportPage() {
  const { id } = Route.useParams();
  const { data } = useSuspenseQuery(interviewQuery(id));
  if (!data) return <Problem title="Interview not found" body="It may have been deleted." />;
  return <Report interview={data} />;
}

function Report({ interview }: { interview: InterviewRecord }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const answers = interview.transcript.filter((m) => m.role === "user");
  const person = interviewerInfo(interview.interviewer);

  const score = useServerFn(scoreInterview);
  const rescore = useMutation({
    mutationFn: () => score({ data: { id: interview.id } }),
    onSuccess: async (result) => {
      if (!result.ok) toast.error(aiErrorMessage(result.error));
      await queryClient.invalidateQueries({ queryKey: ["interviews"] });
    },
    onError: () => toast.error(aiErrorMessage("failed")),
  });

  const remove = useServerFn(deleteInterview);
  const removal = useMutation({
    mutationFn: () => remove({ data: { id: interview.id } }),
    onSuccess: async (result) => {
      if (!result.ok) {
        toast.error("This interview couldn't be deleted. Please try again.");
        return;
      }
      await navigate({ to: "/dashboard", replace: true });
      queryClient.removeQueries({ queryKey: ["interviews", interview.id] });
      await queryClient.invalidateQueries({ queryKey: ["interviews"], exact: true });
      toast.success("Interview deleted");
    },
    onError: () => toast.error("This interview couldn't be deleted. Please try again."),
  });

  const feedback = interview.feedback;

  return (
    <div className="min-h-dvh">
      <AppHeader />
      <main className="mx-auto max-w-4xl px-5 py-8">
        <Link to="/dashboard" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> My interviews
        </Link>

        <div className="mt-5 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
          <div className="min-w-0">
            <p className="eyebrow text-primary">Interview feedback</p>
            <h1 className="mt-2 text-4xl font-medium sm:text-5xl">{interview.role}</h1>
            <p className="mt-3 text-sm text-muted-foreground">
              {dateFormat.format(new Date(interview.createdAt))} · {focusLabel(interview.focus)} · {levelLabel(interview.level)} ·
              with {person.name} · {answers.length} of {interview.count} questions answered
            </p>
          </div>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" size="icon" aria-label="Delete this interview">
                <Trash2 />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete this interview?</AlertDialogTitle>
                <AlertDialogDescription>
                  The conversation, score and feedback will be removed for good.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep it</AlertDialogCancel>
                <AlertDialogAction onClick={() => removal.mutate()}>Delete</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>

        {!feedback ? (
          <section className="paper-grid mt-8 rounded-3xl border border-border px-6 py-14 text-center">
            <h2 className="text-3xl font-medium">Feedback isn't ready yet</h2>
            <p className="mx-auto mt-3 max-w-md text-muted-foreground">
              Your interview is saved, but its feedback couldn't be written. You can ask for it again.
            </p>
            <Button size="lg" className="mt-6" disabled={rescore.isPending || answers.length === 0} onClick={() => rescore.mutate()}>
              {rescore.isPending ? <Loader2 className="animate-spin" /> : <RotateCcw />}
              {rescore.isPending ? "Writing your feedback…" : "Get my feedback"}
            </Button>
          </section>
        ) : (
          <>
            <section className="mt-8 grid gap-8 rounded-3xl border border-border bg-card p-6 shadow-card sm:p-8 md:grid-cols-[auto_minmax(0,1fr)] md:items-center">
              <div className="mx-auto">
                <ScoreRing score={feedback.overall_score} />
              </div>
              <div className="min-w-0">
                <p className="font-display text-3xl font-medium">{feedback.verdict}</p>
                <p className="mt-3 leading-relaxed text-muted-foreground">{feedback.summary}</p>
                <dl className="mt-6 grid gap-x-8 gap-y-3 sm:grid-cols-2">
                  {SKILLS.map((skill) => (
                    <div key={skill.key}>
                      <div className="flex items-baseline justify-between gap-2 text-sm">
                        <dt>{skill.label}</dt>
                        <dd className="font-mono text-muted-foreground">{feedback.skills[skill.key]}/10</dd>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                        <div className="h-full rounded-full bg-ink" style={{ width: `${feedback.skills[skill.key] * 10}%` }} />
                      </div>
                    </div>
                  ))}
                </dl>
              </div>
            </section>

            <section className="mt-6 grid gap-6 md:grid-cols-2">
              <div className="rounded-3xl border border-border bg-card p-6">
                <h2 className="flex items-center gap-2 text-xl font-medium">
                  <XCircle className="size-5 text-destructive" aria-hidden="true" /> Where you went wrong
                </h2>
                <ul className="mt-4 grid gap-3 text-[0.9375rem] leading-relaxed">
                  {feedback.improvements.map((item) => (
                    <li key={item} className="border-l-2 border-destructive/40 pl-3">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-3xl border border-border bg-card p-6">
                <h2 className="flex items-center gap-2 text-xl font-medium">
                  <CheckCircle2 className="size-5 text-positive" aria-hidden="true" /> What you did well
                </h2>
                <ul className="mt-4 grid gap-3 text-[0.9375rem] leading-relaxed">
                  {feedback.strengths.map((item) => (
                    <li key={item} className="border-l-2 border-positive/40 pl-3">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            <section className="mt-12">
              <h2 className="text-3xl font-medium">Answer by answer</h2>
              <Accordion type="multiple" defaultValue={["q-0"]} className="mt-4 rounded-3xl border border-border bg-card px-6">
                {feedback.questions.map((q, i) => (
                  <AccordionItem key={i} value={`q-${i}`} className="last:border-b-0">
                    <AccordionTrigger className="gap-4 py-5 text-left hover:no-underline">
                      <span className="grid min-w-0 flex-1 grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3">
                        <span className="pt-0.5 font-mono text-sm text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
                        <span className="text-base font-medium leading-snug">{q.question}</span>
                        <ScoreBadge score={q.score * 10} />
                      </span>
                    </AccordionTrigger>
                    <AccordionContent className="grid gap-5 pb-6 text-[0.9375rem] leading-relaxed">
                      {answers[i] && (
                        <div>
                          <p className="eyebrow text-muted-foreground">Your answer</p>
                          <p className="mt-1.5 whitespace-pre-wrap text-muted-foreground">{answers[i].content}</p>
                        </div>
                      )}
                      <div>
                        <p className="eyebrow text-destructive">Where it went wrong</p>
                        <p className="mt-1.5">{q.went_wrong}</p>
                      </div>
                      <div>
                        <p className="eyebrow text-positive">How to improve it</p>
                        <p className="mt-1.5">{q.how_to_improve}</p>
                      </div>
                      <div>
                        <p className="eyebrow text-muted-foreground">What worked</p>
                        <p className="mt-1.5">{q.what_worked}</p>
                      </div>
                      <div className="rounded-2xl bg-secondary p-4">
                        <p className="eyebrow flex items-center gap-1.5 text-secondary-foreground">
                          <Lightbulb className="size-3.5" aria-hidden="true" /> A stronger answer
                        </p>
                        <p className="mt-2 whitespace-pre-wrap">{q.stronger_answer}</p>
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </section>
          </>
        )}

        <section className="mt-12">
          <Accordion type="single" collapsible className="rounded-3xl border border-border bg-card px-6">
            <AccordionItem value="transcript" className="border-b-0">
              <AccordionTrigger className="py-5 text-lg font-medium hover:no-underline">Full conversation</AccordionTrigger>
              <AccordionContent className="grid gap-4 pb-6 text-[0.9375rem] leading-relaxed">
                {interview.transcript.map((m, i) => (
                  <div key={i}>
                    <p className="eyebrow text-muted-foreground">{m.role === "assistant" ? person.name : "You"}</p>
                    <p className="mt-1 whitespace-pre-wrap">{m.content}</p>
                  </div>
                ))}
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </section>

        <div className="mt-10 flex flex-wrap gap-3 pb-10">
          <Button asChild size="lg">
            <Link
              to="/interview"
              search={{
                role: interview.role,
                focus: interview.focus,
                level: interview.level,
                count: interview.count,
                mode: interview.mode,
                who: interview.interviewer,
              }}
            >
              <RotateCcw /> Practise this again
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/new">Try a different job</Link>
          </Button>
        </div>
      </main>
    </div>
  );
}
