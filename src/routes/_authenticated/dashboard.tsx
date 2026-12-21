import { Link, createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, Plus } from "lucide-react";
import { AppHeader } from "@/components/app-header";
import { ScoreBadge } from "@/components/score-ring";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { averageScore, focusLabel, levelLabel } from "@/lib/interview";
import { interviewsQuery } from "@/lib/interviews.queries";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "My interviews — prepme" },
      { name: "description", content: "Your past mock interviews, scores and feedback." },
      { property: "og:title", content: "My interviews — prepme" },
      { property: "og:description", content: "Your past mock interviews, scores and feedback." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(interviewsQuery),
  component: Dashboard,
  errorComponent: () => (
    <div className="min-h-dvh">
      <AppHeader />
      <p className="mx-auto max-w-5xl px-5 py-16 text-muted-foreground">
        Your interviews couldn't be loaded. Refresh the page to try again.
      </p>
    </div>
  ),
  notFoundComponent: () => null,
});

const dateFormat = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" });

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <dt className="eyebrow text-muted-foreground">{label}</dt>
      <dd className="mt-2 font-display text-4xl font-medium">{value}</dd>
    </div>
  );
}

function Dashboard() {
  const { data: interviews } = useSuspenseQuery(interviewsQuery);
  const { user } = useAuth();
  const scores = interviews.map((i) => i.score);
  const average = averageScore(scores);
  const best = scores.reduce<number | null>((top, s) => (s !== null && (top === null || s > top) ? s : top), null);
  const firstName = user?.name.split(" ")[0];

  return (
    <div className="min-h-dvh">
      <AppHeader />
      <main className="mx-auto max-w-5xl px-5 py-10">
        <p className="eyebrow text-primary">My interviews</p>
        <h1 className="mt-3 text-4xl font-medium sm:text-5xl">
          {firstName ? `Good to see you, ${firstName}.` : "Good to see you."}
        </h1>

        {interviews.length === 0 ? (
          <div className="paper-grid mt-10 rounded-3xl border border-border px-6 py-16 text-center">
            <h2 className="text-3xl font-medium">No interviews yet</h2>
            <p className="mx-auto mt-3 max-w-md text-muted-foreground">
              Run your first mock interview. It's saved here with its score and feedback as soon as you finish.
            </p>
            <Button asChild size="lg" className="mt-7 h-12 px-6 text-base">
              <Link to="/new">
                <Plus /> Start your first interview
              </Link>
            </Button>
          </div>
        ) : (
          <>
            <dl className="mt-8 grid gap-4 sm:grid-cols-3">
              <Stat label="Interviews done" value={String(interviews.length)} />
              <Stat label="Average score" value={average === null ? "—" : String(average)} />
              <Stat label="Best score" value={best === null ? "—" : String(best)} />
            </dl>

            <h2 className="mt-12 text-2xl font-medium">Past interviews</h2>
            <ul className="mt-4 divide-y divide-border rounded-2xl border border-border bg-card">
              {interviews.map((interview) => (
                <li key={interview.id}>
                  <Link
                    to="/interviews/$id"
                    params={{ id: interview.id }}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 py-4 transition-colors hover:bg-accent/60 focus-visible:bg-accent/60 focus-visible:outline-hidden"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">{interview.role}</p>
                      <p className="mt-0.5 truncate text-sm text-muted-foreground">
                        {dateFormat.format(new Date(interview.createdAt))} · {focusLabel(interview.focus)} ·{" "}
                        {levelLabel(interview.level)}
                        {interview.verdict ? ` · ${interview.verdict}` : ""}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <ScoreBadge score={interview.score} />
                      <ArrowRight className="size-4 text-muted-foreground" aria-hidden="true" />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </main>
    </div>
  );
}
